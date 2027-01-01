// Estado en memoria + persistencia en IndexedDB. Cada registro lleva updatedAt y,
// al borrarse, queda como "lápida" (deleted:true) para que la sincronización no lo resucite.
import * as db from './db.js';
import { newCardState } from './fsrs.js';
import { clozeNumbers } from './render.js';
import { defaultSchedule } from './horario-base.js';

export const uid = () => (crypto.randomUUID ? crypto.randomUUID()
  : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

export const DEFAULT_SETTINGS = {
  key: 'settings',
  theme: 'bosque',
  sound: true,
  volume: 0.6,
  newPerDay: 20,
  retention: 0.9,
  maxInterval: 36500,
  pomodoro: { focus: 25, short: 5, long: 15, every: 4, autoStart: false },
  seenGestureHint: false,
  ambient: { kind: 'off', volume: 0.45 },
  schedule: null,
  guideFriday: true,
  look: null,
  paes: null,
  tablero: null,
  updatedAt: 0,
};

export const state = {
  folders: new Map(),
  notes: new Map(),
  cards: new Map(),
  reviews: new Map(),
  sessions: new Map(),
  topics: new Map(),
  settings: structuredClone(DEFAULT_SETTINGS),
  drive: { key: 'drive', connected: false, email: null, fileId: null, lastSync: null, remoteModified: null },
  sync: { status: 'idle', message: '' },
};

// ───────── suscripciones ─────────
const subs = new Set();
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
export function notify() { for (const fn of subs) { try { fn(); } catch (e) { console.error(e); } } }
let localChangeHook = null;
export function onLocalChange(fn) { localChangeHook = fn; }
function changed() { notify(); if (localChangeHook) localChangeHook(); }

// ───────── carga ─────────
export async function loadAll() {
  const [folders, notes, cards, reviews, settings, drive, sessions, topics] = await Promise.all([
    db.getAll('folders'), db.getAll('notes'), db.getAll('cards'), db.getAll('reviews'),
    db.get('meta', 'settings'), db.get('meta', 'drive'), db.getAll('sessions'), db.getAll('topics'),
  ]);
  state.sessions = new Map(sessions.map((x) => [x.id, x]));
  state.topics = new Map(topics.map((x) => [x.id, x]));
  state.folders = new Map(folders.map((x) => [x.id, x]));
  state.notes = new Map(notes.map((x) => [x.id, x]));
  state.cards = new Map(cards.map((x) => [x.id, x]));
  state.reviews = new Map(reviews.map((x) => [x.id, x]));
  if (settings) state.settings = { ...structuredClone(DEFAULT_SETTINGS), ...settings, pomodoro: { ...DEFAULT_SETTINGS.pomodoro, ...(settings.pomodoro || {}) } };
  if (drive) state.drive = { ...state.drive, ...drive };
  if (!state.settings.schedule) {
    state.settings.schedule = defaultSchedule();
    await db.put('meta', { ...state.settings, key: 'settings' }); // sin cambiar updatedAt: un horario de Drive tiene prioridad
  }
}

const live = (m) => [...m.values()].filter((x) => !x.deleted);
export const liveFolders = () => live(state.folders);
export const liveNotes = () => live(state.notes);
export const liveCards = () => live(state.cards);
export const liveReviews = () => live(state.reviews);
export const liveSessions = () => live(state.sessions);

// ───────── fechas ─────────
export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function endOfToday() { const d = new Date(); d.setHours(23, 59, 59, 999); return d.getTime(); }

// ───────── carpetas ─────────
export const FOLDER_COLORS = ['sage', 'moss', 'sand', 'clay', 'rose', 'lavender', 'sky', 'mist', 'honey', 'stone', 'coral', 'jade', 'indigo', 'ciruela', 'lima', 'cacao', 'frambuesa', 'chicle', 'durazno', 'mango', 'oliva', 'pino', 'menta', 'turquesa', 'cielo', 'oceano', 'marino', 'violeta', 'uva', 'malva', 'vino', 'ladrillo', 'grafito', 'plata'];

export function childrenOf(parentId) {
  return liveFolders().filter((f) => (f.parentId || null) === (parentId || null))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'es'));
}

