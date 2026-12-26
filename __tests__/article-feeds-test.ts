import { FEED_SOURCES, unwrapFeed } from '../src/services/rssService';

type Handler = ((req: unknown, res: unknown) => Promise<unknown>) & {
  trimFeed: (xml: string, max?: number) => string;
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const handler = require('../api/feed.js') as Handler;

const RSS = (items: number) =>
  `<?xml version="1.0"?><rss><channel><title>T</title>${Array.from({ length: items }, (_, i) => `<item><title>Post ${i}</title></item>`).join('')}</channel></rss>`;

function ask(url: string | undefined, method = 'GET') {
  const res = {
    code: 0,
    body: '',
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
    status(code: number) {
      this.code = code;
      return this;
    },
    send(body: string) {
      this.body = body;
      return this;
    },
  };
  return handler({ method, query: { url } }, res).then(() => res);
}

describe('reading article feeds on the web', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('reads a plain feed, a wrapped one and a base64 one', () => {
    const feed = RSS(1);
    expect(unwrapFeed(feed)).toBe(feed);
    expect(unwrapFeed(JSON.stringify({ contents: feed }))).toBe(feed);
    const packed = `data:application/rss+xml; charset=UTF-8;base64,${btoa(feed)}`;
    expect(unwrapFeed(JSON.stringify({ contents: packed }))).toBe(feed);
  });

  it('refuses anything that is not a feed', () => {
    expect(unwrapFeed('<!doctype html><html></html>')).toBeNull();
    expect(unwrapFeed(JSON.stringify({ error: 'blocked' }))).toBeNull();
    expect(unwrapFeed('{not json')).toBeNull();
  });

  it('only serves feeds on the list', async () => {
    const fetched = jest.fn();
    globalThis.fetch = fetched as unknown as typeof fetch;
    expect((await ask('https://example.com/private')).code).toBe(400);
    expect((await ask(undefined)).code).toBe(400);
    expect((await ask(FEED_SOURCES[0].url, 'POST')).code).toBe(405);
    expect(fetched).not.toHaveBeenCalled();
  });

  it('passes a listed feed on, keeping the newest items', async () => {
    globalThis.fetch = jest.fn(async () => ({ ok: true, text: async () => RSS(40) })) as unknown as typeof fetch;
    const res = await ask(FEED_SOURCES[0].url);
    expect(res.code).toBe(200);
    expect(res.body.match(/<item>/g)).toHaveLength(15);
    expect(res.body.endsWith('</channel></rss>')).toBe(true);
    expect(res.body).toContain('Post 0');
  });

  it('says so when a feed is down or sends a web page', async () => {
    globalThis.fetch = jest.fn(async () => ({ ok: false, status: 503, text: async () => '' })) as unknown as typeof fetch;
    expect((await ask(FEED_SOURCES[0].url)).code).toBe(502);
    globalThis.fetch = jest.fn(async () => ({ ok: true, text: async () => '<html></html>' })) as unknown as typeof fetch;
    expect((await ask(FEED_SOURCES[0].url)).code).toBe(502);
  });

  it('leaves a short feed and an Atom feed whole', () => {
    expect(handler.trimFeed(RSS(3))).toBe(RSS(3));
    const atom = `<feed>${'<entry><title>A</title></entry>'.repeat(20)}</feed>`;
    const cut = handler.trimFeed(atom);
    expect(cut.match(/<entry>/g)).toHaveLength(15);
    expect(cut.endsWith('</feed>')).toBe(true);
  });
});
