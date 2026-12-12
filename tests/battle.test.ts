/**
 * バトルエンジンの点検（ダメージ・順番・状態異常・捕獲・経験値・交代・入れかえ戦）。
 * 種族や技は、データの中から条件に合うものを探して使う（データを作り直してもテストが壊れにくいように）。
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import type { BattleEvent } from '../src/battle/engine/state';
import { MOVE_LIST, MOVES } from '../src/data/moves';
import type { MoveData } from '../src/data/schema';
import { SPECIES } from '../src/data/species';
import { effectiveness, type TypeId } from '../src/data/types';
import { createMonster, isFainted, maxHp, type Monster } from '../src/game/monster';

/** 決まった順に数を返す乱数（テストを毎回同じ結果にする） */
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
/** 命中 100（または必中）で、連続・反動・吸収・先制・天気・自分の能力変化のない攻撃技 */
const simple = (m: MoveData) => !m.special && !m.hits && !m.recoil && !m.drain && !m.prio && !m.weather && !m.boostSelf && !m.heal
  && (m.acc === 100 || m.acc === 0);
/** 追加効果もない技を優先し、なければ追加効果つき（ダメージの計算には影響しない）でもよい */
const plainOf = (t: TypeId, cat: 'phys' | 'spec', lo: number, hi: number) => moveWhere(
  (m) => m.type === t && m.cat === cat && m.power >= lo && m.power <= hi && simple(m) && !m.boosts && !m.status && !m.flinch && !m.crit && !m.confuse,
  (m) => m.type === t && m.cat === cat && m.power >= lo && m.power <= hi && simple(m),
  (m) => m.type === t && m.cat === cat && m.power >= 50 && simple(m),
);
const plainPhys = (t: TypeId) => plainOf(t, 'phys', 60, 90);
const plainSpec = (t: TypeId) => plainOf(t, 'spec', 60, 95);

function mon(species: string, level: number, moves: string[], extra: Partial<Monster> = {}): Monster {
  const m = createMonster(species, level, { moves, nature: 'hardy', rng: seeded(7), shinyChance: 0 });
  // 特性の影響を減らす（テストしやすい普通の特性に）
  m.ability = 'none';
  return Object.assign(m, extra);
}

function texts(evs: BattleEvent[]): string[] {
  return evs.filter((e) => e.t === 'msg').map((e) => (e as { text: string }).text);
}

