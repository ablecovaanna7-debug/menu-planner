(() => {
'use strict';

/* ================= утилиты ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DISH = {};
const rebuildDish = () => { Object.keys(DISH).forEach(k => delete DISH[k]); DISHES.forEach(d => { DISH[d.id] = d; }); };
rebuildDish();
const STORE_KEY = 'menuplanner.v4', OLD_KEY = 'menuplanner.v3';
const DEFAULT_PLAN_OLD_SUN_LUNCH = 'chicken_potato_beans';
const KCAL_MIN = 50, KCAL_MAX = 1500, MAX_PEOPLE = 6;
const SHARES = [0.236, 0.108, 0.304, 0.081, 0.271];   // доли дневных ккал по приёмам
const ICONS = ['🌸', '🔵', '🟢', '🟠', '🟣', '🔷'];
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const f1 = n => Math.round(n * 10) / 10;
const uid = pre => pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const num = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : NaN; };
const SHOP_ORDER = ['Мясо и рыба','Яйца и молоко','Овощи и зелень','Фрукты','Крупы и макароны','Хлеб и хлебцы','Бакалея','Орехи и сладкое','Другое'];
const CAT_GROUP = {'Мясо и рыба': 'protein', 'Яйца и молоко': 'dairy', 'Овощи и зелень': 'veg', 'Фрукты': 'fruit', 'Крупы и макароны': 'carb', 'Хлеб и хлебцы': 'carb', 'Бакалея': 'fat', 'Орехи и сладкое': 'nut', 'Другое': 'carb'};

/* ---- даты ---- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
const MONTHS = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const dShort = s => { const d = parseD(s); return d.getDate() + ' ' + MONTHS[d.getMonth()]; };
const today = () => ymd(new Date());
const todayIdx = () => (new Date().getDay() + 6) % 7;

/* ================= Telegram Mini App ================= */
const tg = (window.Telegram && window.Telegram.WebApp) || null;
const inTG = !!(tg && tg.initData);
const tgAtLeast = v => { try { return tg && tg.isVersionAtLeast(v); } catch (e) { return false; } };
function haptic(kind) {
  try { if (!inTG || !tg.HapticFeedback) return; kind === 'ok' ? tg.HapticFeedback.notificationOccurred('success') : tg.HapticFeedback.selectionChanged(); } catch (e) {}
}
function ask(msg, yes) {
  try { if (inTG && tgAtLeast('6.2')) { tg.showConfirm(msg, ok => { if (ok) yes(); }); return; } } catch (e) {}
  if (confirm(msg)) yes();
}
const THEME_KEY = 'menuplanner.theme';
function themePref() { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } }
function applyTheme() {
  const pref = themePref();
  const dark = pref ? pref === 'dark' : (inTG ? tg.colorScheme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  const tb = document.getElementById('themeBtn'); if (tb) { tb.textContent = dark ? '☀️' : '🌙'; tb.setAttribute('aria-label', dark ? 'Светлая тема' : 'Тёмная тема'); }
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const cs = getComputedStyle(document.documentElement);
  const bg = cs.getPropertyValue('--bg').trim(), card = cs.getPropertyValue('--card').trim();
  try { if (inTG) { if (tgAtLeast('6.1')) { tg.setHeaderColor(bg); tg.setBackgroundColor(bg); } if (tgAtLeast('7.10')) tg.setBottomBarColor(card); } } catch (e) {}
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = bg;
}
function initTelegram() {
  if (inTG) {
    try { tg.ready(); tg.expand(); } catch (e) {}
    try { if (tgAtLeast('7.7')) tg.disableVerticalSwipes(); } catch (e) {}
    try { tg.onEvent('themeChanged', applyTheme); } catch (e) {}
    try { tg.BackButton.onClick(goBack); } catch (e) {}
  } else { matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme); }
  applyTheme();
}

/* ================= состояние ================= */
function defaults() {
  return {
    v: 4, ts: 0,
    people: [{id: 'her', name: 'Она', daily: 1450}, {id: 'his', name: 'Он', daily: 2500}],
    cur: 'L',                     // албанский лек
    pantry: {},                   // {продукт: 1} — что есть дома
    prices: {},                   // {продукт: цена за кг/л (для яиц — за штуку)}
    custom: {},                   // свои продукты
    cdishes: {},                  // свои блюда из продуктов
    plan: DEFAULT_PLAN.map(r => r.slice()),
    ov: {},                       // {"день-слот": {человек: ккал}} — своя цель для одного приёма
    shopDays: [0,1,2,3,4,5,6], checked: {}, batch: 1,
    log: {},                      // {"2026-12-16": {"2:her": [ккал,Б,Ж,У,вес,ts,блюдо]}}
    sync: {last: {}, ts: {}, joined: false},   // служебное: что уже отправлено в семью
    buys: [],                     // [{id,d,a,n,it:[[продукт,кол-во,сумма]],ts,del?}]
  };
}
let S = defaults();
const ui = {dsLimit: 40, dsPlan: '', dsDone: '', dsWho: '', focusOpen: true, dsQ: '', dsCat: 'all', dsOpen: '', dsDay: 0, dsSlot: 2, tab: 'menu', detail: false, filter: 'fit', query: '', applyAll: false, weekOff: 0,
            day: todayIdx(), slot: 0, period: 7, shopView: 'list', pickSlot: 0, buyDraft: null};

function clampKcal(v, lo, hi) { v = Math.round(Number(v) || 0); return Math.min(hi || KCAL_MAX, Math.max(lo || KCAL_MIN, v)); }

/* ---- свои продукты ---- */
function applyCustom(custom, cdishes) {
  cdishes = cdishes || (typeof S !== 'undefined' && S && S.cdishes) || {};
  Object.keys(FOODS).forEach(k => { if (FOODS[k].custom) delete FOODS[k]; });
  for (let i = DISHES.length - 1; i >= 0; i--) if (DISHES[i].custom) DISHES.splice(i, 1);
  Object.keys(custom || {}).forEach(id => {
    const c = custom[id]; if (!c || !c.n) return;
    FOODS[id] = {n: c.n, e: c.e || '🛒', k: +c.k || 0, p: +c.p || 0, f: +c.f || 0, c: +c.c || 0, shop: c.cat || 'Другое', grp: CAT_GROUP[c.cat] || 'carb', step: 5, custom: true, ml: !!c.ml};
    if (c.snack) DISHES.push({id: 'c_' + id, n: c.n, e: c.e || '🛒', cats: ['s'], adj: id, ing: [[id, 100]], steps: ['Отмерь порцию на весах.'], store: '', tags: [], custom: true});
  });
  Object.keys(cdishes).forEach(id => {
    const c = cdishes[id]; if (!c || !c.n || !Array.isArray(c.ing)) return;
    const ing = c.ing.filter(x => Array.isArray(x) && FOODS[x[0]] && +x[1] > 0).map(x => [x[0], +x[1]]); if (!ing.length) return;
    const adj = ing.slice().sort((a, b) => FOODS[b[0]].k * b[1] - FOODS[a[0]].k * a[1])[0][0];
    DISHES.push({id, n: c.n, e: FOODS[ing[0][0]].e || '🍽', cats: c.cats && c.cats.length ? c.cats : ['s'], adj, ing, steps: ['Взвесь продукты по граммовкам и смешай.'], store: '', tags: [], custom: true, mine: true});
  });
  rebuildDish(); memo.clear();
}

function sanitize(raw) {
  const d = defaults();
  if (!raw || typeof raw !== 'object') return d;
  const o = Object.assign(d, raw);
  // люди; из старой версии (names + daily) переносим
  let people = Array.isArray(raw.people) ? raw.people : null;
  if (!people) people = [{id: 'her', name: (raw.names && raw.names.her) || 'Она', daily: raw.daily && raw.daily.her}, {id: 'his', name: (raw.names && raw.names.his) || 'Он', daily: raw.daily && raw.daily.his}];
  const seen = new Set();
  o.people = people.filter(p => p && p.id && !seen.has(p.id) && seen.add(p.id)).slice(0, MAX_PEOPLE)
    .map(p => ({id: String(p.id), name: String(p.name || 'Человек').slice(0, 14), daily: clampKcal(p.daily || 2000, 600, 6000)}));
  if (!o.people.length) o.people = defaults().people;
  delete o.names; delete o.daily;
  o.custom = raw.custom && typeof raw.custom === 'object' ? raw.custom : {};
  o.cdishes = raw.cdishes && typeof raw.cdishes === 'object' ? raw.cdishes : {};
  o.pantry = {};
  if (raw.pantry && typeof raw.pantry === 'object') Object.keys(raw.pantry).forEach(k => { if (raw.pantry[k]) o.pantry[k] = 1; });
  o.prices = {};
  if (raw.prices && typeof raw.prices === 'object') Object.keys(raw.prices).forEach(k => { const v = +raw.prices[k]; if (v > 0) o.prices[k] = v; });
  o.plan = DEFAULT_PLAN.map((row, di) => row.map((id, si) => { const v = raw.plan && raw.plan[di] && raw.plan[di][si]; return DISH[v] ? v : id; }));
  o.ov = raw.ov && typeof raw.ov === 'object' ? raw.ov : {};
  o.shopDays = Array.isArray(raw.shopDays) ? raw.shopDays.filter(n => n >= 0 && n < 7) : d.shopDays;
  o.checked = raw.checked && typeof raw.checked === 'object' ? raw.checked : {};
  o.batch = [1,2,3].includes(raw.batch) ? raw.batch : 1;
  o.log = raw.log && typeof raw.log === 'object' ? raw.log : {};
  o.buys = Array.isArray(raw.buys) ? raw.buys.filter(b => b && b.id) : [];
  o.cur = (!raw.cur || raw.cur === '₽') ? 'L' : String(raw.cur).slice(0, 4);
  o.sync = raw.sync && typeof raw.sync === 'object' && raw.sync.last && raw.sync.ts ? raw.sync : {last: {}, ts: {}, joined: false};
  o.mig = raw.mig && typeof raw.mig === 'object' ? raw.mig : {};
  if (!o.mig.cinnabon2) { o.mig.cinnabon2 = 1; o.plan[6][2] = 'cinnabon'; }
  o.v = 4;
  return o;
}
function fromRaw(raw) { applyCustom(raw && raw.custom, raw && raw.cdishes); return sanitize(raw); }

/* ---- хранение: localStorage + шарды в Telegram CloudStorage (лимит 4096 байт на ключ) ---- */
const dirty = new Set(), famDirty = new Set();
const markDirty = k => { dirty.add(k); famDirty.add(k); };
let saveTimer = null;
const weekKey = date => 'l_' + ymd(mondayOf(parseD(date)));
const monthKey = date => 'b_' + date.slice(0, 7);
function persistLocal() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {} }
function save() {
  S.ts = Date.now();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { persistLocal(); cloudSave(); }, 250);
  famSoon();
}
function cloudOK() { return inTG && tgAtLeast('6.9') && tg.CloudStorage; }
function cloudSave() {
  if (!cloudOK()) return;
  const put = (k, v) => { const j = JSON.stringify(v); if (j.length < 3900) tg.CloudStorage.setItem(k, j, () => {}); };
  try {
    const core = Object.assign({}, S); delete core.log; delete core.buys;
    put('core', core);
    dirty.forEach(k => {
      if (k.startsWith('l_')) { const out = {}; Object.keys(S.log).filter(d => weekKey(d) === k).forEach(d => { out[d] = S.log[d]; }); put(k, out); }
      else put(k, S.buys.filter(b => monthKey(b.d) === k));
    });
    dirty.clear();
  } catch (e) {}
}
function mergeCloud(vals) {
  let changed = false;
  try {
    if (vals.core) {
      const c = JSON.parse(vals.core);
      if (c && c.ts > (S.ts || 0)) { const keep = {log: S.log, buys: S.buys}; S = fromRaw(Object.assign({}, c, keep)); S.ts = c.ts; changed = true; }
    }
    Object.keys(vals).forEach(k => {
      if (!vals[k]) return;
      if (k.startsWith('l_')) {
        const w = JSON.parse(vals[k]);
        Object.keys(w).forEach(d => Object.keys(w[d]).forEach(sk => {
          const cur = S.log[d] && S.log[d][sk];
          if (!cur || (w[d][sk][5] || 0) > (cur[5] || 0)) { (S.log[d] = S.log[d] || {})[sk] = w[d][sk]; changed = true; }
        }));
      } else if (k.startsWith('b_')) {
        JSON.parse(vals[k]).forEach(b => {
          const i = S.buys.findIndex(x => x.id === b.id);
          if (i < 0) { S.buys.push(b); changed = true; } else if ((b.ts || 0) > (S.buys[i].ts || 0)) { S.buys[i] = b; changed = true; }
        });
      }
    });
  } catch (e) {}
  return changed;
}
function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || localStorage.getItem(OLD_KEY)); } catch (e) {}
  S = fromRaw(raw);
  if (cloudOK()) {
    try {
      tg.CloudStorage.getKeys((err, keys) => {
        if (err || !keys || !keys.length) return;
        tg.CloudStorage.getItems(keys, (e2, vals) => { if (!e2 && vals && mergeCloud(vals)) { persistLocal(); render(); } });
      });
    } catch (e) {}
  }
}

/* ================= люди ================= */
const ids = () => S.people.map(p => p.id);
const person = id => S.people.find(p => p.id === id);
const nm = id => (person(id) || {name: '?'}).name;
const pidx = id => Math.max(0, S.people.findIndex(p => p.id === id));
const pcl = id => 'pp' + (pidx(id) % 6);
const icon = id => ICONS[pidx(id) % 6];

/* ================= расчёты ================= */
const memo = new Map();
function slotTargets(who) {
  const d = (person(who) || {daily: 2000}).daily;
  const a = SHARES.slice(0, 4).map(s => Math.max(25, Math.round(d * s / 5) * 5));
  a.push(Math.max(25, d - a.reduce((x, y) => x + y, 0)));
  return a;
}
function target(who, day, slot) {
  const o = S.ov[day + '-' + slot];
  return (o && o[who] != null) ? o[who] : slotTargets(who)[slot];
}
function scaled(dishId, kcal) {
  const key = dishId + '@' + kcal; let r = memo.get(key);
  if (!r) { r = Calc.scaleDish(DISH[dishId], kcal, FOODS); memo.set(key, r); }
  return r;
}
const meal = (day, slot, who) => scaled(S.plan[day][slot], target(who, day, slot));
const weekStart = () => addDays(mondayOf(new Date()), 7 * ui.weekOff);
const dateOf = day => ymd(addDays(weekStart(), day));

