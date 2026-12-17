/**
 * 第 3 地方（トコハル）150 種・新特性 20 種・新技 25 種の統合テスト。
 * - データ整合性・171/171 タイプ網羅・種族値多様性・フォントグリフ・サイズ単調性
 * - 現行ゲーム内での全 150 種入手可能性（うつろいの遺跡・トコハルの裂け目大量発生・既存進化・バトル施設）
 * - 画像生成マニフェスト（tools/gen/tokoharuArt.ts）の整合性
 * - 新特性・新技の実戦闘エンジン動作検証
 */
import { describe, expect, it } from 'vitest';
import font from '../public/fonts/dotgothic16.json';
import { Battle } from '../src/battle/engine/battle';
import { ABILITIES } from '../src/data/abilities';
import { FACILITY_BANNED, FACILITY_DOUBLE_SETS, FACILITY_SETS, FACILITY_UBER_SETS } from '../src/data/facility';
import { MOVES } from '../src/data/moves';
import { MOVES_TOKOHARU } from '../src/data/movesTokoharu';
import { BIG_FRONT, SIZE_CLASS, SIZE_ORDER } from '../src/data/sizes';
import { ALL_SPECIES_LIST, SPECIES } from '../src/data/species';
import { TSUWAMONO_SPECIES_LIST } from '../src/data/speciesTsuwamono';
import { TSUWAMONO2_SPECIES_LIST } from '../src/data/speciesTsuwamono2';
import { NEW_ERA_SPECIES_LIST } from '../src/data/speciesNewEra';
import {
  TOKOHARU_BANNED_LEGENDS,
  TOKOHARU_DEX,
  TOKOHARU_LEGENDS,
  TOKOHARU_SPECIES_LIST,
  TOKOHARU_SUB_LEGENDS,
} from '../src/data/speciesTokoharu';
import {
  isTokoharuObtainable,
  TOKOHARU_BOX_LEGEND_FLOOR,
  TOKOHARU_MYTHICAL_FLOOR,
  TOKOHARU_RIFT_BASE_SPECIES,
  TOKOHARU_SUB_LEGEND_FLOOR,
} from '../src/data/tokoharuObtain';
import { TYPES } from '../src/data/types';
import { createMonster, type Monster } from '../src/game/monster';
import { floorEncounters } from '../src/game/utsuroi';
import { newSave } from '../src/save/save';
import { dailyTokoharuOutbreak, rollTokoharuOutbreak, todaysTokoharuOutbreak, tokoharuOutbreakLine } from '../src/world/outbreaks';
import { TOKOHARU_ART } from '../tools/gen/tokoharuArt';

const NEW_ABILITIES = [
  'dual_craft', 'thin_skin', 'first_guard', 'molt_escape', 'frost_venom',
  'steam_veil', 'rust_coat', 'stone_memory', 'iron_core', 'hazard_bloom',
  'late_bloom', 'bold_stance', 'clean_exit', 'mire_step', 'terrain_breaker',
  'star_charge', 'second_bloom', 'echo_guard', 'wind_keeper', 'deep_root',
] as const;

function mkMon(species: string, opts: {
  level?: number;
  ability?: string;
  moves?: string[];
  item?: string | null;
  nature?: string;
  evs?: Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>;
} = {}): Monster {
  const m = createMonster(species, opts.level ?? 50, {
    item: opts.item ?? null,
    nature: opts.nature ?? 'まじめ',
    evs: opts.evs ?? {},
    rng: () => 0.5,
    shinyChance: 0,
  });
  if (opts.ability) m.ability = opts.ability;
  if (opts.moves) {
    m.moves = opts.moves.map((id) => ({ id, pp: MOVES[id].pp, maxPp: MOVES[id].pp, ppUp: 0 }));
  }
  return m;
}

function fixedBattle(p: Monster[], e: Monster[], rngVal = 0.5): Battle {
  const b = new Battle({
    kind: 'trainer',
    playerName: 'テスト',
    player: p,
    enemy: e,
    aiLevel: 0,
    rng: () => rngVal,
  });
  b.start();
  return b;
}

