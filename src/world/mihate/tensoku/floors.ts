/**
 * 天測の塔（`tensoku_1f`〜`5f`・`tensoku_top`。24×24。docs/v2/WORLD.md §4.15・STORY.md §2.6・§3.10）。
 * どの 階も 上り階段は 上の まんなか（12, 2。まわりは かべ）、下り階段は 下の まんなか（12, 22）。
 * 上り階段の 前（12, 3）に その 階の 四方守が 立ち、勝つと よこへ よける（四方守 → 院長 の 順に しか のぼれない）。
 *  1F 東（朝の 光の 床 tower_dawn）: 入口で ケイ 5・院長。のろしの あかり 3 つ → しゃったー → コチ
 *  2F 南（日だまりの 床 tower_sun）: ほしかご 3 つ → ヒザカリの なべ → ヒザカリ
 *  3F 西（夕焼けの ステンドグラス tower_dusk）: 碑の かね（きいろ → だいだい → むらさき）→ しゃったー → イリヒ
 *  4F 北（星図の 床 tower_star。くらい）: 星の いし 4 つ → 北の 星 → しゃったー → ホクシン。裏日誌②
 *  5F いんちょうの ま（tower_brass）: 院長クガ。勝つと ハコベが 回復（てっぺんの 前）
 *  てっぺん（てんそくぎの ま。雲の 上の まるい 台）: 刻みの主 → よはくの しるべ → 雲の通い路 → エンディング
 * 四方守の 曲は mh_leader_battle（専用の 曲が できるまで。docs/v2/MUSIC.md §2）、てっぺんも mh_tower。
 */
