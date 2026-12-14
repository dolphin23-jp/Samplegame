/**
 * ヨハク団の 本拠（`toomi_base_1f`〜`3f`。32×32 ×3。旧測図隊の 遠見台。docs/v2/WORLD.md §4.15・STORY.md §2.6・§5.6 F1〜F3）。
 *  1F: ぬりて 2 人。よこの かべの すきまを ぬって 北東の 階段へ
 *  2F: ぬりて 1 人。西がわの せまい とおり口に カスレ（F1。とおり口の 手前の 列で はじまる）→ 北西の 階段
 *  3F: ぬりて 1 人。北の 間に 団長 ウスズミ（F2 → F3。間の 手前の 列で はじまる）。裏日誌（伝承 27）・屋上の まど（名所）
 * 負けても とおり口の 人は のこり、もう 1 ど 列を ふむと やりなおせる（とじこめ なし。tests/toomi.test.ts）。
 */
import type { MapDef, MapObj } from '../../types';
import { CAST } from '../cast';
import { item, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { baseEnterScript, kasureLastScript, lore27Script, usuzumiAfterScript, usuzumiScript } from './events';
import { BASE_DOOR } from './field';
import { LM, TO } from './flags';

const S = 32;
/** 階段（1F 上り・2F 下り、2F 上り、3F 下り） */
export const STAIRS = {
  up1: { x: 28, y: 3 },
  up2: { x: 3, y: 3 },
  down3: { x: 3, y: 29 },
} as const;
/** カスレの 立つ とおり口（2F）と ウスズミ（3F） */
export const KASURE_GAP = { x: 8, y: 14 };
export const USUZUMI = { x: 16, y: 5 };
/** できごとの はじまる 列 */
export const KASURE_ROW = 15;
export const USUZUMI_ROW = 9;

function floor(extra: (g: Grid) => void): string[] {
  const g = new Grid(S, S, 'X');
  g.rect(1, 2, S - 2, S - 3, 'f');
  extra(g);
  return g.rows();
}

const COMMON = { theme: 'ruins' as const, bgm: 'mh_yohaku', battleBg: 'ruins', noRide: true, roofed: true,
  ambience: { id: 'wind_plains', volume: 0.25 }, groundTex: { floor: 'ruinfloor' } };

// ------------------------------------------------------------ 1F
const ROWS_1F = floor((g) => {
  g.rect(15, S - 1, 2, 1, 'f');
  // よこの かべ 2 本（下は 西と 東に すきま、上は まんなかに すきま）
  g.rect(1, 20, S - 2, 1, 'X').rect(4, 20, 2, 1, 'f').rect(26, 20, 2, 1, 'f');
  g.rect(1, 10, S - 2, 1, 'X').rect(15, 10, 2, 1, 'f');
  for (const [x, y] of [[8, 14], [23, 14], [8, 25], [23, 25], [10, 5], [21, 5]] as [number, number][]) g.set(x, y, 'X');
  g.set(STAIRS.up1.x, STAIRS.up1.y, '^');
});
const OBJ_1F: MapObj[] = [
  { kind: 'trigger', x: 1, y: S - 3, w: S - 2, h: 1, hideIf: TO.baseEnter, script: baseEnterScript },
  sign(12, 21, 'かべいっぱいの しろい まる。\nしたに ふるい ちずの せんが すけている。', { style: 'none' }),
  prop('yohaku_banner', 12, 28), prop('yohaku_banner', 19, 28),
  prop('crate', 2, 22), prop('crate', 3, 22), prop('crate', 2, 23), prop('barrel', 29, 22), prop('barrel', 29, 23),
  prop('crate', 12, 15), prop('crate', 19, 15), prop('crate', 2, 12), prop('barrel', 29, 12),
  prop('rubble', 6, 27), prop('ruin_broken', 25, 26), prop('lamp', 13, 24), prop('lamp', 18, 24),
  prop('table', 24, 13), prop('chair', 25, 13), prop('ruin_block', 6, 6), prop('rubble', 26, 7), prop('lamp', 13, 12), prop('lamp', 18, 12),
  prop('old_telescope', 24, 4, { text: 'そくずたいの とおめがね。\nうみの ほうを むいた まま さびている。' }),
  { kind: 'trainer', x: 5, y: 16, trainer: 'mh_grunt_to_a', sprite: CAST.yohaku_m.char, facing: 'down', sight: 4,
    after: 'だんちょうは…… ほんとうは\nだれにも きずついて ほしくない。' },
  { kind: 'trainer', x: 16, y: 8, trainer: 'mh_grunt_to_b', sprite: CAST.yohaku_f.char, facing: 'down', sight: 3,
    after: 'カスレさんは 2かい。\nいまは だれの はなしも きかない。' },
  item('toomi_base_1f', 1, 2, 3, 'drop_l', { count: 2 }),
  item('toomi_base_1f', 2, 29, 29, 'cure_all', { hidden: true }),
];
export const BASE_1F: MapDef = {
  id: 'toomi_base_1f', name: 'ヨハクだん ほんきょ 1かい', ...COMMON,
  rows: ROWS_1F,
  objects: OBJ_1F,
  warps: [
    { x: 15, y: S - 1, to: 'toomi', tx: BASE_DOOR.x, ty: BASE_DOOR.y + 1, entry: 'from_base' },
    { x: 16, y: S - 1, to: 'toomi', tx: BASE_DOOR.x, ty: BASE_DOOR.y + 1, entry: 'from_base' },
    { x: STAIRS.up1.x, y: STAIRS.up1.y, to: 'toomi_base_2f', tx: STAIRS.up1.x, ty: STAIRS.up1.y + 1, entry: 'from_1f' },
  ],
  entries: {
    from_field: { x: 15, y: S - 2, facing: 'up' },
    from_2f: { x: STAIRS.up1.x, y: STAIRS.up1.y + 1, facing: 'down' },
  },
};

// ------------------------------------------------------------ 2F（カスレ）
const ROWS_2F = floor((g) => {
  g.set(STAIRS.up1.x, STAIRS.up1.y, '^').set(STAIRS.up2.x, STAIRS.up2.y, '^');
  // まんなかの たての かべ（下で まわる）
  g.rect(16, 2, 1, 23, 'X');
  // 西の よこの かべ（せまい とおり口に カスレ）
  g.rect(1, KASURE_GAP.y, 15, 1, 'X').set(KASURE_GAP.x, KASURE_GAP.y, 'f');
  for (const [x, y] of [[22, 9], [26, 9], [22, 18], [26, 18], [5, 20], [11, 20]] as [number, number][]) g.set(x, y, 'X');
});
const OBJ_2F: MapObj[] = [
  { kind: 'trigger', x: 1, y: KASURE_ROW, w: 15, h: 1, hideIf: TO.kasureLast, script: kasureLastScript },
  { kind: 'npc', id: 'kasure_to', x: KASURE_GAP.x, y: KASURE_GAP.y, sprite: CAST.kasure.char, facing: 'down', move: 'still',
    hideIf: TO.kasureLast, script: kasureLastScript },
  prop('yohaku_banner', 4, 12), prop('yohaku_banner', 12, 12),
  prop('crate', 18, 3), prop('crate', 19, 3), prop('barrel', 30, 14), prop('crate', 18, 28), prop('crate', 19, 28),
  prop('crate', 2, 28), prop('barrel', 14, 28),
  prop('rubble', 3, 8), prop('ruin_broken', 22, 4), prop('lamp', 20, 12), prop('lamp', 28, 24), prop('table', 9, 24), prop('chair', 10, 24),
  sign(6, 1, 'ちずが いちまい はってある。\nしまが ぜんぶ しろく ぬられている。', { style: 'none' }),
  { kind: 'trainer', x: 24, y: 22, trainer: 'mh_grunt_to_c', sprite: CAST.yohaku_m.char, facing: 'left', sight: 4,
    after: 'カスレさんの しまの はなし、\nきいた ことある？ …… つらいよな。' },
  item('toomi_base_2f', 1, 29, 29, 'full_berry', { count: 2 }),
  item('toomi_base_2f', 2, 2, 4, 'pp_drop'),
  item('toomi_base_2f', 3, 13, 3, 'revive', { hidden: true }),
];
export const BASE_2F: MapDef = {
  id: 'toomi_base_2f', name: 'ヨハクだん ほんきょ 2かい', ...COMMON,
  rows: ROWS_2F,
  objects: OBJ_2F,
  warps: [
    { x: STAIRS.up1.x, y: STAIRS.up1.y, to: 'toomi_base_1f', tx: STAIRS.up1.x, ty: STAIRS.up1.y + 1, entry: 'from_2f' },
    { x: STAIRS.up2.x, y: STAIRS.up2.y, to: 'toomi_base_3f', tx: STAIRS.down3.x, ty: STAIRS.down3.y - 1, entry: 'from_2f' },
  ],
  entries: {
    from_1f: { x: STAIRS.up1.x, y: STAIRS.up1.y + 1, facing: 'down' },
    from_3f: { x: STAIRS.up2.x, y: STAIRS.up2.y + 1, facing: 'down' },
  },
};

// ------------------------------------------------------------ 3F（ウスズミ）
const ROWS_3F = floor((g) => {
  g.set(STAIRS.down3.x, STAIRS.down3.y, '^');
  // 北の 間の 柱
  for (const [x, y] of [[10, 4], [22, 4], [10, 7], [22, 7]] as [number, number][]) g.set(x, y, 'X');
  // 南の 部屋の しきり
  g.rect(1, 18, 10, 1, 'X').rect(21, 18, 10, 1, 'X');
  for (const [x, y] of [[8, 23], [23, 23], [15, 25], [16, 25]] as [number, number][]) g.set(x, y, 'X');
});
const OBJ_3F: MapObj[] = [
  { kind: 'trigger', x: 1, y: USUZUMI_ROW, w: S - 2, h: 1, hideIf: TO.usuzumi, script: usuzumiScript },
  { kind: 'npc', id: 'usuzumi_to', x: USUZUMI.x, y: USUZUMI.y, sprite: CAST.usuzumi.char, facing: 'down', move: 'still',
    hideIf: TO.usuzumi, script: usuzumiScript },
  { kind: 'npc', id: 'usuzumi_after', x: USUZUMI.x, y: USUZUMI.y, sprite: CAST.usuzumi.char, facing: 'down', move: 'still',
    showIf: TO.usuzumi, script: usuzumiAfterScript },
  prop('yohaku_banner', 13, 3), prop('yohaku_banner', 19, 3),
  sign(26, 1, 'まどの そとは いちめんの きりの うみ。\nとおくに ノロシの のろしが みえる。', { style: 'none', landmark: LM.okujo }),
  prop('old_journal', 5, 21, { script: lore27Script }),
  prop('desk', 6, 21, { text: 'ふるい つくえ。 ひきだしに\nいんの しるしが ほってある。' }),
  prop('bookshelf', 2, 20), prop('bookshelf', 3, 20), prop('bookshelf', 28, 20), prop('bookshelf', 29, 20),
  prop('lamp', 13, 11), prop('lamp', 19, 11), prop('lamp', 13, 16), prop('lamp', 19, 16),
  prop('rubble', 3, 12), prop('ruin_block', 28, 12), prop('ruin_broken', 5, 26), prop('rubble', 26, 26),
  { kind: 'trainer', x: 16, y: 14, trainer: 'mh_grunt_to_d', sprite: CAST.yohaku_f.char, facing: 'down', sight: 4,
    after: 'だんちょうに あう なら、\nちゃんと はなしを きいて あげて。' },
  item('toomi_base_3f', 1, 29, 28, 'drop_l', { count: 2 }),
  item('toomi_base_3f', 2, 2, 12, 'cure_all', { hidden: true }),
];
export const BASE_3F: MapDef = {
  id: 'toomi_base_3f', name: 'ヨハクだん ほんきょ 3かい', ...COMMON, bgm: 'mh_yohaku',
  rows: ROWS_3F,
  objects: OBJ_3F,
  warps: [
    { x: STAIRS.down3.x, y: STAIRS.down3.y, to: 'toomi_base_2f', tx: STAIRS.up2.x, ty: STAIRS.up2.y + 1, entry: 'from_3f' },
  ],
  entries: { from_2f: { x: STAIRS.down3.x, y: STAIRS.down3.y - 1, facing: 'up' } },
};

export const TOOMI_BASE: MapDef[] = [BASE_1F, BASE_2F, BASE_3F];
