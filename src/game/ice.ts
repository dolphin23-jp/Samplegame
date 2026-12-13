/**
 * こおりの 床（docs/v2/WORLD.md §0.4・§4.10）の きまり。画面を もたない（テストで たしかめる）。
 *  - こおり（マップの i。T.ICE）に のると、その 向きへ すべりつづける。
 *    つぎの マスが ふさがって いる（岩・かべ・人・段差）か、こおりで ない マス（ゆきだまり・岸）に 入ったら とまる。
 *  - とちゅうで 踏むと 動く できごと（つり穴など）の マスに 入ったら、そこで とまって できごとが 動く。
 *  - うすい こおり（潮の 層の u。game/tide.ts）は よる と あさ だけ こおって いて、こおりと おなじに すべる。
 * 主人公だけが すべる（町の 人・トレーナー・イベントで 歩かせる 人は すべらない）。
 * フィールドの がわは overworld/fieldIce.ts、タップの 道さがしは overworld/pathfind.ts、通しプレイの bot も おなじ きまり。
 */
import type { Facing } from '../save/save';
import type { TimeOfDay } from './clock';
import { T } from '../overworld/tiles';

const STEP: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** すべる 床か */
export function isIce(tile: number): boolean {
  return tile === T.ICE;
}

/** うすい こおりが こおって いる 時間帯（よるの あいだに こおり、ひるまで とけない） */
export function thinIceFrozen(time: TimeOfDay): boolean {
  return time === 'night' || time === 'morning';
}

export interface IceGrid {
  tile(x: number, y: number): number;
  /** その マスに 入れないか（地形・物・人。マップの 外も true） */
  blocked(x: number, y: number): boolean;
  /** 踏むと 動く できごとの マスか（すべって 入ると そこで とまる） */
  trigger?(x: number, y: number): boolean;
}

/**
 * (x, y) に いて d へ すべる とき、つぎに 進む マス（とまる なら null）。
 * いまの マスが こおりで ない・つぎが ふさがって いる・段差 なら とまる。
 */
export function slideNext(g: IceGrid, x: number, y: number, d: Facing): { x: number; y: number } | null {
  if (!isIce(g.tile(x, y))) return null;
  if (g.trigger?.(x, y)) return null;
  const [dx, dy] = STEP[d];
  const nx = x + dx;
  const ny = y + dy;
  if (g.blocked(nx, ny) || g.tile(nx, ny) === T.LEDGE) return null;
  return { x: nx, y: ny };
}

/**
 * (x, y) から d へ 1 歩 ふみだした ときに とまる マス（ふみだせない なら null）。
 * ふみだした 先が こおりなら すべりつづける。max マスで やめる（こおりが 輪に なって いても おわる）。
 */
export function slideFrom(g: IceGrid, x: number, y: number, d: Facing, max = 200): { x: number; y: number; tiles: number } | null {
  const [dx, dy] = STEP[d];
  let cx = x + dx;
  let cy = y + dy;
  if (g.blocked(cx, cy)) return null;
  let n = 1;
  for (; n < max; n++) {
    const nx = slideNext(g, cx, cy, d);
    if (!nx) break;
    cx = nx.x;
    cy = nx.y;
  }
  return { x: cx, y: cy, tiles: n };
}

/**
 * こおりの 床の 道さがし（すべる 動きを 1 手と かぞえる BFS）。start から goal へ 行ける 手の 並び（行けなければ null）。
 * avoid の マス（つり穴など）で とまる 手は つかわない。試練の 謎が とける かの テストと 開発用。
 */
export function iceSolve(g: IceGrid, start: { x: number; y: number }, goal: (x: number, y: number) => boolean,
  w: number, avoid: (x: number, y: number) => boolean = () => false): Facing[] | null {
  const key = (x: number, y: number) => y * w + x;
  const prev = new Map<number, [number, Facing] | null>([[key(start.x, start.y), null]]);
  const q: [number, number][] = [[start.x, start.y]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    if (goal(x, y)) {
      const out: Facing[] = [];
      for (let c = key(x, y); prev.get(c);) { const [p, d] = prev.get(c)!; out.unshift(d); c = p; }
      return out;
    }
    for (const d of ['up', 'down', 'left', 'right'] as Facing[]) {
      const r = slideFrom(g, x, y, d);
      if (!r || avoid(r.x, r.y)) continue;
      const k = key(r.x, r.y);
      if (prev.has(k)) continue;
      prev.set(k, [key(x, y), d]);
      q.push([r.x, r.y]);
    }
  }
  return null;
}
