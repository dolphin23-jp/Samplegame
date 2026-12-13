/**
 * フィールドの道さがし（タップした所まで歩く）。tools/dev/playthrough.mjs の route() と同じきまりの BFS:
 *  - 通れるかどうかは FieldScene.blocked と同じ判定（PathGrid.blocked）
 *  - 段差は 下向きにだけ 飛びおりられる（段差の 1 つ下に着地）。のぼり場（本編）は 上へも のぼれる
 *  - ほかの出入口は 踏まない（ゴールのときだけ 踏む）
 *  - 踏むと動くイベントのマスは、ほかに道が あれば よける
 *  - なみのり中は 水の上を進み、陸に上がったら そのあとは陸だけ（陸から水へは もどれない）
 *  - こおりの 床（game/ice.ts）は すべって とまる マスまでを 1 歩と かぞえる（出入口・踏むと動くイベントの マスでも とまる）
 * 画面を持たない純粋な処理なので、テストで確かめられる。
 */
import type { Facing } from '../save/save';
import { isIce, slideNext } from '../game/ice';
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

/**
 * 道を さがす。見つからなければ null。start が ゴールなら dirs は空。
 * しらべた マスの 記録は 型つき 配列（大きな マップで とどかない 所を タップしても すぐ おわるように）。
 * しらべる 順番は 前と 同じ（キューの 順・上下左右の 順）なので、えらぶ 道も 同じ。
 */
export function findPath(g: PathGrid, start: { x: number; y: number }, goals: Goal[], opts: { surfing?: boolean } = {}): PathResult | null {
  const n = g.w * g.h;
  const key = (x: number, y: number) => y * g.w + x;
  const goal = new Map<number, Facing | null>();
  const through = new Uint8Array(n);
  for (const gl of goals) {
    if (gl.x < 0 || gl.y < 0 || gl.x >= g.w || gl.y >= g.h) continue;
    const self = gl.x === start.x && gl.y === start.y;
    if (!gl.door && !self && g.blocked(gl.x, gl.y)) continue;
    const k = key(gl.x, gl.y);
    if (!goal.has(k)) goal.set(k, gl.last);
    if (gl.door) through[k] = 1;
  }
  if (!goal.size) return null;
  const startK = key(start.x, start.y);
  // 1 = ほかの出入口（踏まない）、2 = 踏むと動くイベント
  const mark = new Uint8Array(n);
  let trigs = 0;
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const k = key(x, y);
      if (goal.has(k) || k === startK) continue;
      if (g.warp(x, y)) mark[k] |= 1;
      if (g.trigger(x, y)) { mark[k] |= 2; trigs++; }
    }
  }
  const surfing = !!opts.surfing;
  // こおりの すべり（マップの 外は ふさがり、出入口・踏むと動くイベントで とまる）
  const ice = {
    tile: (x: number, y: number) => g.tile(x, y),
    blocked: (x: number, y: number) => x < 0 || y < 0 || x >= g.w || y >= g.h || g.blocked(x, y),
    trigger: (x: number, y: number) => g.warp(x, y) || g.trigger(x, y),
  };
  const prev = new Int32Array(n);
  const how = new Uint8Array(n);
  const q = new Int32Array(n);
  const bfs = (avoid: boolean): PathResult | null => {
    // prev: -2 = まだ、-1 = 出発点、ほかは ひとつ前の マス
    prev.fill(-2);
    prev[startK] = -1;
    q[0] = startK;
    let qn = 1;
    for (let qi = 0; qi < qn; qi++) {
      const k = q[qi];
      const x = k % g.w;
      const y = (k - x) / g.w;
      if (goal.has(k)) {
        const dirs: Facing[] = [];
        for (let c = k; prev[c] >= 0; c = prev[c]) dirs.unshift(DIRS4[how[c]][0]);
        return { dirs, last: goal.get(k) ?? null, end: [x, y] };
      }
      for (let di = 0; di < 4; di++) {
        const [d, dx, dy] = DIRS4[di];
        let nx = x + dx;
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
        } else if (g.blocked(nx, ny) && !through[key(nx, ny)]) continue;
        else if (isIce(t)) {
          // こおり: とまる マスまで すべる
          let cx = nx;
          let cy = ny;
          for (let i = 0; i < n; i++) {
            const nxt = slideNext(ice, cx, cy, d);
            if (!nxt) break;
            cx = nxt.x;
            cy = nxt.y;
          }
          nx = cx;
          ny = cy;
        }
        const nk = key(nx, ny);
        if (prev[nk] !== -2 || (mark[nk] & 1) || (avoid && (mark[nk] & 2))) continue;
        // 水から 陸へは 上がれる（なみのりが おわる）が、陸から 水へは もどれない
        if (surfing && SURF.has(t) && !SURF.has(g.tile(x, y))) continue;
        prev[nk] = k;
        how[nk] = di;
        q[qn++] = nk;
      }
    }
    return null;
  };
  return (trigs ? bfs(true) : null) ?? bfs(false);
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
