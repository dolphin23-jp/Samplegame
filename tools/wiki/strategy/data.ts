/**
 * 攻略の 分析（tools/wiki/strategy/）と ページの けいさんき（tools/wiki/ui/）が つかう ゲームの データの 小さな 表。
 * ダメージの 計算は tools/wiki/ui/dmg.js（エンジンの うつし）。ここは その L（道具・進化・相性）と、
 * ページへ わたす けいさんきの データ（calc.json）を つくる。
 */
import { ABILITIES } from '../../../src/data/abilities';
import { ITEMS } from '../../../src/data/items';
import { MOVES } from '../../../src/data/moves';
import { NATURES } from '../../../src/data/natures';
import type { MoveData, SpeciesData } from '../../../src/data/schema';
import { ALL_SPECIES_LIST, SPECIES } from '../../../src/data/species';
import { TYPES, TYPE_NAMES, typeMultiplier, type TypeId } from '../../../src/data/types';
import type { DmgLookup } from '../ui/dmg.js';

/** 1: どこでも 進化できる、2: ミハテだけで 進化できる、0: しない（しんかのきせき の 判定） */
export function evoFlag(s: SpeciesData): number {
  const ev = s.evo ?? [];
  if (ev.some((e) => !e.campaign)) return 1;
  return ev.length ? 2 : 0;
}

const EFF = new Map<string, number>();
export function eff(a: string, defs: readonly string[]): number {
  let m = 1;
  for (const d of defs) {
    const k = `${a}>${d}`;
    let v = EFF.get(k);
    if (v === undefined) { v = typeMultiplier(a as TypeId, d as TypeId); EFF.set(k, v); }
    m *= v;
  }
  return m;
}

let lookup: DmgLookup | null = null;
export function dmgLookup(campaign: string | undefined = 'mihate'): DmgLookup {
  if (lookup && lookup.campaign === campaign) return lookup;
  const items: DmgLookup['items'] = {};
  for (const it of Object.values(ITEMS)) if (it.held) items[it.id] = { held: it.held, ...(it.heldType ? { heldType: it.heldType } : {}) };
  const evo: Record<string, number> = {};
  for (const s of ALL_SPECIES_LIST) evo[s.id] = evoFlag(s);
  lookup = { items, evo, campaign, eff };
  return lookup;
}

/** 技の うち 計算に いる ところだけ */
export function moveMini(m: MoveData) {
  const o: Record<string, unknown> = { id: m.id, name: m.name, type: m.type, cat: m.cat, power: m.power, acc: m.acc, pp: m.pp };
  for (const k of ['prio', 'special', 'flags', 'recoil', 'statusChance', 'flinch', 'confuse', 'boosts', 'boostSelf', 'boostChance', 'cond', 'condPower', 'condHits', 'dualType', 'hits', 'crit', 'drain', 'heal', 'status', 'weather', 'terrain', 'doubles'] as const) {
    if (m[k] !== undefined) o[k] = m[k];
  }
  return o;
}

/** ページの けいさんき・チームの くみたて の データ（calc.json） */
export function calcData(learn: Record<string, string[]>) {
  const usedMoves = new Set(Object.values(learn).flat());
  return {
    types: TYPES.map((t) => ({ id: t, n: TYPE_NAMES[t] })),
    chart: TYPES.map((a) => TYPES.map((d) => typeMultiplier(a, d))),
    natures: NATURES.map((n) => ({ id: n.id, up: n.up, down: n.down })),
    /** [名前, タイプ, 種族値, 特性, かくれ特性, 進化（0/1/2）] */
    species: Object.fromEntries(ALL_SPECIES_LIST.map((s) => [s.id, [s.name + (s.formName ? `（${s.formName}）` : ''), s.types, s.base, s.abilities, s.hidden ?? null, evoFlag(s)]])),
    moves: Object.fromEntries(Object.values(MOVES).filter((m) => usedMoves.has(m.id)).map((m) => [m.id, moveMini(m)])),
    /** 種族ごとの おぼえる 技（レベル・まきもの・タマゴ） */
    learn,
    items: Object.values(ITEMS).filter((i) => i.held && i.pocket !== 'key').map((i) => ({ id: i.id, n: i.name, held: i.held, ...(i.heldType ? { ht: i.heldType } : {}) })),
    abilities: Object.fromEntries(Object.values(ABILITIES).map((a) => [a.id, a.name])),
  };
}

export const bst = (s: SpeciesData) => s.base.reduce((a, b) => a + b, 0);
export const spName = (id: string) => { const s = SPECIES[id]; return s ? s.name + (s.formName ? `（${s.formName}）` : '') : id; };
export const tn = (t: string) => TYPE_NAMES[t as TypeId] ?? t;
export const mvName = (id: string) => MOVES[id]?.name ?? id;
export const abName = (id: string) => ABILITIES[id]?.name ?? id;
export const itName = (id: string) => ITEMS[id]?.name ?? id;
