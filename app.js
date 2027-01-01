// Hojas — punto de entrada: rutas, inicio, carpetas, ajustes y temas.
import { h, icon, btn, iconBtn, modal, toast, confirmDialog, menu, fmtDate } from './ui.js';
import * as store from './store.js';
import { state } from './store.js';
import * as audio from './audio.js';
import * as pomo from './pomodoro.js';
import * as mz from './mazo.js';
import * as sync from './sync.js';
import { heatmapCard } from './heatmap.js';
import { openSearch } from './search.js';
import { openEditor } from './editor.js';
import { startStudy } from './study.js';
import { plainText } from './render.js';
import { APP_VERSION } from './version.js';
import * as ruta from './guia-ui.js';
import * as planner from './planner.js';
import * as ap from './apariencia.js';
import { verPersonalizar } from './personalizar.js';
import { verTablero, miniTablero } from './tablero.js';

const app = document.getElementById('app');
const TYPE_LABEL = { basic: 'Básica', reversed: 'Invertida', cloze: 'Texto oculto', image: 'Imagen oculta' };

// ───────── rutas ─────────
let cleanup = null;
function route() {
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } }
  cleanup = null;
  document.querySelectorAll('.popmenu').forEach((m) => m.remove());
  const hash = location.hash.slice(1) || '/';
  const [path, query] = hash.split('?');
  const params = new URLSearchParams(query || '');
  const parts = path.split('/').filter(Boolean);
  document.body.dataset.view = parts[0] || 'home';
  if (parts[0] === 'folder' && parts[1]) cleanup = viewFolder(parts[1]);
  else if (parts[0] === 'study') {
    const filter = params.get('tag') || params.get('starred') ? { tag: params.get('tag') || null, starred: params.get('starred') === '1' } : null;
    cleanup = startStudy(app, parts[1] && parts[1] !== 'all' ? parts[1] : null, params.get('mode') || 'fsrs', filter);
  }
  else if (parts[0] === 'horario') cleanup = withTopBar((main) => (parts[1] === 'ajustes' ? planner.viewScheduleSettings(main) : planner.viewHorario(main, params)));
  else if (parts[0] === 'personalizar') cleanup = withTopBar((main) => verPersonalizar(main, params));
  else if (parts[0] === 'tablero') cleanup = withTopBar((main) => verTablero(main));
  else if (parts[0] === 'ruta') cleanup = withTopBar((main) => ruta.viewRuta(main, params));
  else if (parts[0] === 'paso') cleanup = withTopBar((main) => ruta.viewPaso(main, params));
  else if (parts[0] === 'bloque') cleanup = planner.viewRunner(app);
  else if (parts[0] === 'edit' && parts[1]) cleanup = openEditor(app, { noteId: parts[1] });
  else if (parts[0] === 'new') cleanup = openEditor(app, { folderId: params.get('folder') });
  else cleanup = viewHome();
  window.scrollTo(0, 0);
}

const go = (hash) => { location.hash = hash; };
const searchOpts = { onOpenNote: (id) => go('#/edit/' + id), onOpenFolder: (id) => go('#/folder/' + id) };

/** Monta una vista con la barra superior fija; la vista recibe un contenedor propio. */
function withTopBar(viewFn) {
  const tb = topBar();
  const main = h('main');
  app.innerHTML = '';
  app.append(tb.el, main);
  const inner = viewFn(main);
  return () => { tb.destroy(); if (inner) inner(); };
}

// ───────── barra superior ─────────
function syncChip() {
  const s = state.sync;
  if (!sync.driveConfigured() || !state.drive.connected) return null;
  const label = s.status === 'syncing' ? 'Sincronizando…' : s.status === 'ok' ? 'Al día' : s.status === 'error' ? 'Reintentar' : 'Sincronizar';
  const ic = s.status === 'ok' ? 'cloudOk' : s.status === 'syncing' ? 'refresh' : 'cloud';
  return h('button', {
    class: 'sync-chip ' + s.status, type: 'button', title: s.message || 'Sincronizar con Google Drive',
    onclick: () => sync.syncNow({ interactive: true }).then(() => toast('Sincronizado con Google Drive ☁️')).catch((e) => { if (e.message !== 'needs-auth') toast(e.message); }),
  }, icon(ic, 16, s.status === 'syncing' ? 'spin' : ''), h('span', {}, label));
}

