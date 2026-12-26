import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, TYPE } from '../../theme/tokens';
import { lastDays } from '../../utils/dates';
import { Text } from './Text';

/** The last 7 days in one line, ending today. Days with focus time are highlighted. */
export function WeekStrip({ history, onPress }: { history: Record<string, number>; onPress: () => void }) {
  const { colors } = useTheme();
  const days = lastDays(history);
  const focused = days.filter((d) => d.minutes > 0).length;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Focused on ${focused} of the last 7 days. Open progress.`}
      onPress={onPress}
      activeOpacity={0.6}
      style={styles.strip}
    >
      {days.map((day, index) => {
        const done = day.minutes > 0;
        const today = index === days.length - 1;
        return (
          <View key={day.key} style={styles.day}>
            <View
              style={[
                styles.mark,
                done && { backgroundColor: colors.highlight },
                today && !done && { borderWidth: 1, borderColor: colors.controlBorder },
              ]}
            >
              <Text
                maxFontSizeMultiplier={1.3}
                style={[
                  styles.letter,
                  { color: done ? colors.onHighlight : today ? colors.text : colors.textSecondary },
                  (done || today) && styles.strong,
                ]}
              >
                {day.letter}
              </Text>
            </View>
          </View>
        );
      })}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', minHeight: 44, alignItems: 'center' },
  day: { flex: 1, alignItems: 'center' },
  mark: { width: 32, height: 32, borderRadius: RADIUS.mark, alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: TYPE.caption },
  strong: { fontWeight: '700' },
});
