import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { Text } from './Text';

interface ProgressBarProps {
  progress: number;
  height?: number;
  label?: string;
}

export function ProgressBar({ progress, height = 10, label }: ProgressBarProps) {
  const { colors } = useTheme();
  const percent = Math.round(Math.min(Math.max(progress, 0), 1) * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {label ? <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text> : null}
      <View style={[styles.track, { backgroundColor: colors.surfaceSecondary, height }]}>
        <View style={{ width: `${percent}%`, height, backgroundColor: colors.highlight }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, marginBottom: 6 },
  track: { overflow: 'hidden', borderRadius: 3 },
});
