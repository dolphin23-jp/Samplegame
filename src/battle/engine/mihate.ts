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
 * - 第 1 幕と なかほど（data/movesMihateAct1.ts）: random_power（ふきつなおみくじ）・ignore_evasion（すいしょうのめ）・
 *   lock_on（さぐりのふりこ）・しかけ crack（ひびわれのち）・場の 状態 survey / guidepost / tidepool（ちずをひろげる・
 *   しるべいし・しおだまり）。特性: がけのぼり・のぼりかぜ・ちそうのよろい・すなつむじ・ふきつ・きりおよぎ・どくみ
 *   （どくみの 吸収は attack.ts の absorbs()）
 * - 第 2 幕（砂の海・雪の森・地底の洞窟都市）の 技・特性は engine/mihateAct2.ts（下の フックから よぶ）
 * - 第 3 幕と クリア後の 技・特性と 戦闘の 天気 霧（fog）は engine/mihateAct3.ts（下の フックから よぶ）
 */
import { ITEMS } from '../../data/items';
import { SPECIES } from '../../data/species';
import type { BoostKey, MoveData, StatKey } from '../../data/schema';
import { effectiveness, type TypeId } from '../../data/types';
import type { TimeOfDay } from '../../game/clock';
import { isFainted } from '../../game/monster';
import { worldEnv } from '../../game/weather';
import type { Battle } from './battle';
import { grounded, moveEffectiveness } from './calc';
import { boost, damage, heal, tryStatus } from './effects';
import { endTurnAct2, moveTypeAct2, onHitAct2, powerModAct2, statMultAct2 } from './mihateAct2';
import {
  aiStatusAct3, beforeAttackAct3, critStageAct3, defenseModAct3, endSideAct3, entryAct3, fogAccMult, onHitAct3, powerModAct3,
  statusMoveAct3,
} from './mihateAct3';
import type { Combatant, Side, SideState } from './state';

// ------------------------------------------------------------ 技の 条件
/** 戦闘の 時間帯（BattleOpts.time。なければ フィールドの いまの 時間帯） */
export function battleTime(b: Battle): TimeOfDay {
  return b.opts.time ?? worldEnv().time;
}

/**
 * 技の 条件（cond）を みたすか。cond の ない 技は false。
 * t は 技の 相手（targetType・foeSwitchedIn。相手が わからない ときは その 条件は みたさない）
 */
export function condMet(b: Battle, c: Combatant, mv: MoveData, t?: Combatant): boolean {
  const k = mv.cond;
  if (!k) return false;
  const w = b.field.weather;
  if (k.weather && !(w && k.weather.includes(w))) return false;
  if (k.time && !k.time.includes(battleTime(b))) return false;
  if (k.terrain && b.field.terrain?.id !== k.terrain) return false;
  if (k.sideBreeze && !(b.sides[c.side].tailwind > 0)) return false;
  // 第 3 幕: 相手の タイプ（たかねおとし）・この ターンに 交代で 出てきた 相手（かんもんらいめい）
  if (k.targetType && !t?.types.includes(k.targetType)) return false;
  if (k.foeSwitchedIn && !(t && t.v.turnsOut === 0 && b.field.turn > 0)) return false;
  return true;
}

/** 条件で かわる 威力（calc.ts の basePower の さいご） */
export function condBasePower(b: Battle, c: Combatant, mv: MoveData, p: number, t?: Combatant): number {
  // ふきつなおみくじ: ひいた 威力（AI の 見積もりでは 平均の 90）
  if (mv.special === 'random_power') p = c.v.rollPower ?? 90;
  return mv.condPower && condMet(b, c, mv, t) ? Math.floor(p * mv.condPower) : p;
}

/** ふきつなおみくじの 威力と 出やすさ（%） */
export const OMIKUJI: readonly [number, number][] = [[40, 20], [70, 30], [100, 25], [130, 15], [160, 10]];

function drawOmikuji(b: Battle): number {
  let r = b.rng() * 100;
  for (const [p, w] of OMIKUJI) if ((r -= w) < 0) return p;
  return OMIKUJI[OMIKUJI.length - 1][0];
}

/** 条件で かわる 優先度（calc.ts の priorityOf。b が ない ときは 条件を みない） */
export function condPriority(b: Battle | undefined, c: Combatant, mv: MoveData): number {
  return b && mv.condPrio && condMet(b, c, mv) ? mv.condPrio : 0;
}

/** 当たる 回数の はば（condHits を みたせば それ。attack.ts の strike） */
export function hitRange(b: Battle, c: Combatant, mv: MoveData): [number, number] | undefined {
  return mv.condHits && condMet(b, c, mv) ? mv.condHits : mv.hits;
}

