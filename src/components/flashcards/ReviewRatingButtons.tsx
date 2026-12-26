import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/tokens';
import { applySpacedRepetition } from '../../services/flashcards/spacedRepetition';
import { Flashcard } from '../../types';
import { ReviewRating } from '../../types/flashcard';

interface ReviewRatingButtonsProps {
  card: Flashcard;
  onRate: (rating: ReviewRating) => void;
}

const RATINGS: { rating: ReviewRating; label: string }[] = [
  { rating: 'hard', label: 'Forgot it' },
  { rating: 'good', label: 'Knew it' },
  { rating: 'easy', label: 'Too easy' },
];

/** Each button says when the card comes back if you choose it. */
export function ReviewRatingButtons({ card, onRate }: ReviewRatingButtonsProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {RATINGS.map(({ rating, label }) => {
        const days = applySpacedRepetition(card, rating).interval ?? 1;
        return (
          <TouchableOpacity
            key={rating}
            accessibilityRole="button"
            onPress={() => onRate(rating)}
            activeOpacity={0.7}
            style={[styles.button, { borderColor: colors.primary }]}
          >
            <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
            <Text style={[styles.next, { color: colors.textSecondary }]}>
              {days === 1 ? 'Back tomorrow' : `Back in ${days} days`}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACE.sm },
  button: {
    flex: 1,
    minHeight: 64,
    paddingHorizontal: SPACE.xs,
    paddingVertical: SPACE.sm,
    borderWidth: 1.5,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: TYPE.body, fontWeight: '600', textAlign: 'center' },
  next: { fontSize: TYPE.caption, marginTop: 2, textAlign: 'center' },
});
