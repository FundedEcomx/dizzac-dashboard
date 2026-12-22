function streakStats(days) {
  const set = new Set(Array.isArray(days) ? days.filter(d => isValidLocalDate(d)) : []);
  const today = todayLocal();
  const yesterday = addLocalDays(today, -1);
  const anchor = set.has(today) ? today : (set.has(yesterday) ? yesterday : null);
  let streak = 0;
  if (anchor) {
    let d = anchor;
    while (set.has(d)) {
      streak++;
      d = addLocalDays(d, -1);
    }
  }
  let best = 0;
  let run = 0;
  let prev = null;
  for (const ds of [...set].sort()) {
    if (prev === null) run = 1;
    else if (ds === addLocalDays(prev, 1)) run++;
    else run = 1;
    if (run > best) best = run;
    prev = ds;
  }
  return { streak, best };
}

function streakTierClass(streak) {
  if (streak <= 0) return 'streak-tier-0';
  if (streak < 7) return 'streak-tier-1';
  if (streak < 30) return 'streak-tier-7';
  if (streak < 100) return 'streak-tier-30';
  return 'streak-tier-100';
}

// ---------- 7B-5b-fix: compact streak button, 28-day history panel ----------
let streakPanelOpen = false;
let streakSelectedDay = '';

// ---------- 7B-5c: month calendar (replaces the rolling 28-day grid) ----------
const streakMonthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
let streakCal = { y: 0, m: 0 };
function streakDaysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
function streakMonthsAgo(y, m) { const t = new Date(); return t.getFullYear() * 12 + t.getMonth() - (y * 12 + m); }
function streakRenderWeekdays() {
  const host = $('#streakWeekdays');
  if (!host) return;
  host.textContent = '';
  const short = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const full = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  short.forEach(function (name, i) {
    const el = document.createElement('span');
    el.className = 'streak-cal-weekday';
    el.setAttribute('role', 'columnheader');
    el.setAttribute('aria-label', full[i]);
    el.title = full[i];
    el.textContent = name;
    host.appendChild(el);
  });
}
function streakNavigateMonth(delta) {
  const visibleAgo = streakMonthsAgo(streakCal.y, streakCal.m);
  if (delta < 0 && visibleAgo > 24) return false;
  let Y = streakCal.y, M = streakCal.m + delta;
  if (M < 0) { M = 11; Y -= 1; } else if (M > 11) { M = 0; Y += 1; }
  if (streakMonthsAgo(Y, M) < 0) return false; // never into the future
  streakCal.y = Y; streakCal.m = M;
  streakSelectedDay = '';
  renderStreakPanel();
  return true;
}

function streakSummary(days) {
  const list = Array.isArray(days) ? days.filter(d => isValidLocalDate(d)) : [];
  const stats = streakStats(list);
  return { streak: stats.streak, best: stats.best, total: new Set(list).size };
}

function tasksDoneOnDay(day) {
  return (Array.isArray(state.tasks) ? state.tasks : []).filter(t => t && t.done === true && toLocalDateString(t.doneAt) === day);
}

function focusSessionsForDay(day) {
  let n = 0;
  if (Array.isArray(state.focusLog)) {
    for (const e of state.focusLog) {
      if (e && isIsoString(e.start) && toLocalDateString(e.start) === day) n++;
    }
  }
  if (Array.isArray(state.tasks)) {
    for (const t of state.tasks) {
      if (t && t.doing === true && isIsoString(t.startedAt) && toLocalDateString(t.startedAt) === day) n++;
    }
  }
  return n;
}

function incomeCreatedOnDay(day) {
  return (Array.isArray(state.income) ? state.income : []).filter(e => e && isIsoString(e.createdAt) && toLocalDateString(e.createdAt) === day);
}

function formatDayLabel(day) {
  const d = parseLocalDateOnly(day);
  if (!d) return day;
  const label = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  return d.getFullYear() === new Date().getFullYear() ? label : label + ', ' + d.getFullYear();
}

