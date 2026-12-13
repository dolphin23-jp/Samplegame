/**
 * タッグバトル（味方トレーナーと 2 対 2。engine/battle.ts の opts.partner）の 点検:
 * 枠ごとの もちぬしと 入れかえ・片方の 手持ちが つきても つづく・両方 つきたら 負け・経験値は プレイヤーだけ・
 * 味方の 自動の 入れかえと ことば・味方の AI の ねらい・道具と 交代の きまり・乱数の 再現と 自動対戦（200 戦）・
 * セーブに 味方が 入らない こと・味方の データ（world/trainers/partners.ts）。
 */
import { describe, expect, it } from 'vitest';
import { chooseDoubleActions, choosePartnerActions, chooseReplacementDouble } from '../src/battle/engine/aiDouble';
import { Battle, type BattleOpts, type PartnerOpts } from '../src/battle/engine/battle';
import { simulateBattle } from '../src/battle/engine/sim';
import type { Action, BattleEvent, Side } from '../src/battle/engine/state';
import { buildPartnerParty } from '../src/battle/launch';
import { trainerPartyFor } from '../src/battle/party';
import { MOVE_LIST, MOVES, targetOf } from '../src/data/moves';
import type { MoveData } from '../src/data/schema';
import { SPECIES } from '../src/data/species';
import type { TypeId } from '../src/data/types';
import { createMonster, isFainted, maxHp, type Monster } from '../src/game/monster';
import { newSave } from '../src/save/save';
import { NPC_SPRITES, TRAINER_SPRITES } from '../src/world/assets';
import { PARTNER_LIST, PARTNERS } from '../src/world/trainers/partners';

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
const plain = (t: TypeId) => {
  const m = MOVE_LIST.find((x) => x.type === t && x.cat === 'phys' && x.power >= 60 && x.power <= 95 && simple(x))
    ?? MOVE_LIST.find((x) => x.type === t && x.power >= 40 && simple(x));
  if (!m) throw new Error(`no move ${t}`);
  return m.id;
};
const N = speciesOfType('normal');
const IDLE = 'neraisumashi'; // 自分に はたらくだけの 変化技
const QUAKE = 'ooyure'; // 味方も まきこむ
const HIT = plain('normal');

function mon(species: string, level: number, moves: string[], extra: Partial<Monster> = {}): Monster {
  const m = createMonster(species, level, { moves, nature: 'hardy', rng: seeded(7), shinyChance: 0 });
  m.ability = 'none';
  return Object.assign(m, extra);
}
const partnerOf = (party: Monster[], aiLevel: 0 | 1 | 2 | 3 = 2): PartnerOpts => ({ name: 'ハコベ', party, aiLevel });
function tag(player: Monster[], partner: Monster[], enemy: Monster[], rng: () => number = () => 0.5, extra: Partial<BattleOpts> = {}): Battle {
  const b = new Battle({
    player, enemy, kind: 'trainer', playerName: 'テスト', trainerName: 'ヨハクだん ぬりて', rng, aiLevel: 1,
    partner: partnerOf(partner), ...extra,
  });
  b.start();
  return b;
}
const texts = (evs: BattleEvent[]) => evs.filter((e) => e.t === 'msg').map((e) => (e as { text: string }).text);
const move = (slot: number, side?: Side, at?: number): Action => (side === undefined ? { kind: 'move', slot } : { kind: 'move', slot, aim: { side, slot: at! } });
/** 1 発で たおれる くらい 弱らせる */
const weaken = (m: Monster) => { m.hp = 1; };

