import React from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet } from 'react-native';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { TimePickerRow } from '../../components/ui/TimePickerRow';
import { ToggleRow } from '../../components/ui/ToggleRow';
import { ProfileStackParamList } from '../../navigation/types';
import { isNotificationSupported } from '../../services/notifications/notificationService';
import { useNotificationSettingsStore } from '../../stores/notificationSettingsStore';
import { useTheme } from '../../theme/ThemeContext';
import { TYPE } from '../../theme/tokens';

type Props = NativeStackScreenProps<ProfileStackParamList, 'Notifications'>;

const DAILY = [
  { key: 'habitDailyReminder', label: 'Habits' },
  { key: 'moodCheckIn', label: 'Mood check-in' },
  { key: 'sleepLogReminder', label: 'Sleep log' },
  { key: 'flashcardReview', label: 'Flashcard review' },
] as const;

export function NotificationsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const settings = useNotificationSettingsStore();

  return (
    <ScreenWrapper>
      <ScreenHeader title="Reminders" onBack={() => navigation.goBack()} />

      {!isNotificationSupported() ? (
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          Reminders only work in the phone app, so there is nothing to set up here.
        </Text>
      ) : (
        <>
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
  note: { fontSize: TYPE.body, lineHeight: 22 },
});
