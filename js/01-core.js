

const APP_VERSION = '1.5-ux11';
const APP_BUILD_DATE = '2026-12-29';
const STORAGE_KEY = 'dizzac-dashboard-v4';
let state = {
  models: [], router: [], tools: [], creds: [], projects: [], skills: [],
  quests: { main: [], ongoing: [] },
  opportunities: [],
  farms: [],
  sync: {},
  selectedModel: null,
  liveFeed: [],
  widgets: [],        // [{id, type, title, minimized, collapsed, custom}]
  tasks: [],           // 7B-5a living to-do: [{id, title, due, priority, done, doneAt, doing, startedAt, createdAt}]
  activity: { days: [] }, // 7B-5b local activity days (YYYY-MM-DD, max 400)
  activityLog: [],        // what Dylan has done, newest first, max 200
  focusLog: [],        // 7B-5b focus sessions: [{id, taskId, title, start, end}, max 500]
  income: [],          // 7B-5b income entries: [{id, month, amount, source, note, createdAt}, max 500]
  chat: { messages: [], projects: [], currentProject: null, model: 'huihui_ai/qwen2.5-abliterate:14b' },
  dailyIntel: { content: '', lastUpdated: null }
};

const DEFAULT_MODELS = [
  {name:"Nemotron 3 Ultra",provider:"OpenRouter",ctx:"1M",tags:["free","longctx"],free:true},
  {name:"Gemma 4 31B",provider:"OpenRouter",ctx:"32K",tags:["free"],free:true},
  {name:"Gemma 4 26B",provider:"OpenRouter",ctx:"32K",tags:["free"],free:true},
  {name:"Particle-1",provider:"OpenRouter",ctx:"1.05M",tags:["free","longctx"],free:true},
  {name:"Tinsel Alpha",provider:"OpenRouter",ctx:"128K",tags:["free"],free:true},
  {name:"Nemotron 3.5 Super VL",provider:"OpenRouter",ctx:"128K",tags:["free","vision","longctx"],free:true},
  {name:"Qwen 3.8 27B",provider:"Groq",ctx:"32K",tags:["free"],free:true},
  {name:"GPT-OSS 120B",provider:"Groq",ctx:"32K",tags:["free"],free:true,limit:"1k/day"},
  {name:"DeepSeek V4.1 Flash",provider:"Cloudflare",ctx:"32K",tags:["free"],free:true},
  {name:"Gemini 4 Hydrogen",provider:"Google AI Studio",ctx:"1M",tags:["free","longctx"],free:true},
  {name:"Gemini 3.8 Flash",provider:"Google AI Studio",ctx:"1M",tags:["free","longctx"],free:true},
  {name:"huihui qwen2.5-abliterate 14b",provider:"Ollama (local)",ctx:"32K",tags:["local"],free:true},
  {name:"nous-stealth",provider:"Hermes chain",ctx:"128K",tags:["chain"],free:true},
  {name:"space-bunny-alpha",provider:"Hermes chain",ctx:"128K",tags:["chain"],free:true},
];

const DEFAULT_ROUTER = [
  {step:1,name:"nous-stealth / space-bunny-alpha",provider:"Hermes chain",note:"Primary reasoning"},
  {step:3,name:"huihui qwen2.5-abliterate 14b",provider:"Ollama (local)",note:"Local abliterated fallback"},
  {step:4,name:"gemini-2.5-flash",provider:"Google AI Studio",note:"Cloud fallback"},
  {step:5,name:"openrouter free",provider:"OpenRouter",note:"Final fallback"},
];

const DEFAULT_TOOLS = [
  {name:"Tavily",type:"Search",status:"working",note:"API key configured"},
  {name:"Supabase",type:"Database",status:"working",note:"dizzac-life project, dashboard_state"},
  {name:"Groq",type:"Inference",status:"working",note:"qwen3.8-27b, gpt-oss-120b, whisper"},
  {name:"Gemini",type:"Inference",status:"working",note:"2.5 Flash + 4 Hydrogen"},
  {name:"OpenRouter",type:"Inference",status:"working",note:"Free tier models"},
  {name:"Ollama",type:"Local LLM",status:"working",note:"huihui qwen2.5-abliterate 14b"},
  {name:"Docker",type:"Containers",status:"off",note:"Daemon disabled"},
  {name:"StarNet",type:"Agent Station",status:"off",note:"UI is roster source of truth"},
  {name:"Hermes Gateway",type:"Telegram",status:"off",note:"launchctl disabled"},
  {name:"FounderOS",type:"Telegram Bot",status:"off",note:"Voice built, not wired"},
];

