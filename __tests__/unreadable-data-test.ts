import { createElement } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusSessionEngine } from '../src/hooks/useFocusSessionEngine';
import { clearAllData } from '../src/services/exportData';
import { idleTimer } from '../src/services/focus/focusTimer';
import { useAnalyticsStore } from '../src/stores/analyticsStore';
import { useFocusSessionStore } from '../src/stores/focusSessionStore';
import { useNotificationSettingsStore } from '../src/stores/notificationSettingsStore';
import {
  PROFILE_BACKUP_KEY,
  deleteSavedProfile,
  recoverWithBackup,
  useUserProfileStore,
} from '../src/stores/userProfileStore';
import { Habit } from '../src/types';
import { startHabitDay, toggleHabit } from '../src/utils/habitStreak';

// Comes with jest-expo, which ships no types for it.
const { act, create } = require('react-test-renderer');

const MIN = 60_000;
const START = new Date(2026, 2, 5, 14, 0).getTime();
const PROFILE_KEY = 'nexara-user-profile';
const getItem = AsyncStorage.getItem as jest.Mock;
const schedule = Notifications.scheduleNotificationAsync as jest.Mock;
const session = () => useFocusSessionStore.getState();
const flush = async () => {
  for (let i = 0; i < 40; i += 1) await Promise.resolve();
};
const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
    await flush();
  });

let resume: () => void;
let engine: { unmount: () => void } | undefined;

async function mountEngine(): Promise<void> {
  await act(async () => {
    engine = create(createElement(() => {
      useFocusSessionEngine();
      return null;
    }));
    await flush();
  });
}

/** Leaves a store holding defaults while its real data is still on disk. */
async function failToLoadAnalytics(): Promise<string> {
  const saved = JSON.stringify({
    state: { dailyHistory: { '2026-03-01': 90 }, todayStudyMinutes: 0, totalStudyHours: 90, totalPomodoros: 80 },
    version: 0,
  });
  await AsyncStorage.setItem('nexara-analytics', saved);
  getItem.mockRejectedValueOnce(new Error('disk busy'));
  await useAnalyticsStore.persist.rehydrate();
  return saved;
}

beforeEach(async () => {
  jest.useFakeTimers({ now: START });
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    resume = () => listener('active');
    return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
  });
  await clearAllData();
  await flush();
  schedule.mockClear();
});