/* ---- цены ---- */
const priceUnit = f => f === 'egg' ? 'шт' : (FOODS[f] && FOODS[f].ml ? 'л' : 'кг');
function foodCost(f, g) {
  f = pkey(f);
  const p = S.prices[f]; if (!p) return null;
  return f === 'egg' ? g / 55 * p : g / 1000 * p;
}
function itemsCost(items) {
  let sum = 0, missing = 0;
  items.forEach(it => { const c = FOODS[it.f] && FOODS[it.f].shop ? foodCost(it.f, it.g) : 0; if (c == null) missing++; else sum += c; });
  return {sum, missing};
}
/* ---- наличие продуктов ---- */
const hasPantry = () => Object.keys(S.pantry).length > 0;
const pkey = f => f === 'chickenc' ? 'chicken' : (FOODS[f] && FOODS[f].alias) || f;
const shopKeys = () => Object.keys(FOODS).filter(k => FOODS[k].shop && !FOODS[k].alias);
function dishStock(dish) {
  const need = [...new Set(dish.ing.map(i => pkey(i[0])))].filter(f => FOODS[f] && FOODS[f].shop);
  return {need, miss: need.filter(f => !S.pantry[f])};
}
const ICO = {"utensils": "<path d=\"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 6v6l4 2\"/>", "flame": "<path d=\"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z\"/>", "refresh": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M3 16h5v5\"/>", "basket": "<path d=\"m15 11-1 9\"/><path d=\"m19 11-4-7\"/><path d=\"M2 11h20\"/><path d=\"m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4\"/><path d=\"m5 11 4-7\"/><path d=\"m9 11 1 9\"/>"};
const ic = n => '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[n] + '</svg>';
function stockBadge(dish) {
  const {need, miss} = dishStock(dish);
  if (!miss.length) return '<span class="stock ok">✅ всё есть дома</span>';
  if (miss.length === need.length) return '<span class="stock none">🛒 дома нет ничего</span>';
  return '<span class="stock part">🛒 не хватает: ' + miss.length + '</span>';
}
const money = v => fmt(v) + ' ' + S.cur;

/* ---- журнал съеденного ---- */
function getEntry(date, si, who) { const e = S.log[date] && S.log[date][si + ':' + who]; return e && e[0] != null ? e : null; }
function putEntry(date, si, who, arr) { (S.log[date] = S.log[date] || {})[si + ':' + who] = arr; markDirty(weekKey(date)); }
function logOne(date, si, who, factor, dishId, m) {
  putEntry(date, si, who, [Math.round(m.kcal * factor), Math.round(m.p * factor), Math.round(m.fat * factor), Math.round(m.c * factor), Math.round(m.weight * factor), Date.now(), dishId]);
}
function eatenDay(date, who) {
  let k = 0, n = 0;
  for (let si = 0; si < 5; si++) { const e = getEntry(date, si, who); if (e) { k += e[0]; n++; } }
  return {k, n};
}

/* ================= оформление ================= */
const qty = (f, g) => Calc.fmtQty(FOODS[f], g);
const hh = (f, g) => Calc.household(FOODS[f], g);
const art = (dish, cls) => DishArt.art(dish, FOODS, cls);
function toast(msg) {
  const t = $('#toast'); t.innerHTML = '<span class="t-ic">' + ic('circle-check') + '</span><span>' + esc(msg) + '</span>'; t.hidden = false; t.classList.remove('out'); void t.offsetWidth; t.classList.add('in');
  clearTimeout(toast.t); clearTimeout(toast.h);
  toast.t = setTimeout(() => { t.classList.remove('in'); t.classList.add('out'); toast.h = setTimeout(() => { t.hidden = true; }, 220); }, 2200);
}
function stepper(a, val, unit) {
  return '<div class="stepper"><button data-act="' + a.act + '" ' + a.data + ' data-d="-' + a.step + '" aria-label="Меньше">−</button>' +
    '<label><input type="number" inputmode="numeric" value="' + val + '" ' + a.input + '>' + (unit ? '<span>' + unit + '</span>' : '') + '</label>' +
    '<button data-act="' + a.act + '" ' + a.data + ' data-d="' + a.step + '" aria-label="Больше">+</button></div>';
}

/* ================= МЕНЮ ================= */
function renderDayTabs() {
  const ws = weekStart();
  const range = dShort(ymd(ws)) + ' – ' + dShort(ymd(addDays(ws, 6)));
  $('#dayTabs').innerHTML =
    '<div class="week-nav"><button data-act="week" data-d="-1" aria-label="Прошлая неделя">‹</button><span>' + (ui.weekOff === 0 ? 'Эта неделя · ' : '') + range + '</span><button data-act="week" data-d="1" aria-label="Следующая неделя">›</button></div>' +
    '<div class="day-row">' + DAY_NAMES.map((d, i) => {
      const date = ymd(addDays(ws, i));
      return '<button data-act="day" data-i="' + i + '" class="' + (i === ui.day ? 'active' : '') + (date === today() ? ' today' : '') + '"><span class="dn">' + d + '</span><small>' + parseD(date).getDate() + '</small></button>';
    }).join('') + '</div>';
}

function renderDaySummary() {
  const date = dateOf(ui.day);
  $('#daySummary').innerHTML = '<div class="day-summary">' + ids().map(w => {
    const e = eatenDay(date, w), goal = person(w).daily, frac = Math.max(.04, Math.min(1, goal ? e.k / goal : 0));
    const arc = '<svg class="sum-arc" viewBox="0 0 80 44" aria-hidden="true"><defs><linearGradient id="ag-' + w + '" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor"/></linearGradient></defs>' +
      '<path d="M8 40 A32 32 0 0 1 72 40" pathLength="100" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M8 40 A32 32 0 0 1 72 40" pathLength="100" fill="none" stroke="url(#ag-' + w + ')" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (frac * 100).toFixed(1) + ' 100"/></svg>';
    return '<div class="sum ' + pcl(w) + '"><div class="sum-head"><span class="sum-ic">' + icon(w) + '</span><div><div class="who">' + esc(nm(w)) + '</div><div class="goal-lbl">Цель на день</div></div></div>' +
      '<div class="sum-ctl"><button data-act="daily" data-who="' + w + '" data-d="-50" aria-label="Меньше">−</button>' +
      '<label class="sum-val">' + arc + '<input type="number" inputmode="numeric" value="' + goal + '" data-daily="' + w + '" aria-label="Цель ' + esc(nm(w)) + ', ккал"><span>ккал</span></label>' +
      '<button data-act="daily" data-who="' + w + '" data-d="50" aria-label="Больше">+</button></div>' +
      '<div class="eaten">' + ic('utensils') + (e.n ? 'Съедено: <b data-tick="' + Math.round(e.k) + '" data-tkey="eat-' + w + '">' + fmt(e.k) + '</b> ккал' : 'Пока ничего не записано') + '</div></div>';
  }).join('') + '</div>';
}
/* ===== «Фокус сейчас»: тёмная карточка, которая сворачивается жидкой перетяжкой ===== */
let focusAnim = 0;
const FC_PAD = 12, FC_R = 20;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function focusInfo() {
  const date = dateOf(ui.day), isToday = date === today();
  const logged = SLOTS.filter((_, si) => ids().some(w => getEntry(date, si, w))).length;
  let i = 0, label = 'План дня';
  if (isToday) {
    const d = new Date(), mins = d.getHours() * 60 + d.getMinutes();
    const tm = SLOTS.map(x => +x.t.slice(0, 2) * 60 + +x.t.slice(3));
    i = SLOTS.findIndex((_, si) => tm[si] + 120 >= mins && !ids().every(w => getEntry(date, si, w)));
    if (i < 0) i = SLOTS.length - 1;
    label = tm[i] <= mins ? 'Сейчас' : 'Дальше';
  }
  return {date, i, label, logged};
}
function focusHTML() {
  const {date, i, label, logged} = focusInfo(), dish = DISH[S.plan[ui.day][i]], sl = SLOTS[i];
  const done = ids().every(w => getEntry(date, i, w));
  return '<button class="fc-x" data-act="focus-toggle" aria-label="Свернуть">✕</button>' +
    '<div class="fc-top"><span class="fc-label"><i></i>' + label + '</span><span class="fc-count"><b data-tick="' + logged + '" data-tkey="fc-logged">' + logged + '</b> из ' + SLOTS.length + ' записано<svg class="fc-ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="3.5"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" pathLength="100" stroke-dasharray="' + Math.round(logged / SLOTS.length * 100) + ' 100" transform="rotate(-90 12 12)"/></svg></span></div>' +
    '<div class="fc-art">' + art(dish) + '</div><div class="fc-title">' + esc(dish.n) + '</div>' +
    '<div class="fc-chips"><span class="fc-chip lime">' + ic('utensils') + (done ? '✓ Записано' : sl.n) + '</span><span class="fc-chip fc-time">' + ic('clock') + sl.t + '</span>' +
    ids().map(w => '<span class="fc-chip fc-p ' + pcl(w) + '"><span class="fc-pi">' + icon(w) + '</span>' + esc(nm(w)) + ': ' + meal(ui.day, i, w).kcal + ' ккал</span>').join('') + '</div>';
}
function fcLayout() {
  const wrap = $('#focusWrap'); if (!wrap || focusAnim) return;
  const card = wrap.querySelector('.fc-card');
  wrap.classList.toggle('closed', !ui.focusOpen);
  wrap.style.height = ui.focusOpen && card ? (card.offsetHeight + FC_PAD) + 'px' : '0px';
}
function renderFocus() {
  const wrap = $('#focusWrap'); if (!wrap || focusAnim) return;
  const i = focusInfo().i;
  wrap.innerHTML = '<svg class="fc-bg" aria-hidden="true"><path/></svg><div class="fc-card" data-act="focus-open" data-i="' + i + '" role="button" tabindex="0">' + focusHTML() + '</div>';
  fcLayout(); fcWatch();
}
function gooPath(W, H, t) {
  const base = H / 2 * (1 - Math.pow(t, 1.2));
  if (base < .6) return '';
  const yc = H / 2 * (1 - .85 * t), p = sm(.1, .7, t), R = Math.min(FC_R, base), N = 72, top = [], bot = [];
  for (let k = 0; k <= N; k++) {
    const x = W * k / N, dx = Math.abs(x - W / 2), ds = Math.max(0, dx - (W / 2 - R));
    let th = base - R + Math.sqrt(Math.max(0, R * R - ds * ds));
    const u = (x - W / 2) / (W * .16);
    th *= 1 - p * Math.exp(-u * u);
    if (th < .3) th = 0;
    top.push(f1(x) + ',' + f1(yc - th)); bot.push(f1(x) + ',' + f1(yc + th));
  }
  return 'M' + top.join(' L') + ' L' + bot.reverse().join(' L') + ' Z';
}
function focusToggle(force) {
  const wrap = $('#focusWrap'); if (!wrap || focusAnim) return;
  const card = wrap.querySelector('.fc-card'), path = wrap.querySelector('.fc-bg path'), svg = wrap.querySelector('.fc-bg');
  if (!card) return;
  const opening = typeof force === 'boolean' ? force : !ui.focusOpen;
  if (opening === ui.focusOpen) return;
  ui.focusOpen = opening;
  const H = card.offsetHeight, W = wrap.clientWidth;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { fcLayout(); return; }
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  wrap.classList.remove('closed'); wrap.classList.add('anim');
  const t0 = performance.now(), dur = 760;
  const step = now => {
    const pr = Math.min(1, (now - t0) / dur), e = pr < .5 ? 4 * pr * pr * pr : 1 - Math.pow(-2 * pr + 2, 3) / 2;
    const t = opening ? 1 - e : e;
    path.setAttribute('d', gooPath(W, H, t));
    wrap.style.height = ((H + FC_PAD) * (1 - sm(.2, 1, t))) + 'px';
    const c = sm(0, .38, t);
    card.style.opacity = 1 - c;
    if (pr < 1) focusAnim = requestAnimationFrame(step);
    else { focusAnim = 0; wrap.classList.remove('anim'); card.style.opacity = ''; card.style.filter = ''; fcLayout(); }
  };
  focusAnim = requestAnimationFrame(step);
}
window.addEventListener('resize', () => fcLayout());
let fcRO = null;
function fcWatch() { try { if (fcRO) fcRO.disconnect(); const c = document.querySelector('#focusWrap .fc-card'); if (c && window.ResizeObserver) { fcRO = new ResizeObserver(() => fcLayout()); fcRO.observe(c); } } catch (e) {} }
function renderMealList() {
  const date = dateOf(ui.day);
  $('#mealList').innerHTML = SLOTS.map((s, si) => {
    const dish = DISH[S.plan[ui.day][si]];
    const chips = ids().map(w => {
      const m = meal(ui.day, si, w), e = getEntry(date, si, w);
      return '<span class="pill ' + pcl(w) + '">' + ic('flame') + esc(nm(w)) + ' ' + m.kcal + ' ккал' + (e ? ' <em>✓ ' + e[0] + '</em>' : '') + '</span>';
    }).join('');
    return '<div class="meal ' + (si === ui.slot ? 'sel' : '') + '" data-act="slot" data-i="' + si + '" role="button" tabindex="0">' +
      '<div class="thumb">' + art(dish) + '</div><div style="min-width:0"><div class="m-top"><span>' + ic('utensils') + s.n + '</span><span class="tm">' + ic('clock') + s.t + '</span></div>' +
      '<h3>' + esc(dish.n) + '</h3><div class="chips-row">' + chips + '</div>' + (stockBadge(dish) ? '<div style="margin-top:6px">' + stockBadge(dish).replace('🛒', ic('basket')) + '</div>' : '') +
      '<button class="swap" data-act="swap" data-i="' + si + '">' + ic('refresh') + 'Выбрать другое блюдо <span aria-hidden="true">›</span></button></div></div>';
  }).join('');
}

function plateSVG(m) {
  const parts = m.items.filter(it => !FOODS[it.f].oil && FOODS[it.f].grp !== 'water' && it.cooked > 0);
  const total = parts.reduce((s, it) => s + it.cooked, 0) || 1;
  const R = 33, C = 2 * Math.PI * R, gap = parts.length > 1 ? 1.6 : 0;
  let off = 0, segs = '';
  parts.forEach((it, i) => {
    const len = Math.max(.5, it.cooked / total * C - gap);
    segs += '<circle r="' + R + '" cx="60" cy="60" fill="none" stroke="' + GROUPS[FOODS[it.f].grp].c + '" stroke-width="20" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '"' + (i % 2 ? ' opacity=".82"' : '') + '/>';
    off += it.cooked / total * C;
  });
  return '<svg class="plate-svg" viewBox="0 0 120 120" role="img" aria-label="Состав тарелки"><circle cx="60" cy="60" r="58" fill="#fff" stroke="#d9ddd6"/><circle cx="60" cy="60" r="51" fill="#f6f7f4" stroke="#e6e9e3"/>' +
    '<g transform="rotate(-90 60 60)">' + segs + '</g><text x="60" y="58" text-anchor="middle" font-size="19" font-weight="800" fill="#18241d">' + m.kcal + '</text>' +
    '<text x="60" y="72" text-anchor="middle" font-size="9.5" fill="#667068" font-weight="600">ккал</text></svg>';
}

function logBox(who, m, date) {
  const e = getEntry(date, ui.slot, who);
  const g = e ? e[4] : m.weight, k = e ? e[0] : m.kcal;
  return '<div class="logbox" data-logbox="' + who + '" data-wt="' + m.weight + '" data-kc="' + m.kcal + '">' +
    '<div class="log-title">📝 Сколько реально положил(а) · ' + dShort(date) + '</div>' +
    '<div class="log-fields"><label>Вес тарелки, г<input type="number" inputmode="numeric" data-lg="' + who + '" value="' + g + '"></label>' +
    '<label>Ккал<input type="number" inputmode="numeric" data-lk="' + who + '" value="' + k + '"></label></div>' +
    '<div class="log-btns"><button class="btn primary" data-act="log-save" data-who="' + who + '">✓ Записать</button>' +
    '<button class="btn" data-act="log-plan" data-who="' + who + '">Как в плане</button>' +
    '<button class="btn" data-act="log-skip" data-who="' + who + '">Пропустил(а)</button></div>' +
    (e ? '<div class="log-done">Записано: <b>' + e[0] + ' ккал</b> · Б ' + e[1] + ' · Ж ' + e[2] + ' · У ' + e[3] + ' · ' + e[4] + ' г <button class="link" data-act="log-del" data-who="' + who + '">стереть</button></div>' : '') + '</div>';
}

