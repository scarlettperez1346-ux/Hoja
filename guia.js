// Mi ruta: decide qué tema toca en cada bloque del horario. No usa fechas fijas:
// toma lo que falta del temario y lo reparte en tus bloques desde hoy, así el plan se acomoda solo.
import * as store from './store.js';
import { state } from './store.js';
import { TOPICS, topicById, topicsOf, GUIDE_SUBJECTS } from './temario.js';
import {
  COMBO, theorySteps, practiceSteps, reviewSteps, MINI_STEPS, miniSteps, EXAM_STEPS, FIX_STEPS, CARD_STEPS, RESCUE_STEPS,
} from './metodos.js';
import { templateFor } from './planner.js';
import { subjectOf, toMin } from './horario-base.js';
import { metaEn, buenasPara, paes, grupo } from './puntajes.js';

export const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addKey = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return store.dayKey(d.getTime()); };
export const diffDays = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
export const weekday = (k) => (parseDay(k).getDay() + 6) % 7; // 0 = lunes
export const mondayKey = (k) => addKey(k, -weekday(k));

const REV_DAYS = [3, 7, 21];
const HORIZON = 210; // días que se proyectan
const FRIDAY = 4;

// ───────── calendario de ensayos ─────────
// M1 cada semana (sábado); Ciencias y Lectora cada dos, alternadas. La frecuencia se cambia en Ensayos.
// Hasta marzo son mini ensayos de lo visto; desde fines de marzo, ensayos completos.
const DESDE = '2027-01-04'; const COMPLETOS = '2027-03-22'; const M1_GENERAL = ['2027-02-27', '2027-03-13'];
const NOM = { M1: 'M1', CIE: 'Ciencias', LEC: 'Lectora', QUI: 'Química' };
// minutos y preguntas. M1 baja de 65 a 55 preguntas desde la Admisión 2028, con el mismo tiempo.
const EXAM_FULL = { M1: [140, 55], CIE: [160, 80], LEC: [150, 65], QUI: [160, 80] };
const DENTRO = { CIE: [50, 25], LEC: [42, 18] }; // mini ensayo que cabe en un bloque normal
export const examMinutes = (e) => (e.dentro ? (DENTRO[e.s] || DENTRO.CIE)[0] : e.mini ? 65 : (EXAM_FULL[e.s] || EXAM_FULL.M1)[0]);
export const examTotal = (e) => (e.dentro ? (DENTRO[e.s] || DENTRO.CIE)[1] : e.mini ? 30 : (EXAM_FULL[e.s] || EXAM_FULL.M1)[1]);
/** Meta de un ensayo: puntaje en los completos, 7 de cada 10 en los mini. */
export function examGoal(e) {
  const of = examTotal(e);
  if (e.mini) { const ok = Math.ceil(of * 0.7); return { ok, of, txt: `meta ${ok} de ${of} buenas` }; }
  const pts = e.goal || metaEn(e.s, e.date); const ok = buenasPara(e.s, pts, of);
  return { pts, ok, of, txt: `meta ${pts} puntos, unas ${ok} de ${of} buenas` };
}
const USEFUL = (b) => !['PAU', 'OTR', 'LEC', 'REP', 'ENS'].includes(b.subject);
let wkCache = new Map();
/** Ensayos de una semana: fecha → ensayo. Depende del horario y de la frecuencia elegida. */
export function weekExams(mon) {
  watch();
  if (wkCache.has(mon)) return wkCache.get(mon);
  const out = new Map(); wkCache.set(mon, out);
  const wk = diffDays(DESDE, mon) / 7; if (wk < 0) return out;
  const P = paes(); const fin = [P.fecha, P.fechaF].map((f) => diffDays(mon, f)).find((n) => n >= -13 && n <= 27) ?? 99; const full = mon >= COMPLETOS;
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ i, k: addKey(mon, i) })).map((d) => ({ ...d, b: blocksOf(d.k) }));
  const due = ['M1', 'CIE', 'LEC'].filter((s) => { const c = +P.cad[s]; return c > 0 && (s === 'M1' || wk > 0) && (wk - (s === 'CIE' && c > 1 ? 1 : 0)) % c === 0; });
  const sat = days.find((d) => d.b.some((b) => b.subject === 'ENS' && has(b, 'exam')));
  const put = (k, s, x) => out.set(k, { date: k, s, goal: null, mini: false, title: `${x.mini ? 'Mini ensayo' : 'Ensayo general'} ${NOM[s]}${x.mini ? ' (lo visto)' : ''}`, ...x });
  if (sat) {
    if (fin >= -6 && fin <= 20) { out.set(sat.k, { date: sat.k, s: 'GEN', title: 'Repaso suave: fórmulas y tarjetas', mini: true, soft: true }); if (due[0] === 'M1') due.shift(); }
    else if (due.length) { const s = due.shift(); const gen = full || (s === 'M1' && M1_GENERAL.includes(sat.k)); put(sat.k, s, gen ? { ...(fin > 20 && fin <= 27 && s === 'M1' ? { title: 'Simulacro M1' } : {}) } : { mini: true }); } else out.set(sat.k, { date: sat.k, s: 'GEN', title: 'Sábado sin ensayo: errores y tarjetas', mini: true, soft: true });
  } else if (due[0] === 'M1') due.shift(); // sábado de descanso: esa semana no se fuerza
  if (fin >= -13 && fin <= 13) return out;
  const pick = (ok, pref) => pref.map((i) => days[i]).find((d) => !out.has(d.k) && ok(d));
  for (const s of due) {
    const d = full ? pick((x) => x.b.filter(USEFUL).length >= 3, [2, 3, 1, 0]) : null;
    if (d) { put(d.k, s, {}); continue; }
    const e = pick((x) => x.b.some((b) => b.subject === s), s === 'CIE' ? [4, 3, 2, 1, 0] : [2, 3, 1, 0, 4]);
    if (e) put(e.k, s, { mini: true, dentro: true });
  }
  return out;
}
export const examOn = (key) => weekExams(mondayKey(key)).get(key) || null;
/** Ensayos entre dos fechas, en orden. */
export function examsBetween(a, b) { const out = []; for (let m = mondayKey(a); m <= b; m = addKey(m, 7)) out.push(...weekExams(m).values()); return out.filter((e) => !e.soft && e.date >= a && e.date <= b).sort((x, y) => (x.date < y.date ? -1 : 1)); }

