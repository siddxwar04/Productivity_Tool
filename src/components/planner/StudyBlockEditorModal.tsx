import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Text } from '../ui/Text';
import { Button } from '../ui/Button';
import { Choices } from '../ui/Choices';
import { Field } from '../ui/Field';
import { IconButton } from '../ui/IconButton';
import { useDialogLabel } from '../../hooks/useDialogLabel';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colorName } from '../../utils/colorName';
import { SECTION_HEADING } from '../../utils/typography';
import { PlannerBlock } from '../../types';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/tokens';
import { SUBJECT_COLORS } from '../../constants/milestones';
import { PlannerBlockInput, PlannerPriority } from '../../types/planner';
import { blockStartMinutes, findConflicts, getSubjectLabel, isBlockDone, minutesToTime } from '../../services/planner/plannerUtils';
import { DayPicker } from './DayPicker';
import { blockTimeRange, clockLabel, parseClock } from './plannerTime';

interface StudyBlockEditorModalProps {
  visible: boolean;
  initial: PlannerBlock | null;
  defaultDay: number;
  blocks: PlannerBlock[];
  onClose: () => void;
  onSave: (input: PlannerBlockInput) => boolean;
  onDelete: () => void;
  onDuplicate: () => void;
  onToggleComplete: () => void;
}

