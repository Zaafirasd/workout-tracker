/* Personal Workout Tracker — single user, localStorage only, no network at runtime. */
'use strict';

/* ============================================================
   1. Seed data (copied to localStorage on first run, editable after)
   ============================================================ */

const weeklyPlan = {
  day1: {
    title: "Push + Core",
    warmup: "Jumping jacks 30s, arm circles x20, bodyweight squats x10, torso twists x20, cat-cow x10",
    exercises: [
      { name: "Push-ups", sets: 3, target: "max reps (start ~5-8)" },
      { name: "Shoulder press (dumbbells)", sets: 3, target: "10-12 reps" },
      { name: "Bicep curls", sets: 3, target: "12-15 reps" },
      { name: "Glute bridges", sets: 3, target: "15 reps" },
      { name: "Plank", sets: 3, target: "hold to failure" },
      { name: "Bicycle crunches", sets: 3, target: "15-20 reps each side" }
    ]
  },
  day2: {
    title: "Fat-Burn Circuit A",
    format: "3-4 rounds, 40s work / 20s rest between moves, 1 min rest between rounds",
    exercises: [
      { name: "Jumping jacks" },
      { name: "Bodyweight squats" },
      { name: "Mountain climbers" },
      { name: "High knees" },
      { name: "Plank shoulder taps" }
    ]
  },
  day3: {
    title: "Legs + Glutes + Core (pelvic tilt focus)",
    exercises: [
      { name: "Kettlebell goblet squat", sets: 3, target: "12-15 reps" },
      { name: "Kettlebell Romanian deadlift (RDL)", sets: 3, target: "12 reps" },
      { name: "Reverse lunges", sets: 3, target: "10 reps each leg" },
      { name: "Kettlebell swings", sets: 3, target: "15-20 reps" },
      { name: "Bird dog", sets: 3, target: "10 reps each side" },
      { name: "Side plank", sets: 3, target: "20-30 sec each side" }
    ]
  },
  day4: {
    title: "Mobility / Recovery",
    exercises: [
      { name: "Hip flexor stretch", sets: 1, target: "30-45 sec each side" },
      { name: "Cat-cow", sets: 1, target: "10 reps" },
      { name: "Child's pose", sets: 1, target: "30 sec" },
      { name: "Hamstring stretch", sets: 1, target: "30 sec each side" },
      { name: "Glute bridge hold", sets: 2, target: "30 sec" },
      { name: "Chest opener stretch", sets: 1, target: "30 sec" }
    ]
  },
  day5: {
    title: "Back + Arms + Core",
    exercises: [
      { name: "Bent-over row", sets: 3, target: "12 reps each arm" },
      { name: "Superman back extensions", sets: 3, target: "12-15 reps" },
      { name: "Hammer curls", sets: 3, target: "12 reps" },
      { name: "Overhead tricep extension", sets: 3, target: "12 reps" },
      { name: "Leg raises", sets: 3, target: "12-15 reps" },
      { name: "Russian twists", sets: 3, target: "20 total" }
    ]
  },
  day6: {
    title: "Fat-Burn Circuit B (swap for basketball once started)",
    format: "3-4 rounds, 40s work / 20s rest",
    exercises: [
      { name: "Burpees (step back if needed)" },
      { name: "Squat jumps (or regular squats)" },
      { name: "Kettlebell swings" },
      { name: "Plank" },
      { name: "High knees" }
    ]
  },
  day7: {
    title: "Rest",
    exercises: [
      { name: "Light walk + 5 min stretch only" }
    ]
  }
};

const dailyRoutine = {
  title: "Daily Corrective Routine (do every day, any cycle day)",
  note: "Core fix for anterior pelvic tilt — do this even on rest days",
  exercises: [
    { name: "Posterior pelvic tilt (lying, knees bent, flatten lower back to floor)", sets: 2, target: "15 reps, hold 3-5 sec each" },
    { name: "Posterior pelvic tilt (standing, tuck hips under)", sets: 2, target: "15 reps" },
    { name: "Hip flexor stretch", sets: 1, target: "30-45 sec each side" },
    { name: "Glute bridge hold", sets: 2, target: "30 sec" },
    { name: "Cat-cow", sets: 1, target: "10 reps" },
    { name: "Child's pose", sets: 1, target: "30 sec" }
  ]
};