function topBar() {
  const pomoSlot = h('div', { class: 'top-pomo' });
  let pw = null;
  if (pomo.isRunning()) { pw = pomo.widget({ compact: true }); pomoSlot.append(pw.el); }
  const pill = planner.runnerPill();
  const bar = h('header', { class: 'topbar' },
    h('a', { class: 'brand', href: '#/' }, h('span', { class: 'brand-mark' }, icon(ap.look().marca, 22)), h('span', { class: 'brand-name' }, 'Hojas')),
    h('button', { class: 'search-trigger', type: 'button', onclick: () => openSearch(searchOpts) },
      icon('search', 18), h('span', {}, 'Buscar'), h('kbd', {}, navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl K')),
    h('div', { class: 'top-actions' },
      pill.el, pomoSlot, syncChip(),
      iconBtn('route', 'Mi ruta: qué estudiar', () => go('#/ruta'), /^#\/(ruta|paso)/.test(location.hash) ? 'on' : ''),
      iconBtn('calendar', 'Horario', () => go('#/horario'), location.hash.startsWith('#/horario') ? 'on' : ''),
      iconBtn('timer', 'Pomodoro', () => pomo.openSettings()),
      iconBtn('ph-push-pin', 'Mi tablero', () => go('#/tablero'), location.hash.startsWith('#/tablero') ? 'on hide-sm' : 'hide-sm'),
      iconBtn('brush', 'Personalizar', () => go('#/personalizar'), location.hash.startsWith('#/personalizar') ? 'on hide-sm' : 'hide-sm'),
      iconBtn('settings', 'Ajustes y respaldo', openSettings)));
  return { el: bar, destroy: () => { if (pw) pw.destroy(); pill.destroy(); } };
}

// ───────── menú de estudio con filtros ─────────
function studyHash(folderId, mode, filter) {
  const q = new URLSearchParams();
  if (mode === 'free') q.set('mode', 'free');
  if (filter?.tag) q.set('tag', filter.tag);
  if (filter?.starred) q.set('starred', '1');
  const qs = q.toString();
  return `#/study/${folderId || 'all'}${qs ? '?' + qs : ''}`;
}

function openStudyMenu({ folderId = null, tag = null, starred = false } = {}) {
  let filter = tag ? { tag } : starred ? { starred: true } : null;
  let mode = filter ? 'free' : 'fsrs';
  const scope = folderId ? state.folders.get(folderId)?.name : 'Todas las carpetas';
  const chips = h('div', { class: 'filter-chips' });
  const modes = h('div', { class: 'mode-pick' });
  const go2 = btn('Empezar', { cls: 'primary wide big', icon: 'play' });
  const paint = () => {
    chips.innerHTML = '';
    const opts = [{ label: 'Todas', f: null }, { label: '★ Críticas', f: { starred: true }, n: store.starredCount(folderId), star: true },
      ...store.allTags(folderId).map(([t, n]) => ({ label: ap.etiqueta(t), f: { tag: t }, n }))];
    for (const o of opts) {
      const on = JSON.stringify(o.f) === JSON.stringify(filter);
      chips.append(h('button', { type: 'button', class: 'fchip' + (on ? ' on' : '') + (o.star ? ' star' : ''), onclick: () => { filter = o.f; paint(); } },
        o.label, o.n != null ? h('small', {}, o.n) : null));
    }
    const c = store.filteredCounts(folderId, filter);
    modes.innerHTML = '';
    for (const [m, title, desc, n] of [
      ['fsrs', 'Pendientes de hoy', 'Repetición espaciada: lo que toca hoy y nuevas del día.', c.due + c.newToday],
      ['free', 'Repaso libre', 'Todas, en orden aleatorio. No cambia tus fechas.', c.total]]) {
      modes.append(h('button', { type: 'button', class: 'choice' + (mode === m ? ' on' : ''), onclick: () => { mode = m; paint(); } },
        h('span', { class: 'row gap' }, h('b', { class: 'grow' }, title), h('span', { class: 'pill due' }, n)), h('small', {}, desc)));
    }
    const n = mode === 'free' ? c.total : c.due + c.newToday;
    go2.disabled = !n;
    go2.querySelector('span:last-child').textContent = n ? `Empezar (${n})` : 'Nada que estudiar con este filtro';
  };
  go2.addEventListener('click', () => { close(); go(studyHash(folderId, mode, filter)); });
  paint();
  const close = modal(h('div', { class: 'stack' },
    h('p', { class: 'muted small', style: { margin: 0 } }, scope),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Filtrar por'), chips),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Modo'), modes),
    go2), { title: 'Estudiar' });
}

/** Fila de accesos rápidos: críticas y etiquetas. */
function quickRow(folderId = null) {
  const starN = store.starredCount(folderId);
  const tags = store.allTags(folderId).slice(0, 10);
  if (!starN && !tags.length) return null;
  return h('div', { class: 'quick-row' },
    h('span', { class: 'quick-label' }, icon('filter', 16), 'Estudio rápido'),
    starN ? h('button', { type: 'button', class: 'fchip star', onclick: () => openStudyMenu({ folderId, starred: true }) }, '★ Críticas', h('small', {}, starN)) : null,
    tags.map(([t, n]) => h('button', { type: 'button', class: 'fchip', onclick: () => openStudyMenu({ folderId, tag: t }) }, ap.etiqueta(t), h('small', {}, n))));
}

/** Encabezado del inicio: el estanque, o la versión simple si está apagado. */
function hero({ c, dueTotal, greet }) {
  const l = ap.look();
  const n = store.liveCards().length;
  const texto = h('div', { class: 'hero-txt' },
    h('p', { class: 'eyebrow' }, greet + (l.nombre ? `, ${l.nombre}` : '')),
    h('h1', {}, dueTotal ? `Hoy te esperan ${dueTotal} ${dueTotal === 1 ? 'tarjeta' : 'tarjetas'}` : n ? 'Todo al día. Respira.' : 'Tu jardín de tarjetas'),
    h('p', { class: 'hero-sub' }, dueTotal
      ? `${c.review} repasos · ${c.learn} aprendiendo · ${c.newToday} nuevas`
      : n ? 'No hay repasos pendientes. Puedes crear tarjetas o hacer un repaso libre.' : 'Crea una carpeta y tu primera tarjeta para empezar.'),
    l.frases ? h('p', { class: 'hero-frase' }, ap.fraseDelDia()) : null);
  const acciones = h('div', { class: 'hero-actions' },
    dueTotal ? btn('Estudiar ahora', { cls: 'primary big', icon: 'play', onClick: () => go('#/study/all') }) : null,
    n ? btn('Estudiar…', { cls: 'ghost big', icon: 'filter', onClick: () => openStudyMenu(), title: 'Elegir etiqueta, críticas o repaso libre' }) : null,
    btn('Nueva tarjeta', { cls: dueTotal ? 'ghost big' : 'primary big', icon: 'plus', onClick: () => go('#/new') }));
  if (!l.estanque) return h('section', { class: 'hero' }, texto, acciones);
  const a = ap.avanceHoy(); const f = Math.floor(a.flores + 1e-6);
  const caja = h('section', { class: 'hero-pond pond-frame' },
    h('div', { class: 'pond-top' },
      h('button', { type: 'button', class: 'pond-chip', title: 'Cómo se abren las flores', onclick: () => toast(f >= 5 ? 'Tu estanque está en flor por hoy. Puedes descansar tranquila.' : `Cada 10 tarjetas o 30 minutos de bloque abre una flor. Hoy llevas ${a.tarjetas} tarjetas y ${a.min} min.`, { ms: 5200 }) }, icon('loto', 16), f >= 5 ? 'Estanque en flor' : `${f} de 5 flores hoy`),
      iconBtn('brush', 'Personalizar', () => go('#/personalizar'), 'pond-btn')),
    h('div', { class: 'hero-in' }, texto, acciones));
  ap.ponerEstanque(caja, 'inicio', { evitar: () => document.querySelector('.hero-in')?.getBoundingClientRect() });
  return caja;
}

/** Aviso cuando llega un koi nuevo (o la primera vez que se abre el estanque). */
function avisoKoi() {
  if (!ap.look().estanque) return null;
  const visto = localStorage.getItem('hojas.koiVistos') !== null;
  const nuevos = ap.koiNuevos();
  if (visto && !nuevos.length) return null;
  const cerrar = () => { ap.marcarKoiVistos(); store.notify(); };
  const nombres = nuevos.map((k) => ap.nombreKoi(k.id));
  const lista = nombres.length > 1 ? nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1] : nombres[0];
  return h('section', { class: 'now-card koi-aviso' }, h('span', { class: 'now-ic' }, icon('koi', 26)),
    h('div', { class: 'grow' },
      h('p', { class: 'now-title' }, !visto ? 'Tu estanque ya tiene agua' : nombres.length > 1 ? `Llegaron ${lista}` : `Llegó ${lista}`),
      h('p', { class: 'muted small' }, !visto ? `${nombres.length ? `Por los días que ya estudiaste, te acompañan ${lista}. ` : ''}Toca el agua para darles de comer. Cada día que estudias acerca un koi nuevo.` : `${nuevos[0].desc} Ya puedes ponerle otro nombre.`)),
    h('div', { class: 'row gap wrap' }, btn(visto ? 'Conocer' : 'Personalizar', { cls: 'primary', icon: 'brush', onClick: () => { ap.marcarKoiVistos(); go('#/personalizar?p=' + (visto ? 'koi' : 'tema')); } }), iconBtn('x', 'Cerrar', cerrar)));
}

