// --- left navigation drawer ---
let drawerCloseTimer = null;

function openDrawer() {
  const overlay = $('#drawerOverlay');
  const drawer = $('#navDrawer');
  const toggle = $('#drawerToggle');
  if (!overlay || !drawer || !toggle) return;
  clearTimeout(drawerCloseTimer);
  overlay.hidden = false;
  drawer.hidden = false;
  // force a reflow so the slide-in transition plays from the closed position
  void drawer.offsetWidth;
  overlay.classList.add('open');
  drawer.classList.add('open');
  toggle.setAttribute('aria-expanded', 'true');
  const first = drawer.querySelector('.drawer-item') || drawer.querySelector('#drawerClose');
  if (first) first.focus();
}

function closeDrawer(returnFocus = true) {
  const overlay = $('#drawerOverlay');
  const drawer = $('#navDrawer');
  const toggle = $('#drawerToggle');
  if (!overlay || !drawer || !toggle) return;
  overlay.classList.remove('open');
  drawer.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  clearTimeout(drawerCloseTimer);
  drawerCloseTimer = setTimeout(() => {
    overlay.hidden = true;
    drawer.hidden = true;
  }, 240);
  if (returnFocus) toggle.focus();
}

$('#drawerToggle').addEventListener('click', () => {
  const drawer = $('#navDrawer');
  if (drawer && !drawer.hidden) closeDrawer();
  else openDrawer();
});
$('#drawerClose').addEventListener('click', () => closeDrawer());
$('#drawerOverlay').addEventListener('click', () => closeDrawer());
$$('.drawer-item').forEach(btn => btn.addEventListener('click', () => {
  const name = btn.dataset.drawerTab;
  if (name) switchTab(name);
  closeDrawer();
}));
$('#drawerTheme').addEventListener('click', () => {
  const headerTheme = $('#themeToggle');
  if (headerTheme) headerTheme.click();
  closeDrawer();
});
$('#drawerLogout').addEventListener('click', () => {
  clearStatusTimer();
  const headerLogout = $('#logoutBtn');
  if (headerLogout) headerLogout.click();
  closeDrawer();
});

document.addEventListener('keydown', e => {
  const drawer = $('#navDrawer');
  if (!drawer || drawer.hidden) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeDrawer();
    return;
  }
  if (e.key === 'Tab') {
    const focusables = Array.from(drawer.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(el => !el.disabled && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});

// --- widgets tray (iPhone-style: nothing on the home screen until you ask) ---
function openWidgetsTray() {
  const tray = $('#widgetsTray');
  if (!tray) return;
  tray.classList.add('open');
  updateTrayCount();
}
function closeWidgetsTray() {
  const tray = $('#widgetsTray');
  if (tray) tray.classList.remove('open');
}
function updateTrayCount() {
  const el = $('#trayCount');
  if (el) el.textContent = state.widgets.length + (state.widgets.length === 1 ? ' widget' : ' widgets');
}
$('#widgetsToggle').addEventListener('click', openWidgetsTray);
$('#trayClose').addEventListener('click', closeWidgetsTray);
$('#addWidgetFromHome').addEventListener('click', openWidgetsTray);
$$('.tw-item').forEach(btn => btn.addEventListener('click', () => {
  addWidget(btn.dataset.addWidget);
  updateTrayCount();
}));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeWidgetsTray(); });

// --- drag to reorder + resize widgets inside the tray/home grid ---
function makeWidgetMovable() {
  $$('#widgetsGrid .widget').forEach(card => {
    if (card.dataset.movable === '1') return;
    card.dataset.movable = '1';
    card.style.cursor = 'grab';
    card.addEventListener('pointerdown', e => {
      if (e.target.closest('button, input, textarea, select')) return;
      const grid = $('#widgetsGrid');
      if (!grid) return;
      const cards = [...grid.children];
      const startX = e.clientX, startY = e.clientY;
      const startOrder = cards.indexOf(card);
      const startW = card.offsetWidth, startH = card.offsetHeight;
      let dragging = false;
      const onMove = ev => {
        if (Math.abs(ev.clientX - startX) < 3 && Math.abs(ev.clientY - startY) < 3) return;
        if (!dragging) {
          dragging = true;
          card.style.position = 'fixed';
          card.style.zIndex = '600';
          card.style.width = startW + 'px';
          card.style.height = startH + 'px';
          card.style.left = card.offsetLeft + 'px';
          card.style.top = card.offsetTop + 'px';
          card.style.margin = '0';
          card.style.boxShadow = '0 24px 64px rgba(16,24,40,0.28)';
        }
        // vertical resize while dragging
        card.style.height = Math.max(120, startH + (ev.clientY - startY)) + 'px';
      };
      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        if (!dragging) return;
        // measure new order from visual position: approximate by reading current index
        const idx = cards.indexOf(card);
        if (idx >= 0 && idx !== startOrder) {
          const moved = state.widgets[startOrder];
          state.widgets.splice(startOrder, 1);
          state.widgets.splice(idx, 0, moved);
          saveState();
          renderWidgets();
          return;
        }
        saveState();
        renderWidgets();
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    });
  });
}

