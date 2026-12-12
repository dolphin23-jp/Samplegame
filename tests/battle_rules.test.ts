/**
 * バトルの ルール点検（現行世代に そろえた部分）と フィールド（にわ）。
 * 種族や技は データの中から 条件に合うものを 探して使う。
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import type { BattleEvent } from '../src/battle/engine/state';
import { MOVE_LIST, MOVES } from '../src/data/moves';
import type { MoveData } from '../src/data/schema';
import { SPECIES } from '../src/data/species';
import { effectiveness, type TypeId } from '../src/data/types';
import { addEvs, createMonster, type Monster } from '../src/game/monster';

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
  && !m.flags?.includes('quake') && (m.acc === 100 || m.acc === 0);
const plain = (t: TypeId, cat: 'phys' | 'spec') => moveWhere(
  (m) => m.type === t && m.cat === cat && m.power >= 60 && m.power <= 95 && simple(m) && !m.boosts && !m.status && !m.flinch && !m.crit,
  (m) => m.type === t && m.cat === cat && m.power >= 50 && simple(m),
);

function mon(species: string, level: number, moves: string[], extra: Partial<Monster> = {}): Monster {
  const m = createMonster(species, level, { moves, nature: 'hardy', rng: seeded(7), shinyChance: 0 });
  m.ability = 'none';
  return Object.assign(m, extra);
}
function texts(evs: BattleEvent[]): string[] {
  return evs.filter((e) => e.t === 'msg').map((e) => (e as { text: string }).text);
}
function wild(player: Monster[], enemy: Monster[], seed = 1, extra: Record<string, unknown> = {}): Battle {
  const b = new Battle({ player, enemy, kind: 'wild', playerName: 'テスト', rng: seeded(seed), ...extra });
  b.start();
  return b;
}
const evTotal = (m: Monster) => Object.values(m.evs).reduce((a, v) => a + (v ?? 0), 0);
/** private な しくみを テストから 呼ぶ */
type Internals = {
  rollCrit(c: unknown, t: unknown, mv: MoveData): boolean;
  order(): [number, number];
  endOfTurn(): void;
  confusionDamage(c: unknown): number;
  setWeather(w: string, by: unknown, fromMove: boolean): void;
};
const inner = (b: Battle) => b as unknown as Internals;

describe('つかまえても 経験値', () => {
  it('つかまえた相手の 経験値と努力値は、戦った仲間に入る（戦っていない仲間には入らない）', () => {
    const a = speciesOfType('normal');
    const mv = plain('normal', 'phys');
    const lead = mon(a, 20, [mv]);
    const bench = mon(a, 20, [mv]);
    const foe = mon(a, 20, [mv]);
    const b = wild([lead, bench], [foe], 3);
    const e0 = lead.exp;
    const ev0 = evTotal(lead);
    const b0 = bench.exp;
    const evs = b.submit({ kind: 'ball', item: 'rune_capsule' });
    expect(b.result).toBe('caught');
    expect(lead.exp).toBeGreaterThan(e0);
    expect(evTotal(lead)).toBeGreaterThan(ev0);
    expect(bench.exp).toBe(b0);
    expect(evs.some((e) => e.t === 'exp' && e.index === 0)).toBe(true);
    // 捕獲の 演出（ball）の あとに 経験値が 入る
    const ballAt = evs.findIndex((e) => e.t === 'ball');
    const expAt = evs.findIndex((e) => e.t === 'exp');
    expect(ballAt).toBeGreaterThanOrEqual(0);
    expect(expAt).toBeGreaterThan(ballAt);
  });

  it('がくしゅうのわ が オンなら、戦っていない 仲間にも 半分', () => {
    const a = speciesOfType('normal');
    const mv = plain('normal', 'phys');
    const lead = mon(a, 20, [mv]);
    const bench = mon(a, 20, [mv]);
    const b = wild([lead, bench], [mon(a, 20, [mv])], 3, { expShare: true });
    const e0 = lead.exp;
    const b0 = bench.exp;
    b.submit({ kind: 'ball', item: 'rune_capsule' });
    const gotLead = lead.exp - e0;
    const gotBench = bench.exp - b0;
    expect(gotBench).toBeGreaterThan(0);
    expect(Math.abs(gotBench - gotLead / 2)).toBeLessThanOrEqual(1);
  });
});

