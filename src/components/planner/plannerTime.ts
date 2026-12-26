import { PLANNER_END_HOUR, PLANNER_START_HOUR } from '../../types/planner';
import { PlannerBlock } from '../../types';
import { blockEndMinutes, blockStartMinutes } from '../../services/planner/plannerUtils';
import { formatTimeDisplay, formatTimeString } from '../../utils/helpers';

export const PLANNER_HOURS = Array.from(
  { length: PLANNER_END_HOUR - PLANNER_START_HOUR },
  (_, i) => PLANNER_START_HOUR + i,
);

/** 570 becomes "9:30 AM". */
export function clockLabel(minutes: number): string {
  return formatTimeDisplay(formatTimeString(Math.floor(minutes / 60) % 24, minutes % 60));
}

export function blockTimeRange(
  block: Pick<PlannerBlock, 'startHour' | 'startMinute' | 'durationMinutes'>,
): string {
  return `${clockLabel(blockStartMinutes(block))} to ${clockLabel(blockEndMinutes(block))}`;
}

/** Whether the block starts inside the hours the grid draws. */
export function isOnGrid(block: PlannerBlock): boolean {
  return block.startHour >= PLANNER_START_HOUR && block.startHour < PLANNER_END_HOUR;
}

/**
 * Reads "9", "9:30", "2pm" or "14:00" as minutes after midnight, or null.
 * A bare 1 to 5 means the afternoon, because few people plan to study at 2 AM.
 */
export function parseClock(text: string): number | null {
  const match = /^(\d{1,2})(?:[:.](\d{2}))?\s*([ap])?\.?m?\.?$/i.exec(text.trim());
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const half = match[3]?.toLowerCase();
  if (minute > 59 || hour > 23 || (half && (hour < 1 || hour > 12))) return null;
  if (half) hour = (hour % 12) + (half === 'p' ? 12 : 0);
  else if (hour >= 1 && hour <= 5) hour += 12;
  return hour * 60 + minute;
}
