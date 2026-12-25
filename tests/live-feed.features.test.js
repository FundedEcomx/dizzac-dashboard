const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const INDEX = path.join(ROOT, 'supabase', 'functions', 'live-feed-fetch', 'index.ts');
const SCRATCH = '/Users/dylanos/.hermes/cache/scratch';

const OWNER = '11111111-1111-1111-1111-111111111111';
const SHARED_SECRET = 'test-shared-secret';
const DB_KEY = 'test-db-key';

function response(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

function writeModule() {
  const index = fs.readFileSync(INDEX, 'utf8');
  fs.mkdirSync(SCRATCH, { recursive: true });
  const file = path.join(SCRATCH, 'live-feed-features-module.ts');
  fs.writeFileSync(file, index);
  return file;
}

async function loadModule(fetchImpl, envOverrides = {}) {
  let captured = null;
  globalThis.fetch = fetchImpl;
  globalThis.Deno = {
    env: {
      get: key => ({
        SUPABASE_URL: 'https://ref.supabase.co',
        LIVE_FEED_SHARED_SECRET: SHARED_SECRET,
        LIVE_FEED_OWNER_ID: OWNER,
        SUPABASE_SECRET_KEYS: JSON.stringify({ default: DB_KEY }),
        ...envOverrides,
      })[key] || null,
    },
    serve: handler => { captured = handler; },
  };
  const file = writeModule();
  const mod = await import(path.resolve(file) + '?t=' + Date.now() + Math.random());
  return { handler: captured, mod };
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const FEED_HN = `<rss version="2.0"><channel><title>HN AI</title>
<item><title>Nvidia announces breakthrough AI chip</title><link>https://hn.example/1</link><guid>hn-nvidia</guid>
<pubDate>Thu, 24 Dec 2026 23:00:00 +0000</pubDate><description>Short summary.</description></item>
<item><title>Normal market update</title><link>https://hn.example/2</link><guid>hn-normal</guid>
<pubDate>Thu, 24 Dec 2026 22:00:00 +0000</pubDate><description>Markets steady.</description></item>
</channel></rss>`;

const FEED_BBC = `<rss version="2.0"><channel><title>BBC World</title>
<item><title>Nvidia announces breakthrough AI chip</title><link>https://bbc.example/1</link><guid>bbc-nvidia</guid>
<pubDate>Thu, 24 Dec 2026 22:30:00 +0000</pubDate><description>A longer summary about the Nvidia chip announcement.</description></item>
<item><title>Council approves housing plan</title><link>https://bbc.example/2</link><guid>bbc-plan</guid>
<pubDate>Thu, 24 Dec 2026 21:00:00 +0000</pubDate><description>The housing plan was approved.</description></item>
</channel></rss>`;

const FEED_TM = `<rss version="2.0"><channel><title>Techmeme</title>
<item><title>Techmeme Story One</title><link>https://www.techmeme.com/1</link><guid>tm1</guid>
<pubDate>Thu, 24 Dec 2026 20:00:00 +0000</pubDate><description>Techmeme summary one</description></item>
</channel></rss>`;

const FEED_TC = `<rss version="2.0"><channel><title>TechCrunch AI</title>
<item><title>TechCrunch Story One</title><link>https://techcrunch.com/1</link><guid>tc1</guid>
<pubDate>Thu, 24 Dec 2026 19:00:00 +0000</pubDate><description>TechCrunch summary one</description></item>
</channel></rss>`;

const FEED_YT = `<feed xmlns:media="http://search.yahoo.com/mrss/"><channel><title>Google Developers</title>
<entry><title>Google I/O keynote</title><link href="https://youtu.be/abc123"/><id>yt:abc123</id>
<published>2026-12-24T10:00:00Z</published>
<media:group><media:description>A video summary about the keynote.</media:description></media:group>
</entry></channel></feed>`;

const PRICES = {
  bitcoin: { gbp: 78000, gbp_24h_change: 2.4 },
  ethereum: { gbp: 2300, gbp_24h_change: -1.1 },
  solana: { gbp: 120, gbp_24h_change: 7.5 },
};

function makeMock({ existing = [], ai = null, aiFail = false } = {}) {
  const calls = { inserts: [], deletes: 0, feeds: 0, ai: 0 };
  const impl = async (url, options = {}) => {
    const u = String(url);
    const method = options.method || 'GET';

    if (u.includes('coingecko.com')) return response(PRICES);
    if (u.includes('/rest/v1/live_feed_events')) {
      if (method === 'DELETE') { calls.deletes++; return response([]); }
      if (method === 'GET') return response(existing);
      calls.inserts.push(JSON.parse(options.body));
      return response(calls.inserts[calls.inserts.length - 1]);
    }
    if (u.includes('openrouter.ai') || u.includes('api.nvidia.com')) {
      calls.ai++;
      if (aiFail) return response({ error: 'down' }, 500);
      if (ai) return response({ choices: [{ message: { content: ai } }] });
      return response({ choices: [{ message: { content: '{}' } }] });
    }
    if (u.includes('youtube.com/feeds')) { calls.feeds++; return response(FEED_YT); }
    if (u.includes('feeds.bbci.co.uk')) {
      calls.feeds++;
      if (u.includes('/news/uk/')) {
        return response('<rss><channel><item><title>UK announces new rail route</title><link>https://bbc.example/uk</link><guid>uk1</guid><description>Rail route announced.</description></item></channel></rss>');
      }
      if (u.includes('/news/business/')) {
        return response('<rss><channel><item><title>High street rents rise</title><link>https://bbc.example/bus</link><guid>bus1</guid><description>Rents rise.</description></item></channel></rss>');
      }
      return response(FEED_BBC);
    }
    if (u.includes('hnrss.org')) { calls.feeds++; return response(FEED_HN); }
    if (u.includes('techmeme.com')) { calls.feeds++; return response(FEED_TM); }
    if (u.includes('techcrunch.com')) { calls.feeds++; return response(FEED_TC); }
    if (u.includes('theblock.co')) {
      calls.feeds++;
      return response('<rss><channel><item><title>Block story</title><link>https://block.example/1</link><guid>block1</guid><description>Crypto story</description></item></channel></rss>');
    }
    return response({}, 404);
  };
  return { impl, calls };
}

const AI_OK_X = JSON.stringify({ summaries: { x: 'Sentence one. Sentence two.' } });
const AI_OK_NVIDIA = JSON.stringify({
  summaries: {
    'bbc-nvidia': 'Nvidia unveiled a new chip and said it triples performance. The chip uses a new manufacturing process.',
  },
});

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

test('parseFeedItems reads YouTube entries, links and media:description', async () => {
  const { mod } = await loadModule(async () => response(''));
  const items = mod.parseFeedItems(FEED_YT);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Google I/O keynote');
  assert.equal(items[0].link, 'https://youtu.be/abc123');
  assert.equal(items[0].summary, 'A video summary about the keynote.');
  assert.ok(items[0].publishedAt);
});

test('parseFeedItems still handles RSS descriptions and entities', async () => {
  const { mod } = await loadModule(async () => response(''));
  const items = mod.parseFeedItems(FEED_HN);
  assert.equal(items.length, 2);
  assert.equal(items[0].title, 'Nvidia announces breakthrough AI chip');
  assert.equal(items[0].summary, 'Short summary.');
  assert.equal(items[0].externalId, 'hn-nvidia');
});

// ---------------------------------------------------------------------------
// Merge + caps + scoring
// ---------------------------------------------------------------------------

test('mergeDuplicates combines a story from two sources and boosts importance', async () => {
  const { mod } = await loadModule(async () => response(''));
  const rows = [
    { source: 'Hacker News (AI)', external_id: 'hn-nvidia', headline: 'Nvidia announces breakthrough AI chip', summary: 'Short summary.', meta: { importance: 0 } },
    { source: 'BBC World', external_id: 'bbc-nvidia', headline: 'Nvidia announces breakthrough AI chip', summary: 'A longer summary about the Nvidia chip announcement.', meta: { importance: 0 } },
    { source: 'Techmeme', external_id: 'tm1', headline: 'Techmeme Story One', summary: 'x', meta: { importance: 0 } },
  ];
  const merged = mod.mergeDuplicates(rows);
  assert.equal(merged.length, 2);
  const nvidia = merged.find(r => r.meta.source_count === 2);
  assert.ok(nvidia, 'merged duplicate row present');
  assert.equal(nvidia.source, 'BBC World'); // richest summary is representative
  assert.equal(nvidia.external_id, 'bbc-nvidia');
  assert.equal(nvidia.meta.merged, true);
  assert.equal(nvidia.meta.source_count, 2);
  assert.deepEqual(nvidia.meta.sources, ['Hacker News (AI)', 'BBC World']);
  assert.ok(nvidia.meta.importance >= 50);
  assert.equal(nvidia.summary, 'A longer summary about the Nvidia chip announcement.');
});

test('capPerSource limits how many rows one source contributes', async () => {
  const { mod } = await loadModule(async () => response(''));
  const rows = [];
  for (let i = 0; i < 8; i++) rows.push({ source: 'A', external_id: 'a' + i, headline: 'A ' + i, summary: '', meta: { importance: 0 } });
  for (let i = 0; i < 2; i++) rows.push({ source: 'B', external_id: 'b' + i, headline: 'B ' + i, summary: '', meta: { importance: 0 } });
  const capped = mod.capPerSource(rows, 3);
  assert.equal(capped.filter(r => r.source === 'A').length, 3);
  assert.equal(capped.filter(r => r.source === 'B').length, 2);
});

test('scoreImportance uses source count, major words, the watchlist and custom rules', async () => {
  const { mod } = await loadModule(async () => response(''));
  // 2 sources (25) + watchlist nvidia (20) + major breakthrough (10) = 55
  assert.equal(mod.scoreImportance({ title: 'Nvidia breakthrough', sources: ['a', 'b'] }), 55);
  // one source, one watchlist term = 20
  assert.equal(mod.scoreImportance({ title: 'Nvidia', sources: ['a'] }), 20);
  // neutral
  assert.equal(mod.scoreImportance({ title: 'A normal update', sources: ['a'] }), 0);
  // custom watchlist is respected and the default is not required
  assert.equal(mod.scoreImportance({ title: 'Tesla update', sources: ['a'], watchlist: ['tesla'] }), 20);
  assert.equal(mod.scoreImportance({ title: 'Tesla update', sources: ['a'] }), 0);
});

test('ukSlot boundaries and ukDay format are correct in Europe/London', async () => {
  const { mod } = await loadModule(async () => response(''));
  assert.equal(mod.ukSlot(new Date('2026-12-25T08:00:00Z')), 'morning');
  assert.equal(mod.ukSlot(new Date('2026-12-25T12:59:00Z')), 'midday');
  assert.equal(mod.ukSlot(new Date('2026-12-25T18:30:00Z')), 'evening');
  assert.equal(mod.ukDay(new Date('2026-12-25T23:30:00Z')), '2026-12-25'); // still 25 Dec in London
});

test('daily price row is slot-specific and moves are once per coin per day', async () => {
  const { mod } = await loadModule(async () => response(''));
  const coins = [
    { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', priceGbp: 78000, changePct: 2.4 },
    { id: 'solana', symbol: 'SOL', name: 'Solana', priceGbp: 120, changePct: 7.5 },
  ];
  const daily = mod.buildDailyPriceRow(coins, '2026-12-25', OWNER, 'midday');
  assert.equal(daily.external_id, 'daily:midday:2026-12-25');
  assert.equal(daily.meta.slot, 'midday');
  assert.ok(daily.summary.includes('BTC') && daily.summary.includes('SOL'));

  const move = mod.buildMoveRow(coins[1], '2026-12-25', OWNER);
  assert.equal(move.external_id, 'move:solana:2026-12-25');
  assert.ok(mod.shouldAlertMove(7.5));
  assert.ok(!mod.shouldAlertMove(4.9));
});

// ---------------------------------------------------------------------------
// AI
// ---------------------------------------------------------------------------

test('AI prompt carries only source text and the ids; parser reads the map', async () => {
  const { mod } = await loadModule(async () => response(''));
  const prompt = mod.buildSummaryPrompt([
    { externalId: 'id1', headline: 'H', source: 'S', text: 'Source facts one.' },
  ]);
  assert.ok(prompt.includes('id1') && prompt.includes('Source facts one.') && prompt.includes('2 plain sentences'));

  assert.deepEqual(mod.parseAiSummaries('{"summaries":{"id1":"Sentence one. Sentence two."}}'), { id1: 'Sentence one. Sentence two.' });
  assert.deepEqual(mod.parseAiSummaries('not json'), {});
});

test('summarizeStories uses OpenRouter free and falls back to NVIDIA once', async () => {
  const { mod } = await loadModule(async () => response(''));
  const stories = [{ externalId: 'x', headline: 'H', source: 'S', text: 'T' }];

  const orImpl = async (url) => {
    if (String(url).includes('openrouter.ai')) {
      return response({ choices: [{ message: { content: AI_OK_X } }] });
    }
    return response({}, 500);
  };
  const orResult = await mod.summarizeStories(stories, { fetchImpl: orImpl, openrouterKey: 'k', nvidiaKey: 'n' });
  assert.equal(orResult.x, 'Sentence one. Sentence two.');

  const nvidiaImpl = async (url) => {
    if (String(url).includes('openrouter.ai')) return response({}, 500);
    return response({ choices: [{ message: { content: AI_OK_X } }] });
  };
  const nvResult = await mod.summarizeStories(stories, { fetchImpl: nvidiaImpl, openrouterKey: 'k', nvidiaKey: 'n' });
  assert.ok(nvResult.x);

  const failImpl = async () => response({}, 500);
  const failResult = await mod.summarizeStories(stories, { fetchImpl: failImpl, openrouterKey: 'k', nvidiaKey: 'n' });
  assert.deepEqual(failResult, {});
});

test('selectSummaryCandidates keeps important, unseen stories and caps at 10', async () => {
  const { mod } = await loadModule(async () => response(''));
  const rows = [];
  for (let i = 0; i < 12; i++) {
    rows.push({
      source: 'S', external_id: 'e' + i, headline: 'H' + i, summary: 's',
      event_type: 'news', meta: { importance: 80 },
    });
  }
  rows.push({ source: 'S', external_id: 'low', headline: 'low', summary: '', event_type: 'news', meta: { importance: 10 } });
  const picked = mod.selectSummaryCandidates(rows, new Set(), 10);
  assert.equal(picked.length, 10);
  assert.ok(picked.every(p => p.externalId.startsWith('e')));

  const withExisting = mod.selectSummaryCandidates(rows, new Set(['e0', 'e1', 'e2', 'e3', 'e4', 'e5']), 10);
  assert.equal(withExisting.length, 6); // e6..e11 (the low one is filtered)
  assert.ok(!withExisting.some(p => p.externalId === 'e0'));
});

test('maxApiRequestsPerDay stays under 40', async () => {
  const { mod } = await loadModule(async () => response(''));
  assert.ok(mod.maxApiRequestsPerDay() < 40);
});

// ---------------------------------------------------------------------------
// End-to-end: merge, score, summarize, never redo
// ---------------------------------------------------------------------------

test('end-to-end: duplicate story merges, scores important, gets an AI summary once', async () => {
  const { impl, calls } = makeMock({ ai: AI_OK_NVIDIA });
  const { handler } = await loadModule(impl, { OPENROUTER_API_KEY: 'test-openrouter' });

  const res = await handler(new Request('https://fn/', {
    method: 'POST',
    headers: { 'x-live-feed-token': SHARED_SECRET },
  }));
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.summarized, 1);

  const inserted = calls.inserts[0];
  const nvidia = inserted.find(r => r.meta.source_count === 2);
  assert.ok(nvidia, 'merged rows: ' + JSON.stringify(inserted.map(r => ({ s: r.source, id: r.external_id, sc: r.meta.source_count, imp: r.meta.importance }))));
  assert.equal(nvidia.meta.importance, 55);
  assert.equal(nvidia.meta.merged, true);
  assert.equal(nvidia.meta.ai_summary, JSON.parse(AI_OK_NVIDIA).summaries['bbc-nvidia']);
  assert.equal(nvidia.source, 'BBC World');
  assert.equal(calls.ai, 1);

  const neutral = inserted.find(r => r.external_id === 'hn-normal');
  assert.ok(neutral);
  assert.equal(neutral.meta.ai_summary, undefined);
  assert.equal(neutral.meta.importance, 0);
});

test('end-to-end: already-summarised stories are not sent to AI again', async () => {
  const { impl, calls } = makeMock({ existing: [{ external_id: 'bbc-nvidia' }], ai: AI_OK_NVIDIA });
  const { handler } = await loadModule(impl, { OPENROUTER_API_KEY: 'test-openrouter' });

  const res = await handler(new Request('https://fn/', {
    method: 'POST',
    headers: { 'x-live-feed-token': SHARED_SECRET },
  }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).summarized, 0);
  assert.equal(calls.ai, 0);

  const inserted = calls.inserts[0];
  const nvidia = inserted.find(r => r.meta.source_count === 2);
  assert.ok(nvidia);
  assert.equal(nvidia.meta.ai_summary, undefined);
});

test('end-to-end: AI failure keeps the source summary and sets no ai_summary', async () => {
  const { impl, calls } = makeMock({ aiFail: true });
  const { handler } = await loadModule(impl, { OPENROUTER_API_KEY: 'test-openrouter' });

  const res = await handler(new Request('https://fn/', {
    method: 'POST',
    headers: { 'x-live-feed-token': SHARED_SECRET },
  }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).summarized, 0);

  const inserted = calls.inserts[0];
  const nvidia = inserted.find(r => r.meta.source_count === 2);
  assert.ok(nvidia);
  assert.equal(nvidia.meta.ai_summary, undefined);
  assert.equal(nvidia.summary, 'A longer summary about the Nvidia chip announcement.');
});