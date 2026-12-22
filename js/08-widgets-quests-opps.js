function addTaskFromQuickAdd() {
  const input = $('#quickAddInput');
  if (!input) return;
  const parsed = parseTaskInput(input.value);
  if (!parsed.title) { showToast('Enter a task title.', 'error'); return; }
  const dueInput = $('#quickAddDue');
  const priorityInput = $('#quickAddPriority');
  const due = parsed.dueFromText ? parsed.due : (dueInput && isValidLocalDate(dueInput.value) ? dueInput.value : '');
  const priority = parsed.priorityFromText ? parsed.priority : (priorityInput && ['high', 'normal', 'low'].includes(priorityInput.value) ? priorityInput.value : 'normal');
  state.tasks.push(createTask({ title: parsed.title, due, priority }));
  commitTaskView();
  input.value = '';
  if (dueInput) dueInput.value = '';
  if (priorityInput) priorityInput.value = 'normal';
  input.focus();
}

function openGoalRow(id) {
  const q = [...(state.quests.main || []), ...(state.quests.ongoing || [])].find(x => x.id === id);
  if (!q || isQuestComplete(q)) { renderHomeTodo(); showToast('That goal is complete or no longer available.', 'info'); return; }
  goToQuest(id);
}

function openOfferRow(id) {
  const o = (state.opportunities || []).find(x => x.id === id);
  if (!o || o.type !== 'expiring' || !o.expiresAt || new Date(o.expiresAt) <= new Date()) { renderHomeTodo(); showToast('That offer has expired.', 'info'); return; }
  openOpportunity(id);
}

function goToQuest(id) {
  // switch to quests tab and expand that quest
  switchTab('quests');
  const q = [...state.quests.main, ...state.quests.ongoing].find(x => x.id === id);
  if (q) q._stepsOpen = true;
  renderQuests();
  if (q) addFeedItem('sync', `Opened quest: ${q.title}`);
}

function goToOpps() {
  switchTab('opportunities');
}

function goToFarms() {
  switchTab('farms');
}

// ---------- widgets ----------
function addWidget(type) {
  const titles = { todo: 'To-do', stats: 'Stats', feed: 'Live Feed', notes: 'Notes', custom: 'Custom' };
  const w = { id: Date.now(), type, title: titles[type] || 'Widget', minimized: false, custom: '' };
  state.widgets.push(w);
  saveState();
  renderWidgets();
  showToast(`Widget added: ${w.title}`, 'success');
}

function removeWidget(id) {
  const w = state.widgets.find(x => x.id === id);
  if (!w) return;
  state.widgets = state.widgets.filter(x => x.id !== id);
  saveState();
  renderWidgets();
  showToastWithUndo('Widget deleted', () => {
    state.widgets.push(w);
    saveState(); renderWidgets();
  }, 'Undo');
}

function toggleWidget(id) {
  const w = state.widgets.find(x => x.id === id);
  if (w) { w.minimized = !w.minimized; saveState(); renderWidgets(); }
}

function popWidget(id) {
  const w = state.widgets.find(x => x.id === id);
  if (!w) return;
  if (w.minimized) { w.minimized = false; }
  // open a simple modal with the widget body for "pop out"
  const body = widgetBody(w);
  openModal(w.title, body, () => {});
}

function renderWidgets() {
  const grid = $('#widgetsGrid');
  if (!grid) return;
  if (!state.widgets.length) {
    grid.innerHTML = '<div class="feed-empty">No widgets yet. Add one above (to-do, stats, feed, notes, custom).</div>';
    return;
  }
  grid.innerHTML = state.widgets.map(w => `
    <div class="widget ${w.minimized ? 'minimized' : ''}">
      <div class="widget-header">
        <span class="widget-title">${esc(w.title)}</span>
      </div>
      <div class="widget-controls">
        <button onclick="toggleWidget(${w.id})">${w.minimized ? '⛶' : '–'}</button>
        <button onclick="popWidget(${w.id})">⤢</button>
        <button class="danger" onclick="removeWidget(${w.id})">✕</button>
      </div>
      <div class="widget-body">${widgetBody(w)}</div>
    </div>
  `).join('');
}

