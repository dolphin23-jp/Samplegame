/**
 * ダブルバトル（2 対 2）の 点検: 技の 対象・まとめて あたる 技の 0.75 倍・ねらいの 付けかえ・まもる・すごみ・
 * たおれた あとの 交代と 1 体だけの 終盤・経験値・AI（味方を まきこまない）・乱数の 再現・自動対戦。
 */
import { describe, expect, it, vi } from 'vitest';
import { chooseDoubleActions } from '../src/battle/engine/aiDouble';
import { Battle, type BattleOpts } from '../src/battle/engine/battle';
import { simulateBattle } from '../src/battle/engine/sim';
import type { Action, BattleEvent } from '../src/battle/engine/state';
import { canLearnTm, learnsetOf, movesAtLevel } from '../src/data/learnsets';
import { MOVE_LIST, MOVES, targetOf } from '../src/data/moves';
import type { MoveData, MoveTarget } from '../src/data/schema';
import { SPECIES } from '../src/data/species';
import type { TypeId } from '../src/data/types';
import { createMonster, type Monster } from '../src/game/monster';
import { buildTrainerParty, canDouble } from '../src/battle/launch';
import type { Game } from '../src/engine/scene';
import { newSave } from '../src/save/save';
import { NPC_SPRITES, TRAINER_SPRITES } from '../src/world/assets';
import { ALL_MAPS } from '../src/world/maps';
import { ALL_TRAINERS, TRAINERS } from '../src/world/trainers';

function seeded(seed = 1): () => number {
  let h = seed >>> 0;
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 4294967296;
  };
}

const LIST = Object.values(SPECIES);
function speciesOfType(t: TypeId): string {
  const s = LIST.find((x) => x.types.length === 1 && x.types[0] === t) ?? LIST.find((x) => x.types.includes(t));
  if (!s) throw new Error(`no species of type ${t}`);
  return s.id;
}
const simple = (m: MoveData) => !m.special && !m.hits && !m.recoil && !m.drain && !m.prio && !m.weather && !m.boostSelf && !m.heal
  && !m.boosts && !m.status && !m.flinch && !m.crit && m.acc === 100 && targetOf(m) === 'foe';
const plain = (t: TypeId, cat: 'phys' | 'spec' = 'phys') => {
  const m = MOVE_LIST.find((x) => x.type === t && x.cat === cat && x.power >= 60 && x.power <= 95 && simple(x))
    ?? MOVE_LIST.find((x) => x.type === t && x.power >= 40 && simple(x));
  if (!m) throw new Error(`no move ${t}`);
  return m.id;
};

const N = speciesOfType('normal');
const IDLE = 'neraisumashi'; // 自分に はたらくだけの 変化技
const SPREAD = 'hibikiwataru_koe'; // 相手 全員
const QUAKE = 'ooyure'; // 味方も まきこむ

function mon(species: string, level: number, moves: string[], extra: Partial<Monster> = {}): Monster {
  const m = createMonster(species, level, { moves, nature: 'hardy', rng: seeded(7), shinyChance: 0 });
  m.ability = 'none';
  return Object.assign(m, extra);
}
function dbl(player: Monster[], enemy: Monster[], rng: () => number = () => 0.5, extra: Partial<BattleOpts> = {}): Battle {
  const b = new Battle({ player, enemy, kind: 'trainer', playerName: 'テスト', trainerName: 'ふたごの ミオと リオ', format: 'double', rng, aiLevel: 1, ...extra });
  b.start();
  return b;
}
const texts = (evs: BattleEvent[]) => evs.filter((e) => e.t === 'msg').map((e) => (e as { text: string }).text);
const move = (slot: number, side?: 0 | 1, at?: number): Action => (side === undefined ? { kind: 'move', slot } : { kind: 'move', slot, aim: { side, slot: at! } });
const lost = (m: Monster, before: number) => before - m.hp;

