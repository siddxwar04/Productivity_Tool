import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Habit } from '../src/types';
import { migrateHabit, startHabitDay, toggleHabit } from '../src/utils/habitStreak';
import { onPomodoroComplete, removeUnearnedMilestones, triggerReward } from '../src/services/rewardsService';
import { rescheduleAllNotifications } from '../src/services/notifications/notificationService';
import { clearAllData } from '../src/services/exportData';
import { useAnalyticsStore } from '../src/stores/analyticsStore';
import { useExamStore } from '../src/stores/examStore';
import { useRewardsStore } from '../src/stores/rewardsStore';
import { retryProfileLoad, useUserProfileStore } from '../src/stores/userProfileStore';
import { useProfileLoadStore } from '../src/stores/profileLoadStore';

const habit = (patch: Partial<Habit> = {}): Habit => ({
  id: 'x', name: 'Read', targetPerDay: 1, completedToday: 0, color: '#000', streak: 0, ...patch,
});

beforeEach(() => {
  jest.clearAllMocks();
  useAnalyticsStore.getState().resetAnalytics();
  useRewardsStore.getState().resetRewards();
  useUserProfileStore.getState().resetProfile();
});

describe('rewards', () => {
  it('starts with no milestones', () => {
    expect(useRewardsStore.getInitialState().unlockedMilestoneIds).toEqual([]);
  });

  it('pays a milestone once', () => {
    triggerReward('join_group');
    const { xp, level } = useUserProfileStore.getState();
    triggerReward('join_group');
    expect(useUserProfileStore.getState()).toMatchObject({ xp, level });
  });

  it('gives the same XP for every session after the first', () => {
    const noon = new Date(2026, 2, 5, 12).getTime();
    onPomodoroComplete(25, noon);
    const afterFirst = useUserProfileStore.getState().xp;
    onPomodoroComplete(25, noon);
    expect(useUserProfileStore.getState().xp - afterFirst).toBe(10);
  });

  it('removes only milestones the data shows were not earned', () => {
    useRewardsStore.setState({ unlockedMilestoneIds: ['first_pomodoro', 'ten_hours', 'gpa_goal', 'night_owl'] });
    useAnalyticsStore.setState({ totalPomodoros: 4, totalStudyHours: 2 });
    useUserProfileStore.setState({ onboardingComplete: true });
    removeUnearnedMilestones();
    expect(useRewardsStore.getState().unlockedMilestoneIds).toEqual(['first_pomodoro', 'gpa_goal', 'night_owl']);
  });
});

describe('habit streaks', () => {
  it('cannot be raised by tapping on and off', () => {
    let h = habit({ streak: 4, lastCompletedDate: '2026-03-04' });
    for (let i = 0; i < 6; i += 1) h = toggleHabit(h, '2026-03-05');
    expect(h).toMatchObject({ streak: 4, completedToday: 0, lastCompletedDate: '2026-03-04' });
    expect(toggleHabit(h, '2026-03-05').streak).toBe(5);
  });

  it('counts once when the target is more than one', () => {
    const once = toggleHabit(habit({ targetPerDay: 2 }), '2026-03-05');
    expect(once.streak).toBe(0);
    expect(toggleHabit(once, '2026-03-05').streak).toBe(1);
  });

  it('ends after a missed day', () => {
    const h = habit({ streak: 4, completedToday: 1, lastCompletedDate: '2026-03-04' });
    expect(startHabitDay(h, '2026-03-05').streak).toBe(4);
    expect(startHabitDay(h, '2026-03-06').streak).toBe(0);
  });

  it('survives travelling to a time zone where it is still yesterday', () => {
    const h = habit({ streak: 12, completedToday: 1, lastCompletedDate: '2026-12-27' });
    expect(startHabitDay(h, '2026-12-26').streak).toBe(12);
  });

  it('keeps a real streak from an older version and drops the sample one', () => {
    expect(migrateHabit(habit({ streak: 4 }), '2026-03-05')).toMatchObject({ streak: 4, lastCompletedDate: '2026-03-04' });
    expect(migrateHabit(habit({ id: 'h2', streak: 5 }), '2026-03-05').streak).toBe(0);
  });
});

describe('saved data', () => {
  const load = async (state: object, version: number) => {
    await AsyncStorage.setItem('nexara-user-profile', JSON.stringify({ state, version }));
    await useUserProfileStore.persist.rehydrate();
    await Promise.resolve();
    return useUserProfileStore.getState();
  };

  it('never renames people or rewrites their course', async () => {
    const profile = await load({ displayName: 'Computer', course: 'Computer Networks' }, 1);
    expect(profile).toMatchObject({ displayName: 'Computer', course: 'Computer Networks' });
  });

  it('opens with an incomplete save instead of hanging', async () => {
    const profile = await load({ displayName: 'Asha', onboardingComplete: true }, 2);
    expect(profile.hydrated).toBe(true);
    expect(profile.goals.studyHoursPerDay).toBe(2);
    expect(profile.subjects).toEqual([]);
  });

  it('never overwrites a profile that failed to load', async () => {
    const saved = JSON.stringify({ state: { displayName: 'Asha', onboardingComplete: true, xp: 40 }, version: 3 });
    await AsyncStorage.setItem('nexara-user-profile', saved);
    useUserProfileStore.setState({ hydrated: false });
    await AsyncStorage.setItem('nexara-user-profile', saved);
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('disk busy'));
    await useUserProfileStore.persist.rehydrate();
    await Promise.resolve();
    quiet.mockRestore();
    expect(useProfileLoadStore.getState().failed).toBe(true);
    expect(await AsyncStorage.getItem('nexara-user-profile')).toBe(saved);

    await retryProfileLoad();
    await Promise.resolve();
    expect(useProfileLoadStore.getState().failed).toBe(false);
    expect(useUserProfileStore.getState()).toMatchObject({ displayName: 'Asha', xp: 40, hydrated: true });
  });

  it('forgets the profile photo when everything is cleared', async () => {
    useUserProfileStore.getState().setAvatarUri('file:///photo.jpg');
    await clearAllData();
    expect(useUserProfileStore.getState().avatarUri).toBeUndefined();
  });

  it('clears exams along with everything else', async () => {
    await useExamStore.getState().addExam({
      title: 'Maths', subject: 'Maths', date: '2099-01-01', color: '#60A5FA', notificationsEnabled: true,
    } as Parameters<ReturnType<typeof useExamStore.getState>['addExam']>[0]);
    useAnalyticsStore.getState().addStudyMinutes(25);
    await clearAllData();
    expect(useExamStore.getState().exams).toEqual([]);
    expect(useAnalyticsStore.getState().dailyHistory).toEqual({});
  });
});

it('keeps exam and focus alerts when other reminders are rescheduled', async () => {
  (Notifications.getAllScheduledNotificationsAsync as jest.Mock).mockResolvedValueOnce(
    ['habit-daily', 'deadline-d1-1 day', 'focus-end', 'exam-generated-id'].map((identifier) => ({ identifier })),
  );
  await rescheduleAllNotifications();
  const cancelled = (Notifications.cancelScheduledNotificationAsync as jest.Mock).mock.calls.flat();
  expect(cancelled).toEqual(['habit-daily', 'deadline-d1-1 day']);
});
