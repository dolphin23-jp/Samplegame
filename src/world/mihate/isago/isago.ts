/**
 * イサゴの うみ（`isago`。96×96 の 砂漠。docs/v2/WORLD.md §4.9・STORY.md §3.9 ヤスリ）。
 *  - 東（かれのみちから）・西（フイゴの まち）・南（すなぞこみち）。北西に うもれた かんそくじょ。
 *  - まんなかの 岩の 尾根（y 24〜27）が 北と 南を わける。尾根の すきまは 西（いつも あいている）と
 *    東（ひるは すなの おかの しんきろうで ふさがって 見える。しらべると きえる・よるは ない）。
 *  - ながれずな（FogDef.look 'sand'）が 2 か所。道を はずれると のまれて はしへ もどされる（どの 出口にも 輪の ように つながる）。
 *    道は いつでも 見える（あさ〜ゆうがた: とけいだいの かげ／ゆうがた〜よる: ひかる すなてつ。game/desert.ts）。
 *      A: 東と 西を わける 帯（x 44〜55。フイゴへ いく 道）  B: 北の 西と 東を わける 帯（x 34〜45）
 *  - 南東の オアシスの くぼち: ほんものの いずみ（Q39。ひるだけ みず）と しんきろうの いずみ 3 つ・すなわたりの ふたり。
 *  - 南西の すなの くぼみ: 雨の 日だけ みずうみ（めじるし）。
 *  - すなあらし（エリア desert の 天気）: 視界が せまい（world/weather.ts の NARROW_VIEW）。あらしの 中を あるいた あと、
 *    あらしで ない ときに 南東の すなの おかに うもれた とびらが でる（Q41 → isago_buried）。
 *  - 道具: のりくら（やわらかい すな d）・いわわりづち（k）・よじのぼりづな（Z）・かざうけの ほ（G）。
 */
import type { MapDef, MapObj } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { sp } from '../planned';
import {
  arriveScript, boneScript, buriedDoorScript, ironSign, isagoEnter, lakeDrySign, lakeSign, mirageScript, satetsuScript,
  shadowSign, shirubeScript, springScript,
} from './events';
import { IS, LM, MIRAGE, SATETSU } from './flags';

const W = 96;
const H = 96;
const M = 'isago';

/** 出入口 */
export const EAST = { x: 95, y: 40 };
export const WEST = { x: 0, y: 50 };
export const SOUTH = { x: 29, y: 95 };
export const OBS_DOOR = { x: 15, y: 10 };
/** 尾根（北と 南の さかい）と その すきま */
export const RIDGE = { y0: 24, y1: 27 };
export const GAP_W = { x: 9, w: 3 };
export const GAP_E = { x: 74, w: 2 };
/** ながれずな A（東西の 帯）と B（北の 帯） */
export const QS_A = { x: 44, y: 28, w: 12, h: 58 };
export const QS_B = { x: 34, y: 2, w: 12, h: 22 };
export const ROUTE_A = { start: { x: 55, y: 46 }, route: 'llluulllddddlldddlldl' };
export const ROUTE_B = { start: { x: 34, y: 14 }, route: 'rruuurrrddrrruuurrr' };
/** 南東の オアシス（ほんものの いずみ） */
export const SPRING = { x: 84, y: 64 };
/** うもれた とびら（Q41） */
export const BURIED = { x: 64, y: 79 };
/** すなの くぼみ（雨の 日の みずうみ） */
export const LAKE = { x: 8, y: 66, w: 6, h: 4 };

/** 道の マスの 並び（start から route の 向きの 順） */
function routeCells(r: { start: { x: number; y: number }; route: string }): [number, number][] {
  const st: Record<string, [number, number]> = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  const out: [number, number][] = [[r.start.x, r.start.y]];
  let { x, y } = r.start;
  for (const c of r.route) { x += st[c][0]; y += st[c][1]; out.push([x, y]); }
  return out;
}

