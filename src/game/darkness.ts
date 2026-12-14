/**
 * 暗さの 計算（MapDef.darkness。docs/v2/WORLD.md §4.11）。画面に よらない 計算だけ（テストで たしかめる）。
 * 描くのは overworld/fieldDark.ts。
 *  - ともった 灯り: flag の ない 灯りと、flag が 立った 灯り
 *  - 主人公の 見える 半径: radius ＋ grow × ともった 結晶の灯の 数（上限 max）
 *  - 暗さの こさ: depth（時間帯ごと なら となりの 時間帯と なめらかに まぜる）＋ dim
 */
import { timeBlend, TIMES_OF_DAY } from './clock';
import type { DarkDef, DarkLamp, MapDef } from '../world/types';

export const DARK_DEFAULTS = { radius: 64, grow: 10, max: 150, lampR: 72, depth: 0.9 } as const;

type Flags = Record<string, boolean>;

/** ともっている 灯り */
export function litLamps(d: DarkDef, flags: Flags): DarkLamp[] {
  return (d.lamps ?? []).filter((l) => !l.flag || !!flags[l.flag]);
}

/** 結晶の灯（フラグで ともる 灯り）の うち ともった 数・ぜんぶの 数 */
export function lampCount(d: DarkDef, flags: Flags): { lit: number; total: number } {
  const own = (d.lamps ?? []).filter((l) => l.flag && !l.small);
  return { lit: own.filter((l) => flags[l.flag!]).length, total: own.length };
}

/** 主人公の まわりの 見える 半径（ドット） */
export function viewRadius(d: DarkDef, flags: Flags): number {
  const base = d.radius ?? DARK_DEFAULTS.radius;
  const grow = d.grow ?? DARK_DEFAULTS.grow;
  const max = d.max ?? DARK_DEFAULTS.max;
  return Math.min(max, base + grow * lampCount(d, flags).lit);
}

/** 暗さの こさ（0〜1）。minute は その日の 分 */
export function darkDepth(d: DarkDef, minute: number, flags: Flags): number {
  let k: number;
  const dep = d.depth ?? DARK_DEFAULTS.depth;
  if (typeof dep === 'number') k = dep;
  else {
    const w = timeBlend(minute);
    k = 0;
    for (const t of TIMES_OF_DAY) k += (dep[t] ?? DARK_DEFAULTS.depth) * w[t];
  }
  for (const m of d.dim ?? []) {
    if (m.showIf && !flags[m.showIf]) continue;
    if (m.hideIf && flags[m.hideIf]) continue;
    k += m.add;
  }
  return Math.max(0, Math.min(0.97, k));
}

/** 暗い マップか（くわしい 暗さ か 昔の dark） */
export function isDarkMap(def: Pick<MapDef, 'dark' | 'darkness'>): boolean {
  return !!def.dark || !!def.darkness;
}
