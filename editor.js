// Editor de notas: 4 formatos, LaTeX con vista previa, imágenes por pegado o arrastre y oclusión de imagen.
import { h, icon, btn, iconBtn, toast, confirmDialog, debounce } from './ui.js';
import * as store from './store.js';
import { renderRich, renderFace, hydrate, clozeNumbers } from './render.js';
import { storeImage, imageFiles, imagesFromClipboard, pickImage } from './images.js';

const TYPES = [
  { id: 'basic', label: 'Básica', icon: 'cards', hint: 'Frente y reverso.' },
  { id: 'reversed', label: 'Invertida', icon: 'refresh', hint: 'Crea dos tarjetas: frente → reverso y reverso → frente.' },
  { id: 'cloze', label: 'Texto oculto', icon: 'cloze', hint: 'Selecciona palabras o fórmulas y ocúltalas con [ … ]. Cada número es una tarjeta.' },
  { id: 'image', label: 'Imagen oculta', icon: 'image', hint: 'Sube una imagen y dibuja recuadros para tapar partes. Cada recuadro es una tarjeta.' },
];

// ───────── utilidades de textarea ─────────
function fire(ta) { ta.dispatchEvent(new Event('input', { bubbles: true })); }

function insertAt(ta, text) {
  ta.focus();
  ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
  fire(ta);
}

function wrapSel(ta, before, after, placeholder = '') {
  ta.focus();
  const s = ta.selectionStart; const e = ta.selectionEnd;
  const sel = ta.value.slice(s, e) || placeholder;
  ta.setRangeText(before + sel + after, s, e, 'end');
  ta.setSelectionRange(s + before.length, s + before.length + sel.length);
  fire(ta);
}

// ───────── símbolos de Matemática y Ciencias ─────────
// § = texto seleccionado · ▯ = donde queda el cursor. Si no estás dentro de $…$, se agrega solo.
const SYMBOLS = [
  { label: 'a⁄b', title: 'Fracción', tex: '\\frac{§}{▯}', empty: '\\frac{▯}{}' },
  { label: '√x', title: 'Raíz cuadrada', tex: '\\sqrt{§▯}' },
  { label: 'ⁿ√x', title: 'Raíz n-ésima', tex: '\\sqrt[▯]{§}' },
  { label: 'x²', title: 'Exponente', tex: '§^{▯}', empty: 'x^{▯}' },
  { label: 'xₙ', title: 'Subíndice (H₂O, v₀)', tex: '§_{▯}', empty: '_{▯}' },
  { label: '→', title: 'Flecha (reacción)', tex: '\\rightarrow ' },
  { label: '⇌', title: 'Equilibrio químico', tex: '\\rightleftharpoons ' },
  { label: 'Δ', title: 'Delta (variación)', tex: '\\Delta ' },
  { label: '°', title: 'Grados (°C, ángulos)', tex: '^{\\circ}' },
  { label: '·', title: 'Multiplicación (punto)', tex: '\\cdot ' },
  { label: '×', title: 'Por', tex: '\\times ' },
  { label: '±', title: 'Más o menos', tex: '\\pm ' },
  { label: '≤', title: 'Menor o igual', tex: '\\leq ' },
  { label: '≥', title: 'Mayor o igual', tex: '\\geq ' },
  { label: '≠', title: 'Distinto', tex: '\\neq ' },
  { label: '≈', title: 'Aproximadamente', tex: '\\approx ' },
  { label: 'π', title: 'Pi', tex: '\\pi ' },
  { label: 'λ', title: 'Lambda (longitud de onda)', tex: '\\lambda ' },
  { label: 'μ', title: 'Mu (micro)', tex: '\\mu ' },
  { label: 'Ω', title: 'Ohm', tex: '\\Omega ' },
  { label: 'v⃗', title: 'Vector', tex: '\\vec{§▯}' },
  { label: '|x|', title: 'Valor absoluto', tex: '\\lvert §▯ \\rvert' },
  { label: '∞', title: 'Infinito', tex: '\\infty ' },
];

