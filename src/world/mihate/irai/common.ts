/**
 * 依頼の のこり（docs/v2/STORY.md §7）で つかう 小さな 道具だて。
 * 物語の 依頼（story）は 頼む 人の ふだんの 会話を つつむ（postgame2/patch.ts の wrap）ので、受ける・ほうこくは ここで 書く。
 */
import type { NpcObj, ScriptCtx } from '../../types';

/** 依頼の id */
export const QI = {
  q02: 'mh_q02', q03: 'mh_q03', q09: 'mh_q09', q10: 'mh_q10', q11: 'mh_q11', q13: 'mh_q13', q14: 'mh_q14',
  q24: 'mh_q24', q34: 'mh_q34', q35: 'mh_q35', q37: 'mh_q37', q58: 'mh_q58',
} as const;

/** 依頼の フラグ（区域の 中だけ。mh_qi_ の 頭） */
export const QF = {
  /** Q02 しおあなの おくを しらべた */
  q02Oku: 'mh_qi_q02_oku',
  /** Q03 はりばこの 4 段 */
  q03s1: 'mh_qi_q03_s1', q03s2: 'mh_qi_q03_s2', q03s3: 'mh_qi_q03_s3',
  /** Q03 の ほうび: はりばこが ひかる（霧の 中の かくれた 道具が 見える。overworld/fieldRender.ts） */
  haribakoGlow: 'mh_haribako_hikari',
  /** Q10 あめの すいろで うたう こを 見つけた */
  q10Found: 'mh_qi_q10_found',
  /** Q11 とうだいの ひかりの さきの こいわ */
  q11Found: 'mh_qi_q11_found',
  /** Q13 ツヅリの へやを あけた */
  q13Room: 'mh_qi_q13_room',
  /** Q14 よいちの まぼろしの しな 3 つ */
  q14a: 'mh_qi_q14_a', q14b: 'mh_qi_q14_b', q14c: 'mh_qi_q14_c',
  /** Q34 きゃらばんの 3 戦 */
  q34s1: 'mh_qi_q34_s1', q34s2: 'mh_qi_q34_s2', q34s3: 'mh_qi_q34_s3',
  /** Q34 の ほうび: ノロシの みなとに 隊商の 店 */
  caravanShop: 'mh_caravan_noroshi',
  /** Q35 の ほうこくが すんだ（ハコベは まきばから 旅へ もどる） */
  q35Done: 'mh_qi_q35_done',
  /** Q37 よっつの ふしぎ */
  q37nw: 'mh_qi_q37_nw', q37ne: 'mh_qi_q37_ne', q37sw: 'mh_qi_q37_sw', q37se: 'mh_qi_q37_se',
} as const;

/** Q14 で さいごに 買った ばん（game/clock.ts の nightOf ＋ 1。0 は まだ 買って いない） */
export const Q14_DAY_VAR = 'mh_qi_q14_day';

/**
 * 物語の 依頼を 頼む ことばの あとの はい／いいえ。はいなら true（受けるのは よぶ がわで s.questStart(QI.qNN)。
 * tests/mihateAudit.test.ts が 台本の questStart・questClaim の 依頼の id を 読むので、id は その場に 書く）
 */
export async function askTake(s: ScriptCtx, title: string): Promise<boolean> {
  return s.yesno(`いらい「${title}」を\nひきうけますか？`);
}

/** 名前つきで 何行も しゃべる */
export async function lines(s: ScriptCtx, name: string, list: readonly string[]): Promise<void> {
  for (const l of list) await s.say(l, name);
}

/** 町の 人（パッチで 足す 人） */
export function npc(id: string, x: number, y: number, sprite: string, opts: Partial<NpcObj> = {}): NpcObj {
  return { kind: 'npc', id, x, y, sprite, facing: 'down', move: 'still', ...opts };
}
