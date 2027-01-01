// Horario: cronograma por día y por semana, editor de bloques y temporizador por segmentos.
import { h, icon, btn, iconBtn, modal, toast, confirmDialog, menu } from './ui.js';
import * as ap from './apariencia.js';
import * as store from './store.js';
import { state } from './store.js';
import * as audio from './audio.js';
import { openAmbientPicker, ambientSettings } from './ambient-ui.js';
import {
  SUBJECTS, SEGMENTS, PRESETS, toMin, fmtMin, blockMinutes, blockEnd, subjectOf, segOf, segLabel, fmtDuration, defaultSchedule,
} from './horario-base.js';
import { itemFor, describe, segmentsFor } from './guia.js';
import * as gui from './guia-ui.js';

const DOW = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DOW_S = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const TPL_COLORS = ['sage', 'sky', 'honey', 'rose', 'lavender', 'mist', 'clay', 'moss', 'sand', 'stone'];

const go = (hash) => { location.hash = hash; };
const sched = () => state.settings.schedule || defaultSchedule();
const clone = (x) => structuredClone(x);
const tplById = (id, s = sched()) => s.templates.find((t) => t.id === id) || null;
const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const keyOf = (d) => store.dayKey(d.getTime());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
const sortedBlocks = (t) => [...(t?.blocks || [])].sort((a, b) => toMin(a.start) - toMin(b.start));
const focusMinutes = (b) => (b.segments || []).filter((s) => segOf(s.type).focus).reduce((a, s) => a + (+s.min || 0), 0);

