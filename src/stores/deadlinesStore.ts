import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Deadline } from '../types';
import { generateId } from '../utils/helpers';
import { rescheduleAllNotifications } from '../services/notifications/notificationService';

interface DeadlinesState {
  deadlines: Deadline[];
  getUpcoming: (limit?: number) => Deadline[];
  addDeadline: (d: Omit<Deadline, 'id'>) => void;
  updateDeadline: (id: string, patch: Partial<Deadline>) => void;
  deleteDeadline: (id: string) => void;
  toggleComplete: (id: string) => void;
  resetDeadlines: () => void;
}

export const useDeadlinesStore = create<DeadlinesState>()(
  persist(
    (set, get) => ({
      deadlines: [],
      getUpcoming: (limit = 3) =>
        get()
          .deadlines.filter((d) => !d.completed)
          .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
          .slice(0, limit),
      addDeadline: (d) => {
        set((s) => ({ deadlines: [...s.deadlines, { ...d, id: generateId() }] }));
        rescheduleAllNotifications();
      },
      updateDeadline: (id, patch) => {
        set((s) => ({
          deadlines: s.deadlines.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        }));
        rescheduleAllNotifications();
      },
      deleteDeadline: (id) => {
        set((s) => ({ deadlines: s.deadlines.filter((d) => d.id !== id) }));
        rescheduleAllNotifications();
      },
      toggleComplete: (id) => {
        set((s) => ({
          deadlines: s.deadlines.map((d) =>
            d.id === id ? { ...d, completed: !d.completed } : d,
          ),
        }));
        rescheduleAllNotifications();
      },
      resetDeadlines: () => {
        set({ deadlines: [] });
        rescheduleAllNotifications();
      },
    }),
    {
      name: 'nexara-deadlines',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
