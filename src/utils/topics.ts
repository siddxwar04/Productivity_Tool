import { FocusRecord } from '../types';

export interface Topic {
  label: string;
  minutes: number;
}

/** Focus time per thing worked on since `since`, most first. Unnamed sessions are grouped. */
export function summarizeTopics(sessions: FocusRecord[], since: number): Topic[] {
  const minutes = new Map<string, number>();
  for (const session of sessions) {
    if (session.endedAt < since) continue;
    const label = session.label.trim() || 'Unnamed sessions';
    minutes.set(label, (minutes.get(label) ?? 0) + session.minutes);
  }
  return [...minutes].map(([label, total]) => ({ label, minutes: total })).sort((a, b) => b.minutes - a.minutes);
}
