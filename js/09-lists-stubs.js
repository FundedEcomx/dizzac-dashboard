// ---------- models ----------
function renderRouter() { return; }

function renderTools() { return; }

function renderProjects() {
  const html = state.projects.map(p => `
    <div class="model-card">
      <div class="name">${esc(p.name)}</div>
      <div class="provider">${esc(p.path)}</div>
      <div style="font-size:11px;color:var(--muted);margin-top:4px">${esc(p.desc)}</div>
      <div style="font-size:11px;color:var(--text);margin-top:4px">${esc(p.status)}</div>
    </div>
  `).join('');
  if ($('#projectsGrid')) $('#projectsGrid').innerHTML = html;
  if ($('#projectsGridMore')) $('#projectsGridMore').innerHTML = html;
}

function renderDailyIntel() {
  const content = state.dailyIntel?.content;
  const updated = state.dailyIntel?.lastUpdated;
  const html = content ? esc(content).replace(/\n/g, '<br>') : '<span style="color:var(--muted)">No daily intel yet.</span>';
  if ($('#dailyIntelContentMore')) $('#dailyIntelContentMore').innerHTML = html;
  if ($('#intelUpdatedMore')) $('#intelUpdatedMore').textContent = updated ? new Date(updated).toLocaleString() : 'Never';
}

// ---------- chat with local model ----------
// ---------- wiring ----------
const GOAL_COLOURS = [
  { name: 'Default', value: '' },
  { name: 'Green', value: '#176B45' },
  { name: 'Blue', value: '#2F6FED' },
  { name: 'Purple', value: '#7C4DFF' },
  { name: 'Orange', value: '#EA580C' },
  { name: 'Red', value: '#B42332' },
  { name: 'Teal', value: '#0F766E' },
  { name: 'Pink', value: '#DB2777' },
  { name: 'Slate', value: '#475569' }
];

function cleanQuestColour(c) {
  return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : '';
}

function goalSwatchHtml(current) {
  const currentColour = current || '';
  return GOAL_COLOURS.map((c) => {
    const active = currentColour === c.value;
    return `<button type="button" class="swatch${active ? ' active' : ''}" data-colour="${esc(c.value)}" style="--swatch:${esc(c.value) || 'var(--accent)'}" title="${esc(c.name)}" aria-label="${esc(c.name)}"></button>`;
  }).join('');
}

function goalColourBlock(prefix, current) {
  const currentColour = cleanQuestColour(current);
  return `
    <div class="goal-full">
      <span class="goal-label">Colour</span>
      <div class="swatch-row" id="${prefix}Swatches">${goalSwatchHtml(currentColour)}</div>
      <div class="goal-color-footer">
        <label class="goal-color-picker">Custom <input id="${prefix}ColourPicker" type="color" value="${currentColour || '#176B45'}"></label>
        <input id="${prefix}Colour" type="hidden" value="${esc(currentColour)}">
      </div>
      <div class="goal-color-preview">
        <span class="goal-color-preview-bar" id="${prefix}ColourPreview"></span>
        <span id="${prefix}ColourLabel">${currentColour || 'Default'}</span>
      </div>
    </div>
  `;
}

function wireGoalColour(prefix) {
  const root = document.getElementById(prefix + 'Swatches');
  const hidden = document.getElementById(prefix + 'Colour');
  const picker = document.getElementById(prefix + 'ColourPicker');
  const preview = document.getElementById(prefix + 'ColourPreview');
  const label = document.getElementById(prefix + 'ColourLabel');
  if (!root || !hidden || !picker || !preview || !label) return;
  const sync = () => {
    const v = hidden.value || '';
    preview.style.setProperty('--swatch', v || 'var(--accent)');
    label.textContent = v || 'Default';
    root.querySelectorAll('.swatch').forEach((b) => {
      b.classList.toggle('active', (b.getAttribute('data-colour') || '') === v);
    });
  };
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('.swatch');
    if (!btn) return;
    hidden.value = btn.getAttribute('data-colour') || '';
    picker.value = hidden.value || '#176B45';
    sync();
  });
  picker.addEventListener('input', (e) => {
    hidden.value = e.target.value;
    sync();
  });
  sync();
}

