// ---------- render ----------
function renderAll() {
  renderFeed();
  renderFeedBody();
  renderActivityLog();
  renderToday();
  renderHomeTodo();
  renderTotals();
  if (typeof renderDailyIntel === 'function') renderDailyIntel();
  renderWidgets();
  renderQuests();
  renderOpportunities();
  renderFarms();
  renderProjects();
  updateHeader();
  updateCounts();
}

function updateHeader() {
  const now = new Date();
  $('#todayDisplay').textContent = now.toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
}

function updateCounts() {
  $('#questCount').textContent = state.quests.main.length + state.quests.ongoing.length;
  $('#oppCount').textContent = state.opportunities.length;
  const running = state.farms.filter(f => f.status === 'running').length;
  $('#farmCount').textContent = running;
  const expiring = state.opportunities.filter(o => o.type === 'expiring' && o.expiresAt && new Date(o.expiresAt) > new Date()).length;
  $('#expireBadge').style.display = expiring > 0 ? 'inline-block' : 'none';
  updateBadges();
}

function setBadge(el, count, label) {
  if (!el) return;
  el.textContent = count > 9 ? '9+' : String(count);
  el.hidden = count === 0;
  el.setAttribute('aria-label', label);
  el.title = label;
}

function setCount(el, count, label) {
  if (!el) return;
  el.textContent = String(count);
  el.setAttribute('aria-label', label);
  el.title = label;
}

let feedSeenFallback = null;
let feedSeenSession = null;
function getFeedSeen() {
  try {
    const raw = localStorage.getItem('dz_feed_seen');
    if (raw) {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        // a session-only write that failed must win over the stale stored value
        if (feedSeenSession && feedSeenSession > d) return feedSeenSession;
        return d;
      }
    }
  } catch (e) { /* localStorage blocked: use the in-session fallback */ }
  return feedSeenSession || feedSeenFallback;
}

function setFeedSeen() {
  const now = new Date().toISOString();
  feedSeenFallback = new Date(now);
  try {
    localStorage.setItem('dz_feed_seen', now);
    feedSeenSession = null;
  } catch (e) {
    // write blocked: keep the seen time in memory only for this session
    feedSeenSession = new Date(now);
  }
}

function updateBadges() {
  const now = new Date();
  const quests = (state.quests.main || []).concat(state.quests.ongoing || []);
  const overdue = quests.filter(q => !isQuestComplete(q) && q.deadline && q.deadline !== 'ongoing' && new Date(q.deadline) < now);
  const expiring = (state.opportunities || []).filter(o => o.type === 'expiring' && o.expiresAt && new Date(o.expiresAt) > now);
  const overdueTasks = (Array.isArray(state.tasks) ? state.tasks : []).filter(t => isTaskOverdue(t)).length;
  const goalLabel = overdue.length + ' overdue goal' + (overdue.length === 1 ? '' : 's');
  const oppLabel = expiring.length + ' expiring offer' + (expiring.length === 1 ? '' : 's');
  const summaryCount = overdue.length + expiring.length + overdueTasks;
  const summaryLabel = summaryCount + ' overdue tasks or expiring offers';
  setBadge(document.getElementById('goalOverdueBadge'), overdue.length, goalLabel);
  setBadge(document.getElementById('oppExpiringBadge'), expiring.length, oppLabel);
  setBadge(document.getElementById('summaryBadge'), summaryCount, summaryLabel);
  document.querySelectorAll('[data-badge-for="goalOverdue"]').forEach(el => setBadge(el, overdue.length, goalLabel));
  document.querySelectorAll('[data-badge-for="oppExpiring"]').forEach(el => setBadge(el, expiring.length, oppLabel));
  document.querySelectorAll('[data-badge-for="summary"]').forEach(el => setBadge(el, summaryCount, summaryLabel));

  const feed = (Array.isArray(state.liveFeed) ? state.liveFeed : [])
    .filter(i => !(typeof isSystemFeedItem === 'function' && isSystemFeedItem(i)));
  const seen = getFeedSeen();
  const newFeed = seen ? feed.filter(i => new Date(i.time) > seen) : feed;
  const feedLabel = newFeed.length + ' new feed item' + (newFeed.length === 1 ? '' : 's');
  const feedBadge = document.getElementById('feedBadge');
  if (feedBadge) setBadge(feedBadge, newFeed.length, feedLabel);
  document.querySelectorAll('[data-badge-for="feed"]').forEach(el => setBadge(el, newFeed.length, feedLabel));

  const runningFarms = (state.farms || []).filter(f => f.status === 'running').length;
  setCount(document.getElementById('drawerFarmCount'), runningFarms, runningFarms + ' running automation' + (runningFarms === 1 ? '' : 's'));
  setCount(document.getElementById('drawerSettingsCount'), (state.tools || []).length, (state.tools || []).length + ' tools');
}

