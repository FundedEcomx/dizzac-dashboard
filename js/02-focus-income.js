function currentMonthLocal(date = new Date()) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
}

function weekStartLocal(dateStr) {
  if (!isValidLocalDate(dateStr)) return '';
  const d = new Date(dateStr + 'T00:00:00');
  const diff = d.getDay() === 0 ? -6 : 1 - d.getDay();
  d.setDate(d.getDate() + diff);
  return toLocalDateString(d);
}

function newFocusLogId() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return 'fl_' + crypto.randomUUID();
  } catch (e) { /* fall through */ }
  return 'fl_' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function focusEntryFromTask(task, endOverride) {
  if (!task || typeof task !== 'object') return null;
  if (typeof task.id !== 'string' || !task.id) return null;
  if (typeof task.startedAt !== 'string' || !isIsoString(task.startedAt)) return null;
  const startMs = new Date(task.startedAt).getTime();
  const capMs = startMs + 4 * 60 * 60 * 1000;
  const requested = endOverride ? new Date(endOverride).getTime() : Date.now();
  if (!Number.isFinite(requested)) return null;
  const endMs = Math.min(requested, capMs);
  if (!Number.isFinite(endMs) || endMs <= startMs) return null;
  if (endMs - startMs < 60000) return null;
  const title = typeof task.title === 'string' ? task.title.trim().slice(0, 100) : '';
  if (!title) return null;
  return {
    id: newFocusLogId(),
    taskId: task.id,
    title,
    start: new Date(startMs).toISOString(),
    end: new Date(endMs).toISOString()
  };
}

function logFocusSession(task, endOverride) {
  const entry = focusEntryFromTask(task, endOverride);
  if (!entry) return null;
  if (!Array.isArray(state.focusLog)) state.focusLog = [];
  state.focusLog.push(entry);
  if (state.focusLog.length > 500) state.focusLog.splice(0, state.focusLog.length - 500);
  saveState();
  return entry;
}

function focusIntervals(now = new Date()) {
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  if (!Number.isFinite(nowMs)) return [];
  const out = [];
  if (Array.isArray(state.focusLog)) {
    for (const e of state.focusLog) {
      if (!e || typeof e !== 'object') continue;
      const start = new Date(e.start);
      const end = new Date(e.end);
      if (isNaN(start.getTime()) || isNaN(end.getTime())) continue;
      const startMs = start.getTime();
      const endMs = Math.min(end.getTime(), startMs + 4 * 60 * 60 * 1000);
      if (endMs <= startMs) continue;
      if (endMs - startMs < 60000) continue;
      out.push({ start: new Date(startMs), end: new Date(endMs) });
    }
  }
  if (Array.isArray(state.tasks)) {
    for (const t of state.tasks) {
      if (!t || t.doing !== true || typeof t.startedAt !== 'string' || !isIsoString(t.startedAt)) continue;
      const startMs = new Date(t.startedAt).getTime();
      const endMs = Math.min(nowMs, startMs + 4 * 60 * 60 * 1000);
      if (endMs <= startMs) continue;
      out.push({ start: new Date(startMs), end: new Date(endMs) });
    }
  }
  return out;
}

function unionIntervals(intervals) {
  if (!Array.isArray(intervals)) return [];
  const cleaned = intervals.map(iv => {
    if (!iv) return null;
    const s = iv.start instanceof Date ? iv.start : new Date(iv.start);
    const e = iv.end instanceof Date ? iv.end : new Date(iv.end);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e.getTime() <= s.getTime()) return null;
    return { start: new Date(s.getTime()), end: new Date(e.getTime()) };
  }).filter(Boolean)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const out = [];
  for (const iv of cleaned) {
    if (!out.length) { out.push(iv); continue; }
    const last = out[out.length - 1];
    if (iv.start.getTime() <= last.end.getTime()) {
      if (iv.end.getTime() > last.end.getTime()) last.end = iv.end;
    } else {
      out.push(iv);
    }
  }
  return out;
}

function focusSecondsForDay(day, intervals) {
  if (!isValidLocalDate(day) || !Array.isArray(intervals)) return 0;
  const start = new Date(day + 'T00:00:00').getTime();
  const end = new Date(addLocalDays(day, 1) + 'T00:00:00').getTime();
  const selected = intervals.filter(iv => iv.start.getTime() >= start && iv.start.getTime() < end);
  return unionIntervals(selected).reduce((sum, iv) => sum + (iv.end.getTime() - iv.start.getTime()) / 1000, 0);
}

function focusSecondsForWeek(weekStart, today, intervals) {
  if (!isValidLocalDate(weekStart) || !isValidLocalDate(today) || !Array.isArray(intervals)) return 0;
  const start = new Date(weekStart + 'T00:00:00').getTime();
  const end = new Date(addLocalDays(today, 1) + 'T00:00:00').getTime();
  const selected = intervals.filter(iv => iv.start.getTime() >= start && iv.start.getTime() < end);
  return unionIntervals(selected).reduce((sum, iv) => sum + (iv.end.getTime() - iv.start.getTime()) / 1000, 0);
}

function formatDurationShort(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return m === 0 ? h + 'h' : h + 'h ' + m + 'm';
  return m + 'm';
}

function formatDurationLong(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h + 'h ' + m + 'm';
}

function incomeCurrency(amount) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(Number(amount) || 0);
}

function normalizeProjectStatus(p) {
  return p && typeof p === 'object' && typeof p.status === 'string' ? p.status.trim().toLowerCase() : '';
}

function isActiveProject(p) {
  const s = normalizeProjectStatus(p);
  return s.includes('active') || s.includes('on go') || s.includes('ongoing');
}

function isParkedProject(p) {
  const s = normalizeProjectStatus(p);
  return !isActiveProject(p) && s.includes('park');
}

function countActiveProjects(projects) {
  if (!Array.isArray(projects)) return { active: 0, parked: 0 };
  let active = 0;
  let parked = 0;
  for (const p of projects) {
    if (isActiveProject(p)) active++;
    else if (isParkedProject(p)) parked++;
  }
  return { active, parked };
}

function parseLocalDateOnly(value) {
  if (!isValidLocalDate(value)) return null;
  const p = value.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}

