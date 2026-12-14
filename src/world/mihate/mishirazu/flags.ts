/**
 * ミシラズの うみ・ミツケじま（第3幕 西）の フラグ・変数・依頼・名所の id（docs/v2/STORY.md §3.9 オトギ・§5.5、WORLD.md §4.13）。
 * 区域の 中だけで つかう ものは mh_mi_ の 頭。
 */
export const MI = {
  // 物語（§5.5。ほかの 区域・ノロシが 立てる もの も ふくむ）
  hub3Arrived: 'mh_hub3_arrived',
  st1: 'mh_st_mishirazu_1',
  st2: 'mh_st_mishirazu_2',
  st3: 'mh_st_mishirazu_3',
  inc: 'mh_inc_mishirazu',
  /** 第3幕の タッグを ミシラズで した（2 つめの できごと。mh_yohaku_inc == ACT3_TAG_INC（7）の とき。あまのふちは mh_am_tag_done） */
  tagAct3: 'mh_mi_tag_done',
  trialDone: 'mh_trial_mitsuke_done',
  // 区域の 中だけ
  /** ミシラズの うみに はじめて 来た（ふなつきの せんどうが ふたつの みちを はなす） */
  arrive: 'mh_mi_arrive',
  /** きりの 中で はじめて もどされた */
  fogLost: 'mh_mi_fog_lost',
  /** みちあかりの みち（ゆうがた〜よる）を はじめて とおった */
  lane: 'mh_mi_lane',
  /** ミツケじまに はじめて 着いた（「みつけないで」） */
  found: 'mh_mi_found',
  /** オトギに しまの 困りごとを きいた（依頼 Q55 の はじまり） */
  asked: 'mh_mi_asked',
  /** ときの しまの うたの いし（あさ・よる・かがみ）。3 つで songsDone */
  songAsa: 'mh_mi_song_asa',
  songYoru: 'mh_mi_song_yoru',
  songKagami: 'mh_mi_song_kagami',
  songsDone: 'mh_mi_songs_done',
  /** まいごの こ（ミオ）が きりの こじまで みつかった → いえに かえった */
  kidFound: 'mh_mi_kid_found',
  kidHome: 'mh_mi_kid_home',
  /** かがみの しまの めいろで ニジミに 勝った（3 つめの うたを とりもどした） */
  nijimiBeaten: 'mh_mi_nijimi_beaten',
  /** かがみじまの まぼろしの かがみ（うつらない かがみ。しらべると きえる） */
  fake1: 'mh_mi_fake1',
  fake2: 'mh_mi_fake2',
  /** よりあいで ミツケじまの かきかたを えらんだ（変数 mh_mitsuke_choice） */
  meeting: 'mh_mi_meeting',
  /** オトギが 試練を ひらいた */
  trialOpen: 'mh_mi_trial_open',
  /** 3 つの しるべいしが そろった（あらまし図） */
  survey: 'mh_mi_survey',
  delivered: 'mh_mi_delivered',
  /** 試練の 入口の あんない */
  trialGuide: 'mh_mi_trial_guide',
  /** おとぎの にわ: 3 つの おはなしの にわを ぬけた */
  garden1: 'mh_mi_garden1',
  garden2: 'mh_mi_garden2',
  garden3: 'mh_mi_garden3',
  /** よるの しまの たいいんの にっし（伝承 21）を よんだ */
  journal: 'mh_mi_journal',
  /** ミツケじまの うた（伝承 22）を きいた */
  song: 'mh_mi_song',
  /** うみの そこの しずんだ ふねを しらべた */
  wreck: 'mh_mi_wreck',
  /** きたの きりの かべ（きりの ね の まえ）を みた */
  kiriSeen: 'mh_mi_kiri_seen',
} as const;

/** ミツケじまの かきかた（0 ぜんぶ かく／1 てんせんで ときどき みえる／2 かかない よはく） */
export const VAR_CHOICE = 'mh_mitsuke_choice';
export const CHOICE = { all: 0, dotted: 1, blank: 2 } as const;

/** 証 */
export const BADGE_OTOGI = 'mb_otogi';

/** ヨハク団の できごとの 数（どの 区域でも 1 つ ふえる。STORY.md §5） */
export const VAR_YOHAKU = 'mh_yohaku_inc';

/** 依頼の id（STORY.md §7） */
export const Q = {
  q54: 'mh_q54',
  q55: 'mh_q55',
} as const;

/** 名所（踏破率。WORLD.md §4.13） */
export const LM = {
  buoy: 'mh_lm_mi_buoy',
  mitsuke: 'mh_lm_mi_mitsuke',
  tokimon: 'mh_lm_mi_tokimon',
  asa: 'mh_lm_mi_asa',
  yoru: 'mh_lm_mi_yoru',
  kagami: 'mh_lm_mi_kagami',
  wreck: 'mh_lm_mi_wreck',
  kiri: 'mh_lm_mi_kiri',
} as const;
