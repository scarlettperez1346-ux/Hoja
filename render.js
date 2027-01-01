// Render de contenido: texto con formato ligero, LaTeX (KaTeX), oclusión de texto e imagen.
import { mediaURL } from './store.js';

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// $$…$$, \[…\], \(…\), $…$
const MATH_RE = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^\n$]+?)\$/g;
const ESC_DOLLAR = '\uF8F0'; // KaTeX usa \uE020 para el signo ≠

function renderMath(tex, display) {
  const k = window.katex;
  if (k) {
    try {
      return k.renderToString(tex, { displayMode: display, throwOnError: false, output: 'html', strict: 'ignore' });
    } catch { /* se muestra como código */ }
  }
  return `<code class="tex">${escapeHtml(display ? `$$${tex}$$` : `$${tex}$`)}</code>`;
}

function inline(s) {
  return s
    .replace(/!\[([^\]]*)\]\(media:([\w-]+)\)/g, '<img class="media" data-media="$2" alt="$1" loading="lazy">')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\n]+)__/g, '<u>$1</u>')
    .replace(/==([^=\n]+)==/g, '<mark>$1</mark>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>');
}

/** Texto enriquecido → HTML seguro. */
export function renderRich(text) {
  if (!text) return '';
  const maths = [];
  let t = String(text).replace(/\\\$/g, ESC_DOLLAR);
  t = t.replace(MATH_RE, (m, a, b, c, d) => {
    const display = a != null || b != null;
    maths.push({ tex: (a ?? b ?? c ?? d).replace(new RegExp(ESC_DOLLAR, 'g'), '\\$'), display });
    return `\uE010${maths.length - 1}\uE011`;
  });
  t = escapeHtml(t);
  let html = '';
  let list = null;
  for (const raw of t.split('\n')) {
    const li = raw.match(/^\s*(?:[-•]|\d+[.)])\s+(.*)$/);
    if (li) {
      const kind = /^\s*\d/.test(raw) ? 'ol' : 'ul';
      if (list !== kind) { if (list) html += `</${list}>`; html += `<${kind}>`; list = kind; }
      html += `<li>${inline(li[1])}</li>`;
      continue;
    }
    if (list) { html += `</${list}>`; list = null; }
    const hd = raw.match(/^#{1,3}\s+(.*)$/);
    if (hd) html += `<h3>${inline(hd[1])}</h3>`;
    else if (raw.trim() === '') html += '<div class="gap"></div>';
    else html += `<p>${inline(raw)}</p>`;
  }
  if (list) html += `</${list}>`;
  html = html.replace(/\uE010(\d+)\uE011/g, (m, i) => renderMath(maths[+i].tex, maths[+i].display));
  return html.replace(new RegExp(ESC_DOLLAR, 'g'), '$');
}

