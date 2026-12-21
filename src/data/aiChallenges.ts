/**
 * 「AI4 攻略チャレンジ」用の厳選難関対面データ（全 12 問）。
 * - 強化版 AI4（実エンジン 1 ターン先読み＋6×6 選出 v3）で 12〜16 戦テストし、0 勝だった対面だけを収録。
 * - 部門 A（selection）: 6→3 見せ合い選出から挑戦。AI4 選出では 0 勝だが、別選出で 75〜100% 勝てることが実証済み。
 * - 部門 B（battle）: 同一 3v3 固定パズル。AI4 は 0 勝 16 敗だが長期戦・惜敗が多く、人間のプレイングで捲れる余地が大きい。
 * - 相手 6 体の型・もちもの・技・選出は試合前の説明文に一切記載せず、100% フェアなブラインド条件で検証できる。
 */
import { ALL_RANKED_TEAMS, type RankedOpponentTeam } from './rankedTeams';

export type AiChallengeCategory = 'selection' | 'battle';

export interface AiChallengeEntry {
  id: string;
  category: AiChallengeCategory;
  title: string;
  playerTeamId: string;
  oppTeamId: string;
  /** 部門 B のみ: AI4 が 0 勝 16 敗した正確な自軍 3 体インデックス（[先発, 2番手, 3番手]） */
  fixedPlayerPick?: readonly [number, number, number];
  /** 部門 B のみ: AI4 相手側が選出した正確な 3 体インデックス（[先発, 2番手, 3番手]） */
  fixedCpuPick?: readonly [number, number, number];
  /** 事前検証での AI4 成績サマリー */
  ai4Record: string;
  /** ネタバレなしで挑戦の狙いだけを伝える概要 */
  summary: string;
}

