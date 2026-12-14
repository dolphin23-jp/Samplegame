/**
 * ベニガラ（第1幕 南）の フラグ・変数・依頼・名所の id（docs/v2/STORY.md §3.9・§5.2、WORLD.md §4.6）。
 * 区域の 中だけで つかう ものは mh_be_ の 頭。
 */
export const BF = {
  // 序章から 引きつぐ もの（ほかの 区域が 立てる）
  initiated: 'mh_initiated',
  // 物語（§5.2）
  asked: 'mh_benigara_asked',
  st1: 'mh_st_benigara_1',
  st2: 'mh_st_benigara_2',
  st3: 'mh_st_benigara_3',
  inc: 'mh_inc_benigara',
  tag1: 'mh_tag1_done',
  haniBack: 'mh_hani_back',
  norikura: 'mh_tool_norikura',
  ukigu: 'mh_tool_ukigu',
  keiCameo: 'mh_kei_cameo1',
  act1Called: 'mh_act1_called',
  // 区域の 中だけ
  /** がけを すでで のぼる ハニを みた（はじめて 谷に 入った とき） */
  haniSeen: 'mh_be_hani_seen',
  /** すすきみちの がけくずれが どいた（南の 出口が ひらいた あとの ひとこと） */
  slideOpen: 'mh_be_slide_open',
  /** 坑道の 親方に はなしを きいた */
  mineHeard: 'mh_be_mine_heard',
  /** 坑道 B1 の ぬりてを おいはらった（しるべいしを とりかえした） */
  gruntsBeaten: 'mh_be_grunts_beaten',
  /** 坑道の がけくずれを どけて 鉱夫を たすけた */
  minersSaved: 'mh_be_miners_saved',
  hakobeMine: 'mh_be_hakobe_mine',
  /** 5 つの つみいしが そろった */
  cairnsDone: 'mh_be_cairns_done',
  /** べにじいが 試練を ゆるした */
  trialOpen: 'mh_be_trial_open',
  /** 3 つの しるべいしが そろった（あらまし図） */
  survey: 'mh_be_survey',
  trialDone: 'mh_trial_benigara_done',
  delivered: 'mh_be_delivered',
  /** いま 谷底の 川が あふれている（谷に 入った ときの 天気で きまる） */
  flood: 'mh_be_flood',
  nest: 'mh_be_nest_seen',
  /** 試練の 入口の あんない */
  trialGuide: 'mh_be_trial_guide',
} as const;

/** つみいしの フラグ（1〜5） */
export const CAIRN = ['mh_be_cairn1', 'mh_be_cairn2', 'mh_be_cairn3', 'mh_be_cairn4', 'mh_be_cairn5'] as const;

/** 証 */
export const BADGE_BENI = 'mb_beni';

/** ヨハク団の できごとの 数（どの 区域でも 1 つ ふえる。STORY.md §5） */
export const VAR_YOHAKU = 'mh_yohaku_inc';

/** 依頼の id */
export const Q = {
  q25: 'mh_q25',
  q26: 'mh_q26',
  q27: 'mh_q27',
} as const;

/** 名所（踏破率。WORLD.md §4.6） */
export const LM = {
  tsumiishi: 'mh_lm_tsumiishi',
  benitaki: 'mh_lm_benitaki',
  gakemado: 'mh_lm_gakemado',
  kodo: 'mh_lm_kodo',
  iwadana: 'mh_lm_iwadana',
  mesa: 'mh_lm_mesa',
} as const;
