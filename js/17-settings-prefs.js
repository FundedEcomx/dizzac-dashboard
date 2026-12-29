// ============ 7B-6 settings: motion/density, feed topics, watchlist, quiet hours ============
const DENSITY_KEY = 'dz_density';
const TOPICS_KEY = 'dz_feed_topics';
const WATCHLIST_KEY = 'dz_feed_watchlist';
const QUIET_START_KEY = 'dz_quiet_start';
const QUIET_END_KEY = 'dz_quiet_end';
const DENSITIES = ['compact', 'comfortable', 'spacious'];
const TOPICS = ['AI', 'Crypto', 'Companies', 'Video', 'Bluesky'];
function getDensity() {
  try { const v = localStorage.getItem(DENSITY_KEY); return DENSITIES.includes(v) ? v : 'comfortable'; }
  catch (e) { return 'comfortable'; }
}
function setDensity(v) {
  if (!DENSITIES.includes(v)) return;
  try { localStorage.setItem(DENSITY_KEY, v); } catch (e) {}
  document.documentElement.setAttribute('data-density', v);
  document.querySelectorAll('[data-density-choice]').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-density-choice') === v);
  });
}
function getTopics() {
  try {
    const v = JSON.parse(localStorage.getItem(TOPICS_KEY) || 'null');
    if (Array.isArray(v)) {
      const clean = v.filter(function (t) { return TOPICS.includes(t); });
      return clean.length ? clean : TOPICS.slice();
    }
  } catch (e) {}
  return TOPICS.slice();
}
function setTopics(list) {
  const clean = (Array.isArray(list) ? list : []).filter(function (t) { return TOPICS.includes(t); });
  try { localStorage.setItem(TOPICS_KEY, JSON.stringify(clean)); } catch (e) {}
  document.documentElement.setAttribute('data-feed-topics', clean.join(','));
  document.querySelectorAll('[data-topic]').forEach(function (b) {
    b.classList.toggle('active', clean.indexOf(b.getAttribute('data-topic')) !== -1);
  });
  return clean;
}
function getWatchlist() {
  try { return localStorage.getItem(WATCHLIST_KEY) || ''; } catch (e) { return ''; }
}
function setWatchlist(value) {
  try { localStorage.setItem(WATCHLIST_KEY, String(value || '')); } catch (e) {}
}
function getQuiet() {
  let start = '', end = '';
  try { start = localStorage.getItem(QUIET_START_KEY) || ''; end = localStorage.getItem(QUIET_END_KEY) || ''; } catch (e) {}
  return { start: start, end: end };
}
function setQuiet(start, end) {
  try {
    if (start) localStorage.setItem(QUIET_START_KEY, start); else localStorage.removeItem(QUIET_START_KEY);
    if (end) localStorage.setItem(QUIET_END_KEY, end); else localStorage.removeItem(QUIET_END_KEY);
  } catch (e) {}
}
function isQuietNow() {
  const q = getQuiet();
  if (!q.start || !q.end || q.start === q.end) return false;
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  function toMins(t) { const p = String(t).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  const s = toMins(q.start), e = toMins(q.end);
  if (s < e) return mins >= s && mins < e;
  return mins >= s || mins < e; // overnight quiet hours
}
function matchesAny(text, list) {
  const hay = String(text || '').toLowerCase();
  return (list || []).some(function (item) {
    const needle = String(item || '').trim().toLowerCase();
    return needle && hay.indexOf(needle) !== -1;
  });
}
function applyPrefs() {
  setDensity(getDensity());
  setTopics(getTopics());
  const start = document.getElementById('quietStart');
  const end = document.getElementById('quietEnd');
  if (start) start.value = getQuiet().start;
  if (end) end.value = getQuiet().end;
  const note = document.getElementById('prefNote');
  if (note) note.textContent = 'Motion: ' + (typeof getMotionLevel === 'function' ? getMotionLevel() : 'full') + ' · Density: ' + getDensity() + ' · Quiet: ' + (isQuietNow() ? 'now' : 'off');
}
function bindPrefs() {
  document.querySelectorAll('[data-motion-choice]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (typeof setMotionLevel === 'function') setMotionLevel(b.getAttribute('data-motion-choice'));
      if (typeof applyMotion === 'function') applyMotion();
      document.querySelectorAll('[data-motion-choice]').forEach(function (x) { x.classList.toggle('active', x === b); });
    });
  });
  document.querySelectorAll('[data-density-choice]').forEach(function (b) {
    b.addEventListener('click', function () { setDensity(b.getAttribute('data-density-choice')); applyPrefs(); });
  });
  document.querySelectorAll('[data-topic]').forEach(function (b) {
    b.addEventListener('click', function () {
      const current = getTopics();
      const topic = b.getAttribute('data-topic');
      const next = current.indexOf(topic) === -1 ? current.concat(topic) : current.filter(function (t) { return t !== topic; });
      setTopics(next);
      applyPrefs();
    });
  });
  const watch = document.getElementById('watchlistInput');
  if (watch) {
    watch.value = getWatchlist();
    let t = null;
    watch.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { setWatchlist(watch.value); applyPrefs(); }, 250);
    });
  }
  const qs = document.getElementById('quietStart');
  const qe = document.getElementById('quietEnd');
  if (qs) qs.addEventListener('change', function () { setQuiet(qs.value, qe ? qe.value : ''); applyPrefs(); });
  if (qe) qe.addEventListener('change', function () { setQuiet(qs ? qs.value : '', qe.value); applyPrefs(); });
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('DOMContentLoaded', function () { bindPrefs(); applyPrefs(); });
  if (document.readyState === 'loading' && document.addEventListener) {
    // The listener above covers the normal case; this is a safety net for late load.
  }
}