// Avisos por semana (lunes → texto)
export const WEEK_NOTES = {
  '2027-01-25': 'A fines de enero esperas el temario nuevo del DEMRE. Compáralo con «Temario» y usa «Quitar de mi plan» en lo que ya no entre.',
  '2027-02-22': 'Revisa demre.cl: la inscripción de la PAES de Invierno suele abrir en marzo y los cupos son limitados (en 2026 fue del 4 al 17 de marzo).',
  '2027-03-01': '¿Ya abrió la inscripción de la PAES de Invierno? Revisa demre.cl esta semana. En 2026 fue del 4 al 17 de marzo.',
  '2027-03-08': 'Si aún no te inscribes en la PAES de Invierno, revisa demre.cl hoy. En 2026 cerró el 17 de marzo.',
};

// ───────── avance guardado ─────────
export const progress = (id) => { const p = state.topics.get(id); return p && !p.deleted ? p : { id, done: {} }; };
export const isHidden = (id) => !!progress(id).hidden;
export const isKnown = (id) => !!progress(id).known;
export const sessionDone = (id, n) => progress(id).done?.[n] || null;
export function topicStatus(t) {
  const p = progress(t.id);
  const n = t.sessions.filter((s) => p.done?.[s.n]).length;
  const checks = p.checks || [];
  const last = checks[checks.length - 1] || null;
  const status = p.hidden ? 'hidden' : p.known ? 'known' : n >= t.sessions.length ? 'done' : n ? 'doing' : 'todo';
  return { status, n, total: t.sessions.length, last, checks };
}
const ratio = (c) => (c && c.of ? c.ok / c.of : null);
const lastDate = (p) => Object.values(p.done || {}).map((x) => x.date).sort().pop() || null;

export async function patchTopic(id, patch) { return store.saveTopic({ ...progress(id), ...patch, id }); }

// ───────── proyección ─────────
let cache = null;
let watching = false;
function watch() { if (!watching) { watching = true; store.subscribe(() => { cache = null; wkCache = new Map(); }); } }

const blocksOf = (key) => [...(templateFor(key)?.blocks || [])].sort((a, b) => toMin(a.start) - toMin(b.start));
const has = (b, type) => (b.segments || []).some((x) => x.type === type);

/** Sesiones pendientes en orden; lo que no estaba en el temario oficial va al final. */
function pendingOf(s) {
  const all = topicsOf(s).filter((t) => !isHidden(t.id) && !isKnown(t.id))
    .flatMap((t) => t.sessions.filter((x) => !sessionDone(t.id, x.n)).map((x) => ({ t, n: x.n, late: x.late })));
  return [...all.filter((x) => !x.late), ...all.filter((x) => x.late)];
}

