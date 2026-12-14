/**
 * クリア後 B（docs/v2/STORY.md §2.8 の さいごの 行・§5.7）の フラグ・変数・週の きまり。
 * しるべ守の 本気・四方守と 院長の 再戦・ケイの 毎週の 勝負・霧守ウスズミの 依頼・ニジミの なぞなぞ・ホシヨミの うろつき・
 * 手合わせ所の しるべ守の でし頭。頭は mh_pg_（フラグ）と mh_pg2_（変数・区域の 中だけ）。
 */
import type { ScriptCtx } from '../../types';

/** クリア（STORY.md §5.6 F8）。クリア後 B の ものは ぜんぶ これの あと */
export const GAME_CLEAR = 'mh_game_clear';

/** その 日の 週の 番号（手合わせ所と おなじ: 日の 番号 ÷ 7 の 切りすて ＋ 1） */
export function weekOf(day: number): number {
  return Math.floor(day / 7) + 1;
}

/** 日の 番号を まぜる（となりの 日で おなじ もんだいに ならない ように） */
export function dayHash(day: number): number {
  let h = (day * 2654435761) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return h >>> 0;
}

/** いまの 週（ゲームの とけい なら その 日、ほんものの 時計 なら 日付） */
export function weekNow(s: ScriptCtx): number {
  return weekOf(s.clock().day);
}

/** 週に 1 回の しょうぶ: この 週に もう 勝ったか（変数に 勝った 週を 入れて おく） */
export function wonThisWeek(s: ScriptCtx, v: string): boolean {
  return s.getVar(v) === weekNow(s);
}

/** しるべ守の 本気に はじめて 勝った（しるべ守の id。例 mh_pg_leader_hishi） */
export const leaderFlag = (id: string): string => `mh_pg_leader_${id}`;
/** しるべ守の 本気に 勝った 週 */
export const leaderWeekVar = (id: string): string => `mh_pg2_lw_${id}`;
/** 四方守・院長の 再戦に はじめて 勝った（kochi・hizakari・irihi・hokushin・kuga） */
export const shihoFlag = (id: string): string => `mh_pg_rematch_${id}`;
/** 四方守・院長の 再戦に 勝った 週 */
export const shihoWeekVar = (id: string): string => `mh_pg2_sw_${id}`;

export const PG2 = {
  /** 5 にん れんせん（その 週に 四方守 4 にんと 院長に 勝った あと）を はじめて ぬいた */
  gauntlet: 'mh_pg_gauntlet',
  /** ケイの 毎週の 勝負に はじめて 勝った */
  keiWeekly: 'mh_pg_kei_weekly',
  /** ホシヨミを つかまえた */
  hoshiyomiCaught: 'mh_hoshiyomi_caught',
  /** ホシヨミに はじめて であった（にげられた） */
  hoshiyomiMet: 'mh_pg_hoshiyomi_met',
  /** 霧守ウスズミに はじめて はなした */
  usuzumiMet: 'mh_pg_usuzumi_met',
  /** ニジミに はじめて はなした */
  nijimiMet: 'mh_pg_nijimi_met',
  /** きりの ランタン（依頼 mh_q59c）を ひろった */
  lanternFound: 'mh_pg_lantern_found',
} as const;

/** 変数（数） */
export const PG2V = {
  /** 5 にん れんせんを ぬいた 週 */
  gauntletWeek: 'mh_pg2_gauntlet_week',
  /** ケイに 勝った 週 */
  keiWeek: 'mh_pg2_kei_week',
  /** ケイに 勝った 回数（STORY.md §5.8。ケイの ことばが すこし かわる） */
  keiWins: 'mh_kei_wins',
  /** なぞなぞに こたえた 日（日の 番号 ＋ 1。0 は まだ） */
  riddleDay: 'mh_pg2_riddle_day',
  /** なぞなぞに あたった 回数 */
  riddleWins: 'mh_pg2_riddle_wins',
  /** ホシヨミ: であった 回数（うろつく 場所が 1 つ すすむ） */
  hoshiCount: 'mh_pg2_hoshi_n',
  /** ホシヨミ: のこりの HP ＋ 1（0 は まんたん） */
  hoshiHp: 'mh_pg2_hoshi_hp',
  /** ホシヨミ: 状態異常（STATUS_CODES の 番号。0 は なし）と ねむりの のこり */
  hoshiStatus: 'mh_pg2_hoshi_st',
  hoshiSleep: 'mh_pg2_hoshi_slp',
  /** ホシヨミ: たおした 日 ＋ 1（その 日は もう でない） */
  hoshiRest: 'mh_pg2_hoshi_rest',
} as const;

/** 依頼の id（STORY.md §7 Q59 きりもりの しごと を 4 つの 小さな 依頼に） */
export const QPG = {
  /** ぬりての けじめ（たたかい） */
  grunt: 'mh_q59a',
  /** イトへの ふみ（とどけ） */
  letter: 'mh_q59b',
  /** なくした ランタン（さがし） */
  lantern: 'mh_q59c',
  /** よはくの ばしょ（たんけん） */
  survey: 'mh_q59d',
} as const;