describe('技の 対象（ダブル）', () => {
  it('すべての技が 対象の 種類を もち、代表的な 技は ねらいどおり', () => {
    const ok: MoveTarget[] = ['foe', 'any', 'ally', 'self', 'allySide', 'foeSide', 'foes', 'all', 'field', 'randomFoe'];
    for (const m of MOVE_LIST) expect(ok, m.id).toContain(targetOf(m));
    const want: Record<string, MoveTarget> = {
      wata_atari: 'foe', hibikiwataru_koe: 'foes', oonami_zabun: 'all', ooyure: 'all', uzumaki_hadou: 'any', ouen_yell: 'ally',
      gacchiri_guard: 'self', isami_mai: 'self', kagami_tobari: 'allySide', soyokaze_march: 'allySide', ukiishi_wana: 'foeSide',
      amagumo_inori: 'field', wakaba_niwa: 'field', sakasama_heya: 'field', otenba_rush: 'randomFoe', struggle: 'randomFoe',
      kawaii_nakimane: 'foes', akkanbee: 'foe', matomete_guard: 'allySide',
    };
    for (const [id, t] of Object.entries(want)) expect(targetOf(MOVES[id]), id).toBe(t);
    // 天気・フィールドは 場、自分を 強化する技は 自分
    for (const m of MOVE_LIST) {
      if (m.weather || m.terrain) expect(targetOf(m), m.id).toBe('field');
      if (m.cat === 'status' && m.boosts && m.boostSelf) expect(targetOf(m), m.id).toBe('self');
      if (m.cat !== 'status') expect(['foe', 'any', 'foes', 'all', 'randomFoe'], m.id).toContain(targetOf(m));
    }
  });

  it('シングルでは いままでどおり（場の技・自分の技は 相手を ねらわない。イベントに slot が つかない）', () => {
    const b = new Battle({ player: [mon(N, 30, [SPREAD])], enemy: [mon(N, 30, [IDLE])], kind: 'wild', playerName: 'テスト', rng: () => 0.5 });
    b.start();
    expect(b.isDouble).toBe(false);
    for (const id of ['kagami_tobari', 'ukiishi_wana', 'soyokaze_march', 'sakasama_heya', 'gacchiri_guard', 'ouen_yell']) expect(b.targetsFoe(MOVES[id]), id).toBe(false);
    for (const id of [SPREAD, QUAKE, 'uzumaki_hadou', 'otenba_rush', 'kawaii_nakimane']) expect(b.targetsFoe(MOVES[id]), id).toBe(true);
    const ev = b.submit({ kind: 'move', slot: 0 });
    const use = ev.find((e) => e.t === 'use' && e.side === 0)!;
    expect(Object.keys(use)).toEqual(['t', 'side', 'move']);
    for (const e of ev) if ('side' in e) expect('slot' in e, e.t).toBe(false);
  });

  it('ダブル向けの 技は 野生・トレーナーの 技えらびに 入らず、にあう 種族だけが 覚える', () => {
    const extra = MOVE_LIST.filter((m) => m.doubles);
    expect(extra.map((m) => m.id).sort()).toEqual(['kocchi_kocchi', 'matomete_guard', 'ouen_yell']);
    for (const s of LIST) for (const lv of [30, 60, 100]) for (const id of movesAtLevel(s, lv)) expect(MOVES[id].doubles, `${s.id} ${id}`).toBeFalsy();
    for (const m of extra) {
      const who = LIST.filter((s) => learnsetOf(s).some(([, id]) => id === m.id));
      expect(who.length, m.id).toBeGreaterThanOrEqual(3);
      expect(who.length, m.id).toBeLessThanOrEqual(6);
    }
  });
});

