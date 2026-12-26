import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../../components/ui/Text';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { Field } from '../../components/ui/Field';
import { IconButton } from '../../components/ui/IconButton';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { useDialogLabel } from '../../hooks/useDialogLabel';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { RootScreenProps } from '../../navigation/types';
import { useDeadlinesStore } from '../../stores/deadlinesStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/tokens';
import { Deadline } from '../../types';
import { SECTION_HEADING } from '../../utils/typography';

type Props = RootScreenProps<'AddTask'>;

type Priority = Deadline['priority'];
type QuickDate = 'today' | 'tomorrow' | 'nextWeek' | 'pick';

const QUICK_DATES: { value: QuickDate; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'nextWeek', label: 'Next week' },
  { value: 'pick', label: 'Pick a date' },
];

const QUICK_DAYS = { today: 0, tomorrow: 1, nextWeek: 7 };

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysFromToday(date: Date): number {
  return Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);
}

function longDate(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

function quickDateFor(days: number | null): QuickDate | undefined {
  if (days === null) return undefined;
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return days === 7 ? 'nextWeek' : 'pick';
}

interface CalendarModalProps {
  selected: Date | null;
  onClose: () => void;
  onSelect: (date: Date) => void;
}

function CalendarModal({ selected, onClose, onSelect }: CalendarModalProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const dialogRef = useDialogLabel('Pick a date');
  const [viewDate, setViewDate] = useState(() => selected ?? new Date());

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const blanks = new Date(year, month, 1).getDay();
  const dates = Array.from(
    { length: new Date(year, month + 1, 0).getDate() },
    (_, i) => new Date(year, month, i + 1),
  );
  const onFirstMonth = daysFromToday(new Date(year, month, 1)) <= 0;

  const goMonth = (delta: number) => setViewDate(new Date(year, month + delta, 1));

  return (
    <Modal visible transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <View ref={dialogRef} style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        {/* Tapping outside closes it. Screen readers use the Cancel button. */}
        <Pressable accessible={false} focusable={false} onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={[styles.calendar, { backgroundColor: colors.background }]}>
          <View style={styles.calendarHead}>
            <IconButton icon="chevron-back" label="Previous month" disabled={onFirstMonth} onPress={() => goMonth(-1)} />
            <Text style={[styles.month, { color: colors.text }]} accessibilityRole="header" aria-live="polite">
              {viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </Text>
            <IconButton icon="chevron-forward" label="Next month" onPress={() => goMonth(1)} />
          </View>

          <View style={styles.grid}>
            {WEEKDAYS.map((day) => (
              <Text key={day} style={[styles.weekday, { color: colors.textSecondary }]}>
                {day}
              </Text>
            ))}
            {blanks > 0 && <View style={{ width: `${(blanks * 100) / 7}%` }} />}
            {dates.map((date) => {
              const days = daysFromToday(date);
              const isSelected = selected !== null && daysFromToday(selected) === days;
              return (
                <TouchableOpacity
                  key={date.getDate()}
                  accessibilityRole="button"
                  accessibilityLabel={days === 0 ? `Today, ${longDate(date)}` : longDate(date)}
                  aria-selected={isSelected}
                  disabled={days < 0}
                  onPress={() => {
                    onSelect(date);
                    onClose();
                  }}
                  style={styles.day}
                >
                  <View
                    style={[
                      styles.dayInner,
                      days === 0 && { borderColor: colors.primary },
                      isSelected && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        { color: isSelected ? colors.onPrimary : colors.text },
                        days < 0 && styles.past,
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <Button title="Cancel" variant="ghost" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

export function AddTaskScreen({ navigation, route }: Props) {
  const deadlineId = route.params?.deadlineId;
  return <DeadlineForm key={deadlineId ?? 'new'} deadlineId={deadlineId} navigation={navigation} />;
}

function DeadlineForm({ deadlineId, navigation }: { deadlineId?: string; navigation: Props['navigation'] }) {
  const { colors } = useTheme();
  const addDeadline = useDeadlinesStore((s) => s.addDeadline);
  const updateDeadline = useDeadlinesStore((s) => s.updateDeadline);
  const [existing] = useState(() => useDeadlinesStore.getState().deadlines.find((d) => d.id === deadlineId));
  const subjects = useUserProfileStore((s) => s.subjects).filter((s) => s.name.trim());

  const [title, setTitle] = useState(existing?.title ?? '');
  const [dueDate, setDueDate] = useState<Date | null>(existing ? new Date(existing.dueAt) : null);
  const [subjectId, setSubjectId] = useState(existing?.subjectId ?? '');
  const [chosenPriority, setChosenPriority] = useState<Priority | null>(existing?.priority ?? null);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [tried, setTried] = useState(false);

  const daysLeft = dueDate && daysFromToday(dueDate);
  const urgent = daysLeft !== null && daysLeft <= 1;
  const priority = chosenPriority ?? (urgent ? 'high' : 'medium');

  const chooseDate = (choice: QuickDate) => {
    if (choice === 'pick') {
      setCalendarOpen(true);
      return;
    }
    const date = startOfDay(new Date());
    date.setDate(date.getDate() + QUICK_DAYS[choice]);
    setDueDate(date);
  };

  const save = () => {
    setTried(true);
    if (!title.trim() || !dueDate) return;
    // Due at the end of the day, so something due today isn't late already.
    const dueAt = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate(), 23, 59);
    const deadline = {
      title: title.trim(),
      subjectId: subjectId || undefined,
      // Keeps an exact time from an older version unless the day changed.
      dueAt: existing && daysFromToday(new Date(existing.dueAt)) === daysLeft ? existing.dueAt : dueAt.toISOString(),
      priority,
      notes: notes.trim() || undefined,
    };
    if (existing) updateDeadline(existing.id, deadline);
    else addDeadline({ ...deadline, completed: false });
    navigation.popTo('Deadlines');
  };

  const label = (text: string) => <Text style={[styles.label, { color: colors.text }]}>{text}</Text>;

  return (
    <ScreenWrapper>
      <ScreenHeader title={existing ? 'Edit deadline' : 'Add deadline'} onBack={() => navigation.goBack()} />

      <Field
        label="What is due?"
        value={title}
        onChangeText={setTitle}
        placeholder="For example, History essay"
        autoFocus={!existing}
        returnKeyType="done"
        onSubmitEditing={() => dueDate && save()}
        error={tried && !title.trim() ? 'Enter what is due.' : undefined}
      />

      {label('When?')}
      <View style={styles.group}>
        <Choices label="When?" options={QUICK_DATES} value={quickDateFor(daysLeft)} onChange={chooseDate} />
        {dueDate ? (
          <Text style={[styles.hint, { color: colors.textSecondary }]}>{`Due ${longDate(dueDate)}`}</Text>
        ) : (
          tried && <Text style={[styles.hint, { color: colors.error }]}>Choose the day it is due.</Text>
        )}
      </View>

      {subjects.length > 0 && (
        <>
          {label('Subject (optional)')}
          <View style={styles.group}>
            <Choices
              label="Subject"
              options={[{ value: '', label: 'None' }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]}
              value={subjectId}
              onChange={setSubjectId}
            />
          </View>
        </>
      )}

      {label('Priority')}
      <View style={styles.group}>
        <Choices label="Priority" options={PRIORITIES} value={priority} onChange={setChosenPriority} />
        {urgent && chosenPriority === null && (
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Set to high because it is due so soon. You can change it.
          </Text>
        )}
      </View>

      <Field
        label="Notes (optional)"
        value={notes}
        onChangeText={setNotes}
        placeholder="Page count, where to hand it in"
        multiline
      />

      <Button title={existing ? 'Save changes' : 'Add deadline'} onPress={save} />

      {calendarOpen && (
        <CalendarModal selected={dueDate} onClose={() => setCalendarOpen(false)} onSelect={setDueDate} />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: TYPE.body, fontWeight: '600', marginBottom: SPACE.sm },
  group: { marginBottom: SPACE.lg },
  hint: { fontSize: TYPE.caption, lineHeight: 18, marginTop: SPACE.sm },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACE.gutter },
  calendar: { width: '100%', maxWidth: 372, borderRadius: RADIUS.card, padding: SPACE.md },
  calendarHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { fontSize: TYPE.lead, ...SECTION_HEADING },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginVertical: SPACE.sm },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', fontSize: TYPE.caption, lineHeight: 28 },
  day: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  dayInner: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.control,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: TYPE.body },
  past: { opacity: 0.4 },
});
