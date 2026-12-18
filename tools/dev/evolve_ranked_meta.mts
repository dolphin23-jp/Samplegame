/**
 * ゼロバイアス進化的ランクメタ・シミュレーター（最終進化限定・AI4 6→3 スイスドロー方式）。
 *
 * 目的:
 * - 人間が設定した「採用重み」を完全に排除し、全最終進化（禁止伝説 12 種除く）を
 *   フラットな初期プール（Gen 0）からスタートさせる。
 * - 各世代で Elo 帯別スイスドロー対戦（AI4・6→3 見せ合い）を行い、
 *   1) エリート保存（上位 15%）
 *   2) 上位構築の派生クローン＆型微修正・1枠入替（35%）
 *   3) 上位コア同士の交叉（30%）
 *   4) 逆頻度ワイルドカード（低採用種族の再投入 10%）＋対 Top12 アンチメタ自動構築（10%）
 *   によって世代交代（Gen 0 → Gen 8）を回す。
 * - 「本当に強いから増えた」モンスター・型・構築が自然発生する環境を観察・検証する。
 *
 * 実行方法:
 *   npx rolldown tools/dev/evolve_ranked_meta.mts --platform=node --format=esm -o /tmp/evolve_meta.mjs
 *   node /tmp/evolve_meta.mjs --state /tmp/evolve_state.json --from 0 --to 4
 *   node /tmp/evolve_meta.mjs --state /tmp/evolve_state.json --from 5 --to 8
 *   node /tmp/evolve_meta.mjs --state /tmp/evolve_state.json --report
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';
import { simulateBattle } from '../../src/battle/engine/sim';
import { FACILITY_BANNED, formatSetEvs, resolveSetEvs, type EvSpread } from '../../src/data/facility';
import { ITEM_LIST, ITEMS } from '../../src/data/items';
import { canLearnTm, effPower, eggMovesOf, learnsetOf } from '../../src/data/learnsets';
import { MOVES } from '../../src/data/moves';
import { RANKED_EMPIRICAL_RATINGS } from '../../src/data/rankedRatings';
import { RANKED_SPECIES_STATS } from '../../src/data/rankedSimStats';
import { ALL_RANKED_TEAMS, RANKED_SAMPLE_PARTIES, type RankedMember, type RankedOpponentTeam } from '../../src/data/rankedTeams';
import type { MoveData, SpeciesData, Stats } from '../../src/data/schema';
import { ALL_SPECIES_LIST, SPECIES } from '../../src/data/species';
import { effectiveness, TYPES, type TypeId } from '../../src/data/types';
import { monsterFromSet, seededRng } from '../../src/game/facility';
import { buildSampleRoster, selectCpuThree } from '../../src/game/ranked';

// =============================================================================
// 1. 最終進化プール ＆ 合法技プール
// =============================================================================
const BANNED_SET = new Set(FACILITY_BANNED);
const TM_MOVE_IDS: readonly string[] = [
  ...new Set(ITEM_LIST.map((i) => i.tmMove).filter((id): id is string => !!id && !!MOVES[id])),
];

const FINAL_EVO_SPECIES: readonly SpeciesData[] = ALL_SPECIES_LIST.filter(
  (sp) => !BANNED_SET.has(sp.id) && (!sp.evo || sp.evo.length === 0),
);
const FINAL_EVO_IDS: readonly string[] = FINAL_EVO_SPECIES.map((s) => s.id);

const LEGAL_MOVES_CACHE = new Map<string, MoveData[]>();
function legalMovesOf(sp: SpeciesData): MoveData[] {
  const cached = LEGAL_MOVES_CACHE.get(sp.id);
  if (cached) return cached;
  const set = new Set<string>();
  for (const [, id] of learnsetOf(sp)) set.add(id);
  for (const id of eggMovesOf(sp)) set.add(id);
  for (const id of TM_MOVE_IDS) {
    if (canLearnTm(sp, id)) set.add(id);
  }
  const out: MoveData[] = [];
  for (const id of set) {
    const m = MOVES[id];
    if (!m || m.doubles || m.special === 'struggle' || m.special === 'ohko') continue;
    out.push(m);
  }
  LEGAL_MOVES_CACHE.set(sp.id, out);
  return out;
}

function legalAbilitiesOf(sp: SpeciesData): string[] {
  const out = [...sp.abilities];
  if (sp.hidden && !out.includes(sp.hidden)) out.push(sp.hidden);
  return out;
}

// =============================================================================
// 2. 汎用スマート型ジェネレーター ＆ 変異オペレーター（全最終進化に平等適用）
// =============================================================================
const NON_BATTLE_ABILITIES = new Set(['pickup', 'run_away']);

const PIVOT_MOVES = new Set(['hirahira_gaeri', 'inazuma_gaeri', 'kururin_turn', 'sutezerifu']);
const RECOVERY_MOVES = new Set([
  'hitoyasumi', 'hane_tatamu', 'tsukiyo_iyashi', 'hinata_gochisou', 'koke_no_futon',
]);
const HAZARD_MOVES = new Set(['ukiishi_wana', 'doku_togemaki', 'nebaneba_ami', 'hibiware_no_chi']);
const SCREEN_MOVES = new Set(['kagami_tobari', 'nijiiro_tobari']);
const STRONG_STATUS_MOVES = new Set([
  'yurameku_hidama', 'shibire_nami', 'nenne_kona', 'mouichido', 'migawari_ningyou',
  'gacchiri_guard', 'sakasama_heya', 'omori_juuryoku', 'suitori_tane', 'moudoku_shizuku',
  'torikaekko', 'sora_souji', 'oiharai_koe', 'nemuke_sasoi',
]);

type RoleId = 'phys_fast' | 'phys_bulky' | 'spec_fast' | 'spec_bulky' | 'wall_phys' | 'wall_spec';

function weightedPick<T>(items: readonly { item: T; w: number }[], rng: () => number): T {
  let sum = 0;
  for (const x of items) sum += Math.max(0, x.w);
  if (sum <= 0) return items[Math.floor(rng() * items.length)].item;
  let r = rng() * sum;
  for (const x of items) {
    r -= Math.max(0, x.w);
    if (r <= 0) return x.item;
  }
  return items[items.length - 1].item;
}

function pickAbility(sp: SpeciesData, rng: () => number): string {
  const abs = legalAbilitiesOf(sp);
  if (abs.length === 1) return abs[0];
  const weighted = abs.map((ab) => ({
    item: ab,
    w: NON_BATTLE_ABILITIES.has(ab) ? 0.15 : 1.0,
  }));
  return weightedPick(weighted, rng);
}

function pickRole(sp: SpeciesData, ability: string, moves: MoveData[], rng: () => number): RoleId {
  const [hp, atk, def, spa, spd, spe] = sp.base;
  const effAtk = ability === 'huge_power' ? atk * 1.9 : ability === 'guts' || ability === 'hustle' ? atk * 1.25 : atk;
  const hasRec = moves.some((m) => RECOVERY_MOVES.has(m.id));
  const physBulk = hp + def;
  const specBulk = hp + spd;
  const roles: { item: RoleId; w: number }[] = [];

  if (effAtk >= spa - 12 || effAtk >= 95) {
    roles.push({ item: 'phys_fast', w: spe >= 85 ? 3.2 : spe >= 65 ? 1.8 : 0.7 });
    roles.push({ item: 'phys_bulky', w: physBulk >= 165 || spe <= 75 ? 2.5 : 1.0 });
  }
  if (spa >= effAtk - 12 || spa >= 95) {
    roles.push({ item: 'spec_fast', w: spe >= 85 ? 3.2 : spe >= 65 ? 1.8 : 0.7 });
    roles.push({ item: 'spec_bulky', w: specBulk >= 165 || spe <= 75 ? 2.5 : 1.0 });
  }
  if (physBulk >= 170 || hasRec || ['regenerator', 'intimidate', 'unaware', 'iron_barbs', 'rough_skin', 'poison_heal', 'earth_eater', 'thick_fat'].includes(ability)) {
    roles.push({ item: 'wall_phys', w: physBulk >= 190 ? 2.8 : hasRec ? 1.8 : 0.9 });
  }
  if (specBulk >= 170 || hasRec || ['regenerator', 'unaware', 'magic_guard', 'water_absorb', 'volt_absorb', 'flash_fire', 'purifying_flame'].includes(ability)) {
    roles.push({ item: 'wall_spec', w: specBulk >= 190 ? 2.5 : hasRec ? 1.6 : 0.8 });
  }
  if (roles.length === 0) {
    roles.push({ item: effAtk >= spa ? 'phys_fast' : 'spec_fast', w: 1 });
  }
  return weightedPick(roles, rng);
}

function evAndNatureFor(role: RoleId, sp: SpeciesData, rng: () => number): { ev: EvSpread; nature: string } {
  const [, atk, , spa, , spe] = sp.base;
  switch (role) {
    case 'phys_fast':
      return { ev: 'AS', nature: rng() < (spe >= 88 ? 0.65 : 0.4) ? 'ようき' : 'いじっぱり' };
    case 'phys_bulky':
      return { ev: 'HA', nature: spe <= 55 && rng() < 0.25 ? 'ゆうかん' : 'いじっぱり' };
    case 'spec_fast':
      return { ev: 'CS', nature: rng() < (spe >= 88 ? 0.65 : 0.4) ? 'おくびょう' : 'ひかえめ' };
    case 'spec_bulky':
      return { ev: 'HC', nature: spe <= 55 && rng() < 0.25 ? 'れいせい' : 'ひかえめ' };
    case 'wall_phys':
      return { ev: 'HB', nature: atk >= spa ? 'わんぱく' : 'ずぶとい' };
    case 'wall_spec':
      return { ev: 'HD', nature: atk >= spa ? 'しんちょう' : 'おだやか' };
  }
}

function scoreMoveFor(sp: SpeciesData, ability: string, role: RoleId, m: MoveData): number {
  const isPhysRole = role === 'phys_fast' || role === 'phys_bulky';
  const isSpecRole = role === 'spec_fast' || role === 'spec_bulky';
  const isWall = role === 'wall_phys' || role === 'wall_spec';
  const [hp, atk, def, spa] = sp.base;
  const effAtk = ability === 'huge_power' ? atk * 1.9 : atk;
  const wallPrefPhys = effAtk >= spa;

  if (m.cat === 'status') {
    let w = 0.2;
    if (RECOVERY_MOVES.has(m.id)) w = isWall ? 9.5 : (hp + Math.max(def, sp.base[4]) >= 175 ? 3.8 : 0.9);
    else if (m.id === 'kara_yaburi') w = 10.5;
    else if (m.special === 'belly_drum') w = isPhysRole ? 8.5 : 0.1;
    else if (m.boosts && m.boostSelf) {
      const upsAtk = (m.boosts.atk ?? 0) > 0;
      const upsSpa = (m.boosts.spa ?? 0) > 0;
      const upsDef = (m.boosts.def ?? 0) > 0 || (m.boosts.spd ?? 0) > 0;
      if (ability === 'contrary') w = 0.05;
      else if (upsAtk && isPhysRole) w = ability === 'disguise' ? 8.5 : 6.4;
      else if (upsSpa && isSpecRole) w = ability === 'disguise' ? 8.5 : 6.4;
      else if (upsDef && isWall) w = 3.8;
      else w = 0.3;
    } else if (HAZARD_MOVES.has(m.id)) w = isWall ? 6.5 : 2.5;
    else if (SCREEN_MOVES.has(m.id)) w = (isWall || sp.base[5] >= 100 || ability === 'prankster') ? 5.6 : 1.6;
    else if (PIVOT_MOVES.has(m.id)) w = 6.0;
    else if (STRONG_STATUS_MOVES.has(m.id)) {
      if (m.id === 'gacchiri_guard' && (ability === 'speed_boost' || ability === 'poison_heal')) w = 9.0;
      else if (m.id === 'migawari_ningyou' && ability === 'poison_heal') w = 9.0;
      else if (m.id === 'sakasama_heya') w = (isWall && sp.base[5] <= 65) ? 7.5 : (sp.base[5] <= 60 ? 5.2 : 2.2);
      else if (m.id === 'omori_juuryoku') w = ability === 'gravity_field' ? 0.5 : (isWall ? 6.2 : 2.4);
      else w = isWall ? 5.0 : 1.8;
    }
    if (ability === 'prankster') w *= 1.8;
    return w;
  }

  // 攻撃技
  const isAdapt = m.special === 'adaptive_cat' || m.special === 'dual_edge';
  const isBodyPress = m.special === 'body_press';
  const isFoulPlay = m.special === 'foul_play';
  const matchCat = isAdapt
    || (isBodyPress && def >= 95)
    || isFoulPlay
    || (isPhysRole && m.cat === 'phys')
    || (isSpecRole && m.cat === 'spec')
    || (isWall && ((wallPrefPhys && m.cat === 'phys') || (!wallPrefPhys && m.cat === 'spec')));

  if (!matchCat) {
    // 交代技・先制技・はたきおとす等のユーティリティは不一致カテゴリでも一定価値
    if (PIVOT_MOVES.has(m.id)) return 4.5;
    if (m.special === 'knock_off' || m.id === 'kuroi_kiri_dama' || m.id === 'kurukuru_harai') return 2.2;
    return 0.08;
  }

  let bp = effPower(m);
  if (m.special === 'fixed_level' || m.special === 'half_hp' || m.special === 'super_fang') bp = isWall ? 82 : 45;
  if (m.special === 'gyro_ball') bp = sp.base[5] <= 50 ? 105 : 40;
  if (m.special === 'eruption') bp = 115;
  if (m.special === 'facade' && ability === 'guts') bp = 140;
  if (m.special === 'knock_off') bp = Math.round(bp * 1.25);
  if (m.special === 'electric_ice' && ability === 'electric_surge') bp = Math.round(bp * 1.3);
  if (m.special === 'psychic_pulse' && ability === 'psychic_surge') bp = Math.round(bp * 1.45);
  if (m.special === 'grassy_glide' && ability === 'grassy_surge') bp = Math.round(bp * 1.5);
  if (ability === 'technician' && m.power <= 60 && m.power > 0) bp = Math.round(bp * 1.5);
  if (ability === 'skill_link' && m.hits) bp = m.power * m.hits[1];
  if (ability === 'iron_fist' && m.flags?.includes('punch')) bp = Math.round(bp * 1.2);
  if (ability === 'strong_jaw' && m.flags?.includes('bite')) bp = Math.round(bp * 1.5);
  if (ability === 'mega_launcher' && m.flags?.includes('pulse')) bp = Math.round(bp * 1.5);
  if (ability === 'tough_claws' && m.flags?.includes('contact')) bp = Math.round(bp * 1.25);
  if (ability === 'sheer_force' && (m.statusChance || m.flinch || m.confuse || (m.boosts && !m.boostSelf && m.boostChance))) bp = Math.round(bp * 1.3);
  if (ability === 'reckless' && m.recoil) bp = Math.round(bp * 1.2);
  if ((ability === 'pixilate' || ability === 'aerilate' || ability === 'refrigerate') && m.type === 'normal') bp = Math.round(bp * 1.35);
  if (ability === 'sniper' && (m.crit ?? 0) >= 1) bp = Math.round(bp * ((m.crit ?? 0) >= 3 ? 2.0 : 1.35));
  if (ability === 'contrary' && m.boosts && m.boostSelf && Object.values(m.boosts).some((v) => (v ?? 0) < 0)) bp = Math.round(bp * 1.65);

  const effType: TypeId = (m.type === 'normal' && ability === 'pixilate') ? 'fairy'
    : (m.type === 'normal' && ability === 'aerilate') ? 'flying'
      : (m.type === 'normal' && ability === 'refrigerate') ? 'ice'
        : m.type;
  const stab = sp.types.includes(effType) || ability === 'protean' ? 1.5 : 1.0;
  const accFactor = m.acc === 0 ? 1.08 : Math.min(1, m.acc / 100) ** 1.4;
  let score = Math.pow(Math.max(15, bp * stab * accFactor) / 40, 2.2);

  if ((m.prio ?? 0) > 0) score *= 1.85;
  if (PIVOT_MOVES.has(m.id)) score *= 1.9;
  if (m.special === 'freeze_dry' || m.special === 'corrode_steel' || m.special === 'steam_hit' || m.special === 'venom_tide' || isAdapt) score *= 1.35;
  if (m.special === 'recharge' || m.special === 'charge_turn') score *= 0.25;
  if (m.special === 'explosion') score *= 0.2;
  if (m.special === 'counter' || m.special === 'mirror_coat') score *= isWall ? 0.9 : 0.15;
  return Math.max(0.05, score);
}

function pickFourMoves(sp: SpeciesData, ability: string, role: RoleId, legal: MoveData[], rng: () => number, allowStatus: boolean): string[] {
  const isWall = role === 'wall_phys' || role === 'wall_spec';
  const pool = allowStatus ? legal : legal.filter((m) => m.cat !== 'status');
  const usable = pool.length >= 4 ? pool : legal;

  const chosen: MoveData[] = [];
  const chosenIds = new Set<string>();
  const usedAttackTypes = new Set<TypeId>();

  for (let slot = 0; slot < 4; slot++) {
    const cands: { item: MoveData; w: number }[] = [];
    const statusCount = chosen.filter((x) => x.cat === 'status').length;
    const attackCount = chosen.length - statusCount;
    for (const m of usable) {
      if (chosenIds.has(m.id)) continue;
      let w = scoreMoveFor(sp, ability, role, m);
      if (m.cat === 'status') {
        if (!allowStatus) w *= 0.01;
        else if (!isWall && statusCount >= 1) w *= 0.25;
        else if (isWall && statusCount >= 2 && attackCount === 0 && slot === 3) w *= 0.02;
        else if (isWall && statusCount >= 3) w *= 0.05;
      } else {
        // 同タイプ攻撃技の重複は（先制・交代技を除き）抑える
        if (usedAttackTypes.has(m.type) && (m.prio ?? 0) <= 0 && !PIVOT_MOVES.has(m.id)) w *= 0.18;
        // 最後の枠で攻撃技ゼロは避ける
        if (slot === 3 && attackCount === 0) w *= 8;
      }
      cands.push({ item: m, w });
    }
    const picked = weightedPick(cands, rng);
    chosen.push(picked);
    chosenIds.add(picked.id);
    if (picked.cat !== 'status') usedAttackTypes.add(picked.type);
  }
  return chosen.map((m) => m.id);
}

const RESIST_BERRY_BY_TYPE: Partial<Record<TypeId, string>> = {
  fire: 'resist_fire',
  water: 'resist_water',
  ice: 'resist_ice',
  ground: 'resist_ground',
  fighting: 'resist_fighting',
  fairy: 'resist_fairy',
};

function pickItemFor(
  sp: SpeciesData,
  ability: string,
  role: RoleId,
  moves: string[],
  usedItems: Set<string>,
  rng: () => number,
): string {
  const mvs = moves.map((id) => MOVES[id]).filter(Boolean);
  const statusCount = mvs.filter((m) => m.cat === 'status').length;
  const hasTrick = moves.includes('torikaekko');
  const hasShellSmash = moves.includes('kara_yaburi');
  const hasScreens = moves.some((id) => SCREEN_MOVES.has(id));
  const hasMultiHit = mvs.some((m) => m.hits && m.hits[0] === 2 && m.hits[1] === 5);
  const hasHighCrit = mvs.some((m) => (m.crit ?? 0) >= 1);
  const hasLowAcc = mvs.some((m) => m.acc > 0 && m.acc <= 85);
  const hasSound = mvs.some((m) => m.flags?.includes('sound') && m.cat !== 'status');
  const isPhys = role === 'phys_fast' || role === 'phys_bulky';
  const isSpec = role === 'spec_fast' || role === 'spec_bulky';
  const isFast = role === 'phys_fast' || role === 'spec_fast';
  const isWall = role === 'wall_phys' || role === 'wall_spec';

  const cands: { item: string; w: number }[] = [];
  const add = (id: string, w: number) => {
    if (!ITEMS[id] || usedItems.has(id)) return;
    cands.push({ item: id, w });
  };

  if (ability === 'poison_heal') add('poison_orb', 25);
  if (ability === 'guts') add('ember_orb', 18);
  if (hasShellSmash) add('white_herb', 14);
  if (mvs.some((m) => m.special === 'belly_drum')) add('full_berry', 18);
  if (hasScreens) add('long_clay', 12);
  if (hasMultiHit && ability !== 'skill_link') add('loaded_dice', 9);
  if (ability === 'sniper' || hasHighCrit) add('crit_lens', 7);
  if (ability === 'drizzle') add('amaoto_rock', 6);
  if (ability === 'drought') add('kagerou_rock', 6);
  if (ability === 'sand_stream') add('sunadokei_rock', 6);
  if (ability === 'snow_warning') add('yukimuro_rock', 6);
  if (hasSound && isSpec) add('throat_spray', 5);
  if (hasLowAcc) add('wide_lens', 3.5);

  const rockWeak = effectiveness('rock', sp.types) >= 2;
  const groundWeak = effectiveness('ground', sp.types) >= 2 && ability !== 'levitate' && ability !== 'earth_eater';
  if (rockWeak) add('heavy_boots', isWall ? 10 : 5.5);
  if (groundWeak) add('air_balloon', 4.5);

  // 4倍/2倍弱点の半減実
  for (const [ty, berryId] of Object.entries(RESIST_BERRY_BY_TYPE)) {
    const eff = effectiveness(ty as TypeId, sp.types);
    if (eff >= 4) add(berryId!, 7);
    else if (eff >= 2) add(berryId!, 1.8);
  }

  if (statusCount === 0) {
    add('battle_vest', isWall ? 3 : isFast ? 3.5 : 8.5);
    if (isPhys) add('one_band', 8.5);
    if (isSpec) add('one_glasses', 8.5);
    add('one_scarf', sp.base[5] >= 70 && sp.base[5] <= 118 ? 7.5 : 2.5);
  } else if (hasTrick) {
    add('one_scarf', 7);
    if (isSpec) add('one_glasses', 5);
  }

  if (!isWall) {
    add('power_orb', 7.5);
    add('endure_sash', isFast && sp.base[0] + sp.base[2] <= 165 ? 8.5 : 3.5);
    add('super_belt', 3.5);
    add('clear_amulet', isPhys ? 5.0 : 1.5);
    add('weakness_policy', !isFast && sp.base[0] + sp.base[2] >= 175 ? 5.5 : 1.5);
    if (isPhys) add('power_band', 2.0);
    if (isSpec) add('wise_glasses', 2.0);
  }

  add('moss', isWall ? 11 : 3.5);
  add('spike_helmet', role === 'wall_phys' ? 9.5 : isWall ? 4.0 : 1.0);
  add('heavy_boots', isWall ? 6.5 : 2.5);
  add('full_berry', isWall ? 5.5 : 2.5);
  add('clear_berry', 2.5);
  add('covert_cloak', isWall ? 4.5 : 1.5);
  add('eject_button', isWall ? 3.5 : 1.0);
  add('red_card', isWall ? 3.0 : 1.0);
  add('mental_herb', statusCount >= 2 ? 2.5 : 0.5);
  for (const ty of sp.types) add(`charm_${ty}`, isWall ? 0.5 : 2.0);

  if (cands.length === 0) {
    // フォールバック: 未使用の任意 held アイテム
    for (const it of ITEM_LIST) {
      if ((it.pocket === 'held' || it.pocket === 'berries') && it.held && it.held !== 'eviolite' && !usedItems.has(it.id)) {
        return it.id;
      }
    }
    return 'moss';
  }
  return weightedPick(cands, rng);
}

const EV_KEYS: readonly (keyof Stats)[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

function cloneMember(m: RankedMember): RankedMember {
  return {
    ...m,
    moves: [...m.moves],
    customEvs: m.customEvs ? { ...m.customEvs } : undefined,
  };
}

function cleanCustomEvs(raw: Partial<Stats>): Partial<Stats> {
  const out: Partial<Stats> = {};
  let total = 0;
  for (const k of EV_KEYS) {
    let v = Math.floor((raw[k] ?? 0) / 4) * 4;
    v = Math.max(0, Math.min(252, v));
    if (total + v > 508) v = Math.floor((508 - total) / 4) * 4;
    if (v > 0) {
      out[k] = v;
      total += v;
    }
  }
  return out;
}

function relevantEvKeys(m: RankedMember): (keyof Stats)[] {
  const sp = SPECIES[m.species];
  const mvs = m.moves.map((id) => MOVES[id]).filter(Boolean);
  const hasPhys = mvs.some((x) => x.cat === 'phys' && x.special !== 'body_press' && x.special !== 'foul_play');
  const hasSpec = mvs.some((x) => x.cat === 'spec' || x.special === 'adaptive_cat');
  const keys: (keyof Stats)[] = ['hp', 'def', 'spd', 'spe'];
  if (hasPhys || (!hasSpec && (sp?.base[1] ?? 80) >= (sp?.base[3] ?? 80))) keys.push('atk');
  if (hasSpec || (!hasPhys && (sp?.base[3] ?? 80) > (sp?.base[1] ?? 80))) keys.push('spa');
  return keys;
}

function mutateEvsAndNature(m: RankedMember, rng: () => number): { ev: EvSpread; customEvs?: Partial<Stats>; nature: string } {
  const sp = SPECIES[m.species];
  const keys = relevantEvKeys(m);
  const hasPhys = keys.includes('atk');
  const hasSpec = keys.includes('spa');
  const atkKey: keyof Stats = hasPhys && (!hasSpec || (sp?.base[1] ?? 0) >= (sp?.base[3] ?? 0)) ? 'atk' : 'spa';

  const cur = resolveSetEvs(m);
  const evObj: Record<keyof Stats, number> = {
    hp: cur.hp ?? 0,
    atk: cur.atk ?? 0,
    def: cur.def ?? 0,
    spa: cur.spa ?? 0,
    spd: cur.spd ?? 0,
    spe: cur.spe ?? 0,
  };

  let nature = m.nature;
  const pickNature = (): string => {
    const cands = atkKey === 'atk'
      ? ['いじっぱり', 'ようき', 'わんぱく', 'しんちょう', 'ゆうかん']
      : ['ひかえめ', 'おくびょう', 'ずぶとい', 'おだやか', 'れいせい'];
    return cands[Math.floor(rng() * cands.length)];
  };

  const mode = rng();
  if (mode < 0.60) {
    // 連続的努力値シフト（1〜2 回、4 の倍数で 16〜76 移動：S 調整・耐久振り分けを自然探索）
    const steps = rng() < 0.65 ? 1 : 2;
    for (let st = 0; st < steps; st++) {
      const donors = keys.filter((k) => evObj[k] >= 16);
      const receivers = keys.filter((k) => evObj[k] <= 236);
      if (!donors.length || !receivers.length) break;
      const src = donors[Math.floor(rng() * donors.length)];
      const dstPool = receivers.filter((k) => k !== src);
      if (!dstPool.length) break;
      const dst = dstPool[Math.floor(rng() * dstPool.length)];
      const deltas = [16, 24, 36, 48, 64, 80];
      const d = Math.min(deltas[Math.floor(rng() * deltas.length)], evObj[src], 252 - evObj[dst]);
      const d4 = Math.floor(d / 4) * 4;
      if (d4 > 0) {
        evObj[src] -= d4;
        evObj[dst] += d4;
      }
    }
    if (rng() < 0.25) nature = pickNature();
    return { ev: m.ev, customEvs: cleanCustomEvs(evObj), nature };
  }

  if (mode < 0.88) {
    // 競技スプリット型ジャンプ（耐久アタッカー / 両受け / S調整受け / 火力調整最速）
    const pick = rng();
    let split: Partial<Stats>;
    if (pick < 0.25) {
      // 耐久アタッカー（H + 火力252 + S調整）
      const speV = [44, 68, 92, 116, 140, 164][Math.floor(rng() * 6)];
      split = { hp: 256 - speV, [atkKey]: 252, spe: speV };
    } else if (pick < 0.50) {
      // 両受け配分（H252 + B/D 振り分け）
      const bV = [68, 108, 132, 164, 196][Math.floor(rng() * 5)];
      split = { hp: 252, def: bV, spd: 256 - bV };
    } else if (pick < 0.72) {
      // S 調整クッション（H244 + B or D + S調整）
      const speV = [44, 76, 108, 132][Math.floor(rng() * 4)];
      const defK: keyof Stats = rng() < 0.55 ? 'def' : 'spd';
      split = { hp: 244, [defK]: 264 - speV, spe: speV };
    } else {
      // 耐久微振り最速（H + 火力 + S252）
      const hpV = [52, 84, 116, 148][Math.floor(rng() * 4)];
      split = { hp: hpV, [atkKey]: 256 - hpV, spe: 252 };
    }
    if (rng() < 0.45) nature = pickNature();
    return { ev: m.ev, customEvs: cleanCustomEvs(split), nature };
  }

  // プリセット回帰＋性格変更（ぶっぱ 252/252/4 も常に比較対象に残す）
  const role = pickRole(sp, m.ability, legalMovesOf(sp), rng);
  const base = evAndNatureFor(role, sp, rng);
  return { ev: base.ev, customEvs: undefined, nature: base.nature };
}

function generateMember(spId: string, usedItems: Set<string>, rng: () => number): RankedMember {
  const sp = SPECIES[spId];
  const legal = legalMovesOf(sp);
  const ability = pickAbility(sp, rng);
  const role = pickRole(sp, ability, legal, rng);
  const { ev, nature } = evAndNatureFor(role, sp, rng);
  const wantAllAttacks = (role !== 'wall_phys' && role !== 'wall_spec') && rng() < 0.35;
  const moves = pickFourMoves(sp, ability, role, legal, rng, !wantAllAttacks);
  const item = pickItemFor(sp, ability, role, moves, usedItems, rng);
  const m: RankedMember = { species: spId, ability, item, nature, ev, moves };
  // 35% で最初からカスタム努力値スプリットを試す
  if (rng() < 0.35) {
    const tuned = mutateEvsAndNature(m, rng);
    m.ev = tuned.ev;
    m.customEvs = tuned.customEvs;
    m.nature = tuned.nature;
  }
  return m;
}

function mutateMember(m: RankedMember, usedItems: Set<string>, rng: () => number): RankedMember {
  const sp = SPECIES[m.species];
  const legal = legalMovesOf(sp);
  const otherItems = new Set(usedItems);
  otherItems.delete(m.item);

  const roll = rng();
  if (roll < 0.24) {
    // 持ち物変更（チョッキの場合は変化技チェック）
    const item = pickItemFor(sp, m.ability, inferRole(m), m.moves, otherItems, rng);
    let moves = [...m.moves];
    if (item === 'battle_vest' && moves.some((id) => MOVES[id]?.cat === 'status')) {
      moves = pickFourMoves(sp, m.ability, inferRole(m), legal, rng, false);
    }
    return { ...cloneMember(m), item, moves };
  }
  if (roll < 0.52) {
    // 1〜2 技を差し替え
    const role = inferRole(m);
    const allowStatus = m.item !== 'battle_vest';
    const fresh = pickFourMoves(sp, m.ability, role, legal, rng, allowStatus);
    const moves = [...m.moves];
    const replaceCount = rng() < 0.7 ? 1 : 2;
    for (let k = 0; k < replaceCount; k++) {
      const idx = Math.floor(rng() * 4);
      const cand = fresh.find((id) => !moves.includes(id));
      if (cand) moves[idx] = cand;
    }
    return { ...cloneMember(m), moves };
  }
  if (roll < 0.80) {
    // ★ カスタム努力値微調整（S調整・両受け・耐久アタッカー配分・性格）
    const tuned = mutateEvsAndNature(m, rng);
    return { ...cloneMember(m), ev: tuned.ev, customEvs: tuned.customEvs, nature: tuned.nature };
  }
  if (roll < 0.90) {
    // 特性を変更（必要なら持ち物も再最適化）
    const abs = legalAbilitiesOf(sp);
    const ability = abs.length > 1 ? pickAbility(sp, rng) : m.ability;
    const item = pickItemFor(sp, ability, inferRole(m), m.moves, otherItems, rng);
    return { ...cloneMember(m), ability, item };
  }
  // 完全に別型へリビルド
  return generateMember(m.species, otherItems, rng);
}

function inferRole(m: RankedMember): RoleId {
  if (m.customEvs) {
    const hp = m.customEvs.hp ?? 0;
    const atk = m.customEvs.atk ?? 0;
    const def = m.customEvs.def ?? 0;
    const spa = m.customEvs.spa ?? 0;
    const spd = m.customEvs.spd ?? 0;
    const spe = m.customEvs.spe ?? 0;
    if (atk >= 140) return spe >= 140 ? 'phys_fast' : 'phys_bulky';
    if (spa >= 140) return spe >= 140 ? 'spec_fast' : 'spec_bulky';
    if (hp >= 180) return def >= spd ? 'wall_phys' : 'wall_spec';
  }
  if (m.ev === 'HB') return 'wall_phys';
  if (m.ev === 'HD') return 'wall_spec';
  if (m.ev === 'AS') return 'phys_fast';
  if (m.ev === 'HA') return 'phys_bulky';
  if (m.ev === 'CS') return 'spec_fast';
  return 'spec_bulky';
}

// =============================================================================
// 3. チーム生成・検証・反メタ評価
// =============================================================================
interface EvolvedTeam {
  id: string;
  gen: number;
  origin: 'init' | 'elite' | 'variant' | 'crossover' | 'wildcard' | 'antimeta' | 'scout';
  world?: string;
  elo: number;
  team: RankedMember[];
}

function teamSignature(team: readonly RankedMember[]): string {
  return [...team.map((m) => m.species)].sort().join(',');
}

function teamPassesBasicSanity(team: readonly RankedMember[]): boolean {
  // 同じタイプ弱点が 4 体以上被らない（極端な 1 タイプ一貫事故だけ防ぐ）
  for (const ty of TYPES) {
    let weak = 0;
    for (const m of team) {
      const sp = SPECIES[m.species];
      if (!sp) continue;
      if (effectiveness(ty, sp.types) >= 2) weak++;
    }
    if (weak >= 4) return false;
  }
  return true;
}

function buildFreshTeam(
  id: string,
  gen: number,
  origin: EvolvedTeam['origin'],
  speciesWeights: Map<string, number>,
  rng: () => number,
): EvolvedTeam {
  const pool = FINAL_EVO_IDS.map((sp) => ({ item: sp, w: speciesWeights.get(sp) ?? 1 }));
  for (let attempt = 0; attempt < 20; attempt++) {
    const chosenSp = new Set<string>();
    const usedItems = new Set<string>();
    const team: RankedMember[] = [];
    while (team.length < 6) {
      const sp = weightedPick(pool, rng);
      if (chosenSp.has(sp)) continue;
      chosenSp.add(sp);
      const member = generateMember(sp, usedItems, rng);
      usedItems.add(member.item);
      team.push(member);
    }
    if (teamPassesBasicSanity(team) || attempt === 19) {
      return { id, gen, origin, elo: 1500, team };
    }
  }
  throw new Error('unreachable');
}

/** 現在のトップ 12 種族に強く出られる対抗スコアを全最終進化から計算 */
function antiMetaWeights(topSpecies: readonly string[]): Map<string, number> {
  const weights = new Map<string, number>();
  for (const sp of FINAL_EVO_SPECIES) {
    let score = 0.4;
    for (const targetId of topSpecies) {
      const tgt = SPECIES[targetId];
      if (!tgt) continue;
      // 攻撃面: 一致技で抜群を突ける
      let bestOff = 1;
      for (const t of sp.types) {
        const e = effectiveness(t, tgt.types);
        if (e > bestOff) bestOff = e;
      }
      // 防御面: 相手の一致技を半減以下で受けられる
      let worstDef = 0;
      for (const t of tgt.types) {
        const e = effectiveness(t, sp.types);
        if (e > worstDef) worstDef = e;
      }
      if (bestOff >= 2) score += 0.9;
      if (worstDef <= 0.5) score += 0.8;
      else if (worstDef >= 2) score -= 0.35;
    }
    weights.set(sp.id, Math.max(0.15, score ** 2));
  }
  return weights;
}

