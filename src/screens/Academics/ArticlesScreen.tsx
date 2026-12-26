import React, { useCallback, useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArticleCard } from '../../components/ui/ArticleCard';
import { Choices } from '../../components/ui/Choices';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconButton } from '../../components/ui/IconButton';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Text } from '../../components/ui/Text';
import { StudyStackParamList } from '../../navigation/types';
import { getArticleKey } from '../../services/articleMergeService';
import { useArticleStore } from '../../stores/articleStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { ARTICLE_CATEGORIES, Article, CATEGORY_LABELS } from '../../types/article';
import { Alert } from '../../utils/alert';
import { isValidArticleUrl } from '../../utils/articleUrl';

type Props = NativeStackScreenProps<StudyStackParamList, 'Articles'>;

const CATEGORY_OPTIONS = ARTICLE_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }));

export function ArticlesScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const articles = useArticleStore((s) => s.articles);
  const isLoading = useArticleStore((s) => s.isLoading);
  const selectedCategory = useArticleStore((s) => s.selectedCategory);
  const refreshArticles = useArticleStore((s) => s.refreshArticles);
  const setCategory = useArticleStore((s) => s.setCategory);

  const shown = useMemo(
    () => (selectedCategory === 'all' ? articles : articles.filter((a) => a.category === selectedCategory)),
    [articles, selectedCategory],
  );

  const failed = useArticleStore((s) => s.error !== null);

  useEffect(() => {
    void useArticleStore.getState().fetchArticles();
  }, []);

  const openArticle = useCallback(
    (article: Article) => {
      if (!isValidArticleUrl(article.url)) {
        Alert.alert('This article has no working link', 'Choose another article, or refresh the list.');
        return;
      }
      navigation.navigate('ArticleViewer', { url: article.url.trim(), title: article.title });
    },
    [navigation],
  );

  const categories = (
    <Choices label="Topic" options={CATEGORY_OPTIONS} value={selectedCategory} onChange={setCategory} />
  );

  const header = (
    <>
      <ScreenHeader
        title="Articles"
        onBack={() => navigation.goBack()}
        right={
          <IconButton
            icon="refresh"
            label="Refresh articles"
            onPress={() => void refreshArticles()}
            disabled={isLoading}
          />
        }
      />
      {width >= 640 ? (
        categories
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
          contentContainerStyle={styles.categoryContent}
        >
          {categories}
        </ScrollView>
      )}
      {isLoading ? (
        <View style={styles.loading} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.text} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading new articles</Text>
        </View>
      ) : failed ? (
        <View style={styles.failed} accessibilityLiveRegion="polite">
          <EmptyState
            title="New articles could not be loaded"
            body="The ones below were saved earlier or come with Nexara. Check your connection, then try again."
            action={{ label: 'Try again', onPress: () => void refreshArticles() }}
          />
        </View>
      ) : null}
    </>
  );

  return (
    <ScreenWrapper scroll={false} style={styles.screen}>
      <FlatList
        data={shown}
        keyExtractor={getArticleKey}
        renderItem={({ item }) => <ArticleCard article={item} onPress={openArticle} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isLoading ? null : <EmptyState title="Nothing on this topic yet" body="Choose another topic." />
        }
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={Platform.OS !== 'web'}
        // The line above the list shows progress, so the pull spinner doesn't have to.
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => void refreshArticles()} tintColor={colors.text} />
        }
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  // The list pads itself, so rows can scroll to the edges of the screen.
  screen: { padding: 0, paddingBottom: 0 },
  content: { padding: SPACE.gutter, paddingBottom: 48 },
  categoryScroll: { marginHorizontal: -SPACE.gutter, flexGrow: 0 },
  categoryContent: { paddingHorizontal: SPACE.gutter },
  loading: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginTop: SPACE.lg },
  loadingText: { fontSize: TYPE.caption },
  failed: { marginTop: SPACE.md },
});
