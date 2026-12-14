/**
 * 雲の通い路（`kumo_kayoiji`。48×96）と 空路の門（`kayoiji_gate`。24×24）。docs/v2/WORLD.md §4.16・STORY.md §5.7 Z2。
 * てんそくぎの まの いちばん うえ（くうろの ゆるしぶみ の あと）から 北へ のびる 雲の 上の 道。
 * 島が 雲で わかれ、雲の はし（歩き）と とびだし台からの 滑空（上昇気流で のびる）で つながる。
 *  S1 ふもとの くもじま（南。てんそくぎの まへの 出口）→ はし B1 → S2 にしの くもじま
 *  S2 → 東へ 滑空（U1）→ S3 ひがしの くもじま（もどりは S3 → 西へ 滑空 U2）
 *  S3 → はし B2 → S4 きたの くもはら → 北へ 滑空（U3）→ S5 もんの まえの こじま → 空路の門（もどりは S5 → 南へ 滑空）
 *  寄り道: くもの こじま（M）は S3 から うきいわ（夕方 西へ）。こじまの 台から 南の S2 へ とべる（とじこめられない）
 * 物語で かならず 通る 道は 歩きと 滑空だけ（うきいわは 寄り道）。tests/postgameA.test.ts で どの 時間でも とじこめられない ことを たしかめる。
 * 空路の門: 門番アマノセキ（events.ts の gateScript）が 北の 門を ふさぐ。みとめられると 北の 出口から そらの みなとへ。
 */
import type { GlideDef, MapDef, MapObj, Script, UkiiwaDef, UpdraftDef } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { amanosekiRestScript, gateHealer, gateScript, roadArriveScript } from './events';
import { LM, PG } from './flags';
import { gateScenery, kayoijiScenery, SKY_GROUND, SKY_LOOK } from './look';

export const W = 48;
export const H = 96;
const M = 'kumo_kayoiji';

type Box = { x: number; y: number; w: number; h: number };
/** 島の 四角 */
export const LAND = {
  S1: { x: 14, y: 82, w: 20, h: 13 },
  S2: { x: 4, y: 56, w: 19, h: 21 },
  S3: { x: 30, y: 38, w: 15, h: 29 },
  S4: { x: 6, y: 14, w: 35, h: 21 },
  S5: { x: 16, y: 2, w: 17, h: 8 },
  M: { x: 8, y: 42, w: 5, h: 7 },
} as const satisfies Record<string, Box>;
/** 雲の はし（歩ける） */
const BRIDGES: Box[] = [
  { x: 18, y: 77, w: 2, h: 5 },
  { x: 36, y: 35, w: 2, h: 3 },
];

/** 出入口（南: てんそくぎの ま、北: 空路の門） */
export const SOUTH = { x: 24, y: H - 1 };
export const NORTH = { x: 24, y: 0 };

/** とびだし台 */
export const PAD_S2 = { x: 22, y: 64 };
export const PAD_S3 = { x: 30, y: 60 };
export const PAD_S4 = { x: 24, y: 14 };
export const PAD_S5 = { x: 28, y: 9 };
export const PAD_M = { x: 10, y: 48 };

export const GLIDES: GlideDef[] = [
  // S2 → S3（U1 で のびる）
  { x: PAD_S2.x, y: PAD_S2.y, facing: 'right', tx: 27, ty: PAD_S2.y },
  // S3 → S2（U2 で のびる）
  { x: PAD_S3.x, y: PAD_S3.y, facing: 'left', tx: 25, ty: PAD_S3.y },
  // S4 → S5（U3 で のびる）
  { x: PAD_S4.x, y: PAD_S4.y, facing: 'up', tx: PAD_S4.x, ty: 11 },
  // S5 → S4
  { x: PAD_S5.x, y: PAD_S5.y, facing: 'down', tx: PAD_S5.x, ty: 15 },
  // くもの こじま → S2
  { x: PAD_M.x, y: PAD_M.y, facing: 'down', tx: PAD_M.x, ty: 58 },
];

export const UPDRAFTS: UpdraftDef[] = [
  { x: 25, y: 62, w: 3, h: 5, lift: 5 },
  { x: 24, y: 57, w: 3, h: 5, lift: 5 },
  { x: 23, y: 11, w: 3, h: 2, lift: 2 },
];

/** うきいわ（くもの こじま ⇄ S3。朝 東へ・夕 西へ） */
export const LANES: UkiiwaDef[] = [{ y: 45, x0: LAND.M.x + LAND.M.w - 1, x1: LAND.S3.x }];

/** かくし道具 */
const HIDDEN: [number, number][] = [[6, 73], [42, 40], [8, 16], [18, 4]];

