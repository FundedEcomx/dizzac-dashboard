// ---------- state / persistence ----------
const SUPABASE_URL = 'https://zyvunguuskhygeopuaog.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_4VFDzgPiTqwd--cdULxYCw_qgXcPK_v';
const SUPABASE_READY = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
const SAVE_DEBOUNCE_MS = 400;
let saveTimer = null;
let stateDirty = false;
let saveInFlight = false;
let remoteUpdatedAt = null;
let hasRemoteRow = false;
let hasBaseline = false;
const UNSAVED_KEY = 'dizzac-dashboard-unsaved-v1';
let statusTimer = null;

const SESSION_KEY = 'dizzac-session';
function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } }
function setSession(s) { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
function clearSession() { localStorage.removeItem(SESSION_KEY); }
function sessionExpired(s) { return !s || !s.expires_at || Date.now() >= s.expires_at * 1000; }

async function authRequest(body, grantType) {
  const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=' + grantType, {
    method: 'POST',
    headers: { 'apikey': SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw Object.assign(new Error('AUTH_' + res.status), { status: res.status });
  return res.json();
}

async function refreshSession() {
  const s = getSession();
  if (!s || !s.refresh_token) { clearSession(); return 'rejected'; }
  try {
    const d = await authRequest({ refresh_token: s.refresh_token }, 'refresh_token');
    setSession({
      access_token: d.access_token,
      refresh_token: d.refresh_token || s.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
      user_id: (d.user && d.user.id) || s.user_id
    });
    return 'ok';
  } catch (e) {
    if (e && (e.status === 400 || e.status === 401)) {
      clearSession();
      return 'rejected';
    }
    return 'transient';
  }
}

async function login(email, password) {
  const d = await authRequest({ email: email, password: password }, 'password');
  setSession({
    access_token: d.access_token,
    refresh_token: d.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
    user_id: d.user && d.user.id
  });
  return true;
}

async function apiFetch(path, options = {}) {
  if (!SUPABASE_READY) throw new Error('Supabase not configured');
  const s = getSession();
  if (!s) throw Object.assign(new Error('NO_SESSION'), { status: 401 });
  const doFetch = async (token) => fetch(SUPABASE_URL + '/rest/v1/' + path, {
    ...options,
    headers: {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': 'Bearer ' + token,
      'Accept': 'application/json',
      ...(options.headers || {})
    }
  });
  let res = await doFetch(s.access_token);
  if (res.status === 401) {
    const r = await refreshSession();
    if (r === 'ok') res = await doFetch(getSession().access_token);
    else if (r === 'rejected') throw Object.assign(new Error('SESSION_EXPIRED'), { status: 401 });
    else throw Object.assign(new Error('OFFLINE'), { status: 0 });
  }
  return res;
}

async function pushState(token) {
  if (!hasBaseline) return { ok: false, status: 'unverified' };
  const body = { data: state, updated_at: new Date().toISOString() };
  const headers = {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Prefer': 'return=representation'
  };
  const url = SUPABASE_URL + '/rest/v1/dashboard_state';
  let res;
  if (hasRemoteRow) {
    if (!remoteUpdatedAt) return { ok: false, status: 409, mismatch: true };
    res = await fetch(url + '?id=eq.main&updated_at=eq.' + encodeURIComponent(remoteUpdatedAt), {
      method: 'PATCH',
      headers: headers,
      body: JSON.stringify(body)
    });
  } else {
    res = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ id: 'main', data: state, updated_at: body.updated_at, user_id: getSession().user_id })
    });
  }
  if (res.status === 401) return { ok: false, status: 401 };
  if (!res.ok) {
    if (res.status === 409) return { ok: false, status: 409, mismatch: true };
    return { ok: false, status: res.status };
  }
  let rows = [];
  try { rows = await res.json(); } catch (e) { rows = []; }
  if (rows && rows.length) {
    remoteUpdatedAt = rows[0].updated_at || body.updated_at;
    hasRemoteRow = true;
    hasBaseline = true;
    return { ok: true, status: 200, updated_at: remoteUpdatedAt };
  }
  // Zero rows: a conflict, never an implicit insert/overwrite.
  return { ok: false, status: 409, mismatch: true };
}