const targetDate = "2026-10-24";      // primary goal
const stretchGoalDate = "2026-12-28"; // real goal

const DAY_KEYS = ["day1", "day2", "day3", "day4", "day5", "day6", "day7"];

/* ============================================================
   2. Storage
   ============================================================ */

const K = {
  settings: 'wt.settings',
  plan:     'wt.plan',
  routine:  'wt.routine',
  logs:     'wt.logs'
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (e) {
    console.warn('read failed', key, e);
    return fallback;
  }
}
function write(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch (e) {
    toast('Could not save — storage full or blocked');
    console.warn('write failed', key, e);
    return false;
  }
}

/* Circuit days ship without sets/target — give them sane, editable defaults. */
function normalizePlan(src) {
  const out = {};
  DAY_KEYS.forEach(k => {
    const d = src[k];
    out[k] = {
      title: d.title,
      warmup: d.warmup || '',
      format: d.format || '',
      exercises: d.exercises.map(ex => ({
        name: ex.name,
        sets: typeof ex.sets === 'number' ? ex.sets : (d.format ? 4 : 1),
        target: ex.target || (d.format ? '40s work / 20s rest' : '')
      }))
    };
  });
  return out;
}
function normalizeRoutine(src) {
  return {
    title: src.title,
    note: src.note || '',
    exercises: src.exercises.map(ex => ({
      name: ex.name,
      sets: typeof ex.sets === 'number' ? ex.sets : 1,
      target: ex.target || ''
    }))
  };
}

let settings = read(K.settings, null);
let plan     = read(K.plan, null)    || normalizePlan(weeklyPlan);
let routine  = read(K.routine, null) || normalizeRoutine(dailyRoutine);
let logs     = read(K.logs, {})      || {};

/* Guard against a partially-written or older plan shape. */
if (!plan || DAY_KEYS.some(k => !plan[k] || !Array.isArray(plan[k].exercises))) plan = normalizePlan(weeklyPlan);
if (!routine || !Array.isArray(routine.exercises)) routine = normalizeRoutine(dailyRoutine);

/* Seed the editable copy on first run so it's yours from the very first launch. */
if (localStorage.getItem(K.plan) === null) write(K.plan, plan);
if (localStorage.getItem(K.routine) === null) write(K.routine, routine);

const savePlan     = () => write(K.plan, plan);
const saveRoutine  = () => write(K.routine, routine);
const saveSettings = () => write(K.settings, settings);
function saveLogs() {
  // Drop entries that hold no information so history/streaks stay honest.
  Object.keys(logs).forEach(d => { if (statusOf(logs[d]) === 'none') delete logs[d]; });
  write(K.logs, logs);
}

/* ============================================================
   3. Dates
   ============================================================ */

const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => keyOf(new Date());

/* Whole-day difference, immune to DST shifts. */
function daysBetween(aKey, bKey) {
  const a = parseKey(aKey), b = parseKey(bKey);
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
     Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000
  );
}
function shiftKey(k, days) {
  const d = parseKey(k);
  d.setDate(d.getDate() + days);
  return keyOf(d);
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
            'August', 'September', 'October', 'November', 'December'];

function longDate(k) {
  const d = parseKey(k);
  return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}
