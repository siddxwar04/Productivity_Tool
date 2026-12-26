import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

export type MainTabParamList = {
  Today: undefined;
  Study: undefined;
  Progress: undefined;
  You: undefined;
};

/** Everything except the four tabs opens above them, so Back returns to wherever it was opened from. */
export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: undefined;
  // Study
  Pomodoro: undefined;
  Planner: undefined;
  Deadlines: undefined;
  AddTask: { deadlineId?: string } | undefined;
  ExamSetup: { examId?: string } | undefined;
  Notes: undefined;
  NoteEditor: { noteId?: string };
  Flashcards: undefined;
  DeckDetail: { deckId: string };
  Review: { deckId: string };
  Grades: undefined;
  Resources: undefined;
  ResourceViewer: { title: string; type: 'pdf' | 'image'; localUri: string };
  SmartSchedule: undefined;
  StudyBuddy: undefined;
  Articles: undefined;
  ArticleViewer: { url: string; title: string };
  // Progress
  Habits: undefined;
  Milestones: undefined;
  Leaderboard: undefined;
  LeaderboardSettings: undefined;
  LogMood: undefined;
  Sleep: undefined;
  Breaks: undefined;
  Yoga: undefined;
  YogaPlayer: { videoId: string; title: string };
  // You
  Details: undefined;
  FocusSettings: undefined;
  Notifications: undefined;
  Data: undefined;
};

export type RootScreenProps<Name extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, Name>;

export type TabScreenProps<Name extends keyof MainTabParamList> = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, Name>,
  NativeStackScreenProps<RootStackParamList>
>;

export type SocialStackParamList = {
  SocialHub: undefined;
  Groups: undefined;
  Peers: undefined;
  Leaderboard: undefined;
  Friends: undefined;
};
