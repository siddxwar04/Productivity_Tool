import { dateKey, shiftDateKey } from './dates';
import { MoodEntry } from '../types';

export type MoodLevel = MoodEntry['mood'];

export const MOOD_LABELS: Record<MoodLevel, string> = {
  1: 'Awful',
  2: 'Bad',
  3: 'Okay',
  4: 'Good',
  5: 'Great',
};

export function formatMoodRelativeDate(day: string): string {
  const today = dateKey();
  if (day === today) return 'Today';
  if (day === shiftDateKey(today, -1)) return 'Yesterday';

  const d = new Date(`${day}T12:00:00`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function dayLabelShort(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
}
