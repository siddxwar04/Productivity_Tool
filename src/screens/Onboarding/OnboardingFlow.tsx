import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { Field } from '../../components/ui/Field';
import { HighlightText } from '../../components/ui/HighlightText';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Text } from '../../components/ui/Text';
import {
  isNotificationSupported,
  requestNotificationPermissions,
  rescheduleAllNotifications,
} from '../../services/notifications/notificationService';
import { useDeadlinesStore } from '../../stores/deadlinesStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';

type Step = 'welcome' | 'goal' | 'deadline' | 'reminders';

const STEPS: Step[] = isNotificationSupported()
  ? ['welcome', 'goal', 'deadline', 'reminders']
  : ['welcome', 'goal', 'deadline'];

const HOURS = [1, 2, 3, 4].map((h) => ({ value: h, label: `${h}h` }));

const DUE = [
  { value: 1, label: 'Tomorrow' },
  { value: 3, label: 'In 3 days' },
  { value: 7, label: 'In a week' },
  { value: 14, label: 'In 2 weeks' },
];

function endOfDay(daysAhead: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(23, 59, 0, 0);
  return date.toISOString();
}

/** Asks only for what the first session needs. The rest lives under You. */
export function OnboardingFlow() {
  const { colors } = useTheme();
  const profile = useUserProfileStore.getState();
  const completeOnboarding = useUserProfileStore((s) => s.completeOnboarding);
  const addDeadline = useDeadlinesStore((s) => s.addDeadline);

  const [index, setIndex] = useState(0);
  const [name, setName] = useState(profile.displayName === 'Student' ? '' : profile.displayName);
  const [hours, setHours] = useState(profile.goals.studyHoursPerDay);
  const [title, setTitle] = useState('');
  const [dueIn, setDueIn] = useState(3);
  const [asking, setAsking] = useState(false);
  const step = STEPS[index];

  const finish = () => {
    if (title.trim()) {
      addDeadline({ title: title.trim(), dueAt: endOfDay(dueIn), priority: 'medium', completed: false });
    }
    completeOnboarding({ displayName: name, goals: { studyHoursPerDay: hours } });
  };
  const next = () => (index === STEPS.length - 1 ? finish() : setIndex(index + 1));
  const back = index > 0 ? () => setIndex(index - 1) : undefined;

  const allowReminders = async () => {
    setAsking(true);
    try {
      if (await requestNotificationPermissions()) await rescheduleAllNotifications();
    } finally {
      finish(); // Whatever the answer, it can be changed later under You.
    }
  };

  if (step === 'welcome') {
    return (
      <ScreenWrapper edges={['top', 'bottom', 'left', 'right']} style={styles.page}>
        <View style={styles.hero}>
          <HighlightText animated progress={0.72} label="Nexara" style={styles.brand}>
            Nexara
          </HighlightText>
          <Text style={[styles.pitch, { color: colors.text }]}>
            Pick one thing to study. Focus on it. See the work add up.
          </Text>
        </View>
        <Button title="Get started" onPress={next} />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper edges={['top', 'bottom', 'left', 'right']} style={styles.page}>
      <View style={styles.body}>
        {step === 'goal' && (
          <>
            <ScreenHeader title="How much do you want to study a day?" subtitle="Start small. You can change it any time." onBack={back} />
            <Choices label="Hours a day" options={HOURS} value={hours} onChange={setHours} fill />
            <View style={styles.gap} />
            <Field label="Your name" placeholder="Optional" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" maxLength={40} />
          </>
        )}
        {step === 'deadline' && (
          <>
            <ScreenHeader title="What's due next?" subtitle="It will be waiting on your Today screen." onBack={back} />
            <Field label="Name" placeholder="For example, History essay" value={title} onChangeText={setTitle} maxLength={80} />
            <Text style={[styles.label, { color: colors.text }]}>Due</Text>
            <Choices label="Due" options={DUE} value={dueIn} onChange={setDueIn} />
          </>
        )}
        {step === 'reminders' && (
          <ScreenHeader
            title="Know when time is up"
            subtitle="Nexara can tell you when a session ends, even with your phone locked, and before something is due. Choose which reminders you get under You."
            onBack={back}
          />
        )}
      </View>

      {step === 'goal' && <Button title="Continue" onPress={next} />}
      {step === 'deadline' && (
        <>
          <Button title="Add and continue" onPress={next} disabled={!title.trim()} />
          <Button
            title="Nothing right now"
            variant="ghost"
            onPress={() => {
              setTitle('');
              if (index === STEPS.length - 1) completeOnboarding({ displayName: name, goals: { studyHoursPerDay: hours } });
              else setIndex(index + 1);
            }}
          />
        </>
      )}
      {step === 'reminders' && (
        <>
          <Button title="Turn on reminders" onPress={allowReminders} loading={asking} />
          <Button title="Not now" variant="ghost" onPress={finish} disabled={asking} />
        </>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, paddingBottom: SPACE.gutter },
  hero: { flexGrow: 1, justifyContent: 'center' },
  brand: { fontSize: 72, lineHeight: 88 },
  pitch: { fontSize: TYPE.title, lineHeight: 30, marginTop: SPACE.gutter, maxWidth: 340 },
  body: { flexGrow: 1 },
  gap: { height: SPACE.xl },
  label: { fontSize: TYPE.body, fontWeight: '600', marginBottom: SPACE.sm },
});
