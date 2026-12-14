/**
 * あまのふち（`amanofuchi`。96×88。docs/v2/WORLD.md §4.14・STORY.md §3.9 トウゲ）。
 * 雲の うみに うかぶ 高原。4 つの 陸が 雲で わかれ、とびだし台からの 滑空（上昇気流で のびる）と うきいわで つながる。
 *  - 西: すそのの はら（W。ノロシからの 入口 from_noroshi）と、北に つづく かぜみの おか（WH。しるべいし 2）
 *  - 東: ひがしの たかだい（E。カスレの きりぶえの やぐら・くもの いけの こじま）と、北の いただきの ふもと（NE。イタダキむら・頂上）
 *  - 雲の 上の 島: ながされた うきいわ（I1。ソヨが とりのこされる）・れんしゅうの まと（T）・くもの いけの こじま
 * 物語で かならず 通る 道は 滑空と 歩きだけで 行ける（うきいわが とまって いる ひる・よるでも）。うきいわは 近道と 寄り道。
 *  W/WH → E: かぜみの おかの 台（PAD_WH）から 東へ。上昇気流 U1 で たかだいまで とどく
 *  E → W: たかだいの 台（PAD_E）から 西へ。上昇気流 U2 で はらまで とどく
 *  NE → I1: ふもとの はなの 台から 西へ。I1 → WH: I1 の 台から 西へ
 *  NE → T（まと）: 台から 南へ（U3）。T → E: T の 台から 南へ
 * tests/amanofuchi.test.ts で どの 時間・どの 天気でも とじこめられない ことを たしかめる。
 */
import type { GlideDef, MapDef, MapObj, UkiiwaDef, UpdraftDef } from '../../types';
import { CAST } from '../cast';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { AM, LM } from './flags';
import { HIGHLAND_GROUND, HIGHLAND_LOOK, highlandScenery } from './look';
import {
  arriveScript, childScript, courseFlagScript, fogUntilKasure, padSeenScript, raceFlagScript, rockTalkScript, shirubeScript,
  towerDoorScript, towerStoneScript, viewScript,
} from './events';

export const W = 96;
export const H = 88;
const M = 'amanofuchi';

/** 陸の 四角（x, y, w, h） */
export const LAND = {
  /** すそのの はら */
  W: { x: 1, y: 46, w: 33, h: 41 },
  /** かぜみの おか */
  WH: { x: 2, y: 4, w: 30, h: 39 },
  /** おかと はらの くび */
  NECK_W: { x: 9, y: 40, w: 7, h: 8 },
  /** ひがしの たかだい */
  E: { x: 53, y: 27, w: 40, h: 60 },
  /** いただきの ふもと */
  NE: { x: 53, y: 2, w: 42, h: 22 },
  /** ふもとと たかだいの くび */
  NECK_E: { x: 70, y: 22, w: 7, h: 7 },
  /** ながされた うきいわ（ソヨ） */
  I1: { x: 40, y: 9, w: 5, h: 5 },
  /** れんしゅうの まと */
  T: { x: 83, y: 30, w: 5, h: 5 },
  /** くもの いけの こじま */
  ISLET: { x: 69, y: 64, w: 3, h: 3 },
} as const;
/** 雲の 入り江（まとの まわり）・くもの いけ（たかだいの 中の 雲） */
const BAY = { x: 79, y: 24, w: 14, h: 17 };
const POCKET = { x: 64, y: 60, w: 13, h: 11 };
/** いただきの 上の だん（がけで かこむ。つたで のぼり、段差で おりる） */
export const SUMMIT = { x: 58, y: 2, w: 22, h: 7 };
export const VINE = { x: 72, y: 9 };
export const LEDGE = { x: 62, y: 9 };

/** 出入口 */
export const WEST = { x: 0, y: 64 };
export const VILLAGE = { x: W - 1, y: 10 };
export const PEAK = { x: 66, y: 0 };

/** きりぶえの やぐら（建物 6×8。扉は 下の まんなか） */
export const TOWER = { x: 80, y: 71 };
export const TOWER_DOOR = { x: TOWER.x + 3, y: TOWER.y + 7 };
/** やぐらの したの しるべいしの だい */
export const STONE1 = { x: 78, y: 80 };
/** かぜみの おかの しるべいし */
export const STONE2 = { x: 14, y: 15 };

