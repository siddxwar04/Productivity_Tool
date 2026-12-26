import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, TOUCH } from '../../theme/tokens';
import { Text } from './Text';

interface ButtonProps {
  title: string;
  onPress: () => void;
  /** One `primary` per screen. `ghost` is plain text for the quieter choice. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
}

export function Button({ title, onPress, variant = 'primary', disabled, loading, style, haptic }: ButtonProps) {
  const { colors } = useTheme();

  const look = {
    primary: { backgroundColor: colors.primary, borderColor: colors.primary, text: colors.onPrimary },
    secondary: { backgroundColor: 'transparent', borderColor: colors.primary, text: colors.text },
    ghost: { backgroundColor: 'transparent', borderColor: 'transparent', text: colors.textSecondary },
    destructive: { backgroundColor: colors.error, borderColor: colors.error, text: colors.onError },
  }[variant];

  const handlePress = () => {
    if (haptic) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={handlePress}
      disabled={disabled || loading}
      aria-busy={loading}
      activeOpacity={0.75}
      style={[
        styles.button,
        { backgroundColor: look.backgroundColor, borderColor: look.borderColor },
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={look.text} />
      ) : (
        <Text style={[styles.text, { color: look.text }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH + 4,
    paddingHorizontal: 20,
    borderRadius: RADIUS.control,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.45 },
  text: { fontSize: 16, fontWeight: '600' },
});
