/**
 * 相手の AI（レベル 1〜3）の 判断と、AI どうしの 自動対戦（sim）の 点検。
 * AI は 相手（プレイヤー）が そのターンに えらんだ 行動を 見ない。
 */
import { describe, expect, it } from 'vitest';
import { chooseAction, scoreMoveFor, type AiLevel } from '../src/battle/engine/ai';
import { Battle } from '../src/battle/engine/battle';
import { simulateBattle } from '../src/battle/engine/sim';
import { movesAtLevel } from '../src/data/learnsets';
import { MOVE_LIST, MOVES } from '../src/data/moves';
import type { MoveData } from '../src/data/schema';
import { SPECIES } from '../src/data/species';
import { effectiveness, type TypeId } from '../src/data/types';
import { createMonster, type Monster } from '../src/game/monster';

function seeded(seed = 1): () => number {
  let h = seed >>> 0;
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 4294967296;
  };
}

const LIST = Object.values(SPECIES);
function speciesOfType(t: TypeId, notType?: TypeId): string {
  const s = LIST.find((x) => x.types.length === 1 && x.types[0] === t && (!notType || !x.types.includes(notType)))
    ?? LIST.find((x) => x.types.includes(t) && (!notType || !x.types.includes(notType)));
  if (!s) throw new Error(`no species of type ${t}`);
  return s.id;
}
function moveWhere(...preds: ((m: MoveData) => boolean)[]): string {
  for (const f of preds) {
    const m = MOVE_LIST.find(f);
    if (m) return m.id;
  }
  throw new Error('no move');
}
const simple = (m: MoveData) => !m.special && !m.hits && !m.recoil && !m.drain && !m.prio && !m.weather && !m.boostSelf && !m.heal
  && (m.acc === 100 || m.acc === 0);
const plain = (t: TypeId, cat: 'phys' | 'spec' = 'phys') => moveWhere(
  (m) => m.type === t && m.cat === cat && m.power >= 60 && m.power <= 95 && simple(m) && !m.boosts && !m.status && !m.flinch,
  (m) => m.type === t && m.power >= 50 && m.cat !== 'status' && simple(m),
);
/** こちらを きずつけない 変化技（相手の 能力を 下げるだけ） */
const harmless = () => moveWhere((m) => m.cat === 'status' && !!m.boosts && !m.boostSelf && !m.status && !m.confuse && !m.special);

function mon(species: string, level: number, moves: string[], extra: Partial<Monster> = {}): Monster {
  const m = createMonster(species, level, { moves, nature: 'hardy', rng: seeded(7), shinyChance: 0 });
  m.ability = 'none';
  return Object.assign(m, extra);
}
function trainer(player: Monster[], enemy: Monster[], aiLevel: AiLevel, seed = 1, extra: Record<string, unknown> = {}): Battle {
  const b = new Battle({ player, enemy, kind: 'trainer', trainerName: 'あいて', playerName: 'テスト', rng: seeded(seed), aiLevel, ...extra });
  b.start();
  return b;
}
const moveOf = (b: Battle, a: ReturnType<typeof chooseAction>) => (a.kind === 'move' ? b.enemy.mon.moves[a.slot]?.id : a.kind);

