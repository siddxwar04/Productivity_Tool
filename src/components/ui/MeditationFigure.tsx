import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme/ThemeContext';

const SIZE = 200;
const REST_SCALE = 0.6;
const IN_MS = 4000;
const OUT_MS = 6000;

/** A circle to breathe with: it grows as you breathe in and shrinks as you breathe out. */
export function MeditationFigure({ active }: { active: boolean }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const animate = useIsFocused() && !reducedMotion && active;
  const scale = useRef(new Animated.Value(REST_SCALE)).current;

  useEffect(() => {
    const move = (toValue: number, duration: number) =>
      Animated.timing(scale, { toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    if (!animate) {
      if (reducedMotion) scale.setValue(REST_SCALE);
      else move(REST_SCALE, 400).start();
      return undefined;
    }
    const breathing = Animated.loop(Animated.sequence([move(1, IN_MS), move(REST_SCALE, OUT_MS)]));
    breathing.start();
    return () => breathing.stop();
  }, [animate, reducedMotion, scale]);

  return (
    <View style={styles.wrap} aria-hidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.circle, styles.outline, { borderColor: colors.border }]} />
      <Animated.View
        style={[styles.circle, { backgroundColor: colors.surfaceSecondary, transform: [{ scale }] }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE },
  circle: { position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
  outline: { borderWidth: 1 },
});
