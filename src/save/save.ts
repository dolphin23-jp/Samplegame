/**
 * セーブデータ。IndexedDB に保存し、ファイルへの書き出し・読み込みもできる。
 * iPad の Safari はしばらく開かないサイトのデータを消すことがあるため、書き出しを保険にする。
 *
 * 入れ物（IndexedDB の saves）の キー:
 *  - slot1〜slot3: 3 つの スロット（それぞれ SaveData。むかしの 1 つだけの セーブは slot1 に あるので そのまま スロット 1）
 *  - meta: { lastSlot, settings }。せっていは スロットに 共通で、meta.settings が 正（スロットを 読むときに 上書きする）
 *
 * 版: v1 パイロット版（設定だけ ひきつぐ）→ v2 体験版 → v3 地方（campaign）と 本編の 項目（どれも 省略できる）
 */
import type { Monster } from '../game/monster';
import { DEFAULT_DIFFICULTY, type Difficulty } from '../game/difficulty';
import type { FacilitySave } from '../game/facility';
import type { ClockMode, ClockSave } from '../game/clock';
import type { QuestSave } from '../game/quests';
import type { ResearchSave } from '../game/research';
import type { DaycareSave } from '../game/daycare';
import type { ChainSave } from '../game/chain';
import type { UtsuroiSave } from '../game/utsuroi';
import { CAMPAIGN_INFO, DEFAULT_CAMPAIGN, isCampaign, type Campaign } from '../world/campaign';
import { indexedDbStore, type SaveStore } from './store';

export const SAVE_VERSION = 3;

export type Facing = 'up' | 'down' | 'left' | 'right';

export interface Settings {
  bgmVolume: number; // 0..1
  sfxVolume: number;
  /** 環境音（風・波・虫など）の 大きさ 0..1（省略は AMB_VOLUME_DEFAULT。docs/v2/MUSIC.md §6） */
  ambVolume?: number;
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
  /** 依頼を 受けられる 人の 頭の 上に しるしを 出す（省略は 出す） */
  questMarks?: boolean;
  /** みちしるべ: つぎの 目あてへの 出口を 矢印で 出す（省略は 出さない） */
  navArrow?: boolean;
  /** つれあるき（手持ちの先頭が うしろを ついて歩く）。古いセーブには無いので、読み込むと 既定の true になる */
  follower: boolean;
  /** とけい（game: ゲームの とけい（標準）／real: ほんものの とけい。省略は game。game/clock.ts） */
  clockMode?: ClockMode;
}

export interface SaveData {
  version: number;
  /** 地方（v3 から。古い セーブは 'soratsugi'）。読む マップ・図鑑の 並び・最初の 場所が きまる */
  campaign: Campaign;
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

  // ---- v3 で ふえた 項目（本編の しくみ用。どれも 省略できる。古い セーブには 無く、無くても うごく）
  /** 時計（ゲームの とけいの とき。game/clock.ts） */
  clock?: ClockSave;
  /** 依頼（依頼の id → ようす。game/quests.ts） */
  quests?: Record<string, QuestSave>;
  /** 図鑑の 調査（種族の id → 数えた 回数。game/research.ts） */
  research?: Record<string, ResearchSave>;
  /** 実績（実績の id → とった 日 'YYYY-MM-DD'） */
  achievements?: Record<string, string>;
  /** トレーナーカードの 称号 */
  title?: string;
  /** あずかりや（game/daycare.ts） */
  daycare?: DaycareSave;
  /** 色ちがいの 連鎖（game/chain.ts） */
  chain?: ChainSave;
  /** 地図の 踏破（入った マップの id） */
  visited?: string[];
  /** 見つけた 名所の id */
  landmarks?: string[];
  /**
   * うつろいの いせき（クリア後。game/utsuroi.ts の getUtsuroi で 読む。はじめて 入るまで 無い）。
   * 探検の とちゅうは run に ほんものの 手持ち・ボックス・バッグを しまって いる（save.party などは 探検用）
   */
  utsuroi?: UtsuroiSave;
}

/** 環境音の 大きさの 既定（せっていに まだ 無い とき） */
export const AMB_VOLUME_DEFAULT = 0.8;

export const BOX_COUNT = 20;
export const BOX_SIZE = 30;