describe('タッグの しくみ', () => {
  it('ダブルに なり、1 枠めは プレイヤー・2 枠めは 味方トレーナーの 先頭', () => {
    const p = [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])];
    const q = [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])];
    const b = tag(p, q, [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])]);
    expect(b.isDouble).toBe(true);
    expect(b.isTag).toBe(true);
    expect(b.sides[0].slots[0]!.mon).toBe(p[0]);
    expect(b.sides[0].slots[1]!.mon).toBe(q[0]);
    expect(b.ownerOf(0, 0)).toBe(0);
    expect(b.ownerOf(0, 1)).toBe(0);
    expect(b.ownerOf(0, 2)).toBe(1);
    expect(b.ownerOf(1, 3)).toBe(0);
    expect(b.slotOwner(0, 1)).toBe(1);
    expect(b.slotOwner(1, 1)).toBe(0);
    expect(b.benchOf(0, 0)).toEqual([1]);
    expect(b.benchOf(0, 1)).toEqual([3]);
  });

  it('プレイヤーの 手持ちが 1 体でも はじめられる。先頭が たおれていれば 次の 元気な モンスター', () => {
    const p = [mon(N, 30, [IDLE], { hp: 0 }), mon(N, 30, [IDLE])];
    const b = tag(p, [mon(N, 30, [IDLE])], [mon(N, 30, [IDLE])]);
    expect(b.sides[0].slots[0]!.index).toBe(1);
    expect(b.sides[0].slots[1]!.index).toBe(2);
    const b1 = tag([mon(N, 30, [IDLE])], [mon(N, 30, [IDLE])], [mon(N, 30, [IDLE])]);
    expect(b1.fielded(0)).toHaveLength(2);
  });

  it('はじまりの ことば: プレイヤーは「ゆけっ！」、味方は「ハコベは ○○を くりだした！」', () => {
    const b = new Battle({
      player: [mon('watabo', 30, [IDLE])], enemy: [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])], kind: 'trainer', playerName: 'テスト',
      trainerName: 'ヨハクだん ぬりて', partner: partnerOf([mon('runemask', 30, [IDLE])]),
    });
    const t = texts(b.start());
    expect(t).toContain('ゆけっ！ ワタボウシ！');
    expect(t).toContain('ハコベは ルーンマスクを くりだした！');
  });

  it('味方の 行動は「ハコベの ○○の ××！」', () => {
    const b = tag([mon(N, 30, [IDLE])], [mon('runemask', 30, [HIT])], [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])]);
    const t = texts(b.submit([move(0)]));
    expect(t).toContain(`ハコベの ルーンマスクの ${MOVES[HIT].name}！`);
  });
});

describe('入れかえの もちぬし', () => {
  it('味方の モンスターが たおれたら 味方の 控えから 自動で 出す（「ハコベ: ○○、 もどって！」）', () => {
    const p = [mon(N, 50, [IDLE]), mon(N, 50, [IDLE])];
    const q = [mon('runemask', 30, [IDLE]), mon('watabo', 30, [IDLE])];
    weaken(q[0]);
    const b = tag(p, q, [mon(N, 50, [HIT]), mon(N, 50, [HIT])], seeded(3));
    let t: string[] = [];
    for (let i = 0; i < 6 && !isFainted(q[0]); i++) t = t.concat(texts(b.submit([move(0)])));
    expect(isFainted(q[0])).toBe(true);
    expect(t).toContain('ハコベの ルーンマスクは めを まわした！');
    expect(t).toContain('ハコベ: ルーンマスク、 もどって！');
    expect(t).toContain('ハコベは ワタボウシを くりだした！');
    // プレイヤーに 交代先を きかない（味方の 枠）
    expect(b.sides[0].slots[1]!.mon).toBe(q[1]);
    expect(b.sides[0].slots[0]!.mon).toBe(p[0]);
  });

  it('プレイヤーの モンスターが たおれたら プレイヤーが えらぶ（えらべるのは 自分の 控えだけ）', () => {
    const p = [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])];
    const q = [mon(N, 60, [IDLE]), mon(N, 60, [IDLE])];
    weaken(p[0]);
    const b = tag(p, q, [mon(N, 60, [HIT]), mon(N, 60, [HIT])], seeded(5));
    for (let i = 0; i < 6 && b.phase === 'action'; i++) b.submit([move(0)]);
    expect(b.phase).toBe('switch');
    expect(b.switchSlot).toBe(0);
    expect(b.benchOf(0, b.switchSlot)).toEqual([1]);
    expect(b.canSwitchTo(3)).toBe(false);
    expect(b.canSwitchTo(1)).toBe(true);
    // 味方の 手持ちを 出そうと しても うけつけない
    expect(b.submitSwitch(3)).toEqual([]);
    expect(b.phase).toBe('switch');
    b.submitSwitch(1);
    expect(b.sides[0].slots[0]!.mon).toBe(p[1]);
    expect(b.phase).toBe('action');
  });

  it('とんぼ返り系・ふきとばし系も もちぬしの 控えだけ（味方の とんぼ返りは 自動）', () => {
    const pivot = MOVE_LIST.find((m) => m.special === 'pivot' && m.cat !== 'status');
    expect(pivot).toBeTruthy();
    const p = [mon(N, 40, [IDLE]), mon(N, 40, [IDLE])];
    const q = [mon(N, 40, [pivot!.id]), mon('watabo', 40, [IDLE])];
    const b = tag(p, q, [mon(N, 40, [IDLE]), mon(N, 40, [IDLE])], seeded(2));
    const ev = b.submit([move(0)]);
    expect(b.phase).toBe('action'); // プレイヤーには きかない
    expect(b.sides[0].slots[1]!.mon).toBe(q[1]);
    expect(texts(ev)).toContain('ハコベは ワタボウシを くりだした！');
    // 相手の ふきとばし: プレイヤーの 枠には プレイヤーの 控え
    const roar = MOVE_LIST.find((m) => m.special === 'roar');
    expect(roar).toBeTruthy();
    const p2 = [mon(N, 40, [IDLE]), mon(N, 40, [IDLE])];
    const q2 = [mon(N, 40, [IDLE]), mon(N, 40, [IDLE])];
    const b2 = tag(p2, q2, [mon(N, 40, [roar!.id])], seeded(4));
    for (let i = 0; i < 5; i++) {
      b2.submit([move(0)]);
      expect(b2.ownerOf(0, b2.sides[0].slots[0]!.index)).toBe(0);
      expect(b2.ownerOf(0, b2.sides[0].slots[1]!.index)).toBe(1);
    }
  });

  it('プレイヤーの 交代の 行動で 味方の 手持ちは 出せない', () => {
    const p = [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])];
    const q = [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])];
    const b = tag(p, q, [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])]);
    b.submit([{ kind: 'switch', to: 3 }]);
    expect(b.sides[0].slots[0]!.mon).toBe(p[0]);
    expect(b.onField(0)).not.toContain(3);
    b.submit([{ kind: 'switch', to: 1 }]);
    expect(b.sides[0].slots[0]!.mon).toBe(p[1]);
  });
});

