import AsyncStorage from '@react-native-async-storage/async-storage';
import { cancelFocusEndAlert } from './focus/focusAlerts';
import { idleTimer } from './focus/focusTimer';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { rescheduleAllNotifications } from './notifications/notificationService';
import { deleteStoredFiles } from './resourceFiles';
import { BACKUP_FILE, saveTextFile } from './saveTextFile';
import { PROFILE_BACKUP_KEY, useUserProfileStore } from '../stores/userProfileStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useNotificationSettingsStore } from '../stores/notificationSettingsStore';
import { useHabitsStore } from '../stores/habitsStore';
import { useDeadlinesStore } from '../stores/deadlinesStore';
import { useExamStore } from '../stores/examStore';
import { useFocusSessionStore } from '../stores/focusSessionStore';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useNotesStore } from '../stores/notesStore';
import { useFlashcardsStore } from '../stores/flashcardsStore';
import { useGradesStore } from '../stores/gradesStore';
import { usePlannerStore } from '../stores/plannerStore';
import { useMoodStore } from '../stores/moodStore';
import { useSleepStore } from '../stores/sleepStore';
import { useResourcesStore } from '../stores/resourcesStore';
import { useGroupsStore } from '../stores/groupsStore';
import { useLeaderboardStore } from '../stores/leaderboardStore';
import { usePeersStore } from '../stores/peersStore';
import { useArticleStore } from '../stores/articleStore';

const STORAGE_KEYS = [
  'nexara-user-profile', PROFILE_BACKUP_KEY, 'nexara-settings', 'nexara-notifications',
  'nexara-habits', 'nexara-deadlines', 'nexara-streak', 'nexara-exams', 'nexara-focus-session', 'nexara-analytics',
  'nexara-rewards', 'nexara-notes', 'nexara-flashcards', 'nexara-grades',
  'nexara-planner', 'nexara-mood', 'nexara-sleep', 'nexara-resources',
  'nexara-groups', 'nexara-peers', 'article-store', 'nexara-leaderboard',
];

export async function exportAllData(): Promise<void> {
  const data: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    profile: useUserProfileStore.getState(),
    settings: useSettingsStore.getState(),
    notifications: useNotificationSettingsStore.getState(),
    habits: useHabitsStore.getState(),
    deadlines: useDeadlinesStore.getState(),
    exams: useExamStore.getState().exams,
    analytics: useAnalyticsStore.getState(),
    rewards: useRewardsStore.getState(),
    notes: useNotesStore.getState(),
    flashcards: useFlashcardsStore.getState(),
    grades: useGradesStore.getState(),
    planner: usePlannerStore.getState(),
    mood: useMoodStore.getState(),
    sleep: useSleepStore.getState(),
    resources: useResourcesStore.getState(),
    groups: useGroupsStore.getState(),
    peers: usePeersStore.getState(),
  };

  const json = JSON.stringify(data, null, 2);
  await saveTextFile(BACKUP_FILE, json, 'application/json', 'Save a copy of your Nexara data');
}

type Saved = Record<string, unknown>;

interface RestorableStore {
  getInitialState: () => object;
  setState: (state: never) => void;
}

const RESTORABLE: Record<string, RestorableStore> = {
  profile: useUserProfileStore,
  settings: useSettingsStore,
  notifications: useNotificationSettingsStore,
  habits: useHabitsStore,
  deadlines: useDeadlinesStore,
  analytics: useAnalyticsStore,
  rewards: useRewardsStore,
  notes: useNotesStore,
  flashcards: useFlashcardsStore,
  grades: useGradesStore,
  planner: usePlannerStore,
  mood: useMoodStore,
  sleep: useSleepStore,
  resources: useResourcesStore,
};