export function defaultSettings(): Settings {
  return {
    bgmVolume: 0.8, sfxVolume: 0.9, textSpeed: 1, touchControls: 'auto', battleAnim: true, battleStyle: 'shift',
    typeHints: true, autosave: true, follower: true, difficulty: DEFAULT_DIFFICULTY,
  };
}

/** あたらしい セーブ（はじめの 場所は 地方ごと。world/campaign.ts） */
export function newSave(campaign: Campaign = DEFAULT_CAMPAIGN): SaveData {
  const c = CAMPAIGN_INFO[campaign];
  return {
    version: SAVE_VERSION,
    campaign,
    savedAt: null,
    playSeconds: 0,
    started: false,
    name: 'ソラ',
    rival: 'カイ',
    player: { ...c.start },
    respawn: { ...c.respawn },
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
  if (!raw || typeof raw !== 'object') throw new Error('セーブデータの形式が正しくありません');
  const r = raw as Partial<SaveData>;
  if (typeof r.version !== 'number' || r.version > SAVE_VERSION) throw new Error('このバージョンでは読み込めないセーブデータです');
  const settings = normalizeSettings(r.settings);
  // v1 はパイロット版（試し歩きの村だけ）。進行は引き継がず、設定だけ残す
  if (r.version < 2) return { ...newSave(), settings };
  // v2 までは 体験版（ソラツギ地方）だけ。v3 からは 地方を もつ
  const campaign = isCampaign(r.campaign) ? r.campaign : DEFAULT_CAMPAIGN;
  const base = newSave(campaign);
  const boxes = Array.from({ length: BOX_COUNT }, (_, i) => [...(r.boxes?.[i] ?? [])]);
  const out: SaveData = {
    ...base,
    ...r,
    version: SAVE_VERSION,
    campaign,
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
  grantLateRewards(out);
  return out;
}

/**
 * 依頼の ごほうびに あとから 足した 大事な もの。足す まえに もう ほうこく（claimed）して いた セーブにも わたす。
 * 何度 読んでも 1 つだけ（もって いれば なにも しない。大事な ものは 捨てられない・ほかの 依頼で とられない）
 */
export const LATE_QUEST_REWARDS: readonly { quest: string; item: string }[] = [
  // Q07 ずかん 40（ナガメの スケッチは 依頼の のこりの とき 足した。図鑑の すみかの ちずが こまかく なる）
  { quest: 'mh_q07', item: 'nagame_sketch' },
];

export function grantLateRewards(s: SaveData): void {
  for (const { quest, item } of LATE_QUEST_REWARDS) {
    if (s.quests?.[quest]?.state === 'claimed' && !((s.bag[item] ?? 0) > 0)) s.bag[item] = 1;
  }
}

/** 古い 項目を けして、足りない 項目を 既定の 値で おぎなう */
function normalizeSettings(raw: unknown): Settings {
  const settings = { ...defaultSettings(), ...(raw && typeof raw === 'object' ? raw : {}) } as Settings & { routeBgm?: string };
  delete settings.routeBgm;
  return settings;
}

// ------------------------------------------------------------ 3 つの スロットと meta
export type SlotId = 1 | 2 | 3;
export const SLOT_IDS: readonly SlotId[] = [1, 2, 3];

/** スロットに 共通の ことがら（設定と、さいごに つかった スロット） */
export interface SaveMeta {
  lastSlot: SlotId;
  settings: Settings;
}

/** タイトルで 見せる スロットの ようす（save: 読めた セーブ・null は からっぽ／error: 読めない ときの わけ） */
export interface SlotInfo {
  slot: SlotId;
  save: SaveData | null;
  error: string | null;
}

const META = 'meta';
const slotKey = (slot: SlotId) => `slot${slot}`;

let store: SaveStore = indexedDbStore();

/** 入れ物を かえる（テストで memoryStore を つかう） */
export function setSaveStore(s: SaveStore): void {
  store = s;
}

export function isSlotId(v: unknown): v is SlotId {
  return v === 1 || v === 2 || v === 3;
}

/**
 * meta を 読む。無ければ つくる: むかしの セーブ（slot1）が あれば その 設定から（書いておく）、無ければ 既定の 設定。
 * fresh: meta も slot1 も 無い（この 端末で はじめて あそぶ）
 */
export async function loadMeta(): Promise<{ meta: SaveMeta; fresh: boolean }> {
  const raw = (await store.get(META)) as Partial<SaveMeta> | undefined;
  if (raw && typeof raw === 'object') {
    return { meta: { lastSlot: isSlotId(raw.lastSlot) ? raw.lastSlot : 1, settings: normalizeSettings(raw.settings) }, fresh: false };
  }
  const legacy = await store.get(slotKey(1));
  let settings = defaultSettings();
  if (legacy) {
    try { settings = migrate(legacy).settings; } catch { /* 読めない セーブでも 設定は 既定で つくる */ }
  }
  const meta: SaveMeta = { lastSlot: 1, settings };
  if (legacy) await store.put({ [META]: meta });
  return { meta, fresh: !legacy };
}

/** スロットを 読む（からっぽは null。読めない データは 例外）。せっていは meta の ものに 上書きする */
export async function loadSlot(slot: SlotId): Promise<SaveData | null> {
  const raw = await store.get(slotKey(slot));
  if (!raw) return null;
  const data = migrate(raw);
  data.settings = (await loadMeta()).meta.settings;
  return data;
}

/** 3 つの スロットの ようす（タイトル用。せっていは 上書きしない） */
export async function readSlots(): Promise<SlotInfo[]> {
  const out: SlotInfo[] = [];
  for (const slot of SLOT_IDS) {
    let raw: unknown;
    try {
      raw = await store.get(slotKey(slot));
    } catch {
      // 入れ物が つかえない（プライベートブラウズなど）ときは からっぽ として 見せる
      out.push({ slot, save: null, error: null });
      continue;
    }
    if (!raw) { out.push({ slot, save: null, error: null }); continue; }
    try {
      out.push({ slot, save: migrate(raw), error: null });
    } catch (e) {
      out.push({ slot, save: null, error: (e as Error).message || 'よみこめません' });
    }
  }
  return out;
}

/**
 * つづきから あそべる セーブか。むかしの 版は 設定を かえただけでも slot1 に 書いていたので、
 * いちども レポートを かいていない（savedAt が ない）ものや、なにも すすめていない ものは からっぽ あつかい
 */
export function slotUsed(s: SaveData | null): s is SaveData {
  return !!s && !!s.savedAt && (s.started || s.party.length > 0 || Object.keys(s.flags).length > 0);
}

/** レポートを かく（スロットと meta。meta の せっていも この セーブの せっていに する） */
export async function writeSave(data: SaveData, slot: SlotId): Promise<void> {
  data.savedAt = new Date().toISOString();
  await store.put({
    [slotKey(slot)]: structuredClone(data),
    [META]: { lastSlot: slot, settings: structuredClone(data.settings) } satisfies SaveMeta,
  });
}

/** 設定だけを保存する（ゲームの進行は保存しない。meta に 書く） */
export async function writeSettings(settings: Settings): Promise<void> {
  const { meta } = await loadMeta();
  await store.put({ [META]: { ...meta, settings: structuredClone(settings) } satisfies SaveMeta });
}

/** meta を 書く（タイトルで スロットを えらんだ とき: さいごに つかった スロットと いまの せってい） */
export async function writeMeta(meta: SaveMeta): Promise<void> {
  await store.put({ [META]: { lastSlot: meta.lastSlot, settings: structuredClone(meta.settings) } satisfies SaveMeta });
}

/** スロットを けす（meta と ほかの スロットは そのまま） */
export async function deleteSlot(slot: SlotId): Promise<void> {
  await store.delete(slotKey(slot));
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

/** 書き出しの ファイル名（スロットと 地方を 入れる。例: samplegame-slot2-soratsugi-20261213-0930.json） */
export function exportFileName(data: Pick<SaveData, 'campaign'>, slot: SlotId, d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `samplegame-slot${slot}-${data.campaign}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
}

/** ファイルに 書き出す（Safari では ボタンを タップした その中で よぶ こと） */
export function exportSave(data: SaveData, slot: SlotId): void {
  try { localStorage.setItem(LAST_EXPORT, localDay()); } catch { /* 書けなくても書き出しは続ける */ }
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.download = exportFileName(data, slot);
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
