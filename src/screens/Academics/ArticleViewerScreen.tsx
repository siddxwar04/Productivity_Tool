import React, { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconButton } from '../../components/ui/IconButton';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Text } from '../../components/ui/Text';
import { RootScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { isValidArticleUrl, normalizeArticleUrl } from '../../utils/articleUrl';

type Props = RootScreenProps<'ArticleViewer'>;

type NativeWebViewProps = {
  ref?: React.Ref<{ reload: () => void }>;
  source: { uri: string };
  onLoadProgress: (event: { nativeEvent: { progress: number } }) => void;
  onLoadStart: () => void;
  onLoadEnd: () => void;
  onError: () => void;
  onHttpError: (event: { nativeEvent: { statusCode: number } }) => void;
};

const isWeb = Platform.OS === 'web';

const NativeWebView = isWeb
  ? null
  : (require('react-native-webview').WebView as React.ComponentType<NativeWebViewProps>);

const canShare = !isWeb || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

type Problem = 'link' | 'connection' | 'removed' | null;

function problemBeforeLoading(url: string): Problem {
  if (!isValidArticleUrl(url)) return 'link';
  return isWeb && !navigator.onLine ? 'connection' : null;
}

export function ArticleViewerScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { title } = route.params;
  const url = normalizeArticleUrl(route.params.url);
  const [problem, setProblem] = useState(() => problemBeforeLoading(url));
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const webRef = useRef<{ reload: () => void }>(null);

  const reload = () => {
    setProblem(problemBeforeLoading(url));
    setLoading(true);
    setProgress(0);
    if (webRef.current) webRef.current.reload();
    // A page from another site can't be reloaded from here, so load it again.
    else setAttempt((n) => n + 1);
  };

  // On web this opens a new tab. Rejections mean no browser could be opened.
  const openInBrowser = () => void Linking.openURL(url).catch(() => setProblem('link'));

  // Rejects when the share sheet is closed, which needs no message.
  const share = () => void Share.share({ message: `${title}\n${url}` }).catch(() => {});

  const goBack = () => navigation.goBack();
  const openLabel = isWeb ? 'Open in new tab' : 'Open in browser';

  const messages = {
    link: {
      title: 'This article has no working link',
      body: 'Go back and choose another article.',
      action: { label: 'Back to articles', onPress: goBack },
    },
    connection: {
      title: 'This article could not be loaded',
      body: 'Check your connection, then try again.',
      action: { label: 'Try again', onPress: reload },
    },
    removed: {
      title: 'This page no longer exists',
      body: 'The site has moved or deleted it. Go back and choose another article.',
      action: { label: 'Back to articles', onPress: goBack },
    },
  };

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <View style={[styles.bar, { borderBottomColor: colors.border }]}>
        <IconButton icon="close" label="Close" onPress={goBack} />
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        {problem !== 'link' && (
          <>
            <IconButton icon="refresh" label="Reload" onPress={reload} />
            {canShare && <IconButton icon="share-outline" label="Share" onPress={share} />}
            {!isWeb && <IconButton icon="open-outline" label={openLabel} onPress={openInBrowser} />}
          </>
        )}
      </View>

      {problem ? (
        <View style={styles.message}>
          <EmptyState {...messages[problem]} />
        </View>
      ) : NativeWebView ? (
        <>
          {loading && <ProgressBar progress={progress} height={3} />}
          <NativeWebView
            key={attempt}
            ref={webRef}
            source={{ uri: url }}
            onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            onError={() => setProblem('connection')}
            onHttpError={({ nativeEvent }) => {
              if (nativeEvent.statusCode === 404 || nativeEvent.statusCode === 410) setProblem('removed');
            }}
          />
        </>
      ) : (
        <>
          <View style={[styles.blankNote, { borderBottomColor: colors.border }]}>
            <Text style={[styles.blankText, { color: colors.textSecondary }]}>
              Blank page? Some sites only open in their own tab.
            </Text>
            <Button title={openLabel} variant="secondary" onPress={openInBrowser} />
          </View>
          <View style={styles.flex}>
            <iframe
              key={attempt}
              src={url}
              title={title}
              // Lets the page work, but not take over the tab Nexara is in.
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              onLoad={() => setLoading(false)}
              // Pages that set no background expect the browser's white, even in dark mode.
              style={{ flex: 1, width: '100%', border: 'none', backgroundColor: loading ? undefined : 'white' }}
            />
            {loading && (
              <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
                <ActivityIndicator size="large" color={colors.text} accessibilityLabel="Loading article" />
              </View>
            )}
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.sm,
    borderBottomWidth: 1,
  },
  title: { flex: 1, fontSize: TYPE.body, fontWeight: '600' },
  message: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: SPACE.gutter },
  blankNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    paddingHorizontal: SPACE.gutter,
    paddingVertical: SPACE.sm,
    borderBottomWidth: 1,
  },
  blankText: { flex: 1, fontSize: TYPE.caption, lineHeight: 18 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