function normalizeState(remote) {
  if (!remote || typeof remote !== 'object') return;
  state = { ...state, ...remote };
  if (remote.quests) {
    const oldSide = remote.quests.side || [];
    state.quests = {
      main: remote.quests.main || [],
      ongoing: remote.quests.ongoing || oldSide,
    };
  }
  if (Array.isArray(state.models)) {
    state.models = state.models.map(m => ({ ...m, free: m.free === true || m.free === 'true' }));
  }
  // Backfill farms to v4 construction state if missing build fields
  if (Array.isArray(state.farms)) {
    state.farms = state.farms.map(f => {
      if (f.status === 'running' || f.status === 'paused') {
        // already live - keep it, but ensure build fields exist
        if (f.buildSteps === undefined) f.buildSteps = 3;
        if (f.doneSteps === undefined) f.doneSteps = f.buildSteps;
        if (!f.build) f.build = ['Live operation'];
        if (!f.livePlan) f.livePlan = 'Runs in background.';
        return f;
      }
      // constructing / stopped -> normalise to construction
      return {
        ...f,
        status: f.status === 'running' ? 'paused' : 'constructing',
        buildSteps: f.buildSteps || 3,
        doneSteps: f.doneSteps || 0,
        build: f.build || ['Choose lead source / source data', 'Set up logging + dedupe', 'Write and test the output'],
        livePlan: f.livePlan || 'Once built, runs in the background and logs what it finds.',
      };
    });
  }
  if (!Array.isArray(state.widgets)) state.widgets = [];
  if (!state.chat) state.chat = { messages: [], projects: [], currentProject: null, model: 'huihui_ai/qwen2.5-abliterate:14b' };
  if (!Array.isArray(state.chat.projects)) state.chat.projects = [];
  if (!Array.isArray(state.chat.messages)) state.chat.messages = [];
  if (!state.dailyIntel || typeof state.dailyIntel !== 'object') state.dailyIntel = { content: '', lastUpdated: null };
  if (!Array.isArray(state.tasks)) state.tasks = [];
  state.tasks = normalizeTasks(state.tasks);
  const hasKey = key => Object.prototype.hasOwnProperty.call(remote, key);
  state.activity = hasKey('activity') ? normalizeActivity(state.activity) : { days: [] };
  if (hasKey('activityLog')) state.activityLog = normalizeActivityLog(state.activityLog);
  else if (!Array.isArray(state.activityLog)) state.activityLog = [];
  state.focusLog = hasKey('focusLog') ? normalizeFocusLog(state.focusLog) : [];
  state.income = hasKey('income') ? normalizeIncome(state.income) : [];
}

function resetToDefaults() {
  state.models = DEFAULT_MODELS;
  state.router = DEFAULT_ROUTER;
  state.tools = DEFAULT_TOOLS;
  state.creds = [];
  state.projects = DEFAULT_PROJECTS;
  state.skills = DEFAULT_SKILLS;
  state.quests = JSON.parse(JSON.stringify({ main: DEFAULT_MAIN_QUESTS, ongoing: DEFAULT_ONGOING }));
  state.opportunities = JSON.parse(JSON.stringify(DEFAULT_OPPORTUNITIES));
  state.farms = JSON.parse(JSON.stringify(DEFAULT_FARMS));
  state.widgets = [];
  state.tasks = [];
  state.activity = { days: [] };
  state.activityLog = [];
  state.focusLog = [];
  state.income = [];
  state.chat = { messages: [], projects: [], currentProject: null, model: 'huihui_ai/qwen2.5-abliterate:14b' };
  state.sync = { lastSync: new Date().toISOString() };
  state.dailyIntel = { content: '', lastUpdated: null };
}

let activityEnsuredThisLoad = false;
function ensureActivityToday() {
  if (activityEnsuredThisLoad) return;
  if (!getSession()) return;
  activityEnsuredThisLoad = true;
  const today = todayLocal();
  const days = state.activity && Array.isArray(state.activity.days) ? state.activity.days : [];
  const cleaned = normalizeActivityDays(days);
  let changed = cleaned.length !== days.length || cleaned.some((d, i) => d !== days[i]);
  if (!cleaned.includes(today)) {
    cleaned.push(today);
    changed = true;
  }
  if (changed) state.activity = { days: normalizeActivityDays(cleaned) };
  if (changed) saveState();
  renderTotals();
}