describe('ルール点検（現行世代）', () => {
  it('タイプ相性: はがねは ゴースト・あくを 半減しない。フェアリーの 相性', () => {
    expect(effectiveness('ghost', ['steel'])).toBe(1);
    expect(effectiveness('dark', ['steel'])).toBe(1);
    expect(effectiveness('dragon', ['fairy'])).toBe(0);
    expect(effectiveness('fairy', ['dragon'])).toBe(2);
    expect(effectiveness('fairy', ['fire'])).toBe(0.5);
    expect(effectiveness('fairy', ['steel'])).toBe(0.5);
    expect(effectiveness('steel', ['fairy'])).toBe(2);
    expect(effectiveness('poison', ['fairy'])).toBe(2);
    expect(effectiveness('fighting', ['fairy'])).toBe(0.5);
    expect(effectiveness('bug', ['fairy'])).toBe(0.5);
    expect(effectiveness('dark', ['fairy'])).toBe(0.5);
  });

  it('急所: ランク 0 は 1/24、+1 は 1/8、+2 は 1/2、+3 は かならず', () => {
    const a = speciesOfType('normal');
    const mv = MOVES[plain('normal', 'phys')];
    let r = 0;
    const b = new Battle({ player: [mon(a, 50, [mv.id])], enemy: [mon(a, 50, [mv.id])], kind: 'wild', playerName: 'テスト', rng: () => r });
    b.start();
    const roll = (x: number) => { r = x; return inner(b).rollCrit(b.player, b.enemy, mv); };
    expect(roll(1 / 24 - 0.001)).toBe(true);
    expect(roll(1 / 24 + 0.001)).toBe(false);
    b.player.ability = 'super_luck';
    expect(roll(1 / 8 - 0.001)).toBe(true);
    expect(roll(1 / 8 + 0.001)).toBe(false);
    b.player.v.focusEnergy = true;
    expect(roll(0.999)).toBe(true);
    b.player.ability = 'none';
    expect(roll(0.49)).toBe(true);
    expect(roll(0.51)).toBe(false);
  });

  it('急所は 1.5 倍で、こちらの 下がった攻撃・相手の 上がった防御を 無視する', () => {
    const a = speciesOfType('normal');
    const id = plain('normal', 'phys');
    const b = wild([mon(a, 50, [id])], [mon(a, 50, [id])], 5);
    const mv = MOVES[id];
    const n = b.calcDamage(b.player, b.enemy, mv, 'normal', false, 1).damage;
    const c = b.calcDamage(b.player, b.enemy, mv, 'normal', true, 1).damage;
    expect(c / n).toBeGreaterThan(1.4);
    expect(c / n).toBeLessThan(1.6);
    b.player.boosts.atk = -2;
    b.enemy.boosts.def = 2;
    expect(b.calcDamage(b.player, b.enemy, mv, 'normal', true, 1).damage).toBe(c);
    expect(b.calcDamage(b.player, b.enemy, mv, 'normal', false, 1).damage).toBeLessThan(n / 2);
  });

  it('すばやさが 同じなら どちらが 先かは ランダム', () => {
    const a = speciesOfType('normal');
    const id = plain('normal', 'phys');
    const b = wild([mon(a, 50, [id])], [mon(a, 50, [id])], 21);
    const seen = new Set<number>();
    for (let i = 0; i < 40; i++) seen.add(inner(b).order()[0]);
    expect(seen.size).toBe(2);
  });

  it('まひは すばやさ 半分。やけど 1/16・どく 1/8・もうどくは 1/16 ずつ増えて 15/16 で とまる', () => {
    const a = speciesOfType('normal');
    const id = plain('normal', 'phys');
    const b = wild([mon(a, 60, [id])], [mon(a, 60, [id])], 9);
    const sp = b.speedOf(b.player);
    b.player.mon.status = 'par';
    expect(b.speedOf(b.player)).toBe(Math.floor(sp / 2));
    b.player.mon.status = null;
    const max = b.player.stats.hp;
    const chip = (st: 'brn' | 'psn' | 'tox', toxic = 0): number => {
      b.player.mon.hp = max;
      b.player.mon.status = st;
      b.player.v.toxic = toxic;
      b.enemy.mon.status = null;
      inner(b).endOfTurn();
      return max - b.player.mon.hp;
    };
    expect(chip('brn')).toBe(Math.floor(max / 16));
    expect(chip('psn')).toBe(Math.floor(max / 8));
    expect(chip('tox', 3)).toBe(Math.floor((max * 3) / 16));
    expect(chip('tox', 20)).toBe(Math.floor((max * 15) / 16));
  });

  it('こんらんの 自分への こうげきは 威力 40 で 乱数の 幅がある', () => {
    const a = speciesOfType('normal');
    const id = plain('normal', 'phys');
    const b = wild([mon(a, 50, [id])], [mon(a, 50, [id])], 4);
    const c = b.player;
    const base = Math.floor(Math.floor((Math.floor((2 * 50) / 5 + 2) * 40 * c.stats.atk) / c.stats.def) / 50) + 2;
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const d = inner(b).confusionDamage(c);
      expect(d).toBeGreaterThanOrEqual(Math.floor(base * 0.85));
      expect(d).toBeLessThanOrEqual(base);
      seen.add(d);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('ゆき: こおりタイプの ぼうぎょ 1.5 倍。すなあらし: いわタイプの とくぼう 1.5 倍', () => {
    const ice = speciesOfType('ice');
    const rock = speciesOfType('rock');
    const n = speciesOfType('normal');
    const phys = plain('normal', 'phys');
    const spec = plain('normal', 'spec');
    const plainB = wild([mon(n, 50, [phys, spec])], [mon(ice, 50, [phys])], 2);
    const snowB = wild([mon(n, 50, [phys, spec])], [mon(ice, 50, [phys])], 2, { weather: 'snow' });
    const d0 = plainB.calcDamage(plainB.player, plainB.enemy, MOVES[phys], 'normal', false, 1).damage;
    const d1 = snowB.calcDamage(snowB.player, snowB.enemy, MOVES[phys], 'normal', false, 1).damage;
    expect(d1 / d0).toBeLessThan(0.75);
    const r0 = wild([mon(n, 50, [spec])], [mon(rock, 50, [phys])], 2);
    const r1 = wild([mon(n, 50, [spec])], [mon(rock, 50, [phys])], 2, { weather: 'sand' });
    const s0 = r0.calcDamage(r0.player, r0.enemy, MOVES[spec], 'normal', false, 1).damage;
    const s1 = r1.calcDamage(r1.player, r1.enemy, MOVES[spec], 'normal', false, 1).damage;
    expect(s1 / s0).toBeLessThan(0.75);
  });

  it('ゆきは まいターンの ダメージが ない。すなあらしは 1/16', () => {
    const n = speciesOfType('normal');
    const id = plain('normal', 'phys');
    const snow = wild([mon(n, 50, [id])], [mon(n, 50, [id])], 2, { weather: 'snow' });
    const hp = snow.player.mon.hp;
    inner(snow).endOfTurn();
    expect(snow.player.mon.hp).toBe(hp);
    const sand = wild([mon(n, 50, [id])], [mon(n, 50, [id])], 2, { weather: 'sand' });
    inner(sand).endOfTurn();
    expect(sand.player.mon.hp).toBe(hp - Math.floor(sand.player.stats.hp / 16));
  });

  it('技で ふらせた 天気は 5 ターンで おわる', () => {
    const n = speciesOfType('normal');
    const id = plain('normal', 'phys');
    const b = wild([mon(n, 50, [id])], [mon(n, 50, [id])], 2);
    inner(b).setWeather('rain', b.player, true);
    expect(b.field.weatherTurns).toBe(5);
    for (let i = 0; i < 4; i++) inner(b).endOfTurn();
    expect(b.field.weather).toBe('rain');
    inner(b).endOfTurn();
    expect(b.field.weather).toBeNull();
  });

  it('あめの 中では かみなりの 大技が かならず あたり、ひざしの 中では 命中 50', () => {
    const big = MOVE_LIST.find((m) => m.weatherAcc?.rain === 0);
    expect(big).toBeTruthy();
    const n = speciesOfType('normal');
    const rain = wild([mon(n, 50, [big!.id])], [mon(n, 50, [big!.id])], 2, { weather: 'rain' });
    expect(rain.accuracyOf(rain.player, rain.enemy, big!)).toBe(1);
    if (big!.weatherAcc?.sun !== undefined) {
      const sun = wild([mon(n, 50, [big!.id])], [mon(n, 50, [big!.id])], 2, { weather: 'sun' });
      expect(sun.accuracyOf(sun.player, sun.enemy, big!)).toBeCloseTo(0.5);
    }
  });

  it('わるあがきの 反動は 最大HPの 1/4', () => {
    const n = speciesOfType('normal');
    const id = plain('normal', 'phys');
    const me = mon(n, 50, [id]);
    me.moves[0].pp = 0;
    const b = wild([me], [mon(n, 50, [id])], 6);
    expect(b.mustStruggle()).toBe(true);
    const max = b.player.stats.hp;
    const evs = b.submit({ kind: 'move', slot: -1 });
    const useAt = evs.findIndex((e) => e.t === 'use' && e.side === 0);
    expect(useAt).toBeGreaterThanOrEqual(0);
    // わるあがきの 直前の HP と、そのあとの 最初の HP（反動）を くらべる
    const before = evs.slice(0, useAt).filter((e) => e.t === 'hp' && e.side === 0).pop() as { hp: number } | undefined;
    const after = evs.slice(useAt).find((e) => e.t === 'hp' && e.side === 0) as { hp: number } | undefined;
    expect((before?.hp ?? max) - (after?.hp ?? 0)).toBe(Math.round(max / 4));
  });

  it('連続技（2〜5 回）は 35/35/15/15 の 割合', () => {
    const multi = MOVE_LIST.find((m) => m.hits?.[0] === 2 && m.hits?.[1] === 5 && m.cat !== 'status' && (m.acc === 100 || m.acc === 0));
    if (!multi) return;
    const n = speciesOfType('normal');
    // 相手は HPが 多く、こちらを きずつけない 技だけ
    const big = LIST.slice().sort((x, y) => y.base[0] - x.base[0])[0].id;
    const harmless = moveWhere((m) => m.cat === 'status' && !!m.boosts && !m.boostSelf && !m.status && !m.confuse && !m.special);
    const counts = [0, 0, 0, 0, 0, 0];
    for (let s = 0; s < 400; s++) {
      const b = wild([mon(n, 5, [multi.id])], [mon(big, 100, [harmless])], 1000 + s);
      const t = texts(b.submit({ kind: 'move', slot: 0 })).find((x) => x.endsWith('かい あたった！'));
      const k = t ? Number(t.match(/(\d)かい/)?.[1]) : 1;
      counts[k]++;
    }
    const total = counts.reduce((a, v) => a + v, 0);
    const missed = counts[0] + counts[1];
    const p = (k: number) => counts[k] / (total - missed);
    expect(p(2)).toBeGreaterThan(0.25);
    expect(p(3)).toBeGreaterThan(0.25);
    expect(p(4)).toBeLessThan(0.25);
    expect(p(5)).toBeLessThan(0.25);
    expect(p(4) + p(5)).toBeGreaterThan(0.18);
  });

  it('でんきタイプの 変化技（まひ）は じめんタイプに きかない', () => {
    const para = MOVE_LIST.find((m) => m.type === 'electric' && m.cat === 'status' && m.status === 'par');
    if (!para) return;
    const n = speciesOfType('normal');
    const g = speciesOfType('ground', 'flying');
    const b = wild([mon(n, 50, [para.id])], [mon(g, 50, [plain('normal', 'phys')])], 8);
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.mon.status).toBeNull();
  });

  it('努力値は 1 つ 252、合計 510 まで', () => {
    const m = mon(speciesOfType('normal'), 30, [plain('normal', 'phys')]);
    for (let i = 0; i < 200; i++) addEvs(m, { atk: 3, spe: 3, hp: 3 });
    expect(m.evs.atk).toBeLessThanOrEqual(252);
    expect(m.evs.spe).toBeLessThanOrEqual(252);
    expect(evTotal(m)).toBe(510);
  });
});

describe('フィールド（にわ）', () => {
  const n = () => speciesOfType('normal');
  const elecMon = () => speciesOfType('electric', 'flying');
  const flyer = () => speciesOfType('flying');

  it('にわの技で 5 ターンの フィールドになり、おわると 知らせが出る', () => {
    const b = wild([mon(n(), 50, ['inazuma_niwa'])], [mon(n(), 50, [plain('normal', 'phys')])], 3);
    const evs = b.submit({ kind: 'move', slot: 0 });
    expect(evs.some((e) => e.t === 'terrain' && e.terrain === 'electric')).toBe(true);
    expect(b.terrain?.id).toBe('electric');
    expect(b.terrain?.turns).toBe(4);
    for (let i = 0; i < 3; i++) inner(b).endOfTurn();
    expect(b.terrain?.turns).toBe(1);
    inner(b).endOfTurn();
    expect(b.terrain).toBeNull();
  });

  it('にわよびの 特性は 場に出たとき フィールドを はる', () => {
    const b = new Battle({
      player: [mon(n(), 50, [plain('normal', 'phys')])],
      enemy: [mon(n(), 50, [plain('normal', 'phys')], { ability: 'grassy_surge' })],
      kind: 'wild', playerName: 'テスト', rng: seeded(4),
    });
    const evs = b.start();
    expect(evs.some((e) => e.t === 'terrain' && e.terrain === 'grassy')).toBe(true);
    expect(b.terrain).toEqual({ id: 'grassy', turns: 5 });
    expect(b.abilityKnown(b.enemy.mon)).toBe(true);
  });

  it('地面にいる 側の 同じタイプの技は 1.3 倍（ひこうタイプは のらない）', () => {
    const ev = plain('electric', 'spec');
    const b = wild([mon(elecMon(), 50, [ev])], [mon(n(), 50, [ev])], 2);
    const d0 = b.calcDamage(b.player, b.enemy, MOVES[ev], 'electric', false, 1).damage;
    b.field.terrain = { id: 'electric', turns: 5 };
    const d1 = b.calcDamage(b.player, b.enemy, MOVES[ev], 'electric', false, 1).damage;
    expect(d1 / d0).toBeGreaterThan(1.2);
    expect(d1 / d0).toBeLessThan(1.4);
    const f = wild([mon(flyer(), 50, [ev])], [mon(n(), 50, [ev])], 2);
    const f0 = f.calcDamage(f.player, f.enemy, MOVES[ev], 'electric', false, 1).damage;
    f.field.terrain = { id: 'electric', turns: 5 };
    expect(f.calcDamage(f.player, f.enemy, MOVES[ev], 'electric', false, 1).damage).toBe(f0);
  });

  it('わかばのにわ: ターンの おわりに 1/16 かいふく（地面にいる モンスターだけ）', () => {
    const id = plain('normal', 'phys');
    const b = wild([mon(n(), 50, [id])], [mon(flyer(), 50, [id])], 2);
    b.field.terrain = { id: 'grassy', turns: 5 };
    const max = b.player.stats.hp;
    b.player.mon.hp = Math.floor(max / 2);
    b.enemy.mon.hp = Math.floor(b.enemy.stats.hp / 2);
    const eh = b.enemy.mon.hp;
    inner(b).endOfTurn();
    expect(b.player.mon.hp).toBe(Math.floor(max / 2) + Math.floor(max / 16));
    expect(b.enemy.mon.hp).toBe(eh);
  });

  it('わかばのにわ: 地面を ゆらす技は 半分', () => {
    const quake = MOVE_LIST.find((m) => m.flags?.includes('quake'))!;
    const g = speciesOfType('ground', 'flying');
    const b = wild([mon(g, 50, [quake.id])], [mon(n(), 50, [quake.id])], 2);
    const d0 = b.calcDamage(b.player, b.enemy, quake, 'ground', false, 1).damage;
    b.field.terrain = { id: 'grassy', turns: 5 };
    const d1 = b.calcDamage(b.player, b.enemy, quake, 'ground', false, 1).damage;
    expect(d1 / d0).toBeGreaterThan(0.4);
    expect(d1 / d0).toBeLessThan(0.6);
  });

  it('いなずまのにわ: ねむり だけを ふせぐ。あさもやのにわ: 状態異常を すべて ふせぎ、ドラゴンの技を 半分に', () => {
    const id = plain('normal', 'phys');
    const b = wild([mon(n(), 50, [id])], [mon(flyer(), 50, [id])], 2);
    b.field.terrain = { id: 'electric', turns: 5 };
    expect(b.terrainBlocks(b.player, 'slp')).toBe(true);
    expect(b.terrainBlocks(b.player, 'par')).toBe(false);
    expect(b.terrainBlocks(b.enemy, 'slp')).toBe(false);
    b.field.terrain = { id: 'misty', turns: 5 };
    expect(b.terrainBlocks(b.player, 'brn')).toBe(true);
    expect(b.terrainBlocks(b.player, 'slp')).toBe(true);
    expect(b.terrainBlocks(b.enemy, 'brn')).toBe(false);
    const dragon = plain('dragon', 'spec');
    const d = wild([mon(n(), 50, [dragon])], [mon(n(), 50, [dragon])], 2);
    const d0 = d.calcDamage(d.player, d.enemy, MOVES[dragon], 'dragon', false, 1).damage;
    d.field.terrain = { id: 'misty', turns: 5 };
    const d1 = d.calcDamage(d.player, d.enemy, MOVES[dragon], 'dragon', false, 1).damage;
    expect(d1 / d0).toBeGreaterThan(0.4);
    expect(d1 / d0).toBeLessThan(0.6);
  });

  it('いなずまのにわでは ねむらせる技が きかない', () => {
    const sleep = MOVE_LIST.find((m) => m.cat === 'status' && m.status === 'slp' && m.acc === 100)
      ?? MOVE_LIST.find((m) => m.cat === 'status' && m.status === 'slp');
    if (!sleep) return;
    let caught = 0;
    for (let s = 0; s < 6; s++) {
      const b = wild([mon(n(), 50, [sleep.id])], [mon(n(), 50, [plain('normal', 'phys')])], 50 + s);
      b.field.terrain = { id: 'electric', turns: 5 };
      b.submit({ kind: 'move', slot: 0 });
      if (b.enemy.mon.status === 'slp') caught++;
    }
    expect(caught).toBe(0);
  });

  it('ゆめうつつのにわ: 地面にいる 相手への 先制技を ふせぐ', () => {
    const prio = moveWhere((m) => (m.prio ?? 0) > 0 && m.cat !== 'status' && !m.special && m.type !== 'ghost');
    const b = wild([mon(n(), 50, [prio])], [mon(n(), 50, [plain('normal', 'phys')])], 2);
    b.field.terrain = { id: 'psychic', turns: 5 };
    const hp = b.enemy.mon.hp;
    const evs = b.submit({ kind: 'move', slot: 0 });
    expect(texts(evs).join()).toContain('まもられている');
    expect(b.enemy.mon.hp).toBe(hp);
  });

  it('にわのこだま: フィールドで タイプが かわり 威力 2 倍', () => {
    const b = wild([mon(n(), 50, ['niwa_kodama'])], [mon(n(), 50, [plain('normal', 'phys')])], 2);
    const mv = MOVES.niwa_kodama;
    expect(b.moveType(b.player, mv)).toBe('normal');
    expect(b.basePower(b.player, b.enemy, mv)).toBe(50);
    b.field.terrain = { id: 'misty', turns: 5 };
    expect(b.moveType(b.player, mv)).toBe('fairy');
    expect(b.basePower(b.player, b.enemy, mv)).toBe(100);
    b.field.terrain = { id: 'electric', turns: 5 };
    expect(b.moveType(b.player, mv)).toBe('electric');
  });
});