export function subtreeIds(id) {
  const out = new Set([id]);
  const all = liveFolders();
  let grew = true;
  while (grew) {
    grew = false;
    for (const f of all) if (f.parentId && out.has(f.parentId) && !out.has(f.id)) { out.add(f.id); grew = true; }
  }
  return out;
}

export function folderPath(id) {
  const path = [];
  let cur = state.folders.get(id);
  let guard = 0;
  while (cur && guard++ < 50) { path.unshift(cur); cur = cur.parentId ? state.folders.get(cur.parentId) : null; }
  return path;
}

export async function saveFolder(f) {
  const now = Date.now();
  const rec = { createdAt: now, order: now, parentId: null, color: 'sage', icon: 'leaf', ...f, updatedAt: now };
  if (!rec.id) rec.id = uid();
  if (rec.parentId && subtreeIds(rec.id).has(rec.parentId)) rec.parentId = null; // evita ciclos
  state.folders.set(rec.id, rec);
  await db.put('folders', rec);
  changed();
  return rec;
}

export async function deleteFolder(id) {
  const now = Date.now();
  const ids = subtreeIds(id);
  const folders = []; const notes = []; const cards = [];
  for (const fid of ids) { const f = state.folders.get(fid); if (f) folders.push({ ...f, deleted: true, updatedAt: now }); }
  for (const n of liveNotes()) if (ids.has(n.folderId)) notes.push({ ...n, deleted: true, updatedAt: now });
  for (const c of liveCards()) if (ids.has(c.folderId)) cards.push({ ...c, deleted: true, updatedAt: now });
  folders.forEach((x) => state.folders.set(x.id, x));
  notes.forEach((x) => state.notes.set(x.id, x));
  cards.forEach((x) => state.cards.set(x.id, x));
  await Promise.all([db.putMany('folders', folders), db.putMany('notes', notes), db.putMany('cards', cards)]);
  changed();
}

// ───────── notas y tarjetas ─────────
export function desiredOrds(note) {
  switch (note.type) {
    case 'reversed': return ['0', '1'];
    case 'cloze': return clozeNumbers(note.text).map((n) => 'c' + n);
    case 'image': return (note.rects || []).map((r) => r.id);
    default: return ['0'];
  }
}

export const cardsOfNote = (noteId) => [...state.cards.values()].filter((c) => c.noteId === noteId);

export async function saveNote(n) {
  const now = Date.now();
  const note = { createdAt: now, ...n, updatedAt: now };
  if (!note.id) note.id = uid();
  state.notes.set(note.id, note);
  const want = desiredOrds(note);
  const existing = cardsOfNote(note.id);
  const changedCards = [];
  for (const ord of want) {
    const alive = existing.find((c) => c.ord === ord && !c.deleted);
    if (alive) {
      if (alive.folderId !== note.folderId) changedCards.push({ ...alive, folderId: note.folderId, updatedAt: now });
    } else {
      const dead = existing.find((c) => c.ord === ord);
      changedCards.push({ ...newCardState(now), id: dead ? dead.id : /^(g|mz)-/.test(note.id) ? `${note.id}.${ord}` : uid(), noteId: note.id, ord, folderId: note.folderId, createdAt: now, updatedAt: now, deleted: false });
    }
  }
  for (const c of existing) if (!c.deleted && !want.includes(c.ord)) changedCards.push({ ...c, deleted: true, updatedAt: now });
  changedCards.forEach((c) => state.cards.set(c.id, c));
  await db.put('notes', note);
  if (changedCards.length) await db.putMany('cards', changedCards);
  changed();
  return note;
}

/** Cambia campos de una nota sin regenerar sus tarjetas (estrella, etiquetas). */
export async function patchNote(id, patch) {
  const n = state.notes.get(id);
  if (!n || n.deleted) return null;
  const rec = { ...n, ...patch, updatedAt: Date.now() };
  state.notes.set(id, rec);
  await db.put('notes', rec);
  changed();
  return rec;
}

