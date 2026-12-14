/**
 * あずかりや と タマゴ（docs/v2/FEATURES.md §7）。ここは 画面に よらない 計算だけ（テストで たしかめる）。
 * 会話と 演出は world/mihate/chuuban/daycare.ts（ヨツツジの あずかりや）と scenes/hatch.ts。
 *
 * - あずけられるのは 2 匹まで。あずけている あいだ 1 歩ごとに 経験値 1（ひきとる ときに レベルを 計算する）。
 *   ひきとり代は 100 ＋ 上がった レベル × 100 リン。
 * - 2 匹の タマゴグループが 1 つでも 同じなら、256 歩ごとに 確率で タマゴが できる（同じ 種族 5 わり・ちがう 種族 3 わり）。
 *   できるのは 1 匹目の 種族の いちばん 前の 進化前。性別は ない。
 * - 受けつぐもの: 性格（かわらずのおまもりを 持たせた 方）・特性（1 匹目の 枠。隠れ特性なら 6 わりで 隠れ特性）・
 *   タマゴ技（親が 覚えていて 子の eggMoves に ある もの。残りは レベル 1 の 技）。レベルは 1、努力値は 0。
 * - タマゴは 手持ちに いる あいだ 1 歩ごとに へり、0 で かえる。ねっするからだ（flame_body）の 仲間が いると 2 倍。
 */
import { expForLevel, MAX_LEVEL } from '../data/growth';
import { movesAtLevel } from '../data/learnsets';
import { MOVES } from '../data/moves';
import { NATURES } from '../data/natures';
import type { SpeciesData } from '../data/schema';
import type { TypeId } from '../data/types';
import { SPECIES } from '../data/species';
import { MIHATE_LEGENDS } from '../data/speciesMihateAct3';
import { addExp, createMonster, fullHeal, isEgg, slotFor, speciesOf, type Monster } from './monster';
import { BOX_SIZE, type SaveData } from '../save/save';
import { markCaught, PARTY_MAX } from './state';
import { bumpResearch } from './research';

export interface DaycareSave {
  /** あずけている モンスター（2 匹まで。1 匹目の 種族の いちばん 前の 進化前が タマゴに なる） */
  mons: Monster[];
  /** タマゴの 判定までの 歩数（256 歩ごと） */
  steps: number;
  /** タマゴが できて 受けとりを まっている */
  egg: boolean;
}

export const DAYCARE_MAX = 2;
/** タマゴの 判定の 間（歩） */
export const EGG_CHECK_STEPS = 256;
/** 判定 1 回で タマゴが できる 確率（同じ 種族・ちがう 種族） */
export const EGG_CHANCE_SAME = 0.5;
export const EGG_CHANCE_OTHER = 0.3;
/** 隠れ特性が うけつがれる 確率 */
export const HIDDEN_INHERIT = 0.6;
/** 性格を うけつがせる 持ち物 */
export const NATURE_CHARM = 'kawarazu_omamori';
/** タマゴを 2 倍 はやく かえす 特性（「ねっするからだ」） */
export const WARM_ABILITIES: readonly string[] = ['flame_body'];
/** ひきとり代（基本・1 レベル ごと） */
export const FEE_BASE = 100;
export const FEE_PER_LEVEL = 100;

// ------------------------------------------------------------ タマゴグループ
/** グループの なまえ（画面に 出す） */
export const EGG_GROUP_NAME: Record<string, string> = {
  kemono: 'けもの', mizube: 'みずべ', kusaki: 'くさき', fushigi: 'ふしぎ', hitogata: 'ひとがた', tori: 'とり',
  mushi: 'むし', ishi: 'いし', ryuu: 'りゅう', yousei: 'ようせい', none: 'みつからない',
};

/** eggGroups の ない 種族は タイプから きめる */
const TYPE_GROUP: Record<TypeId, string> = {
  normal: 'kemono', fire: 'kemono', water: 'mizube', grass: 'kusaki', electric: 'fushigi', ice: 'kemono',
  fighting: 'hitogata', poison: 'fushigi', ground: 'kemono', flying: 'tori', psychic: 'hitogata', bug: 'mushi',
  rock: 'ishi', ghost: 'fushigi', dragon: 'ryuu', dark: 'kemono', steel: 'ishi', fairy: 'yousei',
};

