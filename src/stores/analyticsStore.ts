import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AnalyticsData, FocusRecord } from '../types';
import { dateKey } from '../utils/dates';

interface AnalyticsState extends AnalyticsData {
  lastPomodoroMinutes: number;
  /** `at` is when the studying ended, so late credit still lands on the right day. */
  addStudyMinutes: (minutes: number, at?: number) => void;
  recordPomodoro: (session: FocusRecord) => void;
  recordFlashcardReview: (count?: number) => void;
  resetTodayIfNeeded: (today: string) => void;
  resetAnalytics: () => void;
}

/** About a year of heavy use. Daily totals are kept forever in `dailyHistory`. */
const MAX_SESSIONS = 2000;

const defaults: AnalyticsData & { lastPomodoroMinutes: number } = {
  todayStudyMinutes: 0,
  totalStudyHours: 0,
  totalPomodoros: 0,
  dailyHistory: {},
  sessions: [],
  lastStudyDate: '',
  flashcardsReviewed: 0,
  lastPomodoroMinutes: 25,
};

export const useAnalyticsStore = create<AnalyticsState>()(
  persist(
    (set, get) => ({
      ...defaults,
      addStudyMinutes: (minutes, at = Date.now()) => {
        const day = dateKey(at);
        const today = dateKey();
        set((s) => {
          const dailyHistory = { ...s.dailyHistory, [day]: (s.dailyHistory[day] ?? 0) + minutes };
          return {
            dailyHistory,
            todayStudyMinutes: dailyHistory[today] ?? 0,
            totalStudyHours: s.totalStudyHours + minutes / 60,
            lastStudyDate: today,
          };
        });
      },
      recordPomodoro: (session) => {
        set((s) => ({
          totalPomodoros: s.totalPomodoros + 1,
          lastPomodoroMinutes: session.minutes,
          sessions: [...s.sessions, session].slice(-MAX_SESSIONS),
        }));
      },
      recordFlashcardReview: (count = 1) => {
        set((s) => ({ flashcardsReviewed: s.flashcardsReviewed + count }));
      },
      resetTodayIfNeeded: (today) => {
        if (get().lastStudyDate !== today) {
          set((s) => ({ todayStudyMinutes: s.dailyHistory[today] ?? 0, lastStudyDate: today }));
        }
      },
      resetAnalytics: () => set({ ...defaults }),
    }),
    {
      name: 'nexara-analytics',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