function terrain(): string[] {
  const g = new Grid(W, H, 'C');
  const lands: Box[] = [LAND.S1, LAND.S2, LAND.S3, LAND.S4, LAND.S5];
  for (const b of lands) g.rect(b.x, b.y, b.w, b.h, '.');
  // ふちは 雲で すこし かける（ぬる 前の 形で きめる）
  const before = g.rows();
  const cloudAt = (x: number, y: number) => (before[y]?.[x] ?? 'C') === 'C';
  g.paint('C', (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cloudAt(x + dx, y + dy)) && noise(x, y, 1601) > 0.6, '.');
  g.rect(LAND.M.x, LAND.M.y, LAND.M.w, LAND.M.h, '.');
  // 雲の 上の くさ（高い そらの 草）と まばらな いわ
  g.paint('"', (x, y) => smooth(x, y, 5, 1602) > 0.6, '.');
  g.paint('o', (x, y) => noise(x, y, 1603) > 0.985, '.');
  // 雲の はし
  for (const b of BRIDGES) g.rect(b.x, b.y, b.w, b.h, 'p');
  // 道
  g.path([[SOUTH.x, H - 1], [SOUTH.x, 86], [19, 84], [19, 82]], '=', 1);
  g.path([[18, 76], [18, 66], [PAD_S2.x - 1, PAD_S2.y]], '=', 1);
  g.path([[18, 66], [18, 60], [21, 60]], '=', 1);
  g.path([[32, 64], [36, 60], [PAD_S3.x + 1, PAD_S3.y]], '=', 1);
  g.path([[36, 60], [36, 38]], '=', 2);
  g.path([[36, 45], [LAND.S3.x, 45]], '=', 1);
  g.path([[36, 34], [36, 24], [24, 22], [PAD_S4.x, PAD_S4.y + 1]], '=', 1);
  g.path([[PAD_S5.x, 15], [PAD_S5.x, 20], [26, 22]], '=', 1);
  g.path([[NORTH.x, 9], [NORTH.x, 0]], '=', 1);
  g.path([[NORTH.x, 6], [PAD_S5.x, 6], [PAD_S5.x, PAD_S5.y - 1]], '=', 1);
  // とびだし台
  for (const p of GLIDES) g.set(p.x, p.y, 'G');
  // うきいわの 線（線の 上は 雲・両はしは 乗り場）
  for (const u of LANES) {
    for (let x = u.x0 + 1; x < u.x1; x++) g.set(x, u.y, 'C');
    g.set(u.x0, u.y, '=').set(u.x1, u.y, '=');
  }
  // 着く ところ・人の 立つ ところ（くさ・いわを どける。かけた ふちも もどす）
  const keep: [number, number][] = [
    [32, 64], [20, 60], [24, 9], [PAD_S5.x, 15], [PAD_M.x, 58], [11, 45], [PAD_M.x, PAD_M.y - 1],
    [SOUTH.x, H - 2], [NORTH.x, 1], ...HIDDEN,
  ];
  for (const [x, y] of keep) if (g.get(x, y) !== '=' && g.get(x, y) !== 'G') g.set(x, y, '.');
  // 南と 北の 出口の 外は 雲（道の 1 マスだけ）
  g.rect(SOUTH.x - 2, H - 1, 5, 1, 'C').set(SOUTH.x, H - 1, '=');
  g.rect(NORTH.x - 2, 0, 5, 1, 'C').set(NORTH.x, 0, '=');
  return g.rows();
}

/** 人・看板・置き物の 下の いわ・草を どける */
function clearUnder(rows: string[], objs: readonly MapObj[]): string[] {
  const g = rows.map((r) => [...r]);
  for (const o of objs) {
    if (o.kind === 'building' || o.kind === 'trigger') continue;
    if (o.kind === 'item' && o.hidden) continue;
    if (o.kind === 'sign' && o.style === 'none') continue;
    if ('o"C'.includes(g[o.y]?.[o.x] ?? '')) g[o.y][o.x] = '.';
  }
  return g.map((r) => r.join(''));
}

/** 伝承 #31 の いしぶみ */
const tabletScript: Script = async (s) => {
  await s.say('くもに うもれた ふるい いしぶみ。');
  await s.say('「ふたつの そらの あいだに みち あり。\nあるく もの が いる かぎり」');
};