describe('片方の 手持ちが つきても つづく・負けは 両方 つきた とき', () => {
  it('味方の 手持ちが つきたら その 枠は あき、プレイヤーだけで つづく', () => {
    const p = [mon(N, 60, [HIT]), mon(N, 60, [HIT])];
    const q = [mon(N, 20, [IDLE])];
    weaken(q[0]);
    const b = tag(p, q, [mon(N, 50, [HIT]), mon(N, 50, [HIT]), mon(N, 50, [HIT])], seeded(8));
    let t: string[] = [];
    for (let i = 0; i < 6 && !isFainted(q[0]); i++) t = t.concat(texts(b.submit([move(0, 1, 0)])));
    expect(isFainted(q[0])).toBe(true);
    expect(t).toContain('ハコベ: ごめん…… あとは まかせた！');
    expect(b.sides[0].slots[1]).toBeNull();
    expect(b.phase).not.toBe('end');
    expect(b.fielded(0).map((c) => c.mon)).toEqual([p[0]]);
  });

  it('プレイヤーの 手持ちが つきたら コマンドなしで 味方が たたかい、勝てば 勝ち', () => {
    const p = [mon(N, 20, [IDLE])];
    const q = [mon(N, 80, [HIT]), mon(N, 80, [HIT])];
    weaken(p[0]);
    const b = tag(p, q, [mon(N, 20, [HIT]), mon(N, 20, [HIT])], seeded(11));
    let t: string[] = [];
    for (let i = 0; i < 4 && !isFainted(p[0]); i++) t = t.concat(texts(b.submit([move(0)])));
    expect(isFainted(p[0])).toBe(true);
    expect(t).toContain('テストの てもちは もう たたかえない！ あとは ハコベに まかせよう！');
    expect(b.phase).toBe('action'); // 交代先は きかない
    expect(b.sides[0].slots[0]).toBeNull();
    for (let i = 0; i < 30 && b.phase === 'action'; i++) b.submit([]);
    expect(b.result).toBe('win');
  });

  it('両方の 手持ちが ぜんぶ たおれたら 負け（片方だけでは 負けない）', () => {
    const p = [mon(N, 10, [IDLE])];
    const q = [mon(N, 10, [IDLE])];
    const b = tag(p, q, [mon(N, 80, [HIT]), mon(N, 80, [HIT])], seeded(13));
    let lostAt = -1;
    for (let i = 0; i < 20 && b.phase !== 'end'; i++) {
      b.submit([move(0)]);
      const pd = isFainted(p[0]);
      const qd = isFainted(q[0]);
      if (pd !== qd) expect(b.result).toBeNull();
      if (pd && qd) { lostAt = i; break; }
    }
    expect(lostAt).toBeGreaterThanOrEqual(0);
    expect(b.result).toBe('lose');
  });
});

