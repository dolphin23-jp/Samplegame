/**
 * 技の演出の「レシピ」（データ）。src/battle/fx/player.ts が 時間の順に 再生する。
 *
 * - レシピは cast（技を出したとき。'use' のイベント）と impact（当たったとき。'hit' のイベントごと、連続技なら 毎回）の 2 つ。
 *   変化技は cast だけ。外れた・まもられたときは impact が来ないので、飛んでいく所までで終わる。
 * - 時間はすべて 60fps のフレーム。at は そのパートの はじめからの フレーム。
 * - 'end' の時点で 次の演出（メッセージ・HP）へ進む。そのあとの 消えていく部分は 裏で続く。
 * - 位置は「つかう側（user）」「うける側（foe）」の絵の見える四角（battleScene の monRect）を もとにする。
 *   x は「相手に向かう向き」が正（右から左へ攻めるときは自動で反転）。y は下が正。
 * - fam の '$elem' などは 技ごとの素材（moveFx.ts の FxParams）に置きかわる。タイプごとに見た目が かわる。
 * - min: 1 は 強い技（威力 100 以上）、min: 2 は 決め技（御三家の最後の技・伝説の技）だけで出す。
 */
import type { SfxName } from '../../audio/sfx';
import type { FxFamily } from './assets';

/** 技ごとに置きかわる素材（moveFx.ts の FxParams のキー） */
export type FamToken = '$elem' | '$proj' | '$rain' | '$stream' | '$ground' | '$aura' | '$status' | '$big' | '$hazard' | '$gesture';
export type FamRef = FxFamily | FamToken;

/** 位置の基準: つかう側・うける側・その中間・画面の中央 */
export type Who = 'user' | 'foe' | 'mid' | 'screen';
/** 絵のどこか: 中心・足元・頭の上・相手側のはし・素材に合わせる（下そろえの素材は足元、ほかは中心） */
export type Part = 'c' | 'feet' | 'top' | 'front' | 'auto';

export interface Pt {
  w: Who;
  p?: Part;
  /** 相手に向かう向きの ずれ（px） */
  x?: number;
  /** 下向きの ずれ（px） */
  y?: number;
  /** ばらつき（±px） */
  jx?: number;
  jy?: number;
}

export type Ease = 'lin' | 'in' | 'out' | 'inout';

/** 色: 技のタイプの色・色なし・フィールドの色・'#rrggbb' */
export type TintRef = 'type' | 'none' | 'terrain' | string;

/** モンスターの動き */
export type MonAct = 'lunge' | 'dash' | 'hop' | 'shake' | 'wobble' | 'recoil' | 'glow' | 'squash' | 'rise' | 'dig' | 'drop' | 'emerge' | 'spin';

interface OpBase {
  at: number;
  /** この強さ以上の技だけ（1: 強い技、2: 決め技） */
  min?: 1 | 2;
  /** この強さ以下の技だけ */
  max?: 0 | 1;
  /** 連続技の 1 発目だけ（first）・2 発目から（rest） */
  hit?: 'first' | 'rest';
}

/** 素材のコマ送りを 1 つ（n 個なら gap フレームずつ ずらして）出す */
export interface SpriteOp extends OpBase {
  op: 'sprite';
  fam: FamRef;
  from: Pt;
  /** あれば from から to へ travel フレームで動く */
  to?: Pt;
  travel?: number;
  ease?: Ease;
  /** 動くときの山なり（上向き px） */
  arc?: number;
  scale?: number;
  scaleTo?: number;
  /** たての倍率（地面の輪など） */
  sy?: number;
  /** 回転（ラジアン）。'path' は動く向きに あわせる */
  rot?: number | 'path';
  spin?: number;
  alpha?: number;
  fadeIn?: number;
  fadeOut?: number;
  fps?: number;
  /** 使うコマの範囲（life があれば この範囲をくり返す） */
  range?: [number, number];
  /** 出ている長さ（フレーム。省略はコマ送り 1 回分） */
  life?: number;
  tint?: TintRef;
  /** 絵の左右を さらに反転 */
  flip?: boolean;
  n?: number;
  gap?: number;
  /** モンスターの うしろに描く */
  back?: boolean;
}

/** ビーム（胴体の素材を 道すじに ならべる） */
export interface BeamOp extends OpBase {
  op: 'beam';
  from: Pt;
  to: Pt;
  grow: number;
  hold: number;
  tint?: TintRef;
  /** 太さ（たての倍率） */
  thick?: number;
}

/** 画面の ゆれ（amp px、dur フレームで おさまる） */
export interface ShakeOp extends OpBase { op: 'shake'; amp: number; dur: number; y?: boolean }
/** 画面全体の光（加算） */
export interface FlashOp extends OpBase { op: 'flash'; color: TintRef; a: number; dur: number }
/** 背景を暗く（dim）・色をのせる（wash）・寄る（zoom。a は 拡大の量、on の方へ）。in → hold → out */
export interface EnvOp extends OpBase { op: 'dim' | 'wash' | 'zoom'; a: number; in: number; hold: number; out: number; color?: TintRef; on?: Who }
export interface SfxOp extends OpBase { op: 'sfx'; name: SfxName; rate?: number; gain?: number }
export interface MonOp extends OpBase { op: 'mon'; who: 'user' | 'foe'; act: MonAct; dur: number; amp?: number }
/** ここで 当たりの手ごたえ（ゆれ・光・ヒットストップ・のけぞり）を出す（impact だけ。省略なら 0） */
export interface FeelOp extends OpBase { op: 'feel' }
/** ここで 次へ進む */
export interface EndOp extends OpBase { op: 'end' }

export type FxOp = SpriteOp | BeamOp | ShakeOp | FlashOp | EnvOp | SfxOp | MonOp | FeelOp | EndOp;

export interface Recipe {
  cast: FxOp[];
  impact?: FxOp[];
}

// ------------------------------------------------------------ 位置の部品
const U = (p: Part = 'c', x = 0, y = 0, jx = 0, jy = 0): Pt => ({ w: 'user', p, x, y, jx, jy });
const F = (p: Part = 'c', x = 0, y = 0, jx = 0, jy = 0): Pt => ({ w: 'foe', p, x, y, jx, jy });
const SCREEN: Pt = { w: 'screen' };

// ------------------------------------------------------------ よく使う組み合わせ
/** 体当たりの 当たり: 打撃の光（タイプの色）＋ タイプの素材 */
const HIT_BASIC: FxOp[] = [
  { op: 'sprite', at: 0, fam: 'punch', from: F('c', 0, 0, 6, 6), range: [1, 7] },
  { op: 'sprite', at: 2, fam: '$elem', from: F('auto', 0, 0, 4, 4), alpha: 0.9 },
  { op: 'mon', at: 0, hit: 'rest', who: 'user', act: 'lunge', dur: 16, amp: 0.5 },
  { op: 'feel', at: 4 },
  { op: 'end', at: 10 },
];

/** 近づいて当てる技の 出だし */
const LUNGE: FxOp[] = [
  { op: 'mon', at: 0, who: 'user', act: 'lunge', dur: 24 },
  { op: 'sfx', at: 2, name: 'whoosh', rate: 1.3, gain: 0.6 },
  { op: 'end', at: 9 },
];

