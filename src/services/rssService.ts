import { Platform } from 'react-native';
import { XMLParser } from 'fast-xml-parser';
import feedSources from '../constants/feedSources.json';
import { Article, ArticleCategory, FeedSource } from '../types/article';

/**
 * A browser can't read the feeds itself, because the feeds don't allow other sites to.
 * It asks Nexara's own server first (api/feed.js), then a public relay.
 */
const WEB_READERS = [
  (url: string) => `/api/feed?url=${encodeURIComponent(url)}`,
  (url: string) => `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
];

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  allowBooleanAttributes: true,
});

/** Kept as data so the server reads the same list. */
export const FEED_SOURCES = feedSources as FeedSource[];

interface RawRssItem {
  guid?: string | { '#text'?: string };
  id?: string;
  link?: string | { '@_href'?: string; '#text'?: string };
  title?: string | { '#text'?: string };
  description?: string;
  summary?: string;
  'content:encoded'?: string;
  pubDate?: string;
  published?: string;
  updated?: string;
  'media:content'?: { '@_url'?: string };
  enclosure?: { '@_url'?: string };
  'media:thumbnail'?: { '@_url'?: string };
}

const stripHtml = (html: string): string =>
  html.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, ' ').trim().slice(0, 220);

const readText = (value: string | { '#text'?: string } | undefined): string => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value['#text'] ?? '';
};

const readLink = (value: RawRssItem['link']): string => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value['@_href'] ?? value['#text'] ?? '';
};

const readGuid = (value: RawRssItem['guid'] | RawRssItem['id']): string => {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  return (value['#text'] ?? '').trim();
};

const buildArticleId = (item: RawRssItem, source: FeedSource, index: number): string => {
  const guid = readGuid(item.guid) || readGuid(item.id);
  const link = readLink(item.link);
  if (guid) return guid;
  if (link) return link;
  return `${source.name}-${index}`;
};

const looksLikeFeed = (text: string): boolean => text.includes('<rss') || text.includes('<feed');

/** A relay may wrap the feed in JSON, and may send it as base64. Returns the feed, or null. */
export function unwrapFeed(text: string): string | null {
  let body = text;
  if (text.trimStart().startsWith('{')) {
    try {
      const json = JSON.parse(text) as { contents?: unknown };
      if (typeof json.contents !== 'string') return null;
      body = json.contents;
    } catch {
      return null;
    }
  }
  const packed = /^data:[^,]*;base64,/.exec(body);
  if (packed) {
    try {
      const bytes = Uint8Array.from(atob(body.slice(packed[0].length)), (c) => c.charCodeAt(0));
      body = new TextDecoder().decode(bytes);
    } catch {
      return null;
    }
  }
  return looksLikeFeed(body) ? body : null;
}

const fetchXml = async (url: string): Promise<string> => {
  if (Platform.OS !== 'web') {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Nexara/1.0 RSS Reader' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Failed: ${res.status}`);
    return res.text();
  }

  let lastError: Error = new Error('The feed could not be read');
  for (const buildUrl of WEB_READERS) {
    try {
      const res = await fetch(buildUrl(url), { signal: AbortSignal.timeout(10000) });
      if (!res.ok) continue;
      const feed = unwrapFeed(await res.text());
      if (feed) return feed;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
    }
  }
  throw lastError;
};

const parseItems = (xml: string, source: FeedSource): Article[] => {
  const parsed = parser.parse(xml) as {
    rss?: { channel?: { item?: RawRssItem | RawRssItem[] } };
    feed?: { entry?: RawRssItem | RawRssItem[]; item?: RawRssItem | RawRssItem[] };
  };

  const channel = parsed?.rss?.channel ?? parsed?.feed;
  if (!channel) return [];

  const feedChannel = channel as { item?: RawRssItem | RawRssItem[]; entry?: RawRssItem | RawRssItem[] };

  const rawItems: RawRssItem[] = Array.isArray(feedChannel.item)
    ? feedChannel.item
    : feedChannel.item
      ? [feedChannel.item]
      : Array.isArray(feedChannel.entry)
        ? feedChannel.entry
        : feedChannel.entry
          ? [feedChannel.entry]
          : [];

  return rawItems.map((item, index) => ({
    id: buildArticleId(item, source, index),
    title: readText(item.title).trim(),
    description: stripHtml(String(item.description ?? item.summary ?? item['content:encoded'] ?? '')),
    url: readLink(item.link),
    imageUrl:
      item?.['media:content']?.['@_url'] ??
      item?.enclosure?.['@_url'] ??
      item?.['media:thumbnail']?.['@_url'] ??
      null,
    publishedAt: new Date(item.pubDate ?? item.published ?? item.updated ?? Date.now()).toISOString(),
    source: source.name,
    category: source.category as Exclude<ArticleCategory, 'all'>,
  }));
};

export const fetchAllArticles = async (): Promise<Article[]> => {
  const results = await Promise.allSettled(
    FEED_SOURCES.map(async (source) => {
      const xml = await fetchXml(source.url);
      return parseItems(xml, source);
    }),
  );

  const all = results
    .filter((r): r is PromiseFulfilledResult<Article[]> => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .filter((a) => a.title && a.url);

  const seen = new Set<string>();
  return all
    .filter((a) => {
      if (seen.has(a.url)) return false;
      seen.add(a.url);
      return true;
    })
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
};
