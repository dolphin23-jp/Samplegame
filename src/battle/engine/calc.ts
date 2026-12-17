/**
 * バトルエンジンの 計算（ダメージ・タイプ相性・命中・急所・すばやさと 行動の 順・技の 対象の 判定）。
 * 状態は 変えない（命中・急所・順の 判定では 乱数を つかう）。Battle の 同じ 名前の 公開メソッドは ここを 呼ぶ。
 */
import { ITEMS } from '../../data/items';
import type { MajorStatus, MoveData, StatKey, Terrain } from '../../data/schema';
import { effectiveness, type TypeId } from '../../data/types';
import type { Battle } from './battle';
import { abilityPowerMod, accMultV2, canEvolveHere, condBasePower, condPriority, critStageV2, defenseModV2, floating, ignoresEvasion, lockedOn, moveTypeV2, speedModV2, statMultV2 } from './mihate';
import type { Combatant, Side } from './state';
import {
  basePowerTokoharu, BREAKABLE_TOKOHARU, defenseModTokoharu, FIELD_SPECIALS_TOKOHARU, powerModTokoharu, statMultTokoharu,
  typeEffOverrideTokoharu,
} from './tokoharu';
import {
  basePowerNewEra, BREAKABLE_NEW_ERA, defenseModNewEra, FIELD_SPECIALS_NEW_ERA, priorityNewEra,
} from './newEra';

export const other = (s: Side): Side => (s === 0 ? 1 : 0);

/** フィールドで つよくなる タイプ（地面に いる モンスターの 技だけ） */
const TERRAIN_TYPE: Record<Terrain, TypeId | null> = { electric: 'electric', grassy: 'grass', psychic: 'psychic', misty: null };
/** にわのこだま の タイプ */
const TERRAIN_PULSE: Record<Terrain, TypeId> = { electric: 'electric', grassy: 'grass', psychic: 'psychic', misty: 'fairy' };

export function stageMult(n: number): number {
  return n >= 0 ? (2 + n) / 2 : 2 / (2 - n);
}
export function accMult(n: number): number {
  const c = Math.max(-6, Math.min(6, n));
  return c >= 0 ? (3 + c) / 3 : 3 / (3 - c);
}
/** 0.5 ちょうどは切り捨てる丸め */
export function roundHalfDown(x: number): number {
  return Math.ceil(x - 0.5);
}

/** おかまいなし（mold_breaker）で無視される、守りの特性 */
const BREAKABLE = new Set([
  'levitate', 'sturdy', 'thick_fat', 'water_absorb', 'volt_absorb', 'flash_fire', 'sap_sipper', 'lightning_rod', 'storm_drain',
  'clear_body', 'hyper_cutter', 'inner_focus', 'shield_dust', 'marvel_scale', 'multiscale', 'solid_rock', 'insomnia', 'immunity',
  'limber', 'water_veil', 'own_tempo', 'overcoat', 'unaware', 'soundproof', 'dry_skin', 'keen_eye', 'sky_sovereign', 'rune_ward',
  // ミハテ追加の 守りの 特性
  'hatsunetsu', 'dokumi', 'atokata_nashi', 'ishizue', 'hinatakabe', 'yukidourou', 'hidokei', 'chisou_no_yoroi', 'takuwae_kobu', 'gyouja',
  // トコハル追加の 守りの 特性
  ...BREAKABLE_TOKOHARU,
  // 新環境追加の 守りの 特性
  ...BREAKABLE_NEW_ERA,
]);

/** 相手を対象にしない（まもるで防がれず、命中判定もない）変化技 */
const FIELD_SPECIALS = new Set([
  'stealth_rock', 'spikes', 'toxic_spikes', 'sticky_web', 'reflect', 'light_screen', 'tailwind', 'trick_room', 'haze', 'heal_bell',
  'protect', 'endure', 'rest', 'focus_energy', 'belly_drum', 'weather_heal', 'roost', 'moss_heal', 'float', 'substitute',
  ...FIELD_SPECIALS_TOKOHARU,
  ...FIELD_SPECIALS_NEW_ERA,
]);

