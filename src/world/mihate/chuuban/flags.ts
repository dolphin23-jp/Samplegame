/**
 * 第1幕の おわり・中盤（ヒトスジの わたし）・第2幕の 入口（ヨツツジ）の フラグ・依頼・名所の id。
 * 物語の 大きな フラグ（mh_kei2_done・mh_midpoint_done など）は story.ts の MH_FLAGS。
 * ここは 区域の 中だけで つかう もの（中盤は mh_md_、ヨツツジは mh_yo_ の 頭）。
 */

/** 中盤（モトイの おわり〜わたし〜だんだんざか） */
export const MD = {
  /** ほうこくかいの あと、ハコベが きりの こ の はなしを した */
  hakobeFogTalk: 'mh_md_hakobe_fog',
  /** かわぞいみちの 入口で ハコベが みおくった */
  sendoff: 'mh_md_sendoff',
  /** わたしに はじめて 着いた */
  watashiArrive: 'mh_md_arrive',
  /** むこうぎしへ はじめて わたった（霧の 川を こえた） */
  crossed: 'mh_md_crossed',
  /** はやせに はじめて ながされた */
  currentRide: 'mh_md_current',
  /** 霧で はじめて もどされた */
  fogLost: 'mh_md_fog_lost',
  /** せんどうが わたしを また はじめた（ハコベ・ケイと 話した あと） */
  ferryBack: 'mh_md_ferry_back',
  /** だんだんざかの とどけびと（M4） */
  courier: 'mh_md_courier',
  /** だんだんざかの ほらあなを のぞいた */
  caveSeen: 'mh_md_cave_seen',
  /** せんどうの いらい（Q29）: いたを あつめた・ふるい くらを ひらいた */
  planks: 'mh_md_planks',
  storehouse: 'mh_md_storehouse',
} as const;

/** ヨツツジ */
export const YO = {
  /** いちばの おおやねの したで あいさつ（着いた ときの できごと） */
  welcome: 'mh_yo_welcome',
  /** たびの おわりの ことば（いまの 版は ここまで。いちど だけ） */
  contentEnd: 'mh_yo_content_end',
  /** あずかりやの はなしを きいた */
  daycare: 'mh_yo_daycare',
  /** もんの いしぶみ（Q33）4 つ */
  tablet1: 'mh_yo_tablet1',
  tablet2: 'mh_yo_tablet2',
  tablet3: 'mh_yo_tablet3',
  tablet4: 'mh_yo_tablet4',
  /** いちばの おばさんの とどけもの（Q30） */
  deliver1: 'mh_yo_deliver1',
  deliver2: 'mh_yo_deliver2',
  deliver3: 'mh_yo_deliver3',
  /** いちばの ちょうめん（ふるい きろく #13）を よんだ */
  ledger: 'mh_yo_ledger',
} as const;

/** 依頼の id（STORY.md §7） */
export const QY = {
  q29: 'mh_q29',
  q30: 'mh_q30',
  q32: 'mh_q32',
  q33: 'mh_q33',
} as const;

/** 名所（踏破率。WORLD.md §4.7・§4.8） */
export const LMC = {
  funatsuki: 'mh_lm_funatsuki',
  hayase: 'mh_lm_hayase',
  ishibumi: 'mh_lm_kouzui_ishibumi',
  miharashi: 'mh_lm_dandan_miharashi',
  kawazoi: 'mh_lm_kawazoi_suigou',
  hiroba: 'mh_lm_yotsukado',
  furuimon: 'mh_lm_furuimon',
  miharidai: 'mh_lm_miharidai',
  ooyane: 'mh_lm_ichiba_ooyane',
  makiba: 'mh_lm_azukari_makiba',
} as const;
