// Motion: OS preference, full/reduced/off, feed arrivals, and the existing
// widget drag. The CSS is the source of truth for reduced motion.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'js', '15-motion.js'), 'utf8');
const feed = fs.readFileSync(path.join(root, 'js', '04-feed-ui.js'), 'utf8');

test('CSS has reduced-motion and off modes, feed arrivals and drag states', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\[data-motion="reduced"\]/);
  assert.match(css, /\[data-motion="off"\]/);
  assert.match(css, /\.feed-item\.is-new/);
  assert.match(css, /\.layout-dragging/);
  assert.match(css, /button:active/);
});

test('feed marks only new keys as arrivals', () => {
  assert.match(feed, /window\.__feedKeys/);
  assert.match(feed, /newKeys/);
  assert.match(feed, /is-new/);
});

test('motion engine defaults to full, honours reduced/off and sets data-motion', () => {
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
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; },
      addEventListener: function () {}
    },
    window: {
      matchMedia: function (q) { return { matches: q.indexOf('reduce') !== -1 ? false : false, addEventListener: function () {}, addListener: function () {} }; }
    },
    $: function () { return null; }
  };
  vm.createContext(ctx);
  vm.runInContext(js, ctx, { filename: '15-motion.js' });
  assert.equal(ctx.getMotionLevel(), 'full');
  assert.equal(ctx.effectiveMotion(), 'full');
  assert.equal(attrs['data-motion'], 'full');

  ctx.setMotionLevel('reduced');
  ctx.applyMotion();
  assert.equal(attrs['data-motion'], 'reduced');
  ctx.setMotionLevel('off');
  ctx.applyMotion();
  assert.equal(attrs['data-motion'], 'off');
  assert.equal(ctx.localStorage.getItem('dz_motion'), 'off');

  // A fresh context with the OS preferring reduced motion starts at reduced.
  const ctx2 = makeCtx(true);
  vm.createContext(ctx2);
  vm.runInContext(js, ctx2, { filename: '15-motion.js' });
  assert.equal(ctx2.effectiveMotion(), 'reduced');
  assert.equal(ctx2.document.documentElement.getAttribute('data-motion'), 'reduced');
});

function makeCtx(osReduce) {
  const storage = new Map();
  const attrs = {};
  return {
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
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; },
      addEventListener: function () {}
    },
    window: {
      matchMedia: function (q) { return { matches: q.indexOf('reduce') !== -1 ? osReduce : false, addEventListener: function () {}, addListener: function () {} }; }
    },
    $: function () { return null; }
  };
}
