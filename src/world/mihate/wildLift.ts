/**
 * 証の 数で 野生の レベルを あげる 区域（MapDef.wildLift。docs/v2/BALANCE.md §5）。
 * 順番 自由の 幕では 区域に 来る ときの 証の 数が 人ごとに ちがう。出現表は いちばん はやく 来た とき
 * （第1幕 証 0・第2幕 証 3・第3幕 証 6）の 高さで 書き、証が ふえて いれば その ぶん あげる
 * （しるべ守・幹部の 段（tiers）と おなじ 考え。チームの 3〜8 下に なる ように）。
 * あげた ぶんで 進化の レベルを こえた 種族は 進化した すがたで 出る（world/encounters.ts の liftWild）。
 * 区域を ぬけた あとの 道（きたのねみち・きりの ね）は 来る ときの 証が きまって いるので あげない。
 */
import type { MapDef } from '../types';
import type { MihateArea } from './index';

/** 第1幕（証 0〜2 で 来る）: 証 1 で +4、証 2 で +9（第1幕の 道の トレーナーは 固定 なので ひかえめ） */
export const ACT1_LIFT = { 1: 4, 2: 9 } as const;
/** 第2幕（証 3〜5）: 証 4 で +7、証 5 で +14（イサゴの 道の トレーナーの 段と おなじ） */
export const ACT2_LIFT = { 4: 7, 5: 14 } as const;
/** 第3幕（証 6〜7）: 証 7 で +6 */
export const ACT3_LIFT = { 7: 6 } as const;

const BY_AREA: Record<string, Readonly<Record<number, number>>> = {
  hatenashi: ACT1_LIFT, ashinami: ACT1_LIFT, benigara: ACT1_LIFT,
  isago: ACT2_LIFT, neyuki: ACT2_LIFT, sokozora: ACT2_LIFT,
  mishirazu: ACT3_LIFT, amanofuchi: ACT3_LIFT,
};
/** 区域の なかでも あげない マップ（幕の あとで とおる 道） */
const FIXED = new Set(['sokusen11', 'kiri_no_ne']);

/** 区域の マップに wildLift を つける（出現表の ある もので、書いて いない もの だけ） */
export function applyWildLift(areas: readonly MihateArea[]): void {
  for (const a of areas) {
    const lift = BY_AREA[a.id];
    if (!lift) continue;
    for (const m of a.maps as MapDef[]) {
      if (FIXED.has(m.id) || m.wildLift || !(m.encounters || m.zones?.length)) continue;
      m.wildLift = lift;
    }
  }
}
