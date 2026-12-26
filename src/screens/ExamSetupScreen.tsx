import React, { useState } from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS, SPACE, TOUCH, TYPE } from '../theme/tokens';
import { Button } from '../components/ui/Button';
import { Choices } from '../components/ui/Choices';
import { Field } from '../components/ui/Field';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { ScreenWrapper } from '../components/ui/ScreenWrapper';
import { Text } from '../components/ui/Text';
import { ToggleRow } from '../components/ui/ToggleRow';
import { WebDateInput } from '../components/ui/WebDateInput';
import { useExamStore } from '../stores/examStore';
import { ExamType } from '../types/exam';
import { requestNotificationPermission } from '../services/notificationService';
import { RootScreenProps } from '../navigation/types';
import { Alert } from '../utils/alert';
import { colorName } from '../utils/colorName';
import { dateKey } from '../utils/dates';

type Props = RootScreenProps<'ExamSetup'>;

const EXAM_COLORS = ['#6EE7B7', '#60A5FA', '#A78BFA', '#FCD34D', '#FB923C', '#F472B6'];

const TYPE_OPTIONS: { value: ExamType; label: string }[] = [
  { value: 'endterm', label: 'End term' },
  { value: 'midterm', label: 'Mid term' },
  { value: 'quiz', label: 'Quiz' },
  { value: 'custom', label: 'Other' },
];

const isWeb = Platform.OS === 'web';

function parseDate(value: string | undefined): Date | null {
  const date = new Date(value ?? '');
  return Number.isNaN(date.getTime()) ? null : date;
}

function getTomorrow(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(12, 0, 0, 0);
  return date;
}

export function ExamSetupScreen({ navigation, route }: Props) {
  const examId = route.params?.examId;
  // The key stops one exam's form from being saved over another.
  return <ExamForm key={examId ?? 'new'} examId={examId} navigation={navigation} />;
}

