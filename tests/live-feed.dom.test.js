const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const MODULE = path.resolve(__dirname, '..', 'js', '14-live-feed.js');

const tick = () => new Promise(resolve => setImmediate(resolve));

function row(id, createdAt, headline, extra = {}) {
  return {
    id,
    created_at: createdAt,
    event_type: extra.event_type || 'news',
    headline,
    summary: extra.summary || null,
    link: extra.link || 'https://example.com/' + id,
    socials: [],
    source: extra.source || 'Test source',
    external_id: 'ext-' + id,
  };
}

/**
 * Minimal browser-ish sandbox so the real dashboard module can be executed
 * without a browser. The module is loaded as-is from disk.
 */
function makeHarness(handler) {
  const listeners = { document: {}, window: {} };
  const storage = {};
  const intervals = [];
  const timers = [];
  const renders = [];
  const toasts = [];
  const saveCalls = [];
  let callIndex = 0;

  const localOnly = [{ id: 'local-1', time: '2026-12-24T22:00:00.000Z', type: 'sync', message: 'local only' }];

  const sandbox = {
    console: { warn: () => {}, error: () => {}, log: () => {} },
    document: {
      readyState: 'complete',
      visibilityState: 'visible',
      addEventListener: (evt, fn) => {
        (listeners.document[evt] = listeners.document[evt] || []).push(fn);
      },
    },
    window: {
      addEventListener: (evt, fn) => {
        (listeners.window[evt] = listeners.window[evt] || []).push(fn);
      },
    },
    localStorage: {
      getItem: key => (key in storage ? storage[key] : null),
      setItem: (key, value) => { storage[key] = String(value); },
    },
    URLSearchParams,
    state: { liveFeed: localOnly },
    getSession: () => ({ access_token: 'test-token' }),
    apiFetch: () => {
      const index = callIndex++;
      return Promise.resolve(handler(index)).then(payload => {
        if (payload && payload.__error) {
          return { ok: false, status: payload.__error, json: () => Promise.resolve(payload) };
        }
        return { ok: true, status: 200, json: () => Promise.resolve(payload) };
      });
    },
    renderFeedBody: () => {},
    updateBadges: () => {},
    showToast: message => toasts.push(message),
    saveState: () => { saveCalls.push('saveState'); },
    setInterval: (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; },
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: () => {},
  };

  // Render helper mirrors the real thing: merged items when available, else local.
  sandbox.renderFeedBody = () => {
    renders.push(typeof sandbox.window.getLiveFeedItems === 'function'
      ? sandbox.window.getLiveFeedItems().length
      : localOnly.length);
  };

  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(MODULE, 'utf8'), sandbox, { filename: '14-live-feed.js' });

  return {
    sandbox,
    storage,
    intervals,
    timers,
    renders,
    toasts,
    saveCalls,
    locals: localOnly,
    load: async () => { await tick(); await tick(); },
  };
}

test('first load marks rows as seen and does not toast', async () => {
  const h = makeHarness(() => Promise.resolve([
    row(1, '2026-12-24T23:00:00.000Z', 'First story'),
    row(2, '2026-12-24T22:30:00.000Z', 'Second story'),
  ]));

  await h.load();

  assert.equal(typeof h.sandbox.window.getLiveFeedItems, 'function', 'getter should exist');
  assert.equal(h.renders.at(-1), 3, '2 remote + 1 local item rendered');
  assert.equal(h.storage.dz_feed_seen, '2026-12-24T23:00:00.000Z',
    'newest row should be the seen mark, so the badge starts at zero');
  assert.equal(h.toasts.length, 0, 'no toast on first load');
  assert.equal(h.saveCalls.length, 0, 'must not save state');
});

test('new items are added once, render once and toast once per batch', async () => {
  const h = makeHarness(call => Promise.resolve(call === 0
    ? [row(1, '2026-12-24T23:00:00.000Z', 'First story')]
    : [row(9, '2026-12-24T23:30:00.000Z', 'Brand new story')]));

  await h.load();
  const before = h.toasts.length;

  h.intervals[0].fn(); // poll
  await tick();

  assert.equal(h.toasts.length, before + 1);
  assert.equal(h.toasts.at(-1), '1 new live feed item');
  assert.equal(h.renders.at(-1), 3, '1 remote + 1 new remote + 1 local');

  const items = h.sandbox.window.getLiveFeedItems();
  assert.equal(items.filter(i => i.remoteId === 9).length, 1, 'row appears once');

  // Poll again with the same row: dedupe, no duplicate, no second toast.
  h.intervals[0].fn();
  await tick();
  assert.equal(h.toasts.length, before + 1, 'no duplicate toast');
  assert.equal(h.sandbox.window.getLiveFeedItems().filter(i => i.remoteId === 9).length, 1);
  assert.equal(h.saveCalls.length, 0, 'must not save state on poll');
});

test('missing table leaves the dashboard on local state only', async () => {
  const h = makeHarness(() => Promise.resolve({ __error: 404, code: 'PGRST205' }));

  await h.load();

  assert.equal(h.sandbox.window.getLiveFeedItems, undefined,
    'getter must not be defined so 04 falls back to local state');
  assert.equal(h.toasts.length, 0, 'no toast when the table is missing');
  assert.equal(h.saveCalls.length, 0, 'must not save state');

  h.sandbox.renderFeedBody();
  assert.equal(h.renders.at(-1), 1, 'renders the local feed exactly as before');
});

test('60-second interval is registered and no saveState path is reachable', async () => {
  const h = makeHarness(() => Promise.resolve([]));
  await h.load();

  assert.equal(h.intervals.length, 1);
  assert.equal(h.intervals[0].ms, 60000, 'poll must run every 60 seconds');
  assert.equal(h.saveCalls.length, 0);
});