/** 伝説・幻（ソラツギの 準伝説と 伝説・幻、ミハテの 伝説。タマゴは できない） */
export const LEGENDS: ReadonlySet<string> = new Set([
  'shimakujira', 'enzan', 'ginsetsu', 'kagamimori', 'kumoei', 'amakakeru', 'tsuchinomiya', 'kakehashi', ...MIHATE_LEGENDS,
]);

/** 種族の タマゴグループ（データに なければ タイプから。伝説・幻は ['none']） */
export function eggGroupsOf(s: SpeciesData): string[] {
  if (s.eggGroups?.length) return s.eggGroups;
  if (LEGENDS.has(s.id) || LEGENDS.has(s.regionalOf ?? '')) return ['none'];
  return [...new Set(s.types.map((t) => TYPE_GROUP[t] ?? 'kemono'))];
}

/** 2 匹から タマゴが できるか（どちらも 'none' でなく、グループが 1 つでも 同じ） */
export function canBreed(a: Monster, b: Monster): boolean {
  if (isEgg(a) || isEgg(b)) return false;
  const ga = eggGroupsOf(speciesOf(a));
  const gb = eggGroupsOf(speciesOf(b));
  if (ga.includes('none') || gb.includes('none')) return false;
  return ga.some((g) => gb.includes(g));
}

/** 判定 1 回で タマゴが できる 確率（できない くみあわせは 0） */
export function eggChance(a: Monster, b: Monster): number {
  if (!canBreed(a, b)) return 0;
  return a.species === b.species ? EGG_CHANCE_SAME : EGG_CHANCE_OTHER;
}

// ------------------------------------------------------------ 進化前
let prevoMap: Map<string, string> | null = null;

/** 進化前（evo の 逆。prevo が あれば それ） */
export function prevoOf(id: string): string | null {
  const s = SPECIES[id];
  if (s?.prevo && SPECIES[s.prevo]) return s.prevo;
  if (!prevoMap) {
    prevoMap = new Map();
    for (const sp of Object.values(SPECIES)) for (const e of sp.evo ?? []) if (!prevoMap.has(e.to)) prevoMap.set(e.to, sp.id);
  }
  return prevoMap.get(id) ?? null;
}

/** いちばん 前の 進化前 */
export function baseSpecies(id: string): string {
  let cur = id;
  for (let guard = 0; guard < 8; guard++) {
    const p = prevoOf(cur);
    if (!p) break;
    cur = p;
  }
  return cur;
}

// ------------------------------------------------------------ タマゴを つくる
/** かえるまでの 歩数（子の 種族値の 合計で 4〜8 回 × 256 歩） */
export function hatchStepsFor(species: string): number {
  const s = SPECIES[species];
  const bst = s ? s.base.reduce((a, b) => a + b, 0) : 300;
  const cycles = bst < 300 ? 4 : bst < 420 ? 6 : 8;
  return cycles * EGG_CHECK_STEPS;
}

export interface EggOpts {
  rng?: () => number;
  /** 色ちがいの 確率（省略は 1/4096） */
  shinyChance?: number;
}

/** 2 匹の 親から タマゴを つくる（p1 が 1 匹目: 種族・特性は こちらから） */
export function makeEgg(p1: Monster, p2: Monster, opts: EggOpts = {}): Monster {
  const rng = opts.rng ?? Math.random;
  const species = baseSpecies(p1.species);
  const child = SPECIES[species];
  // 性格: かわらずのおまもりを 持たせた 方（2 匹とも なら どちらか）
  const holders = [p1, p2].filter((m) => m.item === NATURE_CHARM);
  const nature = holders.length ? holders[Math.floor(rng() * holders.length)].nature : NATURES[Math.floor(rng() * NATURES.length)].id;
  // 特性: 1 匹目の 枠（隠れ特性なら 6 わりで 隠れ特性）
  const hidden = !!p1.hiddenAbility && !!child.hidden && rng() < HIDDEN_INHERIT;
  // タマゴ技 → レベル 1 の 技
  const known = new Set([...p1.moves, ...p2.moves].map((x) => x.id));
  const eggMoves = (child.eggMoves ?? []).filter((id) => known.has(id) && MOVES[id]);
  const moves = [...new Set([...eggMoves, ...movesAtLevel(child, 1)])].slice(0, 4);
  const egg = createMonster(species, 1, { nature, hidden, moves, rng, shinyChance: opts.shinyChance, ball: 'capsule' });
  if (!hidden) {
    const slot = speciesOf(p1).abilities.indexOf(p1.ability);
    if (slot >= 0) egg.ability = child.abilities[Math.min(slot, child.abilities.length - 1)] ?? egg.ability;
  }
  egg.moves = moves.filter((id) => MOVES[id]).map(slotFor);
  egg.friendship = 120;
  egg.egg = { steps: hatchStepsFor(species) };
  return egg;
}

