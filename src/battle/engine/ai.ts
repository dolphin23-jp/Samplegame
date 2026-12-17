/**
 * 行動を選ぶ AI（どちらの側でも使える。ふだんは 相手の側 = 1）。
 * レベル 0: 使える技から でたらめ（野生）
 * レベル 1: ダメージの見積もりで 重みづけ。きかない技・しっぱいする技は えらばない（ふつうのトレーナー）
 * レベル 2: 1 手先を 読んで 最善手（試練の主）。乱数の幅で 倒しきれるか、先に動けるか、積めるか、
 *          設置技・天気・フィールド、交代、回復の道具の つかいどき
 * レベル 3: さらに 控えへの 交代の読み、様子見の まもり、控えにも 通る技（四天・空の王者）
 *
 * フェアに たたかう:
 * - プレイヤーが このターンに えらんだ 行動は 見ない（エンジンは AI を 先に よぶ。AI は それを 受けとらない）。
 * - 相手の モンスターは 見えた ことだけで 考える。特性は はたらいて 見えたときだけ（Battle.abilityKnown）、
 *   技は つかった技（Battle.knownMoves）と「タイプ一致の 技を もっている」という 見こみ、
 *   控えは 場に 出てきた モンスター（Battle.wasSeen）だけ。
 *
 * ダブルバトルは aiDouble.ts が ここの 部品（makeCtx・scoreMove など）を 1 体と 1 体の 組ごとに つかう。
 */
import { ITEMS } from '../../data/items';
import { MOVES } from '../../data/moves';
import type { BoostKey, MajorStatus, MoveData, Terrain, Weather } from '../../data/schema';
import { effectiveness, type TypeId } from '../../data/types';
import { movesAtLevel } from '../../data/learnsets';
import { isFainted, speciesOf } from '../../game/monster';
import { chooseActionTactical, chooseReplacementTactical } from './aiTactical';
import type { Battle } from './battle';
import { aiStatusV2 } from './mihate';
import type { Action, Combatant, Side } from './state';

export type AiLevel = 0 | 1 | 2 | 3 | 4;

/** その戦いの 相手側の AI レベル */
export function aiLevel(b: Battle): AiLevel {
  return b.opts.aiLevel ?? (b.isWild ? 0 : 1);
}

const otherSide = (s: Side): Side => (s === 0 ? 1 : 0);

// ------------------------------------------------------------ 見えている 情報

/** side から見た c の姿（相手の 特性は 見えたときだけ） */
export function viewOf(b: Battle, side: Side, c: Combatant): Combatant {
  if (c.side === side || b.abilityKnown(c.mon)) return c;
  return { ...c, ability: '' };
}

/** タイプ一致の技の 見こみ（まだ 見ていない 技のかわり）。レベルに あわせた 威力 */
function guessedMoves(c: Combatant): MoveData[] {
  const lv = c.mon.level;
  const power = lv < 15 ? 55 : lv < 30 ? 70 : lv < 45 ? 80 : 90;
  const cat = c.stats.atk >= c.stats.spa ? 'phys' : 'spec';
  return c.types.map((type) => ({ id: `_guess_${type}`, name: '', type, cat, power, acc: 100, pp: 1, desc: '' }));
}

/**
 * side から見た 相手 c の 技。自分の側なら 本当の技。
 * 相手の側は、つかった技＋その種族が そのレベルで ふつう 覚えている技（図鑑で わかる 知識）。
 * タイプ一致の 攻撃技が 見あたらなければ、それも あると 見こむ。
 */
export function movesSeenBy(b: Battle, side: Side, c: Combatant): MoveData[] {
  if (c.side === side) return c.mon.moves.filter((s) => s.pp > 0).map((s) => MOVES[s.id]).filter((m): m is MoveData => !!m);
  if (c.v.charging && MOVES[c.v.charging]) return [MOVES[c.v.charging]];
  if (c.v.choiceLock && MOVES[c.v.choiceLock]) return [MOVES[c.v.choiceLock]];
  const known = b.knownMoves(c.mon).map((id) => MOVES[id]).filter((m): m is MoveData => !!m);
  if (known.length >= 4) return known;
  const ids = new Set(known.map((m) => m.id));
  const out = [...known];
  for (const id of movesAtLevel(speciesOf(c.mon), c.mon.level)) {
    if (!ids.has(id) && MOVES[id]) { ids.add(id); out.push(MOVES[id]); }
  }
  const hasStab = out.some((m) => m.cat !== 'status' && m.power >= 50 && c.types.includes(m.type));
  return hasStab ? out : [...out, ...guessedMoves(c)];
}

// ------------------------------------------------------------ ダメージの 見積もり

export interface DmgRange {
  /** 乱数 85% のとき（連続技は 少ない回数） */
  min: number;
  /** 乱数 100% のとき（連続技は 多い回数） */
  max: number;
  /** 平均（急所の 見こみも ふくむ） */
  avg: number;
  /** 当たる 確率 0〜1 */
  acc: number;
  eff: number;
}
const NO_DMG: DmgRange = { min: 0, max: 0, avg: 0, acc: 0, eff: 0 };

/** 吸収・無効の 特性（def の 見えている 特性で 判定） */
function absorbed(att: Combatant, def: Combatant, mv: MoveData, type: TypeId): boolean {
  if (att.ability === 'mold_breaker') return false;
  const ab = def.ability;
  if (type === 'water' && (ab === 'water_absorb' || ab === 'dry_skin' || ab === 'storm_drain' || ab === 'steam_veil')) return true;
  if (type === 'electric' && (ab === 'volt_absorb' || ab === 'lightning_rod')) return true;
  if (type === 'fire' && ab === 'flash_fire') return true;
  if (type === 'grass' && ab === 'sap_sipper') return true;
  if (type === 'ground' && ab === 'earth_eater') return true;
  if (type === 'ice' && ab === 'hatsunetsu') return true;
  if (type === 'poison' && ab === 'dokumi') return true;
  if ((ab === 'soundproof' || ab === 'echo_guard') && mv.flags?.includes('sound')) return true;
  return false;
}

