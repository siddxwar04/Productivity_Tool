import React from 'react';
import { StyleProp, StyleSheet, TextStyle, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, TYPE } from '../../theme/tokens';
import { Text } from './Text';

/** A word that gets highlighted once it is done. */
export function Mark({
  children,
  done,
  style,
}: {
  children: string;
  done: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, done && { backgroundColor: colors.highlight }]}>
      <Text style={[styles.text, { color: done ? colors.onHighlight : colors.text }, style]} numberOfLines={1}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Shifted so highlighted and plain words share the same edge. A negative margin
  // would shrink the parent and cut the word off.
  wrap: { alignSelf: 'flex-start', maxWidth: '100%', transform: [{ translateX: -6 }], paddingHorizontal: 6, borderRadius: RADIUS.mark },
  text: { fontSize: TYPE.body, lineHeight: 24, fontWeight: '600' },
});
