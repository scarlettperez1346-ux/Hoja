// Mapa de calor de constancia: vista anual (estilo cuadrícula) y vista mensual (calendario).
import { h, icon } from './ui.js';
import { reviewsByDay, dayKey } from './store.js';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTHS_LONG = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DOW = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

function level(n) {
  if (!n) return 0;
  if (n < 10) return 1;
  if (n < 30) return 2;
  if (n < 60) return 3;
  return 4;
}

const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayIndex = (d) => (d.getDay() + 6) % 7;

export function stats(map = reviewsByDay()) {
  const today = new Date();
  let streak = 0;
  let d = new Date(today);
  if (!map.get(dayKey(d.getTime()))) d = addDays(d, -1); // hoy aún puede llegar
  while (map.get(dayKey(d.getTime()))) { streak++; d = addDays(d, -1); }
  const year = today.getFullYear();
  let daysYear = 0; let total = 0; let best = 0; let run = 0;
  const keys = [...map.keys()].sort();
  let prev = null;
  for (const k of keys) {
    total += map.get(k);
    if (k.startsWith(String(year))) daysYear++;
    const cur = new Date(k + 'T12:00:00');
    run = prev && Math.round((cur - prev) / 864e5) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = cur;
  }
  return { streak, best, daysYear, total, today: map.get(dayKey()) || 0 };
}

export function encouragement(s) {
  if (s.today && s.streak >= 2) return `🌱 ${s.streak} días seguidos cuidando tu jardín.`;
  if (s.today) return '🌿 Hoy ya regaste tus hojas. Bien hecho.';
  if (s.streak >= 1) return `🍃 Vienes de ${s.streak} ${s.streak === 1 ? 'día' : 'días'} de constancia. Hoy suma otro si quieres.`;
  return '☀️ Cada pequeño repaso cuenta. Hoy es un buen día para empezar.';
}

function cellTitle(date, n) {
  const f = date.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });
  return n ? `${n} ${n === 1 ? 'tarjeta' : 'tarjetas'} · ${f}` : f;
}

function yearGrid(map) {
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const end = addDays(today, 6 - mondayIndex(today));
  const start = addDays(end, -7 * 53 + 1);
  const cols = [];
  const monthLabels = [];
  let d = new Date(start);
  for (let w = 0; w < 53; w++) {
    const col = h('div', { class: 'hm-col' });
    for (let i = 0; i < 7; i++) {
      const key = dayKey(d.getTime());
      const n = map.get(key) || 0;
      const future = d > today;
      col.append(h('div', { class: `hm-cell l${level(n)}${future ? ' future' : ''}${key === dayKey() ? ' today' : ''}`, title: future ? '' : cellTitle(d, n) }));
      if (d.getDate() === 1) monthLabels.push([w, MONTHS[d.getMonth()]]);
      d = addDays(d, 1);
    }
    cols.push(col);
  }
  const months = h('div', { class: 'hm-months' });
  for (const [w, m] of monthLabels) months.append(h('span', { style: { gridColumn: `${w + 1} / span 4` } }, m));
  const grid = h('div', { class: 'hm-grid' }, cols);
  const wrap = h('div', { class: 'hm-year' }, months, h('div', { class: 'hm-body' },
    h('div', { class: 'hm-dow' }, DOW.map((x, i) => h('span', {}, i % 2 === 0 ? x : ''))), grid));
  requestAnimationFrame(() => { wrap.scrollLeft = wrap.scrollWidth; });
  return wrap;
}

function monthGrid(map, offset) {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1, 12);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < mondayIndex(first); i++) cells.push(h('div', { class: 'hm-mcell empty' }));
  for (let day = 1; day <= days; day++) {
    const d = new Date(first.getFullYear(), first.getMonth(), day, 12);
    const key = dayKey(d.getTime());
    const n = map.get(key) || 0;
    cells.push(h('div', { class: `hm-mcell l${level(n)}${key === dayKey() ? ' today' : ''}${d > now ? ' future' : ''}`, title: cellTitle(d, n) },
      h('span', { class: 'd' }, day), n ? h('span', { class: 'n' }, n) : null));
  }
  return { title: `${MONTHS_LONG[first.getMonth()]} ${first.getFullYear()}`, el: h('div', { class: 'hm-month' }, DOW.map((x) => h('div', { class: 'hm-mdow' }, x)), cells) };
}

/** Tarjeta completa con selector anual/mensual. */
export function heatmapCard() {
  const map = reviewsByDay();
  const s = stats(map);
  let mode = localStorage.getItem('hojas.heatmode') || 'year';
  let offset = 0;
  const body = h('div', { class: 'hm-holder' });
  const nav = h('div', { class: 'hm-nav' });
  const tabs = h('div', { class: 'seg small' });
  const draw = () => {
    body.innerHTML = ''; nav.innerHTML = '';
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
    if (mode === 'year') body.append(yearGrid(map));
    else {
      const m = monthGrid(map, offset);
      nav.append(
        h('button', { class: 'icon-btn sm', 'aria-label': 'Mes anterior', onclick: () => { offset--; draw(); } }, icon('back', 16)),
        h('span', {}, m.title),
        h('button', { class: 'icon-btn sm', 'aria-label': 'Mes siguiente', disabled: offset >= 0, onclick: () => { offset = Math.min(0, offset + 1); draw(); } }, icon('chevron', 16)));
      body.append(m.el);
    }
  };
  for (const [m, label] of [['year', 'Año'], ['month', 'Mes']]) {
    tabs.append(h('button', { 'data-m': m, onclick: () => { mode = m; try { localStorage.setItem('hojas.heatmode', m); } catch { /* sin almacenamiento */ } draw(); } }, label));
  }
  draw();
  return h('section', { class: 'panel heat' },
    h('div', { class: 'panel-head' }, h('h2', {}, 'Constancia'), tabs),
    h('p', { class: 'encourage' }, encouragement(s)),
    nav, body,
    h('div', { class: 'hm-foot' },
      h('div', { class: 'hm-stats' },
        h('span', {}, h('b', {}, s.daysYear), ' días este año'),
        h('span', {}, h('b', {}, s.best), ' mejor racha'),
        h('span', {}, h('b', {}, s.total.toLocaleString('es')), ' repasos')),
      h('div', { class: 'hm-legend' }, 'menos', [0, 1, 2, 3, 4].map((l) => h('i', { class: 'hm-cell l' + l })), 'más')));
}
