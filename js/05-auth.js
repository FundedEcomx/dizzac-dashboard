// ---------- state / persistence ----------
const SUPABASE_URL = 'https://zyvunguuskhygeopuaog.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_4VFDzgPiTqwd--cdULxYCw_qgXcPK_v';
const SUPABASE_READY = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
const SAVE_DEBOUNCE_MS = 400;
let saveTimer = null;
let stateDirty = false;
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
  const body = { data: state, updated_at: new Date().toISOString() };
  const headers = {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Prefer': 'return=representation'
  };
  const res = await fetch(SUPABASE_URL + '/rest/v1/dashboard_state?id=eq.main', {
    method: 'PATCH',
    headers: headers,
    body: JSON.stringify(body)
  });
  if (res.status === 401) return { ok: false, status: 401 };
  if (res.ok) {
    let rows = [];
    try { rows = await res.json(); } catch (e) { rows = []; }
    if (res.status === 204) return { ok: true, status: 204 };
    if (rows && rows.length) return { ok: true, status: 200 };
    const ins = await fetch(SUPABASE_URL + '/rest/v1/dashboard_state', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ id: 'main', data: state, updated_at: body.updated_at, user_id: getSession().user_id })
    });
    return ins.ok ? { ok: true, status: ins.status } : { ok: false, status: ins.status };
  }
  return { ok: false, status: res.status };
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

async function loadState() {
  const s = getSession();
  if (!s) { showLogin(); return; }
  let loaded = false;
  try {
    const res = await apiFetch('dashboard_state?select=data&id=eq.main');
    if (res.ok) {
      const rows = await res.json();
      if (rows && rows.length && rows[0].data) {
        normalizeState(rows[0].data);
        loaded = true;
        addFeedItem('sync', 'Synced from cloud');
      }
    } else if (res.status === 401) {
      showLogin();
      return;
    }
  } catch (e) {
    if (e && e.status === 401) { showLogin(); return; }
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
}

async function saveState() {
  stateDirty = true;
  updateSyncStatus();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const s = getSession();
    if (!s) { showLogin(); return; }
    try {
      let r = await pushState(s.access_token);
      if (r.status === 401) {
        const rr = await refreshSession();
        if (rr === 'ok') r = await pushState(getSession().access_token);
        else if (rr === 'rejected') { showLogin(); return; }
        else { showToast('Offline — saved locally only', 'info'); return; }
      }
      if (r.ok) {
        stateDirty = false;
        updateSyncStatus();
        showToast('Saved to cloud', 'success');
        addFeedItem('sync', 'State saved to cloud');
      } else {
        showToast('Cloud save failed (' + r.status + ') — saved locally', 'error');
      }
    } catch (e) {
      showToast('Offline — saved locally only', 'info');
    }
  }, SAVE_DEBOUNCE_MS);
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

