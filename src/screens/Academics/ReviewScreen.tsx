import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RevealCard } from '../../components/flashcards/RevealCard';
import { ReviewRatingButtons } from '../../components/flashcards/ReviewRatingButtons';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { HighlightText } from '../../components/ui/HighlightText';
import { ListRow } from '../../components/ui/ListRow';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Text } from '../../components/ui/Text';
import { StudyStackParamList } from '../../navigation/types';
import { formatStudyDuration } from '../../services/flashcards/flashcardStats';
import { useFlashcardsStore } from '../../stores/flashcardsStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { FlashcardSessionStats, ReviewRating } from '../../types/flashcard';

type Props = NativeStackScreenProps<StudyStackParamList, 'Review'>;

export function ReviewScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { deckId } = route.params;
  const deckName = useFlashcardsStore((s) => s.decks.find((d) => d.id === deckId)?.name) ?? 'Review';
  const reviewCardWithRating = useFlashcardsStore((s) => s.reviewCardWithRating);
  const completeStudySession = useFlashcardsStore((s) => s.completeStudySession);
  const [queue] = useState(() => {
    const { getDueCards, getDeckCards } = useFlashcardsStore.getState();
    const due = getDueCards(deckId);
    return due.length > 0 ? due : getDeckCards(deckId);
  });
  const [startedAt] = useState(() => Date.now());
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const [summary, setSummary] = useState<FlashcardSessionStats>();

  const back = () => navigation.goBack();

  if (queue.length === 0) {
    return (
      <ScreenWrapper>
        <ScreenHeader title={deckName} onBack={back} />
        <EmptyState
          title="No cards to review"
          body="Add a card to this deck, then come back to review it."
          action={{ label: 'Back to deck', onPress: back }}
        />
      </ScreenWrapper>
    );
  }

  if (summary) {
    const forgotten = summary.cardsReviewed - summary.correctCount;
    return (
      <ScreenWrapper>
        <ScreenHeader title="Review finished" subtitle={deckName} onBack={back} />
        <HighlightText
          progress={summary.correctCount / summary.cardsReviewed}
          label={`You knew ${summary.correctCount} of ${summary.cardsReviewed} cards`}
          style={styles.result}
          animated
        >
          {`${summary.correctCount} of ${summary.cardsReviewed}`}
        </HighlightText>
        <Text style={[styles.caption, { color: colors.textSecondary }]}>
          {forgotten === 0
            ? 'You knew every card.'
            : `Cards you knew. The ${forgotten === 1 ? 'one you forgot comes' : `${forgotten} you forgot come`} back tomorrow.`}
        </Text>
        <ListRow title="Time spent" value={formatStudyDuration(summary.studyTimeMs)} />
        <ListRow title="Deck mastered" value={`${summary.masteryScore}%`} />
        <Button title="Back to deck" onPress={back} style={styles.done} />
      </ScreenWrapper>
    );
  }

  const card = queue[index];

  const rate = (rating: ReviewRating) => {
    const nextKnownCount = knownCount + (rating === 'hard' ? 0 : 1);
    reviewCardWithRating(card.id, rating);
    setKnownCount(nextKnownCount);
    setRevealed(false);

    if (index + 1 < queue.length) {
      setIndex(index + 1);
      return;
    }
    setSummary(
      completeStudySession(deckId, {
        cardsReviewed: queue.length,
        correctCount: nextKnownCount,
        studyTimeMs: Date.now() - startedAt,
      }),
    );
  };

  return (
    <ScreenWrapper scroll={false} style={styles.screen}>
      <ScreenHeader title={deckName} onBack={back} />
      <ProgressBar progress={index / queue.length} label={`Card ${index + 1} of ${queue.length}`} />
      <RevealCard key={card.id} question={card.front} answer={card.back} revealed={revealed} />
      {revealed ? (
        <ReviewRatingButtons card={card} onRate={rate} />
      ) : (
        <Button title="Show answer" onPress={() => setRevealed(true)} />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: SPACE.gutter },
  result: { fontSize: TYPE.display, lineHeight: 62 },
  caption: { fontSize: TYPE.body, lineHeight: 22, marginTop: SPACE.sm, marginBottom: SPACE.lg },
  done: { marginTop: SPACE.xl },
});
