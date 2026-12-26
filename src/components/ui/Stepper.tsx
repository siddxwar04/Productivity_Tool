import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { TYPE } from '../../theme/tokens';
import { IconButton } from './IconButton';
import { Text } from './Text';

interface StepperProps {
  label: string;
  value: number;
  format: (value: number) => string;
  step: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function Stepper({ label, value, format, step, min, max, onChange }: StepperProps) {
  const { colors } = useTheme();
  const change = (by: number) => onChange(Math.min(max, Math.max(min, value + by)));
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <IconButton icon="remove" label={`${label}: less`} disabled={value <= min} onPress={() => change(-step)} />
      <Text style={[styles.value, { color: colors.text }]} accessibilityLiveRegion="polite">
        {format(value)}
      </Text>
      <IconButton icon="add" label={`${label}: more`} disabled={value >= max} onPress={() => change(step)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, minHeight: 56 },
  label: { flex: 1, fontSize: TYPE.body, fontWeight: '600' },
  value: { minWidth: 62, textAlign: 'center', fontSize: TYPE.body, fontVariant: ['tabular-nums'] },
});