describe('ダブルバトルの 進行', () => {
  it('2 体ずつ くりだし、2 体目の イベントには slot 1 が つく', () => {
    const b = dbl([mon(N, 20, [IDLE]), mon(N, 20, [IDLE]), mon(N, 20, [IDLE])], [mon(N, 20, [IDLE]), mon(N, 20, [IDLE])]);
    expect(b.isDouble).toBe(true);
    expect(b.sides[0].slots.map((c) => c?.index)).toEqual([0, 1]);
    expect(b.sides[1].slots.map((c) => c?.index)).toEqual([0, 1]);
    expect(b.sides[0].active).toBe(b.sides[0].slots[0]);
    expect(b.benchOf(0)).toEqual([2]);
    expect(b.canSwitchTo(1)).toBe(false);
    expect(b.canSwitchTo(2)).toBe(true);
  });

  it('まとめて あたる技は 2 体に あたると 0.75 倍（1 体だけなら そのまま）', () => {
    const P = () => [mon(N, 50, [SPREAD]), mon(N, 50, [IDLE])];
    const b2 = dbl(P(), [mon(N, 50, [IDLE]), mon(N, 50, [IDLE])]);
    const hp = b2.sides[1].party.map((m) => m.hp);
    const ev = b2.submit([move(0), move(0)]);
    const two = b2.sides[1].party.map((m, i) => lost(m, hp[i]));
    const use = ev.find((e) => e.t === 'use' && e.side === 0 && e.move === SPREAD) as Extract<BattleEvent, { t: 'use' }>;
    expect(use.targets).toEqual([{ side: 1, slot: 0 }, { side: 1, slot: 1 }]);
    expect(ev.filter((e) => e.t === 'hit').map((e) => (e as { slot?: number }).slot ?? 0).sort()).toEqual([0, 1]);

    const b1 = dbl(P(), [mon(N, 50, [IDLE])]);
    expect(b1.sides[1].slots[1]).toBeNull();
    const hp1 = b1.sides[1].party[0].hp;
    b1.submit([move(0), move(0)]);
    const one = lost(b1.sides[1].party[0], hp1);
    expect(two[0]).toBe(two[1]);
    expect(two[0]).toBeLessThan(one);
    expect(Math.abs(two[0] - one * 0.75)).toBeLessThanOrEqual(2);
  });

  it('命中・相性は 相手ごと。味方も まきこむ技は 味方にも あたり、きかない 相手には きかない', () => {
    const fly = speciesOfType('flying');
    const b = dbl([mon(N, 50, [QUAKE]), mon(N, 50, [IDLE])], [mon(fly, 50, [IDLE]), mon(N, 50, [IDLE])]);
    const ally = b.sides[0].party[1];
    const hp = [b.sides[1].party[0].hp, b.sides[1].party[1].hp, ally.hp];
    const ev = b.submit([move(0), move(0)]);
    expect(texts(ev).some((t) => t.includes('には きかない'))).toBe(true);
    expect(lost(b.sides[1].party[0], hp[0])).toBe(0);
    expect(lost(b.sides[1].party[1], hp[1])).toBeGreaterThan(0);
    expect(lost(ally, hp[2])).toBeGreaterThan(0);
    // あたった 相手ごとに hit が でる（きかない 相手には でない）
    const hits = ev.filter((e) => e.t === 'hit') as Extract<BattleEvent, { t: 'hit' }>[];
    expect(hits.map((h) => `${h.side}:${h.slot ?? 0}`).sort()).toEqual(['0:1', '1:1']);
  });

  it('命中は 相手ごとに しらべる（よけやすい 相手だけ はずれる）', () => {
    const b = dbl([mon(N, 50, [SPREAD]), mon(N, 50, [IDLE])], [mon(N, 50, [IDLE]), mon(N, 50, [IDLE])]);
    b.sides[1].slots[0]!.boosts.eva = 6; // 命中 100 → 33。乱数 0.5 では はずれる
    const hp = b.sides[1].party.map((m) => m.hp);
    const ev = b.submit([move(0), move(0)]);
    expect(texts(ev)).toContain(`しかし ${b.nameOf(b.sides[1].slots[0]!)}には あたらなかった！`);
    expect(lost(b.sides[1].party[0], hp[0])).toBe(0);
    expect(lost(b.sides[1].party[1], hp[1])).toBeGreaterThan(0);
  });

  it('ねらった 相手が 先に たおれたら もう 1 体に ねらいを かえる', () => {
    const strong = plain('normal');
    const b = dbl([mon(N, 50, [strong]), mon(N, 50, [strong])], [mon(N, 50, [IDLE]), mon(N, 50, [IDLE], { hp: 1 })]);
    b.sides[0].slots[1]!.stats.spe = 999;
    b.sides[0].slots[0]!.stats.spe = 1;
    const hp0 = b.sides[1].party[0].hp;
    const ev = b.submit([move(0, 1, 1), move(0, 1, 1)]);
    expect(b.sides[1].party[1].hp).toBe(0);
    expect(b.sides[1].party[0].hp).toBeLessThan(hp0);
    expect(texts(ev)).not.toContain('しかし あいてが いない！');
    const uses = ev.filter((e) => e.t === 'use' && e.side === 0) as Extract<BattleEvent, { t: 'use' }>[];
    expect(uses.map((u) => u.targets)).toEqual([[{ side: 1, slot: 1 }], [{ side: 1, slot: 0 }]]);
  });

  it('まもるは その 1 体だけを まもる', () => {
    const atk = plain('normal');
    const b = dbl([mon(N, 50, [atk]), mon(N, 50, [atk])], [mon(N, 50, ['gacchiri_guard']), mon(N, 50, [IDLE])]);
    const hp = b.sides[1].party.map((m) => m.hp);
    const ev = b.submit([move(0, 1, 0), move(0, 1, 1)]);
    expect(texts(ev).some((t) => t.includes('まもりを かためている'))).toBe(true);
    expect(lost(b.sides[1].party[0], hp[0])).toBe(0);
    expect(lost(b.sides[1].party[1], hp[1])).toBeGreaterThan(0);
  });

  it('まもった 相手が いると まとめて あたる技は 1 体ぶん（0.75 倍に ならない）', () => {
    const P = () => [mon(N, 50, [SPREAD]), mon(N, 50, [IDLE])];
    const b = dbl(P(), [mon(N, 50, ['gacchiri_guard']), mon(N, 50, [IDLE])]);
    const hp = b.sides[1].party[1].hp;
    b.submit([move(0), move(0)]);
    const b1 = dbl(P(), [mon(N, 50, [IDLE])]);
    const hp1 = b1.sides[1].party[0].hp;
    b1.submit([move(0), move(0)]);
    expect(lost(b.sides[1].party[1], hp)).toBe(lost(b1.sides[1].party[0], hp1));
  });

  it('すごみは 場の 相手 2 体に はたらく（きかない 特性は べつ）', () => {
    const me = mon(N, 30, [IDLE]);
    me.ability = 'intimidate';
    const b = new Battle({
      player: [me, mon(N, 30, [IDLE])], enemy: [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])], kind: 'trainer', playerName: 'テスト',
      trainerName: 'ふたご', format: 'double', rng: () => 0.5,
    });
    const ev = b.start();
    expect(b.sides[1].slots.map((c) => c!.boosts.atk)).toEqual([-1, -1]);
    const boosts = ev.filter((e) => e.t === 'boost' && e.side === 1) as Extract<BattleEvent, { t: 'boost' }>[];
    expect(boosts.map((x) => x.slot ?? 0).sort()).toEqual([0, 1]);

    const me2 = mon(N, 30, [IDLE]);
    me2.ability = 'intimidate';
    const foe = mon(N, 30, [IDLE]);
    const b2 = new Battle({
      player: [me2], enemy: [mon(N, 30, [IDLE]), foe], kind: 'trainer', playerName: 'テスト', trainerName: 'ふたご', format: 'double', rng: () => 0.5,
    });
    foe.ability = 'inner_focus';
    const ev2 = b2.start();
    expect(b2.sides[1].slots.map((c) => c!.boosts.atk)).toEqual([-1, 0]);
    expect(texts(ev2).some((t) => t.includes('には きかなかった'))).toBe(true);
  });

  it('たおれた 相手の 場所は ターンの 終わりに 控えで うまる', () => {
    const atk = plain('normal');
    const b = dbl([mon(N, 50, [atk]), mon(N, 50, [IDLE])], [mon(N, 50, [IDLE], { hp: 1 }), mon(N, 50, [IDLE]), mon(N, 50, [IDLE])]);
    const ev = b.submit([move(0, 1, 0), move(0)]);
    expect(b.phase).toBe('action');
    expect(b.sides[1].slots.map((c) => c?.index)).toEqual([2, 1]);
    const send = ev.filter((e) => e.t === 'send' && e.side === 1) as Extract<BattleEvent, { t: 'send' }>[];
    expect(send.map((s) => [s.index, s.slot ?? 0])).toEqual([[2, 0]]);
    const faint = ev.findIndex((e) => e.t === 'faint' && e.side === 1);
    expect(faint).toBeGreaterThanOrEqual(0);
    expect(ev.indexOf(send[0])).toBeGreaterThan(faint);
  });

  it('味方が たおれたら その 場所に 出す モンスターを えらぶ（phase switch・switchSlot）', () => {
    const b = dbl([mon(N, 50, [IDLE]), mon(N, 50, [IDLE], { hp: 1 }), mon(N, 50, [IDLE])], [mon(N, 50, [SPREAD]), mon(N, 50, [SPREAD])]);
    b.submit([move(0), move(0)]);
    expect(b.sides[0].party[1].hp).toBe(0);
    expect(b.phase).toBe('switch');
    expect(b.switchSlot).toBe(1);
    expect(b.canSwitchTo(0)).toBe(false);
    expect(b.canSwitchTo(1)).toBe(false);
    expect(b.canSwitchTo(2)).toBe(true);
    const ev = b.submitSwitch(2);
    expect(ev.some((e) => e.t === 'send' && e.side === 0 && e.slot === 1 && e.index === 2)).toBe(true);
    expect(b.sides[0].slots.map((c) => c?.index)).toEqual([0, 2]);
    expect(b.phase).toBe('action');
  });

  it('控えが いなければ 1 体で たたかう（あいた 場所は null。まとめて あたる技も 1 体ぶん）', () => {
    const P = () => [mon(N, 50, [SPREAD, plain('normal')]), mon(N, 50, [plain('normal')])];
    const b = dbl(P(), [mon(N, 50, [IDLE]), mon(N, 50, [IDLE], { hp: 1 })]);
    b.submit([move(1, 1, 0), move(0, 1, 1)]);
    expect(b.sides[1].slots[1]).toBeNull();
    expect(b.fielded(1).length).toBe(1);
    expect(b.phase).toBe('action');
    const c = b.sides[0].slots[0]!;
    expect(b.targetOptions(c, MOVES[plain('normal')]).pick).toBe(false);
    const foe = b.sides[1].party[0];
    const hp = foe.hp;
    const ev = b.submit([move(0), move(0, 1, 1)]);
    const once = ev.filter((e) => e.t === 'use' && e.side === 0 && e.move === SPREAD) as Extract<BattleEvent, { t: 'use' }>[];
    expect(once[0].targets).toEqual([{ side: 1, slot: 0 }]);
    // まとめて あたる技の ぶん（0.75 倍しない）を 1 体だけの 戦いと くらべる
    const b1 = dbl(P(), [mon(N, 50, [IDLE])]);
    const f1 = b1.sides[1].party[0];
    const h1 = f1.hp;
    b1.submit([move(0), { kind: 'move', slot: 0, aim: { side: 1, slot: 1 } }]);
    const spreadOnly = lost(f1, h1);
    expect(lost(foe, hp)).toBeGreaterThanOrEqual(spreadOnly);
  });

  it('使える モンスターが 1 体だけなら 場も 1 つ', () => {
    const b = dbl([mon(N, 20, [IDLE]), mon(N, 20, [IDLE], { hp: 0 })], [mon(N, 20, [IDLE]), mon(N, 20, [IDLE])]);
    expect(b.sides[0].slots[1]).toBeNull();
    expect(b.fielded(0).length).toBe(1);
    b.submit([move(0)]);
    expect(b.phase).toBe('action');
  });

  it('経験値: 場で いっしょに たたかった 2 体は まるごと、控えは がくしゅうのわ が あれば 半分', () => {
    const atk = plain('normal');
    const run = (share: boolean) => {
      const p = [mon(N, 20, [atk]), mon(N, 20, [IDLE]), mon(N, 20, [IDLE])];
      const before = p.map((m) => m.exp);
      const b = dbl(p, [mon(N, 20, [IDLE], { hp: 1 }), mon(N, 20, [IDLE])], () => 0.5, { expShare: share });
      b.submit([move(0, 1, 0), move(0)]);
      return p.map((m, i) => m.exp - before[i]);
    };
    const [a, b2, bench] = run(false);
    expect(a).toBeGreaterThan(0);
    expect(b2).toBe(a);
    expect(bench).toBe(0);
    const [a2, , bench2] = run(true);
    expect(Math.abs(bench2 - a2 / 2)).toBeLessThanOrEqual(1);
  });
});

