/**
 * 第1幕 東: ハテナシの はら と ワダチの 試練（docs/v2/STORY.md §11.18〜§11.31、WORLD.md §4.5）。
 * あぜみち → ハテナシの はら → ワダチむら（テント 5）→ まきばの しれん、と すすきみち（北の 半分）。
 * あぜみちの 西は モトイ（entry from_sokusen4）。すすきみちの 南は ベニガラだにの 上の ふち（entry from_sokusen5）。
 */
import type { MihateArea } from '../index';
import { LM } from './flags';
import { HATENASHI } from './plain';
import { HATENASHI_GOALS, HATENASHI_QUESTS } from './quests';
import { SOKUSEN4, SOKUSEN5 } from './routes';
import { HATENASHI_TRAINERS } from './trainers';
import { TRIAL_WADACHI } from './trial';
import { WADACHI, WADACHI_ROOMS } from './wadachi';

export const HATENASHI_AREA: MihateArea = {
  id: 'hatenashi',
  maps: [SOKUSEN4, HATENASHI, WADACHI, ...WADACHI_ROOMS, TRIAL_WADACHI, SOKUSEN5],
  trainers: HATENASHI_TRAINERS,
  quests: HATENASHI_QUESTS,
  goals: HATENASHI_GOALS,
  landmarks: Object.values(LM),
};