/** att が def に mv を 使ったときの ダメージの幅（きかない・しっぱいする技は 0） */
export function damageRange(b: Battle, att: Combatant, def: Combatant, mv: MoveData): DmgRange {
  if (mv.cat === 'status') return NO_DMG;
  const type = b.moveType(att, mv);
  if (absorbed(att, def, mv, type)) return NO_DMG;
  // ゆめうつつのにわ: 地面の 相手に 先制技は とどかない
  if (b.terrain?.id === 'psychic' && b.grounded(def) && b.priorityOf(att, mv) > 0) return NO_DMG;
  const sp = mv.special;
  if (sp === 'fake_out' && att.v.turnsOut > 0) return NO_DMG;
  if (sp === 'dream_eater' && def.mon.status !== 'slp') return NO_DMG;
  if (sp === 'counter' || sp === 'mirror_coat') return NO_DMG; // 別に 点数を つける
  const eff = b.effectiveness(att, def, mv, type);
  if (eff === 0 && sp !== 'struggle') return NO_DMG;
  const acc = b.accuracyOf(att, def, mv);
  if (sp === 'fixed_level') { const d = att.mon.level; return { min: d, max: d, avg: d, acc, eff: 1 }; }
  if (sp === 'half_hp' || sp === 'super_fang') { const d = Math.max(1, Math.floor(def.mon.hp / 2)); return { min: d, max: d, avg: d, acc, eff: 1 }; }
  let lo = 1;
  let hi = 1;
  let avgHits = 1;
  if (mv.hits) {
    [lo, hi] = mv.hits;
    if (att.ability === 'skill_link') lo = hi;
    else if (lo === 2 && hi === 5 && att.mon.item && ITEMS[att.mon.item]?.held === 'loaded_dice') { lo = 4; hi = 5; }
    avgHits = lo === hi ? lo : lo === 2 && hi === 5 ? 3.1 : (lo + hi) / 2;
  }
  const stage = (mv.crit ?? 0) + (att.v.focusEnergy ? 2 : 0) + (att.ability === 'super_luck' ? 1 : 0)
    + (att.mon.item && ITEMS[att.mon.item]?.held === 'scope_lens' ? 1 : 0);
  const noCrit = def.ability === 'iron_core' && att.ability !== 'mold_breaker';
  const guarCrit = !noCrit && stage >= 3;
  const dMin = b.calcDamage(att, def, mv, type, guarCrit, 0.85).damage;
  const dMax = b.calcDamage(att, def, mv, type, guarCrit, 1).damage;
  const dMid = b.calcDamage(att, def, mv, type, guarCrit, 0.925).damage;
  const critP = noCrit ? 0 : stage >= 3 ? 1 : stage === 2 ? 0.5 : stage === 1 ? 1 / 8 : 1 / 24;
  const critBonus = guarCrit ? 1 : 1 + critP * (att.ability === 'sniper' ? 1.25 : 0.5);
  return { min: dMin * lo, max: dMax * hi, avg: dMid * avgHits * critBonus, acc, eff };
}

/** 1 回の 攻撃で 倒せる 確率（乱数の幅と命中。ふんばり・こらえのたすきは 見えていれば 考える） */
export function koChance(d: DmgRange, def: Combatant, mv: MoveData): number {
  const hp = def.mon.hp;
  if (d.max <= 0 || d.max < hp) return 0;
  const full = def.mon.hp === def.stats.hp;
  const sash = !!def.mon.item && ITEMS[def.mon.item]?.held === 'focus_sash';
  if (full && !mv.hits && (def.ability === 'sturdy' || sash) && hp > 1) return 0;
  const p = d.min >= hp ? 1 : (d.max - hp + 1) / (d.max - d.min + 1);
  return p * d.acc;
}

/** a が d より 先に 動く 確率（優先度 → すばやさ。同じなら 半分。さかさまのへやは 逆） */
export function firstProb(b: Battle, a: Combatant, aPrio: number, d: Combatant, dPrio: number): number {
  if (aPrio !== dPrio) return aPrio > dPrio ? 1 : 0;
  const sa = b.speedOf(a);
  const sd = b.speedOf(d);
  if (sa === sd) return 0.5;
  return (sa > sd) !== (b.field.trickRoom > 0) ? 1 : 0;
}

// ------------------------------------------------------------ 場面の まとめ

export interface Threat {
  /** 相手が いちばん 使いそうな 攻撃 */
  best: MoveData | null;
  avg: number;
  max: number;
  /** この ターンに こちらが 倒される 確率（相手が 動けたとして） */
  koP: number;
  prio: number;
  /** 相手が この ターンに 動ける 見こみ（ねむり・こおり・はんどうで 下がる） */
  actP: number;
}

export interface Ctx {
  b: Battle;
  side: Side;
  lv: number;
  /** 交代先に しない 手持ち（ダブル: 場の 2 体と、もう 1 体が えらんだ 交代先） */
  exclude?: number[];
  me: Combatant;
  /** 相手（見えている 姿） */
  foe: Combatant;
  foeRaw: Combatant;
  foeMoves: MoveData[];
  threat: Threat;
  /** 自分の 攻撃技ごとの 見積もり */
  att: Map<string, DmgRange>;
  /** いちばん 強い 攻撃（平均×命中） */
  bestAvg: number;
  bestKoP: number;
  myAlive: number;
  foeAlive: number;
  /** 相手が 倒すのに かかる ターン数（こちらの HP ÷ 相手の 平均ダメージ） */
  hitsToDie: number;
  /** こちらの 主な 攻撃が 物理か */
  phys: boolean;
}

function threatOf(b: Battle, foe: Combatant, me: Combatant, moves: MoveData[]): Threat {
  let best: MoveData | null = null;
  let bestV = 0;
  let max = 0;
  let koP = 0;
  let koMove: MoveData | null = null;
  for (const mv of moves) {
    const d = damageRange(b, foe, me, mv);
    if (d.avg <= 0) continue;
    const v = d.avg * d.acc;
    if (v > bestV) { bestV = v; best = mv; max = d.max; }
    const k = koChance(d, me, mv);
    if (k > koP + 1e-9 || (k > 0 && Math.abs(k - koP) < 1e-9 && (mv.prio ?? 0) > (koMove?.prio ?? 0))) { koP = k; koMove = mv; }
  }
  if (koMove) best = koMove;
  if (best) max = Math.max(max, damageRange(b, foe, me, best).max);
  let actP = 1;
  if (foe.v.recharge) actP = 0;
  else if (foe.v.charging) actP = 1;
  else if (foe.mon.status === 'slp') actP = moves.some((m) => m.special === 'sleep_talk') ? 1 : 0.33;
  else if (foe.mon.status === 'frz') actP = 0.2;
  else if (foe.mon.status === 'par') actP = 0.75;
  return { best, avg: bestV, max, koP, prio: best ? b.priorityOf(foe, best) : 0, actP };
}

