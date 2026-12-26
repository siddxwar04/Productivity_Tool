import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/tokens';
import { Text } from './Text';

interface ChoicesProps<T extends string | number> {
  /** Read out before the options. */
  label: string;
  options: readonly { value: T; label: string }[];
  /** Undefined leaves everything unselected. */
  value: T | undefined;
  onChange: (value: T) => void;
  /** Share the full width equally instead of wrapping. */
  fill?: boolean;
}

/** Pick exactly one of a few options. */
export function Choices<T extends string | number>({ label, options, value, onChange, fill }: ChoicesProps<T>) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <TouchableOpacity
            key={option.value}
            accessibilityRole="radio"
            aria-checked={selected}
            onPress={() => onChange(option.value)}
            activeOpacity={0.7}
            style={[
              styles.option,
              fill && styles.fill,
              { borderColor: selected ? colors.primary : colors.controlBorder },
              selected && { backgroundColor: colors.primary },
            ]}
          >
            <Text style={[styles.text, { color: selected ? colors.onPrimary : colors.text }]} numberOfLines={2}>
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  option: {
    minHeight: 44,
    minWidth: 44,
    maxWidth: '100%',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: { flex: 1, paddingHorizontal: SPACE.xs },
  text: { fontSize: TYPE.body, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
});
