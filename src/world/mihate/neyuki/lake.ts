/**
 * こおりの みずうみ（`neyuki_lake`。40×40。docs/v2/WORLD.md §4.10・STORY.md §3.9・§4.3）。
 * 西が ネユキの もり、北が シラカバむら。まんなかに こおった みずうみ（すべる 床）。
 *  - 北の きし: ぬかれた しるべいしの だい・カスレの できごと（おがわを しらべた あと）。北東に 先代の しるべもりの 小屋。
 *  - きたの きしの そば（x 14〜19, y 17〜21）は 不自然に うすい こおり（潮の 層の u。ひるは 水）。
 *  - 西の いりえ: こおりつりば（つりあなは かたい 置き物）・こおりづりの おやこ。
 *  - 東の きし: オーロラの いし（伝承 16）。
 *  - まんなかの しま（依頼 Q44）: いわの わの 北の すきまから だけ。オーロラの 夜は とまる 所が ひかる。
 */
import type { MapDef, MapObj } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { CAST, talk } from '../cast';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { LM, NF } from './flags';
import { auroraGone, auroraStoneScript, islandScript, kasureScript, lakeStoneScript } from './events';
import { clearUnder } from './clear';

const W = 40;
const H = 40;
const M = 'neyuki_lake';

/** みずうみ（だ円） */
export const LAKE = { cx: 21, cy: 24, rx: 13, ry: 10 } as const;
/** まんなかの しま（3×2） */
export const ISLAND = { x: 25, y: 26, w: 3, h: 2 } as const;
/** うすい こおり（カスレの ふえで うすく なった 所） */
export const THIN = { x: 14, y: 17, w: 6, h: 5 } as const;
/** こおりつりの あな（かたい） */
const HOLES: [number, number][] = [[10, 24], [12, 27], [10, 29]];
/** しまへの すべりかた（北の きし x=20 から 下 → 右 → 下）で とまる 所 */
const GLOW: [number, number][] = [[20, 22], [26, 22]];

function inLake(x: number, y: number): boolean {
  const dx = (x - LAKE.cx) / LAKE.rx;
  const dy = (y - LAKE.cy) / LAKE.ry;
  return dx * dx + dy * dy <= 1;
}

function terrain(): { rows: string[]; layer: string[] } {
  const g = new Grid(W, H, 'n');
  g.paint('P', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 2 || (d < 3 && noise(x, y, 1101) > 0.4);
  });
  g.paint('"', (x, y) => smooth(x, y, 3, 1102) > 0.7 && !inLake(x, y), 'n');
  // みずうみ
  g.paint('i', (x, y) => inLake(x, y));
  // しまと いわの わ（北の まんなかだけ あいている）
  for (let x = ISLAND.x - 1; x <= ISLAND.x + ISLAND.w; x++) for (let y = ISLAND.y - 1; y <= ISLAND.y + ISLAND.h; y++) g.set(x, y, 'o');
  g.rect(ISLAND.x, ISLAND.y, ISLAND.w, ISLAND.h, 'n');
  g.set(ISLAND.x + 1, ISLAND.y - 1, 'i');
  // しまへの みちすじ（いわで とまり、ゆきだまりで とまる）
  g.set(20, 23, 'o').set(26, 22, 'n').set(26, 20, 'o');
  // ほかの いわ・ゆきだまり
  for (const [x, y] of [[13, 25], [16, 29], [24, 31], [31, 20], [31, 28], [11, 19], [33, 25]]) g.set(x, y, 'o');
  for (const [x, y] of [[17, 26], [30, 31]]) g.set(x, y, 'n');
  // 道（西・北）
  g.rect(0, 20, 3, 2, '=');
  g.path([[0, 20], [5, 20], [6, 12], [12, 10], [19, 10]], '=', 2);
  g.path([[19, 0], [19, 11]], '=', 2);
  g.path([[21, 6], [28, 7]], '=', 1);
  // 東の きし（オーロラの いし）
  g.rect(35, 15, 3, 8, 'n', 'P"');
  return {
    rows: g.rows(),
    layer: Array.from({ length: H }, (_, y) => [...Array(W)].map((_, x) => (
      x >= THIN.x && x < THIN.x + THIN.w && y >= THIN.y && y < THIN.y + THIN.h && g.get(x, y) === 'i' ? 'u' : '.')).join('')),
  };
}

