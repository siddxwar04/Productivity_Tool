import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { codeOf, createDatabase } from './database.mjs';

let s;
beforeEach(async () => {
  s = await createDatabase();
});

async function member(name, isPublic = true) {
  const id = await s.signUp();
  const profile = await s.call(id, 'join_leaderboard', { p_display_name: name, p_is_public: isPublic });
  return { id, name, code: profile.friend_code };
}

/** A whole session: start, let the time pass, finish. Returns what the server counted. */
async function focus(person, minutes = 25) {
  const id = await s.call(person.id, 'start_focus_session', { p_planned_minutes: minutes });
  await s.wait(id, minutes);
  return s.call(person.id, 'complete_focus_session', { p_session_id: id });
}

const board = (person, scope = 'global', period = 'day', page = {}) =>
  s.call(person.id, 'get_leaderboard', { p_scope: scope, p_period: period, ...page });

async function befriend(a, b) {
  await s.call(a.id, 'send_friend_request', { p_code: b.code });
  const incoming = (await s.call(b.id, 'list_friends')).find((f) => f.status === 'incoming');
  await s.call(b.id, 'respond_friend_request', { p_friendship_id: incoming.id, p_accept: true });
}

describe('joining', () => {
  it('gives each person a name, a friend code and a private start', async () => {
    const id = await s.signUp();
    assert.equal(await s.call(id, 'get_my_profile'), null);
    const profile = await s.call(id, 'join_leaderboard', { p_display_name: '  Asha   Rao ' });
    assert.equal(profile.display_name, 'Asha Rao');
    assert.equal(profile.is_public, false);
    assert.match(profile.friend_code, /^[0-9A-F]{8}$/);
  });

  it('refuses names that are too short, too long, or look like an address or markup', async () => {
    const id = await s.signUp();
    const join = (name) => codeOf(s.call(id, 'join_leaderboard', { p_display_name: name }));
    assert.equal(await join('A'), 'NAME_LENGTH');
    assert.equal(await join('x'.repeat(21)), 'NAME_LENGTH');
    assert.equal(await join('me@mail.com'), 'NAME_CHARACTERS');
    assert.equal(await join('<b>Top</b>'), 'NAME_CHARACTERS');
    assert.equal(await join('http://x.co'), 'NAME_CHARACTERS');
  });

  it('needs a sign-in, and a joined account for everything else', async () => {
    assert.match(await codeOf(s.sql(null, 'select public.get_leaderboard($1, $2)', ['global', 'day'], 'anon')), /permission denied/);
    const id = await s.signUp();
    assert.equal(await codeOf(s.call(id, 'start_focus_session', { p_planned_minutes: 25 })), 'NOT_JOINED');
    assert.equal(await codeOf(s.call(id, 'get_leaderboard', { p_scope: 'global', p_period: 'day' })), 'NOT_JOINED');
  });
});

