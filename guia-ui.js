// Mi ruta: pantallas (Hoy, Semana, Temario, Ensayos), guía de un bloque y registro de resultados.
import { h, icon, btn, iconBtn, modal, toast, menu, confirmDialog } from './ui.js';
import * as store from './store.js';
import { state } from './store.js';
import * as g from './guia.js';
import { TOPICS, topicById, topicsOf, GUIDE_SUBJECTS, KIND_LABEL } from './temario.js';
import { METHODS } from './metodos.js';
import { tabMes, NOMBRE } from './mes.js';
import * as pt from './puntajes.js';
import * as planner from './planner.js';
import { subjectOf, toMin, fmtMin, blockEnd, blockMinutes, fmtDuration, PRESETS } from './horario-base.js';

const DOW = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const DOW_S = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MON = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const go = (x) => { location.hash = x; };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const dNum = (k) => g.parseDay(k).getDate();
const dMon = (k) => MON[g.parseDay(k).getMonth()];
const longDay = (k) => `${cap(DOW[g.weekday(k)])} ${dNum(k)} de ${dMon(k)}`;
const shortDay = (k) => `${dNum(k)} ${dMon(k).slice(0, 3)}`;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const colorOf = (s) => (s ? subjectOf(s).color : 'lavender');
const pasoHash = (key, b) => `#/paso?d=${key}&b=${encodeURIComponent(b.id)}`;
const temaHash = (t, n) => `#/paso?t=${encodeURIComponent(t.id)}&n=${n}`;

// ───────── métodos ─────────
export function openMethod(id) {
  const m = METHODS[id];
  if (!m) return;
  modal(h('div', { class: 'stack method' },
    h('div', { class: 'row gap' }, h('span', { class: `f-ic c-${m.color}` }, icon(m.icon, 20)), h('p', { class: 'grow', style: { margin: 0 } }, m.what)),
    h('ol', { class: 'steps-mini' }, m.steps.map((x) => h('li', {}, x))),
    h('p', { class: 'note-tip' }, icon('sparkle', 16), h('span', {}, m.tip)),
    h('p', { class: 'note-warn' }, icon('info', 16), h('span', {}, h('b', {}, 'Evita: '), m.error.charAt(0).toLowerCase() + m.error.slice(1)))), { title: m.name });
}
function methodChain(ids) {
  return h('div', { class: 'chain' }, ids.map((id, i) => [i ? h('span', { class: 'chain-arrow', 'aria-hidden': 'true' }, icon('chevron', 14)) : null,
    h('button', { type: 'button', class: `mchip c-${METHODS[id].color}`, title: 'Ver cómo se hace', onclick: (e) => { e.stopPropagation(); openMethod(id); } }, icon(METHODS[id].icon, 14), METHODS[id].name)]));
}

// ───────── piezas ─────────
function questionCards(info) {
  if (!info.qs.length) return null;
  const { topic, ses } = info;
  const added = h('div', { class: 'row gap wrap' });
  const paintAdd = () => {
    added.innerHTML = '';
    if (g.cardsAdded(topic, ses.n)) added.append(h('span', { class: 'ok-line' }, icon('check', 16), ' Ya están en tus tarjetas'));
    else added.append(btn('Agregar a mis tarjetas', { cls: 'soft sm', icon: 'cards', onClick: async () => { const n = await g.addCards(topic, ses.n); toast(`${n} tarjetas agregadas 🌿`); paintAdd(); } }));
    added.append(btn('Crear una mía', { cls: 'ghost sm', icon: 'plus', onClick: async () => { const f = await g.ensureFolder(topic); go('#/new?folder=' + f); } }));
  };
  paintAdd();
  return h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h2', {}, '2 preguntas para partir')),
    h('p', { class: 'muted small', style: { marginTop: '-6px' } }, 'Respóndelas antes de estudiar, y otra vez al final sin mirar.'),
    h('div', { class: 'qs' }, info.qs.map((x) => {
      const ans = h('p', { class: 'q-a', hidden: true }, x.a);
      const b = h('button', { type: 'button', class: 'q-btn', 'aria-expanded': 'false', onclick: () => { ans.hidden = !ans.hidden; b.setAttribute('aria-expanded', String(!ans.hidden)); lbl.textContent = ans.hidden ? 'Ver respuesta' : 'Ocultar'; } });
      const lbl = h('span', { class: 'q-see' }, 'Ver respuesta');
      b.append(h('span', { class: 'grow' }, x.q), lbl);
      return h('div', { class: 'q' }, b, ans);
    })), added);
}

function stepList(steps, { timed = true, segments = [] } = {}) {
  const rest = segments.find((x, i) => x.type === 'break' && i < segments.length - 1);
  const cut = rest ? steps.findIndex((x, i) => i && steps[i - 1].g === 'study' && x.g !== 'study') : -1;
  return h('ol', { class: 'steps' }, steps.map((x, i) => [i === cut ? h('li', { class: 'step rest' }, h('span', { class: 'step-n' }, icon('coffee', 15)), h('p', {}, `Descanso de ${rest.min} min, lejos de la pantalla`)) : null, h('li', { class: 'step seg-' + ({ study: 'study', practice: 'practice', errors: 'errors', cards: 'cards', plan: 'plan' }[x.g] || 'study') },
    h('span', { class: 'step-n' }, i + 1),
    h('div', { class: 'grow' },
      h('div', { class: 'step-t' }, h('b', {}, x.t), timed && x.min ? h('span', { class: 'step-m' }, `${Math.max(1, Math.round(x.min))} min`) : null),
      h('p', {}, x.d),
      x.m ? h('button', { type: 'button', class: 'link-btn', onclick: () => openMethod(x.m) }, `Cómo se hace: ${METHODS[x.m].name.toLowerCase()}`) : null))]));
}

/** Tarjeta «Ahora toca» con tema y método. */
export function nowGuide({ info, target, current, sub, onStart }) {
  const color = info.item.s ? colorOf(info.item.s) : sub.color;
  return h('section', { class: `now-card guide c-${color}` },
    h('span', { class: `now-ic c-${color}` }, icon(info.item.s ? subjectOf(info.item.s).icon : sub.icon, 22)),
    h('div', { class: 'grow' },
      h('p', { class: 'now-eyebrow' }, `${current ? 'Ahora toca' : `A las ${target.start}`} · ${info.tag}`),
      h('b', { class: 'now-title' }, info.title),
      h('p', { class: 'muted small' }, `${info.line} · ${target.start}–${fmtMin(blockEnd(target))}`),
      methodChain(info.methods)),
    h('div', { class: 'row gap wrap' },
      btn(current ? 'Empezar' : 'Empezar ahora', { cls: current ? 'primary' : 'soft', icon: 'play', onClick: onStart }),
      btn('Ver pasos', { cls: 'ghost', icon: 'eye', onClick: () => go(pasoHash(store.dayKey(), target)) })));
}

