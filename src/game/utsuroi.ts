/**
 * うつろいの いせき（docs/v2/FEATURES.md §15）の しくみ（画面を もたない。テストで そのまま 動かせる）。
 *  - ルール: 「もちこみ」（手持ちから 3〜6 匹。レベルは 50 に そろえた 写し。バトル施設と おなじ）と
 *    「げんちちょうたつ」（借りた 1 匹から はじめ、中で つかまえて 仲間に する。出たら みな 返す）
 *  - 探検の あいだは 手持ち・ボックス・バッグ・むしよけ・全滅の もどり先を run.stash に しまい、探検用の ものに さしかえる。
 *    ほんものの 手持ちには さわらない（endRun で そのまま もどす）。セーブには run ごと 書くので、とちゅうで セーブ・読みこみ できる
 *  - 階は シード（日替わりの「きょうの いせき」は 日付から）と 階の 数で きまる（generateFloor。部屋と 通路の 文字の 地図）
 *  - 5 階ごとに 休みの 部屋（いずみ・そとへ でる いし）、10 階ごとに 主（ぬし。たおすと いずみが わく）
 *  - ごほうびは 遺跡の かけら（save.utsuroi.shards）。そとへ でれば ぜんぶ、まけたら 半分（切り上げ）を もちかえる
 * マップ・人・できごとに するのは src/world/mihate/utsuroi/。
 */
import { FACILITY_BANNED } from '../data/facility';
import { MIHATE_DEX } from '../data/dexMihate';
import type { SpeciesData } from '../data/schema';
import { SPECIES } from '../data/species';
import { TSUWAMONO_DEX } from '../data/speciesTsuwamono';
import { TSUWAMONO2_DEX } from '../data/speciesTsuwamono2';
import { NEW_ERA_DEX } from '../data/speciesNewEra';
import { TOKOHARU_RUINS_WILD_POOL, tokoharuDeepLegends } from '../data/tokoharuObtain';
import type { Facing, SaveData } from '../save/save';
import type { EncSlot } from '../world/types';
import { flatLevelCopy, mixSeed, seededRng } from './facility';
import { createMonster, fullHeal, type Monster } from './monster';
import { addItem } from './state';

// ------------------------------------------------------------ ルール
export type UtsuroiRule = 'motikomi' | 'genchi';
export const UTSUROI_RULES: readonly UtsuroiRule[] = ['motikomi', 'genchi'];
export const RULE_NAME: Record<UtsuroiRule, string> = { motikomi: 'もちこみ', genchi: 'げんちちょうたつ' };
/** daily: きょうの いせき（日付で きまる 形。だれでも おなじ）／free: うつろう いせき（入るたびに かわる） */
export type UtsuroiMode = 'daily' | 'free';
export const MODE_NAME: Record<UtsuroiMode, string> = { daily: 'きょうの いせき', free: 'うつろう いせき' };

/** もちこみ: えらぶ 数と そろえる レベル（バトル施設と おなじ 出られない 種族） */
export const MOTIKOMI = { min: 3, max: 6, level: 50, banned: FACILITY_BANNED } as const;
/** げんちちょうたつ: 借りる 1 匹の レベルと、えらべる 数 */
export const RENTAL = { level: 10, choices: 3 } as const;
/** 休みの 部屋・主の 間隔 */
export const REST_EVERY = 5;
export const MASTER_EVERY = 10;
/** まけた ときに もちかえる かけらの わりあい（切り上げ） */
export const LOSS_KEEP = 0.5;
/** 探検の はじめの バッグ（ほんものの バッグは しまう） */
export const START_BAG: Record<UtsuroiRule, Record<string, number>> = {
  motikomi: { drop_m: 3, cure_all: 1, revive: 1 },
  genchi: { capsule: 5, drop_s: 3 },
};
/** 遺跡の 中の かけらの もらいかた */
export const SHARDS = {
  /** あたらしい 階に ついた（f 階） */
  floor: (f: number) => 1 + Math.floor(f / 5),
  /** しらべびとに かった */
  trainer: 2,
  /** 主を しずめた（f 階） */
  master: (f: number) => 5 + Math.floor(f / 2),
} as const;
/** 深さの 称号（その 階に ついたら） */
export const TITLES: readonly { floor: number; title: string }[] = [
  { floor: 10, title: 'いせきの あゆみて' },
  { floor: 25, title: 'うつろいの みちびと' },
  { floor: 50, title: 'そこなしの ちずかき' },
  { floor: 100, title: 'うつろいの ぬし' },
];

// ------------------------------------------------------------ 階の きまり
export type FloorKind = 'normal' | 'rest' | 'master';

/** 休みの 部屋が ある 階（5 階ごと。主の 階は 主を しずめると いずみが わく） */
export const isRestFloor = (f: number): boolean => f > 0 && f % REST_EVERY === 0;
/** 主の いる 階（10 階ごと） */
export const isMasterFloor = (f: number): boolean => f > 0 && f % MASTER_EVERY === 0;

export function floorKind(f: number): FloorKind {
  if (isMasterFloor(f)) return 'master';
  if (isRestFloor(f)) return 'rest';
  return 'normal';
}

/** 野生の レベルの はば（もちこみは 50 前後から、げんちは 1 けたから。どちらも 階ごとに 上がる） */
export function wildLevels(rule: UtsuroiRule, floor: number): [number, number] {
  const f = Math.max(1, floor);
  const base = rule === 'motikomi' ? 44 + f : 6 + f * 2;
  const lo = Math.max(2, Math.min(97, base));
  return [lo, Math.min(100, lo + (rule === 'motikomi' ? 3 : 2))];
}

// ------------------------------------------------------------ シード
/** きょうの いせきの シード（日の 番号。ゲームの とけいなら clock.day、ほんものなら その 土地の 日付） */
export function dailySeed(day: number): number {
  return mixSeed(Math.floor(day), 0x075e1);
}

const RULE_CODE: Record<UtsuroiRule, string> = { motikomi: 'm', genchi: 'g' };

