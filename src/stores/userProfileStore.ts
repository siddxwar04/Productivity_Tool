import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Subject, UserGoals, UserProfile } from '../types';
import { useProfileLoadStore } from './profileLoadStore';
import { getXpForLevel, getXpToNextLevel } from '../constants/milestones';

const PROFILE_KEY = 'nexara-user-profile';
export const PROFILE_BACKUP_KEY = `${PROFILE_KEY}-backup`;

const defaultGoals: UserGoals = {
  targetGpa: 8.0,
  studyHoursPerDay: 2,
  bedtimeHour: 23,
};

interface UserProfileState extends UserProfile {
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
  setDisplayName: (name: string) => void;
  setUniversity: (uni: string) => void;
  setCourse: (course: string) => void;
  setSubjectCount: (count: number) => void;
  setSubjects: (subjects: Subject[]) => void;
  addSubject: (subject: Subject) => void;
  removeSubject: (id: string) => void;
  setGoals: (goals: UserGoals) => void;
  setAvatarUri: (uri: string | undefined) => void;
  completeOnboarding: (data: Partial<UserProfile>) => void;
  replayOnboarding: () => void;
  addXp: (amount: number) => void;
  resetProfile: () => void;
  xpToNextLevel: () => number;
  xpProgress: () => number;
}

const initialProfile: UserProfile = {
  displayName: 'Student',
  university: '',
  course: '',
  subjectCount: 0,
  subjects: [],
  goals: defaultGoals,
  onboardingComplete: false,
  level: 1,
  xp: 0,
};

type PersistedProfile = Pick<
  UserProfileState,
  | 'displayName'
  | 'university'
  | 'course'
  | 'subjectCount'
  | 'avatarUri'
  | 'subjects'
  | 'goals'
  | 'onboardingComplete'
  | 'level'
  | 'xp'
>;

/** Convert targetGpa from 4-point scale to 10-point scale. */
function fixGpaScale(profile: PersistedProfile): PersistedProfile {
  if (profile.goals?.targetGpa !== undefined && profile.goals.targetGpa <= 4.0) {
    return {
      ...profile,
      goals: { ...profile.goals, targetGpa: Math.round(profile.goals.targetGpa * 2.5 * 10) / 10 },
    };
  }
  return profile;
}

/** Fills in anything missing, so an incomplete save can't stop the app from opening. */
function withDefaults(persisted: unknown): PersistedProfile {
  const saved = (persisted ?? {}) as Partial<PersistedProfile>;
  return {
    ...initialProfile,
    ...saved,
    // Named even when missing, so a photo removed in another tab doesn't linger here.
    avatarUri: saved.avatarUri,
    subjects: Array.isArray(saved.subjects) ? saved.subjects : [],
    goals: { ...defaultGoals, ...saved.goals },
  };
}

export const useUserProfileStore = create<UserProfileState>()(
  persist(
    (set, get) => ({
      ...initialProfile,
      hydrated: false,
      setHydrated: (v) => set({ hydrated: v }),
      setDisplayName: (displayName) => set({ displayName }),
      setUniversity: (university) => set({ university }),
      setCourse: (course) => set({ course }),
      setSubjectCount: (subjectCount) => set({ subjectCount }),
      setSubjects: (subjects) => set({ subjects }),
      addSubject: (subject) =>
        set((s) => ({ subjects: [...s.subjects, subject].slice(0, 8) })),
      removeSubject: (id) =>
        set((s) => ({ subjects: s.subjects.filter((sub) => sub.id !== id) })),
      setGoals: (goals) => set({ goals }),
      setAvatarUri: (avatarUri) => set({ avatarUri }),
      completeOnboarding: (data) => {
        const validSubjects = (data.subjects ?? []).filter((s) => s.name.trim());
        set({
          ...data,
          onboardingComplete: true,
          displayName: data.displayName?.trim() || 'Student',
          university: data.university?.trim() ?? '',
          subjects: validSubjects,
          subjectCount: validSubjects.length,
        });
      },
      replayOnboarding: () => set({ onboardingComplete: false }),
      addXp: (amount) => {
        const state = get();
        let newXp = state.xp + amount;
        let newLevel = state.level;
        while (newLevel < 10) {
          const range = getXpToNextLevel(newLevel) - getXpForLevel(newLevel);
          if (newXp < range) break;
          newXp -= range;
          newLevel += 1;
        }
        set({ xp: newXp, level: newLevel });
      },
      resetProfile: () => set({ ...initialProfile, avatarUri: undefined, hydrated: true }),
      xpToNextLevel: () => getXpToNextLevel(get().level),
      xpProgress: () => {
        const level = get().level;
        const xp = get().xp;
        const threshold = getXpToNextLevel(level);
        const base = getXpForLevel(level);
        const range = threshold - base;
        if (range <= 0) return 1;
        return Math.min(xp / range, 1);
      },
    }),
    {
      name: PROFILE_KEY,
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persisted, version) => {
        const profile = withDefaults(persisted);
        return version < 3 ? fixGpaScale(profile) : profile;
      },
      merge: (persisted, current) => ({ ...current, ...withDefaults(persisted) }),
      onRehydrateStorage: () => (_state, error) => {
        // Runs before the store constant is assigned if storage answers synchronously.
        queueMicrotask(() => {
          if (error) {
            console.error('[userProfileStore] saved profile could not be read:', error);
            useProfileLoadStore.setState({ failed: true });
            return;
          }
          useProfileLoadStore.setState({ failed: false });
          const { hydrated, setHydrated } = useUserProfileStore.getState();
          if (!hydrated) setHydrated(true);
        });
      },
      partialize: (state) => ({
        displayName: state.displayName,
        university: state.university,
        course: state.course,
        subjectCount: state.subjectCount,
        avatarUri: state.avatarUri,
        subjects: state.subjects,
        goals: state.goals,
        onboardingComplete: state.onboardingComplete,
        level: state.level,
        xp: state.xp,
      }),
    },
  ),
);

export async function retryProfileLoad(): Promise<void> {
  await useUserProfileStore.persist.rehydrate();
}

/**
 * For a profile that can't be read: sets it aside, then starts with a new one.
 * Rejects without deleting anything if a copy can't be made.
 */
export async function recoverWithBackup(): Promise<void> {
  await retryProfileLoad();
  if (useUserProfileStore.persist.hasHydrated()) return; // Readable after all.
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  if (raw !== null) await AsyncStorage.setItem(PROFILE_BACKUP_KEY, raw);
  await deleteSavedProfile();
}

export async function deleteSavedProfile(): Promise<void> {
  await AsyncStorage.removeItem(PROFILE_KEY);
  await retryProfileLoad();
}
