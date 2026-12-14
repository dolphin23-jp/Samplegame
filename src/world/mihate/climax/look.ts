/**
 * ふうじ しょこ（motoi_archive）の 見た目（MapDef.groundTex・look・scenery・darkness）。docs/v2/STORY.md §5.5 C7。
 * くらい 石の かべと 敷石の 床、ほこりを かぶった たな、てつの おびと ふうじの かみの はこ、かべの くさり、
 * ひくい あぶら ランプの うすあかり。どれも 見た目だけ（当たり判定・しらべる ことは archive.ts の 置き物の まま）。
 */
import type { DarkDef, MapDef, MapLook, SceneryDef } from '../../types';

/** 床と かべ（tools/pixelize/interior_tex.py） */
export const ARCHIVE_GROUND: NonNullable<MapDef['groundTex']> = { tilef: 'vault_floor', floor: 'vault_floor', iwall: 'vault_wall' };

/** たな → ほこりの たな、だい → ふうじの はこ、ちょうちん → ひくい あぶら ランプ、じゅうたん → 床の ふうじの わ */
export const ARCHIVE_LOOK: MapLook = { props: { bookshelf: 'vault_shelf', altar: 'seal_chest', lantern: 'vault_lamp', rug: 'seal_circle' } };

export const ARCHIVE_SCENERY: SceneryDef[] = [
  { sprite: 'seal_tags', x: 5, y: 1 },
  { sprite: 'wall_chain', x: 7, y: 1 },
  { sprite: 'wall_chain', x: 9, y: 1 },
  { sprite: 'seal_tags', x: 16, y: 1 },
  // よみものの つくえの まえの すりきれた じゅうたん（床）
  { sprite: 'vault_rug', x: 3, y: 9, flat: true },
];

/** うすぐらい 地下（ランプ 2 つと つくえの あかり。見える 半径は ひろめ） */
export const ARCHIVE_DARK: DarkDef = {
  radius: 100, grow: 0, max: 150, depth: 0.55,
  lamps: [
    { x: 6, y: 2, r: 84, color: '#ffb860' },
    { x: 10, y: 2, r: 84, color: '#ffb860' },
    { x: 3, y: 8, r: 60, color: '#ffc878', small: true },
  ],
};
