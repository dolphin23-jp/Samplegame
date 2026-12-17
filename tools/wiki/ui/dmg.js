/**
 * ダメージの 計算（ゲームの src/battle/engine/calc.ts の calcDamage と その まわりを そのまま うつしたもの）。
 * 攻略ページの ダメージけいさんき と、ビルドの ときの 分析（tools/wiki/strategy/）の 両方で つかう。
 * tests/wikiDamage.test.ts が ゲームの エンジンと おなじ 数に なるか でたらめな 場面で くらべる。
 *
 * 形は エンジンと おなじ:
 *   b = { field: { weather, terrain: { id } | null, turn }, sides: [SideState, SideState], isDouble, opts: { time, place } }
 *   c / t = { mon: { level, hp, item, status, species }, stats, boosts, types, ability, side, v: { flashFire, cheer, turnsOut, moved, float, rollPower, balloonPopped, focusEnergy } }
 *   L = { items: { id: { held, heldType } }, evo: { speciesId: 0|1|2 }（1: どこでも 進化できる、2: ミハテだけ）, campaign, eff(type, defTypes) }
 * エンジンの ファイルを かえたら ここも あわせる（テストが おちて しらせる）。
 */

const TERRAIN_TYPE = { electric: 'electric', grassy: 'grass', psychic: 'psychic', misty: null };
const TERRAIN_PULSE = { electric: 'electric', grassy: 'grass', psychic: 'psychic', misty: 'fairy' };

export const BREAKABLE = new Set([
  'levitate', 'sturdy', 'thick_fat', 'water_absorb', 'volt_absorb', 'flash_fire', 'sap_sipper', 'lightning_rod', 'storm_drain',
  'clear_body', 'hyper_cutter', 'inner_focus', 'shield_dust', 'marvel_scale', 'multiscale', 'solid_rock', 'insomnia', 'immunity',
  'limber', 'water_veil', 'own_tempo', 'overcoat', 'unaware', 'soundproof', 'dry_skin', 'keen_eye', 'sky_sovereign', 'rune_ward',
  'hatsunetsu', 'dokumi', 'atokata_nashi', 'ishizue', 'hinatakabe', 'yukidourou', 'hidokei', 'chisou_no_yoroi', 'takuwae_kobu', 'gyouja',
  'first_guard', 'molt_escape', 'steam_veil', 'stone_memory', 'iron_core', 'echo_guard', 'deep_root',
  'purifying_flame', 'golden_guard', 'earth_eater', 'contrary', 'disguise', 'magic_bounce',
]);

export const stageMult = (n) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n));
export const roundHalfDown = (x) => Math.ceil(x - 0.5);

const heldOf = (L, c) => (c.mon.item ? L.items[c.mon.item] : undefined);
const battleTime = (b) => b.opts?.time ?? 'day';
const daytime = (b) => { const t = battleTime(b); return t === 'morning' || t === 'day'; };
const darkPlace = (b) => b.opts?.place === 'cave' || b.opts?.place === 'night' || battleTime(b) === 'night';

export function hasAirBalloon(L, c) {
  return !!c.mon.item && L.items[c.mon.item]?.held === 'air_balloon' && !c.v.balloonPopped;
}
const floating = (c) => (c.v.float ?? 0) > 0;
export function grounded(L, c, b) {
  if (b && (b.field.gravity ?? 0) > 0) return true;
  if (c.mon.item && L.items[c.mon.item]?.held === 'iron_ball') return true;
  if (c.types.includes('flying') || floating(c) || hasAirBalloon(L, c)) return false;
  if (c.ability === 'levitate' || c.ability === 'sky_sovereign') return false;
  return true;
}
export function ignoresAbility(c, t) {
  return c.ability === 'mold_breaker' && BREAKABLE.has(t.ability);
}

function condMet(b, c, mv, t) {
  const k = mv.cond;
  if (!k) return false;
  const w = b.field.weather;
  if (k.weather && !(w && k.weather.includes(w))) return false;
  if (k.time && !k.time.includes(battleTime(b))) return false;
  if (k.terrain && b.field.terrain?.id !== k.terrain) return false;
  if (k.sideBreeze && !(b.sides[c.side].tailwind > 0)) return false;
  if (k.targetType && !t?.types.includes(k.targetType)) return false;
  if (k.foeSwitchedIn && !(t && t.v.turnsOut === 0 && b.field.turn > 0)) return false;
  return true;
}

