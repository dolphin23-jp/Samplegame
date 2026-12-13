/**
 * 本編（ミハテ）の 技と 特性の 処理（docs/v2/MONSTERS.md §4・§5・§8.4）。
 * 体験版の エンジンの ファイルからは 1 行ずつ よぶだけに して、ここに まとめる（体験版の 戦闘を かえないように、
 * 乱数は その 技・特性が ある ときだけ つかう）。
 *
 * - 技の 条件 cond（天気・時間帯・フィールド・おいかぜ）と condPower・condPrio・condHits・condBoosts
 * - form_type（むくむくぐも）・dualType（ゆうれいぶね）・screen_break（こおりわりのつの）・moss_heal（こけのふとん）・
 *   float（ふわりいと）・clear_grassy（やきはらい）・ゆきの ふゆごもり
 * - 特性: あとおい・ひばりごえ・むれのきずな・すみかえ・くもがわり（すなあらしの ダメージ）・どくのはなびら・はつねつ・
 *   まわりだす・あかはら・どくぬま（しおどき・くもがわりの 姿は game/forms.ts。戦闘の とちゅうでは かわらない）
 * - 第 2 幕（砂の海・雪の森・地底の洞窟都市）の 技・特性は engine/mihateAct2.ts（下の フックから よぶ）
 */
import type { BoostKey, MoveData, StatKey } from '../../data/schema';
import type { TypeId } from '../../data/types';
import type { TimeOfDay } from '../../game/clock';
import { isFainted } from '../../game/monster';
import { worldEnv } from '../../game/weather';
import type { Battle } from './battle';
import { boost, heal, tryStatus } from './effects';
import { endTurnAct2, moveTypeAct2, onHitAct2, powerModAct2, statMultAct2 } from './mihateAct2';
import type { Combatant, Side } from './state';

// ------------------------------------------------------------ 技の 条件
/** 戦闘の 時間帯（BattleOpts.time。なければ フィールドの いまの 時間帯） */
export function battleTime(b: Battle): TimeOfDay {
  return b.opts.time ?? worldEnv().time;
}

/** 技の 条件（cond）を みたすか。cond の ない 技は false */
export function condMet(b: Battle, c: Combatant, mv: MoveData): boolean {
  const k = mv.cond;
  if (!k) return false;
  const w = b.field.weather;
  if (k.weather && !(w && k.weather.includes(w))) return false;
  if (k.time && !k.time.includes(battleTime(b))) return false;
  if (k.terrain && b.field.terrain?.id !== k.terrain) return false;
  if (k.sideBreeze && !(b.sides[c.side].tailwind > 0)) return false;
  return true;
}

/** 条件で かわる 威力（calc.ts の basePower の さいご） */
export function condBasePower(b: Battle, c: Combatant, mv: MoveData, p: number): number {
  return mv.condPower && condMet(b, c, mv) ? Math.floor(p * mv.condPower) : p;
}

/** 条件で かわる 優先度（calc.ts の priorityOf。b が ない ときは 条件を みない） */
export function condPriority(b: Battle | undefined, c: Combatant, mv: MoveData): number {
  return b && mv.condPrio && condMet(b, c, mv) ? mv.condPrio : 0;
}

/** 当たる 回数の はば（condHits を みたせば それ。attack.ts の strike） */
export function hitRange(b: Battle, c: Combatant, mv: MoveData): [number, number] | undefined {
  return mv.condHits && condMet(b, c, mv) ? mv.condHits : mv.hits;
}

/** 能力変化（condBoosts を みたせば それ。statusMove.ts） */
export function boostsOf(b: Battle, c: Combatant, mv: MoveData): Partial<Record<BoostKey, number>> | undefined {
  return mv.condBoosts && condMet(b, c, mv) ? mv.condBoosts : mv.boosts;
}

/** ねむる 技の ねむりの 長さ（ふゆごもり: ゆきなら 1 ターンで おきる。ふつうは 2 ターン） */
export function restSleep(b: Battle, c: Combatant, mv: MoveData): number {
  return condMet(b, c, mv) ? 2 : 3;
}

// ------------------------------------------------------------ タイプ
/** 技の タイプ（form_type: 使う者の いまの 1 つめの タイプ）。かわらなければ null */
export function moveTypeV2(c: Combatant, mv: MoveData, b?: Battle): TypeId | null {
  if (mv.special === 'form_type') return c.types[0] ?? 'normal';
  return moveTypeAct2(b, mv);
}

// ------------------------------------------------------------ 威力の 補正（特性）
/** 特性の 威力の 倍率（calc.ts の calcDamage）。ひばりごえ: 音の技 1.3 倍、あとおい: このターンに 出てきた 相手へ 1.5 倍 */
export function abilityPowerMod(c: Combatant, t: Combatant, mv: MoveData, b?: Battle, type?: TypeId): number {
  let m = 1;
  if (c.ability === 'hibarigoe' && mv.flags?.includes('sound')) m *= 1.3;
  if (c.ability === 'atooi' && t.v.turnsOut === 0) m *= 1.5;
  if (b && type) m *= powerModAct2(b, c, type);
  return m;
}

/** 特性の 能力の 倍率（calc.ts の 攻撃と 防御。第 2 幕: ひどけい・ひなたかべ・ゆきどうろう・ほしあかり） */
export function statMultV2(b: Battle, c: Combatant, key: StatKey): number {
  return statMultAct2(b, c, key);
}

/** 浮いている（ふわりいと）。じめんの 技と しかけを うけない */
export function floating(c: Combatant): boolean {
  return (c.v.float ?? 0) > 0;
}