/** Resumen dentro de la ficha de un bloque del horario. */
export function sheetGuide(key, b, close) {
  const info = g.describe(g.itemFor(key, b), key);
  if (!info) return null;
  return h('div', { class: `sheet-guide c-${colorOf(info.item.s)}` },
    h('p', { class: 'now-eyebrow' }, info.tag), h('b', {}, info.title), h('p', { class: 'muted small' }, info.line),
    btn('Ver los pasos', { cls: 'soft sm', icon: 'route', onClick: () => { close(); go(pasoHash(key, b)); } }));
}

/** Pasos en la pantalla del temporizador. */
export function runnerSteps(run) {
  const info = g.describe(run.guide, run.date);
  if (!info || !info.steps.length) return null;
  const steps = g.timedSteps(info.steps, run.segments);
  const now = h('div', { class: 'rstep-now' });
  const dots = h('div', { class: 'rstep-dots', 'aria-hidden': 'true' }, steps.map(() => h('i')));
  const el = h('section', { class: 'rstep' }, now, dots,
    h('div', { class: 'row gap center wrap' },
      info.qs.length ? btn('Las 2 preguntas', { cls: 'ghost sm', icon: 'info', onClick: () => modal(questionCards(info), { title: info.title }) }) : null,
      btn('Todos los pasos', { cls: 'ghost sm', icon: 'route', onClick: () => modal(stepList(steps), { title: info.title }) })));
  let last = null;
  const paint = (idx, elapsed) => {
    const i = g.currentStep(steps, run.segments, idx, elapsed);
    if (i === last) return;
    last = i;
    now.innerHTML = '';
    if (i < 0) {
      const nextG = run.segments.slice(idx + 1).find((s) => s.type !== 'break');
      const nx = nextG ? steps[g.currentStep(steps, run.segments, run.segments.indexOf(nextG), 0)] : null;
      now.append(h('p', { class: 'rstep-k' }, 'Descanso de verdad'), h('b', {}, 'Suelta el lápiz y el celular'), h('p', {}, nx ? `Al volver: ${nx.t.toLowerCase()}.` : 'Camina, toma agua y mira lejos.'));
    } else {
      const s = steps[i];
      now.append(h('p', { class: 'rstep-k' }, `Paso ${i + 1} de ${steps.length} · ${Math.max(1, Math.round(s.min || 0))} min`), h('b', {}, s.t), h('p', {}, s.d));
    }
    dots.querySelectorAll('i').forEach((d, j) => { d.className = j === i ? 'on' : i >= 0 && j < i ? 'past' : ''; });
  };
  return { el, paint };
}

/** Formulario de cierre: ¿lo terminaste?, buenas y causa. */
export function resultForm(item, { finished = true } = {}) {
  const r = { learned: finished, ok: null, of: 10, cause: null };
  const theory = item.type === 'teoria';
  const scored = ['teoria', 'practica', 'repaso', 'mini'].includes(item.type);
  const el = h('div', { class: 'rform' });
  const paint = () => {
    el.innerHTML = '';
    if (theory) {
      el.append(h('p', { class: 'label' }, '¿Terminaste esta parte?'),
        h('div', { class: 'rform-two' }, [[true, 'Sí, sigo con la próxima', 'check'], [false, 'A medias, la repito', 'refresh']].map(([v, l, ic]) => h('button', { type: 'button', class: 'choice' + (r.learned === v ? ' on' : ''), 'aria-pressed': String(r.learned === v), onclick: () => { r.learned = v; paint(); } }, h('span', { class: 'row gap' }, icon(ic, 16), h('b', {}, l))))));
    }
    if (scored) {
      el.append(h('p', { class: 'label' }, 'De tus últimas 10 preguntas, ¿cuántas buenas? ', h('span', { class: 'muted' }, '(opcional)')),
        h('div', { class: 'score' }, [...Array(11)].map((_, i) => h('button', { type: 'button', class: 'sc' + (r.ok === i ? ' on' : '') + (i >= 7 ? ' hi' : ''), 'aria-label': `${i} de 10`, onclick: () => { r.ok = r.ok === i ? null : i; if (r.ok == null || r.ok === 10) r.cause = null; paint(); } }, i))));
      if (r.ok != null && r.ok < 10) {
        el.append(h('p', { class: 'label' }, '¿Qué te hizo fallar más?'),
          h('div', { class: 'filter-chips' }, g.CAUSES.map(([id, l, d]) => h('button', { type: 'button', class: 'fchip' + (r.cause === id ? ' on' : ''), title: d, onclick: () => { r.cause = r.cause === id ? null : id; paint(); } }, l))));
        const c = g.CAUSES.find((x) => x[0] === r.cause);
        if (c) el.append(h('p', { class: 'note-tip' }, icon('sparkle', 16), h('span', {}, c[3])));
      }
      if (r.ok != null) el.append(h('p', { class: 'muted small' }, r.ok >= 7 ? 'Con 7 o más ya puedes avanzar.' : theory ? 'Bajo 7: cuando termines el tema te dejaré un bloque más de práctica.' : 'Bajo 7: conviene otra vuelta antes de avanzar. No pasa nada.'));
    }
  };
  paint();
  return { el, save: (ctx) => g.complete(item, { ...ctx, ...r }) };
}

function finishDialog(item, ctx, after) {
  const f = resultForm(item);
  const close = modal(h('div', { class: 'stack' }, f.el, btn('Guardar', { cls: 'primary wide', icon: 'check', onClick: async () => { await f.save(ctx); close(); toast('Guardado 🌿'); if (after) after(); } })), { title: '¿Cómo te fue?' });
}

