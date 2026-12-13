/**
 * ネユキの もり（`neyuki`。88×88。docs/v2/WORLD.md §4.10・STORY.md §3.9）。
 * 西が しらかばみち（sokusen10）、北東が シラカバむら、南東が こおりの みずうみ、北が きたのねみち（sokusen11）。
 *  - まんなかを 南北に うすい こおりの かわ（潮の 層の u。game/tide.ts）が ながれ、森を 東西に わける。
 *    よる・あさは こおって すべる 床（岸から のると むこうぎしまで すべる）、ひる・ゆうは とけて 水（うきぐで わたる）。
 *    どちらの 時間でも むこうぎしへ 行ける（岸は 南北 ずっと 雪の 地面）。
 *  - こおった おがわ（東）: すべる 床に 3 つの めもりぐい（ザラメと こおりの あつさを しらべる）。
 *  - おおいけ（南東）: すべる 床の まんなかの しま。オーロラの 夜だけ、とまる ところに ひかる ゆきだまりが 出る（ヒント）。
 *  - ふかい ゆき（N）は のりくら。北西の がけの 上の りょうしの こやは つた（よじのぼりづな）。
 */
import type { MapDef, MapObj } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { CAST } from '../cast';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { LM, NF } from './flags';
import { auroraGone, gaugeScript, shirubeScript, thinIceScript, zarameCreekScript } from './events';
import { clearUnder } from './clear';

const W = 88;
const H = 88;
const M = 'neyuki';

/** うすい こおりの かわ（x0〜x1。南北 ずっと）と 両岸 */
export const RIVER = { x0: 42, x1: 45 } as const;
export const BANK_W = RIVER.x0 - 1;
export const BANK_E = RIVER.x1 + 1;
/** 出入口 */
export const WEST = { x: 0, y: 44 };
export const NORTH = { x: 60, y: 0 };
export const NE = { x: W - 1, y: 20 };
export const SE = { x: W - 1, y: 52 };

/** こおった おがわ（すべる 床。西の 岸 x=65 から 入る） */
export const CREEK = { x: 66, y: 28, w: 19, h: 9 } as const;
export const CREEK_ROCKS: [number, number][] = [[67, 31], [67, 36], [70, 34], [74, 28], [74, 33], [78, 28], [80, 28], [80, 29], [83, 33]];
export const CREEK_DRIFTS: [number, number][] = [[73, 32], [75, 29], [77, 28], [79, 36]];
/** めもりぐい（かたい 置き物。すべって となりで とまる） */
export const GAUGE_AT: [number, number][] = [[70, 30], [77, 34], [82, 31]];

/** おおいけ（すべる 床。北の 岸 y=61 から 入る）と まんなかの しま */
export const POND = { x: 52, y: 62, w: 23, h: 19 } as const;
const POND_ROCKS: [number, number][] = [[2, 5], [3, 4], [10, 18], [18, 11], [19, 1], [20, 8], [22, 6], [22, 15]];
const POND_DRIFTS: [number, number][] = [[4, 15], [5, 7], [12, 13], [14, 2], [21, 9]];
/** しまの まわりの いわ（南の まんなか だけ あいている） */
function pondRing(): [number, number][] {
  const out: [number, number][] = [];
  for (let x = 9; x <= 13; x++) for (let y = 7; y <= 11; y++) {
    if (x >= 10 && x <= 12 && y >= 8 && y <= 10) continue;
    if (x === 11 && y === 11) continue;
    out.push([x, y]);
  }
  return out;
}
/** オーロラの 夜に ひかる 所（しまへの すべりかたで とまる 所。POND の 中の 座標） */
const POND_GLOW: [number, number][] = [[11, 6], [21, 6], [21, 9], [21, 18], [11, 18]];

