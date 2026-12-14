/**
 * アシナミしつげん（`ashinami`。80×72。docs/v2/WORLD.md §4.4・STORY.md §3.9）。
 * 支流が つくる あしの 湿原。地形は コードで 描く（../hatenashi/grid.ts）。潮の 層（MapDef.tides。game/tide.ts）で
 * ひきしおには 砂州と どろ、みちしおには みおすじに 水が みちて うきあしが 橋に なる。雨の 日は 一日中 みちしお。
 *  - かならず とおる 道（つつみの 上の 道・まんなかの 板の 道・南の 道）は いつも 陸（WORLD.md §3.3 の きまり 4）。
 *  - しるべいし 1: しおみばしら（ヨハク団の できごと。陸の 道で 行ける）
 *  - しるべいし 2: みおの わかれめ（ひきしおは 砂州・みちしおは うきあし の どちらかで 行ける）
 *  - しるべいし 3: あしの めいろ（おなじく 砂州と うきあしの 2 すじ）
 *  - 水門: 内側（まんなかの 道の 側）から あけると、東の 入口へ もどる みおすじが ひあがって 近道に なる（ずっと）
 *  - 霧の 中州（はりばこ）に 取り残された 子、しずみ みはりとうの 島（ひきしおの 砂州。島の 舟こぎが もどして くれる）
 *  - よるの あおび（依頼）、湿原の ぬし（ハンザキ Lv25）、めじるし 6
 */
