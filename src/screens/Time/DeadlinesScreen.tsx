import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Text } from '../../components/ui/Text';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconButton } from '../../components/ui/IconButton';
import { Mark } from '../../components/ui/Mark';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { RootScreenProps } from '../../navigation/types';
import { useDeadlinesStore } from '../../stores/deadlinesStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { Deadline, Subject } from '../../types';
import { Alert } from '../../utils/alert';
import { formatDue } from '../../utils/helpers';

type Props = RootScreenProps<'Deadlines'>;

type Filter = 'todo' | 'done';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'done', label: 'Done' },
];

const dueTime = (d: Deadline) => new Date(d.dueAt).getTime();

function groupByDue(deadlines: Deadline[]): { title: string; items: Deadline[] }[] {
  const now = Date.now();
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 7);
  weekEnd.setHours(23, 59, 59, 999);
  const soon = weekEnd.getTime();
  return [
    { title: 'Late', items: deadlines.filter((d) => dueTime(d) < now) },
    { title: 'Next 7 days', items: deadlines.filter((d) => dueTime(d) >= now && dueTime(d) <= soon) },
    { title: 'Later', items: deadlines.filter((d) => dueTime(d) > soon) },
  ].filter((group) => group.items.length > 0);
}

function dueLabel(deadline: Deadline): string {
  const due = formatDue(deadline.dueAt);
  if (due !== 'Late') return due;
  const date = new Date(deadline.dueAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return deadline.completed ? `Due ${date}` : `Was due ${date}`;
}

/** Not a ListRow, because the title has to be a Mark and the row holds two controls. */
function DeadlineRow({
  deadline,
  subject,
  onToggle,
  onEdit,
  onDelete,
}: {
  deadline: Deadline;
  subject?: Subject;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { colors } = useTheme();
  const { title, completed, priority, notes } = deadline;
  const details = [dueLabel(deadline), subject?.name, priority !== 'medium' && `${priority} priority`]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <TouchableOpacity
        accessibilityRole="checkbox"
        aria-checked={completed}
        accessibilityLabel={`${title}, ${details}`}
        onPress={onToggle}
        activeOpacity={0.6}
        style={styles.check}
      >
        <Ionicons
          name={completed ? 'checkmark-circle' : 'ellipse-outline'}
          size={24}
          color={completed ? colors.text : colors.textMuted}
        />
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Edit ${title}`}
        onPress={onEdit}
        activeOpacity={0.6}
        style={styles.main}
      >
        <View style={styles.text}>
          {completed ? (
            <Mark done>{title}</Mark>
          ) : (
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          )}
          <View style={styles.details}>
            {subject && <View style={[styles.dot, { backgroundColor: subject.color }]} />}
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>{details}</Text>
          </View>
          {notes ? (
            <Text style={[styles.detailText, { color: colors.textMuted }]} numberOfLines={2}>
              {notes}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
      <View style={styles.delete}>
        <IconButton icon="trash-outline" label={`Delete ${title}`} color={colors.textMuted} onPress={onDelete} />
      </View>
    </View>
  );
}

export function DeadlinesScreen({ navigation }: Props) {
  const deadlines = useDeadlinesStore((s) => s.deadlines);
  const toggleComplete = useDeadlinesStore((s) => s.toggleComplete);
  const deleteDeadline = useDeadlinesStore((s) => s.deleteDeadline);
  const subjects = useUserProfileStore((s) => s.subjects);
  const [filter, setFilter] = useState<Filter>('todo');
  // Stay in the list, highlighted, until you leave it, so a wrong tap is easy to undo.
  const [justDone, setJustDone] = useState<string[]>([]);

  const todo = deadlines
    .filter((d) => !d.completed || justDone.includes(d.id))
    .sort((a, b) => dueTime(a) - dueTime(b));
  const done = deadlines.filter((d) => d.completed).sort((a, b) => dueTime(b) - dueTime(a));

  const changeFilter = (next: Filter) => {
    setFilter(next);
    setJustDone([]);
  };

  const toggle = (deadline: Deadline) => {
    if (!deadline.completed) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (filter === 'todo') setJustDone((ids) => [...ids, deadline.id]);
    }
    toggleComplete(deadline.id);
  };

  const confirmDelete = (deadline: Deadline) =>
    Alert.alert('Delete this deadline?', `${deadline.title} will be removed for good.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDeadline(deadline.id) },
    ]);

  const renderRow = (d: Deadline) => (
    <DeadlineRow
      key={d.id}
      deadline={d}
      subject={subjects.find((s) => s.id === d.subjectId)}
      onToggle={() => toggle(d)}
      onEdit={() => navigation.navigate('AddTask', { deadlineId: d.id })}
      onDelete={() => confirmDelete(d)}
    />
  );

  const addDeadline = () => {
    // The new deadline shows up under To do.
    changeFilter('todo');
    navigation.navigate('AddTask');
  };

  return (
    <ScreenWrapper>
      <ScreenHeader title="Deadlines" onBack={() => navigation.goBack()} />
      <Button title="Add deadline" onPress={addDeadline} style={styles.add} />
      <Choices label="Show" options={FILTERS} value={filter} onChange={changeFilter} fill />

      {filter === 'todo' &&
        (todo.length > 0 ? (
          groupByDue(todo).map((group) => (
            <Section key={group.title} title={group.title}>
              {group.items.map(renderRow)}
            </Section>
          ))
        ) : (
          <View style={styles.list}>
            <EmptyState
              title="Nothing due"
              body="Add what you have to hand in and when. The soonest one always comes first."
            />
          </View>
        ))}

      {filter === 'done' && (
        <View style={styles.list}>
          {done.length > 0 ? (
            done.map(renderRow)
          ) : (
            <EmptyState title="Nothing done yet" body="Tap the circle next to a deadline when you finish it." />
          )}
        </View>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  add: { marginBottom: SPACE.lg },
  list: { marginTop: SPACE.lg },
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  // Lines the icon up with the right edge, not its padding.
  delete: { marginRight: -13 },
  check: { width: 44, minHeight: 60, justifyContent: 'center' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.md },
  text: { flex: 1 },
  title: { fontSize: TYPE.body, lineHeight: 24, fontWeight: '600' },
  details: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  detailText: { fontSize: TYPE.caption, lineHeight: 18, flexShrink: 1 },
});
