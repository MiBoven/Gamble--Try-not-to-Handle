// Gamble — everything is kept in this browser (IndexedDB), nothing leaves the device.
// rolls: { id, ts, n, values (physical faces), pip, instant, source ('free' | 'yacht'), gameId?, player? }
// games: { id, type, createdAt, updatedAt, finishedAt, players, scores, turn, note }

const DB_NAME = 'gamble';
const DB_VERSION = 1;
let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('rolls')) {
        const s = db.createObjectStore('rolls', { keyPath: 'id', autoIncrement: true });
        s.createIndex('ts', 'ts');
      }
      if (!db.objectStoreNames.contains('games')) {
        const g = db.createObjectStore('games', { keyPath: 'id' });
        g.createIndex('createdAt', 'createdAt');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run(store, mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const s = tx.objectStore(store);
    let result;
    const r = fn(s);
    if (r && 'onsuccess' in r) r.onsuccess = () => { result = r.result; };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

const changeListeners = [];
export function onRollsChanged(fn) { changeListeners.push(fn); }
function changed() { changeListeners.forEach((fn) => fn()); }

export async function addRoll(roll) {
  const id = await run('rolls', 'readwrite', (s) => s.add({ ts: Date.now(), ...roll }));
  changed();
  return id;
}
export async function deleteRoll(id) {
  await run('rolls', 'readwrite', (s) => s.delete(id));
  changed();
}
export function getAllRolls() {
  return run('rolls', 'readonly', (s) => s.index('ts').getAll());
}
export function countRolls() {
  return run('rolls', 'readonly', (s) => s.count());
}
export async function clearRolls() {
  await run('rolls', 'readwrite', (s) => s.clear());
  changed();
}
// Adds rolls from an import; returns how many were new (same time and faces = already there).
export async function importRolls(list) {
  const have = new Set((await getAllRolls()).map((r) => `${r.ts}|${r.values.join(',')}`));
  const fresh = list.filter((r) => !have.has(`${r.ts}|${r.values.join(',')}`));
  if (fresh.length) {
    await run('rolls', 'readwrite', (s) => {
      fresh.forEach((r) => { const c = { ...r }; delete c.id; s.add(c); });
    });
    changed();
  }
  return fresh.length;
}

export function putGame(game) {
  return run('games', 'readwrite', (s) => s.put({ ...game, updatedAt: Date.now() }));
}
export function getGame(id) {
  return run('games', 'readonly', (s) => s.get(id));
}
export async function getAllGames() {
  const all = await run('games', 'readonly', (s) => s.getAll());
  return all.sort((a, b) => b.createdAt - a.createdAt);
}
export function deleteGame(id) {
  return run('games', 'readwrite', (s) => s.delete(id));
}
