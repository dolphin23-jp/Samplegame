/**
 * 出現の 範囲（docs/v2/FEATURES.md §12）。広い マップで 場所ごとに 出現表を かえる（MapDef.zones）。
 * 範囲の 中では マップの encounters・rate の かわりに 範囲の ものを 使う（重なったら 後に 書いた もの）。
 * 画面を もたない 小さな 決まりなので、出現の 抽選（overworld/fieldEncounter.ts）・地方の 素材の 一覧（regions.ts）・テストから 使う。
 */
import type { Encounters, MapDef } from './types';

/**
 * (x, y) の マスで 使う 出現表と 確率（rate が 無ければ 場所ごとの きまり: 草むら 1/10・洞窟 1/14・水 1/12）。
 * flags を わたすと 範囲の hideIf・showIf を みる（わたさなければ どの 範囲も 使う）
 */
export function encountersAt(def: MapDef, x: number, y: number, flags?: Record<string, boolean>): { encounters?: Encounters; rate?: number } {
  const zones = def.zones ?? [];
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (flags && ((z.hideIf && flags[z.hideIf]) || (z.showIf && !flags[z.showIf]))) continue;
    if (x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h) return { encounters: z.encounters, rate: z.rate ?? def.rate };
  }
  return { encounters: def.encounters, rate: def.rate };
}

/** マップの 出現表を ぜんぶ（マップの もの ＋ 範囲の もの） */
export function allEncounters(def: MapDef): Encounters[] {
  return [...(def.encounters ? [def.encounters] : []), ...(def.zones ?? []).map((z) => z.encounters)];
}
