import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Field } from '../../components/ui/Field';
import { IconButton } from '../../components/ui/IconButton';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { SUBJECT_COLORS } from '../../constants/milestones';
import { ProfileStackParamList } from '../../navigation/types';
import { triggerReward } from '../../services/rewardsService';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { generateId } from '../../utils/helpers';

type Props = NativeStackScreenProps<ProfileStackParamList, 'Details'>;

const MAX_SUBJECTS = 8;

/** Every change is saved as it is typed, so there is no save button to forget. */
export function DetailsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const profile = useUserProfileStore();
  const [target, setTarget] = useState(String(profile.goals.targetGpa));
  const targetValue = Number(target.replace(',', '.'));
  const targetValid = target.trim() !== '' && targetValue > 0 && targetValue <= 10;

  // Drop subjects that were added but never named.
  useEffect(
    () => () => {
      const { subjects, setSubjects } = useUserProfileStore.getState();
      if (subjects.some((s) => !s.name.trim())) setSubjects(subjects.filter((s) => s.name.trim()));
    },
    [],
  );

  const changeTarget = (text: string) => {
    setTarget(text);
    const value = Number(text.replace(',', '.'));
    if (text.trim() !== '' && value > 0 && value <= 10) {
      profile.setGoals({ ...profile.goals, targetGpa: value });
      triggerReward('gpa_goal_set');
    }
  };

  return (
    <ScreenWrapper>
      <ScreenHeader
        title="Your details"
        subtitle="Changes save as you type."
        onBack={() => navigation.goBack()}
      />
      <Field label="Name" value={profile.displayName} onChangeText={profile.setDisplayName} autoCapitalize="words" autoComplete="name" />
      <Field label="School or university" value={profile.university} onChangeText={profile.setUniversity} />
      <Field label="Course" value={profile.course} onChangeText={profile.setCourse} />
      <Field
        label="Target CGPA, out of 10"
        value={target}
        onChangeText={changeTarget}
        keyboardType="decimal-pad"
        error={targetValid ? undefined : 'Enter a number from 0.1 to 10.'}
      />

      <Section
        title="Subjects"
        action={
          profile.subjects.length < MAX_SUBJECTS
            ? {
                label: 'Add',
                onPress: () =>
                  profile.addSubject({
                    id: generateId(),
                    name: '',
                    color: SUBJECT_COLORS[profile.subjects.length % SUBJECT_COLORS.length],
                  }),
              }
            : undefined
        }
      >
        {profile.subjects.map((subject, index) => (
          <View key={subject.id} style={styles.subject}>
            <View style={[styles.dot, { backgroundColor: subject.color }]} />
            <View style={styles.name}>
              <Field
                label={`Subject ${index + 1}`}
                hideLabel
                placeholder="Subject name"
                value={subject.name}
                onChangeText={(name) =>
                  profile.setSubjects(profile.subjects.map((s) => (s.id === subject.id ? { ...s, name } : s)))
                }
              />
            </View>
            <IconButton
              icon="close"
              label={`Remove ${subject.name || `subject ${index + 1}`}`}
              color={colors.textMuted}
              onPress={() => profile.removeSubject(subject.id)}
            />
          </View>
        ))}
      </Section>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  subject: { flexDirection: 'row', alignItems: 'flex-start' },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 20, marginRight: 12 },
  name: { flex: 1 },
});
