import { useSyncExternalStore } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { Platform } from 'react-native';

/** Time for the logo to finish drawing, counted from when the page was opened. */
const MIN_VISIBLE_MS = 950;
const FADE_MS = 200;

let gone = false;
const listeners = new Set<() => void>();

function markGone(): void {
  gone = true;
  listeners.forEach((listener) => listener());
}

/** Swaps the logo for the app. On web the logo is part of public/index.html. */
export function hideLaunchScreen(): void {
  if (Platform.OS !== 'web') {
    SplashScreen.hide();
    markGone();
    return;
  }
  const logo = document.getElementById('launch');
  if (!logo) {
    markGone();
    return;
  }
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(
    () => {
      logo.style.opacity = '0';
      markGone();
      setTimeout(() => logo.remove(), FADE_MS);
    },
    Math.max(0, (still ? MIN_VISIBLE_MS / 2 : MIN_VISIBLE_MS) - performance.now()),
  );
}

/** True once the logo has started to leave, so the first screen can time its own entrance to that. */
export function useLaunchScreenGone(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => gone,
  );
}