import type { DecorObj, MapDef, MapObj, SceneryDef, Script } from '../../types';
import { CAST } from '../cast';
import { item, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { TOWER_DOOR } from '../toomi/field';
import {
  astrolabeScript, basketScript, bellScript, hakobeHeal, hizakariAfter, hizakariScript, hokushinAfter, hokushinScript, irihiAfter,
  irihiScript, ishibumiRestScript, keiKugaScript, kizamiScript, kochiAfter, kochiScript, kugaAfter, kugaScript, lanternScript, lore28Script,
  starScript,
} from './events';
import { LM, TE } from './flags';
import { towerShipScript, veilText } from '../postgame/events';
import { PG } from '../postgame/flags';

const S = 24;
const MID = 12;
/** 上り階段・下り階段・四方守の 立つ ところ */
export const UP = { x: MID, y: 2 };
export const DOWN = { x: MID, y: S - 2 };
export const GUARD = { x: MID, y: 3 };
/** しゃったーの 列（1F・3F・4F。x 11・12 が しゃったー） */
export const SHUTTER_Y = 9;
/** ケイ 5 の はじまる 列（1F の 入口の 上） */
export const KEI_ROW = S - 4;
/** 刻みの主の はじまる 列（てっぺん） */
export const KIZAMI_ROW = 13;

/** 階の 床（上 2 だんは かべの かお。上り階段の 左右は かべ） */
function floor(extra: (g: Grid) => void, down = true): string[] {
  const g = new Grid(S, S, '|');
  g.rect(1, 2, S - 2, S - 3, 'f');
  g.set(UP.x, UP.y, '^').set(UP.x - 1, UP.y, '|').set(UP.x + 1, UP.y, '|');
  if (down) g.set(DOWN.x, DOWN.y, '^');
  extra(g);
  return g.rows();
}

/** しゃったーの かべ（x 11・12 に 2 マスの しゃったー） */
function shutterWall(g: Grid): void {
  g.rect(1, SHUTTER_Y, S - 2, 1, '|');
  g.rect(MID - 1, SHUTTER_Y, 2, 1, 'f');
}
function shutter(hideIf: string): DecorObj {
  return prop('iron_shutter', MID - 1, SHUTTER_Y, { w: 2, hideIf, text: 'てつの しゃったー。\nびくとも しない。' });
}

const COMMON = { theme: 'indoor' as const, indoor: true, bgm: 'mh_tower', battleBg: 'tower' };
const tex = (floorTex: string) => ({ floor: floorTex, iwall: 'tower_wall' });

/** 四方守（立つ 人・勝った あと よこに よけた 人） */
function guard(id: string, char: string, flag: string, script: Script, after: Script, side: { x: number; y: number }): MapObj[] {
  return [
    { kind: 'npc', id, x: GUARD.x, y: GUARD.y, sprite: char, facing: 'down', move: 'still', hideIf: flag, script },
    { kind: 'npc', id: `${id}_side`, x: side.x, y: side.y, sprite: char, facing: 'down', move: 'look', showIf: flag, script: after },
  ];
}

/** 下り・上りの 階段の ワープ（n 階 ⇄ n+1 階） */
function stairs(n: number, top: boolean): NonNullable<MapDef['warps']> {
  const up = top ? 'tensoku_top' : `tensoku_${n + 1}f`;
  const out: NonNullable<MapDef['warps']> = [{ x: UP.x, y: UP.y, to: up, tx: DOWN.x, ty: DOWN.y - 1, entry: `from_${n}f` }];
  if (n > 1) out.push({ x: DOWN.x, y: DOWN.y, to: `tensoku_${n - 1}f`, tx: UP.x, ty: UP.y + 1, entry: `from_${n}f` });
  return out;
}
const fromBelow = (n: number) => ({ [`from_${n - 1}f`]: { x: DOWN.x, y: DOWN.y - 1, facing: 'up' as const } });
const fromAbove = (n: number, top = false) => ({ [top ? 'from_top' : `from_${n + 1}f`]: { x: UP.x, y: UP.y + 1, facing: 'down' as const } });

// ------------------------------------------------------------ 1F 東（朝の 光の 床）
export const LANTERNS: { x: number; y: number }[] = [{ x: 3, y: 13 }, { x: 20, y: 13 }, { x: 6, y: 19 }];
const ROWS_1F = floor((g) => {
  g.rect(MID - 1, S - 1, 2, 1, 'f');
  shutterWall(g);
  for (const [x, y] of [[5, 5], [18, 5], [9, 15], [14, 15]] as [number, number][]) g.set(x, y, '|');
}, false);
const OBJ_1F: MapObj[] = [
  { kind: 'trigger', x: 1, y: KEI_ROW, w: S - 2, h: 1, hideIf: TE.kei5Done, script: keiKugaScript },
  { kind: 'npc', id: 'kei_te', x: MID, y: 16, sprite: CAST.kei.char, facing: 'down', move: 'still', showIf: 'mh_te_never' },
  { kind: 'npc', id: 'kuga_te', x: MID, y: S - 2, sprite: CAST.kuga.char, facing: 'up', move: 'still', showIf: 'mh_te_never' },
  sign(6, 1, 'ひがしの まど。 あさの ひかりが\nゆかに ながい すじを おとしている。', { style: 'none', landmark: LM.asahi }),
  ...LANTERNS.flatMap((p, i) => [
    prop('signal_lantern_off', p.x, p.y, { hideIf: [TE.lamp1, TE.lamp2, TE.lamp3][i], script: lanternScript((i + 1) as 1 | 2 | 3) }),
    prop('signal_lantern_on', p.x, p.y, { showIf: [TE.lamp1, TE.lamp2, TE.lamp3][i], script: lanternScript((i + 1) as 1 | 2 | 3) }),
  ]),
  shutter(TE.shutterE),
  sign(MID + 2, SHUTTER_Y + 1, 'のろしの あかりを みっつ ともせ。\nひがしの もんは ひらく。 ―コチ', { style: 'post' }),
  ...[[4, 3], [8, 6], [15, 4], [19, 7], [3, 17], [17, 18]].map(([x, y]) => prop('glass_light_y', x, y, { solid: false })),
  ...guard('kochi', CAST.kochi.char, TE.shihoE, kochiScript, kochiAfter, { x: MID + 2, y: GUARD.y }),
  item('tensoku_1f', 1, 21, 3, 'drop_l', { count: 2 }),
  item('tensoku_1f', 2, 2, 21, 'pp_drop', { hidden: true }),
];
export const TENSOKU_1F: MapDef = {
  id: 'tensoku_1f', name: 'てんそくの とう 1かい', ...COMMON, groundTex: tex('tower_dawn'),
  rows: ROWS_1F,
  objects: OBJ_1F,
  warps: [
    { x: MID - 1, y: S - 1, to: 'toomi', tx: TOWER_DOOR.x, ty: TOWER_DOOR.y + 1, entry: 'from_tensoku' },
    { x: MID, y: S - 1, to: 'toomi', tx: TOWER_DOOR.x, ty: TOWER_DOOR.y + 1, entry: 'from_tensoku' },
    ...stairs(1, false),
  ],
  entries: { from_toomi: { x: MID, y: S - 3, facing: 'up' }, ...fromAbove(1) },
};

// ------------------------------------------------------------ 2F 南（日だまりの 床）
export const BASKETS: { x: number; y: number }[] = [{ x: 3, y: 7 }, { x: 20, y: 11 }, { x: 4, y: 18 }];
const ROWS_2F = floor((g) => {
  // まんなかの 大きな たなと 柱
  g.rect(8, 12, 8, 1, '|').rect(8, 12, 1, 4, '|').rect(15, 12, 1, 4, '|');
  for (const [x, y] of [[5, 5], [18, 5], [17, 19]] as [number, number][]) g.set(x, y, '|');
});
const OBJ_2F: MapObj[] = [
  sign(17, 1, 'みなみの まど。 ひだまりが\nいちばん ながく とどく へや。', { style: 'none' }),
  ...BASKETS.map((p, i) => prop('sun_basket', p.x, p.y, { script: basketScript((i + 1) as 1 | 2 | 3) })),
  ...BASKETS.map((p) => prop('glass_light_o', p.x + 1, p.y, { solid: false })),
  prop('big_pot', MID + 2, GUARD.y, { w: 2, text: 'ヒザカリの おおなべ。\nふかい あじの においが する。' }),
  prop('table', 10, 17), prop('table', 13, 17), prop('chair', 11, 17),
  ...guard('hizakari', CAST.hizakari.char, TE.shihoS, hizakariScript, hizakariAfter, { x: MID - 2, y: GUARD.y }),
  item('tensoku_2f', 1, 21, 21, 'full_berry', { count: 2 }),
  item('tensoku_2f', 2, 11, 14, 'revive', { hidden: true }),
];
export const TENSOKU_2F: MapDef = {
  id: 'tensoku_2f', name: 'てんそくの とう 2かい', ...COMMON, groundTex: tex('tower_sun'),
  rows: ROWS_2F,
  objects: OBJ_2F,
  warps: stairs(2, false),
  entries: { ...fromBelow(2), ...fromAbove(2) },
};

// ------------------------------------------------------------ 3F 西（夕焼けの ステンドグラス）
/** かね（ならべかたは 色の じゅんと ちがう。ゆかの 光の ならび（左から きいろ・だいだい・むらさき）が ヒント） */
export const BELLS: { color: 'y' | 'o' | 'p'; x: number; y: number }[] = [
  { color: 'o', x: 4, y: 15 }, { color: 'p', x: MID, y: 19 }, { color: 'y', x: 19, y: 15 },
];
const ROWS_3F = floor((g) => {
  shutterWall(g);
  for (const [x, y] of [[7, 17], [16, 17], [5, 5], [18, 5]] as [number, number][]) g.set(x, y, '|');
});
const OBJ_3F: MapObj[] = [
  sign(4, 1, 'にしの ステンドグラス。 ゆうひが\nきいろ だいだい むらさきと しずむ。', { style: 'none', landmark: LM.yuuyake }),
  prop('glass_light_y', 6, 11, { solid: false }), prop('glass_light_y', 7, 12, { solid: false }),
  prop('glass_light_o', 11, 11, { solid: false }), prop('glass_light_o', 12, 12, { solid: false }),
  prop('glass_light_p', 16, 11, { solid: false }), prop('glass_light_p', 17, 12, { solid: false }),
  ...BELLS.map((b) => prop(`memorial_bell_${b.color}`, b.x, b.y, { script: bellScript(b.color) })),
  shutter(TE.bells),
  sign(MID + 2, SHUTTER_Y + 1, 'ひの しずむ じゅんに かねを ならせ。\nにしの もんは ひらく。 ―イリヒ', { style: 'post' }),
  prop('stone_tablet', MID - 3, GUARD.y + 1, { text: 'そらの さけた ひに いなくなった\nひとびとの なを きざむ ひ。' }),
  ...guard('irihi', CAST.irihi.char, TE.shihoW, irihiScript, irihiAfter, { x: MID + 2, y: GUARD.y }),
  item('tensoku_3f', 1, 2, 21, 'cure_all', { count: 2 }),
  item('tensoku_3f', 2, 21, 3, 'drop_l', { hidden: true }),
];
export const TENSOKU_3F: MapDef = {
  id: 'tensoku_3f', name: 'てんそくの とう 3かい', ...COMMON, groundTex: tex('tower_dusk'),
  rows: ROWS_3F,
  objects: OBJ_3F,
  warps: stairs(3, false),
  entries: { ...fromBelow(3), ...fromAbove(3) },
};

// ------------------------------------------------------------ 4F 北（星図の 床。くらい）
export const STAR_STONES: { x: number; y: number }[] = [{ x: 5, y: 12 }, { x: 18, y: 12 }, { x: 5, y: 19 }, { x: 18, y: 19 }];
const POLESTAR = { x: MID, y: 6 };
const ROWS_4F = floor((g) => {
  shutterWall(g);
  for (const [x, y] of [[9, 14], [14, 14], [9, 18], [14, 18]] as [number, number][]) g.set(x, y, '|');
});
const OBJ_4F: MapObj[] = [
  prop('star_chart', 10, 14, { w: 3, h: 3, solid: false }),
  ...STAR_STONES.flatMap((p, i) => {
    const f = [TE.star1, TE.star2, TE.star3, TE.star4][i];
    const sc = starScript((i + 1) as 1 | 2 | 3 | 4);
    return [prop('star_stone_off', p.x, p.y, { hideIf: f, script: sc }), prop('star_stone_on', p.x, p.y, { showIf: f, script: sc })];
  }),
  shutter(TE.stars),
  sign(MID + 2, SHUTTER_Y + 1, 'よっつの ほしを ともせ。 きたの ほしが\nみちを さす。 ―ホクシン', { style: 'post' }),
  prop('old_journal', 2, 20, { script: lore28Script }),
  prop('star_stone_on', POLESTAR.x - 3, POLESTAR.y, { showIf: TE.stars, solid: true, text: 'きたの ほし。\nうごかない ほし。' }),
  ...guard('hokushin', CAST.hokushin.char, TE.shihoN, hokushinScript, hokushinAfter, { x: MID - 2, y: GUARD.y }),
  item('tensoku_4f', 1, 21, 21, 'drop_l', { count: 2 }),
  item('tensoku_4f', 2, 21, 4, 'pp_drop'),
];
export const TENSOKU_4F: MapDef = {
  id: 'tensoku_4f', name: 'てんそくの とう 4かい', ...COMMON, groundTex: tex('tower_star'),
  darkness: {
    radius: 76, grow: 6, depth: 0.82, stars: true,
    lamps: [
      ...STAR_STONES.map((p, i) => ({ x: p.x, y: p.y, flag: [TE.star1, TE.star2, TE.star3, TE.star4][i], r: 56, color: '#b8c8ff' })),
      { x: POLESTAR.x - 3, y: POLESTAR.y, flag: TE.stars, r: 110, color: '#fff4c8' },
      { x: DOWN.x, y: DOWN.y, r: 48, color: '#ffe2b8', small: true },
    ],
  },
  rows: ROWS_4F,
  objects: OBJ_4F,
  warps: stairs(4, false),
  entries: { ...fromBelow(4), ...fromAbove(4) },
};

// ------------------------------------------------------------ 5F いんちょうの ま
export const KUGA_ROW = 9;
const ROWS_5F = floor((g) => {
  for (const [x, y] of [[6, 5], [17, 5], [6, 13], [17, 13]] as [number, number][]) g.set(x, y, '|');
});
const OBJ_5F: MapObj[] = [
  { kind: 'trigger', x: 1, y: KUGA_ROW, w: S - 2, h: 1, hideIf: TE.kugaDefeated, script: kugaScript },
  { kind: 'npc', id: 'kuga_5f', x: GUARD.x, y: GUARD.y + 2, sprite: CAST.kuga.char, facing: 'down', move: 'still', hideIf: TE.kugaDefeated, script: kugaScript },
  { kind: 'npc', id: 'kuga_side', x: MID + 2, y: GUARD.y + 1, sprite: CAST.kuga.char, facing: 'down', move: 'look', showIf: TE.kugaDefeated, script: kugaAfter },
  { kind: 'npc', id: 'hakobe_5f', x: MID - 2, y: KUGA_ROW - 1, sprite: CAST.hakobe.char, facing: 'right', move: 'look', showIf: TE.kugaDefeated, script: hakobeHeal },
  prop('bookshelf', 2, 2), prop('bookshelf', 3, 2), prop('bookshelf', 20, 2), prop('bookshelf', 21, 2),
  prop('desk', 4, 8, { text: 'いんちょうの つくえ。\nふるい そくりょうの どうぐが ならぶ。' }),
  sign(18, 1, 'まどの そとに くもの うみ。\nこの うえが てんそくぎの ま。', { style: 'none' }),
  item('tensoku_5f', 1, 21, 20, 'revive', { count: 2 }),
];
/**
 * 5F の かざり（見るだけ）: 4 本の はしらの 上に 天球儀、きたの かべに 星の たれまくと 星図と 雲の うみの まど、
 * 床の まんなかに 方位と 星の 象嵌と 小さな 星。はしらと かべ（もともと 歩けない マス）と 床の もようだけ
 */
const PILLARS_5F: [number, number][] = [[6, 5], [17, 5], [6, 13], [17, 13]];
const SCENERY_5F: SceneryDef[] = [
  ...PILLARS_5F.map(([x, y]) => ({ sprite: 'brass_orrery', x, y })),
  ...[4, 9, 14, 19].map((x) => ({ sprite: 'star_banner', x, y: 1 })),
  { sprite: 'wall_starmap', x: 6, y: 1, w: 3 },
  ...[15, 16, 17].map((x) => ({ sprite: 'sky_window', x, y: 1 })),
  ...[3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, 19, 20, 21].map((y) => ({ sprite: 'carpet_runner', x: MID, y, flat: true })),
  { sprite: 'brass_inlay', x: MID - 2, y: 13, w: 5, h: 5, flat: true },
  { sprite: 'const_inlay', x: 2, y: 18, w: 3, h: 3, flat: true },
  { sprite: 'const_inlay', x: 19, y: 18, w: 3, h: 3, flat: true },
  ...([[8, 11], [15, 11], [8, 19], [15, 19], [3, 14], [20, 14], [3, 8], [20, 8]] as [number, number][]).map(([x, y]) => ({ sprite: 'star_inlay', x, y, flat: true })),
];
export const TENSOKU_5F: MapDef = {
  id: 'tensoku_5f', name: 'いんちょうの ま', ...COMMON, groundTex: tex('tower_brass'),
  rows: ROWS_5F,
  objects: OBJ_5F,
  scenery: SCENERY_5F,
  warps: stairs(5, true),
  entries: { ...fromBelow(5), ...fromAbove(5, true) },
};

// ------------------------------------------------------------ てっぺん（てんそくぎの ま）
export const TOP_DOWN = { x: MID, y: S - 3 };
/** 雲の通い路への 出口（まるい 台の いちばん 北） */
export const KAYOIJI_EXIT = { x: MID, y: 3 };
const ROWS_TOP = (() => {
  const g = new Grid(S, S, 'C');
  g.ellipse(MID, 12, 9, 9, 'p');
  g.set(TOP_DOWN.x, TOP_DOWN.y, '^');
  return g.rows();
})();
const OBJ_TOP: MapObj[] = [
  { kind: 'trigger', x: 1, y: KIZAMI_ROW, w: S - 2, h: 1, hideIf: TE.kizamiDone, script: kizamiScript },
  prop('astrolabe', MID - 1, 5, { w: 3, h: 2, script: astrolabeScript }),
  { kind: 'npc', id: 'ishibumi', x: MID, y: 9, sprite: 'mon:ishibumi', facing: 'down', move: 'still', showIf: 'mh_te_never' },
  { kind: 'npc', id: 'ishibumi_rest', x: MID, y: 9, sprite: 'mon:ishibumi', facing: 'down', move: 'still',
    showIf: TE.gameClear, hideIf: TE.kizamiCaught, script: ishibumiRestScript },
  prop('yohaku_shirube', MID + 3, 9, { showIf: TE.kizamiDone, text: 'よはくの しるべ。\nうごく ものを うごく まま しるす いし。' }),
  prop('cloud_road', MID - 1, 0, { w: 3, h: 3, solid: false, showIf: TE.kizamiDone }),
  { kind: 'npc', id: 'hakobe_top', x: MID, y: TOP_DOWN.y - 1, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_te_never' },
  { kind: 'npc', id: 'kei_top', x: MID - 1, y: TOP_DOWN.y - 1, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_te_never' },
  { kind: 'npc', id: 'kuga_top', x: MID + 1, y: TOP_DOWN.y - 1, sprite: CAST.kuga.char, facing: 'up', move: 'still', showIf: 'mh_te_never' },
  // クリア後（postgame/。STORY.md §5.7 Z1・Z2）: くうろの ゆるしぶみ までは くもの かべ。そのあと 北の はしから 雲の通い路へ
  prop('cloud_veil', MID, KAYOIJI_EXIT.y, { hideIf: PG.kuuroPass, text: veilText }),
  { kind: 'npc', x: MID + 3, y: 7, sprite: 'sailor', facing: 'left', move: 'look', showIf: PG.soratsugiArrived, script: towerShipScript },
];
export const TENSOKU_TOP: MapDef = {
  id: 'tensoku_top', name: 'てんそくぎの ま', theme: 'highland', bgm: 'mh_tower', battleBg: 'sky', noRide: true,
  ambience: { id: 'wind_plains', volume: 0.5 },
  groundTex: { pave: 'tower_brass' },
  rows: ROWS_TOP,
  objects: OBJ_TOP,
  warps: [
    { x: TOP_DOWN.x, y: TOP_DOWN.y, to: 'tensoku_5f', tx: UP.x, ty: UP.y + 1, entry: 'from_top' },
    { x: KAYOIJI_EXIT.x, y: KAYOIJI_EXIT.y, to: 'kumo_kayoiji', tx: 24, ty: 94, entry: 'from_tower' },
  ],
  entries: {
    from_5f: { x: TOP_DOWN.x, y: TOP_DOWN.y - 1, facing: 'up' },
    from_kayoiji: { x: KAYOIJI_EXIT.x, y: KAYOIJI_EXIT.y + 1, facing: 'down' },
  },
};

export const TENSOKU_MAPS: MapDef[] = [TENSOKU_1F, TENSOKU_2F, TENSOKU_3F, TENSOKU_4F, TENSOKU_5F, TENSOKU_TOP];
