/**
 * 新環境 30 傑（#394〜#423）・新特性 9 種・新技 14 種の統合テスト。
 * - データ整合性・名前重複ゼロ・フォントグリフ・スプライト存在・うつろいの遺跡 60 階出現・施設セット合法性
 * - 全新特性・全新技の実戦闘エンジン動作検証
 */
import { describe, expect, it } from 'vitest';
import font from '../public/fonts/dotgothic16.json';
import { Battle } from '../src/battle/engine/battle';
import { ABILITIES } from '../src/data/abilities';
import { FACILITY_BANNED, FACILITY_DOUBLE_SETS, FACILITY_SETS } from '../src/data/facility';
import { NEW_ERA_FACILITY_DOUBLE_SETS, NEW_ERA_FACILITY_SETS } from '../src/data/facilityNewEra';
import { canLearnTm, eggMovesOf, learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { MOVES_NEW_ERA } from '../src/data/movesNewEra';
import { NATURES } from '../src/data/natures';
import { SIZE_CLASS } from '../src/data/sizes';
import { ALL_SPECIES_LIST, SPECIES } from '../src/data/species';
import { NEW_ERA_DEX, NEW_ERA_SPECIES_LIST } from '../src/data/speciesNewEra';
import { createMonster, type Monster } from '../src/game/monster';
import { floorEncounters, NEW_ERA_FLOOR, UTSUROI_RULES } from '../src/game/utsuroi';

const NEW_ABILITIES = [
  'purifying_flame', 'golden_guard', 'earth_eater', 'gravity_field',
  'contrary', 'disguise', 'magic_bounce', 'infiltrator', 'protean',
] as const;

const PUBLIC = new Set(Object.keys(import.meta.glob('../public/sprites/**/*.png')).map((k) => k.replace('../', '')));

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

describe('新環境 30 傑（#394〜#423）: データ整合性・絵・遺跡・施設', () => {
  it('30 種すべて #394〜#423、名前重複ゼロ、グリフ・特性・習得技・種族値が整っている', () => {
    expect(NEW_ERA_SPECIES_LIST.length).toBe(30);
    expect(NEW_ERA_DEX.length).toBe(30);

    const glyphs = new Set<string>([...font.chars]);
    const existingNames = new Set(ALL_SPECIES_LIST.filter((s) => !NEW_ERA_DEX.includes(s.id)).map((s) => s.name));
    const seenNewNames = new Set<string>();

    NEW_ERA_SPECIES_LIST.forEach((s, i) => {
      expect(s.num, s.id).toBe(394 + i);
      expect(SPECIES[s.id]).toBe(s);
      expect(existingNames.has(s.name), `${s.id} ${s.name} overlaps existing`).toBe(false);
      expect(seenNewNames.has(s.name), `${s.id} ${s.name} duplicate`).toBe(false);
      seenNewNames.add(s.name);
      expect(s.name, s.id).toMatch(/^[ァ-ヴー]{1,6}$/);
      expect(s.dex.category.endsWith('モンスター'), s.id).toBe(true);
      expect(s.dex.text.endsWith('。'), s.id).toBe(true);
      expect(s.art.includes("'"), s.id).toBe(false);
      expect(FACILITY_BANNED.includes(s.id), `${s.id} must be ranked-legal`).toBe(false);
      const bst = s.base.reduce((a, x) => a + x, 0);
      expect(bst, s.id).toBeLessThanOrEqual(600);
      expect(bst, s.id).toBeGreaterThanOrEqual(400);

      for (const ch of s.name + s.dex.category + s.dex.text) {
        if (ch !== ' ') expect(glyphs.has(ch), `${s.id} glyph ${ch}`).toBe(true);
      }
      for (const a of [...s.abilities, ...(s.hidden ? [s.hidden] : [])]) {
        expect(ABILITIES[a], `${s.id} ability ${a}`).toBeDefined();
      }
      for (const [, mv] of learnsetOf(s)) {
        expect(MOVES[mv], `${s.id} move ${mv}`).toBeDefined();
      }
      expect(eggMovesOf(s).length, s.id).toBeGreaterThanOrEqual(4);
      for (const mv of eggMovesOf(s)) {
        expect(MOVES[mv], `${s.id} egg ${mv}`).toBeDefined();
      }
    });

    for (const id of NEW_ABILITIES) {
      const a = ABILITIES[id];
      expect(a, id).toBeDefined();
      for (const ch of a.name + a.desc) {
        if (ch !== ' ') expect(glyphs.has(ch), `ability ${id} glyph ${ch}`).toBe(true);
      }
    }
    expect(MOVES_NEW_ERA.length).toBe(14);
    for (const m of MOVES_NEW_ERA) {
      expect(MOVES[m.id], m.id).toBeDefined();
      for (const ch of m.name + m.desc) {
        if (ch !== ' ') expect(glyphs.has(ch), `move ${m.id} glyph ${ch}`).toBe(true);
      }
    }
  });

  it('全 30 種の戦闘スプライト（正面・背面）と連れ歩きスプライトが揃っている', () => {
    for (const id of NEW_ERA_DEX) {
      for (const f of [
        `public/sprites/monsters/${id}_front.png`,
        `public/sprites/monsters/${id}_back.png`,
        `public/sprites/follow/${id}.png`,
      ]) {
        expect(PUBLIC.has(f), f).toBe(true);
      }
      expect(SIZE_CLASS[id], id).toBeDefined();
    }
  });

  it('うつろいの遺跡 60 階から新環境枠が出現し、59 階までは出ない', () => {
    const seen = new Set<string>();
    for (const rule of UTSUROI_RULES) {
      for (let k = 0; k < 400; k++) {
        const below = floorEncounters(k * 37 + 11, NEW_ERA_FLOOR - 1, rule);
        expect(below.some((e) => NEW_ERA_DEX.includes(e.species)), `${rule} ${k}`).toBe(false);
        const at = floorEncounters(k * 37 + 11, NEW_ERA_FLOOR, rule).filter((e) => NEW_ERA_DEX.includes(e.species));
        expect(at.length, `${rule} ${k}`).toBe(1);
        seen.add(at[0].species);
      }
    }
    expect([...seen].sort()).toEqual([...NEW_ERA_DEX].sort());
  });

  it('バトル施設（シングル 30 ＋ダブル 10）のセットがすべて合法で登録されている', () => {
    for (const set of [...NEW_ERA_FACILITY_SETS, ...NEW_ERA_FACILITY_DOUBLE_SETS]) {
      const sp = SPECIES[set.species];
      expect(sp, set.species).toBeDefined();
      const can = new Set([...learnsetOf(sp).map(([, m]) => m), ...eggMovesOf(sp)]);
      for (const mv of set.moves) {
        expect(can.has(mv) || canLearnTm(sp, mv), `${set.species} cannot learn ${mv}`).toBe(true);
      }
      expect([...sp.abilities, sp.hidden]).toContain(set.ability);
      expect(Object.values(NATURES).some((n) => n.name === set.nature), set.nature).toBe(true);
    }
    for (const set of NEW_ERA_FACILITY_SETS) expect(FACILITY_SETS).toContain(set);
    for (const set of NEW_ERA_FACILITY_DOUBLE_SETS) expect(FACILITY_DOUBLE_SETS).toContain(set);
  });
});

describe('新特性・新技の実戦闘エンジン動作', () => {
  it('purifying_flame（きよめのほのお）は状態異常を無効化しゴースト技を半減する', () => {
    const a = mkMon('akemiko', { ability: 'purifying_flame', moves: ['hitoyasumi'] });
    const b1 = mkMon('ougonki', { ability: 'clear_body', moves: ['shibire_nami'] });
    const bat = fixedBattle([a], [b1]);
    bat.submit({ kind: 'move', slot: 0 });
    expect(bat.player!.mon.status).toBeNull();

    // ゴースト技半減比較（purifying_flame vs magic_guard）
    const batA = fixedBattle(
      [mkMon('akemiko', { ability: 'purifying_flame', moves: ['hitoyasumi'] })],
      [mkMon('ougonki', { ability: 'clear_body', moves: ['obake_dama'] })],
    );
    const batB = fixedBattle(
      [mkMon('akemiko', { ability: 'magic_guard', moves: ['hitoyasumi'] })],
      [mkMon('ougonki', { ability: 'clear_body', moves: ['obake_dama'] })],
    );
    batA.submit({ kind: 'move', slot: 0 });
    batB.submit({ kind: 'move', slot: 0 });
    const dmgPurify = batA.player!.stats.hp - batA.player!.mon.hp;
    const dmgNormal = batB.player!.stats.hp - batB.player!.mon.hp;
    expect(dmgNormal).toBeGreaterThan(0);
    expect(dmgPurify).toBeLessThan(dmgNormal * 0.6);
  });

  it('golden_guard（こがねのまもり）は相手の変化技を完全無効化する', () => {
    const p = mkMon('ougonki', { ability: 'golden_guard', moves: ['giniro_beam'] });
    const e = mkMon('torikabu', { ability: 'regenerator', moves: ['yurameku_hidama'] });
    const bat = fixedBattle([p], [e]);
    bat.submit({ kind: 'move', slot: 0 });
    expect(bat.player!.mon.status).toBeNull();
  });

  it('earth_eater（どしょく）はじめん技を無効化して HP を 1/4 回復する', () => {
    const p2 = mkMon('bakugan', { ability: 'earth_eater', moves: ['hitoyasumi'] });
    p2.hp = Math.floor(p2.hp / 2);
    const before2 = p2.hp;
    const bat2 = fixedBattle([p2], [mkMon('tsundora', { ability: 'thick_fat', moves: ['ooyure'] })]);
    bat2.submit({ kind: 'move', slot: 0 });
    expect(bat2.player!.mon.hp).toBeGreaterThan(before2);
  });

  it('gravity_field（じゅうりょくば）は登場時に重力を張り、ひこう・うかぶからだにじめん技が当たる', () => {
    const p = mkMon('banjaku', { ability: 'gravity_field', moves: ['daichi_unari'] });
    const e = mkMon('kurageno', { ability: 'levitate', moves: ['isami_mai'] });
    const bat = fixedBattle([p], [e]);
    expect(bat.field.gravity).toBe(5);
    const hpBefore = bat.enemy!.mon.hp;
    bat.submit({ kind: 'move', slot: 0 });
    expect(bat.enemy!.mon.hp).toBeLessThan(hpBefore);
    expect(bat.field.gravity).toBe(4);

    // ひこうタイプにもじめん技が通る
    const p2 = mkMon('banjaku', { ability: 'gravity_field', moves: ['daichi_unari'] });
    const e2 = mkMon('wadatsumi', { ability: 'unaware', moves: ['isami_mai'] });
    const bat2 = fixedBattle([p2], [e2]);
    const hpBefore2 = bat2.enemy!.mon.hp;
    bat2.submit({ kind: 'move', slot: 0 });
    expect(bat2.enemy!.mon.hp).toBeLessThan(hpBefore2);
  });

  it('contrary（あまのじゃく）は kusabana_arashi / gyakufuu_kairiki / intimidate のランク変化を反転させる', () => {
    const p = mkMon('sakamaki', { ability: 'contrary', moves: ['kusabana_arashi'] });
    const e = mkMon('wadatsumi', { ability: 'intimidate', moves: ['isami_mai'] });
    const bat = fixedBattle([p], [e]);
    expect(bat.player!.boosts.atk).toBe(1);
    bat.submit({ kind: 'move', slot: 0 });
    expect(bat.player!.boosts.spa).toBe(2);

    const g = mkMon('gouriki', { ability: 'contrary', moves: ['gyakufuu_kairiki'] });
    const d = mkMon('wadatsumi', { ability: 'unaware', moves: ['isami_mai'] });
    const bat2 = fixedBattle([g], [d]);
    bat2.submit({ kind: 'move', slot: 0 });
    expect(bat2.player!.boosts.atk).toBe(1);
    expect(bat2.player!.boosts.def).toBe(1);
  });

  it('disguise（ばけのかわ）は初撃を 1/8 削りで防ぎ、連続技は 2 発目以降が通る', () => {
    const p = mkMon('tsukumobina', { ability: 'disguise', moves: ['isami_mai'] });
    const e = mkMon('kokuyou', { ability: 'unaware', moves: ['mochimono_otoshi'] });
    const bat = fixedBattle([p], [e]);
    const maxHp = bat.player!.stats.hp;
    bat.submit({ kind: 'move', slot: 0 });
    expect(bat.player!.mon.hp).toBe(maxHp - Math.floor(maxHp / 8));

    // 連続技（レンブキ skill_link + iwadama_rensha）は 1 発目で皮を割り 2〜5 発目が入る
    const p2 = mkMon('tsukumobina', { ability: 'disguise', moves: ['isami_mai'] });
    const e2 = mkMon('renbuki', { ability: 'skill_link', moves: ['iwadama_rensha'] });
    const bat2 = fixedBattle([p2], [e2]);
    const maxHp2 = bat2.player!.stats.hp;
    bat2.submit({ kind: 'move', slot: 0 });
    expect(bat2.player!.mon.hp).toBeLessThan(maxHp2 - Math.floor(maxHp2 / 8));
  });

  it('magic_bounce（マジックミラー）はステルスロックを跳ね返す', () => {
    const p = mkMon('yatatori', { ability: 'magic_bounce', moves: ['hane_tatamu'] });
    const e = mkMon('kokuyou', { ability: 'unaware', moves: ['ukiishi_wana'] });
    const bat = fixedBattle([p], [e]);
    bat.submit({ kind: 'move', slot: 0 });
    expect(bat.sides[0].hazards.rocks).toBe(false);
    expect(bat.sides[1].hazards.rocks).toBe(true);
  });

  it('infiltrator（すりぬけ）はみがわりを貫通して本体にダメージを与える', () => {
    const p = mkMon('mukuroryu', { ability: 'infiltrator', moves: ['obake_dama'] });
    const e = mkMon('sasorion', { ability: 'hyper_cutter', moves: ['isami_mai'] });
    const bat = fixedBattle([p], [e]);
    bat.enemy!.v.subHp = 50;
    const hpBefore = bat.enemy!.mon.hp;
    bat.submit({ kind: 'move', slot: 0 });
    expect(bat.enemy!.mon.hp).toBeLessThan(hpBefore);
    expect(bat.enemy!.v.subHp).toBe(50);
  });

  it('protean（へんげんじざい）は技使用直前に自身のタイプを変化させる', () => {
    const p = mkMon('irodori', { ability: 'protean', moves: ['reiki_beam'] });
    const e = mkMon('wadatsumi', { ability: 'unaware', moves: ['isami_mai'] });
    const bat = fixedBattle([p], [e]);
    bat.submit({ kind: 'move', slot: 0 });
    expect(bat.player!.types).toEqual(['ice']);
  });

  it('wakaba_slash（グラススライダー相当）はグラスフィールド下で先制(+1)になる', () => {
    const p = mkMon('aogane', { ability: 'grassy_surge', moves: ['wakaba_slash'], evs: {} });
    const e = mkMon('mukuroryu', { ability: 'clear_body', moves: ['obake_dama'], evs: { spe: 252 } });
    const bat = fixedBattle([p], [e]);
    expect(bat.field.terrain?.id).toBe('grassy');
    const eHpBefore = bat.enemy!.mon.hp;
    const evs = bat.submit({ kind: 'move', slot: 0 });
    expect(bat.enemy!.mon.hp).toBeLessThan(eHpBefore);
    const msgs = evs.filter((ev): ev is { t: 'msg'; text: string } => ev.t === 'msg').map((ev) => ev.text);
    const idxA = msgs.findIndex((l) => l.includes('わかばスラッシュ'));
    const idxM = msgs.findIndex((l) => l.includes('おばけだま'));
    expect(idxA).toBeGreaterThanOrEqual(0);
    expect(idxA).toBeLessThan(idxM);
  });

  it('kara_yaburi（からをやぶる）＋しろいハーブでA/C/S+2のままB/D低下を戻す', () => {
    const p = mkMon('sazaeki', { ability: 'sturdy', item: 'white_herb', moves: ['kara_yaburi'] });
    const e = mkMon('wadatsumi', { ability: 'unaware', moves: ['isami_mai'] });
    const bat = fixedBattle([p], [e]);
    bat.submit({ kind: 'move', slot: 0 });
    expect(bat.player!.boosts.atk).toBe(2);
    expect(bat.player!.boosts.spa).toBe(2);
    expect(bat.player!.boosts.spe).toBe(2);
    expect(bat.player!.boosts.def).toBe(0);
    expect(bat.player!.boosts.spd).toBe(0);
    expect(bat.player!.mon.item).toBeNull();
  });

  it('yamiyo_mai（やみよのまい）は攻撃>特攻なら物理、特攻>=攻撃なら特殊として計算する', () => {
    const physNue = mkMon('nuegami', { ability: 'adaptability', nature: 'いじっぱり', evs: { atk: 252 }, moves: ['yamiyo_mai'] });
    const specNue = mkMon('nuegami', { ability: 'adaptability', nature: 'ひかえめ', evs: { spa: 252 }, moves: ['yamiyo_mai'] });
    const batP = fixedBattle([physNue], [mkMon('wadatsumi', { ability: 'unaware', evs: { def: 252 }, moves: ['hitoyasumi'] })]);
    const batS = fixedBattle([specNue], [mkMon('wadatsumi', { ability: 'unaware', evs: { def: 252 }, moves: ['hitoyasumi'] })]);
    batP.submit({ kind: 'move', slot: 0 });
    batS.submit({ kind: 'move', slot: 0 });
    const dmgP = batP.enemy!.stats.hp - batP.enemy!.mon.hp;
    const dmgS = batS.enemy!.stats.hp - batS.enemy!.mon.hp;
    expect(dmgS).toBeGreaterThan(dmgP * 1.4);
  });

  it('sniper＋itten_nerai は確定急所で 2.25 倍ダメージを叩き出す', () => {
    const sniperY = mkMon('yabusame', { ability: 'sniper', moves: ['itten_nerai'] });
    const normY = mkMon('yabusame', { ability: 'swift_swim', moves: ['itten_nerai'] });
    const batS = fixedBattle([sniperY], [mkMon('shikkui', { ability: 'thick_fat', moves: ['hitoyasumi'] })]);
    const batN = fixedBattle([normY], [mkMon('shikkui', { ability: 'thick_fat', moves: ['hitoyasumi'] })]);
    batS.submit({ kind: 'move', slot: 0 });
    batN.submit({ kind: 'move', slot: 0 });
    const dmgS = batS.enemy!.stats.hp - batS.enemy!.mon.hp;
    const dmgN = batN.enemy!.stats.hp - batN.enemy!.mon.hp;
    expect(dmgS).toBeGreaterThan(dmgN * 1.4);
  });
});