/** ¿La posición está dentro de una fórmula $…$ o $$…$$? */
function isInMath(text, pos) {
  let inline = false; let display = false;
  for (let i = 0; i < pos; i++) {
    if (text[i] === '\\') { i++; continue; }
    if (text[i] === '$') {
      if (text[i + 1] === '$' && i + 1 < pos) { display = !display; i++; } else if (!display) inline = !inline;
    }
  }
  return inline || display;
}

function insertSymbol(ta, sym) {
  const s = ta.selectionStart; const e = ta.selectionEnd;
  const sel = ta.value.slice(s, e);
  let body = (sel ? sym.tex : (sym.empty || sym.tex)).replace('§', sel);
  let math = isInMath(ta.value, s);
  let start = s;
  // justo después de una fórmula ($…$|): se continúa dentro de ella en vez de abrir otra
  if (!math && s > 1 && ta.value[s - 1] === '$' && ta.value[s - 2] !== '$' && ta.value[s - 2] !== '\\' && isInMath(ta.value, s - 1)) { math = true; start = s - 1; }
  if (!math) body = body.trimEnd();
  const caret = body.indexOf('▯');
  body = body.replace('▯', '');
  const pre = math ? '' : '$';
  const text = pre + body + (math ? '' : '$') + (start < s ? '$' : '');
  ta.focus();
  ta.setRangeText(text, start, e, 'end');
  // con casilla (▯) el cursor queda dentro; sin casilla, sale de la fórmula para seguir escribiendo
  const pos = caret >= 0 ? start + pre.length + caret : start + text.length;
  ta.setSelectionRange(pos, pos);
  fire(ta);
}

/** Salta a la siguiente casilla vacía {} de la fórmula o sale de ella (Tab o botón ⇥). */
function nextSlot(ta) {
  const v = ta.value; const p = ta.selectionEnd;
  if (!isInMath(v, p)) return false;
  let end = p;
  while (end < v.length && !(v[end] === '$' && v[end - 1] !== '\\')) end++;
  const empty = v.indexOf('{}', p);
  let pos;
  if (empty >= 0 && empty < end) pos = empty + 1;
  else {
    const close = v.indexOf('}', p);
    pos = close >= 0 && close < end ? close + 1 : Math.min(v.length, end + (v[end + 1] === '$' ? 2 : 1));
    if (v[pos] === '$' && pos === end) pos = Math.min(v.length, end + (v[end + 1] === '$' ? 2 : 1)); // nada más que llenar: sale
  }
  ta.focus();
  ta.setSelectionRange(pos, pos);
  return true;
}

function symbolBar(ta) {
  const next = h('button', { class: 'sym next', type: 'button', title: 'Siguiente casilla o salir de la fórmula (Tab)', 'aria-label': 'Siguiente casilla' }, '⇥');
  next.addEventListener('pointerdown', (e) => e.preventDefault());
  next.addEventListener('click', () => nextSlot(ta));
  return h('div', { class: 'sym-bar', role: 'toolbar', 'aria-label': 'Símbolos' }, next,
    SYMBOLS.map((sym) => {
      const b = h('button', { class: 'sym', type: 'button', title: sym.title || sym.label, 'aria-label': sym.title || sym.label }, sym.label);
      b.addEventListener('pointerdown', (e) => e.preventDefault()); // no quita el foco del texto
      b.addEventListener('click', () => insertSymbol(ta, sym));
      return b;
    }));
}

async function insertImages(ta, files) {
  if (!files.length) return;
  for (const f of files) {
    try {
      const id = await storeImage(f);
      insertAt(ta, `![](media:${id})`);
    } catch (err) { toast('No se pudo agregar la imagen'); console.error(err); }
  }
}

