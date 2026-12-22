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

function addFeedItem(type, message, meta, sources, actions, oppId) {
  state.liveFeed.unshift({
    time: new Date().toISOString(),
    type,
    message,
    meta: meta || '',
    sources: sources || [],
    actions: actions || [],
    oppId: oppId || null,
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

// Add a feed entry that carries links, so clicking it opens the source / detail.
function feedEvent(type, message, meta, sources, actions, oppId) {
  addFeedItem(type, message, meta || '', sources || [], actions || [], oppId);
}

// Render feed rows with optional meta + clickable source links + actions.
function renderFeedBody() {
  const body = $('#feedBody');
  if (!body) return;
  const items = state.liveFeed.slice(0, 60);
  if (!items.length) {
    body.innerHTML = '<div class="feed-empty">No events yet. Opportunities and quests add up here as they move.</div>';
    return;
  }
  body.innerHTML = items.map(item => {
    const d = new Date(item.time);
    const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const important = item.type === 'important';
    const oppId = item.oppId || null;
    const sources = item.sources || [];
    const actions = item.actions || [];
    return `
      <div class="ticker ${important ? 'type-important' : 'type-' + (item.type || 'sync')}" ${important ? 'data-important="1"' : ''} ${oppId ? `data-opp-id="${oppId}"` : ''}>
        <span class="time">${time}</span><span class="type">${(item.type || 'sync').toUpperCase()}</span>${esc(item.message)}
        ${item.meta ? `<div class="fi-more"${important ? '' : ' style="display:none"'}>${esc(item.meta)}</div>` : ''}
        ${sources.length ? `<div class="fi-src">${sources.map((src, i) => src.url
          ? `<a href="${String(src.url).replace(/"/g, '&quot;')}" target="_blank" rel="noreferrer">[${i + 1}] ${esc(src.title || 'source')}</a>`
          : '').filter(Boolean).join(' ')}</div>` : ''}
        ${actions.length ? `<div class="fi-actions">${actions.map(a =>
          `<button onclick="${(a.onclick || '').replace(/"/g, '\"')}">${esc(a.label)}</button>`
        ).join('')}</div>` : ''}
      </div>`;
  }).join('');

  // wire important toggles (using data attribute so it works for every row)
  body.querySelectorAll('.ticker[data-important="1"]').forEach(el => {
    el.onclick = (e) => {
      if (e.target.closest('a, button')) return;
      const more = el.querySelector('.fi-more');
      if (more) more.style.display = more.style.display === 'block' ? 'none' : 'block';
      el.classList.toggle('open');
    };
  });

  // click a feed row for an opportunity -> open its detail card
  body.querySelectorAll('.ticker[data-opp-id]').forEach(el => {
    el.style.cursor = 'pointer';
    el.onclick = (e) => {
      if (e.target.closest('a, button')) return;
      openOpportunity(Number(el.dataset.oppId));
    };
  });
}

