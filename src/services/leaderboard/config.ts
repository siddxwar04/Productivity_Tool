/**
 * The leaderboard needs a server. Without these two build settings there isn't one, and the
 * app shows no leaderboard at all rather than one that can't work.
 */
export const LEADERBOARD_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const LEADERBOARD_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const leaderboardAvailable = LEADERBOARD_URL !== '' && LEADERBOARD_KEY !== '';

/** Rules the server enforces. Shown to people so the board is no mystery. */
export const DAILY_LIMIT_MINUTES = 360;
export const MIN_SESSION_MINUTES = 5;
export const MAX_SESSION_MINUTES = 120;
