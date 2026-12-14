/**
 * 終章 トオミじま と ヨハク団の 本拠（docs/v2/WORLD.md §4.15、STORY.md §2.6・§5.6 F1〜F3）。
 * トオミじま（64×64。ノロシの 北の 岬から 土手道。entry from_noroshi）→ 遠見台（本拠 1〜3 かい。カスレ・ウスズミ）→
 * 北の はなの 霧が ひいて 天測の塔（../tensoku/）への 土手道。
 * はいれるのは 第3幕の おわり（C10 mh_toomi_revealed。ノロシの 北の 岬の 霧が はれる）から。
 */
import type { GoalDef } from '../../../game/quests';
import type { MihateArea } from '../index';
import { TOOMI_BASE } from './base';
import { TOOMI } from './field';
import { LM, TO } from './flags';
import { TOOMI_TRAINERS } from './trainers';

/** つぎの 目あて（C10 の あと → 本拠 → 塔への 土手道） */
export const TOOMI_GOALS: GoalDef[] = [
  { when: { flag: TO.toomiRevealed }, until: { any: [{ visited: 'toomi_base_1f' }, { flag: TO.kasureLast }] },
    text: 'ノロシの きたの みさきから トオミじまの とおみだいへ', target: 'toomi' },
  { when: { flag: TO.toomiRevealed }, until: { flag: TO.usuzumi }, text: 'ほんきょの うえで だんちょう ウスズミが まっている', target: 'toomi_base_3f' },
];

export const TOOMI_AREA: MihateArea = {
  id: 'toomi',
  maps: [TOOMI, ...TOOMI_BASE],
  trainers: TOOMI_TRAINERS,
  goals: TOOMI_GOALS,
  landmarks: Object.values(LM),
};