/** me（自分の 場の 1 体）から 見た 相手 foeRaw との 場面（シングルは 場の 2 体。ダブルは 組ごとに よぶ） */
export function makeCtx(b: Battle, side: Side, lv: number, me: Combatant = b.sides[side].active!, foeRaw: Combatant = b.sides[otherSide(side)].active!): Ctx {
  const foe = viewOf(b, side, foeRaw);
  const foeMoves = movesSeenBy(b, side, foeRaw);
  const threat = threatOf(b, foe, me, foeMoves);
  const att = new Map<string, DmgRange>();
  let bestAvg = 0;
  let bestKoP = 0;
  let physV = 0;
  let specV = 0;
  for (const s of me.mon.moves) {
    const mv = MOVES[s.id];
    if (!mv || mv.cat === 'status') continue;
    const d = damageRange(b, me, foe, mv);
    att.set(mv.id, d);
    if (s.pp <= 0) continue;
    const v = d.avg * d.acc;
    bestAvg = Math.max(bestAvg, v);
    bestKoP = Math.max(bestKoP, koChance(d, foe, mv));
    if (mv.cat === 'phys') physV = Math.max(physV, v); else specV = Math.max(specV, v);
  }
  const alive = (s: Side) => b.sides[s].party.filter((m) => !isFainted(m)).length;
  const dmgTaken = threat.avg * threat.actP;
  return {
    b, side, lv, me, foe, foeRaw, foeMoves, threat, att, bestAvg, bestKoP,
    myAlive: alive(side), foeAlive: alive(otherSide(side)),
    hitsToDie: dmgTaken > 0 ? Math.ceil(me.mon.hp / dmgTaken) : 99,
    phys: physV || specV ? physV >= specV : me.stats.atk >= me.stats.spa,
  };
}

/** 1 対 1 の 有利さ（-1〜+1）。mine が hp の とき、相手 foe（見えている姿）と 殴りあったら どちらが 先に 倒れるか */
export function matchupOf(b: Battle, mine: Combatant, hp: number, foe: Combatant, foeMoves: MoveData[]): number {
  if (hp <= 0) return -1;
  let myBest = 0;
  for (const s of mine.mon.moves) {
    const mv = MOVES[s.id];
    if (!mv || s.pp <= 0 || mv.cat === 'status') continue;
    const d = damageRange(b, mine, foe, mv);
    myBest = Math.max(myBest, d.avg * d.acc);
  }
  let theirBest = 0;
  for (const mv of foeMoves) {
    const d = damageRange(b, foe, mine, mv);
    theirBest = Math.max(theirBest, d.avg * d.acc);
  }
  const myTurns = myBest > 0 ? Math.ceil(foe.mon.hp / myBest) : 12;
  const theirTurns = theirBest > 0 ? Math.ceil(hp / theirBest) : 12;
  const first = firstProb(b, mine, 0, foe, 0);
  const s = theirTurns - myTurns + (first - 0.5);
  return Math.max(-3, Math.min(3, s)) / 3;
}

/** 交代で 出たときの 設置技の ダメージ */
export function hazardLoss(b: Battle, side: Side, c: Combatant): number {
  if (c.ability === 'magic_guard') return 0;
  const h = b.sides[side].hazards;
  let d = 0;
  if (h.rocks) d += Math.floor((c.stats.hp * effectiveness('rock', c.types)) / 8);
  if (h.spikes && b.grounded(c)) d += Math.floor(c.stats.hp * [0, 1 / 8, 1 / 6, 1 / 4][Math.min(3, h.spikes)]);
  return d;
}

/** 相手の 見えている 控え（場に 出たことが あり、まだ 戦える） */
export function seenBench(b: Battle, side: Side): Combatant[] {
  const os = otherSide(side);
  const act = b.sides[os].active;
  const on = b.isDouble ? b.onField(os) : [];
  return b.sides[os].party
    .map((m, i) => ({ m, i }))
    .filter(({ m, i }) => !isFainted(m) && b.wasSeen(m) && (b.isDouble ? !on.includes(i) : i !== act?.index))
    .map(({ i }) => viewOf(b, side, b.previewCombatant(os, i)));
}

// ------------------------------------------------------------ 変化技

/** 状態異常に できるか（見えている 情報で） */
function canStatus(b: Battle, src: Combatant, t: Combatant, st: MajorStatus, mv?: MoveData): boolean {
  if (t.mon.status) return false;
  const ty = t.types;
  if (st === 'brn' && ty.includes('fire')) return false;
  if (st === 'par' && ty.includes('electric')) return false;
  if ((st === 'psn' || st === 'tox') && (ty.includes('poison') || ty.includes('steel'))) return false;
  if (st === 'frz' && ty.includes('ice')) return false;
  const ab = src.ability === 'mold_breaker' ? '' : t.ability;
  if (ab === 'rune_ward' || ab === 'purifying_flame' || (st === 'slp' && ab === 'insomnia') || ((st === 'psn' || st === 'tox') && ab === 'immunity')
    || (st === 'par' && ab === 'limber') || (st === 'brn' && ab === 'water_veil')) return false;
  if (st === 'frz' && b.field.weather === 'sun') return false;
  if (b.terrainBlocks(t, st)) return false;
  if (mv?.cat === 'status' && mv.type === 'electric' && effectiveness('electric', ty) === 0) return false;
  return true;
}

/** 相手に 向けた 変化技が とどかない（みみせん・こなの技・いたずらずき vs あく・こがねのまもり・かがみがえし・そらに いる） */
function statusBlocked(ctx: Ctx, mv: MoveData): boolean {
  const { b, me, foe } = ctx;
  const foeAb = me.ability === 'mold_breaker' ? '' : foe.ability;
  if (foeAb === 'magic_bounce' && (b.targetsFoe(mv) || ['stealth_rock', 'spikes', 'toxic_spikes', 'sticky_web', 'mire_trap', 'cracked_ground'].includes(mv.special ?? ''))) return true;
  if (!b.targetsFoe(mv)) return false;
  if (foeAb === 'golden_guard') return true;
  if (mv.flags?.includes('sound') && (foeAb === 'soundproof' || foeAb === 'echo_guard')) return true;
  if (mv.flags?.includes('powder') && (foe.types.includes('grass') || foeAb === 'overcoat')) return true;
  if (me.ability === 'prankster' && foe.types.includes('dark')) return true;
  if (b.terrain?.id === 'psychic' && b.grounded(foe) && b.priorityOf(me, mv) > 0) return true;
  // 相手が そらに いる あいだは、先に 動くと 当たらない
  if (foe.v.semi && b.accuracyOf(me, foe, mv) <= 0) return true;
  return false;
}