export function moveType(b: Battle, c: Combatant, mv: MoveData): TypeId {
  const v2 = moveTypeV2(c, mv, b);
  if (v2) return v2;
  if (mv.special === 'terrain_pulse') {
    const tr = b.field.terrain?.id;
    if (tr && grounded(c, b)) return TERRAIN_PULSE[tr];
  }
  if (mv.special === 'weather_ball') {
    const w = b.field.weather;
    return w === 'sun' ? 'fire' : w === 'rain' ? 'water' : w === 'sand' ? 'rock' : w === 'snow' ? 'ice' : w === 'fog' ? 'fairy' : 'normal';
  }
  if (mv.type === 'normal' && mv.special !== 'struggle') {
    if (c.ability === 'pixilate') return 'fairy';
    if (c.ability === 'aerilate') return 'flying';
    if (c.ability === 'refrigerate') return 'ice';
  }
  return mv.type;
}

export function moveEffectiveness(b: Battle, c: Combatant, t: Combatant, mv: MoveData, type = moveType(b, c, mv)): number {
  if (mv.special === 'struggle') return 1;
  let e = 1;
  for (const d of t.types) {
    let m = effectiveness(type, [d]);
    if (m === 0 && c.ability === 'scrappy' && d === 'ghost' && (type === 'normal' || type === 'fighting')) m = 1;
    if (m === 0 && type === 'ground' && d === 'flying' && (b.field.gravity ?? 0) > 0) m = 1;
    if (mv.special === 'freeze_dry' && d === 'water') m = 2;
    m = typeEffOverrideTokoharu(b, c, mv, type, d, m);
    e *= m;
  }
  // ゆうれいぶね・らいかのつち: もう 1 つの タイプの 相性も かける
  if (mv.dualType) e *= effectiveness(mv.dualType, t.types);
  if (type === 'ground' && !grounded(t, b) && !ignoresAbility(c, t)) e = 0;
  if (type === 'ground' && !grounded(t, b) && (t.types.includes('flying') || hasAirBalloon(t))) e = 0;
  return e;
}

export function hasAirBalloon(c: Combatant): boolean {
  return !!c.mon.item && ITEMS[c.mon.item]?.held === 'air_balloon' && !c.v.balloonPopped;
}

export function ignoresAbility(c: Combatant, t: Combatant): boolean {
  return c.ability === 'mold_breaker' && BREAKABLE.has(t.ability);
}

export function grounded(c: Combatant, b?: Battle): boolean {
  if (b && (b.field.gravity ?? 0) > 0) return true;
  if (c.mon.item && ITEMS[c.mon.item]?.held === 'iron_ball') return true;
  if (c.types.includes('flying') || floating(c) || hasAirBalloon(c)) return false;
  if (c.ability === 'levitate' || c.ability === 'sky_sovereign') return false;
  return true;
}

/** フィールドが その状態異常を ふせぐか（地面に いる モンスターだけ） */
export function terrainBlocks(b: Battle, c: Combatant, s: MajorStatus): boolean {
  const tr = b.field.terrain?.id;
  if (!tr || !grounded(c, b)) return false;
  return tr === 'misty' || (tr === 'electric' && s === 'slp');
}