const DEFAULT_PROJECTS = [
  {name:"FounderOS",path:"~/Desktop/projects/FounderOS",desc:"18K-line Telegram bot for trades",status:"voice built, not wired"},
  {name:"Hermes Agent",path:"~/.hermes",desc:"Dual profile, 19 skill categories",status:"running"},
  {name:"StarNet",path:"~/Desktop/projects/StarNet",desc:"Agent starter kits, artifact generators",status:"deliverables ready"},
  {name:"Odysseus",path:"~/Desktop/projects/Odysseus",desc:"Full AI platform (Docker, MCP, GPU)",status:"archived"},
  {name:"Dizzac-Workspace",path:"~/Desktop/Dizzac-Workspace",desc:"Crypto monitors, lead gen, docs, plans",status:"active"},
];

const DEFAULT_SKILLS = [
  "hermes-agent","claude-code","codex","opencode","computer-use",
  "local-model-routing","github","systematic-debugging","test-driven-development",
  "spike","simplify-code","requesting-code-review","node-inspect-debugger",
  "python-debugpy","codebase-inspection","inspecting-hermes-desktop-dom",
  "hermes-agent-skill-authoring","dogfood","blocked-page-recovery",
  "claude-design","baoyu-infographic","p5js","humanizer","single-file-html-apps",
  "architecture-diagram","ascii-video","design-md","manim-video","popular-web-designs",
  "songwriting-and-ai-music","excalidraw","arxiv","competitor-news-monitor",
  "grounded-citations","llm-wiki","product-price-monitor","weekly-review-planning",
  "document-to-action-items","meeting-action-items","xlsx","pdf","powerpoint",
  "notion","obsidian","airtable","box","google-workspace","maps",
  "teams-meeting-pipeline","youtube-content","gif-search","songsee",
  "xurl","himalaya","email-inbox-triage","project-agent","llm-council",
  "autonomous-ai-agents","creative","devops","mlops","data-science",
  "smart-home","blockchain","finance","security","mcp","migration",
  "health","gaming","yuanbao"
];

// Personal/business data removed for public release; defaults are empty.
const DEFAULT_MAIN_QUESTS = [];
const DEFAULT_ONGOING = [];
const DEFAULT_OPPORTUNITIES = [];
const DEFAULT_FARMS = [];

