import { useEffect, useReducer } from 'react';

/**
 * Re-renders each time the displayed second changes while `endsAt` is set.
 * Returns the milliseconds left, always worked out from the clock.
 */
export function useCountdown(endsAt: number | null): number {
  const [, tick] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (endsAt === null) return undefined;
    let id: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const left = endsAt - Date.now();
      if (left <= 0) return;
      id = setTimeout(() => {
        tick();
        schedule();
      }, left % 1000 || 1000);
    };
    schedule();
    return () => clearTimeout(id);
  }, [endsAt]);

  return endsAt === null ? 0 : Math.max(0, endsAt - Date.now());
}