const TER = terrain();

function objects(): MapObj[] {
  return [
    sign(3, 18, 'こおりの みずうみ\nきた シラカバむら ・ にし ネユキの もり'),
    sign(21, 3, 'こおりの みずうみ\nこおりが うすい ところが ある。 ちゅうい！'),
    // しるべいし（ぬかれて いる → カスレの あと たてなおす）
    prop('shirube_base', 17, 11, { hideIf: NF.st1, script: lakeStoneScript }),
    prop('shirube_stone', 17, 11, { showIf: NF.st1, script: lakeStoneScript }),
    // カスレの できごと（おがわを しらべた あと。北の きしに 入ると）
    { kind: 'npc', id: 'kasure_ne', x: 17, y: 15, sprite: CAST.kasure.char, facing: 'down', move: 'still', showIf: NF.iceChecked, hideIf: NF.kasureBeaten },
    { kind: 'npc', id: 'grunt_ne_a', x: 15, y: 13, sprite: CAST.yohaku_m.char, facing: 'right', move: 'still', showIf: NF.iceChecked, hideIf: NF.kasureBeaten },
    { kind: 'npc', id: 'zarame_lake', x: 21, y: 12, sprite: CAST.zarame.char, facing: 'left', move: 'still', showIf: NF.iceChecked, hideIf: NF.st1,
      script: async (s) => {
        if (!s.flag(NF.kasureBeaten)) await talk(s, 'zarame', 'ふあん', '…… あの ひと、 ふえで\nこおりを うすく してる。');
        else await talk(s, 'zarame', 'ふあん', '…… しるべいし、 だいに\nもどして あげて。');
      } },
    { kind: 'npc', id: 'hakobe_ne', x: 20, y: 9, sprite: CAST.hakobe.char, facing: 'down', move: 'still', showIf: 'mh_ne_never' },
    { kind: 'trigger', x: 6, y: 10, w: 26, h: 1, showIf: NF.iceChecked, hideIf: NF.kasureBeaten, script: kasureScript },
    // 先代の しるべもりの 小屋（北東の きし）
    { kind: 'building', x: 27, y: 4, sprite: 'cabin', to: 'neyuki_cabin', tx: 4, ty: 6 },
    sign(31, 7, 'せんだいの しるべもりの こや', { style: 'post' }),
    prop('firewood', 32, 5), prop('snow_lantern', 26, 7, { light: { r: 50, color: '#ffc870' } }),
    // オーロラの いし（伝承 16）
    prop('stone_tablet', 36, 18, { script: auroraStoneScript }),
    // こおりつりば（めじるし）
    sign(4, 23, 'こおりつりば。\nあなの ふちには ちかよらない こと。', { landmark: LM.tsuriba }),
    prop('ice_hut', 3, 25, { w: 2 }),
    ...HOLES.map(([x, y]) => prop('ice_hole', x, y, { text: 'こおりに あいた つりあな。\nくらい みずが ゆれている。' })),
    // しま（依頼 Q44: オーロラの 夜に たつ）
    { kind: 'trigger', x: ISLAND.x, y: ISLAND.y, w: ISLAND.w, h: ISLAND.h, script: islandScript },
    ...GLOW.map(([x, y]): MapObj => ({ kind: 'decor', x, y, sprite: 'glow_drift', solid: false,
      when: { time: ['night'], weather: ['aurora'] }, light: { r: 26, color: '#90ffd8' } })),
    ...([[ISLAND.x, ISLAND.y], [ISLAND.x + 2, ISLAND.y]] as [number, number][]).map(([x, y]): MapObj => ({
      kind: 'decor', x, y, sprite: 'glow_drift', solid: false, when: { time: ['night'], weather: ['aurora'] } })),
    // トレーナー
    { kind: 'trainer', x: 5, y: 28, trainer: 'mh_ne_t_hyouka', sprite: 'fisher', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 4, y: 31, trainer: 'mh_ne_t_oyako', sprite: 'fisher', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 4, y: 32, trainer: 'mh_ne_t_oyako', id: 'oyako2', sprite: 'girl', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 33, y: 33, trainer: 'mh_ne_t_mizore', sprite: 'ace_m', facing: 'up', sight: 2 },
    // ひと
    { kind: 'npc', x: 7, y: 22, sprite: 'fisher', facing: 'right', move: 'still', script: async (s) => {
      await s.say('この まえ、 なかまが うすい こおりを\nふみぬいて おちたんだ。', 'こおりづり');
      await s.say('ひるは あそこ、 みずが でて いる。\nよるに なると また こおるんだが……。', 'こおりづり');
    } },
    // 道具
    item(M, 1, ISLAND.x + 2, ISLAND.y + 1, 'drop_l', { hidden: true }),
    item(M, 2, 30, 31, 'cure_frz', { count: 2 }),
    item(M, 3, 36, 21, 'high_capsule', { hidden: true }),
    item(M, 4, 3, 35, 'revive'),
  ];
}