/** 自分の 能力を 上げる 価値（相手に 倒されるまで 余裕が あるときだけ） */
function setupValue(ctx: Ctx, boosts: Partial<Record<BoostKey, number>>): number {
  const { b, me, foe, threat } = ctx;
  if (ctx.hitsToDie <= 1) return 0;
  // すぐ 倒せるなら 積まずに 攻撃
  if (ctx.bestKoP >= 0.85) return 0;
  const safety = ctx.hitsToDie >= 3 ? 1 : 0.35;
  const flip = me.ability === 'contrary' ? -1 : 1;
  let v = 0;
  for (const [k, d0] of Object.entries(boosts) as [BoostKey, number][]) {
    const d = (d0 ?? 0) * flip;
    if (!d || d <= 0) continue;
    const st = me.boosts[k];
    if (st >= 6) continue;
    const fade = Math.max(0, 1 - st / 4);
    const n = Math.min(d, 6 - st);
    if ((k === 'atk' && ctx.phys) || (k === 'spa' && !ctx.phys)) v += 28 * n * fade;
    else if (k === 'spe') v += (b.speedOf(me) <= b.speedOf(foe) && st < 2 ? 30 : 6) * Math.min(n, 2);
    else if (k === 'def') v += (threat.best?.cat === 'phys' ? 18 : 4) * n * fade;
    else if (k === 'spd') v += (threat.best?.cat === 'spec' ? 18 : 4) * n * fade;
    else v += 4 * n;
  }
  // 積みを けす 技（ひえびえのきり・おいはらい）や われかんせず が 見えていれば 価値が 下がる
  if (ctx.foeMoves.some((m) => m.special === 'haze' || m.special === 'roar') || foe.ability === 'unaware') v *= 0.3;
  return Math.min(85, v) * safety;
}

/** 天気の よしあし（c と その技にとって） */
function weatherFor(c: Combatant, moves: MoveData[], w: Weather | null): number {
  if (!w) return 0;
  const ab = c.ability;
  let v = 0;
  if ((ab === 'swift_swim' && w === 'rain') || (ab === 'chlorophyll' && w === 'sun') || (ab === 'sand_rush' && w === 'sand') || (ab === 'slush_rush' && w === 'snow')) v += 30;
  if ((ab === 'solar_power' || ab === 'dry_skin') && w === 'sun') v += ab === 'solar_power' ? 10 : -10;
  if (['rain_dish', 'tide_heart', 'hydration', 'dry_skin'].includes(ab) && w === 'rain') v += 10;
  if (ab === 'ice_body' && w === 'snow') v += 8;
  // 本編: 霧（きりおよぎ・あとかたなし）
  if (ab === 'kiri_oyogi' && w === 'fog') v += 30;
  if (ab === 'atokata_nashi' && w === 'fog') v += 15;
  if (ab === 'sand_force' && w === 'sand') v += 15;
  if (w === 'sand' && c.types.includes('rock')) v += 12;
  if (w === 'snow' && c.types.includes('ice')) v += 12;
  if (w === 'sand' && !c.types.some((t) => t === 'rock' || t === 'ground' || t === 'steel') && !['sand_rush', 'sand_force', 'overcoat', 'magic_guard'].includes(ab)) v -= 6;
  let up = 0;
  let down = 0;
  for (const mv of moves) {
    if (mv.cat === 'status') { if (mv.special === 'weather_heal') v += w === 'sun' ? 5 : -5; continue; }
    let m = 0;
    if (w === 'sun') m = mv.type === 'fire' ? 20 : mv.type === 'water' ? -15 : 0;
    if (w === 'rain') m = mv.type === 'water' ? 20 : mv.type === 'fire' ? -15 : 0;
    if (mv.special === 'weather_ball') m += 15;
    if (mv.special === 'solar_beam') m += w === 'sun' ? 20 : -10;
    const wa = mv.weatherAcc?.[w];
    if (wa !== undefined) m += wa === 0 ? 12 : -8;
    if (w === 'fog' && mv.condPower && mv.cond?.weather?.includes('fog')) m += 15; // きりのしずく
    up = Math.max(up, m);
    down = Math.min(down, m);
  }
  return v + up + down / 2;
}

const TERRAIN_TYPE: Record<Terrain, TypeId | null> = { electric: 'electric', grassy: 'grass', psychic: 'psychic', misty: null };

/** フィールドの よしあし（c と その技にとって） */
function terrainFor(b: Battle, c: Combatant, moves: MoveData[], t: Terrain | null): number {
  if (!t) return 0;
  const g = b.grounded(c);
  let v = 0;
  let up = 0;
  for (const mv of moves) {
    if (mv.cat === 'status') {
      if (t === 'misty' && mv.status) v -= 6; // 相手も 地面なら 自分の 状態異常の技が きかない
      continue;
    }
    let m = 0;
    if (g && TERRAIN_TYPE[t] === mv.type) m = 20;
    if (g && mv.special === 'terrain_pulse') m = 25;
    if (t === 'misty' && mv.type === 'dragon') m -= 10;
    if (t === 'grassy' && mv.flags?.includes('quake')) m -= 10;
    if (t === 'psychic' && (mv.prio ?? 0) > 0) m -= 8;
    up = Math.max(up, m);
  }
  v += up;
  if (g) {
    if (t === 'grassy') v += 10;
    if (t === 'misty') v += 8;
    if (t === 'electric') v += 4;
    if (t === 'psychic') v += 6;
  }
  return v;
}

/** 自分の側の 合計（場の 1 匹と、控えを 少し） */
function sideValue(ctx: Ctx, f: (c: Combatant, moves: MoveData[]) => number): number {
  const { b, side, me } = ctx;
  let v = f(me, movesSeenBy(b, side, me));
  b.sides[side].party.forEach((m, i) => {
    if (i === me.index || isFainted(m)) return;
    const c = b.previewCombatant(side, i);
    v += 0.25 * f(c, movesSeenBy(b, side, c));
  });
  return v;
}

function weatherDelta(ctx: Ctx, w: Weather): number {
  const cur = ctx.b.field.weather;
  if (cur === w) return 0;
  const val = (x: Weather | null) => sideValue(ctx, (c, m) => weatherFor(c, m, x)) - weatherFor(ctx.foe, ctx.foeMoves, x);
  return val(w) - val(cur);
}

function terrainDelta(ctx: Ctx, t: Terrain): number {
  const cur = ctx.b.terrain?.id ?? null;
  if (cur === t) return 0;
  const val = (x: Terrain | null) => sideValue(ctx, (c, m) => terrainFor(ctx.b, c, m, x)) - terrainFor(ctx.b, ctx.foe, ctx.foeMoves, x);
  return val(t) - val(cur);
}