function personCard(who, day, slot) {
  const m = meal(day, slot, who), tk = target(who, day, slot), date = dateOf(day);
  const key = day + '-' + slot, isOv = !!(S.ov[key] && S.ov[key][who] != null);
  const rows = m.items.map(it => {
    const food = FOODS[it.f], h = hh(it.f, it.g);
    const sub = [food.tag, (food.cook && food.cook !== 1) ? 'готовый ≈ ' + it.cooked + ' г' : ''].filter(Boolean).join(' · ');
    return '<div class="item"><i style="background:' + GROUPS[food.grp].c + '"></i><span>' + food.e + '</span><div class="nm">' + esc(food.n) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' +
      '<div class="q"><b>' + qty(it.f, it.g) + '</b>' + (h ? '<small>' + h + '</small>' : '') + '</div></div>';
  }).join('');
  let warn = '';
  if (m.k > 2.3) warn = '<div class="note-warn">⚠ Порция получится очень большой для этого блюда. Выбери другое или раздели на два приёма.</div>';
  else if (m.k < 0.45) warn = '<div class="note-warn">⚠ Порция получится очень маленькой — для такой цели лучше более лёгкое блюдо.</div>';
  const diff = m.kcal - tk, cost = itemsCost(m.items);
  return '<div class="person ' + pcl(who) + '"><div class="person-head"><h3>' + icon(who) + ' ' + esc(nm(who)) + '</h3>' +
    stepper({act: 'kcal', data: 'data-who="' + who + '"', step: 25, input: 'data-kcal-input="' + who + '" aria-label="Ккал для ' + esc(nm(who)) + '"'}, tk, 'ккал') + '</div>' +
    '<div class="small-links">' + (isOv ? 'Своя цель для этого приёма · <button class="link" data-act="reset-ov" data-who="' + who + '">вернуть ' + slotTargets(who)[slot] + '</button>' : 'Цель берётся из дневной (' + person(who).daily + ' ккал)') +
    (Math.abs(diff) >= 1 ? '<div style="opacity:.75;margin-top:4px">Фактически ' + m.kcal + ' ккал из-за округления</div>' : '') + '</div>' +
    '<div class="plate-row"><div>' + plateSVG(m) + '<div class="plate-cap">на тарелке ≈ ' + m.weight + ' г</div></div><div class="items">' + rows + '</div></div>' +
    '<div class="macros"><span>Б <b>' + m.p + '</b></span><span>Ж <b>' + m.fat + '</b></span><span>У <b>' + m.c + '</b> г</span>' +
    (cost.sum > 0 ? '<span>💰 <b>' + (cost.missing ? '≥ ' : '≈ ') + money(cost.sum) + '</b></span>' : '') + '</div>' + warn + logBox(who, m, date) + '</div>';
}

function batchCard(day, slot) {
  const dish = DISH[S.plan[day][slot]], n = S.batch, tot = {};
  ids().forEach(w => meal(day, slot, w).items.forEach(it => { tot[it.f] = (tot[it.f] || 0) + it.g; }));
  const rows = dish.ing.map(([f]) => { const g = tot[f] * n, h = hh(f, g);
    return '<div class="batch-item"><span>' + FOODS[f].e + ' ' + esc(FOODS[f].n) + (FOODS[f].tag ? ' <small style="color:var(--muted)">(' + esc(FOODS[f].tag) + ')</small>' : '') + '</span><b>' + qty(f, g) + (h ? ' <small style="font-weight:500;color:var(--muted)">' + h + '</small>' : '') + '</b></div>'; }).join('');
  const cost = itemsCost(dish.ing.map(([f]) => ({f, g: tot[f] * n})));
  const st = dishStock(dish);
  const stockBox = hasPantry() ? '<div class="stock-box ' + (st.miss.length ? 'miss' : 'full') + '">' + (st.miss.length
    ? '<b>🛒 Не хватает дома:</b> ' + st.miss.map(f => FOODS[f].e + ' ' + esc(FOODS[f].n)).join(', ') + ' <button class="link" data-act="have-dish">всё купил(а) → в наличии</button>'
    : '<b>✅ Все продукты есть дома</b>') + '</div>' : '<div class="stock-box">🏠 Отмечай продукты, которые есть дома (Покупки → Дома) — здесь появится, чего не хватает.</div>';
  return '<div class="card">' + stockBox + '<div class="batch-head"><h3>🍳 Готовим на всех (' + ids().length + ')</h3><div class="seg">' +
    [1,2,3].map(k => '<button data-act="batch" data-n="' + k + '" class="' + (k === n ? 'active' : '') + '">' + (k === 1 ? '1 раз' : k + ' дня') + '</button>').join('') + '</div></div>' +
    '<div class="batch-list">' + rows + '</div>' + (n > 1 ? '<div class="store">На ' + n + ' дня: продукты в сыром виде ×' + n + '.</div>' : '') +
    (cost.sum > 0 ? '<div class="store">💰 Продукты стоят ' + (cost.missing ? 'не меньше ' : 'примерно ') + '<b>' + money(cost.sum) + '</b></div>' : '<div class="store">💰 Укажи цены продуктов (Покупки → Продукты), чтобы видеть стоимость блюда.</div>') + '</div>';
}
function safetyNotes(dish) {
  const t = dish.tags || [], p = [];
  if (t.includes('chicken')) p.push('🍗 Курицу готовь до 74 °C внутри самой толстой части. Не мой сырую курицу; доску, нож и руки после неё мой отдельно.');
  if (t.includes('rice')) p.push('🍚 Готовый рис остуди быстро (за 1 час), храни в холодильнике не дольше 24 часов, разогревай один раз до горячего.');
  if (t.includes('meat')) p.push('🥩 Говядину и свинину готовь до полной готовности: фарш до 71 °C, цельные куски до 63 °C и дай им отдохнуть 3 минуты. Не мой сырое мясо; доску, нож и руки после него мой с мылом.');
  if (t.includes('egg')) p.push('🥚 Яйца готовь до плотного белка, руки после сырых яиц мой с мылом.');
  p.push('🧊 Готовые блюда убирай в холодильник в течение 2 часов; холодильник 0–5 °C.');
  return '<div class="safety">' + p.map(x => '<p>' + x + '</p>').join('') + '</div>';
}
function renderDetail() {
  const dish = DISH[S.plan[ui.day][ui.slot]], slot = SLOTS[ui.slot];
  const hero = '<div class="hero">' + art(dish, 'hero-art') + '<div class="hero-shade"></div>' +
    '<div class="hero-actions"><button class="hbtn main" data-act="pick">🔄 Другое блюдо</button></div>' +
    '<div class="hero-body"><div class="when">' + DAY_FULL[ui.day] + ' · ' + slot.n + ' · ' + slot.t + '</div><h2>' + esc(dish.n) + '</h2></div></div>';
  $('#mealDetail').innerHTML = '<div class="detail"><div class="detail-bar"><button data-act="back">‹ Назад к дню</button></div>' + hero + ids().map(w => personCard(w, ui.day, ui.slot)).join('') + batchCard(ui.day, ui.slot) +
    '<div class="card"><h3>👩‍🍳 Приготовление</h3><ol class="steps">' + dish.steps.map(s => '<li><span>' + esc(s) + '</span></li>').join('') + '</ol>' +
    (dish.store ? '<div class="store">🥡 ' + esc(dish.store) + '</div>' : '') + safetyNotes(dish) + '</div>' +
    '<div class="about" style="padding:0 4px">Граммы — в сыром/сухом виде, как взвешиваешь. «Готовый вес» — сколько будет на тарелке после готовки (ориентир). КБЖУ ориентировочные.</div></div>';
}
function renderMenu() {
  renderDayTabs(); renderFocus(); renderDaySummary(); renderMealList(); renderDetail();
  $('#menuGrid').classList.toggle('detail-open', ui.detail);
}

/* ================= ПОКУПКИ ================= */
function shopTotals() {
  const tot = {};
  S.shopDays.forEach(di => SLOTS.forEach((_, si) => ids().forEach(w => meal(di, si, w).items.forEach(it => {
    if (!FOODS[it.f].shop) return;
    const f = pkey(it.f), g = it.f === 'chickenc' ? it.g / FOODS.chicken.cook : it.g;
    const o = tot[f] || (tot[f] = {g: 0, by: {}}); o.g += g; o.by[w] = (o.by[w] || 0) + g;
  }))));
  return tot;
}
function purchaseG(f, g) {
  const food = FOODS[f];
  return f === 'egg' ? Math.ceil(g / 55) * 55 : (food.oil || (food.unit && food.unit.g <= 5) ? Math.round(g) : Math.ceil(g / 10) * 10);
}
function shopQty(f, g) {
  const food = FOODS[f];
  if (f === 'egg') return {main: Math.ceil(g / 55) + ' шт.', extra: '≈ ' + Math.round(g) + ' г'};
  const rg = purchaseG(f, g);
  return {main: Calc.fmtQty(food, rg), extra: (food.unit && food.unit.g > 5) ? '≈ ' + Math.ceil(g / food.unit.g) + ' шт.' : ''};
}
function shopByCategory() {
  const tot = shopTotals(), groups = {};
  Object.keys(tot).forEach(f => { (groups[FOODS[f].shop] = groups[FOODS[f].shop] || []).push(f); });
  return {tot, list: SHOP_ORDER.filter(c => groups[c]).map(c => ({c, items: groups[c].sort((a, b) => tot[b].g - tot[a].g)}))};
}
const liveBuys = () => S.buys.filter(b => !b.del).sort((a, b) => b.d.localeCompare(a.d) || (b.ts || 0) - (a.ts || 0));
function buysIn(days) { const from = days ? ymd(addDays(new Date(), -(days - 1))) : '0000-00-00'; return liveBuys().filter(b => b.d >= from && b.d <= today()); }
const spentSince = days => buysIn(days).reduce((s, b) => s + b.a, 0);

