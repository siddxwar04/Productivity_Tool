import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE } from '../../theme/tokens';
import { Choices } from '../../components/ui/Choices';
import { EmptyState } from '../../components/ui/EmptyState';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { ProgressStackParamList } from '../../navigation/types';
import {
  getYouTubeThumbnail,
  WELLNESS_VIDEO_CATEGORIES,
  WELLNESS_VIDEOS,
  WellnessVideoCategory,
} from '../../services/wellnessVideos';

type Props = NativeStackScreenProps<ProgressStackParamList, 'Yoga'>;
type Filter = WellnessVideoCategory | 'All';

const FILTERS = (['All', ...WELLNESS_VIDEO_CATEGORIES] as Filter[]).map((value) => ({ value, label: value }));

function Thumbnail({ videoId, onLoad, onError }: { videoId: string; onLoad: () => void; onError: () => void }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  return (
    <View style={[styles.thumb, { backgroundColor: colors.surfaceSecondary }]}>
      {failed ? (
        <Ionicons name="videocam-outline" size={20} color={colors.textMuted} />
      ) : (
        <Image
          source={{ uri: getYouTubeThumbnail(videoId) }}
          style={styles.image}
          resizeMode="cover"
          onLoad={onLoad}
          onError={() => {
            setFailed(true);
            onError();
          }}
        />
      )}
    </View>
  );
}

export function YogaScreen({ navigation }: Props) {
  const [filter, setFilter] = useState<Filter>('All');
  // Pictures come from the same place as the videos, so they show whether YouTube can be reached.
  const [reached, setReached] = useState<boolean | null>(null);
  const [attempt, setAttempt] = useState(0);

  const videos = filter === 'All' ? WELLNESS_VIDEOS : WELLNESS_VIDEOS.filter((v) => v.category === filter);

  return (
    <ScreenWrapper>
      <ScreenHeader
        title="Yoga and meditation"
        subtitle="Free videos from YouTube. They need an internet connection."
        onBack={() => navigation.goBack()}
      />
      {reached === false && (
        <EmptyState
          title="Can't reach YouTube"
          body="The videos won't play until you're back online. Check your connection, then try again."
          action={{
            label: 'Try again',
            onPress: () => {
              setReached(null);
              setAttempt((n) => n + 1);
            },
          }}
        />
      )}
      <Choices label="Kind of video" options={FILTERS} value={filter} onChange={setFilter} />
      <View style={styles.list}>
        {videos.map((video) => (
          <ListRow
            key={`${video.id}-${attempt}`}
            leading={
              <Thumbnail
                videoId={video.videoId}
                onLoad={() => setReached(true)}
                onError={() => setReached((known) => known ?? false)}
              />
            }
            title={video.title}
            subtitle={`${video.channel}, ${video.duration}`}
            onPress={() => navigation.navigate('YogaPlayer', { videoId: video.videoId, title: video.title })}
          />
        ))}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: SPACE.md },
  thumb: {
    width: 96,
    height: 54,
    borderRadius: RADIUS.mark,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
});
