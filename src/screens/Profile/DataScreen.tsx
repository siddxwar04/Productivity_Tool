import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { ProfileStackParamList } from '../../navigation/types';
import { exportCalendarIcs } from '../../services/calendarService';
import { clearAllData, exportAllData } from '../../services/exportData';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Alert } from '../../utils/alert';

type Props = NativeStackScreenProps<ProfileStackParamList, 'Data'>;

const FACTS = [
  'Everything you add is stored on this device. There is no account, and Nexara has no server that receives it.',
  'Nexara has no ads and no tracking.',
  'Articles, videos and their pictures come from the sites that publish them, and those sites can see that request.',
  ...(Platform.OS === 'web'
    ? ['In a browser, article lists are fetched through public relay services, which can see the request too.']
    : []),
  'If your phone backs up app data, that backup may include Nexara.',
];

export function DataScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const replayOnboarding = useUserProfileStore((s) => s.replayOnboarding);

  const run = (job: () => Promise<void>) => () => {
    job().catch(() => Alert.alert("Couldn't save the file", 'Check that this device has free space, then try again.'));
  };

  const confirmClear = () =>
    Alert.alert(
      'Delete everything?',
      "Your sessions, notes, deadlines and settings are deleted from this device. This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete everything', style: 'destructive', onPress: () => void clearAllData() },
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
        <ListRow icon="download-outline" title="Save a copy" subtitle="Everything in one JSON file" onPress={run(exportAllData)} />
        <ListRow icon="calendar-outline" title="Export deadlines" subtitle="An .ics file for your calendar app" onPress={run(exportCalendarIcs)} />
        <ListRow icon="refresh-outline" title="See the welcome screens again" subtitle="Your data stays" onPress={replayOnboarding} />
        <ListRow icon="trash-outline" title="Delete everything" destructive onPress={confirmClear} />
      </Section>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  fact: { fontSize: TYPE.body, lineHeight: 22, marginBottom: SPACE.md },
});
