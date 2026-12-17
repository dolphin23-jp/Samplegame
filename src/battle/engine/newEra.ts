/**
 * 新環境（30 傑）の 新特性 9 種・新技 14 種・重力場の 戦闘エンジン処理。
 * tokoharu.ts と同様に、コアの各ファイルから 1 行ずつ呼ぶことで既存戦闘への影響を最小限に保つ。
 */
import { ABILITIES } from '../../data/abilities';
import type { MoveData } from '../../data/schema';
import type { TypeId } from '../../data/types';
import { isFainted } from '../../game/monster';
import type { Battle } from './battle';
import { grounded, ignoresAbility, targetsFoe } from './calc';
import { damage, heal } from './effects';
import type { Combatant } from './state';

/** おかまいなし（mold_breaker）で無視される 新環境の守りの特性 */
export const BREAKABLE_NEW_ERA: readonly string[] = [
  'purifying_flame', 'golden_guard', 'earth_eater', 'contrary', 'disguise', 'magic_bounce',
];

/** 相手を対象にしない 新環境の変化技 special */
export const FIELD_SPECIALS_NEW_ERA: readonly string[] = [
  'gravity',
];

/** かがみがえし（magic_bounce）で跳ね返せる foeSide 設置 special */
const BOUNCEABLE_FOE_SIDE = new Set([
  'stealth_rock', 'spikes', 'toxic_spikes', 'sticky_web', 'mire_trap', 'cracked_ground',
]);

/** 重力場を 5 ターン展開する */
export function setGravity(b: Battle, fromMove: boolean): void {
  if ((b.field.gravity ?? 0) > 0) {
    if (fromMove) b.msg('しかし うまく きまらなかった！');
    return;
  }
  b.field.gravity = 5;
  b.msg('じゅうりょくが つよく なった！');
}

/** 新技の基礎威力変化（calc.ts の basePower から） */
export function basePowerNewEra(b: Battle, c: Combatant, t: Combatant, mv: MoveData, p: number): number {
  switch (mv.special) {
    case 'venom_tide':
      return t.mon.status === 'psn' || t.mon.status === 'tox' ? Math.floor(p * 1.5) : p;
    case 'electric_ice':
      return b.field.terrain?.id === 'electric' ? Math.floor(p * 1.3) : p;
    case 'psychic_pulse':
      return b.field.terrain?.id === 'psychic' && grounded(c, b) ? Math.floor(p * 1.5) : p;
    default:
      return p;
  }
}

/** 新特性の被ダメージ補正（calc.ts の calcDamage から） */
export function defenseModNewEra(c: Combatant, t: Combatant, type: TypeId): number {
  if (!ignoresAbility(c, t) && t.ability === 'purifying_flame' && type === 'ghost') return 0.5;
  return 1;
}

/** 新技の条件付き優先度（calc.ts の priorityOf から） */
export function priorityNewEra(b: Battle | undefined, c: Combatant, mv: MoveData): number {
  if (mv.special === 'grassy_glide' && b?.field.terrain?.id === 'grassy' && grounded(c, b)) return 1;
  return 0;
}

/** 新特性の攻撃吸収（attack.ts の absorbs から） */
export function absorbsNewEra(b: Battle, t: Combatant, type: TypeId): boolean {
  if (type === 'ground' && t.ability === 'earth_eater') {
    b.reveal(t);
    if (!heal(b, t, Math.max(1, Math.floor(t.stats.hp / 4)))) b.msg(`${b.nameOf(t)}には きかない みたいだ……`);
    else b.msg(`${b.nameOf(t)}は ${ABILITIES.earth_eater.name}で かいふくした！`);
    return true;
  }
  return false;
}

/** ばけのかわ（disguise）の 1 回ダメージ無効化チェック（attack.ts の strike 攻撃ループから）。防いだら true */
export function checkDisguiseBlock(b: Battle, c: Combatant, t: Combatant, bypassSub: boolean): boolean {
  if (ignoresAbility(c, t) || t.ability !== 'disguise') return false;
  if ((t.v.subHp ?? 0) > 0 && !bypassSub) return false;
  const key = `disguise:${t.mon.uid}`;
  if (b.tokoharuUsed.has(key)) return false;
  b.tokoharuUsed.add(key);
  b.reveal(t);
  b.msg(`${b.nameOf(t)}の ばけのかわが みがわりに なった！`);
  if (!isFainted(t.mon)) {
    damage(b, t, Math.max(1, Math.floor(t.stats.hp / 8)));
  }
  return true;
}

/** へんげんじざい（protean）の技使用直前タイプ変化（moveFlow.ts から） */
export function triggerProtean(b: Battle, c: Combatant, mv: MoveData, type: TypeId): void {
  if (c.ability !== 'protean' || mv.special === 'struggle') return;
  if (c.types.length === 1 && c.types[0] === type) return;
  b.reveal(c);
  c.types = [type];
  b.msg(`${b.nameOf(c)}は へんげんじざいで タイプが かわった！`);
}

/** こがねのまもり（golden_guard）による相手の変化技完全無効チェック */
export function blockedByGoldenGuard(b: Battle, c: Combatant, t: Combatant, mv: MoveData): boolean {
  if (mv.cat !== 'status' || !targetsFoe(mv)) return false;
  if (ignoresAbility(c, t) || t.ability !== 'golden_guard') return false;
  b.reveal(t);
  b.msg(`${b.nameOf(t)}は ${ABILITIES.golden_guard.name}で わざを うけつけない！`);
  return true;
}

/** かがみがえし（magic_bounce）の対象判定（foe 対象変化技 or foeSide 設置技） */
export function canMagicBounce(c: Combatant, t: Combatant, mv: MoveData): boolean {
  if (mv.cat !== 'status' || c.v.bouncing || isFainted(t.mon)) return false;
  if (ignoresAbility(c, t) || t.ability !== 'magic_bounce') return false;
  if (targetsFoe(mv)) return true;
  if (mv.special && BOUNCEABLE_FOE_SIDE.has(mv.special)) return true;
  return false;
}

/** 登場時の新特性（switching.ts の entryEffectsOf から） */
export function entryNewEra(b: Battle, c: Combatant): void {
  if (c.ability === 'gravity_field') {
    b.reveal(c);
    b.msg(`${b.nameOf(c)}の ${ABILITIES.gravity_field.name}！`);
    setGravity(b, false);
  }
}

/** 新環境の変化技処理（statusMove.ts から）。処理したら true */
export function statusMoveNewEra(b: Battle, mv: MoveData): boolean {
  if (mv.special === 'gravity') {
    setGravity(b, true);
    return true;
  }
  return false;
}
