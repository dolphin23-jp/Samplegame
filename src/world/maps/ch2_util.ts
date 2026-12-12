/**
 * 2 章（4ばんどうろ〜ミナト市〜海と島々）で使う小さな道具。
 * イベントで人を主人公のとなりまで歩かせる道順や、通せんぼで主人公を押し戻す処理など。
 */
import type { Facing } from '../../save/save';
import type { ItemObj, ScriptCtx } from '../types';

/**
 * (ax, ay) にいる人を、主人公 (px, py) のとなりまで歩かせる道順。
 * 横に動いてから たてに動く（主人公のマスは通らない）。
 */
export function walkTo(ax: number, ay: number, px: number, py: number): string {
  if (ax === px) {
    const ty = ay < py ? py - 1 : py + 1;
    return (ty > ay ? 'd' : 'u').repeat(Math.abs(ty - ay));
  }
  const tx = ax < px ? px - 1 : px + 1;
  return (tx > ax ? 'r' : 'l').repeat(Math.abs(tx - ax)) + (py > ay ? 'd' : 'u').repeat(Math.abs(py - ay));
}

/** 道順をたどったあとの位置 */
export function endOf(ax: number, ay: number, path: string): { x: number; y: number } {
  let x = ax;
  let y = ay;
  for (const c of path) {
    if (c === 'l') x--; else if (c === 'r') x++; else if (c === 'u') y--; else if (c === 'd') y++;
  }
  return { x, y };
}

/** (fx, fy) から (tx, ty) を見る向き */
export function dirTo(fx: number, fy: number, tx: number, ty: number): Facing {
  const dx = tx - fx;
  const dy = ty - fy;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

/** id の人を主人公のとなりまで歩かせ、おたがいに向き合わせる */
export async function comeTo(s: ScriptCtx, id: string, ax: number, ay: number, opts: { speed?: 1 | 2 } = {}): Promise<{ x: number; y: number }> {
  const p = s.pos();
  const path = walkTo(ax, ay, p.x, p.y);
  if (path) await s.move(id, path, opts);
  const e = endOf(ax, ay, path);
  s.faceToPlayer(id);
  s.face('player', dirTo(p.x, p.y, e.x, e.y));
  return e;
}

/** 通せんぼ: ひとこと言って、主人公を 1 歩 押し戻す */
export async function pushBack(s: ScriptCtx, dir: 'u' | 'd' | 'l' | 'r', text: string, name?: string): Promise<void> {
  await s.say(text, name);
  await s.move('player', dir);
}

/** 1 回だけ道具をくれる人 */
export async function giftOnce(s: ScriptCtx, flag: string, item: string, before: string[], after: string, name?: string, count = 1): Promise<void> {
  if (s.flag(flag)) { await s.say(after, name); return; }
  for (const t of before) await s.say(t, name);
  await s.give(item, count);
  s.set(flag);
  await s.say(after, name);
}

/** 落ちている道具（hidden なら見えない） */
export function item(x: number, y: number, it: string, flag: string, opts: { hidden?: boolean; count?: number } = {}): ItemObj {
  const o: ItemObj = { kind: 'item', x, y, item: it, flag };
  if (opts.hidden) o.hidden = true;
  if (opts.count) o.count = opts.count;
  return o;
}