function goalDeadlineValue(type, raw) {
  if (type === 'ongoing') return 'ongoing';
  const v = (raw || '').trim();
  return v || 'ongoing';
}

function addGoalFromPopout() {
  const title = $('#goalTitle').value.trim();
  const type = $('#goalType').value;
  const target = parseInt($('#goalTarget').value, 10) || 1;
  const progress = Math.min(Math.max(parseInt($('#goalProgress').value, 10) || 0, 0), target);
  const deadline = goalDeadlineValue(type, $('#goalDeadline').value);
  const steps = $('#goalSteps').value.split('\n').map(s => s.trim()).filter(Boolean);
  const colour = cleanQuestColour($('#goalColour').value);
  if (!title) { showToast('Enter a title.', 'error'); return false; }
  if (target < 1) { showToast('Target must be at least 1.', 'error'); return false; }
  const q = { id: Date.now(), title, kind: type, progress, target, deadline, unit: type === 'ongoing' ? 'done' : 'units', steps, colour };
  if (type === 'main') state.quests.main.push(q); else state.quests.ongoing.push(q);
  saveState(); renderQuests(); renderToday();
  if (type === 'ongoing') {
    const ongoing = $('#ongoingQuestsTab');
    if (ongoing && ongoing.scrollIntoView) ongoing.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  addActivityLog('goal', 'Goal added: ' + title, type === 'main' ? 'Main goal' : 'Ongoing goal');
  saveState(); renderQuests(); renderToday();
  return true;
}

function openGoalModal(openingEvent = null) {
  const opener = document.activeElement;
  $('#modalCancel').textContent = 'CANCEL';
  $('#modalConfirm').textContent = 'ADD GOAL';
  const body = `
    <div class="goal-form">
      <label class="goal-full">Type
        <select id="goalType">
          <option value="main">Main goal</option>
          <option value="ongoing">Ongoing goal</option>
        </select>
      </label>
      <label class="goal-full">Title
        <input id="goalTitle" placeholder="e.g. Level 3 PT Qualification — Unit 7" autocomplete="off">
      </label>
      <div class="goal-row">
        <label>Target
          <input id="goalTarget" type="number" min="1" value="12" inputmode="numeric">
        </label>
        <label>Done so far
          <input id="goalProgress" type="number" min="0" value="0" inputmode="numeric">
        </label>
      </div>
      <div class="goal-full deadline-row" id="goalDeadlineRow">
        <label for="goalDeadline">Deadline (Main only)
          <input id="goalDeadline" type="date">
        </label>
        <p class="deadline-note" id="goalDeadlineNote" hidden></p>
      </div>
      ${goalColourBlock('goal', '')}
      <label class="goal-full">Steps (one per line)
        <textarea id="goalSteps" rows="4" placeholder="One step per line"></textarea>
      </label>
    </div>
  `;
  openModal('Add goal', body, () => addGoalFromPopout(), { goalModal: true });
  wireGoalColour('goal');
  const type = $('#goalType');
  const row = $('#goalDeadlineRow');
  const toggleGoalDeadline = () => { if (row) row.hidden = type.value !== 'main'; };
  if (type) type.addEventListener('change', toggleGoalDeadline);
  toggleGoalDeadline();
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
  $('#modalConfirm').onclick = () => { if (addGoalFromPopout() !== false) close(); };
  $('#modalCancel').onclick = close;
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', onOutside);
}

$('#addQuestBtn').addEventListener('click', (e) => openGoalModal(e));

$('#addOppBtn').addEventListener('click', (e) => openOpportunityModal(e));

function addOpportunityFromPopout() {
  const title = $('#newOppTitle').value.trim();
  const type = $('#newOppType').value;
  const time = $('#newOppTime').value.trim() || '—';
  const value = parseInt($('#newOppValue').value, 10) || 0;
  const priority = $('#newOppPriority').value;
  const expiry = $('#newOppExpiry').value;
  const colour = cleanQuestColour($('#oppColour').value || '');
  if (!title) { showToast('Enter a title.', 'error'); return false; }
  if (type === 'expiring' && !expiry) { showToast('Pick an expiry for a time-limited opportunity.', 'error'); return false; }
  const o = { id: Date.now(), title, type, time, outcome: value, priority, need: '—', desc: '', expiresAt: type === 'expiring' ? new Date(expiry).toISOString() : null, colour };
  state.opportunities.push(o);
  addActivityLog('opportunity', 'Opportunity added: ' + title, 'Need: ' + (o.need || '—') + ' · £' + (o.outcome || 0) + '/mo');
  saveState(); renderOpportunities();
  showToast('Opportunity added.', 'success');
  $('#newOppTitle').value = '';
  return true;
}

function openOpportunityModal(openingEvent = null) {
  const opener = document.activeElement;
  openModal('➕ ADD OPPORTUNITY', `
    <div class="goal-form opp-form">
      <div class="goal-row">
        <div>
          <label class="goal-label" for="newOppTitle">TITLE</label>
          <input id="newOppTitle" placeholder="e.g. Seedance API trial">
        </div>
        <div>
          <label class="goal-label" for="newOppType">TYPE</label>
          <select id="newOppType">
            <option value="standing">Always there (standing)</option>
            <option value="expiring">Expiring (time window)</option>
          </select>
        </div>
        <div>
          <label class="goal-label" for="newOppTime">EST. TIME</label>
          <input id="newOppTime" placeholder="e.g. 45 min">
        </div>
      </div>
      <div class="goal-row">
        <div>
          <label class="goal-label" for="newOppValue">VALUE (£/MO)</label>
          <input id="newOppValue" type="number" min="0" value="0">
        </div>
        <div>
          <label class="goal-label" for="newOppExpiry">EXPIRY (EXPIRING ONLY)</label>
          <input id="newOppExpiry" type="datetime-local">
        </div>
        <div>
          <label class="goal-label" for="newOppPriority">PRIORITY</label>
          <select id="newOppPriority">
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>
      ${goalColourBlock('opp', '')}
    </div>
  `, () => false, { goalModal: true });
  wireGoalColour('opp');
  const title = $('#newOppTitle');
  if (title && title.focus) title.focus();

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
    const back = opener && opener.focus ? opener : $('#addOppBtn');
    if (back && back.focus) back.focus();
  };
  $('#modalConfirm').onclick = () => { if (addOpportunityFromPopout() !== false) close(); };
  $('#modalCancel').onclick = close;
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', onOutside);
}


