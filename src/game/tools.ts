/**
 * 本編（ミハテ）の 調査道具と その 地形の きまり（docs/v2/FEATURES.md §5・WORLD.md §0.4 §2）。
 * 画面を もたない 純粋な 処理なので テストで 確かめられる。フィールドとの つなぎは overworld/fieldTools.ts。
 *
 *  - 道具を もっている ＝ その だいじなものが バッグに ある（セーブの 別の しるしは 使わない）。
 *  - 切った しげみ・こわした いわは フィールドの その場の 状態（マップを 読みなおすと もどる）。
 *  - 内側の 門は ひらくと フラグ gate_<マップ>_<x>_<y> が たち、ずっと ひらいた まま（近道として のこる）。
 *  - 道具が なくて 調べた・ぶつかった ときは ヒントを 言う。
 */
import type { SaveData } from '../save/save';
import type { Facing } from '../save/save';
import type { GateDef, MapDef } from '../world/types';
import { RIDE_ONLY, SOLID, SURF, T } from '../overworld/tiles';
import { hasItem } from './state';
import { envMatches, type WorldEnv } from './weather';

/** 道具の だいじなもの id */
export const TOOL = {
  cut: 'yabukiri',
  ride: 'norikura',
  float: 'ukigu',
  smash: 'iwawari',
  climb: 'yojinobori',
  dive: 'mogurimen',
  glide: 'kazauke',
} as const;
export type ToolId = (typeof TOOL)[keyof typeof TOOL];

/** 水の上を すすめる 道具（体験版の うしおボード と 本編の うきぐ。どちらも おなじ うごき） */
export const SURF_ITEMS = ['tide_board', TOOL.float] as const;

/** 水の上を すすめる 道具を もっているか。もっている ほうの id（両方なら うしおボード） */
export function surfItem(save: SaveData): (typeof SURF_ITEMS)[number] | null {
  return SURF_ITEMS.find((id) => hasItem(save, id)) ?? null;
}

/** 道具で ひらく・道具が いる 地形 */
export type TerrainKind = 'thorn' | 'cracked' | 'vine' | 'softsand' | 'deepsnow' | 'gate' | 'climb' | 'glide' | 'dive';

/** タイルの 地形の 種類（もぐれる ふちは タイルでは わからないので MapDef.dives で きめる） */
export function terrainKind(t: number): TerrainKind | null {
  switch (t) {
    case T.THORN: return 'thorn';
    case T.CRACKED: return 'cracked';
    case T.VINE: return 'vine';
    case T.SOFTSAND: return 'softsand';
    case T.DEEPSNOW: return 'deepsnow';
    case T.GATE: return 'gate';
    case T.CLIMB: return 'climb';
    case T.GLIDE: return 'glide';
    default: return null;
  }
}

/** その 地形に いる 道具（いらなければ null） */
export const TOOL_FOR: Record<TerrainKind, ToolId | null> = {
  thorn: TOOL.cut, cracked: TOOL.smash, vine: TOOL.climb, softsand: TOOL.ride, deepsnow: TOOL.ride,
  gate: null, climb: null, glide: TOOL.glide, dive: TOOL.dive,
};

/** 道具を もっていない ときの ヒント */
export const TOOL_HINT: Record<TerrainKind, string> = {
  thorn: 'とげの しげみだ。\nなにか きる どうぐが あれば……',
  cracked: 'ひびの はいった いわだ。\nなにか わる どうぐが あれば……',
  vine: 'つたの はった がけだ。\nのぼる どうぐが あれば……',
  softsand: 'やわらかい すなに あしが しずんで すすめない。\nなにかに のれば わたれそうだ……',
  deepsnow: 'ふかい ゆきに あしが うまって すすめない。\nなにかに のれば わたれそうだ……',
  gate: 'むこうがわから かんぬきが かかっている。',
  climb: 'てがかりの ある がけだ。\nしたから うえへ のぼれそうだ。',
  glide: 'とびだしだいだ。\nかぜを うける どうぐが あれば……',
  dive: 'ふかい ふちだ。 そこが みえない……\nもぐる どうぐが あれば……',
};

/** バッグから つかった ときの ことば（地形の 前で しらべると つかう） */
export const TOOL_USE_TEXT: Record<string, string> = {
  yabukiri: 'とげの しげみの まえで しらべると つかえる。',
  iwawari: 'ひびの はいった いわの まえで しらべると つかえる。',
  yojinobori: 'つたの はった がけに むかって あるくと のぼれる。',
  mogurimen: 'ふかい ふちの まえで しらべると もぐれる。',
  kazauke: 'とびだしだいの うえで とびたい ほうを むいて しらべよう。',
};

/** 道具は もっているが 乗っていない（やわらかい すな・ふかい ゆき） */
export const RIDE_HINT = 'のりくらで モンスターに のれば わたれそうだ。';

/** 道具を もっているか（いらない 地形は いつも true） */
export function hasToolFor(save: SaveData, kind: TerrainKind): boolean {
  const need = TOOL_FOR[kind];
  return !need || hasItem(save, need);
}

/** 内側の 門の フラグ（ひらくと ずっと たつ） */
export function gateFlag(map: string, x: number, y: number): string {
  return `gate_${map}_${x}_${y}`;
}

/** マップの 内側の 門の 定め */
export function gateAt(def: MapDef, x: number, y: number): GateDef | null {
  return def.gates?.find((g) => g.x === x && g.y === y) ?? null;
}