function context(today) {
  const c = { q: {}, total: {}, cur: {}, hist: {}, prac: {}, firm: {} , ejes: weakAxes('M1') };
  for (const s of GUIDE_SUBJECTS) {
    const active = topicsOf(s).filter((t) => !isHidden(t.id) && !isKnown(t.id));
    c.total[s] = active.reduce((a, t) => a + t.sessions.length, 0) || 1;
    c.q[s] = pendingOf(s);
    let best = null;
    for (const t of topicsOf(s)) {
      const p = progress(t.id); const d = lastDate(p); const st = topicStatus(t);
      if (d && (!best || d >= best.d)) best = { d, id: t.id, st };
      if (st.status === 'done') c.hist[t.id] = { date: d, rev: p.rev || 0 };
    }
    if (best) {
      c.cur[s] = best.id;
      const r = ratio(best.st.last);
      if (best.st.status === 'done' && r != null && r < 0.7 && best.st.checks.length < 3) c.firm[s] = best.id; // afianzar antes de seguir
    }
  }
  void today;
  return c;
}

function dueReviews(c, s, key, commit) {
  const out = [];
  for (const [id, h] of Object.entries(c.hist)) {
    if (topicById(id)?.s !== s || h.rev >= REV_DAYS.length || out.length >= 2) continue;
    if (diffDays(h.date, key) >= REV_DAYS[h.rev]) { out.push(id); if (commit) h.rev++; }
  }
  return out;
}

function weakest(c, s) {
  const pool = topicsOf(s).filter((t) => !isHidden(t.id));
  const score = (t) => { const r = ratio(topicStatus(t).last); return (c.prac[t.id] || 0) * 2 + (r == null ? 0.65 : r) - t.dif * 0.05 - (s === 'M1' ? (c.ejes[t.eje] || 0) * 0.4 : 0); };
  return pool.sort((a, b) => score(a) - score(b))[0] || topicsOf(s)[0];
}

function takeTheory(c, s, key) {
  const it = c.q[s].shift();
  if (!it) return null;
  c.cur[s] = it.t.id;
  if (!c.q[s].some((x) => x.t.id === it.t.id)) c.hist[it.t.id] = { date: key, rev: 0 };
  return { type: 'teoria', s, topicId: it.t.id, n: it.n };
}

function practice(c, s, key) {
  const revs = s === 'LEC' ? [] : dueReviews(c, s, key, true);
  let focus = c.cur[s];
  if (!c.q[s].length || !focus) focus = (c.q[s].length ? c.q[s][0].t : weakest(c, s)).id;
  c.prac[focus] = (c.prac[focus] || 0) + 1;
  return { type: 'practica', s, topicId: focus, revs: revs.filter((x) => x !== focus) };
}

function review(c, s, key) {
  const seen = Object.entries(c.hist).filter(([id]) => topicById(id)?.s === s).sort((a, b) => (a[1].date < b[1].date ? 1 : -1));
  const month = seen.find(([, h]) => diffDays(h.date, key) >= 21) || seen[1];
  const first = c.cur[s] || c.q[s][0]?.t.id || topicsOf(s)[0].id;
  return { type: 'repaso', s, topicId: first, mix: [first, month && month[0] !== first ? month[0] : null].filter(Boolean) };
}

function scienceFor(c, used, theory) {
  const pool = ['BIO', 'FIS', 'QUI'].filter((s) => !used.has(s));
  const list = pool.length ? pool : ['BIO', 'FIS', 'QUI'];
  const score = (s) => (theory ? c.q[s].length / c.total[s] : -(c.prac['s' + s] || 0));
  return list.sort((a, b) => score(b) - score(a))[0];
}

function examFor(key) {
  if (key < '2027-01-09') return { date: key, s: 'GEN', title: 'Organiza tu partida', mini: true, setup: true };
  return examOn(key) || { date: key, s: 'GEN', title: 'Repaso suave: fórmulas y tarjetas', mini: true, soft: true };
}

