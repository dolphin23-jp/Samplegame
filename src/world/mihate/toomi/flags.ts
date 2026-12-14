/**
 * 終章 トオミじま と ヨハク団の 本拠（docs/v2/STORY.md §2.6・§5.6 F1〜F3、WORLD.md §4.15）の フラグ・名所の id。
 * 物語の 大きな フラグ（STORY.md §5.6 の 名前）と、区域の 中だけで つかう mh_to_ の 頭の もの。
 */

/** STORY.md §5.6 の 物語の フラグ（F1〜F3）と、まえの 章が 立てる もの */
export const TO = {
  /** C10 トオミじまが あらわれた（ノロシの 北の 岬の 霧が はれる。第3幕の おわりの 波が 立てる） */
  toomiRevealed: 'mh_toomi_revealed',
  /** F1 本拠で カスレと さいごの 勝負 */
  kasureLast: 'mh_kasure_last',
  /** F2 本拠の 上で 団長 ウスズミに 勝った（杖を おく） */
  usuzumi: 'mh_usuzumi_defeated',
  /** F3 塔へ わたる 土手道が あらわれた（トオミじまの 北の 霧が はれる） */
  tensokuOpen: 'mh_tensoku_open',
  // ---- 区域の 中だけ
  /** トオミじまに はじめて 着いた（土手道の 上の ひとこと） */
  arrive: 'mh_to_arrive',
  /** 南の 門の ぬりてが 道を あけた（「ひとが まよう の は いやだった」） */
  gruntPass: 'mh_to_grunt_pass',
  /** 院の 野営（ナガメ・ハコベ）で はなしを きいた */
  campTalk: 'mh_to_camp_talk',
  /** 北の はなの 霧で はじめて もどされた（塔は まだ 見えない） */
  northFog: 'mh_to_north_fog',
  /** 本拠に はじめて 入った */
  baseEnter: 'mh_to_base_enter',
  /** 伝承 26（遠見台の 下の ウスズミの メモ）・27（本拠 3 階の 裏日誌） */
  lore26: 'mh_to_lore26',
  lore27: 'mh_to_lore27',
  /** 旧測図隊の 野営の あと（くずれた 碑）を よんだ */
  campRuin: 'mh_to_camp_ruin',
  /** ウスズミの おくりもの（霧の 結晶のような はりの 話・はりばこが 光る） */
  needleGlow: 'mh_to_needle_glow',
} as const;

/** 名所（踏破率。WORLD.md §4.15・§8） */
export const LM = {
  /** トオミじまへの 土手道（南） */
  dotemichi: 'mh_lm_to_dotemichi',
  /** 旧測図隊の 野営の あと */
  campRuin: 'mh_lm_to_kyuutai_ato',
  /** 遠見台（ヨハク団の 本拠） */
  toomidai: 'mh_lm_to_toomidai',
  /** しおだまりの いりえ（西の はま） */
  irie: 'mh_lm_to_irie',
  /** 北の はな（天測の塔が 見える） */
  kitanohana: 'mh_lm_to_kitanohana',
  /** 本拠の 屋上（霧の うみを 見わたす） */
  okujo: 'mh_lm_to_okujo',
} as const;

