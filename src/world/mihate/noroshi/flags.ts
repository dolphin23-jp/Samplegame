/**
 * ハブ3 ノロシ と きりの とうげ（第3幕の 入口）の フラグ・依頼・名所の id（docs/v2/STORY.md §2.5・§5.5、WORLD.md §4.12）。
 * 物語の 大きな フラグ（mh_hub3_arrived など）は story.ts の MH_FLAGS。区域の 中だけで つかう ものは mh_no_ の 頭。
 */
import { CL } from '../climax/flags';

/** ノロシ・きりの とうげ */
export const NO = {
  /** きりの とうげの まよい霧で はじめて もどされた */
  passFogLost: 'mh_no_pass_fog',
  /** とうげの みはらしで 霧の うみを はじめて みた */
  passView: 'mh_no_pass_view',
  /** ぜんせんじょで ナガメ（と ハコベ）に 第3幕の はなしを きいた */
  outpostTalk: 'mh_no_outpost_talk',
  /** のろし台の 火を はじめて みた（ゆうがた〜よる、のろしもりの はなし） */
  beaconLit: 'mh_no_beacon_lit',
  /** したの だんの まよい霧で はじめて もどされた */
  harborFogLost: 'mh_no_harbor_fog',
  /** のろし台の 土台の いしぶみ（伝承 #20）を よんだ */
  beaconStone: 'mh_no_beacon_stone',
  /** きたの みさきで 霧に もどされた（トオミじまは まだ 見えない） */
  capeFog: 'mh_no_cape_fog',
} as const;

/**
 * 第3幕の おわりの 物語の フラグ（STORY.md §5.5 C5・C6・C10）。立てるのは ../climax/（CL）。ノロシの マップは ここから 読む
 */
export const LATER = {
  /** C5 ツヅリの 寝返り（のろし台・よる・証 7） */
  tsuzuriDefect: CL.tsuzuriDefect,
  /** C6 ケイ 4 */
  kei4Done: CL.kei4Done,
  /** C10 トオミじまが あらわれる（北の 岬の 霧が はれる） */
  toomiRevealed: CL.toomiRevealed,
} as const;

/** 依頼の id（STORY.md §7） */
export const QN = {
  /** のろしの ばん（ゆうがた〜よる、のろし台の ぬりてを おいはらう） */
  q50: 'mh_q50',
  /** ときの しま（よるの ていきせんで ミシラズの よるの しまへ） */
  q51: 'mh_q51',
  /** ずかん 120（ナガメ） */
  q53: 'mh_q53',
} as const;

/** 名所（踏破率。WORLD.md §4.12） */
export const LMN = {
  /** きりの とうげの いしぶみ（とうげの いちばん たかい ところ） */
  touge: 'mh_lm_kiri_touge',
  /** とうげの みはらし（霧の うみが はじめて 見える） */
  passView: 'mh_lm_touge_miharashi',
  /** のろし台の 土台の いしぶみ（伝承 #20） */
  beacon: 'mh_lm_noroshidai',
  /** きりの みなとの 霧がね */
  fogBell: 'mh_lm_kirigane',
  /** きたの みさき（トオミじまの ほう） */
  cape: 'mh_lm_kita_misaki',
  /** ひかりの みち（ゆうがた〜よる だけ。のろしの 火が 霧の うみに みちを ひく） */
  lightRoad: 'mh_lm_hikari_michi',
} as const;
