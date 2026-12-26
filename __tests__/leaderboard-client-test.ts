import AsyncStorage from '@react-native-async-storage/async-storage';

const URL = 'https://example.test';
const SIGN_IN_KEY = 'nexara-leaderboard-sign-in';

type Reply = { status: number; body?: unknown };
type Sent = { url: string; headers: Record<string, string>; body: Record<string, unknown> };

/** Loads the leaderboard code as if the app had been built with a server configured. */
function load() {
  jest.resetModules();
  process.env.EXPO_PUBLIC_SUPABASE_URL = URL;
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'public-key';
  /* eslint-disable @typescript-eslint/no-require-imports */
  return {
    // The same saved data the freshly loaded code uses.
    storage: ((m: { default?: typeof AsyncStorage }) => m.default ?? (m as typeof AsyncStorage))(
      require('@react-native-async-storage/async-storage'),
    ),
    client: require('../src/services/leaderboard/client') as typeof import('../src/services/leaderboard/client'),
    ranked: require('../src/services/leaderboard/rankedSessions') as typeof import('../src/services/leaderboard/rankedSessions'),
    store: (require('../src/stores/leaderboardStore') as typeof import('../src/stores/leaderboardStore')).useLeaderboardStore,
  };
  /* eslint-enable @typescript-eslint/no-require-imports */
}

function server(answer: (sent: Sent) => Reply) {
  const sent: Sent[] = [];
  globalThis.fetch = jest.fn(async (url: string, init: { headers: Record<string, string>; body: string }) => {
    const request = { url: url.replace(URL, ''), headers: init.headers, body: JSON.parse(init.body) };
    sent.push(request);
    const { status, body } = answer(request);
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  }) as unknown as typeof fetch;
  return sent;
}

const signIn = (n: number) => ({ status: 200, body: { access_token: `access-${n}`, refresh_token: `refresh-${n}`, expires_in: 3600 } });
const PROFILE = { display_name: 'Asha', friend_code: 'ABCD1234', is_public: false, joined_at: '' };
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('talking to the leaderboard server', () => {
  const realFetch = globalThis.fetch;
  beforeEach(() => AsyncStorage.clear());
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('signs in once, anonymously, then calls functions as that person', async () => {
    const { client } = load();
    const sent = server((r) => (r.url.startsWith('/auth') ? signIn(1) : { status: 200, body: { ok: true } }));
    const [a, b] = await Promise.all([client.call('get_my_profile'), client.call('list_friends')]);
    expect([a, b]).toEqual([{ ok: true }, { ok: true }]);
    expect(sent.filter((r) => r.url === '/auth/v1/signup')).toHaveLength(1);
    expect(sent[0].body).toEqual({ data: {}, gotrue_meta_security: {} });
    const rpc = sent.find((r) => r.url === '/rest/v1/rpc/get_my_profile');
    expect(rpc?.headers).toMatchObject({ apikey: 'public-key', Authorization: 'Bearer access-1' });
    expect(await client.hasSignIn()).toBe(true);
  });

  it('refreshes a sign-in that is about to run out, and not one that is fine', async () => {
    const { client, storage } = load();
    let n = 0;
    const sent = server((r) => (r.url.startsWith('/auth') ? signIn((n += 1)) : { status: 204 }));
    await client.call('cancel_focus_session');
    await client.call('cancel_focus_session');
    expect(sent.filter((r) => r.url.startsWith('/auth'))).toHaveLength(1);

    const saved = JSON.parse((await storage.getItem(SIGN_IN_KEY)) as string);
    await storage.setItem(SIGN_IN_KEY, JSON.stringify({ ...saved, expiresAt: Date.now() + 5000 }));
    await client.call('cancel_focus_session');
    const refresh = sent.find((r) => r.url === '/auth/v1/token?grant_type=refresh_token');
    expect(refresh?.body).toEqual({ refresh_token: 'refresh-1' });
    expect(sent[sent.length - 1].headers.Authorization).toBe('Bearer access-2');
  });

  it('tries once more with a new sign-in when the server refuses the old one', async () => {
    const { client } = load();
    let n = 0;
    const sent = server((r) => {
      if (r.url.startsWith('/auth')) return signIn((n += 1));
      return r.headers.Authorization === 'Bearer access-1' ? { status: 401, body: {} } : { status: 200, body: 'fine' };
    });
    expect(await client.call('get_my_profile')).toBe('fine');
    expect(sent.map((r) => r.url)).toEqual([
      '/auth/v1/signup', '/rest/v1/rpc/get_my_profile', '/auth/v1/token?grant_type=refresh_token', '/rest/v1/rpc/get_my_profile',
    ]);
  });

  it("passes on the server's own reasons and hides everything else", async () => {
    const { client } = load();
    let message = 'TOO_EARLY';
    server((r) => (r.url.startsWith('/auth') ? signIn(1) : { status: 400, body: { code: 'P0001', message } }));
    await expect(client.call('complete_focus_session')).rejects.toThrow('TOO_EARLY');
    message = 'relation "public.profiles" does not exist';
    await expect(client.call('get_my_profile')).rejects.toThrow('OFFLINE');
  });

  it('says so when the server cannot be reached or is not set up for sign-ins', async () => {
    const { client } = load();
    globalThis.fetch = jest.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    await expect(client.call('get_my_profile')).rejects.toThrow('OFFLINE');
    server(() => ({ status: 422, body: { msg: 'Anonymous sign-ins are disabled' } }));
    await expect(client.call('get_my_profile')).rejects.toThrow('UNAVAILABLE');
    server(() => ({ status: 503, body: {} }));
    await expect(client.call('get_my_profile')).rejects.toThrow('OFFLINE');
  });

  it('goes back to "not joined" when the account no longer exists', async () => {
    const { client, store, storage } = load();
    server((r) => (r.url === '/auth/v1/signup' ? signIn(1) : { status: 200, body: null }));
    await client.call('get_my_profile');
    store.getState().setProfile(PROFILE);
    const saved = JSON.parse((await storage.getItem(SIGN_IN_KEY)) as string);
    await storage.setItem(SIGN_IN_KEY, JSON.stringify({ ...saved, expiresAt: 0 }));
    server(() => ({ status: 400, body: { error: 'invalid_grant' } }));
    await expect(client.call('get_leaderboard')).rejects.toThrow('SIGNED_OUT');
    expect(store.getState().profile).toBeNull();
    expect(await client.hasSignIn()).toBe(false);
  });
});

