/**
 * アシナミ（第1幕 西）の フラグ・変数・依頼・名所の id（docs/v2/STORY.md §5.2・§3.9・§6、WORLD.md §4.4）。
 * 区域の 中だけで つかう もの（mh_as_ の 頭。試練の 中は mh_tt_）も ここに まとめる。
 */
export const AF = {
  // ほかの 区域と 分けあう もの（STORY.md §5.2）
  initiated: 'mh_initiated',
  asked: 'mh_takayuka_asked',
  st1: 'mh_st_ashinami_1',
  st2: 'mh_st_ashinami_2',
  st3: 'mh_st_ashinami_3',
  inc: 'mh_inc_ashinami',
  tag1: 'mh_tag1_done',
  hishiBack: 'mh_hishi_back',
  trialDone: 'mh_trial_takayuka_done',
  delivered: 'mh_ty_delivered',
  // 区域の 中だけ
  /** 3 つの しるべいしが そろった（あらまし図） */
  survey: 'mh_as_survey',
  /** タカユカに はじめて 着いた */
  arrive: 'mh_as_arrive',
  /** はじめて 潮が かわる 所を 見た（ひとこと） */
  tideHint: 'mh_as_tide_hint',
  /** つつみみちの きれた つつみ（入院の あと とおれる） */
  levee: 'mh_as_levee',
  fogSeen: 'mh_as_fog_seen',
  fogLost: 'mh_as_fog_lost',
  /** 霧の 中州の 子を たすけた */
  child: 'mh_as_child',
  /** 子の かあさんに おれいを もらった */
  childThanks: 'mh_as_child_thanks',
  gruntsBeaten: 'mh_as_grunts_beaten',
  hakobeMet: 'mh_as_hakobe_met',
  /** 水門を 内側から あけた（みおすじが ひあがる。ずっと） */
  suimon: 'mh_as_suimon',
  nushi: 'mh_as_nushi',
  nushiNear: 'mh_as_nushi_near',
  herbMud: 'mh_as_herb_mud',
  herbReed: 'mh_as_herb_reed',
  herbMoss: 'mh_as_herb_moss',
  /** 熱の 人に くすり・どくの 子を 別の 池へ（Q16 の おわり） */
  medicine: 'mh_as_medicine',
  aobi1: 'mh_as_aobi1',
  aobi2: 'mh_as_aobi2',
  aobi3: 'mh_as_aobi3',
  journal: 'mh_as_journal',
  oldBox: 'mh_as_old_box',
  /** ひがたみちを ぬけて ニイハリへ（目あての おわり） */
  south: 'mh_as_south',
  /** 試練: 3 つの 池の 水門（ハンドル。立つと 水が あがる） */
  pond1: 'mh_tt_pond1',
  pond2: 'mh_tt_pond2',
  pond3: 'mh_tt_pond3',
  trialGuide: 'mh_tt_guide',
} as const;

/** 証 */
export const BADGE_HISHI = 'mb_hishi';

/** ヨハク団の できごとの 数（どの 区域でも 1 つ ふえる） */
export const VAR_YOHAKU = 'mh_yohaku_inc';

/** 依頼の id */
export const Q = {
  q15: 'mh_q15',
  q16: 'mh_q16',
  q17: 'mh_q17',
  q18: 'mh_q18',
  q28: 'mh_q28',
  aobi: 'mh_as_q_aobi',
} as const;

/** 名所（踏破率。WORLD.md §4.4 の 6 つ） */
export const LM = {
  shiomi: 'mh_lm_shiomibashira',
  suimon: 'mh_lm_suimon',
  tower: 'mh_lm_shizumi_tower',
  meiro: 'mh_lm_ashi_meiro',
  sagi: 'mh_lm_sagi_no_su',
  wakareme: 'mh_lm_mio_wakareme',
} as const;
