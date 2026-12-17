/**
 * 第 3 地方（トコハル）の 新特性 20 種 と 新技 25 種 の 戦闘エンジン処理。
 * mihate.ts と 同様に、コアの各ファイルから 1 行ずつ よぶことで 既存戦闘への 影響を 最小限に たもつ。
 */
import { ABILITIES } from '../../data/abilities';
import type { BoostKey, MoveData, StatKey } from '../../data/schema';
import type { TypeId } from '../../data/types';
import { isFainted } from '../../game/monster';
import type { Battle } from './battle';
import { grounded, ignoresAbility, other } from './calc';
import { boost, damage, heal, setStatus, TERRAIN_END } from './effects';
import type { Combatant, Side } from './state';

/** おかまいなし（mold_breaker）で無視される トコハルの 守りの 特性 */
export const BREAKABLE_TOKOHARU: readonly string[] = [
  'first_guard', 'molt_escape', 'steam_veil', 'stone_memory', 'iron_core', 'echo_guard', 'deep_root',
];

/** 相手を 対象に しない トコハルの 変化技 special */
export const FIELD_SPECIALS_TOKOHARU: readonly string[] = [
  'parry_prio', 'court_swap', 'mire_trap', 'rain_guard_heal',
];

// ------------------------------------------------------------ 基礎威力・相性・倍率
/** トコハル新技の 基礎威力変化（calc.ts の basePower から） */
export function basePowerTokoharu(b: Battle, c: Combatant, t: Combatant, mv: MoveData, p: number): number {
  switch (mv.special) {
    case 'low_hp_power': {
      if (c.stats.hp >= t.stats.hp) return 50;
      return Math.min(120, 50 + Math.floor(((t.stats.hp - c.stats.hp) * 100) / Math.max(1, t.stats.hp)));
    }
    case 'break_terrain':
      return b.field.terrain ? Math.floor(p * 1.5) : p;
    case 'ignore_item':
      return t.mon.item ? Math.floor(p * 1.3) : p;
    case 'venom_chill':
      return t.mon.status === 'psn' || t.mon.status === 'tox' ? Math.floor(p * 1.5) : p;
    case 'shadow_pin':
      return t.v.moved ? Math.floor(p * 1.3) : p;
    default:
      return p;
  }
}

/** トコハル新特性・新技の 威力補正（calc.ts の calcDamage から） */
export function powerModTokoharu(b: Battle, c: Combatant, t: Combatant, mv: MoveData, type: TypeId): number {
  let m = 1;
  const ab = c.ability;
  // りょうとうづかい: 初回攻撃 1.15 倍、物理と特殊を交互に出すと 1.45 倍
  if (ab === 'dual_craft' && mv.cat !== 'status') {
    if (c.v.lastCat && c.v.lastCat !== mv.cat) m *= 1.45;
    else if (!c.v.lastCat) m *= 1.15;
  }
  // うすかわ: 最大 HP が相手より低いと 1.25 倍
  if (ab === 'thin_skin' && c.stats.hp < t.stats.hp) m *= 1.25;
  // しもやけ: どく状態の相手に こおり技が 1.4 倍
  if (ab === 'frost_venom' && type === 'ice' && (t.mon.status === 'psn' || t.mon.status === 'tox')) m *= 1.4;
  // まえのめり: 先攻（相手がまだ動いていない）なら 1.2 倍
  if (ab === 'bold_stance' && !t.v.moved) m *= 1.2;
  // ひきぎわ: 交代技の威力 1.5 倍
  if (ab === 'clean_exit' && (mv.special === 'pivot' || mv.special === 'shell_pivot')) m *= 1.5;
  // じばくずし: フィールドがあれば 1.4 倍
  if (ab === 'terrain_breaker' && b.field.terrain) m *= 1.4;
  // ほしあつめ: 変化技の次のターン 攻撃技 1.65 倍
  if (ab === 'star_charge' && c.v.starCharged && mv.cat !== 'status') m *= 1.65;
  // ひかりごけ: どちらかの場に設置技があれば攻撃技 1.25 倍
  if (ab === 'hazard_bloom' && mv.cat !== 'status') {
    const hasHaz = ([0, 1] as Side[]).some((s) => {
      const h = b.sides[s].hazards;
      return !!(h.rocks || h.spikes || h.tspikes || h.crack || h.web || h.mire);
    });
    if (hasHaz) m *= 1.25;
  }
  // ぬかるみ: 自分の場にぬかるみがあると交代技 0.5 倍
  if (b.sides[c.side].hazards.mire && (mv.special === 'pivot' || mv.special === 'shell_pivot')) m *= 0.5;
  return m;
}

