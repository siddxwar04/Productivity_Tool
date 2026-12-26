/**
 * Calendar days are keyed as YYYY-MM-DD in the user's own time zone.
 * `toISOString()` is UTC, which flips the day at 5:30 am in India.
 */
export function dateKey(date: Date | number = Date.now()): string {
  const d = new Date(date);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

/** Moves a day key by whole days. Uses noon so clock changes can't skip a day. */
export function shiftDateKey(key: string, days: number): string {
  const [year, month, day] = key.split('-').map(Number);
  return dateKey(new Date(year, month - 1, day + days, 12));
}

export interface DayTotal {
  key: string;
  minutes: number;
  /** One letter, for tight spaces. */
  letter: string;
  short: string;
  long: string;
}

/** The last `count` days, oldest first and ending today, with the minutes recorded on each. */
export function lastDays(history: Record<string, number>, count = 7, today = dateKey()): DayTotal[] {
  return Array.from({ length: count }, (_, i) => {
    const key = shiftDateKey(today, i - (count - 1));
    const date = new Date(`${key}T12:00:00`);
    const name = (weekday: 'narrow' | 'short' | 'long') => date.toLocaleDateString(undefined, { weekday });
    return { key, minutes: history[key] ?? 0, letter: name('narrow'), short: name('short'), long: name('long') };
  });
}
