import React, { useCallback, useEffect, useRef } from 'react';
import { Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useIsFocused } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Button } from '../../components/ui/Button';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { Text } from '../../components/ui/Text';
import { useCountdown } from '../../hooks/useCountdown';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useStreak } from '../../hooks/useStreak';
import { StudyStackParamList } from '../../navigation/types';
import {
  formatClock,
  phaseMinutes,
  POMODOROS_PER_CYCLE,
  remainingMs,
} from '../../services/focus/focusTimer';
import { useAnalyticsStore } from '../../stores/analyticsStore';
import { useFocusLockStore } from '../../stores/focusLockStore';
import { areTotalsLoaded, useFocusSessionStore } from '../../stores/focusSessionStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useTheme } from '../../theme/ThemeContext';
import { PomodoroPhase } from '../../types';
import { Alert } from '../../utils/alert';
import { dateKey } from '../../utils/dates';
import { formatStudyTime } from '../../utils/helpers';

type Props = NativeStackScreenProps<StudyStackParamList, 'Pomodoro'>;

const RADIUS = 120;
const STROKE = 10;
const SIZE = (RADIUS + STROKE) * 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const PHASES: { phase: PomodoroPhase; label: string }[] = [
  { phase: 'work', label: 'Focus' },
  { phase: 'shortBreak', label: 'Short break' },
  { phase: 'longBreak', label: 'Long break' },
];

const STEP_MINUTES = 5;
const MIN_MINUTES = 5;
const MAX_MINUTES = 120;

