import React, { useState } from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TOUCH, TYPE } from '../../theme/tokens';
import { formatTimeDisplay, formatTimeString, parseTimeString } from '../../utils/helpers';
import { Text } from './Text';

interface TimePickerRowProps {
  label: string;
  time: string;
  enabled?: boolean;
  onTimeChange: (time: string) => void;
}

export function TimePickerRow({ label, time, enabled = true, onTimeChange }: TimePickerRowProps) {
  const { colors, isDark } = useTheme();
  const [showPicker, setShowPicker] = useState(false);

  const { hour, minute } = parseTimeString(time);
  const dateValue = new Date();
  dateValue.setHours(hour, minute, 0, 0);

  const handleChange = (_: unknown, selected?: Date) => {
    if (Platform.OS === 'android') setShowPicker(false);
    if (selected) onTimeChange(formatTimeString(selected.getHours(), selected.getMinutes()));
  };

  return (
    <View style={[styles.wrap, { borderBottomColor: colors.border }]}>
      <View style={styles.row}>
        <Text style={[styles.label, { color: enabled ? colors.text : colors.textMuted }]}>{label}</Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${formatTimeDisplay(time)}`}
          aria-expanded={showPicker}
          onPress={() => setShowPicker((open) => !open)}
          disabled={!enabled}
          activeOpacity={0.7}
          style={[styles.time, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          <Text style={[styles.timeText, { color: enabled ? colors.text : colors.textMuted }]}>
            {formatTimeDisplay(time)}
          </Text>
        </TouchableOpacity>
      </View>
      {showPicker && enabled && (
        <DateTimePicker
          value={dateValue}
          mode="time"
          is24Hour={false}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          themeVariant={isDark ? 'dark' : 'light'}
          onChange={handleChange}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: SPACE.sm, borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  label: { flex: 1, fontSize: TYPE.body, fontWeight: '600' },
  time: {
    minHeight: TOUCH,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: RADIUS.control,
  },
  timeText: { fontSize: TYPE.body, fontWeight: '600' },
});
