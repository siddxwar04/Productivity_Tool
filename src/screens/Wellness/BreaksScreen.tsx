import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Button } from '../../components/ui/Button';
import { HighlightText } from '../../components/ui/HighlightText';
import { MeditationFigure } from '../../components/ui/MeditationFigure';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Text } from '../../components/ui/Text';
import { useCountdown } from '../../hooks/useCountdown';
import { formatClock } from '../../services/focus/focusTimer';
import { useSettingsStore } from '../../stores/settingsStore';
import { ProgressStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<ProgressStackParamList, 'Breaks'>;

export function BreaksScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const shortBreak = useSettingsStore((s) => s.pomodoro.shortBreak);
  const fullMs = shortBreak * 60_000;
  const [pausedMs, setPausedMs] = useState<number | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const running = endsAt !== null;
  const counting = useCountdown(endsAt);
  const leftMs = running ? counting : (pausedMs ?? fullMs);

  useEffect(() => {
    if (running && leftMs === 0) {
      setEndsAt(null);
      setPausedMs(null);
      setFinished(true);
    }
  }, [running, leftMs]);

  const toggle = () => {
    setFinished(false);
    if (running) {
      setPausedMs(leftMs);
      setEndsAt(null);
    } else {
      setEndsAt(Date.now() + leftMs);
    }
  };

  let status = `${shortBreak} minute break`;
  if (finished) status = 'Break over. Start another, or go back when you are ready.';
  else if (endsAt !== null) {
    status = `Ends at ${new Date(endsAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  } else if (pausedMs !== null) status = 'Paused';

  const clock = formatClock(leftMs);

  return (
    <ScreenWrapper style={styles.screen}>
      <ScreenHeader
        title="Take a break"
        subtitle="Stand up, stretch, drink some water and rest your eyes."
        onBack={() => navigation.goBack()}
      />
      <HighlightText progress={1 - leftMs / fullMs} label={`${clock} left of your break`} style={styles.clock}>
        {clock}
      </HighlightText>
      <Text style={[styles.status, { color: colors.textSecondary }]} accessibilityLiveRegion="polite">
        {status}
      </Text>
      <View style={styles.breathe}>
        <MeditationFigure active={running} />
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Breathe in as the circle grows, out as it shrinks.
        </Text>
      </View>
      <Button title={running ? 'Pause' : pausedMs !== null ? 'Resume' : 'Start break'} onPress={toggle} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1 },
  clock: { fontSize: 88, lineHeight: 100 },
  status: { fontSize: TYPE.body, lineHeight: 21, marginTop: SPACE.sm },
  breathe: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: SPACE.xl },
  hint: { fontSize: TYPE.body, textAlign: 'center', marginTop: SPACE.lg },
});
