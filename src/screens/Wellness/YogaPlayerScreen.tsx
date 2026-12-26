import React, { createElement, useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE } from '../../theme/tokens';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { ProgressStackParamList } from '../../navigation/types';
import { getYouTubeEmbedUrl } from '../../services/wellnessVideos';
import { Alert } from '../../utils/alert';

type Props = NativeStackScreenProps<ProgressStackParamList, 'YogaPlayer'>;

/** An iframe never reports a failed load, so browsers are asked directly. Undefined on phones. */
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

export function YogaPlayerScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { videoId, title } = route.params;
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(isOffline);
  const embedUrl = getYouTubeEmbedUrl(videoId);

  const openInYouTube = () => {
    Linking.openURL(`https://www.youtube.com/watch?v=${videoId}`).catch(() =>
      Alert.alert("Couldn't open YouTube", 'Check your connection, then try again.'),
    );
  };

  return (
    <ScreenWrapper>
      <ScreenHeader title={title} onBack={() => navigation.goBack()} />
      {failed ? (
        <EmptyState
          title="The video didn't load"
          body="It plays from YouTube, so it needs an internet connection. Check yours, then try again."
          action={{
            label: 'Try again',
            onPress: () => {
              setLoading(true);
              setFailed(isOffline());
            },
          }}
        />
      ) : (
        <>
          <View style={[styles.player, { backgroundColor: colors.surfaceSecondary }]}>
            {Platform.OS === 'web' ? (
              createElement('iframe', {
                src: embedUrl,
                title,
                allow: 'fullscreen; encrypted-media; picture-in-picture',
                allowFullScreen: true,
                onLoad: () => setLoading(false),
                style: { width: '100%', height: '100%', border: 'none', display: 'block' },
              })
            ) : (
              <WebView
                source={{ uri: embedUrl }}
                style={styles.video}
                onLoadEnd={() => setLoading(false)}
                onError={() => setFailed(true)}
                allowsFullscreenVideo
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
                javaScriptEnabled
                domStorageEnabled
              />
            )}
            {loading && (
              <View style={[styles.loading, { backgroundColor: colors.surfaceSecondary }]}>
                <ActivityIndicator color={colors.text} accessibilityLabel="Loading video" />
              </View>
            )}
          </View>
          <Button title="Open in YouTube" variant="secondary" onPress={openInYouTube} style={styles.open} />
        </>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  player: { width: '100%', aspectRatio: 16 / 9, borderRadius: RADIUS.control, overflow: 'hidden' },
  video: { flex: 1, backgroundColor: 'transparent' },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  open: { marginTop: SPACE.lg },
});
