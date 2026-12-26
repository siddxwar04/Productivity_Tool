import React, { useMemo } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { HighlightText } from '../../components/ui/HighlightText';
import { ListRow } from '../../components/ui/ListRow';
import { Mark } from '../../components/ui/Mark';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { useCountdown } from '../../hooks/useCountdown';
import { useStreak } from '../../hooks/useStreak';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { formatClock, remainingMs } from '../../services/focus/focusTimer';
import { useAnalyticsStore } from '../../stores/analyticsStore';
import { useDeadlinesStore } from '../../stores/deadlinesStore';
import { useExamStore } from '../../stores/examStore';
import { useFocusSessionStore } from '../../stores/focusSessionStore';
import { useHabitsStore } from '../../stores/habitsStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/tokens';
import { formatDate, formatDue, formatStudyTime } from '../../utils/helpers';

type TodayNav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Today'>,
  NativeStackNavigationProp<RootStackParamList>
>;

/** Kept apart so the ticking clock re-renders one button, not the whole screen. */
function FocusButton({ onPress }: { onPress: () => void }) {
  const timer = useFocusSessionStore((s) => s.timer);
  const workMinutes = useSettingsStore((s) => s.pomodoro.workMinutes);
  useCountdown(timer.endsAt);

  let title = `Start ${workMinutes} min`;
  if (timer.status !== 'idle') {
    const kind = timer.phase === 'work' ? 'focus' : 'break';
    const verb = timer.status === 'running' ? 'Return to' : 'Resume';
    title = `${verb} ${kind}, ${formatClock(remainingMs(timer, Date.now()))} left`;
  }
  return <Button title={title} onPress={onPress} />;
}

function progressLine(minutes: number, goal: number, streak: number): string {
  const left = goal - minutes;
  const goalPart =
    minutes === 0
      ? `Today's goal is ${formatStudyTime(goal)}`
      : left > 0
        ? `${formatStudyTime(left)} left of today's ${formatStudyTime(goal)}`
        : `Today's ${formatStudyTime(goal)} is done`;
  return streak > 1 ? `${goalPart}. ${streak} days in a row.` : goalPart;
}

