/**
 * 手持ちやボックスにいる 1 匹のモンスター（セーブされる形）。
 * 能力値は「個体値なし（すべて 31 扱い）＋努力値＋性格」で毎回計算する（設計書 §6.2）。
 */
import { withForm } from '../data/forms';
import { expForLevel, MAX_LEVEL } from '../data/growth';
import { movesAtLevel, movesLearnedAt } from '../data/learnsets';
import { MOVES } from '../data/moves';
import { NATURES, NATURE_BY_ID, natureMod } from '../data/natures';
import type { MajorStatus, SpeciesData, StatKey, StatKeyHp, Stats } from '../data/schema';
import { SPECIES } from '../data/species';
import { envMatches, worldEnv, type WorldEnv } from './weather';

export interface MoveSlot { id: string; pp: number; ppUp: number }

export interface Monster {
  uid: string;
  species: string;
  nickname?: string;
  level: number;
  exp: number;
  nature: string;
  ability: string;
  hiddenAbility?: boolean;
  evs: Stats;
  moves: MoveSlot[];
  hp: number;
  status: MajorStatus | null;
  /** ねむりの残りターン（ねむりのときだけ） */
  sleep?: number;
  item: string | null;
  friendship: number;
  shiny: boolean;
  ball: string;
  metMap?: string;
  metLevel: number;
  /** 姿（SpeciesData.forms の key。省略は ふだんの 姿。きめかたは game/forms.ts） */
  formKey?: string;
  /**
   * タマゴ（docs/v2/FEATURES.md §7。steps は かえるまでの 歩数）。タマゴの あいだは 戦えない・連れ歩かない・経験値を もらわない
   * （isFainted が true を かえすので 戦闘・先頭・全滅の 判定から はずれる）。かえったら 消す
   */
  egg?: { steps: number };
  /** 個体値を 0 にした能力（省略時はすべて 31。イカサマ対策のこうげき 0・トリックルーム用のすばやさ 0 など） */
  ivZero?: Partial<Record<StatKeyHp, boolean>>;
  /** 進化しない（進化をキャンセルした・とどまりのいし）ときの記録は持たない。毎回たずねる */
}

