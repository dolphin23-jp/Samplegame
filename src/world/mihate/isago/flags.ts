/**
 * イサゴの うみ（第2幕 西）の フラグ・変数・依頼・名所の id（docs/v2/STORY.md §3.9 ヤスリ・§5.4・§7、WORLD.md §4.9）。
 * 区域の 中だけで つかう ものは mh_is_ の 頭。
 */
export const IS = {
  // 物語（§5.4）
  inc: 'mh_inc_isago',
  tag2: 'mh_tag2_done',
  act1Report: 'mh_act1_report',
  // 区域の 中だけ
  /** かれのみちで すなわたりの ひとに あった（すなの うみの はなし） */
  routeTalk: 'mh_is_route_talk',
  /** はじめて すなの うみに 入った */
  arrive: 'mh_is_arrive',
  /** はじめて ながれずなに のまれた */
  sankLost: 'mh_is_sank',
  /** フイゴに はじめて 着いた */
  fuigoArrive: 'mh_is_fuigo_arrive',
  /** ヤスリに おおばりの はなしを きいた（Q40 1） */
  asked: 'mh_is_asked',
  /** かんそくじょで ニジミを おいはらった（Q40 2） */
  nijimiBeaten: 'mh_is_nijimi_beaten',
  hakobeObs: 'mh_is_hakobe_obs',
  /** きたさしいしを ひろった（Q40 3） */
  lodestone: 'mh_is_lodestone',
  /** しるべいし 3 つ */
  st1: 'mh_st_isago_1',
  st2: 'mh_st_isago_2',
  st3: 'mh_st_isago_3',
  survey: 'mh_is_survey',
  /** おおばりを あわせた（Q40 4。試練が ひらく） */
  compassFixed: 'mh_is_compass_fixed',
  trialGuide: 'mh_is_trial_guide',
  trialDone: 'mh_trial_isago_done',
  delivered: 'mh_is_delivered',
  /** すなあらしの なかを あるいた（あらしの あとに うもれた とびらが でる。Q41） */
  stormSeen: 'mh_is_storm_seen',
  /** うもれた くらに 入った */
  buriedVisited: 'mh_is_buried_visited',
  /** ほんとうの いずみを みつけた（Q39） */
  springFound: 'mh_is_spring_found',
  /** ふるい にっし（伝承 #14）を よんだ */
  journal: 'mh_is_journal',
  /** ヤスリの 工房の 古地図（伝承 #15）を みた */
  oldMap: 'mh_is_old_map',
} as const;

/** しんきろう（ひるの まぼろし）を はらった しるし（マップに 入るたびに けす） */
export const MIRAGE = ['mh_is_mirage1', 'mh_is_mirage2', 'mh_is_mirage3', 'mh_is_mirage4', 'mh_is_mirage5', 'mh_is_mirage6'] as const;

/** すなてつ（Q38。よるだけ ひかる 5 か所） */
export const SATETSU = ['mh_is_satetsu1', 'mh_is_satetsu2', 'mh_is_satetsu3', 'mh_is_satetsu4', 'mh_is_satetsu5'] as const;

/** 証 */
export const BADGE_HARI = 'mb_hari';

/** ヨハク団の できごとの 数（どの 区域でも 1 つ ふえる。STORY.md §5） */
export const VAR_YOHAKU = 'mh_yohaku_inc';

/** 依頼の id */
export const Q = {
  q38: 'mh_q38',
  q39: 'mh_q39',
  q40: 'mh_q40',
  q41: 'mh_q41',
} as const;

/** 名所（踏破率。WORLD.md §4.9） */
export const LM = {
  kage: 'mh_lm_tokeidai_kage',
  satetsu: 'mh_lm_satetsu_michi',
  izumi: 'mh_lm_shinkirou_izumi',
  kansoku: 'mh_lm_umoreta_kansoku',
  hone: 'mh_lm_hone_iwa',
  mizuumi: 'mh_lm_suna_mizuumi',
} as const;
