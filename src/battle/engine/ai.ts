/**
 * 相手の行動を選ぶ AI。
 * レベル 0: 使える技からでたらめ（野生）
 * レベル 1: ダメージの見積もりで重みづけ（ふつうのトレーナー）
 * レベル 2: たいてい最善手。不利なら交代、ピンチなら回復の道具（試練の主）
 * レベル 3: 常に最善手。倒しきれる技・先制技を優先し、積極的に交代（四天・チャンピオン）
 */
import { ITEMS } from '../../data/items';
import { MOVES } from '../../data/moves';
import type { MoveData } from '../../data/schema';
import { effectiveness } from '../../data/types';
import { isFainted } from '../../game/monster';
import type { Battle } from './battle';
import type { Action, Combatant, Side } from './state';

function level(b: Battle): number {
  return b.opts.aiLevel ?? (b.isWild ? 0 : 1);
}

function aliveCount(b: Battle, side: Side): number {
  return b.sides[side].party.filter((m) => !isFainted(m)).length;
}

function boostSum(c: Combatant): number {
  return c.boosts.atk + c.boosts.def + c.boosts.spa + c.boosts.spd + c.boosts.spe;
}

/** 物理寄りか（こうげき > とくこう） */
function physical(c: Combatant): boolean {
  return c.stats.atk >= c.stats.spa;
}

/** me から見た、相手 foe との相性（-1〜+1 くらい。大きいほど有利） */
export function matchup(b: Battle, me: Combatant, foe: Combatant): number {
  let mine = 0;
  for (const s of me.mon.moves) {
    const mv = MOVES[s.id];
    if (!mv || mv.cat === 'status' || s.pp <= 0) continue;
    mine = Math.max(mine, Math.min(1, b.estimate(me, foe, mv) / Math.max(1, foe.mon.hp)));
  }
  let theirs = 0;
  for (const s of foe.mon.moves) {
    const mv = MOVES[s.id];
    if (!mv || mv.cat === 'status') continue;
    theirs = Math.max(theirs, Math.min(1, b.estimate(foe, me, mv) / Math.max(1, me.mon.hp)));
  }
  const faster = b.speedOf(me) > b.speedOf(foe) ? 0.15 : 0;
  return mine - theirs + faster;
}

export function chooseEnemyAction(b: Battle): Action {
  const me = b.enemy;
  const foe = b.player;
  const lv = level(b);
  const usable = me.mon.moves.map((_, i) => b.canUseMove(me, i));
  if (!usable.some(Boolean)) return { kind: 'move', slot: -1 };

  if (!b.isWild && lv >= 2) {
    const item = pickItem(b, me);
    if (item) return item;
    const sw = considerSwitch(b, me, foe, lv);
    if (sw !== null) return { kind: 'switch', to: sw };
  }

  const slots = me.mon.moves.map((_, i) => i).filter((i) => usable[i]);
  if (lv === 0) return { kind: 'move', slot: slots[Math.floor(b.random() * slots.length)] };

  const scored = slots.map((i) => ({ i, s: Math.max(0, scoreMove(b, me, foe, MOVES[me.mon.moves[i].id], lv)) }));
  const best = Math.max(...scored.map((x) => x.s));
  const top = scored.filter((x) => x.s >= best - 0.001);
  if (lv >= 3 || (lv === 2 && b.random() < 0.8)) return { kind: 'move', slot: top[Math.floor(b.random() * top.length)].i };
  // 重みづけでえらぶ（弱い技もたまに使う）
  const weights = scored.map((x) => (x.s + 4) ** 2);
  let r = b.random() * weights.reduce((a, w) => a + w, 0);
  for (let k = 0; k < scored.length; k++) {
    r -= weights[k];
    if (r <= 0) return { kind: 'move', slot: scored[k].i };
  }
  return { kind: 'move', slot: scored[scored.length - 1].i };
}

