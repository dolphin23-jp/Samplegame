/**
 * マップデータ。地形はタイル番号の配列、建物・看板・NPC・シンボル個体などは「オブジェクト」として持つ。
 */
import { T } from './tiles';
import type { Facing } from './characters';

export interface House { kind: 'house'; x: number; y: number; door: number; roof: string; roofD: string; text: string }
export interface Sign { kind: 'sign'; x: number; y: number; text: string }
export interface Npc { kind: 'npc'; x: number; y: number; facing: Facing; text: string }
export interface Symbol { kind: 'symbol'; x: number; y: number; species: string; level: number; flag: string; text: string }
export type MapObject = House | Sign | Npc | Symbol;

export interface MapData {
  id: string;
  name: string;
  w: number;
  h: number;
  tiles: Uint8Array;
  objects: MapObject[];
  bgm: string;
  /** 草むらで出会うモンスター（種族、レベル範囲、重み） */
  encounters: { species: string; min: number; max: number; weight: number }[];
}

export function tileAt(m: MapData, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return T.TREE;
  return m.tiles[y * m.w + x];
}

/** パイロット用の村（里山の村のたたき台） */
export function buildTestVillage(): MapData {
  const w = 30;
  const h = 22;
  const tiles = new Uint8Array(w * h).fill(T.GRASS);
  const set = (x: number, y: number, t: number) => { if (x >= 0 && y >= 0 && x < w && y < h) tiles[y * w + x] = t; };
  const rect = (x0: number, y0: number, x1: number, y1: number, t: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t);
  };
  // 草の模様
  let s = 12345;
  const r = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < w * h; i++) if (r() < 0.18) tiles[i] = T.GRASS2;
  for (let i = 0; i < 26; i++) set(2 + Math.floor(r() * 26), 2 + Math.floor(r() * 18), T.FLOWERS);
  // 外周の森
  rect(0, 0, w - 1, 1, T.TREE); rect(0, h - 2, w - 1, h - 1, T.TREE);
  rect(0, 0, 1, h - 1, T.TREE); rect(w - 2, 0, w - 1, h - 1, T.TREE);
  rect(2, 2, 2, 4, T.TREE); rect(26, 18, 27, 19, T.TREE);
  // 道
  rect(3, 8, 26, 8, T.PATH);
  rect(5, 6, 5, 7, T.PATH);
  rect(19, 6, 19, 7, T.PATH);
  rect(14, 9, 14, 19, T.PATH);
  // 池
  rect(20, 11, 25, 14, T.WATER); rect(21, 15, 24, 15, T.WATER);
  // 草むら
  rect(3, 12, 10, 17, T.TALL); rect(4, 18, 8, 19, T.TALL);
  rect(23, 2, 26, 5, T.TALL);
  // 柵・岩・遺跡の柱
  rect(15, 10, 18, 10, T.FENCE);
  set(9, 10, T.ROCK); set(25, 9, T.ROCK); set(11, 18, T.ROCK);
  set(20, 17, T.RUIN); set(24, 17, T.RUIN); set(20, 19, T.RUIN); set(24, 19, T.RUIN);
  rect(21, 17, 23, 19, T.GRASS);
  // 看板
  set(12, 7, T.SIGN); set(15, 19, T.SIGN); set(19, 16, T.SIGN);

  const objects: MapObject[] = [
    { kind: 'house', x: 4, y: 3, door: 1, roof: '#d86048', roofD: '#a8403a', text: 'カギが かかっている。\n（家の中は 体験版で つくります）' },
    { kind: 'house', x: 18, y: 3, door: 1, roof: '#4888d8', roofD: '#2f62a8', text: 'るすの ようだ。\n（家の中は 体験版で つくります）' },
    { kind: 'sign', x: 12, y: 7, text: 'さとやまの むら\n〜 ちいさな 冒険の はじまる ところ 〜' },
    { kind: 'sign', x: 15, y: 19, text: 'みなみ：1ばん どうろ\n（体験版で 開通予定）' },
    { kind: 'sign', x: 19, y: 16, text: 'ふるい いせきの はしら。\nなにかの もようが かすかに ひかっている……' },
    { kind: 'npc', x: 11, y: 10, facing: 'down', text: 'くさむらに 入ると モンスターが とびだしてくるよ。\nいせきの おくには つよい けはいが するんだ。\nB を おしながら あるくと はしれるよ！' },
    { kind: 'symbol', x: 22, y: 18, species: 'runemask', level: 12, flag: 'symbol_runemask_1', text: 'ふしぎな 石の かおが こちらを みている……！' },
  ];
  return {
    id: 'test_village', name: 'さとやまの むら', w, h, tiles, objects, bgm: 'route1',
    encounters: [
      { species: 'watabo', min: 3, max: 5, weight: 70 },
      { species: 'shiokaze', min: 4, max: 6, weight: 30 },
    ],
  };
}
