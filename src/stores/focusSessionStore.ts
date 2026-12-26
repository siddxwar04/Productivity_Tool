import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PomodoroPhase } from '../types';
import {
  FocusTimer,
  idleTimer,
  isFinished,
  nextPhase,
  pauseTimer,
  phaseMinutes,
  startTimer,
} from '../services/focus/focusTimer';
import { cancelFocusEndAlert, scheduleFocusEndAlert } from '../services/focus/focusAlerts';
import {
  rankedSessionAbandoned,
  rankedSessionFinished,
  rankedSessionStarted,
} from '../services/leaderboard/rankedSessions';
import { onPomodoroComplete } from '../services/rewardsService';
import { useAnalyticsStore } from './analyticsStore';
import { useRewardsStore } from './rewardsStore';
import { useSettingsStore } from './settingsStore';
import { useUserProfileStore } from './userProfileStore';
import { dateKey } from '../utils/dates';

interface FocusSessionState {
  timer: FocusTimer;
  /** What this session is for, or ''. Kept for the next session too. */
  label: string;
  setLabel: (label: string) => void;
  /** Focus sessions finished on `completedDate`. */
  completedToday: number;
  completedDate: string;
  start: () => void;
  pause: () => void;
  reset: () => void;
  selectPhase: (phase: PomodoroPhase) => void;
  /** Finishes the phase if its time is up and it can be counted. Returns the phase that ended. */
  settle: (now?: number) => PomodoroPhase | null;
}

/** Everything a finished session adds to. Writing before these load would erase the saved totals. */
const TOTALS = [useAnalyticsStore, useRewardsStore, useUserProfileStore];

export function areTotalsLoaded(): boolean {
  return TOTALS.every((store) => store.persist.hasHydrated());
}

export async function retryLoadingTotals(): Promise<void> {
  const unloaded = TOTALS.filter((store) => !store.persist.hasHydrated());
  await Promise.all(unloaded.map((store) => store.persist.rehydrate()));
}

export const useFocusSessionStore = create<FocusSessionState>()(
  persist(
    (set, get) => ({
      timer: idleTimer('work'),
      label: '',
      setLabel: (label) => set({ label }),
      completedToday: 0,
      completedDate: '',

      start: () => {
        const { timer } = get();
        const minutes = phaseMinutes(timer.phase, useSettingsStore.getState().pomodoro);
        const next = startTimer(timer, minutes, Date.now());
        if (next === timer) return;
        set({ timer: next });
        void scheduleFocusEndAlert(next);
        // Resuming after a pause is the same session, so the server isn't told twice.
        if (timer.phase === 'work' && timer.status === 'idle') rankedSessionStarted(minutes);
      },

      pause: () => {
        // It may have run out a moment ago; that is a finished session, not a paused one.
        if (get().settle() || isFinished(get().timer, Date.now())) return;
        set((s) => ({ timer: pauseTimer(s.timer, Date.now()) }));
        void cancelFocusEndAlert();
      },

      reset: () => {
        // If the time was already up, the session is finished rather than discarded.
        if (get().settle()) return;
        if (get().timer.phase === 'work') rankedSessionAbandoned();
        set({ timer: idleTimer('work') });
        void cancelFocusEndAlert();
      },

      selectPhase: (phase) => {
        get().settle();
        if (isFinished(get().timer, Date.now())) return;
        if (get().timer.phase === 'work' && get().timer.status !== 'idle') rankedSessionAbandoned();
        set({ timer: idleTimer(phase) });
        void cancelFocusEndAlert();
      },

      settle: (now = Date.now()) => {
        const { timer, completedToday, completedDate } = get();
        if (!isFinished(timer, now)) return null;

        if (timer.phase !== 'work') {
          set({ timer: idleTimer('work') });
          return timer.phase;
        }

        // Stays finished but uncounted until the totals can be read.
        if (!areTotalsLoaded()) return null;

        const endedAt = timer.endsAt as number;
        const day = dateKey(endedAt);
        const completed = day === completedDate ? completedToday + 1 : 1;
        // Leave the running state before crediting, so a session can't be counted twice.
        set({
          timer: idleTimer(nextPhase('work', completed)),
          completedToday: completed,
          completedDate: day,
        });
        onPomodoroComplete(Math.round(timer.durationMs / 60_000), endedAt, get().label);
        rankedSessionFinished(endedAt);
        return timer.phase;
      },
    }),
    {
      name: 'nexara-focus-session',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ timer, label, completedToday, completedDate }) => ({
        timer,
        label,
        completedToday,
        completedDate,
      }),
    },
  ),
);
