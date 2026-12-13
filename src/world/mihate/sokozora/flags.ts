/**
 * ソコゾラ（第2幕 南）の フラグ・変数・依頼・名所の id（docs/v2/STORY.md §3.9・§5.4、WORLD.md §4.11）。
 * 区域の 中だけで つかう ものは mh_so_ の 頭。
 */
export const SO = {
  // 物語（§5.4。ほかの 区域・中盤が 立てる もの も ふくむ）
  hub2Arrived: 'mh_hub2_arrived',
  st1: 'mh_st_sokozora_1',
  st2: 'mh_st_sokozora_2',
  st3: 'mh_st_sokozora_3',
  inc: 'mh_inc_sokozora',
  tag2: 'mh_tag2_done',
  trialDone: 'mh_trial_sokozora_done',
  // 区域の 中だけ
  /** いりぐちどうに はじめて 入った（くらやみの 説明） */
  arrive: 'mh_so_arrive',
  /** 町に はじめて 入った（ユメジと あう） */
  townArrive: 'mh_so_town_arrive',
  /** ユメジに 町の 困りごとを きいた（依頼 Q47 の はじまり） */
  asked: 'mh_so_asked',
  /** 町の 結晶の灯 5 つが ともった */
  lampsDone: 'mh_so_lamps_done',
  /** ねむれない 人の 夢の はなしを 3 つ きいた */
  dreamsDone: 'mh_so_dreams_done',
  /** ユメジが ほしぞこの ほらの みちを ひらいた */
  deepOpen: 'mh_so_deep_open',
  /** ほしぞこの ほら: 光の すじが 結晶の とびらに とどいた */
  doorOpen: 'mh_so_door_open',
  /** ほしぞこの ほら: ヨハク団（ボカシの 一団）と たたかった */
  bokashiBeaten: 'mh_so_bokashi_beaten',
  /** ほしぞこの ほら: くずれに とじこめられた 子を ボカシと たすけた */
  childSaved: 'mh_so_child_saved',
  /** 大結晶が よみがえった（底の空が もどる） */
  crystalRevived: 'mh_so_crystal_revived',
  /** ユメジが 試練を ひらいた */
  trialOpen: 'mh_so_trial_open',
  /** 3 つの しるべいしが そろった（あらまし図） */
  survey: 'mh_so_survey',
  delivered: 'mh_so_delivered',
  /** 試練の 入口の あんない */
  trialGuide: 'mh_so_trial_guide',
  /** 試練の まど（星よみの 間）を ひとつずつ ぬけた */
  room1: 'mh_so_room1',
  room2: 'mh_so_room2',
  room3: 'mh_so_room3',
  /** ほしぞこの ほらの ふるい 地図（伝承 19）を よんだ */
  oldMap: 'mh_so_old_map',
  /** 地底湖の そこの 壁画（伝承 18）を みた */
  mural: 'mh_so_mural',
  /** 町の 大人に ボカシの ことを きいた（ケイ・ツヅリの 伏線） */
  rumor: 'mh_so_rumor',
  /** 西の すなの とおりみち（9ばん そくせんへ。まだ うまっている）を しらべた */
  sandSeen: 'mh_so_sand_seen',
} as const;

/** 結晶の灯（いりぐちどう 4・町 5・ほしぞこの ほら 2・地底湖 2） */
export const LAMP = {
  gate: ['mh_so_lamp_g1', 'mh_so_lamp_g2', 'mh_so_lamp_g3', 'mh_so_lamp_g4'],
  town: ['mh_so_lamp_t1', 'mh_so_lamp_t2', 'mh_so_lamp_t3', 'mh_so_lamp_t4', 'mh_so_lamp_t5'],
  deep: ['mh_so_lamp_d1', 'mh_so_lamp_d2'],
  lake: ['mh_so_lamp_l1', 'mh_so_lamp_l2'],
} as const;

/** ねむれない 人の 夢（3 つ） */
export const DREAM = ['mh_so_dream1', 'mh_so_dream2', 'mh_so_dream3'] as const;

/** ほしぞこの ほらの かがみの 結晶（立つと ＼、立たないと ／） */
export const MIRROR = ['mh_so_mirror1', 'mh_so_mirror2', 'mh_so_mirror3', 'mh_so_mirror4', 'mh_so_mirror5', 'mh_so_mirror6'] as const;

/** 証 */
export const BADGE_HOSHIZOKO = 'mb_hoshizoko';

/** ヨハク団の できごとの 数（どの 区域でも 1 つ ふえる。STORY.md §5） */
export const VAR_YOHAKU = 'mh_yohaku_inc';

/** 依頼の id（STORY.md §7） */
export const Q = {
  q46: 'mh_q46',
  q47: 'mh_q47',
  q48: 'mh_q48',
  q49: 'mh_q49',
} as const;

/** 名所（踏破率。WORLD.md §4.11） */
export const LM = {
  iriguchi: 'mh_lm_so_iriguchi',
  sokonosora: 'mh_lm_so_sokonosora',
  daikessho: 'mh_lm_so_daikessho',
  hoshizoko: 'mh_lm_so_hoshizoko',
  chiteiko: 'mh_lm_so_chiteiko',
  hekiga: 'mh_lm_so_hekiga',
} as const;