describe('ダブル向けの 技', () => {
  it('おうえんエール: 味方の 技の 威力が 1.5 倍', () => {
    const atk = plain('normal');
    const run = (cheer: boolean) => {
      const b = dbl([mon(N, 50, [cheer ? 'ouen_yell' : IDLE]), mon(N, 50, [atk])], [mon(N, 50, [IDLE]), mon(N, 50, [IDLE])]);
      const foe = b.sides[1].party[0];
      const hp = foe.hp;
      const ev = b.submit([{ kind: 'move', slot: 0, aim: { side: 0, slot: 1 } }, move(0, 1, 0)]);
      return { dmg: lost(foe, hp), ev };
    };
    const plainHit = run(false).dmg;
    const r = run(true);
    expect(texts(r.ev).some((t) => t.includes('おうえんしている'))).toBe(true);
    expect(Math.abs(r.dmg - plainHit * 1.5)).toBeLessThanOrEqual(2);
  });

  it('こっちこっち: 相手 1 体を ねらう技を ひきつける（シングルでは しっぱい）', () => {
    const atk = plain('normal');
    const b = dbl([mon(N, 50, [atk]), mon(N, 50, [IDLE])], [mon(N, 50, ['kocchi_kocchi']), mon(N, 50, [IDLE])]);
    const hp = b.sides[1].party.map((m) => m.hp);
    b.submit([move(0, 1, 1), move(0)]);
    expect(lost(b.sides[1].party[1], hp[1])).toBe(0);
    expect(lost(b.sides[1].party[0], hp[0])).toBeGreaterThan(0);

    const s = new Battle({ player: [mon(N, 30, ['kocchi_kocchi'])], enemy: [mon(N, 30, [IDLE])], kind: 'wild', playerName: 'テスト', rng: () => 0.5 });
    s.start();
    expect(texts(s.submit({ kind: 'move', slot: 0 }))).toContain('しかし うまく きまらなかった！');
  });

  it('まとめてガード: 味方の 場を まとめて ねらう技から まもる（1 体を ねらう技は とおる）', () => {
    const atk = plain('normal');
    const b = dbl([mon(N, 50, [SPREAD]), mon(N, 50, [atk])], [mon(N, 50, ['matomete_guard']), mon(N, 50, [IDLE])]);
    const hp = b.sides[1].party.map((m) => m.hp);
    const ev = b.submit([move(0), move(0, 1, 1)]);
    expect(texts(ev).some((t) => t.includes('いわの かべに まもられている'))).toBe(true);
    expect(lost(b.sides[1].party[0], hp[0])).toBe(0);
    expect(lost(b.sides[1].party[1], hp[1])).toBeGreaterThan(0);
  });
});

