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