// ───────── etiquetas y críticas ─────────
export const PRESET_TAGS = ['FórmulaClave', 'ErrorDeEnsayo', 'TrampaComún', 'M1', 'Biología', 'Química', 'Física'];

export function normTag(t) {
  return String(t || '').trim().replace(/^#+/, '').replace(/[\s,]+/g, '').slice(0, 40);
}

/** [etiqueta, nº de notas] ordenadas por uso. folderId limita a una carpeta y sus subcarpetas. */
export function allTags(folderId = null) {
  const ids = folderId ? subtreeIds(folderId) : null;
  const m = new Map();
  for (const n of liveNotes()) {
    if (ids && !ids.has(n.folderId)) continue;
    for (const t of n.tags || []) {
      const key = [...m.keys()].find((k) => k.toLowerCase() === t.toLowerCase()) || t;
      m.set(key, (m.get(key) || 0) + 1);
    }
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
}

export function noteMatches(note, filter) {
  if (!note || note.deleted) return false;
  if (!filter) return true;
  if (filter.starred && !note.starred) return false;
  if (filter.tag && !(note.tags || []).some((t) => t.toLowerCase() === filter.tag.toLowerCase())) return false;
  return true;
}

/** Conteos con filtro (etiqueta o críticas). */
export function filteredCounts(folderId = null, filter = null) {
  const ids = folderId ? subtreeIds(folderId) : null;
  const eod = endOfToday();
  const inScope = (c) => (!ids || ids.has(c.folderId)) && noteMatches(state.notes.get(c.noteId), filter);
  let total = 0; let due = 0; let fresh = 0;
  for (const c of liveCards()) {
    if (!inScope(c)) continue;
    total++;
    if (c.state === 'new') fresh++;
    else if (c.due <= eod) due++;
  }
  const newToday = fresh ? pickNewCards(inScope).length : 0;
  return { total, due, fresh, newToday };
}

export function starredCount(folderId = null) {
  const ids = folderId ? subtreeIds(folderId) : null;
  return liveNotes().filter((n) => n.starred && (!ids || ids.has(n.folderId))).length;
}

export async function deleteNote(id) {
  const now = Date.now();
  const n = state.notes.get(id);
  if (!n) return;
  const note = { ...n, deleted: true, updatedAt: now };
  const cards = cardsOfNote(id).filter((c) => !c.deleted).map((c) => ({ ...c, deleted: true, updatedAt: now }));
  state.notes.set(id, note);
  cards.forEach((c) => state.cards.set(c.id, c));
  await db.put('notes', note);
  await db.putMany('cards', cards);
  changed();
}

export async function saveCard(card) {
  const rec = { ...card, updatedAt: Date.now() };
  state.cards.set(rec.id, rec);
  await db.put('cards', rec);
  changed();
  return rec;
}

/** Reemplaza una tarjeta tal cual (usado por "deshacer"). */
export async function restoreCard(card) {
  const rec = { ...card, updatedAt: Date.now() };
  state.cards.set(rec.id, rec);
  await db.put('cards', rec);
  changed();
}

// ───────── repasos (historial) ─────────
export async function addReview(r) {
  const now = Date.now();
  const rec = { id: uid(), ts: now, day: dayKey(now), updatedAt: now, ...r };
  state.reviews.set(rec.id, rec);
  await db.put('reviews', rec);
  changed();
  return rec;
}

export async function removeReview(id) {
  const r = state.reviews.get(id);
  if (!r) return;
  const rec = { ...r, deleted: true, updatedAt: Date.now() };
  state.reviews.set(id, rec);
  await db.put('reviews', rec);
  changed();
}

export function reviewsByDay() {
  const m = new Map();
  for (const r of liveReviews()) m.set(r.day, (m.get(r.day) || 0) + 1);
  return m;
}

/** Notas con alguna tarjeta repasada hoy: sus tarjetas nuevas hermanas esperan a mañana. */
export function notesTouchedToday() {
  const today = dayKey();
  const ids = new Set();
  for (const r of liveReviews()) if (r.day === today && r.mode === 'fsrs') ids.add(r.noteId);
  return ids;
}

/** Tarjetas nuevas que tocan hoy (una por nota, respetando el límite diario). */
export function pickNewCards(inScope) {
  const left = Math.max(0, state.settings.newPerDay - newIntroducedToday());
  if (!left) return [];
  const touched = notesTouchedToday();
  const seen = new Set();
  const out = [];
  const fresh = liveCards().filter((c) => c.state === 'new' && inScope(c))
    .sort((a, b) => (state.notes.get(a.noteId)?.createdAt || 0) - (state.notes.get(b.noteId)?.createdAt || 0) || String(a.ord).localeCompare(String(b.ord), 'es', { numeric: true }));
  for (const c of fresh) {
    if (out.length >= left) break;
    if (touched.has(c.noteId) || seen.has(c.noteId)) continue;
    seen.add(c.noteId);
    out.push(c);
  }
  return out;
}

export function newIntroducedToday() {
  const today = dayKey();
  const ids = new Set();
  for (const r of liveReviews()) if (r.day === today && r.mode === 'fsrs' && r.prevState === 'new') ids.add(r.cardId);
  return ids.size;
}

/** Conteos para una carpeta (incluye subcarpetas) o para todo (folderId null). */
export function counts(folderId = null) {
  const ids = folderId ? subtreeIds(folderId) : null;
  const eod = endOfToday();
  let total = 0; let fresh = 0; let learn = 0; let review = 0;
  for (const c of liveCards()) {
    if (ids && !ids.has(c.folderId)) continue;
    total++;
    if (c.state === 'new') fresh++;
    else if (c.due <= eod) { if (c.state === 'review') review++; else learn++; }
  }
  const newToday = fresh ? pickNewCards((c) => !ids || ids.has(c.folderId)).length : 0;
  return { total, fresh, learn, review, newToday };
}

// ───────── sesiones de estudio (bloques del horario) ─────────
export async function saveSession(s) {
  const now = Date.now();
  const rec = { id: uid(), createdAt: now, ...s, updatedAt: now };
  state.sessions.set(rec.id, rec);
  await db.put('sessions', rec);
  changed();
  return rec;
}

/** Avance de Mi ruta: temas, bloques registrados y resultados de ensayos. */
export async function saveTopic(t) {
  const rec = { ...t, deleted: !!t.deleted, updatedAt: Date.now() };
  state.topics.set(rec.id, rec);
  await db.put('topics', rec);
  changed();
  return rec;
}

/** Minutos estudiados por día (excluye pausas). */
export function sessionsOn(day) { return liveSessions().filter((s) => s.date === day); }

export async function saveSchedule(schedule) {
  await saveSettings({ schedule: structuredClone(schedule) });
}

// ───────── ajustes y meta ─────────
export async function saveSettings(patch) {
  state.settings = { ...state.settings, ...patch, key: 'settings', updatedAt: Date.now() };
  await db.put('meta', state.settings);
  changed();
}

export async function saveDrive(patch = {}) {
  state.drive = { ...state.drive, ...patch, key: 'drive' };
  await db.put('meta', state.drive);
  notify();
}

export function setSyncStatus(status, message = '') {
  state.sync = { status, message };
  notify();
}

// ───────── imágenes ─────────
const urlCache = new Map();

export async function putMedia(blob) {
  const now = Date.now();
  const rec = { id: uid(), blob, type: blob.type, size: blob.size, createdAt: now, updatedAt: now };
  await db.put('media', rec);
  urlCache.set(rec.id, URL.createObjectURL(blob));
  return rec.id;
}

export async function mediaURL(id) {
  if (!id) return null;
  if (urlCache.has(id)) return urlCache.get(id);
  const rec = await db.get('media', id);
  if (!rec || rec.deleted || !rec.blob) return null;
  const url = URL.createObjectURL(rec.blob);
  urlCache.set(id, url);
  return url;
}

export function forgetMediaURL(id) {
  const u = urlCache.get(id);
  if (u) { URL.revokeObjectURL(u); urlCache.delete(id); }
}
