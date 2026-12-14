/**
 * 砂の うみ（第2幕 西 イサゴ。docs/v2/WORLD.md §4.9）の きまり。画面を もたない（テストで たしかめる）。
 *  - ながれずな（FogDef.look 'sand'）: 道（route）を はずれると すなに のまれて 入口（back）へ もどされる（きまりは game/fog.ts）。
 *    道は いつでも 見える。あさ〜ゆうがたは 町の とけいだいの 長い かげが 道の 上に おち、
 *    ゆうがた〜よるは 道の すなてつが あおく ひかる（ゆうがたは どちらも うすく）。
 *  - すなあらし: せまい 視界（world/weather.ts の NARROW_VIEW）。
 */
import type { TimeOfDay } from './clock';

/** ながれずなの 道の 見え方（shadow: かげの すじ・iron: ひかる すなてつ。0〜1 の 濃さ） */
export interface SandCue {
  shadow: number;
  iron: number;
}

/** 時間帯ごとの 道の 見え方。どの 時間帯でも どちらかは はっきり 見える（0.5 以上） */
export function quicksandCue(time: TimeOfDay): SandCue {
  switch (time) {
    case 'morning': return { shadow: 0.85, iron: 0 };
    case 'day': return { shadow: 1, iron: 0 };
    case 'evening': return { shadow: 0.55, iron: 0.6 };
    case 'night': return { shadow: 0, iron: 1 };
  }
}

/** しんきろう（昼の まぼろし）が 見える 時間帯か */
export function mirageTime(time: TimeOfDay): boolean {
  return time === 'morning' || time === 'day';
}