async function loadState(opts) {
  const s = getSession();
  if (!s) { showLogin(); return false; }
  let loaded = false;
  let remoteUsable = false;
  try {
    const res = await apiFetch('dashboard_state?select=data,updated_at&id=eq.main');
    if (res.ok) {
      const rows = await res.json();
      if (rows && rows.length && rows[0].data) {
        normalizeState(rows[0].data);
        remoteUpdatedAt = rows[0].updated_at || null;
        hasRemoteRow = true;
        hasBaseline = true;
        loaded = true;
        remoteUsable = true;
        addFeedItem('sync', 'Synced from cloud');
      } else if (rows && rows.length === 0) {
        // Verified empty: the next save may insert, but never overwrite.
        remoteUpdatedAt = null;
        hasRemoteRow = false;
        hasBaseline = true;
        remoteUsable = true;
      } else {
        // Row exists but has no usable data: do not treat as a safe baseline.
        hasBaseline = false;
        hasRemoteRow = true;
        remoteUpdatedAt = rows[0].updated_at || null;
      }
    } else if (res.status === 401) {
      showLogin();
      return false;
    }
  } catch (e) {
    if (e && e.status === 401) { showLogin(); return false; }
    console.warn('Remote load failed:', e);
  }
  if (!loaded) {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        normalizeState(JSON.parse(saved));
        loaded = true;
        addFeedItem('sync', 'Loaded from local cache');
      }
    } catch (e) {}
  }
  if (!loaded) {
    resetToDefaults();
    addFeedItem('sync', 'Fresh start (defaults loaded)');
    state.opportunities.slice(0, 4).forEach((o, i) => {
      feedEvent('opp', `Opportunity: ${o.title}`,
        `Need: ${o.need || '—'}\nEst time: ${o.time || '—'}\nTarget: £${o.outcome || 0}/mo\nPriority: ${o.priority || 'medium'}` +
        (o.desc ? '\n' + o.desc : ''),
        [], [], o.id);
    });
  }
  renderAll();
  ensureActivityToday();
  if (typeof refreshSettings === 'function') refreshSettings();
  startStatusTimer();
  let hasUnsavedCopy = false;
  try { hasUnsavedCopy = !!localStorage.getItem(UNSAVED_KEY); } catch (e) {}
  if (hasUnsavedCopy && !(opts && opts.skipUnsavedNotice)) {
    showToast(remoteUsable
      ? 'Local unsaved changes were found. Loaded the cloud version; your local copy is saved locally.'
      : 'Could not load the cloud version. Your local unsaved copy is saved locally.', 'error');
  }
  return remoteUsable;
}

async function saveState() {
  stateDirty = true;
  updateSyncStatus();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const s = getSession();
    if (!s) { showLogin(); return; }
    saveInFlight = true;
    try {
      let r = await pushState(s.access_token);
      if (r.status === 401) {
        const rr = await refreshSession();
        if (rr === 'ok') r = await pushState(getSession().access_token);
        else if (rr === 'rejected') {
          try { localStorage.setItem(UNSAVED_KEY, JSON.stringify(state)); } catch (e) {}
          showLogin(); return;
        }
        else {
          try { localStorage.setItem(UNSAVED_KEY, JSON.stringify(state)); } catch (e) {}
          showToast('Offline — saved locally only. Your unsaved copy is saved locally.', 'info');
          return;
        }
      }
      if (r && r.mismatch) {
        try { localStorage.setItem(UNSAVED_KEY, JSON.stringify(state)); } catch (e) {}
        const ok = await loadState({ skipUnsavedNotice: true });
        stateDirty = ok ? false : true;
        showToast(ok
          ? 'This tab has unsaved changes from a newer version. Your unsaved copy is saved locally; loaded the newer version.'
          : 'Could not load the newer version. Your unsaved copy is saved locally; reconnect and try again.', 'error');
        return;
      }
      if (r.status === 'unverified') {
        try { localStorage.setItem(UNSAVED_KEY, JSON.stringify(state)); } catch (e) {}
        showToast('Cloud not checked — saved locally only. Your unsaved copy is saved locally; reconnect to sync.', 'info');
        return;
      }
      if (r.ok) {
        stateDirty = false;
        updateSyncStatus();
        // Routine success: no toast (that was the popup noise). The row is still
        // recorded, but it is tagged system and hidden from the Home feed; it
        // appears in the collapsed "System" section of the Activity pop-out.
        addFeedItem('sync', 'State saved to cloud');
      } else {
        try { localStorage.setItem(UNSAVED_KEY, JSON.stringify(state)); } catch (e) {}
        showToast('Cloud save failed (' + r.status + ') — saved locally; unsaved copy saved.', 'error');
      }
    } catch (e) {
      try { localStorage.setItem(UNSAVED_KEY, JSON.stringify(state)); } catch (e) {}
      showToast('Offline — saved locally only. Your unsaved copy is saved locally.', 'info');
    } finally {
      saveInFlight = false;
    }
  }, SAVE_DEBOUNCE_MS);
}

