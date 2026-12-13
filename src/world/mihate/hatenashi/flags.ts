/**
 * ハテナシ（第1幕 東）の フラグ・変数・依頼・名所の id（docs/v2/STORY.md §5・§11.31）。
 * 区域の 中だけで つかう もの（ha_ の 頭）も ここに まとめる。
 */
export const HF = {
  // 序章から 引きつぐ もの（ほかの 区域が 立てる）
  initiated: 'mh_initiated',
  yabukiri: 'mh_got_yabukiri',
  // 物語（§5・§11.31）
  metTabi: 'mh_met_tabi',
  asked: 'mh_wadachi_asked',
  youngN: 'mh_young_n',
  youngSw: 'mh_young_sw',
  st1: 'mh_st_hatenashi_1',
  st2: 'mh_st_hatenashi_2',
  st3: 'mh_st_hatenashi_3',
  inc: 'mh_inc_hatenashi',
  tag1: 'mh_tag1_done',
  abumiBack: 'mh_abumi_back',
  trialDone: 'mh_trial_wadachi_done',
  norikura: 'mh_tool_norikura',
  ukigu: 'mh_tool_ukigu',
  keiCameo: 'mh_kei_cameo1',
  act1Called: 'mh_act1_called',
  // 区域の 中だけ
  windRide: 'mh_ha_wind_ride',
  windStop: 'mh_ha_wind_stop',
  fogSeen: 'mh_ha_fog_seen',
  fogLost: 'mh_ha_fog_lost',
  gruntsBeaten: 'mh_ha_grunts_beaten',
  hakobeFog: 'mh_ha_hakobe_fog',
  nushiNear: 'mh_ha_nushi_near',
  nushi: 'mh_ha_nushi',
  /** 3 つの しるべいしが そろった（あらまし図） */
  survey: 'mh_ha_survey',
  wadachiArrive: 'mh_wd_arrive',
  wadachiReunion: 'mh_wd_reunion',
  wadachiDelivered: 'mh_wd_delivered',
  trialKoma: 'mh_tw_koma',
  pen1: 'mh_tw_pen1',
  pen2: 'mh_tw_pen2',
  pen3: 'mh_tw_pen3',
  q23Seen: 'mh_ha_storm_nushi',
  /** たいけんばんの おわりの ことば（いちど だけ） */
  sliceEnd: 'mh_slice_end',
} as const;

/** 証 */
export const BADGE_WADACHI = 'mb_wadachi';

/** ヨハク団の できごとの 数（どの 区域でも 1 つ ふえる。STORY.md §5） */
export const VAR_YOHAKU = 'mh_yohaku_inc';

/** 依頼の id（Q08 は モトイの 区域が つくる。とどけ先が ワダチの くらや） */
export const Q = {
  q08: 'mh_q08',
  q19: 'mh_q19',
  q20: 'mh_q20',
  q21: 'mh_q21',
  q22: 'mh_q22',
  q23: 'mh_q23',
} as const;

/** 名所（踏破率。WORLD.md §4.5） */
export const LM = {
  suisha: 'mh_lm_suisha',
  hitotsuiwa: 'mh_lm_hitotsuiwa',
  kazenomon: 'mh_lm_kazenomon',
  ishinowa: 'mh_lm_ishinowa',
  hitorigi: 'mh_lm_hitorigi',
  ogawa: 'mh_lm_ogawa',
  kitanooka: 'mh_lm_kitanooka',
  sunaoka: 'mh_lm_sunaoka',
  waguruma: 'mh_lm_waguruma',
  ootento: 'mh_lm_ootento',
  hoshinoido: 'mh_lm_hoshinoido',
  kawadoko: 'mh_lm_kawadoko',
} as const;
