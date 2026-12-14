/**
 * 第2幕 東: ネユキの もり と こおりあなの 試練（docs/v2/WORLD.md §4.10、STORY.md §3.9・§5.4・§6）。
 * しらかばみち → ネユキの もり（88×88）→ シラカバむら（家 5・小屋 2）・こおりの みずうみ・こおりあなの しれん・きたのねみち（南の ぶん）。
 * ヨツツジの ひがしの もん（entry from_sokusen10）から 入る。
 */
import type { MihateArea } from '../index';
import { LM } from './flags';
import { NEYUKI } from './forest';
import { NEYUKI_LAKE } from './lake';
import { NEYUKI_GOALS, NEYUKI_QUESTS } from './quests';
import { SOKUSEN10 } from './sokusen10';
import { SOKUSEN11 } from './sokusen11';
import { SHIRAKABA, SHIRAKABA_ROOMS } from './town';
import { NEYUKI_TRAINERS } from './trainers';
import { TRIAL_SHIRAKABA } from './trial';

export const NEYUKI_AREA: MihateArea = {
  id: 'neyuki',
  maps: [SOKUSEN10, NEYUKI, SHIRAKABA, ...SHIRAKABA_ROOMS, NEYUKI_LAKE, TRIAL_SHIRAKABA, SOKUSEN11],
  trainers: NEYUKI_TRAINERS,
  quests: NEYUKI_QUESTS,
  goals: NEYUKI_GOALS,
  landmarks: Object.values(LM),
};