// ------------------------------------------------------------ 地形
function terrain(): string[] {
  const g = new Grid(W, H, 's');
  // かたい つち（すこし 色の ちがう 地面）と かれくさの むら（出会う 所）
  g.paint('g', (x, y) => smooth(x, y, 7, 701) > 0.7);
  g.paint('"', (x, y) => smooth(x, y, 5, 702) > 0.72 && noise(x, y, 703) > 0.25, 'sg');
  g.paint('o', (x, y) => noise(x, y, 704) > 0.992, 'sg');
  // まわりの がけ（2〜3 マス）
  g.paint('X', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 2 || (d < 3 && smooth(x, y, 3, 705) > 0.5);
  });
  // 尾根（北と 南の さかい）
  g.rect(0, RIDGE.y0, W, RIDGE.y1 - RIDGE.y0 + 1, 'X');
  g.paint('X', (x, y) => (y === RIDGE.y0 - 1 || y === RIDGE.y1 + 1) && smooth(x, y, 3, 706) > 0.62);
  g.rect(GAP_W.x, RIDGE.y0 - 1, GAP_W.w, RIDGE.y1 - RIDGE.y0 + 3, 'g');
  g.rect(GAP_E.x, RIDGE.y0 - 1, GAP_E.w, RIDGE.y1 - RIDGE.y0 + 3, 's');
  // 南の がけ（y 86 から 下。すなぞこみちへの 切りとおしだけ あく）
  g.rect(0, 86, W, H - 86, 'X');
  g.rect(SOUTH.x - 1, 84, 4, H - 84, 'g');

  // ながれずなの 帯（中は すな。道の 上は かたい すな）
  g.rect(QS_A.x, QS_A.y, QS_A.w, QS_A.h, 's');
  g.rect(QS_B.x, QS_B.y, QS_B.w, QS_B.h, 's');
  for (const [x, y] of routeCells(ROUTE_A)) g.set(x, y, 'g');
  for (const [x, y] of routeCells(ROUTE_B)) g.set(x, y, 'g');

  // 東の 入口 → 帯 A の 東の はし
  g.rect(EAST.x - 2, EAST.y, 3, 2, 'g');
  g.path([[94, 40], [80, 40], [70, 44], [58, 46], [56, 46]], 'g', 1);
  // 帯 A の 西の はし → 西の 出口（フイゴ）
  g.path([[43, 52], [30, 52], [18, 50], [2, 50]], 'g', 1);
  g.rect(0, WEST.y, 3, 2, 'g');
  // 西 → 南の 出口（すなぞこみち）
  g.path([[24, 51], [26, 64], [30, 76], [30, 85]], 'g', 1);
  // 西 → 尾根の すきま（西）→ かんそくじょ
  g.path([[18, 50], [12, 40], [10, 30], [10, 20], [14, 14], [OBS_DOOR.x, OBS_DOOR.y + 1]], 'g', 1);
  // かんそくじょの まえ（ひらけた すなち）
  g.rect(10, 11, 11, 4, 's');
  // 北西 → 帯 B の 西の はし
  g.path([[15, 13], [24, 14], [33, 14]], 'g', 1);
  // 帯 B の 東の はし → 北東の いわだな（しるべいし 3）
  g.path([[46, 10], [54, 10], [60, 12]], 'g', 1);
  // 北東の いわだな（まわりを がけで かこむ。南西だけ あく）
  g.rect(56, 4, 12, 10, 'X');
  g.rect(58, 6, 8, 6, 'g');
  g.rect(58, 11, 3, 3, 'g');
  // 北東: かざうけの とびだし台 と その さきの くぼみ（がけで かこむ。南の 段差で おりる）
  g.rect(70, 4, 4, 5, 'X').rect(71, 5, 2, 3, 'g').set(72, 8, 'g').set(72, 9, 'g');
  g.set(73, 6, 'G');
  g.rect(84, 3, 9, 8, 'X').rect(86, 4, 5, 5, 's').set(88, 9, 'v').set(88, 10, 's');
  // 北の 東: 尾根の すきま（東）へ
  g.path([[60, 13], [66, 18], [74, 21], [74, 23]], 'g', 1);
  g.path([[74, 28], [76, 34], [80, 40]], 'g', 1);

  // 東: ほねの いわ の まわり
  g.rect(78, 31, 5, 4, 's');
  // 東: よじのぼりの くぼみ（がけの 上の 小さな だな）
  g.rect(86, 29, 7, 5, 'X').rect(88, 30, 3, 2, 's');
  g.set(89, 32, 'Z').set(89, 33, 'Z');
  // 東: しるべいし 1 の みはらし
  g.rect(84, 48, 6, 5, 'g');
  g.path([[80, 40], [86, 48]], 'g', 1);

  // 南東の オアシスの くぼち（がけで かこむ。北の せまい 道（ひるは しんきろうの いわ）と 西の 道）
  g.rect(68, 56, 26, 2, 'X');
  g.rect(66, 56, 2, 30, 'X');
  g.rect(80, 56, 2, 2, 's');
  g.rect(66, 68, 2, 3, 's');
  g.path([[58, 52], [62, 60], [62, 69], [70, 69]], 'g', 1);
  g.rect(68, 58, 26, 28, 's', 'Xo');
  g.paint(',', (x, y) => x > 68 && y > 58 && y < 85 && Math.hypot(x - 85, y - 64) < 7, 's');
  g.paint('"', (x, y) => x > 68 && y > 58 && y < 85 && smooth(x, y, 4, 711) > 0.66, 's');
  // ほんものの いずみ（2×1 の 水）と ヤシ
  g.rect(SPRING.x, SPRING.y, 2, 1, '~');
  for (const [x, y] of [[82, 62], [87, 62], [82, 66], [87, 66], [90, 60], [79, 70], [91, 72], [74, 78]]) g.set(x, y, 'Y');
  // うもれた とびらの おか
  g.rect(BURIED.x - 1, BURIED.y - 2, 4, 2, 'X');
  g.rect(BURIED.x, BURIED.y, 2, 3, 'g');

  // 南西: すなの くぼみ（雨の 日の みずうみ）
  g.rect(LAKE.x - 2, LAKE.y - 2, LAKE.w + 4, LAKE.h + 4, 's');
  // 西: のりくらで わたる やわらかい すなの はら（まんなかに 道具）
  g.rect(18, 34, 9, 8, 'd');
  // 北西の すみ: いわわりの くぼみ
  g.rect(3, 29, 4, 4, 'X').rect(4, 30, 2, 2, 's').set(5, 32, 'k');
  // 南の 出口の まえ
  g.rect(27, 80, 6, 4, 'g');
  return g.rows();
}

