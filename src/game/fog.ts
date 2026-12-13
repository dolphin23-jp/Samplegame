/**
 * まよい霧（docs/v2/WORLD.md §0.4・STORY.md §11.22）の きまり。画面を もたない（テストで たしかめる）。
 * MapDef.fogs の 範囲の 中では、正しい 道（start から route の 向きの 並び。まわり slack マスまで）から はずれると
 * 入口（back）へ もどされる（どの 出口も 入口に つながる 輪のように なる）。
 * はりの 道具（needle。おばあちゃんの はりばこ）を 持っていると、はりが 道の すこし 先を さす。
 */
import type { FogDef, MapDef } from '../world/types';
import { envMatches, worldEnv, type WorldEnv } from './weather';

type Flags = Record<string, boolean>;

const STEP: Record<string, [number, number]> = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };

const routes = new WeakMap<FogDef, [number, number][]>();

/** 正しい 道の マス（start を ふくむ。route の 順） */
export function fogRoute(f: FogDef): [number, number][] {
  const hit = routes.get(f);
  if (hit) return hit;
  const out: [number, number][] = [[f.start.x, f.start.y]];
  let x = f.start.x;
  let y = f.start.y;
  for (const c of f.route) {
    const s = STEP[c];
    if (!s) continue;
    x += s[0];
    y += s[1];
    out.push([x, y]);
  }
  routes.set(f, out);
  return out;
}

function within(r: { x: number; y: number; w: number; h: number }, x: number, y: number): boolean {
  return x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
}

/** いま ある 霧か（when は いまの 時間帯・天気で しらべる。env を わたせば それで） */
export function fogActive(f: FogDef, flags: Flags, env: WorldEnv = worldEnv()): boolean {
  if (f.hideIf && flags[f.hideIf]) return false;
  if (f.showIf && !flags[f.showIf]) return false;
  if (f.when && !envMatches(f.when, env)) return false;
  return true;
}

/** (x, y) を おおう 霧（いまある もの） */
export function fogAt(def: MapDef, x: number, y: number, flags: Flags = {}, env: WorldEnv = worldEnv()): FogDef | null {
  for (const f of def.fogs ?? []) if (fogActive(f, flags, env) && within(f, x, y)) return f;
  return null;
}

/** 道の どこに いちばん 近いか（道の 番号と 距離。距離は マンハッタン） */
export function nearestOnRoute(f: FogDef, x: number, y: number): { i: number; d: number } {
  const r = fogRoute(f);
  let best = { i: 0, d: Infinity };
  r.forEach(([rx, ry], i) => {
    const d = Math.abs(rx - x) + Math.abs(ry - y);
    if (d < best.d || (d === best.d && i > best.i)) best = { i, d };
  });
  return best;
}

/** (x, y) は 霧の 中で まよう マスか（道から slack より はなれた マス。晴れた 所・霧の 外は まよわない） */
export function fogLost(f: FogDef, x: number, y: number): boolean {
  if (!within(f, x, y)) return false;
  if (f.clear && within(f.clear, x, y)) return false;
  return nearestOnRoute(f, x, y).d > (f.slack ?? 1);
}

/** はりの さす マス（道の 上で いまより ahead マス 先。道の おわりなら おわりの マス） */
export function needleTarget(f: FogDef, x: number, y: number, ahead = 4): [number, number] {
  const r = fogRoute(f);
  const { i } = nearestOnRoute(f, x, y);
  return r[Math.min(r.length - 1, i + ahead)];
}

/** はりの 向き（ラジアン。0 が 右、π/2 が 下。画面の 向き） */
export function needleAngle(f: FogDef, x: number, y: number): number {
  const [tx, ty] = needleTarget(f, x, y);
  if (tx === x && ty === y) {
    const r = fogRoute(f);
    const [ex, ey] = r[r.length - 1];
    return Math.atan2(ey - y, ex - x);
  }
  return Math.atan2(ty - y, tx - x);
}

/** まよった ときの もどり先（道の 後ろ半分の 近くなら back2。なければ back） */
export function fogBack(f: FogDef, x: number, y: number): { x: number; y: number; facing?: FogDef['back']['facing'] } {
  if (!f.back2) return f.back;
  const { i } = nearestOnRoute(f, x, y);
  return i * 2 >= fogRoute(f).length ? f.back2 : f.back;
}
