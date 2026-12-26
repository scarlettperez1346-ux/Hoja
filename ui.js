// Utilidades de interfaz: creación de DOM, modales, avisos.
import { svg } from './icons.js';

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'selected' || k === 'multiple') el[k] = !!v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function icon(name, size = 20, cls = '') {
  const s = document.createElement('span');
  s.className = 'icon ' + cls;
  s.innerHTML = svg(name, size);
  return s;
}

export function btn(label, opts = {}) {
  const { icon: ic, cls = '', onClick, title, type = 'button', disabled } = opts;
  return h('button', { class: 'btn ' + cls, type, title: title || null, 'aria-label': title || null, onclick: onClick, disabled },
    ic ? icon(ic, opts.size || 18) : null, label ? h('span', {}, label) : null);
}

export function iconBtn(name, title, onClick, cls = '') {
  return h('button', { class: 'icon-btn ' + cls, type: 'button', title, 'aria-label': title, onclick: onClick }, icon(name, 20));
}

// ───────── modal ─────────
const stack = [];

export function modal(content, { title, wide = false, onClose, closable = true, bare = false } = {}) {
  const root = document.getElementById('modal-root');
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    overlay.classList.add('leaving');
    document.removeEventListener('keydown', onKey, true);
    const i = stack.indexOf(close);
    if (i >= 0) stack.splice(i, 1);
    setTimeout(() => overlay.remove(), 180);
    if (onClose) onClose();
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && closable && stack[stack.length - 1] === close) { e.stopPropagation(); close(); }
  };
  const panel = h('div', { class: 'modal' + (wide ? ' wide' : '') + (bare ? ' bare' : ''), role: 'dialog', 'aria-modal': 'true' },
    !bare && (title || closable) ? h('div', { class: 'modal-head' },
      h('h2', {}, title || ''),
      closable ? iconBtn('x', 'Cerrar', close) : null) : null,
    h('div', { class: 'modal-body' }, content));
  const overlay = h('div', { class: 'overlay' }, panel);
  overlay.addEventListener('pointerdown', (e) => { if (e.target === overlay && closable) overlay.dataset.down = '1'; });
  overlay.addEventListener('click', (e) => { if (e.target === overlay && overlay.dataset.down && closable) close(); delete overlay.dataset.down; });
  document.addEventListener('keydown', onKey, true);
  root.append(overlay);
  stack.push(close);
  requestAnimationFrame(() => overlay.classList.add('in'));
  return close;
}

export function isModalOpen() { return stack.length > 0; }

export function confirmDialog(message, { ok = 'Aceptar', cancel = 'Cancelar', danger = false, title = '' } = {}) {
  return new Promise((resolve) => {
    let answered = false;
    const done = (v) => { if (answered) return; answered = true; close(); resolve(v); };
    const body = h('div', { class: 'confirm' },
      h('p', {}, message),
      h('div', { class: 'row end gap' },
        btn(cancel, { cls: 'ghost', onClick: () => done(false) }),
        btn(ok, { cls: danger ? 'danger' : 'primary', onClick: () => done(true) })));
    const close = modal(body, { title, onClose: () => { if (!answered) { answered = true; resolve(false); } } });
  });
}

export function promptDialog(message, value = '', { ok = 'Guardar', placeholder = '' } = {}) {
  return new Promise((resolve) => {
    let answered = false;
    const input = h('input', { class: 'input', value, placeholder });
    const done = (v) => { if (answered) return; answered = true; close(); resolve(v); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(input.value.trim()); });
    const body = h('div', { class: 'confirm' }, h('label', { class: 'label' }, message), input,
      h('div', { class: 'row end gap' }, btn('Cancelar', { cls: 'ghost', onClick: () => done(null) }), btn(ok, { cls: 'primary', onClick: () => done(input.value.trim()) })));
    const close = modal(body, { onClose: () => { if (!answered) { answered = true; resolve(null); } } });
    setTimeout(() => input.focus(), 50);
  });
}

// ───────── avisos ─────────
export function toast(message, { ms = 2600, kind = '' } = {}) {
  const root = document.getElementById('toast-root');
  const t = h('div', { class: 'toast ' + kind }, message);
  root.append(t);
  requestAnimationFrame(() => t.classList.add('in'));
  setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms);
}

// ───────── menú contextual simple ─────────
export function menu(anchor, items) {
  document.querySelectorAll('.popmenu').forEach((m) => m.remove());
  const r = anchor.getBoundingClientRect();
  const m = h('div', { class: 'popmenu', role: 'menu' },
    items.filter(Boolean).map((it) => h('button', {
      class: 'popmenu-item' + (it.danger ? ' danger' : ''), role: 'menuitem',
      onclick: (e) => { e.stopPropagation(); m.remove(); it.onClick(); },
    }, it.icon ? icon(it.icon, 18) : null, h('span', {}, it.label))));
  document.body.append(m);
  const mw = m.offsetWidth; const mh = m.offsetHeight;
  let left = Math.min(r.right - mw, window.innerWidth - mw - 8); left = Math.max(8, left);
  let top = r.bottom + 6; if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 6);
  m.style.left = left + 'px'; m.style.top = top + 'px';
  const off = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', off, true); } };
  setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
}

export function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export function normalize(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function fmtDate(ts, opts = { day: 'numeric', month: 'short' }) {
  return new Date(ts).toLocaleDateString('es', opts);
}
