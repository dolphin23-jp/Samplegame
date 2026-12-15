/** 攻略ページの 手で 書いた 文の まとめ（形は types.ts） */
import { GUIDE } from './guide';
import { AREA_NOTES, COLLECT_NOTES, FACILITY_NOTES, FAQ, LORE, TRAINER_WHERE, TRIALS } from './misc';
import { PUZZLES } from './puzzles';
import type { Content } from './types';
import { GOAL_NOTES, WALK_MIHATE, WALK_TRIAL } from './walk';
export type { Content } from './types';

export const CONTENT: Content = {
  guide: GUIDE,
  walk: { mihate: WALK_MIHATE, trial: WALK_TRIAL },
  goalNotes: GOAL_NOTES,
  puzzles: PUZZLES,
  faq: FAQ,
  lore: LORE,
  areaNotes: AREA_NOTES,
  trials: TRIALS,
  trainerWhere: TRAINER_WHERE,
  facilityNotes: FACILITY_NOTES,
  collectNotes: COLLECT_NOTES,
};