// ───────────── Oclusión de texto (cloze) ─────────────
// Sintaxis: {{c1::respuesta}} o {{c1::respuesta::pista}} — admite llaves de LaTeX dentro.
export function parseCloze(text) {
  const parts = [];
  const s = String(text || '');
  let i = 0;
  let last = 0;
  while (i < s.length) {
    const start = s.indexOf('{{c', i);
    if (start < 0) break;
    const m = /^\{\{c(\d+)::/.exec(s.slice(start, start + 12));
    if (!m) { i = start + 3; continue; }
    let j = start + m[0].length;
    let depth = 0;
    let hintAt = -1;
    let end = -1;
    while (j < s.length) {
      const ch = s[j];
      if (ch === '\\') { j += 2; continue; }
      if (depth === 0 && s.startsWith('}}', j)) { end = j; break; }
      if (depth === 0 && hintAt < 0 && s.startsWith('::', j)) { hintAt = j; j += 2; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') depth = Math.max(0, depth - 1);
      j++;
    }
    if (end < 0) break;
    const bodyStart = start + m[0].length;
    const answer = s.slice(bodyStart, hintAt >= 0 ? hintAt : end);
    const hint = hintAt >= 0 ? s.slice(hintAt + 2, end) : '';
    if (start > last) parts.push({ text: s.slice(last, start) });
    parts.push({ num: +m[1], answer, hint });
    i = end + 2;
    last = i;
  }
  if (last < s.length) parts.push({ text: s.slice(last) });
  return parts;
}

export function clozeNumbers(text) {
  return [...new Set(parseCloze(text).filter((p) => p.num != null).map((p) => p.num))].sort((a, b) => a - b);
}

export function stripCloze(text) {
  return parseCloze(text).map((p) => (p.num != null ? p.answer : p.text)).join('');
}

function renderCloze(text, num, side) {
  const mixed = parseCloze(text).map((p) => {
    if (p.num == null) return p.text;
    if (p.num !== num) return p.answer;
    return side === 'front' ? `\uE000${p.hint || '…'}\uE001` : `\uE002${p.answer}\uE003`;
  }).join('');
  return renderRich(mixed)
    .replace(/\uE000([\s\S]*?)\uE001/g, '<span class="cloze-blank">[$1]</span>')
    .replace(/\uE002/g, '<span class="cloze-ans">')
    .replace(/\uE003/g, '</span>');
}

// ───────────── Oclusión de imagen ─────────────
export function occlusionHtml(note, targetId, side) {
  const rects = note.rects || [];
  const hideAll = (note.ioMode || 'all') === 'all';
  const boxes = rects.map((r) => {
    const isT = r.id === targetId;
    let cls = '';
    if (isT) cls = side === 'front' ? 'io-mask target' : 'io-mask revealed';
    else if (hideAll) cls = 'io-mask other';
    else return '';
    const pos = `left:${r.x * 100}%;top:${r.y * 100}%;width:${r.w * 100}%;height:${r.h * 100}%`;
    return `<div class="${cls}" style="${pos}">${isT && side === 'front' ? '<span>?</span>' : ''}</div>`;
  }).join('');
  return `<div class="io-wrap"><img class="media" data-media="${escapeHtml(note.image)}" alt=""><div class="io-layer">${boxes}</div></div>`;
}

/** HTML de una cara de la tarjeta. */
export function renderFace(note, card, side) {
  if (!note) return '<p class="muted">Esta tarjeta ya no existe.</p>';
  const ord = card ? card.ord : '0';
  switch (note.type) {
    case 'reversed': {
      const [q, a] = ord === '1' ? [note.back, note.front] : [note.front, note.back];
      return side === 'front' ? renderRich(q) : `${renderRich(q)}<hr class="answer-sep">${renderRich(a)}`;
    }
    case 'cloze': {
      const num = parseInt(String(ord).replace('c', ''), 10) || 1;
      const body = renderCloze(note.text, num, side);
      return side === 'front' ? body : body + (note.extra ? `<hr class="answer-sep">${renderRich(note.extra)}` : '');
    }
    case 'image': {
      const head = note.front ? `<div class="io-title">${renderRich(note.front)}</div>` : '';
      const img = occlusionHtml(note, ord, side);
      return side === 'front' ? head + img : head + img + (note.extra ? `<hr class="answer-sep">${renderRich(note.extra)}` : '');
    }
    default:
      return side === 'front' ? renderRich(note.front) : `${renderRich(note.front)}<hr class="answer-sep">${renderRich(note.back)}`;
  }
}

/** Reemplaza las imágenes data-media por sus URLs locales (IndexedDB). */
export async function hydrate(root) {
  const imgs = root.querySelectorAll('img[data-media]');
  await Promise.all([...imgs].map(async (img) => {
    const url = await mediaURL(img.dataset.media);
    if (url) img.src = url;
    else { img.alt = 'Imagen no disponible'; img.classList.add('missing'); }
  }));
}

/** Texto plano para búsqueda y vistas previas. */
export function plainText(note) {
  if (!note) return '';
  const raw = note.type === 'cloze'
    ? `${stripCloze(note.text)} ${note.extra || ''}`
    : `${note.front || ''} ${note.back || ''} ${note.extra || ''}`;
  return raw
    .replace(/!\[[^\]]*\]\(media:[\w-]+\)/g, ' [imagen] ')
    .replace(/\$\$?|\\[()[\]]/g, '')
    .replace(/\\(frac|sqrt|cdot|times|text|mathrm)/g, ' ')
    .replace(/[*_=`#{}^\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