export function TodayScreen() {
  const navigation = useNavigation<TodayNav>();
  const { colors } = useTheme();
  const goalMinutes = useUserProfileStore((s) => s.goals.studyHoursPerDay) * 60;
  const todayMinutes = useAnalyticsStore((s) => s.todayStudyMinutes);
  const setLabel = useFocusSessionStore((s) => s.setLabel);
  const timerIdle = useFocusSessionStore((s) => s.timer.status === 'idle');
  const { current: streak } = useStreak();
  const habits = useHabitsStore((s) => s.habits);
  const toggleHabit = useHabitsStore((s) => s.toggleHabitProgress);
  const deadlines = useDeadlinesStore((s) => s.deadlines);
  const upcoming = useMemo(() => useDeadlinesStore.getState().getUpcoming(4), [deadlines]);
  const exams = useExamStore((s) => s.exams);
  const nextExam = useMemo(() => useExamStore.getState().getNextExam(), [exams]);

  // `initial: false` keeps the Study list underneath, so back and re-tapping the tab reach it.
  const openFocus = () => navigation.navigate('Study', { screen: 'Pomodoro', initial: false });
  const focusOn = (title: string) => {
    if (timerIdle) setLabel(title);
    openFocus();
  };
  const addDeadline = () => navigation.navigate('Study', { screen: 'AddTask', initial: false });

  const tickHabit = (id: string) => {
    void Haptics.selectionAsync();
    toggleHabit(id);
  };

  const quickAdd = [
    { icon: 'document-text-outline', label: 'Note', onPress: () => navigation.navigate('Study', { screen: 'NoteEditor', params: {}, initial: false }) },
    { icon: 'calendar-outline', label: 'Deadline', onPress: addDeadline },
    { icon: 'happy-outline', label: 'Mood', onPress: () => navigation.navigate('LogMood') },
  ] as const;

  return (
    <ScreenWrapper>
      <Text style={[styles.date, { color: colors.textSecondary }]} accessibilityRole="header">
        {formatDate()}
      </Text>
      <HighlightText
        animated
        progress={goalMinutes > 0 ? todayMinutes / goalMinutes : 1}
        label={`Focused ${formatStudyTime(todayMinutes)} of ${formatStudyTime(goalMinutes)} today`}
        style={styles.total}
      >
        {formatStudyTime(todayMinutes)}
      </HighlightText>
      <Text style={[styles.line, { color: colors.textSecondary }]}>
        {progressLine(todayMinutes, goalMinutes, streak)}
      </Text>
      <FocusButton onPress={openFocus} />

      <Section
        title="Due next"
        action={
          deadlines.length > 0
            ? { label: 'All', onPress: () => navigation.navigate('Study', { screen: 'Deadlines', initial: false }) }
            : undefined
        }
      >
        {upcoming.length === 0 && !nextExam && (
          <EmptyState
            title="Nothing due"
            body="Add the next thing you have to hand in and it will wait here until it's done."
            action={{ label: 'Add a deadline', onPress: addDeadline }}
          />
        )}
        {upcoming.map((d) => {
          const due = formatDue(d.dueAt);
          return (
            <ListRow
              key={d.id}
              title={d.title}
              onPress={() => focusOn(d.title)}
              accessibilityLabel={`Focus on ${d.title}, due ${due}`}
              leading={
                <Text style={[styles.due, { color: due === 'Late' ? colors.error : colors.textSecondary }]}>
                  {due}
                </Text>
              }
              trailing={<Ionicons name="play-outline" size={18} color={colors.textMuted} />}
            />
          );
        })}
        {nextExam && (
          <ListRow
            title={nextExam.title}
            onPress={() => focusOn(nextExam.title)}
            accessibilityLabel={`Focus on exam ${nextExam.title}, ${formatDue(nextExam.date)}`}
            leading={<Text style={[styles.due, { color: colors.textSecondary }]}>{formatDue(nextExam.date)}</Text>}
            trailing={<Text style={[styles.tag, { color: colors.textSecondary }]}>Exam</Text>}
          />
        )}
      </Section>

      <Section
        title="Habits"
        action={{
          label: habits.length > 0 ? 'Edit' : 'Add',
          onPress: () => navigation.navigate('Progress', { screen: 'Habits', initial: false }),
        }}
      >
        {habits.length === 0 ? (
          <Text style={[styles.line, { color: colors.textSecondary }]}>
            Small things to do every day. Tap one here to highlight it.
          </Text>
        ) : (
          <View style={styles.habits}>
            {habits.map((h) => {
              const done = h.completedToday >= h.targetPerDay;
              const count = h.targetPerDay > 1 && !done ? ` ${h.completedToday}/${h.targetPerDay}` : '';
              return (
                <TouchableOpacity
                  key={h.id}
                  accessibilityRole="checkbox"
                  aria-checked={done}
                  accessibilityLabel={`${h.name}, ${h.completedToday} of ${h.targetPerDay} done today`}
                  onPress={() => tickHabit(h.id)}
                  activeOpacity={0.6}
                  style={styles.habit}
                >
                  <Mark done={done} style={styles.habitText}>{`${h.name}${count}`}</Mark>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </Section>

      <Section title="Quick add">
        <View style={styles.quickAdd}>
          {quickAdd.map((item) => (
            <TouchableOpacity
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={`Add ${item.label.toLowerCase()}`}
              onPress={item.onPress}
              activeOpacity={0.6}
              style={[styles.quickButton, { borderColor: colors.border }]}
            >
              <Ionicons name={item.icon} size={18} color={colors.text} />
              <Text style={[styles.quickLabel, { color: colors.text }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Section>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  date: { fontSize: TYPE.body, marginBottom: SPACE.sm },
  total: { fontSize: TYPE.display, lineHeight: 64 },
  line: { fontSize: TYPE.body, lineHeight: 21, marginTop: SPACE.sm, marginBottom: SPACE.lg },
  due: { width: 88, fontSize: TYPE.caption },
  tag: { fontSize: TYPE.caption },
  habits: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14 },
  habit: { minHeight: 44, justifyContent: 'center', maxWidth: '100%' },
  habitText: { fontSize: TYPE.lead },
  quickAdd: { flexDirection: 'row', gap: SPACE.sm },
  quickButton: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: RADIUS.control,
  },
  quickLabel: { fontSize: TYPE.body, fontWeight: '600' },
});