export function moveType(L, b, c, mv) {
  if (mv.special === 'form_type') return c.types[0] ?? 'normal';
  if (mv.special === 'bloom_type') return !daytime(b) ? 'fairy' : 'grass';
  if (mv.special === 'terrain_pulse') {
    const tr = b.field.terrain?.id;
    if (tr && grounded(L, c, b)) return TERRAIN_PULSE[tr];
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

export function moveEffectiveness(L, b, c, t, mv, type = moveType(L, b, c, mv)) {
  if (mv.special === 'struggle') return 1;
  let e = 1;
  for (const d of t.types) {
    let m = L.eff(type, [d]);
    if (m === 0 && c.ability === 'scrappy' && d === 'ghost' && (type === 'normal' || type === 'fighting')) m = 1;
    if (m === 0 && type === 'ground' && d === 'flying' && (b.field.gravity ?? 0) > 0) m = 1;
    if (mv.special === 'freeze_dry' && d === 'water') m = 2;
    if (mv.special === 'steam_hit' && d === 'water' && m < 1) m = 1;
    if (mv.special === 'corrode_steel' && d === 'steel' && m < 1) m = 1;
    if (c.ability === 'frost_venom' && type === 'poison' && d === 'steel' && m === 0) m = 1;
    e *= m;
  }
  if (mv.dualType) e *= L.eff(mv.dualType, t.types);
  if (type === 'ground' && !grounded(L, t, b) && !ignoresAbility(c, t)) e = 0;
  if (type === 'ground' && !grounded(L, t, b) && (t.types.includes('flying') || hasAirBalloon(L, t))) e = 0;
  return e;
}

export function speedOf(L, b, c) {
  let s = Math.floor(c.stats.spe * stageMult(c.boosts.spe));
  const w = b.field.weather;
  if ((c.ability === 'swift_swim' && w === 'rain') || (c.ability === 'chlorophyll' && w === 'sun')
    || (c.ability === 'sand_rush' && w === 'sand') || (c.ability === 'slush_rush' && w === 'snow')) s *= 2;
  s *= c.ability === 'kiri_oyogi' && w === 'fog' ? 2 : 1;
  if (c.mon.item && L.items[c.mon.item]?.held === 'choice_scarf') s = Math.floor(s * 1.5);
  if (c.mon.item && L.items[c.mon.item]?.held === 'iron_ball') s = Math.floor(s * 0.5);
  if (b.sides[c.side].tailwind > 0) s *= 2;
  if (c.mon.status === 'par') s = Math.floor(s / 2);
  return s;
}

export function basePower(L, b, c, t, mv) {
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
    case 'terrain_pulse': if (b.field.terrain && grounded(L, c, b)) p *= 2; break;
    case 'solar_beam': if (b.field.weather && b.field.weather !== 'sun') p = Math.floor(p / 2); break;
    case 'stored_power': p = 20 + 20 * Object.values(c.boosts).reduce((a, v) => a + Math.max(0, v), 0); break;
    case 'gyro_ball': p = Math.min(150, Math.floor((25 * speedOf(L, b, t)) / Math.max(1, speedOf(L, b, c))) + 1); break;
    case 'eruption': p = Math.max(1, Math.floor((125 * c.mon.hp) / c.stats.hp)); break;
    case 'reversal': {
      const x = Math.floor((48 * c.mon.hp) / c.stats.hp);
      p = x <= 1 ? 200 : x <= 4 ? 150 : x <= 9 ? 100 : x <= 16 ? 80 : x <= 32 ? 40 : 20;
      break;
    }
    case 'low_hp_power':
      p = c.stats.hp >= t.stats.hp ? 50 : Math.min(120, 50 + Math.floor(((t.stats.hp - c.stats.hp) * 100) / Math.max(1, t.stats.hp)));
      break;
    case 'break_terrain': if (b.field.terrain) p = Math.floor(p * 1.5); break;
    case 'ignore_item': if (t.mon.item) p = Math.floor(p * 1.3); break;
    case 'venom_chill': if (t.mon.status === 'psn' || t.mon.status === 'tox') p = Math.floor(p * 1.5); break;
    case 'shadow_pin': if (t.v.moved) p = Math.floor(p * 1.3); break;
    case 'venom_tide': if (t.mon.status === 'psn' || t.mon.status === 'tox') p = Math.floor(p * 1.5); break;
    case 'electric_ice': if (b.field.terrain?.id === 'electric') p = Math.floor(p * 1.3); break;
    case 'psychic_pulse': if (b.field.terrain?.id === 'psychic' && grounded(L, c, b)) p = Math.floor(p * 1.5); break;
  }
  if (mv.special === 'random_power') p = c.v.rollPower ?? 90;
  return mv.condPower && condMet(b, c, mv, t) ? Math.floor(p * mv.condPower) : p;
}

function abilityPowerMod(b, c, t, mv, type) {
  let m = 1;
  const ty = type ?? mv.type;
  if (c.ability === 'hibarigoe' && mv.flags?.includes('sound')) m *= 1.3;
  if (c.ability === 'atooi' && t.v.turnsOut === 0) m *= 1.5;
  if (c.ability === 'noborikaze' && ty === 'flying' && b.field.weather === 'sun') m *= 1.5;
  if (c.ability === 'sunatsumuji' && mv.flags?.includes('wind')) m *= 1.3;
  if (c.ability === 'kyokkou' && b.field.weather === 'snow' && (type === 'electric' || type === 'ice')) m *= 1.3;
  if (c.ability === 'tensoku') m *= battleTime(b) === 'night' ? 1.25 : 1.1;
  return m;
}

function powerModTokoharu(b, c, t, mv, type) {
  let m = 1;
  const ab = c.ability;
  if (ab === 'dual_craft' && mv.cat !== 'status') {
    if (c.v.lastCat && c.v.lastCat !== mv.cat) m *= 1.45;
    else if (!c.v.lastCat) m *= 1.15;
  }
  if (ab === 'thin_skin' && c.stats.hp < t.stats.hp) m *= 1.25;
  if (ab === 'frost_venom' && type === 'ice' && (t.mon.status === 'psn' || t.mon.status === 'tox')) m *= 1.4;
  if (ab === 'bold_stance' && !t.v.moved) m *= 1.2;
  if (ab === 'clean_exit' && (mv.special === 'pivot' || mv.special === 'shell_pivot')) m *= 1.5;
  if (ab === 'terrain_breaker' && b.field.terrain) m *= 1.4;
  if (ab === 'star_charge' && c.v.starCharged && mv.cat !== 'status') m *= 1.65;
  if (ab === 'hazard_bloom' && mv.cat !== 'status') {
    const hasHaz = [0, 1].some((s) => {
      const h = b.sides[s]?.hazards;
      return !!(h && (h.rocks || h.spikes || h.tspikes || h.crack || h.web || h.mire));
    });
    if (hasHaz) m *= 1.25;
  }
  if (b.sides[c.side]?.hazards?.mire && (mv.special === 'pivot' || mv.special === 'shell_pivot')) m *= 0.5;
  return m;
}

function statMult(b, c, key) {
  switch (c.ability) {
    case 'hidokei':
      if (key === 'atk' && daytime(b)) return 1.2;
      if (key === 'def' && !daytime(b)) return 1.2;
      return 1;
    case 'hinatakabe': return key === 'def' && b.field.weather === 'sun' ? 1.5 : 1;
    case 'yukidourou': return key === 'spd' && b.field.weather === 'snow' ? 1.5 : 1;
    case 'hoshiakari': return key === 'spa' && darkPlace(b) ? 1.3 : 1;
  }
  return 1;
}

function statMultTokoharu(b, c, key) {
  if (c.ability === 'steam_veil' && key === 'def' && b.field.weather === 'sun') return 1.15;
  if (c.ability === 'stone_memory') {
    const party = b.sides[c.side]?.party;
    const fainted = party ? party.filter((m) => m.hp <= 0).length : 0;
    if (fainted > 0) {
      const n = Math.min(3, fainted);
      if (key === 'def' || key === 'spd') return 1 + n * 0.18;
      if (key === 'atk' || key === 'spa') return 1 + n * 0.12;
    }
  }
  return 1;
}

function defenseModTokoharu(c, t, eff) {
  let m = 1;
  if (t.v.shellGuard) m *= 0.75;
  if (!ignoresAbility(c, t)) {
    if (t.ability === 'first_guard' && t.v.turnsOut === 0) m *= 0.55;
    if (t.ability === 'bold_stance' && !t.v.moved) m *= 0.85;
    if (t.ability === 'deep_root' && eff > 1 && t.mon.hp * 2 <= t.stats.hp) m *= 0.65;
  }
  return m;
}

function canEvolveHere(L, id) {
  const e = L.evo[id] ?? 0;
  return e === 1 || (e === 2 && L.campaign === 'mihate');
}

/** spread: まとめて あたる 技が 2 体以上に あたる（ダブル。0.75 倍）。roll は 0.85〜1 */
export function calcDamage(L, b, c, t, mv, type, crit, roll, spread = false) {
  const eff = moveEffectiveness(L, b, c, t, mv, type);
  if (eff === 0) return { damage: 0, eff };
  let phys = mv.cat === 'phys';
  let power = basePower(L, b, c, t, mv);
  const ab = c.ability;
  const item = heldOf(L, c);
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
  power *= abilityPowerMod(b, c, t, mv, type);
  power *= powerModTokoharu(b, c, t, mv, type);
  if (item?.held === 'type_boost' && item.heldType === type) power *= 1.2;
  if (item?.held === 'muscle_band' && phys) power *= 1.15;
  if (item?.held === 'wise_glasses' && !phys) power *= 1.15;
  if (item?.held === 'punch_glove' && mv.flags?.includes('punch')) power *= 1.2;
  if (item?.held === 'throat_spray' && mv.flags?.includes('sound')) power *= 1.1;
  const low = c.mon.hp * 3 <= c.stats.hp;
  if (low && ((ab === 'overgrow' && type === 'grass') || (ab === 'blaze' && type === 'fire') || (ab === 'torrent' && type === 'water') || (ab === 'swarm' && type === 'bug'))) power *= 1.5;
  if (c.v.flashFire && type === 'fire') power *= 1.5;
  if (c.v.cheer) power *= 1.5;
  if (!ignoresAbility(c, t)) {
    if (t.ability === 'thick_fat' && (type === 'fire' || type === 'ice')) power *= 0.5;
    if (t.ability === 'dry_skin' && type === 'fire') power *= 1.25;
  }
  const terr = b.field.terrain?.id;
  if (terr) {
    if (TERRAIN_TYPE[terr] === type && grounded(L, c, b)) power *= 1.4;
    if (terr === 'misty' && type === 'dragon' && grounded(L, t, b)) power *= 0.5;
    if (terr === 'grassy' && mv.flags?.includes('quake') && grounded(L, t, b)) power *= 0.5;
  }
  power = Math.max(1, Math.floor(power));

  let atkSrc = c;
  let atkKey = phys ? 'atk' : 'spa';
  let defKey = phys || mv.special === 'psyshock' ? 'def' : 'spd';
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
    if (phys && ab === 'huge_power') A *= 2;
    if (phys && ab === 'guts' && c.mon.status) A = Math.floor(A * 1.5);
    if (phys && ab === 'hustle') A = Math.floor(A * 1.5);
    if (!phys && ab === 'solar_power' && b.field.weather === 'sun') A = Math.floor(A * 1.5);
    if (item?.held === 'choice_band' && phys) A = Math.floor(A * 1.5);
    if (item?.held === 'choice_specs' && !phys) A = Math.floor(A * 1.5);
    A = Math.floor(A * statMult(b, c, atkKey));
    A = Math.floor(A * statMultTokoharu(b, c, atkKey));
  }
  const tItem = mv.special === 'ignore_item' ? undefined : heldOf(L, t);
  if (defKey === 'def' && t.ability === 'marvel_scale' && t.mon.status && !ignoresAbility(c, t)) D = Math.floor(D * 1.5);
  if (tItem?.held === 'eviolite' && canEvolveHere(L, t.mon.species)) D = Math.floor(D * 1.5);
  if (defKey === 'spd' && tItem?.held === 'assault_vest') D = Math.floor(D * 1.5);
  if (defKey === 'spd' && b.field.weather === 'sand' && t.types.includes('rock')) D = Math.floor(D * 1.5);
  if (defKey === 'def' && b.field.weather === 'snow' && t.types.includes('ice')) D = Math.floor(D * 1.5);
  if (!ignoresAbility(c, t)) {
    D = Math.floor(D * statMult(b, t, defKey));
    D = Math.floor(D * statMultTokoharu(b, t, defKey));
  }
  D = Math.max(1, D);

  let dmg = Math.floor(Math.floor((Math.floor((2 * c.mon.level) / 5 + 2) * power * A) / D) / 50) + 2;
  if (spread) dmg = roundHalfDown(dmg * 0.75);
  const w = b.field.weather;
  if (w === 'sun') { if (type === 'fire') dmg = roundHalfDown(dmg * 1.5); else if (type === 'water') dmg = roundHalfDown(dmg * 0.5); }
  if (w === 'rain') { if (type === 'water') dmg = roundHalfDown(dmg * 1.5); else if (type === 'fire') dmg = roundHalfDown(dmg * 0.5); }
  if (w === 'fog' && (type === 'ghost' || type === 'fairy')) dmg = roundHalfDown(dmg * 1.2);
  if (crit) dmg = Math.floor(dmg * (ab === 'sniper' ? 2.25 : 1.5));
  dmg = Math.floor(dmg * roll);
  if (mv.special !== 'struggle' && (c.types.includes(type) || ab === 'protean')) dmg = roundHalfDown(dmg * (ab === 'adaptability' ? 2 : 1.5));
  dmg = Math.floor(dmg * eff);
  if (phys && c.mon.status === 'brn' && ab !== 'guts' && mv.special !== 'facade') dmg = roundHalfDown(dmg * 0.5);
  let other = 1;
  const sideT = b.sides[t.side];
  if (!crit && ab !== 'infiltrator' && ((phys && sideT.reflect > 0) || (!phys && sideT.lightScreen > 0))) other *= b.isDouble ? 2732 / 4096 : 0.5;
  if (!ignoresAbility(c, t)) {
    if (t.ability === 'multiscale' && t.mon.hp >= t.stats.hp) other *= 0.5;
    if ((t.ability === 'solid_rock' || t.ability === 'rune_ward') && eff > 1) other *= 0.75;
    other *= t.ability === 'atokata_nashi' && b.field.weather === 'fog' && eff > 1 ? 0.75 : 1;
    if (t.ability === 'chisou_no_yoroi' && eff > 1) other *= 0.85;
  }
  other *= defenseModTokoharu(c, t, eff);
  if (!ignoresAbility(c, t) && t.ability === 'purifying_flame' && type === 'ghost') other *= 0.5;
  if (t.v.ejectGuard) other *= 0.85;
  if (ab === 'tinted_lens' && eff < 1) other *= 2;
  if (item?.held === 'expert_belt' && eff > 1) other *= 1.25;
  if (item?.held === 'life_orb') other *= 1.3;
  if (item?.held === 'metronome' && c.v.metronomeMove === mv.id && (c.v.metronomeCount ?? 0) > 0) {
    other *= 1 + 0.2 * Math.min(5, c.v.metronomeCount);
  }
  if (eff > 1 && tItem?.held === 'resist_berry' && tItem.heldType === type) other *= 0.5;
  if (eff > 1 && tItem?.held === 'weakness_policy') other *= 0.85;
  dmg = roundHalfDown(dmg * other);
  return { damage: Math.max(1, dmg), eff };
}

