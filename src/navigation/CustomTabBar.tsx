import React, { useRef } from 'react';
import { View, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { Text } from '../components/ui/Text';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusLockStore } from '../stores/focusLockStore';
import { useTheme } from '../theme/ThemeContext';

const TAB_CONFIG: Record<string, { solid: keyof typeof Ionicons.glyphMap; outline: keyof typeof Ionicons.glyphMap }> = {
  Home:     { solid: 'home',    outline: 'home-outline' },
  Study:    { solid: 'book',    outline: 'book-outline' },
  Goals:    { solid: 'flag',    outline: 'flag-outline' },
  Wellness: { solid: 'heart',   outline: 'heart-outline' },
  Social:   { solid: 'people',  outline: 'people-outline' },
  Profile:  { solid: 'person',  outline: 'person-outline' },
};

function TabItem({
  route,
  label,
  accessibilityLabel,
  testID,
  isFocused,
  onPress,
  onLongPress,
}: {
  route: BottomTabBarProps['state']['routes'][number];
  label: string;
  accessibilityLabel?: string;
  testID?: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const { colors } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const config = TAB_CONFIG[route.name] ?? TAB_CONFIG['Home'];

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.85, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 300, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      onLongPress={onLongPress}
      activeOpacity={1}
      accessibilityRole="tab"
      aria-selected={isFocused}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={styles.tab}
    >
      <Animated.View
        style={[
          styles.pill,
          isFocused && { backgroundColor: `${colors.primary}1A` },
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Ionicons
          name={isFocused ? config.solid : config.outline}
          size={22}
          color={isFocused ? colors.primary : colors.textMuted}
        />
      </Animated.View>
      <Text
        style={[
          styles.label,
          { color: isFocused ? colors.primary : colors.textMuted, fontWeight: isFocused ? '700' : '500' },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const focusing = useFocusLockStore((s) => s.isFocusLocked);

  if (focusing) return null;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          typeof options.tabBarLabel === 'string' ? options.tabBarLabel : options.title ?? route.name;
        const isFocused = state.index === index;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };
        const onLongPress = () => {
          navigation.emit({ type: 'tabLongPress', target: route.key });
        };
        return (
          <TabItem
            key={route.key}
            route={route}
            label={label}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={options.tabBarButtonTestID}
            isFocused={isFocused}
            onPress={onPress}
            onLongPress={onLongPress}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  pill: {
    width: 48,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.1,
  },
});
