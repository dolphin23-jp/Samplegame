/**
 * セーブデータ。IndexedDB に保存し、ファイルへの書き出し・読み込みもできる。
 * iPad の Safari はしばらく開かないサイトのデータを消すことがあるため、書き出しを保険にする。
 */
import type { Monster } from '../game/monster';
import { DEFAULT_DIFFICULTY, type Difficulty } from '../game/difficulty';
import type { FacilitySave } from '../game/facility';

export const SAVE_VERSION = 2;

export type Facing = 'up' | 'down' | 'left' | 'right';

export interface Settings {
  bgmVolume: number; // 0..1
  sfxVolume: number;
  textSpeed: 0 | 1 | 2 | 3; // おそい / ふつう / はやい / いっしゅん
  /** 画面の操作ボタン（touch = ボタンを出さず タッチだけで あそぶ） */
  touchControls: 'auto' | 'always' | 'hidden' | 'touch';
  /** わざのアニメーション */
  battleAnim: boolean;
  /** わざの アニメーションの はやさ（2 = はやい。省略は ふつう） */
  battleSpeed?: 1 | 2;
  /** 相手が倒れたとき、入れ替えるかたずねる（いれかえ）／たずねない（かちぬき） */
  battleStyle: 'shift' | 'set';
  /** むずかしさ（game/difficulty.ts） */
  difficulty: Difficulty;
  /** たたかいで わざの こうか（ばつぐん など）を 出す（あったことの ある あいてだけ） */
  typeHints: boolean;
  /** いこいのいえで やすんだら 自動で レポートを かく */
  autosave: boolean;
  /** つれあるき（手持ちの先頭が うしろを ついて歩く）。古いセーブには無いので、読み込むと 既定の true になる */
  follower: boolean;
}

export interface SaveData {
  version: number;
  savedAt: string | null;
  playSeconds: number;
  /** はじめの会話（名前を決めるところ）を済ませたか */
  started: boolean;
  name: string;
  rival: string;
  player: { map: string; x: number; y: number; facing: Facing };
  /** 全滅したときに戻る場所（最後に立ち寄った いこいのいえ） */
  respawn: { map: string; x: number; y: number };
  money: number;
  party: Monster[];
  /** ボックス（30 匹ずつ） */
  boxes: Monster[][];
  bag: Record<string, number>;
  /** 図鑑（見た・つかまえた種族の id） */
  seen: string[];
  caught: string[];
  /** 試練の証（試練の id） */
  badges: string[];
  flags: Record<string, boolean>;
  vars: Record<string, number>;
  /** むしよけの残り歩数 */
  repel: number;
  settings: Settings;
  /** バトル施設（かざしるべの やかた）の きろく。はじめて 入るまで 無い（src/game/facility.ts の getFacility で 読む） */
  facility?: FacilitySave;
}

export const BOX_COUNT = 8;
export const BOX_SIZE = 30;

export function defaultSettings(): Settings {
  return {
    bgmVolume: 0.8, sfxVolume: 0.9, textSpeed: 1, touchControls: 'auto', battleAnim: true, battleStyle: 'shift',
    typeHints: true, autosave: true, follower: true, difficulty: DEFAULT_DIFFICULTY,
  };
}

export function newSave(): SaveData {
  return {
    version: SAVE_VERSION,
    savedAt: null,
    playSeconds: 0,
    started: false,
    name: 'ソラ',
    rival: 'カイ',
    player: { map: 'home_2f', x: 4, y: 4, facing: 'down' },
    respawn: { map: 'satoyama', x: 10, y: 12 },
    money: 3000,
    party: [],
    boxes: Array.from({ length: BOX_COUNT }, () => []),
    bag: {},
    seen: [],
    caught: [],
    badges: [],
    flags: {},
    vars: {},
    repel: 0,
    settings: defaultSettings(),
  };
}

/** 古い形式のセーブを最新形式に直す（項目が増えたときの互換性のため） */
export function migrate(raw: unknown): SaveData {
  const base = newSave();
  if (!raw || typeof raw !== 'object') throw new Error('セーブデータの形式が正しくありません');
  const r = raw as Partial<SaveData>;
  if (typeof r.version !== 'number' || r.version > SAVE_VERSION) throw new Error('このバージョンでは読み込めないセーブデータです');
  const settings = { ...base.settings, ...(r.settings ?? {}) } as Settings & { routeBgm?: string };
  delete settings.routeBgm;
  // v1 はパイロット版（試し歩きの村だけ）。進行は引き継がず、設定だけ残す
  if (r.version < 2) return { ...base, settings };
  const boxes = Array.from({ length: BOX_COUNT }, (_, i) => [...(r.boxes?.[i] ?? [])]);
  return {
    ...base,
    ...r,
    version: SAVE_VERSION,
    player: { ...base.player, ...(r.player ?? {}) },
    respawn: { ...base.respawn, ...(r.respawn ?? {}) },
    party: [...(r.party ?? [])],
    boxes,
    bag: { ...(r.bag ?? {}) },
    seen: [...(r.seen ?? [])],
    caught: [...(r.caught ?? [])],
    badges: [...(r.badges ?? [])],
    flags: { ...(r.flags ?? {}) },
    vars: { ...(r.vars ?? {}) },
    settings,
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

/** 最後に書き出した日（この端末。'YYYY-MM-DD'） */
const LAST_EXPORT = 'samplegame.lastExport';

export function lastExportDay(): string | null {
  try { return localStorage.getItem(LAST_EXPORT); } catch { return null; }
}

export function exportSave(data: SaveData): void {
  try { localStorage.setItem(LAST_EXPORT, localDay()); } catch { /* 書けなくても書き出しは続ける */ }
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

/** その日の日付（端末の時刻。'YYYY-MM-DD'） */
export function localDay(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