/** 追加効果の 確率（%。condChance を みたせば それ。attack.ts の secondary） */
export function chanceOf(b: Battle, c: Combatant, mv: MoveData, p: number): number {
  return mv.condChance !== undefined && condMet(b, c, mv) ? mv.condChance : p;
}

/** 能力変化（condBoosts を みたせば それ。statusMove.ts） */
export function boostsOf(b: Battle, c: Combatant, mv: MoveData): Partial<Record<BoostKey, number>> | undefined {
  return mv.condBoosts && condMet(b, c, mv) ? mv.condBoosts : mv.boosts;
}

/** ねむる 技の ねむりの 長さ（ふゆごもり: ゆきなら 1 ターンで おきる。ふつうは 2 ターン） */
export function restSleep(b: Battle, c: Combatant, mv: MoveData): number {
  return condMet(b, c, mv) ? 2 : 3;
}

/** まだ 進化できる 種族か（しんかのきせき）。地方を かぎった 分岐（EvoCond.campaign）は その 地方の なかだけ かぞえる */
export function canEvolveHere(id: string): boolean {
  const camp = worldEnv().campaign;
  return !!SPECIES[id]?.evo?.some((e) => !e.campaign || e.campaign === camp);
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
  const ty = type ?? mv.type;
  if (c.ability === 'hibarigoe' && mv.flags?.includes('sound')) m *= 1.3;
  if (c.ability === 'atooi' && t.v.turnsOut === 0) m *= 1.5;
  // のぼりかぜ: はれの とき ひこうの 技 1.5 倍 / すなつむじ: かぜの 技 1.3 倍
  if (c.ability === 'noborikaze' && ty === 'flying' && b?.field.weather === 'sun') m *= 1.5;
  if (c.ability === 'sunatsumuji' && mv.flags?.includes('wind')) m *= 1.3;
  if (b && type) m *= powerModAct2(b, c, type);
  if (b) m *= powerModAct3(b, c);
  return m;
}

// ------------------------------------------------------------ 命中・すばやさ
/** ねらいを つけている（さぐりのふりこ）。技が 必ず 当たる（calc.ts の accuracyRaw） */
export function lockedOn(c: Combatant): boolean {
  return (c.v.lockOn ?? 0) > 0;
}

/** 相手の 回避の 上がりを 無視する 技（すいしょうのめ） */
export function ignoresEvasion(mv: MoveData): boolean {
  return mv.special === 'ignore_evasion';
}

/** 命中の 倍率（ちずをひろげる: 味方の 場の 技 1.3 倍。霧: 0.9 倍。type は 技の タイプ） */
export function accMultV2(b: Battle, c: Combatant, type: TypeId): number {
  return ((b.sides[c.side].survey ?? 0) > 0 ? 1.3 : 1) * fogAccMult(b, type);
}

/** すばやさの 倍率（きりおよぎ: 霧の とき 2 倍） */
export function speedModV2(b: Battle, c: Combatant): number {
  return c.ability === 'kiri_oyogi' && b.field.weather === 'fog' ? 2 : 1;
}

/** うける ダメージの 倍率（calc.ts の calcDamage の その他の 補正。相手の 特性を 無視する ときは よばない） */
export function defenseModV2(b: Battle, t: Combatant, eff: number): number {
  let m = defenseModAct3(b, t, eff);
  if (t.ability === 'chisou_no_yoroi' && eff > 1) m *= 0.85;
  return m;
}

/** 急所ランクの 上乗せ（calc.ts の rollCrit） */
export function critStageV2(b: Battle, c: Combatant): number {
  return critStageAct3(b, c);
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
  // ふきつなおみくじ: 当たったら 1 回だけ ひく（まとめて あてる ときも 同じ 威力）
  if (mv.special === 'random_power' && c.v.rollPower === undefined) {
    c.v.rollPower = drawOmikuji(b);
    b.msg(c.v.rollPower >= 130 ? 'おみくじは だいきょう！' : c.v.rollPower <= 40 ? 'おみくじは すえきち……' : 'おみくじは きょう！');
  }
  beforeAttackAct3(b, c, t, mv);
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
  onHitAct3(b, c, t, mv);
  // どくのはなびら: 攻撃わざを うけると（接触で なくても）30% で 相手を どくに
  if (t.ability === 'doku_no_hanabira' && !isFainted(c.mon) && b.rng() < 0.3 && tryStatus(b, t, c, 'psn', true)) b.reveal(t);
  // まわりだす: かぜの わざを うけると とくこう +1
  if (t.ability === 'mawaridasu' && mv.flags?.includes('wind') && !isFainted(t.mon)) { b.reveal(t); boost(b, t, { spa: 1 }, true); }
  // ちそうのよろい: こうかばつぐんの 技を うけると ぼうぎょ・とくぼう +1
  if (t.ability === 'chisou_no_yoroi' && !isFainted(t.mon) && moveEffectiveness(b, c, t, mv) > 1) { b.reveal(t); boost(b, t, { def: 1, spd: 1 }, true); }
  // やきはらい: わかばのにわを けす
  if (mv.special === 'clear_grassy' && b.field.terrain?.id === 'grassy') {
    b.field.terrain = null;
    b.ev.push({ t: 'terrain', terrain: null });
    b.msg('わかばのにわが やきはらわれた！');
  }
}

