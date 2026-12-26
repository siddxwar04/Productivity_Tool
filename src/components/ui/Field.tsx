import React, { useId, useState } from 'react';
import { StyleSheet, TextInputProps, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TOUCH, TYPE } from '../../theme/tokens';
import { Text, TextInput } from './Text';

interface FieldProps extends Omit<TextInputProps, 'accessibilityLabel'> {
  label: string;
  /** Hide the label when the screen already says it. Screen readers still get it. */
  hideLabel?: boolean;
  error?: string;
}

export function Field({ label, hideLabel, error, style, onFocus, onBlur, ...input }: FieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const errorId = useId();
  return (
    <View style={styles.field}>
      {!hideLabel && <Text style={[styles.label, { color: colors.text }]}>{label}</Text>}
      <TextInput
        {...input}
        accessibilityLabel={label}
        {...(error && ({ 'aria-invalid': true, 'aria-describedby': errorId } as object))}
        placeholderTextColor={colors.textMuted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: error ? colors.error : focused ? colors.primary : colors.controlBorder,
          },
          input.multiline && styles.multiline,
          style,
        ]}
      />
      {error ? (
        <Text nativeID={errorId} role="alert" style={[styles.error, { color: colors.error }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: SPACE.lg },
  label: { fontSize: TYPE.body, fontWeight: '600', marginBottom: SPACE.sm },
  input: {
    minHeight: TOUCH,
    borderWidth: 1.5,
    borderRadius: RADIUS.control,
    paddingHorizontal: 14,
    paddingVertical: SPACE.md,
    fontSize: 16,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  error: { fontSize: TYPE.caption, marginTop: SPACE.xs },
});