function assign(b, key, c, day) {
  const log = state.topics.get(`log-${key}-${b.id}`);
  if (log && !log.deleted && log.item) { if (log.item.type === 'ensayo') { if (log.item.exam?.dentro) day.inDone = true; else { day.step = 1; day.exBlock = b.id; } } if (log.item.type === 'sigue') day.step = 2; if (log.item.type === 'correccion') day.step = 3; if (log.item.s) day.used.add(log.item.s); return { ...log.item, done: true, result: log.result || null }; }
  if (b.subject === 'PAU' || b.subject === 'OTR') return null;
  const pick = state.topics.get(`pick-${key}-${b.id}`);
  if (pick && !pick.deleted && topicById(pick.topicId)) {
    const t = topicById(pick.topicId);
    const i = c.q[t.s].findIndex((x) => x.t.id === t.id && x.n === pick.n);
    if (i >= 0) c.q[t.s].splice(i, 1);
    c.cur[t.s] = t.id; day.used.add(t.s);
    if (!c.q[t.s].some((x) => x.t.id === t.id)) c.hist[t.id] = c.hist[t.id] || { date: key, rev: 0 };
    return { type: 'teoria', s: t.s, topicId: t.id, n: pick.n, picked: true };
  }
  if (b.subject === 'ENS') {
    if (has(b, 'exam')) { day.exam = examFor(key); return { type: day.exam.setup ? 'partida' : day.exam.soft ? 'suave' : 'ensayo', s: day.exam.s === 'GEN' ? null : day.exam.s, exam: day.exam }; }
    if (day.exam?.setup || day.exam?.soft) return { type: 'tarjetas', s: null };
    return { type: 'correccion', s: day.exam?.s || 'M1', exam: day.exam || null };
  }
  if (b.subject === 'REP') return { type: has(b, 'practice') ? 'rescate' : has(b, 'plan') ? 'cierre' : 'tarjetas', s: null };

  const theory = has(b, 'study') || b.subject === 'LEC';
  const e = day.week;
  if (e && !e.soft && e.dentro && !day.inDone && b.subject === e.s) { day.inDone = true; day.used.add(e.s); return { type: 'ensayo', s: e.s, exam: e }; }
  // ensayo completo entre semana: ocupa dos bloques y el siguiente es la corrección
  if (e && !e.soft && !e.dentro && !day.ens && USEFUL(b) && day.step < 3) {
    day.step++;
    if (day.step === 1) { day.exBlock = b.id; return { type: 'ensayo', s: e.s, exam: e }; }
    if (day.step === 2) { const l = state.topics.get(`log-${key}-${day.exBlock}`); return { type: 'sigue', s: e.s, exam: e, ...(l && !l.deleted ? { done: true } : {}) }; }
    return { type: 'correccion', s: e.s, exam: e };
  }
  let s = b.subject;
  if (s === 'CIE') { s = scienceFor(c, day.used, theory && day.wd !== FRIDAY); c.prac['s' + s] = (c.prac['s' + s] || 0) + 1; }
  day.used.add(s);

  if (day.wd === FRIDAY && state.settings.guideFriday !== false) {
    if (b.subject === 'CIE') return { type: 'mini', s: 'CIE' };
    if (theory) return s === 'LEC' ? practice(c, s, key) : review(c, s, key);
    return practice(c, s, key);
  }
  if (theory && c.firm[s]) { const id = c.firm[s]; delete c.firm[s]; return { type: 'practica', s, topicId: id, revs: [], firm: true }; }
  if (theory && c.q[s].length) return takeTheory(c, s, key);
  return practice(c, s, key);
}

function build() {
  const today = store.dayKey();
  const c = context(today);
  const days = new Map();
  for (let i = 0; i < HORIZON; i++) {
    const key = addKey(today, i);
    const blocks = blocksOf(key);
    if (!blocks.length) continue;
    const wd = weekday(key);
    const day = { wd, used: new Set(), exam: null, week: examOn(key), ens: blocks.some((b) => b.subject === 'ENS'), step: 0, inDone: false };
    const m = new Map();
    for (const b of blocks) m.set(b.id, assign(b, key, c, day));
    days.set(key, m);
  }
  return { today, days, left: c.q };
}
function sim() {
  watch();
  if (!cache || cache.today !== store.dayKey()) cache = build();
  return cache;
}

/** Guía (liviana) de un bloque en una fecha. Para días pasados, solo lo registrado. */
export function itemFor(key, block) {
  if (!block) return null;
  if (key < store.dayKey()) { const log = state.topics.get(`log-${key}-${block.id}`); return log && !log.deleted && log.item ? { ...log.item, done: true, result: log.result || null } : null; }
  return sim().days.get(key)?.get(block.id) || null;
}
export function dayItems(key) {
  return blocksOf(key).map((b) => ({ b, item: itemFor(key, b) }));
}
/** Fechas estimadas de cada sesión pendiente y de cada tema. */
export function forecast() {
  const s = sim();
  if (s.fc) return s.fc;
  const ses = new Map(); const topics = new Map(); const end = {};
  for (const [key, m] of s.days) {
    for (const it of m.values()) {
      if (!it || it.type !== 'teoria' || it.done) continue;
      ses.set(`${it.topicId}/${it.n}`, key);
      const r = topics.get(it.topicId) || { from: key, to: key };
      r.to = key; topics.set(it.topicId, r); end[it.s] = key;
    }
  }
  s.fc = { ses, topics, end };
  return s.fc;
}
export const nextSession = (s) => pendingOf(s)[0] || null;

