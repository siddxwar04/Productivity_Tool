import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { BoardRow } from '../../components/board/BoardRow';
import { Podium } from '../../components/board/Podium';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { HighlightText } from '../../components/ui/HighlightText';
import { IconButton } from '../../components/ui/IconButton';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { ToggleRow } from '../../components/ui/ToggleRow';
import { useBoard } from '../../hooks/useBoard';
import { RootScreenProps } from '../../navigation/types';
import { Board, BoardPeriod, BoardScope, getProfile, join } from '../../services/leaderboard/api';
import { hasSignIn } from '../../services/leaderboard/client';
import { DAILY_LIMIT_MINUTES } from '../../services/leaderboard/config';
import { ordinal, resetTimeHere, timeLeft } from '../../services/leaderboard/format';
import { explain } from '../../services/leaderboard/messages';
import { useLeaderboardStore } from '../../stores/leaderboardStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { formatStudyTime } from '../../utils/helpers';

type Props = RootScreenProps<'Leaderboard'>;

const SCOPES = [
  { value: 'global', label: 'Everyone' },
  { value: 'friends', label: 'Friends' },
] as const;

const PERIODS = [
  { value: 'day', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'all', label: 'All time' },
] as const;

const PERIOD_WORDS: Record<BoardPeriod, string> = { day: 'today', week: 'this week', all: 'so far' };