describe('経験値・道具は プレイヤーの モンスターだけ', () => {
  it('味方が たおしても 経験値・努力値は プレイヤーの モンスターだけ（味方の モンスターは かわらない）', () => {
    const p = [mon(N, 20, [IDLE]), mon(N, 20, [IDLE])];
    const q = [mon(N, 60, [HIT]), mon(N, 60, [HIT])];
    const foe = [mon(N, 30, [IDLE]), mon(N, 30, [IDLE])];
    const before = q.map((m) => ({ exp: m.exp, level: m.level, evs: { ...m.evs } }));
    const pExp = p[0].exp;
    const b = tag(p, q, foe, seeded(17));
    const ev: BattleEvent[] = [];
    for (let i = 0; i < 20 && b.phase === 'action'; i++) ev.push(...b.submit([move(0)]));
    expect(b.result).toBe('win');
    q.forEach((m, i) => {
      expect(m.exp).toBe(before[i].exp);
      expect(m.level).toBe(before[i].level);
      expect(m.evs).toEqual(before[i].evs);
    });
    expect(p[0].exp).toBeGreaterThan(pExp);
    for (const e of ev) if (e.t === 'exp' || e.t === 'level') expect(b.ownerOf(0, e.index)).toBe(0);
    // 控え（場に 出ていない）は がくしゅうのわ が なければ もらわない
    expect(p[1].exp).toBe(createMonster(N, 20, { shinyChance: 0 }).exp);
  });

  it('がくしゅうのわ でも 味方の モンスターには くばらない', () => {
    const p = [mon(N, 20, [IDLE]), mon(N, 20, [IDLE])];
    const q = [mon(N, 60, [HIT]), mon(N, 30, [HIT])];
    const qExp = q.map((m) => m.exp);
    const b = tag(p, q, [mon(N, 30, [IDLE])], seeded(19), { expShare: true });
    for (let i = 0; i < 10 && b.phase === 'action'; i++) b.submit([move(0)]);
    expect(b.result).toBe('win');
    expect(q.map((m) => m.exp)).toEqual(qExp);
    expect(p[1].exp).toBeGreaterThan(createMonster(N, 20, { shinyChance: 0 }).exp);
  });

  it('バッグの 道具は 味方の モンスターに つかえない', () => {
    const p = [mon(N, 30, [IDLE])];
    const q = [mon(N, 30, [IDLE])];
    const b = tag(p, q, [mon(N, 30, [IDLE])]);
    q[0].hp = 5;
    p[0].hp = 5;
    const t = texts(b.submit([{ kind: 'item', item: 'drop_s', target: 1 }]));
    expect(t).toContain('ハコベの モンスターには どうぐを つかえない！');
    expect(q[0].hp).toBe(5);
    b.submit([{ kind: 'item', item: 'drop_s', target: 0 }]);
    expect(p[0].hp).toBeGreaterThan(5);
  });

  it('トレーナー戦なので にげられない。賞金は いつもどおり', () => {
    const b = tag([mon(N, 60, [HIT])], [mon(N, 60, [HIT])], [mon(N, 10, [IDLE])], seeded(23), { prizeBase: 30 });
    expect(b.canRun()).toBe(false);
    const ev: BattleEvent[] = [];
    for (let i = 0; i < 5 && b.phase === 'action'; i++) ev.push(...b.submit([move(0)]));
    expect(ev.find((e) => e.t === 'money')).toEqual({ t: 'money', amount: 30 * 10 });
  });
});

