import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { SUBJECT_COLORS } from '../../constants/milestones';
import { StudyStackParamList } from '../../navigation/types';
import { computeDeckStats, computeLifetimeAccuracy } from '../../services/flashcards/flashcardStats';
import { useFlashcardsStore } from '../../stores/flashcardsStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { HEADING } from '../../utils/typography';

type Props = NativeStackScreenProps<StudyStackParamList, 'Flashcards'>;

export function FlashcardsScreen({ navigation }: Props) {
  const decks = useFlashcardsStore((s) => s.decks);
  const cards = useFlashcardsStore((s) => s.cards);
  const gamification = useFlashcardsStore((s) => s.gamification);
  const addDeck = useFlashcardsStore((s) => s.addDeck);
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const [adding, setAdding] = useState(false);

  const rows = decks.map((deck) => ({ deck, stats: computeDeckStats(deck.id, cards) }));
  const dueCount = rows.reduce((sum, row) => sum + row.stats.dueCount, 0);
  const isEmpty = decks.length === 0;

  const closeForm = () => {
    setName('');
    setError(undefined);
    setAdding(false);
  };

  const create = () => {
    if (!name.trim()) {
      setError('Enter a name for the deck.');
      return;
    }
    const deckId = addDeck({
      name: name.trim(),
      color: SUBJECT_COLORS[decks.length % SUBJECT_COLORS.length],
    });
    closeForm();
    navigation.navigate('DeckDetail', { deckId });
  };

  const form = (
    <View style={styles.form}>
      <Field
        label="Deck name"
        placeholder="Biology terms"
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError(undefined);
        }}
        error={error}
        autoFocus={adding}
        returnKeyType="done"
        onSubmitEditing={create}
      />
      <Button title="Create deck" onPress={create} />
    </View>
  );

  return (
    <ScreenWrapper>
      <ScreenHeader title="Flashcards" onBack={() => navigation.goBack()} />

      {isEmpty ? (
        <>
          <EmptyState
            title="Make your first deck"
            body="A deck holds the cards for one topic. Name it, then add your questions and answers."
          />
          {form}
        </>
      ) : (
        <>
          <View style={styles.stats}>
            <Stat value={String(dueCount)} label={dueCount === 1 ? 'card due' : 'cards due'} />
            {gamification.lifetimeCardsReviewed > 0 && (
              <Stat value={`${computeLifetimeAccuracy(gamification)}%`} label="accuracy so far" />
            )}
          </View>
          <Section
            title="Decks"
            action={
              adding ? { label: 'Cancel', onPress: closeForm } : { label: 'New deck', onPress: () => setAdding(true) }
            }
          >
            {adding && form}
            {rows.map(({ deck, stats }) => (
              <ListRow
                key={deck.id}
                leading={<View style={[styles.dot, { backgroundColor: deck.color }]} />}
                title={deck.name}
                subtitle={
                  stats.totalCards === 0
                    ? 'No cards yet'
                    : `${stats.totalCards} ${stats.totalCards === 1 ? 'card' : 'cards'}, ${stats.masteredCards} mastered`
                }
                value={stats.dueCount > 0 ? `${stats.dueCount} due` : undefined}
                onPress={() => navigation.navigate('DeckDetail', { deckId: deck.id })}
              />
            ))}
          </Section>
        </>
      )}
    </ScreenWrapper>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: SPACE.xl },
  statValue: { fontSize: TYPE.screen, lineHeight: 36, ...HEADING },
  statLabel: { fontSize: TYPE.caption },
  form: { paddingTop: SPACE.sm, paddingBottom: SPACE.lg },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
