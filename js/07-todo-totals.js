// ---------- 7B-5a living to-do card ----------
let todoLaterExpanded = false;
let todoEditingId = null;
let todoEditCancelled = false;
let todoUndoTimer = null;

function todoEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}
function todoCompareItem(a, b) { return taskCompare(a.task, b.task); }

function collectTodoItems() {
  const today = todayLocal();
  const items = [];
  (Array.isArray(state.tasks) ? state.tasks : []).forEach(t => {
    if (t.done === true) return;
    items.push({ source: 'task', id: t.id, title: t.title, due: t.due || '', priority: t.priority || 'normal', createdAt: t.createdAt || '', task: t });
  });
  const questMap = new Map();
  (state.quests.main || []).concat(state.quests.ongoing || []).forEach(q => { if (q && !questMap.has(q.id)) questMap.set(q.id, q); });
  questMap.forEach(q => {
    if (isQuestComplete(q)) return;
    if (!q.deadline || q.deadline === 'ongoing' || !isValidLocalDate(q.deadline)) return;
    if (q.deadline > addLocalDays(today, 7)) return;
    const task = { id: q.id, title: q.title, due: q.deadline, priority: q.priority || 'normal', done: false, doing: false, createdAt: q.createdAt || '' };
    items.push({ source: 'goal', id: q.id, title: q.title, due: q.deadline, priority: task.priority, createdAt: task.createdAt, task });
  });
  (state.opportunities || []).forEach(o => {
    if (!o || o.type !== 'expiring' || !o.expiresAt) return;
    const exp = new Date(o.expiresAt);
    if (isNaN(exp.getTime()) || exp.getTime() <= Date.now()) return;
    const due = toLocalDateString(exp);
    if (!due || due > addLocalDays(today, 7)) return;
    const priority = o.priority === 'high' || o.priority === 'urgent' ? 'high' : 'normal';
    const task = { id: o.id, title: o.title, due, priority, done: false, doing: false, createdAt: o.createdAt || '' };
    items.push({ source: 'opp', id: o.id, title: o.title, due, priority, createdAt: task.createdAt, task });
  });
  return items;
}

function buildTodoRow(t) {
  const row = todoEl('div', 'todo-row');
  const check = todoEl('button', 'todo-check');
  check.type = 'button';
  check.setAttribute('role', 'checkbox');
  check.setAttribute('aria-checked', 'false');
  check.setAttribute('aria-label', 'Mark done: ' + t.title);
  check.dataset.action = 'toggle-done';
  check.dataset.id = t.id;
  check.appendChild(todoEl('span', 'todo-box', ''));
  const main = todoEl('div', 'todo-row-main');
  main.appendChild(todoEl('div', 'todo-title', t.title));
  const meta = todoEl('div', 'todo-meta');
  meta.appendChild(todoEl('span', 'todo-due' + (isTaskOverdue(t.task) ? ' overdue' : ''), taskDueLabel(t.task)));
  const dot = todoEl('span', 'todo-dot ' + t.priority, '');
  dot.setAttribute('aria-hidden', 'true');
  meta.appendChild(dot);
  meta.appendChild(todoEl('span', 'todo-priority', t.priority));
  main.appendChild(meta);
  const actions = todoEl('div', 'todo-actions');
  const start = todoEl('button', 'todo-start' + (t.task.doing ? ' is-doing' : ''), t.task.doing ? 'Doing' : 'Start');
  start.type = 'button';
  start.setAttribute('aria-pressed', t.task.doing ? 'true' : 'false');
  start.setAttribute('aria-label', (t.task.doing ? 'Stop task: ' : 'Start task: ') + t.title);
  start.dataset.action = 'toggle-doing';
  start.dataset.id = t.id;
  const edit = todoEl('button', 'todo-icon-btn', 'Edit');
  edit.type = 'button';
  edit.setAttribute('aria-label', 'Edit task: ' + t.title);
  edit.dataset.action = 'edit';
  edit.dataset.id = t.id;
  const del = todoEl('button', 'todo-icon-btn danger', '✕');
  del.type = 'button';
  del.setAttribute('aria-label', 'Delete task: ' + t.title);
  del.dataset.action = 'delete';
  del.dataset.id = t.id;
  actions.append(start, edit, del);
  row.append(check, main, actions);
  return row;
}

