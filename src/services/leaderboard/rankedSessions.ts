import { useLeaderboardStore } from '../../stores/leaderboardStore';
import { leaderboardAvailable, MAX_SESSION_MINUTES, MIN_SESSION_MINUTES } from './config';

/**
 * Tells the server about focus sessions, for people who have joined the leaderboard.
 *
 * The timer never waits for any of this: a session runs and is counted on the device exactly
 * as before, whether or not the server can be reached. The server counts a session only if
 * it was told when it started, which is what stops made-up totals. A session that starts
 * offline is therefore yours but not ranked.
 */

/** Loaded on first use, so people who haven't joined never run the server code. */
const api = () => require('./api') as typeof import('./api');

const joined = () => leaderboardAvailable && useLeaderboardStore.getState().profile !== null;

export function rankedSessionStarted(minutes: number): void {
  if (!joined()) return;
  const store = useLeaderboardStore.getState();
  store.setOpenSession(null);
  if (minutes < MIN_SESSION_MINUTES || minutes > MAX_SESSION_MINUTES) return;
  void api()
    .startSession(minutes)
    .then((id) => useLeaderboardStore.getState().setOpenSession(id))
    .catch(() => {});
}

export function rankedSessionAbandoned(): void {
  if (!joined() || useLeaderboardStore.getState().openSessionId === null) return;
  useLeaderboardStore.getState().setOpenSession(null);
  void api()
    .cancelSession()
    .catch(() => {});
}

export function rankedSessionFinished(endedAt: number): void {
  if (!joined()) return;
  useLeaderboardStore.getState().finishOpenSession(endedAt);
  void reportFinishedSessions();
}

let reporting: Promise<void> | null = null;

/** Reports sessions the server hasn't confirmed. Safe to call often: each is counted once. */
export function reportFinishedSessions(): Promise<void> {
  if (!joined()) return Promise.resolve();
  reporting ??= (async () => {
    for (const session of useLeaderboardStore.getState().unreported) {
      try {
        const result = await api().completeSession(session.id);
        useLeaderboardStore.getState().settleReport(session.id, result.counted_minutes > 0);
      } catch (error) {
        const code = error instanceof Error ? error.message : '';
        // Gone for good. Anything else (offline, or the server's clock not there yet) is tried again later.
        if (code === 'NO_SESSION' || code === 'NOT_JOINED') {
          useLeaderboardStore.getState().settleReport(session.id, false);
        }
      }
    }
  })().finally(() => {
    reporting = null;
  });
  return reporting;
}
