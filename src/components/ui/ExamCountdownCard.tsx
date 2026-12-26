import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Exam, EXAM_TYPE_LABELS, getDaysLeft } from '../../types/exam';
import { dateKey } from '../../utils/dates';
import { HEADING, SECTION_HEADING } from '../../utils/typography';
import { IconButton } from './IconButton';
import { ListRow } from './ListRow';
import { Text } from './Text';

interface ExamCountdownCardProps {
  exam: Exam;
  otherExams?: Exam[];
  onPress: () => void;
  onEdit: () => void;
  onOtherExamPress?: (exam: Exam) => void;
}

// Saved exams can lack any field, so nothing below trusts the type.

function hasDate(exam: Exam): boolean {
  return !Number.isNaN(new Date(exam.date).getTime());
}

function isPast(exam: Exam): boolean {
  return hasDate(exam) && dateKey(new Date(exam.date)) < dateKey();
}

function countdown(exam: Exam): { main: string; unit?: string } {
  if (!hasDate(exam)) return { main: 'No date' };
  if (isPast(exam)) return { main: 'Past' };
  const days = getDaysLeft(exam.date);
  if (days === 0) return { main: 'Today' };
  if (days === 1) return { main: 'Tomorrow' };
  return { main: String(days), unit: 'days' };
}

function formatExamDate(exam: Exam): string {
  if (!hasDate(exam)) return '';
  return new Date(exam.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function details(exam: Exam): string {
  return [EXAM_TYPE_LABELS[exam.type], exam.subject?.trim(), formatExamDate(exam)].filter(Boolean).join(', ');
}

function ExamDot({ exam }: { exam: Exam }) {
  const { colors } = useTheme();
  return <View style={[styles.dot, { backgroundColor: exam.color || colors.border }]} />;
}

export function ExamCountdownCard({
  exam,
  otherExams = [],
  onPress,
  onEdit,
  onOtherExamPress,
}: ExamCountdownCardProps) {
  const { colors } = useTheme();
  const { main, unit } = countdown(exam);
  const title = exam.title || 'Untitled exam';
  const others = [...otherExams].sort((a, b) => Number(isPast(a)) - Number(isPast(b)));

  return (
    <View>
      <View style={[styles.next, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={[title, unit ? `${main} days left` : main, details(exam)].filter(Boolean).join(', ')}
          onPress={onPress}
          activeOpacity={0.6}
          style={styles.body}
        >
          <View style={styles.countdown}>
            <Text style={[styles.number, { color: colors.text }]}>{main}</Text>
            {unit && <Text style={[styles.unit, { color: colors.textSecondary }]}>{unit} left</Text>}
          </View>
          <View style={styles.titleRow}>
            <ExamDot exam={exam} />
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {title}
            </Text>
          </View>
          <Text style={[styles.details, { color: colors.textSecondary }]}>{details(exam)}</Text>
        </TouchableOpacity>
        <IconButton icon="create-outline" label={`Edit ${title}`} onPress={onEdit} />
      </View>

      {others.map((other) => {
        const left = countdown(other);
        return (
          <ListRow
            key={other.id}
            leading={<ExamDot exam={other} />}
            title={other.title || 'Untitled exam'}
            subtitle={details(other)}
            value={left.unit ? `${left.main} ${left.unit}` : left.main}
            onPress={onOtherExamPress && (() => onOtherExamPress(other))}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  next: { flexDirection: 'row', alignItems: 'flex-start', paddingBottom: SPACE.lg, borderBottomWidth: 1 },
  body: { flex: 1 },
  countdown: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: SPACE.sm },
  number: { fontSize: TYPE.display, lineHeight: 60, letterSpacing: -1.2, ...HEADING },
  unit: { fontSize: TYPE.lead },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginTop: SPACE.xs },
  title: { flexShrink: 1, fontSize: TYPE.lead, lineHeight: 23, ...SECTION_HEADING },
  details: { fontSize: TYPE.caption, lineHeight: 18, marginTop: SPACE.xs },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
