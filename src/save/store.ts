/**
 * セーブの 入れ物（キー → 値）。ふだんは IndexedDB（データベース samplegame の saves）。
 * テストでは memoryStore を つかう（IndexedDB の ない 環境でも セーブの きまりを しらべられる）。
 */
export interface SaveStore {
  get(key: string): Promise<unknown>;
  /** いくつかの キーを まとめて 書く（IndexedDB では 1 つの トランザクション） */
  put(entries: Record<string, unknown>): Promise<void>;
  delete(key: string): Promise<void>;
}

const DB = 'samplegame';
const STORE = 'saves';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** 1 つの トランザクションで fn を する。書くときは 書きおわる（complete）まで まつ */
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    let result: T | undefined;
    const req = fn(t.objectStore(STORE));
    if (req) req.onsuccess = () => { result = req.result; };
    t.oncomplete = () => { db.close(); resolve(result); };
    t.onerror = () => { db.close(); reject(t.error); };
    t.onabort = () => { db.close(); reject(t.error ?? new Error('セーブの 書きこみが とちゅうで 止まりました')); };
  });
}

export function indexedDbStore(): SaveStore {
  return {
    get: (key) => tx<unknown>('readonly', (s) => s.get(key)),
    put: async (entries) => { await tx('readwrite', (s) => { for (const [k, v] of Object.entries(entries)) s.put(v, k); }); },
    delete: async (key) => { await tx('readwrite', (s) => s.delete(key)); },
  };
}

/** メモリの 入れ物（テスト用）。IndexedDB と おなじく 書いた 値の 写しを もつ */
export function memoryStore(init: Record<string, unknown> = {}): SaveStore & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>(Object.entries(init).map(([k, v]) => [k, structuredClone(v)]));
  return {
    data,
    get: async (key) => structuredClone(data.get(key)),
    put: async (entries) => { for (const [k, v] of Object.entries(entries)) data.set(k, structuredClone(v)); },
    delete: async (key) => { data.delete(key); },
  };
}