import type { MapDef, MapObj, TideBasin } from '../../types';
import { CAST } from '../cast';
import { item, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { sp } from '../planned';
import {
  aobiScript, boatmanScript, childScript, fogEntryScript, fogGuardScript, gateScript, herbScript, nushiNearScript,
  pillarScript, shirubeScript, stoneScript, tideHintScript, yohakuScript,
} from './events';
import { AF, LM } from './flags';

export const AS_W = 80;
export const AS_H = 72;
const M = 'ashinami';

/** つなぎ目 */
export const AS_WEST = { x: 0, y: 10 };
export const AS_EAST = { x: 79, y: 40 };
export const AS_SOUTH = { x: 40, y: 71 };
/** まんなかの 板の 道（たて） */
export const SPINE_X = 40;

/** 水門の みおすじ（東の 入口 ↔ まんなかの 道） */
export const SHORTCUT = { x: 41, y: 40, w: 34, h: 2 };
/** 水門（まんなかの 道の すぐ 東。内側は 西） */
export const SUIMON = { x: 42, y: 38 };

/** あしの めいろ（島 A: 入口・M: まんなか・S: しるべいし） */
const MAZE = { x: 6, y: 13, w: 29, h: 23 };
const MAZE_A = { x: 28, y: 22, w: 6, h: 7 };
const MAZE_M = { x: 17, y: 20, w: 6, h: 11 };
const MAZE_S = { x: 8, y: 15, w: 5, h: 7 };
export const MAZE_STONE = { x: 10, y: 17 };

/** みおの わかれめ（しるべいし 2 の 島） */
const FORK = { x: 60, y: 46, w: 6, h: 6 };
export const FORK_STONE = { x: 63, y: 48 };
const FORK_WATER = { x: 41, y: 43, w: 33, h: 12 };

/** しずみ みはりとうの 島 */
const ISLE = { x: 6, y: 40, w: 13, h: 13 };
export const TOWER = { x: 9, y: 40 };
export const TOWER_DOOR = { x: 12, y: 47 };
const ISLE_WATER = { x: 3, y: 37, w: 37, h: 19 };

/** しおみばしらの 丘 */
const MOUND = { x: 53, y: 21, w: 11, h: 7 };
export const PILLAR = { x: 56, y: 22 };
export const PILLAR_STONE = { x: 61, y: 23 };

/** 霧の 中州（はりばこの はりが 道を さす） */
export const FOG_RECT = { x: 46, y: 60, w: 24, h: 10 };
export const FOG_START = { x: 46, y: 64 };
export const FOG_CLEAR = { x: 60, y: 61, w: 8, h: 7 };
export const FOG_ROUTE = 'rrrr' + 'uu' + 'rrrrr' + 'dddd' + 'rrrr' + 'u' + 'r';
export const FOG_BACK = { x: 44, y: 64 };
export const CHILD = { x: 64, y: 64 };

// ------------------------------------------------------------ 地形
interface Terrain { rows: string[]; layer: string[]; reeds: [number, number][] }

function terrain(): Terrain {
  const g = new Grid(AS_W, AS_H, '"');
  const t = new Grid(AS_W, AS_H, ' ');
  const reeds: [number, number][] = [];
  // 草の むらと ひくい 所
  g.paint(',', (x, y) => smooth(x, y, 5, 51) > 0.6);
  g.paint('.', (x, y) => smooth(x, y, 7, 52) > 0.7);
  // 池（いつも 水）
  g.paint('~', (x, y) => smooth(x, y, 6, 53) > 0.72);
  // まわりの 木（ふちの 厚さが ゆれる）
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, AS_W - 1 - x, AS_H - 1 - y);
    return d < 2 || (d < 3 && smooth(x, y, 4, 54) > 0.55);
  });

  // ---- 南の みお（いつも 水の 川。まんなかの 道は 橋で わたる）
  g.paint('~', (x, y) => x >= 2 && x <= 77 && y >= 56 + Math.round(smooth(x, 0, 6, 55) * 1.5) && y <= 58 + Math.round(smooth(x, 1, 6, 56) * 1.5));

  // ---- 水門の みおすじ（東の 入口 ↔ まんなかの 道。ひきしおで どろ・みちしおで 水。水門を あけると ひあがる）
  g.rect(SHORTCUT.x, SHORTCUT.y - 2, SHORTCUT.w + 1, SHORTCUT.h + 3, ',');
  g.rect(SHORTCUT.x, SHORTCUT.y, SHORTCUT.w, SHORTCUT.h, 'g');
  t.rect(SHORTCUT.x, SHORTCUT.y, SHORTCUT.w, SHORTCUT.h, 'c');
  // 北と 南の 岸は 木で ふさぐ（水門は 内側の 西から だけ）
  g.rect(SUIMON.x + 2, SHORTCUT.y - 1, SHORTCUT.w - 3, 1, 'T');
  g.rect(SUIMON.x + 2, SHORTCUT.y + 2, SHORTCUT.w - 3, 1, 'T');

  // ---- みおの わかれめ（しるべいし 2）
  g.rect(FORK_WATER.x, FORK_WATER.y, FORK_WATER.w, FORK_WATER.h, 'g');
  t.rect(FORK_WATER.x, FORK_WATER.y, FORK_WATER.w, FORK_WATER.h, 'c');
  // 東の わかれめ（いつも 水の ふかい みお。島の 東は ここで ふさがる）
  g.rect(66, 43, 8, 12, '~');
  t.rect(66, 43, 8, 12, ' ');
  g.rect(FORK.x, FORK.y, FORK.w, FORK.h, '.');
  t.rect(FORK.x, FORK.y, FORK.w, FORK.h, ' ');
  // 砂州（ひきしお）: y=45 / うきあし（みちしお）: y=52
  g.rect(41, 45, 21, 1, 's');
  t.rect(41, 45, 21, 1, 'f');
  t.rect(41, 52, 21, 1, 'r');
  // あしかりの いかだ（うきあしの 先の 小さな 足場。依頼 Q17）
  for (const x of [47, 53, 57]) t.set(x, 53, 'r');

  // ---- しずみ みはりとうの 島（ひきしおの 砂州で 行く。まわりは 大きな ひがた）
  g.rect(ISLE_WATER.x, ISLE_WATER.y, ISLE_WATER.w, ISLE_WATER.h, 'g');
  t.rect(ISLE_WATER.x, ISLE_WATER.y, ISLE_WATER.w, ISLE_WATER.h, 'c');
  g.rect(19, 49, 21, 2, 's');
  t.rect(19, 49, 21, 2, 'f');
  g.rect(ISLE.x, ISLE.y, ISLE.w, ISLE.h, '.');
  t.rect(ISLE.x, ISLE.y, ISLE.w, ISLE.h, ' ');
  g.paint(',', (x, y) => noise(x, y, 61) > 0.6, '.');
  // 島の 岸の ひがた（ひきしおで 歩ける）
  t.paint('f', (x, y) => t.get(x, y) === 'c' && x >= ISLE.x - 1 && x <= ISLE.x + ISLE.w && y >= ISLE.y - 1 && y <= ISLE.y + ISLE.h);
  g.paint('s', (x, y) => t.get(x, y) === 'f' && x < 19);
  // 島の 南西の やわらかい すな（のりくら）
  g.rect(6, 50, 4, 3, 'd');

  // ---- しおみばしらの 丘（陸。まわりは ひがたの どろ）
  g.ellipse(58, 30, 11, 5, 'g', '",.~');
  t.paint('f', (x, y) => g.get(x, y) === 'g' && y >= 27 && y <= 35 && x >= 46 && x <= 70);
  g.rect(MOUND.x, MOUND.y, MOUND.w, MOUND.h, '.');
  g.paint(',', (x, y) => noise(x, y, 62) > 0.55, '.');
  t.rect(MOUND.x, MOUND.y, MOUND.w, MOUND.h, ' ');
  // ひがたの まんなかを 細い みおすじ（ひきしおでも どろ）
  t.paint('c', (x, y) => t.get(x, y) === 'f' && Math.abs(y - (31 + Math.round(Math.sin(x / 3) * 1))) === 0 && x > 49 && x < 67);

  // ---- しろい さぎの す（つつみの 南の 小さな 陸）
  g.rect(65, 13, 7, 5, ',');
  g.rect(66, 14, 5, 3, '.');
  // うきぐで 行く 池の 小島（池の まんなか）
  t.rect(63, 27, 11, 9, ' ');
  g.ellipse(68, 31, 4.5, 3.5, '~');
  g.set(68, 31, '.');

  // ---- あしの めいろ（しるべいし 3）
  g.rect(MAZE.x, MAZE.y, MAZE.w, MAZE.h, 'R');
  const open = (r: { x: number; y: number; w: number; h: number }, c = '.') => g.rect(r.x, r.y, r.w, r.h, c);
  open(MAZE_A); open(MAZE_M); open(MAZE_S);
  // A — M: 砂州（y=22）と うきあし（y=28）
  g.rect(23, 22, 5, 1, 's'); t.rect(23, 22, 5, 1, 'f');
  g.rect(23, 28, 5, 1, 'g'); t.rect(23, 28, 5, 1, 'r');
  // M — S: 砂州（x=10 y22〜24・y=24 x11〜16）と うきあし（x=19 y15〜19・y=15 x13〜18）
  g.rect(10, 22, 1, 3, 's'); t.rect(10, 22, 1, 3, 'f');
  g.rect(11, 24, 6, 1, 's'); t.rect(11, 24, 6, 1, 'f');
  g.rect(19, 15, 1, 5, 'g'); t.rect(19, 15, 1, 5, 'r');
  g.rect(13, 15, 6, 1, 'g'); t.rect(13, 15, 6, 1, 'r');
  // 行きどまり（北の 陸・南の うきあし）
  g.rect(30, 14, 1, 8, '.');
  g.rect(26, 14, 4, 1, '.');
  g.rect(20, 31, 1, 4, 'g'); t.rect(20, 31, 1, 4, 'r');
  g.set(21, 34, 'g'); t.set(21, 34, 'r');
  // 入口（まんなかの 道から 西へ）
  g.rect(34, 25, 6, 1, '=');
  // あしの かべ: 道に となる マスは あしの しげみ（置き物）、奥は 池
  for (let y = MAZE.y; y < MAZE.y + MAZE.h; y++) for (let x = MAZE.x; x < MAZE.x + MAZE.w; x++) {
    if (g.get(x, y) !== 'R') continue;
    let edge = false;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = g.get(x + i, y + j);
      if (c !== 'R' && c !== ' ' && c !== 'T') edge = true;
    }
    if (edge) { g.set(x, y, ','); reeds.push([x, y]); } else g.set(x, y, '~');
  }

  // ---- 霧の 中州（南東。陸の すなと あし）
  g.rect(FOG_RECT.x, FOG_RECT.y, FOG_RECT.w, FOG_RECT.h, '"', '~T.,"');
  g.paint('s', (x, y) => x >= FOG_RECT.x && x < FOG_RECT.x + FOG_RECT.w && y >= FOG_RECT.y && y < FOG_RECT.y + FOG_RECT.h && smooth(x, y, 3, 63) > 0.6, '"');
  g.rect(FOG_CLEAR.x, FOG_CLEAR.y, FOG_CLEAR.w, FOG_CLEAR.h, 's');
  g.rect(44, 64, 2, 1, '=');

  // ---- 南西（ぬしの 池・あおび）
  g.ellipse(12, 65, 5, 3, '~');
  g.path([[39, 62], [20, 62]], '=', 1);

  // ---- 道（いつも 陸）
  // つつみの 上の 道: 東の 入口 → 北へ → 西の タカユカ
  g.path([[79, 40], [75, 40], [75, 10], [0, 10]], '=', 1);
  // まんなかの 板の 道（たて）
  g.path([[SPINE_X, 10], [SPINE_X, 71]], '=', 1);
  // しおみばしらへの 枝道・さぎの すへの 枝道
  g.path([[58, 10], [58, 21]], '=', 1);
  g.path([[68, 10], [68, 13]], '=', 1);
  // 道の まわりは 歩ける 草（木と 池を はらう）
  const road: [number, number][] = [];
  for (let y = 0; y < AS_H; y++) for (let x = 0; x < AS_W; x++) if (g.get(x, y) === '=') road.push([x, y]);
  for (const [x, y] of road) {
    for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) {
      if (t.get(i, j) !== ' ') continue;
      const edge = Math.min(i, j, AS_W - 1 - i, AS_H - 1 - j);
      if ((g.get(i, j) === 'T' && edge >= 2) || g.get(i, j) === '~') g.set(i, j, ',');
    }
  }
  // 南の みおを わたる 橋
  g.paint('b', (x, y) => x === SPINE_X && y >= 55 && y <= 60 && g.get(x, y) === '~');
  g.paint('b', (x, y) => x === SPINE_X && y >= 55 && y <= 60 && g.get(x - 1, y) === '~' && g.get(x + 1, y) === '~');
  // 入口の ふち
  g.rect(0, 9, 3, 3, ',').rect(0, 10, 3, 1, '=');
  g.rect(77, 39, 3, 3, ',').rect(77, 40, 3, 1, '=');
  g.rect(39, 69, 3, 3, ',').rect(40, 69, 1, 3, '=');
  return { rows: g.rows(), layer: t.rows(), reeds };
}

