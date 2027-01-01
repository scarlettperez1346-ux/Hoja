// Mi tablero: una rejilla para colgar fotos, láminas, notas, metas y adornos. Todo se mueve, se gira y se personaliza.
// Las medidas son proporcionales a un ancho de 640, así se ve igual en el celular y en la tablet.
import { h, icon, btn, iconBtn, modal, toast, confirmDialog } from './ui.js';
import * as store from './store.js';
import { state } from './store.js';
import * as ap from './apariencia.js';
import { compressImage, imagesFromClipboard, imageFiles } from './images.js';
import { LAMINAS, ADORNOS, adorno, CLIPS } from './laminas.js';
import { nivel, paes, PRUEBAS } from './puntajes.js';
import { subjectOf } from './horario-base.js';
import { NOMBRE } from './mes.js';

const W = 640; const MINH = 860; const uid = () => 'tab-' + store.uid().slice(0, 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const T0 = { fondo: 'rejilla', pared: '#F1E9DF', reja: '#3B3A3C', forma: 'cuadrada', grosor: 'normal', dibujo: 'liso', luces: true, luz: '#FFD978', titulo: 'Mi tablero' };
export const conf = () => ({ ...T0, ...(state.settings.tablero || {}) });
const setConf = (x) => store.saveSettings({ tablero: { ...conf(), ...x } });
export const piezas = () => [...state.topics.values()].filter((x) => x.id.startsWith('tab-') && !x.deleted).sort((a, b) => (a.z || 0) - (b.z || 0));
const guardar = (it) => store.saveTopic(it);
const FONDOS = { rejilla: 'Rejilla', corcho: 'Corcho', madera: 'Madera', lino: 'Pared lisa' };
const FORMAS = { cuadrada: 'Cuadrada', chica: 'Cuadros chicos', ancha: 'Cuadros grandes', rombos: 'Rombos', barras: 'Barras' };
const GROSOR = { fino: 'Fino', normal: 'Normal', grueso: 'Grueso' };
const DIBUJOS = { liso: 'Lisa', puntos: 'Puntitos', rayas: 'Rayas', flores: 'Florcitas', ladrillo: 'Ladrillos' };
const LUCES = { '#FFD978': 'Cálidas', multi: 'De colores', '#FF9FC0': 'Rosadas', '#9FD8FF': 'Celestes', '#FFFFFF': 'Blancas' };
const PAREDES = ['#F1E9DF', '#FBF7F0', '#DDE8DF', '#D6E6E8', '#F4DCDD', '#E4DDF0', '#F6E3C2', '#C9D6C4', '#FFE9C9', '#F7C9B6', '#BFD8EA', '#3A4A48', '#3B3350', '#5B2F3D'];
const REJAS = ['#3B3A3C', '#FFFFFF', '#C79A4B', '#D58E96', '#E38AA3', '#DD7A5C', '#E9A93A', '#6E9C86', '#2F857A', '#7D9DB5', '#34477A', '#8E7BBE', '#9AA0A6', '#7A5640'];
const PAPELES = ['#FFFDF8', '#FFF1B8', '#FAD5DC', '#D3EBDD', '#CFE4F2', '#E2DAF4', '#FBDCC4', '#F3E6D2', '#2F3A3A'];
const LETRA = { mano: 'A mano', serif: 'Elegante', clara: 'Clara' };
const oscuro = (c) => { const m = /^#(..)(..)(..)$/.exec(c || ''); return m ? (parseInt(m[1], 16) * .3 + parseInt(m[2], 16) * .59 + parseInt(m[3], 16) * .11) < 120 : false; };
const hex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : d);
const altoDe = (it) => (it.k === 'foto' ? it.w * (it.ar || 1) + (it.marco === 'fino' ? 16 : 52) : it.k === 'lamina' ? it.w * 1.27 + 16 : it.k === 'adorno' ? (ADORNOS[it.que] ? it.w * ADORNOS[it.que][2] / ADORNOS[it.que][1] : it.w) : it.k === 'puntaje' ? 150 : it.w * .8);
const altoTotal = (l) => Math.max(MINH, ...l.map((i) => i.y + altoDe(i) + 90));

// ───────── dibujar ─────────
function pieza(it) {
  const papel = hex(it.c, '#FFFDF8'); const em = (n) => n + 'em'; const L = { mano: 27, serif: 21, clara: 18 }[it.letra || 'mano'] * (it.tam || 1);
  let cuerpo;
  if (it.k === 'foto') {
    const img = h('img', { alt: it.txt || 'Foto', draggable: 'false' }); if (it.img) store.mediaURL(it.img).then((u) => { if (u) img.src = u; else img.replaceWith(h('span', { class: 'tb-falta' }, icon('image', 28), 'Esta foto aún no llega a este equipo')); });
    cuerpo = h('div', { class: `tb-foto m-${it.marco || 'polaroid'}`, style: { background: papel } }, h('div', { class: 'tb-img', style: { aspectRatio: `1 / ${it.ar || 1}` } }, img), it.marco !== 'fino' || it.txt ? h('p', { class: 'l-mano' }, it.txt || '') : null);
  } else if (it.k === 'lamina') cuerpo = h('div', { class: 'tb-foto m-fino tb-lam', style: { background: papel }, html: LAMINAS[it.que]?.[1] || '' });
  else if (it.k === 'adorno') cuerpo = ADORNOS[it.que] ? h('div', { class: 'tb-adorno', html: adorno(it.que, it.c ? hex(it.c) : null) }) : h('div', { class: 'tb-adorno tb-ic', style: { color: hex(it.c, '#C75B40'), fontSize: '1em' } }, icon(it.que, 24));
  else if (it.k === 'meta') cuerpo = h('div', { class: 'tb-nota tb-meta' + (it.hecha ? ' hecha' : ''), style: { background: papel } }, h('span', { class: 'tb-check' }, it.hecha ? icon('check', 18) : null), h('p', { class: 'l-' + (it.letra || 'mano'), style: { fontSize: em(L), lineHeight: '1.15' } }, it.txt), it.fecha ? h('small', {}, it.fecha) : null);
  else if (it.k === 'puntaje') {
    const meta = paes().metasF[it.s] || 0; const v = nivel(it.s);
    cuerpo = h('div', { class: 'tb-nota tb-pts', style: { background: papel } }, h('small', {}, `Meta ${NOMBRE[it.s]}`), h('b', {}, meta), h('span', { class: 'tb-barra' }, h('i', { style: { width: clamp(((v?.pts || 100) - 100) / Math.max(1, meta - 100) * 100, 3, 100) + '%', background: `var(--fc)` } })), h('small', {}, v ? `voy en ${v.pts}` : 'mi meta final'));
    cuerpo.classList.add('c-' + subjectOf(it.s).color);
  } else cuerpo = h('div', { class: `tb-nota f-${it.forma || 'lisa'}`, style: { background: papel } }, h('p', { class: 'l-' + (it.letra || 'mano'), style: { fontSize: em(L), lineHeight: '1.15' } }, it.txt));
  if (oscuro(papel) && it.k !== 'adorno') cuerpo.classList.add('claro');
  const clip = it.k === 'adorno' ? '' : (CLIPS[it.clip || 'pinza'] || CLIPS.pinza)[1](it.clipC ? hex(it.clipC) : null);
  return h('div', { class: `tb-p k-${it.k}`, 'data-id': it.id, style: { left: em(it.x), top: em(it.y), width: em(it.w), transform: `rotate(${it.r || 0}deg)`, zIndex: it.z || 1 } }, cuerpo, clip ? h('span', { class: `tb-clip cl-${it.clip || 'pinza'}`, html: clip }) : null);
}
function lienzo(l, alto = altoTotal(l)) {
  const c = conf(); const pared = hex(c.pared, T0.pared);
  const z = h('div', { class: `tb-lienzo fd-${c.fondo} fo-${c.forma} gr-${c.grosor} dj-${c.dibujo}`, style: { height: alto + 'em' } },
    c.luces ? h('div', { class: 'tb-luces', html: adorno('luces', c.luz) + adorno('luces', c.luz) }) : null, l.map(pieza));
  const marco = h('div', { class: 'tb-marco' + (oscuro(pared) ? ' noche' : '') }, z); marco.style.setProperty('--pared', pared); marco.style.setProperty('--reja', hex(c.reja, T0.reja)); return marco;
}
/** Vista chica para el inicio. */
export function miniTablero() {
  const l = piezas(); const ir = () => { location.hash = '#/tablero'; };
  if (!l.length) return h('button', { type: 'button', class: 'now-card tb-invita', onclick: ir }, h('span', { class: 'now-ic' }, icon('ph-push-pin', 24)), h('span', { class: 'grow' }, h('b', { class: 'now-title' }, 'Arma tu tablero'), h('small', { class: 'muted' }, 'Cuelga fotos, metas y frases de lo que quieres lograr.')), icon('chevron', 18));
  return h('button', { type: 'button', class: 'tb-mini', 'aria-label': 'Abrir mi tablero', onclick: ir }, lienzo(l), h('span', { class: 'pond-chip' }, icon('ph-push-pin', 15), conf().titulo));
}

// ───────── pantalla ─────────
export function verTablero(root) {
  let edit = !piezas().length; let sel = null; let arrastre = false;
  const top = h('div', { class: 'tb-top' }); const caja = h('div', { class: 'tb-caja' }); const barra = h('div', { class: 'tb-barra-h', role: 'toolbar', 'aria-label': 'Opciones de la pieza' });
  root.append(h('div', { class: 'page tb' }, top, caja), barra);
  const de = (id) => state.topics.get(id); const maxZ = () => Math.max(0, ...piezas().map((x) => x.z || 0));
  const hueco = (w, alto) => { // primer lugar libre
    const l = piezas(); for (let y = conf().luces ? 92 : 56; y < 4000; y += 44) for (const x of [34, 226, 418, 130, 322]) { if (x + w > W - 16) continue; if (!l.some((i) => i.k !== 'adorno' && x < i.x + i.w + 14 && x + w + 14 > i.x && y < i.y + altoDe(i) + 34 && y + alto + 34 > i.y)) return { x, y }; } return { x: 40, y: 80 };
  };
  const poner = async (x) => { const it = { id: uid(), clip: 'pinza', r: +(Math.random() * 6 - 3).toFixed(1), z: maxZ() + 1, ...x }; Object.assign(it, { ...hueco(it.w, altoDe(it)), ...(x.x != null ? { x: x.x, y: x.y } : {}) }); edit = true; sel = it.id; await guardar(it); requestAnimationFrame(() => caja.querySelector(`[data-id="${it.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })); return it; };
  const mod = (x) => { const it = de(sel); if (it) guardar({ ...it, ...x }); };

  async function fotos(files) {
    let n = 0; for (const f of imageFiles(files)) { try { const b = await compressImage(f, 1000); const bm = await createImageBitmap(b); const ar = clamp(bm.height / bm.width, .5, 1.8); bm.close?.(); const img = await store.putMedia(b); await poner({ k: 'foto', img, ar: +ar.toFixed(3), w: ar < .85 ? 230 : 180, txt: '', marco: 'polaroid', c: '#FFFDF8' }); n++; } catch { toast('No pude leer una de las imágenes'); } }
    if (n) toast(n === 1 ? 'Foto colgada 🌿' : `${n} fotos colgadas 🌿`);
  }
  const elegirFotos = () => { const i = h('input', { type: 'file', accept: 'image/*', multiple: true, onchange: () => fotos(i.files) }); i.click(); };

  function agregar() {
    const op = (ic, t, s, fn) => h('button', { type: 'button', class: 'choice tb-op', onclick: () => { cerrar(); fn(); } }, h('span', { class: 'f-ic c-marca' }, icon(ic, 20)), h('span', {}, h('b', {}, t), h('small', {}, s)));
    const cerrar = modal(h('div', { class: 'stack' }, h('div', { class: 'tb-ops' },
      op('image', 'Mis fotos', 'De tu galería, puedes elegir varias', elegirFotos), op('ph-palette', 'Láminas', 'Dibujos listos para colgar', laminas), op('pencil', 'Nota o frase', 'Con tu letra y color', () => editarTexto({ k: 'nota', txt: '', w: 180, c: '#FFF1B8', letra: 'mano', forma: 'lisa' }, true)),
      op('check', 'Meta', 'Para marcarla cuando la cumplas', () => editarTexto({ k: 'meta', txt: '', fecha: '', w: 190, c: '#D3EBDD', letra: 'mano' }, true)), op('star', 'Puntaje', 'Tu meta PAES y cómo vas', puntajes), op('sparkle', 'Adornos', 'Luces, lazos, hojas, íconos', adornos)),
    h('p', { class: 'muted small', style: { margin: 0 } }, '¿Viste una imagen en internet? Guárdala en tu galería y elígela en «Mis fotos». En el computador también puedes copiarla y pegarla aquí.')), { title: 'Colgar algo' });
  }
  function laminas() { const cerrar = modal(h('div', { class: 'tb-gal' }, Object.entries(LAMINAS).map(([k, [n, s]]) => h('button', { type: 'button', onclick: () => { cerrar(); poner({ k: 'lamina', que: k, w: 170, c: '#FFFDF8' }); } }, h('span', { html: s }), n))), { title: 'Láminas' }); }
  function puntajes() { const cerrar = modal(h('div', { class: 'amb-list' }, PRUEBAS.map((s) => h('button', { type: 'button', class: 'choice', onclick: () => { cerrar(); poner({ k: 'puntaje', s, w: 190, c: '#FFFDF8' }); } }, h('b', {}, NOMBRE[s]), h('small', {}, `Meta ${paes().metasF[s]}`)))), { title: '¿Qué puntaje quieres colgar?' }); }
  function adornos() {
    let v = null; const elegir = (k) => { cerrar(); poner({ k: 'adorno', que: k, w: ADORNOS[k] ? clamp(ADORNOS[k][1] * .8, 90, 260) : 84, r: 0 }); };
    const s = ap.selectorIcono({ valor: null, color: 'coral', alElegir: (k) => { clearTimeout(v); v = setTimeout(() => elegir(k), k.startsWith('e:') ? 500 : 0); } });
    const cerrar = modal(h('div', { class: 'stack' }, h('div', { class: 'tb-gal ad' }, Object.entries(ADORNOS).map(([k, [n]]) => h('button', { type: 'button', onclick: () => elegir(k) }, h('span', { html: adorno(k) }), n))), h('span', { class: 'label' }, 'O cualquier ícono o emoji'), s.el), { title: 'Adornos' });
  }
  const colores = (lista, v, fn) => { const box = h('div', { class: 'swatches' }); const pinta = (x) => { box.innerHTML = ''; lista.forEach((c) => box.append(h('button', { type: 'button', class: 'swatch' + (c === x ? ' on' : ''), style: { background: c }, 'aria-label': 'Color ' + c, onclick: () => { pinta(c); fn(c); } }))); const otro = h('label', { class: 'swatch otro' + (x && !lista.includes(x) ? ' on' : ''), title: 'Otro color', style: x && !lista.includes(x) ? { background: x } : {} }, icon('plus', 15), h('input', { type: 'color', value: hex(x, '#E7A6B4'), 'aria-label': 'Otro color', oninput: (e) => fn(e.target.value), onchange: (e) => { pinta(e.target.value); fn(e.target.value); } })); box.append(otro); }; pinta(v); return box; };
  const chips = (obj, v, fn) => { const box = h('div', { class: 'filter-chips' }); const pinta = (x) => { box.innerHTML = ''; Object.entries(obj).forEach(([k, t]) => box.append(h('button', { type: 'button', class: 'fchip big' + (k === x ? ' on' : ''), 'aria-pressed': String(k === x), onclick: () => { pinta(k); fn(k); } }, t))); }; pinta(v); return box; };
  const campo = (t, k) => h('div', { class: 'field' }, h('span', { class: 'label' }, t), k);

  function editarTexto(it, nuevo = false) {
    const d = { ...it }; const foto = d.k === 'foto', ador = d.k === 'adorno', texto = ['nota', 'meta', 'foto'].includes(d.k); const prev = h('div', { class: 'tb-prev' });
    const pv = () => { prev.innerHTML = ''; const x = pieza({ ...d, x: 0, y: 0, r: 0, txt: d.txt || (d.k === 'nota' ? 'Tu frase' : d.k === 'meta' ? 'Tu meta' : '') }); x.style.left = '0'; x.style.top = '0'; x.style.position = 'relative'; prev.append(x); };
    const s = (k) => (v) => { d[k] = v; pv(); }; pv();
    const cerrar = modal(h('div', { class: 'stack' }, prev,
      texto ? h('label', { class: 'field' }, h('span', { class: 'label' }, foto ? 'Texto debajo de la foto' : d.k === 'meta' ? '¿Qué quieres lograr?' : 'Tu texto'), h(foto ? 'input' : 'textarea', { class: 'input', rows: 3, maxlength: foto ? 40 : 180, value: d.txt || '', placeholder: foto ? 'Opcional' : d.k === 'meta' ? 'Terminar Números con 7 de 10' : 'Una frase que te ayude', oninput: (e) => s('txt')(e.target.value) })) : null,
      d.k === 'meta' ? h('label', { class: 'field' }, h('span', { class: 'label' }, '¿Para cuándo?'), h('input', { class: 'input', maxlength: 30, value: d.fecha || '', placeholder: 'Para fines de marzo', oninput: (e) => s('fecha')(e.target.value) })) : null,
      campo(ador ? 'Color' : 'Color del papel', colores(ador ? ['#D9583A', '#E9A93A', '#6FAF7C', '#2F857A', '#7D9DB5', '#8E7BBE', '#E38AA3', '#FFFFFF', '#3B3A3C'] : PAPELES, d.c, s('c'))),
      ['nota', 'meta'].includes(d.k) ? campo('Letra', chips(LETRA, d.letra || 'mano', s('letra'))) : null,
      d.k === 'nota' ? campo('Tamaño de letra', chips({ 't0.8': 'Chica', t1: 'Normal', 't1.3': 'Grande' }, 't' + (d.tam || 1), (v) => s('tam')(+v.slice(1)))) : null,
      d.k === 'nota' ? campo('Hoja', chips({ lisa: 'Lisa', cuaderno: 'Cuaderno', cuadros: 'Cuadriculada', rasgada: 'Rasgada' }, d.forma || 'lisa', s('forma'))) : null,
      foto ? campo('Marco', chips({ polaroid: 'Instantánea', fino: 'Fino', redondo: 'Redondeado' }, d.marco || 'polaroid', s('marco'))) : null,
      ador ? null : campo('Cómo se cuelga', chips(Object.fromEntries(Object.entries(CLIPS).map(([k, v]) => [k, v[0]])), d.clip || 'pinza', s('clip'))),
      ador ? null : campo('Color del clip', colores(['#D9AE7C', '#2F3136', '#D9583A', '#E9A93A', '#6FAF7C', '#7D9DB5', '#E38AA3', '#FFFFFF'], d.clipC, s('clipC'))),
      btn(nuevo ? 'Colgar' : 'Guardar', { cls: 'primary wide', icon: 'check', onClick: () => { if (['nota', 'meta'].includes(d.k) && !(d.txt || '').trim()) { toast('Escribe algo primero'); return; } cerrar(); if (nuevo) poner(d); else guardar({ ...de(d.id), ...d, x: de(d.id).x, y: de(d.id).y }); } })), { title: nuevo ? (d.k === 'meta' ? 'Nueva meta' : 'Nueva nota') : 'Editar' });
  }
  function fondo() {
    const c = conf(); const vista = h('div', { class: 'tb-vista' }); const ver = () => { vista.replaceChildren(lienzo(piezas().slice(0, 6), 470)); }; const dejar = store.subscribe(ver); ver(); modal(h('div', { class: 'stack' }, vista, h('label', { class: 'field' }, h('span', { class: 'label' }, 'Nombre'), h('input', { class: 'input', maxlength: 28, value: c.titulo, onchange: (e) => setConf({ titulo: e.target.value.trim() || T0.titulo }) })),
      campo('Tipo', chips(FONDOS, c.fondo, (v) => setConf({ fondo: v }))), campo('Color de la pared', colores(PAREDES, c.pared, (v) => setConf({ pared: v }))), campo('Diseño de la pared', chips(DIBUJOS, c.dibujo, (v) => setConf({ dibujo: v }))), campo('Forma de la rejilla', chips(FORMAS, c.forma, (v) => setConf({ forma: v, fondo: 'rejilla' }))), campo('Grosor', chips(GROSOR, c.grosor, (v) => setConf({ grosor: v }))), campo('Color de la rejilla', colores(REJAS, c.reja, (v) => setConf({ reja: v }))),
      h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: c.luces, onchange: (e) => setConf({ luces: e.target.checked }) }), h('span', {}, 'Luces arriba')), campo('Color de las luces', chips(LUCES, c.luz, (v) => setConf({ luz: v, luces: true })))), { title: 'Fondo y rejilla', onClose: () => dejar() });
  }
  async function base() {
    for (const x of [{ k: 'lamina', que: 'koi', x: 40, y: 96, w: 176, r: -2.5 }, { k: 'meta', txt: 'Química y Farmacia en la UC', fecha: 'Admisión 2028', x: 238, y: 102, w: 204, r: 1.5, c: '#D3EBDD', letra: 'mano' }, { k: 'lamina', que: 'titulo', x: 462, y: 100, w: 150, r: 2.5, clip: 'metal' }, { k: 'puntaje', s: 'M1', x: 240, y: 366, w: 196, r: -1, clip: 'washi' }, { k: 'nota', txt: 'Un paso chico, repetido, llega lejos', x: 54, y: 384, w: 156, r: 2, c: '#FFF1B8', letra: 'mano', clip: 'chinche' }, { k: 'lamina', que: 'escritorio', x: 452, y: 352, w: 158, r: -2 }, { k: 'adorno', que: 'guirnalda', x: 160, y: 596, w: 340, r: 0 }, { k: 'adorno', que: 'ramita', x: 548, y: 590, w: 74, r: 14 }, { k: 'adorno', que: 'koi', x: 52, y: 594, w: 110, r: -18 }]) await guardar({ id: uid(), clip: 'pinza', ...(x.k === 'adorno' ? {} : { c: '#FFFDF8' }), z: maxZ() + 1, ...x });
    edit = true; toast('Listo. Muévelo, cámbialo o bórralo a tu gusto 🌿'); pinta();
  }

  function pinta() {
    if (arrastre) return; const l = piezas(); if (sel && !l.some((x) => x.id === sel)) sel = null;
    top.replaceChildren(h('h1', { class: 'grow' }, conf().titulo), h('div', { class: 'row gap wrap' }, btn('Colgar algo', { cls: 'primary', icon: 'plus', onClick: agregar }), iconBtn('brush', 'Fondo y colores', fondo), l.length ? btn(edit ? 'Listo' : 'Mover y editar', { cls: edit ? 'soft' : 'ghost', icon: edit ? 'check' : 'edit', onClick: () => { edit = !edit; sel = null; pinta(); } }) : null));
    const z = lienzo(l); z.classList.toggle('editando', edit); caja.replaceChildren(z);
    if (!l.length) z.append(h('div', { class: 'tb-vacio' }, h('p', {}, 'Este espacio es tuyo. Cuelga lo que quieres lograr y lo que te hace bien.'), btn('Partir con un ejemplo', { cls: 'primary', icon: 'sparkle', onClick: base })));
    marcar();
  }
  function marcar() {
    caja.querySelectorAll('.tb-p').forEach((e) => { e.classList.toggle('sel', edit && e.dataset.id === sel); e.querySelector('.tb-asa')?.remove(); if (edit && e.dataset.id === sel) e.append(h('span', { class: 'tb-asa', 'aria-hidden': 'true' }, icon('refresh', 15))); e.tabIndex = 0; });
    const it = edit && sel ? de(sel) : null; barra.replaceChildren(); barra.classList.toggle('on', !!it); if (!it) return;
    const b = (i, t, fn) => h('button', { type: 'button', class: 'icon-btn', title: t, 'aria-label': t, onclick: fn }, typeof i === 'string' && i.length > 2 ? icon(i, 20) : h('b', {}, i));
    barra.append(b('−', 'Más chico', () => mod({ w: clamp(Math.round(de(sel).w * .9), 50, 600) })), b('+', 'Más grande', () => mod({ w: clamp(Math.round(de(sel).w * 1.1), 50, 600) })), b('undo', 'Girar a la izquierda', () => mod({ r: (de(sel).r || 0) - 4 })), b('refresh', 'Girar a la derecha', () => mod({ r: (de(sel).r || 0) + 4 })), b('layers', 'Traer adelante', () => mod({ z: maxZ() + 1 })),
      b('palette', it.k === 'lamina' || it.k === 'puntaje' || it.k === 'adorno' ? 'Colores' : 'Texto y colores', () => editarTexto(de(sel))), b('copy', 'Duplicar', () => { const o = de(sel); poner({ ...o, id: uid(), x: clamp(o.x + 24, 0, W - o.w), y: o.y + 24, z: maxZ() + 1 }); }), b('trash', 'Quitar', async () => { const id = sel; if (de(id).k === 'foto' && !(await confirmDialog('¿Quitar esta foto del tablero?', { ok: 'Quitar', danger: true }))) return; sel = null; await guardar({ ...de(id), deleted: true }); }));
  }
  // mover, girar y agrandar con el dedo
  let g = null;
  const punto = (e) => { const r = caja.querySelector('.tb-lienzo').getBoundingClientRect(); const u = r.width / W; return [(e.clientX - r.left) / u, (e.clientY - r.top) / u]; };
  caja.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.tb-p'); if (!edit) return; if (!el) { if (sel) { sel = null; marcar(); } return; }
    const asa = e.target.closest('.tb-asa'); if (sel !== el.dataset.id) { sel = el.dataset.id; marcar(); } const it = de(sel); const [x, y] = punto(e);
    g = { el, it: { ...it }, x, y, asa: !!asa, m: false }; if (asa) { const cx = it.x + it.w / 2, cy = it.y; g.cx = cx; g.cy = cy; g.d0 = Math.hypot(x - cx, y - cy) || 1; g.a0 = Math.atan2(y - cy, x - cx); } el.setPointerCapture?.(e.pointerId); e.preventDefault();
  });
  caja.addEventListener('pointermove', (e) => {
    if (!g) return; const [x, y] = punto(e); if (!g.m && Math.hypot(x - g.x, y - g.y) < 4) return; g.m = true; arrastre = true;
    if (g.asa) { const k = Math.hypot(x - g.cx, y - g.cy) / g.d0; const w = clamp(g.it.w * k, 50, 600); g.n = { w: Math.round(w), x: Math.round(g.cx - w / 2), r: Math.round(((g.it.r || 0) + (Math.atan2(y - g.cy, x - g.cx) - g.a0) * 180 / Math.PI) * 10) / 10 }; g.el.style.width = g.n.w + 'em'; g.el.style.left = g.n.x + 'em'; g.el.style.transform = `rotate(${g.n.r}deg)`; } else { g.n = { x: Math.round(clamp(g.it.x + x - g.x, -g.it.w * .3, W - g.it.w * .7)), y: Math.round(clamp(g.it.y + y - g.y, 6, 6000)) }; g.el.style.left = g.n.x + 'em'; g.el.style.top = g.n.y + 'em'; }
  });
  const fin = () => { if (!g) return; const x = g; g = null; arrastre = false; if (x.n) guardar({ ...x.it, ...x.n }); };
  caja.addEventListener('pointerup', fin); caja.addEventListener('pointercancel', fin);
  caja.addEventListener('dblclick', (e) => { const el = e.target.closest('.tb-p'); if (edit && el) editarTexto(de(el.dataset.id)); });
  const abrir = (id) => { const it = de(id); if (!it) return; if (it.k === 'meta') { guardar({ ...it, hecha: !it.hecha }); if (!it.hecha) toast('¡Meta cumplida! 🌸'); } else if (it.k === 'puntaje') location.hash = '#/ruta?v=ensayos'; else if (it.k === 'foto') { const im = h('img', { class: 'tb-grande', alt: it.txt || 'Foto' }); store.mediaURL(it.img).then((u) => { if (u) im.src = u; }); modal(h('div', { class: 'stack' }, im), { title: it.txt || ' ' }); } };
  caja.addEventListener('click', (e) => { const el = e.target.closest('.tb-p'); if (!edit && el) abrir(el.dataset.id); });
  const tecla = (e) => {
    if (document.querySelector('.overlay') || e.target.matches('input,textarea,select')) return; const f = document.activeElement?.closest?.('.tb-p');
    if (!edit) { if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(f.dataset.id); } return; }
    if (f && e.key === 'Enter') { sel = f.dataset.id; marcar(); return; } const it = sel && de(sel); if (!it) return; const P = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (P) { e.preventDefault(); mod({ x: it.x + P[0], y: Math.max(6, it.y + P[1]) }); } else if (e.key === 'Escape') { sel = null; marcar(); } else if (e.key === 'Delete') barra.lastChild?.click();
  };
  const pegar = (e) => { const l = imagesFromClipboard(e); if (l.length && !document.querySelector('.overlay')) { e.preventDefault(); fotos(l); } };
  const sobre = (e) => e.preventDefault(); const soltar = (e) => { e.preventDefault(); fotos(e.dataTransfer?.files); };
  document.addEventListener('keydown', tecla); document.addEventListener('paste', pegar); caja.addEventListener('dragover', sobre); caja.addEventListener('drop', soltar);
  pinta(); const off = store.subscribe(pinta);
  return () => { off(); document.removeEventListener('keydown', tecla); document.removeEventListener('paste', pegar); };
}
