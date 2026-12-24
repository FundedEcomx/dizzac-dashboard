/**
 * live-feed-fetch — single-file Edge Function (paste index.ts as-is).
 *
 * Auth: the scheduler sends a random shared secret in the
 * X-Live-Feed-Token header. verify_jwt is OFF for this function, so the
 * platform does no authorization check; this function compares the header,
 * in constant time, with the LIVE_FEED_SHARED_SECRET function secret and
 * rejects every request without it. The shared secret is NOT the database
 * key and is used for nothing else.
 *
 * Database: uses only the key Supabase injects into the function
 * (SUPABASE_SECRET_KEYS / SUPABASE_SECRET_KEY / legacy service role). No
 * database key is stored in the repo, in SQL, or in Vault.
 *
 * Owner: LIVE_FEED_OWNER_ID is a function secret. The request body is not
 * read, so an owner id in a body is ignored.
 *
 * Data: free AI-news RSS feeds + one CoinGecko GBP call. Summaries and links
 * come from the sources; no AI calls and nothing invented. One daily price
 * snapshot plus one row per coin at 5%+ 24h change (max one per coin/day).
 * Rows older than 30 days are purged each run.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const REQUEST_TIMEOUT_MS = 15000;
const MAX_ITEMS_PER_FEED = 6;
const MAX_NEWS_ROWS = 15;

const FEEDS = [
  { name: 'Hacker News (AI)', url: 'https://hnrss.org/frontpage?tags=ai' },
  { name: 'Techmeme', url: 'https://www.techmeme.com/feed.xml' },
  { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
];

const COINS: Array<{ id: string; symbol: string; name: string }> = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
];

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export interface ParsedItem {
  title: string;
  link: string;
  externalId: string;
  publishedAt: string | null;
  summary: string;
}

export interface FeedRow {
  user_id: string;
  event_type: 'news' | 'price' | 'system';
  headline: string;
  summary: string | null;
  link: string | null;
  socials: unknown[];
  source: string;
  external_id: string;
  published_at: string | null;
  meta: Record<string, unknown>;
}

export interface CoinPrice {
  id: string;
  symbol: string;
  name: string;
  priceGbp: number;
  changePct: number;
}

const MOVE_THRESHOLD_PCT = 5;
const HEADLINE_MAX = 300;
const SUMMARY_MAX = 2000;

function decodeEntities(input: string): string {
  return String(input == null ? '' : input)
    .replace(/&#x0*27;/gi, "'")
    .replace(/&#0*39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function cleanText(input: string): string {
  return decodeEntities(String(input == null ? '' : input))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstTag(block: string, tag: string): string {
  const paired = new RegExp('<' + tag + '(?:[^>]*)>([\\s\\S]*?)<\\/' + tag + '>', 'i');
  const pm = block.match(paired);
  if (pm && pm[1].trim() !== '') return decodeEntities(pm[1]);

  const selfClosing = new RegExp('<' + tag + '(?:[^>]*?)\\/>', 'i');
  const sm = block.match(selfClosing);
  if (sm) {
    const href = sm[0].match(/href=["']([^"']+)["']/i);
    if (href) return href[1];
  }
  if (pm) return decodeEntities(pm[1]);
  return '';
}

function parseDate(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function absoluteUrl(value: string): string {
  const v = String(value || '').trim();
  if (!v) return '';
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
}

export function parseFeedItems(xml: string): ParsedItem[] {
  const source = String(xml || '');
  const blocks =
    source.match(/<item[\s>][\s\S]*?<\/item>/gi) ||
    source.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ||
    [];

  const out: ParsedItem[] = [];
  for (const block of blocks) {
    const title = cleanText(firstTag(block, 'title')).slice(0, HEADLINE_MAX);
    if (!title) continue;

    const link = absoluteUrl(firstTag(block, 'link'));
    const id = cleanText(firstTag(block, 'id') || firstTag(block, 'guid'));
    const dateRaw = firstTag(block, 'pubdate') || firstTag(block, 'published') ||
      firstTag(block, 'updated') || firstTag(block, 'date');
    const summaryRaw = firstTag(block, 'description') || firstTag(block, 'summary') ||
      firstTag(block, 'content_encoded') || firstTag(block, 'content:encoded') ||
      firstTag(block, 'content');

    const publishedAt = parseDate(dateRaw);
    const externalId = (id || link || title + '|' + (dateRaw || '')).trim().slice(0, 300);

    out.push({
      title: title.slice(0, HEADLINE_MAX),
      link,
      externalId: externalId || 'fallback-' + out.length,
      publishedAt,
      summary: cleanText(summaryRaw).slice(0, SUMMARY_MAX),
    });
  }
  return out;
}

export function toNewsRow(item: ParsedItem, sourceName: string, userId: string): FeedRow {
  return {
    user_id: userId,
    event_type: 'news',
    headline: item.title.slice(0, HEADLINE_MAX),
    summary: item.summary ? item.summary.slice(0, SUMMARY_MAX) : null,
    link: item.link || null,
    socials: [],
    source: sourceName,
    external_id: item.externalId,
    published_at: item.publishedAt,
    meta: { feed: sourceName },
  };
}

export function formatGbp(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const digits = Math.abs(value) >= 100 ? 0 : 2;
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: digits,
  }).format(value);
}

function signedPct(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return (rounded > 0 ? '+' : '') + rounded.toFixed(2) + '%';
}

export function shouldAlertMove(changePct: number, thresholdPct: number = MOVE_THRESHOLD_PCT): boolean {
  return Number.isFinite(changePct) && Math.abs(changePct) >= thresholdPct;
}

export function buildDailyPriceRow(coins: CoinPrice[], day: string, userId: string): FeedRow {
  const parts = coins.map(c =>
    c.symbol + ' ' + formatGbp(c.priceGbp) + ' (' + signedPct(c.changePct) + ')'
  );
  return {
    user_id: userId,
    event_type: 'price',
    headline: 'Crypto prices (GBP)',
    summary: parts.join('  ·  '),
    link: 'https://www.coingecko.com/',
    socials: [],
    source: 'CoinGecko',
    external_id: 'daily:' + day,
    published_at: null,
    meta: {
      kind: 'daily',
      day,
      coins: coins.map(c => ({
        id: c.id,
        symbol: c.symbol,
        priceGbp: c.priceGbp,
        changePct: c.changePct,
      })),
    },
  };
}

export function buildMoveRow(coin: CoinPrice, day: string, userId: string): FeedRow {
  const up = coin.changePct >= 0;
  return {
    user_id: userId,
    event_type: 'price',
    headline: coin.symbol + ' ' + (up ? 'up' : 'down') +
      ' ' + Math.abs(coin.changePct).toFixed(1) + '% in 24h',
    summary: coin.name + ' is ' + formatGbp(coin.priceGbp) + ', ' +
      (up ? 'up' : 'down') + ' ' + Math.abs(coin.changePct).toFixed(1) +
      '% over the last 24 hours.',
    link: 'https://www.coingecko.com/coins/' + coin.id,
    socials: [],
    source: 'CoinGecko',
    external_id: 'move:' + coin.id + ':' + day,
    published_at: null,
    meta: {
      kind: 'move',
      coin: coin.id,
      priceGbp: coin.priceGbp,
      changePct: coin.changePct,
    },
  };
}

export function dedupeBySourceAndId(rows: FeedRow[]): FeedRow[] {
  const seen = new Set<string>();
  const out: FeedRow[] = [];
  for (const row of rows) {
    const key = row.source + '\u0000' + row.external_id;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Request checking: shared secret in its own header, constant-time compare.
// ---------------------------------------------------------------------------

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function secureEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  return timingSafeEqual(new Uint8Array(ha), new Uint8Array(hb));
}

async function onlyScheduler(req: Request): Promise<Response | null> {
  const expected = Deno.env.get('LIVE_FEED_SHARED_SECRET') || '';
  if (!expected) return json(500, { error: 'LIVE_FEED_SHARED_SECRET is not set' });

  const provided = req.headers.get('x-live-feed-token') || '';
  if (!(await secureEqual(provided, expected))) {
    return json(401, { error: 'forbidden' });
  }
  return null;
}

async function fetchText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'user-agent': 'dizzac-live-feed/1.0 (+https://github.com/FundedEcomx/dizzac-dashboard)',
        accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNews(ownerId: string): Promise<FeedRow[]> {
  const results = await Promise.allSettled(FEEDS.map(async (feed) => {
    const xml = await fetchText(feed.url);
    return parseFeedItems(xml)
      .slice(0, MAX_ITEMS_PER_FEED)
      .map(item => toNewsRow(item, feed.name, ownerId));
  }));

  const rows: FeedRow[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') rows.push(...result.value);
    else console.warn('feed failed:', result.reason);
  }
  if (!rows.length) throw new Error('all news feeds failed');
  return rows;
}

async function fetchPrices(): Promise<CoinPrice[]> {
  const url = 'https://api.coingecko.com/api/v3/simple/price' +
    '?ids=bitcoin,ethereum,solana&vs_currencies=gbp&include_24hr_change=true';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'user-agent': 'dizzac-live-feed/1.0', accept: 'application/json' },
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    return COINS.map(coin => {
      const entry = data && data[coin.id];
      const price = Number(entry && entry.gbp);
      const change = Number(entry && entry.gbp_24h_change);
      if (!Number.isFinite(price) || !Number.isFinite(change)) {
        throw new Error('missing price for ' + coin.id);
      }
      return { id: coin.id, symbol: coin.symbol, name: coin.name, priceGbp: price, changePct: change };
    });
  } finally {
    clearTimeout(timer);
  }
}

function databaseKey(): string {
  // New Supabase secret keys first, then the single-key fallback, then the
  // legacy service-role name. All of these are injected by the platform; the
  // function never reads a key from the request, SQL, or Vault.
  const raw = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (raw) {
    try {
      const keys = JSON.parse(raw);
      const candidate = keys && (keys.default || keys.service_role || keys.serviceRole);
      if (typeof candidate === 'string' && candidate) return candidate;
    } catch {
      // malformed JSON - fall through
    }
  }
  return Deno.env.get('SUPABASE_SECRET_KEY') ||
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ||
    '';
}

async function insertRows(rows: FeedRow[], key: string): Promise<number> {
  if (!rows.length) return 0;
  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').replace(/\/+$/, '');
  const res = await fetch(
    supabaseUrl + '/rest/v1/live_feed_events?on_conflict=source,external_id',
    {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Prefer: 'resolution=ignore-duplicates,return=representation',
      },
      body: JSON.stringify(rows),
    }
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error('insert failed HTTP ' + res.status + ': ' + detail.slice(0, 300));
  }
  const created = await res.json().catch(() => []);
  return Array.isArray(created) ? created.length : 0;
}

async function purgeOld(key: string): Promise<void> {
  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').replace(/\/+$/, '');
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const res = await fetch(
    supabaseUrl + '/rest/v1/live_feed_events?created_at=lt.' + encodeURIComponent(cutoff),
    {
      method: 'DELETE',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        Prefer: 'return=minimal',
      },
    }
  );
  if (!res.ok) throw new Error('purge failed HTTP ' + res.status);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' });

  const denied = await onlyScheduler(req);
  if (denied) return denied;

  const ownerId = (Deno.env.get('LIVE_FEED_OWNER_ID') || '').trim();
  if (!UUID_RE.test(ownerId)) return json(500, { error: 'LIVE_FEED_OWNER_ID is not configured' });

  const key = databaseKey();
  if (!key) return json(500, { error: 'Supabase database key is not available' });

  try {
    const [newsResult, priceResult] = await Promise.allSettled([
      fetchNews(ownerId),
      fetchPrices(),
    ]);

    const newsRows = newsResult.status === 'fulfilled' ? newsResult.value : [];
    const priceRows: FeedRow[] = [];
    let newsOk = false;
    let priceError: string | null = null;

    if (newsResult.status === 'fulfilled') newsOk = true;
    else console.warn('news fetch failed:', newsResult.reason);

    if (priceResult.status === 'fulfilled') {
      const prices = priceResult.value;
      const day = new Date().toISOString().slice(0, 10);
      priceRows.push(buildDailyPriceRow(prices, day, ownerId));
      for (const coin of prices) {
        if (shouldAlertMove(coin.changePct)) priceRows.push(buildMoveRow(coin, day, ownerId));
      }
    } else {
      priceError = String(priceResult.reason && priceResult.reason.message || priceResult.reason);
      console.warn('price fetch failed:', priceResult.reason);
    }

    // Cap news separately so the daily/move price rows are never cut off.
    const unique = [
      ...dedupeBySourceAndId(newsRows).slice(0, MAX_NEWS_ROWS),
      ...dedupeBySourceAndId(priceRows),
    ];
    const inserted = await insertRows(unique, key);
    await purgeOld(key).catch(err => console.warn('purge failed:', err));

    return json(200, {
      ok: newsOk && !priceError,
      inserted,
      considered: unique.length,
      priceError,
    });
  } catch (err) {
    console.error('live-feed-fetch failed:', err);
    return json(500, { error: String((err && (err as Error).message) || err) });
  }
});