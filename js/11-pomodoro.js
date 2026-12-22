// ---------- 7B-5c Pomodoro focus timer ----------
const POMO_PREFS_KEY = 'dz_pomodoro_prefs';
const POMO_RUN_KEY = 'dz_pomodoro_run';
const POMO_MODES = ['focus', 'short', 'long'];
const POMO_LABELS = { focus: 'Focus', short: 'Short break', long: 'Long break' };
const POMO_DEFAULTS = { focus: 25, short: 5, long: 15, sound: true };
const POMO_MIN_MIN = 1;
const POMO_MAX_MIN = 120;
let pomoPrefs = Object.assign({}, POMO_DEFAULTS);
let pomo = null;
let pomoBaseTitle = '';
let pomoAudio = null;

function pomoMinutes(mode) {
  const n = Math.round(Number(pomoPrefs[mode]));
  const safe = Number.isFinite(n) ? n : 25;
  return Math.min(POMO_MAX_MIN, Math.max(POMO_MIN_MIN, safe)) * 60000;
}

function pomoLoadPrefs() {
  try {
    const raw = localStorage.getItem(POMO_PREFS_KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return;
    ['focus', 'short', 'long'].forEach(k => {
      const n = Math.round(Number(p[k]));
      if (Number.isFinite(n)) pomoPrefs[k] = Math.min(POMO_MAX_MIN, Math.max(POMO_MIN_MIN, n));
    });
    if (typeof p.sound === 'boolean') pomoPrefs.sound = p.sound;
  } catch (e) { /* keep defaults */ }
}

function pomoSavePrefs() {
  try { localStorage.setItem(POMO_PREFS_KEY, JSON.stringify(pomoPrefs)); } catch (e) { /* ignore */ }
}

function pomoNewRun(mode) {
  return {
    mode: mode || 'focus',
    status: 'idle',
    day: todayLocal(),
    cycle: 0,
    taskId: null,
    segmentStart: 0,
    endAt: 0,
    remaining: pomoMinutes(mode || 'focus')
  };
}

function pomoLoadRun() {
  try {
    const raw = localStorage.getItem(POMO_RUN_KEY);
    if (raw) {
      const r = JSON.parse(raw);
      if (r && typeof r === 'object') {
        const run = pomoNewRun(POMO_MODES.indexOf(r.mode) >= 0 ? r.mode : 'focus');
        run.status = ['running', 'paused', 'idle'].indexOf(r.status) >= 0 ? r.status : 'idle';
        run.day = typeof r.day === 'string' && isValidLocalDate(r.day) ? r.day : run.day;
        run.cycle = Number.isFinite(r.cycle) ? Math.max(0, Math.floor(r.cycle)) : 0;
        run.taskId = typeof r.taskId === 'string' && r.taskId ? r.taskId : null;
        run.segmentStart = Number.isFinite(r.segmentStart) ? r.segmentStart : 0;
        run.endAt = Number.isFinite(r.endAt) ? r.endAt : 0;
        run.remaining = Number.isFinite(r.remaining) ? r.remaining : pomoMinutes(run.mode);
        if (run.day !== todayLocal()) { run.day = todayLocal(); run.cycle = 0; }
        if (run.status === 'idle') { run.segmentStart = 0; run.endAt = 0; run.remaining = pomoMinutes(run.mode); }
        return run;
      }
    }
  } catch (e) { /* fresh run */ }
  return pomoNewRun('focus');
}

function pomoSaveRun(run) {
  try { localStorage.setItem(POMO_RUN_KEY, JSON.stringify(run)); } catch (e) { /* ignore */ }
}

function pomoRemaining(run, now) {
  if (run.status === 'running') return Math.max(0, run.endAt - now);
  if (run.status === 'paused') return Math.max(0, run.remaining);
  return pomoMinutes(run.mode);
}

function pomoFmt(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
}

function pomoPopulateTasks(force) {
  const sel = $('#pomodoroTask');
  if (!sel) return;
  const tasks = (Array.isArray(state.tasks) ? state.tasks : []).filter(t => t && t.done !== true);
  const sig = tasks.map(t => t.id).join('|');
  if (!force && sel.getAttribute('data-sig') === sig) return;
  sel.setAttribute('data-sig', sig);
  sel.textContent = '';
  const none = document.createElement('option');
  none.value = '';
  none.textContent = 'No task';
  sel.appendChild(none);
  tasks.forEach(t => {
    const o = document.createElement('option');
    o.value = t.id;
    o.textContent = (t.title || '(untitled)').slice(0, 80);
    sel.appendChild(o);
  });
  let id = pomo && pomo.taskId ? pomo.taskId : '';
  if (id && !tasks.some(t => t.id === id)) { id = ''; if (pomo) pomo.taskId = null; }
  sel.value = id;
}

function pomoRender() {
  if (!pomo) return;
  const remaining = pomoRemaining(pomo, Date.now());
  setText('#pomodoroTime', pomoFmt(remaining));
  setText('#pomodoroModeLabel', POMO_LABELS[pomo.mode]);

  Array.prototype.forEach.call(document.querySelectorAll('#pomodoroCard [data-pomo-mode]'), b => {
    const on = b.getAttribute('data-pomo-mode') === pomo.mode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });

  const arc = $('#pomodoroRingArc');
  if (arc) {
    const C = 2 * Math.PI * 52;
    const total = pomoMinutes(pomo.mode);
    const ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
    arc.style.strokeDasharray = String(C);
    arc.style.strokeDashoffset = String(C * (1 - ratio));
  }

  const startBtn = $('#pomodoroStart');
  const pauseBtn = $('#pomodoroPause');
  const resetBtn = $('#pomodoroReset');
  const skipBtn = $('#pomodoroSkip');
  if (startBtn) { startBtn.disabled = pomo.status === 'running'; startBtn.textContent = pomo.status === 'paused' ? 'Resume' : 'Start'; }
  if (pauseBtn) pauseBtn.disabled = pomo.status !== 'running';
  if (resetBtn) resetBtn.disabled = pomo.status === 'idle';
  if (skipBtn) skipBtn.disabled = pomo.status === 'idle';

  const sel = $('#pomodoroTask');
  if (sel) {
    sel.disabled = pomo.status === 'running';
    if (pomo.status === 'idle') pomoPopulateTasks(false);
  }

  setText('#pomodoroCycle', 'Cycle ' + (pomo.cycle || 0) + ' / 4');

  if (pomo.status === 'idle') document.title = pomoBaseTitle || 'Dashboard';
  else document.title = pomoFmt(remaining) + ' · ' + POMO_LABELS[pomo.mode];
}

function pomoLogSegment(startMs, endMs) {
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return null;
  const tasks = Array.isArray(state.tasks) ? state.tasks : [];
  const task = tasks.find(t => t && t.id === pomo.taskId) || null;
  const synthetic = {
    id: pomo.taskId || 'pomodoro',
    title: task && task.title ? task.title : 'Focus',
    startedAt: new Date(startMs).toISOString()
  };
  return logFocusSession(synthetic, new Date(endMs).toISOString());
}

function pomoStart() {
  if (!pomo) pomo = pomoLoadRun();
  if (pomo.status === 'running') return;
  const now = Date.now();
  if (pomo.status === 'idle') pomo.remaining = pomoMinutes(pomo.mode);
  pomo.segmentStart = now;
  pomo.endAt = now + pomo.remaining;
  pomo.status = 'running';
  pomo.day = todayLocal();
  pomoSaveRun(pomo);
  pomoEnsureAudio();
  pomoRender();
}

function pomoPause() {
  if (!pomo || pomo.status !== 'running') return;
  const now = Date.now();
  pomo.remaining = Math.max(0, pomo.endAt - now);
  if (pomo.mode === 'focus') pomoLogSegment(pomo.segmentStart, now);
  pomo.segmentStart = 0;
  pomo.endAt = 0;
  pomo.status = 'paused';
  pomoSaveRun(pomo);
  pomoRender();
}

function pomoReset() {
  if (!pomo) return;
  if (pomo.status === 'running' && pomo.mode === 'focus') pomoLogSegment(pomo.segmentStart, Date.now());
  pomo.status = 'idle';
  pomo.segmentStart = 0;
  pomo.endAt = 0;
  pomo.remaining = pomoMinutes(pomo.mode);
  pomoSaveRun(pomo);
  pomoRender();
}

function pomoSkip() {
  if (!pomo || pomo.status === 'idle') return;
  if (pomo.status === 'running' && pomo.mode === 'focus') pomoLogSegment(pomo.segmentStart, Date.now());
  const wasFocus = pomo.mode === 'focus';
  pomo.mode = wasFocus ? 'short' : 'focus';
  pomo.status = 'idle';
  pomo.segmentStart = 0;
  pomo.endAt = 0;
  pomo.remaining = pomoMinutes(pomo.mode);
  pomoSaveRun(pomo);
  pomoRender();
  pomoAnnounce('Skipped. ' + POMO_LABELS[pomo.mode] + ' ready to start.');
}

function pomoComplete() {
  if (!pomo || pomo.status !== 'running') return;
  const wasFocus = pomo.mode === 'focus';
  const endMs = pomo.endAt;
  if (wasFocus) {
    pomoLogSegment(pomo.segmentStart, endMs);
    pomo.day = todayLocal();
    pomo.cycle = (pomo.cycle || 0) + 1;
  }
  pomo.mode = wasFocus ? (pomo.cycle % 4 === 0 ? 'long' : 'short') : 'focus';
  pomo.status = 'idle';
  pomo.segmentStart = 0;
  pomo.endAt = 0;
  pomo.remaining = pomoMinutes(pomo.mode);
  pomoSaveRun(pomo);
  pomoRender();
  pomoAnnounce((wasFocus ? 'Focus complete. ' : 'Break complete. ') + POMO_LABELS[pomo.mode] + ' ready to start.');
  showToast(wasFocus ? 'Focus complete — time for a ' + (pomo.mode === 'long' ? 'long break' : 'short break') + '.' : 'Break over — time to focus.', 'success');
  pomoBeep();
}

function pomoCatchUp() {
  if (!pomo || pomo.status !== 'running') return;
  if (Date.now() < pomo.endAt) return;
  if (pomo.mode === 'focus') {
    pomoLogSegment(pomo.segmentStart, pomo.endAt);
    pomo.day = todayLocal();
    pomo.cycle = (pomo.cycle || 0) + 1;
  }
  pomo.mode = pomo.mode === 'focus' ? (pomo.cycle % 4 === 0 ? 'long' : 'short') : 'focus';
  pomo.status = 'idle';
  pomo.segmentStart = 0;
  pomo.endAt = 0;
  pomo.remaining = pomoMinutes(pomo.mode);
  pomoSaveRun(pomo);
  pomoRender();
  pomoAnnounce('Previous session had finished. ' + POMO_LABELS[pomo.mode] + ' ready to start.');
}

function pomoTick() {
  if (!pomo) pomo = pomoLoadRun();
  if (pomo.status === 'running' && Date.now() >= pomo.endAt) pomoComplete();
  else pomoRender();
}

function pomoAnnounce(msg) {
  const el = $('#pomodoroLive');
  if (el) el.textContent = msg;
}

function pomoEnsureAudio() {
  if (!pomoPrefs.sound) return null;
  try {
    if (!pomoAudio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      pomoAudio = new AC();
    }
    if (pomoAudio.state === 'suspended' && pomoAudio.resume) pomoAudio.resume();
    return pomoAudio;
  } catch (e) { return null; }
}

function pomoBeep() {
  if (!pomoPrefs.sound) return;
  const ac = pomoEnsureAudio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + 0.02;
    [880, 1180].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const t = t0 + i * 0.18;
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  } catch (e) { /* audio unavailable */ }
}