function toOpponentTeam(t: EvolvedTeam): RankedOpponentTeam {
  return {
    id: t.id,
    name: t.id,
    cls: 'evo',
    archetype: t.origin,
    rating: Math.round(t.elo),
    bgm: 'battle',
    sprite: 'rival',
    intro: '',
    lose: '',
    team: t.team,
  };
}

// =============================================================================
// 4. ワーカー並列バトル実行
// =============================================================================
interface MatchPair {
  a: number;
  b: number;
  seed: number;
}
interface MatchResult {
  a: number;
  b: number;
  scoreA: number;
  turns: number;
  pickA: [number, number, number];
  pickB: [number, number, number];
}

if (!isMainThread && parentPort) {
  let teams: RankedOpponentTeam[] = [];
  let rosters: ReturnType<typeof buildSampleRoster>[] = [];

  parentPort.on('message', (msg: { type: 'init'; teams: RankedOpponentTeam[] } | { type: 'run'; pairs: MatchPair[] }) => {
    if (msg.type === 'init') {
      teams = msg.teams;
      rosters = teams.map((t, i) => buildSampleRoster(t, 100 + i * 17));
      parentPort!.postMessage({ type: 'ready' });
      return;
    }
    const out: MatchResult[] = [];
    for (const p of msg.pairs) {
      const teamA = teams[p.a];
      const teamB = teams[p.b];
      const pickA = selectCpuThree(teamA, rosters[p.b], p.seed ^ 0x1111, 1880);
      const pickB = selectCpuThree(teamB, rosters[p.a], p.seed ^ 0x2222, 1880);
      const monsA = pickA.map((m, idx) => monsterFromSet(m, 50, 1, ((p.seed + idx * 31) >>> 0) || 1));
      const monsB = pickB.map((m, idx) => monsterFromSet(m, 50, 1, ((p.seed + idx * 73 + 9) >>> 0) || 1));
      const res = simulateBattle(monsA, monsB, {
        levelA: 4,
        levelB: 4,
        maxTurns: 60,
        rng: seededRng(p.seed ^ 0x3333),
        battle: {
          noExp: true,
          noPrize: true,
          time: 'day',
          previewRoster: [teamA.team.map((m) => m.species), teamB.team.map((m) => m.species)],
        },
      });
      const scoreA = res.winner === 0 ? 1 : res.winner === 1 ? 0 : 0.5;
      const idxA: [number, number, number] = [
        teamA.team.findIndex((m) => m.species === pickA[0].species),
        teamA.team.findIndex((m) => m.species === pickA[1].species),
        teamA.team.findIndex((m) => m.species === pickA[2].species),
      ];
      const idxB: [number, number, number] = [
        teamB.team.findIndex((m) => m.species === pickB[0].species),
        teamB.team.findIndex((m) => m.species === pickB[1].species),
        teamB.team.findIndex((m) => m.species === pickB[2].species),
      ];
      out.push({ a: p.a, b: p.b, scoreA, turns: res.turns, pickA: idxA, pickB: idxB });
    }
    parentPort!.postMessage({ type: 'done', results: out });
  });
} else {
  // ===========================================================================
  // メインスレッド: 進化ループ & レポート
  // ===========================================================================
  interface GenSpeciesSummary {
    id: string;
    teams: number;
    masterTeams: number; // Elo 上位 20% 内での採用構築数
    picked: number;
    pickRate?: number; // 6→3 選出率（%）
    wins: number;
    losses: number;
    wr: number;
    smoothedWr: number; // ベイズ平滑化単体勝率（スカウト指標）
    avgElo: number;
    topItems: [string, number][];
    topAbilities: [string, number][];
    topMoves: [string, number][];
    bestSet?: RankedMember;
  }

  interface GenSnapshot {
    gen: number;
    popSize: number;
    matches: number;
    uniqueSpecies: number;
    masterUniqueSpecies: number;
    shannonEntropy: number;
    effectiveSpecies: number;
    worldShares?: Record<string, number>;
    species: GenSpeciesSummary[];
    top10Teams: {
      id: string;
      origin: string;
      world?: string;
      elo: number;
      w: number;
      l: number;
      species: string[];
      members: RankedMember[];
    }[];
  }

  interface SourceWorldInfo {
    world: string;
    seed: number;
    gen: number;
    top30: { id: string; teams: number; wr: number; avgElo: number }[];
  }

  interface ArchivedSet {
    score: number;
    member: RankedMember;
  }

  interface EvolveState {
    world: string;
    seed: number;
    popSize: number;
    roundsPerGen: number;
    matchesPerRound: number;
    finalEvoCount: number;
    currentGen: number;
    sourceWorlds?: SourceWorldInfo[];
    hallOfFame?: EvolvedTeam[];
    speciesArchive?: Record<string, ArchivedSet[]>;
    population: EvolvedTeam[];
    snapshots: GenSnapshot[];
  }

  const args = process.argv.slice(2);
  const argVal = (flag: string, def: string): string => {
    const i = args.indexOf(flag);
    return i >= 0 && args[i + 1] ? args[i + 1] : def;
  };
  const hasFlag = (flag: string): boolean => args.includes(flag);

  const statePath = argVal('--state', '/tmp/evolve_meta_state.json');
  const worldLabel = argVal('--world', 'A');
  const baseSeed = Number(argVal('--seed', '20261218'));
  const popSize = Number(argVal('--pop', '300'));
  const roundsPerGen = Number(argVal('--rounds', '4'));
  const matchesPerRound = Number(argVal('--mpr', '6'));
  const hofMatches = Number(argVal('--hof', '0'));
  const discoverSets = Number(argVal('--discover', '0'));
  const fromGen = Number(argVal('--from', '0'));
  const toGen = Number(argVal('--to', '5'));
  const mergeArg = argVal('--merge', '');
  const openLeagueArg = argVal('--open-league', '');

  if (hasFlag('--report')) {
    const state = JSON.parse(fs.readFileSync(statePath, 'utf8')) as EvolveState;
    printReport(state);
    process.exit(0);
  }

  const nWorkers = Math.max(1, Math.min(os.cpus().length, 8));
  const scriptUrl = new URL(import.meta.url);

  function createWorkers(): Worker[] {
    return Array.from({ length: nWorkers }, () => {
      const w = new Worker(scriptUrl);
      w.setMaxListeners(100);
      return w;
    });
  }

  async function initWorkers(workers: Worker[], oppTeams: RankedOpponentTeam[]): Promise<void> {
    await Promise.all(
      workers.map(
        (w) =>
          new Promise<void>((resolve, reject) => {
            const onMsg = (m: { type: string }) => {
              if (m.type === 'ready') {
                w.off('message', onMsg);
                w.off('error', reject);
                resolve();
              }
            };
            w.on('message', onMsg);
            w.once('error', reject);
            w.postMessage({ type: 'init', teams: oppTeams });
          }),
      ),
    );
  }

  async function runPairs(workers: Worker[], pairs: MatchPair[]): Promise<MatchResult[]> {
    const chunk = Math.ceil(pairs.length / workers.length);
    const promises = workers.map((w, idx) => {
      const slice = pairs.slice(idx * chunk, (idx + 1) * chunk);
      if (slice.length === 0) return Promise.resolve<MatchResult[]>([]);
      return new Promise<MatchResult[]>((resolve, reject) => {
        const onMsg = (m: { type: string; results?: MatchResult[] }) => {
          if (m.type === 'done') {
            w.off('message', onMsg);
            w.off('error', reject);
            resolve(m.results ?? []);
          }
        };
        w.on('message', onMsg);
        w.once('error', reject);
        w.postMessage({ type: 'run', pairs: slice });
      });
    });
    const parts = await Promise.all(promises);
    return parts.flat();
  }

  /** スイスドロー方式で各ラウンドの対戦ペアを生成（近い Elo 同士をマッチング） */
  function buildSwissPairs(elos: number[], seedSalt: number, gen: number, round: number, mpr: number, rng: () => number): MatchPair[] {
    const n = elos.length;
    const order = Array.from({ length: n }, (_, i) => ({
      i,
      key: elos[i] + (rng() - 0.5) * (round === 0 ? 500 : 90),
    })).sort((a, b) => b.key - a.key);

    const pairs: MatchPair[] = [];
    const half = Math.max(1, Math.floor(mpr / 2));
    for (let k = 1; k <= half; k++) {
      const offset = k * 2 - 1;
      for (let pos = 0; pos < n; pos++) {
        const a = order[pos].i;
        const b = order[(pos + offset) % n].i;
        if (a === b) continue;
        const seed = (
          seedSalt
          ^ ((gen + 1) * 2654435761)
          ^ ((round + 1) * 2246822519)
          ^ ((a + 1) * 3266489917)
          ^ ((b + 1) * 668265263)
        ) >>> 0 || 1;
        pairs.push({ a, b, seed });
      }
    }
    return pairs;
  }

  /** 反復 Elo（Bradley-Terry 近似）で全試合から正確な Elo を収束計算 */
  function fitElo(n: number, matches: readonly MatchResult[]): number[] {
    let r = new Array<number>(n).fill(1500);
    for (let iter = 0; iter < 40; iter++) {
      const delta = new Array<number>(n).fill(0);
      const count = new Array<number>(n).fill(0);
      for (const m of matches) {
        const expA = 1 / (1 + Math.pow(10, (r[m.b] - r[m.a]) / 400));
        const d = m.scoreA - expA;
        delta[m.a] += d;
        delta[m.b] -= d;
        count[m.a]++;
        count[m.b]++;
      }
      for (let i = 0; i < n; i++) {
        if (count[i] > 0) r[i] += (120 * delta[i]) / count[i];
      }
      const mean = r.reduce((s, v) => s + v, 0) / n;
      r = r.map((v) => v - mean + 1500);
    }
    return r;
  }

  function summarizeGeneration(
    gen: number,
    pop: EvolvedTeam[],
    elos: number[],
    matches: MatchResult[],
  ): {
    snapshot: GenSnapshot;
    teamWins: number[];
    teamLosses: number[];
    memberPerf: { picked: number; wins: number }[][];
    bestSetBySpecies: Map<string, RankedMember>;
  } {
    const n = pop.length;
    const teamWins = new Array<number>(n).fill(0);
    const teamLosses = new Array<number>(n).fill(0);
    const memberPerf: { picked: number; wins: number }[][] = pop.map(() =>
      Array.from({ length: 6 }, () => ({ picked: 0, wins: 0 })),
    );

    const spMap = new Map<
      string,
      {
        teams: number;
        masterTeams: number;
        picked: number;
        wins: number;
        losses: number;
        eloSum: number;
        items: Map<string, number>;
        abs: Map<string, number>;
        moves: Map<string, number>;
      }
    >();
    const ensure = (id: string) => {
      let s = spMap.get(id);
      if (!s) {
        s = {
          teams: 0,
          masterTeams: 0,
          picked: 0,
          wins: 0,
          losses: 0,
          eloSum: 0,
          items: new Map(),
          abs: new Map(),
          moves: new Map(),
        };
        spMap.set(id, s);
      }
      return s;
    };

    const sortedIdx = Array.from({ length: n }, (_, i) => i).sort((a, b) => elos[b] - elos[a]);
    const masterCutoff = Math.max(1, Math.floor(n * 0.2));
    const masterSet = new Set(sortedIdx.slice(0, masterCutoff));

    const worldCounts: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const wTag = pop[i].world ?? 'A';
      worldCounts[wTag] = (worldCounts[wTag] ?? 0) + 1;
      const isMaster = masterSet.has(i);
      for (const m of pop[i].team) {
        const s = ensure(m.species);
        s.teams++;
        if (isMaster) s.masterTeams++;
        s.eloSum += elos[i];
        s.items.set(m.item, (s.items.get(m.item) ?? 0) + 1);
        s.abs.set(m.ability, (s.abs.get(m.ability) ?? 0) + 1);
        for (const mv of m.moves) s.moves.set(mv, (s.moves.get(mv) ?? 0) + 1);
      }
    }

    const teamGames = new Array<number>(n).fill(0);
    for (const m of matches) {
      if (m.a < n) {
        teamGames[m.a]++;
        if (m.scoreA === 1) teamWins[m.a]++;
        else if (m.scoreA === 0) teamLosses[m.a]++;
        for (const slotIdx of m.pickA) {
          if (slotIdx < 0 || slotIdx >= 6) continue;
          memberPerf[m.a][slotIdx].picked++;
          if (m.scoreA === 1) memberPerf[m.a][slotIdx].wins++;
          const sp = pop[m.a].team[slotIdx].species;
          const s = ensure(sp);
          s.picked++;
          if (m.scoreA === 1) s.wins++;
          else if (m.scoreA === 0) s.losses++;
        }
      }
      if (m.b < n) {
        teamGames[m.b]++;
        if (m.scoreA === 0) teamWins[m.b]++;
        else if (m.scoreA === 1) teamLosses[m.b]++;
        for (const slotIdx of m.pickB) {
          if (slotIdx < 0 || slotIdx >= 6) continue;
          memberPerf[m.b][slotIdx].picked++;
          if (m.scoreA === 0) memberPerf[m.b][slotIdx].wins++;
          const sp = pop[m.b].team[slotIdx].species;
          const s = ensure(sp);
          s.picked++;
          if (m.scoreA === 0) s.wins++;
          else if (m.scoreA === 1) s.losses++;
        }
      }
    }

    const avgTeamGames = Math.max(1, teamGames.reduce((a, b) => a + b, 0) / Math.max(1, n));

    // 各種族で最も「選出されて勝った貢献度」が高い実績型を記録（ベンチ枠のまぐれ 100% 勝率を除外）
    const bestScoreBySp = new Map<string, number>();
    const bestSetBySpecies = new Map<string, RankedMember>();
    for (let i = 0; i < n; i++) {
      const tg = Math.max(1, teamGames[i]);
      for (let slot = 0; slot < 6; slot++) {
        const m = pop[i].team[slot];
        const perf = memberPerf[i][slot];
        const pr = perf.picked / tg;
        const smoothed = (perf.wins + 4) / (perf.picked + 8);
        const contrib = (smoothed - 0.5) * Math.min(1, pr / 0.35) + 0.08 * Math.min(0.65, pr);
        const indivScore = contrib + (elos[i] - 1500) / 3500;
        if (indivScore > (bestScoreBySp.get(m.species) ?? -999)) {
          bestScoreBySp.set(m.species, indivScore);
          bestSetBySpecies.set(m.species, cloneMember(m));
        }
      }
    }

    const topN = (mp: Map<string, number>, k: number): [string, number][] =>
      [...mp.entries()].sort((a, b) => b[1] - a[1]).slice(0, k);

    const species: GenSpeciesSummary[] = [...spMap.entries()]
      .map(([id, s]) => {
        const dec = s.wins + s.losses;
        const smoothed = (s.wins + 6) / (dec + 12);
        const pickRate = Math.round((s.picked / Math.max(1, s.teams * avgTeamGames)) * 1000) / 10;
        return {
          id,
          teams: s.teams,
          masterTeams: s.masterTeams,
          picked: s.picked,
          pickRate,
          wins: s.wins,
          losses: s.losses,
          wr: dec > 0 ? Math.round((s.wins / dec) * 1000) / 10 : 50,
          smoothedWr: Math.round(smoothed * 1000) / 10,
          avgElo: Math.round(s.eloSum / Math.max(1, s.teams)),
          topItems: topN(s.items, 3),
          topAbilities: topN(s.abs, 2),
          topMoves: topN(s.moves, 4),
          bestSet: bestSetBySpecies.get(id),
        };
      })
      .sort((a, b) => b.teams - a.teams || b.avgElo - a.avgElo);

    const totalSlots = n * 6;
    let H = 0;
    for (const s of species) {
      const p = s.teams / totalSlots;
      if (p > 0) H -= p * Math.log(p);
    }

    const top10Teams = sortedIdx.slice(0, 10).map((idx) => ({
      id: pop[idx].id,
      origin: pop[idx].origin,
      world: pop[idx].world,
      elo: Math.round(elos[idx]),
      w: teamWins[idx],
      l: teamLosses[idx],
      species: pop[idx].team.map((m) => m.species),
      members: pop[idx].team,
    }));

    return {
      snapshot: {
        gen,
        popSize: n,
        matches: matches.length,
        uniqueSpecies: species.length,
        masterUniqueSpecies: species.filter((s) => s.masterTeams > 0).length,
        shannonEntropy: Math.round(H * 1000) / 1000,
        effectiveSpecies: Math.round(Math.exp(H) * 10) / 10,
        worldShares: worldCounts,
        species,
        top10Teams,
      },
      teamWins,
      teamLosses,
      teamGames,
      memberPerf,
      bestSetBySpecies,
      bestScoreBySp,
    };
  }

  /** 次世代の構築プール（エリート 15% + 単体スカウト移籍 15% + 型変異 25% + コア交叉 25% + アンチメタ 10% + ワイルドカード 10%） */
  function evolveNextGeneration(
    nextGen: number,
    pop: EvolvedTeam[],
    elos: number[],
    memberPerf: { picked: number; wins: number }[][],
    snapshot: GenSnapshot,
    bestSetBySpecies: Map<string, RankedMember>,
    rng: () => number,
    speciesArchive?: Record<string, ArchivedSet[]>,
    teamGames?: number[],
  ): EvolvedTeam[] {
    const n = pop.length;
    const sortedIdx = Array.from({ length: n }, (_, i) => i).sort((a, b) => elos[b] - elos[a]);
    const next: EvolvedTeam[] = [];
    const sigCount = new Map<string, number>();
    const MAX_SAME_SIG = 3;

    const tryPush = (t: EvolvedTeam): boolean => {
      const sig = teamSignature(t.team);
      const cnt = sigCount.get(sig) ?? 0;
      if (cnt >= MAX_SAME_SIG) return false;
      sigCount.set(sig, cnt + 1);
      next.push(t);
      return true;
    };

    // 1. エリート保存（上位 15%・同一構築の重複は 3 枠までに制限）
    const eliteTarget = Math.round(n * 0.15);
    for (const idx of sortedIdx) {
      if (next.length >= eliteTarget) break;
      const src = pop[idx];
      tryPush({
        id: `g${nextGen}_el_${next.length}`,
        gen: nextGen,
        origin: 'elite',
        world: src.world,
        elo: 1500 + (elos[idx] - 1500) * 0.5,
        team: src.team.map((m) => (cloneMember(m))),
      });
    }

    // 親選択用の重み（上位 35% から Elo 指数重みで抽出）
    const parentPoolSize = Math.round(n * 0.35);
    const parentIndices = sortedIdx.slice(0, parentPoolSize);
    const topMeanElo = parentIndices.reduce((s, idx) => s + elos[idx], 0) / parentIndices.length;
    const parentWeighted = parentIndices.map((idx) => ({
      item: idx,
      w: Math.exp(Math.max(-3, Math.min(4, (elos[idx] - topMeanElo) / 70))),
    }));

    // 種族ごとの成績マップ
    const spEloMap = new Map<string, number>();
    const spCountMap = new Map<string, number>();
    const spSmoothedWrMap = new Map<string, number>();
    const spPickRateMap = new Map<string, number>();
    for (const s of snapshot.species) {
      spEloMap.set(s.id, s.avgElo);
      spCountMap.set(s.id, s.teams);
      spSmoothedWrMap.set(s.id, s.smoothedWr / 100);
      spPickRateMap.set(s.id, (s.pickRate ?? 50) / 100);
    }

    // ★ 単体スカウトプール: 完全置物（選出率 < 5%）のみ抑え、
    //    6 枠目のピンポイント切り札（8%〜25% で高勝率）と高選出エースの双方を正当評価
    const scoutPool = FINAL_EVO_IDS.map((id) => {
      const swr = spSmoothedWrMap.get(id) ?? 0.5;
      const pr = spPickRateMap.get(id) ?? 0.35;
      const cnt = spCountMap.get(id) ?? 0;
      const benchPenalty = pr < 0.05 ? 0.15 : pr < 0.10 ? 0.65 : 1.0;
      const effContrib = Math.max(0.25, Math.min(0.85, pr + 0.15)) * (swr - 0.5);
      const underdogBonus = pr >= 0.12 && cnt < 18 && swr >= 0.52 ? 2.0 : pr >= 0.12 && cnt < 35 && swr >= 0.54 ? 1.4 : 1.0;
      return {
        item: id,
        w: Math.exp(Math.max(-3.5, Math.min(4.5, effContrib * 26))) * underdogBonus * benchPenalty,
      };
    });

    // チーム Elo + 単体貢献のハイブリッド種族プール
    const strongSpPool = FINAL_EVO_IDS.map((id) => {
      const eloZ = ((spEloMap.get(id) ?? 1480) - 1500) / 90;
      const pr = spPickRateMap.get(id) ?? 0.35;
      const wrZ = Math.max(0.25, Math.min(0.85, pr + 0.15)) * ((spSmoothedWrMap.get(id) ?? 0.5) - 0.5) * 22;
      const benchPenalty = pr < 0.05 ? 0.3 : 1.0;
      return {
        item: id,
        w: Math.exp(Math.max(-3.5, Math.min(4.5, eloZ * 0.5 + wrZ * 0.5))) * benchPenalty,
      };
    });

    /** チーム内各枠の「真の勝利貢献度」（ベンチ枠や負け越し枠を優先的に入替対象にする） */
    const slotContribution = (pIdx: number, slot: number): number => {
      const tg = Math.max(1, teamGames?.[pIdx] ?? 24);
      const perf = memberPerf[pIdx][slot];
      const pr = perf.picked / tg;
      return (perf.wins - 0.5 * perf.picked) / tg + 0.14 * Math.min(0.65, pr);
    };

    /** スカウト対象種族の実績型（当世代 bestSet または永続 speciesArchive）をアイテム重複解消しつつ移籍 */
    const recruitMember = (spId: string, usedItems: Set<string>): RankedMember => {
      const archived = speciesArchive?.[spId];
      const proven = bestSetBySpecies.get(spId)
        ?? (archived && archived.length > 0 ? archived[Math.floor(rng() * archived.length)].member : undefined);
      if (proven && rng() < 0.80) {
        let copy: RankedMember = cloneMember(proven);
        if (usedItems.has(copy.item)) {
          copy = { ...copy, item: pickItemFor(SPECIES[spId], copy.ability, inferRole(copy), copy.moves, usedItems, rng) };
        }
        if (rng() < 0.28) {
          copy = mutateMember(copy, usedItems, rng);
        }
        return copy;
      }
      return generateMember(spId, usedItems, rng);
    };

    // 2. ★ 単体スカウト移籍枠（15%）: 上位構築の最も勝利貢献が低い（ベンチ枠・負け越し枠）1〜2 枠を入れ替え！
    const scoutTarget = eliteTarget + Math.round(n * 0.15);
    let guard = 0;
    while (next.length < scoutTarget && guard < 2000) {
      guard++;
      const pIdx = weightedPick(parentWeighted, rng);
      const parent = pop[pIdx];
      const team = parent.team.map((m) => (cloneMember(m)));
      const usedItems = new Set(team.map((m) => m.item));
      const usedSp = new Set(team.map((m) => m.species));

      const slotsByPerf = Array.from({ length: 6 }, (_, s) => ({
        s,
        score: slotContribution(pIdx, s),
      })).sort((a, b) => a.score - b.score);

      const replaceSlots = rng() < 0.75 ? [slotsByPerf[0].s] : [slotsByPerf[0].s, slotsByPerf[1].s];
      for (const slot of replaceSlots) {
        usedItems.delete(team[slot].item);
        usedSp.delete(team[slot].species);
        let newSp = weightedPick(scoutPool, rng);
        for (let t = 0; t < 20; t++) {
          const cand = weightedPick(scoutPool, rng);
          if (!usedSp.has(cand)) { newSp = cand; break; }
        }
        usedSp.add(newSp);
        team[slot] = recruitMember(newSp, usedItems);
        usedItems.add(team[slot].item);
      }

      tryPush({
        id: `g${nextGen}_sc_${next.length}`,
        gen: nextGen,
        origin: 'scout',
        world: parent.world,
        elo: 1500 + (elos[pIdx] - 1500) * 0.35,
        team,
      });
    }

    // 3. 上位派生・型微修正・1枠入替（25%）
    const variantTarget = scoutTarget + Math.round(n * 0.25);
    guard = 0;
    while (next.length < variantTarget && guard < 2000) {
      guard++;
      const pIdx = weightedPick(parentWeighted, rng);
      const parent = pop[pIdx];
      const team = parent.team.map((m) => (cloneMember(m)));
      const usedItems = new Set(team.map((m) => m.item));
      const usedSp = new Set(team.map((m) => m.species));

      const mode = rng();
      if (mode < 0.50) {
        const edits = rng() < 0.6 ? 1 : 2;
        for (let e = 0; e < edits; e++) {
          const slot = Math.floor(rng() * 6);
          usedItems.delete(team[slot].item);
          team[slot] = mutateMember(team[slot], usedItems, rng);
          usedItems.add(team[slot].item);
        }
      } else {
        const worstSlot = Array.from({ length: 6 }, (_, s) => ({
          s,
          score: slotContribution(pIdx, s),
        })).sort((a, b) => a.score - b.score)[rng() < 0.78 ? 0 : Math.floor(rng() * 6)].s;
        usedItems.delete(team[worstSlot].item);
        usedSp.delete(team[worstSlot].species);
        let newSp = FINAL_EVO_IDS[Math.floor(rng() * FINAL_EVO_IDS.length)];
        for (let t = 0; t < 20; t++) {
          const rPick = rng();
          const cand = rPick < 0.45
            ? weightedPick(strongSpPool, rng)
            : rPick < 0.75
              ? weightedPick(scoutPool, rng)
              : FINAL_EVO_IDS[Math.floor(rng() * FINAL_EVO_IDS.length)];
          if (!usedSp.has(cand)) { newSp = cand; break; }
        }
        team[worstSlot] = recruitMember(newSp, usedItems);
        usedItems.add(team[worstSlot].item);
      }

      tryPush({
        id: `g${nextGen}_vr_${next.length}`,
        gen: nextGen,
        origin: 'variant',
        world: parent.world,
        elo: 1500 + (elos[pIdx] - 1500) * 0.35,
        team,
      });
    }

    // 4. コア交叉（25%）：2 つの上位構築からそれぞれの主力 3 体ずつを合体（複数ワールド統合時は異世界コア交配も自然発生）
    const crossTarget = variantTarget + Math.round(n * 0.25);
    guard = 0;
    while (next.length < crossTarget && guard < 2000) {
      guard++;
      const aIdx = weightedPick(parentWeighted, rng);
      const bIdx = weightedPick(parentWeighted, rng);
      if (aIdx === bIdx) continue;
      const orderA = Array.from({ length: 6 }, (_, s) => s).sort(
        (x, y) => (memberPerf[aIdx][y].wins * 2 + memberPerf[aIdx][y].picked) - (memberPerf[aIdx][x].wins * 2 + memberPerf[aIdx][x].picked),
      );
      const orderB = Array.from({ length: 6 }, (_, s) => s).sort(
        (x, y) => (memberPerf[bIdx][y].wins * 2 + memberPerf[bIdx][y].picked) - (memberPerf[bIdx][x].wins * 2 + memberPerf[bIdx][x].picked),
      );
      const team: RankedMember[] = [];
      const usedSp = new Set<string>();
      const usedItems = new Set<string>();

      const addFrom = (srcTeam: RankedMember[], slots: number[], limit: number) => {
        for (const s of slots) {
          if (team.length >= limit) break;
          const m = srcTeam[s];
          if (usedSp.has(m.species)) continue;
          usedSp.add(m.species);
          let copy: RankedMember = cloneMember(m);
          if (usedItems.has(copy.item)) {
            copy = { ...copy, item: pickItemFor(SPECIES[copy.species], copy.ability, inferRole(copy), copy.moves, usedItems, rng) };
          }
          usedItems.add(copy.item);
          team.push(copy);
        }
      };
      addFrom(pop[aIdx].team, orderA, 3);
      addFrom(pop[bIdx].team, orderB, 6);
      while (team.length < 6) {
        const cand = weightedPick(scoutPool, rng);
        if (usedSp.has(cand)) continue;
        usedSp.add(cand);
        const m = recruitMember(cand, usedItems);
        usedItems.add(m.item);
        team.push(m);
      }
      if (rng() < 0.3) {
        const s = Math.floor(rng() * 6);
        usedItems.delete(team[s].item);
        team[s] = mutateMember(team[s], usedItems, rng);
        usedItems.add(team[s].item);
      }
      const wA = pop[aIdx].world ?? 'A';
      const wB = pop[bIdx].world ?? 'A';
      tryPush({
        id: `g${nextGen}_cx_${next.length}`,
        gen: nextGen,
        origin: 'crossover',
        world: wA === wB ? wA : `${wA}x${wB}`,
        elo: 1500 + ((elos[aIdx] + elos[bIdx]) / 2 - 1500) * 0.3,
        team,
      });
    }

    // 5. 対トップ 12 アンチメタ自動構築（10%）
    const top12Sp = snapshot.species.slice(0, 12).map((s) => s.id);
    const antiW = antiMetaWeights(top12Sp);
    const antiTarget = crossTarget + Math.round(n * 0.10);
    while (next.length < antiTarget) {
      const t = buildFreshTeam(`g${nextGen}_am_${next.length}`, nextGen, 'antimeta', antiW, rng);
      t.world = 'anti';
      next.push(t);
    }

    // 6. 逆頻度ワイルドカード探索枠（残り 10%）
    const invW = new Map<string, number>();
    for (const id of FINAL_EVO_IDS) {
      const cnt = spCountMap.get(id) ?? 0;
      invW.set(id, 1 / (1 + cnt * 0.6));
    }
    while (next.length < n) {
      const t = buildFreshTeam(`g${nextGen}_wc_${next.length}`, nextGen, 'wildcard', invW, rng);
      t.world = 'wild';
      next.push(t);
    }
    return next;
  }

  function printReport(state: EvolveState): void {
    const oldStats = new Map(RANKED_SPECIES_STATS.map((s) => [s.id, s]));
    const last = state.snapshots[state.snapshots.length - 1];
    const sourceWorlds = state.sourceWorlds ?? [];

    console.log(`\n========================================================================`);
    console.log(` 改良版・進化的ランクメタ実験レポート（単体スカウト ＋ 3 シード統合）`);
    console.log(` ワールド: ${state.world} | 最終進化 ${state.finalEvoCount} 種限定 | 構築数: ${state.popSize} | 最新世代: Gen ${last.gen}`);
    console.log(`========================================================================\n`);

    if (sourceWorlds.length > 0) {
      console.log('■ 各独立ワールド（統合前 Gen 5）の自然発生 Top 8 比較');
      for (const sw of sourceWorlds) {
        const t8 = sw.top30
          .slice(0, 8)
          .map((x) => `${SPECIES[x.id]?.name ?? x.id}(${x.teams}/${x.wr}%)`)
          .join(', ');
        console.log(`  World ${sw.world} (seed=${sw.seed}): ${t8}`);
      }
      console.log('');
    }

    console.log('■ 世代推移（多様性 & Top 5 顔ぶれ）');
    for (const s of state.snapshots) {
      const top5 = s.species
        .slice(0, 5)
        .map((x) => `${SPECIES[x.id]?.name ?? x.id}(${x.teams}/${x.wr}%)`)
        .join(', ');
      console.log(
        `  Gen ${s.gen}: 出現 ${s.uniqueSpecies}/${state.finalEvoCount}種 (上位帯 ${s.masterUniqueSpecies}種) | 実効種数 ${s.effectiveSpecies} | Top5: ${top5}`,
      );
    }

    const worldRankMaps = sourceWorlds.map((sw) => ({
      world: sw.world,
      set: new Set(sw.top30.map((x) => x.id)),
      rank: new Map(sw.top30.map((x, idx) => [x.id, idx + 1])),
    }));

    console.log(`\n■ Gen ${last.gen} 確定・自然発生 Top 30（採用数順・3ワールド再現性 ＆ 現行比較）`);
    console.log('順位 | モンスター名       | 3世界再現 | 採用(上位帯)   | 単体勝率 | 平滑WR | 平均Elo | 現行(1200中)   | 主力持ち物 / 特性');
    last.species.slice(0, 30).forEach((s, idx) => {
      const sp = SPECIES[s.id];
      const old = oldStats.get(s.id);
      const oldTeams = old ? `${old.teams} (${((old.teams / 1200) * 100).toFixed(1)}%)` : '0 (未採用!)';
      const newPct = ((s.teams / last.popSize) * 100).toFixed(1);
      const itemStr = s.topItems.slice(0, 2).map(([k]) => ITEMS[k]?.name ?? k).join('/');
      const abStr = s.topAbilities[0]?.[0] ?? '';
      const wBadge = worldRankMaps.length > 0
        ? worldRankMaps.map((wm) => (wm.set.has(s.id) ? `${wm.world}✓` : `${wm.world}-`)).join(' ')
        : ' - ';
      console.log(
        `${String(idx + 1).padStart(2)}位 | ${(sp?.name ?? s.id).padEnd(10, '　')} | ${wBadge.padEnd(8)} | ${String(s.teams).padStart(3)} (${newPct.padStart(4)}%) [${String(s.masterTeams).padStart(2)}] | ${String(s.wr).padStart(5)}%  | ${String(s.smoothedWr).padStart(5)}% | R${s.avgElo} | ${oldTeams.padEnd(14)} | ${itemStr} (${abStr})`,
      );
    });

    console.log(`\n■ 3 シード統合を生き抜いた「隠れ強モンスター」（現行 25 構築未満 or 未採用 → Gen ${last.gen} で大躍進）`);
    const gems = last.species
      .filter((s) => {
        const old = oldStats.get(s.id);
        return (!old || old.teams < 25) && (s.teams >= 10 || s.masterTeams >= 4);
      })
      .sort((a, b) => b.teams - a.teams || b.avgElo - a.avgElo)
      .slice(0, 20);
    for (const s of gems) {
      const sp = SPECIES[s.id];
      const old = oldStats.get(s.id);
      const mvs = s.topMoves.map(([k]) => MOVES[k]?.name ?? k).join('・');
      const items = s.topItems.slice(0, 2).map(([k]) => ITEMS[k]?.name ?? k).join('/');
      const wHits = worldRankMaps.filter((wm) => wm.set.has(s.id)).map((wm) => wm.world).join('') || '-';
      console.log(
        `  ★ ${sp?.name ?? s.id} (${sp?.types.join('/')}) [世界:${wHits}] : 現行 ${old?.teams ?? 0} → Gen${last.gen} ${s.teams}構築 (上位${s.masterTeams}, WR${s.wr}%, R${s.avgElo}) | ${items} | ${s.topAbilities[0]?.[0]} | 技: ${mvs}`,
      );
    }

    console.log(`\n■ 単体スカウト勝率ランキング Top 15（選出 30 回以上・採用が少なくても最強の単体スペック）`);
    const topIndiv = [...last.species]
      .filter((s) => s.picked >= 30)
      .sort((a, b) => b.smoothedWr - a.smoothedWr || b.wr - a.wr)
      .slice(0, 15);
    for (const s of topIndiv) {
      const sp = SPECIES[s.id];
      const old = oldStats.get(s.id);
      console.log(
        `  ◆ ${(sp?.name ?? s.id).padEnd(10, '　')} : 単体WR ${s.wr}% (平滑${s.smoothedWr}%, ${s.picked}選出) | Gen${last.gen} ${s.teams}構築 (上位${s.masterTeams}, R${s.avgElo}) | 現行 ${old?.teams ?? 0}構築`,
      );
    }

    console.log(`\n■ 現行 80 構築以上 vs 3 シード統合後の落差（過大評価／適正チェック）`);
    const lastMap = new Map(last.species.map((s) => [s.id, s]));
    const compareOld = RANKED_SPECIES_STATS.filter((o) => o.teams >= 80)
      .map((o) => {
        const cur = lastMap.get(o.id);
        const oldRate = (o.teams / 1200) * 100;
        const newRate = ((cur?.teams ?? 0) / last.popSize) * 100;
        const wHits = worldRankMaps.filter((wm) => wm.set.has(o.id)).length;
        return {
          id: o.id,
          oldTeams: o.teams,
          oldRate,
          newTeams: cur?.teams ?? 0,
          newRate,
          newWr: cur?.wr ?? 0,
          wHits,
          diff: newRate - oldRate,
        };
      })
      .sort((a, b) => b.newRate - a.newRate);
    for (const f of compareOld) {
      console.log(
        `  ${f.diff >= 0 ? '▲' : '▼'} ${(SPECIES[f.id]?.name ?? f.id).padEnd(10, '　')} : 現行 ${String(f.oldTeams).padStart(3)} (${f.oldRate.toFixed(1).padStart(4)}%) → 統合後 ${String(f.newTeams).padStart(3)} (${f.newRate.toFixed(1).padStart(4)}%, WR${String(f.newWr).padStart(5)}%) [3世界中${f.wHits}世界Top30]`,
      );
    }

    console.log(`\n■ Gen ${last.gen} 統合頂上決戦 Top 10 構築`);
    for (const t of last.top10Teams) {
      const names = t.species.map((id) => SPECIES[id]?.name ?? id).join(' / ');
      console.log(`  [${t.id} | ${t.world ?? '-'} | ${t.origin} | R${t.elo} | ${t.w}勝${t.l}敗] ${names}`);
    }
  }

  /** 自然発生した「技・特性・努力値配分・型・構築」の徹底解剖レポート */
  function printDeepReport(state: EvolveState): void {
    const last = state.snapshots[state.snapshots.length - 1];
    const pop = state.population;
    const n = pop.length;
    const sortedTeams = [...pop].sort((a, b) => b.elo - a.elo);
    const masterCut = Math.max(1, Math.floor(n * 0.2));
    const masterTeams = sortedTeams.slice(0, masterCut);

    // 1. カスタム EV 浸透率（全体 vs 上位20%）
    let allMembers = 0;
    let allCustom = 0;
    let masterMembers = 0;
    let masterCustom = 0;
    const globalMoves = new Map<string, number>();
    const globalAbs = new Map<string, number>();
    const globalItems = new Map<string, number>();
    const pairCounts = new Map<string, { n: number; eloSum: number }>();

    for (let i = 0; i < sortedTeams.length; i++) {
      const t = sortedTeams[i];
      const isMaster = i < masterCut;
      for (const m of t.team) {
        allMembers++;
        if (m.customEvs) allCustom++;
        if (isMaster) {
          masterMembers++;
          if (m.customEvs) masterCustom++;
        }
        globalAbs.set(m.ability, (globalAbs.get(m.ability) ?? 0) + 1);
        globalItems.set(m.item, (globalItems.get(m.item) ?? 0) + 1);
        for (const mv of m.moves) globalMoves.set(mv, (globalMoves.get(mv) ?? 0) + 1);
      }
      // 2体コア集計（上位帯ベース）
      if (isMaster) {
        const sps = [...new Set(t.team.map((m) => m.species))].sort();
        for (let a = 0; a < sps.length; a++) {
          for (let b = a + 1; b < sps.length; b++) {
            const key = `${sps[a]}+${sps[b]}`;
            const cur = pairCounts.get(key) ?? { n: 0, eloSum: 0 };
            cur.n++;
            cur.eloSum += t.elo;
            pairCounts.set(key, cur);
          }
        }
      }
    }

    console.log(`\n================================================================================`);
    console.log(` 自然発生「技・特性・努力値配分・型・構築」徹底解剖（Gen ${last.gen} / ${n}構築）`);
    console.log(`================================================================================`);
    console.log(
      `■ カスタム努力値（非ぶっぱ調整）の自然浸透率: 全体 ${((allCustom / allMembers) * 100).toFixed(1)}% (${allCustom}/${allMembers}) ｜ マスター上位20% ${((masterCustom / masterMembers) * 100).toFixed(1)}% (${masterCustom}/${masterMembers})`,
    );

    const topEntries = (mp: Map<string, number>, k: number) => [...mp.entries()].sort((a, b) => b[1] - a[1]).slice(0, k);
    console.log('\n■ 環境全体・自然発生「技」Top 15');
    console.log(
      '  ' + topEntries(globalMoves, 15).map(([k, v], i) => `${i + 1}.${MOVES[k]?.name ?? k}(${((v / allMembers) * 100).toFixed(1)}%)`).join(' / '),
    );
    console.log('\n■ 環境全体・自然発生「特性」Top 15');
    console.log(
      '  ' + topEntries(globalAbs, 15).map(([k, v], i) => `${i + 1}.${k}(${((v / allMembers) * 100).toFixed(1)}%)`).join(' / '),
    );
    console.log('\n■ 環境全体・自然発生「持ち物」Top 15');
    console.log(
      '  ' + topEntries(globalItems, 15).map(([k, v], i) => `${i + 1}.${ITEMS[k]?.name ?? k}(${((v / allMembers) * 100).toFixed(1)}%)`).join(' / '),
    );

    console.log(`\n■ マスター上位20%（${masterCut}構築）で自然発生した最強 2 体コア Top 12`);
    const topPairs = [...pairCounts.entries()]
      .sort((a, b) => b[1].n - a[1].n || b[1].eloSum / b[1].n - a[1].eloSum / a[1].n)
      .slice(0, 12);
    for (const [k, v] of topPairs) {
      const [a, b] = k.split('+');
      console.log(
        `  ★ ${SPECIES[a]?.name ?? a} ＋ ${SPECIES[b]?.name ?? b} : 上位帯 ${v.n}/${masterCut}構築 (${((v.n / masterCut) * 100).toFixed(1)}%) / 平均 R${Math.round(v.eloSum / v.n)}`,
      );
    }

    // 2. Top 15 種族の「特性・持ち物・技・努力値配分・性格・複数型分岐」完全解剖
    console.log(`\n■ Top 15 種族の自然発生「型・努力値・技・特性」完全解剖（Gen ${last.gen}）`);
    for (const spStat of last.species.slice(0, 15)) {
      const sp = SPECIES[spStat.id];
      const instances: { m: RankedMember; elo: number }[] = [];
      for (const t of sortedTeams) {
        for (const m of t.team) {
          if (m.species === spStat.id) instances.push({ m, elo: t.elo });
        }
      }
      if (!instances.length) continue;
      const cnt = instances.length;
      const abMap = new Map<string, number>();
      const itemMap = new Map<string, number>();
      const mvMap = new Map<string, number>();
      const natMap = new Map<string, number>();
      const evSums: Record<keyof Stats, number> = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
      let customCnt = 0;
      // 型クラスタリング（特性 + 持ち物 + 役割帯）
      const archMap = new Map<string, { n: number; eloSum: number; best: RankedMember; bestElo: number }>();

      for (const { m, elo } of instances) {
        abMap.set(m.ability, (abMap.get(m.ability) ?? 0) + 1);
        itemMap.set(m.item, (itemMap.get(m.item) ?? 0) + 1);
        natMap.set(m.nature, (natMap.get(m.nature) ?? 0) + 1);
        for (const mv of m.moves) mvMap.set(mv, (mvMap.get(mv) ?? 0) + 1);
        const evs = resolveSetEvs(m);
        for (const k of EV_KEYS) evSums[k] += evs[k] ?? 0;
        if (m.customEvs) customCnt++;

        const archKey = `${m.ability}|${m.item}|${inferRole(m)}`;
        const cur = archMap.get(archKey);
        if (!cur) archMap.set(archKey, { n: 1, eloSum: elo, best: m, bestElo: elo });
        else {
          cur.n++;
          cur.eloSum += elo;
          if (elo > cur.bestElo) { cur.best = m; cur.bestElo = elo; }
        }
      }

      const fmtDist = (mp: Map<string, number>, k: number, labelFn: (id: string) => string) =>
        topEntries(mp, k).map(([id, v]) => `${labelFn(id)} ${Math.round((v / cnt) * 100)}%`).join(' / ');
      const avgEv = EV_KEYS.map((k) => `${({ hp: 'H', atk: 'A', def: 'B', spa: 'C', spd: 'D', spe: 'S' })[k]}${Math.round(evSums[k] / cnt)}`).join(' ');

      console.log(`\n【${sp?.name ?? spStat.id}】(${sp?.types.join('/')}) 採用 ${cnt}構築 (上位帯${spStat.masterTeams}) | 単体WR ${spStat.wr}% | 平均 R${spStat.avgElo}`);
      console.log(`  特性: ${fmtDist(abMap, 3, (x) => x)}`);
      console.log(`  持物: ${fmtDist(itemMap, 4, (x) => ITEMS[x]?.name ?? x)}`);
      console.log(`  性格: ${fmtDist(natMap, 4, (x) => x)}`);
      console.log(`  技  : ${fmtDist(mvMap, 6, (x) => MOVES[x]?.name ?? x)}`);
      console.log(`  努力値平均: ${avgEv}（カスタム調整率 ${Math.round((customCnt / cnt) * 100)}%）`);

      const topArchs = [...archMap.values()].sort((a, b) => b.n - a.n || b.bestElo - a.bestElo).slice(0, 3);
      topArchs.forEach((a, i) => {
        const b = a.best;
        const mvs = b.moves.map((id) => MOVES[id]?.name ?? id).join('・');
        console.log(
          `  型${i + 1} (${a.n}体/平均R${Math.round(a.eloSum / a.n)}/最高R${Math.round(a.bestElo)}): ${b.ability}＠${ITEMS[b.item]?.name ?? b.item} [${b.nature} / ${formatSetEvs(b)}] 技:${mvs}`,
        );
      });
    }

    // 3. Gen 16 最強チャンピオン 6 構築フルレシピ
    console.log(`\n■ Gen ${last.gen} 最強チャンピオン Top 6 構築（6 体フルレシピ）`);
    for (const t of last.top10Teams.slice(0, 6)) {
      console.log(`\n▼ [${t.id} | ${t.world ?? '-'} | ${t.origin} | R${t.elo} | ${t.w}勝${t.l}敗]`);
      for (const m of t.members) {
        const spName = SPECIES[m.species]?.name ?? m.species;
        const itName = ITEMS[m.item]?.name ?? m.item;
        const mvs = m.moves.map((id) => MOVES[id]?.name ?? id).join(' / ');
        console.log(`    - ${spName}（${m.ability}）＠${itName}｜${m.nature}｜${formatSetEvs(m)}｜${mvs}`);
      }
    }
    void masterTeams;
  }

  async function main() {
    const t0 = Date.now();
    let state: EvolveState;

    if (hasFlag('--deep-report')) {
      const loaded = JSON.parse(fs.readFileSync(statePath, 'utf8')) as EvolveState;
      printReport(loaded);
      printDeepReport(loaded);
      return;
    }

    if (openLeagueArg) {
      const [v3Path, v4Path] = openLeagueArg.split(',').map((s) => s.trim()).filter(Boolean);
      const v3State = v3Path ? (JSON.parse(fs.readFileSync(v3Path, 'utf8')) as EvolveState) : null;
      const v4State = v4Path ? (JSON.parse(fs.readFileSync(v4Path, 'utf8')) as EvolveState) : null;
      const rngO = seededRng(baseSeed);
      const finalSet = new Set(FINAL_EVO_IDS);
      const openPop: EvolvedTeam[] = [];
      const sigSeen = new Map<string, number>();
      const speciesArchive: Record<string, ArchivedSet[]> = {};

      const addArchive = (mem: RankedMember, score: number) => {
        if (!finalSet.has(mem.species)) return;
        const arr = speciesArchive[mem.species] ?? [];
        const sig = `${mem.ability}|${mem.item}|${mem.nature}|${[...mem.moves].sort().join(',')}`;
        const ex = arr.find((x) => `${x.member.ability}|${x.member.item}|${x.member.nature}|${[...x.member.moves].sort().join(',')}` === sig);
        if (ex) ex.score = Math.max(ex.score, score);
        else arr.push({ score, member: cloneMember(mem) });
        arr.sort((a, b) => b.score - a.score);
        speciesArchive[mem.species] = arr.slice(0, 3);
      };

      // 永続アーカイブを V4 + V3 + 手組みトップから統合（全 259 最終進化の最強実績型を初期装備）
      if (v4State?.speciesArchive) {
        for (const [sp, list] of Object.entries(v4State.speciesArchive)) {
          for (const a of list) addArchive(a.member, a.score);
        }
      }
      if (v3State) {
        for (const t of v3State.population) {
          const sc = (t.elo - 1500) / 2000;
          for (const m of t.team) addArchive(m, sc);
        }
      }

      const pushUnique = (id: string, world: string, origin: EvolvedTeam['origin'], team: RankedMember[], maxDup = 2): boolean => {
        if (team.length !== 6 || !team.every((m) => finalSet.has(m.species))) return false;
        const sig = teamSignature(team);
        const c = sigSeen.get(sig) ?? 0;
        if (c >= maxDup) return false;
        sigSeen.set(sig, c + 1);
        openPop.push({ id, gen: fromGen, origin, world, elo: 1500, team: team.map(cloneMember) });
        return true;
      };

      // 1) 手組み公式プール（160 枠: 公式サンプル 20 ＋ 実測レート上位 80 ＋ 多様アーキタイプ 60）
      const curTarget = Math.round(popSize * (1 / 3));
      const allCurated = [...RANKED_SAMPLE_PARTIES, ...ALL_RANKED_TEAMS];
      const byId = new Map<string, typeof ALL_RANKED_TEAMS[number]>();
      for (const t of allCurated) if (!byId.has(t.id)) byId.set(t.id, t);

      let curAdded = 0;
      for (const sp of RANKED_SAMPLE_PARTIES) {
        if (curAdded >= curTarget) break;
        if (pushUnique(`cur_${sp.id}`, 'CUR', 'init', sp.team, 1)) {
          curAdded++;
          for (const m of sp.team) addArchive(m, 0.08);
        }
      }
      const ratedIds = Object.entries(RANKED_EMPIRICAL_RATINGS)
        .sort((a, b) => b[1] - a[1])
        .map(([id]) => id);
      const topHalfTarget = Math.min(curTarget, curAdded + Math.round(curTarget * 0.55));
      for (const id of ratedIds) {
        if (curAdded >= topHalfTarget) break;
        const t = byId.get(id);
        if (!t) continue;
        if (pushUnique(`cur_${t.id}`, 'CUR', 'init', t.team, 1)) {
          curAdded++;
          const bonus = ((RANKED_EMPIRICAL_RATINGS[id] ?? 1600) - 1500) / 1800;
          for (const m of t.team) addArchive(m, bonus);
        }
      }
      // 残り手組み枠は中位〜多様アーキタイプから均等サンプル
      const restCur = [...byId.values()];
      for (let i = restCur.length - 1; i > 0; i--) {
        const j = Math.floor(rngO() * (i + 1));
        [restCur[i], restCur[j]] = [restCur[j], restCur[i]];
      }
      for (const t of restCur) {
        if (curAdded >= curTarget) break;
        if (pushUnique(`cur_${t.id}`, 'CUR', 'init', t.team, 1)) {
          curAdded++;
          for (const m of t.team) addArchive(m, 0.04);
        }
      }

      // 2) ゼロバイアス 3 世界進化 V3 上位（160 枠）
      const v3Target = Math.round(popSize * (1 / 3));
      let v3Added = 0;
      if (v3State) {
        const sortedV3 = [...v3State.population].sort((a, b) => b.elo - a.elo);
        for (const t of sortedV3) {
          if (v3Added >= v3Target) break;
          if (pushUnique(`v3_${t.id}`, 'V3', 'init', t.team, 2)) v3Added++;
        }
      }

      // 3) V4 発掘進化 上位（80 枠）
      const v4Target = Math.round(popSize * (1 / 6));
      let v4Added = 0;
      if (v4State) {
        const sortedV4 = [...v4State.population].sort((a, b) => b.elo - a.elo);
        for (const t of sortedV4) {
          if (v4Added >= v4Target) break;
          if (pushUnique(`v4_${t.id}`, 'V4', 'init', t.team, 2)) v4Added++;
        }
      }

      // 4) 全 259 最終進化アーカイブ・ワイルドカード（残り ~80 枠：全種族の再挑戦枠）
      const deck: string[] = [...FINAL_EVO_IDS];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rngO() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      let cursor = 0;
      let wcAdded = 0;
      while (openPop.length < popSize) {
        const usedSp = new Set<string>();
        const usedItems = new Set<string>();
        const team: RankedMember[] = [];
        while (team.length < 6) {
          const sp = deck[cursor % deck.length];
          cursor++;
          if (usedSp.has(sp)) continue;
          usedSp.add(sp);
          const arch = speciesArchive[sp];
          let mem: RankedMember;
          if (arch && arch.length > 0 && rngO() < 0.85) {
            mem = cloneMember(arch[Math.floor(rngO() * arch.length)].member);
            if (usedItems.has(mem.item)) {
              mem = { ...mem, item: pickItemFor(SPECIES[sp], mem.ability, inferRole(mem), mem.moves, usedItems, rngO) };
            }
          } else {
            mem = generateMember(sp, usedItems, rngO);
          }
          usedItems.add(mem.item);
          team.push(mem);
        }
        if (pushUnique(`wc_${wcAdded}`, 'WILD', 'wildcard', team, 1)) wcAdded++;
      }

      console.log(
        `[Open Ecosystem League] Seeded ${openPop.length} teams (CUR:${curAdded} + V3:${v3Added} + V4:${v4Added} + WILD:${wcAdded}) | archived ${Object.keys(speciesArchive).length}/${FINAL_EVO_IDS.length} final-evo species`,
      );
      state = {
        world: 'OPEN',
        seed: baseSeed,
        popSize: openPop.length,
        roundsPerGen,
        matchesPerRound,
        finalEvoCount: FINAL_EVO_IDS.length,
        currentGen: fromGen - 1,
        hallOfFame: [],
        speciesArchive,
        population: openPop,
        snapshots: [],
      };
    } else if (mergeArg) {
      const paths = mergeArg.split(',').map((s) => s.trim()).filter(Boolean);
      const worlds = paths.map((p) => JSON.parse(fs.readFileSync(p, 'utf8')) as EvolveState);
      const perWorld = Math.floor(popSize / worlds.length);
      const mergedPop: EvolvedTeam[] = [];
      const sourceWorlds: SourceWorldInfo[] = [];

      for (const w of worlds) {
        const lastSnap = w.snapshots[w.snapshots.length - 1];
        sourceWorlds.push({
          world: w.world,
          seed: w.seed,
          gen: w.currentGen,
          top30: lastSnap.species.slice(0, 30).map((s) => ({
            id: s.id,
            teams: s.teams,
            wr: s.wr,
            avgElo: s.avgElo,
          })),
        });
        const sorted = [...w.population].sort((a, b) => b.elo - a.elo).slice(0, perWorld);
        const meanElo = sorted.reduce((acc, t) => acc + t.elo, 0) / Math.max(1, sorted.length);
        for (let i = 0; i < sorted.length; i++) {
          const src = sorted[i];
          mergedPop.push({
            id: `m_${w.world}_${i}`,
            gen: fromGen,
            origin: src.origin,
            world: w.world,
            elo: 1500 + (src.elo - meanElo) * 0.5,
            team: src.team.map(cloneMember),
          });
        }
      }
      console.log(
        `Merged ${worlds.length} worlds (${worlds.map((w) => `${w.world}:${perWorld}`).join(' + ')}) = ${mergedPop.length} teams for Gen ${fromGen}..${toGen}`,
      );
      state = {
        world: worlds.map((w) => w.world).join('+'),
        seed: baseSeed,
        popSize: mergedPop.length,
        roundsPerGen,
        matchesPerRound,
        finalEvoCount: FINAL_EVO_IDS.length,
        currentGen: fromGen - 1,
        sourceWorlds,
        population: mergedPop,
        snapshots: [],
      };
    } else if (fs.existsSync(statePath) && fromGen > 0) {
      state = JSON.parse(fs.readFileSync(statePath, 'utf8')) as EvolveState;
      console.log(`Loaded checkpoint ${statePath} (world=${state.world}) at Gen ${state.currentGen} (pop=${state.popSize})`);
      // もし前回のチャンクが --advance なしで終了していた場合（population が currentGen のまま）は、
      // 1 世代ぶん進化させてから fromGen を開始する
      if (hasFlag('--resume-evolve') && state.snapshots.length > 0 && state.population[0]?.gen === state.currentGen) {
        const lastSnap = state.snapshots[state.snapshots.length - 1];
        const elos = state.population.map((t) => t.elo);
        const spWrMap = new Map(lastSnap.species.map((s) => [s.id, s.smoothedWr / 100]));
        const bestSetMap = new Map<string, RankedMember>();
        for (const s of lastSnap.species) {
          if (s.bestSet) bestSetMap.set(s.id, cloneMember(s.bestSet));
        }
        const syntheticPerf = state.population.map((t) =>
          t.team.map((m) => {
            const w = spWrMap.get(m.species) ?? 0.5;
            return { picked: 10, wins: Math.round(w * 10) };
          }),
        );
        const rngBridge = seededRng((state.seed + state.currentGen * 99991 + 777) >>> 0 || 1);
        state.population = evolveNextGeneration(fromGen, state.population, elos, syntheticPerf, lastSnap, bestSetMap, rngBridge);
        console.log(`Bridged Gen ${state.currentGen} → Gen ${fromGen} (custom EV mutation enabled!)`);
      }
    } else {
      const workersInit = discoverSets > 0 ? createWorkers() : null;
      const speciesArchive: Record<string, ArchivedSet[]> = {};
      if (discoverSets > 0 && workersInit) {
        try {
          console.log(
            `[Phase 0 Set Discovery] Testing ${discoverSets} diverse sets × ${FINAL_EVO_IDS.length} final-evo species (${discoverSets * FINAL_EVO_IDS.length} sets, zero bias)...`,
          );
          const dStart = Date.now();
          const rngD = seededRng((baseSeed ^ 0x51a7c3) >>> 0 || 1);
          const allCandidates: { sp: string; member: RankedMember }[] = [];
          for (const sp of FINAL_EVO_IDS) {
            for (let k = 0; k < discoverSets; k++) {
              allCandidates.push({ sp, member: generateMember(sp, new Set<string>(), rngD) });
            }
          }
          // シャッフルして 6 体チームへ均等パッキング（同種重複なし・アイテム重複解消）
          for (let i = allCandidates.length - 1; i > 0; i--) {
            const j = Math.floor(rngD() * (i + 1));
            [allCandidates[i], allCandidates[j]] = [allCandidates[j], allCandidates[i]];
          }
          const trialTeams: EvolvedTeam[] = [];
          const pool = [...allCandidates];
          while (pool.length >= 6) {
            const team: RankedMember[] = [];
            const usedSp = new Set<string>();
            const usedItems = new Set<string>();
            for (let scan = pool.length - 1; scan >= 0 && team.length < 6; scan--) {
              const c = pool[scan];
              if (usedSp.has(c.sp)) continue;
              pool.splice(scan, 1);
              usedSp.add(c.sp);
              let mem = cloneMember(c.member);
              if (usedItems.has(mem.item)) {
                mem = { ...mem, item: pickItemFor(SPECIES[c.sp], mem.ability, inferRole(mem), mem.moves, usedItems, rngD) };
              }
              usedItems.add(mem.item);
              team.push(mem);
            }
            if (team.length === 6) {
              trialTeams.push({ id: `disc_${trialTeams.length}`, gen: -1, origin: 'init', world: worldLabel, elo: 1500, team });
            } else {
              break;
            }
          }
          const oppTrial = trialTeams.map(toOpponentTeam);
          await initWorkers(workersInit, oppTrial);
          const trialLiveElo = trialTeams.map(() => 1500);
          const trialMatches: MatchResult[] = [];
          for (let r = 0; r < 3; r++) {
            const pairs = buildSwissPairs(trialLiveElo, baseSeed ^ 0x7777, 0, r, 4, rngD);
            const res = await runPairs(workersInit, pairs);
            trialMatches.push(...res);
            for (const m of res) {
              const expA = 1 / (1 + Math.pow(10, (trialLiveElo[m.b] - trialLiveElo[m.a]) / 400));
              trialLiveElo[m.a] += 24 * (m.scoreA - expA);
              trialLiveElo[m.b] -= 24 * (m.scoreA - expA);
            }
          }
          const trialElo = fitElo(trialTeams.length, trialMatches);
          const tGames = new Array<number>(trialTeams.length).fill(0);
          const tPerf = trialTeams.map(() => Array.from({ length: 6 }, () => ({ picked: 0, wins: 0 })));
          for (const m of trialMatches) {
            tGames[m.a]++;
            tGames[m.b]++;
            for (const s of m.pickA) {
              if (s >= 0 && s < 6) { tPerf[m.a][s].picked++; if (m.scoreA === 1) tPerf[m.a][s].wins++; }
            }
            for (const s of m.pickB) {
              if (s >= 0 && s < 6) { tPerf[m.b][s].picked++; if (m.scoreA === 0) tPerf[m.b][s].wins++; }
            }
          }
          for (let i = 0; i < trialTeams.length; i++) {
            const tg = Math.max(1, tGames[i]);
            for (let s = 0; s < 6; s++) {
              const mem = trialTeams[i].team[s];
              const p = tPerf[i][s];
              const pr = p.picked / tg;
              const sm = (p.wins + 3) / (p.picked + 6);
              const score = (sm - 0.5) * Math.min(1, pr / 0.35) + 0.08 * Math.min(0.65, pr) + (trialElo[i] - 1500) / 4000;
              const arr = speciesArchive[mem.species] ?? [];
              arr.push({ score, member: cloneMember(mem) });
              arr.sort((a, b) => b.score - a.score);
              speciesArchive[mem.species] = arr.slice(0, 2);
            }
          }
          console.log(
            `[Phase 0 Set Discovery] Done: ${trialMatches.length} matches across ${trialTeams.length} trial teams in ${((Date.now() - dStart) / 1000).toFixed(1)}s | archived ${Object.keys(speciesArchive).length}/${FINAL_EVO_IDS.length} species`,
          );
        } finally {
          await Promise.all(workersInit.map((w) => w.terminate()));
        }
      }

      console.log(
        `Initializing zero-bias World ${worldLabel} (seed=${baseSeed}) across ${FINAL_EVO_IDS.length} final-evolution species (pop=${popSize})...`,
      );
      const rng0 = seededRng(baseSeed);
      const deck: string[] = [];
      while (deck.length < popSize * 6) {
        const shuffled = [...FINAL_EVO_IDS];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(rng0() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        deck.push(...shuffled);
      }
      const population: EvolvedTeam[] = [];
      let cursor = 0;
      for (let i = 0; i < popSize; i++) {
        const usedSp = new Set<string>();
        const usedItems = new Set<string>();
        const team: RankedMember[] = [];
        while (team.length < 6) {
          let sp = deck[cursor % deck.length];
          cursor++;
          if (usedSp.has(sp)) {
            sp = FINAL_EVO_IDS[Math.floor(rng0() * FINAL_EVO_IDS.length)];
            if (usedSp.has(sp)) continue;
          }
          usedSp.add(sp);
          const arch = speciesArchive[sp];
          let member: RankedMember;
          if (arch && arch.length > 0 && rng0() < 0.85) {
            member = cloneMember(arch[Math.floor(rng0() * arch.length)].member);
            if (usedItems.has(member.item)) {
              member = { ...member, item: pickItemFor(SPECIES[sp], member.ability, inferRole(member), member.moves, usedItems, rng0) };
            }
          } else {
            member = generateMember(sp, usedItems, rng0);
          }
          usedItems.add(member.item);
          team.push(member);
        }
        population.push({ id: `${worldLabel}_g0_${i}`, gen: 0, origin: 'init', world: worldLabel, elo: 1500, team });
      }
      state = {
        world: worldLabel,
        seed: baseSeed,
        popSize,
        roundsPerGen,
        matchesPerRound,
        finalEvoCount: FINAL_EVO_IDS.length,
        currentGen: -1,
        hallOfFame: [],
        speciesArchive,
        population,
        snapshots: [],
      };
    }

    if (!state.hallOfFame) state.hallOfFame = [];
    if (!state.speciesArchive) state.speciesArchive = {};

    const workers = createWorkers();
    try {
      for (let gen = fromGen; gen <= toGen; gen++) {
        const gStart = Date.now();
        const rng = seededRng((state.seed + gen * 99991) >>> 0 || 1);
        const n = state.population.length;
        const hof = state.hallOfFame ?? [];
        const oppTeams = [...state.population.map(toOpponentTeam), ...hof.map(toOpponentTeam)];
        await initWorkers(workers, oppTeams);

        const liveElo = state.population.map((t) => t.elo);
        const allMatches: MatchResult[] = [];
        for (let r = 0; r < state.roundsPerGen; r++) {
          const pairs = buildSwissPairs(liveElo, state.seed, gen, r, state.matchesPerRound, rng);
          const res = await runPairs(workers, pairs);
          allMatches.push(...res);
          for (const m of res) {
            const expA = 1 / (1 + Math.pow(10, (liveElo[m.b] - liveElo[m.a]) / 400));
            const k = 24;
            liveElo[m.a] += k * (m.scoreA - expA);
            liveElo[m.b] -= k * (m.scoreA - expA);
          }
        }

        // ★ 殿堂入りアンカー戦（閉鎖メタ過学習防止 ＋ 絶対レート較正）
        if (hofMatches > 0) {
          if (hof.length > 0) {
            const hofPairs: MatchPair[] = [];
            let pSeed = (state.seed + gen * 31337 + 999) >>> 0 || 1;
            for (let i = 0; i < n; i++) {
              const offset = Math.floor(rng() * hof.length);
              for (let k = 0; k < hofMatches; k++) {
                const hIdx = n + ((offset + k) % hof.length);
                pSeed = (pSeed + 1013904223) >>> 0 || 1;
                hofPairs.push(k % 2 === 0 ? { a: i, b: hIdx, seed: pSeed } : { a: hIdx, b: i, seed: pSeed });
              }
            }
            const hofRes = await runPairs(workers, hofPairs);
            allMatches.push(...hofRes);
          } else {
            // Gen 0 は HoF がまだ空なので同数の追加スイス戦を実施して試合数を揃える
            const extraRounds = Math.max(1, Math.round(hofMatches / state.matchesPerRound));
            for (let er = 0; er < extraRounds; er++) {
              const pairs = buildSwissPairs(liveElo, state.seed, gen, state.roundsPerGen + er, state.matchesPerRound, rng);
              const res = await runPairs(workers, pairs);
              allMatches.push(...res);
            }
          }
        }

        const jointElo = fitElo(n + hof.length, allMatches);
        const fittedElo = jointElo.slice(0, n);
        // 現世代平均が 1500 付近になるよう基準化（ただし HoF との相対差は維持済み）
        const curMean = fittedElo.reduce((a, b) => a + b, 0) / Math.max(1, n);
        for (let i = 0; i < n; i++) {
          fittedElo[i] = 1500 + (fittedElo[i] - curMean);
          state.population[i].elo = fittedElo[i];
        }

        const { snapshot, memberPerf, bestSetBySpecies, bestScoreBySp, teamGames } = summarizeGeneration(
          gen,
          state.population,
          fittedElo,
          allMatches,
        );
        state.snapshots.push(snapshot);
        state.currentGen = gen;

        // 永続 speciesArchive を更新（各種族の上位 2 実績型を保持）
        for (const [sp, mem] of bestSetBySpecies.entries()) {
          const sc = bestScoreBySp.get(sp) ?? 0;
          const arr = state.speciesArchive[sp] ?? [];
          const sig = `${mem.ability}|${mem.item}|${mem.nature}|${[...mem.moves].sort().join(',')}`;
          const exists = arr.find((x) => `${x.member.ability}|${x.member.item}|${x.member.nature}|${[...x.member.moves].sort().join(',')}` === sig);
          if (exists) {
            exists.score = Math.max(exists.score, sc);
          } else {
            arr.push({ score: sc, member: cloneMember(mem) });
          }
          arr.sort((a, b) => b.score - a.score);
          state.speciesArchive[sp] = arr.slice(0, 2);
        }

        // 殿堂入り更新（当世代トップからユニーク構築 2 チームを凍結追加・最大 24 チーム）
        const sortedForHof = Array.from({ length: n }, (_, i) => i).sort((a, b) => fittedElo[b] - fittedElo[a]);
        const hofSigs = new Set(hof.map((t) => teamSignature(t.team)));
        let addedHof = 0;
        for (const idx of sortedForHof) {
          if (addedHof >= 2) break;
          const cand = state.population[idx];
          const sig = teamSignature(cand.team);
          if (hofSigs.has(sig)) continue;
          hofSigs.add(sig);
          hof.push({
            ...cand,
            id: `hof_g${gen}_${addedHof}`,
            team: cand.team.map(cloneMember),
          });
          addedHof++;
        }
        while (hof.length > 24) hof.shift();
        state.hallOfFame = hof;

        const sec = ((Date.now() - gStart) / 1000).toFixed(1);
        const top5 = snapshot.species
          .slice(0, 5)
          .map((x) => `${SPECIES[x.id]?.name ?? x.id}(${x.teams}/選${x.pickRate ?? '-'}%/勝${x.wr}%)`)
          .join(', ');
        console.log(
          `[${state.world} Gen ${gen}] ${allMatches.length} matches (HoF=${hof.length}) in ${sec}s | sp=${snapshot.uniqueSpecies} (eff=${snapshot.effectiveSpecies}) | Top5: ${top5}`,
        );

        if (gen < toGen || hasFlag('--advance')) {
          state.population = evolveNextGeneration(
            gen + 1,
            state.population,
            fittedElo,
            memberPerf,
            snapshot,
            bestSetBySpecies,
            rng,
            state.speciesArchive,
            teamGames,
          );
        }
        fs.writeFileSync(statePath, JSON.stringify(state));
      }
      console.log(`[${state.world}] Gen ${fromGen}..${toGen} done in ${((Date.now() - t0) / 1000).toFixed(1)}s → ${statePath}`);
      if (hasFlag('--print')) printReport(state);
      if (hasFlag('--deep')) printDeepReport(state);
    } finally {
      await Promise.all(workers.map((w) => w.terminate()));
    }
  }

  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
