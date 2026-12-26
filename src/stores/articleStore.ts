import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Article, ArticleCategory } from '../types/article';
import { BUILT_IN_ARTICLES, isBuiltIn } from '../data/fallbackArticles';
import { mergeArticles } from '../services/articleMergeService';
import { FEED_SOURCES, fetchAllArticles } from '../services/rssService';

const CACHE_DURATION_MS = 30 * 60 * 1000;
const MIN_REFRESH_GAP_MS = 5000;

interface ArticleState {
  articles: Article[];
  isLoading: boolean;
  error: string | null;
  lastFetched: number | null;
  selectedCategory: ArticleCategory;
  fetchArticles: () => Promise<void>;
  refreshArticles: () => Promise<void>;
  setCategory: (category: ArticleCategory) => void;
  resetArticles: () => void;
}

function resolveArticles(remote: Article[]): Article[] {
  return mergeArticles(remote, BUILT_IN_ARTICLES);
}

/** Saved articles from sites that couldn't be reached this time. */
function savedFromMissing(saved: Article[], remote: Article[]): Article[] {
  const reached = new Set(remote.map((a) => a.source));
  return saved.filter((a) => FEED_SOURCES.some((f) => f.name === a.source) && !reached.has(a.source));
}

let inFlightFetch: Promise<void> | null = null;

export const useArticleStore = create<ArticleState>()(
  persist(
    (set, get) => ({
      articles: BUILT_IN_ARTICLES,
      isLoading: false,
      error: null,
      lastFetched: null,
      selectedCategory: 'all',

      fetchArticles: async () => {
        const { lastFetched, isLoading } = get();
        const now = Date.now();

        if (isLoading && inFlightFetch) {
          return inFlightFetch;
        }

        if (lastFetched && now - lastFetched < CACHE_DURATION_MS) {
          return;
        }

        if (inFlightFetch) {
          return inFlightFetch;
        }

        set({ isLoading: true, error: null });

        inFlightFetch = (async () => {
          try {
            const remote = await fetchAllArticles();
            if (remote.length === 0) throw new Error('No feed could be read');
            set({
              articles: resolveArticles([...remote, ...savedFromMissing(get().articles, remote)]),
              isLoading: false,
              lastFetched: Date.now(),
              error: null,
            });
          } catch (e) {
            // Keeps what was downloaded earlier, so going offline loses nothing.
            set({ isLoading: false, error: e instanceof Error ? e.message : 'Failed to fetch' });
          } finally {
            inFlightFetch = null;
          }
        })();

        return inFlightFetch;
      },

      refreshArticles: async () => {
        const { lastFetched } = get();
        const now = Date.now();
        if (lastFetched && now - lastFetched < MIN_REFRESH_GAP_MS) {
          return;
        }
        set({ lastFetched: null });
        await get().fetchArticles();
      },

      setCategory: (category) => set({ selectedCategory: category }),

      resetArticles: () =>
        set({
          articles: BUILT_IN_ARTICLES,
          isLoading: false,
          error: null,
          lastFetched: null,
          selectedCategory: 'all',
        }),
    }),
    {
      name: 'article-store',
      storage: createJSONStorage(() => AsyncStorage),
      merge: (persisted, current) => {
        const stored = persisted as { articles?: Article[]; lastFetched?: number | null } | undefined;
        return {
          ...current,
          // Built-in ones come from the app, so an update can fix their links.
          articles: resolveArticles((stored?.articles ?? []).filter((a) => !isBuiltIn(a))),
          lastFetched: stored?.lastFetched ?? null,
        };
      },
      partialize: (state) => ({
        articles: state.articles,
        lastFetched: state.lastFetched,
      }),
    },
  ),
);
