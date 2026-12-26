-- Nexara leaderboard: accounts, verified focus sessions, rankings and friends.
--
-- The tables accept no writes from the app. Everything goes through the functions below,
-- which decide what counts. A focus session counts only if the server saw it start and
-- enough real time has passed since, so a changed app can't send in made-up totals.
--
-- Days and weeks are in UTC so everyone on a board competes over the same hours.
-- Nothing has to "reset": each board is the totals for the current day or week.

create schema if not exists private;
revoke all on schema private from public;

-- ─── Tables ─────────────────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 20),
  -- Shared by hand to add a friend. People are never searched for by name.
  friend_code text not null unique,
  -- Whether this person appears on the board everyone can see.
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  planned_minutes integer not null check (planned_minutes between 5 and 120),
  -- Always the server's clock, never a time sent by the app.
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  counted_minutes integer check (counted_minutes >= 0),
  status text not null default 'open' check (status in ('open', 'completed', 'cancelled', 'expired'))
);
-- One running session per person, so time can't be counted twice at once.
create unique index focus_sessions_one_open on public.focus_sessions (user_id) where status = 'open';
create index focus_sessions_recent on public.focus_sessions (user_id, started_at desc);

-- Running totals, so a board is one ordered read instead of adding up sessions.
create table public.period_totals (
  kind text not null check (kind in ('day', 'week', 'all')),
  -- The day, the Monday of the week, or 1970-01-01 for all time.
  period_start date not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  minutes integer not null default 0 check (minutes >= 0),
  sessions integer not null default 0 check (sessions >= 0),
  -- When this total was reached. Equal totals rank by who got there first.
  reached_at timestamptz not null default now(),
  primary key (kind, period_start, user_id)
);
create index period_totals_ranking on public.period_totals (kind, period_start, minutes desc, reached_at);
create index period_totals_user on public.period_totals (user_id);

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);
create unique index friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_requester on public.friendships (requester);
create index friendships_addressee on public.friendships (addressee);

-- ─── Who can read and write ────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.period_totals enable row level security;
alter table public.friendships enable row level security;

revoke all on public.profiles, public.focus_sessions, public.period_totals, public.friendships from anon, authenticated;
grant select on public.profiles, public.focus_sessions, public.period_totals, public.friendships to authenticated;

-- People can read their own rows. Other people's rows are only reachable through the
-- functions, which hand out a name and a total and nothing else.
create policy "own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "own sessions" on public.focus_sessions for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own totals" on public.period_totals for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own friendships" on public.friendships for select to authenticated
  using (requester = (select auth.uid()) or addressee = (select auth.uid()));

-- ─── Helpers the app can't call ─────────────────────────────────────────────────

/** The signed-in person, who must have joined. */
create function private.member() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'NOT_SIGNED_IN';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'NOT_JOINED';
  end if;
  return v_uid;
end;
$$;

create function private.clean_name(p_name text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if char_length(v_name) < 2 or char_length(v_name) > 20 then
    raise exception 'NAME_LENGTH';
  end if;
  -- No addresses, links or markup in a name other people will see.
  if v_name ~ '[<>@/\\:]' or v_name ~ '[[:cntrl:]]' then
    raise exception 'NAME_CHARACTERS';
  end if;
  return v_name;
end;
$$;

create function private.new_friend_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  v_code text;
begin
  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.profiles where friend_code = v_code);
  end loop;
  return v_code;
end;
$$;

create function private.period_start(p_period text, p_at timestamptz) returns date
language sql immutable set search_path = '' as $$
  select case p_period
    when 'day' then (p_at at time zone 'utc')::date
    when 'week' then date_trunc('week', p_at at time zone 'utc')::date
    when 'all' then date '1970-01-01'
  end;
$$;

create function private.profile_json(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'display_name', display_name,
    'friend_code', friend_code,
    'is_public', is_public,
    'joined_at', created_at
  )
  from public.profiles where id = p_uid;
$$;

revoke all on all functions in schema private from public, anon, authenticated;

-- ─── Joining and leaving ────────────────────────────────────────────────────────

create function public.get_my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.profile_json(auth.uid());
$$;