/** 技を うけとめる・きかない 特性（engine/attack.ts の absorbs と estimate の 無効）。うけとめる なら その 特性 id */
export function absorbedBy(L, b, c, t, mv, type) {
  if (ignoresAbility(c, t)) return null;
  const ab = t.ability;
  if ((type === 'water' && ['water_absorb', 'storm_drain', 'dry_skin', 'steam_veil'].includes(ab)) || (type === 'electric' && ['volt_absorb', 'lightning_rod'].includes(ab))
    || (type === 'fire' && ab === 'flash_fire') || (type === 'grass' && ab === 'sap_sipper')
    || (type === 'ground' && ab === 'earth_eater')
    || (type === 'ice' && ab === 'hatsunetsu') || (type === 'poison' && ab === 'dokumi')
    || (mv.flags?.includes('sound') && (ab === 'soundproof' || ab === 'echo_guard'))) return ab;
  return null;
}

/** 連続技の 回数の はば（engine/mihate.ts の hitRange） */
export function hitRange(b, c, mv) {
  return mv.condHits && condMet(b, c, mv) ? mv.condHits : mv.hits;
}

/**
 * 16 とおりの 乱数（85〜100）の ダメージ。連続技は 1 回ぶん × 回数（skill_link は さいだい）。
 * 固定ダメージの 技（レベル・半分）も あつかう。きかない・うけとめる ときは rolls が 0 だけ
 */
