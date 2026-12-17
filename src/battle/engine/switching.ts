/**
 * バトルエンジンの くりだす・交代・場に 出たときの 効果（しかけの ダメージ・登場時の 特性）。
 */
import { ABILITIES } from '../../data/abilities';
import { spriteOf } from '../../data/forms';
import { ITEMS } from '../../data/items';
import type { Terrain, Weather } from '../../data/schema';
import { effectiveness } from '../../data/types';
import { calcStats, displayName, expProgress, isFainted, speciesOf } from '../../game/monster';
import type { Battle } from './battle';
import { grounded, hasAirBalloon, other } from './calc';
import { boost, checkRoomService, damage, pos, pushHp, setTerrain, setWeather, tryStatus } from './effects';
import { checkFaints } from './faint';
import { entryV2, hazardsV2 } from './mihate';
import { foeEntryAct3 } from './mihateAct3';
import { freshBoosts, freshVolatile, type Combatant, type Side } from './state';
import { mireHazardTokoharu } from './tokoharu';
import { entryNewEra } from './newEra';

const SURGE: Record<string, Terrain> = { electric_surge: 'electric', grassy_surge: 'grassy', psychic_surge: 'psychic', misty_surge: 'misty' };

export function makeCombatant(b: Battle, side: Side, index: number, slot = 0): Combatant {
  const mon = b.sides[side].party[index];
  const s = speciesOf(mon);
  return {
    mon, index, side, slot, stats: calcStats(mon), boosts: freshBoosts(), types: [...s.types], ability: mon.ability, v: freshVolatile(),
  };
}

export function sendOut(b: Battle, side: Side, index: number, effects = true, slot = 0): void {
  const c = makeCombatant(b, side, index, slot);
  place(b, side, slot, c);
  if (b.sides[side].shellGuardNext) {
    b.sides[side].shellGuardNext = false;
    c.v.shellGuard = true;
    b.msg(`${displayName(c.mon)}は うすい からに つつまれた！`);
  }
  if (b.sides[side].ejectGuardNext) {
    b.sides[side].ejectGuardNext = false;
    c.v.ejectGuard = true;
    b.msg(`${displayName(c.mon)}は おいかぜの まもりに つつまれた！`);
  }
  b.shownMons.add(c.mon.uid);
  if (b.isDouble) markParticipants(b);
  if (side === 0) {
    if (!b.isDouble) b.participants.add(index);
    // タッグの 味方トレーナーは 相手トレーナーと おなじ 言い方
    b.msg(b.isPartnerMon(c) ? `${b.opts.partner!.name}は ${displayName(c.mon)}を くりだした！` : `ゆけっ！ ${displayName(c.mon)}！`);
  } else if (b.opts.kind === 'trainer') {
    b.msg(`${b.opts.trainerName}は ${displayName(c.mon)}を くりだした！`);
  }
  const m = c.mon;
  b.ev.push({ t: 'send', ...pos(c), index, snap: { species: m.species, ...(m.formKey ? { sprite: spriteOf(m) } : {}), level: m.level, hp: m.hp, maxHp: c.stats.hp, status: m.status, exp: expProgress(m), shiny: m.shiny } });
  pushHp(b, c, c.mon.hp);
  if (effects) {
    hazardDamage(b, c);
    if (!isFainted(c.mon)) entryEffectsOf(b, c);
    foeEntryAct3(b, c); // 本編: 相手の かんもん（戦闘の はじめは よばない）
  }
}

export function switchTo(b: Battle, side: Side, index: number, announce = true, forced = false, slot = 0): void {
  const old = b.sides[side].slots[slot];
  if (old && !isFainted(old.mon)) {
    if (old.ability === 'natural_cure' && old.mon.status) old.mon.status = null;
    if (old.ability === 'regenerator') old.mon.hp = Math.min(old.stats.hp, old.mon.hp + Math.floor(old.stats.hp / 3));
    if (old.v.roost) old.types = [...speciesOf(old.mon).types];
    if (announce && !forced) b.msg(recallLine(b, old));
    b.ev.push({ t: 'recall', ...pos(old) });
  }
  if (forced) b.msg(`${displayName(b.sides[side].party[index])}は ばに ひきずりだされた！`);
  sendOut(b, side, index, true, slot);
  checkFaints(b, b.sides[side].slots[slot]!);
}

/** ひっこめる ときの ことば（タッグの 味方トレーナーは「ハコベ: ○○、 もどって！」） */
export function recallLine(b: Battle, c: Combatant): string {
  const n = displayName(c.mon);
  if (c.side === 1) return `${b.opts.trainerName}は ${n}を ひっこめた！`;
  return b.isPartnerMon(c) ? `${b.opts.partner!.name}: ${n}、 もどって！` : `もどれ！ ${n}！`;
}