/** 飛び道具の 当たり */
const HIT_ORB: FxOp[] = [
  { op: 'sprite', at: 0, fam: 'orb', from: F('c'), range: [4, 7] },
  { op: 'sprite', at: 0, fam: '$elem', from: F('auto', 0, 0, 4, 4) },
  { op: 'sprite', at: 4, min: 1, fam: '$big', from: F('c') },
  { op: 'feel', at: 3 },
  { op: 'end', at: 10 },
];

// ------------------------------------------------------------ レシピ
export const RECIPES = {
  // ---- 近づいて当てる
  /** 体当たり（ふつうの接触技） */
  tackle: { cast: LUNGE, impact: HIT_BASIC },
  /** パンチ */
  punch: {
    cast: LUNGE,
    impact: [
      { op: 'sprite', at: 0, fam: 'punch', from: F('c', 0, 0, 4, 4), range: [1, 7] },
      { op: 'sprite', at: 2, fam: '$elem', from: F('auto', 0, 0, 6, 6) },
      { op: 'sprite', at: 6, min: 1, fam: 'punch', from: F('c', -16, -14), range: [1, 7] },
      { op: 'mon', at: 0, hit: 'rest', who: 'user', act: 'lunge', dur: 16, amp: 0.5 },
      { op: 'feel', at: 4 },
      { op: 'end', at: 10 },
    ],
  },
  /** キック */
  kick: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'hop', dur: 16, amp: 0.6 },
      { op: 'mon', at: 4, who: 'user', act: 'lunge', dur: 22 },
      { op: 'sfx', at: 4, name: 'whoosh', rate: 1.4, gain: 0.6 },
      { op: 'end', at: 12 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'kick', from: F('c', 0, 0, 4, 4), range: [1, 7] },
      { op: 'sprite', at: 3, fam: '$elem', from: F('auto') },
      { op: 'mon', at: 0, hit: 'rest', who: 'user', act: 'hop', dur: 12, amp: 0.4 },
      { op: 'feel', at: 5 },
      { op: 'end', at: 10 },
    ],
  },
  /** かみつく */
  bite: {
    cast: LUNGE,
    impact: [
      { op: 'sprite', at: 0, fam: 'bite', from: F('c'), range: [1, 7] },
      { op: 'sprite', at: 6, fam: '$elem', from: F('auto'), alpha: 0.85 },
      { op: 'sfx', at: 6, name: 'crack', rate: 1.2, gain: 0.6 },
      { op: 'feel', at: 7 },
      { op: 'end', at: 12 },
    ],
  },
  /** きりさく */
  slash: {
    cast: LUNGE,
    impact: [
      { op: 'sprite', at: 0, fam: 'slash', from: F('c', 0, 0, 4, 4), range: [1, 7] },
      { op: 'sprite', at: 5, min: 1, fam: 'slash', from: F('c', 6, -6), range: [1, 7], flip: true },
      { op: 'sprite', at: 4, fam: '$elem', from: F('auto'), alpha: 0.8 },
      { op: 'feel', at: 4 },
      { op: 'end', at: 10 },
    ],
  },
  /** つめで ひっかく */
  claw: {
    cast: LUNGE,
    impact: [
      { op: 'sprite', at: 0, fam: 'claw', from: F('c', 0, 0, 4, 4), range: [1, 7] },
      { op: 'sprite', at: 4, fam: '$elem', from: F('auto'), alpha: 0.8 },
      { op: 'feel', at: 4 },
      { op: 'end', at: 10 },
    ],
  },
  /** つの・くちばし・ドリルで つらぬく */
  drill: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'lunge', dur: 26, amp: 1.3 },
      { op: 'sprite', at: 2, fam: 'drill', from: F('c', -60), to: F('c', -10), travel: 8, ease: 'out', range: [0, 2], life: 8 },
      { op: 'sfx', at: 2, name: 'whoosh', rate: 1.6, gain: 0.6 },
      { op: 'end', at: 9 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'drill', from: F('c', -8), range: [3, 7] },
      { op: 'sprite', at: 2, fam: '$elem', from: F('auto'), alpha: 0.9 },
      { op: 'feel', at: 2 },
      { op: 'end', at: 10 },
    ],
  },
  /** ちからいっぱいの 突進（反動技・威力の大きい接触技） */
  rush: {
    cast: [
      { op: 'sprite', at: 0, fam: '$aura', from: U('auto'), alpha: 0.9, back: true },
      { op: 'mon', at: 0, who: 'user', act: 'dash', dur: 44 },
      { op: 'sfx', at: 12, name: 'whoosh', gain: 0.8 },
      { op: 'dim', at: 0, min: 1, a: 0.3, in: 8, hold: 24, out: 14 },
      { op: 'end', at: 20 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'punch', from: F('c'), range: [1, 7] },
      { op: 'sprite', at: 0, min: 1, fam: '$big', from: F('c') },
      { op: 'sprite', at: 3, fam: '$elem', from: F('auto', 0, 0, 8, 8) },
      { op: 'feel', at: 3 },
      { op: 'end', at: 12 },
    ],
  },

  // ---- 飛ばす
  /** たまを うつ（2〜5 発の 連続技は 2 発目から 小さく 飛ばしなおす） */
  orb: {
    cast: [
      { op: 'sprite', at: 0, fam: '$proj', from: U('front'), range: [0, 4], life: 14, scale: 0.5, scaleTo: 1 },
      { op: 'sfx', at: 0, name: 'charge', rate: 1.6, gain: 0.5 },
      { op: 'sprite', at: 12, fam: '$proj', from: U('front'), to: F('c'), travel: 16, arc: 18, ease: 'in', range: [3, 5], life: 16 },
      { op: 'sfx', at: 12, name: 'whoosh', gain: 0.7 },
      { op: 'end', at: 28 },
    ],
    impact: [
      { op: 'sprite', at: 0, hit: 'rest', fam: '$proj', from: U('front'), to: F('c'), travel: 10, ease: 'in', range: [3, 5], life: 10 },
      ...HIT_ORB.map((o) => ({ ...o, at: o.at + 10, hit: 'rest' as const })),
      ...HIT_ORB.map((o) => ({ ...o, hit: 'first' as const })),
    ],
  },
  /** 小さな つぶを いくつも 飛ばす（はり・たね・つらら） */
  volley: {
    cast: [
      { op: 'sprite', at: 0, fam: '$proj', from: U('front', 0, 0, 0, 10), to: F('c', 0, 0, 12, 12), travel: 12, n: 3, gap: 3, rot: 'path', range: [0, 2], life: 12 },
      { op: 'sfx', at: 0, name: 'whoosh', rate: 1.6, gain: 0.6 },
      { op: 'end', at: 14 },
    ],
    impact: [
      { op: 'sprite', at: 0, hit: 'rest', fam: '$proj', from: U('front', 0, 0, 0, 10), to: F('c', 0, 0, 10, 10), travel: 10, n: 2, gap: 2, rot: 'path', range: [0, 2], life: 10 },
      { op: 'sprite', at: 0, hit: 'first', fam: '$elem', from: F('auto', 0, 0, 14, 14) },
      { op: 'sprite', at: 10, hit: 'rest', fam: '$elem', from: F('auto', 0, 0, 14, 14) },
      { op: 'feel', at: 1, hit: 'first' },
      { op: 'feel', at: 11, hit: 'rest' },
      { op: 'end', at: 6, hit: 'first' },
      { op: 'end', at: 16, hit: 'rest' },
    ],
  },
  /** 光線（たまを ためて → 胴体を のばす → 当たりで はじける） */
  beam: {
    cast: [
      { op: 'sprite', at: 0, fam: 'orb', from: U('front'), range: [0, 5], life: 16 },
      { op: 'sfx', at: 0, name: 'charge', gain: 0.6 },
      { op: 'dim', at: 0, min: 1, a: 0.4, in: 10, hold: 34, out: 14 },
      { op: 'beam', at: 14, from: U('front', 12), to: F('c'), grow: 7, hold: 26 },
      { op: 'beam', at: 14, min: 2, from: U('front', 12), to: F('c'), grow: 7, hold: 26, thick: 1.5, tint: '#ffffff' },
      { op: 'sprite', at: 14, fam: 'orb', from: U('front', 12), range: [3, 6], life: 30, fadeOut: 6 },
      { op: 'sfx', at: 14, name: 'beam' },
      { op: 'end', at: 21 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'punch', from: F('c'), range: [1, 7] },
      { op: 'sprite', at: 0, min: 1, fam: '$big', from: F('c') },
      { op: 'sprite', at: 2, fam: '$elem', from: F('auto', 0, 0, 10, 10) },
      { op: 'feel', at: 2 },
      { op: 'end', at: 14 },
    ],
  },
  /** いきを ふきかける（ほのお・みず・ガス・りゅうの いき） */
  breath: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'squash', dur: 12, amp: 0.6 },
      { op: 'sprite', at: 4, fam: '$stream', from: U('front', 0, 0, 0, 6), to: F('c', 0, 0, 16, 16), travel: 18, n: 8, gap: 2, range: [1, 4], life: 18, fadeOut: 3 },
      { op: 'sfx', at: 4, name: 'whoosh', gain: 0.8 },
      { op: 'sfx', at: 12, name: 'whoosh', rate: 0.8, gain: 0.6 },
      { op: 'wash', at: 0, min: 1, a: 0.16, in: 8, hold: 24, out: 12 },
      { op: 'end', at: 22 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: '$elem', from: F('auto', 0, 0, 6, 6) },
      { op: 'sprite', at: 6, min: 1, fam: '$big', from: F('c') },
      { op: 'feel', at: 3 },
      { op: 'end', at: 12 },
    ],
  },
  /** 空から ふらせる（いわ・つらら・ほし） */
  rain: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'hop', dur: 14, amp: 0.4 },
      { op: 'sprite', at: 6, fam: '$rain', from: F('top', 0, -170, 60, 20), to: F('c', 0, 0, 40, 26), travel: 16, n: 5, gap: 4, ease: 'in', rot: 'path', range: [0, 2], life: 16, fadeOut: 2 },
      { op: 'sfx', at: 6, name: 'whoosh', rate: 0.8 },
      { op: 'end', at: 24 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: '$elem', from: F('auto', 0, 0, 10, 6) },
      { op: 'sprite', at: 2, fam: 'dust', from: F('feet', 0, 0, 30, 0), alpha: 0.8 },
      { op: 'sprite', at: 4, min: 1, fam: '$big', from: F('c') },
      { op: 'feel', at: 2 },
      { op: 'end', at: 12 },
    ],
  },
  /** いわが くずれおちる（素材の中で 落ちて くだける。足元に いくつも） */
  rockfall: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'hop', dur: 14, amp: 0.4 },
      { op: 'sprite', at: 4, fam: '$rain', from: F('feet', 0, 6, 56, 4), n: 4, gap: 5 },
      { op: 'sprite', at: 8, min: 1, fam: '$rain', from: F('feet', 0, 10, 70, 4), n: 3, gap: 6 },
      { op: 'sfx', at: 10, name: 'crack', rate: 0.8 },
      { op: 'shake', at: 14, amp: 3, dur: 24, y: true },
      { op: 'end', at: 18 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'dust', from: F('feet', 0, 0, 30, 0) },
      { op: 'sprite', at: 0, fam: 'punch', from: F('c'), range: [2, 7], tint: '#f0e0b0', alpha: 0.8 },
      { op: 'sprite', at: 4, min: 1, fam: '$big', from: F('c') },
      { op: 'feel', at: 2 },
      { op: 'end', at: 12 },
    ],
  },
  /** 星のように ふる りゅうの たま（決め技むけ） */
  meteor: {
    cast: [
      { op: 'dim', at: 0, a: 0.5, in: 10, hold: 50, out: 20 },
      { op: 'sprite', at: 0, fam: 'dragon', from: U('feet'), back: true },
      { op: 'sfx', at: 0, name: 'roar' },
      { op: 'sprite', at: 16, fam: 'orb', from: U('c'), to: U('top', 0, -260), travel: 16, ease: 'in', range: [3, 5], life: 16 },
      { op: 'sprite', at: 30, fam: 'orb', from: F('top', -70, -150, 60, 0), to: F('c', 0, 0, 40, 24), travel: 18, n: 6, gap: 4, range: [3, 5], life: 18, scale: 1.3 },
      { op: 'sprite', at: 33, fam: 'sparkle', from: F('top', -70, -150, 60, 0), to: F('c', 0, 0, 40, 24), travel: 18, n: 6, gap: 4, life: 18, scale: 0.8, alpha: 0.8 },
      { op: 'sprite', at: 48, fam: 'explosion', from: F('c', -30, 10), alpha: 0.9 },
      { op: 'sprite', at: 54, fam: 'explosion', from: F('c', 26, -12), alpha: 0.9 },
      { op: 'shake', at: 46, amp: 4, dur: 30 },
      { op: 'sfx', at: 46, name: 'boom', rate: 1.2 },
      { op: 'end', at: 48 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'explosion', from: F('c') },
      { op: 'feel', at: 2 },
      { op: 'end', at: 14 },
    ],
  },
  /** 足元から ふきあげる（ほのおの柱・水柱・こおりの柱） */
  eruption: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'squash', dur: 14, amp: 0.8 },
      { op: 'shake', at: 6, amp: 2, dur: 30, y: true },
      { op: 'sfx', at: 6, name: 'roar', rate: 0.7, gain: 0.7 },
      { op: 'dim', at: 0, min: 1, a: 0.35, in: 8, hold: 30, out: 16 },
      { op: 'sprite', at: 10, fam: '$ground', from: F('feet', 0, 6) },
      { op: 'sprite', at: 16, min: 1, fam: '$ground', from: F('feet', -48, 10), alpha: 0.85 },
      { op: 'sprite', at: 20, min: 1, fam: '$ground', from: F('feet', 46, 8), alpha: 0.85 },
      { op: 'end', at: 30 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: '$elem', from: F('c', 0, 0, 8, 8) },
      { op: 'feel', at: 0 },
      { op: 'end', at: 8 },
    ],
  },
  /** じしん（地面が われて 画面が ゆれる） */
  quake: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'hop', dur: 16, amp: 0.8 },
      { op: 'sfx', at: 12, name: 'thud' },
      { op: 'sfx', at: 14, name: 'roar', rate: 0.6 },
      { op: 'shake', at: 12, amp: 5, dur: 54, y: true },
      { op: 'sprite', at: 12, fam: 'dust', from: U('feet') },
      { op: 'sprite', at: 14, fam: 'quake', from: F('feet', 0, 8) },
      { op: 'sprite', at: 22, fam: 'dust', from: F('feet', 50, 4), alpha: 0.85 },
      { op: 'sprite', at: 26, fam: 'dust', from: F('feet', -54, 6), alpha: 0.85 },
      { op: 'dim', at: 0, min: 1, a: 0.3, in: 10, hold: 30, out: 20 },
      { op: 'end', at: 36 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'rocks', from: F('feet', 0, 0, 20, 0) },
      { op: 'feel', at: 0 },
      { op: 'end', at: 8 },
    ],
  },
  /** もぐって 足元から 出てくる（2 ターン目） */
  dig: {
    cast: [
      { op: 'shake', at: 0, amp: 2, dur: 20, y: true },
      { op: 'sprite', at: 0, fam: 'dust', from: F('feet') },
      { op: 'sprite', at: 6, fam: 'quake', from: F('feet', 0, 8) },
      { op: 'sfx', at: 6, name: 'thud' },
      { op: 'end', at: 22 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'rocks', from: F('feet') },
      { op: 'sprite', at: 0, fam: 'punch', from: F('c'), range: [1, 7] },
      { op: 'feel', at: 2 },
      { op: 'end', at: 10 },
    ],
  },
  /** 空から 急降下（2 ターン目） */
  dive: {
    cast: [
      { op: 'sprite', at: 0, fam: 'wind', from: F('feet'), tint: 'type', alpha: 0.7 },
      { op: 'sfx', at: 0, name: 'whoosh', rate: 0.7 },
      { op: 'end', at: 14 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'punch', from: F('c'), range: [1, 7] },
      { op: 'sprite', at: 2, fam: '$elem', from: F('auto') },
      { op: 'feel', at: 2 },
      { op: 'end', at: 12 },
    ],
  },
  /** 大きな なみ */
  wave: {
    cast: [
      { op: 'wash', at: 0, a: 0.16, in: 10, hold: 30, out: 16 },
      { op: 'sprite', at: 0, fam: 'wave', from: U('feet', 30, 10), to: F('feet', -20, 10), travel: 36, ease: 'inout' },
      { op: 'sprite', at: 8, min: 1, fam: 'wave', from: U('feet', -10, 14), to: F('feet', 30, 14), travel: 36, ease: 'inout', alpha: 0.85 },
      { op: 'sfx', at: 0, name: 'splash', rate: 0.7 },
      { op: 'sfx', at: 20, name: 'splash', rate: 0.6 },
      { op: 'shake', at: 20, min: 1, amp: 3, dur: 26 },
      { op: 'end', at: 32 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'splash', from: F('feet') },
      { op: 'sprite', at: 4, fam: 'bubbles', from: F('c') },
      { op: 'feel', at: 2 },
      { op: 'end', at: 10 },
    ],
  },
  /** かみなり（空から 落ちる） */
  lightning: {
    cast: [
      { op: 'dim', at: 0, a: 0.45, in: 6, hold: 18, out: 12 },
      { op: 'sprite', at: 0, fam: 'sparks', from: U('c') },
      { op: 'sfx', at: 0, name: 'charge', rate: 1.4, gain: 0.5 },
      { op: 'sprite', at: 10, fam: 'lightning', from: F('feet', 0, 4) },
      { op: 'sprite', at: 16, min: 1, fam: 'lightning', from: F('feet', 34, 4), alpha: 0.8 },
      { op: 'flash', at: 12, color: '#fff4b0', a: 0.45, dur: 8 },
      { op: 'sfx', at: 10, name: 'zap' },
      { op: 'end', at: 16 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'sparks', from: F('c') },
      { op: 'feel', at: 0 },
      { op: 'end', at: 10 },
    ],
  },
  /** でんげきを とばす */
  zap: {
    cast: [
      { op: 'sprite', at: 0, fam: 'sparks', from: U('c') },
      { op: 'sprite', at: 6, fam: 'sparks', from: U('front'), to: F('c', 0, 0, 8, 8), travel: 12, n: 3, gap: 3, range: [1, 4], life: 12 },
      { op: 'sfx', at: 6, name: 'zap' },
      { op: 'end', at: 20 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'sparks', from: F('c') },
      { op: 'flash', at: 0, color: '#fff4b0', a: 0.2, dur: 6 },
      { op: 'feel', at: 0 },
      { op: 'end', at: 10 },
    ],
  },
  /** 風（画面を よこぎる つむじかぜ） */
  gust: {
    cast: [
      { op: 'wash', at: 0, a: 0.12, in: 8, hold: 24, out: 14 },
      { op: 'sprite', at: 0, fam: 'wind', from: U('feet', 20), to: F('feet', -10), travel: 28, n: 2, gap: 8, ease: 'out', alpha: 0.9 },
      { op: 'sprite', at: 10, min: 1, fam: 'wind', from: U('feet', -20, 10), to: F('feet', 50, 10), travel: 28, ease: 'out', alpha: 0.75 },
      { op: 'sfx', at: 0, name: 'whoosh', rate: 0.8 },
      { op: 'sfx', at: 10, name: 'whoosh', rate: 0.6 },
      { op: 'shake', at: 16, min: 1, amp: 2, dur: 24 },
      { op: 'end', at: 28 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: '$elem', from: F('auto', 0, 0, 8, 8) },
      { op: 'feel', at: 2 },
      { op: 'end', at: 10 },
    ],
  },
  /** ふぶき */
  blizzard: {
    cast: [
      { op: 'wash', at: 0, a: 0.25, in: 8, hold: 32, out: 18, color: '#c8f0ff' },
      { op: 'sprite', at: 0, fam: 'blizzard', from: U('c', -40), to: F('c', 60), travel: 34, n: 3, gap: 6 },
      { op: 'sprite', at: 8, min: 1, fam: 'blizzard', from: U('c', -80, -40), to: F('c', 20, 40), travel: 34, n: 2, gap: 8, alpha: 0.8 },
      { op: 'shake', at: 6, amp: 2, dur: 40 },
      { op: 'sfx', at: 0, name: 'whoosh', rate: 0.6 },
      { op: 'sfx', at: 14, name: 'whoosh', rate: 0.5 },
      { op: 'end', at: 32 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'ice_shards', from: F('feet') },
      { op: 'feel', at: 3 },
      { op: 'end', at: 10 },
    ],
  },
  /** 音・こえ */
  sound: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 20, amp: 0.6 },
      { op: 'sprite', at: 2, fam: 'sound', from: U('front'), to: F('c', -20), travel: 20, n: 3, gap: 6, fadeOut: 4 },
      { op: 'sfx', at: 2, name: 'roar', rate: 1.4, gain: 0.7 },
      { op: 'shake', at: 6, amp: 2, dur: 26 },
      { op: 'end', at: 22 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'sound', from: F('c') },
      { op: 'sprite', at: 0, fam: 'punch', from: F('c'), range: [2, 7], alpha: 0.7 },
      { op: 'mon', at: 0, who: 'foe', act: 'shake', dur: 18 },
      { op: 'feel', at: 2 },
      { op: 'end', at: 12 },
    ],
  },
  /** ねんりき（エスパーの わ） */
  psywave: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'glow', dur: 24, amp: 0.6 },
      { op: 'sprite', at: 0, fam: 'psychic', from: U('c') },
      { op: 'wash', at: 0, a: 0.16, in: 8, hold: 26, out: 12 },
      { op: 'sfx', at: 0, name: 'charge', rate: 0.8, gain: 0.5 },
      { op: 'sprite', at: 12, fam: 'psychic', from: F('c') },
      { op: 'sprite', at: 18, fam: 'psychic', from: F('c'), alpha: 0.8 },
      { op: 'mon', at: 12, who: 'foe', act: 'wobble', dur: 26 },
      { op: 'end', at: 22 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'psychic', from: F('c'), range: [3, 7] },
      { op: 'sprite', at: 0, min: 1, fam: '$big', from: F('c') },
      { op: 'feel', at: 0 },
      { op: 'end', at: 10 },
    ],
  },
  /** ゴーストの たま（ゆらゆら 近づく） */
  shadow: {
    cast: [
      { op: 'dim', at: 0, a: 0.35, in: 8, hold: 24, out: 12 },
      { op: 'sprite', at: 0, fam: 'ghost', from: U('c'), to: F('c'), travel: 22, ease: 'inout', arc: -20, range: [1, 5], life: 22 },
      { op: 'sfx', at: 0, name: 'charge', rate: 0.6, gain: 0.5 },
      { op: 'end', at: 22 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'ghost', from: F('c') },
      { op: 'sprite', at: 2, min: 1, fam: 'dark', from: F('feet') },
      { op: 'feel', at: 2 },
      { op: 'end', at: 12 },
    ],
  },
  /** あくの かげ（足元から つめが のびる） */
  darkness: {
    cast: [
      { op: 'dim', at: 0, a: 0.4, in: 8, hold: 24, out: 12 },
      { op: 'sprite', at: 0, fam: 'smoke', from: U('c'), tint: '#806898', alpha: 0.8 },
      { op: 'sprite', at: 8, fam: 'dark', from: F('feet', 0, 4) },
      { op: 'sfx', at: 8, name: 'whoosh', rate: 0.6 },
      { op: 'end', at: 22 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'slash', from: F('c'), range: [1, 7], tint: '#c8a8f0' },
      { op: 'feel', at: 2 },
      { op: 'end', at: 10 },
    ],
  },
  /** りゅうの ちから（うしろに りゅうの オーラ → たま） */
  dragon: {
    cast: [
      { op: 'dim', at: 0, a: 0.4, in: 8, hold: 32, out: 14 },
      { op: 'sprite', at: 0, fam: 'dragon', from: U('feet'), back: true },
      { op: 'sfx', at: 4, name: 'roar' },
      { op: 'sprite', at: 18, fam: 'orb', from: U('front'), to: F('c'), travel: 16, ease: 'in', range: [3, 5], life: 16 },
      { op: 'end', at: 34 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'orb', from: F('c'), range: [4, 7] },
      { op: 'sprite', at: 0, min: 1, fam: 'explosion', from: F('c') },
      { op: 'feel', at: 2 },
      { op: 'end', at: 12 },
    ],
  },
  /** はっぱの あらし */
  leafstorm: {
    cast: [
      { op: 'wash', at: 0, a: 0.12, in: 8, hold: 26, out: 12 },
      { op: 'sprite', at: 0, fam: 'leaves', from: U('c', 0, 0, 20, 20), to: F('c', 0, 0, 30, 30), travel: 24, n: 6, gap: 3, arc: 24, range: [2, 6], life: 24 },
      { op: 'sprite', at: 6, min: 1, fam: 'leaves', from: U('c', 0, -30, 30, 20), to: F('c', 0, -20, 40, 30), travel: 24, n: 5, gap: 3, arc: -20, range: [2, 6], life: 24 },
      { op: 'sfx', at: 0, name: 'whoosh', rate: 0.9 },
      { op: 'sfx', at: 12, name: 'whoosh', rate: 0.7 },
      { op: 'end', at: 26 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'leaves', from: F('c') },
      { op: 'sprite', at: 0, fam: 'punch', from: F('c'), range: [2, 7], tint: '#a8f090', alpha: 0.8 },
      { op: 'feel', at: 2 },
      { op: 'end', at: 12 },
    ],
  },
  /** きらきら（フェアリー・ひかり） */
  sparkle: {
    cast: [
      { op: 'sprite', at: 0, fam: 'sparkle', from: U('c') },
      { op: 'sprite', at: 4, fam: 'sparkle', from: U('front', 0, 0, 10, 20), to: F('c', 0, 0, 24, 24), travel: 18, n: 4, gap: 3, range: [2, 5], life: 18 },
      { op: 'sfx', at: 0, name: 'sparkle' },
      { op: 'wash', at: 0, min: 1, a: 0.14, in: 8, hold: 24, out: 12 },
      { op: 'end', at: 24 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'fairy', from: F('c') },
      { op: 'sprite', at: 0, fam: 'sparkle', from: F('c'), range: [2, 7] },
      { op: 'sprite', at: 2, min: 1, fam: '$big', from: F('c') },
      { op: 'feel', at: 2 },
      { op: 'end', at: 12 },
    ],
  },
  /** じばく（自分が はじける） */
  explosion: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'glow', dur: 32, amp: 1.2 },
      { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 30 },
      { op: 'dim', at: 0, a: 0.55, in: 20, hold: 26, out: 20 },
      { op: 'sfx', at: 0, name: 'charge', rate: 0.7 },
      { op: 'sprite', at: 30, fam: 'explosion', from: U('c') },
      { op: 'sprite', at: 34, fam: 'explosion', from: F('c') },
      { op: 'sprite', at: 40, fam: 'explosion', from: { w: 'mid' } },
      { op: 'flash', at: 32, color: '#ffffff', a: 0.85, dur: 16 },
      { op: 'shake', at: 30, amp: 8, dur: 40 },
      { op: 'sfx', at: 30, name: 'boom' },
      { op: 'end', at: 42 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: 'smoke', from: F('c'), tint: '#a09080' },
      { op: 'feel', at: 0 },
      { op: 'end', at: 8 },
    ],
  },
  /** すいとる（当たったあと、光の つぶが じぶんに もどる） */
  drain: {
    cast: [
      { op: 'sprite', at: 0, fam: 'drain', from: F('c') },
      { op: 'sfx', at: 0, name: 'charge', rate: 1.2, gain: 0.5 },
      { op: 'end', at: 14 },
    ],
    impact: [
      { op: 'sprite', at: 0, fam: '$elem', from: F('auto') },
      { op: 'sprite', at: 4, fam: 'orb', from: F('c', 0, 0, 20, 20), to: U('c', 0, 0, 16, 16), travel: 26, n: 5, gap: 3, arc: 30, range: [3, 5], life: 26, scale: 0.5, tint: '#a8ffa0' },
      { op: 'sprite', at: 22, fam: 'drain', from: U('c'), tint: '#a8ffa0' },
      { op: 'sprite', at: 36, fam: 'heal', from: U('feet'), alpha: 0.9 },
      { op: 'sfx', at: 24, name: 'heal', gain: 0.6 },
      { op: 'feel', at: 0 },
      { op: 'end', at: 8 },
    ],
  },

  // ---- 変化技
  /** じぶんの 能力を あげる（オーラ） */
  buff: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'glow', dur: 26, amp: 0.7 },
      { op: 'mon', at: 0, who: 'user', act: 'hop', dur: 14, amp: 0.4 },
      { op: 'sprite', at: 0, fam: '$aura', from: U('auto'), back: true },
      { op: 'sprite', at: 6, fam: 'sparkle', from: U('c', 0, 0, 30, 30), n: 3, gap: 5 },
      { op: 'sfx', at: 0, name: 'shine' },
      { op: 'end', at: 24 },
    ],
  },
  /** あいての 能力を さげる（しぐさ → あいてが ひるむ） */
  debuff: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'hop', dur: 14, amp: 0.4 },
      { op: 'sprite', at: 4, fam: '$gesture', from: F('auto') },
      { op: 'mon', at: 8, who: 'foe', act: 'shake', dur: 20, amp: 0.6 },
      { op: 'sfx', at: 4, name: 'status', rate: 1.2, gain: 0.6 },
      { op: 'end', at: 22 },
    ],
  },
  /** 音で 能力を さげる・ねむらせる */
  soundStatus: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'squash', dur: 16, amp: 0.5 },
      { op: 'sprite', at: 2, fam: 'sound', from: U('front'), to: F('c', -10), travel: 22, n: 3, gap: 6, fadeOut: 4 },
      { op: 'sprite', at: 22, fam: '$gesture', from: F('auto') },
      { op: 'mon', at: 22, who: 'foe', act: 'wobble', dur: 20, amp: 0.6 },
      { op: 'sfx', at: 2, name: 'chime', gain: 0.6 },
      { op: 'end', at: 30 },
    ],
  },
  /** あいてを 状態異常に（どく・まひ・やけど・こんらん） */
  inflict: {
    cast: [
      { op: 'sprite', at: 0, fam: '$proj', from: U('front'), to: F('c'), travel: 16, arc: 20, range: [2, 5], life: 16, scale: 0.6 },
      { op: 'sprite', at: 16, fam: '$status', from: F('auto') },
      { op: 'sfx', at: 0, name: 'whoosh', rate: 1.4, gain: 0.5 },
      { op: 'end', at: 32 },
    ],
  },
  /** こなを ふりかける */
  powder: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 14, amp: 0.5 },
      { op: 'sprite', at: 2, fam: 'smoke', from: F('top', 0, -60, 30, 0), to: F('c', 0, 0, 20, 10), travel: 22, n: 4, gap: 4, alpha: 0.85 },
      { op: 'sprite', at: 10, fam: 'sparkle', from: F('c', 0, 0, 30, 30), n: 3, gap: 5 },
      { op: 'sfx', at: 2, name: 'sparkle', rate: 0.8 },
      { op: 'end', at: 30 },
    ],
  },
  /** たねを うえつける */
  seed: {
    cast: [
      { op: 'sprite', at: 0, fam: 'orb', from: U('front'), to: F('feet', 0, -20, 30, 0), travel: 18, arc: 40, n: 2, gap: 4, range: [2, 4], life: 18, scale: 0.5, tint: '#90e070' },
      { op: 'sprite', at: 20, fam: 'vine', from: F('c', 0, 10) },
      { op: 'sfx', at: 18, name: 'whoosh', rate: 1.5, gain: 0.5 },
      { op: 'end', at: 36 },
    ],
  },
  /** HP を かいふく */
  heal: {
    cast: [
      { op: 'sprite', at: 0, fam: 'heal', from: U('feet') },
      { op: 'sprite', at: 8, fam: 'sparkle', from: U('c', 0, 0, 30, 34), n: 3, gap: 6, tint: '#b0ffc0' },
      { op: 'mon', at: 0, who: 'user', act: 'glow', dur: 34, amp: 0.5 },
      { op: 'sfx', at: 0, name: 'heal' },
      { op: 'end', at: 32 },
    ],
  },
  /** まもる（六角の かべ） */
  protect: {
    cast: [
      { op: 'sprite', at: 0, fam: 'barrier', from: U('c'), tint: '#a8e8ff' },
      { op: 'sfx', at: 0, name: 'shine', rate: 1.2 },
      { op: 'end', at: 26 },
    ],
  },
  /** もちこたえる（赤く 光って ふんばる） */
  endure: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'squash', dur: 20, amp: 0.8 },
      { op: 'sprite', at: 0, fam: 'stat_up', from: U('feet') },
      { op: 'sprite', at: 4, fam: 'orb', from: U('c'), tint: '#ff7060', alpha: 0.8 },
      { op: 'sfx', at: 0, name: 'charge', rate: 0.8 },
      { op: 'end', at: 26 },
    ],
  },
  /** かべ（リフレクター・ひかりのかべ） */
  screen: {
    cast: [
      { op: 'sprite', at: 0, fam: 'barrier', from: U('c', 30), alpha: 0.8 },
      { op: 'sprite', at: 0, fam: 'sparkle', from: U('c', 30, 0, 40, 40), n: 3, gap: 6 },
      { op: 'sfx', at: 0, name: 'chime' },
      { op: 'end', at: 28 },
    ],
  },
  /** 天気を かえる（たまが 空へ のぼる） */
  weather: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'hop', dur: 16, amp: 0.6 },
      { op: 'sprite', at: 4, fam: 'orb', from: U('top'), to: U('top', 30, -240), travel: 22, ease: 'in', range: [2, 5], life: 22 },
      { op: 'wash', at: 10, a: 0.2, in: 10, hold: 10, out: 24 },
      { op: 'sfx', at: 4, name: 'shine' },
      { op: 'end', at: 28 },
    ],
  },
  /** フィールドを はる（地面に わが ひろがる） */
  terrain: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'hop', dur: 16, amp: 0.6 },
      { op: 'sfx', at: 10, name: 'thud', gain: 0.7 },
      { op: 'sprite', at: 10, fam: 'psychic', from: U('feet', 0, -4), sy: 0.4, n: 3, gap: 7, tint: 'terrain' },
      { op: 'sprite', at: 16, fam: 'psychic', from: F('feet', 0, -4), sy: 0.4, n: 2, gap: 7, tint: 'terrain' },
      { op: 'wash', at: 10, a: 0.16, in: 8, hold: 12, out: 20, color: 'terrain' },
      { op: 'sfx', at: 12, name: 'chime', rate: 0.8, gain: 0.6 },
      { op: 'end', at: 30 },
    ],
  },
  /** しかけを まく（いわ・まきびし・どくのとげ） */
  hazard: {
    cast: [
      { op: 'sprite', at: 0, fam: '$hazard', from: U('front'), to: F('feet', 0, -10, 60, 6), travel: 20, arc: 60, n: 3, gap: 4, range: [0, 2], life: 20 },
      { op: 'sfx', at: 0, name: 'whoosh', rate: 1.2, gain: 0.6 },
      { op: 'sfx', at: 22, name: 'crack', gain: 0.5 },
      { op: 'sprite', at: 20, fam: 'dust', from: F('feet', 0, 0, 50, 0), n: 2, gap: 4, alpha: 0.7 },
      { op: 'end', at: 30 },
    ],
  },
  /** うけて かえす（かべで うけとめて → なぐり返す） */
  counter: {
    cast: [
      { op: 'sprite', at: 0, fam: 'barrier', from: U('c'), alpha: 0.6 },
      { op: 'mon', at: 10, who: 'user', act: 'lunge', dur: 24, amp: 1.2 },
      { op: 'sfx', at: 10, name: 'whoosh', rate: 1.3, gain: 0.6 },
      { op: 'end', at: 18 },
    ],
    impact: HIT_BASIC,
  },
  /** きり・けむりで 場を ととのえる（くろいきり・きりばらい） */
  haze: {
    cast: [
      { op: 'sprite', at: 0, fam: 'smoke', from: U('c', 0, 0, 30, 20), to: F('c', 0, 0, 40, 20), travel: 30, n: 5, gap: 4, alpha: 0.8 },
      { op: 'wash', at: 0, a: 0.18, in: 10, hold: 20, out: 16 },
      { op: 'sfx', at: 0, name: 'whoosh', rate: 0.5 },
      { op: 'end', at: 34 },
    ],
  },
  /** 入れかえる（たまが 行き来する） */
  swap: {
    cast: [
      { op: 'sprite', at: 0, fam: 'orb', from: U('c'), to: F('c'), travel: 18, arc: 30, range: [2, 5], life: 18 },
      { op: 'sprite', at: 0, fam: 'orb', from: F('c'), to: U('c'), travel: 18, arc: -30, range: [2, 5], life: 18 },
      { op: 'sfx', at: 0, name: 'whoosh', rate: 1.2 },
      { op: 'end', at: 22 },
    ],
  },
  /** 場ぜんたいに かかる 技（トリックルーム・おいかぜ） */
  field: {
    cast: [
      { op: 'dim', at: 0, a: 0.3, in: 8, hold: 20, out: 14 },
      { op: 'sprite', at: 0, fam: '$gesture', from: SCREEN, n: 3, gap: 8 },
      { op: 'wash', at: 0, a: 0.18, in: 8, hold: 20, out: 14 },
      { op: 'sfx', at: 0, name: 'charge', rate: 0.7 },
      { op: 'end', at: 30 },
    ],
  },
  /** そのほか（じぶんが 光るだけ） */
  glow: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'glow', dur: 24, amp: 0.6 },
      { op: 'sprite', at: 0, fam: 'sparkle', from: U('c') },
      { op: 'sfx', at: 0, name: 'sparkle', rate: 0.9 },
      { op: 'end', at: 22 },
    ],
  },

  // ---- 2 ターン技の 1 ターン目（moveFx ではなく battleFx が えらぶ）
  /** ひかりを ためる */
  chargeGlow: {
    cast: [
      { op: 'mon', at: 0, who: 'user', act: 'glow', dur: 40, amp: 0.8 },
      { op: 'sprite', at: 0, fam: 'orb', from: U('c'), range: [0, 5], life: 36, fadeOut: 8 },
      { op: 'sprite', at: 6, fam: 'sparkle', from: U('c', 0, 0, 36, 36), n: 4, gap: 6 },
      { op: 'sfx', at: 0, name: 'charge' },
      { op: 'end', at: 36 },
    ],
  },
  /** 空へ とびあがる */
  chargeFly: {
    cast: [
      { op: 'sprite', at: 0, fam: 'wind', from: U('feet'), tint: 'type', alpha: 0.8 },
      { op: 'mon', at: 4, who: 'user', act: 'rise', dur: 20 },
      { op: 'sfx', at: 4, name: 'whoosh', rate: 0.8 },
      { op: 'end', at: 26 },
    ],
  },
  /** 地面に もぐる */
  chargeDig: {
    cast: [
      { op: 'sprite', at: 0, fam: 'dust', from: U('feet') },
      { op: 'mon', at: 2, who: 'user', act: 'dig', dur: 22 },
      { op: 'shake', at: 2, amp: 2, dur: 20, y: true },
      { op: 'sfx', at: 2, name: 'thud', rate: 0.8 },
      { op: 'end', at: 26 },
    ],
  },
} satisfies Record<string, Recipe>;

