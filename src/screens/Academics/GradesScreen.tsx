import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { HighlightText } from '../../components/ui/HighlightText';
import { IconButton } from '../../components/ui/IconButton';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { RootScreenProps } from '../../navigation/types';
import { useGradesStore } from '../../stores/gradesStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { GradeEntry } from '../../types';
import { Alert } from '../../utils/alert';

type Props = RootScreenProps<'Grades'>;

/** Decimal keypads in some regions type a comma. */
const parseNumber = (text: string) => (text.trim() ? Number(text.trim().replace(',', '.')) : NaN);

export function GradesScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const grades = useGradesStore((s) => s.grades);
  const deleteGrade = useGradesStore((s) => s.deleteGrade);
  const getOverallGpa = useGradesStore((s) => s.getOverallGpa);
  const targetGpa = useUserProfileStore((s) => s.goals.targetGpa);
  const [adding, setAdding] = useState(false);

  const cgpa = getOverallGpa();
  const goal = targetGpa.toFixed(1);
  const isEmpty = grades.length === 0;

  const confirmDelete = (grade: GradeEntry) =>
    Alert.alert('Delete this grade?', `${grade.assignment} will no longer count towards your average.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete grade', style: 'destructive', onPress: () => deleteGrade(grade.id) },
    ]);

  const form = <AddGradeForm onClose={() => setAdding(false)} />;

  return (
    <ScreenWrapper>
      <ScreenHeader title="Grades" onBack={() => navigation.goBack()} />

      {isEmpty ? (
        adding ? (
          form
        ) : (
          <EmptyState
            title="No grades yet"
            body={`Add your first score to see your average next to your goal of ${goal}.`}
            action={{ label: 'Add grade', onPress: () => setAdding(true) }}
          />
        )
      ) : (
        <>
          <HighlightText
            progress={targetGpa > 0 ? cgpa / targetGpa : 0}
            label={`Average ${cgpa.toFixed(2)} out of 10, goal ${goal}`}
            style={styles.cgpa}
            animated
          >
            {cgpa.toFixed(2)}
          </HighlightText>
          <Text style={[styles.caption, { color: colors.textSecondary }]}>
            {cgpa >= targetGpa
              ? `Average out of 10. You've reached your goal of ${goal}.`
              : `Average out of 10, ${(targetGpa - cgpa).toFixed(2)} below your goal of ${goal}`}
          </Text>
          <Section
            title="Scores"
            action={adding ? undefined : { label: 'Add grade', onPress: () => setAdding(true) }}
          >
            {adding && form}
            {[...grades].reverse().map((grade) => (
              <ListRow
                key={grade.id}
                title={grade.assignment}
                subtitle={`${grade.score} out of ${grade.maxScore}`}
                value={`${Math.round((grade.score / grade.maxScore) * 100)}%`}
                trailing={
                  <IconButton
                    icon="trash-outline"
                    label={`Delete grade: ${grade.assignment}`}
                    color={colors.textSecondary}
                    onPress={() => confirmDelete(grade)}
                  />
                }
              />
            ))}
          </Section>
        </>
      )}
    </ScreenWrapper>
  );
}

function AddGradeForm({ onClose }: { onClose: () => void }) {
  const addGrade = useGradesStore((s) => s.addGrade);
  const subjects = useUserProfileStore((s) => s.subjects);
  const [name, setName] = useState('');
  const [score, setScore] = useState('');
  const [maxScore, setMaxScore] = useState('100');
  const [showErrors, setShowErrors] = useState(false);

  const scoreValue = parseNumber(score);
  const maxValue = parseNumber(maxScore);
  const scoreOk = Number.isFinite(scoreValue) && scoreValue >= 0;
  const tooHigh = scoreOk && Number.isFinite(maxValue) && scoreValue > maxValue;
  const maxOk = Number.isFinite(maxValue) && maxValue > 0;

  const save = () => {
    if (!name.trim() || !scoreOk || !maxOk || tooHigh) {
      setShowErrors(true);
      return;
    }
    addGrade({
      assignment: name.trim(),
      score: scoreValue,
      maxScore: maxValue,
      subjectId: subjects[0]?.id ?? 'general',
      date: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <View style={styles.form}>
      <Field
        autoFocus
        label="Name"
        placeholder="Calculus midterm"
        value={name}
        onChangeText={setName}
        error={showErrors && !name.trim() ? 'Enter what this grade is for.' : undefined}
      />
      <View style={styles.row}>
        <View style={styles.half}>
          <Field
            label="Score"
            value={score}
            onChangeText={setScore}
            keyboardType="decimal-pad"
            error={
              showErrors && !scoreOk
                ? 'Enter a number, like 84.'
                : showErrors && tooHigh
                  ? "This can't be more than the total."
                  : undefined
            }
          />
        </View>
        <View style={styles.half}>
          <Field
            label="Out of"
            value={maxScore}
            onChangeText={setMaxScore}
            keyboardType="decimal-pad"
            error={showErrors && !maxOk ? 'Enter a number above 0.' : undefined}
          />
        </View>
      </View>
      <Button title="Save grade" onPress={save} />
      <Button title="Cancel" variant="ghost" onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  cgpa: { fontSize: TYPE.display, lineHeight: 62 },
  caption: { fontSize: TYPE.body, lineHeight: 22, marginTop: SPACE.sm },
  form: { paddingTop: SPACE.sm },
  row: { flexDirection: 'row', gap: SPACE.md },
  half: { flex: 1 },
});