// ------------------------------------------------------------ 攻撃の 前後
/** 攻撃の まえ（こおりわりのつの: 相手の 場の かべを こわす） */
export function beforeAttack(b: Battle, c: Combatant, t: Combatant, mv: MoveData): void {
  if (mv.special !== 'screen_break') return;
  const s = b.sides[t.side];
  if (s.reflect > 0 || s.lightScreen > 0) {
    s.reflect = 0;
    s.lightScreen = 0;
    b.msg(`${b.nameOf(c)}は ${b.sideName(t.side)}の かべを わった！`);
  }
}

/** 攻撃が あたった あと（afterHit。接触の 特性の あと） */
export function onHit(b: Battle, c: Combatant, t: Combatant, mv: MoveData, dealt: number): void {
  if (dealt <= 0) return;
  onHitAct2(b, c, t, mv);
  // どくのはなびら: 攻撃わざを うけると（接触で なくても）30% で 相手を どくに
  if (t.ability === 'doku_no_hanabira' && !isFainted(c.mon) && b.rng() < 0.3 && tryStatus(b, t, c, 'psn', true)) b.reveal(t);
  // まわりだす: かぜの わざを うけると とくこう +1
  if (t.ability === 'mawaridasu' && mv.flags?.includes('wind') && !isFainted(t.mon)) { b.reveal(t); boost(b, t, { spa: 1 }, true); }
  // やきはらい: わかばのにわを けす
  if (mv.special === 'clear_grassy' && b.field.terrain?.id === 'grassy') {
    b.field.terrain = null;
    b.ev.push({ t: 'terrain', terrain: null });
    b.msg('わかばのにわが やきはらわれた！');
  }
}

/** 技を つかった あと（moveFlow.ts の useMove）。まわりだす: かぜの わざを つかうと とくこう +1 */
export function afterUse(b: Battle, c: Combatant, mv: MoveData): void {
  if (c.ability !== 'mawaridasu' || !mv.flags?.includes('wind') || isFainted(c.mon) || b.ended) return;
  if (b.sides[c.side].slots[c.slot] !== c) return; // 交代した あと
  b.reveal(c);
  boost(b, c, { spa: 1 }, true);
}

/** 持ち物を はなさない（すみかえ: 相手の わざで 落とされる・うばわれる・入れかえられる ことが ない） */
export function keepsItem(b: Battle, t: Combatant): boolean {
  if (t.ability !== 'sumikae' || !t.mon.item) return false;
  b.reveal(t);
  b.msg(`${b.nameOf(t)}は もちものを はなさない！`);
  return true;
}

// ------------------------------------------------------------ 変化技
/** 本編の 変化技（moss_heal・float）。処理したら true */
export function statusMoveV2(b: Battle, c: Combatant, mv: MoveData): boolean {
  switch (mv.special) {
    case 'moss_heal': {
      const w = b.field.weather;
      const frac = w === 'rain' ? 2 / 3 : w === 'sun' ? 1 / 4 : 1 / 2;
      if (!heal(b, c, Math.max(1, Math.floor(c.stats.hp * frac)))) b.msg('しかし うまく きまらなかった！');
      else b.msg(`${b.nameOf(c)}は こけに くるまって かいふくした！`);
      return true;
    }
    case 'float': {
      const fresh = !floating(c);
      if (fresh) { c.v.float = 3; b.msg(`${b.nameOf(c)}は いとに のって ふわりと ういた！`); }
      const did = mv.boosts ? boost(b, c, mv.boosts, true, c) : false;
      if (!fresh && !did) b.msg('しかし うまく きまらなかった！');
      return true;
    }
  }
  return false;
}

// ------------------------------------------------------------ 場に 出たとき・ひんし・ターンの おわり
/** 味方が たおれた ターン（むれのきずな）。Battle ごと */
const faintTurn = new WeakMap<Battle, [number, number]>();

/** ひんしを 記録する（faint.ts の checkFaints） */
export function noteFaint(b: Battle, side: Side): void {
  const t = faintTurn.get(b) ?? [-1, -1];
  t[side] = b.field.turn;
  faintTurn.set(b, t);
}

/** 場に 出たときの 本編の 特性（switching.ts の entryEffectsOf のあと） */
export function entryV2(b: Battle, c: Combatant): void {
  switch (c.ability) {
    case 'dokunuma': {
      const fs: Side = c.side === 0 ? 1 : 0;
      const h = b.sides[fs].hazards;
      if (h.tspikes >= 2) break;
      b.reveal(c);
      h.tspikes++;
      b.msg(`${b.nameOf(c)}の どくぬま！ ${b.sideName(fs)}の あしもとに どくの とげが ちらばった！`);
      break;
    }
    case 'mure_no_kizuna':
      // 味方が たおれた すぐあと（同じ ターン）に 出てきた
      if (faintTurn.get(b)?.[c.side] === b.field.turn && b.field.turn > 0) {
        b.reveal(c);
        b.msg(`${b.nameOf(c)}は なかまの ぶんまで ふるいたった！`);
        boost(b, c, { atk: 1, spe: 1 }, true);
      }
      break;
  }
}

/** ターンの おわり（ふわりいとの のこり） */
export function endTurnV2(b: Battle, c: Combatant): void {
  if (c.v.float && --c.v.float === 0) b.msg(`${b.nameOf(c)}は じめんに おりた。`);
  endTurnAct2(b, c);
}

/** すなあらしの ダメージを うけない 本編の 特性 */
export const SAND_IMMUNE_V2: readonly string[] = ['kumogawari'];
