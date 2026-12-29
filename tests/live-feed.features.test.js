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
  const file = path.join(SCRATCH, 'live-feed-features-module-' + process.pid + '-' + Date.now() + '.ts');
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

function getHeader(headers, name) {
  const key = Object.keys(headers || {}).find(k => k.toLowerCase() === name.toLowerCase());
  return key ? headers[key] : undefined;
}

function makeMock({ existing = [], ai = null, aiFail = false } = {}) {
  const calls = { inserts: [], patches: [], deletes: 0, feeds: 0, ai: 0, requests: [] };
  const rows = existing.map(r => ({ ...r, meta: r.meta || {} }));
  const impl = async (url, options = {}) => {
    const u = String(url);
    const method = options.method || 'GET';
    calls.requests.push({ method, url: u, headers: options.headers || {}, body: options.body });

    if (u.includes('coingecko.com')) return response(PRICES);
    if (u.includes('/rest/v1/live_feed_events')) {
      if (method === 'DELETE') { calls.deletes++; return response([]); }
      if (method === 'GET') {
        const filtered = u.includes('meta->>ai_summary=is.null')
          ? rows.filter(r => !r.meta || !r.meta.ai_summary)
          : rows;
        return response(filtered);
      }
      if (method === 'PATCH') {
        const body = JSON.parse(options.body);
        const updates = Array.isArray(body) ? body : [body];
        for (const update of updates) {
          const row = rows.find(r => Number(r.id) === Number(update.id));
          if (row) Object.assign(row, update);
        }
        calls.patches.push(...updates);
        return response(updates.map(u => rows.find(r => Number(r.id) === Number(u.id))).filter(Boolean));
      }
      const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
      const incoming = Array.isArray(body) ? body : [body];
      // Upsert by source+external_id; preserve an existing AI summary so a
      // re-fetched summarised story is not inserted as a fresh candidate.
      for (const row of incoming) {
        const existing = rows.find(r => r.source === row.source && r.external_id === row.external_id);
        if (existing) {
          if (existing.meta && existing.meta.ai_summary) {
            const { meta, ...rest } = row;
            Object.assign(existing, rest);
          } else {
            Object.assign(existing, row);
          }
        } else {
          rows.push(row);
        }
      }
      calls.inserts.push(incoming);
      return response(incoming);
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
  return { impl, calls, rows };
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

// ---------------------------------------------------------------------------
// Budget
// ---------------------------------------------------------------------------

test('daily budgets match 12 eligible runs x 2 providers and 84 plain runs', async () => {
  const { mod } = await loadModule(async () => response(''));
  assert.equal(mod.maxAiRequestsPerDay(), 24);
  assert.equal(mod.maxApiRequestsPerDay(), 12 * 15 + 84 * 11);
});

// ---------------------------------------------------------------------------
// End-to-end: merge, score, summarize via meta-only update, never redo
// ---------------------------------------------------------------------------

const FIXED_AI_TIME = new Date('2026-12-29T02:00:00Z');
const TEST_ROW = {
  id: 1,
  user_id: OWNER,
  event_type: 'news',
  source: 'Test Source',
  external_id: 'test-ai-1',
  headline: 'Test important story',
  summary: 'Source summary.',
  link: 'https://example.com/1',
  socials: {},
  published_at: '2026-12-29T01:00:00Z',
  meta: { importance: 100 },
};
const TEST_SUMMARY = 'Sentence one. Sentence two.';
const TEST_AI = JSON.stringify({ summaries: { 'test-ai-1': TEST_SUMMARY } });
const NVIDIA_ROW = {
  id: 98,
  user_id: OWNER,
  event_type: 'news',
  source: 'BBC World',
  external_id: 'bbc-nvidia',
  headline: 'Nvidia announces breakthrough AI chip',
  summary: 'A longer summary about the Nvidia chip announcement.',
  link: 'https://bbc.example/1',
  socials: {},
  published_at: '2026-12-24T22:30:00Z',
  meta: { importance: 55, merged: true, source_count: 2 },
};

async function runAI(now = FIXED_AI_TIME, existing = [TEST_ROW], ai = TEST_AI) {
  const { impl, calls, rows } = makeMock({ existing, ai });
  const { mod } = await loadModule(impl, { OPENROUTER_API_KEY: 'test-openrouter' });
  const res = await mod.handleLiveFeed(new Request('https://fn/', {
    method: 'POST',
    headers: { 'x-live-feed-token': SHARED_SECRET },
  }), now);
  return { res, body: await res.json(), calls, rows };
}

test('end-to-end: duplicate story merges, scores important, gets an AI summary once', async () => {
  const { impl, calls, rows } = makeMock({ existing: [NVIDIA_ROW], ai: AI_OK_NVIDIA });
  const { mod } = await loadModule(impl, { OPENROUTER_API_KEY: 'test-openrouter' });

  const res = await mod.handleLiveFeed(new Request('https://fn/', {
    method: 'POST',
    headers: { 'x-live-feed-token': SHARED_SECRET },
  }), FIXED_AI_TIME);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.updated, 1);

  const inserted = calls.inserts[0];
  const nvidia = inserted.find(r => r.meta.source_count === 2);
  assert.ok(nvidia, 'merged rows: ' + JSON.stringify(inserted.map(r => ({ s: r.source, id: r.external_id, sc: r.meta.source_count, imp: r.meta.importance }))));
  assert.equal(nvidia.meta.importance, 55);
  assert.equal(nvidia.meta.merged, true);
  // The insert is source-faithful; the summary is a meta-only patch.
  assert.equal(nvidia.meta.ai_summary, undefined);
  assert.equal(calls.ai, 1);

  const patch = calls.patches.find(p => p.meta && p.meta.ai_summary);
  assert.ok(patch, 'meta patch made');
  assert.equal(patch.meta.ai_summary, JSON.parse(AI_OK_NVIDIA).summaries['bbc-nvidia']);
  assert.deepEqual(Object.keys(patch).sort(), ['id', 'meta']);
  assert.equal(rows.find(r => r.external_id === 'bbc-nvidia').meta.ai_summary, JSON.parse(AI_OK_NVIDIA).summaries['bbc-nvidia']);

  const neutral = inserted.find(r => r.external_id === 'hn-normal');
  assert.ok(neutral);
  assert.equal(neutral.meta.ai_summary, undefined);
  assert.equal(neutral.meta.importance, 0);
});

test('end-to-end: already-summarised stories are not sent to AI again', async () => {
  const summarised = {
    id: 99,
    user_id: OWNER,
    event_type: 'news',
    source: 'BBC World',
    external_id: 'bbc-nvidia',
    headline: 'Nvidia announces breakthrough AI chip',
    summary: 'A longer summary about the Nvidia chip announcement.',
    link: 'https://bbc.example/1',
    socials: {},
    published_at: '2026-12-24T22:30:00Z',
    meta: { importance: 55, ai_summary: 'Old summary.' },
  };
  const { impl, calls, rows } = makeMock({ existing: [summarised], ai: AI_OK_NVIDIA });
  const { mod } = await loadModule(impl, { OPENROUTER_API_KEY: 'test-openrouter' });

  const res = await mod.handleLiveFeed(new Request('https://fn/', {
    method: 'POST',
    headers: { 'x-live-feed-token': SHARED_SECRET },
  }), FIXED_AI_TIME);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.updated, 0);
  assert.equal(calls.ai, 0);
  assert.equal(calls.patches.length, 0);
  const stored = rows.find(r => r.external_id === 'bbc-nvidia');
  assert.ok(stored);
  assert.equal(stored.meta.ai_summary, 'Old summary.');
});

test('end-to-end: AI failure keeps the source summary and sets no ai_summary', async () => {
  const { impl, calls, rows } = makeMock({ existing: [TEST_ROW], aiFail: true });
  const { mod } = await loadModule(impl, { OPENROUTER_API_KEY: 'test-openrouter' });

  const res = await mod.handleLiveFeed(new Request('https://fn/', {
    method: 'POST',
    headers: { 'x-live-feed-token': SHARED_SECRET },
  }), FIXED_AI_TIME);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.updated, 0);
  assert.equal(calls.ai, 1);
  assert.equal(calls.patches.length, 0);

  const inserted = calls.inserts[0];
  const nvidia = inserted.find(r => r.meta.source_count === 2);
  assert.ok(nvidia);
  assert.equal(nvidia.meta.ai_summary, undefined);
  assert.equal(nvidia.summary, 'A longer summary about the Nvidia chip announcement.');
  assert.ok(rows.every(r => !r.meta || !r.meta.ai_summary));
});

