const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// index.ts calls Deno.serve at load time; stub it before loading the facade.
globalThis.Deno = { env: { get: () => undefined }, serve: () => {} };

const lib = require('../supabase/functions/live-feed-fetch/lib.ts');

const ROOT = path.resolve(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

const RSS_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>Test Feed</title>
  <item>
    <title>Rock &amp; Roll &#039;n&#039; Roll &lt;3</title>
    <link>https://example.com/a</link>
    <guid>abc-123</guid>
    <pubDate>Thu, 24 Dec 2026 22:16:21 +0000</pubDate>
    <description>&lt;p&gt;A &lt;b&gt;summary&lt;/b&gt; with &amp; entities.&lt;/p&gt;</description>
  </item>
  <item>
    <title>Second story</title>
    <link>https://example.com/b</link>
    <pubDate>not-a-date</pubDate>
  </item>
</channel></rss>`;

const ATOM_FIXTURE = `<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <title>Atom story</title>
    <link href="https://example.com/atom"/>
    <id>tag:example.com:1</id>
    <updated>2026-12-24T23:00:00Z</updated>
    <summary>Atom summary &amp; more</summary>
  </entry>
</feed>`;

test('parses RSS items, entities, HTML summaries and dates', () => {
  const items = lib.parseFeedItems(RSS_FIXTURE);
  assert.equal(items.length, 2);

  const first = items[0];
  assert.equal(first.title, "Rock & Roll 'n' Roll <3");
  assert.equal(first.link, 'https://example.com/a');
  assert.equal(first.externalId, 'abc-123');
  assert.equal(first.summary, 'A summary with & entities.');
  assert.equal(first.publishedAt, '2026-12-24T22:16:21.000Z');

  // Unparseable date becomes null rather than an invalid timestamp.
  assert.equal(items[1].publishedAt, null);
  assert.equal(items[1].externalId, 'https://example.com/b');
});

test('parses Atom entries with self-closing link and updated time', () => {
  const items = lib.parseFeedItems(ATOM_FIXTURE);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Atom story');
  assert.equal(items[0].link, 'https://example.com/atom');
  assert.equal(items[0].externalId, 'tag:example.com:1');
  assert.equal(items[0].publishedAt, '2026-12-24T23:00:00.000Z');
  assert.equal(items[0].summary, 'Atom summary & more');
});

test('returns an empty list for junk instead of throwing', () => {
  assert.deepEqual(lib.parseFeedItems('not xml'), []);
  assert.deepEqual(lib.parseFeedItems(''), []);
});

test('maps a parsed item to a news row without inventing content', () => {
  const [item] = lib.parseFeedItems(RSS_FIXTURE);
  const row = lib.toNewsRow(item, 'Hacker News (AI)', '11111111-1111-1111-1111-111111111111');

  assert.equal(row.event_type, 'news');
  assert.equal(row.source, 'Hacker News (AI)');
  assert.equal(row.headline, item.title);
  assert.equal(row.summary, item.summary);
  assert.equal(row.link, item.link);
  assert.equal(row.external_id, item.externalId);
  assert.deepEqual(row.socials, []);
  assert.equal(row.user_id, '11111111-1111-1111-1111-111111111111');
});

test('builds one daily price snapshot with all three coins', () => {
  const coins = [
    { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', priceGbp: 38172, changePct: 3.509837 },
    { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', priceGbp: 1212.8, changePct: 1.773686 },
    { id: 'solana', symbol: 'SOL', name: 'Solana', priceGbp: 47.5, changePct: 2.894198 },
  ];
  const row = lib.buildDailyPriceRow(coins, '2026-12-24', 'user-1');

  assert.equal(row.event_type, 'price');
  assert.equal(row.source, 'CoinGecko');
  assert.equal(row.external_id, 'daily:morning:2026-12-24');
  assert.equal(row.meta.slot, 'morning');
  assert.match(row.summary, /BTC/);
  assert.match(row.summary, /ETH/);
  assert.match(row.summary, /SOL/);
  assert.match(row.summary, /\+3\.51%/);
  assert.equal(row.meta.kind, 'daily');
  assert.equal(row.meta.coins.length, 3);
});

test('builds a move row only when the 24h change reaches 5%', () => {
  assert.equal(lib.shouldAlertMove(4.9), false);
  assert.equal(lib.shouldAlertMove(5), true);
  assert.equal(lib.shouldAlertMove(-5.1), true);
  assert.equal(lib.shouldAlertMove(Number.NaN), false);
  assert.equal(lib.shouldAlertMove(Infinity), false);

  const coin = { id: 'solana', symbol: 'SOL', name: 'Solana', priceGbp: 47.5, changePct: 5.2 };
  const row = lib.buildMoveRow(coin, '2026-12-24', 'user-1');

  assert.equal(row.external_id, 'move:solana:2026-12-24');
  assert.equal(row.headline, 'SOL up 5.2% in 24h');
  assert.match(row.summary, /Solana is £47\.50/);
  assert.match(row.link, /coins\/solana/);
  assert.equal(row.meta.changePct, 5.2);
});

test('deduplicates by source + external id, not by headline alone', () => {
  const base = lib.toNewsRow(lib.parseFeedItems(RSS_FIXTURE)[0], 'Source A', 'user-1');
  const dup = { ...base };
  const otherSource = { ...base, source: 'Source B' };

  const out = lib.dedupeBySourceAndId([base, dup, otherSource]);
  assert.equal(out.length, 2);
});

test('dashboard module is memory-only and never calls saveState', () => {
  const src = read('js/14-live-feed.js');

  assert.ok(!/saveState/.test(src), '14-live-feed.js must not call saveState');
  assert.ok(!/state\.liveFeed\.(push|unshift|splice)/.test(src), 'must not write state.liveFeed');
  assert.ok(src.includes('POLL_MS = 60000'), 'poll interval must be 60 seconds');
  assert.ok(src.includes('live_feed_events'), 'must read the live feed table');
  assert.ok(src.includes('window.getLiveFeedItems = mergedItems'), 'must expose merged items only when ready');
  assert.ok(src.includes('dz_feed_seen'), 'must mark the first load as seen');
});

test('render fallback preserves old behaviour when the module is absent', () => {
  const src = read('js/04-feed-ui.js');
  assert.ok(src.includes('typeof window.getLiveFeedItems === \'function\''),
    'render must prefer merged items when available');
  assert.ok(src.includes('state.liveFeed'),
    'render must fall back to local state when the module is absent');
  assert.ok(read('dashboard.html').includes('js/14-live-feed.js'),
    'dashboard must load the live feed module');
});

test('Edge Function is single-file, secret-gated, and takes the owner from a secret', () => {
  const src = read('supabase/functions/live-feed-fetch/index.ts');

  assert.ok(src.includes('on_conflict=source,external_id'), 'insert must conflict on the unique key');
  assert.ok(src.includes('resolution=ignore-duplicates'), 'duplicates must be ignored, not error');
  assert.ok(src.includes('purgeOld'), 'must purge old rows');
  assert.ok(src.includes('30 * 24 * 60 * 60'), 'retention must be 30 days');
  assert.ok(!/SUPABASE_SERVICE_ROLE_KEY\s*=\s*['"]/.test(src), 'must not hardcode a service key');
  assert.ok(!/from\s*['"]\.\/lib\.ts['"]/.test(src), 'must be a single file with no helper import');
  assert.ok(src.includes('LIVE_FEED_SHARED_SECRET'), 'must read the shared secret from the function secret');
  assert.ok(src.includes('x-live-feed-token'), 'must read the shared secret from its own header');
  assert.ok(src.includes('LIVE_FEED_OWNER_ID'), 'must read the owner id from a function secret');
  assert.ok(!/body\.owner_id/.test(src), 'must not accept the owner id from the request body');
});

test('SQL uses only the shared secret, two jobs, and no service key or owner id', () => {
  const src = read('supabase/sql/20261224_live_feed.sql');

  assert.ok(src.includes('enable row level security'));
  assert.ok(src.includes('unique (source, external_id)'));
  assert.ok(src.includes("interval '30 days'"));
  assert.ok(src.includes("'*/15 * * * *'"), 'cron must run every 15 minutes');
  assert.ok(src.includes('live_feed_shared_secret'), 'shared secret must come from Vault');
  assert.ok(src.includes('X-Live-Feed-Token'), 'scheduler must send the secret in its own header');
  assert.ok(src.includes('to authenticated'), 'read policy must be for signed-in users only');

  assert.ok(!/live_feed_service_key|live_feed_owner_id/.test(src),
    'must not reference the service key or owner id in SQL');
  assert.ok(!/dashboard_state/i.test(src), 'must not touch dashboard_state');
  assert.ok(!/owner_id\s*'.*'/i.test(src), 'must not pass owner_id in the cron body');
});