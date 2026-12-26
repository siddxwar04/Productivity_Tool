import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Share, StyleSheet, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { ToggleRow } from '../../components/ui/ToggleRow';
import { clearBoards } from '../../hooks/useBoard';
import { RootScreenProps } from '../../navigation/types';
import {
  deleteAccount,
  Friend,
  listFriends,
  removeFriend,
  respondToFriend,
  sendFriendRequest,
  updateProfile,
} from '../../services/leaderboard/api';
import { explain } from '../../services/leaderboard/messages';
import { useLeaderboardStore } from '../../stores/leaderboardStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Alert } from '../../utils/alert';
import { FONTS } from '../../utils/typography';

type Props = RootScreenProps<'LeaderboardSettings'>;

/** 8 characters shown as two groups of four, which is easier to read out. */
const spaced = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`;

export function LeaderboardSettingsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const profile = useLeaderboardStore((s) => s.profile);
  const setProfile = useLeaderboardStore((s) => s.setProfile);

  const [name, setName] = useState(profile?.display_name ?? '');
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [friendsError, setFriendsError] = useState('');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [sent, setSent] = useState('');
  const [sending, setSending] = useState(false);

  const loadFriends = useCallback(async () => {
    try {
      setFriends(await listFriends());
      setFriendsError('');
    } catch (e) {
      setFriendsError(explain(e));
    }
  }, []);

  useEffect(() => {
    void loadFriends();
  }, [loadFriends]);

  // Leaving takes the person back to the board, which then offers to join.
  useEffect(() => {
    if (!profile) navigation.goBack();
  }, [profile, navigation]);
  if (!profile) return null;

  const save = async (nextName: string, isPublic: boolean) => {
    setSaving(true);
    setNameError('');
    try {
      setProfile(await updateProfile(nextName, isPublic));
      clearBoards();
    } catch (e) {
      setNameError(explain(e));
    } finally {
      setSaving(false);
    }
  };

  const shareCode = async () => {
    if (Platform.OS === 'web') {
      try {
        await navigator.clipboard.writeText(profile.friend_code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // No permission to copy: the code is on screen and can be selected.
      }
      return;
    }
    await Share.share({ message: `Add me on Nexara's leaderboard. My code is ${spaced(profile.friend_code)}` }).catch(() => {});
  };

  const send = async () => {
    setSending(true);
    setCodeError('');
    setSent('');
    try {
      const result = await sendFriendRequest(code);
      setSent(result.status === 'friend' ? `You and ${result.name} are now friends.` : `Request sent to ${result.name}.`);
      setCode('');
      clearBoards();
      await loadFriends();
    } catch (e) {
      setCodeError(explain(e));
    } finally {
      setSending(false);
    }
  };

  const act = async (job: Promise<unknown>) => {
    try {
      await job;
      clearBoards();
    } catch (e) {
      setFriendsError(explain(e));
    }
    await loadFriends();
  };

  const confirmRemove = (friend: Friend) =>
    Alert.alert(`Remove ${friend.name}?`, "You'll stop seeing each other's focus time.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void act(removeFriend(friend.id)) },
    ]);

  const leave = async () => {
    try {
      await deleteAccount();
      clearBoards();
      useLeaderboardStore.getState().reset();
    } catch (e) {
      Alert.alert("Couldn't leave", explain(e));
    }
  };

  const confirmLeave = () =>
    Alert.alert(
      'Leave the leaderboard?',
      "Your name, your counted focus time and your friends list are deleted from Nexara's server. This can't be undone. Everything on this device stays as it is.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Leave and delete', style: 'destructive', onPress: () => void leave() },
      ],
    );

  const incoming = friends?.filter((f) => f.status === 'incoming') ?? [];
  const outgoing = friends?.filter((f) => f.status === 'outgoing') ?? [];
  const accepted = friends?.filter((f) => f.status === 'friend') ?? [];
  const nameChanged = name.trim() !== profile.display_name;

  return (
    <ScreenWrapper>
      <ScreenHeader title="Friends and privacy" onBack={() => navigation.goBack()} />

      <Section title="You">
        <View style={styles.stack}>
          <Field
            label="Name on the board"
            value={name}
            onChangeText={setName}
            maxLength={20}
            autoCapitalize="words"
            autoCorrect={false}
            error={nameError || undefined}
          />
          {nameChanged && (
            <Button
              title="Save name"
              variant="secondary"
              onPress={() => void save(name, profile.is_public)}
              loading={saving}
              disabled={name.trim().length < 2}
            />
          )}
          <ToggleRow
            label="Show me to everyone"
            description={
              profile.is_public
                ? 'Anyone using Nexara can see your name and focus time.'
                : 'Only friends you add can see your name and focus time.'
            }
            value={profile.is_public}
            onValueChange={(value) => void save(profile.display_name, value)}
            disabled={saving}
          />
        </View>
      </Section>

      <Section title="Your code">
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          Give this to a friend so they can add you. People can't be searched for by name.
        </Text>
        <Text style={[styles.code, { color: colors.text }]} selectable accessibilityLabel={`Your code: ${profile.friend_code.split('').join(' ')}`}>
          {spaced(profile.friend_code)}
        </Text>
        <Button
          title={Platform.OS === 'web' ? (copied ? 'Copied' : 'Copy code') : 'Share code'}
          variant="secondary"
          onPress={() => void shareCode()}
          style={styles.start}
        />
      </Section>

      <Section title="Add a friend">
        <View style={styles.stack}>
          <Field
            label="Your friend's code"
            value={code}
            onChangeText={(text) => {
              setCode(text);
              setCodeError('');
            }}
            placeholder="For example, 4F2A 9C1B"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={12}
            error={codeError || undefined}
            onSubmitEditing={() => void send()}
          />
          <Button
            title="Send request"
            onPress={() => void send()}
            loading={sending}
            disabled={code.replace(/[^0-9a-z]/gi, '').length !== 8}
          />
          {sent !== '' && (
            <Text style={[styles.note, { color: colors.success }]} accessibilityRole="alert">
              {sent}
            </Text>
          )}
        </View>
      </Section>

      {friendsError !== '' && (
        <Text style={[styles.note, styles.gap, { color: colors.error }]} accessibilityRole="alert">
          {friendsError}
        </Text>
      )}

      {incoming.length > 0 && (
        <Section title="Requests">
          {incoming.map((friend) => (
            <View key={friend.id} style={[styles.request, { borderBottomColor: colors.border }]}>
              <Text style={[styles.requestName, { color: colors.text }]} numberOfLines={1}>
                {friend.name}
              </Text>
              <View style={styles.requestButtons}>
                <Button title="Accept" onPress={() => void act(respondToFriend(friend.id, true))} style={styles.flex} />
                <Button
                  title="Decline"
                  variant="secondary"
                  onPress={() => void act(respondToFriend(friend.id, false))}
                  style={styles.flex}
                />
              </View>
            </View>
          ))}
        </Section>
      )}

      <Section title="Friends">
        {friends === null && friendsError === '' ? (
          <Text style={[styles.note, { color: colors.textSecondary }]}>Loading your friends</Text>
        ) : accepted.length === 0 && outgoing.length === 0 ? (
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            No friends yet. Friends see each other's name and focus time, whether or not they are shown to everyone.
          </Text>
        ) : (
          <>
            {accepted.map((friend) => (
              <ListRow
                key={friend.id}
                title={friend.name}
                value="Remove"
                onPress={() => confirmRemove(friend)}
                accessibilityLabel={`${friend.name}. Remove`}
              />
            ))}
            {outgoing.map((friend) => (
              <ListRow
                key={friend.id}
                title={friend.name}
                subtitle="Asked, not answered yet"
                value="Take back"
                onPress={() => void act(removeFriend(friend.id))}
                accessibilityLabel={`${friend.name}, asked, not answered yet. Take back the request`}
              />
            ))}
          </>
        )}
      </Section>

      <Section title="Leave">
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          Leaving deletes your name, counted focus time and friends list from Nexara's server.
        </Text>
        <Button title="Leave the leaderboard" variant="destructive" onPress={confirmLeave} style={styles.gap} />
      </Section>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  stack: { gap: SPACE.lg },
  note: { fontSize: TYPE.caption, lineHeight: 20 },
  code: { fontFamily: FONTS.headingBold, fontSize: TYPE.screen, lineHeight: 40, letterSpacing: 2, marginVertical: SPACE.sm },
  start: { alignSelf: 'flex-start' },
  gap: { marginTop: SPACE.md },
  request: { borderBottomWidth: 1, paddingVertical: SPACE.md, gap: SPACE.sm },
  requestName: { fontSize: TYPE.body, fontWeight: '600' },
  requestButtons: { flexDirection: 'row', gap: SPACE.sm },
  flex: { flex: 1 },
});