function renderShop() {
  const seg = '<div class="seg" style="margin-bottom:12px">' + [['list', '🧺 Список'], ['pantry', '🏠 Дома'], ['spend', '💰 Траты'], ['foods', '🏷 Цены']].map(([v, t]) =>
    '<button data-act="shopview" data-v="' + v + '" class="' + (ui.shopView === v ? 'active' : '') + '">' + t + '</button>').join('') + '</div>';
  if (ui.shopView === 'spend') return renderSpend(seg);
  if (ui.shopView === 'foods') return renderFoods(seg);
  if (ui.shopView === 'pantry') return renderPantry(seg);
  const {tot, list: fullList} = shopByCategory();
  const list = fullList.map(g => ({c: g.c, items: g.items.filter(f => !S.pantry[f])})).filter(g => g.items.length);
  const haveItems = fullList.flatMap(g => g.items.filter(f => S.pantry[f]));
  const days = '<div class="chips" style="margin-bottom:10px">' + DAY_NAMES.map((d, i) => '<button class="chip ' + (S.shopDays.includes(i) ? 'active' : '') + '" data-act="shop-day" data-i="' + i + '">' + d + '</button>').join('') + '</div>';
  let total = 0, priced = 0, all = 0;
  const body = list.map(g => '<div class="shop-group"><h3><span>' + g.c + '</span><em class="cnt">' + g.items.length + ' ' + (g.items.length % 10 === 1 && g.items.length !== 11 ? 'позиция' : (g.items.length % 10 >= 2 && g.items.length % 10 <= 4 && (g.items.length < 10 || g.items.length > 20) ? 'позиции' : 'позиций')) + '</em></h3>' + g.items.map(f => {
    const q = shopQty(f, tot[f].g), done = !!S.checked[f], cost = foodCost(f, purchaseG(f, tot[f].g));
    all++; if (cost != null) { total += cost; priced++; }
    return '<button class="shop-item ' + (done ? 'done' : '') + '" data-act="check" data-f="' + f + '"><span class="box">' + (done ? '✓' : '') + '</span><span>' + FOODS[f].e + '</span>' +
      '<div class="nm">' + esc(FOODS[f].n) + '<small>' + ids().map(w => esc(nm(w)) + ' ' + Math.round(tot[f].by[w] || 0)).join(' · ') + (FOODS[f].ml ? ' мл' : ' г') + '</small></div>' +
      '<div class="qty"><b>' + q.main + '</b>' + (q.extra ? '<small>' + q.extra + '</small>' : '') + (cost != null ? '<small class="cost">≈ ' + money(cost) + '</small>' : '') + '</div></button>';
  }).join('') + '</div>').join('') || '<div class="empty">' + (haveItems.length ? '🎉 Всё нужное уже есть дома.' : 'Выбери хотя бы один день выше.') + '</div>';
  const haveBox = haveItems.length ? '<details class="have-box"><summary>🏠 Уже есть дома (' + haveItems.length + ') — не покупать</summary>' + haveItems.map(f => '<div class="have-row"><span>' + FOODS[f].e + ' ' + esc(FOODS[f].n) + '</span><b>' + shopQty(f, tot[f].g).main + '</b></div>').join('') + '</details>' : '';
  const anyChecked = list.some(g => g.items.some(f => S.checked[f]));
  const totalBox = all ? '<div class="card total-card"><div><small>Примерная стоимость списка</small><b>' + (priced ? money(total) : 'нет цен') + '</b></div><small>' + (priced === all ? 'Цены есть на все продукты' : 'Цены указаны на ' + priced + ' из ' + all + ' продуктов — остальные не учтены. <button class="link" data-act="shopview" data-v="foods">Указать цены</button>') + '</small></div>' : '';
  $('#viewShop').innerHTML = '<div class="page"><h2>🛒 Покупки</h2>' + seg + '<p class="lead">Сумма сырых/сухих продуктов на выбранные дни — на всех.</p>' + days + totalBox + body + haveBox +
    '<div class="btn-row">' + (anyChecked ? '<button class="btn primary" data-act="bought-to-pantry">🏠 Купленное → в наличии</button>' : '') + '<button class="btn primary" data-act="share-list">📤 Отправить список</button><button class="btn" data-act="copy-list">📋 Скопировать</button><button class="btn" data-act="clear-checks">Снять отметки</button><button class="btn" data-act="to-spend">💰 Записать чек</button></div></div>';
}
const buyUnit = f => f === 'egg' ? 'шт.' : (FOODS[f] && FOODS[f].ml ? 'мл' : 'г');
function draftTotal(d) { const s = d.items.reduce((a, it) => a + (num(it.p) > 0 ? num(it.p) : 0), 0); return d.items.length ? s : (num(d.amt) > 0 ? num(d.amt) : 0); }
function renderSpend(seg) {
  const d = ui.buyDraft || (ui.buyDraft = {d: today(), n: '', amt: '', items: []});
  const foodOpts = sel => shopKeys().map(k => '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + FOODS[k].e + ' ' + esc(FOODS[k].n) + '</option>').join('');
  const lines = d.items.map((it, i) => '<div class="bi"><select data-bi="' + i + ':f">' + foodOpts(it.f) + '</select>' +
    '<input type="number" inputmode="decimal" data-bi="' + i + ':q" placeholder="' + buyUnit(it.f) + '" value="' + esc(it.q) + '" aria-label="Количество, ' + buyUnit(it.f) + '">' +
    '<input type="number" inputmode="decimal" data-bi="' + i + ':p" placeholder="' + esc(S.cur) + '" value="' + esc(it.p) + '" aria-label="Сумма, ' + esc(S.cur) + '"><button class="link" data-act="bi-del" data-i="' + i + '" aria-label="Убрать">✕</button></div>').join('');
  const rows = liveBuys().map(b => '<div class="buy-row"><div><b>' + dShort(b.d) + '</b><small>' + esc(b.n || 'Продукты') + (b.it && b.it.length ? ' · ' + b.it.length + ' поз.' : '') + '</small></div><div class="amt">' + money(b.a) + '</div><button class="link" data-act="buy-del" data-id="' + b.id + '" aria-label="Удалить">✕</button></div>').join('') || '<div class="empty">Покупок пока нет.</div>';
  $('#viewShop').innerHTML = '<div class="page"><h2>🛒 Покупки</h2>' + seg +
    '<div class="stat-tiles"><div><small>7 дней</small><b>' + money(spentSince(7)) + '</b></div><div><small>30 дней</small><b>' + money(spentSince(30)) + '</b></div><div><small>Всего</small><b>' + money(spentSince(0)) + '</b></div></div>' +
    '<div class="card" style="margin-bottom:12px"><h3>Новая покупка</h3><div class="buy-form"><label>Дата<input type="date" data-bd="d" value="' + d.d + '" max="' + today() + '"></label>' +
    '<label>Магазин / заметка<input data-bd="n" maxlength="60" placeholder="напр. Conad" value="' + esc(d.n) + '"></label></div>' +
    (d.items.length ? '<div class="bi-head"><span>Продукт</span><span>Кол-во</span><span>Сумма, ' + esc(S.cur) + '</span><span></span></div>' + lines : '<label class="amt-only">Общая сумма чека, ' + esc(S.cur) + '<input type="number" inputmode="decimal" data-bd="amt" placeholder="0" value="' + esc(d.amt) + '"></label>') +
    '<div class="btn-row" style="margin:10px 0 0"><button class="btn" data-act="bi-add">+ Продукт из чека</button></div>' +
    '<div class="bi-total">Итого: <b id="buyTotal">' + money(draftTotal(d)) + '</b></div>' +
    '<div class="hint">Если добавить продукты из чека, цена за кг сохранится в «Продуктах», а траты покажутся по продуктам в статистике.</div>' +
    '<button class="btn primary" data-act="buy-add" style="margin-top:10px">Сохранить покупку</button></div>' +
    '<div class="card">' + rows + '</div></div>';
}
function renderPantry(seg) {
  const keys = shopKeys();
  const groups = SHOP_ORDER.map(c => ({c, items: keys.filter(k => FOODS[k].shop === c && k !== 'chickenc')})).filter(g => g.items.length);
  const n = keys.filter(k => S.pantry[k]).length;
  $('#viewShop').innerHTML = '<div class="page"><h2>🛒 Покупки</h2>' + seg + '<p class="lead">Отметь, что уже есть дома. Эти продукты не попадут в список покупок, а блюда получат метку «всё есть» или «не хватает».</p>' +
    '<div class="stat-tiles" style="grid-template-columns:1fr 1fr"><div><small>Есть дома</small><b>' + n + '</b></div><div><small>Всего продуктов</small><b>' + keys.length + '</b></div></div>' +
    groups.map(g => '<div class="shop-group"><h3><span>' + g.c + '</span><em class="cnt">' + g.items.length + ' ' + (g.items.length % 10 === 1 && g.items.length !== 11 ? 'позиция' : (g.items.length % 10 >= 2 && g.items.length % 10 <= 4 && (g.items.length < 10 || g.items.length > 20) ? 'позиции' : 'позиций')) + '</em></h3>' + g.items.map(f => { const on = !!S.pantry[f];
      return '<button class="shop-item ' + (on ? 'done have' : '') + '" data-act="pantry-toggle" data-f="' + f + '"><span class="box">' + (on ? '✓' : '') + '</span><span>' + FOODS[f].e + '</span><div class="nm">' + esc(FOODS[f].n) + '</div><div class="qty"><small>' + (on ? 'есть' : 'нет') + '</small></div></button>'; }).join('') + '</div>').join('') +
    '<div class="btn-row"><button class="btn" data-act="pantry-all">Отметить всё</button><button class="btn" data-act="pantry-none">Очистить</button></div></div>';
}
function renderFoods(seg) {
  const keys = shopKeys();
  const groups = SHOP_ORDER.map(c => ({c, items: keys.filter(k => FOODS[k].shop === c)})).filter(g => g.items.length);
  const list = groups.map(g => '<div class="shop-group"><h3><span>' + g.c + '</span><em class="cnt">' + g.items.length + ' ' + (g.items.length % 10 === 1 && g.items.length !== 11 ? 'позиция' : (g.items.length % 10 >= 2 && g.items.length % 10 <= 4 && (g.items.length < 10 || g.items.length > 20) ? 'позиции' : 'позиций')) + '</em></h3>' + g.items.map(k => {
    const food = FOODS[k];
    return '<div class="price-row"><span class="pe">' + food.e + '</span><div class="nm">' + esc(food.n) + '<small>' + food.k + ' ккал · Б' + food.p + ' Ж' + food.f + ' У' + food.c + ' /100 г' + (food.custom ? ' · свой' : '') + '</small></div>' +
      '<label class="price-in"><input type="number" inputmode="decimal" min="0" data-price="' + k + '" value="' + (S.prices[k] || '') + '" placeholder="цена"><span>' + esc(S.cur) + '/' + priceUnit(k) + '</span></label>' +
      (food.custom ? '<button class="link" data-act="food-del" data-id="' + k + '" aria-label="Удалить продукт">✕</button>' : '<span></span>') + '</div>';
  }).join('') + '</div>').join('');
  $('#viewShop').innerHTML = '<div class="page"><h2>🛒 Покупки</h2>' + seg + '<p class="lead">Цены за 1 кг (молоко — за литр, яйца — за штуку). По ним считается стоимость блюд и списка покупок.</p>' + list +
    '<div class="card"><h3>➕ Новый продукт</h3><div class="food-form">' +
    '<label class="wide">Название<input id="nfName" maxlength="40" placeholder="напр. Творог"></label>' +
    '<label>Значок<input id="nfEmoji" maxlength="2" placeholder="🧀" value="🛒"></label>' +
    '<label>Цена, ' + esc(S.cur) + '/кг<input id="nfPrice" type="number" inputmode="decimal" placeholder="0"></label>' +
    '<label>Ккал /100 г<input id="nfK" type="number" inputmode="decimal" placeholder="0"></label>' +
    '<label>Белки<input id="nfP" type="number" inputmode="decimal" placeholder="0"></label>' +
    '<label>Жиры<input id="nfF" type="number" inputmode="decimal" placeholder="0"></label>' +
    '<label>Углеводы<input id="nfC" type="number" inputmode="decimal" placeholder="0"></label>' +
    '<label class="wide">Раздел<select id="nfCat">' + SHOP_ORDER.map(c => '<option' + (c === 'Другое' ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label>' +
    '<label class="wide chk"><input id="nfSnack" type="checkbox" checked> Можно выбрать как перекус</label></div>' +
    '<button class="btn primary" data-act="food-add" style="margin-top:10px">Добавить продукт</button>' +
    '<div class="hint">КБЖУ можно не заполнять — тогда продукт нужен только для учёта трат. Как перекус он считается порциями по ккал, поэтому ккал указывать нужно.</div></div></div>';
}
function shopText() {
  const {tot, list: fl} = shopByCategory();
  const list = fl.map(g => ({c: g.c, items: g.items.filter(f => !S.pantry[f])})).filter(g => g.items.length);
  return '🛒 Покупки (' + S.shopDays.map(i => DAY_NAMES[i]).join(', ') + ')\n' + list.map(g => '\n' + g.c + ':\n' + g.items.map(f => { const q = shopQty(f, tot[f].g); return '• ' + FOODS[f].n + ' — ' + q.main + (q.extra ? ' (' + q.extra + ')' : ''); }).join('\n')).join('\n');
}

/* ================= СТАТИСТИКА ================= */
function periodStats(who, n) {
  const goal = person(who).daily, days = [];
  for (let i = n - 1; i >= 0; i--) {
    const date = ymd(addDays(new Date(), -i)), row = {date, k: 0, p: 0, f: 0, c: 0, cnt: 0};
    for (let si = 0; si < 5; si++) { const e = getEntry(date, si, who); if (e) { row.k += e[0]; row.p += e[1]; row.f += e[2]; row.c += e[3]; row.cnt++; } }
    days.push(row);
  }
  const logged = days.filter(d => d.cnt >= 3), L = logged.length || 1;
  const sum = k => logged.reduce((s, d) => s + d[k], 0);
  const slots = SLOTS.map((_, si) => { let t = 0, c = 0; days.forEach(d => { const e = getEntry(d.date, si, who); if (e) { t += e[0]; c++; } }); return c ? Math.round(t / c) : null; });
  const inRange = logged.filter(d => Math.abs(d.k - goal) <= goal * 0.1).length;
  return {who, days, n, goal, logged: logged.length, avg: Math.round(sum('k') / L), p: Math.round(sum('p') / L), f: Math.round(sum('f') / L), c: Math.round(sum('c') / L), slots, inRange};
}
function barsSVG(st) {
  const W = 320, H = 120, top = 8, bot = 18, n = st.days.length, bw = W / n;
  const max = Math.max(st.goal * 1.25, ...st.days.map(d => d.k)), y = v => top + (H - top - bot) * (1 - v / max);
  let o = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="bars" role="img" aria-label="Ккал по дням">';
  st.days.forEach((d, i) => {
    const x = i * bw + bw * .15, w = bw * .7, h = d.k ? y(0) - y(d.k) : 0;
    o += d.k ? '<rect x="' + f1(x) + '" y="' + f1(y(d.k)) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="3" fill="currentColor" opacity="' + (d.k > st.goal * 1.1 ? '.55' : '1') + '"/>'
             : '<rect x="' + f1(x) + '" y="' + f1(y(0) - 2) + '" width="' + f1(w) + '" height="2" fill="currentColor" opacity=".25"/>';
    if (n <= 14 || i % 5 === 0) o += '<text x="' + f1(x + w / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="9" fill="var(--muted)">' + (n <= 7 ? DAY_NAMES[(parseD(d.date).getDay() + 6) % 7] : parseD(d.date).getDate()) + '</text>';
  });
  return o + '<line x1="0" x2="' + W + '" y1="' + f1(y(st.goal)) + '" y2="' + f1(y(st.goal)) + '" stroke="var(--text)" stroke-dasharray="4 3" opacity=".45"/></svg>';
}
function spendByFood(n) {
  const t = {};
  buysIn(n).forEach(b => (b.it || []).forEach(([f, , p]) => { t[f] = (t[f] || 0) + (+p || 0); }));
  return Object.keys(t).map(f => ({f, p: t[f]})).sort((a, b) => b.p - a.p);
}
function renderStats() {
  const sts = ids().map(w => periodStats(w, ui.period));
  const chips = '<div class="chips" style="margin-bottom:12px">' + [7, 14, 30].map(n => '<button class="chip ' + (ui.period === n ? 'active' : '') + '" data-act="period" data-n="' + n + '">' + n + ' дней</button>').join('') + '</div>';
  const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  const card = st => {
    const w = st.who, diff = st.avg - st.goal, any = st.logged > 0;
    const kc = Math.max(1, st.p * 4 + st.f * 9 + st.c * 4), pc = v => Math.round(v / kc * 100);
    return '<div class="card stat ' + pcl(w) + '"><h3>' + icon(w) + ' ' + esc(nm(w)) + '</h3>' +
      (any ? '<div class="avg"><b>' + fmt(st.avg) + '</b> ккал в день в среднем<small>цель ' + fmt(st.goal) + ' · ' + (diff === 0 ? 'ровно в цель' : sg(diff) + ' к цели') + '</small></div>' + barsSVG(st) +
        '<div class="kv"><span>Дней с 3+ приёмами</span><b>' + st.logged + ' из ' + st.n + '</b></div><div class="kv"><span>Дней в норме (±10%)</span><b>' + st.inRange + '</b></div>' +
        '<div class="kv"><span>Белки / жиры / углеводы</span><b>' + st.p + ' / ' + st.f + ' / ' + st.c + ' г</b></div><div class="kv"><span>Доля ккал Б / Ж / У</span><b>' + pc(st.p * 4) + ' / ' + pc(st.f * 9) + ' / ' + pc(st.c * 4) + ' %</b></div>' +
        '<h4>В среднем по приёмам</h4>' + SLOTS.map((s, si) => '<div class="kv"><span>' + s.n + '</span><b>' + (st.slots[si] == null ? '—' : st.slots[si] + ' ккал') + '</b></div>').join('')
        : '<div class="empty">Пока мало данных: нужен хотя бы один день с 3+ записанными приёмами. Отмечай съеденное в карточке блюда.</div>') + '</div>';
  };
  const ready = sts.filter(s => s.logged);
  const cmp = ready.length > 1 ? '<div class="card"><h3>⚖️ Сравнение</h3><div class="cmp" style="grid-template-columns:1.3fr repeat(' + ready.length + ',1fr)"><span></span>' + ready.map(s => '<b class="' + pcl(s.who) + '">' + esc(nm(s.who)) + '</b>').join('') +
    '<span>Среднее, ккал</span>' + ready.map(s => '<b>' + s.avg + '</b>').join('') +
    '<span>К цели</span>' + ready.map(s => '<b>' + sg(s.avg - s.goal) + '</b>').join('') +
    '<span>Дней в норме</span>' + ready.map(s => '<b>' + s.inRange + '</b>').join('') +
    '<span>Белок, г/день</span>' + ready.map(s => '<b>' + s.p + '</b>').join('') + '</div></div>' : '';
  const spent = spentSince(ui.period), byFood = spendByFood(ui.period), top = byFood[0] ? byFood[0].p : 1;
  const foodRows = byFood.slice(0, 8).map(r => '<div class="spend-row"><span>' + FOODS[r.f].e + ' ' + esc(FOODS[r.f].n) + '</span><div class="sbar"><i style="width:' + Math.round(r.p / top * 100) + '%"></i></div><b>' + money(r.p) + '</b></div>').join('');
  $('#viewStats').innerHTML = '<div class="page"><h2>📊 Статистика</h2><p class="lead">Считается по записям «сколько реально положил(а)» в карточках блюд. В среднем учитываются дни, где записано хотя бы 3 приёма пищи.</p>' + chips +
    '<div class="stat-grid">' + sts.map(card).join('') + '</div>' + cmp +
    '<div class="card" style="margin-top:12px"><h3>💰 Расходы за ' + ui.period + ' дн.</h3><div class="kv"><span>Потрачено</span><b>' + money(spent) + '</b></div><div class="kv"><span>В среднем в день</span><b>' + money(spent / ui.period) + '</b></div>' +
    (foodRows ? '<h4>На что ушли деньги (по чекам с продуктами)</h4>' + foodRows : '<div class="hint">Добавляй в чек продукты с суммами — здесь появится разбивка.</div>') + '</div></div>';
}

/* ================= ЦЕЛИ ================= */
const DS_CATS = [['all', 'Все'], ['ua', '🇺🇦 Украинская'], ['ny', '🎄 Новогодние'], ['b', 'Завтраки'], ['m', 'Обед и ужин'], ['s', 'Перекусы']];
function dsClose() { viewChange(() => { ui.dsOpen = ''; renderFind(); window.scrollTo(0, ui.dsY || 0); syncBack(); }, '#viewFind'); }
function dsDetail(d) {
  let more = '';
  {
      const sl = SLOTS.map((x, i) => '<button class="chip ' + (ui.dsSlot === i ? 'active' : '') + '" data-act="ds-slot" data-i="' + i + '">' + x.n + '</button>').join('');
      const dy = DAY_NAMES.map((x, i) => '<button class="chip ' + (ui.dsDay === i ? 'active' : '') + '" data-act="ds-day" data-i="' + i + '">' + x + '</button>').join('');
      const people = ids();
      if (!people.includes(ui.dsWho)) ui.dsWho = people[0];
      const cards = people.map(w => { const m = scaled(d.id, target(w, ui.dsDay, ui.dsSlot));
        return '<button class="ds-pc ' + pcl(w) + (ui.dsWho === w ? ' on' : '') + '" data-act="ds-who" data-id="' + w + '"><div class="ds-pn">' + icon(w) + ' ' + esc(nm(w)) + '</div><div class="ds-pk">' + m.kcal + '<small> ккал</small></div><div class="ds-pm">Б' + m.p + ' · Ж' + m.fat + ' · У' + m.c + '</div><div class="ds-pm">' + m.weight + ' г</div><div class="ds-pt">' + (ui.dsWho === w ? 'Состав ниже' : 'Показать состав') + '</div></button>'; }).join('');
      const who = people.map(w => '<button class="chip ' + (ui.dsWho === w ? 'active' : '') + '" data-act="ds-who" data-id="' + w + '">' + esc(nm(w)) + '</button>').join('');
      const mm = scaled(d.id, target(ui.dsWho, ui.dsDay, ui.dsSlot));
      const rows = mm.items.map(it => { const food = FOODS[it.f], h = hh(it.f, it.g);
        return '<div class="item"><i style="background:' + GROUPS[food.grp].c + '"></i><span>' + food.e + '</span><div class="nm">' + esc(food.n) + '</div><div class="q"><b>' + qty(it.f, it.g) + '</b>' + (h ? '<small>' + h + '</small>' : '') + '</div></div>'; }).join('');
      const planOpen = ui.dsPlan === d.id, done = ui.dsDone === d.id;
      more = '<div class="ds-more"><div class="hero ds-hero">' + art(d, 'hero-art') + '<div class="hero-shade"></div><div class="hero-body"><div class="when">' + esc((d.cats || []).map(c => ({b: 'Завтрак', s: 'Перекус', m: 'Обед и ужин'})[c]).filter(Boolean).join(' · ')) + '</div><h2>' + esc(d.n) + '</h2></div></div>' +
        '<div class="ds-sec"><div class="ds-st">На порцию · ' + SLOTS[ui.dsSlot].n.toLowerCase() + ', ' + DAY_NAMES[ui.dsDay] + '</div><div class="ds-pcs">' + cards + '</div></div>' +
        '<div class="ds-sec ds-comp ' + pcl(ui.dsWho) + '"><div class="ds-st">Состав · ' + esc(nm(ui.dsWho)) + ': ' + mm.kcal + ' ккал, ' + mm.weight + ' г</div><div class="ds-ings">' + rows + '</div><div class="bp-m">Б' + mm.p + ' · Ж' + mm.fat + ' · У' + mm.c + '</div></div>' +
        '<div class="ds-sec"><div class="ds-st">Приготовление</div><ol class="steps">' + d.steps.map(x => '<li><span>' + esc(x) + '</span></li>').join('') + '</ol>' + (d.store ? '<div class="store">🥡 ' + esc(d.store) + '</div>' : '') + '</div>' +
        '<div class="ds-plan open"><div class="ds-plan-in">' +
        '<div class="ds-sec"><div class="ds-st">Когда</div><div class="ds-days">' + dy + '</div></div>' +
        '<div class="ds-sec"><div class="ds-st">Приём пищи</div><div class="ds-cats">' + sl + '</div></div>' +
        '<button class="btn primary ds-put' + (done ? ' done' : '') + '" data-act="ds-put" data-id="' + d.id + '">' + (done ? '✓ Поставлено: ' : 'Поставить: ') + DAY_NAMES[ui.dsDay] + ', ' + SLOTS[ui.dsSlot].n.toLowerCase() + '</button></div></div>' + (d.mine ? '<button class="btn danger ds-del" data-act="dish-del" data-id="' + d.id + '">Удалить своё блюдо</button>' : '') + '</div>';
  }
  return more;
}
function renderFind() {
  const q = ui.dsQ.trim().toLowerCase();
  const list = DISHES.filter(d => (ui.dsCat === 'all' || d.cats.includes(ui.dsCat) || (d.tags || []).includes(ui.dsCat)) &&
    (!q || d.n.toLowerCase().includes(q) || d.ing.some(([f]) => FOODS[f].n.toLowerCase().includes(q))));
  if (ui.dsOpen && DISH[ui.dsOpen]) {
    $('#viewFind').innerHTML = '<div class="page ds-page"><div class="detail-bar"><button data-act="ds-back">‹ К списку блюд</button></div>' + dsDetail(DISH[ui.dsOpen]) + '</div>';
    return;
  }
  const cards = list.slice(0, ui.dsLimit).map(d => {
    return '<div class="ds-item"><button class="ds-row" data-act="ds-open" data-id="' + d.id + '"><div class="ds-thumb">' + art(d) + '</div><div class="ds-txt"><div class="ds-name">' + esc(d.n) + '</div>' + stockBadge(d) + '</div><span class="ds-chev">›</span></button></div>';
  }).join('') || '<div class="empty">Ничего не найдено.</div>';
  $('#viewFind').innerHTML = '<div class="page"><h2>🔎 Поиск блюд</h2><div class="ds-head"><input id="findQ" type="search" placeholder="Название или продукт" autocomplete="off" value="' + esc(ui.dsQ) + '">' +
    '<div class="ds-cats">' + DS_CATS.map(([k, n]) => '<button class="chip ' + (ui.dsCat === k ? 'active' : '') + '" data-act="ds-cat" data-c="' + k + '">' + n + '</button>').join('') + '</div>' +
    '<div class="ds-count">Найдено ' + list.length + ' из ' + DISHES.length + '</div></div><div class="ds-list">' + cards + '</div>' + (list.length > ui.dsLimit ? '<button class="btn ds-more-btn" data-act="ds-more">Показать ещё ' + Math.min(40, list.length - ui.dsLimit) + '</button>' : '') + '</div>';
}
function renderGoals() {
  const n = S.people.length;
  const people = S.people.map(p => '<div class="who-edit ' + pcl(p.id) + '"><div class="we-top"><span class="we-ic">' + icon(p.id) + '</span><input value="' + esc(p.name) + '" data-pname="' + p.id + '" maxlength="14" aria-label="Имя">' +
    (n > 1 ? '<button class="link" data-act="person-del" data-id="' + p.id + '" aria-label="Удалить человека">✕</button>' : '') + '</div>' +
    '<label class="we-l">ккал в день</label>' + stepper({act: 'daily', data: 'data-who="' + p.id + '"', step: 50, input: 'data-daily="' + p.id + '"'}, p.daily, '') + '</div>').join('');
  const rows = SLOTS.map((s, si) => '<tr><td class="goal-name">' + s.n + ' <small>' + s.t + '</small></td>' + S.people.map(p => '<td class="' + pcl(p.id) + '">' + slotTargets(p.id)[si] + '</td>').join('') + '</tr>').join('');
  $('#viewGoals').innerHTML = '<div class="page"><h2>🎯 Цели и люди</h2><p class="lead">Задай ккал на день — они сами распределятся по приёмам пищи. Для отдельного приёма цель можно поправить в карточке блюда.</p>' +
    '<div class="people-grid">' + people + '</div>' +
    (n < MAX_PEOPLE ? '<button class="btn" data-act="person-add" style="margin:10px 0 12px">➕ Добавить человека</button>' : '') +
    '<div class="card"><h3>Как распределится по приёмам, ккал</h3><div class="table-wrap"><table class="goal-table"><thead><tr><th></th>' + S.people.map(p => '<th class="' + pcl(p.id) + '">' + esc(p.name) + '</th>').join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
    famCard() +
    '<div class="card" style="margin-top:12px"><h3>Валюта</h3><div class="field"><div><label>Знак или код (по умолчанию L — албанский лек)</label><input value="' + esc(S.cur) + '" data-cur maxlength="4"></div></div></div>' +
    '<div class="btn-row"><button class="btn primary" data-act="regen-med">🫒 Меню по средиземноморским принципам</button><button class="btn" data-act="regen">🎲 Случайная неделя</button><button class="btn" data-act="reset-plan">Вернуть исходное меню</button><button class="btn danger" data-act="reset-all">Сбросить всё</button></div>' +
    '<div class="card about"><p><b>Как считаются порции.</b> Продукты блюда умножаются так, чтобы получились выбранные ккал, и округляются до шага кухонных весов.</p><p>КБЖУ — по справочным значениям для сырых продуктов; у разных марок они отличаются. Это ориентир, а не медицинская рекомендация.</p></div></div>';
}

/* ================= выбор блюда ================= */
function openPicker(slot) {
  ui.pickSlot = slot; ui.query = ''; $('#dishSearch').value = '';
  $('#sheetTitle').textContent = DAY_FULL[ui.day] + ' · ' + SLOTS[slot].n;
  const sh = $('#sheet'); sh.classList.remove('closing'); sh.hidden = false; document.body.style.overflow = 'hidden';
  $('#dishList').innerHTML = '';
  requestAnimationFrame(() => { if (!sh.hidden) renderPicker(); });
  try { history.pushState({sheet: 1}, ''); } catch (e) {}
  syncBack();
}
function closePicker(fromPop) {
  const sh = $('#sheet'); if (sh.hidden) return;
  $('#builder').hidden = true;
  if (!fromPop) { try { if (history.state && history.state.sheet) { ui.skipPop = true; history.back(); } } catch (e) {} }
  sh.hidden = true; document.body.style.overflow = ''; syncBack();
}
function goBack() {
  if (!$('#builder').hidden) closeBuilder();
  else if (!$('#sheet').hidden) closePicker();
  else if (ui.tab === 'find' && ui.dsOpen) dsClose();
  else if (ui.tab === 'menu' && ui.detail) { ui.detail = false; render(); window.scrollTo(0, 0); }
  else if (ui.tab !== 'menu') { ui.tab = 'menu'; render(); window.scrollTo(0, 0); }
}

/* ================= своё блюдо ================= */
function bldDish() {
  const b = ui.bld, ing = b.items.filter(x => FOODS[x.f] && x.g > 0).map(x => [x.f, x.g]);
  const adj = ing.length ? ing.slice().sort((a, c) => FOODS[c[0]].k * c[1] - FOODS[a[0]].k * a[1])[0][0] : '';
  return {id: 'tmp', n: b.name, cats: [b.cat], adj, ing};
}
function openBuilder() {
  ui.bld = {name: '', items: [], cat: SLOTS[ui.pickSlot].cat, q: ''};
  $('#builder').hidden = false; renderBuilder(); renderBldFoods();
  try { $('#bldPanel').scrollTop = 0; } catch (e) {}
}
function closeBuilder() { $('#builder').hidden = true; }
function bldFoodRows() {
  const q = (ui.bld.q || '').trim().toLowerCase(), used = new Set(ui.bld.items.map(x => x.f));
  const l = Object.keys(FOODS).filter(k => !used.has(k) && FOODS[k].k > 0 && (!q || FOODS[k].n.toLowerCase().includes(q))).sort((a, c) => FOODS[a].n.localeCompare(FOODS[c].n, 'ru')).slice(0, 40);
  return l.map(k => '<button class="bf" data-act="bld-add" data-f="' + k + '"><span class="bf-e">' + FOODS[k].e + '</span><span class="bf-n">' + esc(FOODS[k].n) + '</span><small>' + FOODS[k].k + ' ккал/100</small><span class="bf-p">' + ic('plus') + '</span></button>').join('') || '<div class="empty">Ничего не найдено.</div>';
}
function renderBldFoods() { const el = $('#bldFoods'); if (el) el.innerHTML = bldFoodRows(); }
function bldPreview() {
  const b = ui.bld; if (!b.items.length) return '<div class="hint">Выбери хотя бы один продукт — здесь появится, сколько кому съесть.</div>';
  const d = bldDish();
  return ids().map(w => { const m = Calc.scaleDish(d, target(w, ui.day, ui.pickSlot), FOODS);
    return '<div class="bp ' + pcl(w) + '"><div class="bp-h">' + icon(w) + ' ' + esc(nm(w)) + '<b>' + m.kcal + ' ккал</b></div>' +
      m.items.map(it => '<div class="bp-r"><span>' + FOODS[it.f].e + ' ' + esc(FOODS[it.f].n) + '</span><b>' + Calc.fmtQty(FOODS[it.f], it.g) + '</b>' + (Calc.household(FOODS[it.f], it.g) ? '<small>' + Calc.household(FOODS[it.f], it.g) + '</small>' : '') + '</div>').join('') +
      '<div class="bp-m">Б' + m.p + ' · Ж' + m.fat + ' · У' + m.c + '</div></div>'; }).join('');
}
function renderBuilder() {
  const b = ui.bld, cats = [['b', 'Завтрак'], ['s', 'Перекус'], ['m', 'Обед / ужин']];
  const sel = b.items.map((x, i) => '<div class="bs"><span class="bf-e">' + FOODS[x.f].e + '</span><div class="bs-n">' + esc(FOODS[x.f].n) + '<small>доля в блюде, г</small></div>' +
    '<input type="number" inputmode="decimal" value="' + x.g + '" data-bg="' + i + '" aria-label="Граммы"><button class="bs-x" data-act="bld-del" data-i="' + i + '" aria-label="Убрать">' + ic('x') + '</button></div>').join('');
  $('#bldBody').innerHTML = '<div class="field"><label>Название</label><input id="bldName" data-bname placeholder="Например: Яблоко" maxlength="40" value="' + esc(b.name) + '"></div>' +
    '<div class="ds-st">Для какого приёма</div><div class="chips">' + cats.map(([k, n]) => '<button class="chip ' + (b.cat === k ? 'active' : '') + '" data-act="bld-cat" data-c="' + k + '">' + n + '</button>').join('') + '</div>' +
    '<div class="ds-st">Состав' + (b.items.length > 1 ? ' · граммы задают соотношение, итог подгоняется под ккал' : '') + '</div>' + (sel || '<div class="hint">Добавь продукты из списка ниже.</div>') +
    '<div class="ds-st">Сколько кому съесть · ' + SLOTS[ui.pickSlot].n.toLowerCase() + ', ' + DAY_NAMES[ui.day] + '</div><div id="bldPrev" class="bps">' + bldPreview() + '</div>' +
    '<button class="btn primary bld-save" data-act="bld-save"' + (b.items.length ? '' : ' disabled') + '>Сохранить и поставить</button>' +
    '<div class="ds-st">Продукты</div><input id="bldQ" data-bq type="search" placeholder="Найти продукт" autocomplete="off" value="' + esc(b.q) + '"><div id="bldFoods" class="bfl"></div>';
  renderBldFoods();
}
function bldSave() {
  const b = ui.bld; if (!b.items.length) return;
  const f0 = FOODS[b.items[0].f], name = (b.name.trim() || b.items.map(x => FOODS[x.f].n).join(' + ')).slice(0, 40);
  const id = 'u_' + uid('');
  S.cdishes[id] = {n: name, cats: [b.cat], ing: b.items.filter(x => x.g > 0).map(x => [x.f, x.g])};
  applyCustom(S.custom, S.cdishes);
  closeBuilder(); setDish(id);
}
function pickerList() {
  const cat = SLOTS[ui.pickSlot].cat, q = ui.query.trim().toLowerCase();
  let l = DISHES.filter(d => ui.filter === 'all' || d.cats.includes(cat));
  if (q) l = l.filter(d => d.n.toLowerCase().includes(q) || d.ing.some(([f]) => FOODS[f].n.toLowerCase().includes(q)));
  return l;
}
const fits = (a, b) => a.k <= 2.3 && a.k >= 0.45 && b.k <= 2.3 && b.k >= 0.45;
const fitsAll = (id, day, slot) => ids().every(w => { const m = scaled(id, target(w, day, slot)); return m.k <= 2.3 && m.k >= 0.45; });
function renderPicker() {
  document.querySelectorAll('[data-act=filter]').forEach(b => b.classList.toggle('active', b.dataset.filter === ui.filter));
  document.querySelectorAll('[data-act=scope]').forEach(b => b.classList.toggle('active', (b.dataset.scope === 'all') === ui.applyAll));
  const cur = S.plan[ui.day][ui.pickSlot];
  $('#dishList').innerHTML = pickerList().map(d => {
    const off = !fitsAll(d.id, ui.day, ui.pickSlot);
    const lines = ids().map(w => { const m = scaled(d.id, target(w, ui.day, ui.pickSlot)); return '<div class="ln ' + pcl(w) + '">' + esc(nm(w)) + ' ' + m.kcal + ' ккал · Б' + m.p + ' Ж' + m.fat + ' У' + m.c + ' · ' + m.weight + ' г</div>'; }).join('');
    return '<button class="dish ' + (d.id === cur ? 'sel' : '') + ' ' + (off ? 'off' : '') + '" data-act="choose" data-id="' + d.id + '"><div class="thumb">' + art(d) + '</div><div style="min-width:0"><h4>' + esc(d.n) + '</h4>' + lines + (off ? '<div class="flag">⚠ порция выйдет слишком большой или маленькой</div>' : '') + (stockBadge(d) ? '<div style="margin-top:4px">' + stockBadge(d) + '</div>' : '') + '</div></button>';
  }).join('') || '<div class="empty">Ничего не найдено.</div>';
}
function setDish(id) {
  if (ui.applyAll) S.plan.forEach(row => { row[ui.pickSlot] = id; }); else S.plan[ui.day][ui.pickSlot] = id;
  save(); haptic('ok'); closePicker(); render(); toast(ui.applyAll ? 'Блюдо стоит на всю неделю' : 'Блюдо заменено');
}

/* ================= действия ================= */
function setOv(who, v) {
  const key = ui.day + '-' + ui.slot, o = S.ov[key] || (S.ov[key] = {});
  v = clampKcal(v);
  if (v === slotTargets(who)[ui.slot]) { delete o[who]; if (!Object.keys(o).length) delete S.ov[key]; } else o[who] = v;
}
function dayText(di) {
  const lines = ['📅 ' + DAY_FULL[di] + ', ' + dShort(dateOf(di))];
  SLOTS.forEach((s, si) => { lines.push('\n' + s.t + ' ' + s.n + ' — ' + DISH[S.plan[di][si]].n);
    ids().forEach(w => { const m = meal(di, si, w); lines.push('  ' + nm(w) + ' (' + m.kcal + ' ккал): ' + m.items.map(it => FOODS[it.f].n.toLowerCase() + ' ' + qty(it.f, it.g)).join(', ')); }); });
  return lines.join('\n');
}
async function shareText(text) {
  try {
    if (inTG) { tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(location.href.split('#')[0]) + '&text=' + encodeURIComponent(text)); return; }
    if (navigator.share) { await navigator.share({text}); return; }
    await navigator.clipboard.writeText(text); toast('Скопировано');
  } catch (e) { if (e && e.name !== 'AbortError') { try { await navigator.clipboard.writeText(text); toast('Скопировано'); } catch (_) { prompt('Скопируй текст:', text); } } }
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function regenWeek(med) {
  let plan = null;
  for (let attempt = 0; attempt < (med ? 600 : 1); attempt++) {
    plan = randomPlan();
    if (!med || medOK(plan)) break;
  }
  S.plan = plan;
}
function randomPlan() {
  const recent = {b: [], s: [], m: []}, plan = [];
  for (let di = 0; di < 7; di++) {
    const row = [];
    SLOTS.forEach(s => {
      const pool = shuffle(DISHES.filter(d => d.cats.includes(s.cat) && !(d.tags || []).includes('treat') && !(d.tags || []).includes('ny'))), keep = Math.min(s.cat === 'm' ? 5 : s.cat === 'b' ? 4 : 3, Math.max(0, pool.length - 1));
      const pick = pool.find(d => !recent[s.cat].includes(d.id) && !row.includes(d.id)) || pool[0];
      recent[s.cat].push(pick.id); while (recent[s.cat].length > keep) recent[s.cat].shift(); row.push(pick.id);
    });
    plan.push(row);
  }
  return plan;
}
/* Принципы средиземноморского питания (Oldways / Harvard Healthy Eating Plate / Dietary Guidelines):
   рыба ≥ 2 раза в неделю, бобовые ≥ 3, птицы не больше половины обедов и ужинов,
   яйца на завтрак не каждый день, орехи часто, сладкое редко. */
function medOK(plan) {
  const has = (id, f) => DISH[id].ing.some(i => i[0] === f);
  const mains = [], bfs = [], snacks = [];
  plan.forEach(r => { mains.push(r[2], r[4]); bfs.push(r[0]); snacks.push(r[1], r[3]); });
  const fish = mains.filter(id => has(id, 'tuna')).length;
  const beans = mains.filter(id => has(id, 'beans')).length;
  const chicken = mains.filter(id => has(id, 'chicken') || has(id, 'chickenc')).length;
  const eggB = bfs.filter(id => has(id, 'egg')).length;
  const sweets = snacks.filter(id => has(id, 'choc')).length;
  const nuts = snacks.concat(bfs).filter(id => has(id, 'almond') || has(id, 'walnut')).length;
  const dup = plan.some((r, i) => i && (r[2] === plan[i - 1][2] || r[4] === plan[i - 1][4]));
  return fish >= 3 && beans >= 3 && chicken <= 7 && eggB <= 4 && sweets <= 2 && nuts >= 3 && !dup;
}
function readLog(who) {
  const box = document.querySelector('[data-logbox="' + who + '"]');
  if (!box) return null;
  const wt = +box.dataset.wt, kc = +box.dataset.kc;
  const g = num(box.querySelector('[data-lg]').value), k = num(box.querySelector('[data-lk]').value);
  const factor = box.dataset.last === 'k' ? k / kc : g / wt;
  return isFinite(factor) && factor >= 0 && factor < 10 ? factor : null;
}
function afterLog() { save(); haptic('ok'); render(); toast('Записано'); }
function updPrice(f, q, p) { if (q > 0 && p > 0) S.prices[f] = Math.round((f === 'egg' ? p / q : p / q * 1000) * 100) / 100; }


/* ===== «Number pop-in»: цифры ккал вылетают и появляются при +/− ===== */
function popKey(i) { return (i.dataset.daily ? 'd' + i.dataset.daily : 'k' + i.dataset.kcalInput); }
function popSet(el, str, prev) {
  let same = 0;
  while (same < prev.length && same < str.length && prev[same] === str[same]) same++;
  el.classList.remove('is-animating'); el.textContent = '';
  str.split('').forEach((ch, i) => {
    const fresh = document.createElement('span'); fresh.className = 'p9-char'; fresh.textContent = ch;
    const fromEnd = str.length - 1 - i, stagger = fromEnd === 1 ? '1' : fromEnd === 0 ? '2' : null;
    if (i < same || ch < '0' || ch > '9') { fresh.setAttribute('data-same', ''); el.appendChild(fresh); return; }
    const slot = document.createElement('span'); slot.className = 'p9-slot'; if (stagger) slot.setAttribute('data-stagger', stagger);
    const oc = prev[prev.length - (str.length - i)];
    if (oc !== undefined && oc >= '0' && oc <= '9') { const o = document.createElement('span'); o.className = 'p9-old'; o.setAttribute('aria-hidden', 'true'); o.textContent = oc; slot.appendChild(o); }
    slot.appendChild(fresh); el.appendChild(slot);
  });
  void el.offsetHeight; el.classList.add('is-animating');
}
function withPop(fn) {
  const before = {};
  document.querySelectorAll('input[data-daily],input[data-kcal-input]').forEach(i => { before[popKey(i)] = i.value; });
  fn();
  if (REDUCE) return;
  document.querySelectorAll('input[data-daily],input[data-kcal-input]').forEach(i => {
    const prev = before[popKey(i)]; if (prev === undefined || prev === i.value || !i.offsetParent) return;
    const host = i.parentElement, cs = getComputedStyle(i), hr = host.getBoundingClientRect(), ir = i.getBoundingClientRect();
    const ov = document.createElement('div'); ov.className = 'p9-number p9-over'; ov.setAttribute('aria-hidden', 'true');
    ov.style.cssText = 'left:' + (ir.left - hr.left) + 'px;top:' + (ir.top - hr.top) + 'px;width:' + ir.width + 'px;height:' + ir.height + 'px;font-size:' + cs.fontSize + ';line-height:' + ir.height + 'px;font-weight:' + cs.fontWeight;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(ov); host.classList.add('p9-on'); popSet(ov, i.value, prev);
    setTimeout(() => { ov.remove(); host.classList.remove('p9-on'); }, 900);
  });
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, D = Number(el.dataset.d), who = el.dataset.who;
  switch (a) {
    case 'theme': { const dark = document.documentElement.dataset.theme === 'dark'; try { localStorage.setItem(THEME_KEY, dark ? 'light' : 'dark'); } catch (e) {} applyTheme(); haptic(); break; }
    case 'tab': { if (ui.tab === el.dataset.tab) { window.scrollTo({top: 0, behavior: 'smooth'}); break; }
      const nt = el.dataset.tab; haptic();
      document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === nt)); syncPill(true);
      viewChange(() => { ui.tab = nt; render(); window.scrollTo(0, 0); }); break; }
    case 'week': ui.weekOff += D; ui.detail = false; render(); break;
    case 'day': { const same = +el.dataset.i === ui.day && !ui.detail; ui.day = +el.dataset.i; ui.detail = false; haptic(); if (same) { focusToggle(); break; } render(); stagger($('#mealList')); break; }
    case 'focus-toggle': focusToggle(); haptic(); break;
    case 'focus-open': { const si = +el.dataset.i; haptic(); viewChange(() => { ui.slot = si; ui.detail = true; try { history.pushState({d: 1}, ''); } catch (e) {} render(); window.scrollTo(0, 0); }, '#menuGrid', '#menuGrid'); break; }
    case 'slot': { const si = +el.dataset.i; haptic(); viewChange(() => { ui.slot = si; ui.detail = true; try { history.pushState({d: 1}, ''); } catch (e) {} render(); window.scrollTo(0, 0); }, '#menuGrid', '#menuGrid'); break; }
    case 'swap': ui.slot = +el.dataset.i; renderMealList(); openPicker(ui.slot); break;
    case 'back': viewChange(() => { ui.detail = false; try { if (history.state && history.state.d) history.back(); } catch (e) {} render(); window.scrollTo(0, 0); }, '#menuGrid', '#menuGrid'); break;
    case 'pick': openPicker(ui.slot); break;
    case 'close-sheet': closePicker(); break;
    case 'bld-open': openBuilder(); break;
    case 'bld-close': closeBuilder(); break;
    case 'bld-add': { const f = el.dataset.f, fd = FOODS[f]; if (!fd) break; const g = Math.max(fd.step || 5, Calc.roundStep(100 / fd.k * 100, fd.step || 5)); ui.bld.items.push({f, g}); ui.bld.q = ''; renderBuilder(); break; }
    case 'bld-del': ui.bld.items.splice(+el.dataset.i, 1); renderBuilder(); break;
    case 'bld-cat': ui.bld.cat = el.dataset.c; renderBuilder(); break;
    case 'bld-save': bldSave(); break;
    case 'dish-del': { const id = el.dataset.id; ask('Удалить своё блюдо?', () => { delete S.cdishes[id]; applyCustom(S.custom, S.cdishes); S.plan = S.plan.map((row, di) => row.map((v, si) => DISH[v] ? v : DEFAULT_PLAN[di][si])); ui.dsOpen = ''; save(); render(); }); break; }
    case 'filter': ui.filter = el.dataset.filter; renderPicker(); break;
    case 'scope': ui.applyAll = el.dataset.scope === 'all'; renderPicker(); break;
    case 'random': { const cur = S.plan[ui.day][ui.pickSlot];
      const pool = pickerList().filter(d => d.id !== cur && fitsAll(d.id, ui.day, ui.pickSlot));
      if (pool.length) setDish(pool[Math.floor(Math.random() * pool.length)].id); else toast('Подходящих блюд нет'); break; }
    case 'choose': setDish(el.dataset.id); break;
    case 'daily': { const p = person(who); if (p) { p.daily = clampKcal(p.daily + D, 600, 6000); haptic(); save(); withPop(render); } break; }
    case 'kcal': setOv(who, target(who, ui.day, ui.slot) + D); haptic(); save(); withPop(render); break;
    case 'reset-ov': { const key = ui.day + '-' + ui.slot; if (S.ov[key]) { delete S.ov[key][who]; if (!Object.keys(S.ov[key]).length) delete S.ov[key]; } save(); render(); break; }
    case 'batch': S.batch = +el.dataset.n; save(); renderDetail(); break;
    case 'log-save': { const f = readLog(who); if (f == null) { toast('Введи вес или ккал'); break; } logOne(dateOf(ui.day), ui.slot, who, f, S.plan[ui.day][ui.slot], meal(ui.day, ui.slot, who)); afterLog(); break; }
    case 'log-plan': logOne(dateOf(ui.day), ui.slot, who, 1, S.plan[ui.day][ui.slot], meal(ui.day, ui.slot, who)); afterLog(); break;
    case 'log-skip': putEntry(dateOf(ui.day), ui.slot, who, [0, 0, 0, 0, 0, Date.now(), S.plan[ui.day][ui.slot]]); afterLog(); break;
    case 'log-del': putEntry(dateOf(ui.day), ui.slot, who, [null, 0, 0, 0, 0, Date.now(), '']); save(); render(); break;
    case 'share-day': shareText(dayText(ui.day)); break;
    case 'shop-day': { const i = +el.dataset.i; S.shopDays = S.shopDays.includes(i) ? S.shopDays.filter(x => x !== i) : S.shopDays.concat(i).sort(); save(); renderShop(); break; }
    case 'check': { const f = el.dataset.f; S.checked[f] ? delete S.checked[f] : (S.checked[f] = 1); haptic(); save(); renderShop(); break; }
    case 'clear-checks': S.checked = {}; save(); renderShop(); break;
    case 'copy-list': (navigator.clipboard ? navigator.clipboard.writeText(shopText()) : Promise.reject()).then(() => toast('Список скопирован'), () => prompt('Скопируй список:', shopText())); break;
    case 'share-list': shareText(shopText()); break;
    case 'shopview': ui.shopView = el.dataset.v; renderShop(); window.scrollTo(0, 0); break;
    case 'to-spend': ui.shopView = 'spend'; ui.buyDraft = {d: today(), n: 'Продукты на ' + S.shopDays.map(i => DAY_NAMES[i]).join(', '), amt: '', items: []}; renderShop(); window.scrollTo(0, 0); break;
    case 'bi-add': { const d = ui.buyDraft; const first = shopKeys()[0]; d.items.push({f: first, q: '', p: ''}); renderShop(); break; }
    case 'bi-del': ui.buyDraft.items.splice(+el.dataset.i, 1); renderShop(); break;
    case 'buy-add': {
      const d = ui.buyDraft; if (!d) break;
      const items = d.items.filter(it => num(it.p) > 0).map(it => [it.f, num(it.q) > 0 ? num(it.q) : 0, num(it.p)]);
      const total = items.length ? items.reduce((s, it) => s + it[2], 0) : num(d.amt);
      if (!(total > 0)) { toast('Введи сумму'); break; }
      if (!d.d) d.d = today();
      items.forEach(([f, q, p]) => updPrice(f, q, p));
      S.buys.push({id: uid('b'), d: d.d, a: Math.round(total * 100) / 100, n: d.n.trim(), it: items, ts: Date.now()});
      markDirty(monthKey(d.d)); ui.buyDraft = null; save(); haptic('ok'); renderShop(); toast('Покупка записана'); break; }
    case 'buy-del': { const b = S.buys.find(x => x.id === el.dataset.id); if (b) { b.del = 1; b.ts = Date.now(); markDirty(monthKey(b.d)); save(); renderShop(); } break; }
    case 'food-add': {
      const name = $('#nfName').value.trim(); if (!name) { toast('Введи название'); break; }
      const k = num($('#nfK').value) || 0, pr = num($('#nfPrice').value);
      const snack = $('#nfSnack').checked;
      if (snack && !(k > 0)) { toast('Для перекуса нужны ккал на 100 г'); break; }
      const id = uid('x');
      S.custom[id] = {n: name.slice(0, 40), e: ($('#nfEmoji').value.trim() || '🛒').slice(0, 4), k, p: num($('#nfP').value) || 0, f: num($('#nfF').value) || 0, c: num($('#nfC').value) || 0, cat: $('#nfCat').value, snack};
      if (pr > 0) S.prices[id] = pr;
      applyCustom(S.custom, S.cdishes); save(); haptic('ok'); render(); toast('Продукт добавлен'); break; }
    case 'food-del': ask('Удалить продукт «' + (FOODS[el.dataset.id] || {n: ''}).n + '»?', () => {
      const id = el.dataset.id; delete S.custom[id]; delete S.prices[id];
      applyCustom(S.custom, S.cdishes); S.plan = S.plan.map((row, di) => row.map((v, si) => DISH[v] ? v : DEFAULT_PLAN[di][si])); save(); render(); }); break;
    case 'pantry-toggle': { const f = el.dataset.f; S.pantry[f] ? delete S.pantry[f] : (S.pantry[f] = 1); haptic(); save(); const y = window.scrollY; renderShop(); window.scrollTo(0, y); break; }
    case 'pantry-all': shopKeys().forEach(k => { S.pantry[k] = 1; }); save(); renderShop(); break;
    case 'pantry-none': S.pantry = {}; save(); renderShop(); break;
    case 'bought-to-pantry': Object.keys(S.checked).forEach(f => { S.pantry[f] = 1; }); S.checked = {}; save(); haptic('ok'); renderShop(); toast('Отмечено: есть дома'); break;
    case 'have-dish': dishStock(DISH[S.plan[ui.day][ui.slot]]).miss.forEach(f => { S.pantry[f] = 1; }); save(); haptic('ok'); render(); toast('Продукты добавлены в наличие'); break;
    case 'regen-med': regenWeek(true); save(); render(); toast('Собрана средиземноморская неделя'); haptic('ok'); break;
    case 'fam-create': famCreate(); break;
    case 'fam-join': famJoin(($('#famCode') || {}).value ? $('#famCode').value.trim() : ''); break;
    case 'fam-now': famStat = {ok: null, t: Date.now(), err: ''}; famUI(); famSync(); break;
    case 'fam-copy': (navigator.clipboard ? navigator.clipboard.writeText(fam) : Promise.reject()).then(() => toast('Код скопирован'), () => prompt('Код семьи:', fam)); break;
    case 'fam-invite': { const link = famInvite(), txt = 'Присоединяйся к нашему меню на неделю';
      try { if (inTG) { tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(txt)); break; } if (navigator.share) { navigator.share({text: txt + ' ' + link}).catch(() => {}); break; } } catch (e) {}
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => toast('Ссылка скопирована'), () => prompt('Ссылка-приглашение:', link)); break; }
    case 'fam-leave': ask('Выйти из семьи? Данные останутся на этом устройстве, но перестанут синхронизироваться.', famLeave); break;
    case 'ds-more': ui.dsLimit += 40; renderFind(); break;
    case 'ds-open': ui.dsY = window.scrollY; try { history.pushState({ds: 1}, ''); } catch (e) {} viewChange(() => { ui.dsOpen = el.dataset.id; ui.dsPlan = ''; ui.dsDone = ''; renderFind(); window.scrollTo(0, 0); syncBack(); }, '#viewFind'); break;
    case 'ds-back': try { if (history.state && history.state.ds) { history.back(); break; } } catch (e) {} dsClose(); break;
    case 'ds-cat': ui.dsCat = el.dataset.c; ui.dsOpen = ''; ui.dsLimit = 40; renderFind(); break;
    case 'ds-day': ui.dsDay = +el.dataset.i; ui.dsDone = ''; renderFind(); break;
    case 'ds-who': ui.dsWho = el.dataset.id; renderFind(); break;
    case 'ds-plan': ui.dsPlan = ui.dsPlan === el.dataset.id ? '' : el.dataset.id; ui.dsDone = ''; renderFind(); break;
    case 'ds-slot': ui.dsSlot = +el.dataset.i; ui.dsDone = ''; renderFind(); break;
    case 'ds-put': S.plan[ui.dsDay][ui.dsSlot] = el.dataset.id; save(); haptic('ok'); toast('Поставил: ' + DAY_FULL[ui.dsDay] + ', ' + SLOTS[ui.dsSlot].n.toLowerCase()); ui.dsDone = el.dataset.id; renderFind(); break;
    case 'person-add': if (S.people.length < MAX_PEOPLE) { S.people.push({id: uid('p'), name: 'Человек ' + (S.people.length + 1), daily: 2000}); save(); render(); } break;
    case 'person-del': { const id = el.dataset.id; ask('Убрать «' + nm(id) + '» из списка? Записи о съеденном сохранятся, но показываться не будут.', () => { S.people = S.people.filter(p => p.id !== id); Object.keys(S.ov).forEach(k => { delete S.ov[k][id]; if (!Object.keys(S.ov[k]).length) delete S.ov[k]; }); save(); render(); }); break; }
    case 'period': ui.period = +el.dataset.n; renderStats(); break;
    case 'regen': regenWeek(); save(); render(); toast('Новая неделя собрана'); haptic('ok'); break;
    case 'reset-plan': S.plan = DEFAULT_PLAN.map(r => r.slice()); save(); render(); toast('Исходное меню возвращено'); break;
    case 'reset-all': ask('Сбросить меню, цели, записи, наличие, цены и покупки?', () => { S = defaults(); applyCustom({}, {}); save(); render(); }); break;
  }
});
window.addEventListener('popstate', () => { if (ui.skipPop) { ui.skipPop = false; return; } if (!$('#sheet').hidden) closePicker(true); else if (ui.tab === 'find' && ui.dsOpen) { ui.dsOpen = ''; renderFind(); window.scrollTo(0, ui.dsY || 0); syncBack(); } else if (ui.detail) { ui.detail = false; render(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#sheet').hidden) closePicker();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.meal')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if ((t.dataset.kcalInput || t.dataset.daily) && !isFinite(num(t.value))) { render(); return; }   // мусор вместо числа: оставляем прежнее
  if (t.dataset.kcalInput) { setOv(t.dataset.kcalInput, num(t.value)); save(); render(); }
  else if (t.dataset.daily) { const p = person(t.dataset.daily); if (p) { p.daily = clampKcal(num(t.value), 600, 6000); save(); render(); } }
  else if (t.dataset.pname) { const p = person(t.dataset.pname); if (p) { p.name = t.value.trim().slice(0, 14) || 'Человек'; save(); render(); } }
  else if (t.hasAttribute('data-cur')) { S.cur = t.value.trim().slice(0, 4) || 'L'; save(); render(); }
  else if (t.dataset.price) { const v = num(t.value); if (v > 0) S.prices[t.dataset.price] = v; else delete S.prices[t.dataset.price]; save(); }
  else if (t.dataset.bi && t.dataset.bi.endsWith(':f')) { ui.buyDraft.items[parseInt(t.dataset.bi)].f = t.value; renderShop(); }
});
document.addEventListener('input', e => {
  const t = e.target, box = t.closest && t.closest('[data-logbox]');
  if (box && (t.hasAttribute('data-lg') || t.hasAttribute('data-lk'))) {   // вес тарелки ↔ ккал
    const wt = +box.dataset.wt, kc = +box.dataset.kc, v = num(t.value);
    if (t.hasAttribute('data-lg')) { box.dataset.last = 'g'; box.querySelector('[data-lk]').value = isFinite(v) ? Math.round(kc * v / wt) : ''; }
    else { box.dataset.last = 'k'; box.querySelector('[data-lg]').value = isFinite(v) ? Math.round(wt * v / kc) : ''; }
    return;
  }
  const d = ui.buyDraft;
  if (d && t.dataset.bd) { d[t.dataset.bd] = t.value; const el = $('#buyTotal'); if (el) el.textContent = money(draftTotal(d)); }
  else if (d && t.dataset.bi && !t.dataset.bi.endsWith(':f')) { const [i, k] = t.dataset.bi.split(':'); d.items[+i][k] = t.value; const el = $('#buyTotal'); if (el) el.textContent = money(draftTotal(d)); }
});
$('#dishSearch').addEventListener('input', e => { ui.query = e.target.value; renderPicker(); });

/* ================= главный рендер ================= */

/* ================= анимации (только движение) ================= */
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* 1. «капля» активной вкладки: тянется к новой вкладке, потом стягивается */
let pillAt = null;
function syncPill(animate) {
  const bar = document.querySelector('.tabbar'), pill = bar && bar.querySelector('.tab-pill'), b = bar && bar.querySelector('button.active');
  if (!pill || !b) return;
  const to = {l: b.offsetLeft, w: b.offsetWidth, t: b.offsetTop, h: b.offsetHeight};
  const put = (l, w, ms, ease) => { pill.style.transition = ms ? 'left ' + ms + 'ms ' + ease + ', width ' + ms + 'ms ' + ease : 'none'; pill.style.left = l + 'px'; pill.style.width = w + 'px'; };
  pill.style.top = to.t + 'px'; pill.style.height = to.h + 'px';
  if (!animate || REDUCE || !pillAt) { put(to.l, to.w, 0); }
  else {
    const l = Math.min(pillAt.l, to.l), r = Math.max(pillAt.l + pillAt.w, to.l + to.w);
    put(l, r - l, 150, 'cubic-bezier(.4,0,.2,1)');
    clearTimeout(pill._t);
    pill._t = setTimeout(() => put(to.l, to.w, 260, 'cubic-bezier(.3,1.25,.5,1)'), 140);
  }
  pillAt = to;
}
window.addEventListener('resize', () => syncPill(false));
try { if (window.ResizeObserver) new ResizeObserver(() => syncPill(false)).observe(document.querySelector('.tabbar')); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => syncPill(false)); } catch (e) {}

/* 2. переходы: старое размывается и гаснет, новое выезжает по очереди */
let leaving = 0;
const STG = '.week-nav,.day-row,.focus-wrap,.day-summary .sum,.meal,.card,.ds-head,.ds-item,.hero,.detail-bar,.total-card,.seg,.chips,.shop-item,.log-box,.empty';
function stagger(root) {
  if (REDUCE || !root) return;
  const all = [...root.querySelectorAll(STG)].filter(e => e.offsetParent !== null);
  const els = all.filter(e => !all.some(o => o !== e && o.contains(e))).slice(0, 16);
  els.forEach((e, i) => {
    e.style.setProperty('--i', i);
    e.classList.add('stg');
    setTimeout(() => { e.classList.remove('stg'); e.style.removeProperty('--i'); }, 440 + i * 45 + 80);
  });
}
function viewChange(fn, rootSel, keepOld) {
  if (REDUCE) { fn(); return; }
  if (leaving) { clearTimeout(leaving); }
  const old = document.querySelector(keepOld || '.view:not([hidden])');
  if (old) old.classList.add('leaving');
  leaving = setTimeout(() => {
    leaving = 0;
    if (old) old.classList.remove('leaving');
    fn();
    stagger(document.querySelector(rootSel || '.view:not([hidden])'));
  }, 130);
}
/* 3. кольцо касания */
document.addEventListener('pointerdown', e => {
  if (REDUCE || !e.target.closest) return;
  if (!e.target.closest('button,.meal,.shop-item,.dish,.ds-row,.fc-card,.chip,[data-act]')) return;
  const d = document.createElement('div'); d.className = 'tap-dot';
  d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 560);
}, {passive: true});
/* 4. числа «набегают» */
const tickPrev = new Map();
function tickAll() {
  document.querySelectorAll('[data-tick]').forEach(el => {
    const to = +el.dataset.tick, key = el.dataset.tkey || '';
    const from = tickPrev.has(key) ? tickPrev.get(key) : to;
    tickPrev.set(key, to);
    if (REDUCE || from === to || el._tk) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 650; el._tk = 1;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step); else el._tk = 0;
    };
    requestAnimationFrame(step);
  });
}
function render() {
  document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === ui.tab));
  syncPill(false);
  ['menu', 'shop', 'find', 'stats', 'goals'].forEach(t => { $('#view' + t[0].toUpperCase() + t.slice(1)).hidden = ui.tab !== t; });
  $('#subtitle').textContent = S.people.map(p => p.name).join(' · ');
  if (ui.tab === 'menu') renderMenu(); else if (ui.tab === 'shop') renderShop(); else if (ui.tab === 'find') renderFind(); else if (ui.tab === 'stats') renderStats(); else renderGoals();
  famUI(); tickAll();
  syncBack();
}
function syncBack() {
  try { if (inTG) { (!$('#sheet').hidden || ui.tab !== 'menu' || (ui.detail && innerWidth < 960)) ? tg.BackButton.show() : tg.BackButton.hide(); } } catch (e) {}
}


