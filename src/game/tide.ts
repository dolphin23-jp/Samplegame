/**
 * 潮と 水位で かわる 地形（docs/v2/WORLD.md §0.4・§4.4、FEATURES.md §2）。画面を もたない（テストで たしかめる）。
 * MapDef.tides の 層の マス（f ひがた・c みおすじ・r うきあし）を、いまの 水位で 別の タイルに 見せる。
 *  - 海の 潮は 時計（clock.ts の tideAt）。雨・あらしの 日は 一日中 みちしお。
 *  - 四角（basins）ごとに 水位を きめられる（水門で ひあがった みおすじ・試練の 池の ハンドル）。
 *  - うすい こおり（u）は 潮で なく 時間帯で きまる（よる・あさは こおって もとの 地面＝こおりの まま、ひる・ゆうは とけて 水）。
 *    rows には こおり（i）を 書く。ネユキの もり（docs/v2/WORLD.md §4.10）。
 * 地面の 絵（ground.ts）は もとの rows の まま 焼く。水・どろの 見た目は フィールドの 上に 重ねて 描く（overworld/fieldTide.ts）。
 */
import type { WeatherKind } from './weather';
import { tideAt, type Tide } from './clock';
import type { MapDef, TideBasin, TideDef, WaterLevel } from '../world/types';
import { T } from '../overworld/tiles';

type Flags = Record<string, boolean>;

/** 潮の 層の マスの 種類（u は うすい こおり） */
export type TideKind = 'f' | 'c' | 'r' | 'u';

/** 海の 潮（雨・あらしの 日は 一日中 みちしお） */
export function seaTide(minute: number, weather: WeatherKind | null | undefined): Tide {
  if (weather === 'rain' || weather === 'storm') return 'high';
  return tideAt(minute);
}

function within(b: TideBasin, x: number, y: number): boolean {
  return x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
}

/**
 * 四角の いまの 水位（'tide' は 海の 潮）。flag の ある 四角で level を 書いて いない ものは、
 * フラグが 立つ までは きかない（null。前の 四角か 海の 潮）
 */
export function basinLevel(b: TideBasin, sea: Tide, flags: Flags): WaterLevel | null {
  let l: WaterLevel | 'tide' | undefined;
  if (b.flag && flags[b.flag]) l = b.flagLevel ?? 'tide';
  else if (b.flag && b.level === undefined) return null;
  else l = b.level ?? 'tide';
  return l === 'tide' ? sea : l;
}

/** (x, y) の 水位（後に 書いた 四角が 先。どれにも 入らなければ 海の 潮） */
export function levelAt(def: TideDef, x: number, y: number, sea: Tide, flags: Flags): WaterLevel {
  const bs = def.basins ?? [];
  for (let i = bs.length - 1; i >= 0; i--) {
    if (!within(bs[i], x, y)) continue;
    const l = basinLevel(bs[i], sea, flags);
    if (l) return l;
  }
  return sea;
}

/** 層の 文字（潮に かかわらない マスは null） */
export function tideKind(def: TideDef, x: number, y: number): TideKind | null {
  const c = def.layer[y]?.[x];
  return c === 'f' || c === 'c' || c === 'r' || c === 'u' ? c : null;
}

/**
 * その 水位での タイル（もとの まま なら null）。
 *  - 水: T.WATER（うきぐで わたる。歩いては 通れない）
 *  - 歩けない どろ: T.VOID（見た目は fieldTide.ts が 描く）
 *  - うきあしの 橋: T.PATH
 *  - ひあがった みおすじ: T.DIRT
 */
export function tideTile(kind: TideKind, level: WaterLevel, frozen = false): number | null {
  // うすい こおり: こおって いれば もとの こおり、とけて いれば 水（潮に かかわらない）
  if (kind === 'u') return frozen ? null : T.WATER;
  if (level === 'high') return kind === 'r' ? T.PATH : T.WATER;
  if (level === 'low') return kind === 'f' ? null : T.VOID;
  return kind === 'f' ? null : T.DIRT;
}

/** 層の 上の すべての マスの 上書き（マスの 番号 y*w+x → タイル。frozen は うすい こおりが こおって いるか） */
export function tideOverrides(def: TideDef, w: number, h: number, sea: Tide, flags: Flags, frozen = false): Map<number, number> {
  const out = new Map<number, number>();
  for (let y = 0; y < h; y++) {
    const row = def.layer[y];
    if (!row) continue;
    for (let x = 0; x < w; x++) {
      const k = row[x];
      if (k !== 'f' && k !== 'c' && k !== 'r' && k !== 'u') continue;
      const t = tideTile(k, levelAt(def, x, y, sea, flags), frozen);
      if (t !== null) out.set(y * w + x, t);
    }
  }
  return out;
}

/** 上書きが かわったかを みる ための 鍵（海の 潮と、四角の フラグと、うすい こおり） */
export function tideKey(def: TideDef, sea: Tide, flags: Flags, frozen = false): string {
  return sea + (frozen ? '*' : '') + (def.basins ?? []).map((b) => (b.flag && flags[b.flag] ? '1' : '0')).join('');
}

/** マップに 潮の 層が あるか */
export function hasTides(def: MapDef): boolean {
  return !!def.tides;
}
