/**
 * トレーナーの 手持ちを つくる（画面に たよらない ので ボスの 勝率しらべ tools/dev/bench.mts からも つかう）。
 * 証の 数で かわる 相手（TrainerDef.tiers・introByTier。docs/v2/FEATURES.md §11）の 段も ここで えらぶ。
 */
import { createMonster, type Monster } from '../game/monster';
import { adjustTrainerMon, DEFAULT_DIFFICULTY, type Difficulty } from '../game/difficulty';
import type { PartnerDef, TrainerDef, TrainerMon } from '../world/types';

/** 段の 表（証の 数 → なにか）から、証が badges 個の ときの 段を えらぶ（badges 以下で いちばん 大きい 段。無ければ null） */
export function pickTier(table: Record<number, unknown> | undefined, badges: number): number | null {
  if (!table) return null;
  let best: number | null = null;
  for (const k of Object.keys(table)) {
    const n = Number(k);
    if (Number.isFinite(n) && n <= badges && (best === null || n > best)) best = n;
  }
  return best;
}

/** 証が badges 個の ときの 手持ち（段が 無ければ party） */
export function trainerPartyFor(tr: Pick<TrainerDef, 'party' | 'tiers'>, badges = 0): TrainerMon[] {
  const tier = pickTier(tr.tiers, badges);
  return tier === null ? tr.party : tr.tiers![tier];
}

/** 証が badges 個の ときの 言葉（段が 無ければ intro） */
export function trainerIntro(tr: Pick<TrainerDef, 'intro' | 'introByTier'>, badges = 0): string {
  const tier = pickTier(tr.introByTier, badges);
  return tier === null ? tr.intro : tr.introByTier![tier];
}

/** 証の 数で 段を えらんでから、むずかしさで レベル・努力値を かえる（game/difficulty.ts） */
export function buildTrainerParty(tr: TrainerDef, d: Difficulty = DEFAULT_DIFFICULTY, badges = 0): Monster[] {
  return trainerPartyFor(tr, badges).map((p0) => {
    const p = adjustTrainerMon(p0, tr, d);
    const m = createMonster(p.species, p.level, { moves: p.moves, item: p.item ?? null, nature: p.nature, evs: p.evs, shinyChance: 0 });
    if (p.ability) m.ability = p.ability;
    return m;
  });
}

/**
 * タッグバトルの 味方トレーナーの 手持ち（証の 数で 段を えらぶ。むずかしさの 補正は かけない）。
 * 戦いの たびに 新しく 作るので、いつも 全回復の 状態から はじまり、セーブにも 入らない。
 */
export function buildPartnerParty(p: PartnerDef, badges = 0): Monster[] {
  return trainerPartyFor(p, badges).map((t) => {
    const m = createMonster(t.species, t.level, { moves: t.moves, item: t.item ?? null, nature: t.nature, evs: t.evs, shinyChance: 0 });
    if (t.ability) m.ability = t.ability;
    return m;
  });
}