describe('AI の 判断', () => {
  it('レベル 1・2: タイプで きかない 技は つかわない', () => {
    const ghost = speciesOfType('ghost', 'normal');
    const n = speciesOfType('normal');
    const normalMv = plain('normal');
    const dark = plain('dark');
    expect(effectiveness('normal', SPECIES[ghost].types)).toBe(0);
    for (const lv of [1, 2, 3] as const) {
      for (let s = 0; s < 20; s++) {
        const b = trainer([mon(ghost, 40, [harmless()])], [mon(n, 40, [normalMv, dark])], lv, 100 + s);
        expect(moveOf(b, chooseAction(b, 1))).toBe(dark);
      }
    }
  });

  it('特性で きかない ことは、見えてから 気をつける（見えていない 特性は 読まない）', () => {
    const n = speciesOfType('normal');
    const g = speciesOfType('ground', 'flying');
    const quake = plain('ground');
    const b = trainer([mon(n, 40, [harmless()], { ability: 'levitate' })], [mon(g, 40, [quake, plain('normal')])], 3, 5);
    expect(scoreMoveFor(b, 1, MOVES[quake], 3)).toBeGreaterThan(0);
    // ふゆう が 見えた（じめんの技が はずれて わかった）あとは つかわない
    (b as unknown as { reveal(c: unknown): void }).reveal(b.player);
    expect(scoreMoveFor(b, 1, MOVES[quake], 3)).toBeLessThanOrEqual(0);
  });

  it('かならず 倒せる 技を、外れるかもしれない 大技より えらぶ', () => {
    const n = speciesOfType('normal');
    const big = MOVE_LIST.find((m) => m.cat !== 'status' && m.power >= 110 && m.acc > 0 && m.acc <= 80 && !m.special && !m.hits && !m.recoil
      && effectiveness(m.type, SPECIES[n].types) >= 1);
    if (!big) return;
    const sure = plain('normal');
    for (let s = 0; s < 10; s++) {
      const foe = mon(n, 40, [harmless()]);
      const b = trainer([foe], [mon(n, 40, [big.id, sure])], 3, 200 + s);
      foe.hp = 5;
      expect(moveOf(b, chooseAction(b, 1))).toBe(sure);
    }
  });

  it('おそくて 先に やられる ときは 先制技で とどめを さす', () => {
    const slowS = LIST.filter((x) => x.types.includes('normal')).sort((x, y) => x.base[5] - y.base[5])[0]?.id ?? speciesOfType('normal');
    // 相手は 先制技を 覚えない すばやい 種族（見こみの 技にも 先制技が ない）
    const noPrio = (id: string) => !movesAtLevel(SPECIES[id], 50).some((m) => (MOVES[m]?.prio ?? 0) > 0);
    const fastS = LIST.slice().sort((x, y) => y.base[5] - x.base[5]).find((x) => noPrio(x.id))!.id;
    const prio = moveWhere((m) => (m.prio ?? 0) > 0 && m.cat !== 'status' && !m.special && m.power > 0 && m.type === 'normal',
      (m) => (m.prio ?? 0) > 0 && m.cat !== 'status' && !m.special && m.power > 0);
    const strong = plain(MOVES[prio].type === 'normal' ? 'normal' : MOVES[prio].type);
    for (let s = 0; s < 10; s++) {
      const foe = mon(fastS, 50, [plain(SPECIES[fastS].types[0])]);
      const me = mon(slowS, 50, [strong, prio]);
      const b = trainer([foe], [me], 3, 300 + s);
      if (effectiveness(MOVES[prio].type, b.player.types) === 0) return;
      foe.hp = 3;
      me.hp = 1;
      expect(b.speedOf(b.enemy)).toBeLessThan(b.speedOf(b.player));
      expect(moveOf(b, chooseAction(b, 1))).toBe(prio);
    }
  });

  it('もう 状態異常の 相手には 状態異常の 技を つかわない', () => {
    const para = MOVE_LIST.find((m) => m.cat === 'status' && m.status === 'par' && m.type !== 'electric')
      ?? MOVE_LIST.find((m) => m.cat === 'status' && m.status === 'par');
    if (!para) return;
    const n = speciesOfType('normal');
    const foe = mon(n, 40, [harmless()]);
    const b = trainer([foe], [mon(n, 40, [para.id, plain('normal')])], 2, 9);
    expect(scoreMoveFor(b, 1, para, 2)).toBeGreaterThan(0);
    foe.status = 'brn';
    expect(scoreMoveFor(b, 1, para, 2)).toBeLessThanOrEqual(0);
    expect(moveOf(b, chooseAction(b, 1, { level: 3 }))).not.toBe(para.id);
  });

  it('プレイヤーが えらんだ 行動で 相手の 行動は かわらない（読まない）', () => {
    const n = speciesOfType('normal');
    const pool = [plain('normal'), plain('fighting'), plain('dark'), harmless()];
    for (const lv of [1, 2, 3] as const) {
      for (let s = 0; s < 8; s++) {
        const used: string[] = [];
        for (const slot of [0, 1]) {
          const b = trainer([mon(n, 50, [harmless(), MOVE_LIST.find((m) => m.cat === 'status' && m.boostSelf && !m.special)?.id ?? harmless()])],
            [mon(n, 50, pool)], lv, 400 + s);
          const evs = b.submit({ kind: 'move', slot });
          const u = evs.find((e) => e.t === 'use' && e.side === 1) as { move: string } | undefined;
          used.push(u?.move ?? '-');
        }
        expect(used[0]).toBe(used[1]);
      }
    }
  });

  it('不利な ときは 有利な 控えに 交代する', () => {
    const fire = speciesOfType('fire', 'water');
    const water = speciesOfType('water', 'grass');
    const grass = speciesOfType('grass', 'fire');
    const waterMv = plain('water', 'spec');
    const foe = mon(water, 50, [waterMv, plain('water', 'phys')]);
    const b = trainer([foe], [mon(fire, 50, [plain('fire', 'spec'), plain('normal')]), mon(grass, 50, [plain('grass', 'spec')])], 3, 11);
    // 相手の みずの技は もう 見えている
    (b as unknown as { shownMoves: Map<string, Set<string>> }).shownMoves.set(foe.uid, new Set([waterMv]));
    b.enemy.v.turnsOut = 2;
    const a = chooseAction(b, 1);
    expect(a.kind).toBe('switch');
  });

  it('HPが 少なく、回復すれば 耐えられる ときは 道具で 回復する', () => {
    const n = speciesOfType('normal');
    // 相手は 同じくらいの 強さ（こちらの 一撃では 倒せない）
    const weak = mon(n, 50, [plain('normal')]);
    const me = mon(n, 50, [plain('normal')]);
    const b = trainer([weak], [me], 3, 12, { enemyItems: ['drop_max'] });
    me.hp = Math.floor(b.enemy.stats.hp * 0.2);
    const a = chooseAction(b, 1, { bag: b.enemyBag });
    expect(a.kind).toBe('item');
    // 満タンに 近いときは つかわない
    me.hp = b.enemy.stats.hp;
    expect(chooseAction(b, 1, { bag: b.enemyBag }).kind).toBe('move');
  });

  it('はじめの うちに まきびしの 技を まく（相手の 控えが 多いとき）', () => {
    const rocks = MOVE_LIST.find((m) => m.special === 'stealth_rock');
    if (!rocks) return;
    const n = speciesOfType('normal');
    const party = () => [mon(n, 50, [harmless()]), mon(n, 50, [harmless()]), mon(n, 50, [harmless()])];
    const b = trainer(party(), [mon(n, 50, [rocks.id, plain('normal')])], 3, 13);
    expect(moveOf(b, chooseAction(b, 1))).toBe(rocks.id);
    // もう まいてあれば つかわない
    b.sides[0].hazards.rocks = true;
    expect(scoreMoveFor(b, 1, rocks, 3)).toBeLessThanOrEqual(0);
  });

  it('レベル 0（野生）は つかえる 技から ランダム', () => {
    const ghost = speciesOfType('ghost', 'normal');
    const n = speciesOfType('normal');
    const picks = new Set<string>();
    for (let s = 0; s < 30; s++) {
      const b = trainer([mon(ghost, 30, [harmless()])], [mon(n, 30, [plain('normal'), plain('dark')])], 0, 500 + s);
      picks.add(moveOf(b, chooseAction(b, 1)) ?? '');
    }
    expect(picks.size).toBe(2);
  });
});