function buildTodoSourceRow(t) {
  const row = todoEl('button', 'todo-row todo-source-row');
  row.type = 'button';
  row.dataset.action = t.source === 'goal' ? 'open-goal' : 'open-opp';
  row.dataset.id = t.id;
  row.appendChild(todoEl('span', 'todo-source', t.source === 'goal' ? 'Goal' : 'Offer'));
  const main = todoEl('span', 'todo-row-main');
  main.appendChild(todoEl('span', 'todo-title', t.title));
  const meta = todoEl('span', 'todo-meta');
  meta.appendChild(todoEl('span', 'todo-due' + (isTaskOverdue(t.task) ? ' overdue' : ''), taskDueLabel(t.task)));
  const dot = todoEl('span', 'todo-dot ' + t.priority, '');
  dot.setAttribute('aria-hidden', 'true');
  meta.appendChild(dot);
  meta.appendChild(todoEl('span', 'todo-priority', t.priority));
  main.appendChild(meta);
  row.appendChild(main);
  return row;
}

function buildDoneRow(t) {
  const row = todoEl('div', 'todo-row todo-done-row');
  const mark = todoEl('span', 'todo-check done', '✓');
  mark.setAttribute('aria-hidden', 'true');
  const main = todoEl('div', 'todo-row-main');
  main.appendChild(todoEl('div', 'todo-title', t.title));
  const meta = todoEl('div', 'todo-meta');
  meta.appendChild(todoEl('span', 'todo-due', 'Done today'));
  const dot = todoEl('span', 'todo-dot ' + t.priority, '');
  dot.setAttribute('aria-hidden', 'true');
  meta.appendChild(dot);
  meta.appendChild(todoEl('span', 'todo-priority', t.priority));
  main.appendChild(meta);
  const actions = todoEl('div', 'todo-actions');
  const undo = todoEl('button', 'todo-icon-btn', 'Undo');
  undo.type = 'button';
  undo.setAttribute('aria-label', 'Untick task: ' + t.title);
  undo.dataset.action = 'undo-done';
  undo.dataset.id = t.id;
  actions.appendChild(undo);
  row.append(mark, main, actions);
  return row;
}

function buildEditRow(t, index, prefix) {
  const row = todoEl('div', 'todo-row todo-editing');
  row.dataset.editId = t.id;
  const title = todoEl('input', 'todo-edit-input');
  title.type = 'text';
  title.value = t.title;
  title.setAttribute('aria-label', 'Task title');
  title.dataset.field = 'title';
  title.id = 'todoEditTitle-' + prefix + '-' + index;
  const due = todoEl('input', 'todo-edit-input');
  due.type = 'date';
  due.value = t.due || '';
  due.setAttribute('aria-label', 'Due date');
  due.dataset.field = 'due';
  due.id = 'todoEditDue-' + prefix + '-' + index;
  const prio = todoEl('select', 'todo-edit-select');
  prio.setAttribute('aria-label', 'Priority');
  prio.dataset.field = 'priority';
  prio.id = 'todoEditPriority-' + prefix + '-' + index;
  [['high', 'High'], ['normal', 'Normal'], ['low', 'Low']].forEach(pair => {
    const o = document.createElement('option');
    o.value = pair[0];
    o.textContent = pair[1];
    prio.appendChild(o);
  });
  prio.value = t.priority;
  const save = todoEl('button', 'todo-btn', 'Save');
  save.type = 'button';
  save.dataset.action = 'save-edit';
  save.dataset.id = t.id;
  const cancel = todoEl('button', 'todo-btn', 'Cancel');
  cancel.type = 'button';
  cancel.dataset.action = 'cancel-edit';
  cancel.dataset.id = t.id;
  row.append(title, due, prio, save, cancel);
  return row;
}

function buildTaskRow(t, index, prefix) {
  if (todoEditingId === t.id && t.source === 'task') return buildEditRow(t, index, prefix);
  if (t.source === 'task') return buildTodoRow(t);
  return buildTodoSourceRow(t);
}

