// Apariencia: temas, letra, follaje, descanso visual, estanque compartido e íconos propios.
import { h, icon, modal } from './ui.js';
import * as store from './store.js';
import { state } from './store.js';
import { KOI, crearEstanque, AGUAS, estacion } from './estanque.js';
import { ICONOS, LISTA } from './iconos.js';
import { FOLDER_ICONS } from './icons.js';
import { SUBJECTS, SEGMENTS } from './horario-base.js';

export const THEMES = [
  { id: 'koi', name: 'Estanque Koi', desc: 'Agua jade y coral', meta: '#E8F1ED', agua: 'jade' },
  { id: 'bosque', name: 'Bosque Profundo', desc: 'Salvia, crema y madera', meta: '#EEF0E6', agua: 'te' },
  { id: 'otono', name: 'Otoño Cálido', desc: 'Terracota y arena', meta: '#F4ECE1', agua: 'atardecer' },
  { id: 'primavera', name: 'Primavera Serena', desc: 'Pasteles botánicos', meta: '#F6F2EA', agua: 'jade' },
  { id: 'cerezo', name: 'Cerezo en Flor', desc: 'Rosa suave y ciruela', meta: '#F9EFF0', agua: 'atardecer' },
  { id: 'lavanda', name: 'Campo de Lavanda', desc: 'Lila y gris azulado', meta: '#F1EFF7', agua: 'lila' },
  { id: 'costa', name: 'Mañana en la Costa', desc: 'Azul niebla y arena', meta: '#EBF1F4', agua: 'cielo' },
  { id: 'noche', name: 'Estanque de Noche', desc: 'Oscuro, verde agua', meta: '#111D1E', agua: 'noche', dark: true },
  { id: 'vela', name: 'Luz de Vela', desc: 'Oscuro y cálido', meta: '#1E1814', agua: 'brasa', dark: true },
];
export const DECOR = { auto: 'Según la estación', loto: 'Verano: hojitas verdes', arce: 'Otoño: hojas de arce', luciernagas: 'Invierno: luciérnagas', cerezo: 'Primavera: pétalos', nada: 'Sin nada' };
export const RITMOS = { quieto: 'Quieto', lento: 'Muy lento', suave: 'Suave', vivo: 'Más vivo' };
export const FOLLAJES = { helecho: 'Helecho', bambu: 'Bambú', olivo: 'Olivo', ginkgo: 'Ginkgo', nada: 'Sin hojas' };
export const PAPELES = { lisa: 'Lisa', cuadros: 'Cuadriculada', puntos: 'Con puntos', lineas: 'Con líneas', hoja: 'Con hojas' };
export const BARRAS = { icono: 'Solo el ícono', suave: 'Barra suave', fuerte: 'Barra intensa' };
export const LETRAS = { nunito: 'Redondeada', atkinson: 'Muy legible', lexend: 'Amplia' };
const LETRA_CSS = { nunito: "'Nunito'", atkinson: "'Atkinson Hyperlegible'", lexend: "'Lexend'" };

export const LOOK0 = {
  estanque: true, agua: 'auto', decor: 'auto', ritmo: 'suave', koi: null, nombres: {},
  follaje: 'helecho', papel: 'lisa', letra: 'nunito', tam: 1, calido: 'no', calidoN: 0.2,
  nocheAuto: false, temaNoche: 'noche', nombre: '', frases: true, marca: 'leaf',
  fondoEstudio: 'liso', enReloj: true, iconoTarjeta: true, barra: 'suave', mat: {}, segs: {}, tags: {},
};
export const look = () => ({ ...LOOK0, ...(state.settings.look || {}) });
export const saveLook = (patch) => store.saveSettings({ look: { ...look(), ...patch } });

const deNoche = () => { const x = new Date().getHours(); return x >= 20 || x < 7; };
export function temaActual() { const l = look(); const id = l.nocheAuto && deNoche() ? l.temaNoche : state.settings.theme; return THEMES.find((t) => t.id === id) || THEMES[1]; }
export const aguaActual = () => { const a = look().agua; return a === 'auto' || !AGUAS[a] ? temaActual().agua : a; };
export const decorActual = () => { const d = look().decor; return d === 'auto' ? estacion() : d; };

