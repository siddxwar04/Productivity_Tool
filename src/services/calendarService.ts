import { CALENDAR_FILE, saveTextFile } from './saveTextFile';
import { useDeadlinesStore } from '../stores/deadlinesStore';

function toIcsStamp(date: Date): string {
  return `${date.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
}

function escapeIcsText(text: string): string {
  return text.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
}

export async function exportCalendarIcs(): Promise<void> {
  const deadlines = useDeadlinesStore.getState().deadlines.filter((d) => !d.completed);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nexara//EN',
  ];

  for (const d of deadlines) {
    const stamp = toIcsStamp(new Date(d.dueAt));
    lines.push(
      'BEGIN:VEVENT',
      `UID:${d.id}@Nexara.app`,
      `DTSTAMP:${toIcsStamp(new Date())}`,
      `DTSTART:${stamp}`,
      `DTEND:${stamp}`,
      `SUMMARY:${escapeIcsText(d.title)}`,
      `DESCRIPTION:Priority: ${d.priority}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  await saveTextFile(CALENDAR_FILE, lines.join('\r\n'), 'text/calendar', 'Export to Calendar');
}
