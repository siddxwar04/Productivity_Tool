import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { EmptyState } from '../../components/ui/EmptyState';
import { ExamCountdownCard } from '../../components/ui/ExamCountdownCard';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper, TAB_EDGES } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { WeekChart } from '../../components/ui/WeekChart';
import { visibleMilestones } from '../../constants/milestones';
import { useStreak } from '../../hooks/useStreak';
import { leaderboardAvailable } from '../../services/leaderboard/config';
import { useLeaderboardStore } from '../../stores/leaderboardStore';
import { TabScreenProps } from '../../navigation/types';
import { useAnalyticsStore } from '../../stores/analyticsStore';
import { useExamStore } from '../../stores/examStore';
import { useHabitsStore } from '../../stores/habitsStore';
import { useMoodStore } from '../../stores/moodStore';
import { useRewardsStore } from '../../stores/rewardsStore';
import { useSleepStore } from '../../stores/sleepStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { dateKey, shiftDateKey } from '../../utils/dates';
import { formatStudyTime } from '../../utils/helpers';
import { MOOD_LABELS } from '../../utils/moodHelpers';
import { summarizeTopics } from '../../utils/topics';
import { summarizeWeek, WeekSummary } from '../../utils/weekSummary';
import { HEADING } from '../../utils/typography';

const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;

function compareWeeks({ minutes, previousMinutes }: WeekSummary): string {
  const base = 'in the last 7 days';
  const change = minutes - previousMinutes;
  if (previousMinutes === 0) return base;
  if (change === 0) return `${base}, the same as the 7 before`;
  return `${base}, ${formatStudyTime(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than the 7 before`;
}

export function ProgressScreen({ navigation }: TabScreenProps<'Progress'>) {
  const { colors } = useTheme();
  const today = dateKey();

  const history = useAnalyticsStore((s) => s.dailyHistory);
  const sessions = useAnalyticsStore((s) => s.sessions);
  const totalSessions = useAnalyticsStore((s) => s.totalPomodoros);
  const totalHours = useAnalyticsStore((s) => s.totalStudyHours);
  const goalMinutes = useUserProfileStore((s) => s.goals.studyHoursPerDay) * 60;
  const { current, longest } = useStreak();
  const week = useMemo(() => summarizeWeek(history, today), [history, today]);
  const topics = useMemo(
    () => summarizeTopics(sessions, new Date(`${shiftDateKey(today, -6)}T00:00:00`).getTime()).slice(0, 5),
    [sessions, today],
  );

  const habits = useHabitsStore((s) => s.habits);
  const habitsDone = habits.filter((h) => h.completedToday >= h.targetPerDay).length;
  const onLeaderboard = useLeaderboardStore((s) => s.profile !== null);
  const unlocked = useRewardsStore((s) => s.unlockedMilestoneIds);
  const milestones = visibleMilestones(unlocked);
  const mood = useMoodStore((s) => s.entries.find((e) => e.date === today));
  const sleep = useSleepStore((s) => s.entries.find((e) => e.date === today));

  const exams = useExamStore((s) => s.exams);
  const nextExam = useMemo(() => useExamStore.getState().getNextExam(), [exams]);
  const openExam = (examId?: string) =>
    navigation.navigate('ExamSetup', examId ? { examId } : undefined);

  const hasHistory = totalHours > 0;

  return (
    <ScreenWrapper edges={TAB_EDGES}>
      <ScreenHeader title="Progress" />

      {hasHistory ? (
        <>
          <Text style={[styles.total, { color: colors.text }]}>{formatStudyTime(week.minutes)}</Text>
          <Text style={[styles.compare, { color: colors.textSecondary }]}>{compareWeeks(week)}</Text>
          <WeekChart history={history} goalMinutes={goalMinutes} />
        </>
      ) : (
        <EmptyState
          title="Your week starts with one session"
          body="Finish a focus session and your days, streak and totals show up here."
          action={{
            label: 'Start a session',
            onPress: () => navigation.navigate('Pomodoro'),
          }}
        />
      )}

      {topics.length > 0 && (
        <Section title="What you worked on">
          {topics.map((topic) => (
            <ListRow key={topic.label} title={topic.label} value={formatStudyTime(topic.minutes)} />
          ))}
        </Section>
      )}

      {hasHistory && (
        <Section title="All time">
          <ListRow title="Current streak" value={days(current)} />
          <ListRow title="Longest streak" value={days(longest)} />
          <ListRow title="Focus time" value={formatStudyTime(Math.round(totalHours * 60))} />
          <ListRow title="Focus sessions" value={String(totalSessions)} />
        </Section>
      )}

      <Section title="Goals">
        <ListRow
          title="Habits"
          value={habits.length > 0 ? `${habitsDone} of ${habits.length} today` : undefined}
          onPress={() => navigation.navigate('Habits')}
        />
        <ListRow
          title="Milestones"
          value={`${milestones.filter((m) => unlocked.includes(m.id)).length} of ${milestones.length}`}
          onPress={() => navigation.navigate('Milestones')}
        />
        {/* Only when there is a server for it. */}
        {leaderboardAvailable && (
          <ListRow
            title="Leaderboard"
            subtitle={onLeaderboard ? undefined : 'Compare focus time with friends or everyone'}
            onPress={() => navigation.navigate('Leaderboard')}
          />
        )}
      </Section>

      <Section title="Exams" action={{ label: 'Add', onPress: () => openExam() }}>
        {nextExam ? (
          <ExamCountdownCard
            exam={nextExam}
            otherExams={exams.filter((e) => e.id !== nextExam.id)}
            onPress={() => openExam(nextExam.id)}
            onEdit={() => openExam(nextExam.id)}
            onOtherExamPress={(exam) => openExam(exam.id)}
          />
        ) : (
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            Add an exam date to count down to it.
          </Text>
        )}
      </Section>

      <Section title="Wellbeing">
        <ListRow
          title="Mood"
          value={mood ? MOOD_LABELS[mood.mood] : 'Not logged today'}
          onPress={() => navigation.navigate('LogMood')}
        />
        <ListRow
          title="Sleep"
          value={sleep ? `${sleep.hours}h` : 'Not logged today'}
          onPress={() => navigation.navigate('Sleep')}
        />
        <ListRow title="Take a break" onPress={() => navigation.navigate('Breaks')} />
        <ListRow title="Yoga and meditation" onPress={() => navigation.navigate('Yoga')} />
      </Section>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  total: { fontSize: 44, lineHeight: 50, letterSpacing: -1, ...HEADING },
  compare: { fontSize: TYPE.body, lineHeight: 21, marginBottom: SPACE.lg },
  note: { fontSize: TYPE.body, lineHeight: 21 },
});
