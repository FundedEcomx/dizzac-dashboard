/* Home layout: move/resize the Home boxes.
   Layouts are kept separately in this browser (desktop/phone) so the saved-state
   shape and the existing widget state are untouched. */
(function () {
  'use strict';

  if (window.__homeLayoutInitialized) return;
  window.__homeLayoutInitialized = true;

  var DESKTOP_KEY = 'dizzac-home-layout-desktop-v1';
  var PHONE_KEY = 'dizzac-home-layout-phone-v1';
  var PHONE_QUERY = '(max-width: 700px)';
  var BOX_IDS = ['homeTotals', 'homeToday', 'homeTodo', 'homeFeedCard', 'pomodoroCard', 'homeNextAction', 'homeWidgets'];
  var MIN_WIDTH_PX = 240;
  var MIN_HEIGHT_PX = 160;
  var MAX_HEIGHT_PX = 2000;
  var DEFAULT_DESKTOP_ORDER = ['homeTotals', 'homeToday', 'homeTodo', 'pomodoroCard', 'homeFeedCard', 'homeNextAction', 'homeWidgets'];
  var DEFAULT_PHONE_ORDER = ['homeTotals', 'homeToday', 'homeTodo', 'homeFeedCard', 'pomodoroCard', 'homeNextAction', 'homeWidgets'];
  var DEFAULT_WIDTHS = {
    desktop: { homeTotals: 100, homeToday: 100, homeTodo: 50, homeFeedCard: 100, pomodoroCard: 50, homeNextAction: 100, homeWidgets: 100 },
    phone: { homeTotals: 100, homeToday: 100, homeTodo: 100, homeFeedCard: 100, pomodoroCard: 100, homeNextAction: 100, homeWidgets: 100 }
  };
  var DEFAULT_HEIGHTS = {
    desktop: { homeTotals: null, homeToday: null, homeTodo: null, homeFeedCard: 420, pomodoroCard: null, homeNextAction: null, homeWidgets: null },
    phone: { homeTotals: null, homeToday: null, homeTodo: null, homeFeedCard: 420, pomodoroCard: null, homeNextAction: null, homeWidgets: null }
  };

  var layouts = { desktop: null, phone: null };
  var editing = false;
  var drag = null;
  var resize = null;
  var initialized = false;
  var resizeTimer = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function isPhone() { return window.matchMedia(PHONE_QUERY).matches; }
  function currentBp() { return isPhone() ? 'phone' : 'desktop'; }
  function keyFor(bp) { return bp === 'phone' ? PHONE_KEY : DESKTOP_KEY; }

  function defaultLayout(bp) {
    var order = bp === 'phone' ? DEFAULT_PHONE_ORDER : DEFAULT_DESKTOP_ORDER;
    var widths = DEFAULT_WIDTHS[bp] || DEFAULT_WIDTHS.desktop;
    var heights = DEFAULT_HEIGHTS[bp] || DEFAULT_HEIGHTS.desktop;
    var boxes = {};
    order.forEach(function (id, i) {
      boxes[id] = { order: i, width: widths[id], height: heights[id] || null };
    });
    return { version: 1, boxes: boxes };
  }

  function normalizeLayout(parsed, bp) {
    var def = defaultLayout(bp);
    var out = { version: 1, boxes: {} };
    BOX_IDS.forEach(function (id) {
      var src = parsed && parsed.boxes && parsed.boxes[id];
      var d = def.boxes[id];
      if (src && typeof src === 'object') {
        var order = Number.isFinite(Number(src.order)) ? clamp(Math.round(Number(src.order)), 0, 100000) : d.order;
        var width = Number.isFinite(Number(src.width)) ? clamp(Number(src.width), 20, 100) : d.width;
        var height = (src.height === null || src.height === undefined || src.height === 'auto')
          ? null
          : clamp(Math.round(Number(src.height)), MIN_HEIGHT_PX, MAX_HEIGHT_PX);
        out.boxes[id] = { order: order, width: width, height: height };
      } else {
        out.boxes[id] = { order: d.order, width: d.width, height: d.height };
      }
    });
    return out;
  }

  function loadLayout(bp) {
    try {
      var raw = window.localStorage.getItem(keyFor(bp));
      if (!raw) return defaultLayout(bp);
      return normalizeLayout(JSON.parse(raw), bp);
    } catch (e) {
      return defaultLayout(bp);
    }
  }

  function saveLayout(bp, layout) {
    try { window.localStorage.setItem(keyFor(bp), JSON.stringify(layout)); } catch (e) {}
  }

  function getLayout(bp) {
    if (!layouts[bp]) layouts[bp] = loadLayout(bp);
    return layouts[bp];
  }

  function setLayout(bp, layout) {
    layouts[bp] = layout;
    saveLayout(bp, layout);
  }

  function allCards() {
    return $$('#tab-home [data-home-box]');
  }

  function sortedIds(bp) {
    var layout = getLayout(bp);
    return BOX_IDS.slice().sort(function (a, b) {
      return layout.boxes[a].order - layout.boxes[b].order;
    });
  }

  function applyLayout(bp) {
    var layout = getLayout(bp);
    allCards().forEach(function (card) {
      var id = card.getAttribute('data-home-box');
      if (!id || !layout.boxes[id]) return;
      var box = layout.boxes[id];
      card.style.order = String(box.order);
      card.style.flex = '0 1 ' + box.width + '%';
      card.style.width = box.width + '%';
      if (box.height) {
        card.style.height = box.height + 'px';
        card.classList.add('home-box-fixed');
      } else {
        card.style.height = '';
        card.classList.remove('home-box-fixed');
      }
      card.classList.add('home-box');
      card.classList.toggle('layout-editing', editing);
    });
  }

  function syncControls(bp) {
    bp = bp || currentBp();
    var layout = getLayout(bp);
    var ids = sortedIds(bp);
    allCards().forEach(function (card) {
      var id = card.getAttribute('data-home-box');
      if (!id || !layout.boxes[id]) return;
      var box = layout.boxes[id];
      var sel = card.querySelector('[data-layout-height]');
      if (sel) sel.value = box.height ? String(box.height) : 'auto';
      var idx = ids.indexOf(id);
      $$('[data-layout-move="up"]', card).forEach(function (btn) { btn.disabled = idx <= 0; });
      $$('[data-layout-move="down"]', card).forEach(function (btn) { btn.disabled = idx >= ids.length - 1; });
    });
  }

  function setEditing(on) {
    editing = !!on;
    document.body.classList.toggle('layout-editing', editing);
    var btn = $('#editLayoutBtn');
    if (btn) {
      btn.textContent = editing ? '✅ Done editing' : '✏️ Edit layout';
      btn.setAttribute('aria-pressed', editing ? 'true' : 'false');
    }
    var hint = $('#layoutHint');
    if (hint) {
      hint.textContent = editing
        ? 'Drag the handle to move; drag the corner to resize.'
        : 'Drag boxes to move; drag a corner to resize.';
    }
    applyLayout(currentBp());
    syncControls(currentBp());
  }

  function resetLayout() {
    setLayout('desktop', defaultLayout('desktop'));
    setLayout('phone', defaultLayout('phone'));
    applyLayout(currentBp());
    syncControls(currentBp());
  }

  function moveRelative(card, dir) {
    var bp = currentBp();
    var layout = getLayout(bp);
    var ids = sortedIds(bp);
    var id = card.getAttribute('data-home-box');
    var from = ids.indexOf(id);
    var to = clamp(from + dir, 0, ids.length - 1);
    if (to === from) return;
    var moved = ids.splice(from, 1)[0];
    ids.splice(to, 0, moved);
    ids.forEach(function (cid, i) { layout.boxes[cid].order = i; });
    setLayout(bp, layout);
    applyLayout(bp);
    syncControls(bp);
  }

  function startDrag(card, e) {
    if (!editing) return;
    if (e && e.button !== undefined && e.button !== 0) return;
    if (e && e.preventDefault) e.preventDefault();
    var bp = currentBp();
    var layout = getLayout(bp);
    var id = card.getAttribute('data-home-box');
    var startX = e && e.clientX != null ? e.clientX : 0;
    var startY = e && e.clientY != null ? e.clientY : 0;
    var moved = false;

    function onMove(ev) {
      if (!drag) return;
      if (!moved) {
        if (Math.abs((ev.clientX || 0) - startX) + Math.abs((ev.clientY || 0) - startY) < 4) return;
        moved = true;
      }
      var ids = sortedIds(bp);
      var from = ids.indexOf(id);
      var rects = ids.filter(function (cid) { return cid !== id; }).map(function (cid) {
        var el = document.getElementById(cid);
        var rect = el ? el.getBoundingClientRect() : null;
        return rect ? { id: cid, rect: rect } : null;
      }).filter(Boolean);
      if (!rects.length) return;
      var before = null;
      var after = null;
      rects.forEach(function (x) {
        if (ev.clientY < x.rect.top + x.rect.height / 2) {
          if (!before || x.rect.top < before.rect.top) before = x;
        } else {
          if (!after || x.rect.top > after.rect.top) after = x;
        }
      });
      var target;
      if (before && after) target = ids.indexOf(after.id);
      else if (before) target = ids.indexOf(before.id) + 1;
      else target = 0;
      if (target !== from) {
        var movedId = ids.splice(from, 1)[0];
        ids.splice(target, 0, movedId);
        ids.forEach(function (cid, i) { layout.boxes[cid].order = i; });
        applyLayout(bp);
      }
    }

    function onUp() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      if (moved) {
        saveLayout(bp, layout);
        applyLayout(bp);
      }
      drag = null;
    }

    drag = { card: card, id: id, layout: layout, moved: false };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }

  function startResize(card, e) {
    if (!editing) return;
    if (e && e.button !== undefined && e.button !== 0) return;
    if (e && e.preventDefault) e.preventDefault();
    var bp = currentBp();
    var layout = getLayout(bp);
    var id = card.getAttribute('data-home-box');
    var box = layout.boxes[id];
    if (!box) return;
    var startX = e && e.clientX != null ? e.clientX : 0;
    var startY = e && e.clientY != null ? e.clientY : 0;
    var startW = card.getBoundingClientRect().width;
    var startH = card.getBoundingClientRect().height;
    var container = $('#tab-home');
    var containerW = container && container.clientWidth ? container.clientWidth : window.innerWidth;

    function onMove(ev) {
      var widthPct = clamp(((startW + (ev.clientX - startX)) / Math.max(1, containerW)) * 100, 20, 100);
      var height = clamp(startH + (ev.clientY - startY), MIN_HEIGHT_PX, MAX_HEIGHT_PX);
      box.width = Math.round(widthPct);
      box.height = Math.round(height);
      applyLayout(bp);
    }

    function onUp() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      saveLayout(bp, layout);
      applyLayout(bp);
      resize = null;
    }

    resize = { card: card, id: id, layout: layout };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }

  function bind() {
    var edit = $('#editLayoutBtn');
    if (edit) edit.addEventListener('click', function () { setEditing(!editing); });

    var reset = $('#resetLayoutBtn');
    if (reset) reset.addEventListener('click', resetLayout);

    allCards().forEach(function (card) {
      var dragBtn = card.querySelector('[data-home-drag]');
      if (dragBtn) dragBtn.addEventListener('pointerdown', function (e) { startDrag(card, e); });

      var resizeBtn = card.querySelector('[data-home-resize]');
      if (resizeBtn) resizeBtn.addEventListener('pointerdown', function (e) { startResize(card, e); });

      $$('[data-layout-move]', card).forEach(function (btn) {
        btn.addEventListener('click', function () {
          moveRelative(card, btn.getAttribute('data-layout-move') === 'up' ? -1 : 1);
        });
      });

      var heightSel = card.querySelector('[data-layout-height]');
      if (heightSel) heightSel.addEventListener('change', function () {
        var bp = currentBp();
        var layout = getLayout(bp);
        var id = card.getAttribute('data-home-box');
        var box = layout.boxes[id];
        if (!box) return;
        var v = heightSel.value;
        box.height = v === 'auto' ? null : clamp(Number(v), MIN_HEIGHT_PX, MAX_HEIGHT_PX);
        setLayout(bp, layout);
        applyLayout(bp);
        syncControls(bp);
      });
    });
  }

  function onBreakpoint() {
    applyLayout(currentBp());
    syncControls(currentBp());
  }

  function init() {
    if (initialized) return;
    initialized = true;
    layouts.desktop = loadLayout('desktop');
    layouts.phone = loadLayout('phone');
    bind();
    applyLayout(currentBp());
    syncControls(currentBp());

    var mq = window.matchMedia(PHONE_QUERY);
    if (mq.addEventListener) mq.addEventListener('change', onBreakpoint);
    else if (mq.addListener) mq.addListener(onBreakpoint);

    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(onBreakpoint, 150);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();