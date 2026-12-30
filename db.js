// Capa mínima sobre IndexedDB (sin dependencias).
const DB_NAME = 'hojas-db';
const DB_VERSION = 3;
export const STORES = ['folders', 'notes', 'cards', 'media', 'reviews', 'sessions', 'topics'];

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) {
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('La base de datos está abierta en otra pestaña con una versión antigua.'));
  });
  return dbPromise;
}

function run(storeName, mode, fn) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;
    const req = fn(store);
    if (req && typeof req === 'object' && 'onsuccess' in req) {
      req.onsuccess = () => { result = req.result; };
    }
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transacción abortada'));
  }));
}

export const getAll = (s) => run(s, 'readonly', (st) => st.getAll());
export const get = (s, id) => run(s, 'readonly', (st) => st.get(id));
export const getKeys = (s) => run(s, 'readonly', (st) => st.getAllKeys());
export const put = (s, value) => run(s, 'readwrite', (st) => { st.put(value); });
export const putMany = (s, values) => run(s, 'readwrite', (st) => { for (const v of values) st.put(v); });
export const del = (s, id) => run(s, 'readwrite', (st) => { st.delete(id); });
export const clear = (s) => run(s, 'readwrite', (st) => { st.clear(); });