function updateSyncStatus() {
  const el = $('#syncStatus');
  if (!el) return;
  if (!navigator.onLine) {
    el.textContent = 'Offline';
    el.className = 'sync-status offline';
    return;
  }
  if (stateDirty) {
    el.textContent = 'Unsaved changes';
    el.className = 'sync-status unsaved';
    return;
  }
  const last = state.sync && state.sync.lastSync ? new Date(state.sync.lastSync) : null;
  if (!last || isNaN(last.getTime())) {
    el.textContent = 'Saved';
    el.className = 'sync-status ok';
    return;
  }
  const mins = Math.max(0, Math.floor((Date.now() - last.getTime()) / 60000));
  if (mins < 60) {
    el.textContent = mins === 0 ? 'Synced just now' : (mins === 1 ? 'Synced 1 min ago' : 'Synced ' + mins + ' min ago');
  } else {
    const hrs = Math.floor(mins / 60);
    el.textContent = hrs === 1 ? 'Synced 1 hr ago' : 'Synced ' + hrs + ' hr ago';
  }
  el.className = 'sync-status ok';
}

function startStatusTimer() {
  if (statusTimer) clearInterval(statusTimer);
  statusTimer = setInterval(updateSyncStatus, 30000);
  updateSyncStatus();
}

function clearStatusTimer() {
  if (statusTimer) {
    clearInterval(statusTimer);
    statusTimer = null;
  }
}

// Keep the header status in sync with the logout button without editing the original handler.
document.addEventListener('click', e => {
  if (e.target.closest && e.target.closest('#logoutBtn')) clearStatusTimer();
}, true);

// ---------- feed ----------
function renderFeed() {
  // home is intentionally minimal; full feed lives in pop-out
  const body = $('#feedBody');
  if (body) renderFeedBody();
}

function activityTypeLabel(type) {
  if (type === 'todo') return 'To-do';
  if (type === 'goal') return 'Goal';
  if (type === 'opportunity') return 'Opportunity';
  return type ? String(type).charAt(0).toUpperCase() + String(type).slice(1) : 'Activity';
}

function renderActivityLog() {
  const host = $('#activityLogList');
  if (!host) return;
  const entries = (Array.isArray(state.activityLog) ? state.activityLog : [])
    .slice()
    .sort((a, b) => new Date(b.at || b.time) - new Date(a.at || a.time));
  if (!entries.length) {
    host.innerHTML = '<div class="feed-empty">No activity yet. Tick a to-do, add/update/finish a goal, or add/dismiss an opportunity.</div>';
    return;
  }
  host.innerHTML = entries.slice(0, ACTIVITY_LOG_MAX).map(e => {
    const at = new Date(e.at || e.time);
    const valid = !isNaN(at.getTime());
    const date = valid ? at.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
    const time = valid ? at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
    return `<div class="activity-log-row" data-activity-id="${esc(e.id)}">
      <div class="activity-log-main">
        <div class="activity-log-title">${esc(e.title)}</div>
        ${e.detail ? `<div class="activity-log-detail">${esc(e.detail)}</div>` : ''}
      </div>
      <div class="activity-log-meta">
        <span class="activity-log-type">${esc(activityTypeLabel(e.type))}</span>
        <span class="activity-log-time">${esc(date)}${date && time ? ' · ' : ''}${esc(time)}</span>
      </div>
    </div>`;
  }).join('');
}