// ───────── Guía de un bloque o de una sesión ─────────
export function viewPaso(root, params) {
  const render = () => {
    let item; let key = store.dayKey(); let block = null; let segments = PRESETS[0].segments;
    if (params.get('t')) {
      const t = topicById(params.get('t')); const n = +params.get('n') || 1;
      if (t && t.sessions[n - 1]) item = { type: 'teoria', s: t.s, topicId: t.id, n, done: !!g.sessionDone(t.id, n) };
      if (t?.s === 'LEC') segments = PRESETS.find((p) => p.id === 'lectora').segments;
    } else {
      key = params.get('d') || key;
      block = (planner.templateFor(key)?.blocks || []).find((b) => b.id === params.get('b')) || null;
      if (block) { item = g.itemFor(key, block); segments = g.segmentsFor(item, block.segments); }
    }
    root.innerHTML = '';
    const info = item ? g.describe(item, key) : null;
    if (!info) {
      root.append(h('div', { class: 'page' }, h('div', { class: 'empty' }, icon('route', 36), h('p', {}, 'Este bloque no tiene una guía.'), btn('Ir a Mi ruta', { cls: 'primary', onClick: () => go('#/ruta') }))));
      return;
    }
    const steps = g.timedSteps(info.steps, segments);
    const isToday = key === store.dayKey();
    const color = colorOf(item.s);
    const { topic, ses } = info;
    const done = item.done;
    root.append(h('div', { class: `page paso c-${color}` },
      h('nav', { class: 'crumbs' }, h('a', { href: '#/ruta' }, 'Mi ruta'), h('span', { class: 'sep' }, '/'), h('span', {}, block ? `${isToday ? 'Hoy' : longDay(key)}, ${block.start}` : topic ? topic.name : info.tag)),
      h('section', { class: 'paso-head' },
        h('span', { class: `f-ic big c-${color}` }, icon(item.s ? subjectOf(item.s).icon : 'cards', 30)),
        h('div', { class: 'grow' },
          h('p', { class: 'eyebrow' }, info.tag, topic && ses ? ` · parte ${ses.n} de ${topic.sessions.length}` : ''),
          h('h1', {}, info.title),
          h('p', { class: 'muted', style: { margin: '4px 0 0' } }, info.line))),
      topic?.aviso && item.type === 'teoria' && (ses.late || !topic.sessions.some((x) => x.late)) ? h('p', { class: 'note-warn' }, icon('info', 16), h('span', {}, topic.aviso)) : null,
      info.why ? h('p', { class: 'note-tip' }, icon('sparkle', 16), h('span', {}, info.why)) : null,
      done ? h('p', { class: 'ok-line big' }, icon('check', 18), ' Hecho', item.result?.ok != null ? ` · ${item.result.ok} de ${item.result.of} buenas` : '') : null,
      h('div', { class: 'paso-actions' },
        !done || !block ? btn(done ? 'Estudiarlo otra vez' : 'Empezar con reloj', { cls: 'primary big', icon: 'play', onClick: () => (block ? planner.startBlock(key, planner.templateFor(key), block) : planner.startGuide({ ...item, done: false }, segments)) }) : null,
        !done ? btn('Ya lo hice', { cls: 'ghost big', icon: 'check', onClick: () => (item.type === 'ensayo' || item.type === 'correccion' ? examDialog(item.exam, () => g.complete(item, { key, blockId: block?.id })) : finishDialog(item, { key, blockId: block?.id || null }, () => go('#/ruta'))) }) : null,
        done && block ? btn('Deshacer', { cls: 'ghost', icon: 'undo', onClick: async () => { await g.undo(item, key, block.id); toast('Listo, vuelve a estar pendiente'); } }) : null,
        done && !block ? btn('Marcar como pendiente', { cls: 'ghost', icon: 'undo', onClick: async () => { const p = g.progress(topic.id); const d = { ...(p.done || {}) }; delete d[ses.n]; await g.patchTopic(topic.id, { done: d }); toast('Vuelve a tu plan'); } }) : null,
        block && !done && key >= store.dayKey() && !['PAU', 'REP', 'ENS'].includes(block.subject) ? btn('Cambiar tema', { cls: 'ghost', icon: 'shuffle', onClick: () => pickDialog(key, block) }) : null),
      h('div', { class: 'paso-grid' },
        h('div', { class: 'stack' },
          h('section', { class: 'panel' },
            h('div', { class: 'panel-head' }, h('h2', {}, 'Paso a paso'), h('span', { class: 'muted small' }, fmtDuration(segments.reduce((a, x) => a + (+x.min || 0), 0)))),
            stepList(steps, { segments }))),
        h('div', { class: 'stack' },
          info.points.length ? h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Qué vas a aprender')),
            h('ul', { class: 'points' }, info.points.map((x) => h('li', {}, x)))) : null,
          questionCards(info),
          h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Tu combinación'), info.kind ? h('span', { class: 'muted small' }, KIND_LABEL[info.kind]) : null),
            methodChain(info.methods), h('p', { class: 'muted small', style: { margin: '10px 0 0' } }, 'Toca un método para ver cómo se hace.'))))));
  };
  render();
  const off = store.subscribe(render);
  return () => off();
}

function pickDialog(key, block) {
  const allowed = block.subject === 'CIE' ? ['BIO', 'FIS', 'QUI'] : [block.subject];
  const cur = state.topics.get(`pick-${key}-${block.id}`);
  const close = modal(h('div', { class: 'stack' },
    h('p', { class: 'muted', style: { margin: 0 } }, 'Solo cambia este bloque. El resto del plan se reacomoda.'),
    cur && !cur.deleted ? btn('Volver al tema sugerido', { cls: 'soft', icon: 'undo', onClick: async () => { await g.pickFor(key, block.id, null, null); close(); } }) : null,
    allowed.map((s) => h('div', { class: 'field' }, h('span', { class: 'label' }, subjectOf(s).label),
      h('div', { class: 'pick-list' }, topicsOf(s).filter((t) => !g.isHidden(t.id)).map((t) => {
        const nx = t.sessions.find((x) => !g.sessionDone(t.id, x.n)) || t.sessions[0];
        return h('button', { type: 'button', class: 'pick', onclick: async () => { await g.pickFor(key, block.id, t.id, nx.n); close(); toast('Tema cambiado'); } }, h('b', {}, t.name), h('small', {}, nx.title));
      }))))), { title: 'Cambiar tema' });
}

// ───────── Mi ruta ─────────
const TABS = [['hoy', 'Hoy'], ['semana', 'Semana'], ['mes', 'Mes'], ['temario', 'Temario'], ['ensayos', 'Ensayos']];

export function viewRuta(root, params) {
  let tab = params.get('v') || 'hoy';
  let monday = params.get('s') || g.mondayKey(store.dayKey());
  let day = params.get('d') || store.dayKey();
  const mesSt = { mes: params.get('m'), dia: null };
  const open = new Set(JSON.parse(localStorage.getItem('hojas.rutaOpen') || '["M1"]'));
  const render = () => {
    root.innerHTML = '';
    const body = tab === 'hoy' ? tabHoy(day, (k) => { day = k; render(); }) : tab === 'semana' ? tabSemana(monday, (m) => { monday = m; render(); }) : tab === 'mes' ? tabMes(mesSt, () => { const y = window.scrollY; render(); window.scrollTo(0, y); }) : tab === 'temario' ? tabTemario(open, render) : tabEnsayos();
    root.append(h('div', { class: 'page ruta' },
      h('div', { class: 'ruta-top' }, h('p', { class: 'eyebrow' }, 'Mi ruta'),
        h('div', { class: 'tabs', role: 'tablist' }, TABS.map(([id, l]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === id), class: tab === id ? 'on' : '', onclick: () => { tab = id; history.replaceState(null, '', `#/ruta?v=${id}`); render(); } }, l)))),
      body));
  };
  render();
  const off = store.subscribe(() => { const y = window.scrollY; render(); window.scrollTo(0, y); });
  const timer = setInterval(() => { if (tab === 'hoy' && document.visibilityState === 'visible' && !document.querySelector('.overlay')) render(); }, 60000);
  return () => { off(); clearInterval(timer); };
}