describe('what counts as a focus session', () => {
  it('counts a session once the planned time has really passed', async () => {
    const asha = await member('Asha');
    assert.deepEqual(await focus(asha, 25), { status: 'completed', counted_minutes: 25, daily_limit_reached: false });
    for (const period of ['day', 'week', 'all']) {
      assert.equal((await board(asha, 'global', period)).me.minutes, 25);
    }
  });

  it('refuses to finish a session early', async () => {
    const asha = await member('Asha');
    const id = await s.call(asha.id, 'start_focus_session', { p_planned_minutes: 25 });
    assert.equal(await codeOf(s.call(asha.id, 'complete_focus_session', { p_session_id: id })), 'TOO_EARLY');
    await s.wait(id, 20);
    assert.equal(await codeOf(s.call(asha.id, 'complete_focus_session', { p_session_id: id })), 'TOO_EARLY');
    assert.equal((await board(asha)).me.minutes, 0);
  });

  it('counts a session only once however often it is reported', async () => {
    const asha = await member('Asha');
    const id = await s.call(asha.id, 'start_focus_session', { p_planned_minutes: 25 });
    await s.wait(id, 25);
    await s.call(asha.id, 'complete_focus_session', { p_session_id: id });
    await s.call(asha.id, 'complete_focus_session', { p_session_id: id });
    assert.deepEqual((await board(asha)).me, { rank: 1, minutes: 25, sessions: 1, next_minutes: null, is_public: true });
  });

  it('refuses impossible lengths', async () => {
    const asha = await member('Asha');
    for (const minutes of [0, 4, 121, 6000, -30, null]) {
      assert.equal(await codeOf(s.call(asha.id, 'start_focus_session', { p_planned_minutes: minutes })), 'BAD_LENGTH');
    }
  });

  it('allows one running session, so time cannot be counted twice at once', async () => {
    const asha = await member('Asha');
    const first = await s.call(asha.id, 'start_focus_session', { p_planned_minutes: 60 });
    const second = await s.call(asha.id, 'start_focus_session', { p_planned_minutes: 60 });
    await s.wait(first, 60);
    await s.wait(second, 60);
    assert.deepEqual(await s.call(asha.id, 'complete_focus_session', { p_session_id: first }), { status: 'cancelled', counted_minutes: 0 });
    await s.call(asha.id, 'complete_focus_session', { p_session_id: second });
    assert.equal((await board(asha)).me.minutes, 60);
  });

  it('does not let one person finish another person\'s session', async () => {
    const asha = await member('Asha');
    const ravi = await member('Ravi');
    const id = await s.call(asha.id, 'start_focus_session', { p_planned_minutes: 25 });
    await s.wait(id, 25);
    assert.equal(await codeOf(s.call(ravi.id, 'complete_focus_session', { p_session_id: id })), 'NO_SESSION');
    assert.equal((await board(ravi)).me.minutes, 0);
  });

  it('counts at most 6 hours in a day', async () => {
    const asha = await member('Asha');
    const counted = [];
    for (let i = 0; i < 4; i += 1) counted.push((await focus(asha, 120)).counted_minutes);
    assert.deepEqual(counted, [120, 120, 120, 0]);
    assert.deepEqual((await board(asha)).me.minutes, 360);
    assert.equal((await board(asha, 'global', 'all')).me.sessions, 3);
  });

  it('counts only what is left of the day\'s limit', async () => {
    const asha = await member('Asha');
    for (let i = 0; i < 2; i += 1) await focus(asha, 120);
    await focus(asha, 100);
    assert.deepEqual(await focus(asha, 60), { status: 'completed', counted_minutes: 20, daily_limit_reached: true });
  });

  it('does not count a session reported more than 12 hours late', async () => {
    const asha = await member('Asha');
    const id = await s.call(asha.id, 'start_focus_session', { p_planned_minutes: 25 });
    await s.wait(id, 25 + 12 * 60 + 1);
    assert.deepEqual(await s.call(asha.id, 'complete_focus_session', { p_session_id: id }), { status: 'expired', counted_minutes: 0 });
    assert.equal((await board(asha, 'global', 'all')).me.minutes, 0);
  });

  it('does not count an abandoned session', async () => {
    const asha = await member('Asha');
    const id = await s.call(asha.id, 'start_focus_session', { p_planned_minutes: 25 });
    await s.call(asha.id, 'cancel_focus_session');
    await s.wait(id, 25);
    assert.equal((await s.call(asha.id, 'complete_focus_session', { p_session_id: id })).counted_minutes, 0);
  });

  it('refuses a flood of starts', async () => {
    const asha = await member('Asha');
    for (let i = 0; i < 20; i += 1) await s.call(asha.id, 'start_focus_session', { p_planned_minutes: 5 });
    assert.equal(await codeOf(s.call(asha.id, 'start_focus_session', { p_planned_minutes: 5 })), 'TOO_MANY_STARTS');
  });
});

