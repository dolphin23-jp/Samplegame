/**
 * 出現の 範囲（docs/v2/FEATURES.md §12）。広い マップで 場所ごとに 出現表を かえる（MapDef.zones）。
 * 範囲の 中では マップの encounters・rate の かわりに 範囲の ものを 使う（重なったら 後に 書いた もの）。
 * 画面を もたない 小さな 決まりなので、出現の 抽選（overworld/fieldEncounter.ts）・地方の 素材の 一覧（regions.ts）・テストから 使う。
 */
import { SPECIES } from '../data/species';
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

/** 証の 数で あげる 野生の レベル（MapDef.wildLift。証の 数 いかで いちばん 大きい キーの 値。なければ 0） */
export function wildLiftAt(def: Pick<MapDef, 'wildLift'>, badges: number): number {
  let best = -1, add = 0;
  for (const [k, v] of Object.entries(def.wildLift ?? {})) {
    const n = Number(k);
    if (n <= badges && n > best) { best = n; add = v; }
  }
  return add;
}

/** レベルを あげた 野生が 進化した すがたに なる のは 進化の レベルを これだけ こえた とき */
export const WILD_EVO_GRACE = 10;

/**
 * 野生の レベルを lift だけ あげる。evolve なら、あげた ことで 進化の レベル ＋ WILD_EVO_GRACE に とどいた 種族を
 * 進化した すがたに する（レベルだけで 進化する もの。時間・天気・場所・持ち物の 条件つきは そのまま。
 * もとの 表で すでに こえて いる 種族は 表を 書いた 人が えらんだ ものなので そのまま）
 */
export function liftWild(species: string, level: number, lift: number, evolve = true): { species: string; level: number } {
  if (lift <= 0) return { species, level };
  const lv = Math.min(100, level + lift);
  let sp = species;
  for (let guard = 0; evolve && guard < 3; guard++) {
    const e = (SPECIES[sp]?.evo ?? []).find((x) => 'level' in x && !x.time && !x.weather && !x.area && !x.heldItem && SPECIES[x.to]);
    if (!e || !('level' in e) || lv < e.level + WILD_EVO_GRACE || level >= e.level + WILD_EVO_GRACE) break;
    sp = e.to;
  }
  return { species: sp, level: lv };
}
