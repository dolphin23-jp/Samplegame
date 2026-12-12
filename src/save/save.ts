/**
 * セーブデータ。IndexedDB に保存し、ファイルへの書き出し・読み込みもできる。
 * iPad の Safari はしばらく開かないサイトのデータを消すことがあるため、書き出しを保険にする。
 */
export const SAVE_VERSION = 1;

export interface Settings {
  bgmVolume: number; // 0..1
  sfxVolume: number;
  textSpeed: 0 | 1 | 2; // おそい / ふつう / はやい
  touchControls: 'auto' | 'always' | 'hidden';
  /** パイロット用: 道路の BGM を AI モデルごとに聴き比べる */
  routeBgm: 'route1' | 'route1_lyria';
}

export interface SaveData {
  version: number;
  savedAt: string | null;
  playSeconds: number;
  player: { map: string; x: number; y: number; facing: 'up' | 'down' | 'left' | 'right' };
  flags: Record<string, boolean>;
  settings: Settings;
}

export function newSave(): SaveData {
  return {
    version: SAVE_VERSION,
    savedAt: null,
    playSeconds: 0,
    player: { map: 'test_village', x: 9, y: 9, facing: 'down' },
    flags: {},
    settings: { bgmVolume: 0.8, sfxVolume: 0.9, textSpeed: 1, touchControls: 'auto', routeBgm: 'route1' },
  };
}

/** 古い形式のセーブを最新形式に直す（項目が増えたときの互換性のため） */
export function migrate(raw: unknown): SaveData {
  const base = newSave();
  if (!raw || typeof raw !== 'object') throw new Error('セーブデータの形式が正しくありません');
  const r = raw as Partial<SaveData>;
  if (typeof r.version !== 'number' || r.version > SAVE_VERSION) throw new Error('このバージョンでは読み込めないセーブデータです');
  return {
    ...base,
    ...r,
    version: SAVE_VERSION,
    player: { ...base.player, ...(r.player ?? {}) },
    flags: { ...(r.flags ?? {}) },
    settings: { ...base.settings, ...(r.settings ?? {}) },
  };
}

const DB = 'samplegame';
const STORE = 'saves';
const SLOT = 'slot1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadSave(): Promise<SaveData | null> {
  try {
    const raw = await tx<unknown>('readonly', (s) => s.get(SLOT));
    return raw ? migrate(raw) : null;
  } catch {
    return null;
  }
}

export async function writeSave(data: SaveData): Promise<void> {
  data.savedAt = new Date().toISOString();
  await tx('readwrite', (s) => s.put(structuredClone(data), SLOT));
}

/** 設定だけを保存する（ゲームの進行は保存しない） */
export async function writeSettings(settings: Settings): Promise<void> {
  const cur = (await loadSave()) ?? newSave();
  cur.settings = settings;
  await tx('readwrite', (s) => s.put(structuredClone(cur), SLOT));
}

/** ブラウザにデータを消さないよう頼む（許可されるとは限らない） */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export function exportSave(data: SaveData): void {
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  a.download = `samplegame-save-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
  a.href = URL.createObjectURL(blob);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
