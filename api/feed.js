// Reads one article feed for the web app. A browser can't read the feeds itself, because the
// feeds don't allow other sites to. Only the feeds Nexara lists are served, so this can't be
// used to fetch anything else.
const FEEDS = require('../src/constants/feedSources.json');

const MAX_ITEMS = 15;
const MAX_LENGTH = 5_000_000;
const KEEP_FOR = 'public, s-maxage=1800, stale-while-revalidate=86400';

/** Some feeds carry every post ever written. Keeps the newest few, which come first. */
function trimFeed(xml, max = MAX_ITEMS) {
  const tag = /<item[\s>]/.test(xml) ? 'item' : 'entry';
  const start = new RegExp(`<${tag}[\\s>]`, 'g');
  let count = 0;
  let found;
  while ((found = start.exec(xml))) {
    count += 1;
    if (count > max) return xml.slice(0, found.index) + (tag === 'item' ? '</channel></rss>' : '</feed>');
  }
  return xml;
}

async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).send('Only GET is supported');
  }
  const url = req.query && typeof req.query.url === 'string' ? req.query.url : '';
  if (!FEEDS.some((feed) => feed.url === url)) return res.status(400).send('Unknown feed');

  try {
    const answer = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; FeedReader/1.0)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!answer.ok) throw new Error(`The feed answered ${answer.status}`);
    const xml = await answer.text();
    if (xml.length > MAX_LENGTH || !/<rss|<feed/.test(xml.slice(0, 4000))) throw new Error('Not a feed');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', KEEP_FOR);
    return res.status(200).send(trimFeed(xml));
  } catch {
    // Tried again after a couple of minutes, so one bad moment doesn't hide a feed for half an hour.
    res.setHeader('Cache-Control', 'public, s-maxage=120');
    return res.status(502).send('The feed could not be read');
  }
}

module.exports = handler;
module.exports.trimFeed = trimFeed;