describe('a changed app writing straight to the tables', () => {
  it('cannot add or change totals, sessions, profiles or friendships', async () => {
    const asha = await member('Asha');
    const ravi = await member('Ravi');
    await focus(asha, 25);
    const open = await s.call(asha.id, 'start_focus_session', { p_planned_minutes: 25 });
    const attempts = [
      [`insert into public.period_totals (kind, period_start, user_id, minutes, sessions) values ('all', '1970-01-01', $1, 99999, 1)`, [asha.id]],
      [`update public.period_totals set minutes = 99999 where user_id = $1`, [asha.id]],
      [`delete from public.period_totals where user_id = $1`, [ravi.id]],
      [`insert into public.focus_sessions (user_id, planned_minutes, started_at, status, counted_minutes) values ($1, 120, now() - interval '3 hours', 'completed', 120)`, [asha.id]],
      [`update public.focus_sessions set started_at = now() - interval '1 day' where id = $1`, [open]],
      [`update public.focus_sessions set counted_minutes = 5000 where user_id = $1`, [asha.id]],
      [`update public.profiles set is_public = true, display_name = 'Admin' where id = $1`, [ravi.id]],
      [`insert into public.friendships (requester, addressee, status) values ($1, $2, 'accepted')`, [asha.id, ravi.id]],
    ];
    for (const [text, params] of attempts) {
      assert.match(await codeOf(s.sql(asha.id, text, params)), /permission denied/, text);
    }
    assert.equal(await codeOf(s.call(asha.id, 'complete_focus_session', { p_session_id: open })), 'TOO_EARLY');
    assert.equal((await board(asha, 'global', 'all')).me.minutes, 25);
  });

  it('cannot call the internal helpers', async () => {
    const asha = await member('Asha');
    assert.match(await codeOf(s.sql(asha.id, `select private.new_friend_code()`)), /permission denied/);
    assert.match(await codeOf(s.sql(asha.id, `select private.profile_json($1)`, [asha.id])), /permission denied/);
  });
});

describe('what one person can see of another', () => {
  it('shows only your own rows in every table', async () => {
    const asha = await member('Asha');
    const ravi = await member('Ravi');
    const mina = await member('Mina');
    await focus(asha);
    await focus(ravi);
    await befriend(ravi, mina);
    for (const [table, mine] of [['profiles', 1], ['focus_sessions', 1], ['period_totals', 3], ['friendships', 0]]) {
      assert.equal((await s.sql(asha.id, `select * from public.${table}`)).rows.length, mine, table);
    }
    assert.equal((await s.sql(asha.id, `select friend_code from public.profiles where id = $1`, [ravi.id])).rows.length, 0);
  });

  it('puts only people who chose to be public on the global board, with a name and totals only', async () => {
    const asha = await member('Asha', true);
    const ravi = await member('Ravi', false);
    await focus(asha, 25);
    await focus(ravi, 50);
    const result = await board(asha);
    assert.deepEqual(result.entries, [{ rank: 1, name: 'Asha', minutes: 25, sessions: 1, me: true }]);
    assert.equal(result.total, 1);
    const text = JSON.stringify(await board(ravi));
    assert.equal(text.includes(asha.id) || text.includes(asha.code) || text.includes(ravi.code), false);
    assert.deepEqual((await board(ravi)).me, { rank: null, minutes: 50, sessions: 1, next_minutes: null, is_public: false });
  });

  it('shows friends to each other whether or not they are public, and nobody else', async () => {
    const asha = await member('Asha', false);
    const ravi = await member('Ravi', false);
    const mina = await member('Mina', false);
    await focus(asha, 25);
    await focus(ravi, 50);
    await focus(mina, 75);
    await befriend(asha, ravi);
    assert.deepEqual((await board(asha, 'friends')).entries.map((e) => [e.rank, e.name, e.minutes]), [[1, 'Ravi', 50], [2, 'Asha', 25]]);
    assert.deepEqual((await board(asha, 'friends')).me, { rank: 2, minutes: 25, sessions: 1, next_minutes: 50, is_public: false });
    assert.equal((await board(ravi, 'friends')).me.next_minutes, null);
    assert.deepEqual((await board(mina, 'friends')).entries.map((e) => e.name), ['Mina']);
  });

  it('shows nothing of someone who has only been asked', async () => {
    const asha = await member('Asha', false);
    const ravi = await member('Ravi', false);
    await focus(ravi, 50);
    await s.call(asha.id, 'send_friend_request', { p_code: ravi.code });
    assert.deepEqual((await board(asha, 'friends')).entries.map((e) => e.name), ['Asha']);
  });
});