/** Campo de texto enriquecido con barra de herramientas y vista previa opcional. */
function richField({ label, value = '', rows = 4, placeholder = '', preview = true, cloze = false, onInput }) {
  const ta = h('textarea', { class: 'input rich', rows, placeholder, spellcheck: 'true' });
  ta.value = value;
  const prev = preview ? h('div', { class: 'rich-preview prose' }) : null;
  const update = async () => {
    if (prev) {
      prev.innerHTML = renderRich(ta.value) || '<span class="muted">La vista previa aparece aquí.</span>';
      await hydrate(prev);
    }
  };
  const later = debounce(update, 120);
  ta.addEventListener('input', () => { later(); if (onInput) onInput(); });

  const addCloze = (same) => {
    const nums = clozeNumbers(ta.value);
    const n = nums.length ? (same ? Math.max(...nums) : Math.max(...nums) + 1) : 1;
    if (ta.selectionStart === ta.selectionEnd) { toast('Primero selecciona la palabra o fórmula que quieres ocultar'); return; }
    wrapSel(ta, `{{c${n}::`, '}}');
  };

  ta.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Tab' && !e.shiftKey && !mod && nextSlot(ta)) { e.preventDefault(); return; }
    if (mod && !e.shiftKey && e.key.toLowerCase() === 'b') { e.preventDefault(); wrapSel(ta, '**', '**', 'texto'); }
    else if (mod && !e.shiftKey && e.key.toLowerCase() === 'i') { e.preventDefault(); wrapSel(ta, '*', '*', 'texto'); }
    else if (mod && !e.shiftKey && e.key.toLowerCase() === 'm') { e.preventDefault(); wrapSel(ta, '$', '$', 'x^2'); }
    else if (cloze && mod && e.shiftKey && e.key.toLowerCase() === 'c') { e.preventDefault(); addCloze(e.altKey); }
  });
  ta.addEventListener('paste', (e) => {
    const files = imagesFromClipboard(e);
    if (files.length) { e.preventDefault(); e.stopPropagation(); insertImages(ta, files); }
  });
  const onDrop = (e) => {
    const files = imageFiles(e.dataTransfer && e.dataTransfer.files);
    if (files.length) { e.preventDefault(); e.stopPropagation(); insertImages(ta, files); }
    wrapEl.classList.remove('dragging');
  };
  const onDrag = (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); wrapEl.classList.add('dragging'); } };

  const tools = h('div', { class: 'toolbar' },
    iconBtn('bold', 'Negrita (Ctrl+B)', () => wrapSel(ta, '**', '**', 'texto'), 'sm'),
    iconBtn('italic', 'Cursiva (Ctrl+I)', () => wrapSel(ta, '*', '*', 'texto'), 'sm'),
    iconBtn('highlight', 'Resaltar', () => wrapSel(ta, '==', '==', 'texto'), 'sm'),
    h('button', { class: 'tool-txt', type: 'button', title: 'Fórmula en línea (Ctrl+M)', onclick: () => wrapSel(ta, '$', '$', 'x^2') }, '$x$'),
    h('button', { class: 'tool-txt', type: 'button', title: 'Fórmula centrada', onclick: () => wrapSel(ta, '$$', '$$', '\\frac{a}{b}') }, '$$'),
    iconBtn('image', 'Agregar imagen (también puedes pegar o arrastrar)', async () => { const f = await pickImage(); if (f) insertImages(ta, [f]); }, 'sm'),
    cloze ? h('span', { class: 'tool-sep' }) : null,
    cloze ? h('button', { class: 'btn soft sm', type: 'button', title: 'Ocultar selección como tarjeta nueva (Ctrl+Shift+C)', onclick: () => addCloze(false) }, icon('cloze', 16), h('span', {}, 'Ocultar [ … ]')) : null,
    cloze ? h('button', { class: 'btn ghost sm', type: 'button', title: 'Ocultar en la misma tarjeta que el último (Ctrl+Alt+Shift+C)', onclick: () => addCloze(true) }, h('span', {}, '+ misma tarjeta')) : null);

  const wrapEl = h('div', { class: 'rich-field', ondragover: onDrag, ondragleave: () => wrapEl.classList.remove('dragging'), ondrop: onDrop },
    label ? h('label', { class: 'label' }, label) : null, tools, symbolBar(ta), ta, prev);
  wrapEl.addEventListener('focusin', () => {
    document.querySelectorAll('.rich-field.active').forEach((x) => { if (x !== wrapEl) x.classList.remove('active'); });
    wrapEl.classList.add('active');
  });
  update();
  return {
    el: wrapEl, ta,
    get value() { return ta.value; },
    set value(v) { ta.value = v; update(); },
    focus: () => ta.focus(),
  };
}

