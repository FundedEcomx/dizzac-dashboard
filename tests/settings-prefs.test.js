// Settings: motion/density, feed topics, watchlist, quiet hours.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'js', '17-settings-prefs.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'dashboard.html'), 'utf8');

test('the settings card exposes motion, density, topics, watchlist and quiet hours', () => {
  for (const sel of ['data-motion-choice', 'data-density-choice', 'data-topic="AI"', 'id="watchlistInput"', 'id="quietStart"', 'id="quietEnd"']) {
    assert.match(html, new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  for (const sel of ['.pref-block', '.topic-picker', '.topic-chip', '#watchlistInput', '.pref-row']) {
    assert.match(css, new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  }
});

test('density, topics, watchlist and quiet hours persist and apply', () => {
  const storage = new Map();
  const attrs = {};
  const ctx = {
    console,
    localStorage: {
      getItem: function (k) { return storage.has(k) ? storage.get(k) : null; },
      setItem: function (k, v) { storage.set(k, String(v)); },
      removeItem: function (k) { storage.delete(k); }
    },
    document: {
      documentElement: {
        setAttribute: function (k, v) { attrs[k] = v; },
        getAttribute: function (k) { return attrs[k] || null; }
      },
      querySelectorAll: function () { return []; },
      addEventListener: function () {}
    },
    window: {}
  };
  vm.createContext(ctx);
  vm.runInContext(js, ctx, { filename: '17-settings-prefs.js' });

  assert.equal(ctx.getDensity(), 'comfortable');
  assert.equal(ctx.getTopics().length, 5);
  assert.equal(ctx.getWatchlist(), '');

  ctx.setDensity('compact');
  assert.equal(ctx.localStorage.getItem('dz_density'), 'compact');
  assert.equal(attrs['data-density'], 'compact');

  ctx.setTopics(['AI', 'Video']);
  assert.deepEqual(JSON.parse(ctx.localStorage.getItem('dz_feed_topics')), ['AI', 'Video']);
  assert.equal(attrs['data-feed-topics'], 'AI,Video');

  ctx.setWatchlist('Nvidia, Companies House');
  assert.equal(ctx.getWatchlist(), 'Nvidia, Companies House');
  assert.equal(ctx.matchesAny('Nvidia earnings', ['Nvidia']), true);
  assert.equal(ctx.matchesAny('Crypto news', ['Nvidia']), false);

  const now = new Date();
  const pad = function (n) { return String(n).padStart(2, '0'); };
  const start = pad(now.getHours()) + ':' + pad(now.getMinutes());
  const end = pad((now.getHours() + 1) % 24) + ':' + pad(now.getMinutes());
  ctx.setQuiet(start, end);
  assert.equal(ctx.isQuietNow(), true);
  assert.equal(ctx.getQuiet().start, start);
});