/** トコハル新特性の ステータス倍率（calc.ts の calcDamage の A / D から） */
export function statMultTokoharu(b: Battle, c: Combatant, key: StatKey): number {
  // みずけむり: はれのとき ぼうぎょ 1.15 倍
  if (c.ability === 'steam_veil' && key === 'def' && b.field.weather === 'sun') return 1.15;
  // いしのきおく: ひんしの味方 1 体につき ぼうぎょ・とくぼう +18%、こうげき・とくこう +12%（最大 3 体）
  if (c.ability === 'stone_memory') {
    const fainted = b.sides[c.side].party.filter((m) => isFainted(m)).length;
    if (fainted > 0) {
      const n = Math.min(3, fainted);
      if (key === 'def' || key === 'spd') return 1 + n * 0.18;
      if (key === 'atk' || key === 'spa') return 1 + n * 0.12;
    }
  }
  return 1;
}

/** トコハル新特性・殻の 被ダメージ補正（calc.ts の calcDamage の other から） */
export function defenseModTokoharu(c: Combatant, t: Combatant, eff: number): number {
  let m = 1;
  // ぬけがらがえりで受け取った薄い殻（1 ターン 0.75 倍）
  if (t.v.shellGuard) m *= 0.75;
  if (!ignoresAbility(c, t)) {
    // かたがわり: 場に出た最初のターンだけ 0.55 倍
    if (t.ability === 'first_guard' && t.v.turnsOut === 0) m *= 0.55;
    // まえのめり: 後攻（自分がまだ動いていない）なら被ダメ 0.85 倍
    if (t.ability === 'bold_stance' && !t.v.moved) m *= 0.85;
    // しぶといねっこ: HP 半分以下で こうかばつぐん 0.65 倍
    if (t.ability === 'deep_root' && eff > 1 && t.mon.hp * 2 <= t.stats.hp) m *= 0.65;
  }
  return m;
}

/** 単タイプ相性の特例（こおり/どく・ゆげばくはつ・すいぎんシャワー） */
export function typeEffOverrideTokoharu(_b: Battle, c: Combatant, mv: MoveData, type: TypeId, defType: TypeId, m: number): number {
  // ゆげばくはつ: みずタイプにも等倍
  if (mv.special === 'steam_hit' && defType === 'water' && m < 1) return 1;
  // すいぎんシャワー: はがねタイプにも等倍
  if (mv.special === 'corrode_steel' && defType === 'steel' && m < 1) return 1;
  // しもやけ: 常時 どく技が はがねタイプにも等倍
  if (c.ability === 'frost_venom' && type === 'poison' && defType === 'steel' && m === 0) return 1;
  return m;
}

// ------------------------------------------------------------ 吸収・接触・被弾後・技後
/** トコハル新特性の 攻撃吸収（attack.ts の absorbs から） */
export function absorbsTokoharu(b: Battle, t: Combatant, mv: MoveData, type: TypeId): boolean {
  const ab = t.ability;
  if (type === 'water' && ab === 'steam_veil') {
    b.reveal(t);
    b.msg(`${b.nameOf(t)}は ${ABILITIES[ab].name}で みずを じょうはつさせた！`);
    boost(b, t, { spa: 1 }, true);
    return true;
  }
  if (mv.flags?.includes('sound') && ab === 'echo_guard') {
    b.reveal(t);
    b.msg(`${b.nameOf(t)}は ${ABILITIES[ab].name}で おとを はねかえした！`);
    boost(b, t, { spa: 1 }, true);
    return true;
  }
  return false;
}

/** 接触されたときの トコハル新特性（attack.ts の contactEffects から） */
export function contactTokoharu(b: Battle, c: Combatant, t: Combatant): void {
  if (t.ability === 'rust_coat' && !isFainted(c.mon)) {
    b.reveal(t);
    boost(b, c, { def: -1, spe: -1 }, false, t);
    if (c.ability !== 'magic_guard' && !isFainted(c.mon)) {
      damage(b, c, Math.max(1, Math.floor(c.stats.hp / 10)));
      b.msg(`${b.nameOf(c)}は さびつきで ダメージを うけた！`);
    }
  }
}