// ------------------------------------------------------------ 地形
function terrain(): { rows: string[]; layer: string[] } {
  const g = new Grid(W, H, 'n');
  // 森（ふちは あつく、なかは かたまり）
  g.paint('P', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 2 || (d < 4 && noise(x, y, 801) > 0.45) || smooth(x, y, 6, 802) > 0.64;
  });
  // ゆきの くさむら・いわ
  g.paint('"', (x, y) => smooth(x, y, 4, 803) > 0.64, 'n');
  g.paint('o', (x, y) => noise(x, y, 804) > 0.988, 'n');

  // うすい こおりの かわ と 両岸（南北 ずっと）
  g.rect(BANK_W - 1, 0, 1, H, 'P').rect(BANK_E + 1, 0, 1, H, 'P');
  g.rect(BANK_W, 0, 1, H, 'n').rect(BANK_E, 0, 1, H, 'n');
  g.rect(RIVER.x0, 0, RIVER.x1 - RIVER.x0 + 1, H, 'i');

  // 西: 道（しらかばみち → かわの きし）
  g.rect(0, WEST.y, 3, 2, '=');
  g.path([[0, 44], [10, 44], [14, 40], [26, 40], [32, 44], [38, 44]], '=', 2);
  g.rect(34, 41, 7, 8, 'n', 'P"o').rect(BANK_W - 1, 42, 1, 6, 'n');
  // 西: 北西の がけの 上の りょうしの こや（つたで のぼる。南の 段差で もどる）
  g.rect(3, 5, 13, 12, 'X').rect(4, 6, 11, 9, 'n');
  g.set(9, 15, 'Z').set(9, 16, 'Z');
  g.set(12, 15, 'n').set(12, 16, 'v');
  g.rect(6, 17, 9, 3, 'n');
  g.path([[10, 19], [10, 30], [12, 38], [12, 42]], '=', 1);
  // 西: ふかい ゆき（きのみ）
  g.rect(19, 54, 8, 7, 'N').rect(18, 53, 10, 1, 'n').rect(18, 61, 10, 1, 'n');
  g.path([[22, 45], [22, 53]], '=', 1);
  g.rect(4, 66, 7, 7, 'N').rect(3, 65, 9, 1, 'n');
  g.path([[7, 46], [7, 65]], '=', 1);
  // 西: もりの なかの ひろば（よるの ひかり）
  g.rect(26, 28, 7, 6, 'n', 'P"o');
  g.path([[29, 34], [29, 40]], '=', 1);

  // 東: かわの きしの ひろば と 道
  g.rect(BANK_E + 1, 41, 6, 8, 'n', 'P"o');
  g.path([[47, 44], [60, 44]], '=', 2);
  g.path([[NORTH.x, 44], [NORTH.x, 0]], '=', 2);
  g.path([[NORTH.x, NE.y], [W - 1, NE.y]], '=', 2);
  g.path([[61, 44], [74, 44], [78, 52], [W - 1, SE.y]], '=', 2);
  g.rect(53, 38, 7, 5, 'n', 'P"o');
  // 東: こおった おがわ（西の 岸から。北・南・東は 森）
  g.rect(CREEK.x - 2, CREEK.y - 1, CREEK.w + 4, CREEK.h + 2, 'P');
  g.rect(CREEK.x, CREEK.y, CREEK.w, CREEK.h, 'i');
  g.rect(CREEK.x - 1, CREEK.y, 1, CREEK.h, 'n');
  g.rect(CREEK.x - 4, CREEK.y + 1, 3, 7, 'n');
  g.rect(NORTH.x + 2, CREEK.y + 2, 2, 3, 'n');
  for (const [x, y] of CREEK_ROCKS) g.set(x, y, 'o');
  for (const [x, y] of CREEK_DRIFTS) g.set(x, y, 'n');
  // 東: おおいけ（北の 岸から。まんなかの しまは 南の すきまから だけ）
  g.rect(POND.x - 1, POND.y - 1, POND.w + 2, POND.h + 2, 'P');
  g.rect(POND.x, POND.y - 1, POND.w, 1, 'n');
  g.rect(POND.x, POND.y, POND.w, POND.h, 'i');
  for (const [x, y] of [...POND_ROCKS, ...pondRing()]) g.set(POND.x + x, POND.y + y, 'o');
  for (const [x, y] of POND_DRIFTS) g.set(POND.x + x, POND.y + y, 'n');
  g.rect(POND.x + 10, POND.y + 8, 3, 3, 'n');
  g.rect(POND.x - 1, POND.y - 3, POND.w + 2, 2, 'n', 'P"o');
  g.path([[70, 46], [70, POND.y - 2]], '=', 1);
  // 東: ふかい ゆき（きのみ）
  g.rect(70, 6, 7, 7, 'N').rect(69, 5, 9, 1, 'n');
  g.path([[NORTH.x + 2, 9], [69, 9]], '=', 1);
  g.rect(78, 62, 7, 8, 'N').rect(77, 61, 9, 1, 'n');
  g.path([[82, 53], [82, 61]], '=', 1);
  // 東: ひびの いわの おく（いわわりづち）
  g.path([[49, 47], [49, 69]], '=', 1);
  g.rect(47, 70, 5, 6, 'P').rect(48, 72, 3, 3, 'n').set(49, 71, 'k');
  // 東: きたの みちの わき（しるべいし 3）
  g.rect(55, 6, 5, 5, 'n', 'P"o');

  // 潮の 層（u = うすい こおり）
  const layer = Array.from({ length: H }, (_, y) => [...Array(W)].map((_, x) => (x >= RIVER.x0 && x <= RIVER.x1 && g.get(x, y) === 'i' ? 'u' : '.')).join(''));
  return { rows: g.rows(), layer };
}