function pomoBindSettings() {
  const f = $('#pomodoroFocusMin');
  const s = $('#pomodoroShortMin');
  const l = $('#pomodoroLongMin');
  const snd = $('#pomodoroSound');
  if (!f || !s || !l || !snd) return;
  f.value = pomoPrefs.focus;
  s.value = pomoPrefs.short;
  l.value = pomoPrefs.long;
  snd.checked = pomoPrefs.sound === true;
  const apply = () => {
    const clamp = (value, fallback) => {
      const n = Math.round(Number(value));
      return Number.isFinite(n) ? Math.min(POMO_MAX_MIN, Math.max(POMO_MIN_MIN, n)) : fallback;
    };
    pomoPrefs.focus = clamp(f.value, pomoPrefs.focus);
    pomoPrefs.short = clamp(s.value, pomoPrefs.short);
    pomoPrefs.long = clamp(l.value, pomoPrefs.long);
    pomoPrefs.sound = snd.checked === true;
    pomoSavePrefs();
    if (!pomo || pomo.status === 'idle') {
      pomo.remaining = pomoMinutes(pomo.mode);
      pomoSaveRun(pomo);
      pomoRender();
    }
  };
  [f, s, l].forEach(el => el.addEventListener('change', apply));
  snd.addEventListener('change', apply);
}

