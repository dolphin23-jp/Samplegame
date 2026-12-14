/**
 * きりぶえの やぐら（`kiribue_tower_1f`〜`3f`。20×20 ×3。docs/v2/WORLD.md §4.14・STORY.md §2.5）。
 * カスレが たかだいの みなみの がけに たてた 木の やぐら。ふえの 音を 雲の うみじゅうに とどける。
 *  1F: ぬりて（mh_grunt_am_a）→ 2F: ぬりて（mh_grunt_am_b）→ 3F: カスレ（events.ts の kasureScript。2 つめの できごとなら タッグ）
 *  カスレの あと トウゲが ふえの つつと やぐらの 上の 半分を こわす（AM.towerBroken。3F に がれき、外の 絵も かわる）。
 */
import type { MapDef, MapObj } from '../../types';
import { CAST } from '../cast';
import { item, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { kasureScript } from './events';
import { AM } from './flags';
import { TOWER_DOOR } from './field';

const S = 20;
/** 階段（1F 上り・2F 下り・2F 上り・3F 下り） */
export const STAIRS = {
  up1: { x: 15, y: 2 },
  up2: { x: 4, y: 2 },
  down3: { x: 4, y: 18 },
} as const;

/** 木の やぐらの 床（まわりは かべ。上 2 だんは かべの かお） */
function floor(extra: (g: Grid) => void): string[] {
  const g = new Grid(S, S, 'X');
  g.rect(1, 2, S - 2, S - 3, 'f');
  extra(g);
  return g.rows();
}

// ------------------------------------------------------------ 1F
const ROWS_1F = floor((g) => {
  g.set(STAIRS.up1.x, STAIRS.up1.y, '^');
  g.rect(9, S - 1, 2, 1, 'f');
  // はしらの ならび
  for (const [x, y] of [[5, 6], [14, 6], [5, 13], [14, 13]] as [number, number][]) g.set(x, y, 'X');
});
const OBJ_1F: MapObj[] = [
  sign(7, 17, 'やぐらの かべに しろい まるの しるし。\n「ちずを けせ」と かきなぐって ある。', { style: 'none' }),
  prop('crate', 3, 4), prop('crate', 4, 4), prop('crate', 3, 5), prop('barrel', 16, 16), prop('barrel', 17, 16),
  prop('crate', 8, 9), prop('crate', 9, 9), prop('crate', 11, 9), prop('crate', 12, 9),
  prop('pickaxe_rack', 16, 9), prop('rubble', 2, 15),
  { kind: 'trainer', x: 14, y: 3, trainer: 'mh_grunt_am_a', sprite: CAST.yohaku_m.char, facing: 'down', sight: 4,
    after: 'うえには いかせない……\nはず だった。' },
  item('kiribue_tower_1f', 1, 2, 3, 'drop_l'),
];
export const TOWER_1F: MapDef = {
  id: 'kiribue_tower_1f', name: 'きりぶえの やぐら 1かい', theme: 'ruins', bgm: 'mh_yohaku', battleBg: 'ruins', noRide: true,
  ambience: { id: 'wind_plains', volume: 0.3 },
  rows: ROWS_1F,
  objects: OBJ_1F,
  warps: [
    { x: 9, y: S - 1, to: 'amanofuchi', tx: TOWER_DOOR.x, ty: TOWER_DOOR.y + 1, entry: 'from_tower' },
    { x: 10, y: S - 1, to: 'amanofuchi', tx: TOWER_DOOR.x, ty: TOWER_DOOR.y + 1, entry: 'from_tower' },
    { x: STAIRS.up1.x, y: STAIRS.up1.y, to: 'kiribue_tower_2f', tx: STAIRS.up1.x, ty: STAIRS.up1.y + 1, entry: 'from_1f' },
  ],
  entries: {
    from_field: { x: 9, y: S - 2, facing: 'up' },
    from_2f: { x: STAIRS.up1.x, y: STAIRS.up1.y + 1, facing: 'down' },
  },
};

// ------------------------------------------------------------ 2F
const ROWS_2F = floor((g) => {
  g.set(STAIRS.up1.x, STAIRS.up1.y, '^').set(STAIRS.up2.x, STAIRS.up2.y, '^');
  // まんなかの かべ（南の すきまから まわる）
  g.rect(10, 2, 1, 13, 'X');
  for (const [x, y] of [[14, 13], [3, 15], [6, 9]] as [number, number][]) g.set(x, y, 'X');
});
const OBJ_2F: MapObj[] = [
  prop('crate', 12, 3), prop('crate', 12, 4), prop('crate', 16, 7), prop('crate', 17, 7), prop('barrel', 2, 11),
  prop('crate', 9, 12), prop('crate', 9, 13), prop('crate', 12, 16),
  { kind: 'trainer', x: 3, y: 5, trainer: 'mh_grunt_am_b', sprite: CAST.yohaku_f.char, facing: 'right', sight: 4,
    after: 'もう すきに しなさいよ……。' },
  item('kiribue_tower_2f', 1, 17, 17, 'full_berry'),
  item('kiribue_tower_2f', 2, 8, 3, 'cure_all', { hidden: true }),
];
export const TOWER_2F: MapDef = {
  id: 'kiribue_tower_2f', name: 'きりぶえの やぐら 2かい', theme: 'ruins', bgm: 'mh_yohaku', battleBg: 'ruins', noRide: true,
  ambience: { id: 'wind_plains', volume: 0.4 },
  rows: ROWS_2F,
  objects: OBJ_2F,
  warps: [
    { x: STAIRS.up1.x, y: STAIRS.up1.y, to: 'kiribue_tower_1f', tx: STAIRS.up1.x, ty: STAIRS.up1.y + 1, entry: 'from_2f' },
    { x: STAIRS.up2.x, y: STAIRS.up2.y, to: 'kiribue_tower_3f', tx: STAIRS.down3.x, ty: STAIRS.down3.y - 1, entry: 'from_2f' },
  ],
  entries: {
    from_1f: { x: STAIRS.up1.x, y: STAIRS.up1.y + 1, facing: 'down' },
    from_3f: { x: STAIRS.up2.x, y: STAIRS.up2.y + 1, facing: 'down' },
  },
};

// ------------------------------------------------------------ 3F（ふえの つつ）
const ROWS_3F = floor((g) => {
  g.set(STAIRS.down3.x, STAIRS.down3.y, '^');
});
const OBJ_3F: MapObj[] = [
  // カスレの できごと（ふえの つつの 前の よこ一列）
  { kind: 'trigger', x: 1, y: 11, w: S - 2, h: 1, hideIf: AM.kasureBeaten, script: kasureScript },
  { kind: 'npc', id: 'kasure_am', x: 10, y: 6, sprite: CAST.kasure.char, facing: 'up', move: 'still', hideIf: AM.kasureBeaten },
  { kind: 'npc', id: 'grunt_am_top', x: 13, y: 7, sprite: CAST.yohaku_m.char, facing: 'down', move: 'still', hideIf: AM.kasureBeaten,
    text: 'カスレさまの じゃまは させないぞ……\nでも ふえの おと、 みみが いたい。' },
  { kind: 'npc', id: 'touge_tower', x: 10, y: 14, sprite: CAST.touge.char, facing: 'up', move: 'still', showIf: 'mh_am_never' },
  { kind: 'npc', id: 'hakobe_am', x: 11, y: 14, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_am_never' },
  // ふえの つつ（くずれたら がれき）
  prop('fog_horn', 9, 3, { w: 3, hideIf: AM.towerBroken, text: 'ふえの かたちを した おおきな つつ。\nだいに しるべいしが はめこまれて いる。' }),
  prop('fog_horn_broken', 9, 3, { w: 3, showIf: AM.towerBroken, text: 'まっぷたつに われた ふえの つつ。\nもう ならない。' }),
  ...([[13, 2], [15, 3], [16, 5], [17, 2], [14, 8], [17, 9], [16, 12]] as [number, number][])
    .map(([x, y]) => prop('rubble', x, y, { showIf: AM.towerBroken })),
  sign(2, 3, 'かべの むこうに くもの うみ。\nやぐらの うえは かぜが つよい。', { style: 'none' }),
  prop('crate', 2, 8), prop('crate', 17, 15),
];
export const TOWER_3F: MapDef = {
  id: 'kiribue_tower_3f', name: 'きりぶえの やぐら 3かい', theme: 'ruins', bgm: 'mh_yohaku', battleBg: 'ruins', noRide: true,
  ambience: { id: 'wind_plains', volume: 0.6 },
  rows: ROWS_3F,
  objects: OBJ_3F,
  warps: [
    { x: STAIRS.down3.x, y: STAIRS.down3.y, to: 'kiribue_tower_2f', tx: STAIRS.up2.x, ty: STAIRS.up2.y + 1, entry: 'from_3f' },
  ],
  entries: { from_2f: { x: STAIRS.down3.x, y: STAIRS.down3.y - 1, facing: 'up' } },
};

export const KIRIBUE_TOWER: MapDef[] = [TOWER_1F, TOWER_2F, TOWER_3F];
