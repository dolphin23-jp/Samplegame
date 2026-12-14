/**
 * 第3幕の おわり（C5〜C10。docs/v2/STORY.md §2.5・§5.5、WORLD.md §4.2・§4.13）。
 *  - C5 ツヅリの 寝返り・C6 ケイ 4・C7 の よびだし・C8 霧の ノロシ・C10 北の 岬: ノロシの マップから よぶ（noroshi.ts）
 *  - C7 ふうじ しょこ（motoi_archive。モトイの 院の 1 かいの にしの かいだん）: archive.ts
 *  - C9 きりの ね（kiri_no_ne。ミシラズの 区域に 入れる）: kirinone.ts
 *  - 依頼 Q52 ツヅリの てがみ: letter.ts
 * 終章（トオミじま）は mh_toomi_revealed から。
 */
import type { GoalDef } from '../../../game/quests';
import type { MihateArea } from '../index';
import { MOTOI_ARCHIVE } from './archive';
import { CL, LMC } from './flags';
import { CLIMAX_QUESTS } from './letter';
import { CLIMAX_TRAINERS } from './trainers';

/** つぎの 目あて（C5・C6 は 第3幕の 組 mh_act3 に まぜる。のこりは 上から 順） */
export const CLIMAX_GOALS: GoalDef[] = [
  { group: 'mh_act3', when: { badges: 7 }, until: { flag: CL.tsuzuriDefect }, text: 'よるの のろしだいの てっぺんへ（めんの おんなが まっている）', target: 'noroshi_beacon' },
  { group: 'mh_act3', when: { flag: CL.tsuzuriDefect }, until: { flag: CL.kei4Done }, text: 'ノロシで ケイが まっている', target: 'noroshi' },
  { when: { all: [{ flag: CL.kei4Done }, { badges: 8 }] }, until: { flag: CL.archiveOpen },
    text: 'モトイの いんの ちか、 ふうじ しょこへ（いんちょうが よんでいる）', target: 'motoi_archive' },
  { when: { flag: CL.noroshiFog }, until: { any: [{ flag: CL.fogArrive }, { flag: CL.kiriCalmed }] }, text: 'きりに のまれた ノロシへ', target: 'noroshi' },
  { when: { flag: CL.noroshiFog }, until: { flag: CL.kiriCalmed }, text: 'ミシラズの うみの きたの はて、 きりの ね へ', target: 'kiri_no_ne' },
  { when: { flag: CL.kiriCalmed }, until: { flag: CL.toomiRevealed }, text: 'ノロシの きたの みさきへ', target: 'noroshi' },
];

export const CLIMAX_AREA: MihateArea = {
  id: 'climax',
  maps: [MOTOI_ARCHIVE],
  trainers: CLIMAX_TRAINERS,
  quests: CLIMAX_QUESTS,
  goals: CLIMAX_GOALS,
  landmarks: Object.values(LMC),
};
