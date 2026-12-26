import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useIsFocused } from '@react-navigation/native';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { Field } from '../../components/ui/Field';
import { HighlightText } from '../../components/ui/HighlightText';
import { IconButton } from '../../components/ui/IconButton';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Text } from '../../components/ui/Text';
import { useCountdown } from '../../hooks/useCountdown';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { RootScreenProps } from '../../navigation/types';
import {
  formatClock,
  phaseMinutes,
  POMODOROS_PER_CYCLE,
  remainingMs,
} from '../../services/focus/focusTimer';
import { useAnalyticsStore } from '../../stores/analyticsStore';
import { useDeadlinesStore } from '../../stores/deadlinesStore';
import { useFocusLockStore } from '../../stores/focusLockStore';
import { areTotalsLoaded, useFocusSessionStore } from '../../stores/focusSessionStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { PomodoroPhase } from '../../types';
import { Alert } from '../../utils/alert';
import { dateKey } from '../../utils/dates';
import { formatStudyTime } from '../../utils/helpers';
import { SECTION_HEADING } from '../../utils/typography';

type Props = RootScreenProps<'Pomodoro'>;

const PHASES: { value: PomodoroPhase; label: string }[] = [
  { value: 'work', label: 'Focus' },
  { value: 'shortBreak', label: 'Short break' },
  { value: 'longBreak', label: 'Long break' },
];

const STEP_MINUTES = 5;
const MIN_MINUTES = 5;
const MAX_MINUTES = 120;
/** How long after a session its result is still the news on this screen. */
const JUST_FINISHED_MS = 10 * 60_000;

