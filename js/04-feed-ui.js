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
  state.liveFeed.unshift({
    time: new Date().toISOString(),
    type,
    message,
    meta: meta || '',
    sources: sources || [],
    actions: actions || [],
    oppId: oppId || null,
    ...extra,
  });
  if (state.liveFeed.length > 100) state.liveFeed.pop();
  renderFeed();
  renderFeedBody();
  updateBadges();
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

// Add a feed entry that carries links, so clicking it opens the source / detail.
function feedEvent(type, message, meta, sources, actions, oppId, extra = {}) {
  addFeedItem(type, message, meta || '', sources || [], actions || [], oppId, extra);
}

// Render feed rows with headline, time, source, summary, safe story link and social links.
function renderFeedBody() {
  const body = $('#feedBody');
  if (!body) return;
  // Remote rows are merged in by 14-live-feed.js when the table is available.
  // If that module is absent or the table is missing, this is the old local list.
  const items = (typeof window.getLiveFeedItems === 'function'
    ? window.getLiveFeedItems()
    : state.liveFeed).slice(0, 60);
  const scrollTop = body.scrollTop || 0;
  if (!items.length) {
    body.innerHTML = '<div class="feed-empty">No stories yet</div>';
    return;
  }
  body.innerHTML = items.map(item => {
    const d = new Date(item.time || item.at || item.timestamp || '');
    const time = !isNaN(d.getTime())
      ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : '—';
    const important = item.type === 'important';
    const oppId = item.oppId || null;
    const actions = Array.isArray(item.actions) ? item.actions : [];
    const sources = feedSourcesList(item.sources);
    const headline = feedHeadline(item);
    const source = feedSourceName(item, sources);
    const summary = feedSummary(item);
    const url = feedLink(item, sources);
    const socials = normalizeSocials(item.socials || item.socialLinks || item.social_links);
    const sourceHtml = source ? `<span class="feed-source">${esc(source)}</span>` : '';
    const summaryHtml = summary ? `<div class="feed-summary">${esc(summary)}</div>` : '';
    const linkHtml = url
      ? `<a class="feed-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Read full story <span aria-hidden="true">↗</span></a>`
      : '';
    const socialHtml = socials.map(s => {
      const safe = safeHttpUrl(s.url);
      if (!safe) return '';
      return `<a class="feed-social" href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${esc(s.label || 'Social')}</a>`;
    }).join('');
    const actionsHtml = actions.length ? `<div class="fi-actions">${actions.map(a =>
      `<button onclick="${(a.onclick || '').replace(/"/g, '\\"')}">${esc(a.label)}</button>`
    ).join('')}</div>` : '';
    return `
      <div class="ticker feed-item ${important ? 'type-important' : 'type-' + (item.type || 'sync')}" ${important ? 'data-important="1"' : ''} ${oppId ? `data-opp-id="${oppId}"` : ''}>
        <div class="feed-headline-row">
          <span class="time">${time}</span>
          <span class="feed-type">${(item.type || 'sync').toUpperCase()}</span>
          ${sourceHtml}
        </div>
        <div class="feed-headline">${esc(headline)}</div>
        ${summaryHtml}
        <div class="feed-links">
          ${linkHtml}
          ${socialHtml ? `<span class="feed-socials">${socialHtml}</span>` : ''}
        </div>
        ${actionsHtml}
      </div>`;
  }).join('');

  body.scrollTop = scrollTop;

  // click a feed row for an opportunity -> open its detail card
  body.querySelectorAll('.ticker[data-opp-id]').forEach(el => {
    el.style.cursor = 'pointer';
    el.onclick = (e) => {
      if (e.target.closest('a, button')) return;
      openOpportunity(Number(el.dataset.oppId));
    };
  });
}