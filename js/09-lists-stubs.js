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
  const html = content ? content.replace(/\n/g, '<br>') : '<span style="color:var(--muted)">No daily intel yet.</span>';
  if ($('#dailyIntelContentMore')) $('#dailyIntelContentMore').innerHTML = html;
  if ($('#intelUpdatedMore')) $('#intelUpdatedMore').textContent = updated ? new Date(updated).toLocaleString() : 'Never';
}

// ---------- chat with local model ----------
// ---------- wiring ----------
$('#addQuestBtn').addEventListener('click', () => {
  const title = $('#newQuestTitle').value.trim();
  const type = $('#newQuestType').value;
  const target = parseInt($('#newQuestTarget').value) || 1;
  const progress = parseInt($('#newQuestProgress').value) || 0;
  if (!title) { showToast('Enter a title.', 'error'); return; }
  const q = { id: Date.now(), title, kind: type, progress: Math.min(progress, target), target, deadline: 'ongoing', unit: type === 'ongoing' ? 'done' : 'units', steps: [] };
  if (type === 'main') state.quests.main.push(q); else state.quests.ongoing.push(q);
  saveState(); renderQuests(); renderToday();
  addFeedItem('quest', `Quest added: ${title}`);
  showToast('Quest added. Open it to add steps.', 'success');
  $('#newQuestTitle').value = '';
});

$('#addOppBtn').addEventListener('click', () => {
  const title = $('#newOppTitle').value.trim();
  const type = $('#newOppType').value;
  const time = $('#newOppTime').value.trim() || '—';
  const value = parseInt($('#newOppValue').value) || 0;
  const priority = $('#newOppPriority').value;
  const expiry = $('#newOppExpiry').value;
  if (!title) { showToast('Enter a title.', 'error'); return; }
  if (type === 'expiring' && !expiry) { showToast('Pick an expiry for a time-limited opportunity.', 'error'); return; }
  const o = { id: Date.now(), title, type, time, outcome: value, priority, need: '—', desc: '', expiresAt: type === 'expiring' ? new Date(expiry).toISOString() : null };
  state.opportunities.push(o);
  saveState(); renderOpportunities();
  addFeedItem('opp', `Opportunity added: ${title}`);
  showToast('Opportunity added.', 'success');
  $('#newOppTitle').value = '';
});


$('#saveBtn').addEventListener('click', async () => { await saveState(); showToast('Saved (cloud + local)', 'success'); });
$('#syncBtn').addEventListener('click', () => { state.sync.lastSync = new Date().toISOString(); saveState(); renderToday(); showToast('Synced', 'success'); });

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

// tabs / dropdowns / feed popout
$$('.tab-btn').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

$$('.dropdown-toggle').forEach(btn => btn.addEventListener('click', () => {
  btn.closest('.dropdown-section').classList.toggle('active');
}));

$('#feedToggle').addEventListener('click', () => {
  const pop = $('#feedPopout');
  if (!pop) return;
  const willOpen = !pop.classList.contains('active');
  if (willOpen) {
    pop.classList.add('active');
    setFeedSeen();
  } else {
    pop.classList.remove('active');
  }
  updateBadges();
});
$('#feedClose').addEventListener('click', () => {
  $('#feedPopout').classList.remove('active');
  updateBadges();
});