/* ================= семья: общая база (Supabase) =================
   Таблица закрыта, доступ только через функции fam_get/fam_put и только зная длинный код семьи. */
const SB_URL = 'https://ksfkaztfcqjtiunbsilr.supabase.co';
const SB_KEY = 'sb_publishable_LnmCaAO-AH-HG1cQXThC-g_P38t5uL_';
const TG_APP = '';   // ссылка на мини-приложение вида https://t.me/Menu_planner11_bot/короткое_имя; пусто — приглашение ссылкой на сайт
const FAM_KEY = 'menuplanner.family';
const SECS = {people: ['people'], prices: ['prices'], custom: ['custom', 'cdishes'], plan: ['plan', 'ov', 'batch'], pantry: ['pantry', 'checked'], prefs: ['cur', 'shopDays']};
let fam = ''; try { fam = localStorage.getItem(FAM_KEY) || ''; } catch (e) {}
let famBusy = false, famTimer = 0, famPending = false, famStat = {ok: null, t: 0, err: ''};
const famValid = c => /^[A-Za-z0-9_-]{20,64}$/.test(c || '');
const secVal = sec => JSON.stringify(Object.fromEntries(SECS[sec].map(k => [k, S[k]])));
async function famRpc(fn, body) {
  const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, {method: 'POST', headers: {apikey: SB_KEY, 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  if (!r.ok) throw new Error(fn + ' ' + r.status);
  return fn === 'fam_get' ? r.json() : null;
}
function famSoon() { if (!fam) return; clearTimeout(famTimer); famTimer = setTimeout(famSync, 1500); }
function famRender() {
  const a = document.activeElement;
  if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) { famPending = true; return; }
  render();
}
async function famSync() {
  if (!fam || famBusy) return;
  famBusy = true;
  try {
    const rows = await famRpc('fam_get', {fam}), remote = {};
    rows.forEach(r => { remote[r.k] = r; });
    let changed = false; const patch = {}, pulled = [];
    Object.keys(SECS).forEach(sec => {
      const r = remote['s_' + sec]; if (!r) return;
      if (!S.sync.joined || r.ts > (S.sync.ts[sec] || 0)) {
        if (JSON.stringify(r.v) !== secVal(sec)) { Object.assign(patch, r.v); changed = true; }
        S.sync.ts[sec] = r.ts; pulled.push(sec);
      }
    });
    if (changed) { S = fromRaw(Object.assign({}, S, patch)); }
    pulled.forEach(sec => { S.sync.last[sec] = secVal(sec); });
    const vals = {};
    Object.keys(remote).forEach(k => { if (/^[lb]_/.test(k)) vals[k] = JSON.stringify(remote[k].v); });
    if (mergeCloud(vals)) changed = true;
    if (!S.sync.joined) {
      Object.keys(S.log).forEach(d => famDirty.add(weekKey(d)));
      S.buys.forEach(b => famDirty.add(monthKey(b.d)));
      S.sync.joined = true;
    }
    // отправка своих изменений
    const puts = [], sent = [];
    Object.keys(SECS).forEach(sec => {
      const v = secVal(sec);
      if (v !== S.sync.last[sec]) { const ts = Date.now(); S.sync.ts[sec] = ts; S.sync.last[sec] = v; puts.push(famRpc('fam_put', {fam, key: 's_' + sec, val: JSON.parse(v), t: ts})); }
    });
    famDirty.forEach(k => {
      let val;
      if (k.startsWith('l_')) { val = {}; Object.keys(S.log).filter(d => weekKey(d) === k).forEach(d => { val[d] = S.log[d]; }); }
      else val = S.buys.filter(b => monthKey(b.d) === k);
      sent.push(k); puts.push(famRpc('fam_put', {fam, key: k, val, t: Date.now()}));
    });
    await Promise.all(puts);
    sent.forEach(k => famDirty.delete(k));
    persistLocal();
    famStat = {ok: true, t: Date.now(), err: ''};
    if (changed) famRender();
  } catch (e) { famStat = {ok: false, t: Date.now(), err: String(e.message || e)}; }
  famBusy = false; famUI();
}
function famUI() {
  const el = $('#famStatus'); if (!el) return;
  const t = new Date(famStat.t), hm = pad(t.getHours()) + ':' + pad(t.getMinutes());
  el.textContent = famStat.ok === null ? 'Подключаюсь…' : famStat.ok ? 'Синхронизировано в ' + hm : 'Нет связи (' + famStat.err + '). Данные сохранены на устройстве и отправятся позже.';
  el.className = 'fam-status ' + (famStat.ok === false ? 'bad' : '');
}
function famJoin(code) {
  if (!famValid(code)) { toast('Код семьи неверный'); return; }
  fam = code; try { localStorage.setItem(FAM_KEY, fam); } catch (e) {}
  S.sync = {last: {}, ts: {}, joined: false}; famStat = {ok: null, t: Date.now(), err: ''};
  render(); famSync();
}
function famCreate() {
  const a = new Uint8Array(16); crypto.getRandomValues(a);
  famJoin([...a].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 28));
}
function famLeave() { fam = ''; try { localStorage.removeItem(FAM_KEY); } catch (e) {} S.sync = {last: {}, ts: {}, joined: false}; persistLocal(); render(); }
function famInvite() {
  if (TG_APP) return TG_APP + '?startapp=' + fam;
  return location.origin + location.pathname.replace(/[^/]*$/, '') + '#f=' + fam;
}
function famCard() {
  if (!fam) return '<div class="card" style="margin-top:12px"><h3>👪 Семья</h3><p class="lead">Общие меню, наличие продуктов, цены и покупки для всех в семье. Записи съеденного видны всем.</p>' +
    '<div class="btn-row" style="margin-top:0"><button class="btn primary" data-act="fam-create">Создать семью</button></div>' +
    '<div class="field"><div><label>Или вставь код из приглашения</label><input id="famCode" placeholder="код семьи" autocomplete="off"></div></div><button class="btn" data-act="fam-join">Войти в семью</button></div>';
  return '<div class="card" style="margin-top:12px"><h3>👪 Семья</h3><div id="famStatus" class="fam-status"></div>' +
    '<div class="btn-row"><button class="btn primary" data-act="fam-invite">Пригласить</button><button class="btn" data-act="fam-copy">Скопировать код</button><button class="btn" data-act="fam-now">Обновить</button><button class="btn danger" data-act="fam-leave">Выйти</button></div>' +
    '<div class="hint">Код семьи — это пароль: любой, у кого он есть, видит данные семьи. Отправляй приглашение только своим.</div></div>';
}
function famIncoming() {
  const m = /[#&]f=([A-Za-z0-9_-]{20,64})/.exec(location.hash);
  let code = m ? m[1] : '';
  try { if (!code && inTG && tg.initDataUnsafe && tg.initDataUnsafe.start_param) code = tg.initDataUnsafe.start_param; } catch (e) {}
  if (m) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  if (famValid(code) && code !== fam) ask('Войти в семью по приглашению? Меню, наличие и цены станут общими с этой семьёй.', () => famJoin(code));
}
setInterval(() => { if (document.visibilityState === 'visible') famSync(); }, 20000);
document.addEventListener('input', e => {
  const t = e.target; if (!t || !t.dataset || !ui.bld) return;
  if (t.dataset.bname !== undefined) ui.bld.name = t.value;
  else if (t.dataset.bq !== undefined) { ui.bld.q = t.value; renderBldFoods(); }
  else if (t.dataset.bg !== undefined) { const v = num(t.value); ui.bld.items[+t.dataset.bg].g = v > 0 ? Math.min(v, 5000) : 0; const p = $('#bldPrev'); if (p) p.innerHTML = bldPreview(); const sv = document.querySelector('.bld-save'); if (sv) sv.disabled = !ui.bld.items.some(x => x.g > 0); }
});
document.addEventListener('input', e => { if (e.target && e.target.id === 'findQ') { ui.dsQ = e.target.value; ui.dsLimit = 40; const p = e.target.selectionStart; renderFind(); const n = $('#findQ'); n.focus(); try { n.setSelectionRange(p, p); } catch (x) {} } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') famSync(); });
document.addEventListener('focusout', () => { if (famPending) setTimeout(() => { if (famPending && !/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) { famPending = false; render(); } }, 50); });

load();
initTelegram();
render();
famIncoming(); famSync();
/* ===== эмодзи интерфейса → линейные иконки (Lucide). Эмодзи еды в продуктах не трогаем ===== */
Object.assign(ICO, {"circle-check": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>", "square-pen": "<path d=\"M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7\"/><path d=\"M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z\"/>", "triangle-alert": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/>", "wallet": "<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\"/><path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\"/>", "house": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>", "cooking-pot": "<path d=\"M2 12h20\"/><path d=\"M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8\"/><path d=\"m4 8 16-4\"/><path d=\"m8.86 6.78-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8\"/>", "snowflake": "<path d=\"m10 20-1.25-2.5L6 18\"/><path d=\"M10 4 8.75 6.5 6 6\"/><path d=\"m14 20 1.25-2.5L18 18\"/><path d=\"m14 4 1.25 2.5L18 6\"/><path d=\"m17 21-3-6h-4\"/><path d=\"m17 3-3 6 1.5 3\"/><path d=\"M2 12h6.5L10 9\"/><path d=\"m20 10-1.5 2 1.5 2\"/><path d=\"M22 12h-6.5L14 15\"/><path d=\"m4 10 1.5 2L4 14\"/><path d=\"m7 21 3-6-1.5-3\"/><path d=\"m7 3 3 6h4\"/>", "package": "<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\"/><path d=\"M12 22V12\"/><path d=\"m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7\"/>", "tag": "<path d=\"M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z\"/><circle cx=\"7.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/>", "party": "<path d=\"M5.8 11.3 2 22l10.7-3.79\"/><path d=\"M4 3h.01\"/><path d=\"M22 8h.01\"/><path d=\"M15 2h.01\"/><path d=\"M22 20h.01\"/><path d=\"m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10\"/><path d=\"m22 13-.82-.33c-.86-.34-1.82.2-1.98 1.11c-.11.7-.72 1.22-1.43 1.22H17\"/><path d=\"m11 2 .33.82c.34.86-.2 1.82-1.11 1.98C9.52 4.9 9 5.52 9 6.23V7\"/><path d=\"M11 13c1.93 1.93 2.83 4.17 2 5-.83.83-3.07-.07-5-2-1.93-1.93-2.83-4.17-2-5 .83-.83 3.07.07 5 2Z\"/>", "clipboard": "<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"M12 11h4\"/><path d=\"M12 16h4\"/><path d=\"M8 11h.01\"/><path d=\"M8 16h.01\"/>", "plus": "<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>", "scale": "<path d=\"m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"M7 21h10\"/><path d=\"M12 3v18\"/><path d=\"M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2\"/>", "tree": "<path d=\"m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z\"/><path d=\"M12 22v-3\"/>", "calendar": "<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/>", "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>", "dices": "<rect width=\"12\" height=\"12\" x=\"2\" y=\"10\" rx=\"2\" ry=\"2\"/><path d=\"m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6\"/><path d=\"M6 18h.01\"/><path d=\"M10 14h.01\"/><path d=\"M15 6h.01\"/><path d=\"M18 9h.01\"/>", "venus": "<path d=\"M12 15v7\"/><path d=\"M9 19h6\"/><circle cx=\"12\" cy=\"9\" r=\"6\"/>", "mars": "<path d=\"M16 3h5v5\"/><path d=\"m21 3-6.75 6.75\"/><circle cx=\"10\" cy=\"14\" r=\"6\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.93 4.93 1.41 1.41\"/><path d=\"m17.66 17.66 1.41 1.41\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.34 17.66-1.41 1.41\"/><path d=\"m19.07 4.93-1.41 1.41\"/>", "moon": "<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\"/>", "share": "<path d=\"M12 3v12\"/><path d=\"m17 8-5-5-5 5\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/>", "x": "<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>", "check": "<path d=\"M20 6 9 17l-5-5\"/>", "dot": "<circle cx=\"12\" cy=\"12\" r=\"6\" fill=\"currentColor\"/>"});
const EMO_MAP = {"🌸": "venus", "🔵": "mars", "🟢": "dot:#2fbf5a", "🟠": "dot:#f08a24", "🟣": "dot:#a05be0", "🔷": "dot:#3aa0e8", "☀️": "sun", "☀": "sun", "🌙": "moon", "🛒": "cart", "✅": "circle-check", "✕": "x", "✓": "check", "📝": "square-pen", "⚠️": "triangle-alert", "⚠": "triangle-alert", "💰": "wallet", "🏠": "house", "🍳": "cooking-pot", "🧊": "snowflake", "🔄": "refresh", "👩‍🍳": "chef", "🥡": "package", "🧺": "basket", "🏷️": "tag", "🏷": "tag", "🎉": "party", "📤": "share", "📋": "clipboard", "➕": "plus", "⚖️": "scale", "⚖": "scale", "📊": "chart", "🎄": "tree", "🔎": "search", "🎯": "target", "🎲": "dices", "📅": "calendar", "👪": "users", "🍽️": "utensils", "🍽": "utensils"};
Object.assign(ICO, {"cart": "<circle cx=\"8\" cy=\"21\" r=\"1\"/><circle cx=\"19\" cy=\"21\" r=\"1\"/><path d=\"M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>", "chef": "<path d=\"M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z\"/><path d=\"M6 17h12\"/>", "chart": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>", "target": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>"});
const EMO_RE = new RegExp('(?:' + Object.keys(EMO_MAP).sort((a, b) => b.length - a.length).join('|') + ')\\uFE0F?', 'g');
function emoSpan(k) {
  const v = EMO_MAP[k] || EMO_MAP[k.replace(/\uFE0F/g, '')]; if (!v) return null;
  const sp = document.createElement('span'); sp.className = 'emo';
  const [n, col] = v.split(':'); sp.innerHTML = ic(n); if (col) sp.firstChild.style.color = col;
  return sp;
}
function unemoji(root) {
  if (!root) return;
  const nodes = [];
  if (root.nodeType === 3) nodes.push(root);
  else if (root.nodeType === 1) { const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) nodes.push(n); }
  nodes.forEach(n => {
    const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(p.nodeName) || (p.closest && p.closest('svg'))) return;
    const t = n.nodeValue; EMO_RE.lastIndex = 0; if (!EMO_RE.test(t)) return;
    EMO_RE.lastIndex = 0; const frag = document.createDocumentFragment(); let last = 0, m;
    while ((m = EMO_RE.exec(t))) { const sp = emoSpan(m[0]); if (!sp) continue; if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index))); frag.appendChild(sp); last = m.index + m[0].length; }
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    p.replaceChild(frag, n);
  });
}
let emoQ = new Set(), emoRaf = 0;
new MutationObserver(ms => {
  ms.forEach(m => { if (m.type === 'characterData') emoQ.add(m.target); else m.addedNodes.forEach(n => emoQ.add(n)); });
  if (!emoRaf) emoRaf = requestAnimationFrame(() => { emoRaf = 0; const q = [...emoQ]; emoQ.clear(); q.forEach(n => { if (n.isConnected) unemoji(n); }); });
}).observe(document.body, {childList: true, subtree: true, characterData: true});
unemoji(document.body);
window.__app = {get S() { return S; }, ui, render, DISH, FOODS};   // для отладки/тестов
})();