function longDate(k) {
  const d = parseDay(k);
  return `${DOW[(d.getDay() + 6) % 7]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

export function templateIdFor(dayKey, s = sched()) {
  if (s.overrides && Object.prototype.hasOwnProperty.call(s.overrides, dayKey)) return s.overrides[dayKey];
  const d = parseDay(dayKey);
  const wd = (d.getDay() + 6) % 7;
  let row = s.week.A;
  if (s.week.alternate) {
    const weeks = Math.round((mondayOf(d) - mondayOf(parseDay(s.week.refMonday || '2027-01-04'))) / (7 * 864e5));
    if (Math.abs(weeks) % 2 === 1) row = s.week.B;
  }
  return row[wd] || '-';
}
export function templateFor(dayKey) {
  const id = templateIdFor(dayKey);
  return id && id !== '-' ? tplById(id) : null;
}
const doneSession = (dayKey, blockId) => store.liveSessions().find((x) => x.date === dayKey && x.blockId === blockId && x.completed);
const anySession = (dayKey, blockId) => store.liveSessions().filter((x) => x.date === dayKey && x.blockId === blockId);

// ═════════════════════════ Temporizador ═════════════════════════
const RKEY = 'hojas.runner';
let run = null;
try { run = JSON.parse(localStorage.getItem(RKEY) || 'null'); } catch { run = null; }
const subs = new Set();
let ticker = null;
let wakeLock = null;

const persist = () => { try { if (run) localStorage.setItem(RKEY, JSON.stringify(run)); else localStorage.removeItem(RKEY); } catch { /* sin almacenamiento */ } };
const emit = () => subs.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
export const currentRun = () => run;
export const runProgress = () => (run ? { idx: run.idx, elapsed: elapsedCur() } : null);
export const isRunning = () => !!run && !run.finished;
export function onRunner(fn) { subs.add(fn); return () => subs.delete(fn); }
const curSeg = () => (run ? run.segments[Math.min(run.idx, run.segments.length - 1)] : null);
const segMs = (i) => Math.max(1, (+run.segments[i].min || 0)) * 60000 + ((run.extra && run.extra[i]) || 0);
const elapsedCur = () => (run ? run.spentCur + (run.paused ? 0 : Date.now() - run.segStart) : 0);
export function remainingMs() {
  if (!run) return 0;
  if (run.mode === 'free') return elapsedCur();
  return segMs(run.idx) - elapsedCur();
}

async function keepAwake(on) {
  try {
    if (on && sched().keepAwake && 'wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}

function notifyUser(title, body) {
  try {
    if (!document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
    const iconUrl = document.querySelector('link[rel="icon"]')?.href;
    const opts = { body, icon: iconUrl, tag: 'hojas-bloque', renotify: true };
    if (navigator.serviceWorker?.ready) navigator.serviceWorker.ready.then((r) => r.showNotification(title, opts)).catch(() => new Notification(title, opts));
    else new Notification(title, opts);
  } catch { /* sin avisos */ }
}

export async function enableNotifications() {
  if (!('Notification' in window)) { toast('Este navegador no permite avisos.'); return false; }
  const p = await Notification.requestPermission();
  toast(p === 'granted' ? 'Avisos activados 🔔' : 'Avisos no permitidos. Puedes activarlos en los ajustes del navegador.');
  return p === 'granted';
}

function applyMusic() {
  if (!run || run.finished) return;
  const a = ambientSettings();
  if (a.kind === 'off') return;
  const focus = segOf(curSeg().type).focus;
  if (run.paused || (!focus && sched().pauseMusicOnBreak)) audio.stopAmbient();
  else if (audio.ambientKind() !== a.kind) audio.startAmbient(a.kind, a.volume);
}

function enterSegment(first) {
  const seg = curSeg();
  const info = segOf(seg.type);
  if (!first) {
    audio.chime();
    try { navigator.vibrate?.([140, 90, 140]); } catch { /* sin vibración */ }
    const lbl = segLabel(seg);
    const msg = info.focus || seg.type === 'plan' ? `Ahora: ${lbl} · ${seg.min} min` : `${lbl === 'Descanso' ? 'Descanso' : 'Descanso · ' + lbl} · ${seg.min} min`;
    toast((info.focus ? '🌿 ' : '☕ ') + msg, { ms: 4200 });
    notifyUser(msg, run.title);
  }
  applyMusic();
}

function ensureTicker() {
  if (!ticker) ticker = setInterval(tick, 500);
}

function tick() {
  if (!run || run.finished || run.paused || run.mode === 'free') { emit(); return; }
  let guard = 0;
  while (run && !run.finished && !run.paused && remainingMs() <= 0 && guard++ < 60) advance(true, -remainingMs());
  emit();
}

function advance(auto, carry = 0) {
  run.spent[run.idx] = (run.spent[run.idx] || 0) + Math.min(segMs(run.idx), elapsedCur());
  run.idx++;
  if (run.idx >= run.segments.length) { finish(true); return; }
  run.spentCur = carry;
  run.segStart = Date.now();
  if (auto && !sched().autoAdvance) { run.paused = true; run.spentCur = 0; }
  persist();
  enterSegment(false);
}

export function startRun({ title, subject, segments, blockId = null, tplId = null, date = store.dayKey(), folderId = null, mode = 'plan', guide = null }) {
  audio.unlock();
  run = {
    id: store.uid(), title, subject, segments: clone(segments), blockId, tplId, date, folderId, mode, guide,
    idx: 0, startedAt: Date.now(), segStart: Date.now(), spentCur: 0, paused: false, spent: segments.map(() => 0), extra: {}, finished: false,
  };
  persist();
  enterSegment(true);
  keepAwake(true);
  ensureTicker();
  emit();
}

export function togglePause() {
  if (!run || run.finished) return;
  audio.unlock();
  if (run.paused) { run.paused = false; run.segStart = Date.now(); keepAwake(true); }
  else { run.spentCur = elapsedCur(); run.paused = true; }
  persist(); applyMusic(); emit();
}
export function addFive() {
  if (!run || run.finished || run.mode === 'free') return;
  run.extra[run.idx] = (run.extra[run.idx] || 0) + 5 * 60000;
  persist(); emit(); toast('+5 minutos');
}
export function skip() { if (!run || run.finished) return; if (run.paused) { run.paused = false; run.segStart = Date.now(); } advance(false, 0); emit(); }

async function finish(completed) {
  if (!run || run.finished) return;
  if (!completed) run.spent[run.idx] = (run.spent[run.idx] || 0) + elapsedCur();
  run.finished = true;
  run.completed = completed;
  run.endedAt = Date.now();
  audio.stopAmbient();
  keepAwake(false);
  if (completed) audio.bell();
  const focusMs = run.segments.reduce((a, s, i) => a + (segOf(s.type).focus ? run.spent[i] || 0 : 0), 0);
  const planned = run.segments.reduce((a, s) => a + (+s.min || 0), 0);
  const ses = await store.saveSession({
    date: run.date, blockId: run.blockId, tplId: run.tplId, title: run.title, subject: run.subject, mode: run.mode,
    plannedMin: run.mode === 'free' ? Math.round(focusMs / 60000) : planned, focusMin: Math.round(focusMs / 60000),
    totalMin: Math.round((run.endedAt - run.startedAt) / 60000), completed: run.mode === 'free' ? true : completed,
    segmentsDone: run.idx, startedAt: run.startedAt, endedAt: run.endedAt,
  });
  run.sessionId = ses.id;
  persist();
  emit();
  if (!location.hash.startsWith('#/bloque')) toast(`🌿 Terminó «${run.title}». ¡Bien hecho!`, { ms: 4500 });
}

export async function stopRun() {
  if (!run) return;
  if (!run.finished) {
    if (!(await confirmDialog('¿Terminar este bloque ahora? Se guarda el tiempo que llevas.', { ok: 'Terminar', cancel: 'Seguir' }))) return;
    if (run.mode === 'free') await finish(true); else await finish(false);
  }
}
export function clearRun() { run = null; persist(); emit(); }

/** Al abrir la app: retoma un bloque en curso (y pone al día el tiempo que pasó). */
export function resumeOnLoad() {
  if (!run) return;
  if (run.finished) return;
  tick();
  ensureTicker();
  keepAwake(true);
  const resumeMusic = () => { audio.unlock(); applyMusic(); };
  document.addEventListener('pointerdown', resumeMusic, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && isRunning()) { tick(); keepAwake(true); } });
}

export function startBlock(dayKey, t, b) {
  const item = itemFor(dayKey, b);
  const info = item ? describe(item, dayKey) : null;
  const begin = () => {
    startRun({ title: info ? info.title : b.title || subjectOf(b.subject).label, subject: b.subject === 'CIE' && item?.s ? item.s : b.subject, segments: segmentsFor(item, b.segments), guide: item && !item.done ? item : null, blockId: b.id, tplId: t?.id || null, date: dayKey, folderId: b.folderId || null });
    go('#/bloque');
  };
  if (isRunning()) {
    confirmDialog(`Ya tienes «${run.title}» en curso. ¿Terminarlo y empezar este?`, { ok: 'Sí, cambiar' }).then(async (ok) => {
      if (!ok) return;
      await finish(false); clearRun(); begin();
    });
  } else { if (run && run.finished) clearRun(); begin(); }
}

const fmtClock = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const hh = Math.floor(s / 3600); const mm = Math.floor((s % 3600) / 60); const ss = s % 60;
  return (hh ? `${hh}:${String(mm).padStart(2, '0')}` : String(mm).padStart(2, '0')) + ':' + String(ss).padStart(2, '0');
};

/** Empieza una sesión de Mi ruta fuera del horario. */
export function startGuide(item, segments = PRESETS[0].segments) {
  const info = describe(item);
  const begin = () => { startRun({ title: info.title, subject: item.s || 'OTR', segments, mode: 'quick', guide: item }); go('#/bloque'); };
  if (isRunning()) confirmDialog(`Ya tienes «${run.title}» en curso. ¿Terminarlo y empezar este?`, { ok: 'Sí, cambiar' }).then(async (ok) => { if (ok) { await finish(false); clearRun(); begin(); } });
  else { if (run) clearRun(); begin(); }
}

/** Píldora para la barra superior mientras hay un bloque en curso. */
export function runnerPill() {
  const el = h('button', { class: 'run-pill', type: 'button', onclick: () => go('#/bloque') });
  const paint = () => {
    if (!isRunning()) { el.style.display = 'none'; return; }
    el.style.display = '';
    const seg = curSeg();
    el.className = 'run-pill seg-' + seg.type + (run.paused ? ' paused' : '');
    el.innerHTML = '';
    el.append(icon(segOf(seg.type).icon, 16), h('span', { class: 'rp-label' }, segLabel(seg)), h('b', {}, fmtClock(remainingMs())));
  };
  paint();
  const off = onRunner(paint);
  const t = setInterval(paint, 1000);
  return { el, destroy: () => { off(); clearInterval(t); } };
}

/** Tarjeta "Ahora toca" para el inicio. */
export function nowCard() {
  const today = store.dayKey();
  if (isRunning()) {
    const seg = curSeg();
    return h('section', { class: 'now-card running' },
      h('span', { class: 'now-ic seg-' + seg.type }, icon(segOf(seg.type).icon, 22)),
      h('div', { class: 'grow' }, h('p', { class: 'now-eyebrow' }, 'En curso'), h('b', {}, run.title), h('p', { class: 'muted small' }, `${segLabel(seg)} · quedan ${fmtClock(remainingMs())}`)),
      btn('Volver al bloque', { cls: 'primary', icon: 'timer', onClick: () => go('#/bloque') }));
  }
  const t = templateFor(today);
  const blocks = sortedBlocks(t);
  if (!blocks.length) {
    return h('section', { class: 'now-card' }, h('span', { class: 'now-ic' }, icon('sun', 22)),
      h('div', { class: 'grow' }, h('p', { class: 'now-eyebrow' }, 'Hoy'), h('b', {}, 'Día de descanso 🌿'), h('p', { class: 'muted small' }, 'Descansar también es parte del plan.')),
      btn('Ver horario', { cls: 'ghost', icon: 'calendar', onClick: () => go('#/horario') }));
  }
  const nm = nowMin();
  const pending = blocks.filter((b) => !doneSession(today, b.id) && !itemFor(today, b)?.done && b.subject !== 'PAU');
  const current = pending.find((b) => toMin(b.start) <= nm && nm < blockEnd(b));
  const next = pending.find((b) => toMin(b.start) > nm);
  const target = current || next;
  if (!target) {
    return h('section', { class: 'now-card' }, h('span', { class: 'now-ic' }, icon('sprout', 22)),
      h('div', { class: 'grow' }, h('p', { class: 'now-eyebrow' }, t.name), h('b', {}, pending.length ? 'Quedan bloques sin hacer hoy' : 'Plan de hoy completo 🌿'),
        h('p', { class: 'muted small' }, pending.length ? 'Puedes hacerlos ahora o moverlos al rescate del sábado.' : 'Buen trabajo. Mañana seguimos.')),
      btn('Ver horario', { cls: 'ghost', icon: 'calendar', onClick: () => go('#/horario') }));
  }
  const sub = subjectOf(target.subject);
  const info = describe(itemFor(today, target), today);
  if (info) return gui.nowGuide({ info, target, current, sub, onStart: () => startBlock(today, t, target) });
  return h('section', { class: 'now-card' },
    h('span', { class: `now-ic c-${sub.color}` }, icon(sub.icon, 22)),
    h('div', { class: 'grow' },
      h('p', { class: 'now-eyebrow' }, current ? 'Ahora toca' : `A las ${target.start}`),
      h('b', {}, target.title || sub.label),
      h('p', { class: 'muted small' }, `${target.start}–${fmtMin(blockEnd(target))} · ${target.segments.map((s) => `${segLabel(s)} ${s.min}`).join(' · ')}`)),
    h('div', { class: 'row gap wrap' },
      btn(current ? 'Empezar' : 'Empezar ahora', { cls: current ? 'primary' : 'soft', icon: 'play', onClick: () => startBlock(today, t, target) }),
      iconBtn('calendar', 'Ver horario', () => go('#/horario'))));
}

// ═════════════════════════ Vista: Horario (día / semana) ═════════════════════════
function segStrip(b, availPx) {
  const total = Math.max(1, blockMinutes(b));
  const gaps = Math.max(0, (b.segments || []).length - 1) * 2;
  return h('div', { class: 'seg-col' }, (b.segments || []).map((s) => {
    const est = ((availPx - gaps) * (+s.min || 0)) / total;
    return h('div', { class: 'seg seg-' + s.type + (est < 17 ? ' thin' : ''), style: { flex: `${Math.max(1, +s.min || 1)} 1 0` }, title: `${segLabel(s)} · ${s.min} min` },
      est >= 17 ? [icon(segOf(s.type).icon, 14), h('span', { class: 'seg-l' }, segLabel(s)), h('span', { class: 'seg-m' }, `${s.min}′`)] : null);
  }));
}

function blockSheet(dayKey, t, b) {
  const sub = subjectOf(b.subject);
  const done = doneSession(dayKey, b.id);
  const tries = anySession(dayKey, b.id);
  const close = modal(h('div', { class: 'stack' },
    h('div', { class: 'row gap' }, h('span', { class: `f-ic c-${sub.color}` }, icon(sub.icon, 20)),
      h('div', { class: 'grow' }, h('b', {}, b.title || sub.label), h('p', { class: 'muted small', style: { margin: 0 } }, `${longDate(dayKey)} · ${b.start}–${fmtMin(blockEnd(b))} · ${fmtDuration(blockMinutes(b))}`))),
    gui.sheetGuide(dayKey, b, () => close()),
    h('ol', { class: 'seg-list' }, b.segments.map((s) => h('li', { class: 'seg-' + s.type }, icon(segOf(s.type).icon, 16), h('span', { class: 'grow' }, segLabel(s)), h('b', {}, `${s.min} min`)))),
    done ? h('p', { class: 'ok-line' }, icon('check', 16), ` Hecho · ${done.focusMin} min de estudio`) : tries.length ? h('p', { class: 'muted small' }, `Empezado: ${tries[tries.length - 1].focusMin} min de estudio`) : null,
    h('div', { class: 'row gap wrap end' },
      t ? btn('Editar bloque', { cls: 'ghost', icon: 'edit', onClick: () => { close(); blockEditor(t.id, b.id); } }) : null,
      btn(done ? 'Repetir ahora' : 'Empezar ahora', { cls: 'primary', icon: 'play', onClick: () => { close(); startBlock(dayKey, t, b); } }))),
  { title: t ? t.name : 'Bloque' });
}

function overrideDialog(dayKey) {
  const s = sched();
  const curId = templateIdFor(dayKey);
  const has = s.overrides && Object.prototype.hasOwnProperty.call(s.overrides, dayKey);
  const choose = async (val) => {
    const ns = clone(s);
    ns.overrides = ns.overrides || {};
    if (val === null) delete ns.overrides[dayKey]; else ns.overrides[dayKey] = val;
    await store.saveSchedule(ns);
    close();
    toast('Día actualizado');
  };
  const close = modal(h('div', { class: 'stack' },
    h('p', { class: 'muted', style: { margin: 0 } }, `¿Qué tipo de día es el ${longDate(dayKey)}?`),
    h('div', { class: 'amb-list' },
      s.templates.map((t) => h('button', { type: 'button', class: 'choice' + (curId === t.id ? ' on' : ''), onclick: () => choose(t.id) },
        h('span', { class: 'row gap' }, h('i', { class: `dot c-${t.color}` }), h('b', {}, t.name)), h('small', {}, `${sortedBlocks(t).length} bloques · ${fmtDuration(sortedBlocks(t).reduce((a, b) => a + focusMinutes(b), 0))} de estudio`))),
      h('button', { type: 'button', class: 'choice' + (curId === '-' ? ' on' : ''), onclick: () => choose('-') }, h('b', {}, 'Descanso'), h('small', {}, 'Sin bloques de estudio')),
      has ? h('button', { type: 'button', class: 'choice', onclick: () => choose(null) }, h('b', {}, 'Volver a la semana tipo'), h('small', {}, 'Quita el cambio de este día')) : null)),
  { title: 'Tipo de día' });
}

function dayTimeline(dayKey) {
  const t = templateFor(dayKey);
  const blocks = sortedBlocks(t);
  if (!blocks.length) {
    return h('div', { class: 'empty' }, icon('sun', 36), h('p', {}, h('b', {}, 'Día de descanso')), h('p', { class: 'muted' }, 'No hay bloques planificados.'),
      btn('Elegir un tipo de día', { cls: 'soft', icon: 'calendar', onClick: () => overrideDialog(dayKey) }));
  }
  const PX = 1.2;
  const startMin = Math.floor((toMin(blocks[0].start) - 20) / 60) * 60;
  const endMin = Math.ceil((Math.max(...blocks.map(blockEnd)) + 20) / 60) * 60;
  const tl = h('div', { class: 'tl', style: { height: (endMin - startMin) * PX + 'px' } });
  for (let m = startMin; m <= endMin; m += 60) {
    tl.append(h('div', { class: 'tl-hour', style: { top: (m - startMin) * PX + 'px' } }, h('span', {}, fmtMin(m))));
  }
  const today = dayKey === store.dayKey();
  for (const b of blocks) {
    const sub = subjectOf(b.subject);
    const top = (toMin(b.start) - startMin) * PX;
    const hgt = blockMinutes(b) * PX;
    const gi = itemFor(dayKey, b);
    const topic = gi ? describe(gi, dayKey)?.short : '';
    const done = doneSession(dayKey, b.id) || gi?.done;
    const live = isRunning() && run.blockId === b.id && run.date === dayKey;
    const nmin = nowMin();
    const isNow = today && toMin(b.start) <= nmin && nmin < blockEnd(b);
    tl.append(h('button', {
      type: 'button', class: `tl-block c-${sub.color}${done ? ' done' : ''}${live ? ' live' : ''}${isNow ? ' now' : ''}${b.subject === 'PAU' ? ' pause' : ''}`,
      style: { top: top + 'px', height: hgt + 'px' }, onclick: () => blockSheet(dayKey, t, b),
    },
    h('div', { class: 'tl-head' }, h('span', { class: 'tl-ic' }, icon(sub.icon, 16)),
      h('span', { class: 'tl-title' }, b.title || sub.label),
      h('span', { class: 'tl-time' }, `${b.start}–${fmtMin(blockEnd(b))}`),
      done ? h('span', { class: 'tl-done' }, icon('check', 14)) : live ? h('span', { class: 'tl-live' }, 'en curso') : null),
    topic && hgt > 60 ? h('div', { class: 'tl-topic' }, topic) : null,
    hgt > 60 ? segStrip(b, hgt - (topic ? 64 : 42)) : null));
  }
  if (today) {
    const nm = nowMin();
    if (nm >= startMin && nm <= endMin) tl.append(h('div', { class: 'tl-now', style: { top: (nm - startMin) * PX + 'px' } }, h('span', {}, fmtMin(nm))));
  }
  return tl;
}

function subjectTotals(days) {
  const plan = new Map(); const done = new Map();
  for (const k of days) {
    for (const b of sortedBlocks(templateFor(k))) {
      const fm = focusMinutes(b);
      if (fm) plan.set(b.subject, (plan.get(b.subject) || 0) + fm);
    }
    for (const s of store.sessionsOn(k)) done.set(s.subject, (done.get(s.subject) || 0) + (s.focusMin || 0));
  }
  const ids = [...new Set([...plan.keys(), ...done.keys()])];
  return ids.map((id) => ({ id, plan: plan.get(id) || 0, done: done.get(id) || 0 })).sort((a, b) => b.plan - a.plan);
}

function totalsPanel(title, days) {
  const rows = subjectTotals(days);
  const tp = rows.reduce((a, r) => a + r.plan, 0); const td = rows.reduce((a, r) => a + r.done, 0);
  return h('section', { class: 'panel totals' },
    h('div', { class: 'panel-head' }, h('h2', {}, title), h('span', { class: 'muted small' }, `${fmtDuration(td)} de ${fmtDuration(tp)}`)),
    rows.length ? h('div', { class: 'tot-list' }, rows.map((r) => {
      const sub = subjectOf(r.id);
      const pct = r.plan ? Math.min(100, Math.round((r.done / r.plan) * 100)) : 100;
      return h('div', { class: 'tot-row' },
        h('span', { class: `tot-name c-${sub.color}` }, icon(sub.icon, 14), sub.label),
        h('div', { class: `tot-bar c-${sub.color}` }, h('i', { style: { width: pct + '%' } })),
        h('span', { class: 'tot-num' }, `${fmtDuration(r.done)} / ${fmtDuration(r.plan)}`));
    })) : h('p', { class: 'muted' }, 'Sin estudio planificado.'),
    h('p', { class: 'muted small', style: { margin: '10px 0 0' } }, 'Cuenta solo el tiempo de estudio (sin descansos).'));
}

function weekGrid(dayKey) {
  const mon = mondayOf(parseDay(dayKey));
  const days = [...Array(7)].map((_, i) => keyOf(addDays(mon, i)));
  let lo = 24 * 60; let hi = 0;
  for (const k of days) for (const b of sortedBlocks(templateFor(k))) { lo = Math.min(lo, toMin(b.start)); hi = Math.max(hi, blockEnd(b)); }
  if (hi <= lo) { lo = 7 * 60; hi = 21 * 60; }
  lo = Math.floor(lo / 60) * 60; hi = Math.ceil(hi / 60) * 60;
  const PX = 0.62;
  const today = store.dayKey();
  const hours = h('div', { class: 'wk-hours', style: { height: (hi - lo) * PX + 'px' } });
  for (let m = lo; m <= hi; m += 60) hours.append(h('span', { style: { top: (m - lo) * PX + 'px' } }, fmtMin(m)));
  const cols = days.map((k, i) => {
    const t = templateFor(k);
    const d = parseDay(k);
    const body = h('div', { class: 'wk-body', style: { height: (hi - lo) * PX + 'px' } });
    for (let m = lo; m <= hi; m += 60) body.append(h('i', { class: 'wk-line', style: { top: (m - lo) * PX + 'px' } }));
    for (const b of sortedBlocks(t)) {
      const sub = subjectOf(b.subject);
      const done = doneSession(k, b.id) || itemFor(k, b)?.done;
      body.append(h('button', {
        type: 'button', class: `wk-block c-${sub.color}${done ? ' done' : ''}${b.subject === 'PAU' ? ' pause' : ''}`,
        style: { top: (toMin(b.start) - lo) * PX + 'px', height: Math.max(14, blockMinutes(b) * PX) + 'px' },
        title: `${b.title} · ${b.start}–${fmtMin(blockEnd(b))}${itemFor(k, b) ? ' · ' + (describe(itemFor(k, b), k)?.short || '') : ''}`, onclick: () => blockSheet(k, t, b),
      }, h('span', { class: 'wk-ic' }, icon(sub.icon, 13)), h('span', { class: 'wk-t' }, describe(itemFor(k, b), k)?.short || b.title || sub.label), done ? h('span', { class: 'wk-done' }, '✓') : null));
    }
    if (k === today) { const nm = nowMin(); if (nm >= lo && nm <= hi) body.append(h('div', { class: 'tl-now thin', style: { top: (nm - lo) * PX + 'px' } })); }
    return h('div', { class: 'wk-col' + (k === today ? ' today' : '') },
      h('button', { type: 'button', class: 'wk-head', onclick: () => go(`#/horario?v=dia&d=${k}`) },
        h('span', { class: 'wk-dow' }, DOW_S[i]), h('span', { class: 'wk-num' }, d.getDate()),
        h('span', { class: `wk-tpl${t ? ' c-' + t.color : ''}` }, t ? t.name : 'Descanso')),
      body);
  });
  return h('div', { class: 'wk' }, h('div', { class: 'wk-gutter' }, h('div', { class: 'wk-head-space' }), hours), h('div', { class: 'wk-cols' }, cols));
}