// ───────── editor de oclusión de imagen ─────────
function occlusionEditor(note, onChange) {
  const st = { image: note.image || null, rects: (note.rects || []).map((r) => ({ ...r })), mode: note.ioMode || 'all', sel: null };
  const root = h('div', { class: 'io-editor' });

  const setImage = async (file) => {
    try {
      st.image = await storeImage(file);
      st.rects = []; st.sel = null;
      draw(); onChange();
    } catch (e) { toast('No se pudo cargar la imagen'); console.error(e); }
  };

  const draw = async () => {
    root.innerHTML = '';
    if (!st.image) {
      const zone = h('div', { class: 'dropzone', tabindex: '0', onclick: async () => { const f = await pickImage(); if (f) setImage(f); } },
        icon('image', 34), h('p', {}, h('b', {}, 'Arrastra una imagen aquí'), ' o pégala con Ctrl+V'), h('span', { class: 'muted' }, 'o toca para elegir un archivo'));
      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragging'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('dragging'));
      zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('dragging'); const f = imageFiles(e.dataTransfer.files)[0]; if (f) setImage(f); });
      root.append(zone);
      return;
    }
    const img = h('img', { class: 'io-img', alt: '', draggable: 'false' });
    const layer = h('div', { class: 'io-layer edit' });
    const stage = h('div', { class: 'io-stage' }, img, layer);
    const url = await store.mediaURL(st.image);
    if (url) img.src = url;

    const paint = () => {
      layer.innerHTML = '';
      st.rects.forEach((r, i) => {
        const box = h('div', {
          class: 'io-rect' + (st.sel === r.id ? ' sel' : ''),
          style: { left: r.x * 100 + '%', top: r.y * 100 + '%', width: r.w * 100 + '%', height: r.h * 100 + '%' },
        }, h('span', {}, i + 1));
        box.addEventListener('pointerdown', (e) => startMove(e, r));
        layer.append(box);
      });
      count.textContent = st.rects.length ? `${st.rects.length} ${st.rects.length === 1 ? 'recuadro' : 'recuadros'} = ${st.rects.length} ${st.rects.length === 1 ? 'tarjeta' : 'tarjetas'}` : 'Dibuja recuadros sobre la imagen arrastrando el dedo o el mouse.';
      delBtn.disabled = !st.sel;
    };
    const frac = (e) => {
      const b = stage.getBoundingClientRect();
      return { x: Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y: Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)) };
    };
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.io-rect')) return;
      e.preventDefault();
      stage.setPointerCapture(e.pointerId);
      const p = frac(e);
      const temp = h('div', { class: 'io-rect drawing' });
      layer.append(temp);
      drag = { kind: 'new', x0: p.x, y0: p.y, temp };
    });
    const startMove = (e, r) => {
      e.preventDefault(); e.stopPropagation();
      st.sel = r.id; paint();
      stage.setPointerCapture(e.pointerId);
      const p = frac(e);
      drag = { kind: 'move', r, dx: p.x - r.x, dy: p.y - r.y, moved: false };
    };
    stage.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const p = frac(e);
      if (drag.kind === 'new') {
        const x = Math.min(drag.x0, p.x); const y = Math.min(drag.y0, p.y);
        Object.assign(drag.temp.style, { left: x * 100 + '%', top: y * 100 + '%', width: Math.abs(p.x - drag.x0) * 100 + '%', height: Math.abs(p.y - drag.y0) * 100 + '%' });
      } else {
        drag.r.x = Math.min(1 - drag.r.w, Math.max(0, p.x - drag.dx));
        drag.r.y = Math.min(1 - drag.r.h, Math.max(0, p.y - drag.dy));
        drag.moved = true;
        const el = layer.querySelector('.io-rect.sel');
        if (el) Object.assign(el.style, { left: drag.r.x * 100 + '%', top: drag.r.y * 100 + '%' });
      }
    });
    const end = (e) => {
      if (!drag) return;
      if (drag.kind === 'new') {
        const p = frac(e);
        const w = Math.abs(p.x - drag.x0); const hh = Math.abs(p.y - drag.y0);
        drag.temp.remove();
        if (w > 0.012 && hh > 0.012) {
          const r = { id: 'r' + store.uid().slice(0, 8), x: Math.min(drag.x0, p.x), y: Math.min(drag.y0, p.y), w, h: hh };
          st.rects.push(r); st.sel = r.id; onChange();
        } else st.sel = null;
      } else if (drag.moved) onChange();
      drag = null;
      paint();
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);

    const count = h('span', { class: 'muted' });
    const delBtn = btn('Borrar recuadro', { icon: 'trash', cls: 'ghost sm', onClick: () => { st.rects = st.rects.filter((r) => r.id !== st.sel); st.sel = null; paint(); onChange(); } });
    const seg = h('div', { class: 'seg small' },
      [['all', 'Tapar todo, adivinar uno'], ['one', 'Tapar solo uno']].map(([m, l]) => h('button', {
        class: st.mode === m ? 'on' : '', type: 'button',
        onclick: (e) => { st.mode = m; seg.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); onChange(); },
      }, l)));
    root.append(
      h('div', { class: 'io-tools' }, seg,
        h('div', { class: 'row gap wrap' },
          btn('Deshacer', { icon: 'undo', cls: 'ghost sm', onClick: () => { st.rects.pop(); st.sel = null; paint(); onChange(); } }),
          delBtn,
          btn('Cambiar imagen', { icon: 'image', cls: 'ghost sm', onClick: async () => { const f = await pickImage(); if (f) setImage(f); } }))),
      stage, h('p', { class: 'io-count' }, count));
    paint();
  };

  const keyDel = (e) => {
    if (!st.sel || /input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); st.rects = st.rects.filter((r) => r.id !== st.sel); st.sel = null; draw(); onChange(); }
  };
  draw();
  return {
    el: root,
    get value() { return { image: st.image, rects: st.rects.map(({ id, x, y, w, h: hh }) => ({ id, x, y, w, h: hh })), ioMode: st.mode }; },
    pasteImage: (file) => setImage(file),
    keyDel,
  };
}