/** 技の点数（だいたい 0〜150） */
export function scoreMove(b: Battle, me: Combatant, foe: Combatant, mv: MoveData | undefined, lv: number): number {
  if (!mv) return 0;
  if (mv.cat === 'status') return statusScore(b, me, foe, mv, lv);
  const dmg = b.estimate(me, foe, mv);
  if (dmg <= 0) return 0;
  let s = Math.min(1, dmg / Math.max(1, foe.mon.hp)) * 100;
  const ko = dmg >= foe.mon.hp;
  if (ko) s += 40;
  if (ko && (mv.prio ?? 0) > 0 && lv >= 3 && b.speedOf(me) <= b.speedOf(foe)) s += 40;
  const hpFrac = me.mon.hp / me.stats.hp;
  switch (mv.special) {
    case 'explosion': s = hpFrac < 0.3 || ko ? s * 0.8 : s * 0.15; break;
    case 'recharge': if (!ko) s *= 0.7; break;
    case 'charge_turn': case 'solar_beam': if (!(mv.special === 'solar_beam' && b.field.weather === 'sun')) s *= 0.6; break;
    case 'fake_out': s = me.v.turnsOut <= 1 ? s + 45 : 0; break;
    case 'sucker_punch': s *= 0.75; break;
    case 'dream_eater': if (foe.mon.status !== 'slp') s = 0; break;
    case 'counter': case 'mirror_coat': s = 5; break;
    case 'pivot': if (lv >= 2 && matchup(b, me, foe) < -0.3 && aliveCount(b, 1) > 1) s += 25; break;
  }
  if (mv.recoil && hpFrac < 0.3 && !ko) s *= 0.8;
  if (mv.drain && hpFrac < 0.5) s *= 1.15;
  // 追加効果のおまけ
  if (mv.status && mv.statusChance && !foe.mon.status) s += mv.statusChance / 10;
  if (mv.flinch && b.speedOf(me) > b.speedOf(foe)) s += mv.flinch / 10;
  // 命中の低い大技は、レベルが高いほど避ける
  if (mv.acc && mv.acc < 90 && lv >= 2 && !ko) s *= 0.92;
  return s;
}

function statusImmune(foe: Combatant, st: string): boolean {
  const t = foe.types;
  if (st === 'brn' && t.includes('fire')) return true;
  if (st === 'par' && t.includes('electric')) return true;
  if ((st === 'psn' || st === 'tox') && (t.includes('poison') || t.includes('steel'))) return true;
  if (st === 'frz' && t.includes('ice')) return true;
  const ab = foe.ability;
  if (ab === 'rune_ward') return true;
  if (st === 'slp' && ab === 'insomnia') return true;
  if ((st === 'psn' || st === 'tox') && ab === 'immunity') return true;
  if (st === 'par' && ab === 'limber') return true;
  if (st === 'brn' && ab === 'water_veil') return true;
  return false;
}

function statusScore(b: Battle, me: Combatant, foe: Combatant, mv: MoveData, lv: number): number {
  const hpFrac = me.mon.hp / me.stats.hp;
  const mySide = b.sides[1];
  const foeSide = b.sides[0];
  const foeLeft = aliveCount(b, 0);
  if (mv.flags?.includes('powder') && foe.types.includes('grass')) return 0;
  if (mv.flags?.includes('sound') && foe.ability === 'soundproof') return 0;
  switch (mv.special) {
    case 'protect':
      if (me.v.protectChain > 0) return 0;
      return foe.mon.status === 'tox' || foe.mon.status === 'psn' || foe.mon.status === 'brn' || foe.v.leechSeed ? 35 : 6;
    case 'endure': return me.v.protectChain > 0 ? 0 : hpFrac < 0.3 ? 12 : 2;
    case 'leech_seed': return foe.v.leechSeed || foe.types.includes('grass') ? 0 : 40;
    case 'rest': return hpFrac < 0.4 ? 65 : 0;
    case 'roar': return boostSum(foe) >= 2 ? 60 : b.isWild ? 0 : 4;
    case 'haze': return boostSum(foe) >= 2 ? 55 : 0;
    case 'stealth_rock': return foeSide.hazards.rocks ? 0 : foeLeft >= 2 ? 45 : 4;
    case 'spikes': return foeSide.hazards.spikes >= 3 ? 0 : foeLeft >= 2 ? 30 - foeSide.hazards.spikes * 6 : 3;
    case 'toxic_spikes': return foeSide.hazards.tspikes >= 2 ? 0 : foeLeft >= 2 ? 25 : 3;
    case 'reflect': return mySide.reflect > 0 ? 0 : physical(foe) ? 38 : 12;
    case 'light_screen': return mySide.lightScreen > 0 ? 0 : !physical(foe) ? 38 : 12;
    case 'tailwind': return mySide.tailwind > 0 ? 0 : b.speedOf(me) < b.speedOf(foe) ? 40 : 8;
    case 'trick_room': return b.field.trickRoom > 0 ? 0 : b.speedOf(me) < b.speedOf(foe) ? 45 : 0;
    case 'focus_energy': return me.v.focusEnergy ? 0 : 10;
    case 'belly_drum': return hpFrac > 0.75 && me.boosts.atk < 2 ? 50 : 0;
    case 'pain_split': return foe.mon.hp > me.mon.hp * 1.5 ? 45 : 0;
    case 'heal_bell': return b.sides[1].party.some((m) => m.status && !isFainted(m)) ? 40 : 0;
    case 'taunt': {
      const last = foe.v.lastMove ? MOVES[foe.v.lastMove] : undefined;
      return foe.v.taunt > 0 ? 0 : last?.cat === 'status' ? 35 : 10;
    }
    case 'yawn': return foe.mon.status || foe.v.yawn || statusImmune(foe, 'slp') ? 0 : 30;
    case 'weather_heal':
    case 'roost':
      return hpFrac < 0.5 ? 62 : hpFrac < 0.75 ? 15 : 0;
    case 'trick': return lv >= 2 && me.mon.item && ITEMS[me.mon.item]?.held?.startsWith('choice') ? 30 : 2;
    case 'defog': return mySide.hazards.rocks || mySide.hazards.spikes ? 35 : 0;
    case 'sleep_talk': return me.mon.status === 'slp' ? 80 : 0;
  }
  if (mv.weather) return b.field.weather === mv.weather ? 0 : 25;
  let sc = 0;
  if (mv.heal) sc = Math.max(sc, hpFrac < 0.5 ? 60 : hpFrac < 0.75 ? 15 : 0);
  if (mv.status) {
    if (!foe.mon.status && !statusImmune(foe, mv.status)) {
      let v = { slp: 55, par: 38, brn: 30, tox: 42, psn: 25, frz: 30 }[mv.status];
      if (mv.status === 'par' && b.speedOf(foe) > b.speedOf(me)) v += 12;
      if (mv.status === 'brn' && physical(foe)) v += 15;
      if (mv.status === 'tox' && foe.stats.hp > 250) v += 8;
      if (mv.status === 'par' && mv.type === 'electric' && effectiveness('electric', foe.types) === 0) v = 0;
      sc = Math.max(sc, (v * (mv.acc || 100)) / 100);
    }
  }
  if (mv.confuse) sc = Math.max(sc, foe.v.confusion > 0 || foe.ability === 'own_tempo' ? 0 : 22);
  if (mv.boosts) {
    const self = mv.boostSelf || mv.target === 'self';
    let v = 0;
    for (const [k, d] of Object.entries(mv.boosts) as [keyof Combatant['boosts'], number][]) {
      if (self) {
        if (d <= 0) continue;
        if (me.boosts[k] >= 2) continue;
        const useful = (k === 'atk' && physical(me)) || (k === 'spa' && !physical(me)) || k === 'spe' || k === 'def' || k === 'spd';
        v += useful ? 14 * d : 3;
      } else {
        if (d >= 0) continue;
        if (foe.boosts[k] <= -2) continue;
        const useful = (k === 'atk' && physical(foe)) || (k === 'spa' && !physical(foe)) || k === 'def' || k === 'spd' || k === 'spe';
        v += useful ? 8 * -d : 3;
      }
    }
    if (self) v *= hpFrac > 0.6 ? 1 : hpFrac > 0.4 ? 0.5 : 0.1;
    sc = Math.max(sc, v);
  }
  return sc;
}

