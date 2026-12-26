import { NavigatorScreenParams } from '@react-navigation/native';

export type StudyStackParamList = {
  StudyHub: undefined;
  Pomodoro: undefined;
  Planner: undefined;
  Deadlines: undefined;
  AddTask: undefined;
  ExamSetup: { examId?: string } | undefined;
  Notes: undefined;
  NoteEditor: { noteId?: string };
  Flashcards: undefined;
  DeckDetail: { deckId: string };
  Review: { deckId: string };
  Grades: undefined;
  Resources: undefined;
  SmartSchedule: undefined;
  StudyBuddy: undefined;
  Articles: undefined;
  ArticleViewer: { url: string; title: string };
  ResourceViewer: { title: string; type: 'pdf' | 'image'; localUri: string };
};

export type ProgressStackParamList = {
  ProgressMain: undefined;
  Habits: undefined;
  Milestones: undefined;
  Mood: undefined;
  Sleep: undefined;
  Breaks: undefined;
  Yoga: undefined;
  YogaPlayer: { videoId: string; title: string };
};

export type SocialStackParamList = {
  SocialHub: undefined;
  Groups: undefined;
  Peers: undefined;
  Leaderboard: undefined;
  Friends: undefined;
};

export type ProfileStackParamList = {
  ProfileMain: undefined;
  Details: undefined;
  FocusSettings: undefined;
  Notifications: undefined;
  Data: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: undefined;
  LogMood: undefined;
};

export type MainTabParamList = {
  Today: undefined;
  Study: NavigatorScreenParams<StudyStackParamList>;
  Progress: NavigatorScreenParams<ProgressStackParamList>;
  You: NavigatorScreenParams<ProfileStackParamList>;
};