describe('ranking', () => {
  it('orders by minutes, then by who got there first', async () => {
    const people = [];
    for (const [name, minutes] of [['Asha', 50], ['Ravi', 75], ['Mina', 50], ['Dev', 25], ['Zoya', 100]]) {
      const person = await member(name);
      await focus(person, minutes);
      people.push(person);
    }
    const [asha, , mina, dev] = people;
    const result = await board(dev);
    assert.deepEqual(result.entries.map((e) => [e.rank, e.name, e.minutes]), [
      [1, 'Zoya', 100], [2, 'Ravi', 75], [3, 'Asha', 50], [4, 'Mina', 50], [5, 'Dev', 25],
    ]);
    assert.equal(result.total, 5);
    assert.deepEqual(result.me, { rank: 5, minutes: 25, sessions: 1, next_minutes: 50, is_public: true });
    assert.equal((await board(asha)).me.rank, 3);
    // Mina is level with Asha, who got to 50 first.
    assert.deepEqual([(await board(mina)).me.rank, (await board(mina)).me.next_minutes], [4, 50]);
    assert.equal((await board(asha)).me.next_minutes, 75);
  });

  it('pages through a board without losing or repeating anyone', async () => {
    const people = [];
    for (let i = 0; i < 7; i += 1) {
      const person = await member(`Person ${i}`);
      await focus(person, 10 + i * 5);
      people.push(person);
    }
    const seen = [];
    for (let offset = 0; offset < 9; offset += 3) {
      const page = await board(people[0], 'global', 'day', { p_limit: 3, p_offset: offset });
      seen.push(...page.entries.map((e) => `${e.rank} ${e.name}`));
    }
    assert.deepEqual(seen, ['1 Person 6', '2 Person 5', '3 Person 4', '4 Person 3', '5 Person 2', '6 Person 1', '7 Person 0']);
    assert.equal((await board(people[0], 'global', 'day', { p_limit: 5000 })).entries.length, 7);
  });

  it('keeps today, this week and all time apart', async () => {
    const asha = await member('Asha');
    const ravi = await member('Ravi');
    await focus(asha, 100);
    // Asha's 100 minutes were on another day and week; only her all-time total still shows them.
    await s.admin(`update public.period_totals set period_start = period_start - 14 where user_id = $1 and kind in ('day', 'week')`, [asha.id]);
    await focus(asha, 25);
    await focus(ravi, 50);
    const names = async (period) => (await board(ravi, 'global', period)).entries.map((e) => `${e.name} ${e.minutes}`);
    assert.deepEqual(await names('day'), ['Ravi 50', 'Asha 25']);
    assert.deepEqual(await names('week'), ['Ravi 50', 'Asha 25']);
    assert.deepEqual(await names('all'), ['Asha 125', 'Ravi 50']);
  });

  it('says when the day and the week end, in UTC', async () => {
    const asha = await member('Asha');
    const now = new Date();
    const tomorrow = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    assert.equal(new Date((await board(asha, 'global', 'day')).ends_at).getTime(), tomorrow);
    const week = new Date((await board(asha, 'global', 'week')).ends_at);
    assert.equal(week.getUTCDay(), 1);
    assert.ok(week.getTime() > now.getTime() && week.getTime() <= now.getTime() + 7 * 86_400_000);
    assert.equal((await board(asha, 'global', 'all')).ends_at, null);
  });

  it('leaves the board the moment someone stops being public', async () => {
    const asha = await member('Asha');
    const ravi = await member('Ravi');
    await focus(asha, 25);
    await focus(ravi, 50);
    await s.call(ravi.id, 'update_my_profile', { p_display_name: 'Ravi', p_is_public: false });
    assert.deepEqual((await board(asha)).entries.map((e) => e.name), ['Asha']);
  });
});

