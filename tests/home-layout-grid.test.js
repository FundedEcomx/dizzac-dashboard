const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_JS = path.join(ROOT, 'js', '13-home-layout.js');

// ---------- tiny DOM stub ----------
function matches(node, sel) {
  return sel.split(',').some((raw) => {
    const s = raw.trim();
    if (!s) return false;
    if (s === ':scope') return true;
    if (s.startsWith(':scope > ')) {
      return node.parentNode && node.parentNode._isPanel && matches(node, s.slice(8));
    }
    let ok = true;
    const attr = s.match(/^\[([\w-]+)(?:=(["'])(.*?)\2)?\]$/);
    if (attr) {
      const key = attr[1];
      if (!(key in node.attrs)) return false;
      if (attr[3] !== undefined && node.attrs[key] !== attr[3]) ok = false;
      return ok;
    }
    const id = s.match(/^#([\w-]+)$/);
    if (id) return node.attrs.id === id[1];
    const cls = s.match(/^\.([\w-]+)$/);
    if (cls) return node._classes.has(cls[1]);
    const tag = s.match(/^([a-z][a-z0-9]*)$/i);
    if (tag) return node.tag === tag[1].toLowerCase();
    return false;
  });
}

function findAll(root, sel) {
  const out = [];
  (function walk(n) {
    for (const c of n.children || []) {
      if (matches(c, sel)) out.push(c);
      walk(c);
    }
  })(root);
  return out;
}

function el(tag) {
  const node = {
    tag: (tag || 'div').toLowerCase(),
    children: [],
    attrs: {},
    style: {},
    _classes: new Set(),
    textContent: '',
    value: 'auto',
    disabled: false,
    parentNode: null,
    classList: {
      add: (...c) => c.forEach((x) => node._classes.add(x)),
      remove: (...c) => c.forEach((x) => node._classes.delete(x)),
      toggle: (c, force) => {
        const on = force === undefined ? !node._classes.has(c) : force;
        if (on) node._classes.add(c); else node._classes.delete(c);
        return on;
      },
      contains: (c) => node._classes.has(c),
    },
    setAttribute(k, v) { node.attrs[k] = String(v); },
    getAttribute(k) { return k in node.attrs ? node.attrs[k] : null; },
    addEventListener() {},
    removeEventListener() {},
    appendChild(c) { node.children.push(c); c.parentNode = node; return c; },
    insertBefore(c) { node.children.unshift(c); c.parentNode = node; return c; },
    querySelector(sel) { return findAll(node, sel)[0] || null; },
    querySelectorAll(sel) { return findAll(node, sel); },
    closest(sel) {
      let n = node;
      while (n) { if (matches(n, sel)) return n; n = n.parentNode; }
      return null;
    },
    getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 200, right: 300, bottom: 200 }; },
  };
  return node;
}

function makeBar() {
  const bar = el('div');
  bar.attrs.class = 'layout-bar';
  bar._classes.add('layout-bar');
  const toggle = el('button'); toggle.attrs['data-layout-toggle'] = '1';
  const extra = el('span'); extra._classes.add('layout-extra');
  const selected = el('span'); selected.attrs['data-layout-selected'] = '1';
  const widths = el('span');
  [1, 2, 3].forEach((n) => {
    const b = el('button'); b.attrs['data-layout-span'] = String(n); widths.appendChild(b);
  });
  const height = el('select'); height.attrs['data-layout-height'] = '1';
  const up = el('button'); up.attrs['data-layout-move'] = 'up';
  const down = el('button'); down.attrs['data-layout-move'] = 'down';
  const undo = el('button'); undo.attrs['data-layout-undo'] = '1';
  const reset = el('button'); reset.attrs['data-layout-reset'] = '1';
  [selected, widths, height, up, down, undo, reset].forEach((c) => extra.appendChild(c));
  bar.appendChild(toggle);
  bar.appendChild(extra);
  return bar;
}

function makeCard(titleText) {
  const card = el('div');
  card.attrs.class = 'card';
  card._classes.add('card');
  const title = el('div');
  title.attrs.class = 'card-title';
  title.textContent = titleText || 'Box';
  card.appendChild(title);
  return card;
}

function makeTab(tabId, boxTitles, withBar) {
  const panel = el('section');
  panel.attrs.id = 'tab-' + tabId;
  panel._classes.add('tab-panel');
  panel._isPanel = true;
  const cards = boxTitles.map(makeCard);
  cards.forEach((c) => panel.appendChild(c));
  let bar = null;
  if (withBar) { bar = makeBar(); panel.appendChild(bar); }
  panel.querySelectorAll = (sel) => {
    if (sel === ':scope > .layout-bar') return bar ? [bar] : [];
    if (sel.indexOf('[data-home-box]') > -1 || sel.indexOf('.card') > -1 || sel.indexOf('.settings-card') > -1) return cards;
    return [];
  };
  panel.querySelector = (sel) => (sel === ':scope > .layout-bar' ? bar : cards[0] || null);
  return panel;
}

function makeSandbox(tabs) {
  const storage = new Map();
  const body = el('body');
  const document = {
    readyState: 'loading',
    body,
    addEventListener() {},
    createElement: (tag) => el(tag),
    getElementById: (id) => tabs[id] || null,
    querySelector: (sel) => tabs[String(sel).replace(/^#/, '')] || null,
    querySelectorAll: () => [],
  };
  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    document,
    window: {
      matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
      addEventListener() {},
      localStorage: {
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: (k, v) => storage.set(k, String(v)),
        removeItem: (k) => storage.delete(k),
      },
    },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(ENGINE_JS, 'utf8'), sandbox, { filename: '13-home-layout.js' });
  sandbox.__layoutEngine = sandbox.window.__layoutEngine;
  return { sandbox, storage, document, tabs };
}

// ---------- tests ----------
test('defaults: home desktop snaps to 3 columns with a wide/narrow pair', () => {
  const { sandbox } = makeSandbox({});
  const d = sandbox.__layoutEngine.defaultLayout('home', 'desktop');
  assert.deepEqual(Object.values(d.boxes).map((b) => b.span), [3, 3, 2, 1, 3, 3, 3]);
  assert.deepEqual(Object.values(d.boxes).map((b) => b.order), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(d.boxes.homeFeedCard.height, 420);
  assert.equal(d.boxes.homeTotals.height, null);
});

test('defaults: phone is always one column', () => {
  const { sandbox } = makeSandbox({});
  ['home', 'quests', 'opportunities', 'farms', 'more'].forEach((tab) => {
    const d = sandbox.__layoutEngine.defaultLayout(tab, 'phone');
    Object.values(d.boxes).forEach((b) => assert.equal(b.span, 1, tab + ' phone span'));
  });
});

test('normalize clamps spans to 1-3 and heights, and densifies order', () => {
  const { sandbox } = makeSandbox({});
  const parsed = {
    boxes: {
      homeTotals: { order: 99, span: 99, height: 999999 },
      homeToday: { order: -5, span: 0, height: 'auto' },
    },
  };
  const n = sandbox.__layoutEngine.normalizeLayout(parsed, 'home', 'desktop');
  assert.equal(n.boxes.homeTotals.span, 3);
  assert.equal(n.boxes.homeTotals.height, 2400);
  assert.equal(n.boxes.homeToday.span, 1);
  assert.equal(n.boxes.homeToday.height, null);
  // orders are 0..n-1 and unique
  const orders = Object.values(n.boxes).map((b) => b.order).sort((a, b) => a - b);
  assert.deepEqual(orders, [0, 1, 2, 3, 4, 5, 6]);
});

test('migrates the old Home layout: width 50 becomes 2 columns, order/height kept', () => {
  const { sandbox, storage } = makeSandbox({});
  storage.set('dizzac-home-layout-desktop-v1', JSON.stringify({
    version: 1,
    boxes: {
      homeTotals: { order: 0, width: 100, height: null },
      homeToday: { order: 1, width: 100, height: null },
      homeTodo: { order: 2, width: 50, height: null },
      pomodoroCard: { order: 3, width: 50, height: null },
      homeFeedCard: { order: 4, width: 100, height: 420 },
      homeNextAction: { order: 5, width: 100, height: null },
      homeWidgets: { order: 6, width: 100, height: null },
    },
  }));
  const m = sandbox.__layoutEngine.loadLayout('home', 'desktop');
  assert.equal(m.boxes.homeTodo.span, 2);
  assert.equal(m.boxes.pomodoroCard.span, 1); // packed: 2+1 row, no empty cell
  assert.equal(m.boxes.homeFeedCard.height, 420);
  assert.equal(m.boxes.homeTotals.span, 3);
  // new key written so the migration is one-time
  assert.ok(storage.has('dizzac-layout-home-desktop-v2'));
});

test('row packing turns an impossible 2+2 into a neat 2+1 with no gap', () => {
  const { sandbox } = makeSandbox({});
  const parsed = {
    boxes: {
      homeTotals: { order: 0, span: 3, height: null },
      homeToday: { order: 1, span: 3, height: null },
      homeTodo: { order: 2, span: 2, height: null },
      pomodoroCard: { order: 3, span: 2, height: null },
      homeFeedCard: { order: 4, span: 3, height: null },
    },
  };
  const n = sandbox.__layoutEngine.normalizeLayout(parsed, 'home', 'desktop');
  assert.equal(n.boxes.homeTodo.span, 2);
  assert.equal(n.boxes.pomodoroCard.span, 1);
  Object.values(n.boxes).forEach((b) => {
    assert.ok(b.span >= 1 && b.span <= 3);
    assert.ok(b.height === null || (b.height >= 140 && b.height <= 2400));
  });
});

test('persists per tab and per breakpoint and reloads', () => {
  const { sandbox, storage } = makeSandbox({});
  const layout = sandbox.__layoutEngine.defaultLayout('quests', 'desktop');
  layout.boxes.questsMain.span = 1;
  sandbox.__layoutEngine.saveLayout('quests', 'desktop', layout);
  const reloaded = sandbox.__layoutEngine.loadLayout('quests', 'desktop');
  assert.equal(reloaded.boxes.questsMain.span, 1);
  assert.equal(reloaded.boxes.questsOngoing.span, 1);
  // phone has its own key and is untouched
  assert.equal(sandbox.__layoutEngine.loadLayout('quests', 'phone').boxes.questsMain.span, 1);
  assert.ok(storage.has('dizzac-layout-quests-desktop-v2'));
  assert.ok(!storage.has('dizzac-layout-quests-phone-v2'));
});

test('applyLayout writes span/order/height and data-layout-box', () => {
  const panels = {
    'tab-home': makeTab('home', ['a', 'b', 'c', 'd', 'e', 'f', 'g'], true),
  };
  const { sandbox, document } = makeSandbox(panels);
  sandbox.__layoutEngine.init();
  const cards = panels['tab-home'].children.filter((c) => c._classes.has('card'));
  assert.equal(cards.length, 7);
  assert.equal(cards[0].style.gridColumn, 'span 3');
  assert.equal(cards[0].style.order, '0');
  assert.equal(cards[0].getAttribute('data-layout-box'), 'homeTotals');
  // feed (index 4 in DOM) is the fixed-height one
  const feed = cards[4];
  assert.equal(feed.style.height, '420px');
  assert.ok(feed._classes.has('layout-box-fixed'));
  assert.equal(panels['tab-home']._classes.has('layout-root'), true);
});

test('edit mode toggles body and panel classes and creates bars', () => {
  const panels = {
    'tab-home': makeTab('home', ['a', 'b', 'c', 'd', 'e', 'f', 'g'], true),
    'tab-quests': makeTab('quests', ['a', 'b'], true),
  };
  const { sandbox, document } = makeSandbox(panels);
  sandbox.__layoutEngine.init();
  assert.equal(sandbox.__layoutEngine.isEditing(), null);

  sandbox.__layoutEngine.setEditing('home', true);
  assert.equal(sandbox.__layoutEngine.isEditing(), 'home');
  assert.equal(document.body._classes.has('layout-editing'), true);
  assert.equal(panels['tab-home']._classes.has('layout-editing'), true);
  assert.equal(panels['tab-quests']._classes.has('layout-editing'), false);

  sandbox.__layoutEngine.setEditing(null, false);
  assert.equal(sandbox.__layoutEngine.isEditing(), null);
  assert.equal(document.body._classes.has('layout-editing'), false);
});

test('undo restores the previous layout and reset returns to defaults', () => {
  const panels = {
    'tab-home': makeTab('home', ['a', 'b', 'c', 'd', 'e', 'f', 'g'], true),
  };
  const { sandbox, storage } = makeSandbox(panels);
  sandbox.__layoutEngine.init();
  const before = { ...sandbox.__layoutEngine.getLayout('home', 'desktop').boxes.homeTotals };

  // change the span via the public layout API and save, as the UI would
  const layout = sandbox.__layoutEngine.getLayout('home', 'desktop');
  sandbox.__layoutEngine.saveLayout('home', 'desktop', (function () {
    const l = JSON.parse(JSON.stringify(layout));
    l.boxes.homeTotals.span = 1;
    return l;
  })());
  assert.notEqual(sandbox.__layoutEngine.getLayout('home', 'desktop').boxes.homeTotals.span, before.span);

  // undo needs a pushed snapshot; exercise the stack by moving a box instead
  sandbox.__layoutEngine.setEditing('home', true);
  sandbox.__layoutEngine.moveBox('home', 1); // move selected (first) down one
  const afterMove = sandbox.__layoutEngine.getLayout('home', 'desktop');
  assert.equal(afterMove.boxes.homeTotals.order, 1);
  assert.equal(sandbox.__layoutEngine.undo('home', 'desktop'), true);
  const undone = sandbox.__layoutEngine.getLayout('home', 'desktop');
  assert.equal(undone.boxes.homeTotals.order, 0);

  sandbox.__layoutEngine.resetLayout('home');
  const reset = sandbox.__layoutEngine.getLayout('home', 'desktop');
  assert.equal(reset.boxes.homeTotals.span, 3);
  assert.equal(reset.boxes.homeFeedCard.height, 420);
  assert.ok(storage.has('dizzac-layout-home-desktop-v2'));
});