// ---------- helpers ----------
function $(s) { return document.querySelector(s); }
function $$(s) { return document.querySelectorAll(s); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function daysBetween(d1, d2) { return Math.floor((d2 - d1) / (1000*60*60*24)); }

function isQuestComplete(q) {
  if (!q) return false;
  if (q.done === true) return true;
  const target = Number(q.target);
  const progress = Number(q.progress);
  return Number.isFinite(target) && Number.isFinite(progress) && progress >= target;
}

// ---------- 7B-5a living to-do: local dates, task parsing, sanitising ----------
function toLocalDateString(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function todayLocal() { return toLocalDateString(new Date()); }
function addLocalDays(dateStr, days) {
  if (!isValidLocalDate(dateStr)) return '';
  const p = dateStr.split('-').map(Number);
  const d = new Date(p[0], p[1] - 1, p[2]);
  d.setDate(d.getDate() + Number(days || 0));
  return toLocalDateString(d);
}
function isValidLocalDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const p = value.split('-').map(Number);
  const d = new Date(p[0], p[1] - 1, p[2]);
  return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2];
}
function isIsoString(value) {
  if (typeof value !== 'string' || !value) return false;
  return Number.isFinite(new Date(value).getTime());
}
function isTaskOverdue(t) {
  return !!t && t.done !== true && !!t.due && t.due < todayLocal();
}
function isTaskDueToday(t) {
  return !!t && t.done !== true && !!t.due && t.due === todayLocal();
}
function isTaskDueWithin(t, days) {
  if (!t || t.done === true || !t.due) return false;
  const today = todayLocal();
  if (t.due < today) return false;
  return t.due <= addLocalDays(today, days);
}
function taskPriorityRank(p) { return p === 'high' ? 0 : p === 'normal' ? 1 : 2; }
function taskCompare(a, b) {
  const aOver = isTaskOverdue(a) ? 1 : 0;
  const bOver = isTaskOverdue(b) ? 1 : 0;
  if (aOver !== bOver) return bOver - aOver;
  const aDue = a.due || '9999-12-31';
  const bDue = b.due || '9999-12-31';
  if (aDue !== bDue) return aDue < bDue ? -1 : 1;
  const pr = taskPriorityRank(a.priority) - taskPriorityRank(b.priority);
  if (pr !== 0) return pr;
  const ac = Date.parse(a.createdAt) || 0;
  const bc = Date.parse(b.createdAt) || 0;
  return ac - bc;
}
function taskSortDone(a, b) {
  const ad = Date.parse(a.doneAt) || 0;
  const bd = Date.parse(b.doneAt) || 0;
  if (ad !== bd) return bd - ad;
  return taskCompare(a, b);
}
function taskDueLabel(t) {
  if (!t || !t.due) return 'No due';
  const today = todayLocal();
  if (t.due === today) return 'Today';
  if (t.due === addLocalDays(today, 1)) return 'Tomorrow';
  if (t.due < today) {
    const days = Math.round((new Date(today + 'T00:00:00') - new Date(t.due + 'T00:00:00')) / 86400000);
    return days + (days === 1 ? ' day overdue' : ' days overdue');
  }
  return new Date(t.due + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
function parseTaskInput(raw) {
  let text = String(raw == null ? '' : raw).trim();
  let priority = 'normal';
  let priorityFromText = false;
  let due = '';
  let dueFromText = false;
  if (text.startsWith('!')) {
    priority = 'high';
    priorityFromText = true;
    text = text.slice(1).trim();
  }
  const m = text.match(/\s+(today|tomorrow)$/i);
  if (m) {
    due = m[1].toLowerCase() === 'today' ? todayLocal() : addLocalDays(todayLocal(), 1);
    dueFromText = true;
    text = text.slice(0, m.index).trim();
  }
  text = text.slice(0, 200).trim();
  return { title: text, due, priority, priorityFromText, dueFromText };
}
function newTaskId() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  } catch (e) { /* fall through */ }
  return 'task-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
function createTask(data) {
  const d = data || {};
  return {
    id: newTaskId(),
    title: String(d.title == null ? '' : d.title).trim().slice(0, 200),
    due: isValidLocalDate(d.due) ? d.due : '',
    priority: ['high', 'normal', 'low'].includes(d.priority) ? d.priority : 'normal',
    done: false,
    doneAt: '',
    doing: false,
    startedAt: '',
    createdAt: new Date().toISOString()
  };
}
function sanitizeTask(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!id) return null;
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 200) : '';
  if (!title) return null;
  const priority = raw.priority === undefined ? 'normal' : (raw.priority === 'high' || raw.priority === 'normal' || raw.priority === 'low' ? raw.priority : null);
  if (!priority) return null;
  const due = raw.due === undefined || raw.due === null ? '' : String(raw.due);
  if (due !== '' && !isValidLocalDate(due)) return null;
  if (typeof raw.done !== 'boolean') return null;
  if (typeof raw.doing !== 'boolean') return null;
  if (typeof raw.doneAt !== 'string') return null;
  if (raw.doneAt !== '' && !isIsoString(raw.doneAt)) return null;
  if (typeof raw.startedAt !== 'string') return null;
  if (raw.startedAt !== '' && !isIsoString(raw.startedAt)) return null;
  if (typeof raw.createdAt !== 'string' || !raw.createdAt || !isIsoString(raw.createdAt)) return null;
  return { id, title, due, priority, done: raw.done, doneAt: raw.doneAt, doing: raw.doing, startedAt: raw.startedAt, createdAt: raw.createdAt };
}
function normalizeTasks(value) {
  if (!Array.isArray(value)) return [];
  return value.map(sanitizeTask).filter(Boolean);
}

