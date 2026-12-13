/**
 * トレーナーの 手持ちを つくる（画面に たよらない ので ボスの 勝率しらべ tools/dev/bench.mts からも つかう）。
 */
import { createMonster, type Monster } from '../game/monster';
import { adjustTrainerMon, DEFAULT_DIFFICULTY, type Difficulty } from '../game/difficulty';
import type { TrainerDef } from '../world/types';

/** むずかしさで レベル・努力値が かわる（game/difficulty.ts） */
export function buildTrainerParty(tr: TrainerDef, d: Difficulty = DEFAULT_DIFFICULTY): Monster[] {
  return tr.party.map((p0) => {
    const p = adjustTrainerMon(p0, tr, d);
    const m = createMonster(p.species, p.level, { moves: p.moves, item: p.item ?? null, nature: p.nature, evs: p.evs, shinyChance: 0 });
    if (p.ability) m.ability = p.ability;
    return m;
  });
}
