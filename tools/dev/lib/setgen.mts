/**
 * 合法な 型（セット）を つくる・変異させる 共通部品（evolve_ranked_meta.mts の 生成器を 切り出したもの）。
 * meta_forge.mts（超大規模の 型発掘）から 使う。evolve_ranked_meta.mts 自体は 過去の 実験の 再現のため そのまま 残す。
 */
import { FACILITY_BANNED, resolveSetEvs, type EvSpread } from '../../../src/data/facility';
import { ITEM_LIST, ITEMS } from '../../../src/data/items';
import { canLearnTm, effPower, eggMovesOf, learnsetOf } from '../../../src/data/learnsets';
import { MOVES } from '../../../src/data/moves';
import type { RankedMember } from '../../../src/data/rankedTeams';
import type { MoveData, SpeciesData, Stats } from '../../../src/data/schema';
import { ALL_SPECIES_LIST, SPECIES } from '../../../src/data/species';
import { effectiveness, TYPES, type TypeId } from '../../../src/data/types';

const BANNED_SET = new Set(FACILITY_BANNED);
const TM_MOVE_IDS: readonly string[] = [
  ...new Set(ITEM_LIST.map((i) => i.tmMove).filter((id): id is string => !!id && !!MOVES[id])),
];

export const FINAL_EVO_SPECIES: readonly SpeciesData[] = ALL_SPECIES_LIST.filter(
  (sp) => !BANNED_SET.has(sp.id) && (!sp.evo || sp.evo.length === 0),
);
export const FINAL_EVO_IDS: readonly string[] = FINAL_EVO_SPECIES.map((s) => s.id);

