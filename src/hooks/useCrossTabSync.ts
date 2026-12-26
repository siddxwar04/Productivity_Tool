import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useDeadlinesStore } from '../stores/deadlinesStore';
import { useExamStore } from '../stores/examStore';
import { useFlashcardsStore } from '../stores/flashcardsStore';
import { useFocusSessionStore } from '../stores/focusSessionStore';
import { useGradesStore } from '../stores/gradesStore';
import { useHabitsStore } from '../stores/habitsStore';
import { useLeaderboardStore } from '../stores/leaderboardStore';
import { useMoodStore } from '../stores/moodStore';
import { useNotesStore } from '../stores/notesStore';
import { usePlannerStore } from '../stores/plannerStore';
import { useResourcesStore } from '../stores/resourcesStore';
import { useRewardsStore } from '../stores/rewardsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useSleepStore } from '../stores/sleepStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { PersistedStore } from '../utils/hydration';

const STORES: Record<string, PersistedStore> = {
  'nexara-focus-session': useFocusSessionStore,
  'nexara-analytics': useAnalyticsStore,
  'nexara-user-profile': useUserProfileStore,
  'nexara-rewards': useRewardsStore,
  'nexara-habits': useHabitsStore,
  'nexara-leaderboard': useLeaderboardStore,
  'nexara-deadlines': useDeadlinesStore,
  'nexara-notes': useNotesStore,
  'nexara-flashcards': useFlashcardsStore,
  'nexara-grades': useGradesStore,
  'nexara-planner': usePlannerStore,
  'nexara-exams': useExamStore,
  'nexara-mood': useMoodStore,
  'nexara-sleep': useSleepStore,
  'nexara-resources': useResourcesStore,
  'nexara-settings': useSettingsStore,
};

/** On web, picks up changes made in another tab so an old tab can't overwrite them. */
export function useCrossTabSync(): void {
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.newValue !== null) void STORES[event.key]?.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
}