const STEP: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** (px, py) に 立って facing を 向くと 門の 内側から 門を 向いているか */
export function fromInside(g: GateDef, px: number, py: number, facing: Facing): boolean {
  const [dx, dy] = STEP[g.inside];
  const [fx, fy] = STEP[facing];
  return px === g.x + dx && py === g.y + dy && px + fx === g.x && py + fy === g.y;
}

/**
 * その マスの 地形を 通れるか（人・置き物は 見ない。フィールドでは このあと staticBlocked が 物を 見る）。
 *  open: 切った しげみ・こわした いわ・ひらいた 門。riding: のりくらで 乗っている 主人公。surfing: 水の上の 主人公
 */
export function terrainPassable(t: number, o: { open?: boolean; riding?: boolean; surfing?: boolean }): boolean {
  if (RIDE_ONLY.has(t)) return !!o.riding;
  if (o.open && (t === T.THORN || t === T.CRACKED || t === T.GATE)) return true;
  if (o.surfing && SURF.has(t)) return true;
  return !SOLID.has(t);
}

// ------------------------------------------------------------ ひびの いわの 落とし物
/** こわした ときに 落とす 道具の 表（重み）。ROCK_DROP_CHANCE の 確率で どれか 1 つ */
export const ROCK_DROPS: readonly { item: string; weight: number }[] = [
  { item: 'drop_m', weight: 10 },
  { item: 'stay_stone', weight: 8 },
  { item: 'good_capsule', weight: 6 },
  { item: 'cure_all', weight: 4 },
  { item: 'fire_stone', weight: 1 },
  { item: 'water_stone', weight: 1 },
  { item: 'thunder_stone', weight: 1 },
  { item: 'leaf_stone', weight: 1 },
];
export const ROCK_DROP_CHANCE = 0.3;

/** おなじ シードなら おなじ 並びの 乱数（mulberry32） */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** いわの シード（マップ・場所・こわした ときの 何かの 数。ゲームでは あそんだ 秒数） */
export function rockSeed(map: string, x: number, y: number, n: number): number {
  let h = 2166136261;
  for (const c of `${map}:${x}:${y}:${n}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** こわした いわから 出る 道具（出なければ null） */
export function rockDrop(rand: () => number): string | null {
  if (rand() >= ROCK_DROP_CHANCE) return null;
  const total = ROCK_DROPS.reduce((s, d) => s + d.weight, 0);
  let roll = rand() * total;
  for (const d of ROCK_DROPS) if ((roll -= d.weight) < 0) return d.item;
  return ROCK_DROPS[0].item;
}

// ------------------------------------------------------------ つたの かべ・のぼり場・とびだし台
/** つたの かべを 下から のぼった 先（つたの マスを 1〜2 こえた 最初の マス）。のぼれなければ null */
export function vineTop(tileAt: (x: number, y: number) => number, x: number, y: number): { x: number; y: number; vines: number } | null {
  let vy = y - 1;
  let vines = 0;
  while (tileAt(x, vy) === T.VINE && vines < 3) { vines++; vy--; }
  if (vines === 0 || vines > 2) return null;
  return { x, y: vy, vines };
}

const GLIDE_STEP: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/**
 * とびだし台の 滑空（台の上で facing を 向いている）。着地点は 台から まっすぐ（GlideDef の tx・ty）。
 * 上昇気流（MapDef.updrafts）の マスを とおると、その 四角ごとに 1 回 lift マス 先まで のびる（env の ときに ふく もの だけ。
 * env を わたさなければ when の ない 気流だけ。flag の ある 気流は flags に その フラグが ある ときだけ）。lifts は のった 気流の 数。
 */
export function glideFrom(def: MapDef, x: number, y: number, facing: Facing, env?: WorldEnv, flags?: Record<string, boolean>):
  { tx: number; ty: number; dist: number; lifts: number } | null {
  const g = def.glides?.find((v) => v.x === x && v.y === y && v.facing === facing);
  if (!g) return null;
  let left = Math.abs(g.tx - x) + Math.abs(g.ty - y);
  const drafts = (def.updrafts ?? []).filter((u) => (u.when ? !!env && envMatches(u.when, env) : true) && (!u.flag || !!flags?.[u.flag]));
  if (!drafts.length) return { tx: g.tx, ty: g.ty, dist: left, lifts: 0 };
  const [dx, dy] = GLIDE_STEP[facing];
  const used = new Set<number>();
  let cx = x;
  let cy = y;
  let dist = 0;
  // まっすぐ 1 マスずつ。のこりが なくなった マスが 着地点（気流の マスに おりる ときは、そこで また もちあげる）
  while (left > 0 && dist < 400) {
    cx += dx;
    cy += dy;
    dist++;
    left--;
    drafts.forEach((u, i) => {
      if (used.has(i) || cx < u.x || cy < u.y || cx >= u.x + u.w || cy >= u.y + u.h) return;
      used.add(i);
      left += u.lift;
    });
  }
  return { tx: cx, ty: cy, dist, lifts: used.size };
}

/** もぐれる ふち・うきあがる 所 */
export function diveAt(def: MapDef, x: number, y: number): NonNullable<MapDef['dives']>[number] | null {
  return def.dives?.find((d) => d.x === x && d.y === y) ?? null;
}
