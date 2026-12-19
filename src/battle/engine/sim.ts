/**
 * 画面なしで、AI どうしを 最後まで 戦わせる（ボスの 勝率を はかる 道具）。
 *
 *   const r = simulateBattle(partyA, partyB, { levelA: 2, levelB: 3, rng: seeded(1) });
 *   r.winner は 0（A＝プレイヤーの側の 勝ち）・1（B＝相手の側の 勝ち）・null（ターンの 上限で 引き分け）
 *
 * A は Battle の player の側、B は enemy の側（トレーナー戦）。手持ちは 写しを 使うので、渡した モンスターは 変わらない。
 * A の側も 同じ AI（chooseAction）が えらぶ。A が 相手を 倒すと ふだんどおり 経験値が 入る（写しの ほうに）。
 * ダブルバトルは battle: { format: 'double' }（どちらの 側も aiDouble.ts の AI）。
 */
import type { Monster } from '../../game/monster';
import { chooseAction, chooseReplacement, type AiLevel } from './ai';
import { chooseDoubleActions, chooseReplacementDouble } from './aiDouble';
import { Battle, type BattleOpts } from './battle';
import type { Action, BattleEvent } from './state';

export interface SimOpts {
  /** A（プレイヤーの側）の AI レベル。省略で 2 */
  levelA?: AiLevel;
  /** B（相手の側）の AI レベル。省略で 3 */
  levelB?: AiLevel;
  rng?: () => number;
  /** ターンの 上限（こえたら 引き分け）。省略で 300 */
  maxTurns?: number;
  /** 戦いの 中で つかえる 道具 */
  itemsA?: string[];
  itemsB?: string[];
  /** そのほかの Battle の 設定（天気・入れかえ戦・あとから 足す 設定など） */
  battle?: Partial<BattleOpts>;
  /** 起きたことを 受けとる（調べるとき用）。turn は その 入力を 処理した あとの ターン数 */
  onEvents?: (events: BattleEvent[], turn: number) => void;
}

export interface SimResult {
  winner: 0 | 1 | null;
  turns: number;
  /** 戦いの おわりに のこっていた 数 [A, B] */
  left: [number, number];
  battle: Battle;
}

export function simulateBattle(partyA: Monster[], partyB: Monster[], opts: SimOpts = {}): SimResult {
  const levelA = opts.levelA ?? 2;
  const a = structuredClone(partyA);
  const bParty = structuredClone(partyB);
  const b = new Battle({
    player: a, enemy: bParty, kind: 'trainer', playerName: 'A', trainerName: 'B',
    aiLevel: opts.levelB ?? 3, rng: opts.rng, enemyItems: opts.itemsB, ...opts.battle,
  });
  const bagA = [...(opts.itemsA ?? [])];
  const maxTurns = opts.maxTurns ?? 300;
  const onEvents = opts.onEvents;
  const log = (events: BattleEvent[]): void => { onEvents?.(events, b.field.turn); };
  log(b.start());
  for (let guard = 0; b.phase !== 'end' && guard < maxTurns * 6; guard++) {
    if (b.phase === 'action' && b.isDouble) {
      if (b.field.turn >= maxTurns) break;
      const acts = chooseDoubleActions(b, 0, { level: levelA, bag: bagA });
      for (const a of acts) if (a?.kind === 'item') { const i = bagA.indexOf(a.item); if (i >= 0) bagA.splice(i, 1); }
      log(b.submit(acts));
    } else if (b.isDouble && (b.phase === 'switch' || b.phase === 'pivot')) {
      const i = chooseReplacementDouble(b, 0, b.switchSlot, b.phase === 'pivot', levelA);
      if (i < 0) break;
      log(b.submitSwitch(i));
    } else if (b.phase === 'action') {
      if (b.field.turn >= maxTurns) break;
      let act: Action = { kind: 'move', slot: 0 };
      if (!b.isForced(0)) act = chooseAction(b, 0, { level: levelA, bag: bagA });
      if (act.kind === 'item') { const i = bagA.indexOf(act.item); if (i >= 0) bagA.splice(i, 1); }
      log(b.submit(act));
    } else if (b.phase === 'switch' || b.phase === 'pivot') {
      const i = chooseReplacement(b, 0, b.phase === 'pivot', levelA);
      if (i < 0) break;
      log(b.submitSwitch(i));
    } else if (b.phase === 'shift') {
      log(b.submitShift(null));
    }
  }
  const alive = (p: Monster[]) => p.filter((m) => m.hp > 0).length;
  return {
    winner: b.result === 'win' ? 0 : b.result === 'lose' ? 1 : null,
    turns: b.field.turn,
    left: [alive(a), alive(bParty)],
    battle: b,
  };
}
