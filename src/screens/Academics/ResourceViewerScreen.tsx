import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Platform, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Sharing from 'expo-sharing';
import { PdfViewer } from '../../components/PdfViewer';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconButton } from '../../components/ui/IconButton';
import { Text } from '../../components/ui/Text';
import { RootScreenProps } from '../../navigation/types';
import { openSavedFile } from '../../services/resourceFiles';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Alert } from '../../utils/alert';

type Props = RootScreenProps<'ResourceViewer'>;

const isWeb = Platform.OS === 'web';

export function ResourceViewerScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { title, type } = route.params;
  const saved = route.params.localUri;
  const [localUri, setLocalUri] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    let release = () => {};
    let left = false;
    openSavedFile(saved)
      .then((file) => {
        if (left) file.release();
        else {
          release = file.release;
          setLocalUri(file.uri);
        }
      })
      .catch(() => setStatus('failed'));
    return () => {
      left = true;
      release();
    };
  }, [saved]);
  const needsPdfApp = type === 'pdf' && Platform.OS === 'android';

  const markReady = () => setStatus((s) => (s === 'failed' ? s : 'ready'));
  const markFailed = () => setStatus('failed');

  const shareFile = async () => {
    if (isWeb) {
      const link = document.createElement('a');
      link.href = localUri;
      link.download = title;
      link.click();
      return;
    }
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(
          localUri,
          type === 'pdf' ? { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' } : undefined,
        );
      } else {
        await Share.share({ message: title, url: localUri });
      }
    } catch {
      Alert.alert('Could not share this file', 'It may no longer be on this device. Go back and add it again.');
    }
  };

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <View style={[styles.bar, { borderBottomColor: colors.border }]}>
        <IconButton icon="close" label="Close" onPress={() => navigation.goBack()} />
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        <IconButton
          icon={isWeb ? 'download-outline' : 'share-outline'}
          label={isWeb ? 'Download' : 'Share'}
          onPress={() => void shareFile()}
          disabled={status === 'failed'}
        />
      </View>

      {needsPdfApp ? (
        <View style={styles.message}>
          <EmptyState
            title="Read this in a PDF app"
            body="Android can't show PDFs inside Nexara. Send it to a PDF app on this phone to read it."
            action={{ label: 'Send to a PDF app', onPress: () => void shareFile() }}
          />
        </View>
      ) : status === 'failed' ? (
        <View style={styles.message}>
          <EmptyState
            title="This file could not be opened"
            body={
              isWeb
                ? 'This file is no longer in this browser. Delete it from Resources and add it again.'
                : 'It may no longer be on this device. If trying again does not help, delete it from Resources and add it again.'
            }
            action={
              isWeb
                ? { label: 'Back to resources', onPress: () => navigation.goBack() }
                : { label: 'Try again', onPress: () => setStatus('loading') }
            }
          />
        </View>
      ) : (
        <View style={styles.flex}>
          {!localUri ? null : type === 'image' ? (
            <Image
              source={{ uri: localUri }}
              accessibilityLabel={title}
              onLoad={markReady}
              onError={markFailed}
              style={styles.flex}
              resizeMode="contain"
            />
          ) : (
            <PdfViewer uri={localUri} onLoad={markReady} onError={markFailed} />
          )}
          {status === 'loading' && (
            <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
              <ActivityIndicator size="large" color={colors.text} accessibilityLabel="Opening file" />
            </View>
          )}
        </View>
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
  center: { alignItems: 'center', justifyContent: 'center' },
});
