import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RevealCard } from '../../components/flashcards/RevealCard';
import { Button } from '../../components/ui/Button';
import { HighlightText } from '../../components/ui/HighlightText';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Text } from '../../components/ui/Text';
import { QUIZ_QUESTIONS } from '../../data/quizQuestions';
import { RootScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';

type Props = RootScreenProps<'StudyBuddy'>;

const TOTAL = QUIZ_QUESTIONS.length;

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function StudyBuddyScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [questions, setQuestions] = useState(() => shuffle(QUIZ_QUESTIONS));
  const [index, setIndex] = useState(0);
  const [knownCount, setKnownCount] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const goTo = (nextIndex: number, nextKnownCount: number) => {
    setIndex(nextIndex);
    setKnownCount(nextKnownCount);
    setShowAnswer(false);
    setShowHint(false);
  };

  const startAgain = () => {
    setQuestions(shuffle(QUIZ_QUESTIONS));
    goTo(0, 0);
  };

  if (index >= TOTAL) {
    return (
      <ScreenWrapper>
        <ScreenHeader title="Quiz finished" onBack={() => navigation.goBack()} />
        <HighlightText
          progress={knownCount / TOTAL}
          label={`You knew ${knownCount} of ${TOTAL} answers`}
          style={styles.result}
          animated
        >
          {`${knownCount} of ${TOTAL}`}
        </HighlightText>
        <Text style={[styles.caption, { color: colors.textSecondary }]}>
          {knownCount === TOTAL ? 'You knew every answer.' : 'Answers you knew.'}
        </Text>
        <Button title="Start again" onPress={startAgain} />
      </ScreenWrapper>
    );
  }

  const question = questions[index];

  return (
    <ScreenWrapper scroll={false} style={styles.screen}>
      <ScreenHeader title="General knowledge quiz" onBack={() => navigation.goBack()} />
      <ProgressBar progress={index / TOTAL} label={`Question ${index + 1} of ${TOTAL}, ${knownCount} known so far`} />
      <RevealCard
        key={question.id}
        topic={question.tag}
        question={question.term}
        hint={showHint ? question.hint : undefined}
        answer={question.answer}
        revealed={showAnswer}
      />
      {showAnswer ? (
        <View style={styles.row}>
          <Button title="Didn't know it" variant="secondary" onPress={() => goTo(index + 1, knownCount)} style={styles.half} />
          <Button title="Knew it" variant="secondary" onPress={() => goTo(index + 1, knownCount + 1)} style={styles.half} />
        </View>
      ) : (
        <>
          {question.hint ? (
            <Button title={showHint ? 'Hide hint' : 'Show hint'} variant="ghost" onPress={() => setShowHint(!showHint)} />
          ) : null}
          <Button title="Show answer" onPress={() => setShowAnswer(true)} />
        </>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: SPACE.gutter },
  row: { flexDirection: 'row', gap: SPACE.sm },
  half: { flex: 1, paddingHorizontal: SPACE.sm },
  result: { fontSize: TYPE.display, lineHeight: 62 },
  caption: { fontSize: TYPE.body, lineHeight: 22, marginTop: SPACE.sm, marginBottom: SPACE.xl },
});