describe('friends', () => {
  it('goes from asked to friends, and can be ended by either person', async () => {
    const asha = await member('Asha');
    const ravi = await member('Ravi');
    assert.deepEqual(await s.call(asha.id, 'send_friend_request', { p_code: ` ${ravi.code.toLowerCase()} ` }), { status: 'outgoing', name: 'Ravi' });
    assert.deepEqual((await s.call(asha.id, 'list_friends')).map((f) => [f.name, f.status]), [['Ravi', 'outgoing']]);
    const [request] = await s.call(ravi.id, 'list_friends');
    assert.deepEqual([request.name, request.status], ['Asha', 'incoming']);
    assert.equal(await codeOf(s.call(asha.id, 'respond_friend_request', { p_friendship_id: request.id, p_accept: true })), 'NO_REQUEST');
    await s.call(ravi.id, 'respond_friend_request', { p_friendship_id: request.id, p_accept: true });
    assert.deepEqual((await s.call(asha.id, 'list_friends')).map((f) => f.status), ['friend']);
    await s.call(asha.id, 'remove_friend', { p_friendship_id: request.id });
    assert.deepEqual(await s.call(ravi.id, 'list_friends'), []);
  });

  it('explains requests that cannot be made', async () => {
    const asha = await member('Asha');
    const ravi = await member('Ravi');
    const ask = (code) => codeOf(s.call(asha.id, 'send_friend_request', { p_code: code }));
    assert.equal(await ask('00000000'), 'CODE_NOT_FOUND');
    assert.equal(await ask(asha.code), 'CODE_IS_YOURS');
    assert.equal(await ask(ravi.code), 'no error');
    assert.equal(await ask(ravi.code), 'ALREADY_SENT');
    assert.deepEqual(await s.call(ravi.id, 'send_friend_request', { p_code: asha.code }), { status: 'friend', name: 'Asha' });
    assert.equal(await ask(ravi.code), 'ALREADY_FRIENDS');
  });

  it('does not let a stranger end or answer someone else\'s friendship', async () => {
    const asha = await member('Asha');
    const ravi = await member('Ravi');
    const mina = await member('Mina');
    await s.call(asha.id, 'send_friend_request', { p_code: ravi.code });
    const [request] = await s.call(ravi.id, 'list_friends');
    assert.equal(await codeOf(s.call(mina.id, 'respond_friend_request', { p_friendship_id: request.id, p_accept: true })), 'NO_REQUEST');
    assert.equal(await codeOf(s.call(mina.id, 'remove_friend', { p_friendship_id: request.id })), 'NO_FRIEND');
  });
});

describe('leaving', () => {
  it('removes the account and everything stored with it', async () => {
    const asha = await member('Asha');
    const ravi = await member('Ravi');
    await focus(asha, 25);
    await focus(ravi, 25);
    await befriend(asha, ravi);
    await s.call(asha.id, 'delete_my_account');
    for (const table of ['auth.users', 'public.profiles']) {
      assert.equal((await s.admin(`select 1 from ${table} where id = $1`, [asha.id])).rows.length, 0, table);
    }
    for (const table of ['focus_sessions', 'period_totals']) {
      assert.equal((await s.admin(`select 1 from public.${table} where user_id = $1`, [asha.id])).rows.length, 0, table);
    }
    assert.deepEqual(await s.call(ravi.id, 'list_friends'), []);
    assert.deepEqual((await board(ravi)).entries.map((e) => e.name), ['Ravi']);
  });
});