describe('ダブルの AI', () => {
  const elec = speciesOfType('electric');
  const ground = speciesOfType('ground');
  const fly = speciesOfType('flying');
  const weak = plain('normal');
  const pickOf = (b: Battle, a: Action | null) => (a && a.kind === 'move' ? b.sides[1].slots[0]!.mon.moves[a.slot]?.id : a?.kind);

  it('味方を まきこむ技は 味方に きくなら つかわない。味方に きかなければ つかう', () => {
    for (let s = 1; s <= 6; s++) {
      for (const lv of [1, 2, 3] as const) {
        const b = dbl([mon(elec, 60, [IDLE]), mon(elec, 60, [IDLE])], [mon(ground, 50, [QUAKE, weak]), mon(elec, 50, [IDLE])], seeded(s), { aiLevel: lv });
        expect(pickOf(b, chooseDoubleActions(b, 1, { level: lv })[0]), `lv${lv} seed${s}`).not.toBe(QUAKE);
      }
      for (const lv of [2, 3] as const) {
        const b2 = dbl([mon(elec, 60, [IDLE]), mon(elec, 60, [IDLE])], [mon(ground, 50, [QUAKE, weak]), mon(fly, 50, [IDLE])], seeded(s), { aiLevel: lv });
        expect(pickOf(b2, chooseDoubleActions(b2, 1, { level: lv })[0]), `lv${lv} seed${s}`).toBe(QUAKE);
      }
    }
  });

  it('ばつぐんの 相手を ねらう（相手ごとに ねらいを えらぶ）', () => {
    const fight = 'ikitsugi_punch'; // かくとう（ノーマルに ばつぐん、ゴーストに きかない）
    const rock = speciesOfType('rock');
    for (let s = 1; s <= 5; s++) {
      // かくとうの技は ノーマルに ばつぐん、ゴーストには きかない
      const ghost = speciesOfType('ghost');
      const b = dbl([mon(ghost, 40, [IDLE]), mon(N, 40, [IDLE])], [mon(rock, 40, [fight]), mon(rock, 40, [fight])], seeded(s), { aiLevel: 2 });
      const acts = chooseDoubleActions(b, 1, { level: 2 });
      for (const a of acts) expect(a && a.kind === 'move' ? a.aim : null, `seed${s}`).toEqual({ side: 0, slot: 1 });
    }
  });

  it('レベル 3 は 2 体で 弱った 1 体を ねらって 倒しきる', () => {
    const atk = plain('normal');
    for (let s = 1; s <= 5; s++) {
      const p0 = mon(N, 50, [IDLE]);
      const b = dbl([p0, mon(N, 50, [IDLE])], [mon(N, 50, [atk]), mon(N, 50, [atk])], seeded(s), { aiLevel: 3 });
      p0.hp = Math.floor(p0.hp * 0.55);
      const acts = chooseDoubleActions(b, 1, { level: 3 });
      for (const a of acts) expect(a && a.kind === 'move' ? a.aim : null).toEqual({ side: 0, slot: 0 });
    }
  });

  it('おうえんエールは 味方が 攻撃する ときに つかう', () => {
    const atk = plain('normal');
    let cheer = 0;
    for (let s = 1; s <= 6; s++) {
      const b = dbl([mon(N, 40, [IDLE]), mon(N, 40, [IDLE])], [mon(N, 40, ['ouen_yell', 'furifuri_shippo']), mon(N, 60, [atk])], seeded(s), { aiLevel: 3 });
      if (pickOf(b, chooseDoubleActions(b, 1, { level: 3 })[0]) === 'ouen_yell') cheer++;
    }
    expect(cheer).toBeGreaterThanOrEqual(5);
  });
});