describe('reporting focus sessions', () => {
  const realFetch = globalThis.fetch;
  beforeEach(() => AsyncStorage.clear());
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('sends nothing for someone who has not joined', async () => {
    const { ranked } = load();
    const sent = server(() => ({ status: 200, body: 'x' }));
    ranked.rankedSessionStarted(25);
    ranked.rankedSessionFinished(Date.now());
    ranked.rankedSessionAbandoned();
    await ranked.reportFinishedSessions();
    await flush();
    expect(sent).toHaveLength(0);
  });

  it('tells the server when a session starts and when it ends', async () => {
    const { ranked, store } = load();
    store.getState().setProfile(PROFILE);
    const sent = server((r) => {
      if (r.url.startsWith('/auth')) return signIn(1);
      if (r.url.endsWith('start_focus_session')) return { status: 200, body: 'session-1' };
      return { status: 200, body: { status: 'completed', counted_minutes: 25 } };
    });
    ranked.rankedSessionStarted(25);
    await flush();
    await flush();
    expect(store.getState().openSessionId).toBe('session-1');
    expect(sent[sent.length - 1].body).toEqual({ p_planned_minutes: 25 });

    ranked.rankedSessionFinished(Date.now());
    await ranked.reportFinishedSessions();
    expect(sent[sent.length - 1]).toMatchObject({ url: '/rest/v1/rpc/complete_focus_session', body: { p_session_id: 'session-1' } });
    expect(store.getState()).toMatchObject({ openSessionId: null, unreported: [], countedSessions: 1 });
  });

  it('never sends what the session was about', async () => {
    const { ranked, store } = load();
    store.getState().setProfile(PROFILE);
    const sent = server((r) => (r.url.startsWith('/auth') ? signIn(1) : { status: 200, body: 'session-1' }));
    ranked.rankedSessionStarted(25);
    await flush();
    await flush();
    expect(JSON.stringify(sent)).not.toMatch(/label|title|note/i);
  });

  it('keeps a session to report later when the server is not ready or not reachable', async () => {
    const { ranked, store } = load();
    store.getState().setProfile(PROFILE);
    store.getState().setOpenSession('session-1');
    let reply: Reply = { status: 400, body: { message: 'TOO_EARLY' } };
    server((r) => (r.url.startsWith('/auth') ? signIn(1) : reply));
    ranked.rankedSessionFinished(Date.now());
    await ranked.reportFinishedSessions();
    expect(store.getState().unreported.map((s) => s.id)).toEqual(['session-1']);

    reply = { status: 200, body: { status: 'completed', counted_minutes: 25 } };
    await ranked.reportFinishedSessions();
    expect(store.getState()).toMatchObject({ unreported: [], countedSessions: 1 });
  });

  it('drops a session the server does not know, and one it would no longer accept', async () => {
    const { ranked, store } = load();
    store.getState().setProfile(PROFILE);
    store.getState().setOpenSession('unknown');
    server((r) => (r.url.startsWith('/auth') ? signIn(1) : { status: 400, body: { message: 'NO_SESSION' } }));
    ranked.rankedSessionFinished(Date.now());
    await ranked.reportFinishedSessions();
    expect(store.getState()).toMatchObject({ unreported: [], countedSessions: 0 });

    store.setState({ unreported: [{ id: 'old', endedAt: Date.now() - 13 * 3_600_000 }] });
    expect(store.getState().finishOpenSession(Date.now())).toEqual([]);
  });

  it('does not rank a session started offline, or one outside the allowed lengths', async () => {
    const { ranked, store } = load();
    store.getState().setProfile(PROFILE);
    globalThis.fetch = jest.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    ranked.rankedSessionStarted(25);
    await flush();
    await flush();
    expect(store.getState().openSessionId).toBeNull();
    const sent = server(() => ({ status: 200, body: 'x' }));
    ranked.rankedSessionStarted(180);
    await flush();
    expect(sent).toHaveLength(0);
  });
});

describe('wording on the board', () => {
  /* eslint-disable-next-line @typescript-eslint/no-require-imports */
  const { ordinal, timeLeft } = require('../src/services/leaderboard/format') as typeof import('../src/services/leaderboard/format');

  it('names places', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual([
      '1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st', '111th',
    ]);
  });

  it('says how long is left', () => {
    const now = Date.UTC(2026, 0, 1, 12, 0);
    const at = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
    expect([timeLeft(at(42), now), timeLeft(at(372), now), timeLeft(at(3240), now), timeLeft(at(-5), now)]).toEqual([
      '42 min', '6h 12m', '2d 6h', '0 min',
    ]);
  });
});
