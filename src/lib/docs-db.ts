/**
 * Tiny IndexedDB wrapper for storing uploaded document files.
 * File metadata lives in the app store; the binary content lives here
 * because localStorage is far too small for Excel/Word/PPT files.
 */

const DB_NAME = 'pmd_docs_v1';
const STORE = 'files';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
    tx.onabort = () => reject(tx.error);
  });
}

export async function saveDocBlob(id: string, blob: Blob): Promise<void> {
  await withStore('readwrite', (s) => s.put(blob, id));
}

export async function loadDocBlob(id: string): Promise<Blob | undefined> {
  const result = await withStore<Blob | undefined>('readonly', (s) => s.get(id));
  return result ?? undefined;
}

export async function deleteDocBlob(id: string): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.delete(id));
  } catch {
    // best effort cleanup
  }
}

export async function clearAllDocBlobs(): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.clear());
  } catch {
    // best effort cleanup
  }
}
