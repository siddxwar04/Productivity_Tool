import { useEffect } from 'react';
import { Platform } from 'react-native';

const ARROWS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** react-native-web only presses buttons with Space. This adds checkboxes and radios, and arrow keys for radios. */
export function useWebKeyboard(): void {
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const onKey = (event: KeyboardEvent) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[role="checkbox"], [role="radio"]');
      if (!target || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) target.click();
      } else if (ARROWS[event.key] && target.role === 'radio') {
        const radios = [...(target.closest('[role="radiogroup"]')?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])];
        const next = radios[(radios.indexOf(target) + ARROWS[event.key] + radios.length) % radios.length];
        if (!next) return;
        event.preventDefault();
        next.focus();
        next.click();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
