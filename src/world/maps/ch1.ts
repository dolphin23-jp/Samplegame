/**
 * 第1章のマップ（1ばんどうろ → カザミし → 2ばんどうろ・ささやきの もり → コモレビむら → 3ばんどうろ・カネヤマこうどう → カネヤマちょう）。
 * 中身は ch1_kazami.ts / ch1_komorebi.ts / ch1_kaneyama.ts に分けて書いている（共通の フラグ・道具は ch1_shared.ts）。
 */
import type { MapDef } from '../types';
import { MAPS_KANEYAMA } from './ch1_kaneyama';
import { MAPS_KAZAMI } from './ch1_kazami';
import { MAPS_KOMOREBI } from './ch1_komorebi';

export const MAPS: MapDef[] = [...MAPS_KAZAMI, ...MAPS_KOMOREBI, ...MAPS_KANEYAMA];