function tabHoy(day, setDay) {
  const today = store.dayKey();
  const tpl = planner.templateFor(day);
  const rows = g.dayItems(day).filter((x) => x.b.subject !== 'OTR');
  const act = rows.filter((x) => x.item);
  const doneN = act.filter((x) => x.item.done).length;
  const nm = nowMin();
  const focus = day === today ? act.find((x) => !x.item.done && blockEnd(x.b) > nm) : null;
  const nav = h('div', { class: 'row gap' }, iconBtn('back', 'Día anterior', () => setDay(g.addKey(day, -1))), day !== today ? btn('Hoy', { cls: 'ghost sm', onClick: () => setDay(today) }) : null, iconBtn('chevron', 'Día siguiente', () => setDay(g.addKey(day, 1))));
  const head = h('div', { class: 'ruta-h' },
    h('div', { class: 'grow' }, h('h1', {}, day === today ? `Hoy, ${longDay(day).toLowerCase()}` : longDay(day)),
      h('p', { class: 'muted', style: { margin: '4px 0 0' } }, tpl ? `${tpl.name} · ${doneN} de ${act.length} bloques hechos` : 'Día de descanso')), nav);
  if (!act.length) {
    let nx = null; for (let i = 1; i < 10 && !nx; i++) { const k = g.addKey(day, i); if (g.dayItems(k).some((x) => x.item)) nx = k; }
    return h('div', {}, head, h('div', { class: 'panel' }, h('div', { class: 'empty' }, icon('sun', 40), h('p', {}, h('b', {}, day < today ? 'Sin registros ese día' : 'Hoy se descansa')), h('p', { class: 'muted' }, day < today ? 'Lo que no se hizo ya está repartido en los días que vienen.' : 'Descansar es parte del plan. Si quieres adelantar, elige un tema en Temario.'), nx ? btn(`Ver ${longDay(nx).toLowerCase()}`, { cls: 'soft', icon: 'calendar', onClick: () => setDay(nx) }) : null)));
  }
  return h('div', {}, head,
    h('div', { class: 'progress-line', role: 'img', 'aria-label': `${doneN} de ${act.length}` }, act.map((x) => h('i', { class: x.item.done ? 'on' : '' }))),
    h('div', { class: 'day-list' }, rows.map(({ b, item }) => {
      if (!item) return h('div', { class: 'day-pause' }, h('span', { class: 'dt' }, b.start), icon('coffee', 15), h('span', {}, `${b.title || 'Pausa'} · ${fmtDuration(blockMinutes(b))}`));
      const info = g.describe(item, day);
      const isF = focus && focus.b.id === b.id;
      const color = colorOf(item.s);
      return h('article', { class: `day-card c-${color}${item.done ? ' done' : ''}${isF ? ' focus' : ''}` },
        h('button', { type: 'button', class: 'day-main', onclick: () => go(pasoHash(day, b)) },
          h('span', { class: 'dt' }, b.start, h('small', {}, fmtMin(blockEnd(b)))),
          h('span', { class: `f-ic c-${color}` }, icon(item.done ? 'check' : item.s ? subjectOf(item.s).icon : 'cards', 18)),
          h('span', { class: 'grow' },
            h('span', { class: 'day-tag' }, item.s ? `${subjectOf(item.s).label} · ` : '', info.tag, isF ? h('em', {}, toMin(b.start) <= nm ? 'ahora' : 'sigue') : null),
            h('b', {}, info.title),
            h('small', {}, item.done && item.result?.ok != null ? `${item.result.ok} de ${item.result.of} buenas` : info.topic && item.type === 'teoria' ? info.topic.name : info.line)),
          icon('chevron', 18)),
        isF ? h('div', { class: 'day-more' }, methodChain(info.methods),
          h('div', { class: 'row gap wrap' }, btn('Empezar', { cls: 'primary', icon: 'play', onClick: () => planner.startBlock(day, tpl, b) }), btn('Ver pasos', { cls: 'ghost', icon: 'eye', onClick: () => go(pasoHash(day, b)) }))) : null);
    })),
    h('p', { class: 'muted small ruta-foot' }, icon('leaf', 15), day === today ? ' Si hoy no alcanzas algo, no lo arrastras: el plan lo reparte solo en los días que vienen.' : ' El plan se ajusta según lo que vayas marcando.'));
}

