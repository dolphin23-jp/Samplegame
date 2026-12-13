/**
 * 第2幕 南: ソコゾラ（地底の 結晶の 町）と ほしよみの まど（docs/v2/WORLD.md §4.11、STORY.md §3.9・§5.4）。
 * いりぐちどう（だんだんざかの ほらあな から）→ ソコゾラ（家 4・いこいの いえ・みせ）→ ほしぞこの ほら（光の すじの 謎・
 * ボカシの できごと）・ちていこ（と 湖の そこ）・ほしよみの まど（試練）。
 * いりぐちどうの にしは 9ばん そくせん（まだ ない。すなで うまった とおりみち と entry from_sokusen9 だけ）。
 */
import type { MihateArea } from '../index';
import { SOKOZORA_DEEP } from './deep';
import { LM } from './flags';
import { SOKOZORA_GATE } from './gate';
import { SOKOZORA_LAKE, SOKOZORA_LAKE_BOTTOM } from './lake';
import { SOKOZORA_GOALS, SOKOZORA_QUESTS } from './quests';
import { SOKOZORA, SOKOZORA_ROOMS } from './town';
import { SOKOZORA_TRAINERS } from './trainers';
import { TRIAL_SOKOZORA } from './trial';

export const SOKOZORA_AREA: MihateArea = {
  id: 'sokozora',
  maps: [SOKOZORA_GATE, SOKOZORA, ...SOKOZORA_ROOMS, SOKOZORA_DEEP, SOKOZORA_LAKE, SOKOZORA_LAKE_BOTTOM, TRIAL_SOKOZORA],
  trainers: SOKOZORA_TRAINERS,
  quests: SOKOZORA_QUESTS,
  goals: SOKOZORA_GOALS,
  landmarks: Object.values(LM),
};
