// Feed preview cap regression test (FEED BRIEF: important first, capped, "Show all").
// Minimal sandbox: loads the real js/04-feed-ui.js, stubs the tiny DOM surface it
// touches, and checks the 19 -> 10 cap, the Show all action, and importance order.
// No network, no Supabase, no saved-state writes.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

const SRC = '/Users/dylanos/Desktop/Dizzac/dashboard/js/04-feed-ui.js';
const html = fs.readFileSync(SRC, 'utf8');

function makeBody() {
  return {
    innerHTML: '',
    scrollTop: 0,
    querySelectorAll(sel) {
      if (sel === '.ticker[data-opp-id]') return [];
      return [];
    }
  };
}

function load(items) {
  const body = makeBody();
  const sandbox = {
    console,
    document: {
      createElement: () => ({ style: {}, setAttribute() {}, appendChild() {}, remove() {} }),
      querySelector: () => null
    },
    $: (sel) => (sel === '#feedBody' ? body : null),
    esc: (t) => String(t == null ? '' : t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    window: {},
    state: { liveFeed: items },
    getLiveFeedItems: () => items,
    setTimeout: () => 0,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(html, sandbox, { filename: '04-feed-ui.js' });
  sandbox.renderFeedBody();
  return { body, sandbox };
}

const items = Array.from({ length: 19 }, (_, i) => ({
  time: new Date(Date.now() - i * 60000).toISOString(),
  type: 'news',
  headline: 'Fixture story ' + (i + 1),
  importance: i % 7,
  meta: { importance: i % 7 },
  sources: ['Test source'],
  actions: []
}));

// The highest importance is 6 (i = 6), so it must be the first row.
items[6].headline = 'Highest importance fixture';
const { body, sandbox } = load(items);
const count = (body.innerHTML.match(/class="ticker feed-item/g) || []).length;
assert.equal(count, 10, 'expected 10 preview rows, got ' + count);
assert.ok(body.innerHTML.indexOf('Show all (19)') >= 0, 'expected Show all (19) button');
const firstHeadline = body.innerHTML.match(/<div class="feed-headline">([^<]*)/)[1];
assert.ok(firstHeadline.indexOf('Highest importance') >= 0, 'expected highest-importance story first, got: ' + firstHeadline);

// Show all expands to every row.
sandbox.feedShowAll();
const allCount = (body.innerHTML.match(/class="ticker feed-item/g) || []).length;
assert.equal(allCount, 19, 'expected 19 rows after Show all, got ' + allCount);
assert.ok(body.innerHTML.indexOf('Show all') < 0, 'Show all button should disappear when everything is shown');

// Meta-only rows must rank through meta.importance (F09: the Edge Function
// stores the score there; 14-live-feed lifts it, but the UI must not depend on
// that lift alone).
const metaOnly = [
  { time: '2026-12-20T00:00:00Z', type: 'news', headline: 'Meta only high', meta: { importance: 100 }, sources: ['S'], actions: [] },
  { time: '2026-12-25T00:00:00Z', type: 'news', headline: 'Top level low', importance: 1, meta: { importance: 1 }, sources: ['S'], actions: [] }
];
const metaBody = load(metaOnly).body;
const metaFirst = metaBody.innerHTML.match(/<div class="feed-headline">([^<]*)/)[1];
assert.ok(metaFirst.indexOf('Meta only high') >= 0, 'expected meta-only high importance first, got: ' + metaFirst);

console.log('PASS feed preview cap: 19 -> 10 + Show all, importance first, meta fallback');
