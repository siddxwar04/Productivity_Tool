import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, TextStyle, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE } from '../../theme/tokens';
import { HEADING } from '../../utils/typography';
import { Text } from './Text';

interface HighlightTextProps {
  children: string;
  /** 0 to 1: how far the highlighter has moved across the screen. */
  progress: number;
  /** What the progress means, for screen readers. */
  label: string;
  style?: StyleProp<TextStyle>;
  /** Sweep to new values. Leave off when progress changes every second. */
  animated?: boolean;
  /** Limit on the system text size. Use 1 when the size already fills the screen. */
  maxFontSizeMultiplier?: number;
}

/** Wide enough that the copy inside the stroke never wraps or truncates. */
const COPY_WIDTH = 1200;

/** Nexara's progress mark: a highlighter stroke drawn across large text, edge to edge. */
export function HighlightText({ children, progress, label, style, animated, maxFontSizeMultiplier = 1.3 }: HighlightTextProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const share = Math.min(Math.max(progress, 0), 1);
  const value = useRef(new Animated.Value(animated ? 0 : share)).current;

  useEffect(() => {
    if (!animated || reducedMotion) {
      value.setValue(share);
      return undefined;
    }
    const sweep = Animated.timing(value, {
      toValue: share,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // Width can't run on the native driver. This runs once per change.
    });
    sweep.start();
    return () => sweep.stop();
  }, [animated, reducedMotion, share, value]);

  const width = value.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View
      style={styles.line}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-valuenow={Math.round(share * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <Text style={[styles.text, style, { color: colors.text }]} numberOfLines={1} maxFontSizeMultiplier={maxFontSizeMultiplier}>
        {children}
      </Text>
      {/* The stroke carries its own copy of the text, so digits stay readable on both sides of it. */}
      <Animated.View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.stroke, { width, backgroundColor: colors.highlight }]}
      >
        <View style={styles.copy}>
          <Text
            style={[styles.text, style, { color: colors.onHighlight }]}
            numberOfLines={1}
            maxFontSizeMultiplier={maxFontSizeMultiplier}
          >
            {children}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { marginHorizontal: -SPACE.gutter, paddingHorizontal: SPACE.gutter, paddingVertical: SPACE.xs },
  stroke: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
    borderTopRightRadius: 5,
    borderBottomRightRadius: 3,
  },
  copy: { position: 'absolute', left: SPACE.gutter, top: SPACE.xs, width: COPY_WIDTH },
  text: { ...HEADING, letterSpacing: -1.2 },
});