describe('バトルエンジン', () => {
  it('タイプ相性でダメージが 2 倍・半分・0 になる', () => {
    const fire = speciesOfType('fire');
    const grass = speciesOfType('grass', 'fire');
    const water = speciesOfType('water', 'grass');
    const mv = plainSpec('fire');
    const b = new Battle({ player: [mon(fire, 50, [mv])], enemy: [mon(grass, 50, [mv])], kind: 'wild', playerName: 'テスト', rng: seeded(3) });
    b.start();
    const toGrass = b.calcDamage(b.player, b.enemy, MOVES[mv], 'fire', false, 1).damage;
    const b2 = new Battle({ player: [mon(fire, 50, [mv])], enemy: [mon(water, 50, [mv])], kind: 'wild', playerName: 'テスト', rng: seeded(3) });
    b2.start();
    const toWater = b2.calcDamage(b2.player, b2.enemy, MOVES[mv], 'fire', false, 1).damage;
    expect(toGrass).toBeGreaterThan(toWater * 2.5);
    const normal = speciesOfType('normal');
    const ghost = speciesOfType('ghost', 'normal');
    const tackle = plainPhys('normal');
    const b3 = new Battle({ player: [mon(normal, 50, [tackle])], enemy: [mon(ghost, 50, [tackle])], kind: 'wild', playerName: 'テスト', rng: seeded(3) });
    b3.start();
    expect(effectiveness('normal', b3.enemy.types)).toBe(0);
  });

  it('同じ条件なら ダメージは 85%〜100% の幅に収まる', () => {
    const a = speciesOfType('normal');
    const mv = plainPhys('normal');
    const dmg: number[] = [];
    const b = new Battle({ player: [mon(a, 50, [mv])], enemy: [mon(a, 50, [mv])], kind: 'wild', playerName: 'テスト', rng: seeded(1) });
    b.start();
    for (let r = 85; r <= 100; r++) dmg.push(b.calcDamage(b.player, b.enemy, MOVES[mv], 'normal', false, r / 100).damage);
    const lo = Math.min(...dmg);
    const hi = Math.max(...dmg);
    expect(lo).toBeGreaterThan(0);
    expect(lo / hi).toBeGreaterThanOrEqual(0.84);
  });

  it('先制技は すばやさに関係なく先に動く', () => {
    const fast = LIST.slice().sort((x, y) => y.base[5] - x.base[5])[0].id;
    const slow = LIST.slice().sort((x, y) => x.base[5] - y.base[5])[0].id;
    const prio = moveWhere((m) => (m.prio ?? 0) > 0 && m.cat !== 'status' && !m.special);
    const mv = plainPhys('normal');
    const b = new Battle({ player: [mon(slow, 30, [prio])], enemy: [mon(fast, 30, [mv])], kind: 'wild', playerName: 'テスト', rng: seeded(5) });
    b.start();
    const evs = b.submit({ kind: 'move', slot: 0 });
    const firstUse = evs.find((e) => e.t === 'use') as { side: number } | undefined;
    expect(firstUse?.side).toBe(0);
  });

  it('やけどは ぶつりわざの ダメージを半分にする', () => {
    const a = speciesOfType('normal');
    const mv = plainPhys('normal');
    const b = new Battle({ player: [mon(a, 50, [mv])], enemy: [mon(a, 50, [mv])], kind: 'wild', playerName: 'テスト', rng: seeded(9) });
    b.start();
    const n = b.calcDamage(b.player, b.enemy, MOVES[mv], 'normal', false, 1).damage;
    b.player.mon.status = 'brn';
    const br = b.calcDamage(b.player, b.enemy, MOVES[mv], 'normal', false, 1).damage;
    expect(br).toBeLessThanOrEqual(Math.ceil(n / 2) + 1);
    expect(br).toBeGreaterThanOrEqual(Math.floor(n / 2) - 1);
  });

  it('野生を たおすと 経験値が入り、ずっと勝負が終わる', () => {
    const a = speciesOfType('fire');
    const weak = speciesOfType('grass', 'fire');
    const mv = plainSpec('fire');
    const me = mon(a, 40, [mv]);
    const before = me.exp;
    const b = new Battle({ player: [me], enemy: [mon(weak, 5, [plainPhys('normal')])], kind: 'wild', playerName: 'テスト', rng: seeded(11) });
    b.start();
    const evs = b.submit({ kind: 'move', slot: 0 });
    expect(b.phase).toBe('end');
    expect(b.result).toBe('win');
    expect(me.exp).toBeGreaterThan(before);
    expect(evs.some((e) => e.t === 'exp')).toBe(true);
  });

  it('ルーンカプセルは かならず つかまえる。トレーナーの モンスターは つかまえられない', () => {
    const a = speciesOfType('normal');
    const mv = plainPhys('normal');
    const b = new Battle({ player: [mon(a, 20, [mv])], enemy: [mon(a, 20, [mv])], kind: 'wild', playerName: 'テスト', rng: seeded(13) });
    b.start();
    b.submit({ kind: 'ball', item: 'rune_capsule' });
    expect(b.result).toBe('caught');
    expect(b.caughtMon).not.toBeNull();
    const t = new Battle({ player: [mon(a, 20, [mv])], enemy: [mon(a, 20, [mv])], kind: 'trainer', trainerName: 'あいて', playerName: 'テスト', rng: seeded(13) });
    t.start();
    const evs = t.submit({ kind: 'ball', item: 'rune_capsule' });
    expect(t.result).toBeNull();
    expect(texts(evs).join()).toContain('つかまえられない');
  });

  it('味方が たおれて 控えがいれば 交代をえらぶ。いなければ 負け', () => {
    const a = speciesOfType('normal');
    const strong = LIST.slice().sort((x, y) => y.base.reduce((p, c) => p + c, 0) - x.base.reduce((p, c) => p + c, 0))[0].id;
    const mv = plainPhys('normal');
    const p1 = mon(a, 5, [mv]);
    const p2 = mon(a, 5, [mv]);
    const b = new Battle({ player: [p1, p2], enemy: [mon(strong, 80, [plainSpec('psychic')])], kind: 'trainer', trainerName: 'あいて', playerName: 'テスト', rng: seeded(17), aiLevel: 3 });
    b.start();
    b.submit({ kind: 'move', slot: 0 });
    expect(isFainted(p1)).toBe(true);
    expect(b.phase).toBe('switch');
    b.submitSwitch(1);
    expect(b.phase).toBe('action');
    b.submit({ kind: 'move', slot: 0 });
    expect(b.phase).toBe('end');
    expect(b.result).toBe('lose');
  });

  it('入れかえ戦: 相手が次を出す前に たずねる', () => {
    const a = speciesOfType('fire');
    const weak = speciesOfType('grass', 'fire');
    const mv = plainSpec('fire');
    const b = new Battle({
      player: [mon(a, 50, [mv]), mon(a, 50, [mv])],
      enemy: [mon(weak, 5, [plainPhys('normal')]), mon(weak, 5, [plainPhys('normal')])],
      kind: 'trainer', trainerName: 'あいて', playerName: 'テスト', rng: seeded(19), shift: true,
    });
    b.start();
    b.submit({ kind: 'move', slot: 0 });
    expect(b.phase).toBe('shift');
    b.submitShift(1);
    expect(b.player.index).toBe(1);
    expect(b.enemy.index).toBe(1);
    expect(b.phase).toBe('action');
  });

  it('PP が なくなると やけっぱちを使う', () => {
    const a = speciesOfType('normal');
    const mv = plainPhys('normal');
    const me = mon(a, 30, [mv]);
    me.moves[0].pp = 0;
    const b = new Battle({ player: [me], enemy: [mon(a, 30, [mv])], kind: 'wild', playerName: 'テスト', rng: seeded(23) });
    b.start();
    expect(b.mustStruggle()).toBe(true);
    const evs = b.submit({ kind: 'move', slot: -1 });
    expect(texts(evs).join()).toContain('やけっぱち');
  });

  it('にげる: 自分の方が速ければ かならず にげられる', () => {
    const fast = LIST.slice().sort((x, y) => y.base[5] - x.base[5])[0].id;
    const slow = LIST.slice().sort((x, y) => x.base[5] - y.base[5])[0].id;
    const mv = plainPhys('normal');
    const b = new Battle({ player: [mon(fast, 50, [mv])], enemy: [mon(slow, 5, [mv])], kind: 'wild', playerName: 'テスト', rng: seeded(29) });
    b.start();
    b.submit({ kind: 'run' });
    expect(b.result).toBe('run');
  });

  it('くりだしたときの見た目（HP・レベル）がイベントに入る', () => {
    const a = speciesOfType('normal');
    const mv = plainPhys('normal');
    const me = mon(a, 12, [mv]);
    me.hp = 7;
    const b = new Battle({ player: [me], enemy: [mon(a, 9, [mv])], kind: 'wild', playerName: 'テスト', rng: seeded(31) });
    const evs = b.start();
    const send = evs.find((e) => e.t === 'send' && e.side === 0) as Extract<BattleEvent, { t: 'send' }>;
    expect(send.snap.hp).toBe(7);
    expect(send.snap.level).toBe(12);
    expect(send.snap.maxHp).toBe(maxHp(me));
  });

  it('100 ターン たたかっても 例外が出ない（AI どうしの総当たり）', () => {
    const rng = seeded(37);
    for (let round = 0; round < 25; round++) {
      const pick = () => LIST[Math.floor(rng() * LIST.length)].id;
      const team = () => [mon(pick(), 20 + Math.floor(rng() * 40), []), mon(pick(), 20 + Math.floor(rng() * 40), [])];
      const b = new Battle({ player: team(), enemy: team(), kind: 'trainer', trainerName: 'あいて', playerName: 'テスト', rng: seeded(round + 100), aiLevel: 2 });
      b.start();
      for (let turn = 0; turn < 100 && b.phase !== 'end'; turn++) {
        if (b.phase === 'switch' || b.phase === 'pivot') {
          const i = b.player.mon && b.sides[0].party.findIndex((m, k) => !isFainted(m) && k !== b.player.index);
          b.submitSwitch(i >= 0 ? i : 0);
          continue;
        }
        if (b.phase === 'shift') { b.submitShift(null); continue; }
        const usable = b.usableMoves();
        const slot = usable.findIndex((u) => u);
        b.submit({ kind: 'move', slot: slot >= 0 ? slot : -1 });
      }
    }
  });
});
