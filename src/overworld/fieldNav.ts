/**
 * フィールドの 道しるべ（docs/v2/FEATURES.md §6・§10）。renderField の 暗さの あとに 1 回 よぶ。
 * - 依頼の しるし: 依頼を 頼める 人・依頼板の 上に「！」（受けられる）、ほうこく できる 人に「？」。せってい「いらいの しるし」で 消せる
 * - みちしるべ: いまの 目あての マップまでの 道を マップの つながりで さがし（world/mapGraph.ts）、
 *   このマップの 出口の うち いちばん 近い マスを 矢印で さす。出口が 画面の 中なら その上で はねる 矢印、
 *   外なら 画面の ふちに その向きの 矢印。せってい「みちしるべ」（はじめは OFF）。行けない ときは 出さない
 */
import { H, W } from '../engine/screen';
import { goalsNow, questMarkFor } from '../script/quests';
import { CAMPAIGNS } from '../world';
import { mapExits, mapRoute } from '../world/mapGraph';
import type { FieldScene } from './field';
import { actorPos } from './fieldActor';
import { present } from './map';
import { findPath } from './pathfind';
import { TILE } from './tiles';

/** 矢印の 行き先（マップの マス）。null は 出さない */
interface NavTarget { x: number; y: number; dir: number | null }

interface NavCache { key: string; target: NavTarget | null }
const cache = new WeakMap<FieldScene, NavCache>();

/** 8 方向（0 = 右、時計まわりに 45° ずつ） */
const FACING_DIR = { right: 0, down: 2, left: 4, up: 6 } as const;

/** いまの 矢印の 行き先を さがす（マス・目あてが かわった ときだけ） */
export function navTarget(s: FieldScene): NavTarget | null {
  const g = s.game;
  const maps = CAMPAIGNS[g.save.campaign]?.maps ?? [];
  const goals = goalsNow(g).filter((x) => x.target);
  const p = s.player;
  const key = `${s.map.id}|${p.x},${p.y}|${s.surfing ? 1 : 0}|${goals.map((x) => x.target).join(',')}`;
  const hit = cache.get(s);
  if (hit?.key === key) return hit.target;
  let best: { len: number; steps: number; target: NavTarget } | null = null;
  const flags = g.save.flags;
  for (const goal of goals) {
    const route = mapRoute(maps, s.map.id, goal.target!, flags);
    if (!route || route.length < 2) continue;
    const exits = mapExits(s.map.def, route[1], flags);
    if (!exits.length) continue;
    const res = findPath(s.touch.grid(), p, exits.map((e) => ({ x: e.x, y: e.y, last: e.dir ?? null, door: e.kind === 'door' })), { surfing: s.surfing });
    if (!res) continue;
    const [ex, ey] = res.end;
    const e = exits.find((k) => k.x === ex && k.y === ey);
    const t: NavTarget = { x: ex, y: ey, dir: e?.dir ? FACING_DIR[e.dir] : null };
    const cand = { len: route.length, steps: res.dirs.length, target: t };
    if (!best || cand.len < best.len || (cand.len === best.len && cand.steps < best.steps)) best = cand;
  }
  const target = best?.target ?? null;
  cache.set(s, { key, target });
  return target;
}

/** 依頼の しるしと みちしるべを 描く（ox・oy は マップの 原点の 画面の 位置） */
export function drawFieldGuides(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const g = s.game;
  if (g.save.settings.questMarks !== false) drawQuestMarks(s, ctx, ox, oy, frame);
  if (g.save.settings.navArrow && !s.runner.running && !s.busy) {
    const t = navTarget(s);
    if (t) drawNavArrow(s, ctx, t, ox, oy, frame);
  }
}

// ------------------------------------------------------------ 依頼の しるし
function drawQuestMarks(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const g = s.game;
  const id = s.map.id;
  const bob = Math.floor(frame / 16) % 2;
  for (const a of s.actors) {
    if (!a.visible || a.exclaim > 0) continue;
    const mark = questMarkFor(g, id, { npc: a.id });
    if (!mark) continue;
    const [ax, ay] = actorPos(a);
    const sx = ax + ox;
    const sy = ay + oy;
    if (sx < -32 || sx > W || sy < -16 || sy > H + 48) continue;
    drawMark(ctx, sx + 9, sy - 36 - bob, mark);
  }
  const flags = g.save.flags;
  for (const o of s.map.def.objects ?? []) {
    if (o.kind !== 'sign' || !o.questBoard || !present(o, flags)) continue;
    const mark = questMarkFor(g, id, { board: o.questBoard });
    if (!mark) continue;
    const sx = o.x * TILE + ox;
    const sy = o.y * TILE + oy;
    if (sx < -32 || sx > W || sy < -16 || sy > H + 48) continue;
    drawMark(ctx, sx + 9, sy - 30 - bob, mark);
  }
}