export const STAT_KEYS: StatKeyHp[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const IV = 31;
export const EV_MAX = 252;
export const EV_TOTAL = 510;

export function ivOf(m: Pick<Monster, 'ivZero'>, key: StatKeyHp): number {
  return m.ivZero?.[key] ? 0 : IV;
}

let uidCounter = 0;
export function newUid(): string {
  uidCounter = (uidCounter + 1) % 1e6;
  return `${Date.now().toString(36)}${uidCounter.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function speciesOf(m: Monster): SpeciesData {
  const s = SPECIES[m.species];
  if (!s) throw new Error(`unknown species ${m.species}`);
  return m.formKey ? withForm(s, m.formKey) : s;
}

export function displayName(m: Monster): string {
  if (m.egg) return 'タマゴ';
  return m.nickname || speciesOf(m).name;
}

/** タマゴか */
export function isEgg(m: Pick<Monster, 'egg'>): boolean {
  return !!m.egg;
}

export function calcStat(s: SpeciesData, key: StatKeyHp, level: number, ev: number, natureId: string, iv = IV): number {
  const idx = STAT_KEYS.indexOf(key);
  const base = s.base[idx];
  const core = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100);
  if (key === 'hp') return core + level + 10;
  const nat = NATURE_BY_ID[natureId] ?? NATURES[0];
  return Math.floor((core + 5) * natureMod(nat, key as StatKey));
}

export function calcStats(m: Monster): Stats {
  const s = speciesOf(m);
  const out = {} as Stats;
  for (const k of STAT_KEYS) out[k] = calcStat(s, k, m.level, m.evs[k] ?? 0, m.nature, ivOf(m, k));
  return out;
}

export function maxHp(m: Monster): number {
  return calcStat(speciesOf(m), 'hp', m.level, m.evs.hp ?? 0, m.nature, ivOf(m, 'hp'));
}

export function maxPp(slot: MoveSlot): number {
  const base = MOVES[slot.id]?.pp ?? 5;
  return Math.floor(base * (1 + 0.2 * slot.ppUp));
}

export function slotFor(moveId: string): MoveSlot {
  return { id: moveId, pp: MOVES[moveId]?.pp ?? 5, ppUp: 0 };
}

export interface CreateOpts {
  nature?: string;
  hidden?: boolean;
  shinyChance?: number;
  moves?: string[];
  item?: string | null;
  ball?: string;
  metMap?: string;
  evs?: Partial<Stats>;
  rng?: () => number;
}

export function createMonster(speciesId: string, level: number, opts: CreateOpts = {}): Monster {
  const s = SPECIES[speciesId];
  if (!s) throw new Error(`unknown species ${speciesId}`);
  const rng = opts.rng ?? Math.random;
  const nature = opts.nature ?? NATURES[Math.floor(rng() * NATURES.length)].id;
  const ability = opts.hidden && s.hidden ? s.hidden : s.abilities[Math.floor(rng() * s.abilities.length)] ?? s.abilities[0];
  const lv = Math.max(1, Math.min(MAX_LEVEL, level));
  const evs: Stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...(opts.evs ?? {}) };
  const m: Monster = {
    uid: newUid(),
    species: speciesId,
    level: lv,
    exp: expForLevel(s.growth, lv),
    nature,
    ability,
    hiddenAbility: !!(opts.hidden && s.hidden),
    evs,
    moves: (opts.moves ?? movesAtLevel(s, lv)).filter((id) => MOVES[id]).slice(0, 4).map(slotFor),
    hp: 1,
    status: null,
    item: opts.item ?? null,
    friendship: 70,
    shiny: rng() < (opts.shinyChance ?? 1 / 4096),
    ball: opts.ball ?? 'capsule',
    metMap: opts.metMap,
    metLevel: lv,
  };
  m.hp = maxHp(m);
  return m;
}

/** たたかえない（ひんし、または タマゴ）。戦闘・先頭・つれあるき・経験値・全滅の 判定は みな これを 見る */
export function isFainted(m: Monster): boolean {
  return m.hp <= 0 || !!m.egg;
}

/** 全回復（いこいのいえ） */
export function fullHeal(m: Monster): void {
  m.hp = maxHp(m);
  m.status = null;
  m.sleep = undefined;
  for (const s of m.moves) s.pp = maxPp(s);
}

export interface LevelUpResult {
  level: number;
  /** 上がる前と後の能力値 */
  before: Stats;
  after: Stats;
  /** 覚えようとした技（空きがあれば覚え済み。いっぱいなら pending に入る） */
  learned: string[];
  pending: string[];
}

/** 経験値を足して、上がったレベルごとの結果を返す */
export function addExp(m: Monster, amount: number): LevelUpResult[] {
  const s = speciesOf(m);
  const res: LevelUpResult[] = [];
  if (m.level >= MAX_LEVEL) return res;
  m.exp = Math.min(expForLevel(s.growth, MAX_LEVEL), m.exp + amount);
  while (m.level < MAX_LEVEL && m.exp >= expForLevel(s.growth, m.level + 1)) {
    res.push(levelUp(m));
  }
  return res;
}

/** 1 レベル上げる（せいちょうキャンディや経験値で呼ぶ） */
export function levelUp(m: Monster): LevelUpResult {
  const s = speciesOf(m);
  const before = calcStats(m);
  const oldMax = before.hp;
  m.level = Math.min(MAX_LEVEL, m.level + 1);
  m.exp = Math.max(m.exp, expForLevel(s.growth, m.level));
  const after = calcStats(m);
  if (m.hp > 0) m.hp = Math.min(after.hp, m.hp + (after.hp - oldMax));
  m.friendship = Math.min(255, m.friendship + (m.friendship < 100 ? 5 : m.friendship < 200 ? 4 : 3));
  const learned: string[] = [];
  const pending: string[] = [];
  for (const id of movesLearnedAt(s, m.level)) {
    if (m.moves.some((x) => x.id === id)) continue;
    if (m.moves.length < 4) { m.moves.push(slotFor(id)); learned.push(id); } else pending.push(id);
  }
  return { level: m.level, before, after, learned, pending };
}

/** 経験値バーの割合（0〜1） */
export function expProgress(m: Monster): number {
  const s = speciesOf(m);
  if (m.level >= MAX_LEVEL) return 1;
  const a = expForLevel(s.growth, m.level);
  const b = expForLevel(s.growth, m.level + 1);
  return Math.max(0, Math.min(1, (m.exp - a) / (b - a)));
}

export function expToNext(m: Monster): number {
  const s = speciesOf(m);
  if (m.level >= MAX_LEVEL) return 0;
  return expForLevel(s.growth, m.level + 1) - m.exp;
}

/** 努力値を足す（1 能力 252、合計 510 まで）。実際に増えた量を返す */
export function addEvs(m: Monster, gain: Partial<Stats>): number {
  let total = STAT_KEYS.reduce((a, k) => a + (m.evs[k] ?? 0), 0);
  let added = 0;
  for (const k of STAT_KEYS) {
    const g = gain[k] ?? 0;
    if (g < 0) { const before = m.evs[k]; m.evs[k] = Math.max(0, m.evs[k] + g); total -= before - m.evs[k]; added += m.evs[k] - before; continue; }
    const room = Math.min(EV_MAX - m.evs[k], EV_TOTAL - total, g);
    if (room > 0) { m.evs[k] += room; total += room; added += room; }
  }
  if (m.hp > 0) m.hp = Math.min(m.hp, maxHp(m));
  return added;
}

/** 努力値を直接設定する（各 0〜252、合計 510 以内に丸める。HP 上限に合わせて現在 HP も調整） */
export function setEvs(m: Monster, next: Partial<Stats>): void {
  const oldMax = maxHp(m);
  let rem = EV_TOTAL;
  for (const k of STAT_KEYS) {
    const v = Math.max(0, Math.min(EV_MAX, rem, Math.floor(next[k] ?? 0)));
    m.evs[k] = v;
    rem -= v;
  }
  const nm = maxHp(m);
  if (m.hp > 0) m.hp = Math.max(1, Math.min(nm, m.hp + Math.max(0, nm - oldMax)));
}

/** まとめて複数レベル上げる（おおきなキャンディ・きたえや用）。1 回分の結果にまとめて返す */
export function jumpLevel(m: Monster, delta: number): LevelUpResult | null {
  const steps = Math.min(Math.max(0, Math.floor(delta)), MAX_LEVEL - m.level);
  if (steps <= 0) return null;
  const before = calcStats(m);
  const learned: string[] = [];
  const pending: string[] = [];
  for (let i = 0; i < steps; i++) {
    const r = levelUp(m);
    for (const id of r.learned) if (!learned.includes(id)) learned.push(id);
    for (const id of r.pending) if (!pending.includes(id) && !learned.includes(id)) pending.push(id);
  }
  return { level: m.level, before, after: calcStats(m), learned, pending: pending.slice(-4) };
}

/** 個体値 0 のトグル（true = 0 にした / false = 31 に戻した） */
export function toggleIvZero(m: Monster, key: StatKeyHp): boolean {
  const next = !m.ivZero?.[key];
  if (next) {
    m.ivZero = { ...(m.ivZero ?? {}), [key]: true };
  } else if (m.ivZero) {
    delete m.ivZero[key];
    if (!Object.keys(m.ivZero).length) delete m.ivZero;
  }
  if (m.hp > 0) m.hp = Math.min(m.hp, maxHp(m));
  return next;
}

/**
 * レベルや持ち物、なつき度から、いま進化できる先。時間帯・天気の 条件（EvoMethod の time・weather）は env で みる
 * （省略時は フィールドの いまの ようす game/weather.ts の worldEnv）
 */
export function evolutionTarget(m: Monster, trigger: { level?: boolean; item?: string }, env: WorldEnv = worldEnv()): string | null {
  const s = speciesOf(m);
  if (m.item === 'stay_stone' && !trigger.item) return null;
  for (const e of s.evo ?? []) {
    if (!SPECIES[e.to]) continue;
    if (!envMatches(e, env)) continue;
    // 地方・持ち物・場所の 条件（本編。docs/v2/MONSTERS.md §8.3）
    if (e.campaign && env.campaign !== e.campaign) continue;
    if (e.heldItem && m.item !== e.heldItem) continue;
    if (trigger.item) { if ('item' in e && e.item === trigger.item) return e.to; continue; }
    if (!trigger.level) continue;
    if ('level' in e && m.level >= e.level) return e.to;
    if ('friendship' in e && m.friendship >= e.friendship) return e.to;
    if ('levelMove' in e && m.moves.some((x) => x.id === e.levelMove)) return e.to;
    if ('levelUp' in e) return e.to; // どの レベルでも（time・weather・area は 上の envMatches で みた）
  }
  return null;
}

/** 進化させる（HP は減っていた分を保つ） */
export function evolve(m: Monster, to: string): string[] {
  const oldMax = maxHp(m);
  const oldSpecies = speciesOf(m);
  // 持ち物を 持たせて 進化したら その 持ち物は なくなる
  if (oldSpecies.evo?.some((e) => e.to === to && e.heldItem && e.heldItem === m.item)) m.item = null;
  m.species = to;
  delete m.formKey; // 姿は 進化先で きめなおす（game/forms.ts）
  const s = speciesOf(m);
  // 特性は同じ枠のものを引き継ぐ
  const slot = oldSpecies.abilities.indexOf(m.ability);
  if (m.hiddenAbility && s.hidden) m.ability = s.hidden;
  else if (slot >= 0) m.ability = s.abilities[Math.min(slot, s.abilities.length - 1)];
  else m.ability = s.abilities[0];
  const nm = maxHp(m);
  if (m.hp > 0) m.hp = Math.min(nm, m.hp + (nm - oldMax));
  // 進化した瞬間に覚える技（レベル 0 扱いの技はないので、そのレベルの技を確認）
  const pending: string[] = [];
  for (const id of movesLearnedAt(s, m.level)) {
    if (m.moves.some((x) => x.id === id)) continue;
    if (m.moves.length < 4) m.moves.push(slotFor(id)); else pending.push(id);
  }
  return pending;
}
