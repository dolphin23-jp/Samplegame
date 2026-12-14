/**
 * クリア後の 雲の 上の 見た目（MapDef.groundTex・look・scenery）。docs/v2/WORLD.md §4.16。
 *  くもの かよいじ: かぜに なびく しろっぽい 草と くもごけ・しろい 石の みち・しろ石の はし・かぜで まがった ひくい 木・
 *    ふうりんの さお と ふきながし（雲の はしの たもと と いくつかの 岩の かわり）
 *  くうろの もん: ふるい そらの やしろ（しろ石の 敷石・雲から たつ はしら・床の まるい 象嵌。門の ゆらめきは 置き物の 絵）
 *  そらの みなと: 石だたみの ひろばと 方位の もよう・板の さんばしと てすり・にもつの はこ・てつの がいとう
 * どれも 見た目だけ（当たり判定は かわらない。立つ 絵は 歩けない マスだけ。tests/scenery.test.ts）。
 */
import type { MapDef, MapLook, SceneryDef } from '../../types';
import { noise } from '../hatenashi/grid';

/** 雲の 上の 地面（tools/pixelize/look_tex.py） */
export const SKY_GROUND: NonNullable<MapDef['groundTex']> = {
  grass: 'cloudmoss', grassDark: 'cloudmoss_dark', path: 'cloudstone', pave: 'skypave', soil: 'cloudrock',
};

const SKY_FLOWERS: [string, string][] = [['#ffffff', '#d8e4f0'], ['#d4e4ff', '#9ab4e0'], ['#fff4c8', '#e0d098']];

export const SKY_LOOK: MapLook = {
  tall: 'cloud',
  rocks: ['cloud_boulder', 'cloud_boulder_s', 'sky_shrub', 'cloud_boulder', 'sky_shrub'],
  flowers: SKY_FLOWERS,
};

/**
 * くもの かよいじ: 岩の マスの いくつかを ふうりんの さお・ふきながしに（cover）、雲の はしの たもとの 雲の マスに さお。
 * bridges は はしの 四角（はしの 左右の 雲の マスに 立てる）
 */
export function kayoijiScenery(rows: string[], bridges: { x: number; y: number; w: number; h: number }[]): SceneryDef[] {
  const out: SceneryDef[] = [];
  const at = (x: number, y: number) => rows[y]?.[x] ?? ' ';
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (at(x, y) !== 'o') continue;
      const n = noise(x, y, 1611);
      if (n < 0.22) out.push({ sprite: 'chime_post', x, y, cover: true });
      else if (n < 0.4) out.push({ sprite: 'sky_streamer', x, y, cover: true });
    }
  }
  for (const b of bridges) {
    for (const [x, y, sprite] of [[b.x - 1, b.y + 1, 'chime_post'], [b.x + b.w, b.y + b.h - 2, 'sky_streamer']] as [number, number, string][]) {
      if (at(x, y) === 'C') out.push({ sprite, x, y });
    }
  }
  return out;
}

/** くうろの もん: 雲から たつ はしら（雲の マスだけ）と まんなかの 床の 象嵌。cx・cy は まるい いしだたみの まんなか */
export function gateScenery(rows: string[], cx: number, cy: number): SceneryDef[] {
  const at = (x: number, y: number) => rows[y]?.[x] ?? ' ';
  const pillars: [number, number, string][] = [
    [cx - 10, cy - 1, 'sky_pillar'], [cx + 10, cy - 1, 'sky_pillar'],
    [cx - 8, cy - 5, 'sky_pillar_broken'], [cx + 8, cy - 5, 'sky_pillar_broken'],
    [cx - 8, cy + 5, 'sky_pillar_broken'], [cx + 8, cy + 5, 'sky_pillar'],
  ];
  return [
    { sprite: 'shrine_ring', x: cx - 2, y: cy - 2, w: 5, h: 5, flat: true },
    ...pillars.filter(([x, y]) => at(x, y) === 'C').map(([x, y, sprite]) => ({ sprite, x, y })),
  ];
}

/** そらの みなと: 道は 石だたみ、さんばし（p）は 板、にもつの はこ・がいとうは みなとの 絵 */
export const MINATO_GROUND: NonNullable<MapDef['groundTex']> = { ...SKY_GROUND, path: 'harbor_cobble', pave: 'harbor_cobble' };
export const MINATO_LOOK: MapLook = {
  tall: 'cloud',
  flowers: SKY_FLOWERS,
  pave: 'pier',
  props: { crate: 'cargo_crates', lamp: 'harbor_lamp' },
};

/** そらの みなと: ひろばの 方位の もよう・いこいばの しきいし（床）と さんばしの てすり（雲の マス）。junction は 道の まじわる ところ */
export function minatoScenery(junction: { x: number; y: number }): SceneryDef[] {
  return [
    { sprite: 'plaza_rose', x: junction.x - 2, y: junction.y - 2, w: 5, h: 5, flat: true },
    { sprite: 'paving_patch', x: 6, y: 7, w: 4, h: 3, flat: true },
    { sprite: 'pier_rail', x: 28, y: 10, w: 2 },
    { sprite: 'pier_rail', x: 28, y: 14, w: 2, dy: -26 },
  ];
}