function renderStreakDayDetail(day) {
  const host = $('#streakDayDetail');
  if (!host) return;
  host.textContent = '';
  const tasks = tasksDoneOnDay(day);
  const sessions = focusSessionsForDay(day);
  const seconds = focusSecondsForDay(day, focusIntervals(new Date()));
  const income = incomeCreatedOnDay(day);
  const active = (Array.isArray(state.activity.days) ? state.activity.days : []).includes(day);
  const hidden = getHideMoney();
  const section = (title) => {
    const wrap = document.createElement('div');
    wrap.className = 'streak-detail-section';
    const head = document.createElement('div');
    head.className = 'streak-detail-head';
    head.textContent = title;
    wrap.appendChild(head);
    host.appendChild(wrap);
    return wrap;
  };
  const activeSection = section('Active');
  const activeValue = document.createElement('div');
  activeValue.className = 'streak-detail-value';
  activeValue.textContent = active ? 'yes' : 'no';
  activeSection.appendChild(activeValue);

  if (!tasks.length && !sessions && !income.length) {
    const empty = document.createElement('div');
    empty.className = 'streak-empty';
    empty.textContent = 'Nothing recorded this day';
    host.appendChild(empty);
    return;
  }

  const tasksSection = section('Tasks done');
  if (tasks.length) {
    const list = document.createElement('ul');
    list.className = 'streak-detail-list';
    tasks.slice(0, 10).forEach(t => {
      const li = document.createElement('li');
      li.textContent = t.title || '(untitled)';
      list.appendChild(li);
    });
    if (tasks.length > 10) {
      const more = document.createElement('div');
      more.className = 'streak-detail-more';
      more.textContent = '+' + (tasks.length - 10) + ' more';
      list.appendChild(more);
    }
    tasksSection.appendChild(list);
  } else {
    const none = document.createElement('div');
    none.className = 'streak-empty';
    none.textContent = 'No tasks done';
    tasksSection.appendChild(none);
  }

  const focusSection = section('Focus time');
  const focusValue = document.createElement('div');
  focusValue.className = 'streak-detail-value';
  focusValue.textContent = formatDurationLong(seconds) + ' · ' + sessions + (sessions === 1 ? ' session' : ' sessions');
  focusSection.appendChild(focusValue);
  if (!sessions) {
    const none = document.createElement('div');
    none.className = 'streak-empty';
    none.textContent = 'No focus sessions';
    focusSection.appendChild(none);
  }

  const incomeSection = section('Income');
  if (income.length) {
    income.forEach(e => {
      const row = document.createElement('div');
      row.className = 'streak-detail-income';
      const source = document.createElement('span');
      source.className = 'streak-detail-income-source';
      source.textContent = e.source || 'Income';
      const amount = document.createElement('span');
      amount.className = 'streak-detail-income-amount';
      amount.textContent = hidden ? '••••' : incomeCurrency(e.amount);
      row.append(source, amount);
      incomeSection.appendChild(row);
    });
  } else {
    const none = document.createElement('div');
    none.className = 'streak-empty';
    none.textContent = 'No income entries';
    incomeSection.appendChild(none);
  }
}

function renderStreakPanel() {
  const host = $('#streakHistory');
  if (!host || host.hidden) return;
  const days = Array.isArray(state.activity.days) ? state.activity.days : [];
  const summary = streakSummary(days);
  setText('#streakSummary', 'Current ' + summary.streak + ' · Best ' + summary.best + ' · Active days ' + summary.total);
  const grid = $('#streakDays');
  if (!grid) return;
  const today = todayLocal();
  const y = streakCal.y, m = streakCal.m;
  const first = new Date(y, m, 1);
  const offset = (first.getDay() + 6) % 7;
  const totalDays = streakDaysInMonth(y, m);
  const monthsAgo = streakMonthsAgo(y, m);
  const prevBtn = $('#streakPrevMonth');
  const nextBtn = $('#streakNextMonth');
  if (prevBtn) prevBtn.disabled = monthsAgo > 24;
  if (nextBtn) nextBtn.disabled = monthsAgo === 0;
  setText('#streakMonthYear', streakMonthNames[m] + ' ' + y);
  grid.setAttribute('aria-label', streakMonthNames[m] + ' ' + y);
  grid.textContent = '';
  const daySet = new Set(days.filter(d => isValidLocalDate(d)));
  let cell = 0;
  const weeks = Math.ceil((offset + totalDays) / 7);
  for (let w = 0; w < weeks; w++) {
    for (let col = 0; col < 7; col++) {
      cell += 1;
      const n = cell - offset;
      if (n < 1 || n > totalDays) {
        const blank = document.createElement('div');
        blank.className = 'streak-cal-blank';
        grid.appendChild(blank);
        continue;
      }
      const day = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(n).padStart(2, '0');
      const active = daySet.has(day);
      const taskCount = tasksDoneOnDay(day).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'streak-cal-day' + (active ? ' is-active' : '') + (day === today ? ' is-today' : '');
      if (day > today) btn.disabled = true;
      btn.dataset.day = day;
      btn.tabIndex = day === streakSelectedDay ? 0 : -1;
      btn.setAttribute('aria-pressed', day === streakSelectedDay ? 'true' : 'false');
      btn.setAttribute('aria-label', formatDayLabel(day) + ', ' + (active ? 'active' : 'inactive') + ', ' + taskCount + (taskCount === 1 ? ' task done' : ' tasks done') + (day === today ? ', today' : ''));
      const num = document.createElement('span');
      num.className = 'streak-cal-day-num';
      num.textContent = String(n);
      const mark = document.createElement('span');
      mark.className = 'streak-cal-day-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = active ? '\u2713' : '\u00b7';
      btn.append(num, mark);
      btn.addEventListener('click', function () { selectStreakDay(day, true); });
      grid.appendChild(btn);
    }
  }
  if (isValidLocalDate(streakSelectedDay) && streakSelectedDay.slice(0, 7) === y + '-' + String(m + 1).padStart(2, '0')) {
    renderStreakDayDetail(streakSelectedDay);
  } else {
    streakSelectedDay = '';
    setText('#streakDayDetail', 'Select a day');
  }
}