function ExamForm({ examId, navigation }: { examId?: string; navigation: Props['navigation'] }) {
  const { colors, isDark } = useTheme();
  const existing = useExamStore((s) => (examId ? s.exams.find((e) => e.id === examId) : undefined));
  const addExam = useExamStore((s) => s.addExam);
  const updateExam = useExamStore((s) => s.updateExam);
  const deleteExam = useExamStore((s) => s.deleteExam);

  const [tomorrow] = useState(getTomorrow);
  const [savedDate] = useState(() => parseDate(existing?.date));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [subject, setSubject] = useState(existing?.subject ?? '');
  const [examType, setExamType] = useState<ExamType>(existing?.type ?? 'endterm');
  const [examDate, setExamDate] = useState<Date | null>(existing ? savedDate : tomorrow);
  const [color, setColor] = useState(existing?.color ?? EXAM_COLORS[0]);
  const [reminders, setReminders] = useState(existing?.notificationsEnabled ?? true);
  const [showDatePicker, setShowDatePicker] = useState(Platform.OS === 'ios');
  const [saving, setSaving] = useState(false);
  const [triedToSave, setTriedToSave] = useState(false);

  // An exam that is today or already over can still be renamed, as long as its date stays put.
  const dateIsValid =
    examDate !== null &&
    (dateKey(examDate) >= dateKey(tomorrow) || (savedDate !== null && dateKey(examDate) === dateKey(savedDate)));
  const titleError = triedToSave && !title.trim() ? 'Give the exam a name' : undefined;
  const dateError = triedToSave && !dateIsValid ? 'Choose a date from tomorrow onwards' : undefined;

  const toggleReminders = async (on: boolean) => {
    setReminders(on);
    if (!on) return;
    const allowed = await requestNotificationPermission().catch(() => false);
    if (!allowed) {
      setReminders(false);
      Alert.alert('Notifications are off', 'Allow notifications for Nexara in your phone settings, then try again.');
    }
  };

  const save = async () => {
    setTriedToSave(true);
    if (!title.trim() || !examDate || !dateIsValid || saving) return;
    setSaving(true);
    try {
      // Reminders start switched on, so this may be the first time we need to ask.
      if (reminders && !isWeb) await requestNotificationPermission().catch(() => false);
      const exam = {
        title: title.trim(),
        subject: subject.trim(),
        type: examType,
        date: examDate.toISOString(),
        color,
        notificationsEnabled: reminders,
      };
      if (existing) await updateExam(existing.id, exam);
      else await addExam(exam);
      navigation.goBack();
    } catch {
      Alert.alert("Couldn't save the exam", 'Your changes are still here. Try saving again.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert('Delete this exam?', `${existing.title || 'This exam'} and its reminders will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete exam',
        style: 'destructive',
        onPress: () => {
          void deleteExam(existing.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <ScreenWrapper>
      <ScreenHeader title={existing ? 'Edit exam' : 'Add exam'} onBack={() => navigation.goBack()} />

      <Field
        label="Exam name"
        placeholder="Computer Networks final"
        value={title}
        onChangeText={setTitle}
        error={titleError}
      />
      <Field label="Subject (optional)" placeholder="Computer Science" value={subject} onChangeText={setSubject} />

      <Text style={[styles.label, { color: colors.text }]}>Exam date</Text>
      {isWeb ? (
        <WebDateInput
          label="Exam date"
          initialValue={examDate ? dateKey(examDate) : ''}
          min={dateKey(tomorrow)}
          invalid={!!dateError}
          onChange={(value) => setExamDate(value ? parseDate(`${value}T12:00:00`) : null)}
        />
      ) : (
        <>
          {Platform.OS === 'android' && (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}
              style={[
                styles.date,
                { backgroundColor: colors.surface, borderColor: dateError ? colors.error : colors.border },
              ]}
            >
              <Text style={[styles.dateText, { color: colors.text }]}>
                {examDate
                  ? examDate.toLocaleDateString('en-GB', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : 'Choose a date'}
              </Text>
              <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
          {showDatePicker && (
            <DateTimePicker
              value={examDate ?? tomorrow}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              themeVariant={isDark ? 'dark' : 'light'}
              minimumDate={tomorrow}
              onChange={(_, selected) => {
                if (Platform.OS === 'android') setShowDatePicker(false);
                if (selected) setExamDate(selected);
              }}
            />
          )}
        </>
      )}
      {dateError && <Text style={[styles.error, { color: colors.error }]}>{dateError}</Text>}

      <Text style={[styles.label, styles.spaced, { color: colors.text }]}>Type</Text>
      <Choices label="Type" options={TYPE_OPTIONS} value={examType} onChange={setExamType} />

      <Text style={[styles.label, styles.spaced, { color: colors.text }]}>Colour</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Colour" style={styles.swatches}>
        {EXAM_COLORS.map((option) => (
          <TouchableOpacity
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={colorName(option)}
            aria-checked={color === option}
            onPress={() => setColor(option)}
            activeOpacity={0.7}
            style={[styles.swatch, { borderColor: color === option ? colors.primary : 'transparent' }]}
          >
            <View style={[styles.swatchColor, { backgroundColor: option }]} />
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.spaced}>
        <ToggleRow
          label="Reminders"
          description={
            isWeb
              ? 'Exam reminders only arrive in the phone app.'
              : 'At 9 am, 30, 15, 7, 3 and 1 days before, and on the day.'
          }
          value={reminders && !isWeb}
          onValueChange={toggleReminders}
          disabled={isWeb}
        />
      </View>

      <Button
        title={existing ? 'Save changes' : 'Add exam'}
        onPress={save}
        loading={saving}
        style={styles.save}
      />
      {existing && (
        <Button title="Delete exam" variant="destructive" onPress={confirmDelete} style={styles.delete} />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: TYPE.body, fontWeight: '600', marginBottom: SPACE.sm },
  spaced: { marginTop: SPACE.gutter },
  date: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOUCH,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: RADIUS.control,
  },
  dateText: { flex: 1, fontSize: 16 },
  error: { fontSize: TYPE.caption, marginTop: SPACE.xs },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs, marginLeft: -SPACE.sm },
  swatch: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchColor: { width: 32, height: 32, borderRadius: 16 },
  save: { marginTop: SPACE.xl },
  delete: { marginTop: SPACE.md },
});
