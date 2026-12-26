import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/** Web only. Keys are `KeyboardEvent.key` values; ignored while a control or dialog has focus. */
export function useKeyboardShortcuts(shortcuts: Record<string, () => void>, enabled: boolean): void {
  const latest = useRef(shortcuts);
  useEffect(() => {
    latest.current = shortcuts;
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || !enabled) return undefined;
    const onKey = (event: KeyboardEvent) => {
      // Dialogs close on Escape's keyup, so acting on its keydown would open and close one.
      if ((event.key === 'Escape') !== (event.type === 'keyup')) return;
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const action = latest.current[event.key];
      const target = event.target as HTMLElement | null;
      // Space already presses a focused button; handling it here too would press it twice.
      const onControl = target?.closest('input, textarea, button, a, [role="button"], [role="tab"], [role="radio"], [role="checkbox"]');
      if (!action || (onControl && event.key === ' ')) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [enabled]);
}