$('#saveBtn').addEventListener('click', async () => { await saveState(); });
$('#syncBtn').addEventListener('click', () => { state.sync.lastSync = new Date().toISOString(); saveState(); renderToday(); });

$('#incomeAddBtn').addEventListener('click', openIncomeForm);
$('#incomeSaveBtn').addEventListener('click', submitIncomeForm);
$('#incomeCancelBtn').addEventListener('click', closeIncomeForm);
$('#incomeForm').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    submitIncomeForm();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeIncomeForm();
  }
});
$('#incomeHistoryBtn').addEventListener('click', toggleIncomeHistory);
$('#incomeHideBtn').addEventListener('click', toggleIncomeHide);

$('#streakBtn').addEventListener('click', () => {
  if (streakPanelOpen) closeStreakPanel(false);
  else openStreakPanel();
});
$('#streakCloseBtn').addEventListener('click', () => closeStreakPanel(true));
window.addEventListener('resize', positionStreakPopover);
window.addEventListener('scroll', positionStreakPopover, true);
$('#streakPrevMonth').addEventListener('click', () => streakNavigateMonth(-1));
$('#streakNextMonth').addEventListener('click', () => streakNavigateMonth(1));
document.addEventListener('click', e => {
  if (!streakPanelOpen) return;
  const host = $('#streakHistory');
  const btn = $('#streakBtn');
  if (!host || !btn) return;
  if (btn.contains(e.target) || host.contains(e.target)) return;
  closeStreakPanel(false);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !streakPanelOpen) return;
  e.preventDefault();
  closeStreakPanel(true);
});
const streakGrid = $('#streakDays');
if (streakGrid) streakGrid.addEventListener('keydown', e => {
  const buttons = Array.from(streakGrid.querySelectorAll('.streak-cal-day:not(:disabled)'));
  if (!buttons.length) return;
  const current = buttons.find(b => b === document.activeElement)
    || buttons.find(b => b.dataset.day === streakSelectedDay)
    || buttons[0];
  const p = current.dataset.day.split('-').map(Number);
  let t = new Date(p[0], p[1] - 1, p[2]);
  if (e.key === 'ArrowLeft') t = new Date(p[0], p[1] - 1, p[2] - 1);
  else if (e.key === 'ArrowRight') t = new Date(p[0], p[1] - 1, p[2] + 1);
  else if (e.key === 'ArrowUp') t = new Date(p[0], p[1] - 1, p[2] - 7);
  else if (e.key === 'ArrowDown') t = new Date(p[0], p[1] - 1, p[2] + 7);
  else if (e.key === 'Home') t = new Date(p[0], p[1] - 1, 1);
  else if (e.key === 'End') t = new Date(p[0], p[1] - 1, streakDaysInMonth(p[0], p[1] - 1));
  else if (e.key === 'PageUp') t = new Date(p[0], p[1] - 2, 1);
  else if (e.key === 'PageDown') t = new Date(p[0], p[1], 1);
  else return;
  e.preventDefault();
  const Y = t.getFullYear(), M = t.getMonth(), D = t.getDate();
  const monthDelta = (Y * 12 + M) - (streakCal.y * 12 + streakCal.m);
  const visibleAgo = streakMonthsAgo(streakCal.y, streakCal.m);
  const stepped = e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown';
  const isPageKey = e.key === 'PageUp' || e.key === 'PageDown';
  if (monthDelta !== 0) {
    if (visibleAgo > 24 && monthDelta < 0) return;
    if (streakMonthsAgo(Y, M) < 0) return; // never into the future
    streakCal.y = Y; streakCal.m = M;
    streakSelectedDay = '';
    renderStreakPanel();
    if (isPageKey) return; // changing month shows "Select a day" until the user picks
  }
  const target = Y + '-' + String(M + 1).padStart(2, '0') + '-' + String(D).padStart(2, '0');
  if (stepped && monthDelta === 0 && target > todayLocal()) return; // future days are disabled, can't step onto them
  if (!isValidLocalDate(target)) return;
  selectStreakDay(target, true);
});

// tabs / dropdowns / activity slide-out
$$('.tab-btn').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
$$('.bottom-btn').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.bottomTab)));

$$('.dropdown-toggle').forEach(btn => btn.addEventListener('click', () => {
  btn.closest('.dropdown-section').classList.toggle('active');
}));

function openActivityPanel() {
  const panel = $('#activityPanel');
  if (!panel) return;
  panel.hidden = false;
  panel.classList.add('active');
  renderActivityLog();
}

function closeActivityPanel() {
  const panel = $('#activityPanel');
  if (!panel) return;
  panel.classList.remove('active');
  panel.hidden = true;
}

$('#feedToggle').addEventListener('click', () => {
  const panel = $('#activityPanel');
  if (!panel) return;
  if (panel.classList.contains('active')) closeActivityPanel();
  else openActivityPanel();
});
$('#activityClose').addEventListener('click', closeActivityPanel);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeActivityPanel();
});
document.addEventListener('click', (e) => {
  const panel = $('#activityPanel');
  if (!panel || !panel.classList.contains('active')) return;
  if (panel.contains(e.target)) return;
  if (e.target.closest && e.target.closest('#feedToggle')) return;
  closeActivityPanel();
});