const TER = terrain();

// ------------------------------------------------------------ 物
function objects(): MapObj[] {
  const o: MapObj[] = [
    sign(3, 42, 'ネユキの もり\nきたひがし シラカバむら ・ みなみひがし こおりの みずうみ'),
    sign(39, 42, 'うすごおりの かわ\nよるは こおり、 ひるは みず。', { landmark: LM.usugoori }),
    { kind: 'trigger', x: 38, y: 42, w: 1, h: 6, hideIf: NF.thinSeen, script: thinIceScript },
    { kind: 'trigger', x: BANK_E + 2, y: 42, w: 1, h: 6, hideIf: NF.thinSeen, script: thinIceScript },
    sign(58, 42, 'ネユキの もり\nきた きたのねみち ・ ひがし シラカバむら'),
    sign(62, 22, 'この さき シラカバむら\nしるべもりの むら'),
    sign(74, 46, 'この さき こおりの みずうみ'),
    sign(NORTH.x + 2, 3, 'きたのねみち\nこの さき つよい いきものが でる。'),
    // こおった おがわ（めじるし・めもりぐい・ザラメ）
    sign(CREEK.x - 3, CREEK.y + 1, 'こおった おがわ\nみずうみから かわへ そそぐ。 すべるので ちゅうい！', { style: 'post' }),
    ...GAUGE_AT.map(([x, y], i) => prop('ice_gauge', x, y, { script: gaugeScript(i as 0 | 1 | 2) })),
    { kind: 'npc', id: 'zarame_creek', x: CREEK.x - 2, y: CREEK.y + 5, sprite: CAST.zarame.char, facing: 'right', move: 'still',
      showIf: NF.asked, hideIf: NF.iceChecked, script: zarameCreekScript },
    // しるべいし（もりの まんなか・きたの みち）
    prop('shirube_stone', 56, 39, { script: shirubeScript(2) }),
    prop('shirube_stone', 57, 7, { script: shirubeScript(3) }),
    // りょうしの こや（北西の がけの 上。依頼 Q45）
    { kind: 'building', x: 6, y: 7, sprite: 'cabin', to: 'neyuki_hut', tx: 4, ty: 6 },
    sign(11, 10, 'りょうしの こや\nかってに はいって よし。', { style: 'post' }),
    prop('firewood', 12, 8), prop('sled', 4, 12, { solid: false }),
    // もりの なかの ひろば
    prop('campfire', 29, 30, { light: { r: 70, color: '#ffb060' } }),
    prop('stump', 27, 29), prop('stump', 31, 31),
    // ひかる ゆきだまり（オーロラの 夜だけ。おおいけの とまる 所）
    ...POND_GLOW.map(([x, y]): MapObj => ({
      kind: 'decor', x: POND.x + x, y: POND.y + y, sprite: 'glow_drift', solid: false,
      when: { time: ['night'], weather: ['aurora'] }, light: { r: 26, color: '#90ffd8' },
    })),
    sign(POND.x + 2, POND.y - 2, 'おおいけ\nオーロラの よる、 こおりの うえに ひかりが ともる と いう。', { style: 'post' }),
    // しらかば（道の そば）
    ...([[8, 41], [16, 37], [24, 42], [36, 39], [50, 41], [57, 46], [64, 18], [72, 23], [80, 18], [76, 49], [66, 47], [52, 47]] as [number, number][])
      .map(([x, y]) => prop('birch', x, y)),
    // トレーナー（道から すこし はずれた 所。よけて とおれる）
    { kind: 'trainer', x: 24, y: 38, trainer: 'mh_ne_t_tsurara', sprite: 'ace_m', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 34, y: 47, trainer: 'mh_ne_t_yomi', sprite: 'mystic', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 75, y: 60, trainer: 'mh_ne_t_kanjiki', sprite: 'hiker', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 62, y: 36, trainer: 'mh_ne_t_hisame', sprite: 'skier', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 63, y: 12, trainer: 'mh_ne_t_kitane', sprite: 'ace_f', facing: 'left', sight: 2 },
    // もりの 人
    { kind: 'npc', x: 15, y: 45, sprite: 'hiker', facing: 'up', move: 'look', script: async (s) => {
      await s.say('この もりの まんなかを うすい こおりの\nかわが ながれて いる。', 'たびびと');
      await s.say('ひるは みず、 よるは こおり。\nどっちでも わたれる ように して おけよ。', 'たびびと');
    } },
    { kind: 'npc', x: 53, y: 45, sprite: 'oldman', facing: 'down', move: 'look', script: async (s) => {
      await s.say('こおりの うえは いちど すべりだすと\nとまらん。 ゆきだまりや いわで とまるんじゃ。', 'おじいさん');
      await s.say('オーロラの よるは とまる ところが\nひかって みえる と いうぞい。', 'おじいさん');
    } },
    // 依頼 Q43: ふかい ゆきの したの きのみ（のりくらで）
    item(M, 1, 22, 57, 'yuki_kinomi'),
    item(M, 2, 7, 69, 'yuki_kinomi'),
    item(M, 3, 73, 9, 'yuki_kinomi'),
    item(M, 4, 81, 66, 'yuki_kinomi'),
    // おおいけの しま（こおりのいし）
    item(M, 5, POND.x + 11, POND.y + 9, 'ice_stone'),
    // ふつうの 道具
    item(M, 6, 30, 29, 'drop_m', { count: 2 }),
    item(M, 7, 54, 8, 'good_capsule', { count: 2 }),
    item(M, 8, 84, 30, 'pp_drop'),
    item(M, 9, CREEK.x + 9, CREEK.y + 8, 'cure_frz'),
    // かくし（森の いきどまり・ひびの いわ（証 4: いわわりづち）・よるだけ）
    item(M, 10, 5, 46, 'revive', { hidden: true }),
    item(M, 11, 49, 73, 'charm_ice', { hidden: true }),
    item(M, 12, 13, 7, 'high_capsule', { hidden: true }),
    item(M, 13, 32, 33, 'moon_stone', { hidden: true, when: { time: ['night'] } }),
    item(M, 14, 86, 21, 'drop_l', { hidden: true }),
  ];
  return o;
}

