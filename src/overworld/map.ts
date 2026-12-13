/**
 * マップ（実行時の形）。MapDef（文字で書いた地形＋オブジェクト）を読み込んで、タイルの配列にする。
 * 当たり判定のうち「地形と建物・置き物」で決まる部分もここに置く（人の位置はフィールド側で足す）。
 */
import { BUILDINGS } from '../world/assets';
import type { BuildingObj, MapDef, MapObj } from '../world/types';
import { CHARS, SOLID, T } from './tiles';
import { envMatches, worldEnv, type WorldEnv } from '../game/weather';

export interface MapData {
  def: MapDef;
  id: string;
  name: string;
  w: number;
  h: number;
  tiles: Uint8Array;
  /** 建物・固い置き物でふさがっているマス（1 = 通れない）。扉のマスは 0 */
  blockers: Uint8Array;
}

const cache = new Map<string, MapData>();

export function parseMap(def: MapDef): MapData {
  const hit = cache.get(def.id);
  if (hit && hit.def === def) return hit;
  const h = def.rows.length;
  const w = Math.max(...def.rows.map((r) => [...r].length));
  const tiles = new Uint8Array(w * h);
  def.rows.forEach((row, y) => {
    const cs = [...row];
    for (let x = 0; x < w; x++) {
      const c = cs[x] ?? ' ';
      const t = CHARS[c];
      if (t === undefined) throw new Error(`${def.id}: 知らない文字「${c}」(${x},${y})`);
      tiles[y * w + x] = t;
    }
  });
  const blockers = new Uint8Array(w * h);
  const m: MapData = { def, id: def.id, name: def.name, w, h, tiles, blockers };
  for (const o of def.objects ?? []) {
    if (o.kind === 'building') {
      const b = BUILDINGS[o.sprite];
      if (!b) throw new Error(`${def.id}: 知らない建物 ${o.sprite}`);
      for (let y = 0; y < b.h; y++) {
        for (let x = 0; x < b.w; x++) {
          const tx = o.x + x;
          const ty = o.y + y;
          if (tx < 0 || ty < 0 || tx >= w || ty >= h) continue;
          blockers[ty * w + tx] = x === b.door[0] && y === b.door[1] ? 0 : 1;
        }
      }
    }
  }
  cache.set(def.id, m);
  return m;
}

export function tileAt(m: MapData, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return T.VOID;
  return m.tiles[y * m.w + x];
}

export function inside(m: MapData, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < m.w && y < m.h;
}

export function buildingSize(o: BuildingObj): { w: number; h: number; door: [number, number] } {
  return BUILDINGS[o.sprite];
}

/** 建物の扉のマス */
export function doorOf(o: BuildingObj): [number, number] {
  const b = BUILDINGS[o.sprite];
  return [o.x + b.door[0], o.y + b.door[1]];
}

/**
 * フラグを見て、そのオブジェクトが今いるか。when（時間帯・天気）は env で みる
 * （省略時は フィールドの いまの ようす。game/weather.ts の worldEnv）
 */
export function present(o: MapObj, flags: Record<string, boolean>, env: WorldEnv = worldEnv()): boolean {
  if (o.when && !envMatches(o.when, env)) return false;
  if (o.hideIf && flags[o.hideIf]) return false;
  if (o.showIf && !flags[o.showIf]) return false;
  if (o.kind === 'item' && flags[o.flag]) return false;
  if (o.kind === 'symbol' && flags[o.flag]) return false;
  return true;
}

/** 地形・建物・固い置き物で通れないか（人は含まない） */
/** 動かない物で ふさがっているか。overTile=true なら床の種類（水など）は見ず、物だけを見る（なみのり・水の上の視線） */
export function staticBlocked(m: MapData, x: number, y: number, flags: Record<string, boolean>, overTile = false): boolean {
  if (!inside(m, x, y)) return true;
  const t = m.tiles[y * m.w + x];
  if (!overTile && SOLID.has(t)) return true;
  if (m.blockers[y * m.w + x]) {
    // 扉の無い建物の中は通れない。建物が消えている（フラグ）ときは通れる
    const b = (m.def.objects ?? []).find((o) => o.kind === 'building' && x >= o.x && y >= o.y
      && x < o.x + BUILDINGS[o.sprite].w && y < o.y + BUILDINGS[o.sprite].h);
    if (b && present(b, flags)) return true;
  }
  for (const o of m.def.objects ?? []) {
    if (o.kind === 'decor' && o.solid && (o.w || o.h)) {
      if (x >= o.x && y >= o.y && x < o.x + (o.w ?? 1) && y < o.y + (o.h ?? 1) && present(o, flags)) return true;
      continue;
    }
    if (o.x !== x || o.y !== y || !present(o, flags)) continue;
    if (o.kind === 'decor' && o.solid) return true;
    if (o.kind === 'sign' && o.style !== 'none') return true;
    if (o.kind === 'item' && !o.hidden) return true;
    if (o.kind === 'symbol') return true;
  }
  return false;
}
