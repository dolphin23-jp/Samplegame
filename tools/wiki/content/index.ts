/** 攻略ページの 手で 書いた 文の まとめ（形は types.ts） */
import { BOSS_NOTES } from './bosses';
import { CHARACTERS } from './characters';
import { FAQ_MORE, GLOSSARY } from './faq';
import { GUIDE } from './guide';
import { GUIDES } from './guides';
import { AREA_NOTES, COLLECT_NOTES, FACILITY_NOTES, FAQ, LORE, TRAINER_WHERE, TRIALS } from './misc';
import { PUZZLES } from './puzzles';
import { CHAPTER_EXTRA, MAP_NOTES, QUEST_NOTES } from './route';
import { STORY_ARCHIVE } from './storyDetail';
import type { Chapter, Content } from './types';
import { GOAL_NOTES, WALK_MIHATE, WALK_TRIAL } from './walk';
import { WORLD_GUIDES } from './world';
export type { Content } from './types';

/** 章に くわしい 手引き（route.ts）を つなぐ */
const withExtra = (c: 'mihate' | 'trial', list: Chapter[]): Chapter[] => list.map((ch) => {
  const extra = CHAPTER_EXTRA[`${c}:${ch.id}`];
  return extra ? { ...ch, extra } : ch;
});

export const CONTENT: Content = {
  guide: GUIDE,
  walk: { mihate: withExtra('mihate', WALK_MIHATE), trial: withExtra('trial', WALK_TRIAL) },
  goalNotes: GOAL_NOTES,
  puzzles: PUZZLES,
  faq: [...FAQ, ...FAQ_MORE],
  lore: LORE,
  areaNotes: AREA_NOTES,
  trials: TRIALS,
  trainerWhere: TRAINER_WHERE,
  facilityNotes: FACILITY_NOTES,
  collectNotes: COLLECT_NOTES,
  guides: [...GUIDES, GLOSSARY, ...WORLD_GUIDES],
  bossNotes: BOSS_NOTES,
  mapNotes: MAP_NOTES,
  questNotes: QUEST_NOTES,
  characters: CHARACTERS,
  storyArchive: STORY_ARCHIVE,
};

/** 章の くわしい 手引きの キー（tests が 章と あうか しらべる） */
export { CHAPTER_EXTRA };