// ───────── follaje de las esquinas (se genera como máscara, toma el color del tema) ─────────
function follaje(tipo) {
  let s = ''; const f = (n) => n.toFixed(1);
  const hoja = (x, y, a, l, w) => { const c = Math.cos(a), n = Math.sin(a), p = (u, v) => `${f(x + u * c - v * n)} ${f(y + u * n + v * c)}`; return `<path d="M${p(0, 0)}C${p(l * .3, -w)} ${p(l * .75, -w * .8)} ${p(l, 0)}C${p(l * .75, w * .8)} ${p(l * .3, w)} ${p(0, 0)}z"/>`; };
  const rama = (x0, y0, a0, giro, n, paso, cb) => { let x = x0, y = y0, a = a0, d = `M${f(x)} ${f(y)}`; for (let i = 0; i < n; i++) { x += Math.cos(a) * paso; y += Math.sin(a) * paso; a += giro; d += `L${f(x)} ${f(y)}`; s += cb(x, y, a, i / n, i); } s += `<path d="${d}" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`; };
  if (tipo === 'helecho') for (const [x, y, a, g, n] of [[420, 20, 2.75, -.028, 24], [420, 90, 2.35, .018, 20], [330, -10, 1.95, .03, 18]]) rama(x, y, a, g, n, 15, (X, Y, A, u) => { const l = 62 * Math.sin(Math.PI * (.18 + u * .8)) + 7; return hoja(X, Y, A + 1.05, l, l * .15) + hoja(X, Y, A - 1.05, l, l * .15); });
  else if (tipo === 'olivo') for (const [x, y, a, g, n] of [[420, 40, 2.8, -.05, 13], [420, 130, 2.5, .03, 10], [300, -10, 2.0, .05, 9]]) rama(x, y, a, g, n, 26, (X, Y, A, u, i) => hoja(X, Y, A + (i % 2 ? .75 : -.75), 50 - u * 20, 10 - u * 3) + (i % 3 === 1 ? `<circle cx="${f(X + 6)}" cy="${f(Y + 9)}" r="5.5"/>` : ''));
  else if (tipo === 'bambu') { for (const [x, w, l] of [[392, 13, 420], [352, 9, 330], [318, 6, 220]]) for (let y = -10; y < l; y += 74) s += `<rect x="${x}" y="${y}" width="${w}" height="70" rx="3"/>`; for (const [x, y, a] of [[352, 60, 2.7], [318, 140, 2.4], [392, 210, 2.6], [352, 250, 2.9], [318, 60, 2.2], [392, 330, 2.5]]) for (const k of [-.5, -.05, .42]) s += hoja(x, y, a + k, 92, 9); }
  else if (tipo === 'ginkgo') { const ab = (x, y, a, r) => { let d = `M${f(x)} ${f(y)}`; for (let i = 0; i <= 12; i++) { const t = a - .95 + i / 12 * 1.9, q = r * (i === 6 ? .66 : 1 + .05 * Math.sin(i * 2.1)); d += `L${f(x + Math.cos(t) * q)} ${f(y + Math.sin(t) * q)}`; } return `<path d="${d}z" stroke="#000" stroke-width="3" stroke-linejoin="round"/><path d="M${f(x)} ${f(y)}L${f(x - Math.cos(a) * r * .6)} ${f(y - Math.sin(a) * r * .6)}" stroke="#000" stroke-width="2.4"/>`; }; for (const [x, y, a, r] of [[380, 40, 2.3, 62], [300, 30, 2.0, 46], [390, 130, 2.8, 50], [320, 105, 2.5, 40], [235, 26, 2.2, 34], [396, 208, 2.4, 38], [265, 82, 1.7, 26], [345, 172, 2.0, 30]]) s += ab(x, y, a, r); }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420">${s}</svg>`)}")`;
}

// ───────── aplicar ─────────
const MAT0 = SUBJECTS.map((s) => ({ ...s })); const SEG0 = Object.fromEntries(Object.entries(SEGMENTS).map(([k, v]) => [k, v.icon]));
let firma = '';
// Colores a gusto: se guardan como «xRRGGBB» y su estilo se crea al vuelo.
const propios = new Set();
export function colorPropio(id) {
  if (!/^x[0-9A-F]{6}$/.test(id || '') || propios.has(id)) return; propios.add(id);
  let st = document.getElementById('colores-propios'); if (!st) { st = h('style', { id: 'colores-propios' }); document.head.append(st); }
  const n = [1, 3, 5].map((i) => parseInt(id.slice(i, i + 2), 16)); const luz = (n[0] * .3 + n[1] * .59 + n[2] * .11) / 255; const c = '#' + id.slice(1);
  st.textContent += `.c-${id}{--fc:${luz > .55 ? `color-mix(in srgb, ${c} ${Math.round(100 - (luz - .45) * 90)}%, #1d1a18)` : c};--fcb:color-mix(in srgb, ${c} ${luz > .55 ? 42 : 22}%, var(--card))}[data-oscuro='1'] .c-${id}{--fc:color-mix(in srgb, ${c} ${luz < .5 ? 55 : 85}%, #fff);--fcb:color-mix(in srgb, ${c} 30%, var(--card))}`;
}
function coloresEnUso() { for (const f of store.liveFolders()) colorPropio(f.color); const l = look(); for (const x of [...Object.values(l.mat), ...Object.values(l.tags)]) colorPropio(x?.color); for (const t of state.settings.schedule?.templates || []) colorPropio(t.color); }
export function aplicar() {
  coloresEnUso();
  const l = look(), t = temaActual(), de = document.documentElement;
  const calido = l.calido === 'siempre' || (l.calido === 'noche' && deNoche()) ? l.calidoN : 0;
  const nf = JSON.stringify([l, t.id, calido, aguaActual(), decorActual()]); if (nf === firma) return; firma = nf;
  de.dataset.theme = t.id; de.dataset.oscuro = t.dark ? '1' : ''; de.dataset.papel = l.papel; de.dataset.fondo = l.fondoEstudio; de.dataset.follaje = l.follaje; de.dataset.barra = l.barra; de.dataset.agua = AGUAS[aguaActual()].oscuro ? 'oscura' : 'clara';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.meta);
  de.style.setProperty('--font', `${LETRA_CSS[l.letra] || LETRA_CSS.nunito}, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`);
  de.style.fontSize = `${Math.round(16 * l.tam * 100) / 100}px`;
  de.style.setProperty('--follaje', l.follaje === 'nada' ? 'none' : follaje(l.follaje));
  let c = document.getElementById('luz-calida'); if (!c) { c = h('div', { id: 'luz-calida', 'aria-hidden': 'true' }); document.body.append(c); } c.style.opacity = calido;
  MAT0.forEach((m, i) => Object.assign(SUBJECTS[i], { icon: l.mat[m.id]?.icon || m.icon, color: l.mat[m.id]?.color || m.color }));
  Object.keys(SEGMENTS).forEach((k) => { SEGMENTS[k].icon = l.segs[k] || SEG0[k]; });
  estanques.forEach((e, k) => e.ajustar(base(k)));
}
export function iniciar() { aplicar(); store.subscribe(aplicar); setInterval(aplicar, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) aplicar(); }); }

