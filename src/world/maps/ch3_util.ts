/**
 * 第3章（7ばんすいどう〜エンディング）で共通に使う小さな道具。
 * ワープの列・章の中だけで使うフラグの名前・人の呼び名。
 */
import type { Facing } from '../../save/save';
import type { ScriptCtx, Warp } from '../types';

/** 横一列の出口（マップの上下の端の道）。x0〜x1 の各マスから、行き先の tx0 + ずれ へ */
export function rowWarps(x0: number, x1: number, y: number, to: string, tx0: number, ty: number, facing?: Facing): Warp[] {
  const out: Warp[] = [];
  for (let x = x0; x <= x1; x++) out.push({ x, y, to, tx: tx0 + (x - x0), ty, facing });
  return out;
}

/** たて一列の出口（マップの左右の端）。y0〜y1 の各マスから、行き先の ty0 + ずれ へ */
export function colWarps(x: number, y0: number, y1: number, to: string, tx: number, ty0: number, facing?: Facing): Warp[] {
  const out: Warp[] = [];
  for (let y = y0; y <= y1; y++) out.push({ x, y, to, tx, ty: ty0 + (y - y0), facing });
  return out;
}

/** この章の中だけで使うフラグ（ほかの章は読まない） */
export const F3 = {
  /** 立たないフラグ（イベントで s.show するまで隠しておく人に使う） */
  never: 'ch3_never',
  /** ツキミヤの おおやしろで ユウナギに会った（試練の館が開く） */
  yunagiMet: 'ch3_yunagi_met',
  /** ツキミヤで ライバル戦 3 */
  rival3: 'ch3_rival3_done',
  /** 試練7 に勝った（大遺跡への門が開く） */
  b7: 'ch3_b7',
  /** 大遺跡 1 かいの ルーンの扉 */
  runeDoor: 'ch3_rune_door',
  /** 大遺跡 2 かいの ゆかの しかけ（切りかえ） */
  ruinSwitch: 'ch3_ruin_switch',
  /** 試練8 に勝った（空の祭壇への道が開く） */
  b8: 'ch3_b8',
  /** 天空の塔の門番が通してくれた */
  towerGate: 'ch3_tower_gate',
  /** 天空の塔: ライバル最終戦 */
  rival4: 'ch3_rival4_done',
} as const;

/** 人の呼び名（会話の名前の欄） */
export const WHO = {
  prof: 'ツクモはかせ',
  yunagi: 'ユウナギ',
  shigure: 'シグレ',
  tsumuji: 'ツムジ',
  miko: 'ミコ',
  ryuzen: 'リュウゼン',
  sorane: 'ソラネ',
  rival: '{rival}',
} as const;

/** 主人公の位置から、イベントで人が通る列を決める（主人公とぶつからないように） */
export function avoidColumn(s: ScriptCtx, a: number, b: number): number {
  return s.pos().x === a ? b : a;
}