/** とびだし台 */
export const PAD_WH = { x: 31, y: 30 };
export const PAD_E = { x: 53, y: 58 };
export const PAD_NE_I1 = { x: 53, y: 13 };
export const PAD_I1 = { x: 40, y: 12 };
export const PAD_COURSE = { x: 85, y: 23 };
export const PAD_T = { x: 85, y: 34 };
export const PAD_ISLET = { x: 70, y: 66 };
/** ソヨ（ながされた うきいわの 上） */
export const SOYO = { x: 42, y: 10 };
/** まとの はた（れんしゅうの おわり） */
export const COURSE_FLAG = { x: 86, y: 32 };

export const GLIDES: GlideDef[] = [
  // おか → たかだい（U1 で のびる）
  { x: PAD_WH.x, y: PAD_WH.y, facing: 'right', tx: 37, ty: PAD_WH.y },
  // たかだい → はら（U2 で のびる）
  { x: PAD_E.x, y: PAD_E.y, facing: 'left', tx: 47, ty: PAD_E.y },
  // ふもとの はな → ながされた うきいわ
  { x: PAD_NE_I1.x, y: PAD_NE_I1.y, facing: 'left', tx: 43, ty: PAD_NE_I1.y },
  // うきいわ → おか
  { x: PAD_I1.x, y: PAD_I1.y, facing: 'left', tx: 30, ty: PAD_I1.y },
  // ふもと → まと（U3 で のびる）
  { x: PAD_COURSE.x, y: PAD_COURSE.y, facing: 'down', tx: PAD_COURSE.x, ty: 26 },
  // まと → たかだい
  { x: PAD_T.x, y: PAD_T.y, facing: 'down', tx: PAD_T.x, ty: 41 },
  // こじま → たかだい
  { x: PAD_ISLET.x, y: PAD_ISLET.y, facing: 'down', tx: PAD_ISLET.x, ty: 71 },
];

export const UPDRAFTS: UpdraftDef[] = [
  { x: 36, y: 28, w: 4, h: 5, lift: 17 },
  { x: 44, y: 56, w: 4, h: 5, lift: 16 },
  { x: 84, y: 25, w: 3, h: 3, lift: 5 },
];

/** うきいわの 線（朝 東へ・夕 西へ。ひる・よるは とまる） */
export const LANES: UkiiwaDef[] = [
  // はら ⇄ たかだい（南の 近道）
  { y: 76, x0: 33, x1: 53 },
  // おか ⇄ ながされた うきいわ ⇄ ふもと（うきいわの 乗りつぎ）
  { y: 11, x0: 31, x1: 40 },
  { y: 11, x0: 44, x1: 53 },
  // くもの いけ: たかだい ⇄ こじま ⇄ たかだい
  { y: 65, x0: 63, x1: 69 },
  { y: 65, x0: 71, x1: 77 },
];

/** うきいわの 乗り場の くい（はじめて しらべると ひとこと）。こじまには たてない */
const POSTS: [number, number][] = [[33, 75], [31, 10], [63, 64]];
/** かくし道具（はらの すみ・まとの すみ・たかだいの すみ（よる）・おかの すみ（あらし）・こじま） */
const HIDDEN: [number, number][] = [[4, 49], [87, 30], [57, 84], [29, 6], [71, 66]];

// ------------------------------------------------------------ 地形
type Box = { x: number; y: number; w: number; h: number };
function inBox(b: Box, x: number, y: number): boolean {
  return x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
}