// TODO(bgm): mh_taiga（いまは しらかばみちと おなじ 曲）・よるは mh_taiga_night
const OBJS = objects();
export const NEYUKI_LAKE: MapDef = {
  id: M, name: 'こおりの みずうみ', theme: 'snow', area: 'snowforest', battleBg: 'snow',
  bgm: 'mh_route_b', bgmNight: 'mh_plains_night',
  ambience: [{ id: 'wind_plains', weather: ['blizzard'] }, { id: 'wind_plains', volume: 0.6 }],
  rows: clearUnder(TER.rows, OBJS),
  tides: { layer: TER.layer },
  objects: OBJS,
  onEnter: auroraGone,
  warps: [
    { x: 0, y: 20, to: 'neyuki', tx: 86, ty: 52, entry: 'from_lake' },
    { x: 0, y: 21, to: 'neyuki', tx: 86, ty: 53, entry: 'from_lake' },
    { x: 19, y: 0, to: 'shirakaba', tx: 19, ty: 38, entry: 'from_lake' },
    { x: 20, y: 0, to: 'shirakaba', tx: 20, ty: 38, entry: 'from_lake' },
  ],
  entries: {
    from_neyuki: { x: 1, y: 20, facing: 'right' },
    from_shirakaba: { x: 19, y: 1, facing: 'down' },
    from_cabin: { x: 29, y: 8, facing: 'down' },
  },
  encounters: {
    grass: [
      { species: 'soriko', min: 34, max: 37, weight: 15 },
      { species: 'yukiwatari', min: 36, max: 39, weight: 10 },
      { species: 'nebukuro_mihate', min: 35, max: 38, weight: 12 },
      { species: 'fubukimashira', min: 36, max: 40, weight: 8 },
      { species: 'ginyoku', min: 36, max: 39, weight: 8 },
      { species: 'yukienaga', min: 35, max: 38, weight: 10, time: ['morning', 'day'] },
      { species: 'yomiakari_mihate', min: 36, max: 40, weight: 8, time: ['night'] },
      { species: 'mizoreko', min: 34, max: 38, weight: 12, weather: ['snow', 'blizzard', 'aurora'] },
      { species: 'tsuraragi', min: 36, max: 39, weight: 6 },
      { species: 'matsuryu_mihate', min: 38, max: 40, weight: 2 },
    ],
    water: [
      { species: 'kitaboshi', min: 34, max: 38, weight: 80 },
      { species: 'mizugomori', min: 34, max: 37, weight: 20 },
    ],
  },
};
