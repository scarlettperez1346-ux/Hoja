// Importar un mazo de tarjetas (archivo .json con «mazo»): lo reparte en tus carpetas, sin duplicar y sin tocar lo que ya editaste.
import * as db from './db.js';
import { state, liveFolders, childrenOf, subtreeIds, saveFolder, desiredOrds, cardsOfNote, notify } from './store.js';
import { newCardState } from './fsrs.js';

const plano = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const VACIAS = new Set(['de', 'del', 'los', 'las', 'la', 'el', 'y', 'e', 'en', 'a', 'o', 'u', 'segun', 'conjunto', 'numero', 'numeros', 'sub', 'eje', 'tema', 'unidad', 'paes', 'primer', 'grado', 'generalidades', 'textos', 'texto']);
const raiz = (w) => w.replace(/(es|s)$/, '');
const palabras = (x) => new Set(plano(x).replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w && !/^\d+$/.test(w) && !VACIAS.has(w)).map(raiz));
/** ¿Dos nombres de carpeta hablan del mismo tema? */
export function mismoTema(a, b) {
  const A = palabras(a); const B = palabras(b);
  const pelado = (x) => plano(x).replace(/^\s*(sub\s*)?eje\s*\d*\s*[:.·-]?\s*/, '').trim();
  if (!A.size || !B.size) return pelado(a) === pelado(b);
  let n = 0; for (const w of A) if (B.has(w)) n++;
  return n / (A.size + B.size - n) >= 0.6;
}
/** Nombre corto («Nomenclatura») que solo calza con uno de los sub ejes. */
function abreviado(carpeta, d, hermanos) {
  const A = palabras(carpeta); if (!A.size) return false;
  const cabe = (x) => { const B = palabras(x); return [...A].every((w) => B.has(w)); };
  return cabe(d.name) && hermanos.filter((q) => cabe(q.name)).length === 1;
}
const RAICES = { M1: ['m1', 'matematica', 'matematicas', 'matematica m1', 'matematicas m1', 'paes m1', 'competencia matematica', 'competencia matematica 1'], QUI: ['quimica', 'paes quimica', 'ciencias quimica'], BIO: ['biologia', 'paes biologia', 'ciencias biologia'], FIS: ['fisica', 'paes fisica', 'ciencias fisica'], LEC: ['lectora', 'competencia lectora', 'lenguaje', 'paes lectora', 'comprension lectora', 'paes lenguaje'] };
const limpio = (x) => plano(x).replace(/[^a-z0-9]+/g, ' ').trim();
const huella = (n) => JSON.stringify([n.type, n.front || '', n.back || '', n.text || '', n.extra || '', n.image || '']);

export const esMazo = (d) => !!(d && d.mazo && Array.isArray(d.mazo.subs) && Array.isArray(d.notes));

async function carpetas(data) {
  const dest = new Map(); let nuevas = 0;
  const plantilla = new Map(data.folders.map((f) => [f.id, f]));
  const crear = async (f, parentId) => { nuevas++; const viva = state.folders.get(f.id); const id = viva && !viva.deleted ? undefined : f.id; return saveFolder({ ...f, id, parentId, deleted: false }); };
  for (const s of [...new Set(data.mazo.subs.map((x) => x.s))]) {
    const nombres = RAICES[s] || [limpio(plantilla.get('gf-' + s)?.name)];
    let root = liveFolders().filter((f) => nombres.includes(limpio(f.name))).sort((a, b) => (a.parentId ? 1 : 0) - (b.parentId ? 1 : 0))[0];
    if (!root) root = await crear(plantilla.get('gf-' + s), null);
    const hermanos = data.mazo.subs.filter((x) => x.s === s);
    for (const d of hermanos) {
      const dentro = [...subtreeIds(root.id)].filter((id) => id !== root.id).map((id) => state.folders.get(id)).filter((f) => f && !f.deleted && ![...dest.values()].includes(f.id));
      let f = dentro.find((x) => x.id === 'gf-' + d.key) || dentro.find((x) => mismoTema(x.name, d.name)) || dentro.find((x) => abreviado(x.name, d, hermanos) && !hermanos.some((q) => mismoTema(x.name, q.eje)));
      if (!f) { // si separaste por eje, la subcarpeta va dentro de ese eje
        const eje = childrenOf(root.id).find((x) => mismoTema(x.name, d.eje) && !data.mazo.subs.some((q) => q.s === s && mismoTema(q.name, x.name)));
        f = await crear(plantilla.get('gf-' + d.key), (eje || root).id);
      }
      dest.set('gf-' + d.key, f.id);
    }
  }
  return { dest, nuevas };
}

/** Devuelve { nuevas, arregladas, iguales, tarjetas, carpetas } */
export async function importarMazo(data) {
  const { dest, nuevas: nf } = await carpetas(data);
  const now = Date.now(); const notes = []; const cards = []; const r = { nuevas: 0, arregladas: 0, iguales: 0, tarjetas: 0, carpetas: nf };
  // primero las imágenes: si algo falla, no quedan tarjetas sin dibujo
  const hay = new Map((await db.getAll('media')).map((m) => [m.id, m]));
  for (const m of data.media || []) {
    const l = hay.get(m.id); if (l && !l.deleted && l.blob) continue;
    const blob = await (await fetch(m.data)).blob();
    await db.put('media', { id: m.id, blob, type: m.type, size: blob.size, createdAt: now, updatedAt: now });
  }
  const orden = [...data.notes].sort((a, b) => a.createdAt - b.createdAt);
  orden.forEach((n, i) => {
    const l = state.notes.get(n.id);
    if (l && !l.deleted) {
      if (!l.h || l.h === n.h || l.h0 !== huella(l)) { r.iguales++; return; } // igual, o la editaste tú: no se toca
      notes.push({ ...l, type: n.type, front: n.front, back: n.back, text: n.text, extra: n.extra, image: n.image, rects: n.rects, ioMode: n.ioMode, h: n.h, h0: huella(n), updatedAt: now }); r.arregladas++;
    } else { notes.push({ ...n, h0: huella(n), folderId: dest.get(n.folderId), createdAt: now + i, updatedAt: now, deleted: false }); r.nuevas++; }
  });
  for (const n of notes) {
    const want = desiredOrds(n); const old = cardsOfNote(n.id);
    for (const ord of want) {
      const c = old.find((x) => x.ord === ord);
      if (c && !c.deleted) continue;
      cards.push({ ...newCardState(now), id: c ? c.id : `${n.id}.${ord}`, noteId: n.id, ord, folderId: n.folderId, createdAt: n.createdAt, updatedAt: now, deleted: false }); r.tarjetas++;
    }
    for (const c of old) if (!c.deleted && !want.includes(c.ord)) cards.push({ ...c, deleted: true, updatedAt: now });
  }
  await db.putMany('notes', notes); await db.putMany('cards', cards);
  notes.forEach((x) => state.notes.set(x.id, x)); cards.forEach((x) => state.cards.set(x.id, x));
  notify();
  return r;
}