/** 階の マップの id（ルール・シード・階で きまる。おなじ id なら いつも おなじ 形） */
export function floorMapId(rule: UtsuroiRule, seed: number, floor: number): string {
  return `utsuroi_${RULE_CODE[rule]}${(seed >>> 0).toString(36)}_${Math.max(1, Math.floor(floor))}`;
}

/** 階の マップの id を 読む（ちがう 形なら null） */
export function parseFloorId(id: string): { rule: UtsuroiRule; seed: number; floor: number } | null {
  const m = /^utsuroi_([mg])([0-9a-z]{1,7})_(\d{1,4})$/.exec(id);
  if (!m) return null;
  const seed = parseInt(m[2], 36);
  const floor = Number(m[3]);
  if (!Number.isFinite(seed) || seed > 0xffffffff || floor < 1) return null;
  return { rule: m[1] === 'm' ? 'motikomi' : 'genchi', seed, floor };
}

// ------------------------------------------------------------ 出てくる 種族
/** 遺跡だけで 出る 種族（MONSTERS.md §2.7 と、遺跡に すむ よろいの 種族。ふつうの 出現の 表とは べつの まれな 枠） */
export const RUINS_ONLY = ['yoroiko', 'karamusha', 'oboromusha', 'utsushimi'] as const;
/** ウツシミが 出はじめる 階 */
export const UTSUSHIMI_FLOOR = 15;
/** かせき → 種族（よみがえらせる。かせきの 道具は data/items.ts） */
export const FOSSIL_SPECIES: Record<string, string> = { fang_fossil: 'kokiba', antler_fossil: 'hiratsuno' };
/** よみがえらせた ときの レベル */
export const FOSSIL_LEVEL = 25;
/** つわもの（#383〜#387。対戦の 環境上位を ねらった 5 種）が 出はじめる 階 */
export const TSUWAMONO_FLOOR = 40;
/** つわもの 第2陣（#388〜#393。6 種）が 出はじめる 階 */
export const TSUWAMONO2_FLOOR = 50;
/** 新環境 30 傑（#394〜#423。30 種）が 出はじめる 階 */
export const NEW_ERA_FLOOR = 60;
/** つわもの枠の 出やすさ（ほかの 枠の 重みと おなじ ものさし） */
export const TSUWAMONO_WEIGHT = 3;
/** 最初の 3 匹の 系統（野生には 出さない） */
const STARTER_LINES = new Set(['mebaku', 'hikoro', 'hariko']);

const bst = (s: SpeciesData): number => s.base.reduce((a, b) => a + b, 0);

function lineBase(id: string): string {
  let s = SPECIES[id];
  for (let k = 0; k < 4 && s?.prevo && SPECIES[s.prevo]; k++) s = SPECIES[s.prevo];
  return s?.id ?? id;
}

/** その レベルの 野生として おかしくない すがたか（もう 進化している はずの もの・まだ 進化できない ものは のぞく） */
export function fitsLevel(s: SpeciesData, level: number): boolean {
  if ((s.evo ?? []).some((e) => 'level' in e && e.level <= level)) return false;
  if (s.prevo) {
    const p = SPECIES[s.prevo];
    const e = p?.evo?.find((x) => x.to === s.id);
    if (e && 'level' in e) return e.level <= level + 3;
    // 道具・なつき などの 進化は レベル 30 から
    return level >= 30;
  }
  return true;
}

let POOL: string[] | null = null;
/** ふつうの 出現の もと（ミハテ図鑑の うち、伝説・最初の 3 匹・遺跡だけの 種族を のぞく） */
export function ruinsPool(): string[] {
  POOL ??= MIHATE_DEX.filter((id) => {
    const s = SPECIES[id];
    return !!s && s.rarity !== 'special' && !STARTER_LINES.has(lineBase(id)) && !MOTIKOMI.banned.includes(id)
      && !(RUINS_ONLY as readonly string[]).includes(id);
  });
  return POOL;
}

function pickN<T>(rng: () => number, list: readonly T[], n: number): T[] {
  const rest = [...list];
  const out: T[] = [];
  while (out.length < n && rest.length) out.push(rest.splice(Math.floor(rng() * rest.length), 1)[0]);
  return out;
}

/** 階の 深さで 強さの 上限（種族値の 合計）。深いほど 強い 種族も 出る */
function bstCap(floor: number): number {
  return floor < 10 ? 450 : floor < 20 ? 520 : 9999;
}

/** その 階・レベルで 出る ふつうの 種族の 候補 */
function candidates(floor: number, level: number): string[] {
  const fit = ruinsPool().filter((id) => fitsLevel(SPECIES[id], level));
  const capped = fit.filter((id) => bst(SPECIES[id]) <= bstCap(floor));
  return capped.length >= 6 ? capped : fit;
}

/** よろいの 種族の うち その レベルに あう すがた */
function mushaFor(level: number): string {
  return level >= 55 ? 'oboromusha' : level >= 30 ? 'karamusha' : 'yoroiko';
}

/** トコハルの 裂け目枠で 出る 候補（レベルと 階の 深さに あう 非伝説トコハル種族） */
function tokoharuCandidates(floor: number, level: number): string[] {
  const fit = TOKOHARU_RUINS_WILD_POOL.filter((id) => SPECIES[id] && fitsLevel(SPECIES[id], level));
  const capped = fit.filter((id) => bst(SPECIES[id]) <= bstCap(floor));
  return capped.length >= 4 ? capped : fit;
}