export function basePower(b: Battle, c: Combatant, t: Combatant, mv: MoveData): number {
  let p = mv.power;
  switch (mv.special) {
    case 'facade': if (c.mon.status) p *= 2; break;
    case 'hex': if (t.mon.status) p *= 2; break;
    case 'knock_off': if (t.mon.item) p = Math.floor(p * 1.3); break;
    case 'venoshock': if (t.mon.status === 'psn' || t.mon.status === 'tox') p *= 2; break;
    case 'brine': if (t.mon.hp * 2 <= t.stats.hp) p *= 2; break;
    case 'acrobatics': if (!c.mon.item) p *= 2; break;
    case 'payback': if (t.v.moved) p *= 2; break;
    case 'weather_ball': if (b.field.weather) p *= 2; break;
    case 'terrain_pulse': if (b.field.terrain && grounded(c, b)) p *= 2; break;
    // ひだまりほう: あめ・すなあらし・ゆきでは 威力が 半分
    case 'solar_beam': if (b.field.weather && b.field.weather !== 'sun') p = Math.floor(p / 2); break;
    case 'stored_power': p = 20 + 20 * Object.values(c.boosts).reduce((a, v) => a + Math.max(0, v), 0); break;
    case 'gyro_ball': p = Math.min(150, Math.floor((25 * speedOf(b, t)) / Math.max(1, speedOf(b, c))) + 1); break;
    case 'eruption': p = Math.max(1, Math.floor((125 * c.mon.hp) / c.stats.hp)); break;
    case 'reversal': {
      const x = Math.floor((48 * c.mon.hp) / c.stats.hp);
      p = x <= 1 ? 200 : x <= 4 ? 150 : x <= 9 ? 100 : x <= 16 ? 80 : x <= 32 ? 40 : 20;
      break;
    }
  }
  p = basePowerTokoharu(b, c, t, mv, p);
  p = basePowerNewEra(b, c, t, mv, p);
  return condBasePower(b, c, mv, p, t);
}