/** ピンチのとき、回復の道具を使う（レベル 2 以上のトレーナー） */
function pickItem(b: Battle, me: Combatant): Action | null {
  const bag = b.enemyBag;
  if (!bag.length) return null;
  const hpFrac = me.mon.hp / me.stats.hp;
  if (hpFrac > 0.25 || b.random() > 0.6) return null;
  const i = bag.findIndex((id) => {
    const it = ITEMS[id];
    return !!it && (!!it.heal || !!it.healPct);
  });
  if (i < 0) return null;
  const id = bag[i];
  b.takeEnemyItem(i);
  return { kind: 'item', item: id, target: me.index };
}

/** 不利なら交代する（レベル 2 以上のトレーナー） */
function considerSwitch(b: Battle, me: Combatant, foe: Combatant, lv: number): number | null {
  if (me.v.turnsOut <= 1) return null;
  const now = matchup(b, me, foe);
  if (now > -0.45) return null;
  if (b.random() > (lv >= 3 ? 0.65 : 0.3)) return null;
  let bestI = -1;
  let bestS = now + 0.5;
  b.sides[1].party.forEach((m, i) => {
    if (i === me.index || isFainted(m)) return;
    const c = b.previewCombatant(1, i);
    // 交代で受けるダメージを見込んで、少し割り引く
    const s = matchup(b, c, foe) - 0.1;
    if (s > bestS) { bestS = s; bestI = i; }
  });
  return bestI >= 0 ? bestI : null;
}

/** 次に出すモンスター（いなければ -1） */
export function chooseEnemyReplacement(b: Battle, pivot = false): number {
  const party = b.sides[1].party;
  const cur = b.sides[1].active?.index ?? -1;
  const cands = party.map((_, i) => i).filter((i) => !isFainted(party[i]) && !(pivot && i === cur));
  if (!cands.length) return -1;
  const lv = level(b);
  const foe = b.sides[0].active;
  if (lv < 2 || !foe || isFainted(foe.mon)) return cands[0];
  let best = cands[0];
  let bestS = -Infinity;
  for (const i of cands) {
    const s = matchup(b, b.previewCombatant(1, i), foe);
    if (s > bestS) { bestS = s; best = i; }
  }
  return best;
}
