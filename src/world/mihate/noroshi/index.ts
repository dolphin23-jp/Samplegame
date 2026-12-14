/**
 * 第3幕の 入口: きりの とうげ（sokusen12）と ハブ3 ノロシ（docs/v2/WORLD.md §4.12、STORY.md §2.5・§5.5）。
 * ヨツツジの きたの もん → きりの とうげ → ノロシ（のろし台・ぜんせんじょ・みなと）。きたのねみち（sokusen11）からも 入れる。
 * ノロシから: みなとの さんばし → ミシラズの うみ（第3幕 西）、ひがし → あまのふち（第3幕 東）、きたの みさき → トオミじま（終章）。
 */
import type { MihateArea } from '../index';
import { LMN } from './flags';
import { NOROSHI_GOALS, NOROSHI_QUESTS } from './quests';
import { NOROSHI_ROOMS } from './rooms';
import { SOKUSEN12 } from './sokusen12';
import { NOROSHI } from './town';
import { NOROSHI_DOJO_TRAINERS, NOROSHI_TRAINERS } from './trainers';

export const NOROSHI_AREA: MihateArea = {
  id: 'noroshi',
  maps: [SOKUSEN12, NOROSHI, ...NOROSHI_ROOMS],
  trainers: [...NOROSHI_TRAINERS, ...NOROSHI_DOJO_TRAINERS],
  quests: NOROSHI_QUESTS,
  goals: NOROSHI_GOALS,
  landmarks: Object.values(LMN),
};