/** 変化技の 点数（-1 は しっぱい・むだ） */
function scoreStatus(ctx: Ctx, mv: MoveData): number {
  const { b, me, foe, threat, lv } = ctx;
  const mySide = b.sides[ctx.side];
  const foeSide = b.sides[otherSide(ctx.side)];
  const hpFrac = me.mon.hp / me.stats.hp;
  if (statusBlocked(ctx, mv)) return -1;
  // 相手より 遅く、この ターンに 倒されそうなら 変化技は ほぼ むだ
  const myFirst = firstProb(b, me, b.priorityOf(me, mv), foe, threat.prio);
  const survive = Math.max(0.1, 1 - (1 - myFirst) * threat.koP * threat.actP);
  const safety = ctx.hitsToDie >= 3 ? 1 : ctx.hitsToDie === 2 ? 0.6 : 0.25;
  const acc = b.targetsFoe(mv) ? b.accuracyOf(me, foe, mv) : 1;
  if (mv.terrain) {
    const d = terrainDelta(ctx, mv.terrain);
    return d <= 5 ? -1 : Math.min(60, d) * safety * survive;
  }
  if (mv.weather) {
    const d = weatherDelta(ctx, mv.weather);
    return d <= 5 ? -1 : Math.min(60, d) * safety * survive;
  }
  const v2 = aiStatusV2(me, mv, mySide, foeSide, ctx.myAlive, ctx.foeAlive);
  if (v2 !== null) return v2 < 0 ? -1 : v2 * Math.max(0.4, safety) * survive;
  switch (mv.special) {
    case 'protect': {
      if (me.v.protectChain > 0) return 1;
      let v = 3;
      if (foe.mon.status === 'psn' || foe.mon.status === 'tox' || foe.mon.status === 'brn' || foe.v.leechSeed) v = 25;
      if (me.ability === 'speed_boost') v = Math.max(v, 30);
      // ためている 相手の 一撃を ふせぐ
      if (foe.v.charging) v = Math.max(v, 55);
      // 様子見（出てきたばかりで 技が わからない 相手）
      if (lv >= 3 && foe.v.turnsOut === 0 && b.knownMoves(foe.mon).length === 0 && threat.koP > 0.3 && b.random() < 0.3) v = Math.max(v, 30);
      return v;
    }
    case 'endure': return me.v.protectChain > 0 ? 1 : threat.koP > 0.6 && me.mon.moves.some((s) => MOVES[s.id]?.special === 'reversal') ? 25 : 2;
    case 'leech_seed': return foe.v.leechSeed || foe.types.includes('grass') ? -1 : 30 * safety * acc * survive;
    case 'rest': {
      if (me.mon.hp >= me.stats.hp || me.ability === 'insomnia' || b.terrainBlocks(me, 'slp')) return -1;
      return (hpFrac < 0.4 ? 55 : me.mon.status && hpFrac < 0.7 ? 40 : 0) * survive;
    }
    case 'roar': {
      if (b.isWild) return 0;
      const boosts = Object.values(foe.boosts).reduce((a, x) => a + Math.max(0, x), 0);
      const h = foeSide.hazards;
      return (boosts >= 2 ? 55 : ctx.foeAlive >= 2 && (h.rocks || h.spikes) ? 22 : 2) * survive;
    }
    case 'haze': {
      const foeUp = Object.values(foe.boosts).reduce((a, x) => a + Math.max(0, x), 0);
      const meDown = Object.values(me.boosts).reduce((a, x) => a + Math.max(0, -x), 0);
      return foeUp + meDown >= 2 ? 45 + 5 * (foeUp + meDown) : -1;
    }
    case 'stealth_rock':
      if (foeSide.hazards.rocks) return -1;
      return (ctx.foeAlive >= 2 ? 45 + (b.field.turn <= 2 ? 15 : 0) : 3) * Math.max(0.4, safety) * survive;
    case 'spikes':
      if (foeSide.hazards.spikes >= 3) return -1;
      return (ctx.foeAlive >= 2 ? 36 - foeSide.hazards.spikes * 8 : 2) * Math.max(0.4, safety) * survive;
    case 'toxic_spikes':
      if (foeSide.hazards.tspikes >= 2) return -1;
      return (ctx.foeAlive >= 2 ? 44 - foeSide.hazards.tspikes * 14 + (b.field.turn <= 2 ? 12 : 0) : 2) * Math.max(0.4, safety) * survive;
    case 'reflect':
    case 'light_screen': {
      const up = mv.special === 'reflect' ? mySide.reflect : mySide.lightScreen;
      if (up > 0) return -1;
      const cat = mv.special === 'reflect' ? 'phys' : 'spec';
      return (threat.best?.cat === cat ? 40 : 8) * survive * (ctx.myAlive >= 2 ? 1 : 0.7);
    }
    case 'tailwind':
      if (mySide.tailwind > 0) return -1;
      return (b.speedOf(me) <= b.speedOf(foe) ? 40 : 6) * survive;
    case 'trick_room': {
      const slower = b.speedOf(me) < b.speedOf(foe);
      if (b.field.trickRoom > 0) return slower ? -1 : 30 * survive;
      if (!slower) return -1;
      return (68 + (ctx.myAlive >= 2 ? 10 : 0)) * survive;
    }
    case 'gravity': {
      if ((b.field.gravity ?? 0) > 0) return -1;
      const ungroundedFoe = !b.grounded(foe);
      const lowAccMoves = me.mon.moves.some((s) => { const m = MOVES[s.id]; return !!m && m.acc > 0 && m.acc <= 85; });
      return (ungroundedFoe || lowAccMoves ? 48 : 16) * survive;
    }
    case 'focus_energy': {
      if (me.v.focusEnergy) return -1;
      const isSniper = me.ability === 'sniper' || (me.mon.item && ITEMS[me.mon.item]?.held === 'scope_lens');
      return (isSniper ? 58 : 8) * safety;
    }
    case 'belly_drum':
      if (me.mon.hp * 2 <= me.stats.hp || me.boosts.atk >= 6) return -1;
      if (!ctx.phys || me.mon.hp - Math.floor(me.stats.hp / 2) <= threat.max * threat.actP) return 0;
      return 75 * safety;
    case 'pain_split': return foe.mon.hp > me.mon.hp * 1.5 ? 45 * survive : -1;
    case 'heal_bell': {
      const any = b.sides[ctx.side].party.some((m) => m.status && !isFainted(m));
      return any ? (me.mon.status ? 45 : 30) : -1;
    }
    case 'substitute': {
      if ((me.v.subHp ?? 0) > 0 || me.mon.hp <= Math.floor(me.stats.hp / 2)) return -1;
      return threat.max < me.stats.hp * 0.25 ? 42 * survive : 16 * survive;
    }
    case 'encore': {
      const last = foe.v.lastMove;
      if (!last || foe.v.encore || last === 'struggle') return -1;
      const lm = MOVES[last];
      return lm?.cat === 'status' ? 48 * acc * survive : 12 * acc * survive;
    }
    case 'parting_shot': {
      if (ctx.myAlive < 2 || (foe.v.subHp ?? 0) > 0 || foe.ability === 'contrary') return -1;
      const trActive = b.field.trickRoom > 0 && me.mon.moves.some((s) => MOVES[s.id]?.special === 'trick_room');
      return (trActive ? 68 : 32) * acc * survive;
    }
    case 'taunt': {
      if (foe.v.taunt > 0) return -1;
      const statusUser = b.knownMoves(foe.mon).some((id) => MOVES[id]?.cat === 'status');
      return (statusUser ? 35 : 6) * acc * survive;
    }
    case 'yawn':
      if (foe.v.yawn > 0 || !canStatus(b, me, foe, 'slp', mv)) return -1;
      return 35 * safety * acc;
    case 'weather_heal':
    case 'roost':
      return healValue(ctx, mv.special === 'roost' ? 0.5 : b.field.weather === 'sun' ? 2 / 3 : b.field.weather ? 0.25 : 0.5) * survive;
    case 'trick': {
      const mine = me.mon.item ? ITEMS[me.mon.item]?.held : undefined;
      if (!me.mon.item && !foe.mon.item) return -1;
      return lv >= 2 && mine?.startsWith('choice') && !foe.mon.item?.startsWith('choice') ? 30 * acc : 2;
    }
    case 'defog': {
      const h = mySide.hazards;
      const mine = (h.rocks ? 1 : 0) + h.spikes + h.tspikes + (h.crack ? 1 : 0) + (h.web ? 1 : 0);
      const theirs = (foeSide.hazards.rocks ? 1 : 0) + (foeSide.hazards.web ? 1 : 0);
      const screens = (foeSide.reflect > 0 ? 1 : 0) + (foeSide.lightScreen > 0 ? 1 : 0);
      const v = (ctx.myAlive >= 2 ? mine * 18 : 0) + screens * 20 - theirs * 15;
      return v > 5 ? v : -1;
    }
    case 'sleep_talk': return me.mon.status === 'slp' ? 80 : -1;
  }
  // 汎用: 回復・状態異常・こんらん・能力変化
  let sc = -1;
  if (mv.heal) sc = Math.max(sc, healValue(ctx, mv.heal) * survive);
  if (mv.status) {
    if (canStatus(b, me, foe, mv.status, mv)) {
      const foePhys = foe.stats.atk >= foe.stats.spa;
      const foeFaster = b.speedOf(foe) > b.speedOf(me);
      let v = { slp: 60, par: foeFaster ? 55 : 30, brn: foePhys ? 55 : 20, tox: ctx.bestAvg * 3 < foe.mon.hp ? 50 : 25, psn: 25, frz: 35 }[mv.status];
      if (mv.status === 'slp' && ctx.foeMoves.some((m) => m.special === 'sleep_talk')) v = 15;
      sc = Math.max(sc, v * acc * survive);
    }
  }
  if (mv.confuse) {
    const can = foe.v.confusion === 0 && foe.ability !== 'own_tempo' && !(b.terrain?.id === 'misty' && b.grounded(foe));
    if (can) sc = Math.max(sc, 20 * acc * survive);
  }
  if (mv.boosts) {
    const self = mv.boostSelf || mv.target === 'self';
    if (self) sc = Math.max(sc, setupValue(ctx, mv.boosts) || (Object.entries(mv.boosts).some(([k, d]) => (d ?? 0) > 0 && me.boosts[k as BoostKey] < 6) ? 0 : -1));
    else {
      if (foe.ability === 'clear_body' || foe.ability === 'rune_ward') return Math.max(sc, -1);
      let v = 0;
      for (const [k, d] of Object.entries(mv.boosts) as [BoostKey, number][]) {
        if (!d || d >= 0 || foe.boosts[k] <= -6) continue;
        const useful = (k === 'atk' && foe.stats.atk >= foe.stats.spa) || (k === 'spa' && foe.stats.spa > foe.stats.atk)
          || (k === 'def' && ctx.phys) || (k === 'spd' && !ctx.phys) || (k === 'spe' && b.speedOf(foe) > b.speedOf(me));
        v += (useful ? 12 : 3) * -d * (foe.boosts[k] <= -2 ? 0.4 : 1);
      }
      if (v > 0) sc = Math.max(sc, v * acc * safety * survive);
    }
  }
  return sc;
}

