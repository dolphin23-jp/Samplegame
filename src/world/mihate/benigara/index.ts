/**
 * 第1幕 南: ベニガラだに と がけのぼりの 試練（docs/v2/WORLD.md §4.6、STORY.md §3.9・§5.2・§6）。
 * ベニガラだに（上の ふち → 3 つの 段 → 谷底）・ベニガラまち（家 5）・べにの こうどう（1F・B1）・がけのぼりの しれん。
 * 谷の 北は すすきみち（entry from_benigara_dani）、谷底の 西は しおかぜみちの 東の もん（entry from_benigara_dani）。
 */
import type { MihateArea } from '../index';
import { BENIGARA_DANI } from './canyon';
import { LM } from './flags';
import { MINE_1F, MINE_B1 } from './mine';
import { BENIGARA_GOALS, BENIGARA_QUESTS } from './quests';
import { BENIGARA, BENIGARA_ROOMS } from './town';
import { BENIGARA_TRAINERS } from './trainers';
import { TRIAL_BENIGARA } from './trial';

export const BENIGARA_AREA: MihateArea = {
  id: 'benigara',
  maps: [BENIGARA_DANI, BENIGARA, ...BENIGARA_ROOMS, MINE_1F, MINE_B1, TRIAL_BENIGARA],
  trainers: BENIGARA_TRAINERS,
  quests: BENIGARA_QUESTS,
  goals: BENIGARA_GOALS,
  landmarks: Object.values(LM),
};
