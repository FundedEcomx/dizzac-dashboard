const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const INDEX = path.join(ROOT, 'supabase', 'functions', 'live-feed-fetch', 'index.ts');
const SCRATCH = '/Users/dylanos/.hermes/cache/scratch';

const OWNER = '11111111-1111-1111-1111-111111111111';
const DECOY_OWNER = '99999999-9999-9999-9999-999999999999';
const SHARED_SECRET = 'test-shared-secret';
const DB_KEY = 'test-db-key';

const FEED_A = `<rss version="2.0"><channel><title>HN</title>
<item><title>HN Story One</title><link>https://news.ycombinator.com/item/1</link><guid>hn1</guid>
<pubDate>Thu, 24 Dec 2026 23:00:00 +0000</pubDate><description>&lt;p&gt;HN summary one&lt;/p&gt;</description></item>
<item><title>HN Story Two</title><link>https://news.ycombinator.com/item/2</link><guid>hn2</guid>
<pubDate>Thu, 24 Dec 2026 22:00:00 +0000</pubDate><description>HN summary two</description></item>
</channel></rss>`;

const FEED_B = `<rss version="2.0"><channel><title>Techmeme</title>
<item><title>Techmeme Story One</title><link>https://www.techmeme.com/1</link><guid>tm1</guid>
<pubDate>Thu, 24 Dec 2026 21:00:00 -0500</pubDate><description>Techmeme summary one</description></item>
</channel></rss>`;

const FEED_C = `<rss version="2.0"><channel><title>TechCrunch AI</title>
<item><title>TechCrunch Story One</title><link>https://techcrunch.com/1</link><guid>tc1</guid>
<pubDate>Thu, 24 Dec 2026 20:00:00 +0000</pubDate><description>TechCrunch summary one</description></item>
</channel></rss>`;

function feedWithItems(prefix, count) {
  const items = Array.from({ length: count }, (_, i) =>
    '<item><title>' + prefix + ' ' + (i + 1) + '</title>' +
    '<link>https://example.com/' + prefix + '/' + (i + 1) + '</link>' +
    '<guid>' + prefix + '-' + (i + 1) + '</guid>' +
    '<pubDate>Thu, 24 Dec 2026 20:00:00 +0000</pubDate>' +
    '<description>' + prefix + ' summary ' + (i + 1) + '</description></item>'
  ).join('');
  return '<rss version="2.0"><channel><title>' + prefix + '</title>' + items + '</channel></rss>';
}

const FEED_BIG_A = feedWithItems('biga', 6);
const FEED_BIG_B = feedWithItems('bigb', 6);
const FEED_BIG_C = feedWithItems('bigc', 6);

function response(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

function writeModule() {
  // The deployable function is a single file with no imports.
  const index = fs.readFileSync(INDEX, 'utf8');
  fs.mkdirSync(SCRATCH, { recursive: true });
  const file = path.join(SCRATCH, 'live-feed-module-' + process.pid + '-' + Date.now() + '.ts');
  fs.writeFileSync(file, index);
  return file;
}

async function loadHandler(fetchImpl) {
  let captured = null;
  globalThis.fetch = fetchImpl;
  globalThis.Deno = {
    env: {
      get: key => ({
        SUPABASE_URL: 'https://ref.supabase.co',
        LIVE_FEED_SHARED_SECRET: SHARED_SECRET,
        LIVE_FEED_OWNER_ID: OWNER,
        SUPABASE_SECRET_KEYS: JSON.stringify({ default: DB_KEY }),
      })[key] || null,
    },
    serve: handler => { captured = handler; },
  };
  const file = writeModule();
  await import(path.resolve(file) + '?t=' + Date.now() + Math.random());
  return captured;
}

function mockFetch({
  btc = 38172,
  eth = 1212.8,
  sol = 47.5,
  changes = { btc: 3.5, eth: 1.7, sol: 6.2 },
  hnFeed = FEED_A,
  memFeed = FEED_B,
  tcFeed = FEED_C,
} = {}) {
  const calls = { inserts: [], deletes: 0, feeds: 0 };

  const impl = async (url, options = {}) => {
    const u = String(url);
    if (u.includes('coingecko.com')) {
      return response({
        bitcoin: { gbp: btc, gbp_24h_change: changes.btc },
        ethereum: { gbp: eth, gbp_24h_change: changes.eth },
        solana: { gbp: sol, gbp_24h_change: changes.sol },
      });
    }
    if (u.includes('/rest/v1/live_feed_events')) {
      if (options.method === 'DELETE') {
        calls.deletes++;
        return response([]);
      }
      calls.inserts.push(JSON.parse(options.body));
      const batch = calls.inserts[calls.inserts.length - 1];
      return response(batch);
    }
    if (u.includes('hnrss.org') || u.includes('techmeme.com') || u.includes('techcrunch.com')) {
      calls.feeds++;
      if (u.includes('hnrss.org')) return response(hnFeed);
      if (u.includes('techmeme.com')) return response(memFeed);
      return response(tcFeed);
    }
    return response({}, 404);
  };

  return { impl, calls };
}

function post(handler, token = SHARED_SECRET) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (token !== null) headers.set('X-Live-Feed-Token', token);
  return handler({
    method: 'POST',
    headers,
    // A decoy owner id in the body must be ignored.
    json: async () => ({ reason: 'test', owner_id: DECOY_OWNER }),
  });
}

