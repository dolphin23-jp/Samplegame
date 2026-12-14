/**
 * 終章 天測の塔（docs/v2/WORLD.md §4.15、STORY.md §2.6・§2.7・§3.10・§5.6 F4〜F8）。
 * トオミじまの 北の はなから 土手道（F3 mh_tensoku_open の あと）→ 1〜4 かい 四方守 → 5 かい 院長クガ → てっぺん 刻みの主 → エンディング。
 */
import type { GoalDef } from '../../../game/quests';
import type { MihateArea } from '../index';
import { TO } from '../toomi/flags';
import { LM, TE } from './flags';
import { TENSOKU_MAPS } from './floors';
import { TENSOKU_TRAINERS } from './trainers';

/** つぎの 目あて（F3 → F8） */
export const TENSOKU_GOALS: GoalDef[] = [
  { when: { flag: TO.tensokuOpen }, until: { flag: TE.kei5Done }, text: 'トオミじまの きたの はなから てんそくの とうへ', target: 'tensoku_1f' },
  { when: { flag: TO.tensokuOpen }, until: { flag: TE.shihoE }, text: 'とう 1かい: ひがしの しほうもり コチの しけん', target: 'tensoku_1f' },
  { when: { flag: TO.tensokuOpen }, until: { flag: TE.shihoS }, text: 'とう 2かい: みなみの しほうもり ヒザカリの しけん', target: 'tensoku_2f' },
  { when: { flag: TO.tensokuOpen }, until: { flag: TE.shihoW }, text: 'とう 3かい: にしの しほうもり イリヒの しけん', target: 'tensoku_3f' },
  { when: { flag: TO.tensokuOpen }, until: { flag: TE.shihoN }, text: 'とう 4かい: きたの しほうもり ホクシンの しけん', target: 'tensoku_4f' },
  { when: { flag: TO.tensokuOpen }, until: { flag: TE.kugaDefeated }, text: 'とう 5かい: いんちょう クガの さいごの しけん', target: 'tensoku_5f' },
  { when: { flag: TO.tensokuOpen }, until: { flag: TE.kizamiDone }, text: 'とうの いちばん うえ、 てんそくぎの まへ', target: 'tensoku_top' },
];

export const TENSOKU_AREA: MihateArea = {
  id: 'tensoku',
  maps: TENSOKU_MAPS,
  trainers: TENSOKU_TRAINERS,
  goals: TENSOKU_GOALS,
  landmarks: Object.values(LM),
};
