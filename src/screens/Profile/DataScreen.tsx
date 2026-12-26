import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { RootScreenProps } from '../../navigation/types';
import { exportCalendarIcs } from '../../services/calendarService';
import { clearAllData, exportAllData, pickBackup, restoreBackup } from '../../services/exportData';
import { leaderboardAvailable } from '../../services/leaderboard/config';
import { useLeaderboardStore } from '../../stores/leaderboardStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Alert } from '../../utils/alert';

type Props = RootScreenProps<'Data'>;

const FACTS = [
  leaderboardAvailable
    ? 'Everything you add is stored on this device. The one exception is the leaderboard, and only if you join it: then the name you choose and the length of your finished focus sessions are kept on Nexara\'s server.'
    : 'Everything you add is stored on this device. There is no account, and Nexara has no server that receives it.',
  'Nexara has no ads and no tracking.',
  'Articles, videos and their pictures come from the sites that publish them, and those sites can see that request.',
  ...(Platform.OS === 'web'
    ? ['In a browser, article lists are fetched through public relay services, which can see the request too.']
    : []),
  'If your phone backs up app data, that backup may include Nexara.',
];

export function DataScreen({ navigation }: Props) {
  const { colors } = useTheme();

  const run = (job: () => Promise<void>) => () => {
    job().catch(() => Alert.alert("Couldn't save the file", 'Check that this device has free space, then try again.'));
  };

  const loadCopy = async () => {
    try {
      const backup = await pickBackup();
      if (backup === undefined) return;
      if (backup === null) {
        Alert.alert("That isn't a Nexara copy", 'Choose the file you made with "Save a copy".');
        return;
      }
      Alert.alert(
        'Replace what is here?',
        "The copy replaces your current sessions, notes, deadlines and settings. This can't be undone.",
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Replace',
            style: 'destructive',
            onPress: () =>
              void restoreBackup(backup).then(() => Alert.alert('Copy loaded', 'Your saved data is back in Nexara.')),
          },
        ],
      );
    } catch {
      Alert.alert("Couldn't open that file", 'Try again, or choose a different file.');
    }
  };

  const onLeaderboard = useLeaderboardStore((s) => s.profile !== null);

  const clear = async () => {
    await clearAllData();
    navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
  };

  const confirmClear = () =>
    Alert.alert(
      'Delete everything?',
      onLeaderboard
        ? "Your sessions, notes, deadlines, files and settings are deleted from this device, and your leaderboard account is deleted from Nexara's server. This can't be undone."
        : "Your sessions, notes, deadlines, files and settings are deleted from this device. This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete everything', style: 'destructive', onPress: () => void clear() },
      ],
    );

  return (
    <ScreenWrapper>
      <ScreenHeader title="Data and privacy" onBack={() => navigation.goBack()} />
      {FACTS.map((fact) => (
        <Text key={fact} style={[styles.fact, { color: colors.text }]}>
          {fact}
        </Text>
      ))}

      <Section title="Your data">
        <ListRow icon="download-outline" title="Save a copy" subtitle="One file, without your PDFs and images" onPress={run(exportAllData)} />
        <ListRow icon="push-outline" title="Load a copy" subtitle="Replaces what is in Nexara now" onPress={() => void loadCopy()} />
        <ListRow icon="calendar-outline" title="Export deadlines" subtitle="An .ics file for your calendar app" onPress={run(exportCalendarIcs)} />
        <ListRow icon="refresh-outline" title="Go through setup again" subtitle="Your data stays" onPress={() => navigation.navigate('Onboarding')} />
        <ListRow icon="trash-outline" title="Delete everything" destructive onPress={confirmClear} />
      </Section>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  fact: { fontSize: TYPE.body, lineHeight: 22, marginBottom: SPACE.md },
});