/** 階の 出現表（5 種 ＋ 遺跡だけの まれな 枠 ＋ トコハルの 裂け目枠。草むらで 出る） */
export function floorEncounters(seed: number, floor: number, rule: UtsuroiRule): EncSlot[] {
  const [min, max] = wildLevels(rule, floor);
  const rng = seededRng(mixSeed(seed, floor, 0xe7c0));
  const picks = pickN(rng, candidates(floor, max), 5);
  const weights = [30, 25, 20, 15, 10];
  const out: EncSlot[] = picks.map((species, i) => ({ species, min, max, weight: weights[i] }));
  out.push({ species: mushaFor(max), min, max, weight: 6 });
  if (floor >= UTSUSHIMI_FLOOR) out.push({ species: 'utsushimi', min: max, max, weight: 2 });
  // 第 3 地方（トコハル）の 裂け目枠（既存 RNG に 影響しない 別シード）
  const tokRng = seededRng(mixSeed(seed, floor, 0x70c0));
  const tokPicks = pickN(tokRng, tokoharuCandidates(floor, max), 2);
  if (tokPicks[0]) out.push({ species: tokPicks[0], min, max, weight: 12 });
  if (tokPicks[1]) out.push({ species: tokPicks[1], min, max, weight: 8 });
  const deepLeg = tokoharuDeepLegends(floor);
  if (deepLeg.length) {
    const leg = deepLeg[Math.floor(tokRng() * deepLeg.length)];
    out.push({ species: leg, min: max, max, weight: 2 });
  }
  // つわもの枠（40 階から。既存の 枠の 乱数を ずらさない 別シード）
  if (floor >= TSUWAMONO_FLOOR) {
    const twRng = seededRng(mixSeed(seed, floor, 0x75a0));
    out.push({ species: TSUWAMONO_DEX[Math.floor(twRng() * TSUWAMONO_DEX.length)], min: max, max, weight: TSUWAMONO_WEIGHT });
  }
  // つわもの第2陣枠（50 階から。既存の 枠・第1陣の 乱数を ずらさない 別シード）
  if (floor >= TSUWAMONO2_FLOOR) {
    const tw2Rng = seededRng(mixSeed(seed, floor, 0x75a1));
    out.push({ species: TSUWAMONO2_DEX[Math.floor(tw2Rng() * TSUWAMONO2_DEX.length)], min: max, max, weight: TSUWAMONO_WEIGHT });
  }
  // 新環境 30 傑枠（60 階から。既存の 枠の 乱数を ずらさない 別シード）
  if (floor >= NEW_ERA_FLOOR) {
    const neRng = seededRng(mixSeed(seed, floor, 0x75a2));
    out.push({ species: NEW_ERA_DEX[Math.floor(neRng() * NEW_ERA_DEX.length)], min: max, max, weight: TSUWAMONO_WEIGHT });
  }
  return out;
}

/** げんちちょうたつの 借りる 候補（シードで きまる 3 匹。進化の ある たねの 種族） */
export function rentalChoices(seed: number): string[] {
  const rng = seededRng(mixSeed(seed, 0x4e47a1));
  const list = ruinsPool().filter((id) => {
    const s = SPECIES[id];
    return !s.prevo && (s.evo ?? []).length > 0 && fitsLevel(s, RENTAL.level) && bst(s) <= 360;
  });
  return pickN(rng, list, RENTAL.choices);
}

/** 借りる 1 匹（あたらしい モンスター。探検が おわると 返す） */
export function rentalMonster(species: string, rng: () => number = Math.random): Monster {
  return createMonster(species, RENTAL.level, { rng, metMap: 'utsuroi_isle' });
}

// ------------------------------------------------------------ 階の 形
export interface Pt { x: number; y: number }
export interface Room { x: number; y: number; w: number; h: number }

export interface FloorTrainer extends Pt {
  facing: Facing;
  /** 見える 距離（この 線の 上は ほかの 物を おかない） */
  sight: number;
  cls: string;
  name: string;
  sprite: string;
  intro: string;
  after: string;
  party: { species: string; level: number }[];
  ai: 0 | 1 | 2 | 3;
}

export interface FloorPlan {
  floor: number;
  kind: FloorKind;
  w: number;
  h: number;
  /** 地形（X かべ・f ゆか・g とおりみち・" くさむら・^ かいだん） */
  rows: string[];
  rooms: Room[];
  /** 着く 場所 */
  start: Pt;
  /** くだりの かいだん */
  stairs: Pt;
  /** 落ちている 道具 */
  items: (Pt & { item: string; count: number })[];
  /** かけらの かたまり（しらべると かけら） */
  shards: (Pt & { n: number })[];
  /** かせき（深い 階で まれに） */
  fossil: (Pt & { item: string }) | null;
  trainers: FloorTrainer[];
  /** 主（かいだんの まえに 立つ。しずめると いずみが わく） */
  master: (Pt & { species: string; level: number }) | null;
  /** 休みの 部屋の いずみ・そとへ でる いし・あずけいし（主の 階は 主を しずめた あと） */
  spring: Pt | null;
  exit: Pt | null;
  box: Pt | null;
  /** かざりの 置き物（かたい） */
  props: (Pt & { sprite: string })[];
  /** くらい 階 */
  dark: boolean;
  encounters: EncSlot[];
}

/** 地形の 文字 */
export const TILE = { wall: 'X', floor: 'f', path: 'g', grass: '"', stairs: '^' } as const;
const WALKABLE = new Set<string>([TILE.floor, TILE.path, TILE.grass, TILE.stairs]);

const RESEARCHERS: readonly { cls: string; sprite: string }[] = [
  { cls: 'いせきしらべ', sprite: 'scientist' },
  { cls: 'こだいずき', sprite: 'oldman' },
  { cls: 'たんけんか', sprite: 'hiker' },
  { cls: 'うらないし', sprite: 'mystic' },
  { cls: 'さすらいびと', sprite: 'ace_m' },
  { cls: 'さすらいびと', sprite: 'ace_f' },
];
const NAMES = ['アラタ', 'コトネ', 'シオン', 'ハヅキ', 'マドカ', 'トウヤ', 'ユズル', 'サヨ', 'カナメ', 'イオリ', 'ミナト', 'ツバキ', 'セツ', 'ヒビキ', 'ナギ', 'オリエ'];
const INTROS = [
  'この かいの きろくは わたしの もの！\nじゃまは させないよ！',
  'いせきの かべが また うごいた……\nきみも まよいこんだ くち？',
  'ふかく もぐるほど つよく なれる。\nためさせて もらうよ！',
  'かけらを あつめて いるんだ。\nしょうぶで ゆずって もらおう！',
  'まえに きた ときと かたちが ちがう。\nおもしろい いせきだ！',
];
const AFTERS = [
  'したの かいは もっと くらい らしい。',
  'かべの もようが すこし ずつ ちがう……\nきろくを とらなくちゃ。',
  'つかれたら やすみの へやを さがそう。',
];
const PROPS = ['ruin_broken', 'ruin_block', 'statue', 'rubble'];