/** 回復技の 価値（回復しても すぐ 倒されるなら 低い） */
function healValue(ctx: Ctx, frac: number): number {
  const { me, threat } = ctx;
  const max = me.stats.hp;
  if (me.mon.hp >= max) return -1;
  const amt = Math.min(max - me.mon.hp, Math.floor(max * frac));
  const hpFrac = me.mon.hp / max;
  const incoming = threat.avg * threat.actP;
  // 回復量が 受ける ダメージより 少ないと、回復しつづけても 負ける
  if (amt <= incoming * 0.8 && hpFrac > 0.25) return 5;
  if (hpFrac < 0.5) return 62;
  if (hpFrac < 0.7) return 25;
  return 4;
}

// ------------------------------------------------------------ 攻撃技

function scoreAttack(ctx: Ctx, mv: MoveData): number {
  const { b, me, foe, threat, lv } = ctx;
  const sp = mv.special;
  const myPrio = b.priorityOf(me, mv);
  const first = firstProb(b, me, myPrio, foe, threat.prio);
  // こちらが 動く 前に 倒される 確率
  const dieFirst = (1 - first) * threat.koP * threat.actP;
  if (sp === 'counter' || sp === 'mirror_coat') {
    const cat = sp === 'counter' ? 'phys' : 'spec';
    if (!threat.best || threat.best.cat !== cat || threat.koP > 0.5 || first > 0.5) return 1;
    return Math.min(100, ((2 * threat.avg) / Math.max(1, foe.mon.hp)) * 100) * 0.7;
  }
  const d = ctx.att.get(mv.id) ?? damageRange(b, me, foe, mv);
  if (d.avg <= 0 || d.acc <= 0) return -1;
  // 相手が そらに いる・もぐっている: 先に 動くと 当たらない
  if (foe.v.semi && first >= 1 && me.ability !== 'no_guard') return -1;
  const hp = Math.max(1, foe.mon.hp);
  const ko = koChance(d, foe, mv);
  let s = Math.min(1, d.avg / hp) * 100 * d.acc;
  s += ko * 60;
  if (ko >= 0.999) s += 30; // 確実に 倒せる
  // 先に 動いて 倒せるなら さらに（相手に 何もさせない）
  if (ko > 0 && first >= 1) s += 25 * ko;
  // 先に 倒されそうでも、外れ・乱数の 下ぶれに かけて 攻撃は のこす（まもるで 引きのばしても 結果は 同じ）
  s *= Math.max(0.2, 1 - dieFirst);
  const hpFrac = me.mon.hp / me.stats.hp;
  switch (sp) {
    case 'explosion': {
      const doomed = threat.koP * threat.actP > 0.6 && first < 1;
      s *= ctx.myAlive <= 1 ? 0.1 : doomed || hpFrac < 0.25 ? 0.9 : ko > 0.8 ? 0.6 : 0.15;
      break;
    }
    case 'recharge': if (ko < 0.9) s *= 0.55; break;
    case 'charge_turn': s *= 0.55; break;
    case 'solar_beam': if (b.field.weather !== 'sun') s *= 0.45; break;
    case 'fake_out': if (me.v.turnsOut === 0 && foe.ability !== 'inner_focus') s += 30; break;
    case 'sucker_punch': {
      // 相手が 攻撃して くる 見こみ（変化技を 見せていれば 下がる）
      const statusUser = b.knownMoves(foe.mon).some((id) => MOVES[id]?.cat === 'status');
      s *= threat.koP > 0.5 ? 0.95 : statusUser ? 0.55 : 0.8;
      break;
    }
    case 'pivot': {
      const sw = bestSwitch(ctx, false);
      if (sw && sw.gain > 0.3 && ctx.myAlive > 1) s += 25 * Math.min(1, sw.gain);
      break;
    }
    case 'rapid_spin': {
      const h = b.sides[ctx.side].hazards;
      if (h.rocks || h.spikes || h.tspikes) s += 18;
      break;
    }
    case 'knock_off': if (foe.mon.item) s += 6; break;
  }
  if (mv.recoil && ko < 0.9) {
    const r = Math.min(d.avg, foe.mon.hp) * mv.recoil;
    if (me.ability !== 'rock_head' && me.ability !== 'magic_guard' && r >= me.mon.hp) s *= 0.5;
    else if (hpFrac < 0.3) s *= 0.85;
  }
  if (mv.drain && hpFrac < 0.6) s += Math.min(1, d.avg / hp) * 25 * mv.drain;
  // 自分の 能力が 下がる 大技（倒しきれないなら 少し 下げる）
  if (mv.boostSelf && mv.boosts && Object.values(mv.boosts).some((x) => (x ?? 0) < 0) && ko < 0.9) s *= 0.88;
  // 追加効果
  if (mv.status && mv.statusChance && ko < 0.9 && canStatus(b, me, foe, mv.status)) s += (mv.statusChance / 100) * 18 * (me.ability === 'serene_grace' ? 2 : 1);
  if (mv.flinch && first >= 1 && ko < 0.9 && foe.ability !== 'inner_focus') s += mv.flinch * 0.25;
  if (mv.boostSelf && mv.boosts && Object.values(mv.boosts).every((x) => (x ?? 0) >= 0)) s += ((mv.boostChance ?? 100) / 100) * 8;
  // 控えへの 読み（レベル 3）: 相手が 交代してきそうな 見えている 控えにも 通るか
  if (lv >= 3 && ko < 0.9) {
    const bench = seenBench(b, ctx.side);
    if (bench.length) {
      let sum = 0;
      for (const c of bench) {
        const dd = damageRange(b, me, c, mv);
        sum += Math.min(1, (dd.avg * dd.acc) / Math.max(1, c.mon.hp));
      }
      s += 10 * (sum / bench.length);
    }
  }
  return s;
}

