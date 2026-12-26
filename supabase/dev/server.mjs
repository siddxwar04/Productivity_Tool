// A stand-in for Supabase, for building and testing the leaderboard on one computer.
//
//   node supabase/dev/server.mjs            then build the app with
//   EXPO_PUBLIC_SUPABASE_URL=http://localhost:54321  EXPO_PUBLIC_SUPABASE_ANON_KEY=dev
//
// It answers the three kinds of request the app makes (anonymous sign-in, refreshing a
// sign-in, calling a function) and runs the real migration on a real Postgres in memory,
// so the rules being tested are the ones that ship. Nothing here is used in production,
// and everything is forgotten when it stops.
//
// POST /dev/skip {"minutes": 25} moves the caller's running session back in time, which
// stands in for waiting, and POST /dev/reset empties the database. They exist only here;
// the real server has no such thing.
import { createHmac, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { createDatabase } from '../tests/database.mjs';

const PORT = Number(process.env.PORT ?? 54321);
const SECRET = 'local-development-only';
const HOUR = 3600;

const store = await createDatabase();
const refreshTokens = new Map();

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const sign = (text) => createHmac('sha256', SECRET).update(text).digest('base64url');

function token(userId) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({
    sub: userId, role: 'authenticated', aud: 'authenticated', is_anonymous: true, iat: now, exp: now + HOUR,
  })}`;
  return `${body}.${sign(body)}`;
}

/** The signed-in person, or null if the request carries no valid sign-in. */
function whoIs(request) {
  const [, jwt = ''] = (request.headers.authorization ?? '').split(' ');
  const [head, payload, signature] = jwt.split('.');
  if (!signature || sign(`${head}.${payload}`) !== signature) return null;
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
  return claims.exp > Date.now() / 1000 ? claims.sub : null;
}

function session(userId) {
  const refresh = randomUUID();
  refreshTokens.set(refresh, userId);
  const now = new Date().toISOString();
  return {
    access_token: token(userId),
    token_type: 'bearer',
    expires_in: HOUR,
    expires_at: Math.floor(Date.now() / 1000) + HOUR,
    refresh_token: refresh,
    user: {
      id: userId, aud: 'authenticated', role: 'authenticated', is_anonymous: true,
      app_metadata: {}, user_metadata: {}, identities: [], created_at: now, updated_at: now,
    },
  };
}

async function body(request) {
  let text = '';
  for await (const chunk of request) text += chunk;
  return text ? JSON.parse(text) : {};
}

async function route(request, url) {
  if (url.pathname === '/auth/v1/signup' && request.method === 'POST') {
    return [200, session(await store.signUp())];
  }
  if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'refresh_token') {
    const { refresh_token: refresh } = await body(request);
    const userId = refreshTokens.get(refresh);
    if (!userId) return [400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' }];
    refreshTokens.delete(refresh);
    return [200, session(userId)];
  }
  if (url.pathname === '/auth/v1/user') {
    const userId = whoIs(request);
    return userId ? [200, session(userId).user] : [401, { message: 'invalid JWT' }];
  }
  if (url.pathname === '/auth/v1/logout') return [204, null];

  const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname);
  if (rpc && request.method === 'POST') {
    const userId = whoIs(request);
    if (!userId) return [401, { code: 'PGRST301', message: 'JWT expired', details: null, hint: null }];
    try {
      const result = await store.call(userId, rpc[1], await body(request));
      return result === null || result === undefined || result === '' ? [204, null] : [200, result];
    } catch (error) {
      return [400, { code: error.code ?? 'P0001', message: error.message, details: null, hint: null }];
    }
  }

  if (url.pathname === '/dev/skip' && request.method === 'POST') {
    const userId = whoIs(request);
    if (!userId) return [401, { message: 'not signed in' }];
    const { minutes } = await body(request);
    const { affectedRows } = await store.admin(
      `update public.focus_sessions set started_at = started_at - make_interval(mins => $2) where user_id = $1 and status = 'open'`,
      [userId, minutes],
    );
    return [200, { sessions_moved: affectedRows }];
  }
  if (url.pathname === '/dev/reset' && request.method === 'POST') {
    await store.admin('truncate auth.users cascade');
    refreshTokens.clear();
    return [200, { reset: true }];
  }
  return [404, { message: `No such route: ${request.method} ${url.pathname}` }];
}

createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', request.headers['access-control-request-headers'] ?? '*');
  if (request.method === 'OPTIONS') return response.writeHead(204).end();
  let status = 500;
  let result = { message: 'The stand-in server failed' };
  try {
    [status, result] = await route(request, new URL(request.url, `http://localhost:${PORT}`));
  } catch (error) {
    console.error(error);
  }
  if (status === 204) return response.writeHead(204).end();
  response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(result));
}).listen(PORT, () => console.log(`Stand-in for Supabase on http://localhost:${PORT}`));
