/** すべてのトレーナー（章ごとのファイルをまとめる） */
import type { TrainerDef } from '../types';
import { TRAINER_LIST as CH0 } from './ch0';
import { TRAINER_LIST as CH1 } from './ch1';
import { TRAINER_LIST as CH2 } from './ch2';
import { TRAINER_LIST as CH3 } from './ch3';
import { TRAINER_LIST as DOUBLES } from './doubles';
import { MIHATE_TRAINERS } from '../mihate';

/** doubles: ダブルバトル（2 対 2）の 2 人組（章を またいで 1 つの ファイル） */
export const ALL_TRAINERS: TrainerDef[] = [...CH0, ...CH1, ...CH2, ...CH3, ...DOUBLES];
export const TRAINERS: Record<string, TrainerDef> = {};
// 本編（ミハテ）の トレーナーも id で 引ける（ALL_TRAINERS は 体験版だけ）
for (const t of [...ALL_TRAINERS, ...MIHATE_TRAINERS]) {
  if (TRAINERS[t.id]) console.warn(`トレーナー id がかぶっています: ${t.id}`);
  TRAINERS[t.id] = t;
}
