/**
 * 終章 天測の塔（docs/v2/STORY.md §2.6・§3.10・§5.6 F4〜F8、WORLD.md §4.15）の フラグ・変数・名所の id。
 * 物語の 大きな フラグ（STORY.md §5.6 の 名前）と、区域の 中だけで つかう mh_te_ の 頭の もの。
 */

/** STORY.md §5.6 の 物語の フラグ（F4〜F8） */
export const TE = {
  /** F4 塔の 入口で ケイ 5（勝っても 負けても） */
  kei5Done: 'mh_kei5_done',
  /** F5 四方守（東 コチ・南 ヒザカリ・西 イリヒ・北 ホクシン）に 勝った */
  shihoE: 'mh_shiho_e',
  shihoS: 'mh_shiho_s',
  shihoW: 'mh_shiho_w',
  shihoN: 'mh_shiho_n',
  /** F6 院長クガに 勝った（{player} は そくずし に なる） */
  kugaDefeated: 'mh_kuga_defeated',
  /** F7 刻みの主（イシブミ）を しずめた・つかまえた。よはくの しるべを おいた */
  kizamiDone: 'mh_kizami_done',
  kizamiCaught: 'mh_kizami_caught',
  /** F8 エンディングを 見た（クリア） */
  gameClear: 'mh_game_clear',
  // ---- 区域の 中だけ
  /** 院長が 舟で 着き、最終試験を ひらいた（1 かい。ケイ 5 の あと） */
  kugaArrive: 'mh_te_kuga_arrive',
  /** 東の 階: のろしの あかり 3 つ と、ひらいた しゃったー */
  lamp1: 'mh_te_lamp1',
  lamp2: 'mh_te_lamp2',
  lamp3: 'mh_te_lamp3',
  shutterE: 'mh_te_shutter_e',
  /** 南の 階: 日ぼしの たべもの 3 つ と、ヒザカリの なべに いれた */
  herb1: 'mh_te_herb1',
  herb2: 'mh_te_herb2',
  herb3: 'mh_te_herb3',
  pot: 'mh_te_pot',
  /** 西の 階: 碑の かねを ゆうひの じゅんに ならした（しゃったーが ひらく） */
  bells: 'mh_te_bells',
  /** 北の 階: 星の いし 4 つ と、北の 星が そろった（しゃったーが ひらく） */
  star1: 'mh_te_star1',
  star2: 'mh_te_star2',
  star3: 'mh_te_star3',
  star4: 'mh_te_star4',
  stars: 'mh_te_stars',
  /** 伝承 28（北の 階の 裏日誌②）・30（いちばん 上の はじまりの ちずかき の 地図） */
  lore28: 'mh_te_lore28',
  lore30: 'mh_te_lore30',
} as const;

/** 西の 階: 碑の かねを ならした 数（0〜3。まちがえると 0 に もどる） */
export const VAR_BELL = 'mh_te_bell';

/** 名所（踏破率） */
export const LM = {
  /** 塔の 入口（東の 階・朝の 光の 床） */
  asahi: 'mh_lm_te_asahi',
  /** 南の 階（日だまりの 床） */
  hidamari: 'mh_lm_te_hidamari',
  /** 西の 階（夕焼けの ステンドグラス） */
  yuuyake: 'mh_lm_te_yuuyake',
  /** 北の 階（星図の 床と 北の 星） */
  seizu: 'mh_lm_te_seizu',
  /** てんそくぎの ま（いちばん 上） */
  tensokugi: 'mh_lm_te_tensokugi',
} as const;
