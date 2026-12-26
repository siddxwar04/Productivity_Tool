import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TOUCH, TYPE } from '../../theme/tokens';
import { SECTION_HEADING } from '../../utils/typography';
import { Text } from './Text';

interface SectionProps {
  title: string;
  action?: { label: string; onPress: () => void };
  children: React.ReactNode;
}

export function Section({ title, action, children }: SectionProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header" aria-level={2}>
          {title}
        </Text>
        {action && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={action.onPress}
            style={styles.action}
          >
            <Text style={[styles.actionText, { color: colors.text }]}>{action.label}</Text>
          </TouchableOpacity>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: SPACE.gutter },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: TOUCH },
  title: { fontSize: TYPE.lead, ...SECTION_HEADING },
  action: { minHeight: TOUCH, minWidth: TOUCH, alignItems: 'flex-end', justifyContent: 'center', paddingLeft: SPACE.lg },
  actionText: { fontSize: TYPE.body, fontWeight: '600', textDecorationLine: 'underline' },
});