const PRIORITIES: { value: PlannerPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export function StudyBlockEditorModal({
  visible,
  initial,
  defaultDay,
  blocks,
  onClose,
  onSave,
  onDelete,
  onDuplicate,
  onToggleComplete,
}: StudyBlockEditorModalProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const dialogRef = useDialogLabel(initial ? 'Edit study block' : 'Add study block', visible);
  const saved = useUserProfileStore((s) => s.subjects).filter((s) => s.name.trim());
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(defaultDay);
  const [startText, setStartText] = useState('');
  const [lengthText, setLengthText] = useState('');
  const [priority, setPriority] = useState<PlannerPriority>('medium');
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setSubject(initial ? getSubjectLabel(initial) : '');
    setDescription(initial?.description ?? '');
    setDayOfWeek(initial?.dayOfWeek ?? defaultDay);
    setStartText(clockLabel(initial ? blockStartMinutes(initial) : 9 * 60));
    setLengthText(String(initial?.durationMinutes ?? 60));
    setPriority(initial?.priority ?? 'medium');
    setColor(initial?.color ?? SUBJECT_COLORS[0]);
    setTried(false);
  }, [visible, initial, defaultDay]);

  const start = parseClock(startText);
  const length = Number(lengthText);
  const lengthOk = Number.isInteger(length) && length > 0 && length <= 24 * 60;
  const time =
    start !== null && lengthOk
      ? { startHour: minutesToTime(start).hour, startMinute: minutesToTime(start).minute, durationMinutes: length }
      : null;
  const conflict = time ? findConflicts(blocks, { id: initial?.id ?? '', dayOfWeek, ...time })[0] : undefined;

  const handleSave = () => {
    setTried(true);
    const name = subject.trim();
    if (!name || !time || conflict) return;
    const added = onSave({
      title: name,
      subject: name,
      description: description.trim(),
      dayOfWeek,
      ...time,
      color,
      priority,
    });
    if (!added) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onClose();
  };

  const label = (text: string) => <Text style={[styles.label, { color: colors.text }]}>{text}</Text>;

  return (
    <Modal visible={visible} animationType={reducedMotion ? 'none' : 'slide'} transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
      >
        <View ref={dialogRef} style={[styles.sheet, { backgroundColor: colors.background }]}>
          <View style={styles.head}>
            <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
              {initial ? 'Edit study block' : 'Add study block'}
            </Text>
            <IconButton icon="close" label="Close without saving" onPress={onClose} />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.form}>
            <Field
              label="Subject"
              value={subject}
              onChangeText={setSubject}
              placeholder="For example, Calculus"
              error={tried && !subject.trim() ? 'Enter a subject for this block.' : undefined}
            />

            {saved.length > 0 && (
              <View style={styles.group}>
                <Choices
                  label="Your subjects"
                  options={saved.map((s) => ({ value: s.name, label: s.name }))}
                  value={subject}
                  onChange={(name) => {
                    setSubject(name);
                    setColor(saved.find((s) => s.name === name)?.color ?? color);
                  }}
                />
              </View>
            )}

            {label('Day')}
            <View style={styles.group}>
              <DayPicker value={dayOfWeek} onChange={setDayOfWeek} />
            </View>

            <View style={styles.times}>
              <View style={styles.half}>
                <Field
                  label="Starts at"
                  value={startText}
                  onChangeText={setStartText}
                  onBlur={() => start !== null && setStartText(clockLabel(start))}
                  autoCorrect={false}
                  error={start === null ? 'Enter a time like 2:30 PM.' : undefined}
                />
              </View>
              <View style={styles.half}>
                <Field
                  label="Length in minutes"
                  value={lengthText}
                  onChangeText={setLengthText}
                  keyboardType="number-pad"
                  error={lengthOk ? undefined : 'Enter a number like 60.'}
                />
              </View>
            </View>
            {time && (
              <Text
                aria-live="polite"
                style={[styles.range, { color: conflict ? colors.error : colors.textSecondary }]}
              >
                {conflict
                  ? `Overlaps ${getSubjectLabel(conflict)}, ${blockTimeRange(conflict)}. Change the day, start or length.`
                  : blockTimeRange(time)}
              </Text>
            )}

            {label('Priority')}
            <View style={styles.group}>
              <Choices label="Priority" options={PRIORITIES} value={priority} onChange={setPriority} />
            </View>

            {label('Colour')}
            <View accessibilityRole="radiogroup" accessibilityLabel="Colour" style={styles.colors}>
              {SUBJECT_COLORS.map((item) => (
                <TouchableOpacity
                  accessibilityRole="radio"
                  accessibilityLabel={colorName(item)}
                  aria-checked={color === item}
                  key={item}
                  onPress={() => setColor(item)}
                  style={[styles.swatch, { borderColor: color === item ? colors.primary : 'transparent' }]}
                >
                  <View style={[styles.swatchDot, { backgroundColor: item }]} />
                </TouchableOpacity>
              ))}
            </View>

            <Field
              label="Notes (optional)"
              value={description}
              onChangeText={setDescription}
              placeholder="What will you cover?"
              multiline
            />
          </ScrollView>

          <Button title={initial ? 'Save changes' : 'Add study block'} onPress={handleSave} />
          {initial && (
            <View style={styles.actions}>
              <Button
                title={isBlockDone(initial) ? 'Mark not done' : 'Mark done'}
                variant="secondary"
                onPress={onToggleComplete}
                style={styles.action}
              />
              <Button title="Duplicate" variant="secondary" onPress={onDuplicate} style={styles.action} />
              <Button title="Delete" variant="ghost" onPress={onDelete} style={styles.action} />
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    maxHeight: '92%',
    borderTopLeftRadius: RADIUS.card,
    borderTopRightRadius: RADIUS.card,
    padding: SPACE.gutter,
    paddingTop: SPACE.md,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -13 },
  title: { fontSize: TYPE.title, ...SECTION_HEADING },
  form: { flexShrink: 1, marginTop: SPACE.sm, marginBottom: SPACE.md },
  label: { fontSize: TYPE.body, fontWeight: '600', marginBottom: SPACE.sm },
  group: { marginBottom: SPACE.lg },
  times: { flexDirection: 'row', gap: SPACE.md },
  half: { flex: 1 },
  range: { fontSize: TYPE.caption, lineHeight: 18, marginTop: -SPACE.sm, marginBottom: SPACE.lg },
  colors: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: SPACE.lg },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  swatchDot: { width: 28, height: 28, borderRadius: 14 },
  actions: { flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.sm },
  action: { flex: 1, paddingHorizontal: SPACE.xs },
});
