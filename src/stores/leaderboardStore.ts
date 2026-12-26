import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LeaderboardProfile } from '../services/leaderboard/api';

/** How long the server accepts a late report, so there's no point keeping one longer. */
const REPORT_WINDOW_MS = 12 * 60 * 60_000;

export interface UnreportedSession {
  id: string;
  /** When the session was due to end, on this device's clock. */
  endedAt: number;
}

interface LeaderboardState {
  /** The account on this device, or null if the person hasn't joined. */
  profile: LeaderboardProfile | null;
  /** The running focus session, as the server knows it. Null if it started offline. */
  openSessionId: string | null;
  /** Finished sessions the server hasn't confirmed yet, for example after losing connection. */
  unreported: UnreportedSession[];
  /** Goes up each time the server counts a session, so an open board knows to refresh. */
  countedSessions: number;
  setProfile: (profile: LeaderboardProfile | null) => void;
  setOpenSession: (id: string | null) => void;
  /** Moves the running session to the list to report. Returns what is now waiting. */
  finishOpenSession: (endedAt: number) => UnreportedSession[];
  settleReport: (id: string, counted: boolean) => void;
  reset: () => void;
}

export const useLeaderboardStore = create<LeaderboardState>()(
  persist(
    (set, get) => ({
      profile: null,
      openSessionId: null,
      unreported: [],
      countedSessions: 0,
      setProfile: (profile) => set({ profile }),
      setOpenSession: (openSessionId) => set({ openSessionId }),
      finishOpenSession: (endedAt) => {
        const { openSessionId, unreported } = get();
        const fresh = unreported.filter((s) => Date.now() - s.endedAt < REPORT_WINDOW_MS);
        const next = openSessionId ? [...fresh, { id: openSessionId, endedAt }] : fresh;
        set({ openSessionId: null, unreported: next });
        return next;
      },
      settleReport: (id, counted) =>
        set((s) => ({
          unreported: s.unreported.filter((session) => session.id !== id),
          countedSessions: s.countedSessions + (counted ? 1 : 0),
        })),
      reset: () => set({ profile: null, openSessionId: null, unreported: [], countedSessions: 0 }),
    }),
    {
      name: 'nexara-leaderboard',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ profile, openSessionId, unreported }) => ({ profile, openSessionId, unreported }),
    },
  ),
);