function shortDate(k) {
  const d = parseKey(k);
  return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()].slice(0, 3)}`;
}

/* Which rotation day does a given date fall on? */
function dayNumFor(dateKey) {
  if (!settings) return 1;
  const offset = daysBetween(settings.startDate, dateKey) + (settings.startDay - 1);
  return ((offset % 7) + 7) % 7 + 1;
}
const dayKeyFor = dateKey => DAY_KEYS[dayNumFor(dateKey) - 1];

/* ============================================================
   4. Log helpers
   ============================================================
   Log shape:  logs[dateKey] = { d: <rotation day>, e: { <exId>: { s:[bool], v:[num|null] } }, c: <complete> }
   Exercise ids: "p:day3:2" (plan) or "r:4" (daily routine) — stable, since
   exercises are never added or removed, only their targets are editable.
*/

function exId(scope, dayKey, i) { return scope === 'r' ? `r:${i}` : `p:${dayKey}:${i}`; }

function exFromId(id) {
  const parts = id.split(':');
  if (parts[0] === 'r') return routine.exercises[Number(parts[1])] || null;
  const d = plan[parts[1]];
  return d ? (d.exercises[Number(parts[2])] || null) : null;
}

function getLog(dateKey, create) {
  let l = logs[dateKey];
  if (!l && create) {
    l = { d: dayNumFor(dateKey), e: {}, c: false };
    logs[dateKey] = l;
  }
  return l;
}
function getEntry(log, id, create) {
  let e = log.e[id];
  if (!e && create) { e = { s: [], v: [] }; log.e[id] = e; }
  return e;
}

function statusOf(log) {
  if (!log) return 'none';
  if (log.c) return 'done';
  const any = Object.values(log.e || {}).some(e =>
    (e.s || []).some(Boolean) || (e.v || []).some(v => v !== null && v !== undefined && v !== '')
  );
  return any ? 'partial' : 'none';
}
const statusFor = dateKey => statusOf(logs[dateKey]);

/* Every exercise scheduled on a date = that day's plan + the always-on routine. */
function scheduleFor(dateKey) {
  const dk = dayKeyFor(dateKey);
  const items = [];
  plan[dk].exercises.forEach((ex, i) => items.push({ id: exId('p', dk, i), ex }));
  routine.exercises.forEach((ex, i) => items.push({ id: exId('r', null, i), ex }));
  return items;
}

function progressFor(dateKey) {
  const log = logs[dateKey];
  let total = 0, done = 0;
  scheduleFor(dateKey).forEach(({ id, ex }) => {
    const n = Math.max(1, ex.sets || 1);
    total += n;
    const e = log && log.e[id];
    if (e) for (let i = 0; i < n; i++) if (e.s[i]) done++;
  });
  return { done, total, pct: total ? Math.round(done / total * 100) : 0 };
}

/* Consecutive logged days. Today not being logged yet doesn't break the streak. */
function currentStreak() {
  let cursor = todayKey();
  if (statusFor(cursor) === 'none') cursor = shiftKey(cursor, -1);
  let n = 0;
  while (statusFor(cursor) !== 'none') { n++; cursor = shiftKey(cursor, -1); }
  return n;
}
const totalLogged = () => Object.keys(logs).filter(d => statusFor(d) !== 'none').length;

/* ============================================================
   5. Misc UI helpers
   ============================================================ */

const $ = sel => document.querySelector(sel);
const view = $('#view');

function esc(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 1900);
}
function buzz(ms) {
  if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }
}

/* ============================================================
   6. App state
   ============================================================ */

let tab = 'today';
let viewDate = todayKey();          // the date shown in the Today tab
let editingId = null;               // exercise card currently in target-edit mode
let calMonth = new Date().getMonth();
let calYear  = new Date().getFullYear();
let trendPick = null;               // exercise name selected in Trends
let openAcc = null;                 // expanded accordion in Settings

/* ============================================================
   7. Header
   ============================================================ */

function renderHeader() {
  const isToday = viewDate === todayKey();
  const dn = dayNumFor(viewDate);
  const day = plan[DAY_KEYS[dn - 1]];

  $('#top-date').textContent = (isToday ? 'Today · ' : '') + longDate(viewDate);
  $('#top-title').textContent = tab === 'today'
    ? `Day ${dn} — ${day.title}`
    : ({ history: 'History', trends: 'Trends', settings: 'Settings' })[tab];

  const s = currentStreak();
  const st = $('#streak');
  st.className = 'streak' + (s ? '' : ' cold');
  st.innerHTML = `<b>${s}</b><span>${s === 1 ? 'day' : 'days'}</span>`;

  $('#countdowns').innerHTML = [
    countdownChip(targetDate, 'Goal · 24 Oct 26'),
    countdownChip(stretchGoalDate, 'Real goal · 28 Dec 26')
  ].join('');
}

function countdownChip(dateStr, label) {
  const left = daysBetween(todayKey(), dateStr);
  const reached = left <= 0;
  const n = reached ? 'Reached ✓' : `${left} ${left === 1 ? 'day' : 'days'}`;
  return `<div class="cd${reached ? ' reached' : ''}">
    <div class="cd-n">${n}</div><div class="cd-l">${esc(label)}</div></div>`;
}

/* ============================================================
   8. Today view
   ============================================================ */

function renderToday() {
  const dk = dayKeyFor(viewDate);
  const day = plan[dk];
  const log = logs[viewDate];
  const isToday = viewDate === todayKey();
  const isFuture = daysBetween(todayKey(), viewDate) > 0;
  let h = '';

  if (!isToday) {
    h += `<div class="banner">
      <span>Viewing ${esc(shortDate(viewDate))} · Day ${dayNumFor(viewDate)}${isFuture ? ' (upcoming)' : ''}</span>
      <button data-act="go-today">Back to today</button></div>`;
  }

  if (day.warmup) h += `<div class="note"><b>Warm-up:</b> ${esc(day.warmup)}</div>`;
  if (day.format) h += `<div class="note"><b>Format:</b> ${esc(day.format)}</div>`;

  h += `<div class="section-head"><h2>Day ${dayNumFor(viewDate)} — ${esc(day.title)}</h2>
        <span class="hint">${day.exercises.length} exercises</span></div>`;
  day.exercises.forEach((ex, i) => { h += card(exId('p', dk, i), ex, log); });

  h += `<div class="section-head"><h2>Daily routine</h2><span class="hint">every day</span></div>`;
  h += `<div class="note">${esc(routine.note)}</div>`;
  routine.exercises.forEach((ex, i) => { h += card(exId('r', null, i), ex, log); });

  const p = progressFor(viewDate);
  const done = !!(log && log.c);
  h += `<div class="progress-wrap">
      <div class="progress-top"><span>${p.done} of ${p.total} sets</span><span>${p.pct}%</span></div>
      <div class="bar"><i style="width:${p.pct}%"></i></div>
    </div>
    <button class="btn btn-lg complete-btn ${done ? 'is-done' : 'btn-primary'}" data-act="toggle-complete">
      ${done ? 'Day complete ✓ — tap to undo' : 'Mark day complete'}
    </button>`;

  view.innerHTML = h;
}

function card(id, ex, log) {
  const n = Math.max(1, ex.sets || 1);
  const e = log && log.e[id];
  let checked = 0;
  for (let i = 0; i < n; i++) if (e && e.s[i]) checked++;
  const full = checked === n;

  if (editingId === id) {
    return `<div class="card">
      <div class="card-top"><div class="card-name">${esc(ex.name)}</div></div>
      <div class="edit-row">
        <input class="input edit-sets" type="number" min="1" max="20" inputmode="numeric"
               value="${n}" data-role="sets" aria-label="Sets">
        <input class="input edit-target" type="text" value="${esc(ex.target || '')}"
               placeholder="e.g. 12-15 reps" data-role="target" aria-label="Target">
      </div>
      <div class="edit-actions">
        <button class="btn btn-primary" data-act="save-target" data-id="${id}">Save</button>
        <button class="btn btn-ghost" data-act="cancel-target">Cancel</button>
      </div>
    </div>`;
  }

  let sets = '';
  for (let i = 0; i < n; i++) {
    const on = !!(e && e.s[i]);
    const v = e && e.v[i] != null ? e.v[i] : '';
    sets += `<div class="set">
      <button class="set-btn${on ? ' on' : ''}" data-act="set" data-id="${id}" data-i="${i}"
              aria-pressed="${on}" aria-label="Set ${i + 1}"><span>${i + 1}</span></button>
      <input class="set-val" type="number" inputmode="decimal" step="any" min="0" placeholder="–"
             value="${v}" data-act="val" data-id="${id}" data-i="${i}" aria-label="Actual for set ${i + 1}">
    </div>`;
  }

  return `<div class="card${full ? ' done' : ''}">
    <div class="card-top">
      <div class="card-name">${esc(ex.name)}
        <div class="card-target">${n} × <em>${esc(ex.target || 'as able')}</em></div>
      </div>
      <button class="icon-btn" data-act="edit-target" data-id="${id}" aria-label="Edit target">
        <svg viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M14.5 6.5l3 3"/></svg>
      </button>
    </div>
    <div class="sets">${sets}</div>
  </div>`;
}

/* --- Today actions --- */

function toggleSet(id, i) {
  const log = getLog(viewDate, true);
  const e = getEntry(log, id, true);
  e.s[i] = !e.s[i];
  buzz(e.s[i] ? 12 : 0);

  // Everything ticked off? Call the day done automatically.
  const p = progressFor(viewDate);
  if (p.total && p.done === p.total && !log.c) {
    log.c = true;
    toast('All sets done — day complete');
  }
  saveLogs();
  renderAll();
}

function setValue(id, i, raw) {
  const log = getLog(viewDate, true);
  const e = getEntry(log, id, true);
  const num = parseFloat(raw);
  e.v[i] = (raw === '' || isNaN(num)) ? null : num;
  if (e.v[i] !== null && !e.s[i]) e.s[i] = true;   // typing a number implies the set happened
  saveLogs();
}

function toggleComplete() {
  const log = getLog(viewDate, true);
  log.c = !log.c;
  buzz(log.c ? 25 : 0);
  toast(log.c ? 'Day marked complete' : 'Completion cleared');
  saveLogs();
  renderAll();
}

function saveTarget(id, sets, target) {
  const n = Math.min(20, Math.max(1, parseInt(sets, 10) || 1));
  const parts = id.split(':');
  const ex = parts[0] === 'r'
    ? routine.exercises[Number(parts[1])]
    : plan[parts[1]].exercises[Number(parts[2])];
  if (!ex) return;
  ex.sets = n;
  ex.target = target.trim();
  if (parts[0] === 'r') saveRoutine(); else savePlan();
  editingId = null;
  toast('Target updated');
  renderAll();
}

/* ============================================================
   9. History view
   ============================================================ */

function renderHistory() {
  const first = new Date(calYear, calMonth, 1);
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;            // Monday-first grid
  const tk = todayKey();
  const atCurrentMonth = calYear === new Date().getFullYear() && calMonth === new Date().getMonth();

  let cells = '';
  for (let i = 0; i < lead; i++) cells += `<div class="cell blank"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const k = `${calYear}-${pad(calMonth + 1)}-${pad(d)}`;
    const st = statusFor(k);
    const future = daysBetween(tk, k) > 0;
    cells += `<button class="cell ${st}${future ? ' future' : ''}${k === tk ? ' today' : ''}"
      data-act="pick-date" data-date="${k}" ${future ? 'disabled' : ''}
      aria-label="${longDate(k)}">${d}<i class="dot"></i></button>`;
  }

  // Most recent logged days, newest first.
  const recent = Object.keys(logs)
    .filter(k => statusFor(k) !== 'none')
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 30);

  let list = recent.map(k => {
    const st = statusFor(k);
    const p = progressFor(k);
    const dn = (logs[k] && logs[k].d) || dayNumFor(k);
    return `<button class="list-row ${st}" data-act="pick-date" data-date="${k}">
      <i class="dot"></i>
      <div class="lr-main">
        <div class="lr-t">${esc(shortDate(k))}</div>
        <div class="lr-s">Day ${dn} — ${esc(plan[DAY_KEYS[dn - 1]].title)}</div>
      </div>
      <div class="lr-r">${p.done}/${p.total}</div>
    </button>`;
  }).join('');
  if (!recent.length) list = `<div class="empty">Nothing logged yet. Tick off a set on the Today tab and it'll show up here.</div>`;

  view.innerHTML = `
    <div class="cal-head">
      <button class="cal-nav" data-act="cal" data-dir="-1" aria-label="Previous month">
        <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="m">${MO[calMonth]} ${calYear}</div>
      <button class="cal-nav" data-act="cal" data-dir="1" aria-label="Next month" ${atCurrentMonth ? 'disabled' : ''}>
        <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
    <div class="dow"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
    <div class="grid">${cells}</div>
    <div class="legend">
      <span><i style="background:var(--accent)"></i>Done</span>
      <span><i style="background:var(--warn)"></i>Partial</span>
      <span><i style="background:var(--grey)"></i>Skipped</span>
    </div>
    <div class="section-head"><h2>Recent</h2>
      <span class="hint">${totalLogged()} days logged</span></div>
    ${list}`;
}

