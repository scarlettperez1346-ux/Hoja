// Mi ruta · Mes: qué se estudia cada día, ensayos con su meta y resumen del mes.
import { h, icon, btn, iconBtn } from './ui.js';
import * as store from './store.js';
import * as g from './guia.js';
import { topicById, GUIDE_SUBJECTS } from './temario.js';
import { templateFor } from './planner.js';
import { subjectOf } from './horario-base.js';
import { paes, proxima, diasParaPaes, metaEn, nivel, PRUEBAS } from './puntajes.js';

const MON = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DOW = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const go = (x) => { location.hash = x; };
export const NOMBRE = { M1: 'Matemática M1', CIE: 'Ciencias', LEC: 'Lectora' };
const mesDe = (k) => k.slice(0, 7);
const otroMes = (m, n) => { const [y, x] = m.split('-').map(Number); const d = new Date(y, x - 1 + n, 1, 12); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const paesDias = () => [paes().fecha, paes().fechaF].flatMap((f) => [f, g.addKey(f, 1), g.addKey(f, 2)]);

/** Lo de un día: temas, ensayos y cuántas prácticas. */
function dia(k) {
  const today = store.dayKey(); const temas = []; const ens = []; let prac = 0; let hechos = 0; let total = 0;
  const res = g.examResults().filter((x) => x.date === k);
  if (k < today) res.forEach((r) => ens.push({ exam: r.exam, r }));
  for (const { item } of g.dayItems(k)) {
    if (!item) continue; total++; if (item.done) hechos++;
    if (item.type === 'teoria') temas.push({ t: topicById(item.topicId), n: item.n, done: item.done });
    else if (item.type === 'ensayo') { if (!ens.some((e) => e.exam.s === item.exam.s)) ens.push({ exam: item.exam, r: g.resultOf(item.exam) }); } else if (['practica', 'repaso', 'mini'].includes(item.type)) prac++;
  }
  return { k, temas, ens, prac, hechos, total, tpl: templateFor(k) };
}

export function tabMes(st, render) {
  const today = store.dayKey(); const mes = st.mes || mesDe(today); const [y, mm] = mes.split('-').map(Number);
  const n = new Date(y, mm, 0).getDate(); const keys = Array.from({ length: n }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`);
  const data = new Map(keys.map((k) => [k, dia(k)])); const sel = st.dia && mesDe(st.dia) === mes ? st.dia : keys.includes(today) ? today : null;
  const pd = paesDias(); const set = (m) => { st.mes = m; st.dia = null; render(); };
  const celda = (k) => {
    const d = data.get(k); const P = pd.includes(k); const subs = [...new Set(d.temas.map((x) => x.t.s))]; const fin = d.total && d.hechos === d.total;
    const turno = d.tpl?.id === 'turno';
    return h('button', { type: 'button', class: `ms-c${k === today ? ' hoy' : ''}${k === sel ? ' sel' : ''}${k < today ? ' pas' : ''}${d.tpl ? '' : ' libre'}${d.ens.length ? ' ens' : ''}${P ? ' paes' : ''}`, 'aria-pressed': String(k === sel), 'aria-label': `${cap(DOW[g.weekday(k)])} ${+k.slice(8)}. ${P ? 'PAES. ' : ''}${d.ens.map((e) => e.exam.title).join(', ')} ${d.temas.map((x) => x.t.name).join(', ')}`, onclick: () => { st.dia = k; render(); } },
      h('span', { class: 'ms-n' }, +k.slice(8), fin ? icon('check', 13) : turno ? h('i', { class: 'ms-turno', title: 'Día con turno' }) : null),
      P ? h('span', { class: 'ms-e' }, icon('star', 13), h('em', {}, 'PAES')) : d.ens.map((e) => h('span', { class: `ms-e c-${subjectOf(e.exam.s).color}` }, icon(e.r ? 'check' : 'timer', 13), h('em', {}, `${e.exam.mini ? 'Mini' : 'Ensayo'} ${subjectOf(e.exam.s).label}`))),
      h('span', { class: 'ms-chips' }, d.temas.slice(0, 3).map((x) => h('span', { class: `ms-t c-${subjectOf(x.t.s).color}${x.done ? ' ok' : ''}` }, x.t.name)), !d.temas.length && d.prac && !d.ens.length ? h('span', { class: 'ms-t c-lavender' }, 'Práctica y repaso') : null),
      h('span', { class: 'ms-dots', 'aria-hidden': 'true' }, subs.map((s) => h('i', { class: 'c-' + subjectOf(s).color })), !subs.length && d.prac ? h('i', { class: 'c-lavender' }) : null));
  };
  const todo = [...data.values()]; const ses = todo.flatMap((d) => d.temas); const ens = todo.flatMap((d) => d.ens.map((e) => ({ ...e, k: d.k })));
  const porM = GUIDE_SUBJECTS.map((s) => [s, [...new Map(todo.flatMap((d) => d.temas.filter((x) => x.t.s === s).map((x) => [x.t.id, x.t]))).values()]]).filter(([, l]) => l.length);
  const ult = keys[n - 1]; const faltan = diasParaPaes();
  const avisos = Object.entries(g.WEEK_NOTES).filter(([k]) => mesDe(k) === mes);
  return h('div', {},
    h('div', { class: 'ruta-h' }, h('div', { class: 'grow' }, h('h1', {}, `${cap(MON[mm - 1])} ${y}`),
      h('p', { class: 'muted', style: { margin: '4px 0 0' } }, `${ses.length ? `${ses.length} sesiones de tema nuevo` : 'Mes de práctica'} y ${ens.length} ${ens.length === 1 ? 'ensayo' : 'ensayos'}.${faltan > 0 ? ` Faltan ${faltan} días para la ${proxima().nombre}${proxima().ok ? '' : ' (fecha estimada)'}.` : ''}`)),
      h('div', { class: 'row gap' }, iconBtn('back', 'Mes anterior', () => set(otroMes(mes, -1))), mes !== mesDe(today) ? btn('Este mes', { cls: 'ghost sm', onClick: () => set(mesDe(today)) }) : null, iconBtn('chevron', 'Mes siguiente', () => set(otroMes(mes, 1))))),
    h('section', { class: 'panel ms' }, h('div', { class: 'ms-dow' }, ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => h('span', {}, d))),
      h('div', { class: 'ms-g' }, Array.from({ length: g.weekday(keys[0]) }, () => h('span', { class: 'ms-x' })), keys.map(celda)),
      h('div', { class: 'ms-ley' }, GUIDE_SUBJECTS.map((s) => h('span', { class: 'c-' + subjectOf(s).color }, h('i', {}), subjectOf(s).label)), h('span', { class: 'c-lavender' }, h('i', {}), 'Solo práctica'), h('span', {}, icon('timer', 14), 'Ensayo'), h('span', {}, h('i', { class: 'ms-turno' }), 'Turno'))),
    sel ? detalle(data.get(sel), pd) : null,
    avisos.map(([, t]) => h('p', { class: 'note-tip' }, icon('info', 16), h('span', {}, t))),
    h('div', { class: 'wk-cards' },
      h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Puntaje que buscamos'), h('a', { class: 'link-btn', href: '#/ruta?v=ensayos' }, 'Ver ensayos')),
        h('p', { class: 'muted small', style: { marginTop: '-6px' } }, `Para fines de ${MON[mm - 1]}, subiendo parejo hasta tu meta.`),
        PRUEBAS.map((s) => { const v = nivel(s); return h('div', { class: `ms-meta c-${subjectOf(s).color}` }, h('span', { class: `f-ic c-${subjectOf(s).color}` }, icon(subjectOf(s).icon, 18)), h('span', { class: 'grow' }, h('b', {}, NOMBRE[s]), h('small', {}, v ? `Hoy estás cerca de ${v.pts}` : 'Falta tu primer ensayo completo')), h('strong', {}, metaEn(s, ult))); })),
      ens.length ? h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Ensayos del mes')),
        h('div', { class: 'ex-list' }, ens.map((e) => h('button', { type: 'button', class: 'ex-row', onclick: () => { st.dia = e.k; render(); } }, h('span', { class: `f-ic c-${subjectOf(e.exam.s).color}` }, icon(e.r ? 'check' : subjectOf(e.exam.s).icon, 16)), h('span', { class: 'grow' }, h('b', {}, e.exam.title), h('small', {}, `${cap(DOW[g.weekday(e.k)])} ${+e.k.slice(8)} · ${e.r ? `${e.r.ok} de ${e.r.of} buenas` : g.examGoal(e.exam).txt}`)))))) : null),
    porM.length ? h('section', { class: 'panel', style: { marginTop: '14px' } }, h('div', { class: 'panel-head' }, h('h2', {}, `Temas de ${MON[mm - 1]}`)),
      h('div', { class: 'ms-temas' }, porM.map(([s, l]) => h('div', { class: 'c-' + subjectOf(s).color }, h('p', { class: 'tot-name' }, icon(subjectOf(s).icon, 15), subjectOf(s).label), h('ul', {}, l.map((t) => h('li', {}, t.name))))))) : null,
    h('p', { class: 'muted small ruta-foot' }, icon('leaf', 15), ' Las fechas son estimadas: si un día no alcanzas, el mes se reordena solo.'));
}

function detalle(d, pd) {
  const today = store.dayKey(); const fila = (color, ic, t, s, fn) => h('button', { type: 'button', class: 'ex-row', onclick: fn }, h('span', { class: `f-ic c-${color}` }, icon(ic, 16)), h('span', { class: 'grow' }, h('b', {}, t), s ? h('small', {}, s) : null), icon('chevron', 16));
  const ir = () => go(`#/ruta?v=hoy&d=${d.k}`); const P = pd.includes(d.k);
  return h('section', { class: 'panel ms-det' }, h('div', { class: 'panel-head' }, h('h2', {}, `${d.k === today ? 'Hoy, ' : ''}${d.k === today ? DOW[g.weekday(d.k)] : cap(DOW[g.weekday(d.k)])} ${+d.k.slice(8)}`), h('span', { class: 'muted small' }, d.tpl ? d.tpl.name : 'Descanso')),
    P ? h('p', { class: 'note-tip' }, icon('star', 16), h('span', {}, proxima(d.k).ok ? 'Es la PAES. Confía en lo que hiciste.' : 'Por aquí debería caer la PAES. Confirma la fecha en demre.cl.')) : null,
    h('div', { class: 'ex-list' }, d.ens.map((e) => fila(subjectOf(e.exam.s).color, 'timer', e.exam.title, e.r ? `${e.r.ok} de ${e.r.of} buenas` : `${g.examMinutes(e.exam)} min · ${g.examGoal(e.exam).txt}`, ir)),
      d.temas.map((x) => fila(subjectOf(x.t.s).color, x.done ? 'check' : subjectOf(x.t.s).icon, x.t.name, `${subjectOf(x.t.s).label} · ${x.t.sessions[x.n - 1].title}`, () => go(`#/paso?t=${encodeURIComponent(x.t.id)}&n=${x.n}`)))),
    d.prac ? h('p', { class: 'muted small', style: { margin: '10px 0 0' } }, `Y ${d.prac} ${d.prac === 1 ? 'bloque' : 'bloques'} de práctica o repaso.`) : null,
    !d.ens.length && !d.temas.length && !d.prac ? h('p', { class: 'muted', style: { margin: 0 } }, d.k < today ? 'Sin registros ese día.' : d.tpl ? 'Repaso suave y tarjetas.' : 'Día de descanso.') : d.k >= today ? h('div', { style: { marginTop: '12px' } }, btn('Ver el día completo', { cls: 'soft sm', icon: 'calendar', onClick: ir })) : null);
}
