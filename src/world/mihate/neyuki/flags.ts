/**
 * ネユキの もり（第2幕 東）の フラグ・変数・依頼・名所の id（docs/v2/STORY.md §3.9・§5.4、WORLD.md §4.10）。
 * 区域の 中だけで つかう ものは mh_ne_ の 頭。
 */
export const NF = {
  // ほかの 区域が 立てる もの
  hub2Arrived: 'mh_hub2_arrived',
  // 物語（§5.4）
  st1: 'mh_st_neyuki_1',
  st2: 'mh_st_neyuki_2',
  st3: 'mh_st_neyuki_3',
  inc: 'mh_inc_neyuki',
  tag2: 'mh_tag2_done',
  trialDone: 'mh_trial_shirakaba_done',
  // 区域の 中だけ
  /** シラカバむらで はじめて ザラメに あった */
  zarameMet: 'mh_ne_zarame_met',
  /** ザラメの おじいさんに たのまれた（依頼 Q42） */
  asked: 'mh_ne_asked',
  /** こおった おがわの こおりの めもり（3 つ）を みた */
  gauge1: 'mh_ne_gauge1',
  gauge2: 'mh_ne_gauge2',
  gauge3: 'mh_ne_gauge3',
  /** ザラメと こおりの あつさを しらべおえた（みずうみが へん） */
  iceChecked: 'mh_ne_ice_checked',
  /** みずうみで カスレを おいはらった */
  kasureBeaten: 'mh_ne_kasure_beaten',
  /** 先代の 小屋で オーロラの はなしを きいた */
  auroraTalk: 'mh_ne_aurora_talk',
  /** 3 つの しるべいしが そろった（あらまし図） */
  survey: 'mh_ne_survey',
  /** ザラメが「やって みる」と 試練を ひらいた */
  trialOpen: 'mh_ne_trial_open',
  trialGuide: 'mh_ne_trial_guide',
  delivered: 'mh_ne_delivered',
  /** うすい こおりを はじめて みた（ひとこと） */
  thinSeen: 'mh_ne_thin_seen',
  /** オーロラの よるに みずうみの しまに たった（依頼 Q44） */
  auroraIsland: 'mh_ne_aurora_island',
  /** 森の おくの りょうしの こやを みつけた（依頼 Q45） */
  hutSeen: 'mh_ne_hut_seen',
  /** きたのねみちの みはりに あった（いまの 版の おわり） */
  northGuard: 'mh_ne_north_guard',
} as const;

/** 証 */
export const BADGE_KOORI = 'mb_kooriana';

/** ヨハク団の できごとの 数（どの 区域でも 1 つ ふえる。STORY.md §5） */
export const VAR_YOHAKU = 'mh_yohaku_inc';

/** 依頼の id */
export const Q = {
  q42: 'mh_q42',
  q43: 'mh_q43',
  q44: 'mh_q44',
  q45: 'mh_q45',
} as const;

/** 名所（踏破率。WORLD.md §4.10） */
export const LM = {
  /** しらかばみちの みはらしの おか */
  shirakabaOka: 'mh_lm_shirakaba_oka',
  /** こおった おがわ */
  koorigawa: 'mh_lm_koorigawa',
  /** うすごおりの かわ */
  usugoori: 'mh_lm_usugoori',
  /** みずうみの こおりつりば */
  tsuriba: 'mh_lm_tsuriba',
  /** みずうみの ほとりの オーロラの いし（伝承 16） */
  auroraIshi: 'mh_lm_aurora_ishi',
  /** 先代の しるべもりの 小屋 */
  sendaiKoya: 'mh_lm_sendai_koya',
  /** 森の おくの りょうしの こや */
  ryoushiKoya: 'mh_lm_ryoushi_koya',
  /** オーロラの よる（ひかる ゆきだまり） */
  auroraYoru: 'mh_lm_aurora_yoru',
} as const;
