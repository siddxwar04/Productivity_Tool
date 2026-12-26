import { useEffect } from 'react';
import { AppState, Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useFocusSessionStore } from '../stores/focusSessionStore';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useNotificationSettingsStore } from '../stores/notificationSettingsStore';
import { announcePhaseEnd } from '../services/focus/focusAlerts';
import { PomodoroPhase } from '../types';
import { whenHydrated } from '../utils/hydration';

const SESSION_KEY = 'nexara-focus-session';
/** Browsers can stop timers while the computer sleeps, so the clock is re-checked this often. */
const MAX_WAIT_MS = 5000;

/** On web, another tab may already have finished or cancelled this session. */
function handledInAnotherTab(endsAt: number): boolean {
  if (Platform.OS !== 'web') return false;
  try {
    const saved = JSON.parse(window.localStorage.getItem(SESSION_KEY) ?? 'null');
    return saved !== null && saved.state.timer.endsAt !== endsAt;
  } catch {
    return false;
  }
}

function signalPhaseEnd(phase: PomodoroPhase): void {
  void announcePhaseEnd(phase);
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
          if (Date.now() >= endsAt && handledInAnotherTab(endsAt)) {
            void useFocusSessionStore.persist.rehydrate();
            return;
          }
          const ended = useFocusSessionStore.getState().settle();
          if (ended) signalPhaseEnd(ended);
          else arm();
        },
        Math.min(MAX_WAIT_MS, Math.max(0, endsAt - Date.now())),
      );
    };

    const unsubscribe = useFocusSessionStore.subscribe((state, previous) => {
      if (state.timer !== previous.timer) arm();
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (ready && state === 'active') arm();
    });

    // Crediting a session before the totals have loaded would lose the credit.
    void whenHydrated([
      useFocusSessionStore,
      useAnalyticsStore,
      useRewardsStore,
      useSettingsStore,
      useUserProfileStore,
      useNotificationSettingsStore,
    ]).then(() => {
      if (stopped) return;
      ready = true;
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
