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
import { onPomodoroComplete } from '../services/rewardsService';
import { useSettingsStore } from './settingsStore';
import { dateKey } from '../utils/dates';

interface FocusSessionState {
  timer: FocusTimer;
  /** Focus sessions finished on `completedDate`. */
  completedToday: number;
  completedDate: string;
  start: () => void;
  pause: () => void;
  reset: () => void;
  selectPhase: (phase: PomodoroPhase) => void;
  /** Finishes the phase if its end time has passed. Returns the phase that ended. */
  settle: (now?: number) => PomodoroPhase | null;
}

export const useFocusSessionStore = create<FocusSessionState>()(
  persist(
    (set, get) => ({
      timer: idleTimer('work'),
      completedToday: 0,
      completedDate: '',

      start: () => {
        const { timer } = get();
        const minutes = phaseMinutes(timer.phase, useSettingsStore.getState().pomodoro);
        const next = startTimer(timer, minutes, Date.now());
        if (next === timer) return;
        set({ timer: next });
        void scheduleFocusEndAlert(next);
      },

      pause: () => {
        // It may have run out a moment ago; that is a finished session, not a paused one.
        if (get().settle()) return;
        set((s) => ({ timer: pauseTimer(s.timer, Date.now()) }));
        void cancelFocusEndAlert();
      },

      reset: () => {
        // If the time was already up, the session is finished rather than discarded.
        if (get().settle()) return;
        set({ timer: idleTimer('work') });
        void cancelFocusEndAlert();
      },

      selectPhase: (phase) => {
        get().settle();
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

        const endedAt = timer.endsAt as number;
        const day = dateKey(endedAt);
        const completed = day === completedDate ? completedToday + 1 : 1;
        // Leave the running state before crediting, so a session can't be counted twice.
        set({
          timer: idleTimer(nextPhase('work', completed)),
          completedToday: completed,
          completedDate: day,
        });
        onPomodoroComplete(Math.round(timer.durationMs / 60_000), endedAt);
        return timer.phase;
      },
    }),
    {
      name: 'nexara-focus-session',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ timer, completedToday, completedDate }) => ({
        timer,
        completedToday,
        completedDate,
      }),
    },
  ),
);
