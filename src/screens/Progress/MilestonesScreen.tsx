import React from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Mark } from '../../components/ui/Mark';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Text } from '../../components/ui/Text';
import { visibleMilestones } from '../../constants/milestones';
import { ProgressStackParamList } from '../../navigation/types';
import { useRewardsStore } from '../../stores/rewardsStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';

type Props = NativeStackScreenProps<ProgressStackParamList, 'Milestones'>;

export function MilestonesScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const unlocked = useRewardsStore((s) => s.unlockedMilestoneIds);
  const milestones = visibleMilestones(unlocked);
  const reached = milestones.filter((m) => unlocked.includes(m.id)).length;

  return (
    <ScreenWrapper>
      <ScreenHeader
        title="Milestones"
        subtitle={`${reached} of ${milestones.length} reached`}
        onBack={() => navigation.goBack()}
      />
      {milestones.map((m) => {
        const done = unlocked.includes(m.id);
        return (
          <View
            key={m.id}
            accessible
            accessibilityLabel={`${m.title}. ${m.description}. ${done ? 'Reached' : 'Not reached yet'}`}
            style={[styles.row, { borderBottomColor: colors.border }]}
          >
            <Mark done={done}>{m.title}</Mark>
            <Text style={[styles.description, { color: colors.textSecondary }]}>{m.description}</Text>
          </View>
        );
      })}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  row: { borderBottomWidth: 1, paddingVertical: SPACE.md },
  description: { fontSize: TYPE.caption, lineHeight: 18, marginTop: 2 },
});