function widgetBody(w) {
  if (w.type === 'todo') {
    const items = w.custom ? w.custom.split('\n').filter(Boolean) : [];
    return `<div style="margin-bottom:7px">
      <input id="wTodoInput_${w.id}" data-wid="${w.id}" placeholder="New task..." style="width:100%;padding:6px;background:var(--surface-2);border:1px solid var(--line);border-radius:10px;color:var(--text);font-family:inherit;font-size:11.5px">
    </div>
    <div style="margin-bottom:7px"><button onclick="addTodo(${w.id})" style="font-size:10.5px;padding:4px 9px">Add</button></div>
    <div>${items.length ? items.map((t,i) => `<div class="w-row"><span>${esc(t)}</span><button onclick="removeTodo(${w.id},${i})" style="font-size:9.5px;padding:1px 5px">✕</button></div>`).join('') : '<div class="feed-empty">Empty. Add a task.</div>'}</div>`;
  }
  if (w.type === 'stats') {
    const quests = state.quests.main.concat(state.quests.ongoing);
    const pct = quests.length ? Math.round(quests.reduce((a,q)=>a+q.progress,0) / quests.reduce((a,q)=>a+q.target,0) * 100) : 0;
    return `<div class="w-row"><span>Main quests</span><b>${state.quests.main.filter(q=>isQuestComplete(q)).length}/${state.quests.main.length}</b></div>
      <div class="w-row"><span>Ongoing</span><b>${state.quests.ongoing.filter(q=>isQuestComplete(q)).length}/${state.quests.ongoing.length}</b></div>
      <div class="w-row"><span>Overall</span><b>${pct}%</b></div>
      <div class="w-row"><span>Automations live</span><b>${state.farms.filter(f=>f.status==='running').length}/${state.farms.length}</b></div>
      <div class="w-row"><span>Expiring offers</span><b>${state.opportunities.filter(o=>o.type==='expiring'&&o.expiresAt&&new Date(o.expiresAt)>new Date()).length}</b></div>`;
  }
  if (w.type === 'feed') {
    const items = state.liveFeed.slice(0, 6);
    return items.length ? items.map(i => {
      const t = new Date(i.time).toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'});
      return `<div class="w-row" style="align-items:flex-start;gap:8px"><span style="min-width:42px;color:var(--dim)">${t}</span><span>${esc(i.message)}</span></div>`;
    }).join('') : '<div class="feed-empty">Feed empty.</div>';
  }
  if (w.type === 'notes') {
    return `<textarea id="wNotes_${w.id}" data-wid="${w.id}" placeholder="Write notes..." style="width:100%;min-height:110px;background:var(--surface-2);border:1px solid var(--line);border-radius:10px;color:var(--text);font-family:inherit;font-size:11.5px;padding:7px">${esc(w.custom||'')}</textarea>
      <div style="margin-top:7px"><button onclick="saveNotes(${w.id})" style="font-size:10.5px;padding:4px 9px">Save notes</button></div>`;
  }
  if (w.type === 'custom') {
    return `<textarea id="wCustom_${w.id}" data-wid="${w.id}" placeholder="Custom text..." style="width:100%;min-height:110px;background:var(--surface-2);border:1px solid var(--line);border-radius:10px;color:var(--text);font-family:inherit;font-size:11.5px;padding:7px">${esc(w.custom||'')}</textarea>
      <div style="margin-top:7px"><button onclick="saveCustom(${w.id})" style="font-size:10.5px;padding:4px 9px">Save</button></div>`;
  }
  return '<div class="feed-empty">Unknown widget.</div>';
}

function addTodo(wid) {
  const w = state.widgets.find(x => x.id === wid);
  if (!w) return;
  const input = document.getElementById('wTodoInput_' + wid);
  if (!input || !input.value.trim()) return;
  w.custom = (w.custom ? w.custom + '\n' : '') + input.value.trim();
  saveState();
  renderWidgets();
  showToast('Task added', 'success');
}

function removeTodo(wid, idx) {
  const w = state.widgets.find(x => x.id === wid);
  if (!w || !w.custom) return;
  const items = w.custom.split('\n').filter(Boolean);
  if (idx < 0 || idx >= items.length) return;
  items.splice(idx, 1);
  w.custom = items.join('\n');
  saveState();
  renderWidgets();
  showToast('Task removed', 'success');
}

function saveNotes(wid) {
  const w = state.widgets.find(x => x.id === wid);
  if (!w) return;
  const el = document.getElementById('wNotes_' + wid);
  if (!el) return;
  w.custom = el.value;
  saveState();
  showToast('Notes saved', 'success');
}

function saveCustom(wid) {
  const w = state.widgets.find(x => x.id === wid);
  if (!w) return;
  const el = document.getElementById('wCustom_' + wid);
  if (!el) return;
  w.custom = el.value;
  saveState();
  showToast('Saved', 'success');
}