/** Temas de una semana (lo hecho más lo que viene). */
export function weekPlan(monday) {
  const out = { days: [], subjects: new Map(), exams: [], reviews: 0 };
  const today = store.dayKey();
  const push = (s, e) => { if (!out.subjects.has(s)) out.subjects.set(s, []); out.subjects.get(s).push(e); };
  const seen = new Set();
  for (const t of TOPICS) for (const x of t.sessions) { const d = sessionDone(t.id, x.n); if (d && d.date >= monday && d.date <= addKey(monday, 6)) { push(t.s, { key: d.date, t, x, done: true }); seen.add(t.id + '/' + x.n); } }
  for (let i = 0; i < 7; i++) {
    const key = addKey(monday, i);
    if (key < today) { for (const e of examResults().filter((x) => x.date === key)) out.exams.push({ key, exam: e.exam, result: e }); continue; }
    for (const { item } of dayItems(key)) {
      if (!item) continue;
      if (item.type === 'teoria' && !seen.has(item.topicId + '/' + item.n)) { const t = topicById(item.topicId); push(item.s, { key, t, x: t.sessions[item.n - 1], done: false }); }
      if (item.type === 'ensayo') out.exams.push({ key, exam: item.exam, result: resultOf(item.exam) });
      if (item.type === 'practica' || item.type === 'repaso' || item.type === 'mini') out.reviews++;
    }
  }
  for (const list of out.subjects.values()) list.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.x.n - b.x.n));
  return out;
}

// ───────── detalle para mostrar ─────────
const subjName = (s) => (s === 'CIE' ? 'Ciencias' : subjectOf(s).label);
const nm = (id) => topicById(id)?.name || '';

