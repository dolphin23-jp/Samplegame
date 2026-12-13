/**
 * ミハテ 第 2 幕（砂の海・雪の森・地底の洞窟都市）の 技と 特性の 処理（docs/v2/MONSTERS.md §4・§5）。
 * engine/mihate.ts の フックから よぶ（体験版の 戦闘を かえないように、乱数は その 特性が ある ときだけ つかう）。
 *
 * - 技: bloom_type（よいまちのはな）・end_snow（ゆきおろし）。ほかの 第 2 幕の 技は cond の しくみ（mihate.ts）
 * - 特性: ひどけい・ひなたかべ・ゆきどうろう・ほしあかり（能力の 倍率）、きょっこう（威力）、
 *   まどいのほうし・たくわえこぶ（攻撃を うけた あと）、とうみん（ターンの おわり）。よいまちの 姿は game/forms.ts
 */
import type { MoveData, StatKey } from '../../data/schema';
import type { TypeId } from '../../data/types';
import { isFainted, type Monster } from '../../game/monster';
import type { Battle } from './battle';
import { confuse, heal } from './effects';
import type { Combatant } from './state';
import { battleTime } from './mihate';

/** 朝・昼か（ひどけい・ひかげのはり・よいまちのはな） */
function daytime(b: Battle): boolean {
  const t = battleTime(b);
  return t === 'morning' || t === 'day';
}

/** 暗い ところ（ほしあかり: 洞窟の 中か 夜） */
export function darkPlace(b: Battle): boolean {
  return b.opts.place === 'cave' || b.opts.place === 'night' || battleTime(b) === 'night';
}

// ------------------------------------------------------------ 技の タイプ
/** よいまちのはな: 朝・昼は くさ、夕方・夜は フェアリー。ほかの 技は null */
export function moveTypeAct2(b: Battle | undefined, mv: MoveData): TypeId | null {
  if (mv.special !== 'bloom_type') return null;
  return b && !daytime(b) ? 'fairy' : 'grass';
}

// ------------------------------------------------------------ 威力・能力の 倍率
/** 特性の 威力の 倍率。きょっこう: ゆきの とき でんき・こおりの 技 1.3 倍 */
export function powerModAct2(b: Battle, c: Combatant, type: TypeId): number {
  if (c.ability === 'kyokkou' && b.field.weather === 'snow' && (type === 'electric' || type === 'ice')) return 1.3;
  return 1;
}

/**
 * 特性の 能力の 倍率（calc.ts の 攻撃と 防御）。
 * ひどけい: 朝・昼は こうげき 1.2 倍、夕方・夜は ぼうぎょ 1.2 倍 / ひなたかべ: はれの とき ぼうぎょ 1.5 倍 /
 * ゆきどうろう: ゆきの とき とくぼう 1.5 倍 / ほしあかり: 洞窟か 夜は とくこう 1.3 倍
 */
export function statMultAct2(b: Battle, c: Combatant, key: StatKey): number {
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

// ------------------------------------------------------------ 攻撃が あたった あと
/** たくわえこぶを つかった モンスター（戦闘ごとに 1 回） */
const storedUsed = new WeakMap<Battle, Set<Monster>>();

/** 攻撃が あたった あと（mihate.ts の onHit から。ダメージが 0 の ときは よばれない） */
export function onHitAct2(b: Battle, c: Combatant, t: Combatant, mv: MoveData): void {
  // まどいのほうし: ふれた 相手を 30% で こんらん
  if (t.ability === 'madoi_no_houshi' && mv.flags?.includes('contact') && !isFainted(c.mon) && b.rng() < 0.3) {
    if (c.v.confusion <= 0) b.reveal(t);
    confuse(b, c);
  }
  // たくわえこぶ: HP が 半分 いかに なったら 1 回だけ 1/4 かいふく
  if (t.ability === 'takuwae_kobu' && !isFainted(t.mon) && t.mon.hp * 2 <= t.stats.hp) {
    const used = storedUsed.get(b) ?? new Set<Monster>();
    if (!used.has(t.mon)) {
      used.add(t.mon);
      storedUsed.set(b, used);
      b.reveal(t);
      if (heal(b, t, Math.max(1, Math.floor(t.stats.hp / 4)))) b.msg(`${b.nameOf(t)}は こぶの たくわえで かいふくした！`);
    }
  }
  // ゆきおろし: あてた あと ゆきが やむ
  if (mv.special === 'end_snow' && b.field.weather === 'snow') {
    b.field.weather = null;
    b.field.weatherTurns = 0;
    b.ev.push({ t: 'weather', weather: null });
    b.msg('ゆきが おろされて やんだ！');
  }
}

// ------------------------------------------------------------ ターンの おわり
/** とうみん: ねむっている あいだ 毎ターン HP が 1/8 かいふく */
export function endTurnAct2(b: Battle, c: Combatant): void {
  if (c.ability === 'toumin' && c.mon.status === 'slp' && !isFainted(c.mon) && heal(b, c, Math.max(1, Math.floor(c.stats.hp / 8)))) {
    b.reveal(c);
    b.msg(`${b.nameOf(c)}は とうみんで かいふくした。`);
  }
}