const TER = terrain();

// ------------------------------------------------------------ もの
function objects(): MapObj[] {
  const o: MapObj[] = [];
  // ---- あしの しげみ（めいろの かべ）
  for (const [x, y] of TER.reeds) o.push(prop(noise(x, y, 64) > 0.5 ? 'reed_bed' : 'reed_bed2', x, y));

  // ---- 立て札
  o.push(
    sign(76, 37, 'アシナミしつげん\nしおで みちが かわる あしの くに'),
    sign(3, 8, 'にし タカユカむら'),
    sign(41, 68, 'みなみ ひがたみち\nニイハリむら ゆき'),
    sign(35, 24, 'あしの めいろ\nしおの みちひきで みちが かわる。', { landmark: LM.meiro }),
    sign(41, 42, 'ここから ひがしは みおの わかれめ。\nひきしおは すなの みち、 みちしおは うきあし。'),
    sign(39, 36, 'にし しずみ みはりとう\nひきしおの ときだけ すなの みちが でる'),
  );
  // 東の 入口の ひとこと（はじめて 潮の 地形を 見る）
  o.push({ kind: 'trigger', x: 76, y: 39, w: 2, h: 3, hideIf: AF.tideHint, script: tideHintScript });

  // ---- 水門（内側の 西から あける）
  o.push(
    prop('water_gate', SUIMON.x, SUIMON.y, { w: 2, h: 2, script: gateScript }),
    sign(SUIMON.x - 1, SUIMON.y - 1, 'すいもん\nうちがわの くるまを まわすと あく。', { style: 'none' }),
  );

  // ---- しおみばしら（しるべいし 1・ヨハク団の できごと）
  o.push(
    prop('tide_pillar', PILLAR.x, PILLAR.y, { script: pillarScript }),
    prop('stone_tablet', PILLAR.x - 2, PILLAR.y + 1, { script: async (s) => {
      await s.say('しおみばしらの したの いしぶみ。');
      await s.say('『しおは うそを つかない。\nうそを つくのは ひとの め』');
    } }),
    prop('boulder', PILLAR_STONE.x, PILLAR_STONE.y, { hideIf: AF.st1, script: stoneScript }),
    prop('shirube_stone', PILLAR_STONE.x, PILLAR_STONE.y, { showIf: AF.st1, text: 'たてなおした しるべいし。\nてっぺんに そくずいんの しるしが ある。' }),
    prop('lantern', 60, 26, { showIf: AF.asked, hideIf: AF.gruntsBeaten }),
    { kind: 'npc', id: 'grunt_a', x: 57, y: 25, sprite: CAST.yohaku_m.char, facing: 'up', move: 'still', showIf: AF.asked, hideIf: AF.gruntsBeaten,
      script: yohakuScript },
    { kind: 'npc', id: 'grunt_b', x: 59, y: 25, sprite: CAST.yohaku_f.char, facing: 'up', move: 'still', showIf: AF.asked, hideIf: AF.gruntsBeaten,
      script: yohakuScript },
    { kind: 'npc', id: 'hakobe_as', x: 58, y: 16, sprite: CAST.hakobe.char, facing: 'down', move: 'still', showIf: 'mh_as_never' },
    { kind: 'npc', id: 'hishi_as', x: 58, y: 16, sprite: CAST.hishi.char, facing: 'down', move: 'still', showIf: 'mh_as_never' },
    // とりのこされた りょうし（できごとの あと 村へ かえる）
    person(63, 26, 'fisher', { id: 'stuck_fisher', facing: 'left', move: 'still', hideIf: AF.inc, script: async (s) => {
      await s.say('しおみばしらの めもりが くるって\nしおの ひきどきを まちがえた……。', 'りょうし');
      await s.say('みちしおに なって ひがたに\nとりのこされちまったんだ。', 'りょうし');
    } }),
    { kind: 'trigger', x: MOUND.x, y: MOUND.y, w: MOUND.w, h: 2, showIf: AF.asked, hideIf: AF.gruntsBeaten, script: yohakuScript },
    prop('herb_mud', 50, 30, { script: herbScript('mud') }),
  );

  // ---- しろい さぎの す
  o.push(prop('heron_nest', 68, 15, { script: async (s) => {
    await s.say('くいの うえに おおきな す。\nしろい さぎが こちらを みている。');
    await s.landmark(LM.sagi);
  } }));

  // ---- みおの わかれめ（しるべいし 2）
  o.push(
    prop('shirube_stone', FORK_STONE.x, FORK_STONE.y, { script: shirubeScript(2) }),
    sign(61, 46, 'みおの わかれめ。\nみずが ふたまたに わかれて うみへ ながれる。', { landmark: LM.wakareme, style: 'none' }),
    prop('reeds', 65, 46), prop('reeds2', 65, 51), prop('reeds', 60, 51),
  );

  // ---- あしの めいろ（しるべいし 3）
  o.push(
    prop('shirube_stone', MAZE_STONE.x, MAZE_STONE.y, { script: shirubeScript(3) }),
    prop('reed_flower', 21, 34, { script: herbScript('reed') }),
  );

  // ---- しずみ みはりとう
  o.push(
    { kind: 'building', x: TOWER.x, y: TOWER.y, sprite: 'tower', to: 'ashinami_tower', tx: 9, ty: 18 },
    sign(15, 47, 'しずみ みはりとう\nむかしの そくずたいの みはりば', { landmark: LM.tower }),
    person(17, 50, 'sailor', { id: 'boatman', facing: 'left', move: 'still', script: boatmanScript }),
    prop('boat', 18, 51, { solid: true }),
    prop('glow_moss', 8, 44, { script: herbScript('moss') }),
  );

  // ---- 霧の 中州（取り残された 子）
  o.push(
    person(43, 63, 'fisher', { id: 'fog_guard', facing: 'right', move: 'still', script: fogGuardScript }),
    { kind: 'trigger', x: FOG_START.x, y: FOG_START.y, w: 1, h: 1, hideIf: AF.fogSeen, script: fogEntryScript },
    { kind: 'npc', id: 'fog_child', x: CHILD.x, y: CHILD.y, sprite: 'boy', facing: 'down', move: 'still', hideIf: AF.child, script: childScript },
    item(M, 2, 66, 66, 'good_capsule'),
  );

  // ---- よるの あおび（依頼。3 か所）
  o.push(
    prop('aobi', 30, 16, { solid: false, script: aobiScript(1) }),
    prop('aobi', 16, 52, { solid: false, script: aobiScript(2) }),
    prop('aobi', 30, 63, { solid: false, script: aobiScript(3) }),
  );

  // ---- ぬし（ハンザキ Lv25・証が ないと 知らせ）
  o.push(
    { kind: 'symbol', x: 12, y: 62, species: 'hanzaki_mihate', level: 25, flag: AF.nushi, legend: false,
      text: 'ぬまの みずが もりあがった……！\nあかい はらの ハンザキが あらわれた！',
      warn: { badges: 1, text: '…… いけの そこから おおきな\nけはい。 いまは まだ はやい かも。' } },
    { kind: 'trigger', x: 8, y: 60, w: 9, h: 2, hideIf: AF.nushiNear, script: nushiNearScript },
  );

  // ---- 人（時間で かわる）
  o.push(
    person(44, 20, 'oldman', { when: { time: ['morning', 'day'] }, script: async (s) => {
      await s.say('みちしおの ときは うきあしが\nういて はしに なるんじゃ。', 'あしかりの じいさん');
      await s.say('ひきしおなら すなの みちが でる。\nどっちかは かならず とおれる。', 'あしかりの じいさん');
    } }),
    person(38, 33, 'woman', { when: { time: ['evening', 'night'] }, script: async (s) => {
      await s.say('よるの しつげんには あおい ひが\nふわふわ ただようの。', 'むらの ひと');
      await s.say('どくの いきものが あつまって\nひかって いるんですって。', 'むらの ひと');
    } }),
    person(70, 11, 'bugkid', { facing: 'down', text: 'さぎの すを みてるんだ！\nしろい さぎは しおの さかいめが すきなんだって。' }),
  );

  // ---- トレーナー（道から すこし はなれて。sight が 道に かからない）
  o.push(
    { kind: 'trainer', x: 50, y: 13, trainer: 'mh_as_kogame', sprite: 'fisher', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 64, y: 20, trainer: 'mh_as_suzu', sprite: 'mh_flowergirl', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 31, y: 27, trainer: 'mh_as_hama', sprite: 'mh_apprentice_f', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 44, y: 30, trainer: 'mh_as_noboru', sprite: 'hiker', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 24, y: 64, trainer: 'mh_as_tsuta', sprite: 'bugkid', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 16, y: 43, trainer: 'mh_as_mio', sprite: 'swimmer_f', facing: 'left', sight: 2 },
    // あしかり 3 人（うきあしの 足場。みちしおの とき だけ 話せる。依頼 Q17）
    { kind: 'trainer', x: 47, y: 53, trainer: 'mh_as_ashikari_1', sprite: 'mh_reedcutter', facing: 'up', sight: 0 },
    { kind: 'trainer', x: 53, y: 53, trainer: 'mh_as_ashikari_2', sprite: 'mh_reedcutter', facing: 'up', sight: 0 },
    { kind: 'trainer', x: 57, y: 53, trainer: 'mh_as_ashikari_3', sprite: 'mh_reedcutter', facing: 'up', sight: 0 },
  );

  // ---- 道具（見える 5・かくし 6＋4）
  o.push(
    item(M, 3, 66, 15, 'drop_s', { count: 2 }),
    item(M, 4, 27, 14, 'cure_psn', { count: 2 }),
    item(M, 5, 22, 64, 'capsule', { count: 3 }),
    item(M, 6, 33, 22, 'drop_m'),
    item(M, 7, 60, 50, 'good_capsule'),
    // かくし: ひきしおだけ 2（砂州の 上）・みちしおだけ 1（うきあしの 行きどまり）
    item(M, 8, 28, 50, 'cure_all', { hidden: true }),
    item(M, 9, 50, 45, 'drop_m', { hidden: true }),
    item(M, 10, 20, 34, 'water_stone', { hidden: true }),
    // かくし: ふつう 3
    item(M, 11, 30, 14, 'repel_s', { hidden: true }),
    item(M, 12, 70, 16, 'good_capsule', { hidden: true }),
    item(M, 13, 33, 66, 'drop_m', { hidden: true }),
    // のりくら: 島の やわらかい すなの 先・うきぐ: 池の 小島
    item(M, 14, 6, 52, 'stay_stone'),
    item(M, 15, 68, 31, 'pp_spring'),
    // にがよもぎ（依頼 Q15。ひきしおの ひがただけ）
    item(M, 16, 25, 22, 'bitter_grass', { hidden: true }),
    item(M, 17, 55, 33, 'bitter_grass', { hidden: true }),
    item(M, 18, 10, 53, 'bitter_grass', { hidden: true }),
  );
  return o;
}