const ITEM_POOL: Record<UtsuroiRule, { item: string; w: number; from?: number; count?: number }[]> = {
  motikomi: [
    { item: 'drop_l', w: 28 }, { item: 'drop_m', w: 18, count: 2 }, { item: 'cure_all', w: 14 }, { item: 'revive', w: 12 },
    { item: 'pp_drop', w: 8 }, { item: 'x_atk', w: 4 }, { item: 'drop_max', w: 6, from: 10 }, { item: 'revive_max', w: 3, from: 15 },
  ],
  genchi: [
    { item: 'capsule', w: 24, count: 2 }, { item: 'good_capsule', w: 18, from: 3 }, { item: 'high_capsule', w: 10, from: 8 },
    { item: 'drop_s', w: 14, count: 2 }, { item: 'drop_m', w: 10, from: 6 }, { item: 'revive', w: 8 }, { item: 'cure_all', w: 8 },
    { item: 'grow_candy', w: 6 },
  ],
};

function weighted<T extends { w: number }>(rng: () => number, list: readonly T[]): T {
  const total = list.reduce((a, b) => a + b.w, 0);
  let r = rng() * total;
  for (const e of list) {
    r -= e.w;
    if (r < 0) return e;
  }
  return list[list.length - 1];
}

const ri = (rng: () => number, lo: number, hi: number): number => lo + Math.floor(rng() * (hi - lo + 1));

class Cells {
  readonly c: string[][];
  constructor(readonly w: number, readonly h: number) {
    this.c = Array.from({ length: h }, () => Array.from({ length: w }, () => TILE.wall as string));
  }
  get(x: number, y: number): string { return this.c[y]?.[x] ?? TILE.wall; }
  set(x: number, y: number, t: string): void { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.c[y][x] = t; }
  rows(): string[] { return this.c.map((r) => r.join('')); }
}

const center = (r: Room): Pt => ({ x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) });
const key = (p: Pt, w: number): number => p.y * w + p.x;

/** 歩ける マスの 距離（4 方向。blocked の マスは 通れない） */
export function walkDistances(rows: readonly string[], from: Pt, blocked: ReadonlySet<number> = new Set()): Int32Array {
  const h = rows.length;
  const w = rows[0].length;
  const dist = new Int32Array(w * h).fill(-1);
  if (!WALKABLE.has(rows[from.y]?.[from.x])) return dist;
  const q = [from.x, from.y];
  dist[key(from, w)] = 0;
  for (let i = 0; i < q.length; i += 2) {
    const x = q[i];
    const y = q[i + 1];
    const d = dist[y * w + x];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const k = ny * w + nx;
      if (dist[k] >= 0 || blocked.has(k) || !WALKABLE.has(rows[ny][nx])) continue;
      dist[k] = d + 1;
      q.push(nx, ny);
    }
  }
  return dist;
}

/** 物を おいて よい マスの しらべ（まわり 8 マスが みな 歩けて、ほかの 物・とっておいた マスに となりあわない） */
class Placer {
  /** 物（かたい）が ある マス */
  readonly solid = new Set<number>();
  /** 物を おかない マス（着く 場所・かいだん・しらべびとの 見る 線 と その まわり） */
  readonly reserved = new Set<number>();
  constructor(private g: Cells) {}

  /** (x, y) と まわり 8 マスを とっておく */
  reserve(x: number, y: number, r = 1): void {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) this.reserved.add((y + dy) * this.g.w + x + dx);
  }

  ok(x: number, y: number, room?: Room): boolean {
    if (room && (x <= room.x || y <= room.y || x >= room.x + room.w - 1 || y >= room.y + room.h - 1)) return false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const t = this.g.get(x + dx, y + dy);
        if (!WALKABLE.has(t) || t === TILE.stairs) return false;
        const k = (y + dy) * this.g.w + x + dx;
        if (this.solid.has(k)) return false;
      }
    }
    return !this.reserved.has(y * this.g.w + x);
  }

  /** 部屋の 中の おける マスを 1 つ（なければ null） */
  pick(rng: () => number, room: Room, extra?: (x: number, y: number) => boolean): Pt | null {
    const cells: Pt[] = [];
    for (let y = room.y + 1; y < room.y + room.h - 1; y++) {
      for (let x = room.x + 1; x < room.x + room.w - 1; x++) if (this.ok(x, y, room) && (!extra || extra(x, y))) cells.push({ x, y });
    }
    return cells.length ? cells[Math.floor(rng() * cells.length)] : null;
  }

  put(p: Pt): void {
    this.solid.add(p.y * this.g.w + p.x);
  }
}