describe('味方トレーナーの AI', () => {
  const ground = speciesOfType('ground');
  const elec = speciesOfType('electric');
  const fly = speciesOfType('flying');
  const ids = (b: Battle) => b.sides[0].party.map((_m, i) => i);

  it('きめるのは 味方の 枠だけ。ねらいは 場の 相手', () => {
    for (let s = 1; s <= 12; s++) {
      for (const lv of [0, 1, 2, 3] as const) {
        const b = tag([mon(N, 30, [HIT])], [mon(N, 30, [HIT, IDLE]), mon(N, 30, [HIT])], [mon(N, 30, [HIT]), mon(N, 30, [HIT])], seeded(s),
          { partner: partnerOf([mon(N, 30, [HIT, IDLE]), mon(N, 30, [HIT])], lv) });
        const acts = choosePartnerActions(b);
        expect(acts).toHaveLength(2);
        expect(acts[0]).toBeNull();
        const a = acts[1]!;
        expect(a).toBeTruthy();
        if (a.kind === 'move' && a.aim) expect(a.aim.side, `lv${lv} seed${s}`).toBe(1);
        if (a.kind === 'switch') expect(b.ownerOf(0, a.to)).toBe(1);
        expect(a.kind).not.toBe('item');
      }
    }
  });

  it('となりの プレイヤーの モンスターに きく まとめ技（おおゆれ）は つかわない。きかなければ つかう', () => {
    for (let s = 1; s <= 6; s++) {
      for (const lv of [1, 2, 3] as const) {
        const b = tag([mon(elec, 50, [IDLE])], [mon(ground, 50, [QUAKE, HIT])], [mon(elec, 50, [IDLE]), mon(elec, 50, [IDLE])], seeded(s),
          { partner: partnerOf([mon(ground, 50, [QUAKE, HIT])], lv) });
        const a = choosePartnerActions(b)[1]!;
        expect(a.kind === 'move' ? b.sides[0].slots[1]!.mon.moves[a.slot].id : a.kind, `lv${lv} seed${s}`).not.toBe(QUAKE);
      }
      for (const lv of [2, 3] as const) {
        const b = tag([mon(fly, 50, [IDLE])], [mon(ground, 50, [QUAKE, HIT])], [mon(elec, 50, [IDLE]), mon(elec, 50, [IDLE])], seeded(s),
          { partner: partnerOf([mon(ground, 50, [QUAKE, HIT])], lv) });
        const a = choosePartnerActions(b)[1]!;
        expect(a.kind === 'move' ? b.sides[0].slots[1]!.mon.moves[a.slot].id : a.kind, `lv${lv} seed${s}`).toBe(QUAKE);
      }
    }
  });

  it('交代先・入れかえ先は 味方の 手持ちだけ（プレイヤーの 控えは えらばない）', () => {
    for (let s = 1; s <= 8; s++) {
      const p = [mon(N, 30, [HIT]), mon(fly, 60, [HIT]), mon(elec, 60, [HIT])];
      const q = [mon(N, 30, [HIT]), mon(N, 30, [HIT])];
      const b = tag(p, q, [mon(ground, 40, [QUAKE]), mon(ground, 40, [QUAKE])], seeded(s), { partner: partnerOf(q, 3) });
      const r = chooseReplacementDouble(b, 0, 1, false, 3);
      expect(b.ownerOf(0, r)).toBe(1);
      expect(chooseReplacementDouble(b, 0, 0, false, 3)).toBeLessThan(3);
      const a = choosePartnerActions(b)[1]!;
      if (a.kind === 'switch') expect(ids(b).filter((i) => b.ownerOf(0, i) === 1)).toContain(a.to);
      // プレイヤーの 側の AI（自動対戦用）も 1 枠めは プレイヤーの 控えだけ
      for (const x of chooseDoubleActions(b, 0, { level: 3 })) if (x?.kind === 'switch') expect(b.ownerOf(0, x.to)).toBe(0);
    }
  });
});