const OBJECTS = objects();

/** 人・置き物の 足もとの 木や 池は 草に する */
function clearUnder(rows: string[], objs: MapObj[]): string[] {
  const g = rows.map((r) => [...r]);
  for (const o of objs) {
    if (o.kind === 'building' || o.kind === 'trigger' || (o.kind === 'item' && o.hidden)) continue;
    if (o.kind === 'decor' && o.sprite.startsWith('reed')) continue;
    if ('To~'.includes(g[o.y]?.[o.x] ?? '') && TER.layer[o.y]?.[o.x] === ' ') g[o.y][o.x] = '.';
  }
  return g.map((r) => r.join(''));
}

/** 潮の 四角: 水門を あけると 東の みおすじが ひあがる */
const BASINS: TideBasin[] = [
  { ...SHORTCUT, flag: AF.suimon, flagLevel: 'dry' },
];

export const ASHINAMI: MapDef = {
  id: 'ashinami', name: 'アシナミしつげん', theme: 'field', bgm: 'mh_marsh',
  area: 'marsh', battleBg: 'field',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['evening', 'night'] }, { id: 'wind_plains', volume: 0.5 }],
  rows: clearUnder(TER.rows, OBJECTS),
  objects: OBJECTS,
  tides: { layer: TER.layer, basins: BASINS },
  warps: [
    { x: AS_WEST.x, y: AS_WEST.y, to: 'takayuka', tx: 38, ty: 20, entry: 'from_ashinami' },
    { x: AS_EAST.x, y: AS_EAST.y, to: 'sokusen2', tx: 1, ty: 8, entry: 'from_ashinami' },
    { x: AS_SOUTH.x, y: AS_SOUTH.y, to: 'sokusen3', tx: 24, ty: 1, entry: 'from_ashinami' },
  ],
  entries: {
    from_takayuka: { x: 1, y: 10, facing: 'right' },
    from_sokusen2: { x: 78, y: 40, facing: 'left' },
    from_sokusen3: { x: 40, y: 70, facing: 'up' },
  },
  townMap: { x: 0.18, y: 0.6 },
  fogs: [
    { ...FOG_RECT, start: FOG_START, route: FOG_ROUTE, slack: 1, clear: FOG_CLEAR, back: { ...FOG_BACK, facing: 'left' }, needle: 'harikobako',
      hideIf: AF.child,
      lost: ['…… きが つくと きりの\nいりぐちに もどっていた。'],
      first: { flag: AF.fogLost, text: ['はりの さす ほうへ\nすすんで みよう。'] } },
  ],
  rate: 1 / 12,
  encounters: {
    grass: [
      { species: 'numapyon', min: 10, max: 13, weight: 20, time: ['morning', 'day'] },
      { species: 'mizugomori', min: 10, max: 13, weight: 15, time: ['morning', 'day', 'evening'] },
      { species: 'zazenbo', min: 10, max: 13, weight: 12 },
      { species: 'mizusashi', min: 11, max: 13, weight: 6, time: ['day'] },
      { species: 'komai', min: 10, max: 13, weight: 20, time: ['evening', 'night'] },
      { species: 'yagori_mihate', min: 10, max: 13, weight: 15, time: ['evening', 'night'] },
      { species: sp('dokumi', 'komai'), min: 11, max: 13, weight: 10, time: ['evening', 'night'] },
      { species: 'birikura', min: 11, max: 13, weight: 6, time: ['night'] },
      { species: 'umimou', min: 10, max: 13, weight: 15, weather: ['rain', 'storm'] },
    ],
    cave: [
      { species: 'shiomachi', min: 10, max: 13, weight: 30 },
      { species: 'sansho_mihate', min: 10, max: 13, weight: 25 },
      { species: 'yagori_mihate', min: 10, max: 13, weight: 20, time: ['evening', 'night'] },
      { species: 'numapyon', min: 10, max: 13, weight: 25 },
    ],
    water: [
      { species: 'numapyon', min: 11, max: 14, weight: 30 },
      { species: 'umimou', min: 11, max: 14, weight: 25 },
      { species: 'tobiko', min: 11, max: 14, weight: 25 },
      { species: 'sansho_mihate', min: 12, max: 14, weight: 20 },
    ],
  },
  zones: [
    // まんなか（Lv 12〜16）。昼は 水辺、夕〜夜は どく、雨は みず
    { x: 4, y: 12, w: 72, h: 44, encounters: {
      grass: [
        { species: 'numapyon', min: 12, max: 15, weight: 20, time: ['morning', 'day'] },
        { species: 'mizugomori', min: 12, max: 15, weight: 14, time: ['morning', 'day', 'evening'] },
        { species: 'zazenbo', min: 12, max: 15, weight: 12 },
        { species: 'mizusashi', min: 13, max: 16, weight: 6, time: ['day'] },
        { species: 'shiomachi', min: 13, max: 16, weight: 8, time: ['morning', 'day'] },
        { species: 'komai', min: 12, max: 15, weight: 20, time: ['evening', 'night'] },
        { species: 'yagori_mihate', min: 12, max: 15, weight: 15, time: ['evening', 'night'] },
        { species: sp('dokumi', 'komai'), min: 13, max: 16, weight: 10, time: ['evening', 'night'] },
        { species: 'sansho_mihate', min: 12, max: 15, weight: 10, time: ['night'] },
        { species: 'yuukage', min: 15, max: 16, weight: 3, time: ['night'] },
        { species: 'umimou', min: 12, max: 15, weight: 15, weather: ['rain', 'storm'] },
        { species: sp('samidare', 'numapyon'), min: 14, max: 16, weight: 3, weather: ['rain', 'storm'] },
      ],
      cave: [
        { species: 'shiomachi', min: 12, max: 16, weight: 30 },
        { species: 'sansho_mihate', min: 12, max: 15, weight: 25 },
        { species: 'yagori_mihate', min: 12, max: 15, weight: 20, time: ['evening', 'night'] },
        { species: 'numapyon', min: 12, max: 15, weight: 25 },
      ],
      water: [
        { species: 'numapyon', min: 13, max: 16, weight: 30 },
        { species: 'umimou', min: 13, max: 16, weight: 20 },
        { species: 'tobiko', min: 13, max: 16, weight: 20 },
        { species: 'sansho_mihate', min: 13, max: 16, weight: 20 },
        { species: 'sumougaeru', min: 16, max: 16, weight: 3 },
        { species: sp('samidare', 'numapyon'), min: 14, max: 16, weight: 7, weather: ['rain', 'storm'] },
      ],
    } },
    // 南西の 奥（ぬしの 池のそば。Lv 14〜19）
    { x: 3, y: 59, w: 36, h: 11, encounters: {
      grass: [
        { species: 'komai', min: 14, max: 17, weight: 20 },
        { species: 'yagori_mihate', min: 14, max: 17, weight: 20 },
        { species: 'zazenbo', min: 14, max: 17, weight: 15 },
        { species: sp('dokumi', 'komai'), min: 15, max: 18, weight: 15, time: ['evening', 'night'] },
        { species: sp('dokumidori', 'bugakuhime'), min: 18, max: 19, weight: 3, time: ['night'] },
        { species: 'sansho_mihate', min: 15, max: 18, weight: 17 },
        { species: 'shiomachi', min: 15, max: 18, weight: 10 },
      ],
    } },
    // 霧の 中州（霧の 間だけ。霧の 中にしか いない 子 ＝ 仮に モクモク）
    { x: FOG_RECT.x, y: FOG_RECT.y, w: FOG_RECT.w, h: FOG_RECT.h, rate: 1 / 8, hideIf: AF.child, encounters: { grass: [
      { species: sp('hanegai', 'mokumoku'), min: 12, max: 14, weight: 60 },
      { species: 'numapyon', min: 11, max: 13, weight: 40 },
    ] } },
  ],
};