// ───────── inicio ─────────
function viewHome() {
  let tb = null;
  const render = () => {
    if (tb) tb.destroy();
    tb = topBar();
    const c = store.counts(null);
    const dueTotal = c.review + c.learn + c.newToday;
    const roots = store.childrenOf(null);
    const lastExport = +localStorage.getItem('hojas.lastExport') || 0;
    const backupNudge = !state.drive.connected && store.liveNotes().length >= 30 && Date.now() - lastExport > 14 * 864e5;
    const greet = (() => { const hr = new Date().getHours(); return hr < 12 ? 'Buenos días' : hr < 20 ? 'Buenas tardes' : 'Buenas noches'; })();
    app.innerHTML = '';
    app.append(tb.el, h('main', { class: 'page home' },
      hero({ c, dueTotal, greet }),
      avisoKoi(),
      quickRow(null),
      planner.nowCard(),
      miniTablero(),
      backupNudge ? h('div', { class: 'nudge' }, icon('info', 18), h('span', {}, 'Hace tiempo no respaldas. Conecta Google Drive o descarga un respaldo en Ajustes.'), btn('Abrir ajustes', { cls: 'ghost sm', onClick: openSettings })) : null,
      h('div', { class: 'home-grid' },
        h('section', { class: 'panel folders' },
          h('div', { class: 'panel-head' }, h('h2', {}, 'Carpetas'),
            btn('Nueva carpeta', { cls: 'ghost sm', icon: 'folderPlus', onClick: () => folderDialog({ parentId: null }) })),
          roots.length ? h('div', { class: 'tree' }, roots.map((f) => treeRow(f, 0)))
            : h('div', { class: 'empty' }, icon('sprout', 36), h('p', {}, 'Aún no tienes carpetas.'),
              btn('Crear mi primera carpeta', { cls: 'primary', icon: 'folderPlus', onClick: () => folderDialog({ parentId: null }) }))),
        heatmapCard())));
  };
  render();
  const unsub = store.subscribe(render);
  return () => { unsub(); if (tb) tb.destroy(); };
}

