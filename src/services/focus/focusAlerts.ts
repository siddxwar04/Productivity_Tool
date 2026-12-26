import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { useNotificationSettingsStore } from '../../stores/notificationSettingsStore';
import { NOTIFICATION_CHANNELS, NOTIFICATION_IDS } from '../notifications/notificationTypes';
import { isNotificationSupported } from '../notifications/support';
import { FocusTimer } from './focusTimer';

/**
 * The alert is handed to the system when the timer starts, so it arrives even if
 * the app is in the background or closed when the time is up.
 */
export async function scheduleFocusEndAlert(timer: FocusTimer): Promise<void> {
  if (!isNotificationSupported() || timer.endsAt === null) return;
  const { pomodoroChime, breakReminders } = useNotificationSettingsStore.getState();
  const isWork = timer.phase === 'work';
  if (isWork ? !pomodoroChime : !breakReminders) return;

  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_IDS.FOCUS_END);
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIFICATION_IDS.FOCUS_END,
      content: isWork
        ? { title: 'Focus session complete', body: 'Great work. Time for a break.', sound: true }
        : { title: 'Break over', body: 'Ready for another focus session?', sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: timer.endsAt,
        channelId: Platform.OS === 'android' ? NOTIFICATION_CHANNELS.REMINDERS : undefined,
      },
    });
  } catch (error) {
    console.error('[focusAlerts] could not schedule the end alert:', error);
  }
}

export async function cancelFocusEndAlert(): Promise<void> {
  if (!isNotificationSupported()) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_IDS.FOCUS_END);
  } catch (error) {
    console.error('[focusAlerts] could not cancel the end alert:', error);
  }
}