/* ============================================================
   10. Trends view
   ============================================================ */

/* Best number logged per exercise name per date, across the whole history. */
function trendSeries() {
  const byName = {};
  Object.keys(logs).sort().forEach(dateKey => {
    const log = logs[dateKey];
    Object.keys(log.e || {}).forEach(id => {
      const ex = exFromId(id);
      if (!ex) return;
      const vals = (log.e[id].v || []).filter(v => typeof v === 'number' && !isNaN(v));
      if (!vals.length) return;
      const best = Math.max.apply(null, vals);
      (byName[ex.name] = byName[ex.name] || []).push({ date: dateKey, value: best });
    });
  });
  // Same name can appear on two days of one date (e.g. routine + plan) — keep the best.
  Object.keys(byName).forEach(name => {
    const merged = {};
    byName[name].forEach(p => {
      merged[p.date] = merged[p.date] === undefined ? p.value : Math.max(merged[p.date], p.value);
    });
    byName[name] = Object.keys(merged).sort().map(d => ({ date: d, value: merged[d] }));
  });
  return byName;
}

function renderTrends() {
  const series = trendSeries();
  const names = Object.keys(series).sort();

  if (!names.length) {
    view.innerHTML = `<div class="empty">No numbers logged yet.<br><br>
      Type your actual reps or seconds into the small box under any set on the Today tab
      and the trend will build up here.</div>`;
    return;
  }
  if (!trendPick || !series[trendPick]) trendPick = names[0];

  const pts = series[trendPick];
  const recent = pts.slice(-24);
  const values = recent.map(p => p.value);
  const best = Math.max.apply(null, values);
  const last = values[values.length - 1];
  const first = values[0];
  const delta = last - first;

  view.innerHTML = `
    <label class="field">
      <span class="field-label">Exercise</span>
      <select class="input" data-act="trend-pick">
        ${names.map(n => `<option value="${esc(n)}"${n === trendPick ? ' selected' : ''}>${esc(n)}</option>`).join('')}
      </select>
    </label>
    <div class="chart-card">
      <div class="chart-stats">
        <div><span>Latest</span><b>${last}</b></div>
        <div><span>Best</span><b>${best}</b></div>
        <div><span>Change</span><b style="color:${delta > 0 ? 'var(--accent)' : delta < 0 ? 'var(--danger)' : 'var(--txt-2)'}">${delta > 0 ? '+' : ''}${delta}</b></div>
      </div>
      ${sparkline(recent)}
      <div class="muted" style="margin-top:8px">${recent.length} session${recent.length === 1 ? '' : 's'} · ${esc(shortDate(recent[0].date))} → ${esc(shortDate(recent[recent.length - 1].date))}</div>
    </div>
    <div class="section-head"><h2>All entries</h2></div>
    ${pts.slice().reverse().map(p => `<div class="list-row">
        <div class="lr-main"><div class="lr-t">${p.value}</div>
        <div class="lr-s">${esc(shortDate(p.date))}</div></div></div>`).join('')}`;
}

