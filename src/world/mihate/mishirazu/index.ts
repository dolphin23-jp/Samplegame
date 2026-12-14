/**
 * 第3幕 西: ミシラズの うみ（きりの うみ）と ミツケじま（docs/v2/WORLD.md §4.13、STORY.md §3.9 オトギ・§5.5）。
 * ノロシの ふなつき（noroshi → `from_noroshi`）から きりの うみへ。ブイの みち・みちあかりの みち・うみの そこ の 3 つの わたりかた、
 * 時間の 窓で あらわれる ときの しま（あさ・かがみ・よる）と ときの もん、ニジミの まぼろしの めいろ、
 * ミツケじまの よりあい（かきかたを えらぶ）、おとぎの にわ（試練）。うつろいじまは かたち だけ。きりの ね（C9）は ../climax/kirinone.ts。
 */
import type { MihateArea } from '../index';
import { LM } from './flags';
import { KIRI_NO_NE } from '../climax/kirinone';
import { MISHIRAZU_ASA, MISHIRAZU_FLOOR, MISHIRAZU_YORU, UTSUROI_ISLE } from './isles';
import { KAGAMI_ISLE } from './kagami';
import { MISHIRAZU_GOALS, MISHIRAZU_QUESTS } from './quests';
import { MISHIRAZU } from './sea';
import { MISHIRAZU_TRAINERS } from './trainers';
import { TRIAL_MITSUKE } from './trial';
import { MITSUKE, MITSUKE_ROOMS } from './village';

export const MISHIRAZU_AREA: MihateArea = {
  id: 'mishirazu',
  maps: [MISHIRAZU, MISHIRAZU_FLOOR, MITSUKE, ...MITSUKE_ROOMS, MISHIRAZU_ASA, MISHIRAZU_YORU, KAGAMI_ISLE, TRIAL_MITSUKE, UTSUROI_ISLE, KIRI_NO_NE],
  trainers: MISHIRAZU_TRAINERS,
  quests: MISHIRAZU_QUESTS,
  goals: MISHIRAZU_GOALS,
  landmarks: Object.values(LM),
};