/** spread: まとめて あたる 技が 2 体以上に あたる（ダブル。0.75 倍） */
export function calcDamage(b: Battle, c: Combatant, t: Combatant, mv: MoveData, type: TypeId, crit: boolean, roll: number, spread = false): { damage: number; eff: number } {
  const eff = moveEffectiveness(b, c, t, mv, type);
  if (eff === 0) return { damage: 0, eff };
  let phys = mv.cat === 'phys';
  let power = basePower(b, c, t, mv);
  const ab = c.ability;
  const item = c.mon.item ? ITEMS[c.mon.item] : undefined;
  // 威力の補正
  if (ab === 'technician' && power <= 60) power *= 1.5;
  if (ab === 'iron_fist' && mv.flags?.includes('punch')) power *= 1.2;
  if (ab === 'strong_jaw' && mv.flags?.includes('bite')) power *= 1.5;
  if (ab === 'mega_launcher' && mv.flags?.includes('pulse')) power *= 1.5;
  if (ab === 'tough_claws' && mv.flags?.includes('contact')) power *= 1.3;
  if (ab === 'reckless' && mv.recoil) power *= 1.2;
  if (ab === 'sheer_force' && (mv.statusChance || mv.flinch || mv.confuse || (mv.boosts && !mv.boostSelf && mv.boostChance))) power *= 1.3;
  if ((ab === 'pixilate' || ab === 'aerilate' || ab === 'refrigerate') && mv.type === 'normal') power *= 1.2;
  if (ab === 'sand_force' && b.field.weather === 'sand' && ['rock', 'ground', 'steel'].includes(type)) power *= 1.3;
  if (ab === 'analytic' && t.v.moved) power *= 1.3;
  if (ab === 'sky_sovereign' && type === 'flying') power *= 1.3;
  if (ab === 'tide_heart' && type === 'water') power *= 1.3;
  power *= abilityPowerMod(c, t, mv, b, type);
  power *= powerModTokoharu(b, c, t, mv, type);
  if (item?.held === 'type_boost' && item.heldType === type) power *= 1.2;
  if (item?.held === 'muscle_band' && phys) power *= 1.15;
  if (item?.held === 'wise_glasses' && !phys) power *= 1.15;
  if (item?.held === 'punch_glove' && mv.flags?.includes('punch')) power *= 1.2;
  if (item?.held === 'throat_spray' && mv.flags?.includes('sound')) power *= 1.1;
  if (mv.special === 'focus_fire' && b.isDouble) {
    const ally = b.allyOf(c);
    if (ally?.v.allyHitTarget && ally.v.allyHitTarget.side === t.side && ally.v.allyHitTarget.slot === t.slot) power *= 1.3;
  }
  const low = c.mon.hp * 3 <= c.stats.hp;
  if (low && ((ab === 'overgrow' && type === 'grass') || (ab === 'blaze' && type === 'fire') || (ab === 'torrent' && type === 'water') || (ab === 'swarm' && type === 'bug'))) power *= 1.5;
  if (c.v.flashFire && type === 'fire') power *= 1.5;
  if (c.v.cheer) power *= 1.5;
  if (!ignoresAbility(c, t)) {
    if (t.ability === 'thick_fat' && (type === 'fire' || type === 'ice')) power *= 0.5;
    if (t.ability === 'dry_skin' && type === 'fire') power *= 1.25;
  }
  // フィールド: 地面に いる 側の 技が 1.4 倍。あさもやは ドラゴンの技、わかばは 地面を ゆらす技を 半分に
  const terr = b.field.terrain?.id;
  if (terr) {
    if (TERRAIN_TYPE[terr] === type && grounded(c, b)) power *= 1.4;
    if (terr === 'misty' && type === 'dragon' && grounded(t, b)) power *= 0.5;
    if (terr === 'grassy' && mv.flags?.includes('quake') && grounded(t, b)) power *= 0.5;
  }
  power = Math.max(1, Math.floor(power));

  // 攻撃と防御
  let atkSrc: Combatant = c;
  let atkKey: StatKey = phys ? 'atk' : 'spa';
  let defKey: StatKey = phys || mv.special === 'psyshock' ? 'def' : 'spd';
  if (mv.special === 'foul_play') { atkSrc = t; atkKey = 'atk'; }
  if (mv.special === 'body_press') atkKey = 'def';
  if (mv.special === 'adaptive_cat') {
    const aEff = c.stats.atk * stageMult(c.boosts.atk);
    const sEff = c.stats.spa * stageMult(c.boosts.spa);
    phys = aEff > sEff;
    atkKey = phys ? 'atk' : 'spa';
    defKey = phys ? 'def' : 'spd';
  }
  if (mv.special === 'dual_edge') {
    const aEff = c.stats.atk * stageMult(c.boosts.atk);
    const sEff = c.stats.spa * stageMult(c.boosts.spa);
    atkKey = sEff > aEff ? 'spa' : 'atk';
    phys = atkKey === 'atk';
    const dEff = t.stats.def * stageMult(t.boosts.def);
    const sdEff = t.stats.spd * stageMult(t.boosts.spd);
    defKey = sdEff < dEff ? 'spd' : 'def';
  }
  let aStage = atkSrc.boosts[atkKey];
  let dStage = t.boosts[defKey];
  if (t.ability === 'unaware' && !ignoresAbility(c, t)) aStage = 0;
  if (c.ability === 'unaware') dStage = 0;
  if (c.ability === 'iron_core' || mv.special === 'ignore_def_boost') dStage = Math.min(0, dStage);
  if (crit) { aStage = Math.max(0, aStage); dStage = Math.min(0, dStage); }
  let A = Math.floor(atkSrc.stats[atkKey] * stageMult(aStage));
  let D = Math.floor(t.stats[defKey] * stageMult(dStage));
  if (atkSrc === c) {
    if (phys && (ab === 'huge_power')) A *= 2;
    if (phys && ab === 'guts' && c.mon.status) A = Math.floor(A * 1.5);
    if (phys && ab === 'hustle') A = Math.floor(A * 1.5);
    if (!phys && ab === 'solar_power' && b.field.weather === 'sun') A = Math.floor(A * 1.5);
    if (item?.held === 'choice_band' && phys) A = Math.floor(A * 1.5);
    if (item?.held === 'choice_specs' && !phys) A = Math.floor(A * 1.5);
    A = Math.floor(A * statMultV2(b, c, atkKey));
    A = Math.floor(A * statMultTokoharu(b, c, atkKey));
  }
  const tItem = mv.special === 'ignore_item' ? undefined : (t.mon.item ? ITEMS[t.mon.item] : undefined);
  if (defKey === 'def' && t.ability === 'marvel_scale' && t.mon.status && !ignoresAbility(c, t)) D = Math.floor(D * 1.5);
  if (tItem?.held === 'eviolite' && canEvolveHere(t.mon.species)) D = Math.floor(D * 1.5);
  if (defKey === 'spd' && tItem?.held === 'assault_vest') D = Math.floor(D * 1.5);
  if (defKey === 'spd' && b.field.weather === 'sand' && t.types.includes('rock')) D = Math.floor(D * 1.5);
  if (defKey === 'def' && b.field.weather === 'snow' && t.types.includes('ice')) D = Math.floor(D * 1.5);
  if (!ignoresAbility(c, t)) {
    D = Math.floor(D * statMultV2(b, t, defKey));
    D = Math.floor(D * statMultTokoharu(b, t, defKey));
  }
  D = Math.max(1, D);

  let dmg = Math.floor(Math.floor((Math.floor((2 * c.mon.level) / 5 + 2) * power * A) / D) / 50) + 2;
  if (spread) dmg = roundHalfDown(dmg * 0.75);
  // 天気
  const w = b.field.weather;
  if (w === 'sun') { if (type === 'fire') dmg = roundHalfDown(dmg * 1.5); else if (type === 'water') dmg = roundHalfDown(dmg * 0.5); }
  if (w === 'rain') { if (type === 'water') dmg = roundHalfDown(dmg * 1.5); else if (type === 'fire') dmg = roundHalfDown(dmg * 0.5); }
  if (w === 'fog' && (type === 'ghost' || type === 'fairy')) dmg = roundHalfDown(dmg * 1.2);
  if (crit) dmg = Math.floor(dmg * (ab === 'sniper' ? 2.25 : 1.5));
  dmg = Math.floor(dmg * roll);
  // タイプ一致（へんげんじざいは常に一致扱い）
  if (mv.special !== 'struggle' && (c.types.includes(type) || ab === 'protean')) dmg = roundHalfDown(dmg * (ab === 'adaptability' ? 2 : 1.5));
  dmg = Math.floor(dmg * eff);
  if (phys && c.mon.status === 'brn' && ab !== 'guts' && mv.special !== 'facade') dmg = roundHalfDown(dmg * 0.5);
  // その他の補正
  let other = 1;
  const sideT = b.sides[t.side];
  // かべ: シングルは 半分、ダブルは 2/3 ほど（急所・すりぬけは無視）
  if (!crit && ab !== 'infiltrator' && ((phys && sideT.reflect > 0) || (!phys && sideT.lightScreen > 0))) other *= b.isDouble ? 2732 / 4096 : 0.5;
  if (!ignoresAbility(c, t)) {
    if (t.ability === 'multiscale' && t.mon.hp >= t.stats.hp) other *= 0.5;
    if ((t.ability === 'solid_rock' || t.ability === 'rune_ward') && eff > 1) other *= 0.75;
    other *= defenseModV2(b, t, eff);
  }
  other *= defenseModTokoharu(c, t, eff);
  other *= defenseModNewEra(c, t, type);
  if (t.v.ejectGuard) other *= 0.85;
  if (ab === 'tinted_lens' && eff < 1) other *= 2;
  if (item?.held === 'expert_belt' && eff > 1) other *= 1.25;
  if (item?.held === 'life_orb') other *= 1.3;
  if (item?.held === 'metronome' && c.v.metronomeMove === mv.id && (c.v.metronomeCount ?? 0) > 0) {
    other *= 1 + 0.2 * Math.min(5, c.v.metronomeCount!);
  }
  if (eff > 1 && tItem?.held === 'resist_berry' && tItem.heldType === type) other *= 0.5;
  if (eff > 1 && tItem?.held === 'weakness_policy') other *= 0.85;
  dmg = roundHalfDown(dmg * other);
  return { damage: Math.max(1, dmg), eff };
}