export function place(b: Battle, side: Side, slot: number, c: Combatant | null): void {
  b.sides[side].slots[slot] = c;
  if (slot === 0) b.sides[side].active = c;
}

/** ダブル: 相手と 場に いっしょに いる 味方を、その相手の 経験値の 分配先に くわえる */
export function markParticipants(b: Battle): void {
  const mine = b.fielded(0).map((c) => c.index);
  for (const f of b.fielded(1)) {
    let set = b.foeParticipants.get(f.mon.uid);
    if (!set) b.foeParticipants.set(f.mon.uid, (set = new Set()));
    for (const i of mine) set.add(i);
  }
}

function hazardDamage(b: Battle, c: Combatant): void {
  const sd = b.sides[c.side];
  if (sd.cleanExit) {
    sd.cleanExit = false;
    return;
  }
  const h = sd.hazards;
  if (hazardsV2(b, c)) return;
  const fogMod = b.field.weather === 'fog' ? 0.5 : 1;
  const cloakMod = c.mon.item && ITEMS[c.mon.item]?.held === 'covert_cloak' ? 0.5 : 1;
  const hazMod = fogMod * cloakMod;
  if (h.rocks && c.ability !== 'magic_guard') {
    const mult = effectiveness('rock', c.types);
    damage(b, c, Math.max(1, Math.floor((c.stats.hp * mult * hazMod) / 8)));
    b.msg(`${b.nameOf(c)}に とがった いわが くいこんだ！`);
  }
  if (h.spikes && c.ability !== 'magic_guard' && grounded(c, b) && !isFainted(c.mon)) {
    const frac = h.spikes === 1 ? 1 / 8 : h.spikes === 2 ? 1 / 6 : 1 / 4;
    damage(b, c, Math.max(1, Math.floor(c.stats.hp * frac * hazMod)));
    b.msg(`${b.nameOf(c)}は とげを ふんで しまった！`);
  }
  if (h.tspikes && grounded(c, b) && !isFainted(c.mon)) {
    if (c.types.includes('poison')) { h.tspikes = 0; b.msg(`${b.nameOf(c)}が どくの とげを とりのぞいた！`); }
    else tryStatus(b, c, c, h.tspikes >= 2 ? 'tox' : 'psn', true);
  }
  if (h.web && grounded(c, b) && !isFainted(c.mon)) {
    b.msg(`${b.nameOf(c)}は ねばねばネットに ひっかかった！`);
    // 相手の しかけ 扱い（clear_body / clear_amulet / defiant / competitive が はたらく）
    const foe = b.fielded(other(c.side))[0];
    boost(b, c, { spe: -1 }, false, foe);
  }
  mireHazardTokoharu(b, c);
}

/** 場に 出たときの 特性（すごみは 場の 相手 全員に） */
export function entryEffectsOf(b: Battle, c: Combatant | null): void {
  if (!c || isFainted(c.mon)) return;
  if (hasAirBalloon(c)) { b.revealItem(c); b.msg(`${b.nameOf(c)}は ふうせんで ういている！`); }
  const weather: Record<string, Weather> = { drought: 'sun', drizzle: 'rain', sand_stream: 'sand', snow_warning: 'snow' };
  switch (c.ability) {
    case 'intimidate': {
      const foes = foesOf(b, c);
      if (!foes.length) break;
      b.reveal(c);
      b.msg(`${b.nameOf(c)}の すごみ！`);
      for (const foe of foes) {
        if (foe.ability === 'inner_focus' || foe.ability === 'own_tempo') { b.reveal(foe); b.msg(`${b.nameOf(foe)}には きかなかった！`); }
        else boost(b, foe, { atk: -1 }, false, c);
      }
      break;
    }
    case 'drought': case 'drizzle': case 'sand_stream': case 'snow_warning':
      b.reveal(c);
      setWeather(b, weather[c.ability], c, false);
      break;
    case 'electric_surge': case 'grassy_surge': case 'psychic_surge': case 'misty_surge':
      b.reveal(c);
      if (b.field.terrain?.id !== SURGE[c.ability]) b.msg(`${b.nameOf(c)}の ${ABILITIES[c.ability].name}！`);
      setTerrain(b, SURGE[c.ability], c, false);
      break;
    case 'pressure': b.reveal(c); b.msg(`${b.nameOf(c)}は おもくるしい ふんいきを はなっている！`); break;
    default: entryV2(b, c); entryNewEra(b, c);
  }
  checkRoomService(b, c);
}

/** 相手（場に いて たおれていない。シングルは 正面の 1 体） */
function foesOf(b: Battle, c: Combatant): Combatant[] {
  if (b.isDouble) return b.fielded(other(c.side));
  const f = b.sides[other(c.side)].active;
  return f && !isFainted(f.mon) ? [f] : [];
}