describe('AI どうしの 自動対戦', () => {
  it('強い パーティが 勝ち、同じ 乱数なら 同じ 結果', () => {
    const n = speciesOfType('normal');
    const strong = () => [mon(n, 60, [plain('normal'), plain('fighting')]), mon(n, 60, [plain('normal')])];
    const weak = () => [mon(n, 20, [plain('normal')]), mon(n, 20, [plain('normal')])];
    const r1 = simulateBattle(strong(), weak(), { levelA: 2, levelB: 3, rng: seeded(3) });
    const r2 = simulateBattle(strong(), weak(), { levelA: 2, levelB: 3, rng: seeded(3) });
    expect(r1.winner).toBe(0);
    expect(r1.turns).toBe(r2.turns);
    expect(r1.left[0]).toBeGreaterThan(0);
    expect(r1.left[1]).toBe(0);
    const r3 = simulateBattle(weak(), strong(), { rng: seeded(4) });
    expect(r3.winner).toBe(1);
  });

  it('元の パーティは かわらない（コピーで 戦う）', () => {
    const n = speciesOfType('normal');
    const a = [mon(n, 30, [plain('normal')])];
    const bb = [mon(n, 30, [plain('normal')])];
    const hp = [a[0].hp, bb[0].hp];
    simulateBattle(a, bb, { rng: seeded(5) });
    expect([a[0].hp, bb[0].hp]).toEqual(hp);
  });
});