// ───────── avance del estanque ─────────
/** Días con estudio: tarjetas repasadas o bloques con al menos 5 minutos de estudio. Nunca bajan. */
export function diasEstudiados() { const d = new Set(store.reviewsByDay().keys()); for (const s of store.liveSessions()) if ((s.focusMin || 0) >= 5) d.add(s.date || store.dayKey(s.createdAt)); return d.size; }
export function avanceHoy() { const hoy = store.dayKey(); const tarjetas = store.reviewsByDay().get(hoy) || 0; const min = store.liveSessions().filter((s) => (s.date || store.dayKey(s.createdAt)) === hoy).reduce((a, s) => a + (s.focusMin || 0), 0); return { tarjetas, min, flores: Math.min(5, tarjetas / 10 + min / 30) }; }
export const desbloqueados = (n = diasEstudiados()) => KOI.filter((k) => k.dias <= n);
export const proximoKoi = (n = diasEstudiados()) => KOI.find((k) => k.dias > n) || null;
export const nombreKoi = (id) => look().nombres[id] || KOI.find((k) => k.id === id)?.nombre || '';
export const MAX_KOI = 6;
export function koiEnAgua() { const d = desbloqueados().map((k) => k.id), l = look(); return l.koi ? l.koi.filter((id) => d.includes(id)).slice(0, MAX_KOI) : d.slice(-5); }
/** Koi que llegaron desde la última vez que se miró (se recuerda en este dispositivo). */
export function koiNuevos() { let v = null; try { v = JSON.parse(localStorage.getItem('hojas.koiVistos') || 'null'); } catch { /* sin datos */ } const d = desbloqueados(); return v ? d.filter((k) => !v.includes(k.id)) : d.filter((k) => k.dias > 0); }
export function marcarKoiVistos() { try { localStorage.setItem('hojas.koiVistos', JSON.stringify(desbloqueados().map((k) => k.id))); } catch { /* sin almacenamiento */ } }