export const AI4_CHALLENGES: readonly AiChallengeEntry[] = [
  // ============================================================ 部門 A: 6→3 選出攻略（6 問）
  {
    id: 'sel_tr_bulk',
    category: 'selection',
    title: 'A1. トリル軸の崩し枠見極め（セキヒメトリル）',
    playerTeamId: 'sample_switch_tr',
    oppTeamId: 'ld_new_era_bulk_07',
    ai4Record: 'AI4 選出: 0勝12敗（別選出で 100% 勝利実証）',
    summary: 'AI4 は重装サイクル相手に決め手を欠く 3 体を選んで 0 勝 12 敗。相手 6 体を見て「本当に通すべき崩し枠」を選出できるか。',
  },
  {
    id: 'sel_wall_tr',
    category: 'selection',
    title: 'A2. 壁積みリレーの先発＆エース選択（かぜよみ壁）',
    playerTeamId: 'sample_wind_wall',
    oppTeamId: 'dsc_g1_0266',
    ai4Record: 'AI4 選出: 0勝12敗（別選出で 88% 勝利実証）',
    summary: 'AI4 はテンプレ通りの壁先発＋エース選出で切り返されて 0 勝 12 敗。相手の並びから逆算して初手とエースを組み替えよう。',
  },
  {
    id: 'sel_frost_contrary',
    category: 'selection',
    title: 'A3. 雪しもやけ軸の対高火力選出（ルリバナ軸）',
    playerTeamId: 'sample_frost_venom',
    oppTeamId: 'sample_contrary_sniper',
    ai4Record: 'AI4 選出: 0勝12敗（別選出で 88% 勝利実証）',
    summary: 'AI4 は雪パッケージに固執して押し切られ 0 勝 12 敗。相手の高火力アタッカー群に刺さる補完枠・先発の選び方が鍵。',
  },
  {
    id: 'sel_skill_bulk',
    category: 'selection',
    title: 'A4. 積み＆連撃の突破口選び（太鼓ノブスマ軸）',
    playerTeamId: 'sample_skilllink_smash',
    oppTeamId: 'dsc_g1_0196',
    ai4Record: 'AI4 選出: 0勝12敗（別選出で 88% 勝利実証）',
    summary: 'AI4 の選んだ積みエース構成は相手のクッション群に止められ 0 勝 12 敗。役割破壊と切り返しを両立する 3 体を組み立てよう。',
  },
  {
    id: 'sel_grav_pivot',
    category: 'selection',
    title: 'A5. 重力ギミック発動の見極め（重力バンジャク軸）',
    playerTeamId: 'sample_gravity_tundra',
    oppTeamId: 'dsc_g2_0141',
    ai4Record: 'AI4 選出: 0勝12敗（別選出で 75% 勝利実証）',
    summary: 'AI4 は重力始動役を切って対面選出に逃げて 0 勝 12 敗。高速サイクルに対してギミックを通す選出プランを試そう。',
  },
  {
    id: 'sel_big6_volt',
    category: 'selection',
    title: 'A6. 王道 BIG6 の対サイクル選出（旧BIG6）',
    playerTeamId: 'sample_big6',
    oppTeamId: 'ld_voltturn_35',
    ai4Record: 'AI4 選出: 0勝12敗（別選出で 75% 勝利実証）',
    summary: 'AI4 は対面操作サイクルに主導権を握られ 0 勝 12 敗。初手圧とクッションの役割分担を見直して流れを奪い返そう。',
  },

  // ============================================================ 部門 B: 3v3 純バトル攻略パズル（6 問）
  {
    id: 'bat_contrary_stan',
    category: 'battle',
    title: 'B1. 18ターン惜敗サイクル攻略（あまのじゃく軸 3v3）',
    playerTeamId: 'sample_contrary_sniper',
    oppTeamId: 'ld_stan_11',
    fixedPlayerPick: [1, 4, 5],
    fixedCpuPick: [2, 1, 4],
    ai4Record: 'AI4: 0勝16敗（平均 17.8T / 相手残数 1.94 / 惜敗 5 回）',
    summary: 'AI4 は 16 戦中 5 回もラスト 1 体まで追い詰めながら勝ち切れず 0 勝。終盤の詰め筋温存・クッション切り・交代読みで覆せるか。',
  },
  {
    id: 'bat_prank_good',
    category: 'battle',
    title: 'B2. 24ターン泥沼ロングゲーム（ポイヒサソリオン 3v3）',
    playerTeamId: 'sample_prankster_sasorion',
    oppTeamId: 'dsc_g3_0051',
    fixedPlayerPick: [4, 1, 3],
    fixedCpuPick: [2, 1, 5],
    ai4Record: 'AI4: 0勝16敗（平均 24.1T / 相手平均残HP 0.78 / 惜敗 2 回）',
    summary: '平均 24 ターン・相手残 HP 合計 0.78 の紙一重の長期戦で AI4 が 0 勝 16 敗。ポイヒ＆再生力の HP 管理と剣舞タイミングが勝敗を分ける。',
  },
  {
    id: 'bat_kumoei_shinkai',
    category: 'battle',
    title: 'B3. 17ターン重火力ミラー勝負（バクガン＆アオガネ 3v3）',
    playerTeamId: 'sample_contrary_kumoei',
    oppTeamId: 'sample_shinkaiou_fuyugane',
    fixedPlayerPick: [3, 4, 5],
    fixedCpuPick: [0, 3, 4],
    ai4Record: 'AI4: 0勝16敗（平均 17.3T / 相手平均残HP 0.75 / 惜敗 2 回）',
    summary: '相手平均残 HP わずか 0.75 まで削りながら AI4 は 0 勝 16 敗。初手対面から相手エースの積みをどう許さず削り切るかが勝負。',
  },
  {
    id: 'bat_frost_hazard',
    category: 'battle',
    title: 'B4. 22ターン設置＆サイクル耐え抜き（雪＆毒氷 3v3）',
    playerTeamId: 'sample_frost_venom',
    oppTeamId: 'dsc_g3_0015',
    fixedPlayerPick: [3, 4, 5],
    fixedCpuPick: [3, 1, 4],
    ai4Record: 'AI4: 0勝16敗（平均 21.8T / 惜敗 1 回 / R1960 強豪）',
    summary: 'R1960 強豪との 22 ターン長期戦で AI4 がジリ貧 0 勝 16 敗。交代回数の最適化とエースへの無傷着地（死に出し）で突破口を開こう。',
  },
  {
    id: 'bat_psychic_pivot',
    category: 'battle',
    title: 'B5. 短期決戦の高速読み合い（オボロ＆アケミコ 3v3）',
    playerTeamId: 'sample_psychic_mahoroba',
    oppTeamId: 'dsc_g2_0141',
    fixedPlayerPick: [2, 3, 4],
    fixedCpuPick: [3, 1, 2],
    ai4Record: 'AI4: 0勝16敗（平均 10.6T / R1940 高速サイクル）',
    summary: '紙一重の火力＆素早さ勝負で AI4 は 0 勝 16 敗。実測ダメージや行動順から相手の型を読み切り、1 手先の交代読みを決めよう。',
  },
  {
    id: 'bat_sand_shinkai',
    category: 'battle',
    title: 'B6. 10ターン対面突破パズル（砂スナハヤテ＆バクガン 3v3）',
    playerTeamId: 'sample_sand_antimeta',
    oppTeamId: 'dsc_g1_0157',
    fixedPlayerPick: [2, 4, 5],
    fixedCpuPick: [5, 0, 1],
    ai4Record: 'AI4: 0勝16敗（平均 9.7T / 相手残HP 1.03 / R1950）',
    summary: 'R1950 構築に対し AI4 は先発の削り合いから噛み合わず 0 勝 16 敗。誰を切り、誰に先制・高火力の役割を残すか 2 手先から逆算しよう。',
  },
];

export interface ResolvedAiChallenge {
  entry: AiChallengeEntry;
  playerTeam: RankedOpponentTeam;
  oppTeam: RankedOpponentTeam;
}

/** チャレンジ定義から双方の RankedOpponentTeam 実体を解決する */
export function resolveAiChallenge(entry: AiChallengeEntry): ResolvedAiChallenge | null {
  const playerTeam = ALL_RANKED_TEAMS.find((t) => t.id === entry.playerTeamId);
  const oppTeam = ALL_RANKED_TEAMS.find((t) => t.id === entry.oppTeamId);
  if (!playerTeam || !oppTeam) return null;
  return { entry, playerTeam, oppTeam };
}
