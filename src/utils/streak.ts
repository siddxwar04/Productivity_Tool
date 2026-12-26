import { shiftDateKey } from './dates';

export interface StreakSummary {
  current: number;
  longest: number;
  /** Day key of the most recent study day, or '' if there is none. */
  lastCompletedDate: string;
}

/** Works out streaks from minutes studied per day, so they can't drift from the real history. */
export function computeStreak(history: Record<string, number>, today: string): StreakSummary {
  const days = Object.keys(history)
    .filter((day) => history[day] > 0 && day <= today)
    .sort();

  let longest = 0;
  let run = 0;
  let previous = '';
  for (const day of days) {
    run = previous && shiftDateKey(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  // Today isn't over yet, so a run that ended yesterday is still alive.
  const alive = previous === today || previous === shiftDateKey(today, -1);
  return { current: alive ? run : 0, longest, lastCompletedDate: previous };
}
