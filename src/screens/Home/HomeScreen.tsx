import React, { useMemo } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FocusSessionCard } from '../../components/ui/FocusSessionCard';
import { GradientCard } from '../../components/ui/GradientCard';
import { HabitRing } from '../../components/ui/HabitRing';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Text } from '../../components/ui/Text';
import { useStreak } from '../../hooks/useStreak';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { useAnalyticsStore } from '../../stores/analyticsStore';
import { useDeadlinesStore } from '../../stores/deadlinesStore';
import { useExamStore } from '../../stores/examStore';
import { useFocusSessionStore } from '../../stores/focusSessionStore';
import { useHabitsStore } from '../../stores/habitsStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { getDaysLeft } from '../../types/exam';
import { formatCountdown, formatDate, formatStudyTime, getGreeting } from '../../utils/helpers';
import { SCREEN_TITLE, SECTION_HEADING } from '../../utils/typography';

type HomeNav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

function examCountdown(date: string): string {
  const days = getDaysLeft(date);
  if (days === 0) return 'Exam day today';
  return days === 1 ? '1 day away' : `${days} days away`;
}

export function HomeScreen() {
  const navigation = useNavigation<HomeNav>();
  const { colors, accentGradient } = useTheme();
  const displayName = useUserProfileStore((s) => s.displayName);
  const goalMinutes = useUserProfileStore((s) => s.goals.studyHoursPerDay) * 60;
  const todayMinutes = useAnalyticsStore((s) => s.todayStudyMinutes);
  const sessionActive = useFocusSessionStore((s) => s.timer.status !== 'idle');
  const { current: streak } = useStreak();
  const habits = useHabitsStore((s) => s.habits);
  const toggleHabit = useHabitsStore((s) => s.toggleHabitProgress);
  const deadlines = useDeadlinesStore((s) => s.deadlines);
  const upcoming = useMemo(() => useDeadlinesStore.getState().getUpcoming(3), [deadlines]);
  const exams = useExamStore((s) => s.exams);
  const nextExam = useMemo(() => useExamStore.getState().getNextExam(), [exams]);

  const goalMet = todayMinutes >= goalMinutes;
  const goalShare = goalMinutes > 0 ? Math.min(todayMinutes / goalMinutes, 1) : 1;

  // `initial: false` keeps the Study hub underneath, so back and re-tapping the tab reach it.
  const openFocus = () => navigation.navigate('Study', { screen: 'Pomodoro', initial: false });
  const quickAdd = [
    {
      icon: 'add-circle-outline',
      label: 'Task',
      onPress: () => navigation.navigate('Study', { screen: 'AddTask', initial: false }),
    },
    {
      icon: 'document-text-outline',
      label: 'Note',
      onPress: () => navigation.navigate('Study', { screen: 'NoteEditor', params: {}, initial: false }),
    },
    { icon: 'happy-outline', label: 'Mood', onPress: () => navigation.navigate('LogMood') },
  ] as const;

  return (
    <ScreenWrapper>
      <Text style={[styles.greeting, { color: colors.text }]} accessibilityRole="header">
        {getGreeting(displayName)}
      </Text>
      <Text style={[styles.date, { color: colors.textSecondary }]}>{formatDate()}</Text>

      <FocusSessionCard onOpen={openFocus} />

      <GradientCard style={styles.goalCard}>
        <Text style={styles.goalLabel}>{goalMet ? "Today's goal reached" : "Today's focus"}</Text>
        <Text style={styles.goalValue}>
          {formatStudyTime(todayMinutes)}
          <Text style={styles.goalOf}> of {formatStudyTime(goalMinutes)}</Text>
        </Text>
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityLabel="Daily focus goal"
          aria-valuenow={Math.round(goalShare * 100)}
        >
          <View style={[styles.fill, { width: `${goalShare * 100}%` }]} />
        </View>
        <Text style={styles.goalStreak}>
          {streak > 0 ? `🔥 ${streak} day streak` : 'Finish a session to start a streak'}
        </Text>
        {!sessionActive && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={openFocus}
            activeOpacity={0.85}
            style={styles.goalButton}
          >
            <Text style={[styles.goalButtonText, { color: accentGradient[0] }]}>Start focus</Text>
          </TouchableOpacity>
        )}
      </GradientCard>

      <Text style={[styles.section, { color: colors.text }]} accessibilityRole="header">
        Due next
      </Text>
      {upcoming.length === 0 && (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>
          Nothing due. You're all caught up.
        </Text>
      )}
      {upcoming.map((d) => (
        <TouchableOpacity
          key={d.id}
          accessibilityRole="button"
          accessibilityLabel={`${d.title}, ${formatCountdown(d.dueAt)}, ${d.priority} priority`}
          onPress={() => navigation.navigate('Study', { screen: 'Deadlines', initial: false })}
          style={[styles.row, { borderBottomColor: colors.border }]}
        >
          <View
            style={[
              styles.dot,
              {
                backgroundColor:
                  d.priority === 'high'
                    ? colors.error
                    : d.priority === 'medium'
                      ? colors.warning
                      : colors.success,
              },
            ]}
          />
          <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
            {d.title}
          </Text>
          <Text style={[styles.rowTime, { color: colors.textSecondary }]}>{formatCountdown(d.dueAt)}</Text>
        </TouchableOpacity>
      ))}
      {nextExam && (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.navigate('Goals', { screen: 'GoalsHub' })}
          style={[styles.row, { borderBottomColor: colors.border }]}
        >
          <Ionicons name="school-outline" size={16} color={nextExam.color} />
          <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
            {nextExam.title}
          </Text>
          <Text style={[styles.rowTime, { color: colors.textSecondary }]}>{examCountdown(nextExam.date)}</Text>
        </TouchableOpacity>
      )}

      {habits.length > 0 && (
        <>
          <Text style={[styles.section, { color: colors.text }]} accessibilityRole="header">
            Habits today
          </Text>
          <View style={styles.habits}>
            {habits.map((h) => (
              <TouchableOpacity
                key={h.id}
                accessibilityRole="button"
                accessibilityLabel={`${h.name}, ${h.completedToday} of ${h.targetPerDay} done today`}
                onPress={() => toggleHabit(h.id)}
              >
                <HabitRing name={h.name} progress={h.completedToday / h.targetPerDay} color={h.color} />
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      <Text style={[styles.section, { color: colors.text }]} accessibilityRole="header">
        Quick add
      </Text>
      <View style={styles.quickAdd}>
        {quickAdd.map((item) => (
          <TouchableOpacity
            key={item.label}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            onPress={item.onPress}
            style={[styles.quickButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name={item.icon} size={22} color={colors.primary} />
            <Text style={[styles.quickLabel, { color: colors.text }]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  greeting: { fontSize: 26, fontWeight: '700', ...SCREEN_TITLE },
  date: { fontSize: 14, marginTop: 4, marginBottom: 20 },

  goalCard: { padding: 20 },
  goalLabel: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  goalValue: { fontSize: 32, fontWeight: '700', color: '#FFFFFF', marginTop: 4 },
  goalOf: { fontSize: 18, fontWeight: '500', color: '#FFFFFF' },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)', marginTop: 12, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  goalStreak: { fontSize: 14, color: '#FFFFFF', marginTop: 12 },
  goalButton: {
    minHeight: 48,
    borderRadius: 12,
    marginTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  goalButtonText: { fontSize: 16, fontWeight: '700' },

  section: { fontSize: 18, fontWeight: '700', marginTop: 28, marginBottom: 8, ...SECTION_HEADING },
  empty: { fontSize: 14, paddingVertical: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dot: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 4 },
  rowTitle: { flex: 1, fontSize: 15, fontWeight: '600' },
  rowTime: { fontSize: 13 },
  habits: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, marginTop: 4 },
  quickAdd: { flexDirection: 'row', gap: 10, marginTop: 4 },
  quickButton: {
    flex: 1,
    minHeight: 64,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  quickLabel: { fontSize: 13, fontWeight: '600' },
});