// ───────── etiquetas ─────────
function tagField(initial, onChange) {
  let tags = [...(initial || [])];
  const chips = h('div', { class: 'tag-chips' });
  const input = h('input', { class: 'tag-input', placeholder: tags.length ? '' : '#ErrorDeEnsayo, #FórmulaClave…', enterkeyhint: 'done', autocomplete: 'off', 'aria-label': 'Nueva etiqueta' });
  const sugg = h('div', { class: 'tag-sugg' });
  const has = (t) => tags.some((x) => x.toLowerCase() === t.toLowerCase());
  const paintSugg = () => {
    const q = store.normTag(input.value).toLowerCase();
    const pool = [...new Set([...store.PRESET_TAGS, ...store.allTags().map(([t]) => t)])].filter((t) => !has(t) && (!q || t.toLowerCase().includes(q)));
    sugg.innerHTML = '';
    pool.slice(0, 12).forEach((t) => {
      const b = h('button', { type: 'button', class: 'tag-chip ghost' }, '#' + t);
      b.addEventListener('pointerdown', (e) => e.preventDefault());
      b.addEventListener('click', () => add(t));
      sugg.append(b);
    });
  };
  const paint = () => {
    chips.innerHTML = '';
    for (const t of tags) {
      chips.append(h('span', { class: 'tag-chip' }, '#' + t,
        h('button', { type: 'button', class: 'tag-x', 'aria-label': 'Quitar ' + t, onclick: () => { tags = tags.filter((x) => x !== t); paint(); onChange(); } }, icon('x', 12))));
    }
    input.placeholder = tags.length ? 'Agregar…' : '#ErrorDeEnsayo, #FórmulaClave…';
    paintSugg();
  };
  const add = (raw) => {
    const t = store.normTag(raw);
    input.value = '';
    if (t && !has(t)) { tags.push(t); onChange(); }
    paint();
  };
  input.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ',' || e.key === ' ') && input.value.trim()) { e.preventDefault(); add(input.value); }
    else if (e.key === 'Backspace' && !input.value && tags.length) { tags.pop(); paint(); onChange(); }
  });
  input.addEventListener('input', () => { if (/[,\s]$/.test(input.value)) add(input.value); else paintSugg(); });
  input.addEventListener('blur', () => { if (input.value.trim()) add(input.value); });
  paint();
  const el = h('div', { class: 'field' }, h('span', { class: 'label' }, 'Etiquetas'),
    h('div', { class: 'tag-box', onclick: (e) => { if (e.target === e.currentTarget || e.target === chips) input.focus(); } }, chips, input), sugg);
  return {
    el,
    get value() { return [...tags]; },
    set value(v) { tags = [...(v || [])]; paint(); },
  };
}