/** 自動で タッグを 最後まで 戦わせ、1 手ごとに 枠の もちぬしを たしかめる */
function fuzzTag(seed: number): { b: Battle; log: string; partner: Monster[]; partnerBefore: string } {
  const r = seeded(seed * 7919 + 1);
  const ids = Object.keys(SPECIES).sort();
  const mk = (lv: number) => createMonster(ids[Math.floor(r() * ids.length)], lv, { rng: r, shinyChance: 0 });
  const lv = 15 + Math.floor(r() * 50);
  const player = Array.from({ length: 1 + Math.floor(r() * 4) }, () => mk(lv));
  const partner = Array.from({ length: 1 + Math.floor(r() * 3) }, () => mk(lv));
  const enemy = Array.from({ length: 2 + Math.floor(r() * 4) }, () => mk(lv + Math.floor(r() * 6) - 2));
  // ときどき 弱った 状態から（入れかえ・片方だけの 終盤を ふやす）
  for (const m of [...player, ...partner]) if (r() < 0.25) m.hp = Math.max(1, Math.floor(maxHp(m) * r() * 0.4));
  const partnerBefore = JSON.stringify(partner.map((m) => [m.exp, m.level, m.evs, m.friendship]));
  const lvA = Math.floor(r() * 4) as 0 | 1 | 2 | 3;
  const b = new Battle({
    player, enemy, kind: 'trainer', playerName: 'テスト', trainerName: 'ヨハクだん ぬりて', rng: seeded(seed), aiLevel: Math.floor(r() * 4) as 0 | 1 | 2 | 3,
    partner: partnerOf(partner, Math.floor(r() * 4) as 0 | 1 | 2 | 3), expShare: r() < 0.5,
  });
  const log: BattleEvent[] = [];
  const check = () => {
    b.sides[0].slots.forEach((c, slot) => { if (c) expect(b.ownerOf(0, c.index), `seed ${seed} slot ${slot}`).toBe(b.slotOwner(0, slot)); });
    expect(b.sides[0].party.length).toBe(player.length + partner.length);
  };
  log.push(...b.start());
  check();
  for (let guard = 0; b.phase !== 'end' && guard < 900; guard++) {
    if (b.phase === 'action') {
      if (b.field.turn >= 200) break;
      const acts = chooseDoubleActions(b, 0, { level: lvA });
      // プレイヤーは ときどき むりな 行動（味方の 手持ちとの 交代・味方への 道具）も ためす
      const x = r();
      const pa: Action | null = x < 0.05 ? { kind: 'switch', to: player.length + Math.floor(r() * partner.length) }
        : x < 0.08 ? { kind: 'item', item: 'drop_s', target: player.length } : acts[0];
      log.push(...b.submit([pa, acts[1]]));
    } else if (b.phase === 'switch' || b.phase === 'pivot') {
      const bench = b.benchOf(0, b.switchSlot);
      expect(b.slotOwner(0, b.switchSlot)).toBe(0);
      for (const i of bench) expect(b.ownerOf(0, i)).toBe(0);
      const i = r() < 0.5 ? chooseReplacementDouble(b, 0, b.switchSlot, b.phase === 'pivot', lvA) : bench[Math.floor(r() * bench.length)];
      expect(i).toBeGreaterThanOrEqual(0);
      log.push(...b.submitSwitch(i));
    } else break;
    check();
  }
  return { b, log: JSON.stringify(log), partner, partnerBefore };
}

describe('タッグの 再現と 自動対戦', () => {
  it('同じ 乱数なら 同じ 戦い（イベントも 同じ）', () => {
    for (const seed of [3, 77, 1234]) {
      const x = fuzzTag(seed);
      const y = fuzzTag(seed);
      expect(x.log).toBe(y.log);
      expect(x.b.result).toBe(y.b.result);
    }
  });

  it('200 戦: こわれず 最後まで すすみ、味方の モンスターは 経験値も レベルも かわらない', () => {
    const results = { win: 0, lose: 0, none: 0 };
    for (let seed = 1; seed <= 200; seed++) {
      const { b, partner, partnerBefore } = fuzzTag(seed);
      expect(b.phase, `seed ${seed}`).toBe('end');
      const alive = (owner: 0 | 1) => b.sides[0].party.some((m, i) => b.ownerOf(0, i) === owner && !isFainted(m));
      if (b.result === 'lose') expect(alive(0) || alive(1), `seed ${seed}`).toBe(false);
      if (b.result === 'win') expect(b.sides[1].party.every((m) => isFainted(m))).toBe(true);
      expect(JSON.stringify(partner.map((m) => [m.exp, m.level, m.evs, m.friendship])), `seed ${seed}`).toBe(partnerBefore);
      for (const m of b.leveled) expect(partner.some((x) => x.uid === m)).toBe(false);
      results[b.result === 'win' ? 'win' : b.result === 'lose' ? 'lose' : 'none']++;
    }
    expect(results.win).toBeGreaterThan(20);
    expect(results.lose).toBeGreaterThan(20);
  });

  it('simulateBattle でも タッグを 戦わせられる', () => {
    const a = [mon(N, 40, [HIT]), mon(N, 40, [HIT])];
    const q = [mon(N, 40, [HIT])];
    const res = simulateBattle(a, [mon(N, 40, [HIT]), mon(N, 40, [HIT])], { rng: seeded(5), battle: { partner: partnerOf(q) } });
    expect(res.battle.isTag).toBe(true);
    expect(res.battle.phase).toBe('end');
  });
});

