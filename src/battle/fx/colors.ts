/**
 * 演出の色。UI のタイプの色（TYPE_COLORS）は札に使う落ち着いた色なので、光る演出には明るい色を べつに持つ。
 */
import type { Terrain } from '../../data/schema';
import type { TypeId } from '../../data/types';

/** タイプごとの 光の色（白黒の素材に かける） */
export const FX_COLORS: Record<TypeId, string> = {
  normal: '#f0e8d8', fire: '#ff8844', water: '#5cb0ff', grass: '#78e070', electric: '#ffe448', ice: '#a8f0ff',
  fighting: '#ff7850', poison: '#d878f8', ground: '#f0c878', flying: '#c0d8ff', psychic: '#ff78b8', bug: '#c8e848',
  rock: '#e0c888', ghost: '#a888ff', dragon: '#9c7cff', dark: '#b090d8', steel: '#d8e8f8', fairy: '#ffb0e8',
};

/** フィールドの色（地面の光と、はる技の色） */
export const TERRAIN_COLORS: Record<Terrain, string> = {
  electric: '#ffe050', grassy: '#70d860', psychic: '#f070c8', misty: '#ffc0e8',
};

/** '#rrggbb' → [r, g, b] */
export function rgbOf(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
