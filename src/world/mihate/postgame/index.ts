/**
 * クリア後 A（docs/v2/STORY.md §2.8・§5.7 Z1〜Z3、WORLD.md §4.16）。
 * Z1 モトイの いんちょうしつで クガから くうろの ゆるしぶみ → Z2 てんそくぎの まの うえから 雲の通い路 → 空路の門（門番アマノセキ）
 * → Z3 そらの みなと（ソラツギ地方。何年も あと）→ きょうどう けんきゅうじょの ツクモはかせ・そらの おうじゃ。
 * てんそくぎの まの 出口・くもの かべ・そらの ふなのりは tensoku/floors.ts に ある（この 区域の フラグで でる）。
 */
import type { GoalDef } from '../../../game/quests';
import type { MihateArea } from '../index';
import { TE } from '../tensoku/flags';
import { LM, PG } from './flags';
import { KAYOIJI_MAPS } from './kayoiji';
import { SORATSUGI_MAPS } from './soratsugi';
import { POSTGAME_TRAINERS } from './trainers';

/** つぎの 目あて（クリア → Z3） */
export const POSTGAME_GOALS: GoalDef[] = [
  { when: { flag: TE.gameClear }, until: { flag: PG.kuuroPass }, text: 'モトイの そくずいんで いんちょうに あう', target: 'motoi_institute_2f' },
  { when: { flag: PG.kuuroPass }, until: { flag: PG.gatekeeperDone }, text: 'てんそくの とうの うえから くもの かよいじへ', target: 'kayoiji_gate' },
  { when: { flag: PG.gatekeeperDone }, until: { flag: PG.soratsugiArrived }, text: 'くうろの もんの むこうへ', target: 'sora_no_minato' },
  { when: { flag: PG.soratsugiArrived }, until: { flag: PG.tsukumoMet }, text: 'アマツシマの きょうどう けんきゅうじょへ', target: 'sg_amatsushima_lab' },
  { when: { flag: PG.tsukumoMet }, until: { flag: PG.oujaWon }, text: 'てんくうの とうの うえの そらの おうじゃ', target: 'sg_sky_tower_top' },
];

export const POSTGAME_AREA: MihateArea = {
  id: 'postgame',
  maps: [...KAYOIJI_MAPS, ...SORATSUGI_MAPS],
  trainers: POSTGAME_TRAINERS,
  goals: POSTGAME_GOALS,
  landmarks: Object.values(LM),
};
