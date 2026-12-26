import AsyncStorage from '@react-native-async-storage/async-storage';
import { readBackup, restoreBackup } from '../src/services/exportData';
import { isCardDue } from '../src/services/flashcards/spacedRepetition';
import { currentFileUri } from '../src/services/resourceFiles';
import { useAnalyticsStore } from '../src/stores/analyticsStore';
import { useNotesStore } from '../src/stores/notesStore';
import { usePlannerStore } from '../src/stores/plannerStore';
import { useSettingsStore } from '../src/stores/settingsStore';
import { useUserProfileStore } from '../src/stores/userProfileStore';
import { getDaysLeft } from '../src/types/exam';
import { lastDays } from '../src/utils/dates';
import { endOfDay, greeting } from '../src/utils/helpers';

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///new/Documents/',
  cacheDirectory: 'file:///new/Caches/',
  deleteAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

beforeEach(() => AsyncStorage.clear());
afterEach(() => jest.useRealTimers());

describe('loading a saved copy', () => {
  const copy = (extra: object = {}) =>
    JSON.stringify({ exportedAt: '2026-12-01T00:00:00.000Z', profile: { displayName: 'Sam' }, ...extra });

  it('refuses files that are not a Nexara copy', () => {
    expect(readBackup('not json')).toBeNull();
    expect(readBackup('[]')).toBeNull();
    expect(readBackup('{"profile":{}}')).toBeNull();
  });

  it('brings data back after everything was changed', async () => {
    useNotesStore.getState().addNote({ title: 'Kept', content: 'text' });
    useAnalyticsStore.getState().addStudyMinutes(25);
    const saved = JSON.stringify({
      exportedAt: new Date().toISOString(),
      profile: useUserProfileStore.getState(),
      notes: useNotesStore.getState(),
      analytics: useAnalyticsStore.getState(),
    });
    const history = useAnalyticsStore.getState().dailyHistory;
    useNotesStore.getState().resetNotes();
    useAnalyticsStore.getState().resetAnalytics();

    await restoreBackup(readBackup(saved)!);
    expect(useNotesStore.getState().notes.map((n) => n.title)).toEqual(['Kept']);
    expect(useAnalyticsStore.getState().dailyHistory).toEqual(history);
    expect(typeof useNotesStore.getState().addNote).toBe('function');
  });

  it('ignores values of the wrong kind and stays out of onboarding', async () => {
    await restoreBackup(
      readBackup(copy({ notes: { notes: 'broken', addNote: 'broken' }, settings: { focusModeApps: [null, 'X'] } }))!,
    );
    expect(useNotesStore.getState().notes).toEqual([]);
    expect(typeof useNotesStore.getState().addNote).toBe('function');
    expect(useSettingsStore.getState().focusModeApps).toEqual(['X']);
    const profile = useUserProfileStore.getState();
    expect(profile.displayName).toBe('Sam');
    expect(profile.goals.studyHoursPerDay).toBeGreaterThan(0);
    expect(profile.onboardingComplete).toBe(true);
  });
});

it('finds files again after iOS moves the app folder', () => {
  expect(currentFileUri('file:///old/Documents/resources/a.pdf')).toBe('file:///new/Documents/resources/a.pdf');
  expect(currentFileUri('blob:http://localhost/1')).toBe('blob:http://localhost/1');
});

it('makes a card reviewed last night due the next morning', () => {
  const card = { nextReviewAt: new Date(2026, 11, 2, 22, 0).toISOString() } as never;
  expect(isCardDue(card, new Date(2026, 11, 2, 8, 0))).toBe(true);
  expect(isCardDue(card, new Date(2026, 11, 1, 23, 0))).toBe(false);
});

it('counts exam days by calendar day and keeps an exam open until its day ends', () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 15, 0) });
  expect(getDaysLeft(new Date(2026, 11, 2).toISOString())).toBe(1);
  expect(Date.parse(endOfDay(new Date(2026, 11, 1).toISOString()))).toBeGreaterThan(Date.now());
  expect(endOfDay('nonsense')).toBe('');
});

it('duplicates a study block without renaming its subject', () => {
  usePlannerStore.getState().resetPlanner();
  const store = usePlannerStore.getState();
  const id = store.addBlock({ title: 'Maths', dayOfWeek: 1, startHour: 9, startMinute: 0, durationMinutes: 60, color: '#000000' } as never);
  store.duplicateBlock(id);
  expect(usePlannerStore.getState().blocks.map((b) => b.title)).toEqual(['Maths', 'Maths']);
});

describe('Home', () => {
  it('greets by first name and time of day, or without a name', () => {
    expect(greeting('Asha Rao', 9)).toBe('Good morning, Asha');
    expect(greeting('  ', 13)).toBe('Good afternoon');
    expect(greeting('Student', 20)).toBe('Good evening');
  });

  it('lists the last 7 days ending today', () => {
    const days = lastDays({ '2026-12-26': 75, '2026-12-20': 30, '2026-12-19': 99 }, 7, '2026-12-26');
    expect(days.map((d) => d.minutes)).toEqual([30, 0, 0, 0, 0, 0, 75]);
    expect(days[6].key).toBe('2026-12-26');
    expect(days[0].long).toBe('Sunday');
  });
});
