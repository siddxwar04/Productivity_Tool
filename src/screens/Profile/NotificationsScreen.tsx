import React, { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { TimePickerRow } from '../../components/ui/TimePickerRow';
import { ToggleRow } from '../../components/ui/ToggleRow';
import { RootScreenProps } from '../../navigation/types';
import { askForBrowserNotifications, browserNotifications, playChime } from '../../services/focus/browserSignal';
import {
  hasNotificationPermission,
  isNotificationSupported,
  requestNotificationPermissions,
  rescheduleAllNotifications,
} from '../../services/notifications/notificationService';
import { useNotificationSettingsStore } from '../../stores/notificationSettingsStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';

type Props = RootScreenProps<'Notifications'>;

const DAILY = [
  { key: 'habitDailyReminder', label: 'Habits' },
  { key: 'moodCheckIn', label: 'Mood check-in' },
  { key: 'sleepLogReminder', label: 'Sleep log' },
  { key: 'flashcardReview', label: 'Flashcard review' },
] as const;

export function NotificationsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const settings = useNotificationSettingsStore();
  const [allowed, setAllowed] = useState(true);
  const [refused, setRefused] = useState(false);
  const [browser, setBrowser] = useState(browserNotifications);

  useEffect(() => {
    const check = () => {
      hasNotificationPermission()
        .then(setAllowed)
        .catch(() => {});
    };
    check();
    // Coming back from the phone's settings.
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (allowed) void rescheduleAllNotifications();
  }, [allowed]);

  const allow = async () => {
    const granted = await requestNotificationPermissions();
    setAllowed(granted);
    setRefused(!granted);
  };

  return (
    <ScreenWrapper>
      <ScreenHeader title="Reminders" onBack={() => navigation.goBack()} />

      {!isNotificationSupported() ? (
        <>
          <Section title="Focus">
            <ToggleRow label="When a session ends" description="A short sound in this tab" value={settings.pomodoroChime} onValueChange={(pomodoroChime) => settings.updateSettings({ pomodoroChime })} />
            <ToggleRow label="When a break ends" value={settings.breakReminders} onValueChange={(breakReminders) => settings.updateSettings({ breakReminders })} />
          </Section>
          <View style={styles.browser}>
            <Button title="Hear the sound" variant="secondary" onPress={playChime} />
            {browser === 'default' && (
              <Button
                title="Also show a notification"
                variant="secondary"
                onPress={() => void askForBrowserNotifications().then(setBrowser)}
              />
            )}
          </View>
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            {browser === 'granted'
              ? 'Your browser also shows a notification when time is up. '
              : browser === 'denied'
                ? "Notifications from this site are blocked in your browser's settings. "
                : ''}
            Keep this tab open while you focus. Reminders for deadlines and habits need the phone app.
          </Text>
        </>
      ) : (
        <>
          {!allowed && (
            <View style={styles.permission}>
              <Text style={[styles.note, { color: colors.text }]}>
                {refused
                  ? "Your phone is blocking Nexara's notifications. Allow them in its settings."
                  : "Nexara isn't allowed to send notifications yet, so these won't arrive."}
              </Text>
              <Button
                title={refused ? 'Open phone settings' : 'Allow notifications'}
                onPress={refused ? () => void Linking.openSettings() : allow}
              />
            </View>
          )}
          <Section title="Focus">
            <ToggleRow label="When a session ends" value={settings.pomodoroChime} onValueChange={(pomodoroChime) => settings.updateSettings({ pomodoroChime })} />
            <ToggleRow label="When a break ends" value={settings.breakReminders} onValueChange={(breakReminders) => settings.updateSettings({ breakReminders })} />
          </Section>

          <Section title="Before a deadline">
            <ToggleRow label="1 week" value={settings.deadlineReminders.oneWeek} onValueChange={(oneWeek) => settings.updateDeadlineReminders({ oneWeek })} />
            <ToggleRow label="1 day" value={settings.deadlineReminders.oneDay} onValueChange={(oneDay) => settings.updateDeadlineReminders({ oneDay })} />
            <ToggleRow label="1 hour" value={settings.deadlineReminders.oneHour} onValueChange={(oneHour) => settings.updateDeadlineReminders({ oneHour })} />
          </Section>

          <Section title="Every day">
            {DAILY.map(({ key, label }) => {
              const reminder = settings[key];
              return (
                <React.Fragment key={key}>
                  <ToggleRow label={label} value={reminder.enabled} onValueChange={(enabled) => settings.updateTimedReminder(key, { ...reminder, enabled })} />
                  {reminder.enabled && (
                    <TimePickerRow label="Time" time={reminder.time} onTimeChange={(time) => settings.updateTimedReminder(key, { ...reminder, time })} />
                  )}
                </React.Fragment>
              );
            })}
          </Section>

          <Section title="Other">
            <ToggleRow label="When you reach a milestone" value={settings.milestoneUnlocked} onValueChange={(milestoneUnlocked) => settings.updateSettings({ milestoneUnlocked })} />
          </Section>
        </>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  browser: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm, marginVertical: SPACE.lg },
  permission: { gap: SPACE.md, marginBottom: SPACE.lg },
  note: { fontSize: TYPE.body, lineHeight: 22 },
});