export function describe(item, key = store.dayKey()) {
  if (!item) return null;
  const t = item.topicId ? topicById(item.topicId) : null;
  const ses = t && item.n ? t.sessions[item.n - 1] : null;
  const base = { item, key, topic: t, ses, points: [], qs: [], methods: [], steps: [], title: '', line: '', kind: '' };
  switch (item.type) {
    case 'teoria': return { ...base, tag: 'Tema nuevo', title: ses.title, line: `${subjName(t.s)} · ${t.eje} · ${t.name}`, short: `${t.name}: ${ses.title}`, points: ses.points, qs: ses.qs, methods: COMBO[ses.kind], steps: theorySteps(t, ses), kind: ses.kind };
    case 'practica': {
      const revs = (item.revs || []).map(nm);
      return { ...base, tag: item.firm ? 'Afianzar' : revs.length ? 'Práctica + repaso' : 'Práctica', title: item.s === 'LEC' ? 'Textos con reloj' : `Practica ${t.name}`, line: `${subjName(item.s)}${item.s === 'LEC' ? '' : ` · ${t.eje}`}${revs.length ? ` · repaso de ${revs.join(' y ')}` : ''}`, short: item.s === 'LEC' ? 'Textos con reloj' : `Práctica: ${t.name}`, methods: item.s === 'LEC' ? ['reloj', 'errores'] : revs.length ? ['espaciada', 'escalera', 'reloj', 'errores'] : ['escalera', 'reloj', 'errores'], steps: practiceSteps({ subject: item.s, focus: t.name, revs, firm: item.firm }), why: item.firm ? 'Tu último resultado quedó bajo 7 de 10. Un bloque más de práctica y sigues.' : '' };
    }
    case 'repaso': return { ...base, tag: 'Repaso', title: `Repaso mezclado de ${subjName(item.s)}`, line: item.mix.map(nm).join(' · '), short: `Repaso: ${item.mix.map(nm).join(' y ')}`, methods: ['recall', 'espaciada', 'mezclar'], steps: reviewSteps(item.mix.map(nm)) };
    case 'mini': return { ...base, tag: 'Mini ensayo', title: 'Mini ensayo de Ciencias', line: 'Lo visto de Química, Biología y Física', short: 'Mini ensayo de Ciencias', methods: ['reloj', 'errores'], steps: MINI_STEPS };
    case 'ensayo': return { ...base, tag: item.exam.mini ? 'Mini ensayo' : 'Ensayo', title: item.exam.title, line: `${examMinutes(item.exam)} min con reloj · ${examGoal(item.exam).txt}`, short: item.exam.title, methods: item.exam.dentro ? ['reloj', 'errores'] : ['reloj'], steps: item.exam.dentro ? miniSteps(item.exam.s, examTotal(item.exam)) : EXAM_STEPS };
    case 'sigue': return { ...base, tag: 'Ensayo', title: 'Termina tu ensayo', line: 'Este bloque queda para terminarlo y descansar antes de corregir', short: 'Sigue el ensayo', methods: ['reloj'], steps: [{ g: 'practice', w: 60, t: 'Termina tu ensayo', d: 'Si ya terminaste, descansa hasta la corrección.', m: null }] };
    case 'correccion': return { ...base, tag: 'Corrección', title: `Corrige: ${item.exam ? item.exam.title[0].toLowerCase() + item.exam.title.slice(1) : 'tu ensayo'}`, line: 'Aquí es donde sube el puntaje', short: 'Corrección del ensayo', methods: ['errores', 'recall'], steps: FIX_STEPS };
    case 'partida': return { ...base, tag: 'Organización', title: 'Organiza tu partida', line: 'Corrige tus diagnósticos y arma tu cuaderno de errores', short: 'Organiza tu partida', methods: ['errores'], steps: [
      { g: 'practice', w: 50, t: 'Corrige tus diagnósticos', d: 'Anota tus buenas de cada prueba y en qué eje fallaste más.', m: 'errores' },
      { g: 'practice', w: 30, t: 'Arma tu cuaderno de errores', d: 'Una hoja por materia, con 4 columnas: ejercicio, causa, cómo era y fecha para rehacerlo.', m: 'errores' },
      { g: 'practice', w: 20, t: 'Marca lo que ya sabes', d: 'En Temario usa «Ya me lo sé» solo si hoy te salen 7 de 10.', m: null }] };
    case 'suave': return { ...base, tag: 'Repaso suave', title: item.exam.title, line: 'Nada nuevo. Llegar descansada también suma.', short: 'Repaso suave', methods: ['tarjetas'], steps: [{ g: 'practice', w: 40, t: 'Fórmulas y tarjetas críticas', d: 'Sin temas nuevos.', m: 'tarjetas' }, { g: 'practice', w: 20, t: 'Rehaz 5 errores', d: 'De los que más se repiten.', m: 'errores' }] };
    case 'tarjetas': return { ...base, tag: 'Tarjetas', title: 'Repaso de tarjetas', line: 'Lo que toca hoy en Hojas', short: 'Repaso de tarjetas', methods: ['espaciada', 'tarjetas'], steps: CARD_STEPS };
    case 'rescate': return { ...base, tag: 'Rescate', title: 'Bloque de rescate', line: 'Para lo que quedó abierto en la semana', short: 'Rescate de la semana', methods: ['errores'], steps: RESCUE_STEPS };
    case 'cierre': {
      const tm = addKey(key, 1);
      const list = dayItems(tm).map((x) => x.item).filter((x) => x && ['teoria', 'practica', 'repaso', 'ensayo', 'mini'].includes(x.type)).slice(0, 3).map((x) => describe(x, tm).short);
      return { ...base, tag: 'Cierre', title: 'Cierre del día', line: 'Tarjetas, errores y mirar mañana', short: 'Cierre del día', methods: ['espaciada', 'errores'], steps: [
        { g: 'cards', w: 20, t: 'Tarjetas de hoy', d: 'Las pendientes de Hojas. Responde antes de girar.', m: 'espaciada' },
        { g: 'errors', w: 10, t: 'Rehaz 1 o 2 errores', d: 'Sin mirar la solución. Si sale, táchalo.', m: 'errores' },
        { g: 'plan', w: 10, t: 'Mira mañana', d: list.length ? `Te toca: ${list.join(' · ')}.` : 'Mañana es descanso. Disfrútalo.', m: null }] };
    }
    default: return null;
  }
}

/** Segmentos del bloque para este tipo de actividad (los ensayos usan su duración real). */
export function segmentsFor(item, segments) {
  if (!item) return segments;
  if (item.type === 'ensayo' && item.exam.dentro) { const m = examMinutes(item.exam); const tot = segments.reduce((a, x) => a + (+x.min || 0), 0); return [{ type: 'exam', min: m, label: item.exam.title }, { type: 'break', min: 5, label: '' }, { type: 'errors', min: Math.max(15, tot - m - 5), label: 'Corregir el mismo día' }]; }
  if (item.type === 'ensayo') return [{ type: 'exam', min: examMinutes(item.exam), label: item.exam.title }];
  if (item.type === 'correccion' && !segments.some((s) => s.type === 'errors')) return [{ type: 'errors', min: 50, label: 'Corregir y anotar cada error' }, { type: 'break', min: 15, label: '' }];
  if (item.type === 'partida') return [{ type: 'practice', min: 50, label: 'Diagnósticos' }, { type: 'break', min: 10, label: '' }, { type: 'practice', min: 50, label: 'Cuaderno de errores' }];
  if (item.type === 'suave') return [{ type: 'practice', min: 60, label: 'Repaso suave' }];
  if (item.type === 'tarjetas' && !segments.some((s) => s.type === 'cards')) return [{ type: 'cards', min: 45, label: '' }];
  // en un día de práctica o repaso, el tiempo de teoría también es ejercitación
  if (['practica', 'repaso', 'mini'].includes(item.type)) return segments.map((s) => (s.type === 'study' ? { ...s, type: 'practice', label: '' } : s));
  return segments;
}

