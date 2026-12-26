import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useDeadlinesStore } from '../stores/deadlinesStore';
import { useFocusSessionStore } from '../stores/focusSessionStore';
import { useHabitsStore } from '../stores/habitsStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { PersistedStore } from '../utils/hydration';

const STORES: Record<string, PersistedStore> = {
  'nexara-focus-session': useFocusSessionStore,
  'nexara-analytics': useAnalyticsStore,
  'nexara-user-profile': useUserProfileStore,
  'nexara-rewards': useRewardsStore,
  'nexara-habits': useHabitsStore,
  'nexara-deadlines': useDeadlinesStore,
};

/** On web, picks up changes made in another tab so an old tab can't overwrite them. */
export function useCrossTabSync(): void {
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.newValue !== null) void STORES[event.key]?.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
}
