/**
 * 第2幕 西「イサゴの うみ」（docs/v2/STORY.md §5.4、WORLD.md §4.9）。しるべもり ヤスリ（はがね）。
 *  - かれのみち（ヨツツジの にしもん から）→ イサゴの うみ（ひると よるで みちが かわる すなの うみ）→ フイゴ（かじやの まち）
 *  - うもれた かんそくじょ（幹部 ニジミ・きたさしいし・伝承 #14）→ フイゴの おおじしゃく（Q40）→ はりの とけいだい（2 かい）
 *  - すなぞこみち（イサゴの 南）→ ソコゾラの もん（`sokozora_gate`。べつの 区域）
 */
import type { MihateArea } from '../index';
import { BURIED_ROOM } from './buried';
import { LM } from './flags';
import { FUIGO, FUIGO_ROOMS } from './fuigo';
import { ISAGO } from './isago';
import { OBS_1F, OBS_B1 } from './observatory';
import { ISAGO_GOALS, ISAGO_QUESTS } from './quests';
import { SOKUSEN8 } from './sokusen8';
import { SOKUSEN9 } from './sokusen9';
import { ISAGO_TRAINERS } from './trainers';
import { TRIAL_FUIGO_1F, TRIAL_FUIGO_2F } from './trial';

export const ISAGO_AREA: MihateArea = {
  id: 'isago',
  maps: [SOKUSEN8, ISAGO, BURIED_ROOM, FUIGO, ...FUIGO_ROOMS, OBS_1F, OBS_B1, TRIAL_FUIGO_1F, TRIAL_FUIGO_2F, SOKUSEN9],
  trainers: ISAGO_TRAINERS,
  quests: ISAGO_QUESTS,
  goals: ISAGO_GOALS,
  landmarks: Object.values(LM),
};