function buildGroup(title, count, items, rowBuilder, emptyText, prefix) {
  const group = todoEl('section', 'todo-group');
  const h = todoEl('h3', 'todo-group-title', '');
  h.appendChild(document.createTextNode(title + ' '));
  const c = todoEl('span', 'todo-count', String(count));
  c.setAttribute('aria-live', 'polite');
  h.appendChild(c);
  group.appendChild(h);
  if (!items.length && emptyText) {
    group.appendChild(todoEl('div', 'todo-empty', emptyText));
    return { group, list: null };
  }
  const list = todoEl('div', 'todo-list');
  items.forEach((t, i) => list.appendChild(rowBuilder(t, i, prefix)));
  group.appendChild(list);
  return { group, list };
}

function renderHomeTodo() {
  const list = $('#homeTodoList');
  if (!list) return;
  const today = todayLocal();
  const items = collectTodoItems();
  const now = items.filter(t => t.source === 'task' ? (isTaskOverdue(t.task) || isTaskDueToday(t.task) || t.task.doing === true) : t.due <= today);
  const next = items.filter(t => !now.includes(t) && (t.source === 'task' ? (isTaskDueWithin(t.task, 7) || (!t.task.due && t.task.priority === 'high')) : (t.due > today && t.due <= addLocalDays(today, 7))));
  const later = items.filter(t => !now.includes(t) && !next.includes(t));
  now.sort(todoCompareItem);
  next.sort(todoCompareItem);
  later.sort(todoCompareItem);
  const doneToday = (Array.isArray(state.tasks) ? state.tasks : []).filter(t => t.done === true && toLocalDateString(t.doneAt) === today).sort(taskSortDone);
  list.textContent = '';
  const frag = document.createDocumentFragment();
  if (!items.length && !doneToday.length) {
    const empty = todoEl('div', 'feed-empty', 'Nothing to do right now');
    empty.appendChild(todoEl('div', 'hint', 'Use the quick add above to add a task.'));
    frag.appendChild(empty);
  } else {
    const nowGroup = buildGroup('Now', now.length, now, buildTaskRow, 'Nothing urgent', 'now');
    frag.appendChild(nowGroup.group);
    if (next.length) {
      const ng = buildGroup('Next', next.length, next, buildTaskRow, '', 'next');
      frag.appendChild(ng.group);
    }
    if (later.length) {
      const shown = todoLaterExpanded ? later : later.slice(0, 5);
      const lg = buildGroup('Later', later.length, shown, buildTaskRow, '', 'later');
      if (later.length > 5) {
        const toggle = todoEl('button', 'todo-showall', todoLaterExpanded ? 'Show less' : 'Show all');
        toggle.type = 'button';
        toggle.dataset.action = 'show-later';
        toggle.setAttribute('aria-expanded', todoLaterExpanded ? 'true' : 'false');
        toggle.setAttribute('aria-controls', 'homeTodoLaterList');
        lg.list.id = 'homeTodoLaterList';
        lg.group.appendChild(toggle);
      }
      frag.appendChild(lg.group);
    }
    if (doneToday.length) {
      const det = document.createElement('details');
      det.className = 'todo-done';
      const sum = document.createElement('summary');
      sum.appendChild(document.createTextNode('Done today '));
      const c = todoEl('span', 'todo-count', String(doneToday.length));
      c.setAttribute('aria-live', 'polite');
      sum.appendChild(c);
      det.appendChild(sum);
      const dlist = todoEl('div', 'todo-list');
      doneToday.forEach(t => dlist.appendChild(buildDoneRow(t)));
      det.appendChild(dlist);
      frag.appendChild(det);
    }
  }
  list.appendChild(frag);
  updateBadges();
}

function commitTaskView() {
  saveState();
  renderHomeTodo();
  renderToday();
  renderTotals();
  updateBadges();
}

function setTaskDone(id, done) {
  const t = (Array.isArray(state.tasks) ? state.tasks : []).find(x => x.id === id);
  if (!t) return;
  const wasDone = t.done;
  if (done === true && t.doing) logFocusSession(t);
  t.done = done === true;
  t.doneAt = t.done ? new Date().toISOString() : '';
  if (t.done) t.doing = false;
  if (t.done && !wasDone) addActivityLog('todo', 'To-do ticked: ' + t.title, 'Done: ' + t.title);
  commitTaskView();
}