const expanded = new Set(JSON.parse(localStorage.getItem('hojas.expanded') || '[]'));
const saveExpanded = () => localStorage.setItem('hojas.expanded', JSON.stringify([...expanded]));

function countPills(c) {
  return h('div', { class: 'pills' },
    c.review + c.learn ? h('span', { class: 'pill due', title: 'Para repasar hoy' }, c.review + c.learn) : null,
    c.newToday ? h('span', { class: 'pill new', title: 'Nuevas disponibles hoy' }, c.newToday) : null,
    h('span', { class: 'pill total', title: 'Tarjetas en total' }, c.total));
}

function folderMenu(anchor, f) {
  menu(anchor, [
    { label: 'Estudiar', icon: 'play', onClick: () => go('#/study/' + f.id) },
    { label: 'Repaso libre', icon: 'shuffle', onClick: () => go(`#/study/${f.id}?mode=free`) },
    { label: 'Nueva tarjeta aquí', icon: 'plus', onClick: () => go('#/new?folder=' + f.id) },
    { label: 'Nueva subcarpeta', icon: 'folderPlus', onClick: () => folderDialog({ parentId: f.id }) },
    { label: 'Color e ícono', icon: 'palette', onClick: () => ap.dialogoIcono({ titulo: f.name, valor: f.icon || 'leaf', color: f.color || 'sage', alGuardar: (x) => store.saveFolder({ ...store.state.folders.get(f.id), ...x }) }) },
    { label: 'Editar carpeta', icon: 'edit', onClick: () => folderDialog(f) },
    { label: 'Eliminar', icon: 'trash', danger: true, onClick: () => removeFolder(f) },
  ]);
}

async function removeFolder(f) {
  const ids = store.subtreeIds(f.id);
  const n = store.liveNotes().filter((x) => ids.has(x.folderId)).length;
  const ok = await confirmDialog(`Se eliminará «${f.name}»${ids.size > 1 ? `, ${ids.size - 1} subcarpeta(s)` : ''} y ${n} nota(s). ¿Continuar?`, { ok: 'Eliminar', danger: true });
  if (!ok) return;
  await store.deleteFolder(f.id);
  toast('Carpeta eliminada');
  if (location.hash.includes(f.id)) go(f.parentId ? '#/folder/' + f.parentId : '#/');
}

function treeRow(f, depth) {
  const kids = store.childrenOf(f.id);
  const open = expanded.has(f.id);
  const c = store.counts(f.id);
  const row = h('div', { class: `tree-row c-${f.color || 'sage'}`, style: { '--depth': depth } },
    kids.length
      ? h('button', { class: 'twisty' + (open ? ' open' : ''), 'aria-label': open ? 'Contraer' : 'Expandir', onclick: (e) => { e.stopPropagation(); open ? expanded.delete(f.id) : expanded.add(f.id); saveExpanded(); store.notify(); } }, icon('chevron', 16))
      : h('span', { class: 'twisty-space' }),
    h('button', { class: 'tree-main', onclick: () => go('#/folder/' + f.id) },
      h('span', { class: `f-ic c-${f.color || 'sage'}` }, icon(f.icon || 'leaf', 18)),
      h('span', { class: 'f-name' }, f.name),
      countPills(c)),
    h('button', { class: 'study-mini', title: 'Estudiar', 'aria-label': 'Estudiar ' + f.name, disabled: !(c.review + c.learn + c.newToday), onclick: () => go('#/study/' + f.id) }, icon('play', 16)),
    h('button', { class: 'icon-btn sm', 'aria-label': 'Más opciones', onclick: (e) => folderMenu(e.currentTarget, f) }, icon('more', 18)));
  return h('div', { class: 'tree-node' }, row, open && kids.length ? h('div', { class: 'tree-kids' }, kids.map((k) => treeRow(k, depth + 1))) : null);
}

