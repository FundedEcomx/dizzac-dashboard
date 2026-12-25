// ============ 7B-3a theme engine + Settings wiring ============
// Theme (six palettes) is separate from mode (light/dark/system).
const THEME_KEY = 'dz_theme_name';
const MODE_KEY = 'dz_theme';
const THEMES = ['meadow', 'arctic', 'discord', 'ember', 'sapphire', 'coral'];
const THEME_LABELS = {
  meadow: 'Meadow', arctic: 'Arctic', discord: 'Discord',
  ember: 'Ember', sapphire: 'Sapphire', coral: 'Coral'
};
let themeSessionOverride = null;

function getThemeName() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return THEMES.includes(v) ? v : 'meadow';
  } catch (e) { return 'meadow'; }
}
function setThemeName(v) {
  if (!THEMES.includes(v)) return;
  themeSessionOverride = null;
  try { localStorage.setItem(THEME_KEY, v); } catch (e) {}
}
function getThemePref() {
  if (themeSessionOverride) return themeSessionOverride;
  try {
    const v = localStorage.getItem(MODE_KEY);
    return (v === 'light' || v === 'dark' || v === 'system') ? v : 'system';
  } catch (e) { return 'system'; }
}
function setThemePref(v) {
  themeSessionOverride = (v === 'light' || v === 'dark' || v === 'system') ? v : null;
  try {
    if (v === 'light' || v === 'dark' || v === 'system') localStorage.setItem(MODE_KEY, v);
  } catch (e) {}
}
function effectiveTheme() {
  const p = getThemePref();
  if (p === 'light') return 'light';
  if (p === 'dark') return 'dark';
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  catch (e) { return 'light'; }
}
function themeLabel() { return THEME_LABELS[getThemeName()] || 'Meadow'; }
function updateThemeUI(eff) {
  eff = eff || effectiveTheme();
  const label = eff === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  ['#lgThemeToggle', '#themeToggle'].forEach(function (sel) {
    const b = $(sel); if (!b) return;
    b.setAttribute('aria-label', label);
    const sun = b.querySelector('.icon-sun'), moon = b.querySelector('.icon-moon');
    if (sun) sun.style.display = eff === 'light' ? '' : 'none';
    if (moon) moon.style.display = eff === 'dark' ? '' : 'none';
  });
  const l = $('#themeSegLight'), d = $('#themeSegDark'), s = $('#themeSegSystem');
  if (l) l.classList.toggle('active', getThemePref() === 'light');
  if (d) d.classList.toggle('active', getThemePref() === 'dark');
  if (s) s.classList.toggle('active', getThemePref() === 'system');
  document.querySelectorAll('[data-theme-name]').forEach(function (b) {
    const on = b.getAttribute('data-theme-name') === getThemeName();
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const cur = $('#themeCurrentlyShowing');
  if (cur) cur.textContent = 'Currently showing: ' + themeLabel() + ' / ' + (eff === 'dark' ? 'Dark' : 'Light');
}
function applyTheme() {
  const eff = effectiveTheme();
  const root = document.documentElement;
  root.setAttribute('data-theme', getThemeName());
  root.setAttribute('data-mode', eff);
  updateThemeUI(eff);
}
function buildDebug() {
  const s = getSession();
  const lastSync = state.sync && state.sync.lastSync ? new Date(state.sync.lastSync).toLocaleString() : 'Never';
  const goals = (state.quests && state.quests.main ? state.quests.main.length : 0) + (state.quests && state.quests.ongoing ? state.quests.ongoing.length : 0);
  return [
    'Version: ' + APP_VERSION,
    'Build date: ' + APP_BUILD_DATE,
    'Last sync: ' + lastSync,
    'Online: ' + (navigator.onLine ? 'yes' : 'no'),
    'Storage: ' + (s ? 'local + cloud' : 'local only'),
    'Theme: ' + themeLabel() + ' (' + getThemeName() + ')',
    'Mode: ' + getThemePref() + ' / showing ' + (effectiveTheme() === 'dark' ? 'dark' : 'light'),
    'Goals: ' + goals,
    'Opportunities: ' + (state.opportunities ? state.opportunities.length : 0),
    'Automations: ' + (state.farms ? state.farms.length : 0),
    'Projects: ' + (state.projects ? state.projects.length : 0)
  ].join('\n');
}
function refreshSettings() {
  const s = getSession();
  const st = $('#accountStatus'); if (st) st.textContent = s ? 'Signed in' : 'Not signed in';
  const em = $('#accountEmail');
  if (em) {
    const email = s && s.user && s.user.email;
    em.textContent = email ? ('Signed in as ' + email) : "This app doesn't store your email.";
  }
  const pre = $('#debugInfo'); if (pre) pre.textContent = buildDebug();
}
function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  return new Promise(function (resolve, reject) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); resolve(); } catch (e) { reject(e); } finally { ta.remove(); }
  });
}
const lgTheme = $('#lgThemeToggle');
if (lgTheme) lgTheme.addEventListener('click', function () {
  setThemePref(effectiveTheme() === 'dark' ? 'light' : 'dark'); applyTheme();
});
const headerTheme = $('#themeToggle');
if (headerTheme) headerTheme.addEventListener('click', function () {
  setThemePref(effectiveTheme() === 'dark' ? 'light' : 'dark'); applyTheme();
});
document.querySelectorAll('[data-theme-choice]').forEach(function (b) {
  b.addEventListener('click', function () { setThemePref(b.getAttribute('data-theme-choice')); applyTheme(); });
});
document.querySelectorAll('[data-theme-name]').forEach(function (b) {
  b.addEventListener('click', function () { setThemeName(b.getAttribute('data-theme-name')); applyTheme(); });
});
const settingsLogout = $('#settingsLogout');
if (settingsLogout) settingsLogout.addEventListener('click', function () { const o = $('#logoutBtn'); if (o) o.click(); });
const copyDebug = $('#copyDebug');
if (copyDebug) copyDebug.addEventListener('click', function () {
  copyText(buildDebug()).then(function () { showToast('Debug info copied', 'success'); })
    .catch(function () { showToast('Copy failed', 'error'); });
});
document.addEventListener('click', function (e) {
  if (e.target.closest('[data-tab="more"], [data-drawer-tab="more"]')) setTimeout(refreshSettings, 0);
});
const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
if (mq) {
  const onChange = function () { if (getThemePref() === 'system') applyTheme(); };
  if (mq.addEventListener) mq.addEventListener('change', onChange);
  else if (mq.addListener) mq.addListener(onChange);
}
applyTheme();
refreshSettings();
