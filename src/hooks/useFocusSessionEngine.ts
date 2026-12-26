import { useEffect } from 'react';
import { AppState, Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';
import { areTotalsLoaded, retryLoadingTotals, useFocusSessionStore } from '../stores/focusSessionStore';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useNotificationSettingsStore } from '../stores/notificationSettingsStore';
import { ALERT_GRACE_MS, announcePhaseEnd } from '../services/focus/focusAlerts';
import { PomodoroPhase } from '../types';
import { whenHydrated } from '../utils/hydration';

const SESSION_KEY = 'nexara-focus-session';
/** Browsers can stop timers while the computer sleeps, so the clock is re-checked this often. */
const MAX_WAIT_MS = 5000;
const LOAD_WAIT_MS = 4000;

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

    const arm = (minWait = 0) => {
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
          if (ended) {
            // Later than this, the system has already shown its own alert.
            if (Date.now() - endsAt < ALERT_GRACE_MS) signalPhaseEnd(ended);
          } else if (Date.now() >= endsAt) {
            // The saved totals couldn't be read, so the session can't be counted yet.
            arm(MAX_WAIT_MS);
            void retryLoadingTotals().then(() => {
              if (!stopped && areTotalsLoaded()) arm();
            });
          } else {
            arm();
          }
        },
        Math.min(MAX_WAIT_MS, Math.max(minWait, endsAt - Date.now())),
      );
    };

    const unsubscribe = useFocusSessionStore.subscribe((state, previous) => {
      if (state.timer !== previous.timer) arm();
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (ready && state === 'active') arm();
    });

    // Usually instant. If something can't be read, carry on: `settle` won't count a session
    // until the totals are loaded, and settings have safe defaults.
    const loaded = whenHydrated([
      useFocusSessionStore,
      useAnalyticsStore,
      useRewardsStore,
      useSettingsStore,
      useUserProfileStore,
      useNotificationSettingsStore,
    ]);
    let loadTimeout: ReturnType<typeof setTimeout> | undefined;
    const waitedLongEnough = new Promise<void>((resolve) => {
      loadTimeout = setTimeout(resolve, LOAD_WAIT_MS);
    });
    void Promise.race([loaded, waitedLongEnough]).then(() => {
      clearTimeout(loadTimeout);
      if (stopped) return;
      ready = true;
      arm();
    });

    return () => {
      stopped = true;
      clearTimeout(timeout);
      clearTimeout(loadTimeout);
      unsubscribe();
      appState.remove();
    };
  }, []);
}
