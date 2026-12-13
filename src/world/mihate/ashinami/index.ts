/**
 * 第1幕 西: アシナミしつげん と タカユカの 試練（docs/v2/STORY.md §3.9、WORLD.md §4.4）。
 * つつみみち（モトイの 西）→ アシナミしつげん → タカユカむら（高い 床の 家 5）→ くすりの ぬまぞの、
 * しずみ みはりとう（1F・2F・B1）、と ひがたみち（南の 浜。東は ニイハリ）。
 * しつげんと ひがたみちは 潮と 水位で 道が かわる（MapDef.tides。game/tide.ts）。
 */
import type { MihateArea } from '../index';
import { LM } from './flags';
import { ASHINAMI } from './marsh';
import { ASHINAMI_GOALS, ASHINAMI_QUESTS } from './quests';
import { SOKUSEN2, SOKUSEN3 } from './routes';
import { TAKAYUKA, TAKAYUKA_ROOMS } from './takayuka';
import { TOWER_MAPS } from './tower';
import { ASHINAMI_TRAINERS } from './trainers';
import { TRIAL_TAKAYUKA } from './trial';

export const ASHINAMI_AREA: MihateArea = {
  id: 'ashinami',
  maps: [SOKUSEN2, ASHINAMI, TAKAYUKA, ...TAKAYUKA_ROOMS, TRIAL_TAKAYUKA, ...TOWER_MAPS, SOKUSEN3],
  trainers: ASHINAMI_TRAINERS,
  quests: ASHINAMI_QUESTS,
  goals: ASHINAMI_GOALS,
  landmarks: Object.values(LM),
};
