// Buscador global instantáneo (Ctrl+K / ⌘K): tarjetas por contenido y carpetas por nombre.
import { h, icon, modal, normalize, isModalOpen } from './ui.js';
import { liveNotes, liveFolders, folderPath, state } from './store.js';
import { plainText, escapeHtml } from './render.js';

const TYPE = { basic: 'Básica', reversed: 'Invertida', cloze: 'Oclusión de texto', image: 'Oclusión de imagen' };
let cache = { stamp: -1, notes: [] };

function index() {
  const stamp = state.notes.size + ':' + [...state.notes.values()].reduce((m, n) => Math.max(m, n.updatedAt || 0), 0);
  if (cache.stamp === stamp) return cache.notes;
  cache = {
    stamp,
    notes: liveNotes().map((n) => {
      const text = plainText(n);
      const path = folderPath(n.folderId).map((f) => f.name).join(' / ');
      const tags = (n.tags || []).map((t) => '#' + t).join(' ');
      return { note: n, text, path, tags, hay: normalize(text + ' ' + path + ' ' + tags + (n.starred ? ' ★ critica' : '')) };
    }),
  };
  return cache.notes;
}

function snippet(text, terms) {
  const norm = normalize(text);
  let pos = -1;
  for (const t of terms) { const i = norm.indexOf(t); if (i >= 0 && (pos < 0 || i < pos)) pos = i; }
  const start = Math.max(0, pos - 40);
  const end = Math.min(text.length, start + 140);
  const raw = text.slice(start, end);
  const rn = norm.slice(start, end);
  const marks = new Array(raw.length).fill(false);
  for (const t of terms) {
    if (!t) continue;
    let k = rn.indexOf(t);
    while (k >= 0) { for (let x = k; x < k + t.length && x < marks.length; x++) marks[x] = true; k = rn.indexOf(t, k + t.length); }
  }
  let out = start > 0 ? '…' : '';
  let open = false;
  for (let x = 0; x < raw.length; x++) {
    if (marks[x] && !open) { out += '<mark>'; open = true; }
    if (!marks[x] && open) { out += '</mark>'; open = false; }
    out += escapeHtml(raw[x]);
  }
  if (open) out += '</mark>';
  return out + (end < text.length ? '…' : '');
}

export function openSearch({ onOpenNote, onOpenFolder }) {
  if (isModalOpen() && document.querySelector('.search-box')) return;
  const input = h('input', { class: 'search-input', placeholder: 'Buscar tarjetas o carpetas…', type: 'text', enterkeyhint: 'search', autocomplete: 'off', spellcheck: 'false' });
  const list = h('div', { class: 'search-results', role: 'listbox' });
  let results = []; let sel = 0;

  const run = () => {
    const q = normalize(input.value.trim());
    const terms = q.split(/\s+/).filter(Boolean);
    list.innerHTML = '';
    results = [];
    if (!terms.length) {
      list.append(h('p', { class: 'muted pad' }, `${liveNotes().length.toLocaleString('es')} notas · escribe para buscar. Enter abre, ↑ ↓ para moverte.`));
      return;
    }
    for (const f of liveFolders()) {
      const name = normalize(folderPath(f.id).map((x) => x.name).join(' / '));
      if (terms.every((t) => name.includes(t))) results.push({ kind: 'folder', f });
      if (results.length >= 8) break;
    }
    for (const it of index()) {
      if (terms.every((t) => it.hay.includes(t))) results.push({ kind: 'note', it, terms });
      if (results.length >= 60) break;
    }
    sel = 0;
    if (!results.length) list.append(h('p', { class: 'muted pad' }, 'Sin resultados. Prueba con otra palabra.'));
    results.forEach((r, i) => {
      const row = r.kind === 'folder'
        ? h('button', { class: 'sr', role: 'option', onclick: () => choose(i) }, icon('folder', 18),
          h('div', {}, h('div', { class: 'sr-title' }, folderPath(r.f.id).map((x) => x.name).join(' / ')), h('div', { class: 'sr-meta' }, 'Carpeta')))
        : h('button', { class: 'sr', role: 'option', onclick: () => choose(i) }, icon(r.it.note.type === 'image' ? 'image' : 'cards', 18),
          h('div', {}, h('div', { class: 'sr-title', html: snippet(r.it.text || '(sin texto)', terms) }),
            h('div', { class: 'sr-meta' }, `${r.it.note.starred ? '★ ' : ''}${TYPE[r.it.note.type] || ''} · ${r.it.path || 'Sin carpeta'}${r.it.tags ? ' · ' + r.it.tags : ''}`)));
      list.append(row);
    });
    mark();
  };
  const mark = () => {
    [...list.querySelectorAll('.sr')].forEach((el, i) => el.classList.toggle('sel', i === sel));
    list.querySelector('.sr.sel')?.scrollIntoView({ block: 'nearest' });
  };
  const choose = (i) => {
    const r = results[i]; if (!r) return;
    close();
    if (r.kind === 'folder') onOpenFolder(r.f.id); else onOpenNote(r.it.note.id);
  };
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(results.length - 1, sel + 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
  });
  const close = modal(h('div', { class: 'search-box' }, h('div', { class: 'search-field' }, icon('search', 20), input, h('kbd', {}, 'Esc')), list), { wide: true, bare: true });
  run();
  setTimeout(() => input.focus(), 30);
}
