import { useEffect } from 'react';
import { AppState, Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';
import { areTotalsLoaded, retryLoadingTotals, useFocusSessionStore } from '../stores/focusSessionStore';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useNotificationSettingsStore } from '../stores/notificationSettingsStore';
import { signalInBrowser } from '../services/focus/browserSignal';
import { ALERT_GRACE_MS, announcePhaseEnd, endMessage } from '../services/focus/focusAlerts';
import { reportFinishedSessions } from '../services/leaderboard/rankedSessions';
import { useLeaderboardStore } from '../stores/leaderboardStore';
import { PomodoroPhase } from '../types';
import { whenHydrated } from '../utils/hydration';
import { setSteadyTimeout } from '../utils/steadyTimeout';

const SESSION_KEY = 'nexara-focus-session';
/** Browsers can stop timers while the computer sleeps, so the clock is re-checked this often. */
const MAX_WAIT_MS = 5000;
const LOAD_WAIT_MS = 4000;
/** A browser has no system alert to fall back on, so a late signal still beats none. */
const WEB_SIGNAL_LIMIT_MS = 2 * 60_000;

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
  if (Platform.OS === 'web') {
    const message = endMessage(phase);
    if (message) signalInBrowser(message.title, message.body);
    return;
  }
  void announcePhaseEnd(phase);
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
    let cancelTimeout = () => {};

    const arm = (minWait = 0) => {
      cancelTimeout();
      const { status, endsAt } = useFocusSessionStore.getState().timer;
      if (!ready || status !== 'running' || endsAt === null) return;
      cancelTimeout = setSteadyTimeout(
        () => {
          if (Date.now() >= endsAt && handledInAnotherTab(endsAt)) {
            void useFocusSessionStore.persist.rehydrate();
            return;
          }
          const ended = useFocusSessionStore.getState().settle();
          if (ended) {
            // Later than this, the system has already shown its own alert.
            const limit = Platform.OS === 'web' ? WEB_SIGNAL_LIMIT_MS : ALERT_GRACE_MS;
            if (Date.now() - endsAt < limit) signalPhaseEnd(ended);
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
      if (ready && state === 'active') {
        arm();
        void reportFinishedSessions();
      }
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
      useLeaderboardStore,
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
      // Sessions that finished while offline are sent once the app is open again.
      void reportFinishedSessions();
    });

    return () => {
      stopped = true;
      cancelTimeout();
      clearTimeout(loadTimeout);
      unsubscribe();
      appState.remove();
    };
  }, []);
}