describe('トコハル 150 種: データ整合性・多様性・タイプ完全網羅', () => {
  it('ちょうど 150 種（#233〜#382）で全種族 399 種、名前・図鑑・グリフ・サイズ単調性を満たす', () => {
    expect(TOKOHARU_SPECIES_LIST.length).toBe(150);
    expect(TOKOHARU_DEX.length).toBe(150);
    // トコハルの あとに つわもの 第1陣（#383〜#387）・第2陣（#388〜#393）・新環境 30 傑（#394〜#423）が つづく
    expect(ALL_SPECIES_LIST.length).toBe(399 + TSUWAMONO_SPECIES_LIST.length + TSUWAMONO2_SPECIES_LIST.length + NEW_ERA_SPECIES_LIST.length);

    const glyphs = new Set<string>([...font.chars]);

    TOKOHARU_SPECIES_LIST.forEach((s, idx) => {
      expect(s.num, s.id).toBe(233 + idx);
      expect(s.name, s.id).toMatch(/^[ァ-ヴー]{1,6}$/);
      expect(s.dex.category.endsWith('モンスター'), s.id).toBe(true);
      expect(s.dex.text.endsWith('。'), s.id).toBe(true);
      expect(s.art.length, s.id).toBeGreaterThanOrEqual(40);
      expect(s.art.includes("'"), s.id).toBe(false);
      for (const ch of s.name + s.dex.category + s.dex.text) {
        if (ch !== ' ') expect(glyphs.has(ch), `${s.id} glyph ${ch}`).toBe(true);
      }
      for (const e of s.evo ?? []) {
        const to = SPECIES[e.to];
        expect(to, `${s.id}->${e.to}`).toBeDefined();
        expect(to.prevo, `${e.to}.prevo`).toBe(s.id);
        expect(SIZE_ORDER.indexOf(SIZE_CLASS[to.id]), `${s.id}->${to.id} size`).toBeGreaterThanOrEqual(SIZE_ORDER.indexOf(SIZE_CLASS[s.id]));
      }
    });

    // 新特性 20 種・新技 25 種のグリフチェック
    for (const id of NEW_ABILITIES) {
      const a = ABILITIES[id];
      expect(a, id).toBeDefined();
      for (const ch of a.name + a.desc) {
        if (ch !== ' ') expect(glyphs.has(ch), `ability ${id} glyph ${ch}`).toBe(true);
      }
    }
    expect(MOVES_TOKOHARU.length).toBe(25);
    for (const m of MOVES_TOKOHARU) {
      expect(MOVES[m.id], m.id).toBeDefined();
      for (const ch of m.name + m.desc) {
        if (ch !== ' ') expect(glyphs.has(ch), `move ${m.id} glyph ${ch}`).toBe(true);
      }
    }
  });

  it('全単タイプ 18 種＋全複合タイプ 153 種（合計 171/171 通り）を最終進化で完全網羅する', () => {
    const fe = ALL_SPECIES_LIST.filter((s) => !s.evo || s.evo.length === 0);
    const mono = new Set(fe.filter((s) => s.types.length === 1).map((s) => s.types[0]));
    const dual = new Set(fe.filter((s) => s.types.length === 2).map((s) => [...s.types].sort().join('/')));
    for (const t of TYPES) expect(mono.has(t), `mono ${t}`).toBe(true);
    for (let i = 0; i < TYPES.length; i++) {
      for (let j = i + 1; j < TYPES.length; j++) {
        const k = [TYPES[i], TYPES[j]].sort().join('/');
        expect(dual.has(k), `dual ${k}`).toBe(true);
      }
    }
    expect(mono.size).toBe(18);
    expect(dual.size).toBe(153);
  });

  it('中速帯・低 HP・真の両刀・尖り強枠の多様性目標を満たす', () => {
    const fe = TOKOHARU_SPECIES_LIST.filter((s) => !s.evo || s.evo.length === 0);
    const midSpe = fe.filter((s) => s.base[5] >= 65 && s.base[5] <= 105).length;
    const lowHp = fe.filter((s) => s.base[0] <= 65).length;
    const mixed = fe.filter((s) => s.base[1] >= 80 && s.base[3] >= 80 && Math.abs(s.base[1] - s.base[3]) <= 22).length;
    expect(midSpe / fe.length).toBeGreaterThanOrEqual(0.5);
    expect(lowHp / fe.length).toBeGreaterThanOrEqual(0.25);
    expect(mixed / fe.length).toBeGreaterThanOrEqual(0.25);

    // 明確な強枠（高耐久・火力・高速を両立した尖り配分）が存在する
    const apexFastBulky = fe.filter((s) => s.base[0] >= 92 && s.base[2] >= 96 && s.base[5] >= 100);
    expect(apexFastBulky.length).toBeGreaterThanOrEqual(5);

    // 新特性 20 種すべてに最終進化の持ち主がいる
    for (const ab of NEW_ABILITIES) {
      expect(fe.some((s) => s.abilities.includes(ab) || s.hidden === ab), `FE user of ${ab}`).toBe(true);
    }
  });
});

