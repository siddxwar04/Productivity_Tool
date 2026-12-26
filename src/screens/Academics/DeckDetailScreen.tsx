import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { IconButton } from '../../components/ui/IconButton';
import { ListRow } from '../../components/ui/ListRow';
import { Mark } from '../../components/ui/Mark';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { StudyStackParamList } from '../../navigation/types';
import { computeDeckStats, formatRelativeDate } from '../../services/flashcards/flashcardStats';
import { isCardMastered } from '../../services/flashcards/spacedRepetition';
import { useFlashcardsStore } from '../../stores/flashcardsStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE } from '../../theme/tokens';
import { Flashcard } from '../../types';
import { Alert } from '../../utils/alert';

type Props = NativeStackScreenProps<StudyStackParamList, 'DeckDetail'>;

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

export function DeckDetailScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { deckId } = route.params;
  const deck = useFlashcardsStore((s) => s.decks.find((d) => d.id === deckId));
  const allCards = useFlashcardsStore((s) => s.cards);
  const deleteCard = useFlashcardsStore((s) => s.deleteCard);
  const deleteDeck = useFlashcardsStore((s) => s.deleteDeck);
  const [adding, setAdding] = useState(false);

  if (!deck) {
    return (
      <ScreenWrapper>
        <ScreenHeader title="Deck deleted" onBack={() => navigation.goBack()} />
      </ScreenWrapper>
    );
  }

  const cards = allCards.filter((c) => c.deckId === deckId);
  const stats = computeDeckStats(deckId, allCards);
  const isEmpty = cards.length === 0;

  const confirmDeleteCard = (card: Flashcard) =>
    Alert.alert('Delete this card?', `"${card.front}" will be removed from ${deck.name}.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete card', style: 'destructive', onPress: () => deleteCard(card.id) },
    ]);

  const confirmDeleteDeck = () =>
    Alert.alert(
      `Delete ${deck.name}?`,
      isEmpty ? 'This deck has no cards.' : `Its ${plural(cards.length, 'card')} will be deleted too.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete deck',
          style: 'destructive',
          onPress: () => {
            navigation.goBack();
            deleteDeck(deckId);
          },
        },
      ],
    );

  const subtitle = isEmpty
    ? 'No cards yet. Add a question and its answer to start.'
    : stats.lastStudiedAt
      ? `Last reviewed ${formatRelativeDate(stats.lastStudiedAt).toLowerCase()}`
      : 'Not reviewed yet';

  return (
    <ScreenWrapper>
      <ScreenHeader
        title={deck.name}
        subtitle={subtitle}
        onBack={() => navigation.goBack()}
        right={<IconButton icon="trash-outline" label={`Delete deck ${deck.name}`} onPress={confirmDeleteDeck} />}
      />

      {isEmpty ? (
        <AddCardForm deckId={deckId} onAdded={() => setAdding(true)} />
      ) : (
        <>
          <ProgressBar
            progress={stats.masteredCards / stats.totalCards}
            label={`${stats.masteredCards} of ${plural(stats.totalCards, 'card')} mastered`}
          />
          <Button
            title={
              stats.dueCount > 0 ? `Review ${plural(stats.dueCount, 'due card')}` : 'Nothing due, review all cards'
            }
            variant={stats.dueCount > 0 ? 'primary' : 'secondary'}
            onPress={() => navigation.navigate('Review', { deckId })}
            style={styles.review}
          />
          <Section
            title="Cards"
            action={{ label: adding ? 'Close form' : 'Add card', onPress: () => setAdding(!adding) }}
          >
            {adding && <AddCardForm deckId={deckId} secondary />}
            {cards.map((card) => (
              <ListRow
                key={card.id}
                title={card.front}
                subtitle={card.back}
                trailing={
                  <>
                    {isCardMastered(card) && (
                      <View style={styles.mastered}>
                        <Mark done>Mastered</Mark>
                      </View>
                    )}
                    <IconButton
                      icon="trash-outline"
                      label={`Delete card: ${card.front}`}
                      color={colors.textSecondary}
                      onPress={() => confirmDeleteCard(card)}
                    />
                  </>
                }
              />
            ))}
          </Section>
        </>
      )}
    </ScreenWrapper>
  );
}

/** Stays open after each card, so a whole deck can be typed in one go. */
function AddCardForm({
  deckId,
  secondary,
  onAdded,
}: {
  deckId: string;
  secondary?: boolean;
  onAdded?: () => void;
}) {
  const addCard = useFlashcardsStore((s) => s.addCard);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [addedCount, setAddedCount] = useState(0);

  const add = () => {
    if (!front.trim() || !back.trim()) {
      setShowErrors(true);
      return;
    }
    addCard({ deckId, front: front.trim(), back: back.trim() });
    setFront('');
    setBack('');
    setShowErrors(false);
    setAddedCount(addedCount + 1);
    onAdded?.();
  };

  return (
    <View style={styles.form}>
      <Field
        // A new key puts the cursor back here for the next card.
        key={addedCount}
        autoFocus
        label="Front"
        placeholder="Question or term"
        value={front}
        onChangeText={setFront}
        error={showErrors && !front.trim() ? 'Enter the question or term.' : undefined}
      />
      <Field
        label="Back"
        placeholder="Answer"
        value={back}
        onChangeText={setBack}
        multiline
        error={showErrors && !back.trim() ? 'Enter the answer.' : undefined}
      />
      <Button title="Add card" variant={secondary ? 'secondary' : 'primary'} onPress={add} />
    </View>
  );
}

const styles = StyleSheet.create({
  review: { marginTop: SPACE.gutter },
  // Mark sits at the top of its parent, 6px to the left. This box centres it and makes room for that.
  mastered: { paddingLeft: 6 },
  form: { paddingTop: SPACE.sm, paddingBottom: SPACE.lg },
});
