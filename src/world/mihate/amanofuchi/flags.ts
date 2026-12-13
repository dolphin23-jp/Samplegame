/**
 * あまのふち（第3幕 東）の フラグ・変数・依頼・名所の id（docs/v2/STORY.md §3.9 トウゲ・§4.3 カスレ・§5.5、WORLD.md §4.14）。
 * 区域の 中だけで つかう ものは mh_am_ の 頭。
 */
export const AM = {
  // ほかの 区域が 立てる もの
  hub3Arrived: 'mh_hub3_arrived',
  // 物語（§5.5 C2・C4）
  st1: 'mh_st_amanofuchi_1',
  st2: 'mh_st_amanofuchi_2',
  st3: 'mh_st_amanofuchi_3',
  inc: 'mh_inc_amanofuchi',
  /** 第3幕の 2 つめの できごとで ハコベと タッグを した（できごとの 数 7 の とき） */
  tag: 'mh_am_tag_done',
  trialDone: 'mh_trial_itadaki_done',
  // 区域の 中だけ
  /** ノロシから あまのふちに はじめて 入った（雲の うみの ひとこと） */
  arrive: 'mh_am_arrive',
  /** はじめて とびだし台に 立った（上昇気流の ひとこと） */
  padSeen: 'mh_am_pad_seen',
  /** イタダキむらで トウゲに あった */
  met: 'mh_am_touge_met',
  /** トウゲの たのみ（依頼 Q57 そらの はしり） */
  asked: 'mh_am_asked',
  /** 1. 滑空の れんしゅうの まとに とどいた */
  course: 'mh_am_course_done',
  /** 2. ながされた うきいわで でしの ソヨを みつけた・たすけた */
  childFound: 'mh_am_child_found',
  childSaved: 'mh_am_child_saved',
  /** 3. きりぶえの やぐら: はじめて 入った・カスレに かった・やぐらの 半分が くずれた */
  towerEnter: 'mh_am_tower_enter',
  kasureBeaten: 'mh_am_kasure_beaten',
  towerBroken: 'mh_am_tower_broken',
  /** 4. いただきから 天測の塔の 影を みた */
  peakView: 'mh_am_peak_view',
  /** 3 つの しるべいしが そろった（あらまし図） */
  survey: 'mh_am_survey',
  /** トウゲが 試練を ひらいた */
  trialOpen: 'mh_am_trial_open',
  trialGuide: 'mh_am_trial_guide',
  delivered: 'mh_am_delivered',
  /** いただきの 古い 地図（伝承 24）・村の 古老の 日誌（伝承 25） */
  oldMap: 'mh_am_old_map',
  riderJournal: 'mh_am_rider_journal',
  /** かっくう きょうそう（依頼 Q56）の はた 3 つ */
  flag1: 'mh_am_race_flag1',
  flag2: 'mh_am_race_flag2',
  flag3: 'mh_am_race_flag3',
  /** 帆の 色がえ（Q56 の ごほうび。かざうけの ほが あおく なる） */
  sailBlue: 'mh_am_sail_blue',
  /** ソヨが おれいを くれた */
  soyoThanks: 'mh_am_soyo_thanks',
  /** はじめて うきいわに 乗った・とまった うきいわを 見た（ひとこと） */
  rockTalk: 'mh_am_rock_talk',
} as const;

/** 証 */
export const BADGE_ITADAKI = 'mb_itadaki';

/** ヨハク団の できごとの 数（どの 区域でも 1 つ ふえる。STORY.md §5） */
export const VAR_YOHAKU = 'mh_yohaku_inc';
/**
 * 第3幕の できごとの 数の はじめ（第1幕 3 ＋ 第2幕 3）。第3幕の 1 つめは 6、2 つめは 7。
 * 2 つめ（== 7）の とき ハコベと タッグ（WORLD.md §7.1。第2幕の inc == 4 と おなじ かんがえ）
 */
export const ACT3_FIRST_INC = 6;
export const ACT3_TAG_INC = 7;

/** 依頼の id */
export const Q = {
  q56: 'mh_q56',
  q57: 'mh_q57',
} as const;

/** 名所（踏破率。WORLD.md §4.14・§8） */
export const LM = {
  /** すそのの はら の かざみの はた */
  susono: 'mh_lm_am_susono',
  /** かぜみの おか（とびだし台の ある おか） */
  kazami: 'mh_lm_am_kazami',
  /** くもの うみの ながめ（たかだいの にしの ふち） */
  kumonoumi: 'mh_lm_am_kumonoumi',
  /** ながされた うきいわ（ソヨの いた いわ） */
  nagareiwa: 'mh_lm_am_nagareiwa',
  /** くもの いけの こじま（うきいわ でしか 行けない） */
  kumoike: 'mh_lm_am_kumoike',
  /** きりぶえの やぐら */
  yagura: 'mh_lm_am_yagura',
  /** れんしゅうの まと */
  mato: 'mh_lm_am_mato',
  /** てんの いただき（天測の塔の 影） */
  itadaki: 'mh_lm_am_itadaki',
  /** イタダキむらの かざぐるま */
  kazaguruma: 'mh_lm_am_kazaguruma',
  /** イタダキの ふるい のりての いえ（伝承 25） */
  noriteIe: 'mh_lm_am_norite_ie',
} as const;
