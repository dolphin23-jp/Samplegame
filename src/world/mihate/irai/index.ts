/**
 * 依頼の のこり（docs/v2/STORY.md §7 の 設計まちだった 12 と Q29 の 3 だんめ・Q07 の スケッチ）。
 * 区域の ファイルは なるべく なおさず、postgame2/patch.ts の パッチで 人・置き物・台本を 足す。
 * ほかの 区域の 人（クリア後の ウスズミ・院長の 再戦 など）を つつむので、MIHATE_AREAS では POSTGAME2_AREA の あと。
 */
import type { MihateArea } from '..';
import { FURUSATO_PATCHES, FURUSATO_QUESTS, SHIOANA_MAP } from './furusato';
import { MOTOI_IRAI_PATCHES, MOTOI_IRAI_QUESTS } from './motoi';
import { KAWAZOKO_MAP, WATASHI_IRAI_PATCHES } from './watashi';
import { IRAI_TRAINERS, YOTSU_IRAI_PATCHES, YOTSU_IRAI_QUESTS } from './yotsutsuji';

export const IRAI_AREA: MihateArea = {
  id: 'irai',
  maps: [SHIOANA_MAP, KAWAZOKO_MAP],
  trainers: IRAI_TRAINERS,
  quests: [...FURUSATO_QUESTS, ...MOTOI_IRAI_QUESTS, ...YOTSU_IRAI_QUESTS],
  patches: [...FURUSATO_PATCHES, ...MOTOI_IRAI_PATCHES, ...YOTSU_IRAI_PATCHES, ...WATASHI_IRAI_PATCHES],
};