const isObject = (value: unknown): value is Saved =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Takes saved values only where they have the kind of value the app expects. The rest go back to the defaults. */
function matching(initial: object, saved: Saved): Saved {
  const result: Saved = {};
  for (const [key, standard] of Object.entries(initial)) {
    if (typeof standard === 'function') continue;
    const value = saved[key];
    if (Array.isArray(standard)) result[key] = Array.isArray(value) ? value.filter((v) => v != null) : standard;
    else if (isObject(standard)) {
      // An empty object holds free-form keys, such as minutes per day.
      if (!isObject(value)) result[key] = standard;
      else result[key] = Object.keys(standard).length > 0 ? { ...standard, ...matching(standard, value) } : value;
    } else result[key] = standard == null || typeof value === typeof standard ? (value ?? standard) : standard;
  }
  return result;
}

/** Reads a file made by "Save a copy". Returns null if it isn't one, before anything is changed. */
export function readBackup(json: string): Saved | null {
  try {
    const data: unknown = JSON.parse(json);
    return isObject(data) && typeof data.exportedAt === 'string' && isObject(data.profile) ? data : null;
  } catch {
    return null;
  }
}

/** Asks for a file. Returns undefined if the person changed their mind. */
export async function pickBackup(): Promise<Saved | null | undefined> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: Platform.OS === 'android' ? '*/*' : 'application/json',
    copyToCacheDirectory: true,
  });
  const file = picked.assets?.[0];
  if (!file) return undefined;
  return readBackup(file.file ? await file.file.text() : await FileSystem.readAsStringAsync(file.uri));
}

/** Replaces what's in the app with a saved copy. */
export async function restoreBackup(data: Saved): Promise<void> {
  for (const [name, store] of Object.entries(RESTORABLE)) {
    const saved = data[name];
    if (isObject(saved)) store.setState(matching(store.getInitialState(), saved) as never);
  }
  const profile = data.profile as Saved;
  useUserProfileStore.setState({
    avatarUri: typeof profile.avatarUri === 'string' ? profile.avatarUri : undefined,
    onboardingComplete: true,
    hydrated: true,
  });
  if (Array.isArray(data.exams)) useExamStore.setState({ exams: data.exams.filter(isObject) as never });
  await rescheduleAllNotifications();
}

/** Deletes the leaderboard account from the server too. If it can't be reached, the rest still goes. */
async function leaveLeaderboard(): Promise<void> {
  if (useLeaderboardStore.getState().profile !== null) {
    const { deleteAccount } = require('./leaderboard/api') as typeof import('./leaderboard/api');
    await deleteAccount().catch((error) => console.error('[clearAllData] leaderboard', error));
  }
  useLeaderboardStore.getState().reset();
}

export async function clearAllData(): Promise<void> {
  await leaveLeaderboard();
  useFocusSessionStore.setState({
    timer: idleTimer('work'),
    label: '',
    completedToday: 0,
    completedDate: '',
  });
  await cancelFocusEndAlert();
  // A file that can't be deleted mustn't stop the rest from being deleted.
  await deleteStoredFiles().catch((error) => console.error('[clearAllData] files', error));
  await useExamStore.getState().resetExams();
  await Promise.all(STORAGE_KEYS.map((key) => AsyncStorage.removeItem(key)));
  useUserProfileStore.getState().resetProfile();
  useSettingsStore.getState().resetSettings();
  useNotificationSettingsStore.getState().resetNotifications();
  useHabitsStore.getState().resetHabits();
  useDeadlinesStore.getState().resetDeadlines();
  useAnalyticsStore.getState().resetAnalytics();
  useRewardsStore.getState().resetRewards();
  useNotesStore.getState().resetNotes();
  useFlashcardsStore.getState().resetFlashcards();
  useGradesStore.getState().resetGrades();
  usePlannerStore.getState().resetPlanner();
  useMoodStore.getState().resetMood();
  useSleepStore.getState().resetSleep();
  useResourcesStore.getState().resetResources();
  useGroupsStore.getState().resetGroups();
  usePeersStore.getState().resetPeers();
  useArticleStore.getState().resetArticles();
}
