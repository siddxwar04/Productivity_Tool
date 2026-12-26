import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card } from '../ui/Card';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { SECTION_HEADING } from '../../utils/typography';

interface RevealCardProps {
  question: string;
  answer: string;
  revealed: boolean;
  /** Small line above the question, for example its topic. */
  topic?: string;
  hint?: string;
}

/** The question stays in view when the answer appears under it. */
export function RevealCard({ question, answer, revealed, topic, hint }: RevealCardProps) {
  const { colors } = useTheme();
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Card style={styles.card}>
        {topic ? <Text style={[styles.topic, { color: colors.textSecondary }]}>{topic}</Text> : null}
        <Text style={[styles.question, { color: colors.text }]}>{question}</Text>
        {/* Always mounted, so screen readers announce what appears in it. */}
        <View accessibilityLiveRegion="polite">
          {hint ? <Text style={[styles.hint, { color: colors.textSecondary }]}>Hint: {hint}</Text> : null}
          {revealed ? (
            <Text style={[styles.answer, { color: colors.text, borderTopColor: colors.border }]}>{answer}</Text>
          ) : null}
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingVertical: SPACE.lg },
  card: { padding: SPACE.gutter, minHeight: 220 },
  topic: { fontSize: TYPE.caption, marginBottom: SPACE.sm },
  question: { fontSize: TYPE.title, lineHeight: 30, ...SECTION_HEADING },
  hint: { fontSize: TYPE.body, lineHeight: 22, marginTop: SPACE.md },
  answer: {
    fontSize: TYPE.lead,
    lineHeight: 26,
    marginTop: SPACE.gutter,
    paddingTop: SPACE.gutter,
    borderTopWidth: 1,
  },
});