function terrain(): string[] {
  const g = new Grid(W, H, 'C');
  // 陸（ふちは 雲で すこし かける）
  const lands: Box[] = [LAND.W, LAND.WH, LAND.NECK_W, LAND.E, LAND.NE, LAND.NECK_E];
  for (const b of lands) g.rect(b.x, b.y, b.w, b.h, '.');
  g.rect(BAY.x, BAY.y, BAY.w, BAY.h, 'C');
  g.rect(POCKET.x, POCKET.y, POCKET.w, POCKET.h, 'C');
  // ふちの 1 マスだけ（ぬる 前の 形で きめる。つぎつぎ かけて いかない）
  const before = g.rows();
  const cloudAt = (x: number, y: number) => (before[y]?.[x] ?? 'C') === 'C';
  g.paint('C', (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cloudAt(x + dx, y + dy)) && noise(x, y, 1401) > 0.55, '.');
  for (const b of [LAND.I1, LAND.T, LAND.ISLET]) g.rect(b.x, b.y, b.w, b.h, '.');

  // 草むら・木・いわ（高原の まばらな 木と 金いろの くさ）
  g.paint('"', (x, y) => smooth(x, y, 5, 1402) > 0.66, '.');
  g.paint('T', (x, y) => smooth(x, y, 4, 1403) > 0.76 && noise(x, y, 1404) > 0.35, '.');
  g.paint('o', (x, y) => noise(x, y, 1405) > 0.985, '.');

  // いただきの 上の だん（がけの ふちと、つた・段差）
  g.rect(SUMMIT.x - 1, SUMMIT.y, SUMMIT.w + 2, SUMMIT.h + 1, 'X');
  g.rect(SUMMIT.x, SUMMIT.y, SUMMIT.w, SUMMIT.h, '.');
  // よこの かべは 木の ならび（たての がけは 絵が ほそく なるので）
  g.rect(SUMMIT.x - 1, SUMMIT.y, 1, SUMMIT.h, 'T').rect(SUMMIT.x + SUMMIT.w, SUMMIT.y, 1, SUMMIT.h, 'T');
  g.rect(SUMMIT.x + 2, SUMMIT.y + 1, 6, 4, '"').rect(SUMMIT.x + 15, SUMMIT.y + 3, 4, 3, '"');
  g.set(VINE.x, VINE.y, 'Z').set(LEDGE.x, LEDGE.y, 'v');
  g.rect(PEAK.x, 0, 2, SUMMIT.y, '=');
  g.path([[PEAK.x, 2], [PEAK.x, 7], [VINE.x, 7], [VINE.x, 8]], '=', 1);

  // 道
  // はら: 西の 入口 → くび → おか、はら → 南の 乗り場・U2 の 着地
  g.rect(0, WEST.y, 3, 2, '=');
  g.path([[0, WEST.y], [12, WEST.y], [12, 44], [12, 34], [20, 30], [PAD_WH.x - 1, PAD_WH.y]], '=', 2);
  g.path([[12, 66], [18, 72], [26, 76], [33, 76]], '=', 1);
  g.path([[13, 60], [24, 58], [32, 58]], '=', 1);
  // おか: しるべいし・北の 乗り場
  g.path([[12, 34], [12, 20], [STONE2.x, STONE2.y + 1]], '=', 1);
  g.path([[12, 20], [20, 12], [31, 11]], '=', 1);
  // たかだい: U1 の 着地 → 南（やぐら）・西の 台・南の 乗り場、北の くび → ふもと
  g.path([[54, 30], [60, 30], [73, 30], [73, 22]], '=', 2);
  g.path([[60, 30], [60, 58], [PAD_E.x + 1, PAD_E.y]], '=', 2);
  g.path([[60, 58], [60, 76], [53, 76]], '=', 1);
  g.path([[60, 72], [62, 81], [TOWER_DOOR.x, 81], [TOWER_DOOR.x, TOWER_DOOR.y + 1]], '=', 2);
  g.path([[73, 41], [PAD_T.x, 41], [90, 50], [90, 70], [TOWER_DOOR.x + 1, 81]], '=', 1);
  g.path([[60, 65], [63, 65]], '=', 1).path([[77, 65], [84, 65], [90, 62]], '=', 1);
  // ふもと: くび → むら（東）・はなの 台（西）・まとの 台（南東）・つた
  g.path([[73, 22], [73, 16], [80, 12], [VILLAGE.x, VILLAGE.y]], '=', 2);
  g.path([[73, 16], [64, 12], [PAD_NE_I1.x + 1, PAD_NE_I1.y]], '=', 1);
  g.path([[80, 12], [85, 16], [PAD_COURSE.x, PAD_COURSE.y - 1]], '=', 1);
  g.path([[VINE.x, 10], [VINE.x, 14]], '=', 1);
  g.rect(88, VILLAGE.y, 8, 2, '=');

  // とびだし台
  for (const p of GLIDES) g.set(p.x, p.y, 'G');
  // 乗り場（うきいわ）と その 前の 地面。線の 上は 雲
  for (const u of LANES) {
    for (let x = u.x0 + 1; x < u.x1; x++) if (!inBox(LAND.ISLET, x, u.y)) g.set(x, u.y, 'C');
    g.set(u.x0, u.y, '=').set(u.x1, u.y, '=');
  }
  // 着く ところ・人の 立つ ところ（木や いわを どける）
  const keep: [number, number][] = [
    [54, 30], [30, 58], [31, 58], [43, 13], [30, 12], [85, 31], [85, 41], [70, 71], [SOYO.x, SOYO.y],
    [LEDGE.x, LEDGE.y - 1], [LEDGE.x, LEDGE.y + 1], [VINE.x, VINE.y + 1], [VINE.x, VINE.y - 1],
    ...POSTS, ...HIDDEN,
  ];
  for (const [x, y] of keep) if (g.get(x, y) !== '=' && g.get(x, y) !== 'G') g.set(x, y, '.');
  // まと・こじま・うきいわの 上は ひらけた くさ
  g.rect(LAND.I1.x, LAND.I1.y, LAND.I1.w, LAND.I1.h, '.', 'To').rect(LAND.T.x, LAND.T.y, LAND.T.w, LAND.T.h, '.', 'To');
  g.rect(LAND.ISLET.x, LAND.ISLET.y, LAND.ISLET.w, LAND.ISLET.h, '"', '.');
  g.set(PAD_ISLET.x, PAD_ISLET.y, 'G');
  // やぐらの まわりは あれた 地面（くさを はらう）
  g.rect(TOWER.x - 3, TOWER.y - 1, 12, 12, '.', '"To');
  return g.rows();
}

