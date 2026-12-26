import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { SECTION_HEADING } from '../../utils/typography';
import { Button } from './Button';
import { Text } from './Text';

interface EmptyStateProps {
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ title, body, action }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>{body}</Text>
      {action && <Button title={action.label} variant="secondary" onPress={action.onPress} style={styles.button} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: SPACE.md },
  title: { fontSize: TYPE.lead, ...SECTION_HEADING },
  body: { fontSize: TYPE.body, lineHeight: 22, marginTop: SPACE.xs, maxWidth: 420 },
  button: { alignSelf: 'flex-start', marginTop: SPACE.lg },
});
