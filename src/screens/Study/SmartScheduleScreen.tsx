import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from '../../components/ui/Text';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { clockLabel } from '../../components/planner/plannerTime';
import { StudyStackParamList } from '../../navigation/types';
import { blockStartMinutes, formatDuration } from '../../services/planner/plannerUtils';
import { generateSmartSchedule } from '../../services/smartScheduleService';
import { usePlannerStore } from '../../stores/plannerStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Alert } from '../../utils/alert';

type Props = NativeStackScreenProps<StudyStackParamList, 'SmartSchedule'>;

export function SmartScheduleScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [plan, setPlan] = useState(() => generateSmartSchedule());
  const addBlock = usePlannerStore((s) => s.addBlock);

  const { suggestions, outOfTime } = plan;
  const count = suggestions.length;
  const weekday = new Date().toLocaleDateString(undefined, { weekday: 'long' });

  // Replaced, not pushed, so going back doesn't offer blocks that are already added.
  const openPlanner = () => navigation.replace('Planner');

  const addAll = () => {
    const current = generateSmartSchedule();
    if (JSON.stringify(current) !== JSON.stringify(plan)) {
      setPlan(current);
      Alert.alert('The plan has changed', 'Some of these times have passed. Check the new plan, then add it.');
      return;
    }
    suggestions.forEach((s) => addBlock(s.block));
    openPlanner();
  };

  if (count === 0) {
    return (
      <ScreenWrapper>
        <ScreenHeader title="Suggested plan" onBack={() => navigation.goBack()} />
        <EmptyState
          title={outOfTime ? 'No free time left today' : 'Today is already planned'}
          body={
            outOfTime
              ? 'The rest of today is over or already in your planner. Come back tomorrow, or move a block to make room.'
              : 'Your planner covers your next deadlines and your daily goal.'
          }
          action={{ label: 'Open planner', onPress: openPlanner }}
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <ScreenHeader
        title="Suggested plan"
        subtitle="Your next deadlines first, then review, in the time you have free today."
        onBack={() => navigation.goBack()}
      />

      {suggestions.map(({ id, reason, block }) => (
        <ListRow
          key={id}
          title={block.title}
          subtitle={`${formatDuration(block.durationMinutes)}. ${reason}`}
          leading={
            <Text style={[styles.time, { color: colors.textSecondary }]}>{clockLabel(blockStartMinutes(block))}</Text>
          }
        />
      ))}

      <View style={styles.footer}>
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          {outOfTime ? 'Not everything fits in today. ' : ''}
          {`Nothing is saved yet. Adding puts ${count === 1 ? 'this block' : 'these blocks'} on ${weekday} in your weekly planner, where you can move or delete ${count === 1 ? 'it' : 'them'}.`}
        </Text>
        <Button title={`Add ${count === 1 ? '1 block' : `${count} blocks`} to ${weekday}`} onPress={addAll} />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  time: { width: 68, fontSize: TYPE.caption },
  footer: { marginTop: SPACE.xl, gap: SPACE.lg },
  note: { fontSize: TYPE.body, lineHeight: 21 },
});