// re-run after every render so newly added cards are draggable
const _renderWidgets = renderWidgets;
renderWidgets = function() {
  _renderWidgets();
  makeWidgetMovable();
  updateTrayCount();
};

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-hermes-send]');
  if (!btn) return;
  const prompt = btn.getAttribute('data-hermes-send');
  if (window.hermes && window.hermes.send) window.hermes.send(prompt);
  else if (window.parent?.hermes?.send) window.parent.hermes.send(prompt);
  else navigator.clipboard.writeText(prompt) && showToast('Prompt copied. Paste in Hermes chat.', 'info');
});

// tick: update countdowns + today every 30s
setInterval(() => { renderOpportunities(); renderToday(); }, 30000);

// ---------- 7B-5a to-do wiring ----------
const quickAddInput = $('#quickAddInput');
if (quickAddInput) {
  quickAddInput.addEventListener('focus', () => { const m = $('#quickAddMeta'); if (m) m.hidden = false; });
  quickAddInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); addTaskFromQuickAdd(); }
  });
}
const quickAddBtn = $('#quickAddBtn');
if (quickAddBtn) quickAddBtn.addEventListener('click', addTaskFromQuickAdd);
const todoList = $('#homeTodoList');
if (todoList) {
  todoList.addEventListener('click', e => {
    const btn = e.target.closest && e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'toggle-done') setTaskDone(id, true);
    else if (action === 'toggle-doing') toggleTaskDoing(id);
    else if (action === 'edit') startTaskEdit(id);
    else if (action === 'delete') deleteTask(id);
    else if (action === 'save-edit') saveTaskEdit(id);
    else if (action === 'cancel-edit') cancelTaskEdit();
    else if (action === 'undo-done') undoDoneTask(id);
    else if (action === 'open-goal') openGoalRow(id);
    else if (action === 'open-opp') openOfferRow(id);
    else if (action === 'show-later') { todoLaterExpanded = !todoLaterExpanded; renderHomeTodo(); }
  });
  todoList.addEventListener('keydown', e => {
    if (!todoEditingId) return;
    const editor = e.target.closest && e.target.closest('.todo-editing');
    if (!editor) return;
    if (e.key === 'Escape') { e.preventDefault(); cancelTaskEdit(); }
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); saveTaskEdit(todoEditingId); }
  });
  todoList.addEventListener('focusout', e => {
    if (!todoEditingId || todoEditCancelled) return;
    const editor = e.target.closest && e.target.closest('.todo-editing');
    if (!editor) return;
    if (e.relatedTarget && editor.contains(e.relatedTarget)) return;
    saveTaskEdit(todoEditingId);
  });
}
document.addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  const modal = $('#modalOverlay');
  if (modal && modal.classList.contains('active')) return;
  const drawer = $('#navDrawer');
  if (drawer && (!drawer.hidden || drawer.classList.contains('open'))) return;
  if (document.body.classList.contains('logged-out')) return;
  if (!$('#tab-home') || !$('#tab-home').classList.contains('active')) switchTab('home');
  renderHomeTodo();
  const input = $('#quickAddInput');
  if (input) {
    input.focus();
    input.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
});

let lastHomeTodoDay = todayLocal();
setInterval(() => {
  const d = todayLocal();
  if (d === lastHomeTodoDay) return;
  lastHomeTodoDay = d;
  if (!todoEditingId) renderHomeTodo();
  renderToday();
}, 30000);