export function LeaderboardScreen({ navigation }: Props) {
  const profile = useLeaderboardStore((s) => s.profile);
  const setProfile = useLeaderboardStore((s) => s.setProfile);
  /** Null until it is known whether this device already has an account. */
  const [checked, setChecked] = useState(profile !== null);

  // The account outlives the app's saved data, for example after "Delete everything".
  useEffect(() => {
    if (checked) return;
    let cancelled = false;
    void (async () => {
      try {
        if (await hasSignIn()) {
          const found = await getProfile();
          if (!cancelled && found) setProfile(found);
        }
      } catch {
        // Not reachable: the person can still join, which will say so if it fails too.
      }
      if (!cancelled) setChecked(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [checked, setProfile]);

  const openSettings = () => navigation.navigate('LeaderboardSettings');

  return (
    <ScreenWrapper>
      <ScreenHeader
        title="Leaderboard"
        onBack={() => navigation.goBack()}
        right={
          profile ? <IconButton icon="people-outline" label="Friends and privacy" onPress={openSettings} /> : undefined
        }
      />
      {profile ? <Boards onOpenSettings={openSettings} /> : checked ? <Join /> : <Loading text="Checking for your account" />}
    </ScreenWrapper>
  );
}

function Loading({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.loading} accessibilityRole="progressbar" accessibilityLabel={text}>
      <ActivityIndicator color={colors.text} />
      <Text style={[styles.caption, { color: colors.textSecondary }]}>{text}</Text>
    </View>
  );
}

function Rules() {
  const { colors } = useTheme();
  const lines = [
    'A focus session counts when you finish it, for as long as it was set to run. Sessions you end early don\'t count.',
    'You need to be online when a session starts and when it is reported. The server checks that the time really passed.',
    `Up to ${formatStudyTime(DAILY_LIMIT_MINUTES)} a day count. This is a board for steady work, not for the longest day.`,
    `Days and weeks change at midnight UTC, which is ${resetTimeHere()} for you.`,
  ];
  return (
    <Section title="How ranking works">
      {lines.map((line) => (
        <Text key={line} style={[styles.rule, { color: colors.textSecondary }]}>
          {line}
        </Text>
      ))}
    </Section>
  );
}

function Join() {
  const { colors } = useTheme();
  const setProfile = useLeaderboardStore((s) => s.setProfile);
  const [name, setName] = useState(() => useUserProfileStore.getState().displayName.slice(0, 20));
  const [isPublic, setIsPublic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      setProfile(await join(name, isPublic));
    } catch (e) {
      setError(explain(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Text style={[styles.lead, { color: colors.text }]}>
        See how your focus time compares, with friends or with everyone.
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        Joining shares two things: the name you choose below, and how long your finished focus sessions were. What you
        worked on, your notes and everything else stay on this device. No email or password is needed.
      </Text>
      <View style={styles.form}>
        <Field
          label="Name on the board"
          value={name}
          onChangeText={setName}
          maxLength={20}
          autoCapitalize="words"
          autoCorrect={false}
          error={error || undefined}
          onSubmitEditing={() => void submit()}
        />
        <ToggleRow
          label="Show me to everyone"
          description={
            isPublic
              ? 'Anyone using Nexara can see your name and focus time.'
              : 'Only friends you add can see your name and focus time.'
          }
          value={isPublic}
          onValueChange={setIsPublic}
        />
        <Button title="Join the leaderboard" onPress={() => void submit()} loading={busy} disabled={name.trim().length < 2} />
      </View>
      <Rules />
    </>
  );
}

function Standing({ board, onOpenSettings }: { board: Board; onOpenSettings: () => void }) {
  const { colors } = useTheme();
  const { me, total, period, scope } = board;
  const top = board.entries[0]?.minutes ?? 0;
  const when = PERIOD_WORDS[period];

  let caption: string;
  if (scope === 'global' && !me.is_public) {
    caption = "You're not on this board. Only people who chose to be shown to everyone are.";
  } else if (me.minutes === 0) {
    caption = period === 'all' ? 'Finish a focus session to get on the board.' : `Finish a focus session ${when} to get on the board.`;
  } else if (me.rank === 1) {
    caption = total > 1 ? `1st of ${total} ${when}.` : `You're the first one here ${when}.`;
  } else if (me.rank !== null && me.next_minutes !== null) {
    const gap = me.next_minutes - me.minutes;
    const above = ordinal(me.rank - 1);
    caption = `${ordinal(me.rank)} of ${total} ${when}. ${
      gap > 0 ? `${formatStudyTime(gap)} behind ${above}.` : `Level with ${above}, who got there first.`
    }`;
  } else {
    caption = me.rank !== null ? `${ordinal(me.rank)} of ${total} ${when}.` : '';
  }

  return (
    <View style={styles.standing}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>Your focus time</Text>
      <HighlightText
        progress={top > 0 ? Math.min(1, me.minutes / top) : 0}
        label={`Your focus time ${when}: ${formatStudyTime(me.minutes)}`}
        style={styles.hero}
        animated
      >
        {formatStudyTime(me.minutes)}
      </HighlightText>
      <Text style={[styles.caption, { color: colors.textSecondary }]}>{caption}</Text>
      {scope === 'global' && !me.is_public && (
        <Button title="Friends and privacy" variant="secondary" onPress={onOpenSettings} style={styles.inlineButton} />
      )}
    </View>
  );
}

function Boards({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { colors } = useTheme();
  const [scope, setScope] = useState<BoardScope>('global');
  const [period, setPeriod] = useState<BoardPeriod>('week');
  const { board, loading, error, loadingMore, refresh, loadMore } = useBoard(scope, period, true);

  const entries = board?.entries ?? [];
  const podium = entries.length >= 3 && entries[0].rank === 1 ? entries.slice(0, 3) : [];
  const rest = entries.slice(podium.length);
  const alone = scope === 'friends' && board !== null && board.total <= 1;

  return (
    <>
      <View style={styles.pickers}>
        <Choices label="Who to compare with" options={SCOPES} value={scope} onChange={setScope} fill />
        <Choices label="Period" options={PERIODS} value={period} onChange={setPeriod} fill />
      </View>

      {loading && <Loading text="Loading the board" />}

      {board === null && error !== null && (
        <EmptyState title="Couldn't load the board" body={explain(error)} action={{ label: 'Try again', onPress: refresh }} />
      )}

      {board !== null && (
        <>
          <Standing board={board} onOpenSettings={onOpenSettings} />
          {error !== null && (
            <Text style={[styles.caption, styles.stale, { color: colors.warning }]} accessibilityRole="alert">
              Couldn't refresh just now. This is the board from a moment ago.
            </Text>
          )}

          {alone ? (
            <EmptyState
              title="No friends here yet"
              body="Share your code with a friend, or enter theirs, to compare focus time."
              action={{ label: 'Add a friend', onPress: onOpenSettings }}
            />
          ) : entries.length === 0 ? (
            <EmptyState
              title={period === 'all' ? 'Nobody is on this board yet' : `Nobody has finished a session ${PERIOD_WORDS[period]}`}
              body="The first finished focus session takes first place."
            />
          ) : (
            <>
              {podium.length > 0 && <Podium entries={podium} />}
              <View style={podium.length > 0 ? styles.list : styles.listAlone}>
                {rest.map((entry) => (
                  <BoardRow key={entry.rank} entry={entry} />
                ))}
              </View>
              {entries.length < board.total && (
                <Button title="Show more" variant="secondary" onPress={loadMore} loading={loadingMore} style={styles.more} />
              )}
            </>
          )}

          {board.ends_at && (
            <Text style={[styles.caption, styles.ends, { color: colors.textSecondary }]}>
              {period === 'day' ? 'Today' : 'This week'} ends in {timeLeft(board.ends_at)}.
            </Text>
          )}
        </>
      )}

      <Rules />
    </>
  );
}

const styles = StyleSheet.create({
  lead: { fontSize: TYPE.lead, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: TYPE.body, lineHeight: 23, marginTop: SPACE.sm },
  form: { gap: SPACE.lg, marginTop: SPACE.xl },
  pickers: { gap: SPACE.md },
  loading: { alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.xl * 2 },
  standing: { marginTop: SPACE.xl },
  label: { fontSize: TYPE.caption, fontWeight: '600' },
  hero: { fontSize: TYPE.display, lineHeight: 62 },
  caption: { fontSize: TYPE.caption, lineHeight: 19 },
  stale: { marginTop: SPACE.sm },
  inlineButton: { alignSelf: 'flex-start', marginTop: SPACE.md },
  list: { marginTop: 0 },
  listAlone: { marginTop: SPACE.lg },
  more: { marginTop: SPACE.lg },
  ends: { marginTop: SPACE.lg },
  rule: { fontSize: TYPE.caption, lineHeight: 20, marginBottom: SPACE.sm },
});
