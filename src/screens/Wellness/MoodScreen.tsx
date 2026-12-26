import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ProgressStackParamList, RootStackParamList } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/tokens';
import { MoodFace } from '../../components/mood/MoodFace';
import { MoodTrendChart } from '../../components/mood/MoodTrendChart';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { useMoodStore } from '../../stores/moodStore';
import { formatMoodRelativeDate, MOOD_LABELS, MoodLevel } from '../../utils/moodHelpers';

type Props =
  | NativeStackScreenProps<ProgressStackParamList, 'Mood'>
  | NativeStackScreenProps<RootStackParamList, 'LogMood'>;

const NOTE_MAX = 200;
const MOOD_LEVELS: MoodLevel[] = [1, 2, 3, 4, 5];

function MoodChoices({ value, onChange }: { value: MoodLevel | undefined; onChange: (mood: MoodLevel) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="How are you feeling?" style={styles.choices}>
      {MOOD_LEVELS.map((mood) => {
        const selected = mood === value;
        const ink = selected ? colors.onPrimary : colors.text;
        return (
          <TouchableOpacity
            key={mood}
            accessibilityRole="radio"
            accessibilityLabel={MOOD_LABELS[mood]}
            aria-checked={selected}
            activeOpacity={0.7}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(mood);
            }}
            style={[
              styles.choice,
              { borderColor: selected ? colors.primary : colors.border },
              selected && { backgroundColor: colors.primary },
            ]}
          >
            <MoodFace mood={mood} color={ink} size={28} />
            <Text style={[styles.choiceText, { color: ink }]} numberOfLines={1}>
              {MOOD_LABELS[mood]}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** Opens both inside the Progress tab and as a sheet over any tab, so it only ever goes back. */
export function LogMoodScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const entries = useMoodStore((s) => s.entries);
  const logMood = useMoodStore((s) => s.logMood);
  const getLast7Days = useMoodStore((s) => s.getLast7Days);

  // Saving replaces today's check-in, so start from what it already says.
  const [today] = useState(() => useMoodStore.getState().getTodayMood());
  const [mood, setMood] = useState<MoodLevel | undefined>(today?.mood);
  const [note, setNote] = useState(today?.note ?? '');

  const recent = useMemo(() => [...entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8), [entries]);
  const week = useMemo(() => getLast7Days(), [entries, getLast7Days]);
  const noteLeft = NOTE_MAX - note.length;

  const save = () => {
    if (!mood) return;
    logMood(mood, note.trim() || undefined);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenWrapper>
        <ScreenHeader
          title="How are you feeling?"
          subtitle={today ? "You've checked in today. Saving again updates it." : undefined}
          onBack={() => navigation.goBack()}
        />

        <MoodChoices value={mood} onChange={setMood} />
        <Field
          label="Note (optional)"
          placeholder="Anything on your mind"
          value={note}
          onChangeText={setNote}
          maxLength={NOTE_MAX}
          multiline
        />
        {noteLeft <= 40 && (
          <Text style={[styles.noteLeft, { color: colors.textSecondary }]}>
            {noteLeft === 1 ? '1 character left' : `${noteLeft} characters left`}
          </Text>
        )}
        <Button title={today ? 'Update check-in' : 'Save check-in'} onPress={save} disabled={!mood} />

        {week.some((day) => day.mood) && (
          <Section title="Last 7 days">
            <MoodTrendChart days={week} />
          </Section>
        )}

        <Section title="Recent check-ins">
          {recent.length > 0 ? (
            recent.map((entry) => (
              <ListRow
                key={entry.id}
                leading={<MoodFace mood={entry.mood} color={colors.textSecondary} />}
                title={MOOD_LABELS[entry.mood]}
                subtitle={entry.note?.trim()}
                value={formatMoodRelativeDate(entry.date)}
              />
            ))
          ) : (
            <EmptyState title="No check-ins yet" body="Choose how you feel above. Each day you save shows up here." />
          )}
        </Section>
      </ScreenWrapper>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  choices: { flexDirection: 'row', gap: SPACE.sm, marginBottom: SPACE.gutter },
  choice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 76,
    borderWidth: 1,
    borderRadius: RADIUS.control,
  },
  choiceText: { fontSize: TYPE.caption, fontWeight: '600' },
  noteLeft: { fontSize: TYPE.caption, marginTop: -SPACE.md, marginBottom: SPACE.lg },
});
