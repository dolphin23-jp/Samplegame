/**
 * マップ（実行時の形）。MapDef（文字で書いた地形＋オブジェクト）を読み込んで、タイルの配列にする。
 * 当たり判定のうち「地形と建物・置き物」で決まる部分もここに置く（人の位置はフィールド側で足す）。
 */
import { BUILDINGS } from '../world/assets';
import type { BuildingObj, MapDef, MapObj } from '../world/types';
import { CHARS, SOLID, T, TILE } from './tiles';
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
  /** 潮と 水位で かわった マス（マスの 番号 → タイル。game/tide.ts。地面の 絵は もとの tiles で 焼く） */
  over?: Map<number, number>;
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

/** いまの タイル（潮で かわった マスは かわった あとの もの） */
export function tileAt(m: MapData, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return T.VOID;
  const i = y * m.w + x;
  if (m.over) {
    const o = m.over.get(i);
    if (o !== undefined) return o;
  }
  return m.tiles[i];
}

/** もとの タイル（潮を 見ない。地面の 絵を 焼く ground.ts が つかう） */
export function baseTileAt(m: MapData, x: number, y: number): number {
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

// ------------------------------------------------------------ 物の 場所の 索引（大きな マップでも 物を 全部 なめない）
/** 描く ための 区画の 1 辺（マス） */
const CELL = 8;

interface ObjIndex {
  /** マスごとの 物の 番号（建物・大きな 置き物・踏むと 動く イベントは 広さぶん、建物は 扉の マスも。小さい 順） */
  tiles: Map<number, number[]>;
  /** 区画（CELL マス四方）ごとの 物の 番号（物の 左上の マスで 分ける。小さい 順） */
  cells: number[][];
  cols: number;
  rows: number;
  /** 物の 高さの 最大（ドット。画面の 上に はみ出す 建物を さがす 幅） */
  maxH: number;
}

const indexes = new WeakMap<MapData, ObjIndex>();

/** 物の 索引（マップごとに 1 回 作る。def.objects は 読みこんだ あと 変えない きまり。blockers と 同じ） */
function objIndex(m: MapData): ObjIndex {
  const hit = indexes.get(m);
  if (hit) return hit;
  const cols = Math.max(1, Math.ceil(m.w / CELL));
  const rows = Math.max(1, Math.ceil(m.h / CELL));
  const ix: ObjIndex = { tiles: new Map(), cells: Array.from({ length: cols * rows }, () => []), cols, rows, maxH: 0 };
  const put = (x: number, y: number, i: number) => {
    if (!inside(m, x, y)) return;
    const k = y * m.w + x;
    const l = ix.tiles.get(k);
    if (!l) ix.tiles.set(k, [i]);
    else if (l[l.length - 1] !== i) l.push(i);
  };
  (m.def.objects ?? []).forEach((o, i) => {
    let w = 1;
    let h = 1;
    if (o.kind === 'building') ({ w, h } = BUILDINGS[o.sprite]);
    else if (o.kind === 'decor' || o.kind === 'trigger') { w = o.w ?? 1; h = o.h ?? 1; }
    for (let y = o.y; y < o.y + h; y++) for (let x = o.x; x < o.x + w; x++) put(x, y, i);
    if (o.kind === 'building') { const [dx, dy] = doorOf(o); put(dx, dy, i); }
    const cx = Math.min(cols - 1, Math.max(0, Math.floor(o.x / CELL)));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor(o.y / CELL)));
    ix.cells[cy * cols + cx].push(i);
    ix.maxH = Math.max(ix.maxH, (o.kind === 'building' || o.kind === 'decor' ? h : 1) * TILE);
  });
  indexes.set(m, ix);
  return ix;
}

const NONE: readonly number[] = [];

/** そのマスに かかる 物の 番号（def.objects の 番号。小さい 順）。広さの ある 物は 広さぶん、建物は 扉の マスも */
export function objectsAt(m: MapData, x: number, y: number): readonly number[] {
  if (!inside(m, x, y)) return NONE;
  return objIndex(m).tiles.get(y * m.w + x) ?? NONE;
}

/**
 * 左上の マスが (tx0, ty0)〜(tx1, ty1) の あたりに ある 物の 番号（小さい 順。区画で さがすので すこし 外の 物も まじる。
 * 呼ぶ 側で 本当の 位置を 確かめる）
 */
export function objectsNear(m: MapData, tx0: number, ty0: number, tx1: number, ty1: number): number[] {
  const ix = objIndex(m);
  const out: number[] = [];
  const cx0 = Math.max(0, Math.floor(tx0 / CELL));
  const cy0 = Math.max(0, Math.floor(ty0 / CELL));
  const cx1 = Math.min(ix.cols - 1, Math.floor(tx1 / CELL));
  const cy1 = Math.min(ix.rows - 1, Math.floor(ty1 / CELL));
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) out.push(...ix.cells[cy * ix.cols + cx]);
  return out.sort((a, b) => a - b);
}

/** 物の 高さの 最大（ドット） */
export function objectsMaxH(m: MapData): number {
  return objIndex(m).maxH;
}

/** 動かない物で ふさがっているか（人は含まない）。overTile=true なら床の種類（水など）は見ず、物だけを見る（なみのり・水の上の視線） */
export function staticBlocked(m: MapData, x: number, y: number, flags: Record<string, boolean>, overTile = false): boolean {
  if (!inside(m, x, y)) return true;
  const t = tileAt(m, x, y);
  if (!overTile && SOLID.has(t)) return true;
  const objs = m.def.objects ?? [];
  // そのマスに かかる 物だけを 見る（索引。番号の 小さい 順なので、前と 同じ 物が 先に 見つかる）
  const here = objectsAt(m, x, y);
  if (m.blockers[y * m.w + x]) {
    // 扉の無い建物の中は通れない。建物が消えている（フラグ）ときは通れる
    const bi = here.find((i) => {
      const o = objs[i];
      return o.kind === 'building' && x >= o.x && y >= o.y && x < o.x + BUILDINGS[o.sprite].w && y < o.y + BUILDINGS[o.sprite].h;
    });
    if (bi !== undefined && present(objs[bi], flags)) return true;
  }
  for (const i of here) {
    const o = objs[i];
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