const DIR: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** 階を 作る（おなじ シード・階・ルールなら いつも おなじ） */
export function generateFloor(seed: number, floor: number, rule: UtsuroiRule): FloorPlan {
  const kind = floorKind(floor);
  if (kind === 'rest') return restFloor(seed, floor, rule);
  const rng = seededRng(mixSeed(seed, floor, 0x0f1002));
  const w = ri(rng, 26, 40);
  const h = ri(rng, 24, 34);
  const g = new Cells(w, h);
  const rooms = placeRooms(rng, w, h, kind === 'master' ? 5 : ri(rng, 5, 8));
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) g.set(x, y, TILE.floor);
  connect(rng, g, rooms);

  // 着く 部屋と、いちばん 遠い 部屋（かいだん）
  const si = Math.floor(rng() * rooms.length);
  const startRoom = rooms[si];
  const start = { x: ri(rng, startRoom.x + 1, startRoom.x + startRoom.w - 2), y: ri(rng, startRoom.y + 1, startRoom.y + startRoom.h - 2) };
  const dist = walkDistances(g.rows(), start);
  const order = rooms.map((r, i) => ({ r, i, d: dist[key(center(r), w)] })).filter((o) => o.i !== si).sort((a, b) => b.d - a.d);

  let stairs: Pt | null = null;
  let stairsRoom = order[0]?.r ?? startRoom;
  let master: FloorPlan['master'] = null;
  if (kind === 'master') {
    // かいだんは 部屋の 北の かべの くぼみ。主は その まえ（くぼみの 入口）に 立つ
    for (const o of order) {
      const cols: number[] = [];
      for (let x = o.r.x + 1; x < o.r.x + o.r.w - 1; x++) {
        const y = o.r.y - 1;
        if (y >= 1 && g.get(x, y) === TILE.wall && g.get(x - 1, y) === TILE.wall && g.get(x + 1, y) === TILE.wall && g.get(x, y - 1) === TILE.wall) cols.push(x);
      }
      if (!cols.length) continue;
      const x = cols[Math.floor(rng() * cols.length)];
      stairs = { x, y: o.r.y - 1 };
      stairsRoom = o.r;
      const [lo] = wildLevels(rule, floor);
      const top = candidates(Math.max(floor, 20), lo + 8).filter((id) => bst(SPECIES[id]) >= 450);
      const species = top[Math.floor(rng() * top.length)] ?? mushaFor(lo + 8);
      master = { x, y: o.r.y, species, level: Math.min(100, lo + 6) };
      break;
    }
  }
  if (!stairs) stairs = { x: ri(rng, stairsRoom.x + 1, stairsRoom.x + stairsRoom.w - 2), y: ri(rng, stairsRoom.y + 1, stairsRoom.y + stairsRoom.h - 2) };
  g.set(stairs.x, stairs.y, TILE.stairs);

  // くさむら（着く 部屋 いがいの いくつかの 部屋の 中）
  const grassSeed = mixSeed(seed, floor, 0x67a55);
  rooms.forEach((r, i) => {
    if (i === si || rng() < 0.3) return;
    const gw = ri(rng, 2, Math.max(2, r.w - 2));
    const gh = ri(rng, 2, Math.max(2, r.h - 2));
    const gx = ri(rng, r.x, r.x + r.w - gw);
    const gy = ri(rng, r.y, r.y + r.h - gh);
    for (let y = gy; y < gy + gh; y++) {
      for (let x = gx; x < gx + gw; x++) {
        if (g.get(x, y) !== TILE.floor) continue;
        if (seededRng(mixSeed(grassSeed, x, y))() < 0.82) g.set(x, y, TILE.grass);
      }
    }
  });

  const place = new Placer(g);
  place.reserve(start.x, start.y, 2);
  place.reserve(stairs.x, stairs.y, 1);
  if (master) place.reserve(master.x, master.y, 1);
  const others = rooms.filter((_, i) => i !== si);
  const anyRoom = (): Room => others[Math.floor(rng() * others.length)] ?? startRoom;

  // 主の 階の いずみと そとへの いし（主の 部屋に。せまければ ほかの 部屋に）
  let spring: Pt | null = null;
  let exit: Pt | null = null;
  if (master) {
    const near = [stairsRoom, ...others.filter((r) => r !== stairsRoom), startRoom];
    const pickNear = (): Pt | null => {
      for (const r of near) {
        const p = place.pick(rng, r);
        if (p) { place.put(p); return p; }
      }
      return null;
    };
    spring = pickNear();
    exit = pickNear();
  }

  // しらべびと（見る 線の 上と まわりは ほかの 物を おかない。着く 場所は 見えない）
  const trainers: FloorTrainer[] = [];
  const nTr = kind === 'master' ? 1 : floor < 4 ? 1 : floor < 12 ? 2 : 3;
  const [lo, hi] = wildLevels(rule, floor);
  const usedNames = new Set<string>();
  for (let k = 0; k < nTr; k++) {
    for (let tries = 0; tries < 12; tries++) {
      const room = anyRoom();
      const facing = (['up', 'down', 'left', 'right'] as Facing[])[Math.floor(rng() * 4)];
      const sight = 3;
      const [dx, dy] = DIR[facing];
      const p = place.pick(rng, room, (x, y) => {
        for (let s = 1; s <= sight; s++) if (!place.ok(x + dx * s, y + dy * s, room)) return false;
        return true;
      });
      if (!p) continue;
      for (let s = 0; s <= sight; s++) place.reserve(p.x + dx * s, p.y + dy * s, 1);
      place.put(p);
      const who = RESEARCHERS[Math.floor(rng() * RESEARCHERS.length)];
      const names = NAMES.filter((n) => !usedNames.has(n));
      const name = names[Math.floor(rng() * names.length)];
      usedNames.add(name);
      const n = 1 + (floor >= 4 ? 1 : 0) + (floor >= 12 ? 1 : 0);
      const pool = candidates(floor, hi + 1);
      const party = pickN(rng, pool, n).map((species) => ({ species, level: Math.min(100, ri(rng, lo + 1, hi + 1)) }));
      trainers.push({
        ...p, facing, sight, cls: who.cls, name, sprite: who.sprite, party,
        intro: INTROS[Math.floor(rng() * INTROS.length)], after: AFTERS[Math.floor(rng() * AFTERS.length)],
        ai: floor < 10 ? 1 : floor < 25 ? 2 : 3,
      });
      break;
    }
  }

  // 落ちている 道具・かけら・かせき・かざり
  const items: FloorPlan['items'] = [];
  const nItems = ri(rng, 2, 4);
  const pool = ITEM_POOL[rule].filter((e) => !e.from || floor >= e.from);
  for (let k = 0; k < nItems; k++) {
    const p = place.pick(rng, anyRoom()) ?? place.pick(rng, startRoom);
    if (!p) continue;
    place.put(p);
    const e = weighted(rng, pool);
    items.push({ ...p, item: e.item, count: e.count ?? 1 });
  }
  const shards: FloorPlan['shards'] = [];
  if (rng() < 0.55) {
    const p = place.pick(rng, anyRoom());
    if (p) { place.put(p); shards.push({ ...p, n: ri(rng, 2, 3 + Math.floor(floor / 10)) }); }
  }
  let fossil: FloorPlan['fossil'] = null;
  if (floor >= 8 && rng() < 0.08) {
    const p = place.pick(rng, anyRoom());
    if (p) { place.put(p); fossil = { ...p, item: rng() < 0.5 ? 'fang_fossil' : 'antler_fossil' }; }
  }
  const props: FloorPlan['props'] = [];
  for (let k = ri(rng, 1, 3); k > 0; k--) {
    const room = rooms[Math.floor(rng() * rooms.length)];
    const p = place.pick(rng, room);
    if (!p) continue;
    place.put(p);
    props.push({ ...p, sprite: PROPS[Math.floor(rng() * PROPS.length)] });
  }

  return {
    floor, kind, w, h, rows: g.rows(), rooms, start, stairs, items, shards, fossil, trainers, master, spring, exit, box: null, props,
    dark: kind === 'normal' && floor >= 11 && rng() < 0.3,
    encounters: floorEncounters(seed, floor, rule),
  };
}

