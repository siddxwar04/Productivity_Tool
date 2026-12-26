import AsyncStorage from '@react-native-async-storage/async-storage';
import { withTimeout } from '../../utils/withTimeout';
import { LEADERBOARD_KEY, LEADERBOARD_URL, leaderboardAvailable } from './config';

/**
 * The few requests the leaderboard needs from Supabase: an anonymous sign-in, keeping that
 * sign-in fresh, and calling the server's functions.
 *
 * Done directly rather than with the Supabase library because the library is a sixth of the
 * app's size and checks its sign-in every 30 seconds for as long as the app is open. Here
 * nothing runs unless the person does something, and the sign-in is refreshed only when a
 * request is about to need it.
 */

const SIGN_IN_KEY = 'nexara-leaderboard-sign-in';
const REQUEST_TIMEOUT_MS = 10_000;
/** Refresh this long before the sign-in runs out, so a request never carries a stale one. */
const REFRESH_MARGIN_MS = 60_000;

interface SignIn {
  accessToken: string;
  refreshToken: string;
  /** On this device's clock. */
  expiresAt: number;
}

/**
 * What went wrong, as a short code. The server's own codes (TOO_EARLY, NAME_LENGTH and so on)
 * pass straight through. Added here: OFFLINE, UNAVAILABLE and SIGNED_OUT.
 */
export class LeaderboardError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'LeaderboardError';
  }
}

async function readSignIn(): Promise<SignIn | null> {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(SIGN_IN_KEY)) ?? 'null') as SignIn | null;
    return saved && saved.accessToken && saved.refreshToken ? saved : null;
  } catch {
    return null;
  }
}

/** Sends one request to the sign-in service and saves the sign-in it returns. */
async function requestSignIn(path: string, body: unknown): Promise<SignIn> {
  let response: Response;
  try {
    response = await fetch(`${LEADERBOARD_URL}/auth/v1/${path}`, {
      method: 'POST',
      headers: { apikey: LEADERBOARD_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new LeaderboardError('OFFLINE');
  }
  if (!response.ok) {
    // 4xx: the server understood and said no. Anything else is treated as not reachable.
    const refused = response.status >= 400 && response.status < 500 && response.status !== 429;
    if (!refused) throw new LeaderboardError('OFFLINE');
    throw new LeaderboardError(path === 'signup' ? 'UNAVAILABLE' : 'SIGNED_OUT');
  }
  const data = (await response.json()) as { access_token: string; refresh_token: string; expires_in: number };
  const signIn = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  await AsyncStorage.setItem(SIGN_IN_KEY, JSON.stringify(signIn));
  return signIn;
}

let pending: Promise<SignIn> | null = null;

/**
 * A sign-in that is good for at least the next minute. The first time, this creates an
 * anonymous account: no email and no password, just an identity the server can attach a
 * name and focus time to.
 */
function freshSignIn(forceRefresh = false): Promise<SignIn> {
  // One at a time: a refresh can only be used once, so two at once would cancel each other.
  pending ??= (async () => {
    // Read each time, because another tab may have refreshed it.
    const saved = await readSignIn();
    if (!saved) return requestSignIn('signup', { data: {}, gotrue_meta_security: {} });
    if (!forceRefresh && saved.expiresAt - Date.now() > REFRESH_MARGIN_MS) return saved;
    return requestSignIn('token?grant_type=refresh_token', { refresh_token: saved.refreshToken });
  })().finally(() => {
    pending = null;
  });
  return pending;
}

async function post(fn: string, args: Record<string, unknown>, signIn: SignIn): Promise<Response> {
  try {
    return await fetch(`${LEADERBOARD_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        apikey: LEADERBOARD_KEY,
        Authorization: `Bearer ${signIn.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    });
  } catch {
    throw new LeaderboardError('OFFLINE');
  }
}

async function request<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (!leaderboardAvailable) throw new LeaderboardError('UNAVAILABLE');
  let response = await post(fn, args, await freshSignIn());
  // The sign-in was refused, for example because this device's clock is wrong. Try once with a new one.
  if (response.status === 401) response = await post(fn, args, await freshSignIn(true));
  if (response.status === 401) throw new LeaderboardError('SIGNED_OUT');
  if (response.status === 204) return null as T;
  const data: unknown = await response.json().catch(() => null);
  if (response.ok) return data as T;
  const message = (data as { message?: unknown } | null)?.message;
  // The server's codes are single words in capitals. Anything else is not for showing to people.
  throw new LeaderboardError(typeof message === 'string' && /^[A-Z_]+$/.test(message) ? message : 'OFFLINE');
}

/** Calls one of the server's functions as the signed-in person. */
export async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  try {
    return await withTimeout(request<T>(fn, args), REQUEST_TIMEOUT_MS, fn);
  } catch (error) {
    const known = error instanceof LeaderboardError ? error : new LeaderboardError('OFFLINE');
    if (known.code === 'SIGNED_OUT' || known.code === 'NOT_JOINED') {
      // The account is gone, for example deleted from another device. Start again from "Join".
      if (known.code === 'SIGNED_OUT') await forgetSignIn();
      const { useLeaderboardStore } = require('../../stores/leaderboardStore') as typeof import('../../stores/leaderboardStore');
      if (useLeaderboardStore.getState().profile !== null) useLeaderboardStore.getState().reset();
    }
    throw known;
  }
}

/** Whether this device has ever signed in, without contacting the server. */
export async function hasSignIn(): Promise<boolean> {
  return leaderboardAvailable && (await readSignIn()) !== null;
}

/** Forgets the sign-in on this device. The account itself is deleted by `deleteAccount`. */
export async function forgetSignIn(): Promise<void> {
  await AsyncStorage.removeItem(SIGN_IN_KEY).catch(() => {});
}