function formatTime(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function PomodoroScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const settings = useSettingsStore((s) => s.pomodoro);
  const setSettings = useSettingsStore((s) => s.setPomodoro);
  const appsToAvoid = useSettingsStore((s) => s.focusModeApps);
  const todayMinutes = useAnalyticsStore((s) => s.todayStudyMinutes);
  const { current: streak } = useStreak();

  const timer = useFocusSessionStore((s) => s.timer);
  const start = useFocusSessionStore((s) => s.start);
  const pause = useFocusSessionStore((s) => s.pause);
  const reset = useFocusSessionStore((s) => s.reset);
  const selectPhase = useFocusSessionStore((s) => s.selectPhase);
  const completedToday = useFocusSessionStore((s) =>
    s.completedDate === dateKey() ? s.completedToday : 0,
  );
  useCountdown(timer.endsAt);

  const { phase, status } = timer;
  const running = status === 'running';
  const idle = status === 'idle';
  const isWork = phase === 'work';
  const durationMs = idle ? phaseMinutes(phase, settings) * 60_000 : timer.durationMs;
  const leftMs = idle ? durationMs : remainingMs(timer, Date.now());
  const accent = isWork ? colors.primary : colors.success;
  const cycleDone =
    completedToday === 0 ? 0 : ((completedToday - 1) % POMODOROS_PER_CYCLE) + 1;

  // While a focus session runs on this screen, leaving asks first and the tab bar is hidden.
  const lockSession = useFocusLockStore((s) => s.lockSession);
  const unlockSession = useFocusLockStore((s) => s.unlockSession);
  const requestExit = useFocusLockStore((s) => s.requestExit);
  const showExitModal = useFocusLockStore((s) => s.showExitModal);
  const isFocused = useIsFocused();
  const locked = isFocused && isWork && running && leftMs > 0;
  const waitingToCount = running && leftMs === 0 && !areTotalsLoaded();
  const afterExit = useRef<(() => void) | null>(null);

  const endSession = useCallback(() => {
    const action = afterExit.current;
    afterExit.current = null;
    reset();
    action?.();
  }, [reset]);

  useEffect(() => {
    if (!locked) return undefined;
    lockSession('Focus session', endSession);
    return unlockSession;
  }, [locked, lockSession, unlockSession, endSession]);

  // Choosing to keep focusing also drops whatever the user was about to do.
  useEffect(() => {
    if (!showExitModal) afterExit.current = null;
  }, [showExitModal]);

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !locked });
  }, [navigation, locked]);

  /** Runs an action that throws away the current session, asking first if there is one. */
  const discardThen = (action: () => void) => {
    if (idle || !isWork) {
      action();
    } else if (locked) {
      afterExit.current = action;
      requestExit();
    } else {
      Alert.alert('End this session?', 'The time so far will not be counted.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'End session', style: 'destructive', onPress: action },
      ]);
    }
  };

  const handleBack = () => {
    if (locked) discardThen(() => navigation.goBack());
    else navigation.goBack(); // A paused session is kept and offered again on Home.
  };

  const handleMain = () => {
    if (running) {
      pause();
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    start();
  };

  useKeyboardShortcuts({ ' ': handleMain, Escape: handleBack }, isFocused && !showExitModal);

  const changeLength = (by: number) => {
    const workMinutes = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, settings.workMinutes + by));
    setSettings({ ...settings, workMinutes });
  };

  const endLabel = waitingToCount
    ? "Can't load your totals. Retrying…"
    : running
    ? `Ends at ${formatTime(timer.endsAt as number)}`
    : idle
      ? `Would end at ${formatTime(Date.now() + durationMs)}`
      : 'Paused';

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title={isWork ? 'Focus' : 'Break'} onBack={handleBack} />

        {!running && (
          <View style={[styles.segments, { backgroundColor: colors.surfaceSecondary }]} accessibilityRole="tablist">
            {PHASES.map((item) => {
              const selected = item.phase === phase;
              return (
                <TouchableOpacity
                  key={item.phase}
                  accessibilityRole="tab"
                  aria-selected={selected}
                  onPress={() => !selected && discardThen(() => selectPhase(item.phase))}
                  style={[styles.segment, selected && { backgroundColor: colors.surface }]}
                >
                  <Text style={[styles.segmentText, { color: selected ? colors.text : colors.textSecondary }]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.dial} accessibilityRole="timer">
          <Svg width={SIZE} height={SIZE}>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={colors.surfaceSecondary}
              strokeWidth={STROKE}
              fill="none"
            />
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={accent}
              strokeWidth={STROKE}
              fill="none"
              strokeDasharray={[CIRCUMFERENCE, CIRCUMFERENCE]}
              strokeDashoffset={CIRCUMFERENCE * (1 - leftMs / durationMs)}
              strokeLinecap="round"
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          </Svg>
          <View style={styles.dialText}>
            <Text style={[styles.clock, { color: colors.text }]}>{formatClock(leftMs)}</Text>
            <Text style={[styles.ends, { color: colors.textSecondary }]}>{endLabel}</Text>
          </View>
        </View>

        {idle && isWork && (
          <View style={styles.stepper}>
            {[-STEP_MINUTES, STEP_MINUTES].map((by) => {
              const atLimit = settings.workMinutes === (by < 0 ? MIN_MINUTES : MAX_MINUTES);
              return (
                <TouchableOpacity
                  key={by}
                  accessibilityRole="button"
                  accessibilityLabel={by < 0 ? '5 minutes shorter' : '5 minutes longer'}
                  disabled={atLimit}
                  onPress={() => changeLength(by)}
                  style={[styles.step, { borderColor: colors.border, opacity: atLimit ? 0.4 : 1 }]}
                >
                  <Text style={[styles.stepText, { color: colors.text }]}>
                    {by < 0 ? '−' : '+'}
                    {STEP_MINUTES} min
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Button
          title={running ? 'Pause' : idle ? (isWork ? 'Start focus' : 'Start break') : 'Resume'}
          onPress={handleMain}
        />
        {!idle && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => discardThen(reset)}
            style={styles.secondary}
          >
            <Text style={[styles.secondaryText, { color: colors.textSecondary }]}>
              {isWork ? 'End session' : 'Skip break'}
            </Text>
          </TouchableOpacity>
        )}

        {Platform.OS === 'web' && (
          <Text style={[styles.keys, { color: colors.textSecondary }]}>
            Space to {running ? 'pause' : idle ? 'start' : 'resume'}, Esc to leave
          </Text>
        )}

        {!running && (
          <>
            <View
              style={styles.cycle}
              accessible
              accessibilityLabel={`${cycleDone} of ${POMODOROS_PER_CYCLE} sessions before a long break`}
            >
              {Array.from({ length: POMODOROS_PER_CYCLE }, (_, i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    { backgroundColor: i < cycleDone ? colors.primary : colors.border },
                  ]}
                />
              ))}
              <Text style={[styles.cycleText, { color: colors.textSecondary }]}>
                {cycleDone} of {POMODOROS_PER_CYCLE} before a long break
              </Text>
            </View>

            <View style={[styles.stats, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {[
                { label: 'Today', value: formatStudyTime(todayMinutes) },
                { label: 'Sessions today', value: String(completedToday) },
                { label: 'Day streak', value: String(streak) },
              ].map((stat) => (
                <View key={stat.label} style={styles.stat}>
                  <Text style={[styles.statValue, { color: colors.text }]}>{stat.value}</Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
                </View>
              ))}
            </View>

            {isWork && appsToAvoid.length > 0 && (
              <View style={styles.avoid}>
                <Ionicons name="phone-portrait-outline" size={16} color={colors.textSecondary} />
                <Text style={[styles.avoidText, { color: colors.textSecondary }]}>
                  Stay off {appsToAvoid.join(', ')} until you finish.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  segments: { flexDirection: 'row', borderRadius: 12, padding: 4, marginBottom: 8 },
  segment: { flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 14, fontWeight: '600' },
  dial: { alignItems: 'center', justifyContent: 'center', marginVertical: 28 },
  dialText: { position: 'absolute', alignItems: 'center' },
  clock: { fontSize: 60, fontWeight: '700', fontVariant: ['tabular-nums'] },
  ends: { fontSize: 14, marginTop: 4 },
  stepper: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 20 },
  step: { minHeight: 44, paddingHorizontal: 20, borderRadius: 22, borderWidth: 1, justifyContent: 'center' },
  stepText: { fontSize: 14, fontWeight: '600' },
  keys: { fontSize: 13, textAlign: 'center', marginTop: 12 },
  secondary: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  secondaryText: { fontSize: 15, fontWeight: '600' },
  cycle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginVertical: 24 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  cycleText: { fontSize: 13, marginLeft: 4 },
  stats: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, paddingVertical: 16 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '700' },
  statLabel: { fontSize: 12, marginTop: 2 },
  avoid: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20 },
  avoidText: { flex: 1, fontSize: 13 },
});