/** 部屋を おく（かさならない。あいだに かべを 2 マス いじょう） */
function placeRooms(rng: () => number, w: number, h: number, want: number): Room[] {
  const rooms: Room[] = [];
  for (let tries = 0; tries < 300 && rooms.length < want; tries++) {
    const rw = ri(rng, 4, 9);
    const rh = ri(rng, 4, 7);
    const x = ri(rng, 1, w - rw - 1);
    const y = ri(rng, 2, h - rh - 1);
    const r = { x, y, w: rw, h: rh };
    if (rooms.some((o) => x < o.x + o.w + 2 && o.x < x + rw + 2 && y < o.y + o.h + 2 && o.y < y + rh + 2)) continue;
    rooms.push(r);
  }
  // 足りなければ すみに 小さな 部屋を 足す（ふつうは おきない）
  if (rooms.length < 2) rooms.splice(0, rooms.length, { x: 1, y: 2, w: 6, h: 5 }, { x: w - 7, y: h - 6, w: 6, h: 5 });
  return rooms;
}

/** 部屋を 通路で つなぐ（いちばん 短い 木 ＋ ループを 1 本） */
function connect(rng: () => number, g: Cells, rooms: Room[]): void {
  const cs = rooms.map(center);
  const inTree = new Set<number>([0]);
  const edges: [number, number][] = [];
  while (inTree.size < rooms.length) {
    let best: [number, number] | null = null;
    let bd = Infinity;
    for (const a of inTree) {
      for (let b = 0; b < rooms.length; b++) {
        if (inTree.has(b)) continue;
        const d = Math.abs(cs[a].x - cs[b].x) + Math.abs(cs[a].y - cs[b].y);
        if (d < bd) { bd = d; best = [a, b]; }
      }
    }
    if (!best) break;
    inTree.add(best[1]);
    edges.push(best);
  }
  if (rooms.length >= 4) {
    const a = Math.floor(rng() * rooms.length);
    let b = Math.floor(rng() * rooms.length);
    if (b === a) b = (a + 1) % rooms.length;
    edges.push([a, b]);
  }
  for (const [a, b] of edges) {
    const p = cs[a];
    const q = cs[b];
    const dig = (x: number, y: number) => { if (g.get(x, y) === TILE.wall) g.set(x, y, TILE.path); };
    const hFirst = rng() < 0.5;
    const corner = hFirst ? { x: q.x, y: p.y } : { x: p.x, y: q.y };
    for (const [s, e] of [[p, corner], [corner, q]] as [Pt, Pt][]) {
      let x = s.x;
      let y = s.y;
      dig(x, y);
      while (x !== e.x || y !== e.y) {
        x += Math.sign(e.x - x);
        if (x === e.x) y += Math.sign(e.y - y);
        dig(x, y);
      }
    }
  }
}

/** 休みの 部屋の 階（5・15・25… 階。1 つの 広間に いずみ・そとへ でる いし・あずけいし・かいだん） */
function restFloor(seed: number, floor: number, rule: UtsuroiRule): FloorPlan {
  const w = 24;
  const h = 18;
  const g = new Cells(w, h);
  for (let y = 3; y < h - 2; y++) for (let x = 2; x < w - 2; x++) g.set(x, y, TILE.floor);
  const stairs = { x: 12, y: 2 };
  g.set(stairs.x, stairs.y, TILE.stairs);
  const props: FloorPlan['props'] = [];
  for (const [x, y] of [[5, 5], [18, 5], [5, 12], [18, 12]] as [number, number][]) props.push({ x, y, sprite: 'statue' });
  return {
    floor, kind: 'rest', w, h, rows: g.rows(), rooms: [{ x: 2, y: 3, w: w - 4, h: h - 5 }],
    start: { x: 12, y: 13 }, stairs, items: [], shards: [], fossil: null, trainers: [], master: null,
    spring: { x: 8, y: 8 }, exit: { x: 16, y: 8 }, box: rule === 'genchi' ? { x: 12, y: 9 } : null, props, dark: false,
    encounters: floorEncounters(seed, floor, rule),
  };
}

/** 階で 物が 立つ マス（かたい もの。主は のぞく。しらべびとは 立っている マス） */
export function solidCells(plan: FloorPlan, withMaster = true): Set<number> {
  const s = new Set<number>();
  const add = (p: Pt | null) => { if (p) s.add(key(p, plan.w)); };
  for (const p of [...plan.items, ...plan.shards, ...plan.trainers, ...plan.props]) add(p);
  add(plan.fossil);
  add(plan.spring);
  add(plan.exit);
  add(plan.box);
  if (withMaster) add(plan.master);
  return s;
}

// ------------------------------------------------------------ セーブ
export interface UtsuroiStash {
  party: Monster[];
  boxes: Monster[][];
  bag: Record<string, number>;
  respawn: SaveData['respawn'];
  repel: number;
}

