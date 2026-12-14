/**
 * のろし台（noroshi_beacon・_2f・_3f）の 中の 見た目（MapDef.groundTex・look・scenery）。docs/v2/WORLD.md §4.12。
 * あらく きった 石の かべ・ふるい 板の 床・かべの あぶら ランプ・まきの たくわえ・なわ・あいずの はた。
 * 3 かいの のろしの 火は てつの おおきな ひばち（look.props で たき火 → ひばち、まき → 火の ない ひばち。
 * 火の つく・きえる きまりは rooms.ts の 置き物の when・showIf・hideIf の まま）。どれも 見た目だけ（当たり判定は かわらない）。
 */
import type { MapDef, MapLook, SceneryDef } from '../../types';

/** 床と かべ（tools/pixelize/interior_tex.py） */
export const BEACON_GROUND: NonNullable<MapDef['groundTex']> = { tilef: 'beacon_floor', floor: 'beacon_floor', iwall: 'beacon_wall' };

/** 3 かい: たき火 → てつの ひばち（火は mihateArtInterior.ts の drawInteriorFx）、まき → 火の ない ひばち、まど → 石の かべの まど */
export const BEACON_TOP_LOOK: MapLook = { props: { campfire: 'beacon_brazier', firewood: 'beacon_brazier_cold', window: 'beacon_window' } };

/** かべ（y=1 の かべの マス）に かける もの */
const wall = (sprite: string, x: number, w = 1): SceneryDef => ({ sprite, x, y: 1, w });

export const BEACON_1F_SCENERY: SceneryDef[] = [
  wall('oil_lamp_wall', 3), wall('flag_rack', 5), wall('oil_lamp_wall', 7), wall('wood_store', 9, 2),
  { sprite: 'rope_coil', x: 9, y: 7, flat: true },
];

export const BEACON_2F_SCENERY: SceneryDef[] = [
  wall('flag_rack', 1), wall('oil_lamp_wall', 3), wall('wood_store', 5, 2), wall('oil_lamp_wall', 8), wall('rope_hank', 10),
  { sprite: 'rope_coil', x: 9, y: 4, flat: true },
];

export const BEACON_3F_SCENERY: SceneryDef[] = [
  // ひばちの 下の 石の だい（3×3。ひばちは (5, 4)）
  { sprite: 'hearth_slab', x: 4, y: 3, w: 3, h: 3, flat: true },
  wall('wood_store', 1, 2), wall('oil_lamp_wall', 3), wall('flag_rack', 7), wall('rope_hank', 10),
];
