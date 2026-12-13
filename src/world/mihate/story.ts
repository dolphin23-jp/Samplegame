/**
 * ミハテ（本編）の 物語の フラグ・変数・小さな 道具だて（docs/v2/STORY.md §5・§11.31）。
 * 区域の ファイルは フラグの 文字を 直接 書かずに MH_FLAGS の 名前で 書く（ほかの 区域からも 読む）。
 * ここは world/maps・world/trainers・world/index を import しない（循環を さける）。
 */
import { addLandmark } from '../../game/explore';
import type { ScriptCtx } from '../types';

export const MH_FLAGS = {
  // ---- 序章（§5.1）
  /** オープニング（名前・むずかしさ） */
  introDone: 'mh_intro_done',
  /** 合格の 手紙を 読んだ */
  letterRead: 'mh_letter_read',
  /** 家の 前で ハコベと 会った */
  metHakobe: 'mh_met_hakobe',
  /** 集会所で 最初の 1 匹 */
  gotStarter: 'mh_got_starter',
  /** ケイと 勝負 1（勝っても 負けても） */
  kei1: 'mh_kei1_done',
  /** 干潟に はじめて 出た（ハコベの 説明） */
  flatsIntro: 'mh_flats_intro',
  /** 干潟の しるべぐい（西・東） */
  stakeW: 'mh_stake_w',
  stakeE: 'mh_stake_e',
  /** ぬかれた くいと 白い 丸を 見て、潮が みちた */
  stakeMissing: 'mh_stake_missing',
  /** ナガメへの 報告（干潟の 地図が ごうかく） */
  prologueSurvey: 'mh_prologue_survey',
  /** おばあちゃんの はりばこ */
  gotCompass: 'mh_got_compass',
  /** 村を 出た（ハコベが 先に 行く） */
  leftVillage: 'mh_left_village',
  // ---- しおかぜみち（§11.11・§11.31）
  /** おかの 上から モトイを 見た */
  sawMotoi: 'mh_saw_motoi',
  /** くすりを くれる むすめ */
  giftSokusen1: 'mh_gift_sokusen1',
  // ---- 第1幕（§5.2）
  /** モトイに 着いた */
  arrivedMotoi: 'mh_arrived_motoi',
  /** 入院式（ナタ・腕章） */
  initiated: 'mh_initiated',
  /** 依頼板の 練習（フセン） */
  questTutorial: 'mh_quest_tutorial',
  /** 依頼 Q01: 夜の しおだまりの 光る 子を 見た */
  sawTidelight: 'mh_saw_tidelight',
  /** 依頼 Q04: フセンの お礼を 聞いた */
  /** ハテナシの 区域で ヨハク団の できごとが あった（ほかの 区域の ファイルが 立てる） */
  incHatenashi: 'mh_inc_hatenashi',
  /** ワダチの しるべ守が もどった（ほかの 区域の ファイルが 立てる） */
  abumiBack: 'mh_abumi_back',
  // ---- 第1幕の おわり（§5.2 A11・A12。モトイ）
  /** おおはしで ケイと 勝負 2（勝っても 負けても） */
  kei2Done: 'mh_kei2_done',
  /** ほうこくかい（院長から しるべの すず） */
  act1Report: 'mh_act1_report',
  /** しるべの すずを もらった */
  toolBell: 'mh_tool_bell',
  // ---- 中盤（§5.3。ヒトスジの わたし）
  /** むこうぎしが きりに きえた */
  watashiVanish: 'mh_watashi_vanish',
  /** ケイと 組んで ボカシ・ニジミに 勝った */
  vsBokashi1: 'mh_vs_bokashi1',
  /** むこうぎしの しるべいしを なおした（わたしが もどった） */
  midpointDone: 'mh_midpoint_done',
  // ---- 第2幕（§5.4）
  /** ヨツツジに 着いた */
  hub2Arrived: 'mh_hub2_arrived',
  // ---- 第2幕の おわり（§5.4 B6・B7。chuuban/act2end.ts）
  /** ヨツツジの ひろばで ケイ 3（姉の はなし） */
  kei3Done: 'mh_kei3_done',
  /** 院長が ヨツツジの ぶんしょで 北の とうげを ゆるした（きたの もん・きたのねみちの みはりが ひらく） */
  act2Report: 'mh_act2_report',
  /** もぐりめん・かざうけの ほ を うけとった ことを 院長の まえで たしかめた（道具は 6 つめの 届けで とどく） */
  toolDiveGlide: 'mh_tool_dive_glide',
  // ---- 第3幕（§5.5。noroshi/）
  /** ノロシに 着いた（C1） */
  hub3Arrived: 'mh_hub3_arrived',
} as const;

/** 変数（§5.8） */
export const MH_VARS = {
  /** 最初の 1 匹（0 くさ／1 ほのお／2 みず。体験版と おなじ 名前） */
  starter: 'starter',
  /** ケイに 勝った 回数 */
  keiWins: 'mh_kei_wins',
  /** てあわせじょで 勝ちぬいた 週（つぎの 週まで 挑めない） */
  dojoWeek: 'mh_dojo_week',
} as const;

/** 最初の 3 匹（docs/v2/STORY.md §9.1。くさ・ほのお・みず） */
export const MH_STARTERS: [string, string, string] = ['mebaku', 'hikoro', 'hariko'];

/** ケイは 主人公の 苦手な タイプを えらぶ（くさ → ほのお、ほのお → みず、みず → くさ） */
export function keiStarterIndex(playerIndex: number): number {
  return (playerIndex + 1) % 3;
}

/** ケイの 勝負の トレーナー id（_a: 主人公 くさ、_b: ほのお、_c: みず） */
export function keiTrainerId(base: string, playerIndex: number): string {
  return `${base}_${'abc'[Math.max(0, Math.min(2, playerIndex))]}`;
}

/** そくずちょう（もらうと めじるしを かきこめる。地図の 画面も これで ひらく） */
export const SOKUZUCHO = 'sokuzucho';

/**
 * めじるしを しらべた: そくずちょうを もっていれば 名所に のせる（はじめてなら「かきこんだ！」）。
 * 踏破率（docs/v2/FEATURES.md §10）に 数える。
 */
export async function landmark(s: ScriptCtx, id: string): Promise<void> {
  if (!s.has(SOKUZUCHO)) return;
  const first = await s.ext(({ game }) => addLandmark(game.save, id));
  if (!first) return;
  s.sfx('sparkle');
  await s.say('めじるしを そくずちょうに\nかきこんだ！');
}

/** 文を 順に 出す（名前つき） */
export async function lines(s: ScriptCtx, name: string | undefined, list: string[]): Promise<void> {
  for (const l of list) await s.say(l, name);
}
