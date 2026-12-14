/**
 * クリア後 B（docs/v2/STORY.md §2.8 さいごの 行・§5.7、FEATURES.md §16）。あたらしい マップは なく、
 * ほかの 区域の マップに パッチ（patch.ts）で 人・台本・入った ときの イベントを 足す。
 *  - leaders.ts しるべ守の 本気（8 にん。試練の 場。週に 1 回）
 *  - shiho.ts 四方守と 院長の 再戦（週に 1 回）と 5 にん れんせん
 *  - kei.ts スミナワ ちずてんの ケイ（毎週。手持ちは 週で 3 とおり）
 *  - usuzumi.ts 霧守ウスズミの 依頼（ノロシ。4 つ）
 *  - riddles.ts ニジミの なぞなぞ（ヨツツジの いちば。1 日 1 もん）
 *  - hoshiyomi.ts うろつく ホシヨミ（はれた 夜）
 *  - dojo.ts 手合わせ所（モトイ・ヨツツジ・ノロシ）の でし頭と クリア後の 手持ち
 */
import type { GoalDef } from '../../../game/quests';
import type { MihateArea } from '../index';
import { PG } from '../postgame/flags';
import { DOJO_TRAINERS } from '../motoi_rooms';
import { YOTSU_DOJO_TRAINERS } from '../chuuban/trainers';
import { NOROSHI_DOJO_TRAINERS } from '../noroshi/trainers';
import { DESHI_HEAD_TRAINERS, postgameCopy } from './dojo';
import { HOSHIYOMI_PATCHES } from './hoshiyomi';
import { KEI_PATCHES, KEI_WEEKLY_TRAINERS } from './kei';
import { LEADER_PATCHES, LEADER_REMATCH_TRAINERS } from './leaders';
import { NIJIMI_PATCHES } from './riddles';
import { SHIHO_PATCHES, SHIHO_REMATCH_TRAINERS } from './shiho';
import { HOLDOUT_TRAINER, USUZUMI_PATCHES, USUZUMI_QUESTS } from './usuzumi';

/** 手合わせ所の あいての クリア後の 手持ち（`<id>_pg`） */
export const DOJO_PG_TRAINERS = [...DOJO_TRAINERS, ...YOTSU_DOJO_TRAINERS, ...NOROSHI_DOJO_TRAINERS].map(postgameCopy);

export const POSTGAME2_PATCHES = [
  ...LEADER_PATCHES, ...SHIHO_PATCHES, ...KEI_PATCHES, ...USUZUMI_PATCHES, ...NIJIMI_PATCHES, ...HOSHIYOMI_PATCHES,
];

/**
 * つぎの 目あて（クリア後 A の そらの おうじゃの あと）。どちらから でも よいので 組に する。
 * ぜんぶ おわったら 目あては なし（しるべ守の 本気・ケイ・なぞなぞ などは 週ごと・日ごとの あそび）
 */
export const POSTGAME2_GOALS: GoalDef[] = [
  {
    group: 'mh_postgame_b', when: { flag: PG.oujaWon }, until: { flag: 'mh_pg_kirimori_done' },
    text: 'ノロシの ひろばの きりもり ウスズミの しごとを てつだおう', target: 'noroshi',
  },
  {
    group: 'mh_postgame_b', when: { flag: PG.oujaWon }, until: { flag: 'mh_ut_first' },
    text: 'ミシラズの うみの うつろいじまの いせきへ', target: 'utsuroi_isle',
  },
];

export const POSTGAME2_AREA: MihateArea = {
  id: 'postgame2',
  maps: [],
  trainers: [
    ...LEADER_REMATCH_TRAINERS, ...SHIHO_REMATCH_TRAINERS, ...KEI_WEEKLY_TRAINERS, HOLDOUT_TRAINER,
    ...DESHI_HEAD_TRAINERS, ...DOJO_PG_TRAINERS,
  ],
  quests: USUZUMI_QUESTS,
  goals: POSTGAME2_GOALS,
  patches: POSTGAME2_PATCHES,
};
