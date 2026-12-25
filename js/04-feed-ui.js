function showToast(msg, type='info') {
  const c = $('#toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 4200);
}

let lastUndo = null;  // {redo: fn, label: string}

function showToastWithUndo(msg, undoFn, undoLabel='Undo') {
  const c = $('#toastContainer');
  const t = document.createElement('div');
  t.className = 'toast info';
  t.style.display = 'flex';
  t.style.alignItems = 'center';
  t.style.gap = '12px';
  t.innerHTML = `<span>${esc(msg)}</span><button style="margin:0;padding:3px 9px;font-size:10.5px" id="undoBtn">${undoLabel}</button>`;
  c.appendChild(t);
  const btn = t.querySelector('#undoBtn');
  btn.addEventListener('click', () => {
    try { undoFn(); } catch(e) { showToast('Undo failed: ' + e.message, 'error'); }
    t.remove();
    showToast('Undid: ' + undoLabel, 'success');
  });
  setTimeout(() => t.remove(), 8000);
}

function openModal(title, body, onConfirm, opts = {}) {
  const modal = $('#modal');
  if (modal) modal.classList.toggle('goal-modal', !!(opts && opts.goalModal));
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = body;
  $('#modalOverlay').classList.add('active');
  const cleanup = () => {
    $('#modalOverlay').classList.remove('active');
    $('#modalConfirm').onclick = null;
    $('#modalCancel').onclick = null;
    if (modal) modal.classList.remove('goal-modal');
  };
  $('#modalConfirm').onclick = () => {
    try {
      if (onConfirm() === false) return;
    } catch (e) { showToast('Error: ' + e.message, 'error'); return; }
    cleanup();
  };
  $('#modalCancel').onclick = cleanup;
}

function addFeedItem(type, message, meta, sources, actions, oppId, extra = {}) {
  const system = SYSTEM_FEED_MESSAGES.some(re => re.test(String(message || '').trim()));
  state.liveFeed.unshift(Object.assign({
    time: new Date().toISOString(),
    type,
    message,
    meta: meta || '',
    sources: sources || [],
    actions: actions || [],
    oppId: oppId || null
  }, system ? { system: true } : {}, extra));
  if (state.liveFeed.length > 100) {
    // Never let routine sync noise push out news, prices or real activity:
    // drop the oldest hidden system row first, otherwise the oldest row.
    let oldestSystem = -1;
    for (let i = state.liveFeed.length - 1; i >= 0; i--) {
      if (isSystemFeedItem(state.liveFeed[i])) { oldestSystem = i; break; }
    }
    if (oldestSystem >= 0) state.liveFeed.splice(oldestSystem, 1);
    else state.liveFeed.pop();
  }
  renderFeed();
  renderFeedBody();
  updateBadges();
  if (system && typeof renderSystemSection === 'function') renderSystemSection();
}

// ---------- live data sources (real information, not just local clicks) ----------
function escapeHtml(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function nowIso() { return new Date().toISOString(); }

function feedSource(url, title) {
  return { url: url || '', title: title || '' };
}

function safeHttpUrl(value) {
  if (!value) return '';
  try {
    const u = new URL(String(value));
    return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '';
  } catch (e) {
    return '';
  }
}

function feedSourcesList(sources) {
  if (Array.isArray(sources)) return sources;
  return sources ? [sources] : [];
}

function normalizeSocials(value) {
  let list = value;
  if (list && !Array.isArray(list)) list = [list];
  if (!Array.isArray(list)) return [];
  return list.map(item => {
    if (typeof item === 'string') return { url: item, label: 'Social' };
    if (item && typeof item === 'object') {
      return {
        url: item.url || item.link || item.href || '',
        label: item.label || item.name || 'Social',
      };
    }
    return null;
  }).filter(Boolean);
}

function feedHeadline(item) {
  return item.headline || item.title || item.message || 'Untitled';
}

function feedSourceName(item, sources) {
  const direct = item.source || item.sourceName || item.publisher;
  if (direct) return String(direct);
  for (const src of sources) {
    const title = src.title || src.name || (typeof src === 'string' ? src : '');
    if (title) return String(title);
  }
  return '';
}

function feedSummary(item) {
  return item.summary || item.summaryText || item.meta || item.description || '';
}

function feedLink(item, sources) {
  const candidates = [item.url, item.link, item.fullUrl];
  for (const candidate of candidates) {
    const safe = safeHttpUrl(candidate);
    if (safe) return safe;
  }
  for (const src of sources) {
    const safe = safeHttpUrl(src && src.url);
    if (safe) return safe;
  }
  return '';
}

// ---------- system messages: sync / save / load noise ----------
// Routine sync, save and load messages are kept in state.liveFeed (nothing is
// deleted) but they are hidden from the Home feed and collected in a collapsed
// "System" section in the Activity pop-out, newest first, last 30.
// Failures, offline and "newer data loaded" warnings are NOT system messages
// and still appear in the feed and pop up as toasts.
const SYSTEM_FEED_MESSAGES = [
  /^Synced from cloud$/i,
  /^Loaded from local cache$/i,
  /^Fresh start \(defaults loaded\)$/i,
  /^State saved to cloud$/i
];

function isSystemFeedItem(item) {
  if (!item) return false;
  if (item.system === true) return true;
  const msg = String(item.message || item.headline || item.title || '').trim();
  return SYSTEM_FEED_MESSAGES.some(re => re.test(msg));
}

// Newest first (state.liveFeed is unshifted, so index 0 is newest), max 30.
function systemFeedItems() {
  if (!Array.isArray(state.liveFeed)) return [];
  return state.liveFeed.filter(isSystemFeedItem).slice(0, 30);
}

// Add a feed entry that carries links, so clicking it opens the source / detail.
function feedEvent(type, message, meta, sources, actions, oppId, extra = {}) {
  addFeedItem(type, message, meta || '', sources || [], actions || [], oppId, extra);
}

// Feed expansion/preview state (memory only; never written to state or sync).
var feedShowAll = false;
var feedExpanded = Object.create(null);

function feedImportance(item) {
  const explicit = Number(item && item.importance);
  if (Number.isFinite(explicit)) return explicit;
  // Rows from the Edge Function carry the score in meta.importance; lift it so
  // meta-only rows rank correctly even before 14-live-feed maps them.
  const fromMeta = item && item.meta ? Number(item.meta.importance) : NaN;
  if (Number.isFinite(fromMeta)) return fromMeta;
  return item && item.type === 'important' ? 100 : 0;
}

function feedDetailHtml(item) {
  const ai = item.aiSummary || '';
  const sourceSummary = item.summary || '';
  const names = Array.isArray(item.sourceNames) ? item.sourceNames : [];
  const hasContent = !!(ai || sourceSummary || names.length > 1 || item.link);
  if (!hasContent) return '';
  let html = '';
  if (ai) html += '<div class="feed-ai-summary"><strong>AI summary</strong><p>' + esc(ai) + '</p></div>';
  else if (sourceSummary) html += '<div class="feed-source-summary"><strong>Source summary</strong><p>' + esc(sourceSummary) + '</p></div>';
  if (names.length > 1) html += '<div class="feed-sources"><strong>Also reported by:</strong> ' + esc(names.slice(1).join(', ')) + '</div>';
  if (item.link) html += '<a class="feed-link" href="' + esc(item.link) + '" target="_blank" rel="noopener noreferrer">Read full story <span aria-hidden="true">↗</span></a>';
  return '<div class="feed-detail">' + html + '</div>';
}

// Render feed rows with headline, time, source, and a Details panel for the
// summary, sources and links. Important stories first; "Show all" when capped.
function renderFeedBody() {
  const body = $('#feedBody');
  if (!body) return;
  // Remote rows are merged in by 14-live-feed.js when the table is available.
  // If that module is absent or the table is missing, this is the old local list.
  const items = (typeof window.getLiveFeedItems === 'function'
    ? window.getLiveFeedItems()
    : state.liveFeed)
    .filter(item => !isSystemFeedItem(item))
    .slice(0, 60);

  // Important stories first; unscored rows (importance 0) stay in the list.
  items.sort((a, b) => feedImportance(b) - feedImportance(a)
    || new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime());

  const PREVIEW = 10;
  const showAll = feedShowAll || items.length <= PREVIEW;
  const visible = showAll ? items : items.slice(0, PREVIEW);
  // Mark only genuinely new rows for the feed-arrival animation; the first
  // render is the initial load, not an arrival.
  const prevKeys = window.__feedKeys || null;
  const itemKeys = items.map(function (it) {
    const raw = it.externalId || String(it.headline || '').replace(/[^a-z0-9]+/gi, '-').slice(0, 80) || 'row';
    return String(raw);
  });
  const newKeys = prevKeys ? new Set(itemKeys.filter(function (k) { return !prevKeys.has(k); })) : new Set();
  window.__feedKeys = new Set(itemKeys);
  const scrollTop = body.scrollTop || 0;
  if (!items.length) {
    body.innerHTML = '<div class="feed-empty">No stories yet</div>';
    return;
  }

  if (typeof window !== 'undefined') {
    window.feedToggleDetail = function (key) {
      if (feedExpanded[key]) delete feedExpanded[key]; else feedExpanded[key] = true;
      renderFeedBody();
    };
    window.feedShowAll = function () { feedShowAll = true; renderFeedBody(); };
  }

  const showAllButton = (!showAll && items.length > PREVIEW)
    ? '<button type="button" class="feed-show-all" onclick="window.feedShowAll && window.feedShowAll()">Show all (' + items.length + ')</button>'
    : '';

  body.innerHTML = showAllButton + visible.map(item => {
    const d = new Date(item.time || item.at || item.timestamp || '');
    const time = !isNaN(d.getTime())
      ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : '—';
    const important = feedImportance(item) > 0;
    const oppId = item.oppId || null;
    const actions = Array.isArray(item.actions) ? item.actions : [];
    const sources = feedSourcesList(item.sources);
    const headline = feedHeadline(item);
    const source = feedSourceName(item, sources);
    const sourceHtml = source ? `<span class="feed-source">${esc(source)}</span>` : '';
    const rawKey = item.externalId || String(item.headline || '').replace(/[^a-z0-9]+/gi, '-').slice(0, 80) || 'row';
    const key = String(rawKey).replace(/'/g, "\\'");
    const expanded = !!feedExpanded[key];
    const detail = feedDetailHtml(item);
    const toggle = detail
      ? `<button type="button" class="feed-toggle" onclick="event.stopPropagation(); window.feedToggleDetail && window.feedToggleDetail('${key}')">${expanded ? 'Hide details' : 'Details'}</button>`
      : '';
    const rowClick = oppId ? '' : ` onclick="window.feedToggleDetail && window.feedToggleDetail('${key}')"`;
    const actionsHtml = actions.length ? `<div class="fi-actions">${actions.map(a =>
      `<button onclick="${(a.onclick || '').replace(/"/g, '\\"')}">${esc(a.label)}</button>`
    ).join('')}</div>` : '';
    return `
      <div class="ticker feed-item ${important ? 'type-important' : 'type-' + (item.type || 'sync')}${newKeys.has(key) ? ' is-new' : ''}" ${important ? 'data-important="1"' : ''} ${oppId ? `data-opp-id="${oppId}"` : ''} data-feed-key="${esc(key)}"${rowClick}>
        <div class="feed-headline-row">
          <span class="time">${time}</span>
          <span class="feed-type">${(item.type || 'sync').toUpperCase()}</span>
          ${sourceHtml}
          ${toggle}
        </div>
        <div class="feed-headline">${esc(headline)}</div>
        ${expanded ? detail : ''}
        <div class="feed-links">
          ${actionsHtml}
        </div>
      </div>`;
  }).join('');

  body.scrollTop = scrollTop;

  // click an opportunity row -> open its detail card (unchanged behaviour)
  body.querySelectorAll('.ticker[data-opp-id]').forEach(el => {
    el.style.cursor = 'pointer';
    el.onclick = (e) => {
      if (e.target.closest('a, button')) return;
      openOpportunity(Number(el.dataset.oppId));
    };
  });
}

// ---------- System section (Activity pop-out) ----------
// Collapsed by default. Lists the hidden sync/save/load messages, newest first,
// last 30. Nothing is deleted: these are the same rows kept out of the Home feed.
function renderSystemSection() {
  const list = $('#activitySystemList');
  const count = $('#activitySystemCount');
  if (!list) return;
  const items = (typeof systemFeedItems === 'function') ? systemFeedItems() : [];
  if (count) count.textContent = String(items.length);
  if (!items.length) {
    list.innerHTML = '<div class="activity-system-empty">No sync, save or load messages.</div>';
    return;
  }
  list.innerHTML = items.map(e => {
    const d = new Date(e.time || e.at || e.timestamp || '');
    const valid = !isNaN(d.getTime());
    const time = valid ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—';
    const type = String(e.type || 'sync').toUpperCase();
    return '<div class="activity-system-row">' +
      '<span class="activity-system-time">' + esc(time) + '</span>' +
      '<span class="activity-system-type">' + esc(type) + '</span>' +
      '<span class="activity-system-msg">' + esc(e.message || e.headline || '') + '</span>' +
      '</div>';
  }).join('');
}