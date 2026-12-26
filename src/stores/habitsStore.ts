import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Habit } from '../types';
import { generateId, todayKey } from '../utils/helpers';
import { migrateHabit, startHabitDay, toggleHabit } from '../utils/habitStreak';
import { triggerReward } from '../services/rewardsService';

interface HabitsState {
  habits: Habit[];
  lastResetDate: string;
  toggleHabitProgress: (id: string) => void;
  addHabit: (h: Omit<Habit, 'id' | 'completedToday' | 'streak' | 'lastCompletedDate'>) => void;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  resetDailyIfNeeded: (today: string) => void;
  resetHabits: () => void;
}

const seedHabits: Habit[] = [
  { id: 'h1', name: 'Read', targetPerDay: 1, completedToday: 0, color: '#6366F1', streak: 0 },
  { id: 'h2', name: 'Exercise', targetPerDay: 1, completedToday: 0, color: '#10B981', streak: 0 },
  { id: 'h3', name: 'Review notes', targetPerDay: 2, completedToday: 0, color: '#F59E0B', streak: 0 },
];

export const useHabitsStore = create<HabitsState>()(
  persist(
    (set, get) => ({
      habits: seedHabits,
      lastResetDate: '',
      toggleHabitProgress: (id) => {
        const today = todayKey();
        get().resetDailyIfNeeded(today);
        set((s) => ({
          habits: s.habits.map((h) => (h.id === id ? toggleHabit(h, today) : h)),
        }));
        if ((get().habits.find((h) => h.id === id)?.streak ?? 0) >= 7) {
          triggerReward('habit_streak_7');
        }
      },
      addHabit: (h) =>
        set((s) => ({
          habits: [...s.habits, { ...h, id: generateId(), completedToday: 0, streak: 0 }],
        })),
      updateHabit: (id, patch) =>
        set((s) => ({
          habits: s.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
        })),
      deleteHabit: (id) =>
        set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),
      resetDailyIfNeeded: (today) => {
        if (get().lastResetDate === today) return;
        set((s) => ({
          lastResetDate: today,
          habits: s.habits.map((h) => startHabitDay(h, today)),
        }));
      },
      resetHabits: () => set({ habits: seedHabits, lastResetDate: '' }),
    }),
    {
      name: 'nexara-habits',
      version: 1,
      migrate: (persisted) => {
        const old = persisted as Pick<HabitsState, 'habits' | 'lastResetDate'>;
        const lastResetDate = old.lastResetDate ?? '';
        return {
          lastResetDate,
          habits: (old.habits ?? []).map((h) => migrateHabit(h, lastResetDate)),
        } as HabitsState;
      },
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
