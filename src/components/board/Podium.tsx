import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { BoardEntry } from '../../services/leaderboard/api';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/tokens';
import { formatStudyTime } from '../../utils/helpers';
import { FONTS } from '../../utils/typography';
import { Text } from '../ui/Text';

const HEIGHT: Record<number, number> = { 1: 96, 2: 68, 3: 48 };

/** The first three places, second on the left and third on the right. */
export function Podium({ entries }: { entries: BoardEntry[] }) {
  const { colors } = useTheme();
  const [first, second, third] = entries;

  const step = (entry: BoardEntry) => {
    const top = entry.rank === 1;
    return (
      <View
        key={entry.rank}
        style={styles.column}
        accessible
        accessibilityLabel={`${entry.rank === 1 ? 'First' : entry.rank === 2 ? 'Second' : 'Third'} place: ${entry.me ? 'you' : entry.name}, ${formatStudyTime(entry.minutes)}`}
      >
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {entry.name}
        </Text>
        {entry.me && (
          <View style={[styles.you, { backgroundColor: colors.highlight }]}>
            <Text style={[styles.youText, { color: colors.onHighlight }]}>You</Text>
          </View>
        )}
        <Text style={[styles.time, { color: colors.textSecondary }]}>{formatStudyTime(entry.minutes)}</Text>
        <View
          style={[
            styles.block,
            { height: HEIGHT[entry.rank], backgroundColor: top ? colors.primary : colors.surfaceSecondary },
          ]}
        >
          <Text style={[styles.rank, { color: top ? colors.onPrimary : colors.text }]}>{entry.rank}</Text>
        </View>
      </View>
    );
  };

  return <View style={styles.row}>{[second, first, third].map(step)}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.sm, marginTop: SPACE.lg },
  column: { flex: 1, alignItems: 'center', minWidth: 0 },
  name: { fontSize: TYPE.body, fontWeight: '600', maxWidth: '100%' },
  you: { borderRadius: RADIUS.mark, paddingHorizontal: 6, marginTop: 2 },
  youText: { fontSize: TYPE.caption, fontWeight: '600', lineHeight: 18 },
  time: { fontSize: TYPE.caption, lineHeight: 18, marginTop: 2, marginBottom: SPACE.sm, fontVariant: ['tabular-nums'] },
  block: {
    alignSelf: 'stretch',
    borderTopLeftRadius: RADIUS.control,
    borderTopRightRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rank: { fontFamily: FONTS.headingBold, fontSize: TYPE.title, lineHeight: 28 },
});
