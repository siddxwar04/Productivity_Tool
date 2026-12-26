import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconButton } from '../../components/ui/IconButton';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { useSleepStore } from '../../stores/sleepStore';
import { ProgressStackParamList } from '../../navigation/types';
import { SleepEntry } from '../../types';
import { todayKey } from '../../utils/helpers';
import { formatMoodRelativeDate, MOOD_LABELS } from '../../utils/moodHelpers';
import { HEADING } from '../../utils/typography';

type Props = NativeStackScreenProps<ProgressStackParamList, 'Sleep'>;
type Quality = SleepEntry['quality'];

const MIN_HOURS = 3;
const MAX_HOURS = 12;
const STEP = 0.5;
const RECENT = 7;

/** Quality runs 1 to 5 in the same words as mood. */
const QUALITY_OPTIONS = ([1, 2, 3, 4, 5] as const).map((value) => ({ value, label: MOOD_LABELS[value] }));

export function SleepScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const entries = useSleepStore((s) => s.entries);
  const logSleep = useSleepStore((s) => s.logSleep);
  const getAverageHours = useSleepStore((s) => s.getAverageHours);

  const logged = entries.find((entry) => entry.date === todayKey());
  const [hours, setHours] = useState(logged?.hours ?? 7);
  const [quality, setQuality] = useState<Quality>(logged?.quality ?? 3);
  const upToDate = logged?.hours === hours && logged.quality === quality;
  const recent = entries.slice(0, RECENT);

  return (
    <ScreenWrapper>
      <ScreenHeader title="Sleep" subtitle="How did you sleep last night?" onBack={() => navigation.goBack()} />

      <View style={styles.hours}>
        <View style={styles.amount} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${hours} hours`}>
          <Text style={[styles.number, { color: colors.text }]}>{hours}</Text>
          <Text style={[styles.unit, { color: colors.textSecondary }]}>hours</Text>
        </View>
        <IconButton
          icon="remove"
          label="Half an hour less"
          disabled={hours <= MIN_HOURS}
          onPress={() => setHours((h) => Math.max(MIN_HOURS, h - STEP))}
        />
        <IconButton
          icon="add"
          label="Half an hour more"
          disabled={hours >= MAX_HOURS}
          onPress={() => setHours((h) => Math.min(MAX_HOURS, h + STEP))}
        />
      </View>

      <Text style={[styles.label, { color: colors.text }]}>Quality</Text>
      <Choices label="Quality" options={QUALITY_OPTIONS} value={quality} onChange={setQuality} />

      <Button
        title={upToDate ? 'Saved' : logged ? 'Update sleep' : 'Save sleep'}
        disabled={upToDate}
        onPress={() => logSleep(hours, quality)}
        style={styles.save}
      />

      <Section title="Recent nights">
        {recent.length > 0 ? (
          <>
            <Text style={[styles.average, { color: colors.textSecondary }]}>
              {recent.length === 1
                ? 'Log a few more nights to see your average.'
                : `${getAverageHours(RECENT)} hours on average over your last ${recent.length} logged nights`}
            </Text>
            {recent.map((entry) => (
              <ListRow
                key={entry.id}
                title={`${entry.hours} hours`}
                subtitle={MOOD_LABELS[entry.quality]}
                value={formatMoodRelativeDate(entry.date)}
              />
            ))}
          </>
        ) : (
          <EmptyState title="No nights logged yet" body="Save last night above. Your recent nights and average show up here." />
        )}
      </Section>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  hours: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACE.lg },
  amount: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: SPACE.sm },
  number: { fontSize: TYPE.display, lineHeight: 64, letterSpacing: -1.2, ...HEADING },
  unit: { fontSize: TYPE.lead },
  label: { fontSize: TYPE.body, fontWeight: '600', marginBottom: SPACE.sm },
  save: { marginTop: SPACE.gutter },
  average: { fontSize: TYPE.body, lineHeight: 21, marginBottom: SPACE.xs },
});
