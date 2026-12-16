/**
 * ミハテ 第 3 幕と クリア後（霧の群島・天のふち高地・消された島・うつろいの遺跡・伝説と幻）の 技と 特性、
 * それと 戦闘の 天気 fog（霧）の 処理（docs/v2/MONSTERS.md §4・§5・§8.4）。
 * engine/mihate.ts の フックから よぶ（体験版の 戦闘を かえないように、ここの 処理は その 技・特性・霧が ある ときだけ はたらく。
 * 体験版の マップ・技・特性は 霧を よばない）。
 *
 * 霧（fog）: フィールドの 天気 fog（霧の群島など）で 戦闘の はじめから 霧（game/weather.ts の battleWeatherOf）。
 *   きりのいのり・あとかたなし で 5 ターン。命中 0.9 倍（ゴースト・フェアリーの 技と、必ず 当たる 技は のぞく）、
 *   ひだまりほう は ためが いる（ほかの 天気と おなじ）、きりはらい（defog）と いしずえ で 晴れる。
 *   霧で かわる 技・特性: しまがくしのきり（必中）・きりのしずく（2 倍）・うきしまのかげ（命中を さげる 確率 60%）・
 *   きりおよぎ（すばやさ 2 倍）・あとかたなし（こうかばつぐんを 0.75 倍）
 * - 技: cleanse（たきうたれ）・erase_map（ちずけし）・carve（ちずきざみ）・場の 状態 shimenawa / mind_map
 *   （まもりのしめなわ・こころのちず）。たかねおとし・かんもんらいめいは cond の しくみ（mihate.ts の condMet）
 * - 特性: はくし（攻撃を あてた あと）・かげうつし・あとかたなし・いしずえ（場に 出たとき）・かんもん（相手が 交代で 出たとき）・
 *   てんそく（夜 1.2 倍。命中が さがらないのは effects.ts の boost）・ぎょうじゃ（ひるみ・こんらんの 無効）・
 *   いしずえ（いれかえ 無効・能力を さげられない）
 */
import type { BoostKey, MoveData } from '../../data/schema';
import type { TypeId } from '../../data/types';
import { isFainted } from '../../game/monster';
import type { Battle } from './battle';
import { boost, setStatus, setWeather } from './effects';
import { battleTime } from './mihate';
import type { Combatant, Side, SideState } from './state';

const foeOf = (s: Side): Side => (s === 0 ? 1 : 0);

// ------------------------------------------------------------ 霧（fog）
/** 霧の 命中の 倍率（フロンティア調整: 運ゲー防止のため 命中低下を 廃止し 1 倍に。代わりに 霊・妖 1.2 倍＆設置ダメ半減） */
export function fogAccMult(_b: Battle, _type: TypeId): number {
  return 1;
}

/** 霧の 威力補正（ゴースト・フェアリー 1.2 倍） */
export function fogPowerMod(b: Battle, type: TypeId): number {
  return b.field.weather === 'fog' && (type === 'ghost' || type === 'fairy') ? 1.2 : 1;
}

/** 霧の 設置技ダメージ倍率（霧の あいだは 設置技の ダメージを 半分に） */
export function fogHazardMult(b: Battle): number {
  return b.field.weather === 'fog' ? 0.5 : 1;
}

/** 霧を 晴らす（いしずえ・きりはらい）。晴らしたら true */
export function clearFog(b: Battle): boolean {
  if (b.field.weather !== 'fog') return false;
  b.field.weather = null;
  b.field.weatherTurns = 0;
  b.ev.push({ t: 'weather', weather: null });
  b.msg('きりが はれた！');
  return true;
}

// ------------------------------------------------------------ 威力・ダメージ・急所
/** 特性の 威力の 倍率（てんそく: 常時 1.1 倍・夜は 1.25 倍） */
export function powerModAct3(b: Battle, c: Combatant): number {
  return c.ability === 'tensoku' ? (battleTime(b) === 'night' ? 1.25 : 1.1) : 1;
}