// ───────── pasos según el reloj ─────────
const GROUP = { study: 'study', practice: 'practice', exam: 'practice', errors: 'errors', cards: 'cards', plan: 'plan', break: null };
const FALL = { study: ['practice', 'errors'], practice: ['study', 'errors'], errors: ['practice', 'study'], cards: ['practice', 'errors', 'study'], plan: ['errors', 'cards', 'practice', 'study'] };

/** A qué grupo de pasos pertenece cada tipo de segmento: si un segmento no tiene pasos propios, usa los de otro. */
function groupMap(steps, segments) {
  const present = [...new Set(segments.map((s) => GROUP[s.type]).filter(Boolean))];
  const own = new Set(steps.map((x) => (present.includes(x.g) ? x.g : (FALL[x.g] || []).find((g) => present.includes(g)))));
  const map = {};
  for (const g of present) map[g] = own.has(g) ? g : (FALL[g] || []).find((x) => own.has(x)) || [...own][0] || g;
  return map;
}
/** Reparte los pasos en los segmentos y les pone minutos. */
export function timedSteps(steps, segments) {
  const map = groupMap(steps, segments);
  const mins = {};
  for (const s of segments) { const g = map[GROUP[s.type]]; if (g) mins[g] = (mins[g] || 0) + (+s.min || 0); }
  const list = steps.map((x) => ({ ...x, g: mins[x.g] ? x.g : (FALL[x.g] || []).find((g) => mins[g]) || null }));
  for (const g of Object.keys(mins)) {
    const own = list.filter((x) => x.g === g);
    const w = own.reduce((a, x) => a + x.w, 0) || 1;
    let acc = 0;
    own.forEach((x) => { x.from = acc; x.min = (x.w / w) * mins[g]; acc += x.min; x.to = acc; });
  }
  return list;
}
/** Índice del paso actual (idx y elapsed: segmento en curso y ms transcurridos en él). -1 en los descansos. */
export function currentStep(steps, segments, idx, elapsed) {
  const map = groupMap(steps, segments);
  const g = map[GROUP[segments[idx]?.type]];
  if (!g) return -1;
  let done = 0;
  segments.forEach((s, i) => { if (i < idx && map[GROUP[s.type]] === g) done += (+s.min || 0) * 60000; });
  const m = (done + elapsed) / 60000;
  const own = steps.map((x, i) => [x, i]).filter(([x]) => x.g === g);
  if (!own.length) return -1;
  return (own.find(([x]) => m < x.to) || own[own.length - 1])[1];
}

// ───────── registrar resultados ─────────
export const CAUSES = [
  ['contenido', 'Contenido', 'No me lo sabía', 'Vuelve a la teoría de ese tema y repite el paso «Recuerda sin mirar».'],
  ['calculo', 'Cálculo', 'Me equivoqué al hacerlo', 'Haz 5 ejercicios iguales, lento y escribiendo cada paso.'],
  ['lectura', 'Lectura', 'Entendí otra cosa', 'Subraya qué te piden antes de mirar las alternativas.'],
  ['tiempo', 'Tiempo', 'No alcancé', 'No estudies más teoría: practica de a 10 preguntas con reloj.'],
];