// ───────── estanques compartidos (se reutilizan al redibujar la pantalla) ─────────
const estanques = new Map();
function base(k) {
  const l = look(), v = koiEnAgua(), c = { agua: aguaActual(), decor: decorActual(), ritmo: l.ritmo };
  if (k === 'estudio') return { ...c, koi: v.slice(0, 2), ritmo: l.ritmo === 'quieto' ? 'quieto' : 'lento', flores: 0, tactil: false, tam: .2, cuadros: 16, siempre: true };
  if (k === 'reloj') return { ...c, koi: v.slice(0, 2), ritmo: l.ritmo === 'quieto' ? 'quieto' : 'lento', disposicion: 'aro', tam: .3, cuadros: 16, siempre: true };
  return { ...c, koi: v, flores: avanceHoy().flores };
}
/** k: 'inicio' | 'vista' | 'fin' | 'estudio' | 'reloj' */
export function ponerEstanque(caja, k, extra = {}) { let e = estanques.get(k); if (!e) { e = crearEstanque({ ...base(k), flores: 0 }); estanques.set(k, e); } e.montar(caja); setTimeout(() => e.ajustar({ ...base(k), ...extra }), 60); return e; }

/** Remate de una sesión: el estanque comiendo, o el ícono si está apagado. */
export function bannerFin(ic) {
  if (!look().estanque) return h('div', { class: 'done-leaf' }, icon(ic, 44));
  const caja = h('div', { class: 'pond-fin pond-frame' }); const e = ponerEstanque(caja, 'fin', { tam: .4 });
  setTimeout(() => { if (caja.isConnected) e.comer(); }, 1200); return caja;
}

const FRASES = ['Una tarjeta a la vez también es avanzar.', 'Hoy no tiene que ser perfecto. Tiene que ser hoy.', 'Lo que repasas con calma se queda más tiempo.', 'Equivocarte aquí es gratis. Aprovéchalo.', 'El agua quieta también está trabajando.', 'Empieza por cinco minutos. El resto suele venir solo.', 'Ya sabes más que la semana pasada.', 'Descansar también es parte de estudiar.', 'Si se te olvidó, es el mejor momento para repasarlo.', 'Nadie ve crecer una hoja, y crece igual.', 'Lo difícil de hoy será lo fácil de después.', 'Respira, toma agua y vuelve cuando estés lista.', 'Un error anotado vale por dos aciertos con suerte.', 'Tu ritmo está bien.', 'Estudiar cansada cuenta. Dormir también.', 'Hoy riegas, mañana florece.', 'Un paso chico, repetido, llega lejos.', 'No compitas con nadie. Compite con ayer.', 'Los koi tampoco tienen apuro.', 'Lo que practicas hoy te va a sonar conocido en la prueba.', 'Cuando dudas y recuerdas, ahí estás aprendiendo.'];
export const fraseDelDia = () => { const d = new Date(); return FRASES[Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) % FRASES.length]; };

// ───────── etiquetas e íconos ─────────
export function etiqueta(t) { const x = look().tags[t]; return x?.icon ? [icon(x.icon, 14, x.color ? 'c-ink c-' + x.color : ''), t] : ['#' + t]; }

