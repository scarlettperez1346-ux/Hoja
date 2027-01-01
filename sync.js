// Respaldo (exportar/importar JSON) y sincronización con Google Drive (carpeta oculta appDataFolder).
// Fusión sin pérdidas: por cada registro gana el más reciente (updatedAt); los borrados viajan como lápidas.
import * as db from './db.js';
import { state, loadAll, notify, saveDrive, setSyncStatus, liveNotes, forgetMediaURL } from './store.js';
import { GOOGLE_CLIENT_ID, BACKUP_FILENAME, DRIVE_SCOPE } from './config.js';
import { APP_VERSION } from './version.js';

const KINDS = ['folders', 'notes', 'cards', 'reviews', 'sessions', 'topics'];

// ───────── base64 ─────────
const b64cache = new Map();
function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
async function dataURLToBlob(url) {
  const res = await fetch(url);
  return res.blob();
}

// ───────── exportar / importar ─────────
export async function exportData() {
  const media = await db.getAll('media');
  const mediaOut = [];
  for (const m of media) {
    if (m.deleted || !m.blob) { mediaOut.push({ id: m.id, deleted: true, updatedAt: m.updatedAt }); continue; }
    let data = b64cache.get(m.id);
    if (!data) { data = await blobToDataURL(m.blob); b64cache.set(m.id, data); }
    mediaOut.push({ id: m.id, type: m.type, size: m.size, createdAt: m.createdAt, updatedAt: m.updatedAt, data });
  }
  return {
    app: 'hojas-flashcards',
    version: APP_VERSION,
    exportedAt: Date.now(),
    folders: [...state.folders.values()],
    notes: [...state.notes.values()],
    cards: [...state.cards.values()],
    reviews: [...state.reviews.values()],
    sessions: [...state.sessions.values()],
    topics: [...state.topics.values()],
    settings: state.settings,
    media: mediaOut,
  };
}

function validate(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.notes) || !Array.isArray(data.cards)) {
    throw new Error('El archivo no parece un respaldo de Hojas.');
  }
}

/** Fusiona datos externos con los locales. mode: 'merge' (recomendado) o 'replace'. */
export async function mergeData(data, mode = 'merge') {
  validate(data);
  if (mode === 'replace') {
    for (const k of [...KINDS, 'media']) await db.clear(k);
    for (const k of KINDS) state[k] = new Map();
  }
  let changes = 0;
  for (const k of KINDS) {
    const incoming = Array.isArray(data[k]) ? data[k] : [];
    const out = [];
    for (const rec of incoming) {
      if (!rec || !rec.id) continue;
      const local = state[k].get(rec.id);
      if (!local || (rec.updatedAt || 0) > (local.updatedAt || 0)) { out.push(rec); state[k].set(rec.id, rec); }
    }
    if (out.length) { await db.putMany(k, out); changes += out.length; }
  }
  // imágenes
  const localMedia = new Map((await db.getAll('media')).map((m) => [m.id, m]));
  for (const m of data.media || []) {
    if (!m || !m.id) continue;
    const local = localMedia.get(m.id);
    if (local && (local.updatedAt || 0) >= (m.updatedAt || 0)) continue;
    if (m.deleted) {
      await db.put('media', { id: m.id, deleted: true, updatedAt: m.updatedAt || Date.now() });
      forgetMediaURL(m.id);
    } else if (m.data) {
      const blob = await dataURLToBlob(m.data);
      await db.put('media', { id: m.id, blob, type: m.type || blob.type, size: blob.size, createdAt: m.createdAt || Date.now(), updatedAt: m.updatedAt || Date.now() });
      b64cache.set(m.id, m.data);
      forgetMediaURL(m.id);
    }
    changes++;
  }
  // ajustes: gana el más reciente
  if (data.settings && (data.settings.updatedAt || 0) > (state.settings.updatedAt || 0)) {
    state.settings = { ...state.settings, ...data.settings, key: 'settings' };
    await db.put('meta', state.settings);
    changes++;
  }
  if (mode === 'replace') await loadAll();
  notify();
  return changes;
}

