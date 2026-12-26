import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { TYPE } from '../../theme/tokens';
import { MoodDayTrend } from '../../stores/moodStore';
import { MOOD_LABELS } from '../../utils/moodHelpers';
import { Text } from '../ui/Text';
import { MoodFace } from './MoodFace';

const FACE = 28;
/** Height added per step from awful to great. */
const STEP = 18;

/** Each day's face sits higher the better the day was. Days without a check-in stay empty. */
export function MoodTrendChart({ days }: { days: MoodDayTrend[] }) {
  const { colors } = useTheme();
  const summary = days.map((day) => `${day.label} ${day.mood ? MOOD_LABELS[day.mood] : 'no check-in'}`).join(', ');

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary}>
      <View style={[styles.chart, { borderBottomColor: colors.border }]}>
        {days.map((day) => (
          <View key={day.date} style={styles.day}>
            {day.mood && (
              <View style={{ marginBottom: (day.mood - 1) * STEP }}>
                <MoodFace mood={day.mood} color={colors.text} size={FACE} />
              </View>
            )}
          </View>
        ))}
      </View>
      <View style={styles.labels}>
        {days.map((day) => (
          <Text key={day.date} style={[styles.label, { color: colors.textSecondary }]}>
            {day.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', height: FACE + STEP * 4 + 16, paddingVertical: 8, borderBottomWidth: 1 },
  day: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  labels: { flexDirection: 'row', marginTop: 6 },
  label: { flex: 1, fontSize: TYPE.caption, textAlign: 'center' },
});
