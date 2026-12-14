/**
 * すべてのマップの入口。章ごとのファイル（ch1.ts など）が MapDef の配列を出し、ここでまとめる。
 * 開発用の マップ（dev.ts）は id では 読めるが ALL_MAPS・MAP_IDS には 入れない（世界の テストや 地図の 対象外）。
 */
import type { MapDef } from '../types';
import { MAPS as CH0 } from './ch0';
import { MAPS as CH1 } from './ch1';
import { MAPS as CH2 } from './ch2';
import { MAPS as CH3 } from './ch3';
import { DEV_MAPS } from './dev';
import { MIHATE_DYNAMIC, MIHATE_MAPS } from '../mihate';
import { TRAINERS } from '../trainers';

export const ALL_MAPS: MapDef[] = [...CH0, ...CH1, ...CH2, ...CH3];
const BY_ID = new Map<string, MapDef>();
for (const m of ALL_MAPS) {
  if (BY_ID.has(m.id)) console.warn(`マップ id がかぶっています: ${m.id}`);
  BY_ID.set(m.id, m);
}
// 本編（ミハテ）の マップも id で 引ける（ALL_MAPS は 体験版だけ。本編の 一覧は CAMPAIGNS.mihate.maps）
for (const m of MIHATE_MAPS) {
  if (BY_ID.has(m.id)) console.warn(`マップ id がかぶっています: ${m.id}`);
  BY_ID.set(m.id, m);
}
for (const m of DEV_MAPS) if (!BY_ID.has(m.id)) BY_ID.set(m.id, m);
export const MAP_IDS: string[] = ALL_MAPS.map((m) => m.id);

/** 表に ない id から 作る マップ（うつろいの いせきの 階。mihate/index.ts の DynamicMaps）。トレーナーも 足す */
function dynamicMap(id: string): MapDef | null {
  for (const d of MIHATE_DYNAMIC) {
    const r = d.resolve(id);
    if (!r) continue;
    for (const t of r.trainers) TRAINERS[t.id] = t;
    return r.map;
  }
  return null;
}

export function hasMap(id: string): boolean {
  return BY_ID.has(id) || !!dynamicMap(id);
}

export function getMapDef(id: string): MapDef {
  const m = BY_ID.get(id) ?? dynamicMap(id);
  if (m) return m;
  console.error(`マップ ${id} が ありません。さとやまの村に もどります`);
  return BY_ID.get('satoyama') ?? ALL_MAPS[0];
}

/**
 * 開発用の マップを 足す（src/dev/。開発サーバーの ときだけ 使う）。
 * ALL_MAPS・MAP_IDS には 入れないので、点検・図鑑・とべる 町・行き来の 点検には 出ない。
 */
export function addDevMap(def: MapDef): void {
  BY_ID.set(def.id, def);
}