export async function downloadBackup() {
  const data = await exportData();
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a');
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = `hojas-respaldo-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  localStorage.setItem('hojas.lastExport', String(Date.now()));
}

export async function readBackupFile(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  validate(data);
  return data;
}

/** Borra imágenes que ya no usa ninguna tarjeta. */
export async function cleanupMedia() {
  const used = new Set();
  for (const n of liveNotes()) {
    const txt = `${n.front || ''} ${n.back || ''} ${n.text || ''} ${n.extra || ''}`;
    for (const m of txt.matchAll(/media:([\w-]+)/g)) used.add(m[1]);
    if (n.image) used.add(n.image);
  }
  for (const t of state.topics.values()) if (!t.deleted && t.img) used.add(t.img); // fotos del tablero
  // también las de notas borradas recientemente siguen sin usarse: se limpian
  const all = await db.getAll('media');
  let freed = 0; let count = 0;
  for (const m of all) {
    if (m.deleted || used.has(m.id)) continue;
    freed += m.size || 0; count++;
    await db.put('media', { id: m.id, deleted: true, updatedAt: Date.now() });
    b64cache.delete(m.id);
    forgetMediaURL(m.id);
  }
  return { count, freed };
}

// ───────── Google Drive ─────────
let token = null;
let tokenExp = 0;
let gisPromise = null;
let syncing = null;
let timer = null;

export const driveConfigured = () => !!GOOGLE_CLIENT_ID;
export const hasToken = () => !!token && Date.now() < tokenExp - 60_000;

export function preloadGoogle() {
  if (!driveConfigured() || !navigator.onLine) return Promise.resolve();
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisPromise) return gisPromise;
  gisPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true; s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => { gisPromise = null; reject(new Error('No se pudo cargar el inicio de sesión de Google (¿sin conexión?).')); };
    document.head.append(s);
  });
  return gisPromise;
}

function requestToken(interactive) {
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: (r) => {
        if (r.error) { reject(new Error(r.error_description || r.error)); return; }
        token = r.access_token;
        tokenExp = Date.now() + (Number(r.expires_in) || 3600) * 1000;
        resolve(token);
      },
      error_callback: (e) => reject(new Error(e && e.type === 'popup_closed' ? 'Cerraste la ventana de Google.' : e && e.type === 'popup_failed_to_open' ? 'El navegador bloqueó la ventana de Google. Permite ventanas emergentes para este sitio.' : 'No se pudo iniciar sesión con Google.')),
    });
    client.requestAccessToken({ prompt: interactive && !state.drive.connected ? 'consent' : '', hint: state.drive.email || undefined });
  });
}

/** Debe llamarse dentro de un toque/clic para que el navegador permita la ventana de Google. */
export async function signIn() {
  if (!driveConfigured()) throw new Error('Falta el ID de cliente de Google en js/config.js (ver README).');
  if (!window.google?.accounts?.oauth2) await preloadGoogle();
  await requestToken(true);
  try {
    const r = await api('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName)');
    const j = await r.json();
    await saveDrive({ connected: true, email: j.user?.emailAddress || null });
  } catch {
    await saveDrive({ connected: true });
  }
}

export async function signOut() {
  if (token && window.google?.accounts?.oauth2) { try { window.google.accounts.oauth2.revoke(token, () => {}); } catch { /* ya revocado */ } }
  token = null; tokenExp = 0;
  await saveDrive({ connected: false, email: null, fileId: null, remoteModified: null });
  setSyncStatus('idle');
}

async function api(url, opts = {}) {
  if (!hasToken()) throw new Error('needs-auth');
  const res = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + token } });
  if (res.status === 401) { token = null; throw new Error('needs-auth'); }
  if (!res.ok) {
    let msg = '';
    try { msg = (await res.json()).error?.message || ''; } catch { /* sin cuerpo */ }
    throw new Error(`Google Drive respondió ${res.status}${msg ? ': ' + msg : ''}`);
  }
  return res;
}

async function findFile() {
  const q = encodeURIComponent(`name='${BACKUP_FILENAME}' and trashed=false`);
  const res = await api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime,size)&orderBy=modifiedTime desc&pageSize=10`);
  const j = await res.json();
  return (j.files && j.files[0]) || null;
}

async function download(id) {
  const res = await api(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);
  return res.json();
}

/** Subida reanudable: sirve para respaldos grandes (con muchas imágenes). */
async function upload(fileId, data) {
  const body = JSON.stringify(data);
  const init = fileId
    ? await api(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=resumable&fields=id,modifiedTime`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify({ mimeType: 'application/json' }),
    })
    : await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,modifiedTime', {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ name: BACKUP_FILENAME, parents: ['appDataFolder'], mimeType: 'application/json' }),
    });
  const location = init.headers.get('Location');
  if (!location) throw new Error('Google Drive no entregó la dirección de subida.');
  const res = await fetch(location, { method: 'PUT', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body });
  if (!res.ok) throw new Error(`Error al subir el respaldo (${res.status}).`);
  return res.json();
}

/** Sincroniza: descarga lo remoto, fusiona, y sube el resultado. */
export function syncNow({ interactive = false } = {}) {
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      if (!driveConfigured()) throw new Error('Falta configurar el ID de cliente de Google.');
      if (!navigator.onLine) throw new Error('Sin conexión. Se sincronizará cuando vuelva internet.');
      if (!hasToken()) {
        if (!interactive) throw new Error('needs-auth');
        if (!window.google?.accounts?.oauth2) await preloadGoogle();
        await requestToken(true);
        if (!state.drive.connected) await saveDrive({ connected: true });
      }
      setSyncStatus('syncing', 'Sincronizando…');
      const remote = await findFile();
      if (remote && remote.modifiedTime !== state.drive.remoteModified) {
        const data = await download(remote.id);
        await mergeData(data, 'merge');
      }
      const payload = await exportData();
      const meta = await upload(remote ? remote.id : null, payload);
      await saveDrive({ connected: true, fileId: meta.id, remoteModified: meta.modifiedTime || null, lastSync: Date.now() });
      dirty = false;
      setSyncStatus('ok', 'Sincronizado');
      return true;
    } catch (e) {
      if (e.message === 'needs-auth') setSyncStatus('needs-auth', 'Toca para sincronizar');
      else setSyncStatus('error', e.message || 'Error al sincronizar');
      throw e;
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

// ───────── sincronización automática ─────────
let dirty = false;
export function scheduleAutoSync() {
  dirty = true;
  if (!state.drive.connected || !driveConfigured()) return;
  if (!hasToken()) { if (state.sync.status !== 'syncing') setSyncStatus('needs-auth', 'Cambios sin subir · toca para sincronizar'); return; }
  clearTimeout(timer);
  timer = setTimeout(() => { syncNow().catch(() => {}); }, 12_000);
}

export function initAutoSync() {
  if (state.drive.connected && driveConfigured()) setSyncStatus('needs-auth', 'Toca para sincronizar');
  setInterval(() => { if (dirty && hasToken() && navigator.onLine) syncNow().catch(() => {}); }, 5 * 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && dirty && hasToken()) syncNow().catch(() => {});
    if (document.visibilityState === 'visible' && hasToken() && state.drive.connected) syncNow().catch(() => {});
  });
  window.addEventListener('online', () => { if (dirty && hasToken()) syncNow().catch(() => {}); });
}
