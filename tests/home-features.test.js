// Catch-up (important, older than 2h, unseen, max 5), deadline reminders
// (goals/expiring offers within 7 days) and the Deals build-only source list.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'js', '16-home-features.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');

function makeCtx(opts) {
  opts = opts || {};
  const storage = new Map();
  const state = {
    liveFeed: opts.liveFeed || [],
    quests: opts.quests || { main: [], ongoing: [] },
    opportunities: opts.opportunities || []
  };
  const ctx = {
    console,
    localStorage: {
      getItem: function (k) { return storage.has(k) ? storage.get(k) : null; },
      setItem: function (k, v) { storage.set(k, String(v)); },
      removeItem: function (k) { storage.delete(k); }
    },
    state: state,
    feedImportance: function (it) { return it.score || 0; },
    showToast: function () {},
    openGoalRow: function () {},
    openOfferRow: function () {},
    window: {
      getLiveFeedItems: function () { return state.liveFeed; },
      matchMedia: function () { return { matches: false, addEventListener: function () {}, addListener: function () {} }; }
    }
  };
  return ctx;
}
function run(ctx) {
  vm.createContext(ctx);
  vm.runInContext(js, ctx, { filename: '16-home-features.js' });
  return ctx;
}

test('catch-up keeps only important, old, unseen stories and caps at 5', () => {
  const now = Date.now();
  const old = now - 3 * 86400000;
  const ctx = run(makeCtx({
    liveFeed: [
      { externalId: 'old-new', headline: 'Old important unseen', time: old, score: 2 },
      { externalId: 'seen-old', headline: 'Old important seen', time: old, score: 2 },
      { externalId: 'recent-new', headline: 'Recent important', time: now - 3600000, score: 2 },
      { externalId: 'old-low', headline: 'Old low importance', time: old, score: 0 }
    ]
  }));
  ctx.localStorage.setItem('dz_catchup_seen', JSON.stringify({ 'seen-old': 1 }));
  const items = ctx.getCatchUpItems();
  assert.equal(items.length, 1);
  assert.equal(items[0].externalId, 'old-new');
  assert.equal(ctx.getCatchUpItems().length, 1);

  // Mark seen -> disappears.
  ctx.markCatchUpSeen('old-new');
  assert.equal(ctx.getCatchUpItems().length, 0);
});

test('deadlines include goals and expiring opportunities within 7 days, sorted and capped', () => {
  const now = Date.now();
  const iso = function (days) { return new Date(now + days * 86400000).toISOString().slice(0, 10); };
  const ctx = run(makeCtx({
    quests: {
      main: [
        { id: 'g1', title: '3-day goal', deadline: iso(3), done: false },
        { id: 'g2', title: '10-day goal', deadline: iso(10), done: false },
        { id: 'g3', title: 'Ongoing', deadline: 'ongoing', done: false },
        { id: 'g4', title: 'Done soon', deadline: iso(1), done: true }
      ],
      ongoing: [
        { id: 'g5', title: 'Overdue goal', deadline: iso(-1), done: false }
      ]
    },
    opportunities: [
      { id: 'o1', type: 'expiring', title: 'Offer 2 days', expiresAt: new Date(now + 2 * 86400000).toISOString() },
      { id: 'o2', type: 'expiring', title: 'Offer 30 days', expiresAt: new Date(now + 30 * 86400000).toISOString() },
      { id: 'o3', type: 'active', title: 'Active offer', expiresAt: new Date(now + 1 * 86400000).toISOString() }
    ]
  }));
  const rows = ctx.getDeadlineItems();
  assert.deepEqual(Array.from(rows.map(function (r) { return r.id; })), ['g5', 'o1', 'g1']);
  assert.equal(rows.length, 3);
  assert.equal(ctx.deadlineLabel(-1), '1d overdue');
  assert.equal(ctx.deadlineLabel(0), 'Due today');
  assert.equal(ctx.deadlineLabel(4), 'In 4d');
});

test('Deals list is build-only, uses the free legislation feed and records the Companies House limit', () => {
  assert.match(js, /legislation\.gov\.uk/);
  assert.match(js, /Build only/);
  assert.match(js, /600 requests/);
  assert.match(js, /no live fetch/);
});

test('feature card styles exist for catch-up, deadlines and Deals', () => {
  for (const sel of ['.feature-card', '.catchup-headline', '.catchup-controls', '.deadline-row', '.deals-row', '.deals-note']) {
    assert.match(css, new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
