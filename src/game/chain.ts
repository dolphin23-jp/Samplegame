/**
 * 色ちがいの 連鎖（docs/v2/FEATURES.md §8）。ここは 画面に よらない 計算だけ（テストで たしかめる）。
 * 同じ 種族と 続けて 出会う（草むらなどの 野生）・つかまえると count が ふえ、ちがう 種族に 会う・マップを 出ると きれる。
 * 色ちがいの 確率は 基本 1/4096 × 連鎖の 倍率（10 → ×2、20 → ×3、30 → ×4）× ひかりのおまもり（×3）。
 * 連鎖と おまもりは ミハテの 旅だけ（体験版は 1/4096 の まま）。
 */
export interface ChainSave {
  species: string;
  count: number;
}

export const SHINY_BASE = 1 / 4096;
/** 図鑑を うめると もらえる おまもり（色ちがいの 確率 ×3） */
export const SHINY_CHARM = 'hikari_omamori';
export const SHINY_CHARM_MULT = 3;
/** 連鎖の 段（count が この 数 いじょうで 倍率） */
export const CHAIN_TIERS: readonly [count: number, mult: number][] = [[30, 4], [20, 3], [10, 2]];

interface HasChain { chain?: ChainSave; bag: Record<string, number> }

/** 連鎖の 倍率（1〜4） */
export function chainMultiplier(count: number): number {
  for (const [n, mult] of CHAIN_TIERS) if (count >= n) return mult;
  return 1;
}

/** 野生と 出会った: 同じ 種族なら count + 1、ちがえば その 種族で 1 から。いまの 連鎖を かえす */
export function chainEncounter(save: HasChain, species: string): ChainSave {
  const c = save.chain;
  if (c && c.species === species) c.count = Math.min(9999, c.count + 1);
  else save.chain = { species, count: 1 };
  return save.chain!;
}

/** つかまえた: 連鎖の 種族なら もう 1 つ ふえる（ちがう 種族なら きれる） */
export function chainCatch(save: HasChain, species: string): void {
  chainEncounter(save, species);
}

/** 連鎖が きれる（マップを 出た） */
export function breakChain(save: HasChain): void {
  delete save.chain;
}

/** 色ちがいの 確率（連鎖は その 種族の とき だけ。おまもりを 持っていれば ×3） */
export function shinyChance(save: HasChain, species: string): number {
  const c = save.chain;
  const mult = c && c.species === species ? chainMultiplier(c.count) : 1;
  const charm = (save.bag[SHINY_CHARM] ?? 0) > 0 ? SHINY_CHARM_MULT : 1;
  return SHINY_BASE * mult * charm;
}