describe('ダブルの 再現と 自動対戦', () => {
  const party = (r: () => number, n: number, lv: number) => {
    const ids = Object.keys(SPECIES).sort();
    return Array.from({ length: n }, () => createMonster(ids[Math.floor(r() * ids.length)], lv, { rng: r, shinyChance: 0 }));
  };

  it('同じ 乱数なら 同じ 戦い（イベントも 同じ）', () => {
    const run = () => {
      const r = seeded(42);
      const a = party(r, 4, 35);
      const b = party(r, 4, 35);
      const log: BattleEvent[] = [];
      const res = simulateBattle(a, b, { rng: seeded(9), levelA: 2, levelB: 3, battle: { format: 'double' }, onEvents: (e) => log.push(...e) });
      return { res, log: JSON.stringify(log) };
    };
    const x = run();
    const y = run();
    expect(x.res.winner).not.toBeNull();
    expect(x.res.turns).toBe(y.res.turns);
    expect(x.log).toBe(y.log);
  });

  it('simulateBattle は ダブルでも 最後まで すすむ（数も 場も こわれない）', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = seeded(seed * 101);
      const a = party(r, 1 + (seed % 6), 20 + (seed % 30));
      const b = party(r, 1 + ((seed * 7) % 6), 20 + (seed % 30));
      const res = simulateBattle(a, b, { rng: seeded(seed), levelA: (seed % 4) as 0 | 1 | 2 | 3, levelB: ((seed + 2) % 4) as 0 | 1 | 2 | 3, maxTurns: 150, battle: { format: 'double' } });
      expect(res.battle.isDouble).toBe(true);
      expect(res.battle.phase, `seed ${seed}`).toBe('end');
      if (res.winner === 0) expect(res.left[1]).toBe(0);
      if (res.winner === 1) expect(res.left[0]).toBe(0);
      for (const s of res.battle.sides) expect(s.slots.length).toBe(2);
    }
  });

  it('強い 組が 勝つ', () => {
    const strong = () => [mon(N, 60, [plain('normal'), 'ikitsugi_punch']), mon(N, 60, [plain('normal')]), mon(N, 60, [plain('normal')])];
    const weakP = () => [mon(N, 20, [plain('normal')]), mon(N, 20, [plain('normal')]), mon(N, 20, [plain('normal')])];
    expect(simulateBattle(strong(), weakP(), { rng: seeded(1), battle: { format: 'double' } }).winner).toBe(0);
    expect(simulateBattle(weakP(), strong(), { rng: seeded(2), battle: { format: 'double' } }).winner).toBe(1);
  });
});

