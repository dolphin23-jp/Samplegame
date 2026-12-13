/**
 * 地図の 踏破（docs/v2/FEATURES.md §10）: 入った マップと 見つけた 名所を セーブに のこす。
 * セーブの visited は 入った マップの id、landmarks は 見つけた 名所の id（どちらも 省略できる）。
 * むかしの セーブには visited が 無いので、とべる 町の フラグ visited_<id>（フィールドが 立てる）も 入った ことに する。
 */
import type { SaveData } from '../save/save';

/** マップに 入った（はじめてなら true） */
export function recordVisit(s: SaveData, mapId: string): boolean {
  const list = (s.visited ??= []);
  if (list.includes(mapId)) return false;
  list.push(mapId);
  return true;
}

export function isVisited(s: SaveData, mapId: string): boolean {
  return !!s.visited?.includes(mapId) || !!s.flags[`visited_${mapId}`];
}

/** 名所を 見つけた（はじめてなら true） */
export function addLandmark(s: SaveData, id: string): boolean {
  const list = (s.landmarks ??= []);
  if (list.includes(id)) return false;
  list.push(id);
  return true;
}

export function hasLandmark(s: SaveData, id: string): boolean {
  return !!s.landmarks?.includes(id);
}