export type RecipeId = keyof typeof RECIPES;

/**
 * 決め技の 前おき（cast の前に つける）: 背景が暗くなり、オーラが立ちのぼって、すこし寄る。
 * そのあとの cast は SIG_INTRO_LEN だけ おくれて はじまる。
 */
export const SIG_INTRO: FxOp[] = [
  { op: 'dim', at: 0, a: 0.55, in: 12, hold: 40, out: 20 },
  { op: 'zoom', at: 0, a: 0.06, in: 14, hold: 14, out: 12, on: 'user' },
  { op: 'mon', at: 0, who: 'user', act: 'glow', dur: 30, amp: 0.9 },
  { op: 'sprite', at: 2, fam: '$aura', from: U('auto'), back: true },
  { op: 'sprite', at: 6, fam: 'sparkle', from: U('c', 0, 0, 40, 40), n: 4, gap: 4, tint: '#ffffff' },
  { op: 'sfx', at: 0, name: 'shine' },
];
export const SIG_INTRO_LEN = 30;

/** 決め技の 当たりに たす（白く光って 寄る） */
export const SIG_IMPACT: FxOp[] = [
  { op: 'flash', at: 2, color: '#ffffff', a: 0.45, dur: 12 },
  { op: 'zoom', at: 0, a: 0.05, in: 4, hold: 10, out: 16, on: 'foe' },
  { op: 'sprite', at: 4, fam: 'explosion', from: F('c', 0, 0, 10, 10), alpha: 0.9 },
];