export interface UtsuroiRun {
  rule: UtsuroiRule;
  mode: UtsuroiMode;
  seed: number;
  /** きょうの いせきの 日（free は -1） */
  day: number;
  /** いまの 階（1 から） */
  floor: number;
  /** この 探検で あつめた かけら（まだ もちかえって いない） */
  shards: number;
  /** もちかえる みつけもの（かせき など。まけても のこる） */
  finds: Record<string, number>;
  /** かった しらべびと・しずめた 主の 数 */
  beaten: number;
  masters: number;
  /** しまった ほんものの 手持ち・ボックス・バッグ など */
  stash: UtsuroiStash;
}

export interface UtsuroiRecord {
  /** いちばん 深く ついた 階 */
  best: number;
  /** 入った 回数 */
  runs: number;
}

export interface UtsuroiResult {
  rule: UtsuroiRule;
  mode: UtsuroiMode;
  reason: 'exit' | 'lose';
  floor: number;
  /** あつめた かけら・もちかえった かけら */
  shards: number;
  kept: number;
}

/** save.utsuroi（はじめて 入るまで 無い。getUtsuroi で 読む） */
export interface UtsuroiSave {
  v: 1;
  /** もっている かけら */
  shards: number;
  /** これまでに もちかえった かけらの ごうけい */
  earned: number;
  records: Record<UtsuroiRule, UtsuroiRecord>;
  /** きょうの いせきの きろく（日が かわると あたらしく） */
  daily: { day: number; best: Record<UtsuroiRule, number> } | null;
  /** もらった 称号 */
  titles: string[];
  /** 探検の とちゅう */
  run: UtsuroiRun | null;
  /** さいごに おわった 探検 */
  last: UtsuroiResult | null;
}

const count = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);
const isRule = (r: unknown): r is UtsuroiRule => r === 'motikomi' || r === 'genchi';

export function newUtsuroi(): UtsuroiSave {
  return {
    v: 1, shards: 0, earned: 0, records: { motikomi: { best: 0, runs: 0 }, genchi: { best: 0, runs: 0 } },
    daily: null, titles: [], run: null, last: null,
  };
}

/** save.utsuroi を 読む（無ければ 作る。足りない・こわれた 項目は ここで うめる） */
export function getUtsuroi(save: SaveData): UtsuroiSave {
  const u = (save.utsuroi ??= newUtsuroi()) as Partial<UtsuroiSave>;
  u.v = 1;
  u.shards = count(u.shards);
  u.earned = count(u.earned);
  const rec = (u.records ?? {}) as Partial<Record<UtsuroiRule, Partial<UtsuroiRecord>>>;
  u.records = {
    motikomi: { best: count(rec.motikomi?.best), runs: count(rec.motikomi?.runs) },
    genchi: { best: count(rec.genchi?.best), runs: count(rec.genchi?.runs) },
  };
  const d = u.daily;
  u.daily = d && typeof d.day === 'number' ? { day: d.day, best: { motikomi: count(d.best?.motikomi), genchi: count(d.best?.genchi) } } : null;
  u.titles = Array.isArray(u.titles) ? u.titles.filter((t) => typeof t === 'string') : [];
  u.last ??= null;
  const run = u.run;
  if (run && (!isRule(run.rule) || !run.stash || !Array.isArray(run.stash.party))) u.run = null;
  else if (run) {
    run.mode = run.mode === 'daily' ? 'daily' : 'free';
    run.floor = Math.max(1, count(run.floor));
    run.shards = count(run.shards);
    run.finds ??= {};
    run.beaten = count(run.beaten);
    run.masters = count(run.masters);
  } else u.run = null;
  return u as UtsuroiSave;
}

/** 探検の とちゅうか */
export function activeRun(save: SaveData): UtsuroiRun | null {
  return save.utsuroi?.run ?? null;
}

/** 遺跡の 中だけの フラグ（道具・かけら・主・しらべびと。階が かわると けす） */
export const RUN_FLAG_PREFIXES = ['ut_', 'trainer_utsuroi_'] as const;

export function clearRunFlags(save: SaveData): void {
  for (const k of Object.keys(save.flags)) if (RUN_FLAG_PREFIXES.some((p) => k.startsWith(p))) delete save.flags[k];
}

export interface StartOpts {
  rule: UtsuroiRule;
  mode: UtsuroiMode;
  seed: number;
  day?: number;
  /** もちこみ: えらんだ ほんものの モンスター（写しを 作る）／げんち: 借りた 1 匹 */
  team: Monster[];
  /** 探検の あいだの 全滅の もどり先（遺跡の 入口） */
  respawn: SaveData['respawn'];
}

/** 探検を はじめる（ほんものの 手持ち・ボックス・バッグを しまって、探検用に さしかえる） */
export function startRun(save: SaveData, o: StartOpts): UtsuroiRun {
  const u = getUtsuroi(save);
  if (u.run) throw new Error('utsuroi: もう 探検している');
  if (o.rule === 'motikomi' && (o.team.length < MOTIKOMI.min || o.team.length > MOTIKOMI.max)) throw new Error('utsuroi: もちこみの 数が ちがう');
  if (o.rule === 'genchi' && o.team.length !== 1) throw new Error('utsuroi: げんちは 1 匹');
  const team = o.rule === 'motikomi' ? o.team.map((m) => flatLevelCopy(m, MOTIKOMI.level)) : o.team.map((m) => { const c = structuredClone(m); fullHeal(c); return c; });
  const stash: UtsuroiStash = { party: save.party, boxes: save.boxes, bag: save.bag, respawn: { ...save.respawn }, repel: save.repel };
  const run: UtsuroiRun = {
    rule: o.rule, mode: o.mode, seed: o.seed >>> 0, day: o.mode === 'daily' ? Math.floor(o.day ?? 0) : -1,
    floor: 1, shards: 0, finds: {}, beaten: 0, masters: 0, stash,
  };
  save.party = team;
  save.boxes = Array.from({ length: Math.max(1, stash.boxes.length) }, () => []);
  save.bag = { ...START_BAG[o.rule] };
  save.repel = 0;
  save.respawn = { ...o.respawn };
  clearRunFlags(save);
  u.run = run;
  return run;
}

