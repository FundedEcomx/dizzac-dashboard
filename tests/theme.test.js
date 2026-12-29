// Six-theme engine: default meadow, name + mode keys, no flash pre-paint,
// picker wiring, and the CSS has a light/dark pair for every palette.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'dashboard.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'js', '12-theme-settings.js'), 'utf8');

test('six theme palettes exist, each with a dark pair', () => {
  for (const t of ['meadow', 'arctic', 'discord', 'ember', 'sapphire', 'coral']) {
    assert.match(css, new RegExp(':root\\[data-theme="' + t + '"\\]'), t + ' light block missing');
    assert.match(css, new RegExp(':root\\[data-theme="' + t + '"\\]\\[data-mode="dark"\\]'), t + ' dark block missing');
  }
  // Meadow light is the existing :root palette; meadow dark is explicit.
  assert.match(css, /:root\[data-theme="meadow"\]\[data-mode="dark"\]/);
});

test('pre-paint sets both theme name and mode, defaulting to meadow', () => {
  assert.match(html, /dz_theme_name/);
  assert.match(html, /dz_theme/);
  assert.match(html, /data-theme',name\)/);
  assert.match(html, /data-mode',mode\)/);
  assert.match(html, /themes.indexOf\(name\)===-1\)/);
});

test('theme picker has six buttons and the engine keeps the default', () => {
  assert.match(html, /data-theme-name="meadow"/);
  for (const t of ['arctic', 'discord', 'ember', 'sapphire', 'coral']) assert.match(html, new RegExp('data-theme-name="' + t + '"'));
  assert.match(js, /const THEMES = \[.*\]/);
  assert.match(js, /getThemeName\(\)/);
});

function makeContext(overrides) {
  const storage = new Map();
  const attrs = {};
  const documentEl = {
    setAttribute: function (k, v) { attrs[k] = v; },
    getAttribute: function (k) { return attrs[k] || null; },
    removeAttribute: function (k) { delete attrs[k]; }
  };
  const ctx = {
    console,
    $: function () { return null; },
    localStorage: {
      getItem: function (k) { return storage.has(k) ? storage.get(k) : null; },
      setItem: function (k, v) { storage.set(k, String(v)); },
      removeItem: function (k) { storage.delete(k); }
    },
    document: {
      documentElement: documentEl,
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; },
      addEventListener: function () {},
      body: { appendChild: function () {} }
    },
    window: {
      matchMedia: function () { return { matches: false, addEventListener: function () {}, addListener: function () {} }; },
      isSecureContext: true,
      navigator: { onLine: true }
    },
    navigator: { onLine: true },
    getSession: function () { return null; },
    state: { sync: {}, quests: {}, opportunities: [], farms: [], projects: [] },
    APP_VERSION: 'test',
    APP_BUILD_DATE: 'test',
    showToast: function () {},
    setTimeout: function (fn) { if (typeof fn === 'function') fn(); }
  };
  Object.assign(ctx, overrides || {});
  ctx.window.window = ctx.window;
  ctx.globalThis = ctx;
  return ctx;
}

test('theme engine defaults to Meadow/system, applies name and mode, and handles bad storage', () => {
  const ctx = makeContext();
  vm.createContext(ctx);
  vm.runInContext(js, ctx, { filename: '12-theme-settings.js' });
  assert.equal(ctx.getThemeName(), 'meadow');
  assert.equal(ctx.getThemePref(), 'system');
  assert.equal(ctx.document.documentElement.getAttribute('data-theme'), 'meadow');
  assert.equal(ctx.document.documentElement.getAttribute('data-mode'), 'light');

  ctx.setThemeName('coral');
  ctx.setThemePref('dark');
  ctx.applyTheme();
  assert.equal(ctx.document.documentElement.getAttribute('data-theme'), 'coral');
  assert.equal(ctx.document.documentElement.getAttribute('data-mode'), 'dark');
  assert.equal(ctx.localStorage.getItem('dz_theme_name'), 'coral');
  assert.equal(ctx.localStorage.getItem('dz_theme'), 'dark');
  assert.equal(ctx.getThemeName(), 'coral');

  ctx.setThemeName('meadow');
  ctx.localStorage.setItem('dz_theme_name', 'not-a-theme');
  assert.equal(ctx.getThemeName(), 'meadow');
  ctx.localStorage.setItem('dz_theme', 'banana');
  assert.equal(ctx.getThemePref(), 'system');
});