/** 強い技（威力 100 以上）の cast に たす: 背景を すこし暗く */
export const BIG_CAST: FxOp[] = [
  { op: 'dim', at: 0, a: 0.25, in: 10, hold: 24, out: 16 },
];

/** 2 ターン技の 2 ターン目の はじめ: 空から おりる・地中から でる（cast の前に つける） */
export const UNPARK: Record<'drop' | 'emerge', FxOp[]> = {
  drop: [
    { op: 'mon', at: 0, who: 'user', act: 'drop', dur: 12 },
    { op: 'sfx', at: 0, name: 'whoosh', rate: 0.8, gain: 0.7 },
  ],
  emerge: [
    { op: 'mon', at: 0, who: 'user', act: 'emerge', dur: 12 },
    { op: 'sprite', at: 0, fam: 'dust', from: U('feet') },
    { op: 'sfx', at: 0, name: 'thud', rate: 1.2, gain: 0.6 },
  ],
};
export const UNPARK_LEN = 12;

/**
 * 技の ほかの できごとの 演出（battleFx.ts が えらぶ）。user は その できごとの 本人。
 * - 状態異常に なった（st_*）・ターンの おわりの ダメージ（dmg_*）・かいふく・こんらん・まもりで ふせいだ など。
 */
export const CUES = {
  // ---- 状態異常に なった
  st_psn: [
    { op: 'sprite', at: 0, fam: 'poison', from: U('feet') },
    { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 18, amp: 0.6 },
    { op: 'end', at: 24 },
  ],
  st_tox: [
    { op: 'sprite', at: 0, fam: 'poison', from: U('feet', -14), n: 2, gap: 6 },
    { op: 'sprite', at: 4, fam: 'smoke', from: U('c'), tint: '#b050e0', alpha: 0.7 },
    { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 20, amp: 0.7 },
    { op: 'end', at: 26 },
  ],
  st_brn: [
    { op: 'sprite', at: 0, fam: 'flame', from: U('c', 0, 6) },
    { op: 'sprite', at: 6, fam: 'embers', from: U('c', 0, -10) },
    { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 18, amp: 0.6 },
    { op: 'end', at: 24 },
  ],
  st_par: [
    { op: 'sprite', at: 0, fam: 'sparks', from: U('c') },
    { op: 'sprite', at: 5, fam: 'sparks', from: U('c', 0, 0, 20, 20), flip: true },
    { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 22, amp: 1 },
    { op: 'sfx', at: 0, name: 'zap', gain: 0.5 },
    { op: 'end', at: 24 },
  ],
  st_slp: [
    { op: 'sprite', at: 0, fam: 'sparkle', from: U('top', 0, 10), tint: '#c8c8ff' },
    { op: 'mon', at: 0, who: 'user', act: 'squash', dur: 24, amp: 0.6 },
    { op: 'end', at: 24 },
  ],
  st_frz: [
    { op: 'sprite', at: 0, fam: 'ice_shards', from: U('feet') },
    { op: 'sprite', at: 4, fam: 'sparkle', from: U('c', 0, 0, 24, 24), n: 2, gap: 6, tint: '#c8f4ff' },
    { op: 'sfx', at: 0, name: 'crack', gain: 0.6 },
    { op: 'end', at: 24 },
  ],
  confuse: [
    { op: 'sprite', at: 0, fam: 'psychic', from: U('top', 0, 14), tint: '#ffe860', alpha: 0.8 },
    { op: 'mon', at: 0, who: 'user', act: 'wobble', dur: 30, amp: 0.8 },
    { op: 'end', at: 20 },
  ],
  /** こんらんして じぶんを たたいた */
  selfHit: [
    { op: 'sprite', at: 0, fam: 'punch', from: U('c'), range: [1, 7], tint: '#ffffff' },
    { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 16 },
    { op: 'end', at: 10 },
  ],
  /** まもりで ふせいだ（ふせいだ側が user） */
  block: [
    { op: 'sprite', at: 0, fam: 'barrier', from: U('c'), tint: '#a8e8ff', range: [3, 9] },
    { op: 'sfx', at: 0, name: 'chime', rate: 1.3, gain: 0.6 },
    { op: 'end', at: 12 },
  ],
  /** しびれて うごけない */
  parJolt: [
    { op: 'sprite', at: 0, fam: 'sparks', from: U('c') },
    { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 20, amp: 1.2 },
    { op: 'sfx', at: 0, name: 'zap', gain: 0.5 },
    { op: 'end', at: 16 },
  ],
  /** こおって うごけない */
  frozen: [
    { op: 'sprite', at: 0, fam: 'sparkle', from: U('c', 0, 0, 24, 24), n: 2, gap: 5, tint: '#c8f4ff' },
    { op: 'sfx', at: 0, name: 'crack', rate: 1.3, gain: 0.4 },
    { op: 'end', at: 12 },
  ],
  /** ぐうぐう ねむっている */
  sleeping: [
    { op: 'mon', at: 0, who: 'user', act: 'squash', dur: 30, amp: 0.5 },
    { op: 'end', at: 12 },
  ],
  /** ひるんだ */
  flinch: [
    { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 14, amp: 0.8 },
    { op: 'end', at: 8 },
  ],
  // ---- ターンの おわりなどの ダメージ（HP が へる前）
  dmg_brn: [
    { op: 'sprite', at: 0, fam: 'flame', from: U('c', 0, 8), alpha: 0.9 },
    { op: 'mon', at: 2, who: 'user', act: 'shake', dur: 16, amp: 0.7 },
    { op: 'end', at: 16 },
  ],
  dmg_psn: [
    { op: 'sprite', at: 0, fam: 'poison', from: U('feet') },
    { op: 'mon', at: 2, who: 'user', act: 'shake', dur: 16, amp: 0.7 },
    { op: 'end', at: 16 },
  ],
  dmg_sand: [
    { op: 'sprite', at: 0, fam: 'dust', from: U('feet', 0, 0, 20, 0), n: 2, gap: 4 },
    { op: 'sprite', at: 2, fam: 'rocks', from: U('feet'), alpha: 0.8, scale: 0.7 },
    { op: 'mon', at: 2, who: 'user', act: 'shake', dur: 14, amp: 0.6 },
    { op: 'end', at: 14 },
  ],
  dmg_sun: [
    { op: 'sprite', at: 0, fam: 'embers', from: U('c') },
    { op: 'mon', at: 2, who: 'user', act: 'shake', dur: 14, amp: 0.5 },
    { op: 'end', at: 14 },
  ],
  /** やどりぎ（すわれる側が foe、すう側が user） */
  dmg_seed: [
    { op: 'sprite', at: 0, fam: 'vine', from: F('c') },
    { op: 'sprite', at: 8, fam: 'orb', from: F('c', 0, 0, 16, 16), to: U('c', 0, 0, 12, 12), travel: 24, n: 4, gap: 3, arc: 26, range: [3, 5], life: 24, scale: 0.45, tint: '#a8ffa0' },
    { op: 'mon', at: 2, who: 'foe', act: 'shake', dur: 14, amp: 0.6 },
    { op: 'sfx', at: 8, name: 'charge', rate: 1.5, gain: 0.4 },
    { op: 'end', at: 16 },
  ],
  /** はんどう・とくせいで きずついた */
  dmg_recoil: [
    { op: 'sprite', at: 0, fam: 'punch', from: U('c'), range: [2, 7], alpha: 0.7, tint: '#ffffff' },
    { op: 'mon', at: 0, who: 'user', act: 'recoil', dur: 16, amp: 0.6 },
    { op: 'end', at: 10 },
  ],
  /** もちもの・とくせい・天気で かいふく */
  heal: [
    { op: 'sprite', at: 0, fam: 'heal', from: U('feet'), alpha: 0.9 },
    { op: 'sprite', at: 6, fam: 'sparkle', from: U('c', 0, 0, 24, 24), n: 2, gap: 6, tint: '#b0ffc0' },
    { op: 'sfx', at: 0, name: 'heal', gain: 0.6 },
    { op: 'end', at: 12 },
  ],
  /** 能力が あがった・さがった */
  up: [
    { op: 'sprite', at: 0, fam: 'stat_up', from: U('feet') },
    { op: 'mon', at: 0, who: 'user', act: 'glow', dur: 20, amp: 0.4 },
  ],
  down: [
    { op: 'sprite', at: 0, fam: 'stat_down', from: U('feet') },
    { op: 'mon', at: 0, who: 'user', act: 'shake', dur: 14, amp: 0.4 },
  ],
  /** たおれた（足元に すなけむり） */
  faint: [
    { op: 'sprite', at: 4, fam: 'dust', from: U('feet', -26, 4) },
    { op: 'sprite', at: 6, fam: 'dust', from: U('feet', 26, 4), flip: true },
  ],
} satisfies Record<string, FxOp[]>;
export type CueId = keyof typeof CUES;