function quickStart() {
  let subject = 'M1'; let preset = PRESETS[0]; let custom = 30; let kind = 'preset';
  const title = h('input', { class: 'input', placeholder: 'Ej.: M1 · Fracciones', value: '' });
  const subs = h('div', { class: 'filter-chips' });
  const paintSubs = () => { subs.innerHTML = ''; for (const s of SUBJECTS.filter((x) => x.id !== 'PAU')) subs.append(h('button', { type: 'button', class: `fchip${subject === s.id ? ' on' : ''}`, onclick: () => { subject = s.id; paintSubs(); } }, s.label)); };
  paintSubs();
  const opts = h('div', { class: 'amb-list' });
  const paint = () => {
    opts.innerHTML = '';
    opts.append(h('button', { type: 'button', class: 'choice' + (kind === 'free' ? ' on' : ''), onclick: () => { kind = 'free'; paint(); } }, h('span', { class: 'row gap' }, icon('clock', 16), h('b', {}, 'Cronómetro libre')), h('small', {}, 'Cuenta hacia arriba hasta que lo detengas.')));
    opts.append(h('div', { class: 'choice' + (kind === 'custom' ? ' on' : ''), onclick: () => { kind = 'custom'; paint(); } },
      h('span', { class: 'row gap' }, icon('timer', 16), h('b', {}, 'Temporizador simple')),
      h('span', { class: 'row gap' }, h('input', { class: 'input sm', type: 'number', min: 1, max: 300, value: custom, onclick: (e) => e.stopPropagation(), oninput: (e) => { custom = Math.max(1, +e.target.value || 1); kind = 'custom'; } }), h('small', {}, 'minutos de estudio'))));
    for (const p of PRESETS) {
      opts.append(h('button', { type: 'button', class: 'choice' + (kind === 'preset' && preset.id === p.id ? ' on' : ''), onclick: () => { kind = 'preset'; preset = p; paint(); } },
        h('b', {}, p.name), h('span', { class: 'mini-bar' }, p.segments.map((s) => h('i', { class: 'seg-' + s.type, style: { flex: s.min } })))));
    }
  };
  paint();
  const close = modal(h('div', { class: 'stack' },
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Materia'), subs),
    h('label', { class: 'field' }, h('span', { class: 'label' }, 'Nombre (opcional)'), title),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Cómo quieres medir el tiempo'), opts),
    btn('Empezar', {
      cls: 'primary wide big', icon: 'play', onClick: () => {
        const name = title.value.trim() || subjectOf(subject).label;
        const segments = kind === 'free' ? [{ type: 'study', min: 0, label: 'Cronómetro libre' }] : kind === 'custom' ? [{ type: 'study', min: custom, label: '' }] : preset.segments;
        close();
        const begin = () => { startRun({ title: name, subject, segments, mode: kind === 'free' ? 'free' : 'quick' }); go('#/bloque'); };
        if (isRunning()) confirmDialog(`Ya tienes «${run.title}» en curso. ¿Terminarlo y empezar otro?`, { ok: 'Sí' }).then(async (ok) => { if (ok) { await finish(false); clearRun(); begin(); } });
        else { if (run) clearRun(); begin(); }
      },
    })), { title: 'Bloque rápido' });
}