/** 人・看板・置き物の 下の 木・いわ・草を どける */
function clearUnder(rows: string[], objs: readonly MapObj[]): string[] {
  const g = rows.map((r) => [...r]);
  for (const o of objs) {
    if (o.kind === 'building' || o.kind === 'trigger') continue;
    if (o.kind === 'item' && o.hidden) continue;
    if (o.kind === 'sign' && o.style === 'none') continue;
    if ('To"'.includes(g[o.y]?.[o.x] ?? '')) g[o.y][o.x] = '.';
  }
  return g.map((r) => r.join(''));
}

// ------------------------------------------------------------ 物
function objects(): MapObj[] {
  return [
    // 入口・看板
    sign(2, WEST.y - 2, 'あまのふち\nくもの うみの うえの たかはら'),
    { kind: 'trigger', x: 2, y: WEST.y, w: 1, h: 2, hideIf: AM.arrive, script: arriveScript },
    sign(14, 62, 'すそのの はら\nかぜの とおりみち。 ぼうしに ちゅうい！', { landmark: LM.susono }),
    prop('windsock', 20, 68, { text: 'かざみの ふきながし。\nいつも ひがしへ むかって なびいている。' }),
    sign(PAD_WH.x - 2, PAD_WH.y - 2, 'とびだしだい\nひがしの たかだいへ。 のぼりかぜに のれ！', { style: 'post' }),
    { kind: 'trigger', x: PAD_WH.x, y: PAD_WH.y, w: 1, h: 1, hideIf: AM.padSeen, script: padSeenScript },
    sign(PAD_E.x + 2, PAD_E.y - 2, 'とびだしだい\nにしの はらへ。', { style: 'post' }),
    sign(PAD_NE_I1.x + 2, PAD_NE_I1.y + 2, 'とびだしだい\nにしの くもの うえへ。', { style: 'post' }),
    sign(PAD_COURSE.x - 2, PAD_COURSE.y - 1, 'れんしゅうの コース\nみなみの まとまで とべ！ ―トウゲ', { style: 'post' }),
    sign(VILLAGE.x - 3, VILLAGE.y - 2, 'この さき イタダキむら\nのりての むら'),
    sign(PEAK.x + 2, SUMMIT.y + 1, 'この さき てんの いただき', { style: 'post' }),
    sign(VINE.x + 1, VINE.y + 2, 'うえの だんへは つたを のぼれ。\nおりるのは にしの だんさから。', { style: 'post' }),
    // かぜみの おか
    prop('shirube_stone', STONE2.x, STONE2.y, { script: shirubeScript(2) }),
    sign(STONE2.x + 2, STONE2.y + 2, 'かぜみの おか\nここから くもの うみが みわたせる。', { landmark: LM.kazami }),
    prop('glider_rack', 26, 28, { w: 2, text: 'のりての ほを たてかける たな。\nぼろぼろの ほが ひとつ のこっている。' }),
    // うきいわの 乗り場（はじめて 見た ときの ひとこと）
    ...POSTS.map(([x, y]) => prop('rock_post', x, y, { script: rockTalkScript })),
    // くもの うみの ながめ（たかだいの にしの ふち）
    { kind: 'trigger', x: 54, y: 44, w: 1, h: 3, script: viewScript },
    sign(56, 44, 'くもの うみの ながめ\nはるか にしに のろしの けむりが みえる。', { style: 'post' }),
    // ながされた うきいわ（ソヨ）
    { kind: 'npc', id: 'soyo', x: SOYO.x, y: SOYO.y, sprite: 'girl', facing: 'down', move: 'still', hideIf: AM.childSaved, script: childScript },
    { kind: 'npc', id: 'touge_rescue', x: 41, y: 12, sprite: CAST.touge.char, facing: 'up', move: 'still', showIf: 'mh_am_never' },
    prop('drift_rock', 44, 9, { text: 'くもに ういた いわの かけら。\nうきいわから はがれおちた ものらしい。' }),
    // れんしゅうの まと
    prop('race_flag', COURSE_FLAG.x, COURSE_FLAG.y, { script: courseFlagScript }),
    // かっくう きょうそう（依頼 Q56）の はた
    prop('race_flag_blue', 44, 13, { script: raceFlagScript(1) }),
    prop('race_flag_blue', 83, 34, { script: raceFlagScript(2) }),
    prop('race_flag_blue', 69, 64, { script: raceFlagScript(3) }),
    // きりぶえの やぐら（カスレ）。くずれたら 絵が かわる
    { kind: 'building', x: TOWER.x, y: TOWER.y, sprite: 'kiribue_tower', to: 'kiribue_tower_1f', tx: 9, ty: 18, hideIf: AM.towerBroken },
    { kind: 'building', x: TOWER.x, y: TOWER.y, sprite: 'kiribue_tower_broken', to: 'kiribue_tower_1f', tx: 9, ty: 18, showIf: AM.towerBroken },
    { kind: 'trigger', x: TOWER_DOOR.x, y: TOWER_DOOR.y + 1, w: 1, h: 1, hideIf: AM.childSaved, script: towerDoorScript },
    prop('shirube_base', STONE1.x, STONE1.y, { script: towerStoneScript }),
    sign(TOWER.x - 2, TOWER.y + 6, 'きりぶえの やぐら\n―― ここに ちずは いらない。', { landmark: LM.yagura }),
    prop('crate', TOWER.x - 2, TOWER.y + 2), prop('crate', TOWER.x - 1, TOWER.y + 3), prop('rubble', TOWER.x + 7, TOWER.y + 5),
    prop('fog_horn', TOWER.x + 7, TOWER.y + 2, { hideIf: AM.towerBroken, text: 'ふえの かたちを した おおきな つつ。\nくもの うみへ むけて おいて ある。' }),
    // くもの いけの こじま
    sign(62, 62, 'くもの いけ\nあさと ゆうがた、 いわが ながれる。', { style: 'post', landmark: LM.kumoike }),
    // 木の 標識・かざぐるま
    prop('windmill_small', 57, 52), prop('windmill_small', 88, 46), prop('windmill_small', 6, 78),
    prop('cairn', 24, 52), prop('cairn', 66, 36), prop('cairn', 90, 84),
    // トレーナー（道から すこし はずれた 所）
    { kind: 'trainer', x: 9, y: 70, trainer: 'mh_am_t_hayase', sprite: 'mh_glider_m', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 22, y: 26, trainer: 'mh_am_t_oroshi', sprite: 'mh_runner', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 16, y: 10, trainer: 'mh_am_t_hibari', sprite: 'mh_glider', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 63, y: 42, trainer: 'mh_am_t_iwao', sprite: 'mh_runner', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 76, y: 52, trainer: 'mh_am_t_kazane', sprite: 'ace_f', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 88, y: 14, trainer: 'mh_am_t_kurama', sprite: 'mystic', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 65, y: 78, trainer: 'mh_am_t_pair', sprite: 'boy', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 65, y: 79, trainer: 'mh_am_t_pair', id: 'mh_am_t_pair_2', sprite: 'girl', facing: 'right', sight: 2 },
    // Q56 の のりて（はたの そば）
    { kind: 'trainer', x: 27, y: 12, trainer: 'mh_am_race_1', sprite: 'boy', facing: 'right', sight: 1 },
    { kind: 'trainer', x: 89, y: 42, trainer: 'mh_am_race_2', sprite: 'lass', facing: 'left', sight: 1 },
    { kind: 'trainer', x: 61, y: 66, trainer: 'mh_am_race_3', sprite: 'girl', facing: 'right', sight: 1 },
    // 人
    { kind: 'npc', x: 5, y: 62, sprite: 'hiker', facing: 'right', move: 'look', script: async (s) => {
      await s.say('ここから さきは くもの うえの たかはら。\nあしもとの くもは ふめないぞ。', 'たびびと');
      await s.say('とびだしだいで ほを ひろげて\nむこうの りくへ とぶんだ。', 'たびびと');
    } },
    { kind: 'npc', x: 58, y: 34, sprite: 'oldman', facing: 'down', move: 'look', script: async (s) => {
      await s.say('うきいわは あさ ひがし、 ゆうは にしへ\nながれる。 ひると よるは うごかん。', 'おじいさん');
      await s.say('とまっている いわは のりばに とどかん。\nながれる じかんに のるんじゃよ。', 'おじいさん');
    } },
    { kind: 'npc', x: 75, y: 18, sprite: 'woman', facing: 'left', move: 'look', script: async (s) => {
      if (!s.flag(AM.kasureBeaten)) await s.say('ちかごろ たかだいの ほうから\nふえみたいな おとが するの。', 'のぼりての おねえさん');
      else await s.say('ふえの おと、 やんだわね。\nかぜが きもちよく なった。', 'のぼりての おねえさん');
    } },
    // 道具
    item(M, 1, 4, 84, 'drop_l'),
    item(M, 2, 28, 6, 'high_capsule', { count: 2 }),
    item(M, 3, 91, 4, 'pp_drop'),
    item(M, 4, 89, 84, 'cure_all', { count: 2 }),
    item(M, 5, 70, 65, 'dawn_stone'),
    item(M, 6, 43, 10, 'tm21'),
    item(M, 7, SUMMIT.x + 18, SUMMIT.y + 1, 'revive', { count: 2 }),
    // かくし（いきどまり・よる・あらし）
    item(M, 8, ...HIDDEN[0], 'grow_candy', { hidden: true }),
    item(M, 9, ...HIDDEN[1], 'charm_fighting', { hidden: true }),
    item(M, 10, ...HIDDEN[2], 'moon_stone', { hidden: true, when: { time: ['night'] } }),
    item(M, 11, ...HIDDEN[3], 'thunder_stone', { hidden: true, when: { weather: ['storm'] } }),
    item(M, 12, ...HIDDEN[4], 'full_berry', { hidden: true }),
  ];
}