function objects(): MapObj[] {
  return [
    sign(SOUTH.x + 2, 91, 'くもの かよいじ\n↑ くうろの もん ／ ↓ てんそくぎの ま'),
    sign(PAD_S2.x - 1, PAD_S2.y - 2, 'とびだしだい\nひがしの くもじまへ。 のぼりかぜに のれ！', { style: 'post' }),
    sign(PAD_S3.x + 2, PAD_S3.y - 2, 'とびだしだい\nにしの くもじまへ。', { style: 'post' }),
    sign(PAD_S4.x + 2, PAD_S4.y + 1, 'とびだしだい\nきたの もんの こじまへ。', { style: 'post' }),
    sign(PAD_S5.x + 1, PAD_S5.y - 2, 'とびだしだい\nみなみの くもはらへ。', { style: 'post' }),
    sign(PAD_M.x + 1, PAD_M.y, 'とびだしだい\nみなみの くもじまへ。', { style: 'post' }),
    sign(38, 50, 'くもの かよいじ\nふるい そくずいんの ことばで そらの みち。', { style: 'post', landmark: LM.kayoiji }),
    // 伝承 #31（いしぶみ。STORY §8）
    prop('stone_tablet', 39, 47, { script: tabletScript }),
    prop('windsock', 15, 84, { text: 'ふきながし。\nきたへ むかって ちぎれそうに なびく。' }),
    prop('rock_post', LAND.S3.x + 1, 44, { text: 'うきいわの のりば。\nあさは ひがしへ、 ゆうは にしへ ながれる。' }),
    prop('drift_rock', 12, 43, { text: 'くもに ういた いわの かけら。' }),
    prop('cairn', 9, 30), prop('cairn', 39, 18), prop('cairn', 42, 63),
    prop('windmill_small', 30, 28), prop('windmill_small', 6, 62),
    // トレーナー（道から すこし はずれた 所）
    { kind: 'trainer', x: 29, y: 88, trainer: 'mh_pg_t_kazato', sprite: 'ace_m', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 8, y: 68, trainer: 'mh_pg_t_kumoi', sprite: 'mystic', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 40, y: 54, trainer: 'mh_pg_t_iwakaze', sprite: 'hiker', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 14, y: 26, trainer: 'mh_pg_t_hibiki', sprite: 'ace_f', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 33, y: 20, trainer: 'mh_pg_t_soyoka', sprite: 'mh_rider', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 20, y: 4, trainer: 'mh_pg_t_toki', sprite: 'skier', facing: 'right', sight: 2 },
    // 道具
    item(M, 1, 30, 91, 'drop_max'),
    item(M, 2, 7, 59, 'high_capsule', { count: 3 }),
    item(M, 3, 42, 64, 'revive_max'),
    item(M, 4, 10, 44, 'pp_all'),
    item(M, 5, 37, 16, 'grow_candy'),
    item(M, 6, 30, 4, 'drop_all', { count: 2 }),
    item(M, 7, ...HIDDEN[0], 'ex_spe', { hidden: true }),
    item(M, 8, ...HIDDEN[1], 'rune_capsule', { hidden: true }),
    item(M, 9, ...HIDDEN[2], 'moon_stone', { hidden: true, when: { time: ['night'] } }),
    item(M, 10, ...HIDDEN[3], 'thunder_stone', { hidden: true, when: { weather: ['storm'] } }),
  ];
}

const OBJS = objects();
const ROAD_ROWS = clearUnder(terrain(), OBJS);
const DAY = ['morning', 'day'] as const;
export const KUMO_KAYOIJI: MapDef = {
  id: M, name: 'くもの かよいじ', theme: 'sky', area: 'highland', battleBg: 'sky', bgm: 'mh_kayoiji',
  ambience: [{ id: 'wind_plains', weather: ['storm'] }, { id: 'wind_plains', volume: 0.5 }],
  rows: ROAD_ROWS,
  objects: OBJS,
  groundTex: SKY_GROUND,
  look: SKY_LOOK,
  scenery: kayoijiScenery(ROAD_ROWS, BRIDGES),
  glides: GLIDES,
  updrafts: UPDRAFTS,
  ukiiwa: LANES,
  onEnter: roadArriveScript,
  warps: [
    { x: SOUTH.x, y: SOUTH.y, to: 'tensoku_top', tx: 12, ty: 4, entry: 'from_kayoiji' },
    { x: NORTH.x, y: NORTH.y, to: 'kayoiji_gate', tx: 12, ty: 21, entry: 'from_road' },
  ],
  entries: {
    from_tower: { x: SOUTH.x, y: SOUTH.y - 1, facing: 'up' },
    from_gate: { x: NORTH.x, y: NORTH.y + 1, facing: 'down' },
  },
  encounters: {
    grass: [
      { species: 'sorautai', min: 72, max: 76, weight: 16, time: [...DAY] },
      { species: 'hitsujigumo', min: 72, max: 76, weight: 18 },
      { species: 'hakuunseki', min: 72, max: 76, weight: 14 },
      { species: 'kazebukuro_mihate', min: 72, max: 76, weight: 12 },
      { species: 'hagoromo', min: 72, max: 75, weight: 10, time: [...DAY] },
      { species: 'kiraboshi', min: 73, max: 76, weight: 12, time: ['evening', 'night'] },
      { species: 'ayatori_mihate', min: 73, max: 76, weight: 8, weather: ['storm', 'cloudy'] },
      { species: 'fuusha', min: 73, max: 76, weight: 8, weather: ['storm'] },
      { species: 'taniwatari', min: 74, max: 77, weight: 4, time: ['night'] },
    ],
  },
  zones: [
    // 北（S4・S5・こじま）: すこし つよい。まれに トンボリュウ・チソウリュウ
    { x: 0, y: 0, w: W, h: 50, encounters: {
      grass: [
        { species: 'sorautai', min: 76, max: 79, weight: 14, time: [...DAY] },
        { species: 'hitsujigumo', min: 76, max: 79, weight: 14 },
        { species: 'taniwatari', min: 76, max: 79, weight: 10, time: ['evening', 'night'] },
        { species: 'kenkadako', min: 76, max: 79, weight: 12 },
        { species: 'kyokkou', min: 76, max: 79, weight: 10, weather: ['storm', 'snow', 'cloudy'] },
        { species: 'hakuunseki', min: 76, max: 79, weight: 12 },
        { species: 'kanabou_mihate', min: 76, max: 79, weight: 10 },
        { species: 'kiraboshi', min: 76, max: 79, weight: 8, time: ['night'] },
        { species: 'tonboryu_mihate', min: 78, max: 80, weight: 4 },
        { species: 'chisouryuu', min: 79, max: 80, weight: 1, weather: ['clear'] },
      ],
    } },
  ],
};

