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
 * Data: 8 free no-key feeds (BBC world/UK/business, The Block crypto, YouTube
 * Google Developers, Hacker News AI, Techmeme, TechCrunch AI) + one CoinGecko
 * GBP call. Duplicates across feeds are merged and capped per source. Each row
 * gets meta.importance from source count, major-event words and the editable
 * WATCHLIST. One price snapshot per UK slot (morning/midday/evening) plus one
 * row per coin at 5%+ 24h change, once per coin per day (no repeats).
 *
 * AI (optional): when OPENROUTER_API_KEY or NVIDIA_API_KEY is set, AI is only
 * called in the first 15 minutes of an even UTC hour. On those runs, up to 10
 * important stored rows that lack meta.ai_summary get a 2-sentence summary
 * written from the source text only. The update writes only meta.ai_summary
 * and meta.ai_summary_at, so headline/summary/source/link/socials/external_id
 * are never touched. OpenRouter ":free" model first, NVIDIA free tier as
 * fallback, one attempt each, no retry loops. On any AI failure the row keeps
 * its source summary and meta.ai_summary stays empty.
 *
 * Request budget: 8 feeds + 1 price + 1 stored-rows read + 1 insert + 1 meta
 * update + 1 purge + up to 2 provider attempts = 15 on an AI-eligible run;
 * 11 otherwise (no read/update/providers). 12 AI-eligible and 84 plain
 * quarter-hours a day is 1104 requests, of which 24 are AI calls (12 x 2).
 * See maxApiRequestsPerDay()/maxAiRequestsPerDay().
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const REQUEST_TIMEOUT_MS = 15000;
const MAX_ITEMS_PER_FEED = 6;
const MAX_NEWS_ROWS = 15;
const MAX_PER_SOURCE = 6;

// Editable watchlist: terms that raise importance when they appear in a
// headline or source summary. Lowercase; matched as substrings.
const WATCHLIST = ['nvidia', 'jensen huang', 'openai', 'anthropic', 'bitcoin'];

// Major-event words that raise importance. Add your own here.
const MAJOR_WORDS = [
  'breakthrough', 'record', 'record high', 'all-time', 'earnings', 'acquisition',
  'merger', 'layoffs', 'bankruptcy', 'regulation', 'regulator', 'hack', 'breach',
  'outage', 'investigation', 'lawsuit', 'tariff', 'export ban', 'unveils',
  'launch', 'partnership', 'soar', 'surge', 'plunge', 'crash', 'delivers',
  'revenue', 'profit', 'warning', 'threat', 'vulnerab',
];

const IMPORTANCE_THRESHOLD = 50;
const MAX_AI_STORIES = 10;
const AI_TIMEOUT_MS = 20000;

// AI runs only in the first 15 minutes of an even UTC hour. The scheduler
// runs every 15 minutes, so this picks the :00 run at 00:00, 02:00, ... UTC.
export function aiWindowAllowed(now: Date = new Date()): boolean {
  return now.getUTCHours() % 2 === 0 && now.getUTCMinutes() < 15;
}

// OpenRouter ":free" models (confirm exact slugs at openrouter.ai/models?filter=free).
const OPENROUTER_FREE_MODELS = [
  'nvidia/nemotron-3-ultra-500b:free',
  'google/gemma-4-26b-a4b:free',
  'z-ai/glm-5.3:free',
];
// NVIDIA free tier (build.nvidia.com), OpenAI-compatible.
const NVIDIA_FREE_MODELS = [
  'nvidia/nemotron-3-ultra',
  'nvidia/nemotron-3-5-super',
];

interface SourceDef {
  name: string;
  url: string;
  kind: string;
  maxItems: number;
}

