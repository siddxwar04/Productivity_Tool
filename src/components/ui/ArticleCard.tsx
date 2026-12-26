import React, { memo, useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { isBuiltIn } from '../../data/fallbackArticles';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/tokens';
import { Article } from '../../types/article';
import { Text } from './Text';

interface ArticleCardProps {
  article: Article;
  onPress: (article: Article) => void;
}

function publishedLabel(iso: string): string {
  const hours = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  if (hours < 24 * 7) return `${Math.floor(hours / 24)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function byline(article: Article): string {
  return isBuiltIn(article) ? article.source : `${article.source} · ${publishedLabel(article.publishedAt)}`;
}

function ArticleCardComponent({ article, onPress }: ArticleCardProps) {
  const { colors } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = article.imageUrl && !imageFailed;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={() => onPress(article)}
      activeOpacity={0.6}
    >
      <View style={styles.text}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={3}>
          {article.title}
        </Text>
        {!!article.description && (
          <Text style={[styles.detail, { color: colors.textSecondary }]} numberOfLines={2}>
            {article.description}
          </Text>
        )}
        <Text style={[styles.detail, { color: colors.textMuted }]} numberOfLines={1}>
          {byline(article)}
        </Text>
      </View>
      {showImage && (
        <Image
          source={{ uri: article.imageUrl! }}
          onError={() => setImageFailed(true)}
          style={[styles.image, { backgroundColor: colors.surfaceSecondary }]}
          resizeMode="cover"
        />
      )}
    </TouchableOpacity>
  );
}

export const ArticleCard = memo(ArticleCardComponent);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACE.lg, paddingVertical: SPACE.lg, borderBottomWidth: 1 },
  text: { flex: 1, gap: SPACE.xs },
  title: { fontSize: TYPE.body, lineHeight: 21, fontWeight: '600' },
  detail: { fontSize: TYPE.caption, lineHeight: 18 },
  image: { width: 72, height: 72, borderRadius: RADIUS.control },
});