function sparkline(pts) {
  const W = 320, H = 130, PL = 30, PR = 8, PT = 12, PB = 20;
  const vals = pts.map(p => p.value);
  let min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  if (min === max) { min = Math.max(0, min - 1); max = max + 1; }
  const iw = W - PL - PR, ih = H - PT - PB;
  const x = i => PL + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * iw);
  const y = v => PT + ih - ((v - min) / (max - min)) * ih;

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${PT + ih} L${x(0).toFixed(1)},${PT + ih} Z`;
  const dots = pts.map((p, i) =>
    `<circle cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="2.6" fill="var(--accent)"/>`).join('');

  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend chart">
    <line x1="${PL}" y1="${PT}" x2="${W - PR}" y2="${PT}" stroke="var(--line)" stroke-width="1"/>
    <line x1="${PL}" y1="${PT + ih}" x2="${W - PR}" y2="${PT + ih}" stroke="var(--line)" stroke-width="1"/>
    <text x="4" y="${PT + 4}" fill="var(--txt-3)" font-size="10">${max}</text>
    <text x="4" y="${PT + ih + 4}" fill="var(--txt-3)" font-size="10">${min}</text>
    <path d="${area}" fill="var(--accent)" opacity="0.12"/>
    <path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
  </svg>`;
}

