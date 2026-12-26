import { SUBJECT_COLORS } from '../constants/milestones';
import { useDeadlinesStore } from '../stores/deadlinesStore';
import { usePlannerStore } from '../stores/plannerStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { PlannerBlock } from '../types';
import { PLANNER_END_HOUR } from '../types/planner';
import { formatDue, formatStudyTime } from '../utils/helpers';
import { findConflicts } from './planner/plannerUtils';

export interface PlanSuggestion {
  id: string;
  reason: string;
  block: Omit<PlannerBlock, 'id'>;
}

export interface SuggestedPlan {
  suggestions: PlanSuggestion[];
  /** Something was left out because today has no free time for it. */
  outOfTime: boolean;
}

const EARLIEST_HOUR = 9;
const MAX_REVIEW_MINUTES = 120;
const MIN_REVIEW_MINUTES = 30;

/** Fits the next deadlines, then review, into the hours still free today. */
export function generateSmartSchedule(now: Date = new Date()): SuggestedPlan {
  const { goals, subjects } = useUserProfileStore.getState();
  const dayOfWeek = now.getDay();
  const plannedToday = usePlannerStore.getState().blocks.filter((b) => b.dayOfWeek === dayOfWeek);
  const suggestions: PlanSuggestion[] = [];
  let outOfTime = false;
  let nextHour = Math.max(EARLIEST_HOUR, now.getHours() + 1);

  const place = (item: { id: string; title: string; minutes: number; reason: string; color?: string; subjectId?: string }) => {
    const { id, title, minutes, reason, color, subjectId } = item;
    for (let hour = nextHour; hour * 60 + minutes <= PLANNER_END_HOUR * 60; hour += 1) {
      const slot = { dayOfWeek, startHour: hour, startMinute: 0, durationMinutes: minutes };
      if (findConflicts(plannedToday, { id: '', ...slot }).length > 0) continue;
      const fallback = SUBJECT_COLORS[suggestions.length % SUBJECT_COLORS.length];
      suggestions.push({ id, reason, block: { title, subjectId, color: color ?? fallback, ...slot } });
      // Leaves an hour free after each block.
      nextHour = hour + Math.ceil(minutes / 60) + 1;
      return;
    }
    outOfTime = true;
  };

  const deadlines = useDeadlinesStore
    .getState()
    .getUpcoming(3)
    .filter((d) => !plannedToday.some((b) => b.title === d.title));
  for (const d of deadlines) {
    const due = formatDue(d.dueAt);
    const subject = subjects.find((s) => s.id === d.subjectId);
    place({
      id: d.id,
      title: d.title,
      minutes: 60,
      reason: due === 'Late' ? 'This deadline is late' : `Due ${due === 'Today' || due === 'Tomorrow' ? due.toLowerCase() : due}`,
      color: subject?.color,
      subjectId: subject?.id,
    });
  }

  const goalMinutes = Math.round(goals.studyHoursPerDay * 60);
  const plannedMinutes = [...plannedToday, ...suggestions.map((s) => s.block)].reduce(
    (sum, b) => sum + b.durationMinutes,
    0,
  );
  const missing = goalMinutes - plannedMinutes;
  if (missing >= MIN_REVIEW_MINUTES) {
    place({
      id: 'review',
      title: 'Review and flashcards',
      minutes: Math.min(missing, MAX_REVIEW_MINUTES),
      reason: `Counts towards your ${formatStudyTime(goalMinutes)} daily goal`,
    });
  }

  return { suggestions, outOfTime };
}
