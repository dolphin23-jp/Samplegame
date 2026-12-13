/**
 * ほしよみの まど（試練）の 星の いしの 謎（画面に よらない 計算だけ。テストで たしかめる）。
 * 3 つの 間に 4 つ ずつ 星の いしが ある。まど（看板）の なぞかけの 順に ふれると いしが ともり、
 * 4 つ ともると つぎの 間の 結晶の とびらが とける。順を まちがえると ぜんぶ きえる（はじめから）。
 *  1 はじまりの まど: ひくい（みなみの）いしから たかい（きたの）いしへ
 *  2 かがみの まど:   まどには「にしから ひがしへ」と うつる。でも まどは かがみ → ほんとうは ひがしから にしへ
 *  3 ときの まど:     ひる（あさ・ひる）は きざまれた ほしの 多い いしから、よる（ゆうがた・よる）は 少ない いしから
 */
import type { TimeOfDay } from '../../../game/clock';

export interface StarStone {
  x: number;
  y: number;
  /** きざまれた ほしの 数（ときの まど で つかう） */
  size: number;
}

export interface StarRoom {
  n: 1 | 2 | 3;
  stones: StarStone[];
  /** いしの 灯の フラグ（stones と おなじ 順） */
  flags: string[];
  /** 間を ぬけた しるし */
  done: string;
}

/** ふれる 順（stones の 番号の 並び） */
export function starOrder(room: Pick<StarRoom, 'n' | 'stones'>, time: TimeOfDay): number[] {
  const idx = room.stones.map((_, i) => i);
  const st = room.stones;
  if (room.n === 1) return idx.sort((a, b) => st[b].y - st[a].y);
  if (room.n === 2) return idx.sort((a, b) => st[b].x - st[a].x);
  const day = time === 'morning' || time === 'day';
  return idx.sort((a, b) => (day ? st[b].size - st[a].size : st[a].size - st[b].size));
}

export type TouchResult = 'right' | 'wrong' | 'done' | 'already';

/** いしに ふれた あとの ともり かた（lit は いまの ともり。かえすのは あたらしい ともり） */
export function touchStar(order: readonly number[], lit: readonly boolean[], i: number): { lit: boolean[]; result: TouchResult } {
  if (lit[i]) return { lit: [...lit], result: 'already' };
  const next = order.find((k) => !lit[k]);
  if (next !== i) return { lit: lit.map(() => false), result: 'wrong' };
  const out = [...lit];
  out[i] = true;
  return { lit: out, result: out.every(Boolean) ? 'done' : 'right' };
}

/** 時間帯が ひる の なかまか（ときの まど） */
export function isDayTime(time: TimeOfDay): boolean {
  return time === 'morning' || time === 'day';
}