export function rollCrit(b: Battle, c: Combatant, t: Combatant, mv: MoveData): boolean {
  if (t.ability === 'iron_core' && !ignoresAbility(c, t)) return false;
  let stage = mv.crit ?? 0;
  if (c.v.focusEnergy) stage += 2;
  if (c.ability === 'super_luck') stage += 1;
  if (c.mon.item && ITEMS[c.mon.item]?.held === 'scope_lens') stage += 1;
  stage += critStageV2(b, c);
  const p = stage <= 0 ? 1 / 24 : stage === 1 ? 1 / 8 : stage === 2 ? 1 / 2 : 1;
  return b.rng() < p;
}

/** こんらんの 自分への こうげき（威力 40 の タイプなし 物理。乱数 85〜100%） */
export function confusionDamage(b: Battle, c: Combatant): number {
  const A = Math.floor(c.stats.atk * stageMult(c.boosts.atk));
  const D = Math.max(1, Math.floor(c.stats.def * stageMult(c.boosts.def)));
  const base = Math.floor(Math.floor((Math.floor((2 * c.mon.level) / 5 + 2) * 40 * A) / D) / 50) + 2;
  const roll = 85 + Math.floor(b.rng() * 16);
  return Math.max(1, Math.floor((base * roll) / 100));
}

