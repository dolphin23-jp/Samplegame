/**
 * うきいわ（docs/v2/WORLD.md §0.4・§4.14 あまのふち）の きまり。画面を もたない（テストで たしかめる）。
 * MapDef.ukiiwa の 1 本は 横の 線: y の 行の x0 と x1 が 乗り場（歩ける 地面）、あいだ（雲）を 岩が 流れる。
 *  - 流れる 向きは 時間帯で きまる（ふつうは あさ ひがしへ・ゆう にしへ。ひる・よるは とまる）。
 *  - 流れて くる がわの 乗り場で 流れの 向きへ 歩くと、待っている 岩に 乗って 向こうの 乗り場まで 運ばれる。
 *  - とまっている 時間は 岩が 線の とちゅうに ういている だけ（乗り場に とどかないので 乗れない）。
 * 物語で かならず 通る 道は うきいわを つかわない（滑空と 歩きで 行ける。tests/amanofuchi.test.ts）。
 */
import type { Facing } from '../save/save';
import type { MapDef, UkiiwaDef } from '../world/types';
import type { TimeOfDay } from './clock';

export type UkiiwaFlow = 'east' | 'west';

/** ふつうの 流れ（あさ ひがし・ゆう にし。ひる・よるは とまる） */
export const UKIIWA_FLOW: Partial<Record<TimeOfDay, UkiiwaFlow>> = { morning: 'east', evening: 'west' };

/** いま 流れる 向き（とまっている ときは null） */
export function ukiiwaFlow(u: UkiiwaDef, time: TimeOfDay): UkiiwaFlow | null {
  return (u.flow ?? UKIIWA_FLOW)[time] ?? null;
}

/** (x, y) が 岩の 流れる 線の 上（乗り場の あいだ）か */
export function ukiiwaLaneAt(def: MapDef, x: number, y: number): UkiiwaDef | null {
  return def.ukiiwa?.find((u) => u.y === y && x > u.x0 && x < u.x1) ?? null;
}

/** 乗り場（x0 か x1）の 線 */
export function ukiiwaDockAt(def: MapDef, x: number, y: number): UkiiwaDef | null {
  return def.ukiiwa?.find((u) => u.y === y && (x === u.x0 || x === u.x1)) ?? null;
}

/** 乗る ところ（流れて くる がわの 乗り場）。とまって いれば null */
export function ukiiwaBoard(u: UkiiwaDef, time: TimeOfDay): { x: number; y: number } | null {
  const f = ukiiwaFlow(u, time);
  if (!f) return null;
  return { x: f === 'east' ? u.x0 : u.x1, y: u.y };
}

/**
 * (x, y) に 立って facing へ 歩いた とき、岩に 乗って 運ばれる なら 着く 乗り場と 距離。
 * 乗れない（流れて いく がわ・とまっている・線の 外）なら null
 */
export function ukiiwaRideFrom(def: MapDef, x: number, y: number, facing: Facing, time: TimeOfDay):
  { u: UkiiwaDef; tx: number; ty: number; dist: number } | null {
  for (const u of def.ukiiwa ?? []) {
    const f = ukiiwaFlow(u, time);
    if (!f || u.y !== y) continue;
    if (f === 'east' && x === u.x0 && facing === 'right') return { u, tx: u.x1, ty: u.y, dist: u.x1 - u.x0 };
    if (f === 'west' && x === u.x1 && facing === 'left') return { u, tx: u.x0, ty: u.y, dist: u.x1 - u.x0 };
  }
  return null;
}

/** 線の 上に うかぶ 岩の 数（絵。長い 線ほど 多い） */
export function ukiiwaCount(u: UkiiwaDef): number {
  return Math.max(1, Math.min(4, Math.floor((u.x1 - u.x0 - 1) / 4)));
}

/**
 * 岩の 位置（マスの 単位の 小数。x0 から 右へ）。流れて いる ときは frame で ゆっくり 流れ、乗り場の 先で 雲に しずんで
 * 反対の はしから また 出て くる。とまって いる ときは 線の とちゅうに 等しく ならぶ（乗り場の となりには こない）。
 * 流れて いる ときは 乗る がわの 乗り場の となりに 1 つ いつも 待っている（first: true）
 */
export function ukiiwaRocks(u: UkiiwaDef, time: TimeOfDay, frame: number): { x: number; first: boolean }[] {
  const n = ukiiwaCount(u);
  const span = u.x1 - u.x0;
  const f = ukiiwaFlow(u, time);
  if (!f) {
    // とまって いる: 2 マス めから 等しく（両はしの 乗り場とも 1 マス あける）
    const inner = span - 4;
    return Array.from({ length: n }, (_, i) => ({ x: u.x0 + 2 + (n === 1 ? inner / 2 : (inner * i) / (n - 1)), first: false }));
  }
  const out: { x: number; first: boolean }[] = [{ x: f === 'east' ? u.x0 + 1 : u.x1 - 1, first: true }];
  // ほかの 岩は 流れる（1 マス 0.6 秒くらい）。待っている 岩の となり 2 マスは あける
  const travel = span - 4;
  if (travel <= 0) return out;
  const t = (frame / 36) % travel;
  for (let i = 1; i < n; i++) {
    const off = ((t + (travel * i) / n) % travel) + 2;
    out.push({ x: f === 'east' ? u.x0 + 1 + off : u.x1 - 1 - off, first: false });
  }
  return out;
}