create function public.join_leaderboard(p_display_name text, p_is_public boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_name text := private.clean_name(p_display_name);
begin
  if v_uid is null then
    raise exception 'NOT_SIGNED_IN';
  end if;
  insert into public.profiles (id, display_name, friend_code, is_public)
  values (v_uid, v_name, private.new_friend_code(), coalesce(p_is_public, false))
  on conflict (id) do update set display_name = excluded.display_name, is_public = excluded.is_public;
  return private.profile_json(v_uid);
end;
$$;

create function public.update_my_profile(p_display_name text, p_is_public boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.member();
begin
  update public.profiles
  set display_name = private.clean_name(p_display_name), is_public = coalesce(p_is_public, false)
  where id = v_uid;
  return private.profile_json(v_uid);
end;
$$;

/** Removes the account and everything stored with it: sessions, totals and friendships. */
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'NOT_SIGNED_IN';
  end if;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

-- ─── Focus sessions ───────────────────────────────────────────────────────────

/**
 * Call when a focus session starts. The server notes its own time; the session can be
 * finished only after the planned minutes have really passed.
 */
create function public.start_focus_session(p_planned_minutes integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.member();
  v_id uuid;
begin
  if p_planned_minutes is null or p_planned_minutes < 5 or p_planned_minutes > 120 then
    raise exception 'BAD_LENGTH';
  end if;
  -- One at a time per person, also when two requests arrive together.
  perform 1 from public.profiles where id = v_uid for update;
  if (select count(*) from public.focus_sessions
      where user_id = v_uid and started_at > now() - interval '1 hour') >= 20 then
    raise exception 'TOO_MANY_STARTS';
  end if;
  update public.focus_sessions set status = 'cancelled' where user_id = v_uid and status = 'open';
  insert into public.focus_sessions (user_id, planned_minutes) values (v_uid, p_planned_minutes)
  returning id into v_id;
  return v_id;
end;
$$;

/** Call when a session is abandoned, so it can't be finished later. */
create function public.cancel_focus_session() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.member();
begin
  update public.focus_sessions set status = 'cancelled' where user_id = v_uid and status = 'open';
end;
$$;

/**
 * Call when a session ends. Counts the planned minutes if that much time has passed since
 * the server saw it start. At most 6 hours a day count, so the board can't be won by
 * leaving a timer running all day. Safe to call twice: the second call changes nothing.
 */
create function public.complete_focus_session(p_session_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.member();
  v_session public.focus_sessions;
  v_planned interval;
  v_ended timestamptz;
  v_day date;
  v_today integer;
  v_counted integer;
  v_period text;
  c_daily_cap constant integer := 360;
begin
  perform 1 from public.profiles where id = v_uid for update;
  select * into v_session from public.focus_sessions
  where id = p_session_id and user_id = v_uid for update;
  if not found then
    raise exception 'NO_SESSION';
  end if;
  if v_session.status = 'completed' then
    return jsonb_build_object('status', 'completed', 'counted_minutes', v_session.counted_minutes);
  end if;
  if v_session.status <> 'open' then
    return jsonb_build_object('status', v_session.status, 'counted_minutes', 0);
  end if;

  v_planned := make_interval(mins => v_session.planned_minutes);
  -- Half a minute of slack for a slow connection when it started.
  if now() < v_session.started_at + v_planned - interval '30 seconds' then
    raise exception 'TOO_EARLY';
  end if;
  -- A session can be reported late, for example after being offline, but not days later.
  if now() > v_session.started_at + v_planned + interval '12 hours' then
    update public.focus_sessions set status = 'expired' where id = v_session.id;
    return jsonb_build_object('status', 'expired', 'counted_minutes', 0);
  end if;

  v_ended := v_session.started_at + v_planned;
  v_day := private.period_start('day', v_ended);
  select coalesce(max(minutes), 0) into v_today from public.period_totals
  where kind = 'day' and period_start = v_day and user_id = v_uid;
  v_counted := greatest(0, least(v_session.planned_minutes, c_daily_cap - v_today));

  update public.focus_sessions
  set status = 'completed', completed_at = now(), counted_minutes = v_counted
  where id = v_session.id;

  if v_counted > 0 then
    foreach v_period in array array['day', 'week', 'all'] loop
      insert into public.period_totals (kind, period_start, user_id, minutes, sessions)
      values (v_period, private.period_start(v_period, v_ended), v_uid, v_counted, 1)
      on conflict (kind, period_start, user_id) do update
      set minutes = public.period_totals.minutes + excluded.minutes,
          sessions = public.period_totals.sessions + 1,
          reached_at = now();
    end loop;
  end if;

  return jsonb_build_object(
    'status', 'completed',
    'counted_minutes', v_counted,
    'daily_limit_reached', v_today + v_counted >= c_daily_cap
  );
end;
$$;

-- ─── Boards ───────────────────────────────────────────────────────────────────

/**
 * One page of a board, with the caller's own place.
 * p_scope: 'global' (people who chose to be public) or 'friends' (the caller and their friends).
 * p_period: 'day', 'week' or 'all'.
 */
create function public.get_leaderboard(
  p_scope text,
  p_period text,
  p_limit integer default 20,
  p_offset integer default 0
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.member();
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_offset integer := least(greatest(coalesce(p_offset, 0), 0), 1000);
  v_start date;
  v_ends timestamptz;
  v_public boolean;
  v_entries jsonb;
  v_total integer;
  v_minutes integer := 0;
  v_sessions integer := 0;
  v_reached timestamptz;
  v_rank integer;
  v_next integer;
begin
  if p_scope not in ('global', 'friends') or p_period not in ('day', 'week', 'all') then
    raise exception 'BAD_BOARD';
  end if;
  v_start := private.period_start(p_period, now());
  v_ends := case p_period
    when 'day' then (v_start + 1)::timestamp at time zone 'utc'
    when 'week' then (v_start + 7)::timestamp at time zone 'utc'
  end;
  select is_public into v_public from public.profiles where id = v_uid;
  select minutes, sessions, reached_at into v_minutes, v_sessions, v_reached
  from public.period_totals where kind = p_period and period_start = v_start and user_id = v_uid;
  v_minutes := coalesce(v_minutes, 0);
  v_sessions := coalesce(v_sessions, 0);

  if p_scope = 'global' then
    select coalesce(jsonb_agg(jsonb_build_object(
             'rank', v_offset + page.position, 'name', page.display_name,
             'minutes', page.minutes, 'sessions', page.sessions, 'me', page.user_id = v_uid
           ) order by page.position), '[]'::jsonb)
    into v_entries
    from (
      -- Numbered after the page is cut, so reading a page never walks the whole board.
      select row_number() over (order by rows.minutes desc, rows.reached_at, rows.user_id) as position, rows.*
      from (
        select t.user_id, p.display_name, t.minutes, t.sessions, t.reached_at
        from public.period_totals t
        join public.profiles p on p.id = t.user_id
        where t.kind = p_period and t.period_start = v_start and t.minutes > 0 and p.is_public
        order by t.minutes desc, t.reached_at, t.user_id
        limit v_limit offset v_offset
      ) rows
    ) page;

    select count(*) into v_total
    from public.period_totals t join public.profiles p on p.id = t.user_id
    where t.kind = p_period and t.period_start = v_start and t.minutes > 0 and p.is_public;

    if v_public and v_minutes > 0 then
      select count(*) + 1 into v_rank
      from public.period_totals t join public.profiles p on p.id = t.user_id
      where t.kind = p_period and t.period_start = v_start and p.is_public
        and (t.minutes > v_minutes or (t.minutes = v_minutes and t.reached_at < v_reached)
             or (t.minutes = v_minutes and t.reached_at = v_reached and t.user_id < v_uid));
      -- The person one place above, who may have the same total and have reached it first.
      select t.minutes into v_next
      from public.period_totals t join public.profiles p on p.id = t.user_id
      where t.kind = p_period and t.period_start = v_start and p.is_public
        and (t.minutes > v_minutes or (t.minutes = v_minutes and t.reached_at < v_reached)
             or (t.minutes = v_minutes and t.reached_at = v_reached and t.user_id < v_uid))
      order by t.minutes, t.reached_at desc, t.user_id desc
      limit 1;
    end if;
  else
    with circle as (
      select v_uid as user_id
      union
      select case when f.requester = v_uid then f.addressee else f.requester end
      from public.friendships f
      where f.status = 'accepted' and (f.requester = v_uid or f.addressee = v_uid)
    ),
    ranked as (
      select c.user_id, p.display_name, coalesce(t.minutes, 0) as minutes, coalesce(t.sessions, 0) as sessions,
             row_number() over board as position,
             lag(coalesce(t.minutes, 0)) over board as above
      from circle c
      join public.profiles p on p.id = c.user_id
      left join public.period_totals t
        on t.user_id = c.user_id and t.kind = p_period and t.period_start = v_start
      window board as (order by coalesce(t.minutes, 0) desc, t.reached_at nulls last, p.display_name, c.user_id)
    )
    select
      coalesce(jsonb_agg(jsonb_build_object(
        'rank', r.position, 'name', r.display_name, 'minutes', r.minutes,
        'sessions', r.sessions, 'me', r.user_id = v_uid
      ) order by r.position) filter (where r.position > v_offset and r.position <= v_offset + v_limit), '[]'::jsonb),
      count(*),
      max(r.position) filter (where r.user_id = v_uid),
      max(r.above) filter (where r.user_id = v_uid)
    into v_entries, v_total, v_rank, v_next
    from ranked r;
  end if;

  return jsonb_build_object(
    'scope', p_scope,
    'period', p_period,
    'ends_at', v_ends,
    'entries', v_entries,
    'total', v_total,
    'me', jsonb_build_object(
      'rank', v_rank, 'minutes', v_minutes, 'sessions', v_sessions,
      'next_minutes', v_next, 'is_public', v_public
    )
  );
end;
$$;

-- ─── Friends ──────────────────────────────────────────────────────────────────

/** Ask someone to be a friend, by the code they shared. Friends see each other's totals. */
create function public.send_friend_request(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.member();
  v_other public.profiles;
  v_existing public.friendships;
begin
  select * into v_other from public.profiles
  where friend_code = upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
  if not found then
    raise exception 'CODE_NOT_FOUND';
  end if;
  if v_other.id = v_uid then
    raise exception 'CODE_IS_YOURS';
  end if;

  select * into v_existing from public.friendships
  where least(requester, addressee) = least(v_uid, v_other.id)
    and greatest(requester, addressee) = greatest(v_uid, v_other.id);
  if found then
    if v_existing.status = 'accepted' then
      raise exception 'ALREADY_FRIENDS';
    end if;
    if v_existing.requester = v_uid then
      raise exception 'ALREADY_SENT';
    end if;
    -- They had already asked, so this is a yes.
    update public.friendships set status = 'accepted' where id = v_existing.id;
    return jsonb_build_object('status', 'friend', 'name', v_other.display_name);
  end if;

  if (select count(*) from public.friendships where requester = v_uid and status = 'pending') >= 20 then
    raise exception 'TOO_MANY_REQUESTS';
  end if;
  if (select count(*) from public.friendships
      where status = 'accepted' and (requester = v_uid or addressee = v_uid)) >= 100 then
    raise exception 'TOO_MANY_FRIENDS';
  end if;

  insert into public.friendships (requester, addressee) values (v_uid, v_other.id);
  return jsonb_build_object('status', 'outgoing', 'name', v_other.display_name);
end;
$$;

create function public.respond_friend_request(p_friendship_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.member();
begin
  if p_accept then
    update public.friendships set status = 'accepted'
    where id = p_friendship_id and addressee = v_uid and status = 'pending';
  else
    delete from public.friendships
    where id = p_friendship_id and addressee = v_uid and status = 'pending';
  end if;
  if not found then
    raise exception 'NO_REQUEST';
  end if;
end;
$$;

/** Ends a friendship, or takes back a request. Either person can do it. */
create function public.remove_friend(p_friendship_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.member();
begin
  delete from public.friendships
  where id = p_friendship_id and (requester = v_uid or addressee = v_uid);
  if not found then
    raise exception 'NO_FRIEND';
  end if;
end;
$$;

create function public.list_friends() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', f.id,
    'name', p.display_name,
    'status', case
      when f.status = 'accepted' then 'friend'
      when f.requester = private.member() then 'outgoing'
      else 'incoming'
    end
  ) order by f.status desc, p.display_name), '[]'::jsonb)
  from public.friendships f
  join public.profiles p
    on p.id = case when f.requester = private.member() then f.addressee else f.requester end
  where f.requester = private.member() or f.addressee = private.member();
$$;

-- Only signed-in people can call these, and never the helpers in `private`.
revoke all on function
  public.get_my_profile(),
  public.join_leaderboard(text, boolean),
  public.update_my_profile(text, boolean),
  public.delete_my_account(),
  public.start_focus_session(integer),
  public.cancel_focus_session(),
  public.complete_focus_session(uuid),
  public.get_leaderboard(text, text, integer, integer),
  public.send_friend_request(text),
  public.respond_friend_request(uuid, boolean),
  public.remove_friend(uuid),
  public.list_friends()
from public, anon;
grant execute on function
  public.get_my_profile(),
  public.join_leaderboard(text, boolean),
  public.update_my_profile(text, boolean),
  public.delete_my_account(),
  public.start_focus_session(integer),
  public.cancel_focus_session(),
  public.complete_focus_session(uuid),
  public.get_leaderboard(text, text, integer, integer),
  public.send_friend_request(text),
  public.respond_friend_request(uuid, boolean),
  public.remove_friend(uuid),
  public.list_friends()
to authenticated;