/** タマゴの ようす（かえるまでの ちかさを ことばで） */
export function eggStageText(m: Pick<Monster, 'egg'>): string {
  const n = m.egg?.steps ?? 0;
  if (n > 1200) return 'なかから なにが うまれて くるのかな。 まだ まだ じかんが かかりそう。';
  if (n > 500) return 'ときどき うごいている みたい。 うまれるまで もう すこし かかりそう。';
  if (n > 100) return 'なかから ちいさな おとが きこえる！ もうすぐ うまれそう。';
  return 'ときどき おおきく ゆれている！ いまにも うまれそう！';
}

/** タマゴの ようす（手持ちの 枠に 出す みじかい ことば） */
export function eggStageShort(m: Pick<Monster, 'egg'>): string {
  const n = m.egg?.steps ?? 0;
  if (n > 1200) return 'まだ まだ かかりそう';
  if (n > 500) return 'ときどき うごいている';
  if (n > 100) return 'なかから おとが する！';
  return 'もうすぐ うまれそう！';
}

// ------------------------------------------------------------ あずかりや
/** あずかりやの ようす（無ければ つくる） */
export function ensureDaycare(save: SaveData): DaycareSave {
  if (!save.daycare || !Array.isArray(save.daycare.mons)) save.daycare = { mons: [], steps: 0, egg: false };
  return save.daycare;
}

/** 手持ちの i 番目を あずけられない わけ（あずけられるなら null） */
export function depositProblem(save: SaveData, i: number): string | null {
  const d = ensureDaycare(save);
  const m = save.party[i];
  if (!m) return 'えらべません';
  if (d.mons.length >= DAYCARE_MAX) return 'もう 2ひき あずかって おるよ。';
  if (isEgg(m)) return 'タマゴは あずかれんのう。';
  if (!save.party.some((o, k) => k !== i && !isEgg(o) && o.hp > 0)) return 'その こを あずけたら たたかえる こが いなく なるぞ。';
  return null;
}

/** あずける（手持ちから ぬく。HP・状態は もとに もどす） */
export function deposit(save: SaveData, i: number): Monster | null {
  if (depositProblem(save, i)) return null;
  const d = ensureDaycare(save);
  const [m] = save.party.splice(i, 1);
  fullHeal(m);
  d.mons.push(m);
  return m;
}

/** 経験値から いまの レベル（ひきとる まえの 見せる ため。かえない） */
export function levelFromExp(m: Monster): number {
  const g = speciesOf(m).growth;
  let lv = m.level;
  while (lv < MAX_LEVEL && m.exp >= expForLevel(g, lv + 1)) lv++;
  return lv;
}

/** あずけてから 上がった レベル */
export function levelsGained(m: Monster): number {
  return levelFromExp(m) - m.level;
}

/** ひきとり代 */
export function withdrawFee(m: Monster): number {
  return FEE_BASE + FEE_PER_LEVEL * levelsGained(m);
}

/**
 * ひきとる（k 番目）。レベルを 上げて（覚える 技は 空きが あれば。いっぱいなら おぼえない）、手持ちへ。
 * 手持ちが いっぱいなら ボックスへ（入らなければ null で なにも しない）。お金は よぶ 側が はらう
 */
export function withdraw(save: SaveData, k: number): { mon: Monster; where: 'party' | 'box'; box?: number; levels: number } | null {
  const d = ensureDaycare(save);
  const m = d.mons[k];
  if (!m) return null;
  const box = save.party.length < PARTY_MAX ? -1 : save.boxes.findIndex((b) => b.length < BOX_SIZE);
  if (save.party.length >= PARTY_MAX && box < 0) return null;
  const before = m.level;
  addExp(m, 0);
  fullHeal(m);
  d.mons.splice(k, 1);
  // 1 匹 だけに なったら タマゴの 歩数は はじめから
  if (d.mons.length < 2) d.steps = 0;
  const levels = m.level - before;
  if (box < 0) { save.party.push(m); return { mon: m, where: 'party', levels }; }
  save.boxes[box].push(m);
  return { mon: m, where: 'box', box, levels };
}

