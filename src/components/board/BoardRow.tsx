import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { BoardEntry } from '../../services/leaderboard/api';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TOUCH, TYPE } from '../../theme/tokens';
import { formatStudyTime } from '../../utils/helpers';
import { FONTS } from '../../utils/typography';
import { Text } from '../ui/Text';

/** One place on a board: rank, name and focus time. */
export function BoardRow({ entry }: { entry: BoardEntry }) {
  const { colors } = useTheme();
  const sessions = `${entry.sessions} ${entry.sessions === 1 ? 'session' : 'sessions'}`;
  return (
    <View
      accessible
      accessibilityLabel={`${entry.rank}. ${entry.me ? 'You' : entry.name}, ${formatStudyTime(entry.minutes)}, ${sessions}`}
      style={[styles.row, { borderBottomColor: colors.border }]}
    >
      <Text style={[styles.rank, { color: colors.textSecondary }]}>{entry.rank}</Text>
      <View style={styles.who}>
        <View style={styles.nameLine}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {entry.name}
          </Text>
          {entry.me && (
            <View style={[styles.you, { backgroundColor: colors.highlight }]}>
              <Text style={[styles.youText, { color: colors.onHighlight }]}>You</Text>
            </View>
          )}
        </View>
        <Text style={[styles.sessions, { color: colors.textSecondary }]}>{sessions}</Text>
      </View>
      <Text style={[styles.time, { color: colors.text }]}>{formatStudyTime(entry.minutes)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: TOUCH + 8, borderBottomWidth: 1, gap: SPACE.md },
  rank: { width: 32, fontFamily: FONTS.headingBold, fontSize: TYPE.lead, fontVariant: ['tabular-nums'] },
  who: { flex: 1, minWidth: 0 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  name: { fontSize: TYPE.body, fontWeight: '600', flexShrink: 1 },
  you: { borderRadius: RADIUS.mark, paddingHorizontal: 6 },
  youText: { fontSize: TYPE.caption, fontWeight: '600', lineHeight: 18 },
  sessions: { fontSize: TYPE.caption, lineHeight: 18 },
  time: { fontSize: TYPE.body, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