describe('トコハル 150 種: 現行入手経路・バトル施設・画像生成マニフェスト', () => {
  it('150 種すべてが現行ゲーム内で入手可能（進化・うつろいの遺跡・トコハルの裂け目・深層）', () => {
    for (const s of TOKOHARU_SPECIES_LIST) {
      expect(isTokoharuObtainable(s.id), s.id).toBe(true);
    }
    expect(TOKOHARU_RIFT_BASE_SPECIES.length).toBeGreaterThanOrEqual(70);

    // うつろいの遺跡: 1F からトコハル野生が出現、30F/50F/60F で伝説・幻が出現
    const tokSet = new Set(TOKOHARU_DEX);
    const f1 = floorEncounters(42, 1, 'motikomi');
    expect(f1.some((e) => tokSet.has(e.species))).toBe(true);
    const f60 = floorEncounters(42, TOKOHARU_BOX_LEGEND_FLOOR, 'motikomi');
    expect(f60.some((e) => TOKOHARU_LEGENDS.includes(e.species))).toBe(true);
    expect(TOKOHARU_SUB_LEGEND_FLOOR).toBeLessThan(TOKOHARU_MYTHICAL_FLOOR);
    expect(TOKOHARU_MYTHICAL_FLOOR).toBeLessThan(TOKOHARU_BOX_LEGEND_FLOOR);

    // 日替わり「トコハルの裂け目」大量発生（証 8 こ以上 / クリア後のみ）
    const early = newSave('mihate');
    expect(todaysTokoharuOutbreak(early)).toBeNull();
    const post = newSave('mihate');
    post.flags.mh_game_clear = true;
    const ob = todaysTokoharuOutbreak(post);
    expect(ob).not.toBeNull();
    expect(tokSet.has(ob!.species)).toBe(true);
    expect(rollTokoharuOutbreak(ob, ob!.place, () => 0.1)?.species).toBe(ob!.species);
    expect(rollTokoharuOutbreak(ob, ob!.place, () => 0.99)).toBeNull();
    expect(tokoharuOutbreakLine(post)).toContain(SPECIES[ob!.species].name);
    expect(dailyTokoharuOutbreak(10)).toEqual(dailyTokoharuOutbreak(10));
  });

  it('バトル施設: 看板伝説・幻 6 種は禁止、四季の準伝説 4 種は通常出撃可、34 構成を収録', () => {
    for (const id of TOKOHARU_BANNED_LEGENDS) expect(FACILITY_BANNED).toContain(id);
    for (const id of TOKOHARU_SUB_LEGENDS) expect(FACILITY_BANNED).not.toContain(id);
    const tokSet = new Set(TOKOHARU_DEX);
    expect(FACILITY_SETS.filter((s) => tokSet.has(s.species)).length).toBeGreaterThanOrEqual(20);
    expect(FACILITY_DOUBLE_SETS.filter((s) => tokSet.has(s.species)).length).toBeGreaterThanOrEqual(6);
    expect(FACILITY_UBER_SETS.filter((s) => tokSet.has(s.species)).length).toBeGreaterThanOrEqual(6);
  });

  it('画像生成マニフェスト（TOKOHARU_ART）は 150 種完備・既存進化 10 種に prevoArt 付き・BIG_FRONT 登録済み', () => {
    expect(TOKOHARU_ART.length).toBe(150);
    const withPrevoArt = TOKOHARU_ART.filter((e) => !!e.prevoArt);
    expect(withPrevoArt.length).toBe(10);
    for (const id of TOKOHARU_LEGENDS) {
      expect(BIG_FRONT).toContain(id);
    }
  });
});