describe('セーブと 味方の 手持ち', () => {
  it('味方の 手持ちは セーブに 入らず、戦いの あとも セーブの 手持ちは そのまま', () => {
    const save = newSave();
    save.party = [mon(N, 30, [HIT]), mon(N, 30, [HIT])];
    const uids = save.party.map((m) => m.uid);
    const q = buildPartnerParty(PARTNERS.hakobe_tag1, 0);
    const b = new Battle({
      player: save.party, enemy: [mon(N, 20, [HIT]), mon(N, 20, [HIT])], kind: 'trainer', playerName: save.name, trainerName: 'ヨハクだん ぬりて',
      rng: seeded(29), partner: partnerOf(q),
    });
    b.start();
    for (let i = 0; i < 40 && b.phase !== 'end'; i++) {
      if (b.phase === 'switch') b.submitSwitch(b.benchOf(0, b.switchSlot)[0]);
      else b.submit([move(0, 1, 0)]);
    }
    expect(b.phase).toBe('end');
    expect(save.party.map((m) => m.uid)).toEqual(uids);
    const json = JSON.stringify(save);
    for (const m of q) expect(json).not.toContain(m.uid);
  });

  it('味方の 手持ちは 毎回 作りなおす（いつも 全回復・証の 数で 段が かわる）', () => {
    const a = buildPartnerParty(PARTNERS.hakobe_tag1, 0);
    a[0].hp = 0;
    const b = buildPartnerParty(PARTNERS.hakobe_tag1, 0);
    expect(b[0]).not.toBe(a[0]);
    for (const m of b) expect(m.hp).toBe(maxHp(m));
    const lv = (badges: number) => buildPartnerParty(PARTNERS.hakobe_tag1, badges)[0].level;
    expect(lv(0)).toBeLessThan(lv(1));
    expect(lv(1)).toBeLessThan(lv(2));
    expect(lv(5)).toBe(lv(2));
  });
});

describe('タッグの 味方の データ（world/trainers/partners.ts）', () => {
  const sprites = new Set<string>([...TRAINER_SPRITES, ...NPC_SPRITES]);
  it('ハコベの 第1幕の タッグが ある', () => {
    expect(PARTNERS.hakobe_tag1?.name).toBe('ハコベ');
  });
  for (const p of PARTNER_LIST) {
    it(`${p.id}: 種族・レベル・絵・AI`, () => {
      expect(sprites.has(p.sprite), p.sprite).toBe(true);
      if (p.back) expect(sprites.has(p.back), p.back).toBe(true);
      expect([0, 1, 2, 3]).toContain(p.ai);
      for (const party of [p.party, ...Object.values(p.tiers ?? {})]) {
        expect(party.length).toBeGreaterThanOrEqual(1);
        for (const t of party) {
          expect(SPECIES[t.species], t.species).toBeTruthy();
          expect(t.level).toBeGreaterThanOrEqual(2);
          for (const id of t.moves ?? []) expect(MOVES[id], id).toBeTruthy();
          // 進化できる レベルを こえて 進化前の まま に しない
          for (const e of SPECIES[t.species].evo ?? []) if ('level' in e && e.level) expect(t.level, `${t.species} Lv${t.level}`).toBeLessThan(e.level);
        }
      }
      expect(trainerPartyFor(p, 99).length).toBeGreaterThanOrEqual(1);
    });
  }
});