describe('ダブルの トレーナー（world/trainers/doubles.ts）', () => {
  const doubles = ALL_TRAINERS.filter((t) => t.format === 'double');
  /** その レベルで しっている はずの 技か（進化まえの 技・まきもの も よい。tests/builds.test.ts と おなじ） */
  const learnable = (species: string, move: string, level: number): boolean => {
    if (MOVES[move]?.tm && canLearnTm(SPECIES[species], move)) return true;
    for (let sp = SPECIES[species]; sp; sp = SPECIES[sp.prevo ?? '']) {
      if (learnsetOf(sp).some(([lv, id]) => id === move && lv <= level)) return true;
      if (!sp.prevo) break;
    }
    return false;
  };
  const sprites = new Set<string>([...TRAINER_SPRITES, ...NPC_SPRITES]);

  it('2 人組が 4〜6 組と、かんぶ 2 人の けじめ', () => {
    const pairs = doubles.filter((t) => t.id !== 'd_admins');
    expect(pairs.length).toBeGreaterThanOrEqual(4);
    expect(pairs.length).toBeLessThanOrEqual(6);
    expect(TRAINERS.d_admins?.format).toBe('double');
  });

  for (const t of doubles) {
    it(`${t.id}: 2 体 以上・2 人目の 絵・型（技は その レベルで おぼえる もの）`, () => {
      expect(t.party.length).toBeGreaterThanOrEqual(2);
      if (t.sprite2) expect(sprites.has(t.sprite2), `${t.id}: 絵 ${t.sprite2}`).toBe(true);
      for (const p of t.party) {
        expect(p.nature && p.evs && p.item && p.moves?.length === 4, `${t.id} ${p.species}: 型`).toBe(true);
        for (const mv of p.moves ?? []) expect(learnable(p.species, mv, p.level), `${t.id}: ${p.species} Lv${p.level} は ${mv} を おぼえない`).toBe(true);
      }
      // 個体値・性格の 乱数も そろえる（毎回 おなじ 結果）
      const spy = vi.spyOn(Math, 'random').mockImplementation(seeded(3));
      const party = buildTrainerParty(t);
      spy.mockRestore();
      for (const [i, p] of t.party.entries()) {
        if (p.moves) expect(party[i].moves.map((x) => x.id)).toEqual(p.moves);
      }
      // ずっと 強い 相手との ダブルが 最後まで すすむ
      const r = seeded(5);
      const strong = ['hibanagiri', 'narukamo', 'oobake'].map((sp) => createMonster(sp, 95, { shinyChance: 0, rng: r }));
      const res = simulateBattle(strong, party, { rng: seeded(7), levelA: 2, levelB: t.ai ?? 0, maxTurns: 200, battle: { format: 'double' } });
      expect(res.battle.phase).toBe('end');
      expect(res.winner).toBe(0);
    });
  }

  it('マップには 2 人の 人として 置き、どちらも 同じ トレーナーを さす（名前は かぶらない）', () => {
    const seen = new Map<string, string[]>();
    for (const def of ALL_MAPS) {
      for (const o of def.objects ?? []) {
        if (o.kind !== 'trainer' || TRAINERS[o.trainer]?.format !== 'double') continue;
        const ids = seen.get(o.trainer) ?? [];
        ids.push(`${def.id}:${o.id ?? `trainer_${o.trainer}`}`);
        seen.set(o.trainer, ids);
      }
    }
    for (const t of doubles) {
      if (t.id === 'd_admins') continue;
      const ids = seen.get(t.id) ?? [];
      expect(ids.length, t.id).toBe(2);
      expect(new Set(ids).size, t.id).toBe(2);
      expect(new Set(ids.map((x) => x.split(':')[0])).size, `${t.id}: おなじ マップ`).toBe(1);
    }
    // かんぶ 2 人は てんの はしの イベント（話しかけると はじまる）
    const bridge = ALL_MAPS.find((d) => d.id === 'sky_bridge');
    const npcs = (bridge?.objects ?? []).filter((o) => o.kind === 'npc' && (o.id === 'd_shigure' || o.id === 'd_tsumuji'));
    expect(npcs.length).toBe(2);
    for (const o of npcs) expect(o.hideIf).toBe('trainer_d_admins');
  });

  it('たたかえる モンスターが 2 体 いないと ことわる', () => {
    const save = newSave();
    const game = { save } as unknown as Game;
    save.party = [createMonster('hokuchi', 20, { shinyChance: 0 })];
    expect(canDouble(game)).toBe(false);
    const down = createMonster('chunpi', 20, { shinyChance: 0 });
    down.hp = 0;
    save.party.push(down);
    expect(canDouble(game)).toBe(false);
    save.party.push(createMonster('kororin', 20, { shinyChance: 0 }));
    expect(canDouble(game)).toBe(true);
  });
});
