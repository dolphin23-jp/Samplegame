/**
 * フィールドの道さがし（タップした所まで歩く）。tools/dev/playthrough.mjs の route() と同じきまりの BFS:
 *  - 通れるかどうかは FieldScene.blocked と同じ判定（PathGrid.blocked）
 *  - 段差は 下向きにだけ 飛びおりられる（段差の 1 つ下に着地）。のぼり場（本編）は 上へも のぼれる
 *  - ほかの出入口は 踏まない（ゴールのときだけ 踏む）
 *  - 踏むと動くイベントのマスは、ほかに道が あれば よける
 *  - なみのり中は 水の上を進み、陸に上がったら そのあとは陸だけ（陸から水へは もどれない）
 * 画面を持たない純粋な処理なので、テストで確かめられる。
 */
import type { Facing } from '../save/save';
import { SURF, T } from './tiles';

export const DIRS4: [Facing, number, number][] = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];

export interface PathGrid {
  w: number;
  h: number;
  tile(x: number, y: number): number;
  /** その マスに 入れないか（地形・物・人） */
  blocked(x: number, y: number): boolean;
  /** 出入口のマスか */
  warp(x: number, y: number): boolean;
  /** 踏むと動くイベントのマスか */
  trigger(x: number, y: number): boolean;
}

export interface Goal {
  x: number;
  y: number;
  /** 着いたあとに向く（押す）方向。null なら そのまま */
  last: Facing | null;
  /** ふさがっていても ゴールにしてよい（建物の扉など） */
  door?: boolean;
}

export interface PathResult {
  dirs: Facing[];
  end: [number, number];
  last: Facing | null;
}

/** 道を さがす。見つからなければ null。start が ゴールなら dirs は空 */
export function findPath(g: PathGrid, start: { x: number; y: number }, goals: Goal[], opts: { surfing?: boolean } = {}): PathResult | null {
  const key = (x: number, y: number) => y * g.w + x;
  const goal = new Map<number, Facing | null>();
  const through = new Set<number>();
  for (const gl of goals) {
    if (gl.x < 0 || gl.y < 0 || gl.x >= g.w || gl.y >= g.h) continue;
    const self = gl.x === start.x && gl.y === start.y;
    if (!gl.door && !self && g.blocked(gl.x, gl.y)) continue;
    const k = key(gl.x, gl.y);
    if (!goal.has(k)) goal.set(k, gl.last);
    if (gl.door) through.add(k);
  }
  if (!goal.size) return null;
  const startK = key(start.x, start.y);
  const warp = new Set<number>();
  const trig = new Set<number>();
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const k = key(x, y);
      if (goal.has(k) || k === startK) continue;
      if (g.warp(x, y)) warp.add(k);
      if (g.trigger(x, y)) trig.add(k);
    }
  }
  const surfing = !!opts.surfing;
  const bfs = (avoid: boolean): PathResult | null => {
    const prev = new Map<number, [number, Facing] | null>([[startK, null]]);
    const q: [number, number][] = [[start.x, start.y]];
    for (let qi = 0; qi < q.length; qi++) {
      const [x, y] = q[qi];
      const k = key(x, y);
      if (goal.has(k)) {
        const dirs: Facing[] = [];
        let c = k;
        for (let p = prev.get(c); p; p = prev.get(c)) { dirs.unshift(p[1]); c = p[0]; }
        return { dirs, last: goal.get(k) ?? null, end: [x, y] };
      }
      for (const [d, dx, dy] of DIRS4) {
        const nx = x + dx;
        let ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h) continue;
        const t = g.tile(nx, ny);
        if (t === T.LEDGE) {
          if (d !== 'down') continue;
          ny += 1;
          if (ny >= g.h || g.blocked(nx, ny)) continue;
        } else if (t === T.CLIMB) {
          // のぼり場: 上へ 1 段 のぼる・下へ とびおりる（どちらも 2 マス）
          if (d !== 'down' && d !== 'up') continue;
          ny += dy;
          if (ny < 0 || ny >= g.h || g.blocked(nx, ny)) continue;
        } else if (g.blocked(nx, ny) && !through.has(key(nx, ny))) continue;
        const nk = key(nx, ny);
        if (prev.has(nk) || warp.has(nk) || (avoid && trig.has(nk))) continue;
        // 水から 陸へは 上がれる（なみのりが おわる）が、陸から 水へは もどれない
        if (surfing && SURF.has(t) && !SURF.has(g.tile(x, y))) continue;
        prev.set(nk, [k, d]);
        q.push([nx, ny]);
      }
    }
    return null;
  };
  return (trig.size ? bfs(true) : null) ?? bfs(false);
}

/**
 * (tx, ty) の物・人に話しかけるための ゴール（となりのマスから そちらを向く。カウンターごしなら 2 マス先から）。
 */
export function adjacentGoals(g: PathGrid, tx: number, ty: number): Goal[] {
  const out: Goal[] = [];
  for (const [d, dx, dy] of DIRS4) {
    for (const dist of [1, 2]) {
      const x = tx - dx * dist;
      const y = ty - dy * dist;
      if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue;
      if (dist === 2 && g.tile(tx - dx, ty - dy) !== T.COUNTER) continue;
      out.push({ x, y, last: d });
    }
  }
  return out;
}