function tabSemana(monday, setMonday) {
  const today = store.dayKey(); const cur = g.mondayKey(today);
  const w = g.weekPlan(monday);
  const end = g.addKey(monday, 6);
  const note = g.WEEK_NOTES[monday];
  const order = GUIDE_SUBJECTS.filter((s) => w.subjects.has(s));
  return h('div', {},
    h('div', { class: 'ruta-h' },
      h('div', { class: 'grow' }, h('h1', {}, monday === cur ? 'Esta semana' : monday === g.addKey(cur, 7) ? 'La próxima semana' : 'Semana'), h('p', { class: 'muted', style: { margin: '4px 0 0' } }, `Del ${dNum(monday)} de ${dMon(monday)} al ${dNum(end)} de ${dMon(end)}`)),
      h('div', { class: 'row gap' }, iconBtn('back', 'Semana anterior', () => setMonday(g.addKey(monday, -7))), monday !== cur ? btn('Actual', { cls: 'ghost sm', onClick: () => setMonday(cur) }) : null, iconBtn('chevron', 'Semana siguiente', () => setMonday(g.addKey(monday, 7))))),
    note ? h('p', { class: 'note-tip' }, icon('info', 16), h('span', {}, note)) : null,
    order.length ? h('div', { class: 'wk-cards' }, order.map((s) => {
      const list = w.subjects.get(s); const sub = subjectOf(s);
      const byTopic = new Map(); for (const e of list) { if (!byTopic.has(e.t.id)) byTopic.set(e.t.id, []); byTopic.get(e.t.id).push(e); }
      return h('section', { class: `panel wk-card c-${sub.color}` },
        h('div', { class: 'wk-card-h' }, h('span', { class: `f-ic c-${sub.color}` }, icon(sub.icon, 18)), h('h2', { class: 'grow' }, sub.label), h('span', { class: 'muted small' }, `${list.filter((e) => e.done).length}/${list.length}`)),
        [...byTopic.values()].map((es) => h('div', { class: 'wk-topic' }, h('p', {}, h('b', {}, es[0].t.name), h('small', {}, es[0].t.eje)),
          es.map((e) => h('button', { type: 'button', class: 'wk-ses' + (e.done ? ' done' : ''), onclick: () => go(temaHash(e.t, e.x.n)) }, h('span', { class: 'wk-d' }, e.done ? icon('check', 14) : DOW_S[g.weekday(e.key)]), h('span', { class: 'grow' }, e.x.title))))));
    })) : h('section', { class: 'panel' }, h('div', { class: 'empty' }, icon('mountain', 36), h('p', {}, monday < cur ? 'No hay temas registrados esa semana.' : 'Sin temas nuevos: semana de práctica, repaso y ensayos.'))),
    w.exams.length || w.reviews ? h('section', { class: 'panel wk-extra' },
      w.exams.map((e) => h('p', {}, h('span', { class: 'f-ic c-honey' }, icon('timer', 16)), h('span', { class: 'grow' }, h('b', {}, e.exam.title), h('small', {}, `${cap(DOW[g.weekday(e.key)])}${e.result ? ` · ${e.result.ok} de ${e.result.of} buenas` : ` · ${g.examGoal(e.exam).txt}`}`)))),
      w.reviews ? h('p', {}, h('span', { class: 'f-ic c-lavender' }, icon('pencil', 16)), h('span', { class: 'grow' }, h('b', {}, `${w.reviews} bloques de práctica y repaso`), h('small', {}, state.settings.guideFriday !== false ? 'El viernes se repasa lo visto. Los repasos a 3, 7 y 21 días salen solos.' : 'Los repasos a 3, 7 y 21 días salen solos.'))) : null) : null,
    h('label', { class: 'field check ruta-check' }, h('input', { type: 'checkbox', checked: state.settings.guideFriday !== false, onchange: (e) => store.saveSettings({ guideFriday: e.target.checked }) }), h('span', {}, 'Viernes de repaso (sin temas nuevos)')));
}

const STATUS = { todo: ['Por ver', ''], doing: ['En curso', 'doing'], done: ['Visto', 'done'], known: ['Ya lo sé', 'done'], hidden: ['Fuera del plan', 'hidden'] };

function tabTemario(open, rerender) {
  const fc = g.forecast();
  const all = TOPICS.filter((t) => !g.isHidden(t.id));
  const tot = all.reduce((a, t) => a + t.sessions.length, 0);
  const dn = all.reduce((a, t) => a + (g.isKnown(t.id) ? t.sessions.length : g.topicStatus(t).n), 0);
  const toggle = (s) => { if (open.has(s)) open.delete(s); else open.add(s); localStorage.setItem('hojas.rutaOpen', JSON.stringify([...open])); rerender(); };
  return h('div', {},
    h('div', { class: 'ruta-h' }, h('div', { class: 'grow' }, h('h1', {}, 'Temario'), h('p', { class: 'muted', style: { margin: '4px 0 0' } }, `${dn} de ${tot} sesiones. Las fechas son estimadas con tu horario y se mueven contigo.`))),
    GUIDE_SUBJECTS.map((s) => {
      const sub = subjectOf(s); const ts = topicsOf(s); const vis = ts.filter((t) => !g.isHidden(t.id));
      const n = vis.reduce((a, t) => a + (g.isKnown(t.id) ? t.sessions.length : g.topicStatus(t).n), 0); const m = vis.reduce((a, t) => a + t.sessions.length, 0) || 1;
      const isOpen = open.has(s);
      let eje = null;
      return h('section', { class: `panel tem c-${sub.color}` },
        h('button', { type: 'button', class: 'tem-h', 'aria-expanded': String(isOpen), onclick: () => toggle(s) },
          h('span', { class: `f-ic c-${sub.color}` }, icon(sub.icon, 20)),
          h('span', { class: 'grow' }, h('b', {}, s === 'LEC' ? 'Competencia Lectora' : s === 'M1' ? 'Matemática M1' : sub.label), h('small', {}, fc.end[s] ? `Terminas la teoría cerca del ${dNum(fc.end[s])} de ${dMon(fc.end[s])}` : n >= m ? 'Teoría completa 🌿 Ahora, práctica' : 'Sin bloques de esta materia en tu horario')),
          h('span', { class: 'tem-n' }, `${n}/${m}`), icon(isOpen ? 'chevronDown' : 'chevron', 18)),
        h('div', { class: 'tot-bar' }, h('i', { style: { width: Math.round((n / m) * 100) + '%' } })),
        isOpen ? h('div', { class: 'tem-list' }, ts.map((t) => {
          const st = g.topicStatus(t); const range = fc.topics.get(t.id);
          const header = t.eje !== eje ? h('p', { class: 'tem-eje' }, t.eje) : null; eje = t.eje;
          return [header, h('div', { class: 'tem-t ' + st.status },
            h('div', { class: 'tem-row' },
              h('span', { class: 'grow' }, h('b', {}, t.name), h('small', {},
                h('span', { class: 'dif', title: ['', 'Fácil', 'Media', 'Difícil'][t.dif], 'aria-label': 'Dificultad: ' + ['', 'fácil', 'media', 'difícil'][t.dif] }, [1, 2, 3].map((i) => h('i', { class: i <= t.dif ? 'on' : '' }))),
                st.status === 'hidden' || st.status === 'known' ? STATUS[st.status][0] : range ? (range.from === range.to ? shortDay(range.from) : `${shortDay(range.from)} – ${shortDay(range.to)}`) : STATUS[st.status][0],
                st.last ? ` · ${st.last.ok} de ${st.last.of} buenas` : '')),
              iconBtn('more', `Opciones de ${t.name}`, (e) => topicMenu(e.currentTarget, t), 'sm')),
            t.aviso && st.status !== 'hidden' ? h('p', { class: 'tem-aviso' }, t.aviso) : null,
            st.status === 'hidden' ? null : h('div', { class: 'tem-ses' }, t.sessions.map((x) => h('button', { type: 'button', class: 'wk-ses' + (g.sessionDone(t.id, x.n) || st.status === 'known' ? ' done' : ''), onclick: () => go(temaHash(t, x.n)) }, h('span', { class: 'wk-d' }, g.sessionDone(t.id, x.n) || st.status === 'known' ? icon('check', 14) : x.n), h('span', { class: 'grow' }, x.title)))))];
        })) : null);
    }));
}

