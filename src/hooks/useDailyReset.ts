import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useHabitsStore } from '../stores/habitsStore';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { removeUnearnedMilestones } from '../services/rewardsService';
import { todayKey } from '../utils/helpers';
import { whenHydrated } from '../utils/hydration';

export function useDailyReset(): void {
  useEffect(() => {
    const resetIfNewDay = () => {
      const today = todayKey();
      useHabitsStore.getState().resetDailyIfNeeded(today);
      useAnalyticsStore.getState().resetTodayIfNeeded(today);
    };

    void whenHydrated([useHabitsStore, useAnalyticsStore]).then(resetIfNewDay);
    const evidence = [useAnalyticsStore, useRewardsStore, useUserProfileStore];
    void whenHydrated(evidence).then(() => {
      // Only judge milestones when every record was readable.
      if (evidence.every((store) => store.persist.hasHydrated())) removeUnearnedMilestones();
    });
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') resetIfNewDay();
    });
    return () => sub.remove();
  }, []);
}