afterEach(async () => {
  await act(async () => engine?.unmount());
  engine = undefined;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('timer engine', () => {
  it('announces a session that ends while the app is open', async () => {
    await mountEngine();
    session().start();
    await flush();
    schedule.mockClear();
    await advance(25 * MIN);
    expect(useAnalyticsStore.getState().totalPomodoros).toBe(1);
    expect(schedule.mock.calls.map(([r]) => r.content.title)).toContain('Focus session complete');
  });

  it('does not announce again a session that ended while the app was away', async () => {
    await mountEngine();
    session().start();
    await flush();
    schedule.mockClear();
    jest.setSystemTime(START + 8 * 60 * MIN);
    resume();
    await advance(1);
    expect(useAnalyticsStore.getState().totalPomodoros).toBe(1);
    expect(schedule.mock.calls.map(([r]) => r.content.title)).not.toContain('Focus session complete');
  });

  it('still finishes sessions when notification settings cannot be read', async () => {
    await AsyncStorage.setItem('nexara-notifications', '{broken');
    await useNotificationSettingsStore.persist.rehydrate();
    expect(useNotificationSettingsStore.persist.hasHydrated()).toBe(false);
    await mountEngine();
    session().start();
    await advance(5000);
    await advance(25 * MIN);
    expect(useAnalyticsStore.getState().totalPomodoros).toBe(1);
    await AsyncStorage.removeItem('nexara-notifications');
    await useNotificationSettingsStore.persist.rehydrate();
  });

  it('waits for unreadable totals, then adds the session to them', async () => {
    session().start();
    await failToLoadAnalytics();
    await mountEngine();
    getItem.mockRejectedValueOnce(new Error('disk still busy'));
    await advance(26 * MIN);
    await advance(10_000);
    await advance(5000);
    expect(useAnalyticsStore.getState()).toMatchObject({ totalPomodoros: 81 });
    expect(useAnalyticsStore.getState().dailyHistory).toMatchObject({ '2026-03-01': 90, '2026-03-05': 25 });
  });
});

describe('unreadable totals', () => {
  it.each(['pause', 'reset', 'selectPhase'] as const)('%s never overwrites them', async (action) => {
    session().start();
    const saved = await failToLoadAnalytics();
    jest.setSystemTime(START + 26 * MIN);
    if (action === 'selectPhase') session().selectPhase('work');
    else session()[action]();
    await flush();
    expect(await AsyncStorage.getItem('nexara-analytics')).toBe(saved);
    // Ending it by hand discards it; the other two leave it waiting to be counted.
    expect(session().timer.status).toBe(action === 'reset' ? 'idle' : 'running');
    await useAnalyticsStore.persist.rehydrate();
  });
});

describe('unreadable profile', () => {
  it('is never deleted when no copy could be made', async () => {
    await AsyncStorage.setItem(PROFILE_KEY, '{broken');
    await useUserProfileStore.persist.rehydrate();
    getItem.mockRejectedValueOnce(new Error('busy')).mockRejectedValueOnce(new Error('busy'));
    await expect(recoverWithBackup()).rejects.toThrow('busy');
    expect(await AsyncStorage.getItem(PROFILE_KEY)).toBe('{broken');
    await deleteSavedProfile();
  });

  it('is copied before setting up again, and the copy goes with "Clear all data"', async () => {
    await AsyncStorage.setItem(PROFILE_KEY, '{broken');
    await useUserProfileStore.persist.rehydrate();
    await recoverWithBackup();
    expect(await AsyncStorage.getItem(PROFILE_BACKUP_KEY)).toBe('{broken');
    await clearAllData();
    expect(await AsyncStorage.getItem(PROFILE_BACKUP_KEY)).toBeNull();
  });

  it('opens normally if it turns out to be readable', async () => {
    const saved = JSON.stringify({ state: { displayName: 'Asha', onboardingComplete: true, xp: 40 }, version: 3 });
    await AsyncStorage.setItem(PROFILE_KEY, saved);
    getItem.mockRejectedValueOnce(new Error('busy'));
    await useUserProfileStore.persist.rehydrate();
    await recoverWithBackup();
    expect(useUserProfileStore.getState()).toMatchObject({ displayName: 'Asha', xp: 40 });
  });

  it('drops a photo that was removed in another tab', async () => {
    useUserProfileStore.getState().setAvatarUri('data:photo');
    await flush();
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify({ state: { displayName: 'Student' }, version: 3 }));
    await useUserProfileStore.persist.rehydrate();
    expect(useUserProfileStore.getState().avatarUri).toBeUndefined();
  });
});

it('a stuck notification call does not block later alerts', async () => {
  (Notifications.getPermissionsAsync as jest.Mock).mockImplementationOnce(() => new Promise(() => undefined));
  session().start();
  await flush();
  useFocusSessionStore.setState({ timer: idleTimer('work') });
  session().start();
  await flush();
  expect(schedule).not.toHaveBeenCalled();
  jest.advanceTimersByTime(5000);
  await flush();
  expect(schedule).toHaveBeenCalledTimes(1);
});

it('undoing a habit after travelling west keeps its streak', () => {
  const habit: Habit = {
    id: 'x', name: 'Read', targetPerDay: 1, completedToday: 0, color: '#000', streak: 12, lastCompletedDate: '2026-12-27',
  };
  const undone = toggleHabit(toggleHabit(startHabitDay(habit, '2026-12-26'), '2026-12-26'), '2026-12-26');
  expect(startHabitDay(undone, '2026-12-27').streak).toBe(12);
});
