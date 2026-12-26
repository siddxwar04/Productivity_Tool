import { shiftDateKey } from './dates';

export interface WeekSummary {
  /** Minutes in the 7 days ending today. */
  minutes: number;
  /** Minutes in the 7 days before that. */
  previousMinutes: number;
  daysStudied: number;
  /** Day key with the most minutes, or '' if nothing was studied. */
  bestDay: string;
}

export function summarizeWeek(history: Record<string, number>, today: string): WeekSummary {
  const summary: WeekSummary = { minutes: 0, previousMinutes: 0, daysStudied: 0, bestDay: '' };
  for (let ago = 0; ago < 14; ago += 1) {
    const day = shiftDateKey(today, -ago);
    const minutes = history[day] ?? 0;
    if (ago >= 7) {
      summary.previousMinutes += minutes;
      continue;
    }
    summary.minutes += minutes;
    if (minutes > 0) summary.daysStudied += 1;
    if (minutes > (history[summary.bestDay] ?? 0)) summary.bestDay = day;
  }
  return summary;
}