export function damageRolls(L, b, c, t, mv, opts = {}) {
  const type = moveType(L, b, c, mv);
  const out = { type, eff: 1, rolls: [], hits: 1, absorbed: null, fixed: false };
  if (mv.cat === 'status') return out;
  const ab = absorbedBy(L, b, c, t, mv, type);
  if (ab) { out.absorbed = ab; out.rolls = [0]; out.eff = 0; return out; }
  if (mv.special === 'fixed_level' || mv.special === 'half_hp' || mv.special === 'super_fang') {
    const e = moveEffectiveness(L, b, c, t, mv, type);
    out.fixed = true; out.eff = e === 0 ? 0 : 1;
    out.rolls = [e === 0 ? 0 : mv.special === 'fixed_level' ? c.mon.level : Math.max(1, Math.floor(t.mon.hp / 2))];
    return out;
  }
  const range = hitRange(b, c, mv);
  if (range) out.hits = opts.hits ?? (c.ability === 'skill_link' ? range[1] : range[0] === 2 && range[1] === 5 && L.items[c.mon.item ?? '']?.held === 'loaded_dice' ? 4 : range[0] === range[1] ? range[0] : Math.round((range[0] + range[1]) / 2));
  for (let r = 85; r <= 100; r++) {
    const x = calcDamage(L, b, c, t, mv, type, !!opts.crit, r / 100, !!opts.spread);
    out.eff = x.eff;
    out.rolls.push(x.eff === 0 ? 0 : x.damage * out.hits);
  }
  return out;
}