/** #/horario — vista Día o Semana. */
export function viewHorario(container, params) {
  const today = store.dayKey();
  let day = params.get('d') || today;
  let view = params.get('v') || localStorage.getItem('hojas.horarioView') || 'dia';
  let timer = null;
  const render = () => {
    const t = templateFor(day);
    const tid = templateIdFor(day);
    const overridden = sched().overrides && Object.prototype.hasOwnProperty.call(sched().overrides, day);
    const mon = mondayOf(parseDay(day));
    const weekDays = [...Array(7)].map((_, i) => keyOf(addDays(mon, i)));
    const shift = (n) => { day = keyOf(addDays(parseDay(day), view === 'semana' ? 7 * n : n)); render(); };
    const seg = h('div', { class: 'seg' }, [['dia', 'Día'], ['semana', 'Semana']].map(([v, l]) => h('button', {
      class: v === view ? 'on' : '', type: 'button', onclick: () => { view = v; localStorage.setItem('hojas.horarioView', v); render(); },
    }, l)));
    const weekLabel = `${parseDay(weekDays[0]).getDate()} de ${MONTHS[parseDay(weekDays[0]).getMonth()]} – ${parseDay(weekDays[6]).getDate()} de ${MONTHS[parseDay(weekDays[6]).getMonth()]}`;
    container.innerHTML = '';
    container.append(h('div', { class: 'page horario' },
      h('section', { class: 'hz-head' },
        h('div', { class: 'grow' },
          h('p', { class: 'eyebrow' }, 'Horario'),
          h('h1', {}, view === 'semana' ? weekLabel : (day === today ? 'Hoy · ' : '') + longDate(day)),
          view === 'dia' ? h('button', { type: 'button', class: `tpl-chip${t ? ' c-' + t.color : ''}`, onclick: () => overrideDialog(day), title: 'Cambiar el tipo de este día' },
            h('i', { class: 'dot' }), t ? t.name : 'Descanso', overridden ? h('small', {}, ' · cambiado') : null, icon('chevronDown', 14)) : null),
        h('div', { class: 'hz-actions' },
          btn('Bloque rápido', { cls: 'soft', icon: 'timer', onClick: quickStart, title: 'Cronómetro o temporizador sin horario' }),
          btn('Ajustar horario', { cls: 'ghost', icon: 'settings', onClick: () => go('#/horario/ajustes') }))),
      h('div', { class: 'hz-nav' }, seg,
        h('div', { class: 'row gap' },
          iconBtn('back', view === 'semana' ? 'Semana anterior' : 'Día anterior', () => shift(-1)),
          btn('Hoy', { cls: 'ghost sm', onClick: () => { day = today; render(); } }),
          iconBtn('chevron', view === 'semana' ? 'Semana siguiente' : 'Día siguiente', () => shift(1)))),
      h('div', { class: 'hz-grid' + (view === 'semana' ? ' week' : '') },
        h('section', { class: 'panel hz-main' }, view === 'semana' ? weekGrid(day) : dayTimeline(day)),
        h('aside', { class: 'hz-side' },
          day === today && view === 'dia' ? nowCard() : null,
          view === 'semana' ? totalsPanel('Esta semana', weekDays) : totalsPanel(day === today ? 'Hoy' : 'Este día', [day]),
          h('section', { class: 'panel legend' }, h('h2', {}, 'Tipos de segmento'),
            h('div', { class: 'seg-legend' }, Object.entries(SEGMENTS).map(([k, v]) => h('span', { class: 'seg-' + k }, icon(v.icon, 14), v.label))))))));
    void tid;
  };
  render();
  const unsub = store.subscribe(render);
  const offRun = onRunner(() => {});
  timer = setInterval(() => { if (document.visibilityState === 'visible') render(); }, 60000);
  return () => { unsub(); offRun(); clearInterval(timer); };
}

