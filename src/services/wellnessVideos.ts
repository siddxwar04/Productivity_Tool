export type WellnessVideoCategory = 'Yoga' | 'Meditation' | 'Breathing';

export interface WellnessVideo {
  id: string;
  videoId: string;
  title: string;
  channel: string;
  category: WellnessVideoCategory;
  duration: string;
}

export const WELLNESS_VIDEO_CATEGORIES: WellnessVideoCategory[] = [
  'Yoga',
  'Meditation',
  'Breathing',
];

/**
 * Curated, free, publicly-embeddable YouTube yoga & meditation videos.
 * Played in-app via the YouTube embed URL inside a WebView (no API key/quota).
 * IDs reference well-known, high-view-count uploads from popular wellness channels.
 */
export const WELLNESS_VIDEOS: WellnessVideo[] = [
  {
    id: 'yoga-beginners',
    videoId: 'v7AYKMP6rOE',
    title: 'Yoga for complete beginners',
    channel: 'Yoga With Adriene',
    category: 'Yoga',
    duration: '20 min',
  },
  {
    id: 'yoga-anxiety-stress',
    videoId: 'hJbRpHZr_d0',
    title: 'Yoga for anxiety and stress',
    channel: 'Yoga With Adriene',
    category: 'Yoga',
    duration: '27 min',
  },
  {
    id: 'yoga-morning-flow',
    videoId: 'VaoV1PrYft4',
    title: 'Morning yoga for beginners',
    channel: 'SarahBethYoga',
    category: 'Yoga',
    duration: '10 min',
  },
  {
    id: 'yoga-bedtime',
    videoId: 'BiWDsfZ3zbo',
    title: 'Bedtime yoga',
    channel: 'Yoga With Adriene',
    category: 'Yoga',
    duration: '12 min',
  },
  {
    id: 'meditation-5min',
    videoId: 'inpok4MKVLM',
    title: '5-minute meditation you can do anywhere',
    channel: 'Goodful',
    category: 'Meditation',
    duration: '6 min',
  },
  {
    id: 'meditation-anxiety',
    videoId: 'O-6f5wQXSu8',
    title: '10-minute meditation for anxiety',
    channel: 'Goodful',
    category: 'Meditation',
    duration: '11 min',
  },
  {
    id: 'meditation-deep-relax',
    videoId: 'Jyy0ra2WcQQ',
    title: 'Deep relaxation',
    channel: 'The Honest Guys',
    category: 'Meditation',
    duration: '20 min',
  },
  {
    id: 'meditation-sleep',
    videoId: 'aEqlQvczMJQ',
    title: '10-minute meditation for sleep',
    channel: 'Goodful',
    category: 'Meditation',
    duration: '10 min',
  },
  {
    id: 'breathing-wim-hof',
    videoId: 'tybOi4hjZFQ',
    title: 'Wim Hof method breathing',
    channel: 'Wim Hof',
    category: 'Breathing',
    duration: '11 min',
  },
  {
    id: 'breathing-box',
    videoId: 'tEmt1Znux58',
    title: 'Box breathing',
    channel: 'Sunnybrook Hospital',
    category: 'Breathing',
    duration: '5 min',
  },
  {
    id: 'breathing-478',
    videoId: 'LiUnFJ8P4gM',
    title: '4-7-8 breathing',
    channel: 'Hands-On Meditation',
    category: 'Breathing',
    duration: '10 min',
  },
];

export function getYouTubeThumbnail(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}?rel=0`;
}