function selectStreakDay(day, focus) {
  if (!isValidLocalDate(day)) return;
  streakSelectedDay = day;
  const grid = $('#streakDays');
  if (grid) {
    Array.from(grid.querySelectorAll('.streak-cal-day')).forEach(btn => {
      const selected = btn.dataset.day === day;
      btn.tabIndex = selected ? 0 : -1;
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }
  renderStreakDayDetail(day);
  if (focus && grid) {
    const btn = Array.from(grid.querySelectorAll('.streak-cal-day')).find(b => b.dataset.day === day);
    if (btn) btn.focus();
  }
}

function positionStreakPopover() {
  const host = $('#streakHistory');
  const btn = $('#streakBtn');
  if (!host || !btn || host.hidden) return;
  const r = btn.getBoundingClientRect();
  const narrow = window.innerWidth <= 560;
  const w = Math.min(270, window.innerWidth - 24);
  const half = w / 2;
  const rawCx = narrow ? window.innerWidth / 2 : r.left + r.width / 2;
  const cx = Math.min(Math.max(rawCx, half + 8), window.innerWidth - half - 8);
  host.style.width = w + 'px';
  host.style.left = cx + 'px';
  host.style.maxHeight = '';
  host.style.overflowY = '';
  const h = host.offsetHeight;
  const gap = 6;
  const belowTop = r.bottom + gap;
  const aboveTop = r.top - gap - h;
  const belowCap = window.innerHeight - 8 - belowTop;
  const aboveCap = r.top - 8;
  let top, cap;
  if (belowTop >= 0 && belowCap >= h) { top = belowTop; cap = h; }
  else if (aboveTop >= 0 && aboveCap >= h) { top = aboveTop; cap = h; }
  else if (belowTop >= 0 && aboveTop >= 0) {
    if (belowCap >= aboveCap) { top = belowTop; cap = Math.max(220, belowCap); }
    else { top = aboveTop; cap = Math.max(220, aboveCap); }
  }
  else if (belowTop >= 0) { top = belowTop; cap = Math.max(220, belowCap); }
  else { top = Math.max(8, aboveTop); cap = Math.max(220, aboveCap); }
  host.style.maxHeight = cap < h ? cap + 'px' : '';
  host.style.overflowY = cap < h ? 'auto' : '';
  host.style.scrollbarGutter = cap < h ? 'stable both-edges' : 'none';
  host.style.top = top + 'px';
}

function openStreakPanel() {
  const host = $('#streakHistory');
  const btn = $('#streakBtn');
  if (!host || !btn) return;
  const days = Array.isArray(state.activity.days) ? state.activity.days : [];
  const stats = streakStats(days);
  streakPanelOpen = true;
  streakSelectedDay = todayLocal();
  const td = todayLocal().split('-').map(Number);
  streakCal = { y: td[0], m: td[1] - 1 };
  streakRenderWeekdays();
  host.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  btn.setAttribute('aria-label', stats.streak + ' day streak, hide history');
  renderStreakPanel();
  const grid = $('#streakDays');
  if (grid) {
    const selected = Array.from(grid.querySelectorAll('.streak-cal-day')).find(b => b.dataset.day === streakSelectedDay);
    if (selected) selected.focus();
  }
  positionStreakPopover();
}

function closeStreakPanel(returnFocus) {
  const host = $('#streakHistory');
  const btn = $('#streakBtn');
  if (!host || !btn) return;
  streakPanelOpen = false;
  host.hidden = true;
  btn.setAttribute('aria-expanded', 'false');
  const days = Array.isArray(state.activity.days) ? state.activity.days : [];
  const stats = streakStats(days);
  btn.setAttribute('aria-label', stats.streak + ' day streak, show history');
  if (returnFocus) btn.focus();
}