// ───────── vista del editor ─────────
function folderOptions(selected) {
  const out = [];
  const walk = (parent, depth) => {
    for (const f of store.childrenOf(parent)) {
      out.push(h('option', { value: f.id, selected: f.id === selected }, `${'\u2003'.repeat(depth)}${f.name}`));
      walk(f.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

export function openEditor(root, { noteId = null, folderId = null } = {}) {
  const existing = noteId ? store.state.notes.get(noteId) : null;
  if (noteId && (!existing || existing.deleted)) {
    root.innerHTML = '';
    root.append(h('div', { class: 'page narrow' }, h('p', {}, 'Esta tarjeta ya no existe.'), btn('Volver al inicio', { cls: 'primary', onClick: () => { location.hash = '#/'; } })));
    return () => {};
  }
  let type = existing ? existing.type : (localStorage.getItem('hojas.lastType') || 'basic');
  let folder = existing ? existing.folderId : (folderId || localStorage.getItem('hojas.lastFolder') || store.childrenOf(null)[0]?.id || '');
  if (folder && !store.state.folders.get(folder)) folder = store.childrenOf(null)[0]?.id || '';
  let dirty = false;
  let starred = existing ? !!existing.starred : false;
  let previewSide = 'front';
  let previewIdx = 0;
  const mark = () => { dirty = true; refreshPreview(); };

  // campos
  let fFront; let fBack; let fText; let fExtra; let fTitle; let fIoExtra; let io;
  const buildFields = () => {
    const n = existing || {};
    fFront = richField({ label: 'Frente', value: n.front || '', rows: 3, placeholder: 'Pregunta, término o fórmula…', onInput: mark });
    fBack = richField({ label: 'Reverso', value: n.back || '', rows: 4, placeholder: 'Respuesta…', onInput: mark });
    fText = richField({ label: 'Texto', value: n.text || '', rows: 6, preview: false, cloze: true, placeholder: 'Escribe el párrafo, selecciona lo que quieres ocultar y toca «Ocultar [ … ]».', onInput: mark });
    fExtra = richField({ label: 'Extra (se ve al voltear)', value: n.extra || '', rows: 2, placeholder: 'Notas, fuente, mnemotecnia…', onInput: mark });
    fTitle = richField({ label: 'Pregunta (opcional)', value: n.type === 'image' ? n.front || '' : '', rows: 2, placeholder: '¿Qué estructura es?', onInput: mark });
    fIoExtra = richField({ label: 'Extra (se ve al voltear)', value: n.type === 'image' ? n.extra || '' : '', rows: 2, onInput: mark });
    io = occlusionEditor(n.type === 'image' ? n : {}, mark);
  };
  buildFields();
  const fTags = tagField(existing ? existing.tags : JSON.parse(localStorage.getItem('hojas.lastTags') || '[]'), () => { dirty = true; });
  const starBtn = h('button', { type: 'button', class: 'star-toggle', title: 'Marcar como crítica / frecuente', 'aria-pressed': String(starred) });
  const paintStar = () => {
    starBtn.innerHTML = '';
    starBtn.classList.toggle('on', starred);
    starBtn.setAttribute('aria-pressed', String(starred));
    starBtn.append(icon(starred ? 'starFill' : 'star', 18), h('span', {}, starred ? 'Crítica / frecuente' : 'Marcar como crítica'));
  };
  starBtn.addEventListener('click', () => { starred = !starred; dirty = true; paintStar(); });
  paintStar();

  const collect = () => {
    const base = existing ? { ...existing } : {};
    const note = { ...base, type, folderId: folder, tags: fTags.value, starred };
    if (type === 'basic' || type === 'reversed') Object.assign(note, { front: fFront.value, back: fBack.value });
    else if (type === 'cloze') Object.assign(note, { text: fText.value, extra: fExtra.value });
    else Object.assign(note, { front: fTitle.value, extra: fIoExtra.value, ...io.value });
    return note;
  };

  // vista previa
  const pvBody = h('div', { class: 'pv-face prose' });
  const pvInfo = h('span', { class: 'muted' });
  const pvSel = h('div', { class: 'pv-cards' });
  const pvTabs = h('div', { class: 'seg small' },
    [['front', 'Frente'], ['back', 'Reverso']].map(([s, l]) => h('button', {
      type: 'button', class: s === previewSide ? 'on' : '',
      onclick: (e) => { previewSide = s; pvTabs.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); refreshPreview(); },
    }, l)));
  const refreshPreview = debounce(async () => {
    const note = collect();
    const ords = store.desiredOrds(note);
    previewIdx = Math.min(previewIdx, Math.max(0, ords.length - 1));
    pvInfo.textContent = ords.length ? `Se ${ords.length === 1 ? 'creará 1 tarjeta' : `crearán ${ords.length} tarjetas`}` : 'Aún no hay tarjetas';
    pvSel.innerHTML = '';
    if (ords.length > 1) {
      ords.forEach((o, i) => pvSel.append(h('button', { type: 'button', class: 'chip' + (i === previewIdx ? ' on' : ''), onclick: () => { previewIdx = i; refreshPreview(); } }, String(i + 1))));
    }
    pvBody.innerHTML = ords.length ? renderFace(note, { ord: ords[previewIdx] }, previewSide) : '<p class="muted">La vista previa aparecerá cuando la tarjeta tenga contenido.</p>';
    await hydrate(pvBody);
  }, 150);

  // tipo
  const hint = h('p', { class: 'type-hint' });
  const fieldsBox = h('div', { class: 'fields' });
  const typeSeg = h('div', { class: 'type-seg' });
  const renderType = () => {
    typeSeg.innerHTML = '';
    for (const t of TYPES) {
      typeSeg.append(h('button', {
        type: 'button', class: 'type-opt' + (t.id === type ? ' on' : ''), disabled: !!existing && t.id !== type,
        title: existing && t.id !== type ? 'El formato no se puede cambiar en una tarjeta ya creada' : t.hint,
        onclick: () => { type = t.id; localStorage.setItem('hojas.lastType', type); renderType(); refreshPreview(); },
      }, icon(t.icon, 18), h('span', {}, t.label)));
    }
    hint.textContent = TYPES.find((t) => t.id === type).hint;
    fieldsBox.innerHTML = '';
    if (type === 'basic' || type === 'reversed') fieldsBox.append(fFront.el, fBack.el);
    else if (type === 'cloze') fieldsBox.append(fText.el, h('p', { class: 'muted small' }, 'Tip: {{c1::respuesta::pista}} muestra una pista en el hueco. Funciona con fórmulas: {{c1::$E=mc^2$}}.'), fExtra.el);
    else fieldsBox.append(fTitle.el, io.el, fIoExtra.el);
  };

  const folderSel = h('select', { class: 'input', onchange: (e) => { folder = e.target.value; localStorage.setItem('hojas.lastFolder', folder); dirty = true; } },
    h('option', { value: '' }, 'Elige una carpeta…'), folderOptions(folder));

  const validate = (note) => {
    if (type === 'basic' || type === 'reversed') {
      if (!note.front.trim()) return 'Escribe algo en el frente.';
      if (!note.back.trim()) return 'Escribe algo en el reverso.';
    } else if (type === 'cloze') {
      if (!clozeNumbers(note.text).length) return 'Oculta al menos una parte: selecciónala y toca «Ocultar [ … ]».';
    } else {
      if (!note.image) return 'Agrega una imagen.';
      if (!note.rects.length) return 'Dibuja al menos un recuadro sobre la imagen.';
    }
    return null;
  };

  const save = async (andNew) => {
    if (!folder) {
      if (!store.childrenOf(null).length) {
        const f = await store.saveFolder({ name: 'General', color: 'sage', icon: 'leaf' });
        folder = f.id;
      } else { toast('Elige una carpeta'); folderSel.focus(); return; }
    }
    const note = collect();
    note.folderId = folder;
    const err = validate(note);
    if (err) { toast(err); return; }
    await store.saveNote(note);
    localStorage.setItem('hojas.lastFolder', folder);
    localStorage.setItem('hojas.lastTags', JSON.stringify(note.tags || []));
    dirty = false;
    const n = store.desiredOrds(note).length;
    toast(existing ? 'Cambios guardados 🌿' : `${n === 1 ? 'Tarjeta guardada' : `${n} tarjetas guardadas`} 🌿`);
    if (andNew && !existing) {
      fFront.value = ''; fBack.value = ''; fText.value = ''; fExtra.value = ''; fTitle.value = ''; fIoExtra.value = '';
      io = occlusionEditor({}, mark);
      starred = false; paintStar();
      renderType(); refreshPreview();
      (type === 'cloze' ? fText : type === 'image' ? fTitle : fFront).focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      location.hash = '#/folder/' + folder;
    }
  };

  const goBack = async () => {
    if (dirty && !(await confirmDialog('Tienes cambios sin guardar. ¿Salir igual?', { ok: 'Salir sin guardar', danger: true }))) return;
    dirty = false;
    location.hash = folder ? '#/folder/' + folder : '#/';
  };

  const del = async () => {
    if (!(await confirmDialog('¿Eliminar esta nota y sus tarjetas? Esta acción no se puede deshacer.', { ok: 'Eliminar', danger: true }))) return;
    await store.deleteNote(existing.id);
    dirty = false;
    toast('Nota eliminada');
    location.hash = '#/folder/' + existing.folderId;
  };

  renderType();
  const page = h('div', { class: 'page editor' },
    h('header', { class: 'bar' },
      iconBtn('back', 'Volver', goBack),
      h('h1', { class: 'bar-title' }, existing ? 'Editar tarjeta' : 'Nueva tarjeta'),
      h('div', { class: 'bar-actions' },
        existing ? iconBtn('trash', 'Eliminar', del) : null,
        btn('Guardar', { cls: 'primary', icon: 'check', onClick: () => save(false), title: 'Guardar (Ctrl+Enter)' }))),
    h('div', { class: 'editor-grid' },
      h('div', { class: 'editor-main' },
        typeSeg, hint,
        h('label', { class: 'field' }, h('span', { class: 'label' }, 'Carpeta'), folderSel),
        fieldsBox,
        fTags.el,
        h('div', { class: 'row' }, starBtn),
        h('div', { class: 'row gap end editor-foot' },
          !existing ? btn('Guardar y crear otra', { cls: 'ghost', icon: 'plus', onClick: () => save(true), title: 'Ctrl+Shift+Enter' }) : null,
          btn(existing ? 'Guardar cambios' : 'Guardar', { cls: 'primary', icon: 'check', onClick: () => save(false) }))),
      h('aside', { class: 'editor-preview' },
        h('div', { class: 'panel-head' }, h('h2', {}, 'Vista previa'), pvTabs),
        pvSel, h('div', { class: 'pv-card' }, pvBody), pvInfo)));

  const onKey = (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key === 'Enter') { e.preventDefault(); save(e.shiftKey && !existing); return; }
    if (type === 'image') io.keyDel(e);
  };
  const onPaste = (e) => {
    if (type !== 'image') return;
    if (/textarea|input/i.test(document.activeElement?.tagName || '')) return;
    const files = imagesFromClipboard(e);
    if (files.length) { e.preventDefault(); io.pasteImage(files[0]); }
  };
  const onUnload = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
  document.addEventListener('keydown', onKey);
  document.addEventListener('paste', onPaste);
  window.addEventListener('beforeunload', onUnload);

  root.innerHTML = '';
  root.append(page);
  refreshPreview();
  setTimeout(() => (type === 'cloze' ? fText : type === 'image' ? fTitle : fFront).focus(), 60);
  return () => {
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('paste', onPaste);
    window.removeEventListener('beforeunload', onUnload);
  };
}
