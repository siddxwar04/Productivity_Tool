import { useUserProfileStore } from '../stores/userProfileStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useNotificationSettingsStore } from '../stores/notificationSettingsStore';
import { MILESTONES } from '../constants/milestones';
import { dateKey } from '../utils/dates';
import { computeStreak } from '../utils/streak';
import { notifyNow } from './notifications/support';

const POMODORO_XP = 10;

export type RewardEvent =
  | 'habit_streak_7'
  | 'study_10_hours'
  | 'study_50_hours'
  | 'flashcard_100'
  | 'join_group'
  | 'gpa_goal_set'
  | 'night_study'
  | 'early_study';

const EVENT_MILESTONE: Record<RewardEvent, string> = {
  habit_streak_7: 'first_habit',
  study_10_hours: 'ten_hours',
  study_50_hours: 'fifty_hours',
  flashcard_100: 'flashcard_pro',
  join_group: 'social_butterfly',
  gpa_goal_set: 'gpa_goal',
  night_study: 'night_owl',
  early_study: 'early_bird',
};

/** Awards the event's milestone. Repeating the event does nothing. */
export function triggerReward(event: RewardEvent): void {
  unlockMilestone(EVENT_MILESTONE[event]);
}

export function unlockMilestone(id: string): void {
  const rewards = useRewardsStore.getState();
  if (rewards.unlockedMilestoneIds.includes(id)) return;
  const milestone = MILESTONES.find((m) => m.id === id);
  if (!milestone) return;

  rewards.unlockMilestone(id);
  if (useNotificationSettingsStore.getState().milestoneUnlocked) {
    void notifyNow('Milestone unlocked!', `${milestone.icon} ${milestone.title}`);
  }
  grantXp(milestone.xpReward);
}

function grantXp(amount: number): void {
  useUserProfileStore.getState().addXp(amount);
  if (useUserProfileStore.getState().level >= 5) unlockMilestone('level_five');
}

export function recordStudyActivity(minutes: number, endedAt = Date.now()): void {
  useAnalyticsStore.getState().addStudyMinutes(minutes, endedAt);

  const { dailyHistory, totalStudyHours } = useAnalyticsStore.getState();
  const streak = computeStreak(dailyHistory, dateKey(endedAt)).current;
  if (streak >= 7) unlockMilestone('week_streak');
  if (streak >= 30) unlockMilestone('month_streak');

  if (totalStudyHours >= 10) triggerReward('study_10_hours');
  if (totalStudyHours >= 50) triggerReward('study_50_hours');

  const hour = new Date(endedAt).getHours();
  if (hour >= 22) triggerReward('night_study');
  if (hour < 7) triggerReward('early_study');
}

export function onPomodoroComplete(workMinutes: number, endedAt = Date.now()): void {
  useAnalyticsStore.getState().recordPomodoro(workMinutes);
  recordStudyActivity(workMinutes, endedAt);
  unlockMilestone('first_pomodoro');
  grantXp(POMODORO_XP);
}

/**
 * Older versions gave everyone three milestones on day one. Removes the ones the
 * saved data shows were never earned. Safe to run on every start.
 */
export function removeUnearnedMilestones(): void {
  const { totalPomodoros, totalStudyHours } = useAnalyticsStore.getState();
  const { onboardingComplete } = useUserProfileStore.getState();
  const unearned = new Set<string>();
  if (totalPomodoros === 0) unearned.add('first_pomodoro');
  if (totalStudyHours < 10) unearned.add('ten_hours');
  if (!onboardingComplete) unearned.add('gpa_goal');

  const { unlockedMilestoneIds } = useRewardsStore.getState();
  if (!unlockedMilestoneIds.some((id) => unearned.has(id))) return;
  useRewardsStore.setState({
    unlockedMilestoneIds: unlockedMilestoneIds.filter((id) => !unearned.has(id)),
  });
}
