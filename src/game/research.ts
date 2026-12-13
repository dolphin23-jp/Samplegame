/**
 * 図鑑の 調査（docs/v2/FEATURES.md §9）。ここは 画面に よらない 計算だけ（テストで たしかめる）。
 * セーブの research は 種族の id → 数えた 回数（どれも 省略は 0）。調査レベル 0〜5 は ここから 計算する。
 *
 * 数える ところ: 見た（野生・トレーナーの モンスターと 戦いを はじめた とき。battle/launch.ts）・
 * つかまえた（battle/battleFlow.ts）・倒した（battle/launch.ts）・進化させた（進化した 先の 種族。scenes/evolution.ts）・
 * 夜に 見た・天気の 日に 見た（見た ときの フィールドの ようす）・タマゴから かえした（game/daycare.ts）。
 *
 * 調査の 点（それぞれ 上限 あり）を 足して レベルを きめる。レベルで 図鑑に 出る ことが ふえる（RESEARCH_REVEAL）。
 */
import type { TimeOfDay } from './clock';
import type { WeatherKind } from './weather';

export interface ResearchSave {
  seen?: number;
  caught?: number;
  defeated?: number;
  evolved?: number;
  /** よるに 見た */
  seenNight?: number;
  /** 天気の 日（あめ・ゆき など）に 見た */
  seenWeather?: number;
  /** タマゴから かえした */
  hatched?: number;
}

export type ResearchKey = keyof ResearchSave;
export const RESEARCH_KEYS: readonly ResearchKey[] = ['seen', 'caught', 'defeated', 'evolved', 'seenNight', 'seenWeather', 'hatched'];

/** 1 回 あたりの 点と 上限（見る だけ・倒す だけ では レベル 5 に ならない） */
export const RESEARCH_POINTS: Record<ResearchKey, { pts: number; cap: number }> = {
  seen: { pts: 1, cap: 20 },
  caught: { pts: 4, cap: 40 },
  defeated: { pts: 2, cap: 40 },
  evolved: { pts: 8, cap: 24 },
  seenNight: { pts: 2, cap: 10 },
  seenWeather: { pts: 2, cap: 10 },
  hatched: { pts: 8, cap: 24 },
};

/** レベル 1〜5 に いる 点（例: 1 匹 つかまえる → Lv1、5 匹 → Lv2、10 匹 倒す → Lv3 ぐらい） */
export const RESEARCH_LEVELS: readonly number[] = [4, 20, 40, 65, 100];
export const RESEARCH_MAX = RESEARCH_LEVELS.length;

/** レベルで 図鑑に 出る こと（すむ ばしょと 地図の 点・出る 時間・好きな 天気・たまに 持つ 道具） */
export const RESEARCH_REVEAL = { habitat: 1, time: 2, weather: 3, items: 4 } as const;

/** 天気の 日に 数える 天気（はれ・くもり いがい） */
export function isWeatherDay(w: WeatherKind | null | undefined): boolean {
  return !!w && w !== 'clear' && w !== 'cloudy';
}

interface HasResearch { research?: Record<string, ResearchSave> }

/** 種族の 調査（無ければ 空） */
export function researchOf(save: HasResearch, species: string): ResearchSave {
  return save.research?.[species] ?? {};
}

/** 数を 足す */
export function bumpResearch(save: HasResearch, species: string, key: ResearchKey, n = 1): void {
  if (!species || n <= 0) return;
  const all = (save.research ??= {});
  const r = (all[species] ??= {});
  r[key] = Math.min(9999, (r[key] ?? 0) + n);
}

/** 見た（時間帯と 天気も 数える） */
export function noteSeen(save: HasResearch, species: string, env?: { time?: TimeOfDay; weather?: WeatherKind | null }): void {
  bumpResearch(save, species, 'seen');
  if (env?.time === 'night') bumpResearch(save, species, 'seenNight');
  if (isWeatherDay(env?.weather)) bumpResearch(save, species, 'seenWeather');
}

/** 調査の 点 */
export function researchPoints(r: ResearchSave): number {
  let p = 0;
  for (const k of RESEARCH_KEYS) {
    const { pts, cap } = RESEARCH_POINTS[k];
    p += Math.min(cap, Math.max(0, r[k] ?? 0) * pts);
  }
  return p;
}

/** 調査レベル（0〜5） */
export function levelForPoints(p: number): number {
  let lv = 0;
  for (const need of RESEARCH_LEVELS) if (p >= need) lv++;
  return lv;
}

export function researchLevel(r: ResearchSave): number {
  return levelForPoints(researchPoints(r));
}

/** つぎの レベルまでの 点（レベル 5 は 0） */
export function pointsToNext(r: ResearchSave): number {
  const lv = researchLevel(r);
  return lv >= RESEARCH_MAX ? 0 : RESEARCH_LEVELS[lv] - researchPoints(r);
}

/** 調査レベルの 合計（species を わたすと その 種族だけ。測図院の ごほうびに つかう） */
export function totalResearchLevel(save: HasResearch, species?: readonly string[]): number {
  const all = save.research ?? {};
  const ids = species ?? Object.keys(all);
  return ids.reduce((sum, id) => sum + researchLevel(all[id] ?? {}), 0);
}

// ------------------------------------------------------------ 測図院の ごほうび
/** 調査レベルの 合計で もらえる もの（vars の RESEARCH_REWARD_VAR に わたした 段の 数） */
export const RESEARCH_REWARDS: readonly { total: number; items: [string, number][] }[] = [
  { total: 5, items: [['good_capsule', 5]] },
  { total: 15, items: [['high_capsule', 5]] },
  { total: 30, items: [['grow_candy', 3]] },
  { total: 50, items: [['pp_spring', 2], ['nature_mint', 1]] },
  { total: 80, items: [['hidden_drop', 1], ['grow_candy', 5]] },
];
export const RESEARCH_REWARD_VAR = 'mh_research_reward';

/** まだ わたしていない ごほうびの 段（claimed は わたした 段の 数） */
export function pendingResearchRewards(total: number, claimed: number): number[] {
  const out: number[] = [];
  RESEARCH_REWARDS.forEach((r, i) => { if (i >= claimed && total >= r.total) out.push(i); });
  return out;
}

/** つぎの ごほうびまでの レベル（ぜんぶ もらったら null） */
export function nextResearchReward(total: number, claimed: number): number | null {
  const next = RESEARCH_REWARDS[claimed];
  return next ? Math.max(0, next.total - total) : null;
}