// ═════════════════════════ Editor de bloques ═════════════════════════
function blockEditor(tplId, blockId = null) {
  const s = clone(sched());
  const t = tplById(tplId, s);
  if (!t) return;
  const orig = blockId ? t.blocks.find((b) => b.id === blockId) : null;
  const b = orig ? clone(orig) : { id: 'b' + store.uid().slice(0, 8), start: (() => { const last = sortedBlocks(t).slice(-1)[0]; return last ? fmtMin(Math.ceil((blockEnd(last) + 15) / 15) * 15) : '07:00'; })(), subject: 'M1', title: '', folderId: null, segments: clone(PRESETS[0].segments) };

  const subs = h('div', { class: 'filter-chips' });
  const paintSubs = () => {
    subs.innerHTML = '';
    for (const x of SUBJECTS) subs.append(h('button', { type: 'button', class: `fchip subj c-${x.color}${b.subject === x.id ? ' on' : ''}`, onclick: () => { const auto = !b.title || SUBJECTS.some((y) => y.label === b.title); b.subject = x.id; if (auto) { b.title = x.label; title.value = x.label; } paintSubs(); paintSummary(); } }, icon(x.icon, 14), x.label));
  };
  const title = h('input', { class: 'input', value: b.title, placeholder: 'Ej.: M1 · Teoría', oninput: (e) => { b.title = e.target.value; } });
  const start = h('input', { class: 'input', type: 'time', value: b.start, step: 300, oninput: (e) => { b.start = e.target.value || b.start; paintSummary(); } });
  const folderSel = h('select', { class: 'input', onchange: (e) => { b.folderId = e.target.value || null; } }, h('option', { value: '' }, 'Todas mis tarjetas'),
    (() => { const out = []; const walk = (p, d) => { for (const f of store.childrenOf(p)) { out.push(h('option', { value: f.id, selected: f.id === b.folderId }, '\u2003'.repeat(d) + f.name)); walk(f.id, d + 1); } }; walk(null, 0); return out; })());
  const segBox = h('div', { class: 'seg-edit' });
  const summary = h('p', { class: 'seg-summary' });
  const paintSummary = () => {
    const end = blockEnd(b);
    const others = t.blocks.filter((x) => x.id !== b.id);
    const clash = others.find((x) => toMin(x.start) < end && toMin(b.start) < blockEnd(x));
    summary.innerHTML = '';
    summary.append(icon('clock', 16), ` ${b.start} → ${fmtMin(end)} · ${fmtDuration(blockMinutes(b))} (${fmtDuration(focusMinutes(b))} de estudio)`);
    if (clash) summary.append(h('span', { class: 'warn' }, ` · se cruza con «${clash.title}» (${clash.start}–${fmtMin(blockEnd(clash))})`));
  };
  const paintSegs = () => {
    segBox.innerHTML = '';
    b.segments.forEach((sg, i) => {
      const typeSel = h('select', { class: 'input sm', onchange: (e) => { sg.type = e.target.value; paintSegs(); } },
        Object.entries(SEGMENTS).map(([k, v]) => h('option', { value: k, selected: k === sg.type }, v.label)));
      const minIn = h('input', { class: 'input sm min', type: 'number', min: 1, max: 300, value: sg.min, oninput: (e) => { sg.min = Math.max(1, Math.min(300, +e.target.value || 1)); paintSummary(); bar(); } });
      segBox.append(h('div', { class: 'seg-row seg-' + sg.type },
        h('span', { class: 'seg-row-ic' }, icon(segOf(sg.type).icon, 16)),
        typeSel,
        h('div', { class: 'stepper' },
          h('button', { type: 'button', 'aria-label': 'Menos 5 minutos', onclick: () => { sg.min = Math.max(1, sg.min - 5); paintSegs(); } }, '−'),
          minIn,
          h('button', { type: 'button', 'aria-label': 'Más 5 minutos', onclick: () => { sg.min = Math.min(300, sg.min + 5); paintSegs(); } }, '+')),
        h('input', { class: 'input sm grow', placeholder: segOf(sg.type).label, value: sg.label || '', oninput: (e) => { sg.label = e.target.value; } }),
        h('div', { class: 'seg-row-actions' },
          h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': 'Subir', disabled: i === 0, onclick: () => { [b.segments[i - 1], b.segments[i]] = [b.segments[i], b.segments[i - 1]]; paintSegs(); } }, icon('arrowUp', 15)),
          h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': 'Bajar', disabled: i === b.segments.length - 1, onclick: () => { [b.segments[i + 1], b.segments[i]] = [b.segments[i], b.segments[i + 1]]; paintSegs(); } }, icon('arrowDown', 15)),
          h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': 'Quitar', disabled: b.segments.length === 1, onclick: () => { b.segments.splice(i, 1); paintSegs(); } }, icon('trash', 15)))));
    });
    bar();
    paintSummary();
  };
  const barEl = h('div', { class: 'mini-bar big' });
  const bar = () => { barEl.innerHTML = ''; b.segments.forEach((sg) => barEl.append(h('i', { class: 'seg-' + sg.type, style: { flex: sg.min }, title: `${segLabel(sg)} ${sg.min}′` }))); };
  const addBtns = h('div', { class: 'filter-chips' }, Object.entries(SEGMENTS).map(([k, v]) => h('button', { type: 'button', class: 'fchip seg-' + k, onclick: () => { b.segments.push({ type: k, min: k === 'break' ? 10 : 25, label: '' }); paintSegs(); } }, icon(v.icon, 14), '+ ' + v.label)));
  const presets = h('div', { class: 'filter-chips' }, PRESETS.map((p) => h('button', { type: 'button', class: 'fchip', onclick: () => { b.segments = clone(p.segments); paintSegs(); } }, p.name)));
  paintSubs(); paintSegs();

  const save = async () => {
    if (!b.title.trim()) b.title = subjectOf(b.subject).label;
    const idx = t.blocks.findIndex((x) => x.id === b.id);
    if (idx >= 0) t.blocks[idx] = b; else t.blocks.push(b);
    await store.saveSchedule(s);
    close();
    toast('Bloque guardado 🌿');
  };
  const del = async () => {
    if (!(await confirmDialog(`¿Quitar «${b.title || subjectOf(b.subject).label}» de «${t.name}»?`, { ok: 'Quitar', danger: true }))) return;
    t.blocks = t.blocks.filter((x) => x.id !== b.id);
    await store.saveSchedule(s);
    close();
    toast('Bloque quitado');
  };
  const close = modal(h('div', { class: 'stack block-editor' },
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Materia'), subs),
    h('div', { class: 'grid2' },
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Nombre del bloque'), title),
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Empieza a las'), start)),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Cómo se divide el tiempo'), barEl, segBox, summary),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Agregar'), addBtns),
    h('details', { class: 'presets' }, h('summary', {}, 'Usar una configuración lista'), presets),
    h('label', { class: 'field' }, h('span', { class: 'label' }, 'Tarjetas para los segmentos «Repaso de tarjetas»'), folderSel),
    h('div', { class: 'row gap end wrap' },
      orig ? btn('Quitar bloque', { cls: 'ghost', icon: 'trash', onClick: del }) : null,
      btn('Guardar', { cls: 'primary', icon: 'check', onClick: save }))),
  { title: `${orig ? 'Editar' : 'Nuevo'} bloque · ${t.name}`, wide: true });
}

// ═════════════════════════ Ajustes del horario ═════════════════════════
export function viewScheduleSettings(container) {
  let monthOffset = 0;
  const render = () => {
    const s = sched();
    const save = (mut) => { const ns = clone(s); mut(ns); return store.saveSchedule(ns); };
    const tplOptions = (sel) => [...s.templates.map((t) => h('option', { value: t.id, selected: t.id === sel }, t.name)), h('option', { value: '-', selected: sel === '-' }, 'Descanso')];

    const tplCards = s.templates.map((t) => {
      const blocks = sortedBlocks(t);
      const total = blocks.reduce((a, b) => a + focusMinutes(b), 0);
      const menuBtn = iconBtn('more', 'Opciones de la plantilla', (e) => menu(e.currentTarget, [
        { label: 'Duplicar', icon: 'copy', onClick: () => save((ns) => { const c = clone(t); c.id = 't' + store.uid().slice(0, 6); c.name = t.name + ' (copia)'; c.blocks.forEach((x) => { x.id = 'b' + store.uid().slice(0, 8); }); ns.templates.push(c); }) },
        { label: 'Cambiar color', icon: 'palette', onClick: () => { const cerrar = modal(ap.swatches(t.color, (c) => { save((ns) => { tplById(t.id, ns).color = c; }); setTimeout(() => cerrar(), 250); }), { title: t.name }); } },
        s.templates.length > 1 ? { label: 'Eliminar', icon: 'trash', danger: true, onClick: async () => { if (await confirmDialog(`¿Eliminar la plantilla «${t.name}»? Los días que la usaban quedarán como descanso.`, { ok: 'Eliminar', danger: true })) save((ns) => { ns.templates = ns.templates.filter((x) => x.id !== t.id); }); } } : null,
      ]));
      return h('section', { class: `panel tpl-card c-${t.color}` },
        h('div', { class: 'tpl-top' }, h('i', { class: 'dot big' }),
          h('input', { class: 'tpl-name', value: t.name, 'aria-label': 'Nombre de la plantilla', onchange: (e) => { const v = e.target.value.trim(); if (v) save((ns) => { tplById(t.id, ns).name = v; }); } }),
          h('span', { class: 'muted small' }, `${fmtDuration(total)} de estudio`), menuBtn),
        blocks.length ? h('div', { class: 'tpl-blocks' }, blocks.map((b) => {
          const sub = subjectOf(b.subject);
          return h('button', { type: 'button', class: 'tpl-block', onclick: () => blockEditor(t.id, b.id) },
            h('span', { class: 'tpl-time' }, `${b.start}–${fmtMin(blockEnd(b))}`),
            h('span', { class: `tpl-subj c-${sub.color}` }, icon(sub.icon, 14), b.title || sub.label),
            h('span', { class: 'mini-bar' }, b.segments.map((sg) => h('i', { class: 'seg-' + sg.type, style: { flex: sg.min }, title: `${segLabel(sg)} ${sg.min}′` }))),
            icon('edit', 16));
        })) : h('p', { class: 'muted' }, 'Sin bloques todavía.'),
        btn('Agregar bloque', { cls: 'ghost sm', icon: 'plus', onClick: () => blockEditor(t.id) }));
    });

    const weekRow = (key) => h('div', { class: 'week-row' }, h('span', { class: 'week-lbl' }, s.week.alternate ? `Semana ${key}` : 'Cada semana'),
      DOW_S.map((d, i) => h('label', { class: 'week-cell' }, h('span', {}, d),
        h('select', { class: 'input sm', onchange: (e) => save((ns) => { ns.week[key][i] = e.target.value; }) }, tplOptions(s.week[key][i])))));

    // calendario de días especiales
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + monthOffset);
    const first = new Date(base.getFullYear(), base.getMonth(), 1, 12);
    const daysIn = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < (first.getDay() + 6) % 7; i++) cells.push(h('span', { class: 'cal-cell empty' }));
    for (let d = 1; d <= daysIn; d++) {
      const k = keyOf(new Date(first.getFullYear(), first.getMonth(), d, 12));
      const tid = templateIdFor(k, s);
      const t = tid !== '-' ? tplById(tid, s) : null;
      const ov = s.overrides && Object.prototype.hasOwnProperty.call(s.overrides, k);
      cells.push(h('button', { type: 'button', class: `cal-cell${t ? ' c-' + t.color : ' rest'}${ov ? ' ov' : ''}${k === store.dayKey() ? ' today' : ''}`, title: `${longDate(k)} · ${t ? t.name : 'Descanso'}${ov ? ' (cambiado)' : ''}`, onclick: () => overrideDialog(k) }, d));
    }

    container.innerHTML = '';
    container.append(h('div', { class: 'page horario-settings' },
      h('nav', { class: 'crumbs' }, h('a', { href: '#/horario' }, 'Horario'), h('span', { class: 'sep' }, '/'), h('span', {}, 'Ajustar')),
      h('h1', {}, 'Ajustar horario'),
      h('p', { class: 'muted' }, 'Cada tipo de día tiene sus bloques. Cada bloque se divide en segmentos (teoría, descanso, ejercitación…) con su propio tiempo.'),
      h('h2', { class: 'sec-title' }, 'Tipos de día'),
      h('div', { class: 'tpl-grid' }, tplCards,
        h('button', { type: 'button', class: 'panel tpl-new', onclick: () => save((ns) => { ns.templates.push({ id: 't' + store.uid().slice(0, 6), name: 'Nuevo tipo de día', color: TPL_COLORS[ns.templates.length % TPL_COLORS.length], blocks: [] }); }) }, icon('plus', 22), 'Nuevo tipo de día')),
      h('h2', { class: 'sec-title' }, 'Semana tipo'),
      h('section', { class: 'panel' },
        weekRow('A'), s.week.alternate ? weekRow('B') : null,
        h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: s.week.alternate, onchange: (e) => save((ns) => { ns.week.alternate = e.target.checked; }) }), h('span', {}, 'Alternar semana A y semana B (turnos que cambian cada semana)')),
        s.week.alternate ? h('label', { class: 'field' }, h('span', { class: 'label' }, 'La semana A empieza el lunes'),
          h('input', { class: 'input sm', type: 'date', value: s.week.refMonday, onchange: (e) => save((ns) => { ns.week.refMonday = keyOf(mondayOf(parseDay(e.target.value))); }) })) : null),
      h('h2', { class: 'sec-title' }, 'Días especiales'),
      h('section', { class: 'panel' },
        h('p', { class: 'muted small', style: { marginTop: 0 } }, 'Toca un día para cambiar su tipo (turno, feriado, ensayo…). Los días con punto tienen un cambio.'),
        h('div', { class: 'hm-nav' },
          h('button', { class: 'icon-btn sm', 'aria-label': 'Mes anterior', onclick: () => { monthOffset--; render(); } }, icon('back', 16)),
          h('span', {}, `${MONTHS[first.getMonth()][0].toUpperCase() + MONTHS[first.getMonth()].slice(1)} ${first.getFullYear()}`),
          h('button', { class: 'icon-btn sm', 'aria-label': 'Mes siguiente', onclick: () => { monthOffset++; render(); } }, icon('chevron', 16))),
        h('div', { class: 'cal' }, DOW_S.map((d) => h('span', { class: 'cal-dow' }, d)), cells),
        h('div', { class: 'cal-legend' }, s.templates.map((t) => h('span', {}, h('i', { class: `dot c-${t.color}` }), t.name)), h('span', {}, h('i', { class: 'dot rest' }), 'Descanso'))),
      h('h2', { class: 'sec-title' }, 'Temporizador'),
      h('section', { class: 'panel stack' },
        h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: s.autoAdvance, onchange: (e) => save((ns) => { ns.autoAdvance = e.target.checked; }) }), h('span', {}, 'Pasar solo al siguiente segmento')),
        h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: s.pauseMusicOnBreak, onchange: (e) => save((ns) => { ns.pauseMusicOnBreak = e.target.checked; }) }), h('span', {}, 'Pausar la música en los descansos')),
        h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: s.keepAwake, onchange: (e) => save((ns) => { ns.keepAwake = e.target.checked; }) }), h('span', {}, 'Mantener la pantalla encendida durante un bloque')),
        h('div', { class: 'row gap wrap' },
          btn('Activar avisos', { cls: 'ghost', icon: 'info', onClick: enableNotifications, title: 'Aviso al cambiar de segmento si la app está en segundo plano' }),
          btn('Sonido ambiente', { cls: 'ghost', icon: 'headphones', onClick: () => openAmbientPicker({ play: true }) }),
          btn('Restaurar horario inicial', { cls: 'ghost', icon: 'refresh', onClick: async () => { if (await confirmDialog('¿Volver al horario inicial? Se pierden tus cambios en tipos de día y días especiales.', { ok: 'Restaurar', danger: true })) await store.saveSchedule(defaultSchedule()); } })))));
  };
  render();
  const unsub = store.subscribe(render);
  return () => unsub();
}

