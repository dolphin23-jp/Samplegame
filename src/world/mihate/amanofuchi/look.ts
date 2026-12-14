/**
 * あまのふち・イタダキむら・てんの いただき・かぜのぼりの どうじょうの 見た目（MapDef.groundTex・look・scenery）。
 * 雲より 上の 高原: かぜに さらされた みじかい 草・ガレの まだら・ひらたい 石を しいた だんだんの みち・もみと はいまつ・
 * いしづみ・かざぬのの さお。どれも 見た目だけ（当たり判定は かわらない）。
 */
import type { MapDef, MapLook, SceneryDef } from '../../types';
import { noise } from '../hatenashi/grid';

/** 地面: 草 → 高原の 草、草の まだら → ガレ まじりの こけもも、道 → 石の だんだん、島の 断面は もとの 土 */
export const HIGHLAND_GROUND: NonNullable<MapDef['groundTex']> = {
  grass: 'alpine_moor', grassDark: 'alpine_dark', path: 'stonestep', soil: 'path',
};

export const HIGHLAND_LOOK: MapLook = {
  trees: ['pine', 'pine', 'tree_fir', 'tree_fir', 'tree_krumm'],
  rocks: ['boulder', 'outcrop', 'outcrop', 'cairn_grey'],
  flowers: [['#f4f0f8', '#c8c0d8'], ['#f0d860', '#c0a030'], ['#b8c8f8', '#8098d0']],
};

/**
 * 見るだけの 置き物: 道に となる 木・岩の マス（もともと 歩けない）の いくつかを かざぬのの さおに（cover）、
 * 草地に ガレ（地面に はりつく）。seed で 場所を かえる
 */
export function highlandScenery(rows: string[], seed: number, poles = 0.3): SceneryDef[] {
  const out: SceneryDef[] = [];
  const at = (x: number, y: number) => rows[y]?.[x] ?? ' ';
  const nearPath = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === '=');
  let last = -9;
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const c = at(x, y);
      const n = noise(x, y, seed);
      if ((c === 'T' || c === 'o') && nearPath(x, y) && n < poles && y * 1000 + x - last > 3) {
        out.push({ sprite: 'streamer_pole', x, y, cover: true });
        last = y * 1000 + x;
      } else if (c === '.' && at(x + 1, y) === '.' && n > 0.975) {
        out.push({ sprite: 'scree', x, y, w: 2, flat: true });
      }
    }
  }
  return out;
}
