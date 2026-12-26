// A real Postgres, in memory, set up the way Supabase sets one up: the same roles, the same
// default permissions and an `auth.uid()` that reads the signed-in person from the request.
// The leaderboard migration is then applied unchanged.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const here = dirname(fileURLToPath(import.meta.url));
const migrations = join(here, '..', 'migrations');

const SUPABASE_BASICS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    is_anonymous boolean not null default true,
    created_at timestamptz not null default now()
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid
  $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

export async function createDatabase() {
  const db = new PGlite();
  await db.exec(SUPABASE_BASICS);
  for (const file of readdirSync(migrations).sort()) {
    await db.exec(readFileSync(join(migrations, file), 'utf8'));
  }

  /** Runs one request as a person, the way the API does: its own transaction, their role. */
  async function request(userId, role, run) {
    return db.transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [
        JSON.stringify(userId ? { sub: userId, role } : { role }),
      ]);
      return run(tx);
    });
  }

  return {
    db,
    /** A new sign-in, with nothing else: what an anonymous sign-in creates. */
    async signUp() {
      const { rows } = await db.query('insert into auth.users default values returning id');
      return rows[0].id;
    },
    /** Calls a function as a signed-in person and returns what it returns. */
    async call(userId, fn, args = {}) {
      const names = Object.keys(args);
      const list = names.map((name, i) => `${name} => $${i + 1}`).join(', ');
      const { rows } = await request(userId, 'authenticated', (tx) =>
        tx.query(`select public.${fn}(${list}) as result`, names.map((name) => args[name])),
      );
      return rows[0].result;
    },
    /** Runs any SQL as a signed-in person: what a changed app could try. */
    async sql(userId, text, params = [], role = 'authenticated') {
      const { rows, affectedRows } = await request(userId, role, (tx) => tx.query(text, params));
      return { rows, affectedRows };
    },
    /** Moves a running session back in time, which stands in for waiting. Only the database owner can. */
    async wait(sessionId, minutes) {
      await db.query(`update public.focus_sessions set started_at = started_at - make_interval(mins => $2) where id = $1`, [
        sessionId,
        minutes,
      ]);
    },
    admin: (text, params = []) => db.query(text, params),
  };
}

/** The error code a function raised, or 'no error'. */
export async function codeOf(promise) {
  try {
    await promise;
    return 'no error';
  } catch (error) {
    return error.message;
  }
}
