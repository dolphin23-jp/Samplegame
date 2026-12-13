/**
 * かぜみち（docs/v2/WORLD.md §0.4・§4.5）の きまり。画面を もたない（テストで たしかめる）。
 * MapDef.winds の 四角に 乗ると、その 時間帯の 向きに 1 マスずつ 運ばれる。花の 輪（stops）の マスで とまる。
 * 体験版の 試練1 の 風の床（maps/ch1_shared.ts の windTriggers。決まった 道順を 歩かせる）を、
 * 「範囲 × 時間帯で かわる 向き」に ひろげた もの。主人公の ほか、押して 運ぶ 子（NpcObj.push）も 運ぶ。
 */
import type { Facing } from '../save/save';
import type { MapDef, WindDef } from '../world/types';
import type { TimeOfDay } from './clock';

type Flags = Record<string, boolean>;

const STEP: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

function within(r: { x: number; y: number; w?: number; h?: number }, x: number, y: number): boolean {
  return x >= r.x && y >= r.y && x < r.x + (r.w ?? 1) && y < r.y + (r.h ?? 1);
}

function windOn(w: WindDef, flags: Flags): boolean {
  if (w.hideIf && flags[w.hideIf]) return false;
  if (w.showIf && !flags[w.showIf]) return false;
  return true;
}

/** (x, y) の かぜみち（いまある もの。後に 書いた ものが 先） */
export function windDefAt(def: MapDef, x: number, y: number, flags: Flags = {}): WindDef | null {
  const ws = def.winds ?? [];
  for (let i = ws.length - 1; i >= 0; i--) if (windOn(ws[i], flags) && within(ws[i], x, y)) return ws[i];
  return null;
}

/** 花の 輪（風が ゆるむ マス）か */
export function windStopAt(def: MapDef, x: number, y: number, flags: Flags = {}): boolean {
  const w = windDefAt(def, x, y, flags);
  return !!w && (w.stops ?? []).some((s) => within(s, x, y));
}

/** (x, y) で いま 運ぶ 向き（風が ない・花の 輪・かぜみちの 外は null） */
export function windDirAt(def: MapDef, x: number, y: number, time: TimeOfDay, flags: Flags = {}): Facing | null {
  const w = windDefAt(def, x, y, flags);
  if (!w || (w.stops ?? []).some((s) => within(s, x, y))) return null;
  return w.dir[time] ?? null;
}

/**
 * (x, y) から 風に 運ばれる 道（向きの 並び）。blocked(x, y) が true の マスの 手前・花の 輪・かぜみちの 外で とまる。
 * かぜみちが 輪に なって いても max マスで やめる。
 */
export function windPath(def: MapDef, x: number, y: number, time: TimeOfDay, blocked: (x: number, y: number) => boolean,
  flags: Flags = {}, max = 200): Facing[] {
  const out: Facing[] = [];
  let cx = x;
  let cy = y;
  for (let i = 0; i < max; i++) {
    const d = windDirAt(def, cx, cy, time, flags);
    if (!d) break;
    const [dx, dy] = STEP[d];
    if (blocked(cx + dx, cy + dy)) break;
    cx += dx;
    cy += dy;
    out.push(d);
  }
  return out;
}

/** 運ばれた 先の マス */
export function windLanding(def: MapDef, x: number, y: number, time: TimeOfDay, blocked: (x: number, y: number) => boolean,
  flags: Flags = {}): { x: number; y: number } {
  let cx = x;
  let cy = y;
  for (const d of windPath(def, x, y, time, blocked, flags)) { cx += STEP[d][0]; cy += STEP[d][1]; }
  return { x: cx, y: cy };
}
