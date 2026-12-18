/* A tiny IndexedDB key-value store for uploaded files (games). IndexedDB holds far more than
   localStorage, so a few-megabyte game fits. Everything stays in this browser. */

const DB_NAME = "terpfeed";
const STORE = "files";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = action(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result as T);
        };
        tx.onerror = () => reject(tx.error);
      }),
  );
}

export const putFile = (key: string, value: string) => run<IDBValidKey>("readwrite", (s) => s.put(value, key));
export const getFile = (key: string) => run<string | undefined>("readonly", (s) => s.get(key));
export const deleteFile = (key: string) => run<undefined>("readwrite", (s) => s.delete(key));
