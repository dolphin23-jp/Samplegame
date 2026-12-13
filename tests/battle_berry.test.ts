/**
 * ぎりぎり 1 で もちこたえた あとに、HP の きのみを たべるか（がんじょう・こらえのたすき）。
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { MOVE_LIST } from '../src/data/moves';
import { SPECIES } from '../src/data/species';
import { createMonster, isFainted, maxHp, type Monster } from '../src/game/monster';

function seeded(seed = 1): () => number {
  let h = seed >>> 0;
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 4294967296;
  };
}

const sp = Object.values(SPECIES).find((s) => s.types.length === 1 && s.types[0] === 'normal')!.id;
/** 命中 100・反動なし・先制なしの つよい ノーマルの 物理技 */
const big = MOVE_LIST.find((m) => m.type === 'normal' && m.cat === 'phys' && m.power >= 80 && m.acc === 100 && !m.recoil && !m.prio && !m.hits && !m.special)!.id;
const weak = MOVE_LIST.find((m) => m.type === 'normal' && m.cat === 'phys' && m.power > 0 && m.power <= 50 && m.acc === 100 && !m.prio && !m.special)!.id;

function mon(level: number, moves: string[], extra: Partial<Monster> = {}): Monster {
  const m = createMonster(sp, level, { moves, nature: 'hardy', rng: seeded(7), shinyChance: 0 });
  m.ability = 'none';
  return Object.assign(m, extra);
}

describe('もちこたえた あとの きのみ', () => {
  for (const [label, extra] of [
    ['がんじょう', { ability: 'sturdy', item: 'full_berry' }],
    ['こらえのたすき', { item: 'endure_sash' }],
  ] as const) {
    it(`${label}: 1 で のこる`, () => {
      const me = mon(10, [weak], extra as Partial<Monster>);
      const b = new Battle({ player: [me], enemy: [mon(90, [big])], kind: 'wild', playerName: 'テスト', rng: seeded(3) });
      b.start();
      b.submit({ kind: 'move', slot: 0 });
      expect(isFainted(me)).toBe(false);
    });
  }

  it('がんじょうで 1 に なったら たっぷりのみを たべて 4ぶんの1 かいふくする', () => {
    const me = mon(10, [weak], { ability: 'sturdy', item: 'full_berry' });
    const b = new Battle({ player: [me], enemy: [mon(90, [big])], kind: 'wild', playerName: 'テスト', rng: seeded(3) });
    b.start();
    b.submit({ kind: 'move', slot: 0 });
    expect(me.item).toBeNull();
    expect(me.hp).toBe(1 + Math.floor(maxHp(me) / 4));
  });
});