/**
 * n 回で たおせる 確率（乱数 16 とおりを 独立に くりかえす。のこり HP = hp）。
 * 1〜4 回の ぶんを かえす（[1回, 2回, 3回, 4回]）
 */
export function koChances(rolls, hp) {
  if (!rolls.length || hp <= 0) return [0, 0, 0, 0];
  let dist = new Map([[0, 1]]);
  const res = [];
  const p = 1 / rolls.length;
  for (let n = 1; n <= 4; n++) {
    const next = new Map();
    let ko = 0;
    for (const [sum, w] of dist) {
      for (const r of rolls) {
        const s = sum + r;
        if (s >= hp) ko += w * p;
        else next.set(s, (next.get(s) ?? 0) + w * p);
      }
    }
    res.push((res[n - 2] ?? 0) + ko);
    dist = next;
  }
  return res.map((x) => Math.min(1, x));
}

/** 能力値（src/game/monster.ts の calcStat。base は 種族値 [H,A,B,C,D,S]、nat は { up, down }） */
export const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export function calcStat(base, key, level, ev, nat, iv = 31) {
  const b = base[STAT_KEYS.indexOf(key)];
  const core = Math.floor(((2 * b + iv + Math.floor(ev / 4)) * level) / 100);
  if (key === 'hp') return core + level + 10;
  const m = nat?.up === key ? 1.1 : nat?.down === key ? 0.9 : 1;
  return Math.floor((core + 5) * m);
}

