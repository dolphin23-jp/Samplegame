/**
 * 2 章「うみと しまじま」のマップ。
 * 4ばんどうろ → ミナト市（試練4） → 5ばんすいどう → シオサイ島（試練5）
 * → 6ばんすいどう → ホムラ島（火山の基地・試練6） ／ 寄り道の ユキミ島。
 */
import type { MapDef } from '../types';
import { MAPS as MAINLAND } from './ch2_mainland';
import { MAPS as SOUTH } from './ch2_south';
import { MAPS as EAST } from './ch2_east';
import { MAPS as YUKIMI } from './ch2_yukimi';

export const MAPS: MapDef[] = [...MAINLAND, ...SOUTH, ...EAST, ...YUKIMI];
