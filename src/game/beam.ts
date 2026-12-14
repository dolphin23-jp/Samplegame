/**
 * 光の すじ（MapDef.darkness.beams。docs/v2/WORLD.md §4.11 ほしぞこの ほら）。画面に よらない 計算だけ。
 * from から dir へ 1 マスずつ 進む。かがみの 結晶で 90 度 まがり、通れない マスで とまる。
 *   '/'  : 右へ → 上へ、上へ → 右へ、左へ → 下へ、下へ → 左へ
 *   '\\' : 右へ → 下へ、下へ → 右へ、左へ → 上へ、上へ → 左へ
 * 的（target）の マスに 入ったら とどいた（そこで とまる）。おなじ マスを おなじ 向きで 2 度 通ったら とまる（輪）。
 */
import type { Facing } from '../save/save';
import type { BeamDef } from '../world/types';

export type Mirror = '/' | '\\';

const STEP: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SLASH: Record<Facing, Facing> = { right: 'up', up: 'right', left: 'down', down: 'left' };
const BACK: Record<Facing, Facing> = { right: 'down', down: 'right', left: 'up', up: 'left' };

/** かがみで まがった 向き */
export function reflect(dir: Facing, m: Mirror): Facing {
  return m === '/' ? SLASH[dir] : BACK[dir];
}

/** いまの かがみの 向き */
export function mirrorState(m: BeamDef['mirrors'][number], flags: Record<string, boolean>): Mirror {
  if (m.fixed) return m.fixed;
  return m.flag && flags[m.flag] ? '\\' : '/';
}

export interface BeamTrace {
  /** 光の 通る マス（はじめの マスから） */
  cells: { x: number; y: number }[];
  /** まがった 所と、とまった 所（線を 描く ための 点。マス） */
  points: { x: number; y: number }[];
  hit: boolean;
}

/**
 * 光を たどる。wall(x, y) は 光を さえぎる マス（かべ・置き物。かがみと 的の マスは 見ない）。
 * 長さは limit マスまで
 */
export function traceBeam(b: BeamDef, flags: Record<string, boolean>, wall: (x: number, y: number) => boolean, limit = 400): BeamTrace {
  const mirrors = new Map(b.mirrors.map((m) => [`${m.x},${m.y}`, mirrorState(m, flags)]));
  let { x, y } = b.from;
  let dir = b.from.dir;
  const cells = [{ x, y }];
  const points = [{ x, y }];
  const seen = new Set<string>();
  for (let i = 0; i < limit; i++) {
    x += STEP[dir][0];
    y += STEP[dir][1];
    if (x === b.target.x && y === b.target.y) {
      cells.push({ x, y });
      points.push({ x, y });
      return { cells, points, hit: true };
    }
    const k = `${x},${y}`;
    const m = mirrors.get(k);
    if (!m && wall(x, y)) {
      // かべの 手前で とまる（線は かべの ふちまで）
      points.push({ x: x - STEP[dir][0] * 0.5, y: y - STEP[dir][1] * 0.5 });
      return { cells, points, hit: false };
    }
    cells.push({ x, y });
    if (m) {
      const key = `${k}:${dir}`;
      if (seen.has(key)) break;
      seen.add(key);
      dir = reflect(dir, m);
      points.push({ x, y });
    }
  }
  points.push({ x, y });
  return { cells, points, hit: false };
}