function pomoBindCard() {
  const start = $('#pomodoroStart');
  const pause = $('#pomodoroPause');
  const reset = $('#pomodoroReset');
  const skip = $('#pomodoroSkip');
  if (start) start.addEventListener('click', pomoStart);
  if (pause) pause.addEventListener('click', pomoPause);
  if (reset) reset.addEventListener('click', pomoReset);
  if (skip) skip.addEventListener('click', pomoSkip);
  const sel = $('#pomodoroTask');
  if (sel) sel.addEventListener('change', () => {
    if (!pomo) return;
    pomo.taskId = sel.value || null;
    pomoSaveRun(pomo);
  });
  Array.prototype.forEach.call(document.querySelectorAll('#pomodoroCard [data-pomo-mode]'), b => {
    b.addEventListener('click', () => {
      if (!pomo || pomo.status === 'running') return;
      const mode = b.getAttribute('data-pomo-mode');
      if (POMO_MODES.indexOf(mode) < 0) return;
      pomo.mode = mode;
      pomo.status = 'idle';
      pomo.segmentStart = 0;
      pomo.endAt = 0;
      pomo.remaining = pomoMinutes(mode);
      pomoSaveRun(pomo);
      pomoRender();
    });
  });
}

function pomoInit() {
  pomoLoadPrefs();
  pomo = pomoLoadRun();
  pomoBaseTitle = document.title || 'Dashboard';
  pomoCatchUp();
  pomoBindCard();
  pomoBindSettings();
  pomoRender();
  setInterval(pomoTick, 250);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pomoTick(); });
}

// boot
bootApp()
  .then(() => pomoInit())
  .catch(e => { console.error('Boot failed:', e); showLogin(); pomoInit(); });