// ------------------------------------------------------------ 物
function objects(): MapObj[] {
  const DAY = { time: ['morning', 'day'] as ('morning' | 'day')[] };
  const NIGHT = { time: ['evening', 'night'] as ('evening' | 'night')[] };
  return [
    sign(92, 38, 'イサゴの うみ\nにし フイゴ ・ ながれずなに ちゅうい'),
    sign(4, 48, 'イサゴの うみ\nひがし かれのみち ・ みなみ すなぞこみち'),
    sign(31, 83, 'この さき すなぞこみち'),
    { kind: 'trigger', x: 93, y: EAST.y, w: 1, h: 2, hideIf: IS.arrive, script: arriveScript },
    // ながれずなの めじるし（かげ: ひる・すなてつの すじ: よる）
    prop('stone_tablet', 57, 44, { script: async (s) => (s.time() === 'night' ? ironSign(s) : shadowSign(s)) }),
    sign(57, 48, 'ここから ながれずな\nかげ か ひかる すじの うえを あるくこと'),
    sign(32, 15, 'ここから ながれずな\nかげ か ひかる すじの うえを あるくこと'),
    // うもれた かんそくじょ
    { kind: 'building', x: 12, y: 6, sprite: 'ruin_gate', to: 'isago_obs_1f', tx: 15, ty: 29 },
    sign(18, 11, 'うもれた かんそくじょ\nすなに しずんだ ふるい そくずたいの たてもの', { landmark: LM.kansoku }),
    // しるべいし 3 つ
    prop('shirube_stone', 87, 49, { script: shirubeScript(1) }),
    prop('shirube_stone', 26, 78, { script: shirubeScript(2) }),
    prop('shirube_stone', 62, 7, { script: shirubeScript(3) }),
    // ほねの いわ
    prop('bone_rock', 79, 31, { w: 3, h: 2, script: boneScript }),
    // しんきろう（ひるだけ。しらべると きえる）
    prop('dune', GAP_E.x, 26, { w: 2, when: DAY, hideIf: MIRAGE[5], script: mirageScript(5, 'dune') }),
    prop('mirage_rock', 80, 57, { when: DAY, hideIf: MIRAGE[3], script: mirageScript(3, 'rock') }),
    prop('mirage_rock', 81, 57, { when: DAY, hideIf: MIRAGE[4], script: mirageScript(4, 'rock') }),
    prop('mirage_spring', 72, 61, { w: 2, when: DAY, hideIf: MIRAGE[0], script: mirageScript(0, 'spring') }),
    prop('mirage_spring', 76, 74, { w: 2, when: DAY, hideIf: MIRAGE[1], script: mirageScript(1, 'spring') }),
    prop('mirage_spring', 88, 78, { w: 2, when: DAY, hideIf: MIRAGE[2], script: mirageScript(2, 'spring') }),
    // ほんものの いずみ（よるは かれる）
    // ひるは しんきろうと おなじ みため（さわって たしかめる）
    prop('mirage_spring', SPRING.x, SPRING.y, { w: 2, when: DAY, script: springScript }),
    prop('spring_dry', SPRING.x, SPRING.y, { w: 2, when: NIGHT, script: springScript }),
    // すなてつ（よるだけ。Q38）
    ...[[58, 47], [43, 51], [50, 43], [33, 13], [47, 11]].map(([x, y], i): MapObj => ({
      kind: 'decor', x, y, sprite: 'iron_sand', solid: false, when: { time: ['night'] }, hideIf: SATETSU[i], script: satetsuScript(i),
      light: { r: 26, color: '#8ab8ff' },
    })),
    // 雨の 日の みずうみ
    prop('sand_lake', LAKE.x, LAKE.y, { w: LAKE.w, h: LAKE.h, when: { weather: ['rain', 'storm'] }, script: lakeSign }),
    prop('stone_tablet', LAKE.x + LAKE.w + 1, LAKE.y + 1, {
      script: async (s) => (['rain', 'storm'].includes(s.areaWeather()) ? lakeSign(s) : lakeDrySign(s)),
    }),
    // うもれた とびら（すなあらしの あと。あらしの さいちゅうは うもれている）
    prop('buried_door', BURIED.x, BURIED.y, { w: 2, showIf: IS.stormSeen,
      when: { weather: ['clear', 'cloudy', 'sun', 'rain', 'storm', 'fog'] }, script: buriedDoorScript }),
    // たびの あと（キャラバンの やすみば）
    prop('caravan_tent', 22, 45, { w: 2 }), prop('camel_pack', 24, 47), prop('campfire', 21, 48, { solid: true }),
    prop('caravan_tent', 76, 44, { w: 2 }), prop('camel_pack', 78, 45),
    prop('kizamigui', 19, 12, { text: 'ほりだされた くろい くいが\nすなに つきささっている……。' }),
    prop('sand_drift', 11, 12), prop('cactus', 28, 30), prop('cactus', 64, 36), prop('cactus', 36, 70), prop('cactus', 90, 44),
    prop('cactus', 12, 58), prop('cactus', 70, 16), prop('cactus', 40, 40),
    // トレーナー（道から すこし はずれた 所）
    { kind: 'trainer', x: 70, y: 37, trainer: 'mh_is_f_taki', sprite: 'ace_f', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 83, y: 45, trainer: 'mh_is_f_maruka', sprite: 'scientist', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 31, y: 46, trainer: 'mh_is_f_yoru', sprite: 'mystic', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 82, y: 36, trainer: 'mh_is_f_gou', sprite: 'hiker', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 36, y: 60, trainer: 'mh_is_f_kaza', sprite: 'ace_m', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 22, y: 17, trainer: 'mh_is_f_asagi', sprite: 'worker', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 56, y: 18, trainer: 'mh_is_f_mitsu', sprite: 'mystic', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 74, y: 66, trainer: 'mh_is_f_pair', sprite: 'ace_m', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 75, y: 66, trainer: 'mh_is_f_pair', id: 'is_pair2', sprite: 'ace_f', facing: 'down', sight: 2 },
    // 道具（ふつう）
    item(M, 1, 88, 42, 'good_capsule', { count: 2 }),
    item(M, 2, 60, 9, 'drop_m', { count: 2 }),
    item(M, 3, 22, 38, 'charm_ground'),
    item(M, 4, 90, 70, 'revive'),
    item(M, 5, 6, 40, 'cure_all'),
    item(M, 6, 50, 20, 'repel_m', { count: 2 }),
    // かくし（いきどまり・ひるの いずみ・雨の 日の みずうみの ふち）
    item(M, 7, 92, 84, 'high_capsule', { hidden: true }),
    item(M, 8, 4, 84, 'drop_l', { hidden: true }),
    item(M, 9, 38, 4, 'pp_drop', { hidden: true }),
    item(M, 10, 92, 58, 'drop_m', { hidden: true }),
    item(M, 11, 86, 65, 'water_stone', { hidden: true, when: { time: ['morning', 'day'] } }),
    item(M, 12, LAKE.x - 1, LAKE.y + 2, 'pp_spring', { hidden: true, when: { weather: ['rain', 'storm'] } }),
    // 道具の いる かくし（いわわりづち・よじのぼりづな は 証 4、かざうけの ほ は 証 6）
    item(M, 13, 4, 30, 'charm_steel', { hidden: true }),
    item(M, 14, 89, 30, 'revive', { hidden: true }),
    item(M, 15, 90, 5, 'pp_spring', { hidden: true }),
  ];
}

