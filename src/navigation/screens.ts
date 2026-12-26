import { lazyNamedScreen } from './lazyScreen';

/** Loaded the first time each one opens. */
export const PomodoroScreen = lazyNamedScreen(() => require('../screens/Time/PomodoroScreen'), 'PomodoroScreen');
export const PlannerScreen = lazyNamedScreen(() => require('../screens/Time/PlannerScreen'), 'PlannerScreen');
export const DeadlinesScreen = lazyNamedScreen(() => require('../screens/Time/DeadlinesScreen'), 'DeadlinesScreen');
export const AddTaskScreen = lazyNamedScreen(() => require('../screens/Time/AddTaskScreen'), 'AddTaskScreen');
export const ExamSetupScreen = lazyNamedScreen(() => require('../screens/ExamSetupScreen'), 'ExamSetupScreen');
export const NotesListScreen = lazyNamedScreen(() => require('../screens/Academics/NotesListScreen'), 'NotesListScreen');
export const NoteEditorScreen = lazyNamedScreen(() => require('../screens/Academics/NoteEditorScreen'), 'NoteEditorScreen');
export const FlashcardsScreen = lazyNamedScreen(() => require('../screens/Academics/FlashcardsScreen'), 'FlashcardsScreen');
export const DeckDetailScreen = lazyNamedScreen(() => require('../screens/Academics/DeckDetailScreen'), 'DeckDetailScreen');
export const ReviewScreen = lazyNamedScreen(() => require('../screens/Academics/ReviewScreen'), 'ReviewScreen');
export const GradesScreen = lazyNamedScreen(() => require('../screens/Academics/GradesScreen'), 'GradesScreen');
export const ResourcesScreen = lazyNamedScreen(() => require('../screens/Academics/ResourcesScreen'), 'ResourcesScreen');
export const ResourceViewerScreen = lazyNamedScreen(() => require('../screens/Academics/ResourceViewerScreen'), 'ResourceViewerScreen');
export const SmartScheduleScreen = lazyNamedScreen(() => require('../screens/Study/SmartScheduleScreen'), 'SmartScheduleScreen');
export const StudyBuddyScreen = lazyNamedScreen(() => require('../screens/Study/StudyBuddyScreen'), 'StudyBuddyScreen');
export const ArticlesScreen = lazyNamedScreen(() => require('../screens/Academics/ArticlesScreen'), 'ArticlesScreen');
export const ArticleViewerScreen = lazyNamedScreen(() => require('../screens/Academics/ArticleViewerScreen'), 'ArticleViewerScreen');
export const HabitsScreen = lazyNamedScreen(() => require('../screens/Progress/HabitsScreen'), 'HabitsScreen');
export const MilestonesScreen = lazyNamedScreen(() => require('../screens/Progress/MilestonesScreen'), 'MilestonesScreen');
export const LeaderboardScreen = lazyNamedScreen(() => require('../screens/Leaderboard/LeaderboardScreen'), 'LeaderboardScreen');
export const LeaderboardSettingsScreen = lazyNamedScreen(
  () => require('../screens/Leaderboard/LeaderboardSettingsScreen'),
  'LeaderboardSettingsScreen',
);
export const LogMoodScreen = lazyNamedScreen(() => require('../screens/Wellness/MoodScreen'), 'LogMoodScreen');
export const SleepScreen = lazyNamedScreen(() => require('../screens/Wellness/SleepScreen'), 'SleepScreen');
export const BreaksScreen = lazyNamedScreen(() => require('../screens/Wellness/BreaksScreen'), 'BreaksScreen');
export const YogaScreen = lazyNamedScreen(() => require('../screens/Wellness/YogaScreen'), 'YogaScreen');
export const YogaPlayerScreen = lazyNamedScreen(() => require('../screens/Wellness/YogaPlayerScreen'), 'YogaPlayerScreen');
export const DetailsScreen = lazyNamedScreen(() => require('../screens/Profile/DetailsScreen'), 'DetailsScreen');
export const FocusSettingsScreen = lazyNamedScreen(() => require('../screens/Profile/FocusSettingsScreen'), 'FocusSettingsScreen');
export const NotificationsScreen = lazyNamedScreen(() => require('../screens/Profile/NotificationsScreen'), 'NotificationsScreen');
export const DataScreen = lazyNamedScreen(() => require('../screens/Profile/DataScreen'), 'DataScreen');