// ------------------------------------------------------------ 空路の門
const GS = 24;
const GM = 12;
/** 門番の 立つ ところ・門の ために ふむ 列・北の 出口 */
export const GATEKEEPER = { x: GM, y: 7 };
export const GATE_ROW = 11;
export const GATE_EXIT = { x: GM, y: 1 };
const ROWS_GATE = (() => {
  const g = new Grid(GS, GS, 'C');
  // 雲の 上の まるい くさはら と、まんなかの いしだたみ（門へ まっすぐ）
  g.ellipse(GM, 14, 9, 7, '.');
  g.ellipse(GM, 14, 5, 3, 'p');
  g.rect(GM - 1, 7, 3, 2, 'p');
  g.rect(GM, 0, 1, 8, 'p');
  g.rect(GM, 17, 1, 7, 'p');
  return g.rows();
})();
const OBJ_GATE: MapObj[] = [
  { kind: 'trigger', x: 1, y: GATE_ROW, w: GS - 2, h: 1, hideIf: PG.gatekeeperDone, script: gateScript },
  prop('sky_gate', GM - 2, 2, { w: 5, h: 3, solid: false, text: 'くもで できた ような しろい もん。\nむこうに しらない そらが みえる。' }),
  { kind: 'npc', id: 'amanoseki', x: GATEKEEPER.x, y: GATEKEEPER.y, sprite: 'mon:amanoseki', facing: 'down', move: 'still',
    hideIf: PG.gatekeeperDone, script: gateScript },
  { kind: 'npc', id: 'amanoseki_rest', x: GM + 4, y: 9, sprite: 'mon:amanoseki', facing: 'left', move: 'still',
    showIf: PG.gatekeeperDone, hideIf: PG.amanosekiCaught, script: amanosekiRestScript },
  { kind: 'npc', x: GM - 5, y: 16, sprite: 'shrine', facing: 'right', move: 'look', script: gateHealer },
  sign(GM + 2, 19, 'くうろの もん\nくもの むこうと こちらを つなぐ もん。', { style: 'post' }),
  prop('lantern', GM - 2, 9), prop('lantern', GM + 2, 9),
];
export const KAYOIJI_GATE: MapDef = {
  id: 'kayoiji_gate', name: 'くうろの もん', theme: 'sky', area: 'highland', battleBg: 'sky', bgm: 'mh_kayoiji', noRide: true,
  ambience: { id: 'wind_plains', volume: 0.5 },
  rows: ROWS_GATE,
  objects: OBJ_GATE,
  groundTex: SKY_GROUND,
  look: SKY_LOOK,
  scenery: gateScenery(ROWS_GATE, GM, 14),
  warps: [
    { x: GM, y: GS - 1, to: M, tx: NORTH.x, ty: NORTH.y + 1, entry: 'from_gate' },
    { x: GATE_EXIT.x, y: GATE_EXIT.y - 1, to: 'sora_no_minato', tx: 14, ty: 1, entry: 'from_road' },
  ],
  entries: {
    from_road: { x: GM, y: GS - 3, facing: 'up' },
    from_minato: { x: GATE_EXIT.x, y: GATE_EXIT.y, facing: 'down' },
  },
};

export const KAYOIJI_MAPS: MapDef[] = [KUMO_KAYOIJI, KAYOIJI_GATE];