/** 技 1 つの 点数（-1 は しっぱい・むだ） */
export function scoreMoveFor(b: Battle, side: Side, mv: MoveData, lv = 2): number {
  return scoreMove(makeCtx(b, side, lv), mv);
}

export function scoreMove(ctx: Ctx, mv: MoveData | undefined): number {
  if (!mv) return -1;
  return mv.cat === 'status' ? scoreStatus(ctx, mv) : scoreAttack(ctx, mv);
}

// ------------------------------------------------------------ 交代と 道具

interface SwitchPick { to: number; gain: number; score: number }

/** いちばん よい 交代先（gain は 有利さの のび）。entryHit: 交代した ターンに 相手の 一撃を 受ける */
function bestSwitch(ctx: Ctx, entryHit = true): SwitchPick | null {
  const { b, side, me, foe, foeMoves, threat } = ctx;
  const cur = matchupOf(b, me, me.mon.hp, foe, foeMoves);
  let best: SwitchPick | null = null;
  b.sides[side].party.forEach((m, i) => {
    if (i === me.index || isFainted(m) || ctx.exclude?.includes(i)) return;
    const c = b.previewCombatant(side, i);
    // 交代先が うける 一撃: 相手は いまの 自分を ねらって 技を えらぶが、読まれている かもしれないので 多めに 見る
    let hit = 0;
    if (entryHit && threat.best) {
      const vsCur = damageRange(b, foe, c, threat.best).avg;
      const worst = Math.max(0, ...foeMoves.map((mv) => damageRange(b, foe, c, mv).avg));
      hit = (0.5 * vsCur + 0.5 * worst) * threat.actP;
    }
    const hp = c.mon.hp - hit - hazardLoss(b, side, c);
    if (hp <= 0) return;
    const mu = matchupOf(b, c, hp, foe, foeMoves);
    const gain = mu - cur;
    if (!best || gain > best.gain) best = { to: i, gain, score: 0 };
  });
  if (!best) return null;
  const pick = best as SwitchPick;
  pick.score = cur;
  return pick;
}

export function switchOption(ctx: Ctx): { action: Action; score: number } | null {
  const { me, lv } = ctx;
  const sw = bestSwitch(ctx, true);
  if (!sw) return null;
  const cur = sw.score;
  // 出てきた ばかりなら よほど 不利でない かぎり 交代しない（行ったり来たりを ふせぐ）
  const fresh = me.v.turnsOut === 0;
  const need = lv >= 3 ? (fresh ? 0.9 : 0.45) : fresh ? 1.1 : 0.65;
  if (cur > (lv >= 3 ? -0.2 : -0.35) || sw.gain < need) return null;
  // 能力を 上げていると 交代は もったいない
  const boosts = Object.values(me.boosts).reduce((a, x) => a + Math.max(0, x), 0);
  const score = 35 + 45 * Math.min(1.5, sw.gain) - boosts * 10;
  return { action: { kind: 'switch', to: sw.to }, score };
}

