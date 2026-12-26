import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface RewardsState {
  unlockedMilestoneIds: string[];
  unlockMilestone: (id: string) => void;
  resetRewards: () => void;
}

export const useRewardsStore = create<RewardsState>()(
  persist(
    (set) => ({
      unlockedMilestoneIds: [],
      unlockMilestone: (id) =>
        set((s) => ({
          unlockedMilestoneIds: s.unlockedMilestoneIds.includes(id)
            ? s.unlockedMilestoneIds
            : [...s.unlockedMilestoneIds, id],
        })),
      resetRewards: () => set({ unlockedMilestoneIds: [] }),
    }),
    {
      name: 'nexara-rewards',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