function topicMenu(anchor, t) {
  const p = g.progress(t.id);
  menu(anchor, [
    !p.hidden ? { label: p.known ? 'Volver a estudiarlo' : 'Ya me lo sé', icon: p.known ? 'undo' : 'check', onClick: async () => {
      if (!p.known && !(await confirmDialog('Hazlo solo si hoy te salen 7 de 10 preguntas tipo PAES de este tema. Saldrá de tu plan y podrás volver cuando quieras.', { ok: 'Sí, me lo sé' }))) return;
      await g.patchTopic(t.id, { known: !p.known }); toast(p.known ? 'Vuelve a tu plan' : 'Listo. El plan se adelantó 🌿'); } } : null,
    { label: p.hidden ? 'Volver a mi plan' : 'Quitar de mi plan', icon: p.hidden ? 'undo' : 'x', onClick: async () => { await g.patchTopic(t.id, { hidden: !p.hidden, known: false }); toast(p.hidden ? 'Vuelve a tu plan' : 'Fuera del plan. Puedes traerlo de vuelta aquí mismo.'); } },
    Object.keys(p.done || {}).length ? { label: 'Empezar de cero', icon: 'refresh', onClick: async () => { if (await confirmDialog(`¿Borrar el avance de «${t.name}»? Tus tarjetas no se tocan.`, { ok: 'Borrar avance', danger: true })) await g.patchTopic(t.id, { done: {}, checks: [], rev: 0 }); } } : null,
  ]);
}

// ───────── Ensayos ─────────
export function examDialog(exam, after) {
  const prev = g.resultOf(exam); const num = (v, extra = {}) => h('input', { class: 'input', type: 'number', min: 0, max: 200, inputmode: 'numeric', value: v ?? '', ...extra });
  const of = num(prev?.of || g.examTotal(exam), { min: 1 }); const ok = num(prev?.ok); const pts = num(prev?.points, { min: 100, max: 1000, placeholder: 'Opcional' });
  const cs = {}; const es = {}; const err = h('p', { class: 'note-warn', hidden: true }); const calc = h('p', { class: 'ex-calc' });
  const grupo = (titulo, lista, mapa, val) => h('div', { class: 'field' }, h('span', { class: 'label' }, titulo), h('div', { class: 'grid4' }, lista.map(([id, l]) => { mapa[id] = num(val?.[id], { placeholder: '0' }); return h('label', { class: 'field' }, h('span', { class: 'label' }, l), mapa[id]); })));
  const ver = () => { const a = parseInt(ok.value, 10), b = parseInt(of.value, 10); calc.textContent = a >= 0 && b > 0 && a <= b ? (exam.mini ? `${Math.round((a / b) * 100)}% de buenas en lo que ya viste` : `Serían cerca de ${pt.puntaje(exam.s, a, b)} puntos`) : ''; };
  ok.addEventListener('input', ver); of.addEventListener('input', ver); ver();
  const leer = (m) => { const o = {}; for (const k of Object.keys(m)) { const v = parseInt(m[k].value, 10); if (v > 0) o[k] = v; } return o; };
  const close = modal(h('div', { class: 'stack' },
    h('p', { class: 'muted', style: { margin: 0 } }, exam.title, exam.s === 'M1' && !exam.mini ? '. Desde la Admisión 2028, M1 tiene 55 preguntas. Si tu ensayo trae 65, cambia el total.' : ''),
    h('div', { class: 'grid3' }, h('label', { class: 'field' }, h('span', { class: 'label' }, 'Buenas'), ok), h('label', { class: 'field' }, h('span', { class: 'label' }, 'De un total de'), of), exam.mini ? null : h('label', { class: 'field' }, h('span', { class: 'label' }, 'Puntaje que te dio'), pts)), calc,
    grupo('¿Cuántas malas fueron por…?', g.CAUSES, cs, prev?.causes), grupo('¿Y de qué parte?', g.AXES[pt.grupo(exam.s)].map((x) => [x, x]), es, prev?.ejes), err,
    btn('Guardar', { cls: 'primary wide', icon: 'check', onClick: async () => {
      const a = parseInt(ok.value, 10); const b = parseInt(of.value, 10);
      if (!(a >= 0) || !(b > 0) || a > b) { err.hidden = false; err.textContent = 'Revisa tus buenas: tienen que ser un número entre 0 y el total.'; return; }
      await g.saveExam(exam, { ok: a, of: b, points: parseInt(pts.value, 10) || null, causes: leer(cs), ejes: leer(es) });
      if (after) await after();
      close(); toast('Ensayo guardado 🌿'); go('#/ruta?v=ensayos');
    } }),
    prev ? btn('Borrar este resultado', { cls: 'ghost', icon: 'trash', onClick: async () => { await g.deleteExam(exam); close(); toast('Resultado borrado'); } }) : null), { title: 'Resultado del ensayo' });
}

/** Metas, punto de partida, frecuencia de ensayos y fecha de la prueba. */
function metasDialog() {
  const p = structuredClone(pt.paes()); const num = (o, k) => h('input', { class: 'input', type: 'number', min: 100, max: 1000, step: 10, inputmode: 'numeric', value: o[k], 'aria-label': k, oninput: (e) => { const v = parseInt(e.target.value, 10); if (v >= 100 && v <= 1000) o[k] = v; } });
  const cada = (k) => h('select', { class: 'input', 'aria-label': 'Frecuencia', onchange: (e) => { p.cad[k] = +e.target.value; } }, [[1, 'Cada semana'], [2, 'Cada 2 semanas'], [4, 'Cada 4 semanas'], [0, 'Sin ensayos']].map(([v, l]) => h('option', { value: v, selected: p.cad[k] === v }, l)));
  const libre = (o, k, t) => h('label', { class: 'field' }, h('span', { class: 'label' }, t), h('input', { class: 'input', type: 'number', min: 100, max: 1000, inputmode: 'numeric', value: o[k] ?? '', placeholder: k === 'rank' ? 'Aún no lo sé' : '', oninput: (e) => { const v = parseFloat(e.target.value); o[k] = v >= 100 && v <= 1000 ? v : k === 'rank' ? null : o[k]; } }));
  const fechaDe = (k, ok, t) => [h('label', { class: 'field' }, h('span', { class: 'label' }, t), h('input', { class: 'input', type: 'date', value: p[k], onchange: (e) => { if (/^\d{4}-\d\d-\d\d$/.test(e.target.value)) p[k] = e.target.value; } })), h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: p[ok], onchange: (e) => { p[ok] = e.target.checked; } }), h('span', {}, 'Ya la confirmé en demre.cl'))];
  const close = modal(h('div', { class: 'stack' },
    pt.PRUEBAS.map((s) => h('fieldset', { class: `mt-f c-${subjectOf(s).color}` }, h('legend', {}, icon(subjectOf(s).icon, 16), ' ', NOMBRE[s]), h('div', { class: 'grid3' }, h('label', { class: 'field' }, h('span', { class: 'label' }, 'Junio'), num(p.metas, s)), h('label', { class: 'field' }, h('span', { class: 'label' }, 'Final'), num(p.metasF, s)), h('label', { class: 'field' }, h('span', { class: 'label' }, 'Parto de'), num(p.inicio, s)), h('label', { class: 'field' }, h('span', { class: 'label' }, 'Ensayos'), cada(s))))),
    h('p', { class: 'muted small', style: { margin: 0 } }, '«Parto de» solo se usa hasta que anotes tu primer ensayo completo. Si tienes el puntaje de tu diagnóstico, ponlo ahí.'),
    h('fieldset', { class: 'mt-f' }, h('legend', {}, p.carrera.nombre), h('div', { class: 'grid3 tres' }, libre(p.carrera, 'nem', 'NEM'), libre(p.carrera, 'rank', 'Ranking'), libre(p.carrera, 'corte', 'Último ingreso'))),
    fechaDe('fecha', 'confirmada', 'Primer día de la PAES de Invierno'), fechaDe('fechaF', 'confirmadaF', 'Primer día de la PAES Regular'),
    btn('Guardar', { cls: 'primary wide', icon: 'check', onClick: async () => { await store.saveSettings({ paes: p }); close(); toast('Metas guardadas 🌿'); } })), { title: 'Mis metas' });
}

