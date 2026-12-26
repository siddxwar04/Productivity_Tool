import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { Board, BoardPeriod, BoardScope, getBoard } from '../services/leaderboard/api';
import { reportFinishedSessions } from '../services/leaderboard/rankedSessions';
import { useLeaderboardStore } from '../stores/leaderboardStore';

/** While a board is open it is re-read this often. Closed, it costs nothing. */
const REFRESH_MS = 60_000;
/** Coming back to a board sooner than this shows what was already loaded. */
const FRESH_MS = 20_000;

const cache = new Map<string, { board: Board; at: number }>();

export function clearBoards(): void {
  cache.clear();
}

interface BoardState {
  board: Board | null;
  /** True only while there is nothing to show yet. */
  loading: boolean;
  /** Set when the last read failed. `board` may still hold an earlier read. */
  error: unknown;
  loadingMore: boolean;
  refresh: () => void;
  loadMore: () => void;
}

/** One board, kept up to date while its screen is open and the app is in front. */
export function useBoard(scope: BoardScope, period: BoardPeriod, enabled: boolean): BoardState {
  const key = `${scope}:${period}`;
  const focused = useIsFocused();
  const counted = useLeaderboardStore((s) => s.countedSessions);
  const [, redraw] = useState(0);
  const [error, setError] = useState<unknown>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const latest = useRef(key);
  latest.current = key;

  const read = useCallback(
    async (force: boolean) => {
      const saved = cache.get(key);
      if (!force && saved && Date.now() - saved.at < FRESH_MS) return;
      try {
        // Anything finished while offline is sent first, so the board includes it.
        await reportFinishedSessions();
        const board = await getBoard(scope, period);
        cache.set(key, { board, at: Date.now() });
        if (latest.current === key) setError(null);
      } catch (e) {
        if (latest.current === key) setError(e);
      }
      redraw((n) => n + 1);
    },
    [key, scope, period],
  );

  useEffect(() => {
    if (!enabled || !focused) return;
    setError(null);
    void read(false);
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void read(true);
    }, REFRESH_MS);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void read(false);
    });
    return () => {
      clearInterval(timer);
      appState.remove();
    };
  }, [enabled, focused, read]);

  // A session of the person's own was just counted.
  useEffect(() => {
    if (enabled && focused && counted > 0) void read(true);
  }, [counted]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = useCallback(() => {
    const saved = cache.get(key);
    if (!saved || loadingMore || saved.board.entries.length >= saved.board.total) return;
    setLoadingMore(true);
    getBoard(scope, period, saved.board.entries.length)
      .then((next) => {
        const seen = new Set(saved.board.entries.map((e) => e.rank));
        cache.set(key, {
          board: { ...next, entries: [...saved.board.entries, ...next.entries.filter((e) => !seen.has(e.rank))] },
          at: Date.now(),
        });
      })
      .catch(setError)
      .finally(() => setLoadingMore(false));
  }, [key, scope, period, loadingMore]);

  const board = enabled ? (cache.get(key)?.board ?? null) : null;
  return {
    board,
    loading: enabled && board === null && error === null,
    error,
    loadingMore,
    refresh: () => void read(true),
    loadMore,
  };
}