/** ダメージを与えたあとの トコハル新特性・新技（attack.ts の afterHit から） */
export function onHitTokoharu(b: Battle, c: Combatant, t: Combatant, mv: MoveData, directDealt: number): void {
  if (directDealt <= 0) return;
  // おくれざき: 相手より後に攻撃を当てたら記録（ターン終了時に S+1）
  if (c.ability === 'late_bloom' && t.v.moved && !isFainted(c.mon)) {
    c.v.lateHit = true;
  }
  // じばくずし / にわくずし: フィールド破壊
  if ((c.ability === 'terrain_breaker' || mv.special === 'break_terrain') && b.field.terrain) {
    const tid = b.field.terrain.id;
    if (c.ability === 'terrain_breaker') b.reveal(c);
    b.field.terrain = null;
    b.ev.push({ t: 'terrain', terrain: null });
    b.msg(TERRAIN_END[tid]);
  }
  // ぬかるみあし: 相手のすばやさ上昇をリセットしてさらに S-1
  if (c.ability === 'mire_step' && !isFainted(t.mon)) {
    b.reveal(c);
    if (t.boosts.spe > 0) {
      t.boosts.spe = 0;
      b.msg(`${b.nameOf(t)}の すばやさの あがりが ぬかるみに のまれた！`);
    }
    boost(b, t, { spe: -1 }, false, c);
  }
  // ちからくらべ: お互いの能力ランクを入れかえる
  if (mv.special === 'stat_swap_hit' && !isFainted(t.mon) && !isFainted(c.mon)) {
    const tmp = { ...c.boosts };
    c.boosts = { ...t.boosts };
    t.boosts = tmp;
    b.msg(`${b.nameOf(c)}と ${b.nameOf(t)}の のうりょくへんかが いれかわった！`);
  }
  // いしぼとけのろい: 相手のプラス能力変化を 1 段階ずつ削る
  if (mv.special === 'strip_boosts' && !isFainted(t.mon)) {
    let stripped = false;
    for (const k of Object.keys(t.boosts) as BoostKey[]) {
      if (t.boosts[k] > 0) { t.boosts[k]--; stripped = true; }
    }
    if (stripped) b.msg(`${b.nameOf(t)}の あがった のうりょくが けずられた！`);
  }
  // ひきこみウェーブ: 相手の次の行動順を遅らせる
  if (mv.special === 'delay_foe' && !isFainted(t.mon)) {
    t.v.delayed = true;
    b.msg(`${b.nameOf(t)}は ひきこまれて うごきが おそくなった！`);
  }
  // かげぬいのや: 相手は次のターン先制技を出せない
  if (mv.special === 'shadow_pin' && !isFainted(t.mon)) {
    t.v.noPrio = 2;
    b.msg(`${b.nameOf(t)}は かげを ぬわれて せんせいわざが だせない！`);
  }
}

/** 技を使い終えたあとの 状態更新（moveFlow.ts の afterUse から） */
export function afterUseTokoharu(c: Combatant, mv: MoveData): void {
  if (mv.cat === 'status') {
    if (c.ability === 'star_charge') c.v.starCharged = true;
  } else {
    c.v.lastCat = mv.cat;
    if (c.v.starCharged) c.v.starCharged = false;
  }
  if (c.v.delayed) c.v.delayed = false;
}

/** 被ダメージ後の 緊急発動（effects.ts の berryCheck のすぐあとに呼ぶ） */
export function postDamageTokoharu(b: Battle, c: Combatant): void {
  if (isFainted(c.mon)) return;
  // かえりざき: HP 60% 以下で 1 戦闘に 1 度だけ状態異常回復＋HP 1/3 回復
  if (c.ability === 'second_bloom' && c.mon.hp * 5 <= c.stats.hp * 3) {
    const key = `bloom:${c.mon.uid}`;
    if (!b.tokoharuUsed.has(key)) {
      b.tokoharuUsed.add(key);
      b.reveal(c);
      if (c.mon.status) setStatus(b, c, null);
      heal(b, c, Math.max(1, Math.floor(c.stats.hp / 3)));
      b.msg(`${b.nameOf(c)}は かえりざきで げんきを とりもどした！`);
    }
  }
}

