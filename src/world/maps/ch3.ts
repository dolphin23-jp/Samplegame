/**
 * 第3章: 7ばんすいどう → 古都ツキミヤ（試練7）→ 大遺跡（ヨイヤミ団アジト）→ 天の橋 → アマツシマ（試練8・空の祭壇）
 * → 天空の塔（ライバル・四天・空の王者）→ エンディング → クリア後（バトル施設 かざしるべの やかた は facility.ts）。
 * マップは場所ごとに ch3_*.ts に分けて書き、ここで まとめる。
 */
import type { MapDef } from '../types';
import { SEA_MAPS } from './ch3_sea';
import { TSUKIMIYA_MAPS } from './ch3_tsukimiya';
import { RUINS_MAPS } from './ch3_ruins';
import { SKY_MAPS } from './ch3_sky';
import { TOWER_MAPS } from './ch3_tower';
import { MAPS as FACILITY_MAPS } from './facility';

export const MAPS: MapDef[] = [...SEA_MAPS, ...TSUKIMIYA_MAPS, ...RUINS_MAPS, ...SKY_MAPS, ...TOWER_MAPS, ...FACILITY_MAPS];
