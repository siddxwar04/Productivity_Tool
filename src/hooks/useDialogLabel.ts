import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';

/** Names a Modal for screen readers on web, where React Native leaves it blank. Put the ref on its first view. */
export function useDialogLabel(label: string, visible = true) {
  const ref = useRef<View>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible || !ref.current) return;
    (ref.current as unknown as HTMLElement).closest('[role="dialog"]')?.setAttribute('aria-label', label);
  }, [label, visible]);
  return ref;
}
