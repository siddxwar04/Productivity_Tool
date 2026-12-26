import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ProgressBar } from '../ui/ProgressBar';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { WeeklyPlannerAnalytics } from '../../types/planner';
import { formatDuration } from '../../services/planner/plannerUtils';

export function PlannerAnalyticsPanel({ analytics }: { analytics: WeeklyPlannerAnalytics }) {
  const { colors } = useTheme();
  const { totalStudyMinutes, weeklyGoalHours, completionPercent, conflictCount, hoursPerSubject } = analytics;

  if (totalStudyMinutes === 0) {
    return (
      <Text style={[styles.empty, { color: colors.textSecondary }]}>
        No study blocks yet. Add one and it shows here every week.
      </Text>
    );
  }

  const planned = `${formatDuration(totalStudyMinutes)} planned`;
  const goal = weeklyGoalHours > 0 ? ` of your ${weeklyGoalHours}h weekly goal` : '';

  return (
    <View style={styles.wrap}>
      <ProgressBar
        progress={completionPercent / 100}
        height={8}
        label={`${completionPercent}% of this week's blocks done`}
      />
      <Text style={[styles.subjectText, { color: colors.textSecondary }]}>{`${planned}${goal}`}</Text>
      <View style={styles.subjects}>
        {hoursPerSubject.slice(0, 4).map((item) => (
          <View key={item.subject} style={styles.subject}>
            <View style={[styles.dot, { backgroundColor: item.color }]} />
            <Text style={[styles.subjectText, { color: colors.textSecondary }]} numberOfLines={1}>
              {`${item.subject} ${formatDuration(item.minutes)}`}
            </Text>
          </View>
        ))}
      </View>
      {conflictCount > 0 && (
        <Text style={[styles.conflict, { color: colors.error }]}>
          {`${conflictCount} ${conflictCount === 1 ? 'overlap' : 'overlaps'}. Drag a block to a free time to fix it.`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: SPACE.sm, marginBottom: SPACE.lg },
  empty: { fontSize: TYPE.body, lineHeight: 21, marginBottom: SPACE.lg },
  subjects: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACE.lg, rowGap: SPACE.xs },
  subject: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  subjectText: { fontSize: TYPE.caption, flexShrink: 1 },
  conflict: { fontSize: TYPE.caption },
});
