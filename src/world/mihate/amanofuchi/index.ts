/**
 * 第3幕 東: あまのふち と かぜのぼりの どうじょう（docs/v2/WORLD.md §4.14、STORY.md §2.5・§3.9 トウゲ・§5.5）。
 * あまのふち（96×88。雲の うみの 上の 高原）→ イタダキむら（家 6）・てんの いただき・きりぶえの やぐら（3 かい）・
 * かぜのぼりの どうじょう。ノロシの ひがし（entry from_noroshi）から 入る。
 */
import type { MihateArea } from '../index';
import { AMANOFUCHI } from './field';
import { LM } from './flags';
import { AMANOFUCHI_PEAK } from './peak';
import { AMANOFUCHI_GOALS, AMANOFUCHI_QUESTS } from './quests';
import { KIRIBUE_TOWER } from './tower';
import { AMANOFUCHI_TRAINERS } from './trainers';
import { TRIAL_ITADAKI } from './trial';
import { ITADAKI, ITADAKI_ROOMS } from './village';

export const AMANOFUCHI_AREA: MihateArea = {
  id: 'amanofuchi',
  maps: [AMANOFUCHI, ITADAKI, ...ITADAKI_ROOMS, AMANOFUCHI_PEAK, ...KIRIBUE_TOWER, TRIAL_ITADAKI],
  trainers: AMANOFUCHI_TRAINERS,
  quests: AMANOFUCHI_QUESTS,
  goals: AMANOFUCHI_GOALS,
  landmarks: Object.values(LM),
};
