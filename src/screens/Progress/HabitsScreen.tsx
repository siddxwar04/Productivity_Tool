import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { Field } from '../../components/ui/Field';
import { IconButton } from '../../components/ui/IconButton';
import { Mark } from '../../components/ui/Mark';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { SUBJECT_COLORS } from '../../constants/milestones';
import { ProgressStackParamList } from '../../navigation/types';
import { useHabitsStore } from '../../stores/habitsStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Habit } from '../../types';
import { Alert } from '../../utils/alert';

type Props = NativeStackScreenProps<ProgressStackParamList, 'Habits'>;

const IDEAS = ['Read', 'Exercise', 'Review notes', 'Sleep by 11'];
const TIMES = [1, 2, 3, 4].map((n) => ({ value: n, label: n === 1 ? 'Once' : `${n} times` }));

export function HabitsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const habits = useHabitsStore((s) => s.habits);
  const toggleHabit = useHabitsStore((s) => s.toggleHabitProgress);
  const addHabit = useHabitsStore((s) => s.addHabit);
  const deleteHabit = useHabitsStore((s) => s.deleteHabit);
  const [name, setName] = useState('');
  const [times, setTimes] = useState(1);

  const ideas = IDEAS.filter((idea) => !habits.some((h) => h.name === idea));

  const create = () => {
    if (!name.trim()) return;
    addHabit({
      name: name.trim(),
      targetPerDay: times,
      color: SUBJECT_COLORS[habits.length % SUBJECT_COLORS.length],
    });
    setName('');
    setTimes(1);
  };

  const tick = (id: string) => {
    void Haptics.selectionAsync();
    toggleHabit(id);
  };

  const confirmDelete = (habit: Habit) =>
    Alert.alert(`Delete "${habit.name}"?`, 'Its streak is deleted too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete habit', style: 'destructive', onPress: () => deleteHabit(habit.id) },
    ]);

  return (
    <ScreenWrapper>
      <ScreenHeader
        title="Habits"
        subtitle="Tap a habit when you've done it."
        onBack={() => navigation.goBack()}
      />

      {habits.map((h) => {
        const done = h.completedToday >= h.targetPerDay;
        const details = [
          h.targetPerDay > 1 && `${h.completedToday} of ${h.targetPerDay} today`,
          h.streak > 0 && `${h.streak} ${h.streak === 1 ? 'day' : 'days'} in a row`,
        ].filter(Boolean);
        return (
          <View key={h.id} style={[styles.row, { borderBottomColor: colors.border }]}>
            <TouchableOpacity
              accessibilityRole="checkbox"
              aria-checked={done}
              accessibilityLabel={[h.name, ...details].join(', ')}
              onPress={() => tick(h.id)}
              activeOpacity={0.6}
              style={styles.habit}
            >
              <Mark done={done} style={styles.name}>{h.name}</Mark>
              {details.length > 0 && (
                <Text style={[styles.details, { color: colors.textSecondary }]}>{details.join(', ')}</Text>
              )}
            </TouchableOpacity>
            <IconButton
              icon="trash-outline"
              label={`Delete ${h.name}`}
              color={colors.textMuted}
              onPress={() => confirmDelete(h)}
            />
          </View>
        );
      })}

      <Section title="Add a habit">
        <Field label="Habit name" hideLabel placeholder="For example, Read" value={name} onChangeText={setName} maxLength={40} onSubmitEditing={create} returnKeyType="done" />
        {!name && ideas.length > 0 ? (
          <Choices
            label="Ideas"
            options={ideas.map((idea) => ({ value: idea, label: idea }))}
            value={undefined}
            onChange={setName}
          />
        ) : (
          <>
            <Choices label="Times a day" options={TIMES} value={times} onChange={setTimes} fill />
            <Button title="Add habit" onPress={create} disabled={!name.trim()} style={styles.add} />
          </>
        )}
      </Section>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  habit: { flex: 1, minHeight: 60, justifyContent: 'center', paddingVertical: SPACE.sm },
  name: { fontSize: TYPE.lead },
  details: { fontSize: TYPE.caption, marginTop: 2 },
  add: { marginTop: SPACE.lg },
});