// ---------- quests ----------
function renderQuests() {
  const row = (q) => {
    const pct = q.target ? Math.min(100, Math.round(q.progress / q.target * 100)) : 0;
    const done = isQuestComplete(q);
    const daysLeft = q.deadline && q.deadline !== 'ongoing' ? daysBetween(new Date(), new Date(q.deadline)) : null;
    let dlText = q.deadline === 'ongoing' ? (q.kind === 'main' ? 'No deadline' : 'Ongoing') : q.deadline;
    if (daysLeft !== null && !done) {
      dlText += daysLeft < 0 ? ` (${-daysLeft}d overdue)` : ` (${daysLeft}d)`;
    }
    if (done) dlText = 'Done ✓';
    const icon = done ? '✅' : (q.kind === 'ongoing' ? '🔁' : '🎯');
    const cls = [q.kind === 'ongoing' ? 'ongoing' : 'main-quest', done ? 'done' : '', daysLeft !== null && daysLeft < 0 && !done ? 'overdue' : ''].join(' ');
    const accent = q.colour && /^#[0-9a-fA-F]{6}$/.test(q.colour) ? q.colour : (q.kind === 'ongoing' ? 'var(--mc-cyan)' : 'var(--accent)');
    return `
      <div class="quest-card ${done ? 'done' : ''}" style="--q-accent:${esc(accent)}">
        <div class="quest-row ${cls}" onclick="toggleSteps(${q.id})">
          <div class="q-icon">${icon}</div>
          <div class="q-body">
            <div class="q-title">${esc(q.title)}</div>
            <div class="q-sub">${esc(q.unit || '')} · ${q.progress}/${q.target}${q.deadline !== 'ongoing' && q.deadline ? ' · ' + esc(dlText) : ''}</div>
            <div class="q-bar"><div style="width:${pct}%"></div></div>
          </div>
          <div class="q-pct">${done ? '✓' : pct + '%'}</div>
          <div class="q-arrow">${q._stepsOpen ? '▾' : '▸'}</div>
        </div>
        <div class="quest-steps ${q._stepsOpen ? 'open' : ''}">
          <div style="font-size:11px;color:var(--muted);margin-bottom:6px"><b>What to do to complete this:</b></div>
          ${(q.steps && q.steps.length) ? q.steps.map((s, i) => `<div class="step ${done ? 'done' : ''}"><span class="tick">${done ? '✓' : ''}</span><span class="step-text"><b>Step ${i+1}:</b> ${esc(s)}</span><button type="button" class="step-remove" onclick="event.stopPropagation();removeQuestStep(${q.id}, ${i})" aria-label="Remove step ${i+1} from ${esc(q.title)}">✕</button></div>`).join('') : '<div class="step"><span class="tick"></span><span class="step-text">No steps yet — use Edit to add them.</span></div>'}
          <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
            <button onclick="event.stopPropagation();decrementQuest(${q.id})" ${isQuestComplete(q) || Number(q.progress) <= 0 ? 'disabled' : ''} aria-label="Decrease progress for ${esc(q.title)}">-1</button>
            <button class="success" onclick="event.stopPropagation();incrementQuest(${q.id})" ${done ? 'disabled' : ''}>+1 ${esc(q.unit || '')}</button>
            <button onclick="event.stopPropagation();editQuest(${q.id}, event)">Edit</button>
            <button class="danger" onclick="event.stopPropagation();deleteQuest(${q.id})">✕ Delete</button>
          </div>
        </div>
      </div>
    `;
  };

  const mainHtml = state.quests.main.map(row).join('') || '<div class="feed-empty">No main quests.</div>';
  const ongoingHtml = state.quests.ongoing.map(row).join('') || '<div class="feed-empty">No ongoing quests.</div>';

  if ($('#mainQuestsTab')) $('#mainQuestsTab').innerHTML = mainHtml;
  if ($('#ongoingQuestsTab')) $('#ongoingQuestsTab').innerHTML = ongoingHtml;

  updateBadges();
}

function toggleSteps(id) {
  const q = [...state.quests.main, ...state.quests.ongoing].find(x => x.id === id);
  if (q) { q._stepsOpen = !q._stepsOpen; saveState(); renderQuests(); }
}

function removeQuestStep(id, index) {
  const q = [...state.quests.main, ...state.quests.ongoing].find(x => x.id === id);
  if (!q || !Array.isArray(q.steps)) return;
  if (index < 0 || index >= q.steps.length) return;
  const step = q.steps[index];
  q.steps.splice(index, 1);
  saveState();
  renderQuests();
  renderToday();
  showToastWithUndo('Step removed', () => {
    q.steps.splice(index, 0, step);
    saveState();
    renderQuests();
    renderToday();
  }, 'Undo');
}

