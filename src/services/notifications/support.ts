import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Local notifications work on iOS and Android only. */
export function isNotificationSupported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export async function notifyNow(title: string, body: string): Promise<void> {
  if (!isNotificationSupported()) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
  } catch (error) {
    console.error('[notifications] could not show notification:', error);
  }
}