/** AI 用: 予想ダメージ（乱数は中央値、確定急所は考慮） */
export function estimate(b: Battle, c: Combatant, t: Combatant, mv: MoveData): number {
  if (mv.cat === 'status') return 0;
  const type = moveType(b, c, mv);
  if (mv.special === 'fixed_level') return c.mon.level;
  if (mv.special === 'half_hp' || mv.special === 'super_fang') return Math.floor(t.mon.hp / 2);
  const critStage = (mv.crit ?? 0) + (c.v.focusEnergy ? 2 : 0) + (c.ability === 'super_luck' ? 1 : 0) + (c.mon.item && ITEMS[c.mon.item]?.held === 'scope_lens' ? 1 : 0);
  const guarCrit = critStage >= 3 && !(t.ability === 'iron_core' && !ignoresAbility(c, t));
  const r = calcDamage(b, c, t, mv, type, guarCrit, 0.925);
  let d = r.eff === 0 ? 0 : r.damage;
  if (mv.hits) d *= c.ability === 'skill_link' ? mv.hits[1] : (mv.hits[0] + mv.hits[1]) / 2;
  if (!ignoresAbility(c, t)) {
    const ab = t.ability;
    if ((type === 'water' && ['water_absorb', 'storm_drain', 'dry_skin', 'steam_veil'].includes(ab)) || (type === 'electric' && ['volt_absorb', 'lightning_rod'].includes(ab))
      || (type === 'fire' && ab === 'flash_fire') || (type === 'grass' && ab === 'sap_sipper')
      || (type === 'ground' && ab === 'earth_eater')
      || (type === 'ice' && ab === 'hatsunetsu') || (type === 'poison' && ab === 'dokumi')
      || (mv.flags?.includes('sound') && (ab === 'soundproof' || ab === 'echo_guard'))) d = 0;
  }
  return d * accuracyOf(b, c, t, mv);
}

export function hits(b: Battle, c: Combatant, t: Combatant, mv: MoveData): boolean {
  const acc = accuracyRaw(b, c, t, mv);
  if (acc === 'always') return true;
  return b.rng() * 100 < acc;
}

/** 当たる確率（0〜1。AI の見積もり用） */
export function accuracyOf(b: Battle, c: Combatant, t: Combatant, mv: MoveData): number {
  const acc = accuracyRaw(b, c, t, mv);
  return acc === 'always' ? 1 : Math.max(0, Math.min(1, acc / 100));
}