const LEGAL_MOVES_CACHE = new Map<string, MoveData[]>();
export function legalMovesOf(sp: SpeciesData): MoveData[] {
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

export function legalAbilitiesOf(sp: SpeciesData): string[] {
  const out = [...sp.abilities];
  if (sp.hidden && !out.includes(sp.hidden)) out.push(sp.hidden);
  return out;
}

// =============================================================================
// 2. 汎用スマート型ジェネレーター ＆ 変異オペレーター（全最終進化に平等適用）
// =============================================================================
const NON_BATTLE_ABILITIES = new Set(['pickup', 'run_away']);

export const PIVOT_MOVES = new Set(['hirahira_gaeri', 'inazuma_gaeri', 'kururin_turn', 'sutezerifu']);
export const RECOVERY_MOVES = new Set([
  'hitoyasumi', 'hane_tatamu', 'tsukiyo_iyashi', 'hinata_gochisou', 'koke_no_futon',
]);
const HAZARD_MOVES = new Set(['ukiishi_wana', 'doku_togemaki', 'nebaneba_ami', 'hibiware_no_chi']);
const SCREEN_MOVES = new Set(['kagami_tobari', 'nijiiro_tobari']);
const STRONG_STATUS_MOVES = new Set([
  'yurameku_hidama', 'shibire_nami', 'nenne_kona', 'mouichido', 'migawari_ningyou',
  'gacchiri_guard', 'sakasama_heya', 'omori_juuryoku', 'suitori_tane', 'moudoku_shizuku',
  'torikaekko', 'sora_souji', 'oiharai_koe', 'nemuke_sasoi',
]);

export type RoleId = 'phys_fast' | 'phys_bulky' | 'spec_fast' | 'spec_bulky' | 'wall_phys' | 'wall_spec';

export function weightedPick<T>(items: readonly { item: T; w: number }[], rng: () => number): T {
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

export function pickAbility(sp: SpeciesData, rng: () => number): string {
  const abs = legalAbilitiesOf(sp);
  if (abs.length === 1) return abs[0];
  const weighted = abs.map((ab) => ({
    item: ab,
    w: NON_BATTLE_ABILITIES.has(ab) ? 0.15 : 1.0,
  }));
  return weightedPick(weighted, rng);
}

export function pickRole(sp: SpeciesData, ability: string, moves: MoveData[], rng: () => number): RoleId {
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

export function evAndNatureFor(role: RoleId, sp: SpeciesData, rng: () => number): { ev: EvSpread; nature: string } {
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

export function pickFourMoves(sp: SpeciesData, ability: string, role: RoleId, legal: MoveData[], rng: () => number, allowStatus: boolean): string[] {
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

export function pickItemFor(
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

export function cloneMember(m: RankedMember): RankedMember {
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

export function mutateEvsAndNature(m: RankedMember, rng: () => number): { ev: EvSpread; customEvs?: Partial<Stats>; nature: string } {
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

export function generateMember(spId: string, usedItems: Set<string>, rng: () => number): RankedMember {
  const sp = SPECIES[spId];
  const legal = legalMovesOf(sp);
  const ability = pickAbility(sp, rng);
  const role = pickRole(sp, ability, legal, rng);
  const { ev, nature } = evAndNatureFor(role, sp, rng);
  const wantAllAttacks = (role !== 'wall_phys' && role !== 'wall_spec') && rng() < 0.35;
  const moves = pickFourMoves(sp, ability, role, legal, rng, !wantAllAttacks);
  const item = pickItemFor(sp, ability, role, moves, usedItems, rng);
  const m: RankedMember = { tier: 5, role: 'breaker', species: spId, ability, item, nature, ev, moves };
  // 35% で最初からカスタム努力値スプリットを試す
  if (rng() < 0.35) {
    const tuned = mutateEvsAndNature(m, rng);
    m.ev = tuned.ev;
    m.customEvs = tuned.customEvs;
    m.nature = tuned.nature;
  }
  return m;
}

export function mutateMember(m: RankedMember, usedItems: Set<string>, rng: () => number): RankedMember {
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

export function inferRole(m: RankedMember): RoleId {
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


const WEATHER_ABILITIES = new Set(['drizzle', 'drought', 'sand_stream', 'snow_warning']);

/** 生成した 型に ランク戦用の tier / role を つける（ゲームの データ形式に そろえる） */
export function finalizeMember(m: RankedMember): RankedMember {
  const role0 = inferRole(m);
  const role: RankedMember['role'] = WEATHER_ABILITIES.has(m.ability) ? 'weather'
    : m.moves.some((id) => PIVOT_MOVES.has(id)) && (role0 === 'wall_phys' || role0 === 'wall_spec' || role0 === 'phys_bulky' || role0 === 'spec_bulky') ? 'pivot'
      : role0 === 'wall_phys' || role0 === 'wall_spec' ? 'wall'
        : role0 === 'phys_fast' || role0 === 'spec_fast' ? 'sweeper'
          : 'breaker';
  const out: RankedMember = { tier: 5, role, species: m.species, ability: m.ability, item: m.item, nature: m.nature, ev: m.ev, moves: [...m.moves] };
  if (m.customEvs && Object.keys(m.customEvs).length) out.customEvs = { ...m.customEvs };
  return out;
}

/** 型が ルール上 正しいか（合法技・特性・持ち物・技の 重複） */
export function memberIsLegal(m: RankedMember): boolean {
  const sp = SPECIES[m.species];
  if (!sp || BANNED_SET.has(m.species) || !ITEMS[m.item]) return false;
  if (!legalAbilitiesOf(sp).includes(m.ability)) return false;
  if (m.moves.length !== 4 || new Set(m.moves).size !== 4) return false;
  const legal = new Set([...learnsetOf(sp).map(([, id]) => id), ...eggMovesOf(sp)]);
  return m.moves.every((id) => !!MOVES[id] && (legal.has(id) || canLearnTm(sp, id)));
}

/** 同じ タイプ弱点が 4 体以上 かさならない（極端な 一貫事故だけ ふせぐ） */
export function teamPassesBasicSanity(team: readonly RankedMember[]): boolean {
  for (const ty of TYPES) {
    let weak = 0;
    for (const m of team) {
      const sp = SPECIES[m.species];
      if (sp && effectiveness(ty, sp.types) >= 2) weak++;
    }
    if (weak >= 4) return false;
  }
  return true;
}

export const setKey = (m: RankedMember): string =>
  [m.species, m.ability, m.item, m.nature, m.ev, [...m.moves].sort().join('+'), m.customEvs && Object.keys(m.customEvs).length ? JSON.stringify(m.customEvs) : ''].join('|');