const OBJS = objects();
const ROWS = clearUnder(terrain(), OBJS);
const DAY = ['morning', 'day'] as const;
export const AMANOFUCHI: MapDef = {
  id: M, name: 'あまのふち', theme: 'highland', area: 'highland', battleBg: 'mountain',
  bgm: 'mh_highland',
  ambience: [
    { id: 'wind_plains', weather: ['storm'] },
    { id: 'wind_plains', volume: 0.55 },
  ],
  rows: ROWS,
  objects: OBJS,
  groundTex: HIGHLAND_GROUND,
  look: HIGHLAND_LOOK,
  scenery: highlandScenery(ROWS, 2701),
  glides: GLIDES,
  updrafts: UPDRAFTS,
  ukiiwa: LANES,
  onEnter: fogUntilKasure,
  warps: [
    { x: WEST.x, y: WEST.y, to: 'noroshi', tx: 45, ty: 24, entry: 'from_amanofuchi' },
    { x: WEST.x, y: WEST.y + 1, to: 'noroshi', tx: 45, ty: 24, entry: 'from_amanofuchi' },
    { x: VILLAGE.x, y: VILLAGE.y, to: 'itadaki', tx: 1, ty: 20, entry: 'from_amanofuchi' },
    { x: VILLAGE.x, y: VILLAGE.y + 1, to: 'itadaki', tx: 1, ty: 21, entry: 'from_amanofuchi' },
    { x: PEAK.x, y: PEAK.y, to: 'amanofuchi_peak', tx: 15, ty: 46, entry: 'from_amanofuchi' },
    { x: PEAK.x + 1, y: PEAK.y, to: 'amanofuchi_peak', tx: 16, ty: 46, entry: 'from_amanofuchi' },
  ],
  entries: {
    from_noroshi: { x: 1, y: WEST.y, facing: 'right' },
    from_itadaki: { x: VILLAGE.x - 1, y: VILLAGE.y, facing: 'left' },
    from_peak: { x: PEAK.x, y: 1, facing: 'down' },
    from_tower: { x: TOWER_DOOR.x, y: TOWER_DOOR.y + 1, facing: 'down' },
  },
  townMap: { x: 0.78, y: 0.2 },
  encounters: {
    grass: [
      { species: 'takaneko', min: 54, max: 57, weight: 18, time: ['morning', 'evening'] },
      { species: 'fuwaishi', min: 54, max: 57, weight: 22 },
      { species: 'onikko_mihate', min: 54, max: 57, weight: 14, time: ['morning'] },
      { species: 'momoppa', min: 54, max: 56, weight: 14, time: [...DAY] },
      { species: 'agehibari', min: 54, max: 57, weight: 14, time: [...DAY] },
      { species: 'konpei', min: 55, max: 57, weight: 14, time: ['night'] },
      { species: 'ayatori_mihate', min: 55, max: 58, weight: 12, weather: ['storm', 'cloudy'] },
      { species: 'fuusha', min: 55, max: 58, weight: 8, time: [...DAY], weather: ['storm'] },
      { species: 'mineoroshi', min: 57, max: 58, weight: 2, weather: ['fog'] },
    ],
  },
  zones: [
    // 東（たかだい・ふもと。すこし つよい。まれに ハクウンセキ・ソラウタイ・キラボシ）
    { x: 53, y: 0, w: W - 53, h: H, encounters: {
      grass: [
        { species: 'mineoroshi', min: 57, max: 60, weight: 14, time: ['morning', 'evening'] },
        { species: 'mineoroshi', min: 59, max: 61, weight: 3, time: ['morning', 'evening'] },
        { species: 'fuwaishi', min: 57, max: 60, weight: 18 },
        { species: 'hakuunseki', min: 59, max: 61, weight: 4 },
        { species: 'onikko_mihate', min: 57, max: 60, weight: 12, time: ['morning'] },
        { species: 'hagoromo', min: 57, max: 59, weight: 10, time: [...DAY] },
        { species: 'hagoromo', min: 59, max: 61, weight: 3, time: ['day'] },
        { species: 'sorautai', min: 57, max: 60, weight: 12, time: [...DAY] },
        { species: 'sorautai', min: 60, max: 62, weight: 2, time: ['day'], weather: ['clear'] },
        { species: 'konpei', min: 57, max: 60, weight: 12, time: ['night'] },
        { species: 'kiraboshi', min: 60, max: 62, weight: 2, time: ['night'], weather: ['clear'] },
        { species: 'ayatori_mihate', min: 58, max: 61, weight: 10, weather: ['storm', 'cloudy'] },
        { species: 'fuusha', min: 58, max: 61, weight: 8, time: [...DAY], weather: ['storm'] },
        { species: 'mineoroshi', min: 59, max: 62, weight: 3, weather: ['fog'] },
      ],
    } },
    // 雲の 上の 島（うきいわ・こじま）: うきいわの 上に だけ いる オニッコ（MONSTERS.md §2.4.8）
    ...[LAND.I1, LAND.T, LAND.ISLET].map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, encounters: {
      grass: [
        { species: 'onikko_mihate', min: 57, max: 60, weight: 50 },
        { species: 'kanabou_mihate', min: 60, max: 62, weight: 8 },
        { species: 'fuwaishi', min: 57, max: 60, weight: 42 },
      ],
    } })),
  ],
};
