/**
 * クリア後 A（docs/v2/STORY.md §2.8・§5.7 Z1〜Z3、WORLD.md §4.16）の フラグ・名所の id。
 * 物語の 大きな フラグ（STORY.md §5.7 の 名前）と、区域の 中だけで つかう mh_pg_ の 頭の もの。
 */

/** STORY.md §5.7 の 物語の フラグ（Z1〜Z3） */
export const PG = {
  /** Z1 院長クガから くうろの ゆるしぶみを もらった（てんそくの とうの うえから 雲の通い路へ ふみだせる） */
  kuuroPass: 'mh_kuuro_pass',
  /** Z2 空路の門番（アマノセキ）に みとめられた（勝つ か つかまえる。にげる・まけるは 立たない） */
  gatekeeperDone: 'mh_gatekeeper_done',
  amanosekiCaught: 'mh_amanoseki_caught',
  /** Z3 そらの みなとに ついた（ソラツギ地方。何年も あと） */
  soratsugiArrived: 'mh_soratsugi_arrived',
  // ---- 区域の 中だけ
  /** 雲の通い路に はじめて ふみだした */
  roadArrive: 'mh_pg_road_arrive',
  /** 門番の ためしの 戦いに 勝った（つぎは つかまえる 戦い） */
  gateTrial: 'mh_pg_gate_trial',
  /** 共同研究所で ツクモはかせに あった */
  tsukumoMet: 'mh_pg_tsukumo_met',
  /** ツクモはかせの おくりもの（ソラツギの さいしょの 3 びきの どれか） */
  tsukumoGift: 'mh_pg_tsukumo_gift',
  /** だいいせきで ユウナギの あんないを きいた */
  yunagiGuide: 'mh_pg_yunagi_guide',
  /** そらの おうじゃ に 勝った（なんど でも いどめる） */
  oujaWon: 'mh_pg_ouja_won',
  /** しれんの ぬしに なった おさななじみに 勝った */
  friendWon: 'mh_pg_friend_won',
} as const;

/** 名所（踏破率） */
export const LM = {
  /** 雲の通い路（くもの はしの まんなか） */
  kayoiji: 'mh_lm_pg_kayoiji',
  /** 空路の門（門番の いる くもの もん） */
  gate: 'mh_lm_pg_gate',
  /** そらの みなと（そらの ふねの のりば） */
  minato: 'mh_lm_pg_minato',
} as const;