const CLASICOS = { leaf: 'hoja', sprout: 'brote', book: 'libro', flask: 'matraz', atom: 'átomo', dna: 'ADN', heart: 'corazón', pill: 'píldora', brain: 'cerebro', calculator: 'calculadora', globe: 'globo', language: 'idioma', star: 'estrella', music: 'música', code: 'código', sun: 'sol', mountain: 'montaña', pencil: 'lápiz' };
const TODOS = [...['koi', 'nenufar', 'loto', 'gota', 'estanque'].map((k) => [k, { koi: 'pez koi', nenufar: 'nenúfar', loto: 'loto', gota: 'ondas de agua', estanque: 'estanque' }[k], 'Estanque']), ...FOLDER_ICONS.map((k) => [k, CLASICOS[k] || k, 'Clásicos']), ...LISTA.map(([k, n, g]) => ['ph-' + k, n, g])];
const limpio = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Selector de íconos con buscador, grupos y emoji. */
export function selectorIcono({ valor, color = 'sage', alElegir }) {
  let v = valor, col = color, grupo = 'Todos', q = '';
  const grid = h('div', { class: 'icon-grid picker' }), chips = h('div', { class: 'filter-chips scroll' });
  const pinta = () => {
    chips.innerHTML = ''; for (const g of ['Todos', ...new Set(TODOS.map((x) => x[2]))]) chips.append(h('button', { type: 'button', class: 'fchip' + (g === grupo ? ' on' : ''), onclick: () => { const sx = chips.scrollLeft; grupo = g; pinta(); chips.scrollLeft = sx; } }, g));
    grid.innerHTML = ''; const l = TODOS.filter(([, n, g]) => (grupo === 'Todos' || g === grupo) && (!q || limpio(n + ' ' + g).includes(limpio(q))));
    for (const [k, n] of l) grid.append(h('button', { type: 'button', class: `icon-opt c-${col}${k === v ? ' on' : ''}`, 'aria-label': k.startsWith('ph-') ? n : k, title: n, onclick: () => { v = k; emoji.value = ''; grid.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); grid.querySelector(`[data-k="${k}"]`)?.classList.add('on'); alElegir(k); }, 'data-k': k }, icon(k, 24)));
    if (!l.length) grid.append(h('p', { class: 'muted small', style: { gridColumn: '1/-1', margin: 0 } }, 'No hay ninguno con ese nombre. Prueba con un emoji.'));
  };
  const busca = h('input', { class: 'input', type: 'search', placeholder: 'Buscar: flor, pez, luna…', 'aria-label': 'Buscar ícono', oninput: (e) => { q = e.target.value; if (q) grupo = 'Todos'; pinta(); } });
  const emoji = h('input', { class: 'input emoji-in', placeholder: '🐸', 'aria-label': 'Usar un emoji', title: 'Escribe un emoji', value: String(valor || '').startsWith('e:') ? valor.slice(2) : '', oninput: (e) => { const s = e.target.value.trim(); const uno = globalThis.Intl?.Segmenter ? [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(s)].pop()?.segment : [...s].pop(); if (!uno) return; e.target.value = uno; v = 'e:' + uno; grid.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); alElegir(v); } });
  pinta();
  return { el: h('div', { class: 'picker-box' }, h('div', { class: 'row gap' }, busca, emoji), chips, grid), color(c) { col = c; pinta(); } };
}
export function swatches(actual, alElegir) {
  const box = h('div', { class: 'swatches' });
  const elegir = (c) => { colorPropio(c); pinta(c); alElegir(c); };
  const pinta = (v) => {
    box.innerHTML = ''; store.FOLDER_COLORS.forEach((c) => box.append(h('button', { type: 'button', class: `swatch c-${c}${c === v ? ' on' : ''}`, 'aria-label': c, 'aria-pressed': String(c === v), onclick: () => elegir(c) })));
    const mio = /^x/.test(v || ''); if (mio) colorPropio(v);
    box.append(h('label', { class: `swatch otro${mio ? ` on c-${v}` : ''}`, title: 'Otro color' }, icon('plus', 15), h('input', { type: 'color', value: mio ? '#' + v.slice(1) : '#E38AA3', 'aria-label': 'Elegir otro color', onchange: (e) => elegir('x' + e.target.value.slice(1).toUpperCase()) })));
  };
  pinta(actual); return box;
}
/** Ventana para cambiar ícono (y color) de una materia, etiqueta, etc. */
export function dialogoIcono({ titulo, valor, color, conColor = true, alGuardar, alQuitar }) {
  let v = valor, c = color || 'sage'; const muestra = h('span', { class: `f-ic big c-${c}` }, icon(v, 32));
  const pm = () => { muestra.className = `f-ic big c-${c}`; muestra.innerHTML = ''; muestra.append(icon(v, 32)); };
  const sel = selectorIcono({ valor: v, color: c, alElegir: (k) => { v = k; pm(); } });
  const b = (t, cls, fn) => h('button', { type: 'button', class: 'btn ' + cls, onclick: fn }, t);
  const cerrar = modal(h('div', { class: 'stack' }, h('div', { class: 'row center' }, muestra), conColor ? swatches(c, (x) => { c = x; pm(); sel.color(x); }) : null, sel.el,
    h('div', { class: 'row end gap wrap' }, alQuitar ? b('Volver al original', 'ghost', () => { cerrar(); alQuitar(); }) : null, b('Guardar', 'primary', () => { cerrar(); alGuardar({ icon: v, color: c }); }))), { title: titulo });
}
