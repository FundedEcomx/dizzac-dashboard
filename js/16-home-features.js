// ============ 7B-5a catch-up, deadline reminders and Deals watchlist ============
// Catch up: important stories older than 2h, unseen by the user, max 5.
// Deadlines: goals and expiring opportunities due within 7 days.
// Deals: build-only watchlist from free legal feeds; no live fetch in this build.
const CATCHUP_KEY = 'dz_catchup_seen';
const CATCHUP_AGE_MS = 2 * 60 * 60 * 1000;
const DEADLINE_WINDOW_DAYS = 7;
const DEAL_SOURCES = [
  { name: 'UK legislation — recent changes', source: 'legislation.gov.uk RSS', terms: 'Free subscription feed, no key', status: 'Build only' },
  { name: 'UK legislation — bills and drafts', source: 'legislation.gov.uk RSS', terms: 'Free subscription feed, no key', status: 'Build only' },
  { name: 'Companies House — company data', source: 'Companies House API', terms: 'Free key; 600 requests / 5 min per key', status: 'Build only' }
];

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function importance(it) { return (typeof feedImportance === 'function') ? feedImportance(it) : (Number(it.importance) || 0); }
function itemTime(it) { return new Date(it.time || it.at || it.timestamp || 0).getTime(); }
function catchUpKey(it) {
  return it.externalId || String(it.headline || '').replace(/[^a-z0-9]+/gi, '-').slice(0, 80) || 'row';
}
function readCatchUpSeen() {
  try { return JSON.parse(localStorage.getItem(CATCHUP_KEY) || '{}') || {}; } catch (e) { return {}; }
}
function writeCatchUpSeen(map) {
  try { localStorage.setItem(CATCHUP_KEY, JSON.stringify(map)); } catch (e) {}
}
function markCatchUpSeen(key) {
  const map = readCatchUpSeen(); map[key] = Date.now(); writeCatchUpSeen(map);
}
function liveFeedItems() {
  if (typeof window.getLiveFeedItems === 'function') return window.getLiveFeedItems();
  return (state && Array.isArray(state.liveFeed)) ? state.liveFeed : [];
}
function getCatchUpItems() {
  const now = Date.now();
  const seen = readCatchUpSeen();
  return liveFeedItems()
    .filter(function (it) { return it && it.headline; })
    .filter(function (it) { return importance(it) > 0; })
    .filter(function (it) { const t = itemTime(it); return t > 0 && now - t >= CATCHUP_AGE_MS; })
    .filter(function (it) { return !seen[catchUpKey(it)]; })
    .filter(function (it) {
      if (typeof getTopics !== 'function') return true;
      const topics = getTopics();
      const all = ['AI', 'Crypto', 'Companies', 'Video', 'Bluesky'];
      if (!topics.length || topics.length >= all.length) return true;
      const text = String(it.headline || '') + ' ' + String(it.source || '') + ' ' + JSON.stringify(it.sources || []);
      return typeof matchesAny === 'function' ? matchesAny(text, topics) : topics.some(function (t) { return text.toLowerCase().indexOf(String(t).toLowerCase()) !== -1; });
    })
    .sort(function (a, b) { return itemTime(b) - itemTime(a); })
    .slice(0, 5);
}
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); }
function daysUntil(ts) { return Math.ceil((startOfDay(new Date(ts)) - startOfDay(new Date())) / 86400000); }
function getDeadlineItems() {
  const rows = [];
  const quests = (state && state.quests) ? (state.quests.main || []).concat(state.quests.ongoing || []) : [];
  quests.forEach(function (q) {
    if (!q || q.done || !q.deadline || q.deadline === 'ongoing') return;
    const t = new Date(q.deadline + 'T23:59:59').getTime();
    if (isNaN(t)) return;
    const days = daysUntil(t);
    if (days <= DEADLINE_WINDOW_DAYS) rows.push({ type: 'goal', id: q.id, title: q.title || q.name || 'Goal', days: days });
  });
  ((state && state.opportunities) || []).forEach(function (o) {
    if (!o || o.type !== 'expiring' || !o.expiresAt) return;
    const t = new Date(o.expiresAt).getTime();
    if (isNaN(t)) return;
    const days = daysUntil(t);
    if (days <= DEADLINE_WINDOW_DAYS) rows.push({ type: 'opp', id: o.id, title: o.title || o.name || 'Opportunity', days: days });
  });
  return rows.sort(function (a, b) { return a.days - b.days; }).slice(0, 5);
}
function deadlineLabel(days) {
  if (days < 0) return Math.abs(days) + 'd overdue';
  if (days === 0) return 'Due today';
  return 'In ' + days + 'd';
}
function ensureContainers() {
  let row = document.getElementById('homeFeatureRow');
  if (!row) {
    row = document.createElement('div');
    row.id = 'homeFeatureRow';
    row.className = 'feature-row';
    const home = document.getElementById('tab-home');
    if (home) home.insertBefore(row, home.firstChild);
    else document.body.appendChild(row);
  }
  let deals = document.getElementById('dealsCard');
  if (!deals) {
    deals = document.createElement('div');
    deals.id = 'dealsCard';
    deals.className = 'feature-card deals-card';
    const farms = document.getElementById('tab-farms');
    if (farms) farms.insertBefore(deals, farms.firstChild);
    else document.body.appendChild(deals);
  }
  return { row: row, deals: deals };
}
function renderCatchUp() {
  const row = document.getElementById('homeFeatureRow');
  if (!row) return;
  let card = document.getElementById('catchUpCard');
  if (!card) {
    card = document.createElement('div');
    card.id = 'catchUpCard';
    card.className = 'feature-card catchup-card';
    card.innerHTML =
      '<div class="feature-head"><div><div class="card-title">📥 CATCH UP</div><div class="feature-sub">Important stories older than 2 hours</div></div><span class="pill" id="catchUpCount">0</span></div>' +
      '<div class="catchup-stage" id="catchUpStage"></div>' +
      '<div class="catchup-controls"><button type="button" class="small" data-catchup-action="prev">‹ Back</button><span id="catchUpPos">0 / 0</span><button type="button" class="small" data-catchup-action="next">Next ›</button><button type="button" class="primary small" data-catchup-action="seen">Mark seen</button></div>';
    row.appendChild(card);
  }
  const items = getCatchUpItems();
  const count = document.getElementById('catchUpCount');
  const pos = document.getElementById('catchUpPos');
  const stage = document.getElementById('catchUpStage');
  if (!items.length) {
    card.hidden = true;
    if (count) count.textContent = '0';
    return;
  }
  card.hidden = false;
  if (count) count.textContent = String(items.length);
  let index = Number(card.dataset.index || 0);
  if (index >= items.length) index = 0;
  if (index < 0) index = 0;
  card.dataset.index = String(index);
  const it = items[index];
  const d = new Date(itemTime(it));
  const time = isNaN(d.getTime()) ? '—' : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const details = (typeof feedDetailHtml === 'function') ? feedDetailHtml(it) : '';
  const watchText = String(it.headline || '') + ' ' + String(it.source || '') + ' ' + JSON.stringify(it.sources || []);
  const watching = typeof getWatchlist === 'function' && typeof matchesAny === 'function' && matchesAny(watchText, getWatchlist().split(/[,\n]/));
  if (stage) {
    stage.innerHTML =
      '<div class="catchup-kicker">Important story · ' + esc(time) + (watching ? ' <span class="pill watch-pill">Watching</span>' : '') + '</div>' +
      '<div class="catchup-headline">' + esc(it.headline) + '</div>' +
      (details ? '<details class="catchup-details"><summary>Details</summary>' + details + '</details>' : '');
  }
  if (pos) pos.textContent = (index + 1) + ' / ' + items.length;
  const prev = card.querySelector('[data-catchup-action="prev"]');
  const next = card.querySelector('[data-catchup-action="next"]');
  if (prev) prev.disabled = items.length <= 1;
  if (next) next.disabled = items.length <= 1;
}
function renderDeadlines() {
  const row = document.getElementById('homeFeatureRow');
  if (!row) return;
  let card = document.getElementById('deadlinesCard');
  if (!card) {
    card = document.createElement('div');
    card.id = 'deadlinesCard';
    card.className = 'feature-card deadlines-card';
    card.innerHTML =
      '<div class="feature-head"><div><div class="card-title">⏰ DEADLINES</div><div class="feature-sub">Goals and expiring opportunities within 7 days</div></div><span class="pill" id="deadlineCount">0</span></div>' +
      '<div class="deadline-list" id="deadlineList"></div>';
    row.appendChild(card);
  }
  const rows = getDeadlineItems();
  const count = document.getElementById('deadlineCount');
  const list = document.getElementById('deadlineList');
  if (!rows.length) {
    card.hidden = true;
    if (count) count.textContent = '0';
    return;
  }
  card.hidden = false;
  if (count) count.textContent = String(rows.length);
  if (list) {
    list.innerHTML = rows.map(function (r) {
      return '<button type="button" class="deadline-row" data-deadline-type="' + r.type + '" data-deadline-id="' + esc(r.id) + '">' +
        '<span class="dl-title">' + esc(r.title) + '</span>' +
        '<span class="dl-meta ' + (r.days < 0 ? 'overdue' : r.days === 0 ? 'today' : '') + '">' + deadlineLabel(r.days) + '</span>' +
        '</button>';
    }).join('');
  }
}
function renderDeals() {
  const deals = document.getElementById('dealsCard');
  if (!deals) return;
  deals.innerHTML =
    '<div class="feature-head"><div><div class="card-title">💼 DEALS WATCHLIST</div><div class="feature-sub">Free legal feeds · build only, no live fetch</div></div><span class="pill">Build only</span></div>' +
    '<div class="deals-list">' + DEAL_SOURCES.map(function (s) {
      return '<div class="deals-row"><span class="deals-name">' + esc(s.name) + '</span><span class="deals-src">' + esc(s.source) + '</span><span class="deals-terms">' + esc(s.terms) + '</span><span class="deals-status">' + esc(s.status) + '</span></div>';
    }).join('') + '</div>' +
    '<p class="deals-note">Source check: legislation.gov.uk publishes free subscription RSS/Atom feeds. Companies House API is free with a key (600 requests / 5 min per key). This build does not fetch or store live data.</p>';
}
function renderHomeFeatures() {
  ensureContainers();
  renderCatchUp();
  renderDeadlines();
  renderDeals();
}
function setupCatchUpEvents() {
  const card = document.getElementById('catchUpCard');
  if (!card || card.dataset.bound === '1') return;
  card.dataset.bound = '1';
  card.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-catchup-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-catchup-action');
    const items = getCatchUpItems();
    if (!items.length) return;
    let index = Number(card.dataset.index || 0);
    if (action === 'prev') index = (index - 1 + items.length) % items.length;
    else if (action === 'next') index = (index + 1) % items.length;
    else if (action === 'seen') { markCatchUpSeen(catchUpKey(items[index])); index = 0; }
    card.dataset.index = String(index);
    renderCatchUp();
  });
  let startX = 0;
  card.addEventListener('touchstart', function (e) { if (e.touches.length === 1) startX = e.touches[0].clientX; }, { passive: true });
  card.addEventListener('touchend', function (e) {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) < 40) return;
    const items = getCatchUpItems();
    if (!items.length) return;
    let index = Number(card.dataset.index || 0);
    index = dx > 0 ? (index - 1 + items.length) % items.length : (index + 1) % items.length;
    card.dataset.index = String(index);
    renderCatchUp();
  }, { passive: true });
}
function setupDeadlineEvents() {
  const card = document.getElementById('deadlinesCard');
  if (!card || card.dataset.bound === '1') return;
  card.dataset.bound = '1';
  card.addEventListener('click', function (e) {
    const row = e.target.closest('[data-deadline-type]');
    if (!row) return;
    const type = row.getAttribute('data-deadline-type');
    const id = row.getAttribute('data-deadline-id');
    if (type === 'goal' && typeof openGoalRow === 'function') openGoalRow(id);
    else if (type === 'opp' && typeof openOfferRow === 'function') openOfferRow(id);
    else if (typeof showToast === 'function') showToast('Deadline: ' + row.querySelector('.dl-title').textContent, 'info');
  });
}
function maybeRemind() {
  if (typeof isQuietNow === 'function' && isQuietNow()) return;
  const rows = getDeadlineItems();
  const soon = rows.filter(function (r) { return r.days <= 1; });
  if (!soon.length) return;
  try {
    const last = Number(localStorage.getItem('dz_deadline_toast') || 0);
    if (Date.now() - last < 6 * 3600 * 1000) return;
    localStorage.setItem('dz_deadline_toast', String(Date.now()));
  } catch (e) {}
  if (typeof showToast === 'function') showToast('Deadline: ' + soon[0].title + ' — ' + deadlineLabel(soon[0].days), 'warn');
}
if (typeof document !== 'undefined' && document.getElementById) {
  document.addEventListener('DOMContentLoaded', function () {
    renderHomeFeatures();
    setupCatchUpEvents();
    setupDeadlineEvents();
    maybeRemind();
    setInterval(function () { renderDeadlines(); maybeRemind(); }, 30000);
    setInterval(renderCatchUp, 60000);
  });
}
