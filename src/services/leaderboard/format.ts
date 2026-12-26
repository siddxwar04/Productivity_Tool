/** 1st, 2nd, 3rd, 4th, 11th, 22nd. */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

/** How long until a board's day or week ends: "42 min", "6h 12m", "2d 6h". */
export function timeLeft(endsAt: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.ceil((new Date(endsAt).getTime() - now) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

/** Midnight UTC, which is when days and weeks change, as a time on this device. */
export function resetTimeHere(): string {
  return new Date(Date.UTC(2024, 0, 1)).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
