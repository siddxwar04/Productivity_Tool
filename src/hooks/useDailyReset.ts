import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useHabitsStore } from '../stores/habitsStore';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useDeadlinesStore } from '../stores/deadlinesStore';
import { useNotificationSettingsStore } from '../stores/notificationSettingsStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { rescheduleAllNotifications } from '../services/notifications/notificationService';
import { removeUnearnedMilestones } from '../services/rewardsService';
import { todayKey } from '../utils/helpers';
import { whenHydrated } from '../utils/hydration';

export function useDailyReset(): void {
  useEffect(() => {
    const resetIfNewDay = () => {
      const today = todayKey();
      if (useHabitsStore.persist.hasHydrated()) {
        useHabitsStore.getState().resetDailyIfNeeded(today);
      }
      if (useAnalyticsStore.persist.hasHydrated()) {
        useAnalyticsStore.getState().resetTodayIfNeeded(today);
      }
    };

    void whenHydrated([useHabitsStore, useAnalyticsStore]).then(resetIfNewDay);
    void whenHydrated([useAnalyticsStore, useRewardsStore, useUserProfileStore]).then(
      removeUnearnedMilestones,
    );
    // Picks up a permission that was changed in the phone's settings while the app was closed.
    void whenHydrated([useDeadlinesStore, useNotificationSettingsStore]).then(rescheduleAllNotifications);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') resetIfNewDay();
    });
    return () => sub.remove();
  }, []);
}