function toggleTaskDoing(id) {
  const t = (Array.isArray(state.tasks) ? state.tasks : []).find(x => x.id === id);
  if (!t || t.done) return;
  if (t.doing) logFocusSession(t);
  t.doing = !t.doing;
  if (t.doing) t.startedAt = new Date().toISOString();
  commitTaskView();
}

function startTaskEdit(id) {
  todoEditingId = id;
  todoEditCancelled = false;
  renderHomeTodo();
  const editor = document.querySelector('.todo-editing');
  if (editor) {
    const first = editor.querySelector('input, select, button');
    if (first) first.focus();
  }
}

function saveTaskEdit(id) {
  if (todoEditCancelled) return;
  const editor = document.querySelector('.todo-editing');
  if (!editor) { todoEditingId = null; return; }
  const titleEl = editor.querySelector('[data-field="title"]');
  const dueEl = editor.querySelector('[data-field="due"]');
  const prioEl = editor.querySelector('[data-field="priority"]');
  const title = titleEl ? titleEl.value.trim().slice(0, 200) : '';
  if (!title) { showToast('Title cannot be empty.', 'error'); if (titleEl) titleEl.focus(); return; }
  const t = (Array.isArray(state.tasks) ? state.tasks : []).find(x => x.id === id);
  if (!t) { todoEditingId = null; renderHomeTodo(); return; }
  t.title = title;
  t.due = dueEl && isValidLocalDate(dueEl.value) ? dueEl.value : '';
  t.priority = prioEl && ['high', 'normal', 'low'].includes(prioEl.value) ? prioEl.value : 'normal';
  todoEditingId = null;
  todoEditCancelled = false;
  commitTaskView();
}

function cancelTaskEdit() {
  todoEditingId = null;
  todoEditCancelled = true;
  renderHomeTodo();
}

function deleteTask(id) {
  const tasks = Array.isArray(state.tasks) ? state.tasks : [];
  const idx = tasks.findIndex(t => t.id === id);
  if (idx < 0) return;
  const task = tasks[idx];
  if (task.doing) logFocusSession(task);
  tasks.splice(idx, 1);
  commitTaskView();
  showTaskUndoToast('Task deleted', () => {
    const arr = Array.isArray(state.tasks) ? state.tasks : [];
    arr.splice(Math.min(idx, arr.length), 0, task);
    commitTaskView();
  });
}

function undoDoneTask(id) {
  const t = (Array.isArray(state.tasks) ? state.tasks : []).find(x => x.id === id);
  if (!t || !t.done) return;
  t.done = false;
  t.doneAt = '';
  commitTaskView();
}

function showTaskUndoToast(message, undoFn) {
  const c = $('#toastContainer');
  if (!c) return;
  c.textContent = '';
  const t = todoEl('div', 'toast toast-status');
  t.setAttribute('role', 'status');
  t.setAttribute('aria-live', 'polite');
  const span = todoEl('span', '', message);
  const btn = todoEl('button', 'todo-toast-undo', 'Undo');
  btn.type = 'button';
  btn.addEventListener('click', () => {
    clearTimeout(todoUndoTimer);
    t.remove();
    try { undoFn(); } catch (e) { showToast('Undo failed: ' + e.message, 'error'); }
  });
  t.append(span, btn);
  c.appendChild(t);
  clearTimeout(todoUndoTimer);
  todoUndoTimer = setTimeout(() => t.remove(), 8000);
}

function newIncomeId() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return 'inc_' + crypto.randomUUID();
  } catch (e) { /* fall through */ }
  return 'inc_' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

let hideMoneySession = null;
function getHideMoney() {
  if (hideMoneySession !== null) return hideMoneySession;
  try { return localStorage.getItem('dz_hide_money') === '1'; }
  catch (e) { return false; }
}

function setHideMoney(value) {
  hideMoneySession = !!value;
  try { localStorage.setItem('dz_hide_money', hideMoneySession ? '1' : '0'); }
  catch (e) { /* the session toggle still works */ }
}