// Free, no-key feeds. Each was verified with curl (HTTP 200 + items).
const FEEDS: SourceDef[] = [
  { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', kind: 'world', maxItems: MAX_ITEMS_PER_FEED },
  { name: 'BBC UK', url: 'https://feeds.bbci.co.uk/news/uk/rss.xml', kind: 'uk', maxItems: MAX_ITEMS_PER_FEED },
  { name: 'BBC Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml', kind: 'business', maxItems: MAX_ITEMS_PER_FEED },
  { name: 'The Block', url: 'https://www.theblock.co/rss', kind: 'crypto', maxItems: MAX_ITEMS_PER_FEED },
  { name: 'YouTube Google Developers', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC_x5XG1OV2P6uZZ5FSM9Ttw', kind: 'video', maxItems: MAX_ITEMS_PER_FEED },
  { name: 'Hacker News (AI)', url: 'https://hnrss.org/frontpage?tags=ai', kind: 'tech', maxItems: MAX_ITEMS_PER_FEED },
  { name: 'Techmeme', url: 'https://www.techmeme.com/feed.xml', kind: 'tech', maxItems: MAX_ITEMS_PER_FEED },
  { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', kind: 'tech', maxItems: MAX_ITEMS_PER_FEED },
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
      firstTag(block, 'content') || firstTag(block, 'media:description') ||
      firstTag(block, 'media:group');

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

export function toNewsRow(
  item: ParsedItem,
  sourceName: string,
  userId: string,
  kind = 'news',
): FeedRow {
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
    meta: { feed: sourceName, kind },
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

export function buildDailyPriceRow(
  coins: CoinPrice[],
  day: string,
  userId: string,
  slot: 'morning' | 'midday' | 'evening' = 'morning',
): FeedRow {
  const parts = coins.map(c =>
    c.symbol + ' ' + formatGbp(c.priceGbp) + ' (' + signedPct(c.changePct) + ')'
  );
  return {
    user_id: userId,
    event_type: 'price',
    headline: 'Crypto prices (GBP) — ' + slot,
    summary: parts.join('  ·  '),
    link: 'https://www.coingecko.com/',
    socials: [],
    source: 'CoinGecko',
    external_id: 'daily:' + slot + ':' + day,
    published_at: null,
    meta: {
      kind: 'daily',
      slot,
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
// Importance: several sources, major-event words, editable watchlist.
// ---------------------------------------------------------------------------

export function scoreImportance(input: {
  title: string;
  summary?: string;
  sources?: string[];
  watchlist?: string[];
  majorWords?: string[];
}): number {
  const text = (String(input.title || '') + ' ' + String(input.summary || '')).toLowerCase();
  const sources = Array.isArray(input.sources) ? input.sources : [];
  const watchlist = input.watchlist && input.watchlist.length ? input.watchlist : WATCHLIST;
  const major = input.majorWords && input.majorWords.length ? input.majorWords : MAJOR_WORDS;

  let score = 0;

  // Several sources reporting the same story.
  if (sources.length >= 3) score += 40;
  else if (sources.length === 2) score += 25;

  // Major-event words (distinct hits).
  let hits = 0;
  for (const w of major) {
    if (w && text.includes(String(w).toLowerCase())) hits++;
  }
  if (hits >= 3) score += 30;
  else if (hits === 2) score += 20;
  else if (hits === 1) score += 10;

  // Watchlist mentions.
  let watch = 0;
  for (const w of watchlist) {
    if (w && text.includes(String(w).toLowerCase())) watch++;
  }
  if (watch >= 2) score += 40;
  else if (watch === 1) score += 20;

  return Math.max(0, Math.min(100, score));
}

export function isImportant(importance: number): boolean {
  return Number.isFinite(importance) && importance >= IMPORTANCE_THRESHOLD;
}

function normalizeTitle(title: string): string {
  return String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function titleTokens(title: string): Set<string> {
  return new Set(normalizeTitle(title).split(' ').filter(t => t.length > 2));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

// Merge stories reported by several feeds into one row, boost importance by
// the number of sources, and keep the richest summary.
export function mergeDuplicates(rows: FeedRow[]): FeedRow[] {
  const clusters: Array<{ rep: FeedRow; tokens: Set<string>; rows: FeedRow[]; sources: Set<string> }> = [];

  for (const row of rows) {
    const tokens = titleTokens(row.headline);
    let target: typeof clusters[number] | null = null;
    for (const c of clusters) {
      if (normalizeTitle(row.headline) === normalizeTitle(c.rep.headline) ||
        jaccard(tokens, c.tokens) >= 0.75) {
        target = c;
        break;
      }
    }
    if (target) {
      target.rows.push(row);
      target.sources.add(row.source);
    } else {
      clusters.push({ rep: row, tokens, rows: [row], sources: new Set([row.source]) });
    }
  }

  const merged: FeedRow[] = clusters.map(c => {
    const rep = c.rows.slice().sort((a, b) => {
      const sa = String(a.summary || '').length;
      const sb = String(b.summary || '').length;
      if (sb !== sa) return sb - sa;
      return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
    })[0];

    const sources = Array.from(c.sources);
    const importance = scoreImportance({
      title: rep.headline,
      summary: c.rows.map(r => String(r.summary || '')).join(' '),
      sources,
    });

    const meta: Record<string, unknown> = Object.assign({}, rep.meta, {
      importance,
      important: isImportant(importance),
      source_count: sources.length,
      sources,
    });
    if (sources.length > 1) meta.merged = true;

    return Object.assign({}, rep, {
      summary: c.rows.map(r => String(r.summary || '')).filter(Boolean).sort((a, b) => b.length - a.length)[0] || rep.summary,
      meta,
    });
  });

  return merged;
}

// Cap how many rows one source can contribute to the final list.
export function capPerSource(rows: FeedRow[], max: number = MAX_PER_SOURCE): FeedRow[] {
  const counts = new Map<string, number>();
  const sorted = rows.slice().sort((a, b) => {
    const ia = Number((a.meta && a.meta.importance) || 0);
    const ib = Number((b.meta && b.meta.importance) || 0);
    if (ib !== ia) return ib - ia;
    return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
  });
  const out: FeedRow[] = [];
  for (const row of sorted) {
    const n = counts.get(row.source) || 0;
    if (n >= max) continue;
    counts.set(row.source, n + 1);
    out.push(row);
  }
  return out;
}

export function buildNewsRows(items: ParsedItem[], sourceName: string, userId: string, kind = 'news'): FeedRow[] {
  return items.map(item => toNewsRow(item, sourceName, userId, kind));
}

// ---------------------------------------------------------------------------
// UK price slots: morning before 12:00, midday before 18:00, evening after.
// ---------------------------------------------------------------------------

export type PriceSlot = 'morning' | 'midday' | 'evening';

export function ukSlot(date: Date = new Date()): PriceSlot {
  const hour = Number(new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', hour12: false, timeZone: 'Europe/London',
  }).format(date));
  if (hour < 12) return 'morning';
  if (hour < 18) return 'midday';
  return 'evening';
}

export function ukDay(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/London',
  }).formatToParts(date);
  const get = (t: string) => (parts.find(p => p.type === t) || { value: '' }).value;
  return get('year') + '-' + get('month') + '-' + get('day');
}

// ---------------------------------------------------------------------------
// AI summaries: one batched request per run, OpenRouter :free then NVIDIA free.
// ---------------------------------------------------------------------------

export interface SummaryStory {
  externalId: string;
  headline: string;
  source: string;
  text: string;
}

export function buildSummaryPrompt(stories: SummaryStory[]): string {
  const lines = stories.map((s, i) =>
    '[' + (i + 1) + '] id=' + s.externalId + '\nSource: ' + s.source + '\nHeadline: ' + s.headline + '\nSource text:\n' + s.text
  ).join('\n\n');

  return 'You write short news summaries for a busy person.\n' +
    'Using ONLY the "Source text" provided for each story, write exactly 2 plain sentences per story. ' +
    'Do not invent facts, names, numbers or causes that are not in the source text. ' +
    'If the source text is too short to write two sentences, write one clear sentence.\n\n' +
    'Return ONLY a JSON object shaped like {"summaries":{"<id>":"<summary>"}}. ' +
    'Use the exact id values from the story list. No markdown, no commentary.\n\n' +
    lines;
}

export function parseAiSummaries(text: string): Record<string, string> {
  const raw = String(text || '');
  const out: Record<string, string> = {};
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end <= start) return out;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return out;
  }
  const summaries = (parsed && (parsed as any).summaries) || {};
  if (!summaries || typeof summaries !== 'object') return out;
  for (const [id, value] of Object.entries(summaries)) {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    if (text) out[id] = text.slice(0, SUMMARY_MAX);
  }
  return out;
}

export interface AiDeps {
  fetchImpl: typeof fetch;
  openrouterKey?: string;
  nvidiaKey?: string;
  timeoutMs?: number;
}

// One batched request per run. OpenRouter free first, NVIDIA free fallback,
// one attempt each (no retry loop).
export async function summarizeStories(
  stories: SummaryStory[],
  deps: AiDeps
): Promise<Record<string, string>> {
  if (!stories.length) return {};
  const fetchImpl = deps.fetchImpl;
  const timeout = deps.timeoutMs || AI_TIMEOUT_MS;
  const prompt = buildSummaryPrompt(stories);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  const call = async (url: string, model: string, apiKey: string) => {
    const res = await fetchImpl(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 1200,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const text = data && data.choices && data.choices[0] && data.choices[0].message &&
      data.choices[0].message.content;
    return String(text || '');
  };

  try {
    if (deps.openrouterKey) {
      try {
        return parseAiSummaries(await call(
          'https://openrouter.ai/api/v1/chat/completions',
          OPENROUTER_FREE_MODELS[0],
          deps.openrouterKey
        ));
      } catch (e) {
        // fall through to NVIDIA once
      }
    }
    if (deps.nvidiaKey) {
      try {
        return parseAiSummaries(await call(
          'https://integrate.api.nvidia.com/v1/chat/completions',
          NVIDIA_FREE_MODELS[0],
          deps.nvidiaKey
        ));
      } catch (e) {
        // no summary; caller keeps the source summary
      }
    }
    return {};
  } finally {
    clearTimeout(timer);
  }
}

export function selectSummaryCandidates(
  rows: FeedRow[],
  existingExternalIds: Set<string> | null | undefined,
  max: number = MAX_AI_STORIES
): SummaryStory[] {
  const existing = existingExternalIds || new Set<string>();
  return rows
    .filter(r => r.event_type === 'news')
    .filter(r => !existing.has(r.external_id))
    .filter(r => isImportant(Number((r.meta && r.meta.importance) || 0)))
    .sort((a, b) => {
      const ia = Number((a.meta && a.meta.importance) || 0);
      const ib = Number((b.meta && b.meta.importance) || 0);
      if (ib !== ia) return ib - ia;
      return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
    })
    .slice(0, max)
    .map(r => ({
      externalId: r.external_id,
      headline: r.headline,
      source: r.source,
      text: String(r.summary || r.headline || '').slice(0, 4000),
    }));
}

export interface StoredNewsRow extends FeedRow {
  id: number;
}

// Read stored news rows that still need a summary. Returns full rows (not just
// ids) so the update can touch meta only and the same rows feed the AI prompt.
export async function fetchStoredNewsRows(
  key: string,
  ownerId: string,
  max: number = MAX_AI_STORIES,
): Promise<StoredNewsRow[]> {
  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set('select', 'id,user_id,event_type,headline,summary,link,socials,source,external_id,published_at,meta');
  params.set('user_id', 'eq.' + ownerId);
  params.set('event_type', 'eq.news');
  params.set('meta->>ai_summary', 'is.null');
  params.set('order', 'published_at.desc');
  params.set('limit', String(Math.max(max, 100)));
  const res = await fetch(
    supabaseUrl + '/rest/v1/live_feed_events?' + params.toString(),
    {
      method: 'GET',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        Accept: 'application/json',
      },
    }
  );
  if (!res.ok) throw new Error('stored rows HTTP ' + res.status);
  const data = await res.json().catch(() => []);
  if (!Array.isArray(data)) return [];
  return data
    .filter((r): r is StoredNewsRow => !!r && r.event_type === 'news' && !!r.external_id && typeof r.id === 'number')
    .filter(r => !r.meta || !r.meta.ai_summary)
    .filter(r => isImportant(Number((r.meta && r.meta.importance) || 0)))
    .sort((a, b) => Number((b.meta && b.meta.importance) || 0) - Number((a.meta && a.meta.importance) || 0)
      || new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime())
    .slice(0, max);
}

// Update only meta for the rows that got a summary. The PATCH body contains
// nothing but meta, so no other column can change.
export async function updateMetaSummaries(
  key: string,
  updates: Array<{ id: number; meta: Record<string, unknown> }>,
): Promise<number> {
  if (!updates.length) return 0;
  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').replace(/\/+$/, '');
  const ids = updates.map(u => u.id).join(',');
  const res = await fetch(
    supabaseUrl + '/rest/v1/live_feed_events?id=in.(' + ids + ')',
    {
      method: 'PATCH',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(updates.map(u => ({ id: u.id, meta: u.meta }))),
    }
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error('meta update failed HTTP ' + res.status + ': ' + detail.slice(0, 300));
  }
  const data = await res.json().catch(() => []);
  return Array.isArray(data) ? data.length : 0;
}

// ---------------------------------------------------------------------------
// Request budget: 8 feeds + price + stored-rows read + insert + meta update
// + purge + up to 2 provider attempts = 15 on an AI-eligible run; 11 plain.
// 12 AI-eligible + 84 plain quarter-hours/day = 1104 requests, 24 AI calls.
// ---------------------------------------------------------------------------

const AI_ELIGIBLE_RUNS_PER_DAY = 12; // even UTC hours, the :00 slot
const MAX_PROVIDERS_PER_AI_RUN = 2; // OpenRouter first, NVIDIA fallback

export function maxAiRequestsPerDay(): number {
  return AI_ELIGIBLE_RUNS_PER_DAY * MAX_PROVIDERS_PER_AI_RUN;
}

export function maxApiRequestsPerDay(): number {
  // AI-eligible run: feeds + price + stored-rows read + insert + meta update
  // + purge + up to 2 provider attempts. Plain run: feeds + price + insert
  // + purge. 12 AI-eligible and 84 plain quarter-hours per day.
  const aiRun = FEEDS.length + 1 + 1 + 1 + 1 + 1 + MAX_PROVIDERS_PER_AI_RUN;
  const plainRun = FEEDS.length + 1 + 1 + 1;
  const plainRunsPerDay = 96 - AI_ELIGIBLE_RUNS_PER_DAY;
  return AI_ELIGIBLE_RUNS_PER_DAY * aiRun + plainRunsPerDay * plainRun;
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
      .slice(0, feed.maxItems)
      .map(item => toNewsRow(item, feed.name, ownerId, feed.kind));
  }));

  const rows: FeedRow[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') rows.push(...result.value);
    else console.warn('feed failed:', result.reason);
  }
  if (!rows.length) throw new Error('all news feeds failed');

  // Merge cross-feed duplicates, cap per source, then cap the total.
  const merged = mergeDuplicates(rows);
  const capped = capPerSource(merged, MAX_PER_SOURCE);
  return capped.slice(0, MAX_NEWS_ROWS);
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

export async function handleLiveFeed(req: Request, now: Date = new Date()): Promise<Response> {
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
      const day = ukDay(now);
      const slot = ukSlot(now);
      priceRows.push(buildDailyPriceRow(prices, day, ownerId, slot));
      for (const coin of prices) {
        if (shouldAlertMove(coin.changePct)) priceRows.push(buildMoveRow(coin, day, ownerId));
      }
    } else {
      priceError = String(priceResult.reason && priceResult.reason.message || priceResult.reason);
      console.warn('price fetch failed:', priceResult.reason);
    }

    // Insert source-faithfully first. AI summaries are applied by the separate
    // meta-only update below, never by rewriting the inserted rows.
    const unique = [
      ...dedupeBySourceAndId(newsRows).slice(0, MAX_NEWS_ROWS),
      ...dedupeBySourceAndId(priceRows),
    ];
    const inserted = await insertRows(unique, key);
    await purgeOld(key).catch(err => console.warn('purge failed:', err));

    // AI: only in the first 15 minutes of an even UTC hour. On those runs,
    // summarise up to 10 important stored rows that lack meta.ai_summary and
    // update only meta. Newly inserted rows are included because they are
    // stored by then; on any other run no AI call and no meta update happen.
    let updated = 0;
    const openrouterKey = Deno.env.get('OPENROUTER_API_KEY') || '';
    const nvidiaKey = Deno.env.get('NVIDIA_API_KEY') || '';
    if (newsOk && (openrouterKey || nvidiaKey) && aiWindowAllowed(now)) {
      try {
        const stored = await fetchStoredNewsRows(key, ownerId, MAX_AI_STORIES);
        const candidates = selectSummaryCandidates(stored, new Set(), MAX_AI_STORIES);
        if (candidates.length) {
          const summaries = await summarizeStories(candidates, {
            fetchImpl: fetch,
            openrouterKey: openrouterKey || undefined,
            nvidiaKey: nvidiaKey || undefined,
          });
          const patches = candidates
            .filter(c => summaries[c.externalId])
            .map(c => {
              const row = stored.find(r => r.external_id === c.externalId);
              if (!row) return null;
              return {
                id: row.id,
                meta: Object.assign({}, row.meta, {
                  ai_summary: summaries[c.externalId],
                  ai_summary_at: new Date().toISOString(),
                }),
              };
            })
            .filter((p): p is { id: number; meta: Record<string, unknown> } => p !== null);
          if (patches.length) updated = await updateMetaSummaries(key, patches);
        }
      } catch (err) {
        console.warn('ai summary skipped:', err);
      }
    }

    return json(200, {
      ok: newsOk && !priceError,
      inserted,
      considered: unique.length,
      priceError,
      updated,
    });
  } catch (err) {
    console.error('live-feed-fetch failed:', err);
    return json(500, { error: String((err && (err as Error).message) || err) });
  }
}

Deno.serve((req) => handleLiveFeed(req));