// ═════════════════════════ Pantalla del temporizador ═════════════════════════
export function viewRunner(root) {
  let rating = 0;
  let paintTimer = null;
  const R = 108; const C = 2 * Math.PI * R;
  const render = () => {
    clearInterval(paintTimer);
    root.innerHTML = '';
    if (!run) {
      root.append(h('div', { class: 'page runner' },
        h('header', { class: 'bar' }, iconBtn('back', 'Volver', () => go('#/horario')), h('h1', { class: 'bar-title' }, 'Temporizador')),
        h('div', { class: 'empty' }, icon('timer', 40), h('p', {}, 'No hay ningún bloque en curso.'),
          h('div', { class: 'row gap wrap center' }, btn('Bloque rápido', { cls: 'primary', icon: 'play', onClick: quickStart }), btn('Ver horario', { cls: 'ghost', icon: 'calendar', onClick: () => go('#/horario') })))));
      return;
    }
    if (run.finished) {
      const ses = state.sessions.get(run.sessionId);
      const note = h('textarea', { class: 'input', rows: 2, placeholder: '¿Algo que anotar? Ej.: me costó factorizar, repasar el sábado' });
      const leaves = h('div', { class: 'rating' }, [[1, '🌱', 'Me costó'], [2, '🌿', 'Bien'], [3, '🌳', 'Muy concentrada']].map(([v, e, l]) => h('button', {
        type: 'button', class: 'rate-opt' + (rating === v ? ' on' : ''), onclick: () => { rating = v; leaves.querySelectorAll('.rate-opt').forEach((x, i) => x.classList.toggle('on', i + 1 === v)); },
      }, h('span', { class: 'emo' }, e), h('small', {}, l))));
      const form = run.guide ? gui.resultForm(run.guide, { finished: run.completed }) : null;
      root.append(h('div', { class: 'page runner done' },
        h('div', { class: 'done-card' },
          ap.bannerFin('sprout'),
          h('h2', {}, run.completed ? 'Bloque terminado' : 'Bloque guardado'),
          h('p', {}, h('b', {}, run.title), ` · ${ses ? ses.focusMin : 0} min de estudio${run.mode !== 'free' && !run.completed ? ` de ${run.segments.filter((x) => segOf(x.type).focus).reduce((a, x) => a + (+x.min || 0), 0)}` : ''}`),
          form ? form.el : null,
          h('p', { class: 'muted' }, '¿Cómo estuvo tu concentración?'), leaves, note,
          h('div', { class: 'row gap center wrap' },
            btn('Guardar y volver', {
              cls: 'primary', icon: 'check', onClick: async () => {
                if (ses && (rating || note.value.trim())) await store.saveSession({ ...ses, id: ses.id, focus: rating || null, note: note.value.trim() });
                if (form) await form.save({ key: run.date, blockId: run.blockId });
                const back = run.guide ? '#/ruta' : '#/horario';
                const exam = run.guide?.type === 'correccion' || (run.guide?.type === 'ensayo' && run.guide.exam?.dentro) ? run.guide.exam : null;
                clearRun(); go(back);
                if (exam) gui.examDialog(exam);
              },
            }),
            form ? null : btn('Ir a mis tarjetas', { cls: 'ghost', icon: 'cards', onClick: () => { clearRun(); go('#/'); } })))));
      return;
    }
    const sub = subjectOf(run.subject);
    const ringBar = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ring.setAttribute('viewBox', '0 0 240 240'); ring.setAttribute('class', 'big-ring');
    ring.innerHTML = `<circle cx="120" cy="120" r="${R}" class="track"/>`;
    ringBar.setAttribute('cx', '120'); ringBar.setAttribute('cy', '120'); ringBar.setAttribute('r', String(R));
    ringBar.setAttribute('class', 'bar'); ringBar.setAttribute('stroke-dasharray', String(C)); ringBar.setAttribute('transform', 'rotate(-90 120 120)');
    ring.append(ringBar);
    const enAgua = ap.look().enReloj; const pondBox = h('div', { class: 'pond-reloj pond-frame' });
    const centerIc = h('span', { class: 'rc-ic' });
    const time = h('div', { class: 'rc-time' });
    const label = h('div', { class: 'rc-label' });
    const sublabel = h('div', { class: 'rc-sub' });
    const strip = h('div', { class: 'run-strip' });
    const nextLine = h('p', { class: 'run-next' });
    const blockLine = h('p', { class: 'run-block muted small' });
    const playBtn = h('button', { class: 'run-main', type: 'button', 'aria-label': 'Pausar o seguir', onclick: togglePause });
    const cardsBtn = h('div', { class: 'run-extra' });
    const steps = run.guide ? gui.runnerSteps(run) : null;
    const ambBtn = iconBtn('headphones', 'Sonido ambiente', () => openAmbientPicker({ play: !run.paused && segOf(curSeg().type).focus, onChange: paintAmb }), 'amb-btn');
    const paintAmb = () => ambBtn.classList.toggle('on', ambientSettings().kind !== 'off');
    paintAmb();
    const page = h('div', { class: `page runner seg-page${run.guide ? ' guided' : ''}` },
      h('header', { class: 'bar' },
        iconBtn('back', 'Volver (el bloque sigue corriendo)', () => go('#/horario')),
        h('div', { class: 'bar-title' }, h('span', { class: 'study-title' }, run.title), h('span', { class: 'study-mode' }, `${sub.label}${run.mode === 'free' ? ' · cronómetro libre' : run.mode === 'quick' ? (run.guide ? ' · Mi ruta' : ' · bloque rápido') : ''}`)),
        h('div', { class: 'bar-actions' }, ambBtn, iconBtn('stop', 'Terminar bloque', stopRun))),
      h('div', { class: 'run-center' },
        h('div', { class: 'ring-wrap' + (enAgua ? ' con-agua' : '') }, enAgua ? pondBox : null, ring, h('div', { class: 'ring-content' }, centerIc, time, label, sublabel))),
      steps ? steps.el : null, cardsBtn,
      h('div', { class: 'run-controls' },
        run.mode !== 'free' ? h('button', { class: 'run-small', type: 'button', onclick: addFive }, icon('plusFive', 20), h('span', {}, '+5 min')) : h('span', { class: 'run-small ghost-space' }),
        playBtn,
        run.mode !== 'free' ? h('button', { class: 'run-small', type: 'button', onclick: skip }, icon('skip', 20), h('span', {}, 'Saltar')) : h('button', { class: 'run-small', type: 'button', onclick: stopRun }, icon('stop', 20), h('span', {}, 'Terminar'))),
      run.mode !== 'free' ? strip : null, nextLine, blockLine);
    root.append(page);
    const est = enAgua ? ap.ponerEstanque(pondBox, 'reloj', { evitar: () => { const b = pondBox.getBoundingClientRect(); return { left: b.left + b.width * .22, top: b.top + b.height * .24, width: b.width * .56, height: b.height * .5 }; }, flores: 0 }) : null;
    let florAnt = -1;

    let lastIdx = -1;
    const paint = () => {
      if (!run || run.finished) { shown = modeOf(); render(); return; }
      const seg = curSeg();
      const info = segOf(seg.type);
      page.className = `page runner seg-page seg-${seg.type}${run.paused ? ' paused' : ''}${run.guide ? ' guided' : ''}`;
      const rem = remainingMs();
      const total = run.mode === 'free' ? 0 : segMs(run.idx);
      ringBar.setAttribute('stroke-dashoffset', String(run.mode === 'free' ? C * (1 - ((rem / 1000) % 60) / 60) : C * (1 - Math.max(0, Math.min(1, rem / total)))));
      time.textContent = fmtClock(rem);
      if (lastIdx !== run.idx) {
        lastIdx = run.idx;
        centerIc.innerHTML = ''; centerIc.append(icon(info.icon, 30));
        label.textContent = segLabel(seg);
        strip.innerHTML = '';
        run.segments.forEach((s2, i) => strip.append(h('div', { class: `rs seg-${s2.type}${i < run.idx ? ' past' : ''}${i === run.idx ? ' cur' : ''}`, style: { flex: Math.max(1, +s2.min || 1) }, title: `${segLabel(s2)} · ${s2.min} min` },
          icon(i < run.idx ? 'check' : segOf(s2.type).icon, 14), h('span', {}, `${s2.min}′`))));
        const nx = run.segments[run.idx + 1];
        nextLine.textContent = run.mode === 'free' ? 'Detén el cronómetro cuando termines.' : nx ? `Después: ${segLabel(nx)} · ${nx.min} min` : 'Es el último segmento del bloque';
        cardsBtn.innerHTML = '';
        if (seg.type === 'cards') {
          cardsBtn.append(btn('Abrir mis tarjetas', { cls: 'soft', icon: 'cards', onClick: () => go(`#/study/${run.folderId || 'all'}`), title: 'El temporizador sigue corriendo' }));
        } else if (seg.type === 'errors') cardsBtn.append(h('p', { class: 'muted small' }, 'Anota cada error: qué fallaste, por qué y cómo se hacía bien.'));
        else if (!info.focus) cardsBtn.append(h('p', { class: 'muted small' }, 'Levántate, toma agua y mira lejos de la pantalla. 🌿'));
      }
      if (steps) steps.paint(run.idx, elapsedCur());
      sublabel.textContent = run.paused ? 'En pausa' : run.mode === 'free' ? 'cronómetro' : `de ${fmtDuration((segMs(run.idx)) / 60000)}`;
      playBtn.innerHTML = ''; playBtn.append(icon(run.paused ? 'play' : 'pause', 30));
      if (est) { const av = run.mode === 'free' ? Math.min(1, rem / 3600000) : Math.min(1, (run.segments.slice(0, run.idx).reduce((a, _, i) => a + segMs(i), 0) + elapsedCur()) / Math.max(1, run.segments.reduce((a, _, i) => a + segMs(i), 0))); const fl = Math.round(av * 60) / 20; if (fl !== florAnt) { florAnt = fl; setTimeout(() => { if (pondBox.isConnected) est.ajustar({ flores: fl }); }, 90); } }
      if (run.mode !== 'free') {
        const doneMs = run.segments.slice(0, run.idx).reduce((a, _, i) => a + segMs(i), 0) + elapsedCur();
        const totalMs = run.segments.reduce((a, _, i) => a + segMs(i), 0);
        const endAt = new Date(Date.now() + (totalMs - doneMs));
        blockLine.textContent = `Bloque: ${Math.floor(doneMs / 60000)} de ${Math.round(totalMs / 60000)} min · termina cerca de las ${fmtMin(endAt.getHours() * 60 + endAt.getMinutes())}`;
      } else blockLine.textContent = '';
    };
    paint();
    clearInterval(paintTimer);
    paintTimer = setInterval(paint, 250);
  };
  render();
  const modeOf = () => (!run ? 'none' : run.finished ? 'done:' + run.id : 'run:' + run.id);
  let shown = modeOf();
  const off = onRunner(() => { const m = modeOf(); if (m !== shown) { shown = m; render(); } });
  const onKey = (e) => {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (document.querySelector('.overlay')) return;
    if (e.key === ' ' && isRunning()) { e.preventDefault(); togglePause(); }
  };
  document.addEventListener('keydown', onKey);
  return () => { off(); clearInterval(paintTimer); document.removeEventListener('keydown', onKey); };
}