/** 技を つかった あと（moveFlow.ts の useMove）。まわりだす: 場に出て はじめて かぜの わざを つかうと とくこう +1 */
export function afterUse(b: Battle, c: Combatant, mv: MoveData): void {
  delete c.v.rollPower;
  if (c.ability !== 'mawaridasu' || c.v.mawaridasuUsed || !mv.flags?.includes('wind') || isFainted(c.mon) || b.ended) return;
  if (b.sides[c.side].slots[c.slot] !== c) return; // 交代した あと
  c.v.mawaridasuUsed = true;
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
/** AI の 変化技の 点（ai.ts の scoreStatus。null は ほかの 点の つけかたに まかせる。-1 は むだ） */
export function aiStatusV2(me: Combatant, mv: MoveData, mySide: SideState, foeSide: SideState, myAlive: number, foeAlive: number): number | null {
  switch (mv.special) {
    case 'crack': return foeSide.hazards.crack ? -1 : foeAlive >= 2 ? 32 : 2;
    case 'sticky_web': return foeSide.hazards.web ? -1 : foeAlive >= 2 ? 34 : 2;
    case 'guidepost': return (mySide.guidepost ?? 0) > 0 || myAlive < 2 ? -1 : 14;
    case 'tidepool': return (mySide.tidepool ?? 0) > 0 ? -1 : me.mon.hp < me.stats.hp ? 22 : 8;
    case 'survey': return (mySide.survey ?? 0) > 0 ? -1 : 10;
    case 'lock_on': return lockedOn(me) ? -1 : 12;
  }
  return aiStatusAct3(me, mv, mySide);
}

/** 場の 状態（5 ターン）と その 名前 */
const SIDE_STATES = { survey: 'ちずをひろげる', guidepost: 'しるべいし', tidepool: 'しおだまり' } as const;
type SideStateKey = keyof typeof SIDE_STATES;

/** 本編の 変化技（moss_heal・float ほか）。処理したら true。t は 技の 相手（さぐりのふりこ） */
export function statusMoveV2(b: Battle, c: Combatant, mv: MoveData, t?: Combatant): boolean {
  const fail = () => { b.msg('しかし うまく きまらなかった！'); return true; };
  switch (mv.special) {
    case 'lock_on': {
      if (t && t !== c) {
        const it = t.mon.item ? ITEMS[t.mon.item]?.name : null;
        b.msg(it ? `${b.nameOf(t)}は ${it}を もっている！` : `${b.nameOf(t)}は なにも もっていない。`);
      }
      c.v.lockOn = 2; // この ターンの おわりで 1、つぎの ターンの おわりで 0
      b.msg(`${b.nameOf(c)}は ねらいを さだめた！`);
      return true;
    }
    case 'crack': {
      const fs: Side = c.side === 0 ? 1 : 0;
      const h = b.sides[fs].hazards;
      if (h.crack) return fail();
      h.crack = true;
      b.msg(`${b.sideName(fs)}の あしもとの じめんが ひびわれた！`);
      return true;
    }
    case 'survey': case 'guidepost': case 'tidepool': {
      const sd = b.sides[c.side];
      const k: SideStateKey = mv.special;
      if ((sd[k] ?? 0) > 0) return fail();
      sd[k] = 5;
      const line = { survey: 'ちずを ひろげて ねらいを たしかめた！', guidepost: 'みちしるべの いしを たてた！', tidepool: 'あしもとに しおだまりが できた！' }[k];
      b.msg(`${b.sideName(c.side)}は ${line}`);
      return true;
    }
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
  return statusMoveAct3(b, c, mv);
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

/**
 * 交代で 場に 出たときの 本編の 場の 効果（switching.ts の hazardDamage の はじめ）。しるべいし・ひびわれのち・あつぞこブーツ。
 * true を かえすと 体験版の しかけも うけない（がけのぼり・あつぞこブーツ）
 */
export function hazardsV2(b: Battle, c: Combatant): boolean {
  const sd = b.sides[c.side];
  if ((sd.guidepost ?? 0) > 0 && !isFainted(c.mon)) {
    b.msg(`${b.nameOf(c)}は しるべいしに みちびかれた！`);
    boost(b, c, { spe: 1 }, true);
  }
  const h = sd.hazards;
  if (c.mon.item && ITEMS[c.mon.item]?.held === 'heavy_duty_boots') return true;
  if (c.ability === 'gake_nobori') {
    if (h.rocks || h.spikes || h.tspikes || h.crack || h.web) b.reveal(c);
    return true;
  }
  if (h.crack && c.ability !== 'magic_guard' && grounded(c, b) && !isFainted(c.mon)) {
    const mult = effectiveness('ground', c.types);
    if (mult > 0) {
      const f = b.field.weather === 'fog' ? 0.5 : 1;
      damage(b, c, Math.max(1, Math.floor((c.stats.hp * mult * f) / 12)));
      b.msg(`${b.nameOf(c)}は ひびわれに あしを とられた！`);
    }
  }
  return false;
}

/** 場に 出たときの 本編の 特性（switching.ts の entryEffectsOf のあと） */
export function entryV2(b: Battle, c: Combatant): void {
  entryAct3(b, c);
  switch (c.ability) {
    case 'fukitsu': {
      // ふきつ: 相手の 上がっている 能力を もとに もどす
      const fs: Side = c.side === 0 ? 1 : 0;
      const foes = b.sides[fs].slots.filter((x): x is Combatant => !!x && !isFainted(x.mon) && Object.values(x.boosts).some((v) => v > 0));
      if (!foes.length) break;
      b.reveal(c);
      b.msg(`${b.nameOf(c)}の ふきつ！`);
      for (const f of foes) {
        for (const k of Object.keys(f.boosts) as BoostKey[]) if (f.boosts[k] > 0) f.boosts[k] = 0;
        b.msg(`${b.nameOf(f)}の あがった のうりょくが もとに もどった！`);
      }
      break;
    }
    case 'dokunuma': {
      const fs: Side = c.side === 0 ? 1 : 0;
      const h = b.sides[fs].hazards;
      if (h.tspikes >= 1) break;
      b.reveal(c);
      h.tspikes = 1;
      b.msg(`${b.nameOf(c)}の どくぬま！ ${b.sideName(fs)}の あしもとに どくの とげが ちらばった！`);
      break;
    }
    case 'mure_no_kizuna':
      // 味方が たおれた すぐあと（同じ ターン）に 出てきた: こうげき +1
      if (faintTurn.get(b)?.[c.side] === b.field.turn && b.field.turn > 0) {
        b.reveal(c);
        b.msg(`${b.nameOf(c)}は なかまの ぶんまで ふるいたった！`);
        boost(b, c, { atk: 1 }, true);
      }
      break;
  }
}

/** ターンの おわり（ふわりいと・さぐりのふりこの のこり、しおだまりの 回復） */
export function endTurnV2(b: Battle, c: Combatant): void {
  if (c.v.float && --c.v.float === 0) b.msg(`${b.nameOf(c)}は じめんに おりた。`);
  endTurnAct2(b, c);
  if (c.v.lockOn) c.v.lockOn--;
  if ((b.sides[c.side].tidepool ?? 0) > 0 && !isFainted(c.mon) && c.mon.hp < c.stats.hp
    && heal(b, c, Math.max(1, Math.floor(c.stats.hp / 16)))) b.msg(`${b.nameOf(c)}は しおだまりで すこし かいふくした！`);
}

/** ターンの おわりの 場の 状態の のこり（turnEnd.ts の かべ・おいかぜの あと） */
export function endSideV2(b: Battle, s: Side): void {
  const sd: SideState = b.sides[s];
  for (const k of Object.keys(SIDE_STATES) as SideStateKey[]) {
    const n = sd[k] ?? 0;
    if (n <= 0) continue;
    sd[k] = n - 1;
    if (n === 1) b.msg(`${b.sideName(s)}の ${SIDE_STATES[k]}の こうかが きれた。`);
  }
  endSideAct3(b, s);
}

/** すなあらしの ダメージを うけない 本編の 特性 */
export const SAND_IMMUNE_V2: readonly string[] = ['kumogawari', 'sunatsumuji'];
