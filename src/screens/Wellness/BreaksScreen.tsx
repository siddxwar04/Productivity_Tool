import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '../../components/ui/Text';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { Button } from '../../components/ui/Button';
import { MeditationFigure } from '../../components/ui/MeditationFigure';
import { useCountdown } from '../../hooks/useCountdown';
import { formatClock } from '../../services/focus/focusTimer';
import { useSettingsStore } from '../../stores/settingsStore';
import { WellnessStackParamList } from '../../navigation/types';
import { SCREEN_TITLE } from '../../utils/typography';

type Props = NativeStackScreenProps<WellnessStackParamList, 'Breaks'>;

export function BreaksScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const shortBreak = useSettingsStore((s) => s.pomodoro.shortBreak);
  const fullMs = shortBreak * 60_000;
  const [pausedMs, setPausedMs] = useState<number | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const running = endsAt !== null;
  const counting = useCountdown(endsAt);
  const leftMs = running ? counting : (pausedMs ?? fullMs);

  useEffect(() => {
    if (running && leftMs === 0) {
      setEndsAt(null);
      setPausedMs(null);
    }
  }, [running, leftMs]);

  const toggle = () => {
    if (running) {
      setPausedMs(leftMs);
      setEndsAt(null);
    } else {
      setEndsAt(Date.now() + leftMs);
    }
  };

  return (
    <ScreenWrapper scroll={false}>
      <ScreenHeader title="Wellness break" onBack={() => navigation.goBack()} />
      <View style={styles.center}>
        <MeditationFigure />
        <Text style={[styles.title, { color: colors.text }]}>Take a break</Text>
        <Text style={[styles.timer, { color: colors.success }]}>{formatClock(leftMs)}</Text>
        <Text style={[styles.tip, { color: colors.textSecondary }]}>Stand up, stretch, hydrate, and rest your eyes.</Text>
        <Button title={running ? 'Pause' : 'Start break timer'} onPress={toggle} style={styles.btn} />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '700', ...SCREEN_TITLE },
  timer: { fontSize: 56, fontWeight: '200', marginVertical: 20 },
  tip: { fontSize: 15, textAlign: 'center', paddingHorizontal: 32, marginBottom: 32 },
  btn: { minWidth: 200 },
});
