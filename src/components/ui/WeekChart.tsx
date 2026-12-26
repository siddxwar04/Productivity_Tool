import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE } from '../../theme/tokens';
import { dateKey, shiftDateKey } from '../../utils/dates';
import { formatStudyTime } from '../../utils/helpers';
import { Text } from './Text';

const HEIGHT = 132;

/** Focus time for each of the last 7 days against the daily goal. */
export function WeekChart({ history, goalMinutes }: { history: Record<string, number>; goalMinutes: number }) {
  const { colors } = useTheme();
  const today = dateKey();
  const days = Array.from({ length: 7 }, (_, i) => {
    const key = shiftDateKey(today, i - 6);
    const date = new Date(`${key}T12:00:00`);
    return {
      key,
      minutes: history[key] ?? 0,
      short: date.toLocaleDateString(undefined, { weekday: 'short' }),
      long: date.toLocaleDateString(undefined, { weekday: 'long' }),
    };
  });
  const top = Math.max(goalMinutes, ...days.map((d) => d.minutes), 1);

  return (
    <View>
      <View style={styles.plot}>
        <View style={[styles.goal, { bottom: (goalMinutes / top) * HEIGHT, borderColor: colors.textMuted }]} />
        {days.map((d) => (
          <View
            key={d.key}
            style={styles.column}
            accessible
            accessibilityLabel={`${d.long}, ${formatStudyTime(d.minutes)}`}
          >
            {d.minutes > 0 && (
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.value, { color: colors.text, backgroundColor: colors.background }]}>{`${Math.floor(d.minutes / 60)}:${String(d.minutes % 60).padStart(2, '0')}`}</Text>
            )}
            <View
              style={[
                styles.bar,
                d.minutes > 0
                  ? { height: Math.max(4, (d.minutes / top) * HEIGHT), backgroundColor: colors.highlight }
                  : { height: 2, backgroundColor: colors.border },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={styles.labels} aria-hidden>
        {days.map((d) => (
          <Text
            key={d.key}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            style={[
              styles.day,
              { color: d.key === today ? colors.text : colors.textSecondary },
              d.key === today && styles.today,
            ]}
          >
            {d.short}
          </Text>
        ))}
      </View>
      <Text style={[styles.note, { color: colors.textSecondary }]}>
        Hours and minutes. The dashed line is your {formatStudyTime(goalMinutes)} daily goal.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Room above the tallest bar for its value.
  plot: { flexDirection: 'row', alignItems: 'flex-end', height: HEIGHT + 26, gap: 6 },
  goal: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed' },
  column: { flex: 1, alignItems: 'center' },
  value: { fontSize: 12, lineHeight: 16, marginBottom: 3, fontWeight: '500' },
  bar: { width: '100%', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  labels: { flexDirection: 'row', gap: 6, marginTop: 6 },
  day: { flex: 1, textAlign: 'center', fontSize: 12 },
  today: { fontWeight: '700' },
  note: { fontSize: 12, marginTop: SPACE.sm },
});
