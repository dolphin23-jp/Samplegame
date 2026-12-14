/**
 * 量産の あいだ、まだ データの ない 種族の かわりを つかう ための しくみ だった もの。
 * いまは 本編の 種族が ぜんぶ src/data に あるので（MIHATE_COMPLETE）、かわりは もう つかわない:
 * sp(id, もとの かわり) は いつも id を かえす（2 つめは 書いた ときの きろく だけ）。
 * よぶ ところは 区域の 出現表・トレーナーの 行（レベルの 調整と おなじ 行）なので、調整が おちついたら
 * id を じかに 書いて この ファイルを けす。tests/mihateLooseEnds.test.ts が ソースの sp() の id が
 * どれも SPECIES に あり、かわりが どこにも 出ない ことを たしかめる。
 */
import { SPECIES } from '../../data/species';

/** 種族の id（かわりは もう つかわない。2 つめの ひきすうは むかしの かわりの きろく） */
export function sp(id: string, _formerStandIn?: string): string {
  return id;
}

/** SPECIES に まだ ない id（テスト・しらべ用。いまは いつも から） */
export function plannedMissing(ids: readonly string[]): string[] {
  return ids.filter((id) => !SPECIES[id]);
}