/** 吹き出しの「！」（黄）・「？」（緑）。14×18 */
const BANG = ['..##..', '..##..', '..##..', '..##..', '..##..', '......', '..##..'];
const QMARK = ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..'];
function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, mark: 'new' | 'report'): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.fillStyle = '#283048';
  ctx.fillRect(rx, ry + 1, 14, 16);
  ctx.fillRect(rx + 1, ry, 12, 18);
  ctx.fillRect(rx + 5, ry + 18, 4, 2);
  ctx.fillStyle = mark === 'new' ? '#f8d040' : '#78d878';
  ctx.fillRect(rx + 1, ry + 1, 12, 16);
  ctx.fillRect(rx + 6, ry + 17, 2, 1);
  ctx.fillStyle = mark === 'new' ? '#fff4b0' : '#c8f8c0';
  ctx.fillRect(rx + 2, ry + 2, 10, 2);
  ctx.fillStyle = '#283048';
  const pat = mark === 'new' ? BANG : QMARK;
  pat.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(rx + 4 + i, ry + 5 + j, 1, 1);
  });
}

// ------------------------------------------------------------ みちしるべの 矢印
const ARROW = 32;
const sprites: (HTMLCanvasElement | null)[] = [];

/** 8 方向の 矢印の 絵（回した 形を ドットで ぬるので にじまない） */
function arrowSprite(dir: number): HTMLCanvasElement {
  const hit = sprites[dir];
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = ARROW;
  c.height = ARROW;
  const g = c.getContext('2d')!;
  const th = (dir * Math.PI) / 4;
  const cos = Math.cos(th);
  const sin = Math.sin(th);
  // 右むきの 矢印（中心 0,0）: 軸 と 三角の 頭
  const inside = (u: number, v: number) => (u >= -12 && u <= 1 && Math.abs(v) <= 3.3) || (u >= 0 && u <= 12 && Math.abs(v) <= (12 - u) * 0.85);
  const mask: boolean[] = [];
  const side: number[] = [];
  for (let y = 0; y < ARROW; y++) {
    for (let x = 0; x < ARROW; x++) {
      const cx = x + 0.5 - ARROW / 2;
      const cy = y + 0.5 - ARROW / 2;
      const u = cx * cos + cy * sin;
      const v = -cx * sin + cy * cos;
      mask.push(inside(u, v));
      side.push(v);
    }
  }
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < ARROW && y < ARROW && mask[y * ARROW + x];
  for (let y = 0; y < ARROW; y++) {
    for (let x = 0; x < ARROW; x++) {
      if (at(x, y)) {
        g.fillStyle = side[y * ARROW + x] < -0.5 ? '#fff4b0' : side[y * ARROW + x] > 1.5 ? '#e8a020' : '#f8d040';
        g.fillRect(x, y, 1, 1);
      } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) {
        g.fillStyle = '#283048';
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  sprites[dir] = c;
  return c;
}

/** 画面の ふちの 余白（右上は メニューの ボタンを よける） */
const EDGE = { l: 24, r: W - 24, t: 24, b: H - 24 };

function drawNavArrow(s: FieldScene, ctx: CanvasRenderingContext2D, t: NavTarget, ox: number, oy: number, frame: number): void {
  const tx = t.x * TILE + ox + TILE / 2;
  const ty = t.y * TILE + oy + TILE / 2;
  const bob = Math.round(Math.sin(frame / 8) * 3);
  const onScreen = tx >= EDGE.l && tx <= EDGE.r && ty >= EDGE.t + 16 && ty <= EDGE.b;
  if (onScreen) {
    // 出口の 上で はねる（端なら 出る 向き、扉や 出入口なら 下むき）
    if (t.dir !== null) {
      const [dx, dy] = [Math.round(Math.cos((t.dir * Math.PI) / 4)), Math.round(Math.sin((t.dir * Math.PI) / 4))];
      blit(ctx, t.dir, tx - dx * 4 + dx * bob, ty - dy * 4 + dy * bob);
    } else {
      blit(ctx, 2, tx, ty - TILE + 4 + bob);
    }
    return;
  }
  // 画面の 外: 主人公から 出口への 向きの 矢印を ふちに
  const [ax, ay] = actorPos(s.player);
  const px = ax + ox + TILE / 2;
  const py = ay + oy + TILE / 2;
  const dx = tx - px;
  const dy = ty - py;
  if (!dx && !dy) return;
  const ang = Math.atan2(dy, dx);
  const dir = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  // ふちの 四角に ぶつかる ところ
  let k = Infinity;
  if (dx > 0) k = Math.min(k, (EDGE.r - px) / dx);
  if (dx < 0) k = Math.min(k, (EDGE.l - px) / dx);
  if (dy > 0) k = Math.min(k, (EDGE.b - py) / dy);
  if (dy < 0) k = Math.min(k, (EDGE.t - py) / dy);
  let x = px + dx * k;
  let y = py + dy * k;
  // 右上の メニューの ボタンに かさならない ように
  if (x > W - 100 && y < 52) y = 52;
  x += Math.cos(ang) * bob;
  y += Math.sin(ang) * bob;
  blit(ctx, dir, x, y);
}

function blit(ctx: CanvasRenderingContext2D, dir: number, cx: number, cy: number): void {
  ctx.drawImage(arrowSprite(dir), Math.round(cx - ARROW / 2), Math.round(cy - ARROW / 2));
}