const DAYT = ['morning', 'day'] as const;
export const ISAGO: MapDef = {
  id: M, name: 'イサゴの うみ', theme: 'desert', area: 'desert', battleBg: 'desert',
  bgm: 'mh_route_b', // TODO(bgm): mh_desert
  bgmNight: 'mh_route_b', // TODO(bgm): mh_desert_night
  ambience: [
    { id: 'rain_light', weather: ['rain', 'storm'] },
    { id: 'night_insects', time: ['night'], volume: 0.5 },
    { id: 'wind_plains' },
  ],
  rows: terrain(),
  objects: objects(),
  warps: [
    { x: EAST.x, y: EAST.y, to: 'sokusen8', tx: 1, ty: 20, entry: 'from_isago' },
    { x: EAST.x, y: EAST.y + 1, to: 'sokusen8', tx: 1, ty: 21, entry: 'from_isago' },
    { x: WEST.x, y: WEST.y, to: 'fuigo', tx: 38, ty: 24, entry: 'from_isago' },
    { x: WEST.x, y: WEST.y + 1, to: 'fuigo', tx: 38, ty: 25, entry: 'from_isago' },
    { x: SOUTH.x, y: SOUTH.y, to: 'sokusen9', tx: 19, ty: 1, entry: 'from_isago' },
    { x: SOUTH.x + 1, y: SOUTH.y, to: 'sokusen9', tx: 20, ty: 1, entry: 'from_isago' },
  ],
  entries: {
    from_sokusen8: { x: EAST.x - 1, y: EAST.y, facing: 'left' },
    from_fuigo: { x: 1, y: WEST.y, facing: 'right' },
    from_sokusen9: { x: SOUTH.x, y: SOUTH.y - 1, facing: 'up' },
    from_observatory: { x: OBS_DOOR.x, y: OBS_DOOR.y + 1, facing: 'down' },
    from_buried: { x: BURIED.x, y: BURIED.y + 1, facing: 'down' },
  },
  fogs: [
    {
      ...QS_A, ...ROUTE_A, look: 'sand', slack: 0,
      back: { x: 57, y: 46, facing: 'left' }, back2: { x: 42, y: 52, facing: 'right' },
      lost: ['すなに あしを とられた！', '…… ずぶずぶ しずんで\nすなの ふちまで ながされた。'],
      first: { flag: IS.sankLost, text: ['ひるは かげの うえ、 よるは\nひかる すじの うえを あるこう。'] },
    },
    {
      ...QS_B, ...ROUTE_B, look: 'sand', slack: 0,
      back: { x: 32, y: 14, facing: 'right' }, back2: { x: 47, y: 10, facing: 'left' },
      lost: ['すなに あしを とられた！', '…… ずぶずぶ しずんで\nすなの ふちまで ながされた。'],
      first: { flag: IS.sankLost, text: ['ひるは かげの うえ、 よるは\nひかる すじの うえを あるこう。'] },
    },
  ],
  glides: [{ x: 73, y: 6, facing: 'right', tx: 87, ty: 6 }],
  onEnter: isagoEnter,
  encounters: {
    grass: [
      { species: 'sunaoyogi', min: 28, max: 32, weight: 25 },
      { species: 'mihariko', min: 28, max: 31, weight: 20, time: [...DAYT] },
      { species: 'kobuko', min: 28, max: 32, weight: 20, time: ['evening', 'night'] },
      { species: 'kamakuran_mihate', min: 29, max: 33, weight: 15, time: [...DAYT], weather: ['sun', 'clear'] },
      { species: sp('kazebukuro_mihate', 'kazebukuro'), min: 29, max: 33, weight: 20, weather: ['sand'] },
      { species: 'sumikoro', min: 28, max: 31, weight: 10, time: ['evening', 'night'] },
      { species: 'kiraseki', min: 29, max: 32, weight: 10 },
    ],
  },
  zones: [
    // 北（かんそくじょの まわり。Lv 32〜36）
    { x: 0, y: 0, w: W, h: RIDGE.y0, encounters: { grass: [
      { species: 'sunaoyogi', min: 32, max: 35, weight: 20 },
      { species: 'kobuko', min: 32, max: 35, weight: 20, time: ['evening', 'night'] },
      { species: 'mihariko', min: 32, max: 34, weight: 15, time: [...DAYT] },
      { species: 'kagehakari', min: 34, max: 36, weight: 5, time: [...DAYT] },
      { species: 'sunagumo', min: 33, max: 36, weight: 10, weather: ['sand'] },
      { species: 'kiraseki', min: 32, max: 35, weight: 15 },
      { species: 'okibi', min: 34, max: 36, weight: 5, time: ['night'] },
      { species: sp('kazebukuro_mihate', 'kazebukuro'), min: 32, max: 35, weight: 15, weather: ['sand', 'sun'] },
    ] } },
    // 南東の オアシス（Lv 30〜34。ヨイマチ）
    { x: 68, y: 58, w: 26, h: 28, encounters: { grass: [
      { species: 'yoimachi', min: 30, max: 34, weight: 30 },
      { species: 'sunaoyogi', min: 30, max: 33, weight: 25 },
      { species: 'kobuko', min: 30, max: 33, weight: 20, time: ['evening', 'night'] },
      { species: 'mihariko', min: 30, max: 32, weight: 20, time: [...DAYT] },
      { species: 'sakigake', min: 32, max: 34, weight: 5 },
    ] } },
    // ほんものの いずみの まわり（Q39 の あと。めずらしい こが 水を のみに くる）
    { x: 78, y: 59, w: 14, h: 12, showIf: IS.springFound, encounters: { grass: [
      { species: 'yoimachi', min: 31, max: 35, weight: 35 },
      { species: 'kanatokage', min: 34, max: 36, weight: 8, time: [...DAYT] },
      { species: 'shinkirou', min: 34, max: 36, weight: 8, time: ['night'] },
      { species: sp('sougan', 'kuwamogu'), min: 33, max: 35, weight: 4 },
      { species: 'sunaoyogi', min: 31, max: 34, weight: 45 },
    ] } },
  ],
};
