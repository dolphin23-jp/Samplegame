/**
 * 第3幕の おわり（C5〜C10。docs/v2/STORY.md §2.5・§5.5）の フラグと 名所の id。
 * 物語の 大きな フラグ（mh_tsuzuri_defect など）は §5.5 の 表の なまえ。できごとの 中だけで つかう ものは mh_cl_ の 頭。
 * 終章（トオミじま）は mh_toomi_revealed を 入口の 条件に する。
 */
import type { ScriptCtx } from '../../types';

export const CL = {
  /** C5 ツヅリの 寝返り（のろし台 3 かい・よる・証 7。ボカシ 2 → 素顔。うらにっしの うつし） */
  tsuzuriDefect: 'mh_tsuzuri_defect',
  /** C6 ケイ 4（ノロシ。C5 の あと） */
  kei4Done: 'mh_kei4_done',
  /** C7 の まえ: ハコベが「院長が よんでる」（証 8 ＋ C6）。モトイの 院の 地下への かいだんが ひらく */
  archiveCalled: 'mh_archive_called',
  /** C7 ふうじ しょこ（院長が 封を あける） */
  archiveOpen: 'mh_archive_open',
  /** C8 霧の主の 暴走（カスレが きりぶえを ふき、ノロシが 霧に のまれる。きりの ね への かべが ひらく） */
  noroshiFog: 'mh_noroshi_fog',
  /** C8 霧の ノロシに もどって ハコベ・ツヅリと はなした */
  fogArrive: 'mh_cl_fog_arrive',
  /** C9 きりの ね に はじめて 入った */
  kiriEnter: 'mh_cl_kiri_enter',
  /** C9 タッグ（ハコベと 組んで カスレ・ニジミ） */
  tag3Done: 'mh_tag3_done',
  /** C9 ツヅリが きりぶえを こわした（霧の主が あらわれる） */
  fluteBroken: 'mh_cl_flute_broken',
  /** C9 霧の主が しずまった（たおしても つかまえても） */
  kiriCalmed: 'mh_kiri_calmed',
  /** C9 霧の主を つかまえた */
  kiriCaught: 'mh_kiri_caught',
  /** 霧が はれた ノロシに もどった（のろしに 火が もどる） */
  fogLifted: 'mh_cl_fog_lifted',
  /** C10 北の 岬の 霧が はれ、トオミじまへの どてみちが あらわれた */
  toomiRevealed: 'mh_toomi_revealed',
  /** きりの ね の まよい霧で はじめて もどされた */
  kiriFog: 'mh_cl_kiri_fog',
  /** きりの ね の いしぶみ（伝承 #23）を よんだ */
  kiriStone: 'mh_cl_kiri_stone',
  /** ふうじ しょこの 封印記録（伝承 #29）を よんだ */
  sealRecord: 'mh_cl_seal_record',
} as const;

/** 名所（踏破率） */
export const LMC = {
  /** ふうじ しょこの 封の はこ */
  archive: 'mh_lm_fuuji_shoko',
  /** きりの ね の いしぶみ（伝承 #23） */
  kiriStone: 'mh_lm_kiri_ishibumi',
} as const;

/** ノロシが いま 霧に のまれて いるか（C8 から 霧の主が しずまる まで） */
export function fogNow(s: ScriptCtx): boolean {
  return s.flag(CL.noroshiFog) && !s.flag(CL.kiriCalmed);
}

/** 霧の主（STORY.md §9 の kiri_lord） */
export const KIRI_LORD = 'hitoyojima';
export const KIRI_LORD_LEVEL = 65;
