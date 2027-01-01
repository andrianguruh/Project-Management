import { isSupabaseConfigured, supabase } from './supabase';

/**
 * Document binary storage:
 * - Primary: Supabase Storage private bucket `project-docs` (when configured & signed in)
 * - Cache / Fallback: local browser IndexedDB (`pmd_docs_v1`)
 */

const DB_NAME = 'pmd_docs_v1';
const STORE = 'files';
const STORAGE_BUCKET = 'project-docs';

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
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(id, blob, {
        upsert: true,
        contentType: blob.type || 'application/octet-stream',
      });
    if (error) {
      console.warn('[Supabase Storage] upload failed, falling back to local IndexedDB:', error.message);
    }
  }

  try {
    await withStore('readwrite', (s) => s.put(blob, id));
  } catch {
    // ignore local cache quota errors if remote upload succeeded
  }
}

export async function loadDocBlob(id: string): Promise<Blob | undefined> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(id);
    if (!error && data) {
      // Cache locally for faster subsequent previews
      try {
        await withStore('readwrite', (s) => s.put(data, id));
      } catch {
        // ignore cache error
      }
      return data;
    }
  }

  try {
    const result = await withStore<Blob | undefined>('readonly', (s) => s.get(id));
    return result ?? undefined;
  } catch {
    return undefined;
  }
}

export async function deleteDocBlob(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.storage.from(STORAGE_BUCKET).remove([id]);
    } catch {
      // best effort remote cleanup
    }
  }

  try {
    await withStore('readwrite', (s) => s.delete(id));
  } catch {
    // best effort local cleanup
  }
}

export async function clearAllDocBlobs(): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.clear());
  } catch {
    // best effort cleanup
  }
}
