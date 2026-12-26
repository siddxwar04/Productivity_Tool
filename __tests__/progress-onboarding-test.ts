import { visibleMilestones } from '../src/constants/milestones';
import { useAnalyticsStore } from '../src/stores/analyticsStore';
import { useDeadlinesStore } from '../src/stores/deadlinesStore';
import { useFlashcardsStore } from '../src/stores/flashcardsStore';
import { useFocusSessionStore } from '../src/stores/focusSessionStore';
import { useHabitsStore } from '../src/stores/habitsStore';
import { useUserProfileStore } from '../src/stores/userProfileStore';
import { formatDue } from '../src/utils/helpers';
import { summarizeTopics } from '../src/utils/topics';

const MINUTE = 60_000;
const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

beforeEach(async () => {
  await flush();
  useAnalyticsStore.getState().resetAnalytics();
  useFocusSessionStore.getState().reset();
  useFocusSessionStore.getState().setLabel('');
});

describe('session history', () => {
  it('records what a finished session was for', () => {
    const start = new Date(2026, 2, 5, 14, 0).getTime();
    jest.useFakeTimers({ now: start });
    useFocusSessionStore.getState().setLabel('History essay');
    useFocusSessionStore.getState().start();
    jest.setSystemTime(start + 30 * MINUTE);
    useFocusSessionStore.getState().settle();
    jest.useRealTimers();

    expect(useAnalyticsStore.getState().sessions).toEqual([
      { endedAt: start + 25 * MINUTE, minutes: 25, label: 'History essay' },
    ]);
  });

  it('keeps the newest sessions once the list is full', () => {
    const old = Array.from({ length: 2000 }, (_, i) => ({ endedAt: i, minutes: 1, label: '' }));
    useAnalyticsStore.setState({ sessions: old });
    useAnalyticsStore.getState().recordPomodoro({ endedAt: 5000, minutes: 25, label: 'New' });

    const { sessions } = useAnalyticsStore.getState();
    expect(sessions).toHaveLength(2000);
    expect(sessions[0].endedAt).toBe(1);
    expect(sessions[1999].label).toBe('New');
  });
});

describe('summarizeTopics', () => {
  it('adds up time per topic, most first, and ignores older sessions', () => {
    const sessions = [
      { endedAt: 5, minutes: 500, label: 'Too old' },
      { endedAt: 10, minutes: 25, label: 'Essay' },
      { endedAt: 20, minutes: 60, label: 'Maths' },
      { endedAt: 30, minutes: 50, label: ' Essay ' },
      { endedAt: 40, minutes: 10, label: '' },
    ];
    expect(summarizeTopics(sessions, 10)).toEqual([
      { label: 'Essay', minutes: 75 },
      { label: 'Maths', minutes: 60 },
      { label: 'Unnamed sessions', minutes: 10 },
    ]);
  });
});

describe('welcome screens', () => {
  it('keep the profile when someone replays them', () => {
    const subjects = [{ id: 's1', name: 'Calculus', color: '#000' }];
    useUserProfileStore.setState({
      displayName: 'Asha',
      university: 'Pune University',
      course: 'CSE',
      subjects,
      goals: { targetGpa: 9, studyHoursPerDay: 2, bedtimeHour: 23 },
      xp: 420,
    });
    useUserProfileStore.getState().replayOnboarding();
    useUserProfileStore.getState().completeOnboarding({ displayName: '  ', goals: { studyHoursPerDay: 3 } });

    expect(useUserProfileStore.getState()).toMatchObject({
      onboardingComplete: true,
      displayName: 'Asha',
      university: 'Pune University',
      course: 'CSE',
      subjects,
      goals: { targetGpa: 9, studyHoursPerDay: 3, bedtimeHour: 23 },
      xp: 420,
    });
  });
});

describe('a new install', () => {
  it('starts with no invented data', () => {
    expect(useHabitsStore.getInitialState().habits).toEqual([]);
    expect(useDeadlinesStore.getInitialState().deadlines).toEqual([]);
    expect(useFlashcardsStore.getInitialState().decks).toEqual([]);
    expect(useFlashcardsStore.getInitialState().cards).toEqual([]);
  });
});

describe('visibleMilestones', () => {
  it('shows a retired milestone only to people who earned it', () => {
    const ids = (unlocked: string[]) => visibleMilestones(unlocked).map((m) => m.id);
    expect(ids([])).not.toContain('night_owl');
    expect(ids(['night_owl'])).toContain('night_owl');
  });
});

describe('formatDue', () => {
  afterEach(() => jest.useRealTimers());

  it('uses calendar days, not 24-hour periods', () => {
    jest.useFakeTimers({ now: new Date(2026, 2, 10, 22, 0) });
    expect(formatDue(new Date(2026, 2, 10, 21, 0).toISOString())).toBe('Late');
    expect(formatDue(new Date(2026, 2, 10, 23, 0).toISOString())).toBe('Today');
    expect(formatDue(new Date(2026, 2, 11, 1, 0).toISOString())).toBe('Tomorrow');
    expect(formatDue(new Date(2026, 2, 13, 9, 0).toISOString())).toBe('Friday');
  });
});
