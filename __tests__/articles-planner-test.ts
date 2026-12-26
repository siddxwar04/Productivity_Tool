import { isBlockDone } from '../src/services/planner/plannerUtils';
import { fetchAllArticles } from '../src/services/rssService';
import { useArticleStore } from '../src/stores/articleStore';
import { usePlannerStore } from '../src/stores/plannerStore';
import { Article } from '../src/types/article';

jest.mock('../src/services/rssService', () => ({
  fetchAllArticles: jest.fn(),
  FEED_SOURCES: [{ name: 'Example' }],
}));
const fetchMock = jest.mocked(fetchAllArticles);

const article: Article = {
  id: 'a1',
  title: 'Downloaded',
  description: '',
  url: 'https://example.com/a1',
  imageUrl: null,
  publishedAt: '2026-01-01T00:00:00.000Z',
  source: 'Example',
  category: 'studytips',
};

describe('articles', () => {
  it('keep what was downloaded when a later refresh finds nothing', async () => {
    fetchMock.mockResolvedValueOnce([article]);
    await useArticleStore.getState().refreshArticles();
    expect(useArticleStore.getState().articles[0].title).toBe('Downloaded');

    useArticleStore.setState({ lastFetched: null });
    fetchMock.mockResolvedValueOnce([]);
    await useArticleStore.getState().refreshArticles();
    expect(useArticleStore.getState().articles[0].title).toBe('Downloaded');
    expect(useArticleStore.getState().error).not.toBeNull();
  });
});

describe('planner blocks', () => {
  const block = {
    id: 'b',
    title: 'Maths',
    dayOfWeek: 0,
    startHour: 9,
    startMinute: 0,
    durationMinutes: 60,
    color: '#000',
    completed: true,
    completedOn: '2026-03-04', // a Wednesday
  };

  it('stay done until Sunday and start fresh on Monday', () => {
    expect(isBlockDone(block, '2026-03-04')).toBe(true);
    expect(isBlockDone(block, '2026-03-08')).toBe(true);
    expect(isBlockDone(block, '2026-03-09')).toBe(false);
  });

  it('can be marked done and undone', () => {
    usePlannerStore.setState({ blocks: [{ ...block, completed: false, completedOn: undefined }] });
    usePlannerStore.getState().toggleBlockComplete('b');
    expect(isBlockDone(usePlannerStore.getState().blocks[0])).toBe(true);
    usePlannerStore.getState().toggleBlockComplete('b');
    expect(isBlockDone(usePlannerStore.getState().blocks[0])).toBe(false);
  });
});