/**
 * 1 歩: あずけた こに 経験値 1、2 匹 いれば 256 歩ごとに タマゴの 判定。
 * タマゴが あたらしく できたら true（まきばの ひとが しらせる）
 */
export function daycareStep(save: SaveData, rng: () => number = Math.random): boolean {
  const d = save.daycare;
  if (!d || !Array.isArray(d.mons) || !d.mons.length) return false;
  for (const m of d.mons) {
    const top = expForLevel(speciesOf(m).growth, MAX_LEVEL);
    if (m.exp < top) m.exp++;
  }
  if (d.mons.length < 2 || d.egg) return false;
  d.steps = (d.steps ?? 0) + 1;
  if (d.steps < EGG_CHECK_STEPS) return false;
  d.steps = 0;
  if (rng() >= eggChance(d.mons[0], d.mons[1])) return false;
  d.egg = true;
  return true;
}

/**
 * タマゴを うけとる（手持ちか、いっぱいなら ボックスへ。図鑑には まだ のせない）。
 * 入る ところが なければ null（タマゴは まだ あずかりやに ある）
 */
export function receiveEgg(save: SaveData, opts: EggOpts = {}): { egg: Monster; where: 'party' | 'box'; box?: number } | null {
  const d = ensureDaycare(save);
  if (!d.egg || d.mons.length < 2) return null;
  const box = save.party.length < PARTY_MAX ? -1 : save.boxes.findIndex((b) => b.length < BOX_SIZE);
  if (save.party.length >= PARTY_MAX && box < 0) return null;
  const egg = makeEgg(d.mons[0], d.mons[1], opts);
  d.egg = false;
  if (box < 0) { save.party.push(egg); return { egg, where: 'party' }; }
  save.boxes[box].push(egg);
  return { egg, where: 'box', box };
}

/** もらいものの タマゴ（おやの いない タマゴ。レベル 1・ふつうの わざ）。手持ちか ボックスへ。どちらも いっぱいなら null */
export function giftEgg(save: SaveData, species: string, opts: EggOpts = {}): { egg: Monster; where: 'party' | 'box'; box?: number } | null {
  const box = save.party.length < PARTY_MAX ? -1 : save.boxes.findIndex((b) => b.length < BOX_SIZE);
  if (save.party.length >= PARTY_MAX && box < 0) return null;
  const egg = createMonster(species, 1, { rng: opts.rng, shinyChance: opts.shinyChance, ball: 'capsule' });
  egg.friendship = 120;
  egg.egg = { steps: hatchStepsFor(species) };
  if (box < 0) { save.party.push(egg); return { egg, where: 'party' }; }
  save.boxes[box].push(egg);
  return { egg, where: 'box', box };
}

// ------------------------------------------------------------ かえる
/** 手持ちに タマゴを あたためる 仲間（ねっするからだ）が いるか */
export function warmParty(party: readonly Monster[]): boolean {
  return party.some((m) => !isEgg(m) && WARM_ABILITIES.includes(m.ability));
}

/**
 * 1 歩: 手持ちの タマゴの 歩数を へらす（ボックスの タマゴは へらない）。0 に なった タマゴを かえす（かえすのは hatchEgg）
 */
export function eggStep(party: readonly Monster[]): Monster[] {
  const eggs = party.filter(isEgg);
  if (!eggs.length) return [];
  const n = warmParty(party) ? 2 : 1;
  const ready: Monster[] = [];
  for (const m of eggs) {
    m.egg!.steps = Math.max(0, m.egg!.steps - n);
    if (m.egg!.steps <= 0) ready.push(m);
  }
  return ready;
}

/** はじめて タマゴを かえした ときに 立つ フラグ（依頼「はじめての タマゴ」などが 見る） */
export const HATCHED_FLAG = 'hatched_egg';

/** タマゴが かえる（図鑑に のせる・調査の「かえした」・出会った 場所）。演出は scenes/hatch.ts */
export function hatchEgg(save: SaveData, m: Monster, mapId?: string): void {
  save.flags[HATCHED_FLAG] = true;
  delete m.egg;
  m.metLevel = m.level;
  if (mapId) m.metMap = mapId;
  fullHeal(m);
  markCaught(save, m.species);
  bumpResearch(save, m.species, 'hatched');
}
