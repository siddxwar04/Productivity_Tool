import React, { useRef, useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from '@expo/vector-icons/Ionicons';
import ViewShot, { ViewShotRef } from 'react-native-view-shot';
import { Choices } from '../../components/ui/Choices';
import { ListRow } from '../../components/ui/ListRow';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ScreenWrapper, TAB_EDGES } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { getLevelTitle } from '../../constants/milestones';
import { useStreak } from '../../hooks/useStreak';
import { TabScreenProps } from '../../navigation/types';
import { currentFileUri, saveProfilePhoto } from '../../services/resourceFiles';
import { shareImage, shareText } from '../../services/shareContent';
import { useAnalyticsStore } from '../../stores/analyticsStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { highlighters } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { AccentPreset, AppearanceMode } from '../../types';
import { Alert } from '../../utils/alert';
import { formatStudyTime, getInitials } from '../../utils/helpers';
import { HEADING, SCREEN_TITLE } from '../../utils/typography';

type Props = TabScreenProps<'You'>;

const APPEARANCES: { value: AppearanceMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match device' },
];

export function ProfileScreen({ navigation }: Props) {
  const { colors, appearance, setAppearance, accentPreset, setAccentPreset } = useTheme();
  const [photoFailed, setPhotoFailed] = useState(false);
  const shotRef = useRef<ViewShotRef>(null);

  const displayName = useUserProfileStore((s) => s.displayName);
  const university = useUserProfileStore((s) => s.university);
  const course = useUserProfileStore((s) => s.course);
  const avatarUri = useUserProfileStore((s) => s.avatarUri);
  const level = useUserProfileStore((s) => s.level);
  const levelShare = useUserProfileStore((s) => s.xpProgress());
  const setAvatarUri = useUserProfileStore((s) => s.setAvatarUri);
  const totalHours = useAnalyticsStore((s) => s.totalStudyHours);
  const totalSessions = useAnalyticsStore((s) => s.totalPomodoros);
  const { current: streak } = useStreak();

  const about = [course, university].filter(Boolean).join(', ');
  const focusTime = formatStudyTime(Math.round(totalHours * 60));

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    try {
      setAvatarUri(await saveProfilePhoto(result.assets[0].uri));
      setPhotoFailed(false);
    } catch {
      Alert.alert("Couldn't use that photo", 'Try another one.');
    }
  };

  const shareProgress = async () => {
    const message = `${focusTime} of focused study in ${totalSessions} sessions with Nexara.`;
    try {
      const image = await shotRef.current?.capture?.().catch(() => undefined);
      if (image) await shareImage(image, message, 'Share progress');
      else await shareText(message, 'Share progress');
    } catch {
      Alert.alert("Couldn't share", "This device didn't open its share menu.");
    }
  };

  return (
    <ScreenWrapper edges={TAB_EDGES}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Change profile photo" onPress={pickPhoto}>
          {avatarUri && !photoFailed ? (
            <Image source={{ uri: currentFileUri(avatarUri) }} onError={() => setPhotoFailed(true)} style={styles.photo} />
          ) : (
            <View style={[styles.photo, styles.noPhoto, { backgroundColor: colors.surfaceSecondary }]}>
              {displayName ? (
                <Text style={[styles.initials, { color: colors.text }]}>{getInitials(displayName)}</Text>
              ) : (
                <Ionicons name="camera-outline" size={24} color={colors.textSecondary} />
              )}
            </View>
          )}
        </TouchableOpacity>
        <View style={styles.who}>
          <Text style={[styles.name, { color: colors.text }]} accessibilityRole="header" numberOfLines={2}>
            {displayName || 'You'}
          </Text>
          {about ? <Text style={[styles.about, { color: colors.textSecondary }]}>{about}</Text> : null}
        </View>
      </View>

      <ProgressBar progress={levelShare} label={`Level ${level}, ${getLevelTitle(level).toLowerCase()}`} />

      <Section title="Settings">
        <ListRow icon="person-outline" title="Your details" onPress={() => navigation.navigate('Details')} />
        <ListRow icon="timer-outline" title="Focus and daily goal" onPress={() => navigation.navigate('FocusSettings')} />
        <ListRow icon="notifications-outline" title="Reminders" onPress={() => navigation.navigate('Notifications')} />
        <ListRow icon="lock-closed-outline" title="Data and privacy" onPress={() => navigation.navigate('Data')} />
      </Section>

      <Section title="Appearance">
        <Choices label="Appearance" options={APPEARANCES} value={appearance} onChange={setAppearance} />
        <Text style={[styles.label, { color: colors.text }]}>Highlighter</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Highlighter colour" style={styles.swatches}>
          {(Object.keys(highlighters) as AccentPreset[]).map((key) => {
            const { name, color } = highlighters[key];
            const selected = key === accentPreset;
            return (
              <TouchableOpacity
                key={key}
                accessibilityRole="radio"
                aria-checked={selected}
                accessibilityLabel={name}
                onPress={() => setAccentPreset(key)}
                style={[styles.swatch, { backgroundColor: color, borderColor: selected ? colors.text : 'transparent' }]}
              >
                {selected && <Ionicons name="checkmark" size={20} color={colors.onHighlight} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </Section>

      {totalSessions > 0 && (
        <Section title="Share">
          <ListRow
            icon="share-outline"
            title="Share your progress"
            subtitle="A picture with your focus time and streak"
            onPress={shareProgress}
          />
        </Section>
      )}

      <Text style={[styles.version, { color: colors.textMuted }]}>
        Nexara {Constants.expoConfig?.version ?? ''}
      </Text>

      {totalSessions > 0 && (
        <ViewShot ref={shotRef} options={{ format: 'png', quality: 1 }} style={styles.hiddenShot}>
          <View aria-hidden style={[styles.shot, { backgroundColor: colors.background }]}>
            <View style={{ backgroundColor: colors.highlight }}>
              <Text style={[styles.shotTotal, { color: colors.onHighlight }]}>{focusTime}</Text>
            </View>
            <Text style={[styles.shotLine, { color: colors.text }]}>
              of focused study{streak > 1 ? `, ${streak} days in a row` : ''}
            </Text>
            <Text style={[styles.shotName, { color: colors.textSecondary }]}>Nexara</Text>
          </View>
        </ViewShot>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACE.lg, marginBottom: SPACE.gutter },
  photo: { width: 72, height: 72, borderRadius: 36 },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 24, ...HEADING },
  who: { flex: 1 },
  name: { fontSize: TYPE.screen, lineHeight: 36, ...SCREEN_TITLE },
  about: { fontSize: TYPE.body, lineHeight: 21 },
  label: { fontSize: TYPE.body, fontWeight: '600', marginTop: SPACE.gutter, marginBottom: SPACE.sm },
  swatches: { flexDirection: 'row', gap: SPACE.sm },
  swatch: { flex: 1, height: 48, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  version: { fontSize: TYPE.caption, marginTop: SPACE.xl },
  hiddenShot: { position: 'absolute', left: -2000, top: 0 },
  shot: { width: 360, paddingVertical: 48 },
  shotTotal: { fontSize: 64, lineHeight: 80, paddingLeft: 32, ...HEADING },
  shotLine: { fontSize: 18, paddingHorizontal: 32, marginTop: SPACE.md },
  shotName: { fontSize: 15, paddingHorizontal: 32, marginTop: 40 },
});