/** 種族値などから 戦う 1 体を つくる（ページの けいさんき・分析で つかう） */
export function combatant(spec) {
  const level = spec.level ?? 50;
  const stats = {};
  for (const k of STAT_KEYS) stats[k] = calcStat(spec.base, k, level, spec.evs?.[k] ?? 0, spec.nature, spec.ivs?.[k] ?? 31);
  const hp = spec.hpPct != null ? Math.max(1, Math.floor((stats.hp * spec.hpPct) / 100)) : stats.hp;
  return {
    mon: { level, hp, item: spec.item ?? null, status: spec.status ?? null, species: spec.species },
    stats, types: [...spec.types], ability: spec.ability ?? '', side: spec.side ?? 0,
    boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0, ...(spec.boosts ?? {}) },
    v: { flashFire: false, cheer: false, turnsOut: spec.turnsOut ?? 1, moved: !!spec.moved, float: 0, balloonPopped: false, ...(spec.v ?? {}) },
  };
}

/** 場（b）を つくる */
export function field(f = {}) {
  const side = (s) => ({ reflect: s?.reflect ? 5 : 0, lightScreen: s?.lightScreen ? 5 : 0, tailwind: s?.tailwind ? 4 : 0 });
  return {
    field: { weather: f.weather ?? null, terrain: f.terrain ? { id: f.terrain, turns: 5 } : null, turn: f.turn ?? 1 },
    sides: [side(f.a), side(f.d)], isDouble: !!f.double, opts: { time: f.time ?? 'day', place: f.place ?? 'other' },
  };
}

/** タイプ相性の 表（types: id の ならび、chart[攻][守]）から L.eff を つくる */
export function effFromChart(types, chart) {
  const ix = Object.fromEntries(types.map((t, i) => [t, i]));
  return (a, defs) => defs.reduce((m, d) => m * (chart[ix[a]]?.[ix[d]] ?? 1), 1);
}
