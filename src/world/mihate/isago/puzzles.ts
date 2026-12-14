/**
 * イサゴの 小さな 謎の きまり（画面を もたない。テストで たしかめる）。
 *  - おおばりの わ（Q40 4）: 3 つの わを まわして しるべいしの ことばの 向きに あわせる。
 *  - はりの とけいだい 1F: みじかい はり と ながい はり。はりの さきが まわりの ろうかを ふさぐ。
 *    入口（みなみにし）から 出口（きたひがし）へは、にし・きた の がわか、みなみ・ひがし の がわの どちらかが あいていれば いける。
 *  - はりの とけいだい 2F: おひさまの 向き（あさ・ひる・ゆうがた）で はしらの かげが うごく。かげの マスだけ わたれる。
 * じょうたいは 変数に もち、showIf に つかう フラグを そろえる（applyX）。
 */
import type { ScriptCtx } from '../../types';

export const DIRS = ['n', 'e', 's', 'w'] as const;
export type Dir = (typeof DIRS)[number];
export const DIR_NAME: Record<Dir, string> = { n: 'きた', e: 'ひがし', s: 'みなみ', w: 'にし' };

// ------------------------------------------------------------ おおばりの わ
/** しるべいし 1・2・3 に きざまれた 向き（わ 1・2・3 を この 向きに） */
export const COMPASS_TARGET: readonly Dir[] = ['w', 'n', 'e'];
export const RING_VAR = ['mh_is_ring1', 'mh_is_ring2', 'mh_is_ring3'] as const;
/** わの はじめの 向き（どれも ずれている） */
export const RING_START: readonly number[] = [2, 3, 1];
export const ringFlag = (i: number, d: Dir): string => `mh_is_ring${i + 1}_${d}`;

export function compassSolved(dirs: readonly Dir[]): boolean {
  return COMPASS_TARGET.every((d, i) => dirs[i] === d);
}

/** わの 向き（変数は 0〜3。まだ さわって いなければ はじめの 向き） */
export function ringDir(s: ScriptCtx, i: number): Dir {
  const v = s.getVar(RING_VAR[i]);
  return DIRS[(v > 0 ? v - 1 : RING_START[i]) % 4];
}

/** わの 向きの フラグを そろえる */
export function applyRings(s: ScriptCtx): void {
  for (let i = 0; i < 3; i++) {
    const d = ringDir(s, i);
    for (const x of DIRS) s.set(ringFlag(i, x), x === d);
  }
}

/** わを 1 つ まわす（時計まわり） */
export function turnRing(s: ScriptCtx, i: number): Dir {
  const cur = DIRS.indexOf(ringDir(s, i));
  s.setVar(RING_VAR[i], ((cur + 1) % 4) + 1);
  applyRings(s);
  return ringDir(s, i);
}

// ------------------------------------------------------------ 1F: とけいの はり
export const HOUR_VAR = 'mh_is_hour';
export const MIN_VAR = 'mh_is_min';
/** はじめは みじかい はり きた・ながい はり ひがし（どちらの がわも ふさがって いる） */
export const CLOCK_START = { hour: 'n' as Dir, min: 'e' as Dir };
export const hourFlag = (d: Dir): string => `mh_is_hour_${d}`;
export const minFlag = (d: Dir): string => `mh_is_min_${d}`;

/** 入口から 出口へ いけるか（にし・きたが どちらも あいているか、みなみ・ひがしが どちらも あいているか） */
export function clockOpen(hour: Dir, min: Dir): boolean {
  const cut = new Set([hour, min]);
  return (!cut.has('w') && !cut.has('n')) || (!cut.has('s') && !cut.has('e'));
}

export function clockState(s: ScriptCtx): { hour: Dir; min: Dir } {
  const h = s.getVar(HOUR_VAR);
  const m = s.getVar(MIN_VAR);
  return { hour: h > 0 ? DIRS[(h - 1) % 4] : CLOCK_START.hour, min: m > 0 ? DIRS[(m - 1) % 4] : CLOCK_START.min };
}

export function applyClock(s: ScriptCtx): void {
  const { hour, min } = clockState(s);
  for (const d of DIRS) { s.set(hourFlag(d), d === hour); s.set(minFlag(d), d === min); }
}

/** はりを 1 つ すすめる（時計まわり 90 ど） */
export function advanceHand(s: ScriptCtx, which: 'hour' | 'min'): Dir {
  const st = clockState(s);
  const cur = DIRS.indexOf(st[which]);
  s.setVar(which === 'hour' ? HOUR_VAR : MIN_VAR, ((cur + 1) % 4) + 1);
  applyClock(s);
  return clockState(s)[which];
}

export function resetClock(s: ScriptCtx): void {
  s.setVar(HOUR_VAR, 0);
  s.setVar(MIN_VAR, 0);
  applyClock(s);
}

// ------------------------------------------------------------ 2F: おひさまと かげ
export const SUN_VAR = 'mh_is_sun';
export const SUN_NAME = ['あさ', 'ひる', 'ゆうがた'] as const;
export const sunFlag = (k: number): string => `mh_is_sun_${k}`;
/** はしらの かげの ずれ（おひさま 0 あさ: ひがしから → かげは にしへ、1 ひる: まうしろ、2 ゆうがた: ひがしへ） */
export const SHADOW_DX = [-2, 0, 2] as const;

export function sunNow(s: ScriptCtx): number {
  return s.getVar(SUN_VAR) % 3;
}

export function applySun(s: ScriptCtx): void {
  const k = sunNow(s);
  for (let i = 0; i < 3; i++) s.set(sunFlag(i), i === k);
}

export function advanceSun(s: ScriptCtx): number {
  s.setVar(SUN_VAR, (sunNow(s) + 1) % 3);
  applySun(s);
  return sunNow(s);
}

/** 謎の しかけが 立てる フラグ（ぜんぶ。テストで showIf の フラグが 立つ ことを たしかめる） */
export const PUZZLE_FLAGS: readonly string[] = [
  ...[0, 1, 2].flatMap((i) => DIRS.map((d) => ringFlag(i, d))),
  ...DIRS.map(hourFlag), ...DIRS.map(minFlag),
  ...[0, 1, 2].map(sunFlag),
];