/** 命中（% の数。'always' は 判定なしで 当たる） */
function accuracyRaw(b: Battle, c: Combatant, t: Combatant, mv: MoveData): number | 'always' {
  if (c.ability === 'no_guard' || t.ability === 'no_guard' || lockedOn(c)) return 'always';
  if (mv.special === 'electric_ice' && b.field.terrain?.id === 'electric') return 'always';
  // どくタイプが つかう もうどくの技は 必ず 当たる
  if (mv.cat === 'status' && mv.status === 'tox' && c.types.includes('poison')) return 'always';
  if (t.v.semi) return 0;
  const w = b.field.weather;
  const wAcc = w ? mv.weatherAcc?.[w] : undefined;
  const base = wAcc ?? mv.acc;
  if (!base) return 'always';
  if (mv.cat === 'status' && t.side === c.side) return 'always';
  let acc = base;
  const ignoreEva = c.ability === 'keen_eye' || ignoresEvasion(mv);
  const stage = c.boosts.acc - (ignoreEva || c.ability === 'unaware' ? 0 : t.boosts.eva);
  acc *= accMult(stage);
  if (c.ability === 'compound_eyes') acc *= 1.3;
  if (c.ability === 'hustle' && mv.cat === 'phys') acc *= 0.8;
  if (c.mon.item && ITEMS[c.mon.item]?.held === 'wide_lens') acc *= 1.1;
  if ((b.field.gravity ?? 0) > 0) acc *= 5 / 3;
  acc *= accMultV2(b, c, moveType(b, c, mv));
  return acc;
}

export function speedOf(b: Battle, c: Combatant): number {
  let s = Math.floor(c.stats.spe * stageMult(c.boosts.spe));
  const w = b.field.weather;
  if ((c.ability === 'swift_swim' && w === 'rain') || (c.ability === 'chlorophyll' && w === 'sun')
    || (c.ability === 'sand_rush' && w === 'sand') || (c.ability === 'slush_rush' && w === 'snow')) s *= 2;
  s *= speedModV2(b, c);
  if (c.mon.item && ITEMS[c.mon.item]?.held === 'choice_scarf') s = Math.floor(s * 1.5);
  if (c.mon.item && ITEMS[c.mon.item]?.held === 'iron_ball') s = Math.floor(s * 0.5);
  if (b.sides[c.side].tailwind > 0) s *= 2;
  if (c.mon.status === 'par') s = Math.floor(s / 2);
  return s;
}

/** 技の優先度（いたずらずき・かぜきり・わかばスラッシュ・ひきこみ遅延を ふくむ） */
export function priorityOf(c: Combatant, mv: MoveData, b?: Battle): number {
  let prio = (mv.prio ?? 0) + condPriority(b, c, mv) + priorityNewEra(b, c, mv);
  if (c.ability === 'prankster' && mv.cat === 'status') prio += 1;
  if (c.ability === 'gale_wings' && mv.type === 'flying' && c.mon.hp === c.stats.hp) prio += 1;
  if (c.v.delayed) prio -= 1;
  return prio;
}

/** 場に出たときの特性・ターンの終わりの順（速い順。同じなら でたらめ。さかさまのへやでは 遅い順） */
export function orderSides(b: Battle): [Side, Side] {
  const s0 = speedOf(b, b.sides[0].active!);
  const s1 = speedOf(b, b.sides[1].active!);
  let first: Side;
  if (s0 === s1) first = b.rng() < 0.5 ? 0 : 1;
  else first = (s0 > s1) !== (b.field.trickRoom > 0) ? 0 : 1;
  return first === 0 ? [0, 1] : [1, 0];
}

/** ダブル: 場の 全員を 速い順に（同じなら でたらめ。さかさまのへやでは 遅い順） */
export function orderAll(b: Battle): Combatant[] {
  const tr = b.field.trickRoom > 0;
  const list = [...b.fielded(0), ...b.fielded(1)].map((c) => ({ c, s: speedOf(b, c), tie: b.rng() }));
  list.sort((x, y) => (x.s !== y.s ? (tr ? x.s - y.s : y.s - x.s) : x.tie - y.tie));
  return list.map((x) => x.c);
}

/** 相手に 向けて 出す技か（場や自分に はたらく 変化技は false。まもる・命中判定の 対象外） */
export function targetsFoe(mv: MoveData): boolean {
  return !(mv.cat === 'status' && (FIELD_SPECIALS.has(mv.special ?? '') || mv.weather || mv.terrain || selfTargeted(mv)));
}

export function selfTargeted(mv: MoveData): boolean {
  const tg = mv.target;
  if (tg === 'self' || tg === 'field' || tg === 'allySide' || tg === 'foeSide' || tg === 'ally') return true;
  if (mv.heal) return true;
  if (mv.boosts && mv.boostSelf) return true;
  return false;
}