/* ============================================================
   11. Settings view
   ============================================================ */

function renderSettings() {
  const dayOpts = DAY_KEYS.map((k, i) =>
    `<option value="${i + 1}"${settings.startDay === i + 1 ? ' selected' : ''}>Day ${i + 1} — ${esc(plan[k].title)}</option>`).join('');

  const accs = DAY_KEYS.map((k, i) => acc(`day${i + 1}`, `Day ${i + 1} — ${plan[k].title}`,
      plan[k].exercises.map((ex, j) => planRow(exId('p', k, j), ex)).join('')))
    .join('') + acc('routine', 'Daily routine',
      routine.exercises.map((ex, j) => planRow(exId('r', null, j), ex)).join(''));

  view.innerHTML = `
    <div class="settings-group">
      <div class="section-head"><h2>Cycle</h2></div>
      <label class="field"><span class="field-label">Start date</span>
        <input class="input" type="date" value="${settings.startDate}" data-act="set-start-date"></label>
      <label class="field"><span class="field-label">Rotation day on that date</span>
        <select class="input" data-act="set-start-day">${dayOpts}</select></label>
      <div class="muted">Today works out to <b>Day ${dayNumFor(todayKey())}</b>.</div>
    </div>

    <div class="settings-group">
      <div class="section-head"><h2>Edit targets</h2>
        <span class="hint">saved as you type</span></div>
      ${accs}
    </div>

    <div class="settings-group">
      <div class="section-head"><h2>Your data</h2></div>
      <div class="muted" style="margin-bottom:10px">
        ${totalLogged()} days logged · stored only on this device. Back it up now and then.
      </div>
      <div class="stack">
        <button class="btn" data-act="export">Export backup (.json)</button>
        <button class="btn" data-act="import">Import backup</button>
        <button class="btn btn-danger" data-act="reset-logs">Erase all logged history</button>
        <button class="btn btn-danger" data-act="reset-plan">Reset targets to original plan</button>
      </div>
      <input type="file" id="import-file" accept="application/json,.json" class="hidden">
    </div>

    <div class="settings-group">
      <div class="muted">Workout Tracker · offline, single device, no account.</div>
    </div>`;
}

