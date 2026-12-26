import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatClock, pauseTimer, remainingMs, startTimer, idleTimer } from '../src/services/focus/focusTimer';
import { ALERT_GRACE_MS } from '../src/services/focus/focusAlerts';
import { useFocusSessionStore } from '../src/stores/focusSessionStore';
import { useAnalyticsStore } from '../src/stores/analyticsStore';
import { useSettingsStore } from '../src/stores/settingsStore';
import { useUserProfileStore } from '../src/stores/userProfileStore';
import { useRewardsStore } from '../src/stores/rewardsStore';

const MIN = 60_000;
const START = new Date(2026, 2, 5, 14, 0).getTime();
const session = () => useFocusSessionStore.getState();
const flush = async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
};

beforeEach(() => {
  jest.useFakeTimers({ now: START });
  jest.clearAllMocks();
  session().reset();
  useFocusSessionStore.setState({ completedToday: 0, completedDate: '' });
  useAnalyticsStore.getState().resetAnalytics();
  useRewardsStore.getState().resetRewards();
  useUserProfileStore.getState().resetProfile();
  useSettingsStore.getState().resetSettings();
});
afterEach(() => jest.useRealTimers());

describe('timer maths', () => {
  it('counts frozen time', () => {
    const timer = startTimer(idleTimer('work'), 25, START);
    expect(remainingMs(timer, START + 8000)).toBe(25 * MIN - 8000);
  });

  it('resumes from where it was paused', () => {
    const paused = pauseTimer(startTimer(idleTimer('work'), 25, START), START + 5 * MIN);
    expect(remainingMs(paused, START + 60 * MIN)).toBe(20 * MIN);
    const resumed = startTimer(paused, 50, START + 60 * MIN);
    expect(resumed.endsAt).toBe(START + 80 * MIN);
    expect(resumed.durationMs).toBe(25 * MIN);
  });

  it('never shows more than the full length if the clock is moved back', () => {
    const timer = startTimer(idleTimer('work'), 25, START);
    expect(remainingMs(timer, START - 60 * MIN)).toBe(25 * MIN);
  });

  it('formats without skipping the first or last second', () => {
    expect(formatClock(25 * MIN)).toBe('25:00');
    expect(formatClock(1)).toBe('00:01');
    expect(formatClock(0)).toBe('00:00');
  });
});

describe('focus session', () => {
  it('credits a finished session exactly once', () => {
    session().start();
    jest.setSystemTime(START + 25 * MIN);
    expect(session().settle()).toBe('work');
    expect(session().settle()).toBeNull();
    expect(useAnalyticsStore.getState()).toMatchObject({ todayStudyMinutes: 25, totalPomodoros: 1 });
    expect(session().timer).toMatchObject({ phase: 'shortBreak', status: 'idle' });
  });

  it('gives no credit before the end or after a reset', () => {
    session().start();
    jest.setSystemTime(START + 24 * MIN);
    expect(session().settle()).toBeNull();
    session().reset();
    jest.setSystemTime(START + 30 * MIN);
    expect(session().settle()).toBeNull();
    expect(useAnalyticsStore.getState().totalPomodoros).toBe(0);
  });

  it('credits the day a session ended, even if the app opens the next day', () => {
    jest.setSystemTime(new Date(2026, 2, 5, 23, 0));
    session().start();
    jest.setSystemTime(new Date(2026, 2, 6, 9, 0));
    session().settle();
    const { dailyHistory, todayStudyMinutes } = useAnalyticsStore.getState();
    expect(dailyHistory).toEqual({ '2026-03-05': 25 });
    expect(todayStudyMinutes).toBe(0);
  });

  it('uses the length the session started with', () => {
    session().start();
    useSettingsStore.getState().setPomodoro({ workMinutes: 50, shortBreak: 5, longBreak: 15 });
    jest.setSystemTime(START + 25 * MIN);
    session().settle();
    expect(useAnalyticsStore.getState().todayStudyMinutes).toBe(25);
  });

  it('gives a long break after every fourth session', () => {
    const phases = [1, 2, 3, 4].map(() => {
      session().selectPhase('work');
      session().start();
      jest.setSystemTime(Date.now() + 25 * MIN);
      session().settle();
      return session().timer.phase;
    });
    expect(phases).toEqual(['shortBreak', 'shortBreak', 'shortBreak', 'longBreak']);
  });

  it('survives a restart', async () => {
    session().start();
    await flush();
    const saved = JSON.parse((await AsyncStorage.getItem('nexara-focus-session')) as string);
    expect(saved.state.timer).toMatchObject({ status: 'running', endsAt: START + 25 * MIN });

    useFocusSessionStore.setState({ timer: idleTimer('work') });
    await AsyncStorage.setItem('nexara-focus-session', JSON.stringify(saved));
    await useFocusSessionStore.persist.rehydrate();
    jest.setSystemTime(START + 10 * MIN);
    expect(remainingMs(session().timer, Date.now())).toBe(15 * MIN);
  });

  it('schedules the end alert at the start and cancels it on pause', async () => {
    session().start();
    await flush();
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: 'focus-end',
        trigger: expect.objectContaining({ type: 'date', date: START + 25 * MIN + ALERT_GRACE_MS }),
      }),
    );
    jest.clearAllMocks();
    session().pause();
    await flush();
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('focus-end');
  });

  it('never leaves an alert behind when paused right after starting', async () => {
    const order: string[] = [];
    (Notifications.scheduleNotificationAsync as jest.Mock).mockImplementationOnce(async () => order.push('schedule'));
    (Notifications.cancelScheduledNotificationAsync as jest.Mock).mockImplementationOnce(async () => order.push('cancel'));
    session().start();
    session().pause();
    await flush();
    expect(order).toEqual(['schedule', 'cancel']);
  });

  it('counts a session whose time was already up when reset is pressed', () => {
    session().start();
    jest.setSystemTime(START + 26 * MIN);
    session().reset();
    expect(useAnalyticsStore.getState().totalPomodoros).toBe(1);
  });
});