function formatTime(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function PomodoroScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const settings = useSettingsStore((s) => s.pomodoro);
  const setSettings = useSettingsStore((s) => s.setPomodoro);
  const appsToAvoid = useSettingsStore((s) => s.focusModeApps);
  const todayMinutes = useAnalyticsStore((s) => s.todayStudyMinutes);
  const goalMinutes = useUserProfileStore((s) => s.goals.studyHoursPerDay) * 60;
  const lastSession = useAnalyticsStore((s) => s.sessions[s.sessions.length - 1]);
  const deadlines = useDeadlinesStore((s) => s.deadlines);
  const suggestions = useMemo(() => useDeadlinesStore.getState().getUpcoming(3), [deadlines]);
  const { width } = useWindowDimensions();

  const timer = useFocusSessionStore((s) => s.timer);
  const label = useFocusSessionStore((s) => s.label);
  const setLabel = useFocusSessionStore((s) => s.setLabel);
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
    lockSession(label || 'Focus session', endSession);
    return unlockSession;
  }, [locked, label, lockSession, unlockSession, endSession]);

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
      Alert.alert('End this session?', "The time so far won't be counted.", [
        { text: 'Keep it', style: 'cancel' },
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
        ? `Ends at ${formatTime(Date.now() + durationMs)} if you start now`
        : 'Paused';

  const justFinished =
    idle && lastSession && Date.now() - lastSession.endedAt < JUST_FINISHED_MS
      ? lastSession
      : null;

  const clock = formatClock(leftMs);
  const pageTitle = justFinished
    ? `Done: ${justFinished.label || 'focus session'}`
    : idle
      ? 'Focus session'
      : `${clock} ${isWork ? label || 'Focus' : 'Break'}`;
  useEffect(() => {
    if (Platform.OS === 'web') navigation.setOptions({ title: pageTitle });
  }, [navigation, pageTitle]);

  // Fills the width on phones without letting "120:00" run off a small one.
  const clockSize = Math.min(104, (Math.min(width, 640) - SPACE.gutter * 2) / (clock.length * 0.6));
  const clockStyle = { fontSize: clockSize, lineHeight: clockSize * 1.15, fontVariant: ['tabular-nums' as const] };

  return (
    <ScreenWrapper style={styles.content}>
      <View style={styles.bar}>
        <IconButton icon="arrow-back" label="Back" onPress={handleBack} />
      </View>

      <View style={styles.main}>
        {justFinished && (
          <View style={styles.finished} accessibilityLiveRegion="polite">
            <HighlightText animated progress={1} label="Session finished" style={styles.finishedTotal}>
              {`${formatStudyTime(justFinished.minutes)} done`}
            </HighlightText>
            <Text style={[styles.note, { color: colors.textSecondary }]}>
              {todayMinutes >= goalMinutes
                ? `That's ${formatStudyTime(todayMinutes)} today. You've reached your goal.`
                : `That's ${formatStudyTime(todayMinutes)} today, ${formatStudyTime(goalMinutes - todayMinutes)} to go.`}
            </Text>
          </View>
        )}

        {idle && (
          <Choices
            label="Timer type"
            options={PHASES}
            value={phase}
            onChange={(next) => next !== phase && selectPhase(next)}
            fill
          />
        )}

        {idle && isWork ? (
          <View style={styles.setup}>
            <Field
              label="What are you working on?"
              placeholder="Optional"
              value={label}
              onChangeText={setLabel}
              maxLength={80}
              returnKeyType="done"
            />
            {suggestions.length > 0 && (
              <Choices
                label="Pick from your deadlines"
                options={suggestions.map((d) => ({ value: d.title, label: d.title }))}
                value={label}
                onChange={(title) => setLabel(title === label ? '' : title)}
              />
            )}
          </View>
        ) : (
          <Text style={[styles.label, { color: colors.text }]} numberOfLines={2}>
            {isWork ? label || 'Focus' : 'Break'}
          </Text>
        )}

        <HighlightText
          progress={idle ? 0 : 1 - leftMs / durationMs}
          label={`${clock} left`}
          style={clockStyle}
          maxFontSizeMultiplier={1}
        >
          {clock}
        </HighlightText>

        <View style={styles.under}>
          <Text style={[styles.note, styles.ends, { color: colors.textSecondary }]}>{endLabel}</Text>
          {idle && isWork && (
            <View style={styles.stepper}>
              <IconButton
                icon="remove"
                label="5 minutes shorter"
                disabled={settings.workMinutes <= MIN_MINUTES}
                onPress={() => changeLength(-STEP_MINUTES)}
              />
              <IconButton
                icon="add"
                label="5 minutes longer"
                disabled={settings.workMinutes >= MAX_MINUTES}
                onPress={() => changeLength(STEP_MINUTES)}
              />
            </View>
          )}
        </View>
      </View>

      <Button
        title={running ? 'Pause' : idle ? (isWork ? 'Start focus' : 'Start break') : 'Resume'}
        onPress={handleMain}
      />
      {!idle && (
        <Button
          variant="ghost"
          title={isWork ? 'End session' : 'Skip break'}
          onPress={() => discardThen(reset)}
        />
      )}

      {Platform.OS === 'web' && (
        <Text style={[styles.note, styles.centre, { color: colors.textMuted }]}>
          Space to {running ? 'pause' : idle ? 'start' : 'resume'}, Esc to leave
        </Text>
      )}
      {idle && isWork && (
        <Text style={[styles.note, styles.centre, { color: colors.textMuted }]}>
          {completedToday === 0
            ? `A long break comes after ${POMODOROS_PER_CYCLE} sessions.`
            : `${cycleDone} of ${POMODOROS_PER_CYCLE} sessions before a long break.`}
          {appsToAvoid.length > 0 ? ` Stay off ${appsToAvoid.join(', ')}.` : ''}
        </Text>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingTop: SPACE.sm },
  bar: { marginLeft: -13 },
  main: { flexGrow: 1, justifyContent: 'center', paddingBottom: SPACE.xl },
  finished: { marginBottom: SPACE.xl },
  finishedTotal: { fontSize: 40, lineHeight: 48 },
  setup: { marginTop: SPACE.gutter, marginBottom: SPACE.gutter },
  label: { fontSize: TYPE.title, lineHeight: 28, marginTop: SPACE.xl, marginBottom: SPACE.md, ...SECTION_HEADING },
  under: { flexDirection: 'row', alignItems: 'center', minHeight: 48, marginTop: SPACE.sm },
  ends: { flex: 1 },
  stepper: { flexDirection: 'row', marginRight: -13 },
  note: { fontSize: TYPE.caption, lineHeight: 19, marginTop: SPACE.xs },
  centre: { textAlign: 'center', marginTop: SPACE.md },
});