export async function complete(item, { key = store.dayKey(), blockId = null, learned = true, ok = null, of = 10, cause = null } = {}) {
  const now = Date.now();
  const clean = { ...item }; delete clean.done; delete clean.result;
  const result = { learned, ok, of: ok == null ? null : of, cause };
  if (item.topicId && item.type !== 'repaso') {
    const p = progress(item.topicId);
    const patch = {};
    if (item.type === 'teoria' && learned) patch.done = { ...(p.done || {}), [item.n]: { date: store.dayKey(), blockId, ts: now } };
    if (ok != null) patch.checks = [...(p.checks || []), { ts: now, date: store.dayKey(), ok, of, cause }].slice(-12);
    if (Object.keys(patch).length) await patchTopic(item.topicId, patch);
  }
  for (const id of item.revs || []) await patchTopic(id, { rev: (progress(id).rev || 0) + 1 });
  if (blockId) await store.saveTopic({ id: `log-${key}-${blockId}`, item: clean, result, date: key, blockId });
}
export async function undo(item, key, blockId) {
  if (item.type === 'teoria') { const p = progress(item.topicId); const done = { ...(p.done || {}) }; delete done[item.n]; await patchTopic(item.topicId, { done }); }
  for (const id of item.revs || []) await patchTopic(id, { rev: Math.max(0, (progress(id).rev || 0) - 1) });
  const log = state.topics.get(`log-${key}-${blockId}`);
  if (log) await store.saveTopic({ ...log, deleted: true });
}
export async function pickFor(key, blockId, topicId, n) {
  await store.saveTopic({ id: `pick-${key}-${blockId}`, topicId, n, deleted: !topicId });
}
const ensId = (e) => { const base = 'ens-' + e.date; const x = state.topics.get(base); return x && !x.deleted && x.exam?.s !== e.s ? `${base}-${e.s}` : base; };
export function resultOf(e) { const x = state.topics.get(ensId(e)); return x && !x.deleted ? x : null; }
export async function saveExam(exam, { ok, of, points = null, causes = {}, ejes = {} }) {
  const prev = resultOf(exam);
  const goal = exam.mini ? null : exam.goal || prev?.exam?.goal || metaEn(exam.s, exam.date);
  await store.saveTopic({ id: ensId(exam), exam: { ...exam, goal }, date: exam.date, ok, of, points, causes, ejes });
}
export async function deleteExam(exam) { const x = resultOf(exam); if (x) await store.saveTopic({ ...x, deleted: true }); }
export const examResults = () => [...state.topics.values()].filter((x) => !x.deleted && x.id.startsWith('ens-')).sort((a, b) => (a.date < b.date ? -1 : 1));
/** Ejes donde se pueden anotar malas, por prueba. */
export const AXES = { M1: ['Números', 'Álgebra y funciones', 'Geometría', 'Probabilidad y estadística'], CIE: ['Química', 'Biología', 'Física'], LEC: ['Localizar', 'Interpretar', 'Evaluar'] };
/** Qué parte de las malas recientes cae en cada eje (0 a 1). */
export function weakAxes(s) {
  const out = {}; let tot = 0;
  for (const r of examResults().filter((x) => grupo(x.exam?.s) === s).slice(-4)) for (const [k, v] of Object.entries(r.ejes || {})) { out[k] = (out[k] || 0) + v; tot += v; }
  if (tot) for (const k of Object.keys(out)) out[k] /= tot;
  return out;
}

// ───────── tarjetas listas ─────────
const TAG = { M1: 'M1', QUI: 'Química', BIO: 'Biología', FIS: 'Física', LEC: 'Lectora' };
const norm = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export async function ensureFolder(t) {
  const sub = subjectOf(t.s);
  const names = { M1: ['m1', 'matematica', 'matematicas', 'matematica m1'], LEC: ['lectora', 'competencia lectora'] }[t.s] || [norm(sub.label)];
  let root = store.liveFolders().find((f) => !f.parentId && names.includes(norm(f.name)));
  if (!root) root = await store.saveFolder({ id: 'gf-' + t.s, name: sub.label === 'M1' ? 'M1' : sub.label, color: sub.color, icon: sub.icon, parentId: null, deleted: false });
  let f = store.childrenOf(root.id).find((x) => norm(x.name) === norm(t.name));
  if (!f) f = await store.saveFolder({ id: 'gf-' + t.id, name: t.name, color: sub.color, icon: sub.icon, parentId: root.id, deleted: false });
  return f.id;
}
const money = (x) => x.replace(/\$/g, '\\$'); // en las tarjetas, $ abre una fórmula
const cardId = (t, n, i) => `g-${t.id}-${n}-${i}`;
export const cardsAdded = (t, n) => { const x = state.notes.get(cardId(t, n, 0)); return !!x && !x.deleted; };
export async function addCards(t, n) {
  const folderId = await ensureFolder(t);
  const ses = t.sessions[n - 1];
  let k = 0;
  for (let i = 0; i < ses.qs.length; i++) {
    const id = cardId(t, n, i); const ex = state.notes.get(id);
    if (ex && !ex.deleted) continue;
    await store.saveNote({ id, type: 'basic', folderId, front: money(ses.qs[i].q), back: money(ses.qs[i].a), tags: [TAG[t.s]], deleted: false });
    k++;
  }
  return k;
}