/** うける ダメージの 倍率（あとかたなし: 霧の あいだ こうかばつぐんを 0.75 倍） */
export function defenseModAct3(b: Battle, t: Combatant, eff: number): number {
  return t.ability === 'atokata_nashi' && b.field.weather === 'fog' && eff > 1 ? 0.75 : 1;
}

/** 急所ランクの 上乗せ（こころのちず: 味方の 場 +1） */
export function critStageAct3(b: Battle, c: Combatant): number {
  return (b.sides[c.side].mindMap ?? 0) > 0 ? 1 : 0;
}

// ------------------------------------------------------------ ひるみ・こんらん・いれかえ
/** ひるみを うけない（ぎょうじゃ・まもりのしめなわ。moveFlow.ts の ひるみの ところ）。うけないなら true */
export function flinchBlocked(b: Battle, c: Combatant): boolean {
  if (c.ability !== 'gyouja' && !((b.sides[c.side].shimenawa ?? 0) > 0)) return false;
  if (c.ability === 'gyouja') b.reveal(c);
  b.msg(`${b.nameOf(c)}は ひるまなかった！`);
  return true;
}

/** こんらんしない（ぎょうじゃ・まもりのしめなわ。effects.ts の confuse） */
export function noConfusion(b: Battle, c: Combatant): boolean {
  if (c.ability !== 'gyouja' && !((b.sides[c.side].shimenawa ?? 0) > 0)) return false;
  if (c.ability === 'gyouja') b.reveal(c);
  return true;
}

/** いれかえさせられない（いしずえ。ふきとばしの 技） */
export function anchored(b: Battle, t: Combatant): boolean {
  if (t.ability !== 'ishizue') return false;
  b.reveal(t);
  b.msg(`${b.nameOf(t)}は いしずえの ように うごかない！`);
  return true;
}

// ------------------------------------------------------------ 攻撃の 前後
/** 攻撃の まえ（ちずきざみ: 相手の 場の かべと おいかぜを 壊す） */
export function beforeAttackAct3(b: Battle, c: Combatant, t: Combatant, mv: MoveData): void {
  if (mv.special !== 'carve') return;
  const s = b.sides[t.side];
  if (s.reflect > 0 || s.lightScreen > 0 || s.tailwind > 0) {
    s.reflect = 0;
    s.lightScreen = 0;
    s.tailwind = 0;
    b.msg(`${b.nameOf(c)}は ${b.sideName(t.side)}の かべと かぜを きざみくだいた！`);
  }
}

/** 攻撃が あたった あと（mihate.ts の onHit から。ダメージが 0 の ときは よばれない） */
export function onHitAct3(b: Battle, c: Combatant, t: Combatant, mv: MoveData): void {
  // はくし: あてた 相手の 能力変化を もとに もどす
  if (c.ability === 'hakushi' && !isFainted(t.mon) && Object.values(t.boosts).some((v) => v !== 0)) {
    for (const k of Object.keys(t.boosts) as BoostKey[]) t.boosts[k] = 0;
    b.reveal(c);
    b.msg(`${b.nameOf(t)}の のうりょくの へんかが まっしろに なった！`);
  }
  // ちずけし: 両方の 場の しかけと かべを けす
  if (mv.special === 'erase_map') {
    let any = false;
    for (const s of [0, 1] as Side[]) {
      const sd = b.sides[s];
      const h = sd.hazards;
      if (h.rocks || h.spikes || h.tspikes || h.crack || h.web || sd.reflect > 0 || sd.lightScreen > 0) any = true;
      h.rocks = false; h.spikes = 0; h.tspikes = 0; h.crack = false; h.web = false;
      sd.reflect = 0; sd.lightScreen = 0;
    }
    if (any) b.msg('ばの しかけと かべが しろく けされた！');
  }
}

// ------------------------------------------------------------ 変化技
/** 場の 状態（5 ターン）と その 名前 */
export const SIDE_STATES_ACT3 = { shimenawa: 'まもりのしめなわ', mindMap: 'こころのちず' } as const;
type SideKey = keyof typeof SIDE_STATES_ACT3;

