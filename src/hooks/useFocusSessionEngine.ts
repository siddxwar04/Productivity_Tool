import { useEffect } from 'react';
import { AppState, Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useFocusSessionStore } from '../stores/focusSessionStore';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { whenHydrated } from '../utils/hydration';

function signalPhaseEnd(): void {
  if (Platform.OS === 'web') return;
  Vibration.vibrate(400);
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

/**
 * Finishes focus sessions on time wherever the user is in the app, and catches up
 * on ones that ended while it was in the background or closed. Mount once.
 */
export function useFocusSessionEngine(): void {
  useEffect(() => {
    let stopped = false;
    let ready = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const arm = () => {
      clearTimeout(timeout);
      const { status, endsAt } = useFocusSessionStore.getState().timer;
      if (!ready || status !== 'running' || endsAt === null) return;
      timeout = setTimeout(
        () => {
          if (useFocusSessionStore.getState().settle()) signalPhaseEnd();
          else arm();
        },
        Math.max(0, endsAt - Date.now()),
      );
    };

    const unsubscribe = useFocusSessionStore.subscribe((state, previous) => {
      if (state.timer !== previous.timer) arm();
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (ready && state === 'active') useFocusSessionStore.getState().settle();
    });

    // Crediting a session before the totals have loaded would lose the credit.
    void whenHydrated([
      useFocusSessionStore,
      useAnalyticsStore,
      useRewardsStore,
      useSettingsStore,
      useUserProfileStore,
    ]).then(() => {
      if (stopped) return;
      ready = true;
      useFocusSessionStore.getState().settle();
      arm();
    });

    return () => {
      stopped = true;
      clearTimeout(timeout);
      unsubscribe();
      appState.remove();
    };
  }, []);
}