/** Curva de una prueba: lo que llevas y el camino a la meta. */
function curva(s) {
  const P = pt.paes(); const l = pt.generales(s); const hoy = store.dayKey(); const a = '2027-01-04'; const tot = Math.max(1, g.diffDays(a, P.fechaF));
  const X = (k) => +(34 + Math.max(0, Math.min(1, g.diffDays(a, k) / tot)) * 270).toFixed(1); const lo = Math.min(300, ...l.map((r) => r.pts), P.inicio[s]) - 20; const Y = (v) => +(112 - ((v - lo) / (1000 - lo)) * 100).toFixed(1);
  const d0 = l.length ? [l[l.length - 1].date, pt.nivel(s).pts] : [a, P.inicio[s]]; const camino = [d0, ...(d0[0] < P.fecha ? [[P.fecha, Math.max(P.metas[s], d0[1])]] : []), [P.fechaF, Math.max(P.metasF[s], d0[1])]].map(([k, v]) => `${X(k)},${Y(v)}`);
  const el = h('div', { class: 'cv', html: `<svg viewBox="0 0 320 132" role="img" aria-label="Avance en ${NOMBRE[s]}">${[400, 600, 800].filter((v) => v > lo).map((v) => `<line x1="34" x2="304" y1="${Y(v)}" y2="${Y(v)}" class="cv-g"/><text x="28" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}<line x1="${X(hoy)}" x2="${X(hoy)}" y1="8" y2="112" class="cv-h"/><polyline points="${camino.join(' ')}" class="cv-m" fill="none"/><polyline points="${l.map((r) => `${X(r.date)},${Y(r.pts)}`).join(' ')}" class="cv-l"/>${l.map((r) => `<circle cx="${X(r.date)}" cy="${Y(r.pts)}" r="4.500" class="cv-p"/>`).join('')}<circle cx="${X(P.fecha)}" cy="${Y(P.metas[s])}" r="4" class="cv-f"/><circle cx="304" cy="${Y(P.metasF[s])}" r="5.500" class="cv-f"/><text x="34" y="128">ene</text><text x="${X(P.fecha)}" y="128" text-anchor="middle">invierno</text><text x="304" y="128" text-anchor="end">regular</text></svg>` });
  return el;
}

/** Cuánto daría el ponderado de la carrera hoy, en junio y con las metas finales. */
function carreraCard() {
  const P = pt.paes(); const c = P.carrera; const n = Object.fromEntries(pt.PRUEBAS.map((s) => [s, pt.nivel(s)?.pts])); const falta = pt.PRUEBAS.filter((s) => !n[s]);
  const hoy = pt.ponderado(n); const fin = pt.ponderado(P.metasF); const X = (v) => Math.max(2, Math.min(100, ((v - 500) / 500) * 100)) + '%';
  return h('section', { class: 'panel cr' }, h('div', { class: 'panel-head' }, h('h2', {}, c.nombre), h('span', { class: 'muted small' }, `Último ingreso: ${c.corte}`)),
    h('div', { class: 'cr-n' }, [['Hoy', hoy ?? '?'], ['Con las metas de junio', pt.ponderado(P.metas)], ['Con tus metas finales', fin]].map(([t, v], i) => h('div', {}, h('small', {}, t), h('b', { class: i === 2 ? 'ok' : '' }, v)))),
    h('div', { class: 'cr-b', role: 'img', 'aria-label': `Ponderado con tus metas: ${fin}. Último ingreso: ${c.corte}` }, h('i', { style: { width: X(hoy ?? 500) } }), h('span', { class: 'cr-c', style: { left: X(c.corte) } }), h('span', { class: 'cr-f', style: { left: X(fin) } })),
    h('p', { class: 'muted small', style: { margin: '10px 0 0' } }, falta.length ? `Tu número de hoy aparece cuando anotes un ensayo completo de ${falta.map((s) => NOMBRE[s]).join(', ').replace(/, ([^,]*)$/, ' y $1')}. ` : '', `M1 pesa 35%, Ciencias 15% y Lectora 10%. Usa tu NEM de ${c.nem}${c.rank ? ` y ranking de ${c.rank}` : ' y, como aún no sabes tu ranking, el mismo valor'}. `, 'Junio es un paso: la meta completa es para la PAES Regular.'));
}

function tabEnsayos() {
  const today = store.dayKey(); const P = pt.paes(); const pr = pt.proxima(); const faltan = pt.diasParaPaes();
  const res = g.examResults(); const hay = (e) => !!g.resultOf(e);
  const todos = g.examsBetween(g.addKey(today, -10), g.addKey(today, 75)).filter((e) => !hay(e)); const atras = todos.filter((e) => e.date < today); const up = todos.filter((e) => e.date >= today);
  const causes = {}; for (const r of res.slice(-4)) for (const [k, v] of Object.entries(r.causes || {})) causes[k] = (causes[k] || 0) + v;
  const total = Object.values(causes).reduce((a, b) => a + b, 0); const top = Object.entries(causes).sort((a, b) => b[1] - a[1])[0];
  const fila = (e, b) => h('div', { class: 'ex-row' }, h('span', { class: `f-ic c-${subjectOf(e.s).color}` }, icon(subjectOf(e.s).icon, 16)), h('span', { class: 'grow' }, h('b', {}, e.title), h('small', {}, `${longDay(e.date)} · ${g.examMinutes(e)} min`), h('small', { class: 'ex-m' }, cap(g.examGoal(e).txt))), b);
  const debil = pt.PRUEBAS.map((s) => [s, Object.entries(g.weakAxes(s)).sort((a, b) => b[1] - a[1])]).filter(([, l]) => l.length);
  return h('div', {},
    h('div', { class: 'ruta-h' }, h('div', { class: 'grow' }, h('h1', {}, 'Ensayos y puntaje'), h('p', { class: 'muted', style: { margin: '4px 0 0' } }, faltan > 0 ? `Faltan ${faltan} días para la ${pr.nombre}${pr.ok ? '' : ' (fecha estimada, confírmala en demre.cl)'}.` : 'Corregir vale más que el ensayo.')),
      h('div', { class: 'row gap wrap' }, btn('Mis metas', { cls: 'soft', icon: 'star', onClick: metasDialog }), btn('Agregar otro', { cls: 'ghost', icon: 'plus', onClick: () => customExam() }))),
    carreraCard(),
    h('div', { class: 'pt-g' }, pt.PRUEBAS.map((s) => {
      const v = pt.nivel(s); const meta = pt.metaActual(s); const of = g.examTotal({ s }); const sub = subjectOf(s); const prox = up.find((e) => pt.grupo(e.s) === s && !e.mini);
      const mas = v ? Math.max(0, pt.buenasPara(s, meta, of) - pt.buenasPara(s, v.pts, of)) : 0;
      return h('section', { class: `panel pt c-${sub.color}` }, h('div', { class: 'pt-h' }, h('span', { class: `f-ic c-${sub.color}` }, icon(sub.icon, 18)), h('h2', { class: 'grow' }, NOMBRE[s])),
        h('div', { class: 'pt-n' }, h('div', {}, h('small', {}, v ? 'Hoy estarías cerca de' : 'Tu nivel hoy'), h('b', {}, v ? v.pts : '?'), h('small', {}, v ? `entre ${v.de} y ${v.a}` : 'sale con tu primer ensayo completo')), h('div', {}, h('small', {}, pr.id === 'inv' ? 'Meta para junio' : 'Tu meta final'), h('b', { class: 'pt-meta' }, meta), h('small', {}, `unas ${pt.buenasPara(s, meta, of)} de ${of} buenas`))),
        curva(s),
        h('p', { class: 'pt-t' }, pr.id === 'inv' ? `Meta final: ${P.metasF[s]}, unas ${pt.buenasPara(s, P.metasF[s], of)} de ${of}. ` : '', v ? (mas ? `Te faltan unas ${mas} buenas más para ${pr.id === 'inv' ? 'junio' : 'tu meta'}. ` : '¡Estás en tu meta! Ahora, mantenerla. ') : '', prox ? `Próximo completo: ${shortDay(prox.date)}, busca ${g.examGoal(prox).pts}.` : ''));
    })),
    atras.length ? h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Por anotar')), h('div', { class: 'ex-list' }, atras.map((e) => fila(e, btn('Anotar', { cls: 'soft sm', onClick: () => examDialog(e) }))))) : null,
    h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Los que vienen'), h('a', { class: 'link-btn', href: '#/ruta?v=mes' }, 'Ver el mes')),
      h('div', { class: 'ex-list' }, up.slice(0, 7).map((e) => fila(e, e.date === today ? btn('Anotar', { cls: 'soft sm', onClick: () => examDialog(e) }) : null))),
      h('p', { class: 'muted small', style: { margin: '10px 0 0' } }, 'Hasta mediados de marzo casi todos son mini ensayos de lo que ya viste. Desde fines de marzo son completos.')),
    debil.length ? h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Dónde se te van más puntos')), debil.map(([s, l]) => h('div', { class: `ex-g c-${subjectOf(s).color}` }, h('p', { class: 'tot-name' }, icon(subjectOf(s).icon, 15), NOMBRE[s]), h('div', { class: 'tot-list' }, l.map(([e, v]) => h('div', { class: `tot-row c-${subjectOf(s).color}` }, h('span', { class: 'tot-name' }, e), h('div', { class: 'tot-bar' }, h('i', { style: { width: Math.round(v * 100) + '%' } })), h('span', { class: 'tot-num' }, Math.round(v * 100) + '%'))))))) : null,
    top ? h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Por qué fallas'), h('span', { class: 'muted small' }, 'Últimos 4 ensayos')),
      h('div', { class: 'tot-list' }, g.CAUSES.filter(([id]) => causes[id]).map(([id, l]) => h('div', { class: 'tot-row c-clay' }, h('span', { class: 'tot-name' }, l), h('div', { class: 'tot-bar' }, h('i', { style: { width: Math.round((causes[id] / total) * 100) + '%' } })), h('span', { class: 'tot-num' }, causes[id])))),
      h('p', { class: 'note-tip' }, icon('sparkle', 16), h('span', {}, g.CAUSES.find((c) => c[0] === top[0])[3]))) : null,
    res.length ? h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Los que ya hiciste')), h('div', { class: 'ex-list' }, [...res].reverse().slice(0, 12).map((r) => h('button', { type: 'button', class: 'ex-row', onclick: () => examDialog(r.exam) }, h('span', { class: `f-ic c-${subjectOf(r.exam.s).color}` }, icon('check', 16)), h('span', { class: 'grow' }, h('b', {}, r.exam.title), h('small', {}, `${longDay(r.date)} · ${r.ok} de ${r.of} buenas`)), h('strong', {}, r.exam.mini ? Math.round((r.ok / r.of) * 100) + '%' : r.points || pt.puntaje(r.exam.s, r.ok, r.of)))))) : null,
    h('p', { class: 'muted small ruta-foot' }, 'El puntaje es aproximado: usa la tabla oficial del DEMRE de la PAES de Invierno 2026, y cada prueba tiene su propia tabla. Los mini ensayos no entran en el cálculo porque miden solo lo que ya viste.'));
}
function customExam() {
  const close = modal(h('div', { class: 'amb-list' }, [['M1', 'Ensayo M1'], ['CIE', 'Ensayo Ciencias'], ['LEC', 'Ensayo Lectora']].map(([s, t]) => h('button', { type: 'button', class: 'choice', onclick: () => { close(); examDialog({ date: store.dayKey(), s, title: t, goal: null, mini: false }); } }, h('b', {}, t), h('small', {}, 'Completo, hecho hoy')))), { title: '¿Qué ensayo hiciste?' });
}