/** 第 3 幕の 変化技。処理したら true */
export function statusMoveAct3(b: Battle, c: Combatant, mv: MoveData): boolean {
  switch (mv.special) {
    case 'cleanse': {
      // たきうたれ: 能力を 上げて どく・やけど・まひを 治す
      const st = c.mon.status;
      const cured = st === 'psn' || st === 'tox' || st === 'brn' || st === 'par';
      const up = mv.boosts ? boost(b, c, mv.boosts, true, c) : false;
      if (cured) { setStatus(b, c, null); b.msg(`${b.nameOf(c)}は たきに うたれて からだが きよめられた！`); }
      if (!up && !cured) b.msg('しかし うまく きまらなかった！');
      return true;
    }
    case 'shimenawa': case 'mind_map': {
      const sd = b.sides[c.side];
      const k: SideKey = mv.special === 'shimenawa' ? 'shimenawa' : 'mindMap';
      if ((sd[k] ?? 0) > 0) { b.msg('しかし うまく きまらなかった！'); return true; }
      sd[k] = 5;
      b.msg(`${b.sideName(c.side)}は ${k === 'shimenawa' ? 'しめなわで まもられた！' : 'こころの ちずで ねらいを たしかめた！'}`);
      return true;
    }
  }
  return false;
}

/** AI の 変化技の 点（null は ほかに まかせる。-1 は むだ） */
export function aiStatusAct3(me: Combatant, mv: MoveData, mySide: SideState): number | null {
  switch (mv.special) {
    case 'cleanse': {
      const st = me.mon.status;
      const bad = st === 'psn' || st === 'tox' || st === 'brn' || st === 'par';
      return bad ? 30 : me.boosts.def >= 4 && me.boosts.spd >= 4 ? -1 : 12;
    }
    case 'shimenawa': return (mySide.shimenawa ?? 0) > 0 ? -1 : 8;
    case 'mind_map': return (mySide.mindMap ?? 0) > 0 ? -1 : 10;
  }
  return null;
}

/** ターンの おわりの 場の 状態の のこり */
export function endSideAct3(b: Battle, s: Side): void {
  const sd = b.sides[s];
  for (const k of Object.keys(SIDE_STATES_ACT3) as SideKey[]) {
    const n = sd[k] ?? 0;
    if (n <= 0) continue;
    sd[k] = n - 1;
    if (n === 1) b.msg(`${b.sideName(s)}の ${SIDE_STATES_ACT3[k]}の こうかが きれた。`);
  }
}

// ------------------------------------------------------------ 場に 出たとき
/** 場に 出たときの 第 3 幕の 特性（mihate.ts の entryV2 から） */
export function entryAct3(b: Battle, c: Combatant): void {
  switch (c.ability) {
    case 'kageutsushi': {
      // かげうつし: 正面の 相手と おなじ タイプに なる
      const f = b.isDouble ? b.fielded(foeOf(c.side))[0] : b.sides[foeOf(c.side)].active;
      if (!f || isFainted(f.mon)) break;
      if (f.types.join('/') === c.types.join('/')) break;
      c.types = [...f.types];
      b.reveal(c);
      b.msg(`${b.nameOf(c)}は ${b.nameOf(f)}の すがたを うつしとった！`);
      break;
    }
    case 'atokata_nashi':
      if (b.field.weather === 'fog') break;
      b.reveal(c);
      setWeather(b, 'fog', c, false);
      break;
    case 'ishizue':
      if (b.field.weather !== 'fog') break;
      b.reveal(c);
      b.msg(`${b.nameOf(c)}の いしずえ！`);
      clearFog(b);
      break;
  }
}

/** 相手が 交代で 場に 出てきたとき（switching.ts の sendOut。戦闘の はじめは よばない）。かんもん: その 相手の すばやさ -1 */
export function foeEntryAct3(b: Battle, c: Combatant): void {
  if (isFainted(c.mon)) return;
  const gate = b.fielded(foeOf(c.side)).filter((f) => f.ability === 'kanmon' && !isFainted(f.mon));
  for (const g of gate) {
    if (isFainted(c.mon)) break;
    b.reveal(g);
    b.msg(`${b.nameOf(g)}の かんもん！`);
    boost(b, c, { spe: -1 }, false, g);
  }
}
