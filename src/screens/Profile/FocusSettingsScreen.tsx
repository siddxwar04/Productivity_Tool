import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { Field } from '../../components/ui/Field';
import { IconButton } from '../../components/ui/IconButton';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Stepper } from '../../components/ui/Stepper';
import { Text } from '../../components/ui/Text';
import { RootScreenProps } from '../../navigation/types';
import { useSettingsStore } from '../../stores/settingsStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { formatStudyTime } from '../../utils/helpers';

type Props = RootScreenProps<'FocusSettings'>;

const APP_IDEAS = ['Instagram', 'TikTok', 'YouTube', 'X'];

const minutes = (value: number) => `${value} min`;

export function FocusSettingsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const goals = useUserProfileStore((s) => s.goals);
  const setGoals = useUserProfileStore((s) => s.setGoals);
  const lengths = useSettingsStore((s) => s.pomodoro);
  const setLengths = useSettingsStore((s) => s.setPomodoro);
  const apps = useSettingsStore((s) => s.focusModeApps);
  const addApp = useSettingsStore((s) => s.addFocusModeApp);
  const removeApp = useSettingsStore((s) => s.removeFocusModeApp);
  const [newApp, setNewApp] = useState('');

  const name = newApp.trim();
  const ideas = APP_IDEAS.filter((app) => !apps.includes(app));
  const add = () => {
    if (name && !apps.includes(name)) addApp(name);
    setNewApp('');
  };

  return (
    <ScreenWrapper>
      <ScreenHeader title="Focus and daily goal" onBack={() => navigation.goBack()} />
      <Stepper
        label="Daily goal"
        value={goals.studyHoursPerDay * 60}
        format={formatStudyTime}
        step={30}
        min={30}
        max={720}
        onChange={(value) => setGoals({ ...goals, studyHoursPerDay: value / 60 })}
      />
      <Stepper label="Focus session" value={lengths.workMinutes} format={minutes} step={5} min={5} max={120} onChange={(workMinutes) => setLengths({ ...lengths, workMinutes })} />
      <Stepper label="Short break" value={lengths.shortBreak} format={minutes} step={1} min={1} max={30} onChange={(shortBreak) => setLengths({ ...lengths, shortBreak })} />
      <Stepper label="Long break" value={lengths.longBreak} format={minutes} step={5} min={5} max={60} onChange={(longBreak) => setLengths({ ...lengths, longBreak })} />

      <Section title="Apps to stay off">
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          Nexara reminds you of these before you start. It can't block other apps.
        </Text>
        {apps.map((app) => (
          <ListRow
            key={app}
            title={app}
            trailing={
              <IconButton icon="close" label={`Remove ${app}`} color={colors.textMuted} onPress={() => removeApp(app)} />
            }
          />
        ))}
        {ideas.length > 0 && (
          <View style={styles.ideas}>
            <Choices label="Suggestions" options={ideas.map((app) => ({ value: app, label: app }))} value={undefined} onChange={addApp} />
          </View>
        )}
        <View style={styles.add}>
          <View style={styles.input}>
            <Field label="App name" hideLabel placeholder="App name" value={newApp} onChangeText={setNewApp} onSubmitEditing={add} maxLength={30} />
          </View>
          <Button title="Add" variant="secondary" onPress={add} disabled={!name} />
        </View>
      </Section>

      <View style={[styles.tip, { borderColor: colors.border }]}>
        <Ionicons name="phone-portrait-outline" size={18} color={colors.textSecondary} />
        <Text style={[styles.tipText, { color: colors.textSecondary }]}>
          To silence other apps while you study, turn on Do Not Disturb or Focus mode in your phone's settings.
        </Text>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: TYPE.body, lineHeight: 21, marginBottom: SPACE.sm },
  ideas: { marginTop: SPACE.sm },
  add: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm, marginTop: SPACE.lg },
  input: { flex: 1 },
  tip: { flexDirection: 'row', gap: SPACE.md, borderTopWidth: 1, paddingTop: SPACE.lg, marginTop: SPACE.sm },
  tipText: { flex: 1, fontSize: TYPE.caption, lineHeight: 19 },
});
