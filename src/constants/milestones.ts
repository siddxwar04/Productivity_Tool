import { Milestone } from '../types';

export const LEVEL_THRESHOLDS = [0, 100, 250, 500, 1000, 2000, 3500, 5500, 8000, 12000];

export const LEVEL_TITLES = [
  'Novice',
  'Apprentice',
  'Dedicated',
  'Scholar',
  'Expert',
  'Master',
  'Sage',
  'Virtuoso',
  'Legend',
  'Grandmaster',
];

export const MILESTONES: Milestone[] = [
  { id: 'first_pomodoro', title: 'First focus', description: 'Finish your first focus session', xpReward: 25 },
  { id: 'week_streak', title: 'A full week', description: 'Focus 7 days in a row', xpReward: 100 },
  { id: 'month_streak', title: 'A full month', description: 'Focus 30 days in a row', xpReward: 500 },
  { id: 'ten_hours', title: '10 hours', description: 'Focus for 10 hours in total', xpReward: 50 },
  { id: 'fifty_hours', title: '50 hours', description: 'Focus for 50 hours in total', xpReward: 200 },
  { id: 'first_habit', title: 'Habit formed', description: 'Keep one habit going for 7 days', xpReward: 75 },
  { id: 'gpa_goal', title: 'Target set', description: 'Set a target CGPA', xpReward: 30 },
  { id: 'night_owl', title: 'Night owl', description: 'Focus after 10 PM', xpReward: 40 },
  { id: 'early_bird', title: 'Early bird', description: 'Finish a session before 7 AM', xpReward: 40 },
  { id: 'flashcard_pro', title: '100 cards', description: 'Review 100 flashcards', xpReward: 80 },
  { id: 'social_butterfly', title: 'Team player', description: 'Join a study group', xpReward: 60 },
  { id: 'level_five', title: 'Level 5', description: 'Reach level 5', xpReward: 150 },
];

/** No longer offered: groups aren't available, and late nights shouldn't be rewarded. */
const RETIRED = ['social_butterfly', 'night_owl'];

/** Retired milestones still show for people who earned them. */
export function visibleMilestones(unlockedIds: string[]): Milestone[] {
  return MILESTONES.filter((m) => !RETIRED.includes(m.id) || unlockedIds.includes(m.id));
}

export const SUBJECT_COLORS = [
  '#6366F1', '#14B8A6', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#10B981', '#3B82F6',
];

export function getLevelTitle(level: number): string {
  return LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)] ?? 'Scholar';
}

export function getXpForLevel(level: number): number {
  return LEVEL_THRESHOLDS[Math.min(level - 1, LEVEL_THRESHOLDS.length - 1)] ?? 0;
}

export function getXpToNextLevel(level: number): number {
  const next = LEVEL_THRESHOLDS[Math.min(level, LEVEL_THRESHOLDS.length - 1)];
  return next ?? LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
}
