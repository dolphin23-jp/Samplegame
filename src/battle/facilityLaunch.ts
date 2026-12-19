/**
 * バトル施設の しょうぶを 始める（ふつうの 戦闘画面に facility: true を わたす。ダブルは format: 'double' も）。
 * 手持ちは しょうぶの あいだだけ レベルを そろえた 写しに さしかえ、おわったら もとに もどす（src/game/facility.ts）。
 * まけても 全滅の しょり（お金・いこいのいえへ もどる）は しない。結果を かえすだけ。
 */
import type { Game } from '../engine/scene';
import { withFacilityParty, type FacilityFormat, type FacilityOpponent } from '../game/facility';
import type { Monster } from '../game/monster';
import { markSeen } from '../game/state';
import type { BattleOpts } from './engine/battle';
import type { BattleSetup } from './battleScene';
import { buildTrainerParty, startBattle } from './launch';

/** 戦闘背景（public/sprites/battle/facility.png） */
export const FACILITY_BG = 'facility';

export async function startFacilityBattle(
  game: Game,
  opp: FacilityOpponent,
  team: Monster[],
  format: FacilityFormat = 'single',
  extraOpts?: Partial<BattleOpts> & { onEvents?: BattleSetup['onEvents'] },
): Promise<'win' | 'lose'> {
  const { onEvents, ...battleOpts } = extraOpts ?? {};
  const enemy = buildTrainerParty(opp.trainer);
  for (const m of enemy) markSeen(game.save, m.species);
  const r = await withFacilityParty(game.save, team, () => startBattle(game, {
    kind: 'trainer',
    enemy,
    trainer: opp.trainer,
    bg: FACILITY_BG,
    bgm: opp.trainer.bgm ?? 'trainer_battle',
    canLose: true,
    place: 'other',
    weather: null,
    opts: { time: 'day', ...battleOpts },
    facility: true,
    format,
    ...(onEvents ? { onEvents } : {}),
  }));
  return r === 'win' ? 'win' : 'lose';
}