// ───────── vista de carpeta ─────────
function viewFolder(id) {
  let tb = null;
  let limit = 200;
  let filter = '';
  const render = () => {
    const f = state.folders.get(id);
    if (tb) tb.destroy();
    tb = topBar();
    app.innerHTML = '';
    if (!f || f.deleted) {
      app.append(tb.el, h('main', { class: 'page narrow' }, h('p', {}, 'Esta carpeta ya no existe.'), btn('Ir al inicio', { cls: 'primary', onClick: () => go('#/') })));
      return;
    }
    const path = store.folderPath(id);
    const c = store.counts(id);
    const kids = store.childrenOf(id);
    const notes = store.liveNotes().filter((n) => n.folderId === id).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const shown = filter ? notes.filter((n) => (plainText(n) + ' ' + (n.tags || []).map((t) => '#' + t).join(' ')).toLowerCase().includes(filter.toLowerCase())) : notes;
    const cardsByNote = new Map();
    for (const card of store.liveCards()) if (card.folderId === id) { const arr = cardsByNote.get(card.noteId) || []; arr.push(card); cardsByNote.set(card.noteId, arr); }
    const nextLabel = (n) => {
      const cs = cardsByNote.get(n.id) || [];
      if (!cs.length) return '';
      if (cs.every((x) => x.state === 'new')) return 'nueva';
      const due = Math.min(...cs.filter((x) => x.state !== 'new').map((x) => x.due));
      return due <= store.endOfToday() ? 'hoy' : fmtDate(due);
    };
    app.append(tb.el, h('main', { class: 'page folder-page' },
      h('nav', { class: 'crumbs' }, h('a', { href: '#/' }, 'Inicio'),
        path.map((p, i) => [h('span', { class: 'sep' }, '/'), i === path.length - 1 ? h('span', {}, p.name) : h('a', { href: '#/folder/' + p.id }, p.name)])),
      h('section', { class: 'folder-head' },
        h('span', { class: `f-ic big c-${f.color || 'sage'}` }, icon(f.icon || 'leaf', 30)),
        h('div', { class: 'grow' }, h('h1', {}, f.name),
          h('p', { class: 'muted' }, `${c.total} ${c.total === 1 ? 'tarjeta' : 'tarjetas'} · ${c.review + c.learn} para hoy · ${c.newToday} nuevas disponibles`)),
        iconBtn('more', 'Opciones de carpeta', (e) => folderMenu(e.currentTarget, f))),
      h('div', { class: 'folder-actions' },
        btn(`Estudiar${c.review + c.learn + c.newToday ? ` (${c.review + c.learn + c.newToday})` : ''}`, { cls: 'primary', icon: 'play', onClick: () => go('#/study/' + id) }),
        btn('Repaso libre', { cls: 'soft', icon: 'shuffle', onClick: () => go(`#/study/${id}?mode=free`), title: 'Todas las tarjetas, sin cambiar tus fechas' }),
        btn('Estudiar…', { cls: 'ghost', icon: 'filter', onClick: () => openStudyMenu({ folderId: id }), title: 'Por etiqueta o solo críticas' }),
        btn('Nueva tarjeta', { cls: 'ghost', icon: 'plus', onClick: () => go('#/new?folder=' + id) }),
        btn('Subcarpeta', { cls: 'ghost', icon: 'folderPlus', onClick: () => folderDialog({ parentId: id }) })),
      quickRow(id),
      kids.length ? h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, 'Subcarpetas')), h('div', { class: 'tree' }, kids.map((k) => treeRow(k, 0)))) : null,
      h('section', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', {}, `Notas (${notes.length})`),
          notes.length > 8 ? h('input', { class: 'input sm filter', placeholder: 'Filtrar…', value: filter, oninput: (e) => { filter = e.target.value; const pos = e.target.selectionStart; render(); const inp = app.querySelector('.filter'); if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); } } }) : null),
        shown.length ? h('div', { class: 'note-list' }, shown.slice(0, limit).map((n) => h('div', { class: 'note-row', role: 'button', tabindex: '0', onclick: () => go('#/edit/' + n.id), onkeydown: (e) => { if (e.key === 'Enter') go('#/edit/' + n.id); } },
          h('span', { class: 'note-type t-' + n.type }, icon(n.type === 'image' ? 'image' : n.type === 'cloze' ? 'cloze' : n.type === 'reversed' ? 'refresh' : 'cards', 16)),
          h('span', { class: 'note-text' }, plainText(n) || (n.type === 'image' ? 'Imagen con recuadros' : '(vacía)'),
            (n.tags || []).length ? h('span', { class: 'note-tags' }, n.tags.slice(0, 3).map((t) => h('span', {}, ap.etiqueta(t)))) : null),
          h('span', { class: 'note-meta' }, `${TYPE_LABEL[n.type] || ''}${(cardsByNote.get(n.id) || []).length > 1 ? ` · ${(cardsByNote.get(n.id) || []).length} tarjetas` : ''}`),
          h('span', { class: 'note-due' }, nextLabel(n)),
          h('button', { type: 'button', class: 'note-star' + (n.starred ? ' on' : ''), title: n.starred ? 'Quitar de críticas' : 'Marcar como crítica', 'aria-pressed': String(!!n.starred), onclick: (e) => { e.stopPropagation(); store.patchNote(n.id, { starred: !n.starred }); } }, icon(n.starred ? 'starFill' : 'star', 18)))),
        shown.length > limit ? btn(`Mostrar ${Math.min(200, shown.length - limit)} más`, { cls: 'ghost wide', onClick: () => { limit += 200; render(); } }) : null)
          : h('div', { class: 'empty' }, icon('cards', 32), h('p', {}, filter ? 'Ninguna nota coincide.' : 'Esta carpeta aún no tiene tarjetas propias.'),
            !filter ? btn('Crear tarjeta', { cls: 'primary', icon: 'plus', onClick: () => go('#/new?folder=' + id) }) : null))));
  };
  render();
  const unsub = store.subscribe(render);
  return () => { unsub(); if (tb) tb.destroy(); };
}

