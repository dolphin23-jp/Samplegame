/**
 * タップで歩く 道さがし（src/overworld/pathfind.ts）の点検。小さな 文字の地図で きまりを 確かめる。
 *   . 道  # かべ  v 段差（下へだけ）  ~ 水  W 出入口  ! 踏むと動くイベント  C カウンター
 */
import { describe, expect, it } from 'vitest';
import { adjacentGoals, findPath, type Goal, type PathGrid } from '../src/overworld/pathfind';
import { SURF, T } from '../src/overworld/tiles';

const WATER = [...SURF][0];

function grid(rows: string[]): PathGrid {
  const h = rows.length;
  const w = rows[0].length;
  const at = (x: number, y: number) => rows[y]?.[x] ?? '#';
  return {
    w, h,
    tile: (x, y) => (at(x, y) === 'v' ? T.LEDGE : at(x, y) === '~' ? WATER : at(x, y) === 'C' ? T.COUNTER : 0),
    blocked: (x, y) => '#C'.includes(at(x, y)),
    warp: (x, y) => at(x, y) === 'W',
    trigger: (x, y) => at(x, y) === '!',
  };
}

const goal = (x: number, y: number, last: Goal['last'] = null): Goal => ({ x, y, last });

/** 道すじを たどって 着いたマス（段差は 2 マス進む） */
function walk(g: PathGrid, sx: number, sy: number, dirs: string[]): [number, number] {
  let x = sx;
  let y = sy;
  for (const d of dirs) {
    const [dx, dy] = d === 'up' ? [0, -1] : d === 'down' ? [0, 1] : d === 'left' ? [-1, 0] : [1, 0];
    x += dx;
    y += dy;
    if (g.tile(x, y) === T.LEDGE) y += 1;
  }
  return [x, y];
}

describe('findPath', () => {
  it('かべを よけて いちばん みじかい道を かえす', () => {
    const g = grid([
      '.....',
      '.###.',
      '.....',
    ]);
    const r = findPath(g, { x: 0, y: 0 }, [goal(4, 2)]);
    expect(r).not.toBeNull();
    expect(r!.dirs.length).toBe(6);
    expect(walk(g, 0, 0, r!.dirs)).toEqual([4, 2]);
    expect(r!.end).toEqual([4, 2]);
  });

  it('いまの マスが ゴールなら 空の道', () => {
    const g = grid(['...']);
    const r = findPath(g, { x: 1, y: 0 }, [goal(1, 0, 'up')]);
    expect(r).toEqual({ dirs: [], end: [1, 0], last: 'up' });
  });

  it('行けないなら null', () => {
    const g = grid([
      '.#.',
      '.#.',
    ]);
    expect(findPath(g, { x: 0, y: 0 }, [goal(2, 0)])).toBeNull();
  });

  it('ふさがった マスは ゴールにならない（door のときだけ なる）', () => {
    const g = grid(['..#']);
    expect(findPath(g, { x: 0, y: 0 }, [goal(2, 0)])).toBeNull();
    const r = findPath(g, { x: 0, y: 0 }, [{ x: 2, y: 0, last: 'up', door: true }]);
    expect(r!.dirs).toEqual(['right', 'right']);
  });

  it('段差は 下へだけ とびおりる（1 つ下に着地）', () => {
    const g = grid([
      '...',
      'vvv',
      '...',
    ]);
    const down = findPath(g, { x: 1, y: 0 }, [goal(1, 2)]);
    expect(down!.dirs).toEqual(['down']);
    expect(walk(g, 1, 0, down!.dirs)).toEqual([1, 2]);
    // 下から 上へは 段差を こえられない
    expect(findPath(g, { x: 1, y: 2 }, [goal(1, 0)])).toBeNull();
  });

  it('ほかの 出入口は 踏まない（ゴールなら 踏む）', () => {
    const g = grid([
      '.W.',
      '...',
    ]);
    const r = findPath(g, { x: 0, y: 0 }, [goal(2, 0)]);
    expect(r!.dirs).toEqual(['down', 'right', 'right', 'up']);
    const w = findPath(g, { x: 0, y: 0 }, [goal(1, 0, 'up')]);
    expect(w!.dirs).toEqual(['right']);
    expect(w!.last).toBe('up');
  });

  it('イベントの マスは ほかに 道が あれば よける', () => {
    const g = grid([
      '.!.',
      '...',
    ]);
    expect(findPath(g, { x: 0, y: 0 }, [goal(2, 0)])!.dirs).toEqual(['down', 'right', 'right', 'up']);
    const narrow = grid(['.!.']);
    expect(findPath(narrow, { x: 0, y: 0 }, [goal(2, 0)])!.dirs).toEqual(['right', 'right']);
  });

  it('なみのり中は 水から 陸へ 上がれるが、陸から 水へは もどらない', () => {
    const g = grid([
      '~~..',
      '~~~~',
    ]);
    // 水の上から 陸へ
    const up = findPath(g, { x: 0, y: 0 }, [goal(3, 0)], { surfing: true });
    expect(up).not.toBeNull();
    expect(walk(g, 0, 0, up!.dirs)).toEqual([3, 0]);
    // 陸に 上がったあと 水へ もどらないと 行けない所には 行かない
    const back = findPath(g, { x: 2, y: 0 }, [goal(0, 1)], { surfing: true });
    expect(back).toBeNull();
  });

  it('いくつかの ゴールのうち 近いほうへ 行き、その向きを かえす', () => {
    const g = grid(['.....']);
    const r = findPath(g, { x: 0, y: 0 }, [goal(4, 0, 'left'), goal(1, 0, 'right')]);
    expect(r!.end).toEqual([1, 0]);
    expect(r!.last).toBe('right');
  });
});

describe('adjacentGoals', () => {
  it('となりの 4 マスから そちらを 向く', () => {
    const g = grid([
      '...',
      '...',
      '...',
    ]);
    const gs = adjacentGoals(g, 1, 1);
    expect(gs).toContainEqual({ x: 1, y: 2, last: 'up' });
    expect(gs).toContainEqual({ x: 1, y: 0, last: 'down' });
    expect(gs).toContainEqual({ x: 0, y: 1, last: 'right' });
    expect(gs).toContainEqual({ x: 2, y: 1, last: 'left' });
    expect(gs.length).toBe(4);
  });

  it('カウンターごしなら 2 マス先からも 話しかけられる', () => {
    const g = grid([
      '.',
      'C',
      '.',
    ]);
    // 店員は (0,0)、カウンターは (0,1)、客は (0,2)
    const gs = adjacentGoals(g, 0, 0);
    expect(gs).toContainEqual({ x: 0, y: 2, last: 'up' });
    const r = findPath(g, { x: 0, y: 2 }, gs);
    expect(r!.dirs).toEqual([]);
    expect(r!.last).toBe('up');
  });
});
