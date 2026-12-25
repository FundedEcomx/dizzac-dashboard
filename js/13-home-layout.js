/* Universal box grid: move/resize every box on every tab.
   Layouts are stored per tab and per breakpoint in this browser (localStorage),
   so saved dashboard state, login and sync code are untouched.
   Grid: 3 columns on computer, 1 column on phone. Spans 1/2/3. */
(function () {
  'use strict';

  if (window.__layoutEngineInitialized) return;
  window.__layoutEngineInitialized = true;

  var TABS = ['home', 'quests', 'opportunities', 'farms', 'more'];
  var PHONE_QUERY = '(max-width: 700px)';
  var MIN_HEIGHT = 140;
  var MAX_HEIGHT = 2400;
  var HEIGHT_PRESETS = [180, 300, 460];
  var VERSION = 2;

  var BOX_SELECTORS = {
    home: '#tab-home [data-home-box]',
    quests: '#tab-quests .goals-columns > .card',
    opportunities: '#tab-opportunities > .card',
    farms: '#tab-farms > .card',
    more: '#tab-more .settings-card'
  };

  var BOX_IDS = {
    home: ['homeTotals', 'homeToday', 'homeTodo', 'pomodoroCard', 'homeFeedCard', 'homeNextAction', 'homeWidgets'],
    quests: ['questsMain', 'questsOngoing'],
    opportunities: ['oppFeed'],
    farms: ['farmsList', 'farmsDeploy'],
    more: ['moreAppearance', 'moreFocus', 'moreData', 'moreAccount', 'moreDebug', 'moreAddons']
  };

  var DEFAULT_SPANS = {
    home: { desktop: [3, 3, 2, 1, 3, 3, 3], phone: [1, 1, 1, 1, 1, 1, 1] },
    quests: { desktop: [2, 1], phone: [1, 1] },
    opportunities: { desktop: [3], phone: [1] },
    farms: { desktop: [2, 1], phone: [1, 1] },
    more: { desktop: [1, 1, 1, 1, 1, 1], phone: [1, 1, 1, 1, 1, 1] }
  };

  var DEFAULT_HEIGHTS = {
    home: { desktop: { homeFeedCard: 420 }, phone: {} },
    quests: { desktop: {}, phone: {} },
    opportunities: { desktop: {}, phone: {} },
    farms: { desktop: {}, phone: {} },
    more: { desktop: {}, phone: {} }
  };

  var OLD_HOME_KEY = { desktop: 'dizzac-home-layout-desktop-v1', phone: 'dizzac-home-layout-phone-v1' };

  var layouts = {};
  var editingTab = null;
  var selected = {};
  var undoStack = {};
  var initialized = false;
  var resizeTimer = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function isPhone() { return !!(window.matchMedia && window.matchMedia(PHONE_QUERY).matches); }
  function currentBp() { return isPhone() ? 'phone' : 'desktop'; }
  function key(tab, b) { return 'dizzac-layout-' + tab + '-' + b + '-v2'; }
  function legacyKey(tab, b) { return tab === 'home' ? OLD_HOME_KEY[b] : null; }

  // ---------- defaults / normalisation ----------
  function defaultLayout(tab, b) {
    var ids = BOX_IDS[tab] || [];
    var spans = (DEFAULT_SPANS[tab] && DEFAULT_SPANS[tab][b]) || [];
    var fixed = (DEFAULT_HEIGHTS[tab] && DEFAULT_HEIGHTS[tab][b]) || {};
    var boxes = {};
    ids.forEach(function (id, i) {
      boxes[id] = {
        order: i,
        span: clamp(spans[i] || 1, 1, 3),
        height: fixed[id] ? fixed[id] : null
      };
    });
    return { version: VERSION, boxes: boxes };
  }

  // Pack rows so no box leaves an empty cell before the next one (2+2 -> 2+1).
  function packRows(boxes, ids) {
    var used = 0;
    ids.forEach(function (id) {
      var b = boxes[id];
      if (!b) return;
      if (used >= 3) used = 0;
      if (used + b.span > 3 && used > 0) b.span = 3 - used;
      used += b.span;
    });
  }

  function normalizeLayout(parsed, tab, b) {
    var def = defaultLayout(tab, b);
    var out = { version: VERSION, boxes: {} };
    Object.keys(def.boxes).forEach(function (id) {
      var src = parsed && parsed.boxes ? parsed.boxes[id] : null;
      var d = def.boxes[id];
      if (src && typeof src === 'object') {
        var order = Number.isFinite(Number(src.order)) ? clamp(Math.round(Number(src.order)), 0, 9999) : d.order;
        var span = Number.isFinite(Number(src.span)) ? clamp(Math.round(Number(src.span)), 1, 3) : d.span;
        var height = (src.height === null || src.height === undefined || src.height === 'auto')
          ? null
          : clamp(Math.round(Number(src.height)), MIN_HEIGHT, MAX_HEIGHT);
        out.boxes[id] = { order: order, span: span, height: height };
      } else {
        out.boxes[id] = { order: d.order, span: d.span, height: d.height };
      }
    });
    var ids = Object.keys(out.boxes).sort(function (a, c) { return out.boxes[a].order - out.boxes[c].order; });
    ids.forEach(function (id, i) { out.boxes[id].order = i; });
    // Pack rows so no box leaves an empty cell before the next one (2+2 -> 2+1).
    packRows(out.boxes, ids);
    return out;
  }

  function loadLayout(tab, b) {
    var k = key(tab, b);
    var raw = null;
    try { raw = window.localStorage.getItem(k); } catch (e) { raw = null; }
    if (raw) {
      try { return normalizeLayout(JSON.parse(raw), tab, b); } catch (e) { return defaultLayout(tab, b); }
    }
    // one-time migration from the old single-tab Home layout (order/width/height)
    var lk = legacyKey(tab, b);
    if (lk) {
      try {
        var oldRaw = window.localStorage.getItem(lk);
        if (oldRaw) {
          var old = JSON.parse(oldRaw);
          var boxes = {};
          Object.keys(old.boxes || {}).forEach(function (id) {
            var o = old.boxes[id];
            if (!o) return;
            var width = Number(o.width);
            var span = width >= 100 ? 3 : (width >= 34 ? 2 : 1);
            boxes[id] = {
              order: Number.isFinite(Number(o.order)) ? Math.round(Number(o.order)) : 0,
              span: clamp(span, 1, 3),
              height: (o.height === null || o.height === undefined || o.height === 'auto')
                ? null
                : clamp(Math.round(Number(o.height)), MIN_HEIGHT, MAX_HEIGHT)
            };
          });
          var migrated = { version: VERSION, boxes: boxes };
          var def = defaultLayout(tab, b);
          Object.keys(def.boxes).forEach(function (id) {
            if (!migrated.boxes[id]) migrated.boxes[id] = def.boxes[id];
          });
          var ids = Object.keys(migrated.boxes).sort(function (a, c) { return migrated.boxes[a].order - migrated.boxes[c].order; });
          ids.forEach(function (id, i) { migrated.boxes[id].order = i; });
          packRows(migrated.boxes, ids);
          try { window.localStorage.setItem(k, JSON.stringify(migrated)); } catch (e) {}
          return migrated;
        }
      } catch (e) { /* fall through to defaults */ }
    }
    return defaultLayout(tab, b);
  }

  function saveLayout(tab, b, layout) {
    layouts[tab + '|' + b] = layout;
    try { window.localStorage.setItem(key(tab, b), JSON.stringify(layout)); } catch (e) {}
  }

  function getLayout(tab, b) {
    var k = tab + '|' + b;
    if (!layouts[k]) layouts[k] = loadLayout(tab, b);
    return layouts[k];
  }

  function pushUndo(tab, b) {
    var k = tab + '|' + b;
    if (!undoStack[k]) undoStack[k] = [];
    undoStack[k].push(JSON.stringify(getLayout(tab, b)));
    if (undoStack[k].length > 50) undoStack[k].shift();
  }

  function undo(tab, b) {
    var k = tab + '|' + b;
    var stack = undoStack[k] || [];
    if (!stack.length) return false;
    try {
      saveLayout(tab, b, normalizeLayout(JSON.parse(stack.pop()), tab, b));
    } catch (e) { return false; }
    applyLayout(b);
    syncBar(tab);
    return true;
  }

  function resetLayout(tab) {
    pushUndo(tab, 'desktop');
    pushUndo(tab, 'phone');
    saveLayout(tab, 'desktop', defaultLayout(tab, 'desktop'));
    saveLayout(tab, 'phone', defaultLayout(tab, 'phone'));
    undoStack[tab + '|desktop'] = [];
    undoStack[tab + '|phone'] = [];
    applyLayout('desktop');
    applyLayout('phone');
    syncBar(tab);
  }

  // ---------- DOM helpers ----------
  function panel(tab) { return $('#tab-' + tab); }

  function boxes(tab) {
    var p = panel(tab);
    if (!p) return [];
    return $$(BOX_SELECTORS[tab], p);
  }

  function boxIds(tab) { return BOX_IDS[tab] || []; }

  function applyLayout(b) {
    TABS.forEach(function (tab) {
      var els = boxes(tab);
      var ids = boxIds(tab);
      if (!els.length || els.length !== ids.length) return;
      var layout = getLayout(tab, b);
      els.forEach(function (el, i) {
        var id = ids[i];
        var box = layout.boxes[id];
        if (!box) return;
        el.setAttribute('data-layout-box', id);
        el.style.order = String(box.order);
        el.style.gridColumn = 'span ' + box.span;
        if (box.height) {
          el.style.height = box.height + 'px';
          el.classList.add('layout-box-fixed');
        } else {
          el.style.height = '';
          el.classList.remove('layout-box-fixed');
        }
        el.classList.toggle('layout-editing-box', editingTab === tab);
      });
    });
  }

  function syncSelection(tab) {
    var ids = boxIds(tab);
    if (!ids.length) { selected[tab] = null; return; }
    if (!selected[tab] || ids.indexOf(selected[tab]) === -1) selected[tab] = ids[0];
  }

  // ---------- edit bar (injected per tab) ----------
  function ensureBar(tab) {
    var p = panel(tab);
    if (!p) return null;
    var bar = $(':scope > .layout-bar', p);
    if (bar) return bar;
    bar = document.createElement('div');
    bar.className = 'layout-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Layout controls for ' + tab);
    bar.innerHTML =
      '<span class="layout-bar-title">Layout · ' + tab + '</span>' +
      '<button type="button" data-layout-toggle class="primary">✏️ Edit layout</button>' +
      '<span class="layout-extra">' +
        '<span class="layout-selected" data-layout-selected></span>' +
        '<span class="layout-widths">' +
          '<button type="button" data-layout-span="1" aria-label="Width 1 column">1</button>' +
          '<button type="button" data-layout-span="2" aria-label="Width 2 columns">2</button>' +
          '<button type="button" data-layout-span="3" aria-label="Width 3 columns">3</button>' +
        '</span>' +
        '<label class="layout-height-label">Height' +
          '<select data-layout-height aria-label="Height">' +
            '<option value="auto">Auto</option>' +
            HEIGHT_PRESETS.map(function (h) { return '<option value="' + h + '">' + h + 'px</option>'; }).join('') +
          '</select>' +
        '</label>' +
        '<button type="button" data-layout-move="up" aria-label="Move up">↑</button>' +
        '<button type="button" data-layout-move="down" aria-label="Move down">↓</button>' +
        '<button type="button" data-layout-undo>Undo</button>' +
        '<button type="button" data-layout-reset>Reset</button>' +
      '</span>';
    p.insertBefore(bar, p.firstChild);

    bar.querySelector('[data-layout-toggle]').addEventListener('click', function () {
      setEditing(tab, editingTab !== tab);
    });
    bar.querySelector('[data-layout-undo]').addEventListener('click', function () { undo(tab, currentBp()); });
    bar.querySelector('[data-layout-reset]').addEventListener('click', function () { resetLayout(tab); });
    bar.querySelector('[data-layout-move="up"]').addEventListener('click', function () { moveBox(tab, -1); });
    bar.querySelector('[data-layout-move="down"]').addEventListener('click', function () { moveBox(tab, 1); });
    $$('[data-layout-span]', bar).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!editingTab) return;
        var id = selected[tab];
        if (!id) return;
        pushUndo(tab, currentBp());
        var layout = getLayout(tab, currentBp());
        if (layout.boxes[id]) layout.boxes[id].span = clamp(Number(btn.getAttribute('data-layout-span')), 1, 3);
        saveLayout(tab, currentBp(), layout);
        applyLayout(currentBp());
        syncBar(tab);
      });
    });
    bar.querySelector('[data-layout-height]').addEventListener('change', function () {
      if (!editingTab) return;
      var id = selected[tab];
      if (!id) return;
      pushUndo(tab, currentBp());
      var layout = getLayout(tab, currentBp());
      if (layout.boxes[id]) {
        var v = heightSelValue(bar);
        layout.boxes[id].height = v === 'auto' ? null : clamp(Number(v), MIN_HEIGHT, MAX_HEIGHT);
      }
      saveLayout(tab, currentBp(), layout);
      applyLayout(currentBp());
      syncBar(tab);
    });
    return bar;
  }

  function heightSelValue(bar) {
    var sel = bar.querySelector('[data-layout-height]');
    return sel ? sel.value : 'auto';
  }

  function syncBar(tab) {
    var bar = ensureBar(tab);
    if (!bar) return;
    syncSelection(tab);
    var b = currentBp();
    var layout = getLayout(tab, b);
    var box = selected[tab] ? layout.boxes[selected[tab]] : null;
    var selEl = bar.querySelector('[data-layout-selected]');
    if (selEl) selEl.textContent = box ? labelFor(tab, selected[tab]) : 'None';

    $$('[data-layout-span]', bar).forEach(function (btn) {
      btn.classList.toggle('active', !!box && box.span === Number(btn.getAttribute('data-layout-span')));
      btn.disabled = !editingTab || isPhone();
    });

    var heightSel = bar.querySelector('[data-layout-height]');
    if (heightSel) {
      // keep a custom height available as an option
      var options = heightSel.options || [];
      var existing = Array.prototype.some.call(options, function (o) {
        return Number(o.value) === (box && box.height);
      });
      if (box && box.height && !existing) {
        var opt = document.createElement('option');
        opt.value = String(box.height);
        opt.textContent = box.height + 'px';
        heightSel.appendChild(opt);
      }
      heightSel.value = (box && box.height) ? String(box.height) : 'auto';
    }

    var ids = boxIds(tab).slice().sort(function (a, c) { return layout.boxes[a].order - layout.boxes[c].order; });
    var idx = ids.indexOf(selected[tab]);
    var up = bar.querySelector('[data-layout-move="up"]');
    var down = bar.querySelector('[data-layout-move="down"]');
    if (up) up.disabled = !editingTab || idx <= 0;
    if (down) down.disabled = !editingTab || idx >= ids.length - 1;

    var undoBtn = bar.querySelector('[data-layout-undo]');
    if (undoBtn) undoBtn.disabled = !editingTab || !((undoStack[tab + '|' + b] || []).length);
    var resetBtn = bar.querySelector('[data-layout-reset]');
    if (resetBtn) resetBtn.disabled = !editingTab;

    var toggle = bar.querySelector('[data-layout-toggle]');
    if (toggle) {
      toggle.textContent = editingTab === tab ? '✅ Done' : '✏️ Edit layout';
      toggle.classList.toggle('primary', editingTab !== tab);
    }
  }

  function labelFor(tab, id) {
    var els = boxes(tab);
    var ids = boxIds(tab);
    var el = null;
    for (var i = 0; i < els.length; i++) if (ids[i] === id) { el = els[i]; break; }
    if (!el) return id;
    var h = el.querySelector('.card-title, h3');
    var text = h ? (h.textContent || '').trim() : (el.getAttribute('aria-label') || id);
    return text.length > 28 ? text.slice(0, 28) + '…' : text;
  }

  // ---------- edit mode ----------
  function setEditing(tab, on) {
    if (on && !tab) return;
    editingTab = on ? tab : null;
    document.body.classList.toggle('layout-editing', editingTab !== null);
    TABS.forEach(function (t) {
      var p = panel(t);
      if (p) p.classList.toggle('layout-editing', editingTab === t);
      syncBar(t);
    });
    if (editingTab) {
      syncSelection(editingTab);
      applyLayout(currentBp());
    }
  }

  function moveBox(tab, dir) {
    if (!editingTab || editingTab !== tab) return;
    var b = currentBp();
    var layout = getLayout(tab, b);
    var ids = boxIds(tab).slice().sort(function (a, c) { return layout.boxes[a].order - layout.boxes[c].order; });
    var idx = ids.indexOf(selected[tab]);
    var to = clamp(idx + dir, 0, ids.length - 1);
    if (to === idx) return;
    pushUndo(tab, b);
    var moved = ids.splice(idx, 1)[0];
    ids.splice(to, 0, moved);
    ids.forEach(function (cid, i) { layout.boxes[cid].order = i; });
    saveLayout(tab, b, layout);
    applyLayout(b);
    syncBar(tab);
  }

  // ---------- pointer interaction ----------
  function isInteractive(target) {
    return !!(target.closest && target.closest('button, input, select, textarea, a, label'));
  }

  function isCorner(e, el) {
    var r = el.getBoundingClientRect();
    return (e.clientX - r.left) >= r.width - 36 && (e.clientY - r.top) >= r.height - 36;
  }

  function isHeader(e, el) {
    if (isInteractive(e.target)) return false;
    if (e.target.closest && e.target.closest('.card-title, h3')) return true;
    var r = el.getBoundingClientRect();
    return (e.clientY - r.top) < 56;
  }

  function startDrag(tab, el, e) {
    if (editingTab !== tab) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    var b = currentBp();
    var layout = getLayout(tab, b);
    var els = boxes(tab);
    var ids = boxIds(tab);
    var id = el.getAttribute('data-layout-box');
    var from = ids.indexOf(id);
    if (from < 0) return;
    var indexByEl = {};
    els.forEach(function (n, i) { indexByEl[n] = ids[i]; });

    var startX = e.clientX, startY = e.clientY;
    var moved = false;
    var undoPushed = false;

    function onMove(ev) {
      if (!moved) {
        if (Math.abs((ev.clientX || 0) - startX) + Math.abs((ev.clientY || 0) - startY) < 4) return;
        moved = true;
        if (!undoPushed) { pushUndo(tab, b); undoPushed = true; }
      }
      var insertAt = ids.length;
      for (var i = 0; i < els.length; i++) {
        if (els[i] === el) continue;
        var r = els[i].getBoundingClientRect();
        if (ev.clientY < r.top + r.height / 2) {
          var candidate = indexByEl[els[i]];
          var pos = ids.indexOf(candidate);
          if (pos > -1) insertAt = pos;
          break;
        }
      }
      var next = ids.slice();
      next.splice(from, 1);
      next.splice(insertAt, 0, id);
      next.forEach(function (cid, i) { layout.boxes[cid].order = i; });
      applyLayout(b);
    }

    function onUp() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      el.classList.remove('layout-dragging');
      if (moved) saveLayout(tab, b, layout);
      drag = null;
      applyLayout(b);
      syncBar(tab);
    }

    el.classList.add('layout-dragging');
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }

  function startResize(tab, el, e) {
    if (editingTab !== tab) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    var b = currentBp();
    var layout = getLayout(tab, b);
    var id = el.getAttribute('data-layout-box');
    var box = layout.boxes[id];
    if (!box) return;
    var startX = e.clientX, startY = e.clientY;
    var startSpan = box.span;
    var startH = el.getBoundingClientRect().height;
    var moved = false;
    var undoPushed = false;

    function onMove(ev) {
      if (!moved) {
        if (Math.abs((ev.clientX || 0) - startX) + Math.abs((ev.clientY || 0) - startY) < 4) return;
        moved = true;
        if (!undoPushed) { pushUndo(tab, b); undoPushed = true; }
      }
      var dx = ev.clientX - startX;
      var dy = ev.clientY - startY;
      if (dx > 40 && startSpan < 3) box.span = startSpan + 1;
      else if (dx < -40 && startSpan > 1) box.span = startSpan - 1;
      box.height = clamp(Math.round(startH + dy), MIN_HEIGHT, MAX_HEIGHT);
      applyLayout(b);
    }

    function onUp() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      if (moved) saveLayout(tab, b, layout);
      resize = null;
      applyLayout(b);
      syncBar(tab);
    }

    el.classList.add('layout-resizing');
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }

  function onPanelPointerDown(tab, e) {
    if (editingTab !== tab) return;
    var el = e.target.closest ? e.target.closest('[data-layout-box]') : null;
    if (!el) return;
    if (isInteractive(e.target)) return;
    if (isCorner(e, el)) { startResize(tab, el, e); return; }
    if (isHeader(e, el)) { startDrag(tab, el, e); return; }
  }

  function bindPanel(tab) {
    var p = panel(tab);
    if (!p) return;
    ensureBar(tab);
    p.addEventListener('pointerdown', function (e) { onPanelPointerDown(tab, e); });
    p.addEventListener('click', function (e) {
      if (!editingTab || editingTab !== tab) return;
      var el = e.target.closest ? e.target.closest('[data-layout-box]') : null;
      if (!el) return;
      var id = el.getAttribute('data-layout-box');
      if (!id) return;
      selected[tab] = id;
      syncBar(tab);
    });
  }

  // ---------- breakpoint ----------
  function onBreakpoint() {
    applyLayout(currentBp());
    TABS.forEach(syncBar);
  }

  function init() {
    if (initialized) return;
    initialized = true;
    TABS.forEach(function (tab) {
      var p = panel(tab);
      if (p) p.classList.add('layout-root');
      bindPanel(tab);
      applyLayout(currentBp());
    });
    var mq = window.matchMedia(PHONE_QUERY);
    if (mq.addEventListener) mq.addEventListener('change', onBreakpoint);
    else if (mq.addListener) mq.addListener(onBreakpoint);
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(onBreakpoint, 150);
    });
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.tab-btn') : null;
      if (btn && editingTab) setEditing(null, false);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // test/debug surface
  window.__layoutEngine = {
    TABS: TABS,
    BOX_IDS: BOX_IDS,
    DEFAULT_SPANS: DEFAULT_SPANS,
    defaultLayout: defaultLayout,
    normalizeLayout: normalizeLayout,
    loadLayout: loadLayout,
    saveLayout: saveLayout,
    getLayout: getLayout,
    applyLayout: applyLayout,
    setEditing: setEditing,
    undo: undo,
    resetLayout: resetLayout,
    moveBox: moveBox,
    init: init,
    isEditing: function () { return editingTab; },
    selected: function (tab) { syncSelection(tab); return selected[tab]; }
  };
})();