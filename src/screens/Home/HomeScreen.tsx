import React, { useRef, useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Animated } from 'react-native';
import { useNavigation, CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Card } from '../../components/ui/Card';
import { FocusSessionCard } from '../../components/ui/FocusSessionCard';
import { GradientCard } from '../../components/ui/GradientCard';
import { HabitRing } from '../../components/ui/HabitRing';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useHabitsStore } from '../../stores/habitsStore';
import { useDeadlinesStore } from '../../stores/deadlinesStore';
import { useStreak } from '../../hooks/useStreak';
import { useAnalyticsStore } from '../../stores/analyticsStore';
import { useExamStore } from '../../stores/examStore';
import { getDaysLeft } from '../../types/exam';
import { getGreeting, formatDate, formatCountdown, formatStudyTime } from '../../utils/helpers';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { SCREEN_TITLE, SECTION_HEADING } from '../../utils/typography';

type HomeNav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

function QuickActionBtn({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.92, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 300, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={[styles.quickBtnWrap, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={1}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[styles.quickBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <Ionicons name={icon} size={24} color={colors.primary} />
        <Text style={[styles.quickLabel, { color: colors.textSecondary }]}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export function HomeScreen() {
  const navigation = useNavigation<HomeNav>();
  const { colors, accentGradient } = useTheme();
  const displayName = useUserProfileStore((s) => s.displayName);
  const studyGoalHours = useUserProfileStore((s) => s.goals.studyHoursPerDay);
  const habits = useHabitsStore((s) => s.habits);
  const deadlines = useDeadlinesStore((s) => s.deadlines);
  const getUpcoming = useDeadlinesStore((s) => s.getUpcoming);
  const upcoming = useMemo(() => getUpcoming(3), [deadlines, getUpcoming]);
  const { current: streak } = useStreak();
  const todayStudyMinutes = useAnalyticsStore((s) => s.todayStudyMinutes);
  const exams = useExamStore((s) => s.exams);
  const getNextExam = useExamStore((s) => s.getNextExam);
  const nextExam = useMemo(() => getNextExam(), [exams, getNextExam]);

  const formatExamPreview = (date: string) => {
    const days = getDaysLeft(date);
    if (days === 0) return 'Exam day today';
    if (days === 1) return '1 day away';
    return `${days} days away`;
  };

  const nextDeadline = upcoming[0];
  const goalMinutes = studyGoalHours * 60;
  const studyProgress = useMemo(
    () => Math.min(todayStudyMinutes / goalMinutes, 1),
    [todayStudyMinutes, goalMinutes],
  );

  // `initial: false` keeps the Study hub underneath, so back and re-tapping the tab reach it.
  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.text }]}>{getGreeting(displayName)}</Text>
          <Text style={[styles.date, { color: colors.textSecondary }]}>{formatDate()}</Text>
        </View>
      </View>

      <FocusSessionCard
        onOpen={() => navigation.navigate('Study', { screen: 'Pomodoro', initial: false })}
      />

      {nextDeadline && (
        <GradientCard style={styles.focusCard}>
          <Text style={styles.focusLabel}>Today's Focus</Text>
          <Text style={styles.focusTitle}>{nextDeadline.title}</Text>
          <Text style={styles.focusCountdown}>{formatCountdown(nextDeadline.dueAt)}</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Study', { screen: 'Pomodoro', initial: false })}
            activeOpacity={0.85}
            accessibilityRole="button"
            style={styles.focusBtn}
          >
            <Text style={[styles.focusBtnText, { color: accentGradient[0] }]}>Start studying</Text>
          </TouchableOpacity>
        </GradientCard>
      )}

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Habits today</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.habitScroll}>
        {habits.map((h) => (
          <HabitRing
            key={h.id}
            name={h.name}
            progress={h.completedToday / h.targetPerDay}
            color={h.color}
          />
        ))}
      </ScrollView>

      {streak > 0 ? (
        <GradientCard
          gradientColors={['#F97316', '#FBBF24']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.streakCard}
        >
          <View style={styles.streakRow}>
            <Text style={styles.streakEmoji}>🔥</Text>
            <View>
              <Text style={styles.streakCount}>{streak} day streak</Text>
              <Text style={styles.streakSub}>Keep it going!</Text>
            </View>
          </View>
        </GradientCard>
      ) : (
        <View style={[styles.streakEmpty, { backgroundColor: `${colors.streak}20` }]}>
          <Text style={styles.streakEmoji}>🔥</Text>
          <View style={styles.streakEmptyText}>
            <Text style={[styles.streakCount, { color: colors.text }]}>No streak yet</Text>
            <Text style={[styles.streakSub, { color: colors.textSecondary }]}>Study today to start one</Text>
          </View>
        </View>
      )}

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Upcoming deadlines</Text>
      {upcoming.length === 0 && (
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Nothing due. You're all caught up.
        </Text>
      )}
      {upcoming.map((d) => (
        <View key={d.id} style={[styles.deadlineRow, { borderBottomColor: colors.border }]}>
          <View style={[styles.priorityDot, {
            backgroundColor: d.priority === 'high' ? colors.error : d.priority === 'medium' ? colors.warning : colors.success,
          }]} />
          <View style={styles.deadlineInfo}>
            <Text style={[styles.deadlineTitle, { color: colors.text }]}>{d.title}</Text>
            <Text style={[styles.deadlineTime, { color: colors.textSecondary }]}>{formatCountdown(d.dueAt)}</Text>
          </View>
        </View>
      ))}

      {nextExam ? (
        <>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Upcoming exams</Text>
          <View style={[styles.deadlineRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.priorityDot, { backgroundColor: nextExam.color }]} />
            <View style={styles.deadlineInfo}>
              <Text style={[styles.deadlineTitle, { color: colors.text }]}>{nextExam.title}</Text>
              <Text style={[styles.deadlineTime, { color: colors.textSecondary }]}>
                {formatExamPreview(nextExam.date)}
              </Text>
            </View>
          </View>
        </>
      ) : null}

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick actions</Text>
      <View style={styles.quickActions}>
        <QuickActionBtn
          icon="add-circle-outline"
          label="Task"
          onPress={() => navigation.navigate('Study', { screen: 'AddTask', initial: false })}
        />
        <QuickActionBtn
          icon="document-text-outline"
          label="Note"
          onPress={() => navigation.navigate('Study', { screen: 'NoteEditor', params: {}, initial: false })}
        />
        <QuickActionBtn
          icon="timer-outline"
          label="Focus"
          onPress={() => navigation.navigate('Study', { screen: 'Pomodoro', initial: false })}
        />
        <QuickActionBtn
          icon="happy-outline"
          label="Mood"
          onPress={() => navigation.navigate('LogMood')}
        />
      </View>

      <Card style={styles.analyticsCard}>
        <Text style={[styles.analyticsTitle, { color: colors.text }]}>Today's study time</Text>
        <Text style={[styles.analyticsValue, { color: colors.primary }]}>
          {formatStudyTime(todayStudyMinutes)} / {formatStudyTime(goalMinutes)}
        </Text>
        <ProgressBar progress={studyProgress} color={colors.primary} height={10} />
        <Text style={[styles.analyticsSub, { color: colors.textSecondary }]}>
          {studyProgress >= 1 ? 'Daily goal reached! 🎉' : `${Math.round((1 - studyProgress) * goalMinutes)}m to go`}
        </Text>
      </Card>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 20 },
  greeting: { fontSize: 26, fontWeight: '700', ...SCREEN_TITLE },
  date: { fontSize: 14, marginTop: 4 },

  focusCard: { marginBottom: 24 },
  focusLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, color: '#FFFFFF', marginBottom: 6 },
  focusTitle: { fontSize: 20, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  focusCountdown: { fontSize: 14, color: '#FFFFFF', marginBottom: 16 },
  focusBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  focusBtnText: { fontWeight: '700', fontSize: 14 },

  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, marginTop: 8, ...SECTION_HEADING },
  habitScroll: { marginBottom: 20, marginHorizontal: -4 },

  streakCard: { marginBottom: 24 },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  streakEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
  },
  streakEmptyText: { flex: 1 },
  streakEmoji: { fontSize: 32 },
  streakCount: { fontSize: 18, fontWeight: '700', color: '#431407' },
  streakSub: { fontSize: 13, color: '#431407' },

  emptyText: { fontSize: 14, marginBottom: 24 },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  priorityDot: { width: 8, height: 8, borderRadius: 4, marginRight: 12 },
  deadlineInfo: { flex: 1 },
  deadlineTitle: { fontSize: 15, fontWeight: '600' },
  deadlineTime: { fontSize: 13, marginTop: 2 },

  quickActions: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  quickBtnWrap: { flex: 1 },
  quickBtn: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  quickLabel: { fontSize: 11, fontWeight: '600' },

  analyticsCard: { marginTop: 4 },
  analyticsTitle: { fontSize: 15, fontWeight: '600', marginBottom: 4 },
  analyticsValue: { fontSize: 22, fontWeight: '800', marginBottom: 12 },
  analyticsSub: { fontSize: 13, marginTop: 8 },
});