function decrementQuest(id) {
  const q = [...state.quests.main, ...state.quests.ongoing].find(x => x.id === id);
  if (!q) return;
  if (isQuestComplete(q)) {
    showToast('This goal is finished; edit it to change progress', 'info');
    return;
  }
  const p = Number(q.progress);
  q.progress = Math.max(0, (isFinite(p) ? p : 0) - 1);
  saveState();
  renderQuests();
  renderToday();
}

function initGoalsDensity() {
  const root = document.getElementById('tab-quests');
  if (!root) return;
  let pref = 'comfortable';
  try { pref = localStorage.getItem('dz_goals_density') || 'comfortable'; } catch (e) {}
  if (pref !== 'compact') pref = 'comfortable';
  root.dataset.goalsDensity = pref;
  document.querySelectorAll('[data-goals-density-choice]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-goals-density-choice') === pref);
    btn.addEventListener('click', function () {
      pref = btn.getAttribute('data-goals-density-choice') || 'comfortable';
      root.dataset.goalsDensity = pref;
      try { localStorage.setItem('dz_goals_density', pref); } catch (e) {}
      document.querySelectorAll('[data-goals-density-choice]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
}
initGoalsDensity();

function incrementQuest(id) {
  const q = [...state.quests.main, ...state.quests.ongoing].find(x => x.id === id);
  if (!q || isQuestComplete(q)) return;
  q.progress = Math.min(q.target, q.progress + 1);
  const wasDone = isQuestComplete(q);
  saveState();
  renderQuests();
  renderToday();
  if (wasDone) {
    addFeedItem('important', `🏆 QUEST COMPLETE: ${q.title}`, `You finished: ${q.title}\nTarget: ${q.target} ${q.unit || ''}\nThis is one of your main goals. Keep the momentum.`);
    showToast(`🏆 Quest complete: ${q.title}`, 'success');
  } else {
    addFeedItem('quest', `Progress: ${q.title} → ${q.progress}/${q.target}`);
  }
}

function isYYYYMMDD(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function saveEditQuest(q, oldKind, oldDeadline) {
  const type = $('#editType').value;
  const newDeadline = $('#editDeadline').value;
  const target = parseInt($('#editTarget').value, 10) || 1;
  if (target < 1) { showToast('Target must be at least 1.', 'error'); return false; }
  const title = $('#editTitle').value.trim() || q.title;
  const progress = parseInt($('#editProgress').value, 10) || 0;
  const colour = cleanQuestColour($('#editColour').value);
  const steps = $('#editSteps').value.split('\n').map(s => s.trim()).filter(Boolean);
  q.kind = type;
  q.unit = type === 'ongoing' ? 'done' : 'units';
  q.deadline = type === 'ongoing'
    ? 'ongoing'
    : (newDeadline || (oldDeadline && !isYYYYMMDD(oldDeadline) ? oldDeadline : 'ongoing'));
  q.title = title;
  q.progress = progress;
  q.target = target;
  q.colour = colour;
  if (steps.length) q.steps = steps;
  if (type !== oldKind) {
    const oldList = state.quests[oldKind] || [];
    const idx = oldList.findIndex(x => x.id === q.id);
    if (idx >= 0) oldList.splice(idx, 1);
    (state.quests[type] || (state.quests[type] = [])).push(q);
  }
  saveState(); renderQuests(); renderToday();
  showToast('Quest updated', 'success');
  return true;
}

function editQuest(id, openingEvent = null) {
  const q = [...state.quests.main, ...state.quests.ongoing].find(x => x.id === id);
  if (!q) return;
  const opener = document.activeElement;
  const oldKind = q.kind;
  const oldDeadline = q.deadline;
  const validDeadline = isYYYYMMDD(q.deadline);
  const deadlineValue = validDeadline ? q.deadline : '';
  const deadlineNote = (!validDeadline && q.kind === 'main')
    ? `Stored deadline: ${esc(q.deadline)} (not a date; kept unless you pick a new date).`
    : '';
  $('#modalCancel').textContent = 'CANCEL';
  $('#modalConfirm').textContent = 'SAVE';
  openModal(
    'Edit Quest',
    `<div class="goal-form">
      <label class="goal-full">Type
        <select id="editType">
          <option value="main"${q.kind === 'main' ? ' selected' : ''}>Main goal</option>
          <option value="ongoing"${q.kind === 'ongoing' ? ' selected' : ''}>Ongoing goal</option>
        </select>
      </label>
      <label class="goal-full">Title<input id="editTitle" value="${esc(q.title)}"></label>
      <div class="goal-row">
        <label>Progress<input id="editProgress" type="number" min="0" value="${q.progress}"></label>
        <label>Target<input id="editTarget" type="number" min="1" value="${q.target}"></label>
      </div>
      <div class="goal-full deadline-row" id="editDeadlineRow">
        <label for="editDeadline">Deadline (Main only)
          <input id="editDeadline" type="date" value="${deadlineValue}">
        </label>
        <p class="deadline-note" id="editDeadlineNote"${deadlineNote ? '' : ' hidden'}>${deadlineNote}</p>
      </div>
      ${goalColourBlock('edit', cleanQuestColour(q.colour))}
      <label class="goal-full">Steps (one per line)<textarea id="editSteps" rows="6">${esc((q.steps || []).join('\n'))}</textarea></label>
    </div>`,
    () => saveEditQuest(q, oldKind, oldDeadline),
    { goalModal: true }
  );
  wireGoalColour('edit');
  const type = $('#editType');
  if (type) type.value = q.kind;
  const row = $('#editDeadlineRow');
  const note = $('#editDeadlineNote');
  const syncEditDeadline = () => {
    const isMain = type.value === 'main';
    if (row) row.hidden = !isMain;
    if (note) {
      if (isMain && !isYYYYMMDD(q.deadline) && !$('#editDeadline').value) {
        note.hidden = false;
        note.textContent = `Stored deadline: ${esc(q.deadline)} (not a date; kept unless you pick a new date).`;
      } else {
        note.hidden = true;
        note.textContent = '';
      }
    }
  };
  if (type) type.addEventListener('change', syncEditDeadline);
  syncEditDeadline();
  const onKey = (e) => {
    if (!$('#modalOverlay') || !$('#modalOverlay').classList.contains('active')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Enter' && e.target && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault();
      const c = $('#modalConfirm');
      if (c && c.onclick) c.onclick();
    }
  };
  const onOutside = (e) => {
    if (openingEvent && e === openingEvent) return;
    if (!$('#modalOverlay') || !$('#modalOverlay').classList.contains('active')) return;
    const modal = e.target && e.target.closest ? e.target.closest('#modalOverlay .modal') : null;
    if (modal) return;
    e.preventDefault();
    close();
  };
  const close = () => {
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('click', onOutside);
    const ov = $('#modalOverlay');
    if (ov) ov.classList.remove('active');
    $('#modalConfirm').onclick = null;
    $('#modalCancel').onclick = null;
    const modal = $('#modal');
    if (modal) modal.classList.remove('goal-modal');
    if (opener && opener.focus) opener.focus();
  };
  $('#modalConfirm').onclick = () => { if (saveEditQuest(q, oldKind, oldDeadline) !== false) close(); };
  $('#modalCancel').onclick = close;
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', onOutside);
}

function deleteQuest(id) {
  const all = [...state.quests.main, ...state.quests.ongoing];
  const q = all.find(x => x.id === id);
  if (!q) return;
  // remember where it was so undo can restore it exactly
  const list = state.quests.main.includes(q) ? 'main' : 'ongoing';
  const idx = state.quests[list].findIndex(x => x.id === id);
  state.quests[list] = state.quests[list].filter(x => x.id !== id);
  saveState(); renderQuests(); renderToday();
  addFeedItem('alert', `Quest deleted: ${q.title}`);
  showToastWithUndo(`Quest deleted: ${q.title}`, () => {
    // restore at same position
    if (idx >= 0) state.quests[list].splice(idx, 0, q);
    else state.quests[list].push(q);
    saveState(); renderQuests(); renderToday();
  }, 'Undo');
}

// ---------- opportunities ----------
function fmtCountdown(iso) {
  if (!iso) return null;
  const diff = new Date(iso) - new Date();
  if (diff <= 0) return { text: 'EXPIRED', cls: 'expired', secs: 0 };
  const s = Math.floor(diff / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const text = d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m ${sec}s` : `${m}m ${sec}s`;
  return { text, cls: diff < 3600000 ? 'warn' : 'live', secs: diff };
}

function renderOpportunities() {
  const renderOpp = (o) => {
    const cd = o.type === 'expiring' && o.expiresAt ? fmtCountdown(o.expiresAt) : null;
    const isExpired = cd && cd.secs <= 0;
    const expiringSoon = !!cd && cd.secs > 0 && cd.secs < 86400000;
    const status = isExpired
      ? { text: 'EXPIRED', cls: 'muted' }
      : expiringSoon
        ? { text: 'EXPIRING SOON', cls: 'warn' }
        : o.type === 'standing'
          ? { text: 'ALWAYS', cls: 'neutral' }
          : { text: 'ACTIVE', cls: 'neutral' };
    const priority = o.priority === 'urgent'
      ? { text: 'URGENT', cls: 'danger' }
      : o.priority === 'high'
        ? { text: 'HIGH', cls: 'accent' }
        : { text: 'NORMAL', cls: 'neutral' };
    const priorityCls = o.priority === 'urgent' ? 'priority-urgent' : (o.priority === 'high' ? 'priority-high' : '');
    const statusCls = isExpired ? 'expired' : (expiringSoon ? 'soon' : '');
    const oppAccent = cleanQuestColour(o.colour) || 'var(--accent)';
    return `
      <div class="opportunity ${priorityCls} ${statusCls}" style="--opp-accent:${esc(oppAccent)}">
        <div class="opp-header">
          <div>
            <div class="opp-title-row">
              <span class="opp-colour-dot" title="${esc(o.colour ? 'Colour: ' + o.colour : 'Default colour')}" aria-label="${esc(o.colour ? 'Colour ' + o.colour : 'Default colour')}"></span>
              <div class="opp-title">${esc(o.title)}</div>
            </div>
            <div class="opp-time">${esc(o.time || '—')} est. · ${esc(o.need || '')}</div>
            <div class="opp-badges">
              <span class="opp-badge ${status.cls}"><span class="opp-dot"></span>${status.text}</span>
              <span class="opp-badge ${priority.cls}"><span class="opp-dot"></span>${priority.text}</span>
            </div>
          </div>
          ${cd ? `<span class="countdown ${cd.cls}">${isExpired ? '⏱ ' + cd.text : '⏱ ' + cd.text}</span>` : `<span class="countdown live">∞ always there</span>`}
        </div>
        <div class="opp-details">
          <div class="opp-detail"><div class="opp-detail-label">Outcome</div><div class="opp-detail-value">£${o.outcome || 0}/mo</div></div>
          <div class="opp-detail"><div class="opp-detail-label">Priority</div><div class="opp-detail-value" style="text-transform:capitalize">${esc(o.priority || 'medium')}</div></div>
          <div class="opp-detail"><div class="opp-detail-label">Type</div><div class="opp-detail-value" style="text-transform:capitalize">${o.type === 'expiring' ? 'Time-limited' : 'Standing'}</div></div>
        </div>
        ${o.desc ? `<div class="opp-desc">${esc(o.desc)}</div>` : ''}
        <div class="opp-actions">
          <button class="primary" onclick="openOpportunity(${o.id})">🔎 Details</button>
          <button onclick="logOpportunityToFeed(${o.id})">📡 Log to live feed</button>
          <button class="primary" onclick="executeOpportunity(${o.id})">🤖 AI does it</button>
          <button class="success" onclick="startOpportunity(${o.id})">✋ I'll do it</button>
          <button class="danger" onclick="dismissOpportunity(${o.id})">✕ Dismiss</button>
        </div>
      </div>
    `;
  };
  const html = state.opportunities.map(renderOpp).join('') || '<div class="feed-empty">No opportunities.</div>';
  if ($('#opportunitiesListTab')) $('#opportunitiesListTab').innerHTML = html;
  updateBadges();
}

function executeOpportunity(id) {
  const o = state.opportunities.find(x => x.id === id);
  if (!o) return;
  feedEvent('opp', `Opportunity started: ${o.title}`,
    `You asked the assistant to run this one. Need: ${o.need || '—'}\nEst time: ${o.time || '—'}\nTarget value: £${o.outcome || 0}/mo\nPriority: ${o.priority || 'medium'}`,
    [],
    [{ label: 'Open in dashboard', onclick: 'goToOpps()' }],
  );
  const prompt = `Execute opportunity: ${o.title}\nNeed: ${o.need}\nEst time: ${o.time}\nTarget value: £${o.outcome}/mo\nPriority: ${o.priority}`;
  if (window.hermes && window.hermes.send) window.hermes.send(prompt);
  else navigator.clipboard.writeText(prompt) && showToast('Prompt copied. Paste in Hermes.', 'info');
}

function startOpportunity(id) {
  const o = state.opportunities.find(x => x.id === id);
  if (!o) return;
  addFeedItem('opp', `Started by user: ${o.title}`);
  showToast("You're on it: " + o.title, 'success');
}

function openOpportunity(id) {
  const o = state.opportunities.find(x => x.id === id);
  if (!o) return;
  const cd = o.type === 'expiring' && o.expiresAt ? fmtCountdown(o.expiresAt) : null;
  openModal(
    '🎯 ' + o.title,
    `<div style="font-size:14px;line-height:1.6">
      <p><b>Need:</b> ${esc(o.need || '—')}</p>
      <p><b>Est. time:</b> ${esc(o.time || '—')}</p>
      <p><b>Target value:</b> £${o.outcome || 0}/mo</p>
      <p><b>Priority:</b> ${esc(o.priority || 'medium')}</p>
      <p><b>Type:</b> ${o.type === 'expiring' ? 'Time-limited' : 'Standing'}${cd && cd.secs > 0 ? ' — ' + esc(cd.text) + ' left' : ''}</p>
      ${o.desc ? `<p style="margin-top:10px"><b>Why it matters:</b> ${esc(o.desc)}</p>` : ''}
      <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="primary" onclick="closeModal();executeOpportunity(${o.id})">🤖 AI does it</button>
        <button class="success" onclick="closeModal();startOpportunity(${o.id})">✋ I'll do it</button>
        <button class="danger" onclick="closeModal();dismissOpportunity(${o.id})">✕ Dismiss</button>
      </div>
    </div>`,
    () => {}
  );
}

function closeModal() {
  const ov = $('#modalOverlay');
  if (ov) ov.classList.remove('active');
}

function logOpportunityToFeed(id) {
  const o = state.opportunities.find(x => x.id === id);
  if (!o) return;
  feedEvent('opp', `Opportunity added to live feed: ${o.title}`,
    `Need: ${o.need || '—'}\nEst time: ${o.time || '—'}\nTarget: £${o.outcome || 0}/mo\nPriority: ${o.priority || 'medium'}`,
    [], [], id);
  showToast('Logged to the live feed. Click it there for the details.', 'success');
}

function dismissOpportunity(id) {
  const o = state.opportunities.find(x => x.id === id);
  if (!o) return;
  const idx = state.opportunities.findIndex(x => x.id === id);
  state.opportunities = state.opportunities.filter(x => x.id !== id);
  saveState(); renderOpportunities();
  addFeedItem('opp', `Dismissed: ${o.title}`);
  showToastWithUndo(`Opportunity dismissed: ${o.title}`, () => {
    if (idx >= 0) state.opportunities.splice(idx, 0, o);
    else state.opportunities.push(o);
    saveState(); renderOpportunities();
  }, 'Undo');
}

// ---------- farms ----------
function renderFarms() {
  const renderFarm = (f) => {
    const pct = f.buildSteps ? Math.round(f.doneSteps / f.buildSteps * 100) : 0;
    const running = f.status === 'running';
    const building = f.status === 'constructing';
    return `
      <div class="farm ${running ? 'running' : 'constructing'}">
        <div class="farm-header">
          <div>
            <div class="farm-name">${esc(f.name)}</div>
            <div class="farm-sub">${esc(f.type)} · yield: ${esc(f.yield || '—')}</div>
          </div>
          <span class="farm-status ${f.status}">${f.status}</span>
        </div>

        ${building ? `
          <div style="font-size:11px;color:var(--muted);margin-bottom:6px">Build progress: ${pct}% (${f.doneSteps}/${f.buildSteps} steps)</div>
          <div class="quest-progress" style="margin-bottom:9px"><div class="quest-bar main" style="width:${pct}%"></div></div>
          <div style="font-size:11.5px;color:var(--fg);margin-bottom:6px"><b>What's left to build:</b></div>
          ${(f.build || []).map((s, i) => `
            <div class="step ${i < f.doneSteps ? 'done' : ''}" style="font-size:11.5px;padding:4px 0">
              <span class="tick" style="width:14px;height:14px;font-size:9px">${i < f.doneSteps ? '✓' : ''}</span>
              <span>${esc(s)}</span>
            </div>`).join('')}
          <div class="farm-actions">
            <button class="success" onclick="buildFarmStep(${f.id})" ${f.doneSteps >= f.buildSteps ? 'disabled' : ''}>
              ${f.doneSteps >= f.buildSteps ? '✓ Built — start it' : '🔨 Next build step'}
            </button>
            <button class="success" onclick="afkFarm(${f.id})" ${f.doneSteps < f.buildSteps ? 'disabled style="opacity:.4"' : ''}>💤 AFK it (runs in background)</button>
          </div>
        ` : `
          <div class="farm-stats">
            <div class="farm-stat"><div class="farm-stat-value">${f.stats.leads ?? f.stats.scans ?? f.stats.posts ?? 0}</div><div class="farm-stat-label">leads/scans/posts</div></div>
            <div class="farm-stat"><div class="farm-stat-value">${f.stats.conversions ?? f.stats.alerts ?? f.stats.views ?? 0}</div><div class="farm-stat-label">conversions/alerts/views</div></div>
            <div class="farm-stat"><div class="farm-stat-value">${f.stats.revenue ?? f.stats.alpha ?? f.stats.leads ?? 0}</div><div class="farm-stat-label">revenue/alpha/leads</div></div>
          </div>
          <div class="farm-next" style="margin-top:10px">
            <b>Live plan:</b> ${esc(f.livePlan || '—')}
          </div>
          <div class="farm-log">
            ${f.log && f.log.length ? f.log.slice(-8).map(l => `<div><span class="ts">${l.time}</span>${esc(l.msg)}</div>`).join('') : '<div>No activity yet.</div>'}
          </div>
          <div class="farm-actions">
            <button class="success" onclick="toggleFarm(${f.id})">${running ? '⏸ Pause' : (f.status === 'paused' ? '▶ Start (or AFK)' : '▶ Start')}</button>
            <button class="success" onclick="afkFarm(${f.id})" ${f.status === 'paused' ? '' : 'disabled style="opacity:.4"'}>💤 AFK it</button>
            <button class="danger" onclick="stopFarm(${f.id})">■ Stop</button>
          </div>
        `}
      </div>
    `;
  };

  const html = state.farms.map(renderFarm).join('') || '<div class="feed-empty">No automations.</div>';
  if ($('#farmsListTab')) $('#farmsListTab').innerHTML = html;
  if ($('#homeFarms')) {
    const live = state.farms.filter(f => f.status === 'running');
    $('#homeFarms').innerHTML = live.length ? live.map(renderFarm).join('') : '<div class="feed-empty">No automations running. All automations are under construction — build one on the Automations tab.</div>';
  }
}

function logFarm(id, msg) {
  const f = state.farms.find(x => x.id === id);
  if (!f) return;
  f.log = f.log || [];
  f.log.unshift({ time: new Date().toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit', second:'2-digit'}), msg });
  if (f.log.length > 30) f.log.pop();
}

function buildFarmStep(id) {
  const f = state.farms.find(x => x.id === id);
  if (!f || f.status !== 'constructing') return;
  if (f.doneSteps >= f.buildSteps) return;
  f.doneSteps += 1;
  logFarm(id, `Build step ${f.doneSteps}/${f.buildSteps} complete`);
  if (f.doneSteps >= f.buildSteps) {
    f.status = 'paused';
    logFarm(id, 'Build complete. Ready to start.');
    addFeedItem('farm', `Build complete: ${f.name} — press Start to run`);
    showToast(`${f.name} built. Press Start to run it.`, 'success');
  } else {
    addFeedItem('farm', `Build step ${f.doneSteps}/${f.buildSteps}: ${f.name}`);
  }
  saveState(); renderFarms();
}

function afkFarm(id) {
  const f = state.farms.find(x => x.id === id);
  if (!f) return;
  if (f.status !== 'paused') {
    showToast('Build this automation first before AFK.', 'error');
    return;
  }
  f.status = 'running';
  logFarm(id, 'AFK started: background mode on');
  addFeedItem('farm', `AFK started: ${f.name}`);
  showToast(`AFK on: ${f.name}`, 'success');
  saveState(); renderFarms();
}

function toggleFarm(id) {
  const f = state.farms.find(x => x.id === id);
  if (!f) return;
  if (f.status !== 'running') {
    f.status = 'running';
    logFarm(id, 'Started by user — first cycle');
    if (f.type === 'monitor') { f.stats.scans = (f.stats.scans || 0) + 1; logFarm(id, 'Scan complete: no new signals'); }
    else if (f.type === 'outreach') { f.stats.leads = (f.stats.leads || 0) + 1; logFarm(id, 'Lead sourced and queued for outreach'); }
    else { f.stats.posts = (f.stats.posts || 0) + 1; logFarm(id, 'Draft generated for review'); }
    addFeedItem('farm', `Started: ${f.name}`);
    showToast(`Started: ${f.name} — first cycle logged`, 'success');
  } else {
    f.status = 'paused';
    logFarm(id, 'Paused by user');
    addFeedItem('farm', `Paused: ${f.name}`);
    showToast(`Paused: ${f.name}`, 'info');
  }
  saveState(); renderFarms();
}

function stopFarm(id) {
  const f = state.farms.find(x => x.id === id);
  if (!f) return;
  const prev = f.status;
  f.status = 'constructing';
  logFarm(id, 'Stopped / returned to construction');
  addFeedItem('farm', `Stopped: ${f.name}`);
  showToastWithUndo(`Stopped: ${f.name} (back to construction)`, () => {
    f.status = prev;
    saveState(); renderFarms();
  }, 'Undo');
}