// ---------------------------------------------------------------------------
// Headers and the even-hour/first-15-minutes gate
// ---------------------------------------------------------------------------

test('headers carry the passed-in fake key (apikey and Authorization)', async () => {
  const FAKE_KEY='fake-db-key-123';
  const { impl, calls } = makeMock({ existing: [TEST_ROW], ai: TEST_AI });
  const { mod } = await loadModule(impl, {
    OPENROUTER_API_KEY: 'test-openrouter',
    SUPABASE_SECRET_KEYS: JSON.stringify({ default: FAKE_KEY }),
  });
  const res = await mod.handleLiveFeed(new Request('https://fn/', {
    method: 'POST',
    headers: { 'x-live-feed-token': SHARED_SECRET },
  }), FIXED_AI_TIME);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.updated, 1);

  // PostgREST encodes ->> and = in the query string; decode before matching.
  const storedGet = calls.requests.find(r => r.method === 'GET'
    && decodeURIComponent(r.url).includes('meta->>ai_summary=is.null'));
  assert.ok(storedGet, 'stored-rows GET made');
  assert.equal(getHeader(storedGet.headers, 'apikey'), FAKE_KEY);
  assert.equal(getHeader(storedGet.headers, 'authorization'), 'Bearer ' + FAKE_KEY);

  const patch = calls.requests.find(r => r.method === 'PATCH');
  assert.ok(patch, 'meta PATCH made');
  assert.equal(getHeader(patch.headers, 'apikey'), FAKE_KEY);
  assert.equal(getHeader(patch.headers, 'authorization'), 'Bearer ' + FAKE_KEY);
});

test('AI runs only in even UTC hours before minute 15', async () => {
  const cases = [
    { now: new Date('2026-12-29T00:00:00Z'), runs: true },
    { now: new Date('2026-12-29T02:14:59Z'), runs: true },
    { now: new Date('2026-12-29T02:15:00Z'), runs: false },
    { now: new Date('2026-12-29T03:00:00Z'), runs: false },
    { now: new Date('2026-12-29T22:00:00Z'), runs: true },
  ];
  for (const c of cases) {
    const { body, calls } = await runAI(c.now);
    assert.equal(calls.ai, c.runs ? 1 : 0, 'AI calls for ' + c.now.toISOString());
    assert.equal(body.updated, c.runs ? 1 : 0, 'updated for ' + c.now.toISOString());
    if (!c.runs) assert.equal(calls.patches.length, 0, 'no meta PATCH outside the window');
  }
});
