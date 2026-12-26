import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TOUCH, TYPE } from '../../theme/tokens';
import { SCREEN_TITLE } from '../../utils/typography';
import { IconButton } from './IconButton';
import { Text } from './Text';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}

export function ScreenHeader({ title, subtitle, onBack, right }: ScreenHeaderProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {(onBack || right) && (
        <View style={styles.bar}>
          {onBack ? <IconButton icon="arrow-back" label="Back" onPress={onBack} /> : <View />}
          {right}
        </View>
      )}
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: SPACE.gutter },
  // The arrow's own padding would push it right of the text edge.
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TOUCH,
    marginHorizontal: -13,
    marginTop: -SPACE.md,
  },
  title: { fontSize: TYPE.screen, lineHeight: 36, ...SCREEN_TITLE },
  subtitle: { fontSize: TYPE.body, lineHeight: 21, marginTop: SPACE.xs },
});