/** いまの 階の マップの id */
export function currentFloorId(run: UtsuroiRun): string {
  return floorMapId(run.rule, run.seed, run.floor);
}

/** 階で かった しらべびとの かけら（階を 出る ときに 足す） */
export function settleFloor(run: UtsuroiRun, beatenTrainers: number): number {
  const n = Math.max(0, Math.floor(beatenTrainers));
  run.beaten += n;
  run.shards += n * SHARDS.trainer;
  return n * SHARDS.trainer;
}

/** 主を しずめた（かけらを 足す） */
export function masterBeaten(run: UtsuroiRun): number {
  const n = SHARDS.master(run.floor);
  run.masters++;
  run.shards += n;
  return n;
}

/** 下の 階へ（いまの 階で かった しらべびとの 数を わたす）。あたらしい 階と、その 階で もらった かけら */
export function descend(save: SaveData, beatenTrainers = 0): { floor: number; gained: number; deepest: boolean } {
  const u = getUtsuroi(save);
  const run = u.run;
  if (!run) throw new Error('utsuroi: 探検していない');
  let gained = settleFloor(run, beatenTrainers);
  clearRunFlags(save);
  run.floor++;
  const f = SHARDS.floor(run.floor);
  run.shards += f;
  gained += f;
  return { floor: run.floor, gained, deepest: run.floor > u.records[run.rule].best };
}

/** みつけもの（かせき）。探検が おわると ほんものの バッグへ */
export function addFind(run: UtsuroiRun, item: string, n = 1): void {
  run.finds[item] = (run.finds[item] ?? 0) + n;
}

/** もちかえる かけら（そとへ でた: ぜんぶ／まけた: 半分 切り上げ） */
export function shardsKept(shards: number, reason: 'exit' | 'lose'): number {
  return reason === 'exit' ? shards : Math.ceil(shards * LOSS_KEEP);
}

export interface EndResult extends UtsuroiResult {
  newBest: boolean;
  newTitles: string[];
  finds: Record<string, number>;
}

/**
 * 探検を おえる（そとへ でた・まけた）。ほんものの 手持ち・ボックス・バッグ・むしよけ・もどり先を もどし、
 * かけら（まけたら 半分）と みつけものを わたし、深さの きろくと 称号を 書く。
 */
export function endRun(save: SaveData, reason: 'exit' | 'lose', beatenTrainers = 0): EndResult | null {
  const u = getUtsuroi(save);
  const run = u.run;
  if (!run) return null;
  settleFloor(run, beatenTrainers);
  const s = run.stash;
  save.party = s.party;
  save.boxes = s.boxes;
  save.bag = s.bag;
  save.respawn = { ...s.respawn };
  save.repel = count(s.repel);
  for (const [item, n] of Object.entries(run.finds)) addItem(save, item, n);
  const kept = shardsKept(run.shards, reason);
  u.shards += kept;
  u.earned += kept;
  const rec = u.records[run.rule];
  rec.runs++;
  const newBest = run.floor > rec.best;
  if (newBest) rec.best = run.floor;
  if (run.mode === 'daily') {
    if (!u.daily || u.daily.day !== run.day) u.daily = { day: run.day, best: { motikomi: 0, genchi: 0 } };
    u.daily.best[run.rule] = Math.max(u.daily.best[run.rule], run.floor);
  }
  const newTitles = TITLES.filter((t) => run.floor >= t.floor && !u.titles.includes(t.title)).map((t) => t.title);
  if (newTitles.length) {
    u.titles.push(...newTitles);
    save.title = newTitles[newTitles.length - 1];
  }
  clearRunFlags(save);
  const result: UtsuroiResult = { rule: run.rule, mode: run.mode, reason, floor: run.floor, shards: run.shards, kept };
  u.last = result;
  u.run = null;
  return { ...result, newBest, newTitles, finds: { ...run.finds } };
}

/** きょうの いせきの きろく（ちがう 日の ものは 0） */
export function dailyBest(save: SaveData, day: number, rule: UtsuroiRule): number {
  const d = save.utsuroi?.daily;
  return d && d.day === day ? d.best[rule] ?? 0 : 0;
}

// ------------------------------------------------------------ こうかん
export interface ExchangeEntry {
  /** 道具の id（kind: 'item'）か 種族の id（kind: 'mon'） */
  id: string;
  kind: 'item' | 'mon';
  price: number;
  /** モンスターの レベル */
  level?: number;
  /** この 深さに ついた ことが あると ならぶ（どちらの ルールでも） */
  needBest?: number;
}

export const EXCHANGE: readonly ExchangeEntry[] = [
  { id: 'grow_candy', kind: 'item', price: 6 },
  { id: 'pp_spring', kind: 'item', price: 5 },
  { id: 'revive_max', kind: 'item', price: 8 },
  { id: 'nature_mint', kind: 'item', price: 25 },
  { id: 'hidden_drop', kind: 'item', price: 40, needBest: 10 },
  { id: 'fang_fossil', kind: 'item', price: 30, needBest: 10 },
  { id: 'antler_fossil', kind: 'item', price: 30, needBest: 10 },
  { id: 'utsushimi', kind: 'mon', level: 40, price: 80, needBest: 20 },
];

/** いま ならぶ こうかんの 品（深さの きろくで ふえる） */
export function exchangeList(save: SaveData): ExchangeEntry[] {
  const u = getUtsuroi(save);
  const best = Math.max(u.records.motikomi.best, u.records.genchi.best);
  return EXCHANGE.filter((e) => !e.needBest || best >= e.needBest);
}

/** かけらを つかう（たりなければ false） */
export function spendShards(save: SaveData, n: number): boolean {
  const u = getUtsuroi(save);
  if (n < 0 || u.shards < n) return false;
  u.shards -= n;
  return true;
}
