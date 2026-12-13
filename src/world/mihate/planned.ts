/**
 * まだ データの ない 種族の かわり（量産の あいだ だけ）。
 * 区域を つくる 人は、MONSTERS.md で きまった 種族を `sp('dokumi', 'komai')` の ように 書く。
 * その 種族が src/data に 入ったら、なにも しなくても 本物に かわる（かわりは もう つかわれない）。
 * ぜんぶ そろったら（MIHATE_COMPLETE）この ファイルごと けして、id を じかに 書く。
 */
import { SPECIES } from '../../data/species';

/** id の 種族が あれば id、なければ standIn（standIn は いま ある 種族） */
export function sp(id: string, standIn: string): string {
  return SPECIES[id] ? id : standIn;
}

/** まだ かわりを つかっている id（テスト・しらべ用） */
export function plannedMissing(ids: readonly string[]): string[] {
  return ids.filter((id) => !SPECIES[id]);
}