function acc(id, title, body) {
  const open = openAcc === id;
  return `<div class="acc">
    <button class="acc-head" data-act="acc" data-id="${id}">
      <span>${esc(title)}</span><span class="chev">${open ? '▲' : '▼'}</span></button>
    ${open ? `<div class="acc-body">${body}</div>` : ''}
  </div>`;
}

function planRow(id, ex) {
  return `<div class="plan-row">
    <div class="pn">${esc(ex.name)}</div>
    <div class="edit-row">
      <input class="input edit-sets" type="number" min="1" max="20" inputmode="numeric"
             value="${Math.max(1, ex.sets || 1)}" data-act="plan-sets" data-id="${id}" aria-label="Sets">
      <input class="input edit-target" type="text" value="${esc(ex.target || '')}"
             placeholder="target" data-act="plan-target" data-id="${id}" aria-label="Target">
    </div>
  </div>`;
}

/* --- data management --- */

function exportData() {
  const payload = {
    app: 'workout-tracker', version: 1, exportedAt: new Date().toISOString(),
    settings, plan, routine, logs
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `workout-backup-${todayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const d = JSON.parse(reader.result);
      if (!d || !d.settings || !d.logs) throw new Error('not a backup file');
      if (!confirm('Replace everything currently on this device with the backup?')) return;
      settings = d.settings;
      plan     = d.plan ? normalizePlan(d.plan) : plan;
      routine  = d.routine ? normalizeRoutine(d.routine) : routine;
      logs     = d.logs;
      saveSettings(); savePlan(); saveRoutine(); saveLogs();
      toast('Backup restored');
      renderAll();
    } catch (e) {
      toast('That file could not be read');
    }
  };
  reader.readAsText(file);
}

/* ============================================================
   12. Rendering + events
   ============================================================ */

function renderAll() {
  renderHeader();
  if (tab === 'today') renderToday();
  else if (tab === 'history') renderHistory();
  else if (tab === 'trends') renderTrends();
  else renderSettings();

  document.querySelectorAll('.tab').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === tab));
}

function switchTab(next) {
  tab = next;
  editingId = null;
  if (next === 'today') viewDate = viewDate || todayKey();
  window.scrollTo(0, 0);
  renderAll();
}

/* Clicks — one delegated listener for the whole app. */
document.addEventListener('click', ev => {
  const tabBtn = ev.target.closest('.tab');
  if (tabBtn) { switchTab(tabBtn.dataset.tab); return; }

  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;

  switch (act) {
    case 'set':
      toggleSet(el.dataset.id, Number(el.dataset.i));
      break;
    case 'toggle-complete':
      toggleComplete();
      break;
    case 'edit-target':
      editingId = el.dataset.id;
      renderToday();
      break;
    case 'cancel-target':
      editingId = null;
      renderToday();
      break;
    case 'save-target': {
      const box = el.closest('.card');
      saveTarget(el.dataset.id,
        box.querySelector('[data-role="sets"]').value,
        box.querySelector('[data-role="target"]').value);
      break;
    }
    case 'go-today':
      viewDate = todayKey();
      renderAll();
      break;
    case 'cal': {
      const dir = Number(el.dataset.dir);
      calMonth += dir;
      if (calMonth < 0) { calMonth = 11; calYear--; }
      if (calMonth > 11) { calMonth = 0; calYear++; }
      renderHistory();
      break;
    }
    case 'pick-date':
      viewDate = el.dataset.date;
      switchTab('today');
      break;
    case 'acc':
      openAcc = openAcc === el.dataset.id ? null : el.dataset.id;
      renderSettings();
      break;
    case 'export':
      exportData();
      break;
    case 'import':
      $('#import-file').click();
      break;
    case 'reset-logs':
      if (confirm('Erase all logged history? Targets and cycle settings are kept. This cannot be undone.')) {
        logs = {};
        write(K.logs, logs);
        toast('History erased');
        renderAll();
      }
      break;
    case 'reset-plan':
      if (confirm('Reset every target back to the original plan? Your logged history is kept.')) {
        plan = normalizePlan(weeklyPlan);
        routine = normalizeRoutine(dailyRoutine);
        savePlan(); saveRoutine();
        toast('Targets reset');
        renderAll();
      }
      break;
  }
});

/* Text/number inputs */
document.addEventListener('input', ev => {
  const el = ev.target;
  if (!el.dataset || !el.dataset.act) return;

  if (el.dataset.act === 'val') {
    setValue(el.dataset.id, Number(el.dataset.i), el.value);
    // Reflect the auto-ticked set without re-rendering (that would drop focus).
    const btn = document.querySelector(`.set-btn[data-id="${CSS.escape(el.dataset.id)}"][data-i="${el.dataset.i}"]`);
    if (btn && el.value !== '') { btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); }
  } else if (el.dataset.act === 'plan-target') {
    const ex = exFromId(el.dataset.id);
    if (ex) { ex.target = el.value; el.dataset.id.startsWith('r:') ? saveRoutine() : savePlan(); }
  }
});

document.addEventListener('change', ev => {
  const el = ev.target;
  if (!el.dataset || !el.dataset.act) return;

  switch (el.dataset.act) {
    case 'plan-sets': {
      const ex = exFromId(el.dataset.id);
      if (!ex) break;
      const n = Math.min(20, Math.max(1, parseInt(el.value, 10) || 1));
      ex.sets = n;
      el.value = n;
      el.dataset.id.startsWith('r:') ? saveRoutine() : savePlan();
      break;
    }
    case 'set-start-date':
      if (el.value) { settings.startDate = el.value; saveSettings(); toast('Cycle updated'); renderAll(); }
      break;
    case 'set-start-day':
      settings.startDay = Number(el.value);
      saveSettings();
      toast('Cycle updated');
      renderAll();
      break;
    case 'trend-pick':
      trendPick = el.value;
      renderTrends();
      break;
  }
  if (el.id === 'import-file' && el.files && el.files[0]) {
    importData(el.files[0]);
    el.value = '';
  }
});

/* Keep the "today" reference honest if the app sits open past midnight —
   whether the phone was asleep or the screen stayed on. */
let lastSeenDay = todayKey();
function checkDayRollover() {
  const now = todayKey();
  if (now === lastSeenDay) return;
  if (viewDate === lastSeenDay) viewDate = now;   // follow along only if we were on "today"
  lastSeenDay = now;
  if (tab !== 'history') {                        // don't yank the calendar out from under you
    calMonth = new Date().getMonth();
    calYear = new Date().getFullYear();
  }
  renderAll();
}
document.addEventListener('visibilitychange', checkDayRollover);
setInterval(checkDayRollover, 60000);

/* ============================================================
   13. First run + boot
   ============================================================ */

function boot() {
  if (!settings || !settings.startDate) {
    const setup = $('#setup');
    $('#setup-date').value = todayKey();
    setup.classList.remove('hidden');
    $('#setup-go').addEventListener('click', () => {
      settings = {
        startDate: $('#setup-date').value || todayKey(),
        startDay: Number($('#setup-day').value) || 1,
        created: todayKey()
      };
      saveSettings();
      setup.classList.add('hidden');
      renderAll();
    });
    return;
  }
  renderAll();
}

boot();

/* Service worker — cached app shell so this works with no connection at all. */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(e => console.warn('SW failed', e));
  });
}