function isTypingInOpenPopout() {
  const ov = $('#modalOverlay');
  if (!ov || !ov.classList.contains('active')) return false;
  const a = document.activeElement;
  if (!a) return false;
  if (a.isContentEditable) return true;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (stateDirty || saveInFlight) return;
  if (isTypingInOpenPopout()) return;
  setTimeout(() => {
    if (document.visibilityState !== 'visible') return;
    if (stateDirty || saveInFlight) return;
    if (isTypingInOpenPopout()) return;
    loadState();
  }, 250);
});

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('online', () => {
    if (stateDirty) saveState();
  });
}

function showLogin() {
  document.body.classList.add('logged-out');
  const o = $('#loginOverlay');
  if (o) o.style.display = 'flex';
  const lb = $('#loginBtn');
  if (lb) { lb.disabled = false; lb.textContent = 'Log in'; }
  const er = $('#loginError');
  if (er) er.textContent = '';
  const out = $('#logoutBtn');
  if (out) out.style.display = 'none';
}

function showDashboard() {
  document.body.classList.remove('logged-out');
  const o = $('#loginOverlay');
  if (o) o.style.display = 'none';
  const out = $('#logoutBtn');
  if (out) out.style.display = 'inline-block';
}

async function bootApp() {
  const s = getSession();
  if (!s) { showLogin(); return; }
  if (!sessionExpired(s)) { showDashboard(); await loadState(); return; }
  const r = await refreshSession();
  if (r === 'ok') { showDashboard(); await loadState(); return; }
  if (r === 'rejected') { showLogin(); return; }
  showDashboard();
  await loadState();
}

$('#loginBtn').addEventListener('click', async () => {
  const err = $('#loginError');
  const email = $('#loginEmail').value.trim();
  const pass = $('#loginPassword').value;
  err.textContent = '';
  if (!email || !pass) { err.textContent = 'Enter email and password'; return; }
  const btn = $('#loginBtn');
  btn.disabled = true;
  btn.textContent = 'Signing in…';
  try {
    await login(email, pass);
    $('#loginPassword').value = '';
    showDashboard();
    await loadState();
  } catch (e) {
    const status = e && e.status;
    if (status === 400 || status === 401) err.textContent = 'Wrong email or password';
    else if (status === 429) err.textContent = 'Too many attempts, wait a minute';
    else if (status === undefined) err.textContent = 'Network problem';
    else err.textContent = 'Login problem, try again';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Log in';
  }
});

$('#loginPassword').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#loginBtn').click(); });

$('#lgTogglePassword').addEventListener('click', () => {
  const inp = $('#loginPassword');
  const btn = $('#lgTogglePassword');
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  btn.textContent = show ? 'Hide' : 'Show';
  btn.setAttribute('aria-pressed', show ? 'true' : 'false');
  btn.setAttribute('aria-label', (show ? 'Hide' : 'Show') + ' password');
  inp.focus();
});

$('#logoutBtn').addEventListener('click', async () => {
  const s = getSession();
  if (s && s.access_token) {
    try {
      await fetch(SUPABASE_URL + '/auth/v1/logout', {
        method: 'POST',
        headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + s.access_token },
        signal: AbortSignal.timeout(2000)
      });
    } catch (e) {}
  }
  clearSession();
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  location.reload();
});

