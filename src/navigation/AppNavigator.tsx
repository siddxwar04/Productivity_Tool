import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { OnboardingFlow } from '../screens/Onboarding/OnboardingFlow';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { useWebKeyboard } from '../hooks/useWebKeyboard';
import { MainTabNavigator } from './MainTabNavigator';
import * as Screens from './screens';
import { useProfileLoadStore } from '../stores/profileLoadStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { LoadErrorScreen } from '../screens/LoadErrorScreen';
import { useTheme } from '../theme/ThemeContext';
import { setupNotificationChannels } from '../services/notifications/notificationService';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const MODAL = { presentation: 'modal' } as const;

export function AppNavigator() {
  const { isDark, colors } = useTheme();
  const hydrated = useUserProfileStore((s) => s.hydrated);
  const loadFailed = useProfileLoadStore((s) => s.failed);
  const [ready, setReady] = useState(false);
  useWebKeyboard();

  useEffect(() => {
    setupNotificationChannels().finally(() => setReady(true));
  }, []);

  if (loadFailed) return <LoadErrorScreen />;

  if (!hydrated || !ready) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const navTheme = isDark
    ? { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.background, card: colors.surface, primary: colors.primary } }
    : { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.background, card: colors.surface, primary: colors.primary } };

  return (
    <NavigationContainer
      theme={navTheme}
      documentTitle={{ formatter: (options, route) => {
          // Until a tab has been opened, the route is the tab bar itself.
          const name = options?.title ?? route?.name ?? 'Today';
          return `${name === 'MainTabs' ? 'Today' : name} · Nexara`;
        } }}
    >
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        screenLayout={({ children, navigation }) => (
          <ErrorBoundary onLeave={navigation.canGoBack() ? navigation.goBack : undefined}>{children}</ErrorBoundary>
        )}
      >
        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
        <Stack.Screen name="Onboarding" component={OnboardingFlow} options={{ title: 'Set up Nexara' }} />
        <Stack.Screen name="Pomodoro" component={Screens.PomodoroScreen} options={{ title: 'Focus session' }} />
        <Stack.Screen name="Planner" component={Screens.PlannerScreen} options={{ title: 'Planner' }} />
        <Stack.Screen name="Deadlines" component={Screens.DeadlinesScreen} options={{ title: 'Deadlines' }} />
        <Stack.Screen name="AddTask" component={Screens.AddTaskScreen} options={{ ...MODAL, title: 'Deadline' }} />
        <Stack.Screen name="ExamSetup" component={Screens.ExamSetupScreen} options={{ ...MODAL, title: 'Exam' }} />
        <Stack.Screen name="Notes" component={Screens.NotesListScreen} options={{ title: 'Notes' }} />
        <Stack.Screen name="NoteEditor" component={Screens.NoteEditorScreen} options={{ ...MODAL, title: 'Note' }} />
        <Stack.Screen name="Flashcards" component={Screens.FlashcardsScreen} options={{ title: 'Flashcards' }} />
        <Stack.Screen name="DeckDetail" component={Screens.DeckDetailScreen} options={{ title: 'Deck' }} />
        <Stack.Screen name="Review" component={Screens.ReviewScreen} options={{ title: 'Review' }} />
        <Stack.Screen name="Grades" component={Screens.GradesScreen} options={{ title: 'Grades' }} />
        <Stack.Screen name="Resources" component={Screens.ResourcesScreen} options={{ title: 'Resources' }} />
        <Stack.Screen name="ResourceViewer" component={Screens.ResourceViewerScreen} options={{ ...MODAL, title: 'Resource' }} />
        <Stack.Screen name="SmartSchedule" component={Screens.SmartScheduleScreen} options={{ title: 'Suggested plan' }} />
        <Stack.Screen name="StudyBuddy" component={Screens.StudyBuddyScreen} options={{ title: 'Quiz' }} />
        <Stack.Screen name="Articles" component={Screens.ArticlesScreen} options={{ title: 'Articles' }} />
        <Stack.Screen name="ArticleViewer" component={Screens.ArticleViewerScreen} options={{ ...MODAL, title: 'Article' }} />
        <Stack.Screen name="Habits" component={Screens.HabitsScreen} options={{ title: 'Habits' }} />
        <Stack.Screen name="Milestones" component={Screens.MilestonesScreen} options={{ title: 'Milestones' }} />
        <Stack.Screen name="Leaderboard" component={Screens.LeaderboardScreen} options={{ title: 'Leaderboard' }} />
        <Stack.Screen
          name="LeaderboardSettings"
          component={Screens.LeaderboardSettingsScreen}
          options={{ title: 'Friends and privacy' }}
        />
        <Stack.Screen name="LogMood" component={Screens.LogMoodScreen} options={{ ...MODAL, title: 'Mood' }} />
        <Stack.Screen name="Sleep" component={Screens.SleepScreen} options={{ title: 'Sleep' }} />
        <Stack.Screen name="Breaks" component={Screens.BreaksScreen} options={{ title: 'Take a break' }} />
        <Stack.Screen name="Yoga" component={Screens.YogaScreen} options={{ title: 'Yoga and meditation' }} />
        <Stack.Screen name="YogaPlayer" component={Screens.YogaPlayerScreen} options={{ ...MODAL, title: 'Video' }} />
        <Stack.Screen name="Details" component={Screens.DetailsScreen} options={{ title: 'Your details' }} />
        <Stack.Screen name="FocusSettings" component={Screens.FocusSettingsScreen} options={{ title: 'Focus and daily goal' }} />
        <Stack.Screen name="Notifications" component={Screens.NotificationsScreen} options={{ title: 'Reminders' }} />
        <Stack.Screen name="Data" component={Screens.DataScreen} options={{ title: 'Data and privacy' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
