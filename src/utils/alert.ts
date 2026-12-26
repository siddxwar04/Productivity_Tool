import { Alert as NativeAlert, AlertButton, Platform } from 'react-native';

/**
 * `Alert.alert` is an empty function in react-native-web, so confirmations did
 * nothing there. This keeps the same call and uses the browser's dialogs on web.
 */
function alert(title: string, message?: string, buttons?: AlertButton[]): void {
  if (Platform.OS !== 'web') {
    NativeAlert.alert(title, message, buttons);
    return;
  }
  const text = [title, message].filter(Boolean).join('\n\n');
  const cancel = buttons?.find((b) => b.style === 'cancel');
  const action = buttons?.find((b) => b.style !== 'cancel');
  if (!cancel) {
    window.alert(text);
    action?.onPress?.();
    return;
  }
  (window.confirm(text) ? action : cancel)?.onPress?.();
}

export const Alert = { alert };
