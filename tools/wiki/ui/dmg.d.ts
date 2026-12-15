// tools/wiki/ui/dmg.js の 型（テストと tools/wiki/strategy/ から つかう）
export interface DmgLookup {
  items: Record<string, { held?: string; heldType?: string } | undefined>;
  /** 1: どこでも 進化できる、2: ミハテだけで 進化できる、0: 進化しない */
  evo: Record<string, number>;
  campaign?: string;
  eff: (type: string, defTypes: readonly string[]) => number;
}
/* eslint-disable @typescript-eslint/no-explicit-any */
export type AnyBattle = any;
export type AnyMon = any;
export type AnyMove = any;
export const BREAKABLE: Set<string>;
export function stageMult(n: number): number;
export function roundHalfDown(x: number): number;
export function hasAirBalloon(L: DmgLookup, c: AnyMon): boolean;
export function grounded(L: DmgLookup, c: AnyMon): boolean;
export function ignoresAbility(c: AnyMon, t: AnyMon): boolean;
export function moveType(L: DmgLookup, b: AnyBattle, c: AnyMon, mv: AnyMove): string;
export function moveEffectiveness(L: DmgLookup, b: AnyBattle, c: AnyMon, t: AnyMon, mv: AnyMove, type?: string): number;
export function speedOf(L: DmgLookup, b: AnyBattle, c: AnyMon): number;
export function basePower(L: DmgLookup, b: AnyBattle, c: AnyMon, t: AnyMon, mv: AnyMove): number;
export function calcDamage(L: DmgLookup, b: AnyBattle, c: AnyMon, t: AnyMon, mv: AnyMove, type: string, crit: boolean, roll: number, spread?: boolean): { damage: number; eff: number };
export function absorbedBy(L: DmgLookup, b: AnyBattle, c: AnyMon, t: AnyMon, mv: AnyMove, type: string): string | null;
export function hitRange(b: AnyBattle, c: AnyMon, mv: AnyMove): [number, number] | undefined;
export interface Rolls { type: string; eff: number; rolls: number[]; hits: number; absorbed: string | null; fixed: boolean }
export function damageRolls(L: DmgLookup, b: AnyBattle, c: AnyMon, t: AnyMon, mv: AnyMove, opts?: { crit?: boolean; spread?: boolean; hits?: number }): Rolls;
export function koChances(rolls: number[], hp: number): number[];
export const STAT_KEYS: readonly ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export function calcStat(base: readonly number[], key: string, level: number, ev: number, nat?: { up: string | null; down: string | null } | null, iv?: number): number;
export interface CombatantSpec {
  species: string; base: readonly number[]; types: readonly string[]; level?: number; nature?: { up: string | null; down: string | null } | null;
  evs?: Partial<Record<string, number>>; ivs?: Partial<Record<string, number>>; ability?: string; item?: string | null; status?: string | null;
  boosts?: Partial<Record<string, number>>; hpPct?: number; side?: 0 | 1; turnsOut?: number; moved?: boolean; v?: Record<string, unknown>;
}
export function combatant(spec: CombatantSpec): AnyMon;
export function field(f?: {
  weather?: string | null; terrain?: string | null; turn?: number; double?: boolean; time?: string; place?: string;
  a?: { reflect?: boolean; lightScreen?: boolean; tailwind?: boolean }; d?: { reflect?: boolean; lightScreen?: boolean; tailwind?: boolean };
}): AnyBattle;
export function effFromChart(types: readonly string[], chart: readonly (readonly number[])[]): (a: string, defs: readonly string[]) => number;