export function itemOption(ctx: Ctx, bag: readonly string[]): { action: Action; score: number } | null {
  if (!bag.length) return null;
  const { me, threat, lv } = ctx;
  const max = me.stats.hp;
  const frac = me.mon.hp / max;
  let best: { action: Action; score: number } | null = null;
  const consider = (item: string, score: number) => {
    if (score > 0 && (!best || score > best.score)) best = { action: { kind: 'item', item, target: me.index }, score };
  };
  for (const id of new Set(bag)) {
    const it = ITEMS[id];
    if (!it) continue;
    if (it.heal || it.healPct) {
      if (frac > (lv >= 3 ? 0.4 : 0.3)) continue;
      const amt = it.heal ? it.heal : Math.floor(max * (it.healPct ?? 0));
      const after = Math.min(max, me.mon.hp + amt);
      // 回復しても 相手の 一撃で 倒されるなら むだ（道具は 技より 先）
      if (after <= threat.max && threat.actP > 0.5) continue;
      const gained = (after - me.mon.hp) / max;
      // 回復しすぎの むだ（まんたん系は 最大HPまでとして 数える）
      const waste = Math.max(0, Math.min(amt, max) - (max - me.mon.hp)) / max;
      let s = 45 + gained * 40 - waste * 8;
      if (it.cure === 'all' && me.mon.status) s += 10;
      consider(id, s);
    } else if (it.cure && me.mon.status) {
      const st = me.mon.status;
      const ok = it.cure === 'all' || (Array.isArray(it.cure) && it.cure.includes(st));
      if (!ok) continue;
      const v = st === 'slp' ? ((me.mon.sleep ?? 0) > 1 ? 55 : 0) : st === 'frz' ? 50 : st === 'par' ? 35 : st === 'tox' ? 40 : st === 'brn' ? (ctx.phys ? 45 : 22) : 18;
      consider(id, v);
    } else if (it.battleBoost) {
      consider(id, setupValue(ctx, it.battleBoost) * 0.8);
    }
  }
  return best;
}

// ------------------------------------------------------------ えらぶ

export interface ChooseOpts {
  /** AI レベル（省略: 相手の側は 戦いの aiLevel、プレイヤーの側は 2） */
  level?: number;
  /** つかえる 道具（レベル 2 以上。えらんだ 道具を 減らすのは 呼び出し側） */
  bag?: readonly string[];
}

/** side の 行動を えらぶ（プレイヤーが このターンに えらんだ行動は 見ない） */
export function chooseAction(b: Battle, side: Side, opts: ChooseOpts = {}): Action {
  const lv = opts.level ?? (side === 1 ? aiLevel(b) : 2);
  if (lv >= 4) return chooseActionTactical(b, side, opts);
  const me = b.sides[side].active!;
  const slots = me.mon.moves.map((_, i) => i).filter((i) => b.canUseMove(me, i));
  if (!slots.length) return { kind: 'move', slot: -1 };
  if (lv <= 0) return { kind: 'move', slot: slots[Math.floor(b.random() * slots.length)] };
  const ctx = makeCtx(b, side, lv);
  const scored = slots.map((i) => ({ action: { kind: 'move', slot: i } as Action, score: scoreMove(ctx, MOVES[me.mon.moves[i].id]) }));

  if (lv === 1) {
    // 重みづけで えらぶ（弱い技も たまに 使う。きかない技・しっぱいする技は 使わない）
    const ok = scored.filter((x) => x.score > 0);
    const pool = ok.length ? ok : scored;
    const weights = pool.map((x) => (Math.max(0, x.score) + 4) ** 2);
    let r = b.random() * weights.reduce((a, w) => a + w, 0);
    for (let k = 0; k < pool.length; k++) {
      r -= weights[k];
      if (r <= 0) return pool[k].action;
    }
    return pool[pool.length - 1].action;
  }

  const options = [...scored];
  if (!b.isWild) {
    const sw = switchOption(ctx);
    if (sw) options.push(sw);
    if (opts.bag?.length) {
      const it = itemOption(ctx, opts.bag);
      if (it) options.push(it);
    }
  }
  const best = Math.max(...options.map((o) => o.score));
  // レベル 2 は ときどき 2 番手（点数が 近いときだけ）
  if (lv === 2 && best > 0 && b.random() < 0.12) {
    const near = options.filter((o) => o.score >= best * 0.8 && o.score < best - 1e-6);
    if (near.length) return near[Math.floor(b.random() * near.length)].action;
  }
  const top = options.filter((o) => o.score >= best - 1e-6);
  return top[Math.floor(b.random() * top.length)].action;
}

/** 相手の 行動（エンジンが よぶ。道具を えらんだら 袋から 減らす） */
export function chooseEnemyAction(b: Battle): Action {
  const a = chooseAction(b, 1, { bag: b.enemyBag });
  if (a.kind === 'item') {
    const i = b.enemyBag.indexOf(a.item);
    if (i >= 0) b.takeEnemyItem(i);
  }
  return a;
}

/** 次に 出す モンスター（いなければ -1）。pivot はとんぼ返り系（場の 1 匹を のぞく） */
export function chooseReplacement(b: Battle, side: Side, pivot = false, level?: number): number {
  const party = b.sides[side].party;
  const cur = b.sides[side].active?.index ?? -1;
  const cands = party.map((_, i) => i).filter((i) => !isFainted(party[i]) && !(pivot && i === cur));
  if (!cands.length) return -1;
  const lv = level ?? (side === 1 ? aiLevel(b) : 2);
  if (lv >= 4) return chooseReplacementTactical(b, side, pivot);
  const foeRaw = b.sides[otherSide(side)].active;
  if (lv < 2 || !foeRaw || isFainted(foeRaw.mon)) return cands[0];
  const foe = viewOf(b, side, foeRaw);
  const foeMoves = movesSeenBy(b, side, foeRaw);
  const bench = lv >= 3 ? seenBench(b, side) : [];
  let best = cands[0];
  let bestS = -Infinity;
  for (const i of cands) {
    const c = b.previewCombatant(side, i);
    let s = matchupOf(b, c, c.mon.hp - hazardLoss(b, side, c), foe, foeMoves);
    // 見えている 控えにも 強いと なおよい
    if (bench.length) s += (0.25 * bench.reduce((a, f) => a + matchupOf(b, c, c.mon.hp, f, movesSeenBy(b, side, f)), 0)) / bench.length;
    // 切り札（最後の 1 匹）は できるだけ 最後に
    if (side === 1 && i === party.length - 1 && cands.length > 1) s -= 0.35;
    if (s > bestS) { bestS = s; best = i; }
  }
  return best;
}

/** 相手の 次の モンスター（エンジンが よぶ） */
export function chooseEnemyReplacement(b: Battle, pivot = false): number {
  return chooseReplacement(b, 1, pivot);
}
