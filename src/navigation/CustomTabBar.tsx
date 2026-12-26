import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../components/ui/Text';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusLockStore } from '../stores/focusLockStore';
import { useTheme } from '../theme/ThemeContext';

type IconName = keyof typeof Ionicons.glyphMap;

const ICONS: Record<string, { on: IconName; off: IconName }> = {
  Today: { on: 'today', off: 'today-outline' },
  Study: { on: 'book', off: 'book-outline' },
  Progress: { on: 'stats-chart', off: 'stats-chart-outline' },
  You: { on: 'person', off: 'person-outline' },
};

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const focusing = useFocusLockStore((s) => s.isFocusLocked);

  if (focusing) return null;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const selected = state.index === index;
        const icon = ICONS[route.name];
        const color = selected ? colors.text : colors.textMuted;
        const { tabBarAccessibilityLabel, tabBarButtonTestID } = descriptors[route.key].options;
        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="tab"
            aria-selected={selected}
            accessibilityLabel={tabBarAccessibilityLabel ?? route.name}
            testID={tabBarButtonTestID}
            activeOpacity={0.6}
            style={styles.tab}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!selected && !event.defaultPrevented) navigation.navigate(route.name, route.params);
            }}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
          >
            <Ionicons name={selected ? icon.on : icon.off} size={22} color={color} />
            <View style={[styles.label, selected && { backgroundColor: colors.highlight }]}>
              <Text style={[styles.text, { color: selected ? colors.onHighlight : color }]}>{route.name}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 8 },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { paddingHorizontal: 6, borderRadius: 3 },
  text: { fontSize: 12, lineHeight: 17, fontWeight: '600' },
});
