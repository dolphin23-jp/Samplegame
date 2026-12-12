/**
 * 物語の全体で使う決まりごと（章をまたいで使うフラグ・最初の 3 匹・ライバルの手持ちの選び方）。
 * 章ごとのマップはここを読んで分岐する。
 */

/** 最初の 1 匹（くさ・ほのお・みず の順）。図鑑 No.1〜9 の 3 系統のたね */
export const STARTERS: [string, string, string] = ['ponha', 'hokuchi', 'pachahashi'];

/** ライバルは主人公の苦手なタイプを選ぶ（くさ → ほのお → みず → くさ） */
export function rivalStarterIndex(playerIndex: number): number {
  return (playerIndex + 1) % 3;
}

/** ライバルの勝負は主人公の選んだ 1 匹で変わる。トレーナー id は `${base}_${'abc'[var starter]}` */
export function rivalTrainerId(base: string, starterVar: number): string {
  return `${base}_${'abc'[Math.max(0, Math.min(2, starterVar))]}`;
}

/**
 * 章をまたいで使うフラグ（ここに書いた名前だけを、ほかの章から読んでよい）。
 * 試練の証は badge('b1')〜badge('b8')（ひこう・むし・いわ・でんき・みず・ほのお・ゴースト・ドラゴン）。
 */
export const FLAGS = {
  introDone: 'intro_done',
  gotStarter: 'got_starter',
  gotDex: 'got_dex',
  /** 1ばんどうろで ライバルと戦った */
  rival1: 'rival1_done',
  /** ミナト市で うしおボードをもらった（水の上を進める） */
  gotTideBoard: 'got_tide_board',
  /** シオサイ島で かぜのはねをもらった（そらをとぶ） */
  gotWindFeather: 'got_wind_feather',
  /** ホムラ島の ヨイヤミ団の基地を止めた */
  volcanoBaseCleared: 'volcano_base_cleared',
  /** 大遺跡で 天の橋が動き出した（アマツシマへ行ける） */
  bridgeOpen: 'bridge_open',
  /** 首領ユウナギを止めた */
  yunagiDefeated: 'yunagi_defeated',
  /** 空の王者に勝った（エンディング後） */
  gameClear: 'game_clear',
} as const;

/** 主人公の選んだ 1 匹の番号（0〜2）を入れる変数 */
export const VAR_STARTER = 'starter';