const DAY = ['morning', 'day'] as const;
// TODO(bgm): mh_taiga（いまは しらかばみちと おなじ 曲）・よるは mh_taiga_night（いまは はらの 夜の 曲）
const OBJS = objects();
export const NEYUKI: MapDef = {
  id: M, name: 'ネユキの もり', theme: 'snow', area: 'snowforest', battleBg: 'snow',
  bgm: 'mh_route_b', bgmNight: 'mh_plains_night',
  ambience: [
    { id: 'wind_plains', weather: ['blizzard'] },
    { id: 'wind_plains', volume: 0.5 },
  ],
  rows: clearUnder(TER.rows, OBJS),
  tides: { layer: TER.layer },
  objects: OBJS,
  onEnter: auroraGone,
  warps: [
    { x: WEST.x, y: WEST.y, to: 'sokusen10', tx: 38, ty: 12, entry: 'from_neyuki' },
    { x: WEST.x, y: WEST.y + 1, to: 'sokusen10', tx: 38, ty: 13, entry: 'from_neyuki' },
    { x: NORTH.x, y: NORTH.y, to: 'sokusen11', tx: 19, ty: 62, entry: 'from_neyuki' },
    { x: NORTH.x + 1, y: NORTH.y, to: 'sokusen11', tx: 20, ty: 62, entry: 'from_neyuki' },
    { x: NE.x, y: NE.y, to: 'shirakaba', tx: 1, ty: 20, entry: 'from_neyuki' },
    { x: NE.x, y: NE.y + 1, to: 'shirakaba', tx: 1, ty: 21, entry: 'from_neyuki' },
    { x: SE.x, y: SE.y, to: 'neyuki_lake', tx: 1, ty: 20, entry: 'from_neyuki' },
    { x: SE.x, y: SE.y + 1, to: 'neyuki_lake', tx: 1, ty: 21, entry: 'from_neyuki' },
  ],
  entries: {
    from_sokusen10: { x: 1, y: WEST.y, facing: 'right' },
    from_sokusen11: { x: NORTH.x, y: 1, facing: 'down' },
    from_shirakaba: { x: W - 2, y: NE.y, facing: 'left' },
    from_lake: { x: W - 2, y: SE.y, facing: 'left' },
    from_hut: { x: 8, y: 11, facing: 'down' },
  },
  townMap: { x: 0.82, y: 0.38 },
  encounters: {
    grass: [
      { species: 'yukimame', min: 28, max: 32, weight: 20, time: [...DAY] },
      { species: 'soriko', min: 28, max: 32, weight: 20 },
      { species: 'kororin_mihate', min: 28, max: 31, weight: 20 },
      { species: 'shimozaru', min: 29, max: 32, weight: 12 },
      { species: 'fukumochi', min: 28, max: 31, weight: 12 },
      { species: 'zazenbo', min: 28, max: 30, weight: 8, time: ['morning', 'evening'] },
      { species: 'bonbori_mihate', min: 29, max: 32, weight: 15, time: ['evening', 'night'] },
      { species: 'mizoreko', min: 29, max: 32, weight: 10, weather: ['snow', 'blizzard'] },
      { species: 'furappe', min: 30, max: 32, weight: 6, weather: ['snow', 'blizzard'] },
    ],
    water: [
      { species: 'kitaboshi', min: 28, max: 32, weight: 70 },
      { species: 'mizugomori', min: 28, max: 31, weight: 30 },
    ],
  },
  zones: [
    // 東（かわの むこう。Lv 31〜36。オーロラの 夜だけの 子・おくの マツリュウ）
    { x: BANK_E, y: 0, w: W - BANK_E, h: H, encounters: {
      grass: [
        { species: 'yukimame', min: 31, max: 34, weight: 15, time: [...DAY] },
        { species: 'yukienaga', min: 33, max: 36, weight: 6, time: [...DAY] },
        { species: 'soriko', min: 31, max: 34, weight: 15 },
        { species: 'yukiwatari', min: 33, max: 36, weight: 5 },
        { species: 'kororin_mihate', min: 31, max: 34, weight: 12 },
        { species: 'nebukuro_mihate', min: 33, max: 36, weight: 5 },
        { species: 'shimozaru', min: 31, max: 35, weight: 10 },
        { species: 'fukumochi', min: 31, max: 34, weight: 10 },
        { species: 'bonbori_mihate', min: 32, max: 35, weight: 14, time: ['evening', 'night'] },
        { species: 'yomiakari_mihate', min: 34, max: 36, weight: 3, time: ['night'], weather: ['aurora'] },
        { species: 'mizoreko', min: 32, max: 35, weight: 10, weather: ['snow', 'blizzard', 'aurora'] },
        { species: 'furappe', min: 33, max: 35, weight: 6, weather: ['snow', 'blizzard'] },
        { species: 'gokousou', min: 34, max: 36, weight: 2, time: ['morning'] },
        { species: 'matsuryu_mihate', min: 35, max: 36, weight: 1, weather: ['blizzard'] },
      ],
      water: [
        { species: 'kitaboshi', min: 31, max: 35, weight: 70 },
        { species: 'mizugomori', min: 31, max: 34, weight: 30 },
      ],
    } },
  ],
};
