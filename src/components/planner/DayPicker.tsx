import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, TYPE } from '../../theme/tokens';
import { PLANNER_DAY_INDICES, PLANNER_DAY_LABELS } from '../../types/planner';

/** Like Choices with no gaps, so seven full-size targets fit on a narrow phone. */
export function DayPicker({ value, onChange }: { value: number; onChange: (dayOfWeek: number) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Day" style={[styles.row, { borderColor: colors.border }]}>
      {PLANNER_DAY_INDICES.map((day, i) => {
        const selected = day === value;
        return (
          <TouchableOpacity
            key={day}
            accessibilityRole="radio"
            aria-checked={selected}
            onPress={() => onChange(day)}
            activeOpacity={0.7}
            style={[styles.day, selected && { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.text, { color: selected ? colors.onPrimary : colors.text }]}>
              {PLANNER_DAY_LABELS[i]}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderWidth: 1, borderRadius: RADIUS.control, overflow: 'hidden' },
  day: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: TYPE.body, fontWeight: '600' },
});
