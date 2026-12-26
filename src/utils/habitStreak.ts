import { Habit } from '../types';
import { shiftDateKey } from './dates';

/** Adds one check-in, or clears today's check-ins if the habit was already done. */
export function toggleHabit(habit: Habit, today: string): Habit {
  const yesterday = shiftDateKey(today, -1);

  if (habit.completedToday >= habit.targetPerDay) {
    // After travelling west the last completed day can be ahead of today; it isn't today's to undo.
    if ((habit.lastCompletedDate ?? '') > today) return { ...habit, completedToday: 0 };
    // Undoing today gives back exactly the day it added.
    const streak = habit.lastCompletedDate === today ? Math.max(0, habit.streak - 1) : habit.streak;
    return {
      ...habit,
      completedToday: 0,
      streak,
      lastCompletedDate: streak > 0 ? yesterday : undefined,
    };
  }

  const completedToday = habit.completedToday + 1;
  // `>=` because travelling west can put the last completed day ahead of today.
  if (completedToday < habit.targetPerDay || (habit.lastCompletedDate ?? '') >= today) {
    return { ...habit, completedToday };
  }
  const continued = habit.lastCompletedDate === yesterday;
  return {
    ...habit,
    completedToday,
    streak: continued ? habit.streak + 1 : 1,
    lastCompletedDate: today,
  };
}

/** Starts a new day: clears check-ins and ends streaks that missed a day. */
export function startHabitDay(habit: Habit, today: string): Habit {
  const alive = (habit.lastCompletedDate ?? '') >= shiftDateKey(today, -1);
  return { ...habit, completedToday: 0, streak: alive ? habit.streak : 0 };
}

/** Streaks the sample habits used to start with, before anyone had done them. */
const SAMPLE_STREAKS: Record<string, number> = { h1: 3, h2: 5, h3: 2 };

/** Fills in the completion date that older versions didn't save. */
export function migrateHabit(habit: Habit, lastResetDate: string): Habit {
  const streak = Math.max(0, habit.streak - (SAMPLE_STREAKS[habit.id] ?? 0));
  if (streak === 0 || !lastResetDate) return { ...habit, streak: 0, lastCompletedDate: undefined };
  const doneThatDay = habit.completedToday >= habit.targetPerDay;
  return {
    ...habit,
    streak,
    lastCompletedDate: doneThatDay ? lastResetDate : shiftDateKey(lastResetDate, -1),
  };
}
