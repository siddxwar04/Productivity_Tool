import AsyncStorage from '@react-native-async-storage/async-storage';
import { cancelFocusEndAlert } from './focus/focusAlerts';
import { idleTimer } from './focus/focusTimer';
import { saveTextFile } from './saveTextFile';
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
import { usePeersStore } from '../stores/peersStore';
import { useArticleStore } from '../stores/articleStore';

const STORAGE_KEYS = [
  'nexara-user-profile', PROFILE_BACKUP_KEY, 'nexara-settings', 'nexara-notifications',
  'nexara-habits', 'nexara-deadlines', 'nexara-streak', 'nexara-exams', 'nexara-focus-session', 'nexara-analytics',
  'nexara-rewards', 'nexara-notes', 'nexara-flashcards', 'nexara-grades',
  'nexara-planner', 'nexara-mood', 'nexara-sleep', 'nexara-resources',
  'nexara-groups', 'nexara-peers', 'article-store',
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
  await saveTextFile('nexara-export.json', json, 'application/json', 'Export Nexara Data');
}

export async function clearAllData(): Promise<void> {
  useFocusSessionStore.setState({
    timer: idleTimer('work'),
    label: '',
    completedToday: 0,
    completedDate: '',
  });
  await cancelFocusEndAlert();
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
