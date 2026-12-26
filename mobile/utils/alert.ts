import { Alert, AlertButton, Platform } from 'react-native';

/**
 * Cross-platform alert helper.
 * React Native Web's Alert.alert is a no-op, so on web we use window.confirm / window.alert
 * and invoke the selected button callback cleanly.
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = message ? `${title}\n\n${message}` : title;

  if (!buttons || buttons.length === 0) {
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(text);
    }
    return;
  }

  const cancelBtn = buttons.find((b) => b.style === 'cancel');
  const actionBtn = buttons.find((b) => b.style !== 'cancel') || buttons[0];

  if (buttons.length > 1 && typeof window !== 'undefined' && typeof window.confirm === 'function') {
    const confirmed = window.confirm(text);
    if (confirmed) {
      actionBtn?.onPress?.();
    } else {
      cancelBtn?.onPress?.();
    }
    return;
  }

  if (typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert(text);
  }
  actionBtn?.onPress?.();
}