// ---------- 7B-5b totals data: local dates, activity, focus union, income, streak ----------
function normalizeActivityDays(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const days = [];
  for (const raw of value) {
    if (typeof raw !== 'string') continue;
    const d = raw.trim();
    if (!isValidLocalDate(d) || seen.has(d)) continue;
    seen.add(d);
    days.push(d);
  }
  days.sort();
  return days.slice(-400);
}

function normalizeActivity(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { days: [] };
  return { days: normalizeActivityDays(value.days) };
}

const ACTIVITY_LOG_MAX = 200;
function normalizeActivityLog(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const at = (typeof raw.at === 'string' && isIsoString(raw.at)) ? raw.at
      : (typeof raw.time === 'string' && isIsoString(raw.time) ? raw.time : '');
    if (!at) continue;
    const id = (typeof raw.id === 'string' && raw.id) ? raw.id : ('act_' + Math.random().toString(36).slice(2, 10));
    if (seen.has(id)) continue;
    seen.add(id);
    const type = typeof raw.type === 'string' ? raw.type.slice(0, 40) : 'note';
    const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 200) : '';
    if (!title) continue;
    const detail = typeof raw.detail === 'string' ? raw.detail.slice(0, 500) : '';
    out.push({ id, at, type, title, detail });
  }
  out.sort((a, b) => new Date(b.at) - new Date(a.at));
  return out.slice(0, ACTIVITY_LOG_MAX);
}
function addActivityLog(type, title, detail = '') {
  if (!Array.isArray(state.activityLog)) state.activityLog = [];
  const entry = {
    id: 'act_' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10),
    at: new Date().toISOString(),
    type: String(type || 'note').slice(0, 40),
    title: String(title || '').slice(0, 200),
    detail: String(detail || '').slice(0, 500)
  };
  state.activityLog.unshift(entry);
  if (state.activityLog.length > ACTIVITY_LOG_MAX) state.activityLog.length = ACTIVITY_LOG_MAX;
  if (typeof renderActivityLog === 'function') renderActivityLog();
  return entry;
}
function logActivity(type, title, detail = '') {
  return addActivityLog(type, title, detail);
}

function normalizeFocusEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!id) return null;
  if (typeof raw.taskId !== 'string' || !raw.taskId) return null;
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 100) : '';
  if (!title) return null;
  if (!isIsoString(raw.start) || !isIsoString(raw.end)) return null;
  const startMs = new Date(raw.start).getTime();
  const endMs = new Date(raw.end).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
  if (endMs <= startMs) return null;
  if (endMs - startMs < 60000) return null;
  const cappedEnd = Math.min(endMs, startMs + 4 * 60 * 60 * 1000);
  return { id, taskId: raw.taskId, title, start: new Date(startMs).toISOString(), end: new Date(cappedEnd).toISOString() };
}

function normalizeFocusLog(value) {
  if (!Array.isArray(value)) return [];
  return value.map(normalizeFocusEntry).filter(Boolean).slice(-500);
}

function normalizeIncomeEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!id) return null;
  const month = typeof raw.month === 'string' ? raw.month : '';
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
  if (typeof raw.amount !== 'number' || !Number.isFinite(raw.amount)) return null;
  const amount = Math.min(10000000, Math.max(0, raw.amount));
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  const source = raw.source === undefined || raw.source === null ? '' : (typeof raw.source === 'string' ? raw.source.slice(0, 40) : null);
  if (source === null) return null;
  const note = raw.note === undefined || raw.note === null ? '' : (typeof raw.note === 'string' ? raw.note.slice(0, 60) : null);
  if (note === null) return null;
  if (typeof raw.createdAt !== 'string' || !isIsoString(raw.createdAt)) return null;
  return { id, month, amount: rounded, source, note, createdAt: raw.createdAt };
}

function normalizeIncome(value) {
  if (!Array.isArray(value)) return [];
  return value.map(normalizeIncomeEntry).filter(Boolean).slice(-500);
}

