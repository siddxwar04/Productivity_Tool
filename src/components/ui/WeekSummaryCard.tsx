import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAnalyticsStore } from '../../stores/analyticsStore';
import { useTheme } from '../../theme/ThemeContext';
import { dateKey } from '../../utils/dates';
import { formatStudyTime } from '../../utils/helpers';
import { summarizeWeek } from '../../utils/weekSummary';
import { Card } from './Card';
import { Text } from './Text';

export function WeekSummaryCard() {
  const { colors } = useTheme();
  const history = useAnalyticsStore((s) => s.dailyHistory);
  const today = dateKey();
  const week = useMemo(() => summarizeWeek(history, today), [history, today]);

  const hasHistory = Object.values(history).some((minutes) => minutes > 0);

  const change = week.minutes - week.previousMinutes;
  const comparison =
    week.previousMinutes === 0
      ? ''
      : change === 0
        ? 'Same as the 7 days before.'
        : `${formatStudyTime(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than the 7 days before.`;
  const best =
    week.bestDay &&
    `Best day: ${new Date(`${week.bestDay}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long' })}, ${formatStudyTime(history[week.bestDay])}.`;

  return (
    <Card style={styles.card}>
      <Text style={[styles.title, { color: colors.text }]}>Your last 7 days</Text>
      {week.minutes === 0 ? (
        <Text style={[styles.line, { color: colors.textSecondary }]}>
          {week.previousMinutes > 0
            ? `No focus time in the last 7 days. You did ${formatStudyTime(week.previousMinutes)} in the 7 days before.`
            : hasHistory
              ? 'No focus time in the last 7 days.'
              : 'No focus time yet. Your summary appears after your first session.'}
        </Text>
      ) : (
        <>
          <Text style={[styles.total, { color: colors.text }]}>{formatStudyTime(week.minutes)}</Text>
          <Text style={[styles.line, { color: colors.textSecondary }]}>
            {[`You studied on ${week.daysStudied} of 7 days.`, best, comparison].filter(Boolean).join(' ')}
          </Text>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16 },
  title: { fontSize: 16, fontWeight: '700' },
  total: { fontSize: 28, fontWeight: '700', marginTop: 4 },
  line: { fontSize: 14, lineHeight: 20, marginTop: 4 },
});