// ---------- tab switching ----------
function switchTab(name) {
  const btn = document.querySelector(`.tab-btn[data-tab="${name}"]`);
  if (!btn) return;
  $$('.tab-btn').forEach(b => b.classList.remove('active'));
  $$('.tab-panel').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  const panel = $('#tab-' + name);
  if (panel) panel.classList.add('active');
  // Keep the phone bottom bar in sync with the same state as the top tabs.
  $$('.bottom-btn').forEach(b => {
    const on = b.dataset.bottomTab === name;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $$('.drawer-item').forEach(b => b.classList.toggle('active', b.dataset.drawerTab === name));
  // The drawer is utilities-only; leave it when a primary page is chosen.
  const drawer = $('#navDrawer');
  if (drawer && !drawer.hidden && typeof closeDrawer === 'function') closeDrawer();
  if (name === 'home') renderHomeTodo();
  updateCounts();
}

// ---------- next action (single priority thing to do now) ----------
function renderNextAction() {
  const el = $('#nextAction');
  if (!el) return;
  const now = new Date();

  const questList = [...state.quests.main, ...state.quests.ongoing]
    .filter(q => !isQuestComplete(q))
    .sort((a,b) => {
      const da = a.deadline === 'ongoing' ? 9999999999 : new Date(a.deadline).getTime();
      const db = b.deadline === 'ongoing' ? 9999999999 : new Date(b.deadline).getTime();
      return da - db;
    });

  // Time-limited (expiring) opportunities outrank quests — they vanish.
  const expiringOpps = state.opportunities
    .filter(o => o.type === 'expiring' && o.expiresAt && new Date(o.expiresAt) > now)
    .sort((a,b) => new Date(a.expiresAt) - new Date(b.expiresAt));

  // Standing opportunities are shown but never outrank an unfinished quest.
  const standingOpps = state.opportunities
    .filter(o => o.type !== 'expiring');

  let title, sub, actionHtml, kind = 'quest';

  if (expiringOpps.length) {
    const o = expiringOpps[0];
    const cd = fmtCountdown(o.expiresAt);
    title = o.title;
    sub = `Time-limited opportunity - ${cd.text} left. ${esc(o.need || '')} ${o.time ? '· est. ' + esc(o.time) : ''}`;
    actionHtml = `<button class="primary" onclick="executeOpportunity(${o.id})">AI does it</button>
      <button onclick="startOpportunity(${o.id})">I'll do it</button>
      <button class="danger" onclick="dismissOpportunity(${o.id})">Dismiss</button>`;
    kind = 'opp';
  } else if (questList.length) {
    const q = questList[0];
    const pct = q.target ? Math.min(100, Math.round(q.progress / q.target * 100)) : 0;
    title = q.title;
    sub = `${esc(q.unit || '')} · ${q.progress}/${q.target} (${pct}%)` + (q.deadline && q.deadline !== 'ongoing' ? ' · due ' + esc(q.deadline) : ' · ongoing');
    actionHtml = `<button class="primary" onclick="incrementQuest(${q.id})">+1 ${esc(q.unit || 'progress')}</button>
      <button onclick="goToQuest(${q.id})">View / edit</button>`;
    kind = 'quest';
  } else if (standingOpps.length) {
    const o = standingOpps[0];
    title = o.title;
    sub = `Standing opportunity. ${esc(o.need || '')} ${o.time ? '· est. ' + esc(o.time) : ''}`;
    actionHtml = `<button class="primary" onclick="executeOpportunity(${o.id})">AI does it</button>
      <button onclick="startOpportunity(${o.id})">I'll do it</button>`;
    kind = 'opp';
  } else {
    title = 'Nothing pending - you are clear.';
    sub = 'All quests complete. Pick something new or add a task.';
    actionHtml = `<button class="primary" onclick="switchTab('quests')">Add a goal</button>`;
    kind = 'clear';
  }

  const accent = kind === 'opp' ? 'border-left:8px solid var(--mc-heart);' : kind === 'clear' ? 'border-left:8px solid var(--mc-xp);' : 'border-left:8px solid var(--mc-cyan);';

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div style="min-width:240px;flex:1">
        <div style="font-size:1.4rem;color:var(--text);font-weight:bold">${esc(title)}</div>
        <div style="font-size:1.1rem;color:var(--muted);margin-top:4px">${sub}</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${actionHtml}</div>
    </div>
    <div style="margin-top:10px;font-size:1rem;color:var(--muted)">
      ${kind === 'opp' ? 'Time window - handle it first.' : kind === 'clear' ? 'Nothing blocking.' : 'Nearest unfinished quest by deadline.'}
    </div>
  `;
}

// ---------- today ----------
function renderToday() {
  const tiles = $('#todayTiles');
  const list = $('#todayList');
  if (!tiles) return;
  const now = new Date();
  const quests = state.quests.main.concat(state.quests.ongoing);
  const overdue = quests.filter(q => !isQuestComplete(q) && q.deadline && q.deadline !== 'ongoing' && new Date(q.deadline) < now);
  const dueSoon = quests.filter(q => !isQuestComplete(q) && q.deadline && q.deadline !== 'ongoing' && new Date(q.deadline) >= now && daysBetween(now, new Date(q.deadline)) <= 7);
  const expiring = state.opportunities.filter(o => o.type === 'expiring' && o.expiresAt && new Date(o.expiresAt) > now);
  const runningFarms = state.farms.filter(f => f.status === 'running').length;
  const constructingFarms = state.farms.filter(f => f.status === 'constructing').length;

  const pct = (p, t) => t ? Math.min(100, Math.round(p / t * 100)) : 0;
  const mainPct = quests.length ? Math.round(quests.reduce((a,q)=>a+q.progress,0) / quests.reduce((a,q)=>a+q.target,0) * 100) : 0;

  tiles.innerHTML = `
    <div class="sync-tile"><div class="lbl">Overall progress</div><div class="val ${overdue.length ? 'warn' : 'ok'}">${mainPct}%</div></div>
    <div class="sync-tile"><div class="lbl">Overdue</div><div class="val ${overdue.length ? 'bad' : 'ok'}">${overdue.length}</div></div>
    <div class="sync-tile"><div class="lbl">Due this week</div><div class="val ${dueSoon.length ? 'warn' : 'ok'}">${dueSoon.length}</div></div>
    <div class="sync-tile"><div class="lbl">Expiring offers</div><div class="val ${expiring.length ? 'warn' : 'ok'}">${expiring.length}</div></div>
    <div class="sync-tile"><div class="lbl">Automations live / building</div><div class="val ${runningFarms ? 'ok' : 'warn'}">${runningFarms} / ${constructingFarms}</div></div>
  `;

  let html = '';
  if (overdue.length) {
    html += `<div class="sync-item behind" onclick="goToQuest(${[...state.quests.main, ...state.quests.ongoing].findIndex(q => q.id === overdue[0].id) >= 0 ? overdue[0].id : -1})">
      <span class="sync-label">⚠ Overdue — click to open</span>
      <span class="sync-value neg">${overdue.map(q=>q.title).join(' · ')}</span></div>`;
  }
  if (dueSoon.length) {
    html += `<div class="sync-item on-track" onclick="goToQuest(${dueSoon[0].id})">
      <span class="sync-label">⏰ Due this week — click to open</span>
      <span class="sync-value">${dueSoon.map(q=>q.title).join(' · ')}</span></div>`;
  }
  if (expiring.length) {
    html += `<div class="sync-item on-track" onclick="goToOpps()">
      <span class="sync-label">🎯 Expiring offers — click to see</span>
      <span class="sync-value warn">${expiring.map(o=>o.title).join(' · ')}</span></div>`;
  }
  if (constructingFarms.length) {
    html += `<div class="sync-item on-track" onclick="goToFarms()">
      <span class="sync-label">🤖 Automations under construction — click to build</span>
      <span class="sync-value muted">${constructingFarms} building</span></div>`;
  }
  if (!html) {
    html = '<div class="sync-item on-track"><span class="sync-label">All clear</span><span class="sync-value pos">Nothing overdue or expiring</span></div>';
  }
  list.innerHTML = html;

  // single next-action card
  renderNextAction();
  updateBadges();



}

