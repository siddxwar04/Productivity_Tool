import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { useNotificationSettingsStore } from '../../stores/notificationSettingsStore';
import { NOTIFICATION_CHANNELS, NOTIFICATION_IDS } from '../notifications/notificationTypes';
import { isNotificationSupported, notifyNow } from '../notifications/support';
import { createSerialQueue } from '../../utils/serialQueue';
import { withTimeout } from '../../utils/withTimeout';
import { PomodoroPhase } from '../../types';
import { FocusTimer } from './focusTimer';

const enqueue = createSerialQueue();
const TIMEOUT_MS = 5000;

/** Gives the open app time to announce the end itself and cancel this copy. */
export const ALERT_GRACE_MS = 1500;

/** What to say when this phase ends, or null if the person turned that alert off. */
export function endMessage(phase: PomodoroPhase): { title: string; body: string } | null {
  const { pomodoroChime, breakReminders } = useNotificationSettingsStore.getState();
  if (phase === 'work') {
    return pomodoroChime
      ? { title: 'Focus session complete', body: 'Great work. Time for a break.' }
      : null;
  }
  return breakReminders ? { title: 'Break over', body: 'Ready for another focus session?' } : null;
}

/**
 * The alert is handed to the system when the timer starts, so it arrives even if
 * the app is in the background or closed when the time is up.
 */
export function scheduleFocusEndAlert(timer: FocusTimer): Promise<void> {
  const { endsAt } = timer;
  const message = endMessage(timer.phase);
  if (!isNotificationSupported() || endsAt === null || !message) return Promise.resolve();

  return enqueue(async () => {
    try {
      const { status } = await withTimeout(
        Notifications.getPermissionsAsync(),
        TIMEOUT_MS,
        'getPermissionsAsync',
      );
      if (status !== 'granted') return;
      await withTimeout(
        Notifications.scheduleNotificationAsync({
          identifier: NOTIFICATION_IDS.FOCUS_END,
          content: { ...message, sound: true },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: endsAt + ALERT_GRACE_MS,
            channelId: Platform.OS === 'android' ? NOTIFICATION_CHANNELS.REMINDERS : undefined,
          },
        }),
        TIMEOUT_MS,
        'scheduleNotificationAsync',
      );
    } catch (error) {
      console.error('[focusAlerts] could not schedule the end alert:', error);
    }
  });
}

export function cancelFocusEndAlert(): Promise<void> {
  if (!isNotificationSupported()) return Promise.resolve();
  return enqueue(async () => {
    try {
      await withTimeout(
        Notifications.cancelScheduledNotificationAsync(NOTIFICATION_IDS.FOCUS_END),
        TIMEOUT_MS,
        'cancelScheduledNotificationAsync',
      );
    } catch (error) {
      console.error('[focusAlerts] could not cancel the end alert:', error);
    }
  });
}

/** With the app open, announces the end on time; Android may deliver scheduled alerts late. */
export async function announcePhaseEnd(phase: PomodoroPhase): Promise<void> {
  await cancelFocusEndAlert();
  const message = endMessage(phase);
  if (message) await notifyNow(message.title, message.body);
}
