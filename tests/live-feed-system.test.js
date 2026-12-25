const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const FEED_JS = path.join(ROOT, 'js', '04-feed-ui.js');
const AUTH_JS = path.join(ROOT, 'js', '05-auth.js');
const LISTS_JS = path.join(ROOT, 'js', '09-lists-stubs.js');

function el() {
  return {
    innerHTML: '',
    textContent: '',
    style: {},
    scrollTop: 0,
    dataset: {},
    querySelectorAll: () => [],
    addEventListener: () => {},
  };
}

// Load the real 04-feed-ui.js in a minimal sandbox: no browser, no network.
// renderFeed()/updateBadges() live in 06-render-shell.js, so they are stubbed
// here; everything under test (isSystemFeedItem, systemFeedItems, addFeedItem,
// renderFeedBody, renderSystemSection) is the real code from disk.
function makeFeed() {
  const elements = {};
  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    state: { liveFeed: [] },
    document: {
      getElementById: (id) => {
        if (!elements[id]) elements[id] = el();
        return elements[id];
      },
    },
    esc: (s) => String(s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    )),
    renderFeed: () => {},
    updateBadges: () => {},
    window: { getLiveFeedItems: undefined },
  };
  sandbox.$ = (sel) => sandbox.document.getElementById(String(sel).replace(/^#/, ''));
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(FEED_JS, 'utf8'), sandbox, { filename: '04-feed-ui.js' });
  return { sandbox, elements };
}

const iso = (ms) => new Date(ms).toISOString();

test('system messages are hidden from the Home feed, including old unsaved ones', () => {
  const { sandbox, elements } = makeFeed();
  const now = Date.now();
  sandbox.state.liveFeed = [
    { time: iso(now - 1000), type: 'news', message: 'Big news story' },
    { time: iso(now - 2000), type: 'sync', message: 'Synced from cloud' },          // legacy, no flag
    { time: iso(now - 3000), type: 'sync', message: 'State saved to cloud', system: true },
    { time: iso(now - 4000), type: 'sync', message: 'Opened quest: Run 5k' },        // user action, stays
    { time: iso(now - 5000), type: 'price', message: 'BTC price move' },
    { time: iso(now - 6000), type: 'opp', message: 'New opportunity' },
  ];
  sandbox.renderFeedBody();
  const html = elements['feedBody'].innerHTML;

  assert.match(html, /Big news story/);
  assert.match(html, /BTC price move/);
  assert.match(html, /New opportunity/);
  assert.match(html, /Opened quest: Run 5k/);
  assert.doesNotMatch(html, /Synced from cloud/);
  assert.doesNotMatch(html, /State saved to cloud/);
});

test('addFeedItem tags routine sync/save messages as system and hides them', () => {
  const { sandbox, elements } = makeFeed();
  sandbox.addFeedItem('sync', 'State saved to cloud');

  assert.equal(sandbox.state.liveFeed.length, 1);
  assert.equal(sandbox.state.liveFeed[0].system, true);

  sandbox.renderFeedBody();
  assert.doesNotMatch(elements['feedBody'].innerHTML, /State saved to cloud/);
});

test('systemFeedItems returns newest first and caps at 30', () => {
  const { sandbox } = makeFeed();
  const now = Date.now();
  const items = [];
  for (let i = 0; i < 40; i++) {
    // index 0 = newest
    items.push({
      time: iso(now - i * 1000),
      type: 'sync',
      message: 'State saved to cloud',
      system: true,
    });
  }
  sandbox.state.liveFeed = items;

  const list = sandbox.systemFeedItems();
  assert.equal(list.length, 30);
  assert.equal(list[0].time, iso(now));           // newest first
  assert.equal(list[29].time, iso(now - 29 * 1000)); // last 30
});

test('renderSystemSection renders only system rows and the count', () => {
  const { sandbox, elements } = makeFeed();
  const now = Date.now();
  sandbox.state.liveFeed = [
    { time: iso(now - 1000), type: 'news', message: 'Keep me visible' },
    { time: iso(now - 2000), type: 'sync', message: 'Synced from cloud', system: true },
    { time: iso(now - 3000), type: 'sync', message: 'Loaded from local cache' }, // legacy, no flag
  ];
  sandbox.renderSystemSection();

  const html = elements['activitySystemList'].innerHTML;
  const rows = html.match(/activity-system-row/g) || [];
  assert.equal(rows.length, 2);                    // legacy row included, news excluded
  assert.match(html, /Synced from cloud/);
  assert.match(html, /Loaded from local cache/);
  assert.doesNotMatch(html, /Keep me visible/);
  assert.equal(elements['activitySystemCount'].textContent, '2');
});

test('adding system rows never evicts real news items from the feed', () => {
  const { sandbox } = makeFeed();
  const now = Date.now();
  const feed = [];
  for (let i = 0; i < 50; i++) {
    // i=0 oldest, i=49 newest
    feed.push({ time: iso(now - (200 - i) * 1000), type: 'news', message: 'News ' + i });
  }
  for (let i = 0; i < 50; i++) {
    feed.push({
      time: iso(now - (100 - i) * 1000),
      type: 'sync',
      message: 'State saved to cloud',
      system: true,
    });
  }
  assert.equal(feed.length, 100);
  assert.equal(feed[0].message, 'News 0');
  assert.equal(feed[99].message, 'State saved to cloud');
  sandbox.state.liveFeed = feed;

  sandbox.addFeedItem('sync', 'State saved to cloud'); // would hit the 100 cap

  assert.equal(sandbox.state.liveFeed.length, 100);
  assert.equal(sandbox.state.liveFeed.filter(i => i.type === 'news').length, 50);
  assert.ok(sandbox.state.liveFeed.some(i => i.message === 'News 0'), 'oldest news kept');
});

test('routine success toasts are gone; failures, offline and newer-data warnings remain', () => {
  const auth = fs.readFileSync(AUTH_JS, 'utf8');
  assert.doesNotMatch(auth, /showToast\('Saved to cloud'/);
  assert.match(auth, /addFeedItem\('sync', 'State saved to cloud'\)/);

  // Warnings and failures must still toast.
  assert.match(auth, /Cloud save failed/);
  assert.match(auth, /Offline — saved locally only/);
  assert.match(auth, /Cloud not checked/);
  assert.match(auth, /loaded the newer version/);
  assert.match(auth, /Could not load the newer version/);

  const lists = fs.readFileSync(LISTS_JS, 'utf8');
  assert.doesNotMatch(lists, /showToast\('Saved \(cloud \+ local\)'/);
  assert.doesNotMatch(lists, /showToast\('Synced'/);
});

test('dashboard.html has the collapsed System section inside the Activity pop-out', () => {
  const html = fs.readFileSync(path.join(ROOT, 'dashboard.html'), 'utf8');
  assert.match(html, /id="activitySystem"/);
  assert.match(html, /id="activitySystemList"/);
  assert.match(html, /id="activitySystemCount"/);
  // It sits inside the activity panel, after the log list.
  const panel = html.slice(html.indexOf('id="activityPanel"'));
  assert.ok(panel.indexOf('id="activityLogList"') < panel.indexOf('id="activitySystem"'));
});