// ───────── diálogo de carpeta ─────────
function folderDialog(f) {
  const editing = !!f.id;
  const d = { name: '', color: 'sage', icon: 'leaf', parentId: null, ...f };
  const name = h('input', { class: 'input', value: d.name, placeholder: 'Ej.: Química orgánica', maxlength: '80' });
  const parentOpts = [];
  const forbidden = editing ? store.subtreeIds(f.id) : new Set();
  const walk = (p, depth) => { for (const x of store.childrenOf(p)) { if (forbidden.has(x.id)) continue; parentOpts.push(h('option', { value: x.id, selected: x.id === d.parentId }, '\u2003'.repeat(depth) + x.name)); walk(x.id, depth + 1); } };
  walk(null, 0);
  const parent = h('select', { class: 'input' }, h('option', { value: '' }, '— Ninguna (carpeta principal) —'), parentOpts);
  const picker = ap.selectorIcono({ valor: d.icon, color: d.color, alElegir: (k) => { d.icon = k; } });
  const colors = ap.swatches(d.color, (c) => { d.color = c; picker.color(c); });
  const submit = async () => {
    const nm = name.value.trim();
    if (!nm) { name.focus(); toast('Ponle un nombre a la carpeta'); return; }
    const rec = await store.saveFolder({ ...d, name: nm, parentId: parent.value || null });
    if (rec.parentId) { expanded.add(rec.parentId); saveExpanded(); }
    close();
    toast(editing ? 'Carpeta actualizada' : 'Carpeta creada 🌱');
  };
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  const close = modal(h('div', { class: 'stack' },
    h('label', { class: 'field' }, h('span', { class: 'label' }, 'Nombre'), name),
    h('label', { class: 'field' }, h('span', { class: 'label' }, 'Dentro de'), parent),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Color'), colors),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Ícono'), picker.el),
    h('div', { class: 'row end gap' }, btn('Cancelar', { cls: 'ghost', onClick: () => close() }), btn(editing ? 'Guardar' : 'Crear carpeta', { cls: 'primary', onClick: submit }))),
  { title: editing ? 'Editar carpeta' : 'Nueva carpeta' });
  setTimeout(() => name.focus(), 50);
}

// ───────── ajustes ─────────
function chooseImport(nNotes) {
  return new Promise((resolve) => {
    let done = false;
    const pick = (v) => { if (done) return; done = true; close(); resolve(v); };
    const close = modal(h('div', { class: 'stack' },
      h('p', {}, `El respaldo tiene ${nNotes} notas. ¿Cómo quieres importarlo?`),
      h('button', { class: 'choice', type: 'button', onclick: () => pick('merge') }, h('b', {}, 'Combinar (recomendado)'), h('small', {}, 'Suma lo del respaldo a lo que ya tienes. Si una tarjeta está en ambos, queda la versión más reciente.')),
      h('button', { class: 'choice', type: 'button', onclick: () => pick('replace') }, h('b', {}, 'Reemplazar todo'), h('small', {}, 'Borra lo de este dispositivo y deja solo el respaldo.')),
      h('div', { class: 'row end' }, btn('Cancelar', { cls: 'ghost', onClick: () => pick(null) }))),
    { title: 'Importar respaldo', onClose: () => { if (!done) { done = true; resolve(null); } } });
  });
}

