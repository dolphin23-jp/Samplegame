/**
 * つぎの 目あての 組（docs/v2/STORY.md §2: 第1幕の 3 つの 区域は 好きな 順に まわる）。
 * 区域ごとの 目あての 並びを「前の 目あてが おわったら 出る」組に する。おなじ 組の 区域どうしは
 * メニューと 地図に いっしょに 並ぶので、どの 区域から まわっても その 区域の いまの 目あてが 見える。
 */
import type { GoalDef } from '../../game/quests';

/** 第1幕（南の 3 区域）の 組 */
export const ACT1_GROUP = 'act1';

/** 並びを 組に する（2 つめ からは 1 つ前の until が なりたって いる ときだけ 出る） */
export function chainGoals(group: string, goals: readonly GoalDef[]): GoalDef[] {
  return goals.map((g, i) => {
    if (i === 0) return { ...g, group };
    const prev = goals[i - 1].until;
    return { ...g, group, when: g.when ? { all: [prev, g.when] } : prev };
  });
}