// ------------------------------------------------------------ 変化技
/** トコハルの 変化技処理（statusMove.ts から）。処理したら true */
export function statusMoveTokoharu(b: Battle, c: Combatant, mv: MoveData): boolean {
  switch (mv.special) {
    case 'parry_prio':
      c.v.parryPrio = true;
      b.msg(`${b.nameOf(c)}は せんせいわざを みきる かまえを とった！`);
      boost(b, c, { spe: 1 }, true);
      return true;
    case 'court_swap': {
      const s0 = b.sides[0];
      const s1 = b.sides[1];
      const h0 = { ...s0.hazards };
      s0.hazards = { ...s1.hazards };
      s1.hazards = h0;
      [s0.reflect, s1.reflect] = [s1.reflect, s0.reflect];
      [s0.lightScreen, s1.lightScreen] = [s1.lightScreen, s0.lightScreen];
      [s0.tailwind, s1.tailwind] = [s1.tailwind, s0.tailwind];
      b.msg('おたがいの ばの しかけや かべが いれかわった！');
      return true;
    }
    case 'mire_trap': {
      const fs = other(c.side);
      const h = b.sides[fs].hazards;
      if (h.mire) { b.msg('しかし うまく きまらなかった！'); return true; }
      h.mire = true;
      b.msg(`${b.sideName(fs)}の あしもとが ぬかるみに なった！`);
      return true;
    }
    case 'rain_guard_heal': {
      const rain = b.field.weather === 'rain';
      const amt = Math.max(1, Math.floor((c.stats.hp * (rain ? 2 : 1)) / (rain ? 3 : 2)));
      const healed = heal(b, c, amt);
      if (healed) b.msg(`${b.nameOf(c)}は たいりょくを かいふくした！`);
      if (rain) boost(b, c, { def: 1 }, true);
      else if (!healed) b.msg('しかし うまく きまらなかった！');
      return true;
    }
    default:
      return false;
  }
}

// ------------------------------------------------------------ 場出し・ターン終了
/** ぬかるみ設置の 登場時処理（switching.ts の hazardDamage から） */
export function mireHazardTokoharu(b: Battle, c: Combatant): void {
  const h = b.sides[c.side].hazards;
  if (h.mire && grounded(c, b) && !isFainted(c.mon)) {
    b.msg(`${b.nameOf(c)}は ぬかるみに あしを とられた！`);
    const foe = b.fielded(other(c.side))[0];
    boost(b, c, { spe: -1 }, false, foe);
  }
}

/** ターン終了時の トコハル新特性・状態更新（turnEnd.ts から） */
export function endTurnTokoharu(b: Battle, c: Combatant): void {
  if (!isFainted(c.mon)) {
    // ひかりごけ: どちらかの場に設置技があれば毎ターン HP 1/10 回復
    if (c.ability === 'hazard_bloom') {
      const hasHaz = ([0, 1] as Side[]).some((s) => {
        const h = b.sides[s].hazards;
        return !!(h.rocks || h.spikes || h.tspikes || h.crack || h.web || h.mire);
      });
      if (hasHaz && heal(b, c, Math.max(1, Math.floor(c.stats.hp / 10)))) {
        b.reveal(c);
        b.msg(`${b.nameOf(c)}は ひかりごけで かいふくした！`);
      }
    }
    // おくれざき: 後攻で攻撃を当てたターンの終わりに S+1
    if (c.ability === 'late_bloom' && c.v.lateHit) {
      b.reveal(c);
      boost(b, c, { spe: 1 }, true);
    }
  }
  c.v.lateHit = false;
  c.v.parryPrio = false;
  c.v.shellGuard = false;
  if (c.v.noPrio && c.v.noPrio > 0) c.v.noPrio--;
}

/** かぜよみ: その陣営の場に wind_keeper がいて延長回数 < 3 なら true（壁・おいかぜを減らさない） */
export function keepsSideTimersTokoharu(b: Battle, side: Side): boolean {
  const sd = b.sides[side];
  if (!(sd.reflect > 0 || sd.lightScreen > 0 || sd.tailwind > 0)) return false;
  if ((sd.windKept ?? 0) >= 3) return false;
  const keeper = b.fielded(side).find((c) => !isFainted(c.mon) && c.ability === 'wind_keeper');
  if (!keeper) return false;
  b.reveal(keeper);
  sd.windKept = (sd.windKept ?? 0) + 1;
  return true;
}