function setText(sel, text) {
  const el = typeof sel === 'string' ? $(sel) : sel;
  if (el) el.textContent = String(text);
}

function setBoxAria(sel, label) {
  const el = typeof sel === 'string' ? $(sel) : sel;
  if (el) el.setAttribute('aria-label', label);
}

function renderIncomeHistoryList(month, hidden) {
  const host = $('#incomeHistory');
  if (!host) return;
  host.textContent = '';
  const entries = (Array.isArray(state.income) ? state.income : []).filter(e => e && e.month === month);
  if (!entries.length) {
    const empty = document.createElement('div');
    empty.className = 'hint';
    empty.textContent = 'No entries this month';
    host.appendChild(empty);
    return;
  }
  entries.forEach(entry => {
    const row = document.createElement('div');
    row.className = 'income-history-row';
    const main = document.createElement('div');
    main.className = 'ih-main';
    const amount = document.createElement('div');
    amount.className = 'ih-amount';
    amount.textContent = hidden ? '••••' : incomeCurrency(entry.amount);
    const meta = document.createElement('div');
    meta.className = 'ih-meta';
    const bits = [];
    if (entry.source) bits.push(entry.source);
    if (entry.note) bits.push(entry.note);
    const date = entry.createdAt ? new Date(entry.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
    if (date) bits.push(date);
    meta.textContent = bits.join(' · ');
    main.append(amount, meta);
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'small';
    del.textContent = 'Delete';
    del.setAttribute('aria-label', 'Delete income entry' + (entry.source ? ': ' + entry.source : '') + (date ? ' on ' + date : ''));
    del.addEventListener('click', () => deleteIncomeEntry(entry.id));
    row.append(main, del);
    host.appendChild(row);
  });
}

function deleteIncomeEntry(id) {
  const arr = Array.isArray(state.income) ? state.income : [];
  const idx = arr.findIndex(e => e && e.id === id);
  if (idx < 0) return;
  const entry = arr[idx];
  arr.splice(idx, 1);
  saveState();
  renderTotals();
  showTaskUndoToast('Income entry deleted', () => {
    const arr2 = Array.isArray(state.income) ? state.income : [];
    arr2.splice(Math.min(idx, arr2.length), 0, entry);
    saveState();
    renderTotals();
  });
}

function renderTotals() {
  const root = $('#homeTotals');
  if (!root) return;
  const today = todayLocal();
  const weekStart = weekStartLocal(today);
  const tasks = Array.isArray(state.tasks) ? state.tasks : [];
  const doneToday = tasks.filter(t => t && t.done === true && toLocalDateString(t.doneAt) === today);
  const doneThisWeek = tasks.filter(t => t && t.done === true && toLocalDateString(t.doneAt) >= weekStart && toLocalDateString(t.doneAt) <= today);
  setText('#totalTasksValue', String(doneToday.length));
  setText('#totalTasksSub', 'this week: ' + doneThisWeek.length);
  setBoxAria('#totalTasksBox', 'Tasks done: ' + doneToday.length + ' today, this week ' + doneThisWeek.length);

  const projects = countActiveProjects(Array.isArray(state.projects) ? state.projects : []);
  setText('#totalProjectsValue', String(projects.active));
  setText('#totalProjectsSub', projects.parked + ' parked');
  setBoxAria('#totalProjectsBox', 'Active projects: ' + projects.active + ' active, ' + projects.parked + ' parked');

  const intervals = focusIntervals(new Date());
  const focusToday = focusSecondsForDay(today, intervals);
  const focusWeek = focusSecondsForWeek(weekStart, today, intervals);
  setText('#totalFocusValue', formatDurationShort(focusToday));
  setText('#totalFocusSub', 'this week: ' + formatDurationLong(focusWeek));
  setBoxAria('#totalFocusBox', 'Focus time today: ' + formatDurationShort(focusToday) + ', this week: ' + formatDurationLong(focusWeek));

  const month = currentMonthLocal();
  const income = (Array.isArray(state.income) ? state.income : []).filter(e => e && e.month === month);
  const sum = income.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const hidden = getHideMoney();
  setText('#totalIncomeValue', hidden ? '••••' : incomeCurrency(sum));
  setText('#totalIncomeSub', income.length + ' entries this month');
  setBoxAria('#totalIncomeBox', hidden ? 'Income this month, hidden' : 'Income this month: ' + incomeCurrency(sum));
  const hideBtn = $('#incomeHideBtn');
  if (hideBtn) {
    hideBtn.setAttribute('aria-pressed', hidden ? 'true' : 'false');
    hideBtn.setAttribute('aria-label', hidden ? 'Show amounts' : 'Hide amounts');
    setText('#incomeHideLabel', hidden ? 'Show amounts' : 'Hide amounts');
  }
  renderIncomeHistoryList(month, hidden);

  const days = Array.isArray(state.activity.days) ? state.activity.days : [];
  const stats = streakStats(days);
  const streakBtn = $('#streakBtn');
  const flame = $('#streakFlame');
  [streakBtn, flame].forEach(el => {
    if (!el) return;
    el.classList.remove('streak-tier-0', 'streak-tier-1', 'streak-tier-7', 'streak-tier-30', 'streak-tier-100');
    el.classList.add(streakTierClass(stats.streak));
  });
  setText('#streakCount', String(stats.streak));
  setText('#streakLabel', 'day streak');
  setText('#streakBest', 'best: ' + stats.best);
  setBoxAria('#totalStreakBox', stats.streak === 1 ? '1 day streak' : stats.streak + ' day streak');
  if (streakBtn) {
    if (streakPanelOpen) {
      streakBtn.setAttribute('aria-expanded', 'true');
      streakBtn.setAttribute('aria-label', stats.streak + ' day streak, hide history');
      renderStreakPanel();
    } else {
      streakBtn.setAttribute('aria-expanded', 'false');
      streakBtn.setAttribute('aria-label', stats.streak + ' day streak, show history');
    }
  }
}

function openIncomeForm() {
  const form = $('#incomeForm');
  if (!form) return;
  form.hidden = false;
  const amount = $('#incomeAmount');
  if (amount) { amount.value = ''; amount.focus(); }
  const source = $('#incomeSource');
  if (source) source.value = '';
  const note = $('#incomeNote');
  if (note) note.value = '';
  const err = $('#incomeError');
  if (err) { err.hidden = true; err.textContent = ''; }
}

function closeIncomeForm() {
  const form = $('#incomeForm');
  if (form) form.hidden = true;
  const err = $('#incomeError');
  if (err) { err.hidden = true; err.textContent = ''; }
  ['#incomeAmount', '#incomeSource', '#incomeNote'].forEach(sel => {
    const el = $(sel);
    if (el) el.value = '';
  });
}

function submitIncomeForm() {
  const amountEl = $('#incomeAmount');
  if (!amountEl) return;
  const raw = String(amountEl.value || '').trim();
  const amount = Number(raw);
  if (!raw || !Number.isFinite(amount) || amount < 0 || amount > 10000000) {
    const err = $('#incomeError');
    if (err) { err.hidden = false; err.textContent = 'Enter an amount'; }
    amountEl.focus();
    return;
  }
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  if (!Array.isArray(state.income)) state.income = [];
  const sourceEl = $('#incomeSource');
  const noteEl = $('#incomeNote');
  state.income.push({
    id: newIncomeId(),
    month: currentMonthLocal(),
    amount: rounded,
    source: sourceEl ? String(sourceEl.value || '').trim().slice(0, 40) : '',
    note: noteEl ? String(noteEl.value || '').trim().slice(0, 60) : '',
    createdAt: new Date().toISOString()
  });
  if (state.income.length > 500) state.income.splice(0, state.income.length - 500);
  saveState();
  renderTotals();
  closeIncomeForm();
}

function toggleIncomeHistory() {
  const host = $('#incomeHistory');
  const btn = $('#incomeHistoryBtn');
  if (!host || !btn) return;
  const open = host.hidden;
  host.hidden = !open;
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  btn.textContent = open ? 'Hide history' : 'History';
  if (open) renderIncomeHistoryList(currentMonthLocal(), getHideMoney());
}

function toggleIncomeHide() {
  setHideMoney(!getHideMoney());
  renderTotals();
}

