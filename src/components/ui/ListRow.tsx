import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TOUCH, TYPE } from '../../theme/tokens';
import { Text } from './Text';

interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Replaces the icon, for example a date or a checkbox. */
  leading?: React.ReactNode;
  /** Short text on the right. */
  value?: string;
  trailing?: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  destructive?: boolean;
}

/** One ruled line. Lists in Nexara are lines on paper, not stacks of cards. */
export function ListRow({
  title,
  subtitle,
  icon,
  leading,
  value,
  trailing,
  onPress,
  onLongPress,
  accessibilityLabel,
  destructive,
}: ListRowProps) {
  const { colors } = useTheme();
  const tint = destructive ? colors.error : colors.text;

  const content = (
    <>
      {leading}
      {icon && !leading && <Ionicons name={icon} size={20} color={destructive ? tint : colors.textSecondary} />}
      <View style={styles.text}>
        <Text style={[styles.title, { color: tint }]} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={[styles.value, { color: colors.textSecondary }]}>{value}</Text> : null}
      {trailing}
      {onPress && !trailing && !value && (
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      )}
    </>
  );

  const rowStyle = [styles.row, { borderBottomColor: colors.border }];
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ')}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.6}
      style={rowStyle}
    >
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    minHeight: TOUCH + 4,
    paddingVertical: SPACE.sm,
    borderBottomWidth: 1,
  },
  text: { flex: 1 },
  title: { fontSize: TYPE.body, lineHeight: 21, fontWeight: '600' },
  subtitle: { fontSize: TYPE.caption, lineHeight: 18, marginTop: 1 },
  value: { fontSize: TYPE.caption },
});
