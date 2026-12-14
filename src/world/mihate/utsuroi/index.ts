/**
 * クリア後: うつろいの いせき（docs/v2/FEATURES.md §15・STORY.md §5.7 Z4）。
 * 入口の うつろいじま（isle.ts）は ミシラズの 区域の マップ（mishirazu/isles.ts から 出す）。
 * 階は 表に なく、id から その場で 作る（floor.ts の resolveFloor。しくみは src/game/utsuroi.ts）。
 * できごと（うけつけ・階段・休みの 部屋・主・全滅）は flow.ts（動的 import）。
 */
import type { MihateArea } from '../index';
import { resolveFloor } from './floor';

export const UTSUROI_AREA: MihateArea = {
  id: 'utsuroi',
  maps: [],
  dynamic: { resolve: resolveFloor },
};