describe('トコハル新特性 20 種・新技 25 種: 実戦闘エンジン検証', () => {
  it('りょうとうづかい（dual_craft）: 物理と特殊を交互に出すと 2 発目のダメージが増える', () => {
    const a1 = mkMon('takiwatari', { ability: 'dual_craft', moves: ['mizukiri_yaiba', 'oonami_zabun'] });
    const d1 = mkMon('nebukuro', { ability: 'thick_fat', moves: ['isami_mai'] });
    const b1 = fixedBattle([a1], [d1]);
    // 1 ターン目: 物理 → 2 ターン目: 特殊（1.3 倍）
    b1.submit({ kind: 'move', slot: 0 });
    const hpBefore1 = b1.enemy!.mon.hp;
    b1.submit({ kind: 'move', slot: 1 });
    const dmgAlt = hpBefore1 - b1.enemy!.mon.hp;

    // 比較: 1 ターン目から特殊のみ（特性ボーナスなし）
    const a2 = mkMon('takiwatari', { ability: 'torrent', moves: ['mizukiri_yaiba', 'oonami_zabun'] });
    const d2 = mkMon('nebukuro', { ability: 'thick_fat', moves: ['isami_mai'] });
    const b2 = fixedBattle([a2], [d2]);
    const hpBefore2 = b2.enemy!.mon.hp;
    b2.submit({ kind: 'move', slot: 1 });
    const dmgBase = hpBefore2 - b2.enemy!.mon.hp;
    expect(dmgBase).toBeGreaterThan(0);
    expect(dmgAlt).toBeGreaterThan(dmgBase);
  });

  it('うすかわ（thin_skin）と いのちのかけひき（inochi_kakehiki）: 最大 HP が低いほど高威力になる', () => {
    const smallA = mkMon('kamakaze', { ability: 'thin_skin', moves: ['inochi_kakehiki'] });
    const bigA = mkMon('harukaze', { ability: 'wind_keeper', moves: ['isami_mai'] });
    const bA = fixedBattle([smallA], [bigA]);
    const hpA = bA.enemy!.mon.hp;
    bA.submit({ kind: 'move', slot: 0 });
    const dmgBoosted = hpA - bA.enemy!.mon.hp;

    const smallB = mkMon('kamakaze', { ability: 'technician', moves: ['inochi_kakehiki'] });
    const bigB = mkMon('harukaze', { ability: 'wind_keeper', moves: ['isami_mai'] });
    const bB = fixedBattle([smallB], [bigB]);
    const hpB = bB.enemy!.mon.hp;
    bB.submit({ kind: 'move', slot: 0 });
    const dmgNoThin = hpB - bB.enemy!.mon.hp;

    expect(dmgNoThin).toBeGreaterThan(0);
    expect(dmgBoosted).toBeGreaterThan(dmgNoThin);
  });

  it('うつせみ（molt_escape）: 致死ダメージを HP1 で耐えて控えと交代する', () => {
    const p1 = mkMon('utsusemi', { ability: 'molt_escape', moves: ['isami_mai'] });
    const p2 = mkMon('monorisu', { ability: 'sturdy', moves: ['ukiishi_wana'] });
    const foe = mkMon('enryuu', { ability: 'flame_body', moves: ['shakunetsu_hou'], evs: { spa: 252, spe: 252 }, nature: 'おくびょう' });
    const b = fixedBattle([p1, p2], [foe]);
    b.submit({ kind: 'move', slot: 0 });
    if (b.phase === 'pivot') b.submitSwitch(1);
    expect(p1.hp).toBe(1);
    expect(b.player!.mon.species).toBe('monorisu');
  });

  it('みずけむり（steam_veil）と こだまがえし（echo_guard）: 対象技を吸収してとくこう +1', () => {
    const f = mkMon('funtou', { ability: 'steam_veil', moves: ['isami_mai'] });
    const w = mkMon('takiwatari', { ability: 'torrent', moves: ['oonami_zabun'] });
    const b1 = fixedBattle([f], [w]);
    const hp = b1.player!.mon.hp;
    b1.submit({ kind: 'move', slot: 0 });
    expect(b1.player!.mon.hp).toBe(hp);
    expect(b1.player!.boosts.spa).toBe(1);

    const k = mkMon('kagefumi', { ability: 'echo_guard', moves: ['isami_mai'] });
    const s = mkMon('oobora', { ability: 'sturdy', moves: ['hibikiwataru_koe'] });
    const b2 = fixedBattle([k], [s]);
    const hp2 = b2.player!.mon.hp;
    b2.submit({ kind: 'move', slot: 0 });
    expect(b2.player!.mon.hp).toBe(hp2);
    expect(b2.player!.boosts.spa).toBe(1);
  });

  it('さびつき（rust_coat）と ぬかるみあし（mire_step）: 接触で防御↓・攻撃命中で素早さ↑リセット＆↓', () => {
    const rust = mkMon('sabikabuto', { ability: 'rust_coat', moves: ['ukiishi_wana'] });
    const atk = mkMon('morikobu', { ability: 'bold_stance', moves: ['mizukiri_yaiba'] });
    const b1 = fixedBattle([rust], [atk]);
    b1.submit({ kind: 'move', slot: 0 });
    expect(b1.enemy!.boosts.def).toBe(-1);
    expect(b1.enemy!.boosts.spe).toBe(-1);

    const mire = mkMon('kagedoro', { ability: 'mire_step', moves: ['ooyure'] });
    const fast = mkMon('monorisu', { ability: 'sturdy', moves: ['isami_mai'] });
    const b2 = fixedBattle([mire], [fast]);
    b2.enemy!.boosts.spe = 2;
    b2.submit({ kind: 'move', slot: 0 });
    expect(b2.enemy!.boosts.spe).toBe(-1);
  });

  it('いしのきおく（stone_memory）: ひんしの味方がいると 与えるダメージも増える', () => {
    const run = (allyFainted: boolean): number => {
      const me = mkMon('iwamori', { ability: 'stone_memory', moves: ['ooyure'] });
      const ally = mkMon('monorisu', { ability: 'sturdy', moves: ['isami_mai'] });
      if (allyFainted) ally.hp = 0;
      const foe = mkMon('magatetsu', { ability: 'iron_core', moves: ['ukiishi_wana'] });
      const b = fixedBattle([me, ally], [foe]);
      const hp = b.enemy!.mon.hp;
      b.submit({ kind: 'move', slot: 0 });
      return hp - b.enemy!.mon.hp;
    };
    const base = run(false);
    expect(base).toBeGreaterThan(0);
    expect(run(true)).toBeGreaterThan(base);
  });

  it('ひきぎわ（clean_exit）: 交代技で出る味方のステルスロックを 1 回防ぐ', () => {
    const p1 = mkMon('usuhane', { ability: 'clean_exit', moves: ['nukegara_gaeri'] });
    const p2 = mkMon('kagariga', { ability: 'blaze', moves: ['hinoko_bashiri'] });
    const foe = mkMon('monorisu', { ability: 'sturdy', moves: ['isami_mai'] });
    const b = fixedBattle([p1, p2], [foe]);
    b.sides[0].hazards.rocks = true;
    const maxP2 = p2.hp;
    b.submit({ kind: 'move', slot: 0 });
    if (b.phase === 'pivot') b.submitSwitch(1);
    expect(b.player!.mon.species).toBe('kagariga');
    // ステルスロック（炎虫 4 倍弱点）を防いで満タンで着地する
    expect(b.player!.mon.hp).toBe(maxP2);
  });

  it('かざむきがえし・にわくずし・いしぼとけのろい・すいぎんシャワーが仕様通りに動作する', () => {
    // かざむきがえし: ステルスロックを相手側へ入れ替える
    const sw1 = mkMon('kazechidori', { ability: 'wind_keeper', moves: ['kazamuki_gaeshi'] });
    const sw2 = mkMon('monorisu', { ability: 'sturdy', moves: ['isami_mai'] });
    const bSwap = fixedBattle([sw1], [sw2]);
    bSwap.sides[0].hazards.rocks = true;
    bSwap.submit({ kind: 'move', slot: 0 });
    expect(bSwap.sides[0].hazards.rocks).toBeFalsy();
    expect(bSwap.sides[1].hazards.rocks).toBe(true);

    // にわくずし: フィールドを破壊する
    const brk = mkMon('raichie', { ability: 'terrain_breaker', moves: ['niwa_kuzushi'] });
    const tgt = mkMon('monorisu', { ability: 'sturdy', moves: ['isami_mai'] });
    const bTer = fixedBattle([brk], [tgt]);
    bTer.field.terrain = { id: 'electric', turns: 5 };
    bTer.submit({ kind: 'move', slot: 0 });
    expect(bTer.field.terrain).toBeNull();

    // いしぼとけのろい: 相手のプラス能力上昇を 1 段階ずつ削る
    const cur = mkMon('sekihime', { ability: 'stone_memory', moves: ['ishibotoke_noroi'] });
    const bCur = fixedBattle([cur], [mkMon('monorisu', { ability: 'sturdy', moves: ['gacchiri_guard'] })]);
    bCur.enemy!.boosts.atk = 2;
    bCur.enemy!.boosts.def = 2;
    // 防御されないターンに検証（相手の技は isami_mai にしない: atk+2 されるため）
    const bCur2 = fixedBattle([mkMon('sekihime', { ability: 'stone_memory', moves: ['ishibotoke_noroi'] })], [mkMon('monorisu', { ability: 'sturdy', moves: ['ukiishi_wana'] })]);
    bCur2.enemy!.boosts.atk = 2;
    bCur2.enemy!.boosts.def = 2;
    bCur2.submit({ kind: 'move', slot: 0 });
    expect(bCur2.enemy!.boosts.atk).toBe(1);
    expect(bCur2.enemy!.boosts.def).toBe(1);

    // すいぎんシャワー: はがねタイプにも無効にならずダメージが通る
    const corr = mkMon('sabikabuto', { ability: 'rust_coat', moves: ['suigin_shower'] });
    const steel = mkMon('magatetsu', { ability: 'iron_core', moves: ['ukiishi_wana'] });
    const bCorr = fixedBattle([corr], [steel]);
    const hpSt = bCorr.enemy!.mon.hp;
    bCorr.submit({ kind: 'move', slot: 0 });
    expect(bCorr.enemy!.mon.hp).toBeLessThan(hpSt);
  });

  it('みきりステップ（mikiri_step）: すばやさ +1 しつつ先制攻撃を受け流す', () => {
    const m = mkMon('ryuuken', { ability: 'bold_stance', moves: ['mikiri_step'] });
    const prio = mkMon('kagariga', { ability: 'blaze', moves: ['hinoko_bashiri'] });
    const b = fixedBattle([m], [prio]);
    const hpM = b.player!.mon.hp;
    b.submit({ kind: 'move', slot: 0 });
    expect(b.player!.mon.hp).toBe(hpM);
    expect(b.player!.boosts.spe).toBe(1);
  });
});