test('Edge Function inserts source-faithful news and daily price rows, then purges', async () => {
  const mock = mockFetch({ sol: 47.5, changes: { btc: 3.5, eth: 1.7, sol: 6.2 } });
  const handler = await loadHandler(mock.impl);

  const res = await post(handler);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true, JSON.stringify(body));
  assert.equal(body.priceError, null);

  const rows = mock.calls.inserts.flat();
  assert.equal(rows.length, 6, 'expected 4 news + 1 daily + 1 move, got ' + rows.length);

  const news = rows.filter(r => r.event_type === 'news');
  assert.equal(news.length, 4, 'two items from HN, one from each of the other two feeds');
  assert.deepEqual(new Set(news.map(r => r.source)), new Set([
    'Hacker News (AI)', 'Techmeme', 'TechCrunch AI',
  ]));

  const hn = news.find(r => r.source === 'Hacker News (AI)');
  assert.equal(hn.headline, 'HN Story One');
  assert.equal(hn.summary, 'HN summary one', 'summary must come from the source, not be rewritten');
  assert.equal(hn.link, 'https://news.ycombinator.com/item/1');
  assert.equal(hn.external_id, 'hn1');
  assert.equal(hn.user_id, OWNER);
  assert.ok(rows.every(r => r.user_id === OWNER), 'owner must come from the function secret');
  assert.ok(!rows.some(r => r.user_id === DECOY_OWNER), 'owner id in the body must be ignored');

  const prices = rows.filter(r => r.event_type === 'price');
  const daily = prices.find(r => r.external_id.startsWith('daily:'));
  const move = prices.find(r => r.external_id.startsWith('move:solana:'));

  assert.ok(daily, 'daily price snapshot must exist');
  assert.match(daily.summary, /BTC/);
  assert.match(daily.summary, /ETH/);
  assert.match(daily.summary, /SOL/);
  assert.ok(move, '6.2% SOL move must alert');
  assert.equal(move.headline, 'SOL up 6.2% in 24h');
  assert.equal(move.meta.changePct, 6.2);

  assert.equal(mock.calls.deletes, 1, 'must purge rows older than 30 days');
});

test('news cap never drops the daily price row', async () => {
  const mock = mockFetch({
    hnFeed: FEED_BIG_A,
    memFeed: FEED_BIG_B,
    tcFeed: FEED_BIG_C,
    changes: { btc: 3.5, eth: 1.7, sol: 6.2 },
  });
  const handler = await loadHandler(mock.impl);

  const res = await post(handler);
  assert.equal(res.status, 200);

  const rows = mock.calls.inserts.flat();
  const news = rows.filter(r => r.event_type === 'news');
  assert.ok(news.length <= 15, 'news must be capped at 15, got ' + news.length);
  assert.ok(rows.some(r => r.external_id.startsWith('daily:')), 'daily price must survive the news cap');
  assert.ok(rows.some(r => r.external_id.startsWith('move:solana:')), 'SOL move must survive the news cap');
});

test('Edge Function rejects a missing or wrong shared secret', async () => {
  let calls = 0;
  const handler = await loadHandler(async () => { calls++; return response({}); });

  const wrong = await post(handler, 'wrong-token');
  assert.equal(wrong.status, 401);

  const missing = await post(handler, null);
  assert.equal(missing.status, 401);

  assert.equal(calls, 0, 'must not fetch any source or write anything');
});

test('Edge Function only accepts POST', async () => {
  const handler = await loadHandler(mockFetch().impl);
  const res = await handler({
    method: 'GET',
    headers: new Headers({ 'X-Live-Feed-Token': SHARED_SECRET }),
    json: async () => ({}),
  });
  assert.equal(res.status, 405);
});