function listoMazo(data, r) {
  const nada = !r.nuevas && !r.arregladas;
  const close = modal(h('div', { class: 'stack' },
    h('p', {}, nada ? 'Ya tenías todas estas tarjetas. No se cambió nada.' : h('b', {}, [r.tarjetas ? `${r.tarjetas} tarjetas nuevas` : '', r.arregladas ? `${r.arregladas} corregidas` : ''].filter(Boolean).join(' y ') + '.')),
    nada ? null : h('p', { class: 'muted' }, `Están en tus carpetas, una subcarpeta por sub eje (${data.mazo.subs.length} en total). Lo que ya tenías sigue igual.`),
    nada ? null : h('p', { class: 'note-tip' }, icon('sparkle', 16), h('span', {}, 'Abre la subcarpeta del sub eje que estás viendo y toca Estudiar. En el repaso general aparecen de a poco, según tus tarjetas nuevas por día.')),
    h('div', { class: 'row end gap' }, btn('Ver mis carpetas', { cls: 'primary', onClick: () => { close(); go('#/'); } }))),
  { title: data.mazo.title || 'Tarjetas agregadas' });
}

async function openSettings() {
  const s = state.settings;
  let storageInfo = '';
  try {
    const est = await navigator.storage?.estimate?.();
    const persisted = await navigator.storage?.persisted?.();
    if (est) storageInfo = `${(est.usage / 1048576).toFixed(1)} MB usados${persisted ? ' · almacenamiento protegido ✓' : ''}`;
  } catch { /* sin datos */ }

  const drivePanel = h('div', { class: 'drive-box' });
  const paintDrive = () => {
    drivePanel.innerHTML = '';
    if (!sync.driveConfigured()) {
      drivePanel.append(h('p', { class: 'muted' }, 'Para activar Google Drive, pega tu ID de cliente en js/config.js (guía paso a paso en el README).'));
      return;
    }
    if (!state.drive.connected) {
      drivePanel.append(h('p', {}, 'Guarda un respaldo privado y oculto en tu Google Drive (flashcards_backup.json) y ten tus tarjetas en el celular, la tablet y el computador.'),
        btn('Conectar con Google Drive', { cls: 'primary', icon: 'cloud', onClick: () => sync.signIn().then(() => sync.syncNow()).then(() => { toast('Conectado y sincronizado ☁️'); paintDrive(); }).catch((e) => toast(e.message)) }));
      return;
    }
    drivePanel.append(
      h('p', {}, 'Conectado', state.drive.email ? ` como ${state.drive.email}` : '', '.'),
      h('p', { class: 'muted small' }, state.drive.lastSync ? `Última sincronización: ${new Date(state.drive.lastSync).toLocaleString('es')}` : 'Aún no se sincroniza.'),
      h('div', { class: 'row gap wrap' },
        btn('Sincronizar ahora', { cls: 'primary', icon: 'refresh', onClick: () => sync.syncNow({ interactive: true }).then(() => { toast('Sincronizado ☁️'); paintDrive(); }).catch((e) => toast(e.message === 'needs-auth' ? 'Vuelve a intentarlo' : e.message)) }),
        btn('Desconectar', { cls: 'ghost', onClick: async () => { await sync.signOut(); paintDrive(); toast('Google Drive desconectado'); } })));
  };
  paintDrive();

  const fileIn = h('input', { type: 'file', accept: 'application/json,.json', style: { display: 'none' } });
  fileIn.addEventListener('change', async () => {
    const file = fileIn.files[0]; fileIn.value = '';
    if (!file) return;
    try {
      const data = await sync.readBackupFile(file);
      if (mz.esMazo(data)) {
        toast('Agregando tus tarjetas…');
        const r = await mz.importarMazo(data);
        sync.scheduleAutoSync(); closeSet();
        listoMazo(data, r);
        return;
      }
      const choice = await chooseImport(data.notes.filter((n) => !n.deleted).length);
      if (!choice) return;
      const replace = choice === 'replace';
      if (replace && !(await confirmDialog('Se borrará todo lo que tienes ahora en este dispositivo y quedará solo el respaldo. ¿Seguro?', { ok: 'Sí, reemplazar', danger: true }))) return;
      const n = await sync.mergeData(data, replace ? 'replace' : 'merge');
      ap.aplicar();
      sync.scheduleAutoSync();
      toast(`Importado: ${n} cambios aplicados 🌿`);
    } catch (e) { toast(e.message || 'No se pudo importar'); }
  });

  const range = (label, value, min, max, step, fmt, onChange) => {
    const out = h('span', { class: 'range-val' }, fmt(value));
    return h('label', { class: 'field' }, h('span', { class: 'label' }, label, ' ', out),
      h('input', { type: 'range', min, max, step, value, oninput: (e) => { out.textContent = fmt(+e.target.value); }, onchange: (e) => onChange(+e.target.value) }));
  };

  const closeSet = modal(h('div', { class: 'settings' },
    h('section', {}, h('h3', {}, 'Apariencia'), btn('Personalizar temas, koi, íconos y letra', { cls: 'soft', icon: 'brush', onClick: () => { closeSet(); go('#/personalizar'); } })),
    h('section', {}, h('h3', {}, 'Estudio'),
      range('Tarjetas nuevas por día', s.newPerDay, 0, 200, 5, (v) => v, (v) => store.saveSettings({ newPerDay: v })),
      range('Retención deseada', s.retention, 0.8, 0.97, 0.01, (v) => `${Math.round(v * 100)}%`, (v) => store.saveSettings({ retention: v })),
      h('p', { class: 'muted small' }, 'Con 90% recordarás 9 de cada 10 tarjetas al repasarlas. Subirla aumenta los repasos diarios.')),
    h('section', {}, h('h3', {}, 'Sonido'),
      h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: s.sound, onchange: async (e) => { await store.saveSettings({ sound: e.target.checked }); audio.configure(e.target.checked, state.settings.volume); if (e.target.checked) audio.paper(); } }), h('span', {}, 'Sonidos (papel, campana y pomodoro)')),
      range('Volumen', s.volume, 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`, async (v) => { await store.saveSettings({ volume: v }); audio.configure(state.settings.sound, v); audio.paper(); })),
    h('section', {}, h('h3', {}, 'Google Drive'), drivePanel),
    h('section', {}, h('h3', {}, 'Respaldo manual'),
      h('div', { class: 'row gap wrap' },
        btn('Exportar todo (.json)', { cls: 'soft', icon: 'download', onClick: () => sync.downloadBackup().then(() => toast('Respaldo descargado')) }),
        btn('Importar tarjetas o respaldo', { cls: 'ghost', icon: 'upload', onClick: () => fileIn.click() }), fileIn),
      h('div', { class: 'row gap wrap' },
        btn('Limpiar imágenes sin usar', { cls: 'ghost sm', icon: 'trash', onClick: async () => { const r = await sync.cleanupMedia(); toast(r.count ? `${r.count} imágenes eliminadas (${(r.freed / 1048576).toFixed(1)} MB)` : 'No hay imágenes sin usar'); } })),
      storageInfo ? h('p', { class: 'muted small' }, storageInfo) : null),
    h('section', {}, h('h3', {}, 'Atajos'),
      h('ul', { class: 'shortcuts' },
        h('li', {}, h('kbd', {}, 'Ctrl K'), ' buscar'),
        h('li', {}, h('kbd', {}, 'Espacio'), ' voltear · ', h('kbd', {}, '1–4'), ' calificar · ', h('kbd', {}, 'Z'), ' deshacer · ', h('kbd', {}, 'S'), ' marcar crítica'),
        h('li', {}, h('kbd', {}, 'Ctrl Enter'), ' guardar tarjeta · ', h('kbd', {}, 'Ctrl Shift C'), ' ocultar selección'),
        h('li', {}, 'En pantalla táctil: toca para voltear y desliza para calificar.'),
        h('li', {}, 'Sonido ambiente (ruido marrón, lluvia, Bach…): botón de audífonos al estudiar.'))),
    h('p', { class: 'muted small center' }, `Hojas v${APP_VERSION} · tus datos viven en este dispositivo y, si lo activas, en tu Google Drive.`)),
  { title: 'Ajustes', wide: true });
}

// ───────── arranque ─────────
async function boot() {
  try {
    await store.loadAll();
  } catch (e) {
    app.innerHTML = '';
    app.append(h('div', { class: 'page narrow' }, h('h1', {}, 'No se pudo abrir la base de datos'), h('p', {}, String(e.message || e)),
      h('p', { class: 'muted' }, 'Si estás en modo incógnito, abre la app en una ventana normal.')));
    return;
  }
  ap.iniciar();
  audio.configure(state.settings.sound, state.settings.volume);
  store.onLocalChange(() => sync.scheduleAutoSync());
  sync.initAutoSync();
  sync.preloadGoogle().catch(() => {});
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

  window.addEventListener('hashchange', route);
  document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(searchOpts); }
  });
  planner.resumeOnLoad();
  route();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Hay una versión nueva. Cierra y abre la app para usarla.', { ms: 6000 });
        });
      });
    }).catch(() => {});
  }
}

boot();
