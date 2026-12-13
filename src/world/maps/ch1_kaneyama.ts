/**
 * 第1章 その3: 3ばんどうろ・カネヤマこうどう（B1 で シグレ。クリア後は B2 に ツチノミヤ）・カネヤマちょう・いわの しれん（試練3 いわ テツジ）。
 */
import { FLAGS } from '../story';
import type { MapDef, Script } from '../types';
import { healHouse, HEAL_ENTRY, HOUSE_ENTRY, shopHouse, SHOP_ENTRY, smallHouse } from './common';
import { decor, F1, giftScript, item, NAMES } from './ch1_shared';

// ───────── 3ばんどうろ ─────────
const route3: MapDef = {
  id: 'route3', name: '3ばんどうろ', theme: 'mountain', bgm: 'route2',
  rows: [
    'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXXgggXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXXgggXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXXgggXXXXXXXXXXXXXXXXX',
    'PP....,.o.......ggg......*......PPPP',
    'PP..o............=..............PPPP',
    'PP......"""".....=.......o......PPPP',
    'PP....."""""""...=..............PPPP',
    'PP....""""""""...=....,.........PPPP',
    'PP...............=========......PPPP',
    'PP..*...................==......PPPP',
    'PP......................==....*.PPPP',
    'PPvvvvvvvvXXXXXXXXXXXXXX==XXXXXXPPPP',
    'PP......,...............==......PPPP',
    'PP..""""""".............==......PPPP',
    'PP.""""""""".....o......==......PPPP',
    'PP..""""""".............==......PPPP',
    'PP..======================......PPPP',
    'PP..======================......PPPP',
    'PP..==....o.....""""""""".....,.PPPP',
    'PP..==.........""""""""""....o..PPPP',
    'PPXX==vvvvvvvvvvvvXXXXXXXXXXXXXXPPPP',
    'PP..==.....................ooo..PPPP',
    'PP..==""""""".......,......o....PPPP',
    'PP..==""""""""..................PPPP',
    'PP..=========================...PPPP',
    'PP..=========================...PPPP',
    'PP..........""""""""........==..PPPP',
    'PP...*......""""""""".......==..PPPP',
    'PP.........o..........,.....==..PPPP',
    'PPvvvvvvvvvvvvvvvvvvvvvvvvvv==vvPPPP',
    'PP..........."""""""""".....==..PPPP',
    'PP..."""""".."""""""""".....==..PPPP',
    'PP...""""""""..........,....==..PPPP',
    'PP...."""""".....o..........==..PPPP',
    'PP..........*...==============..PPPP',
    'PP.....o........==...........*..PPPP',
    'PP...........,..==..............PPPP',
    'PP...*..........==..........o...PPPP',
    'PPPPPPPPPPPPPPPP==PPPPPPPPPPPPPPPPPP',
  ],
  objects: [
    { kind: 'building', x: 16, y: 1, sprite: 'cave_mouth', to: 'kaneyama_mine', tx: 8, ty: 22 },
    { kind: 'building', x: 27, y: 13, sprite: 'cabin', to: 'route3_hut', ...HOUSE_ENTRY },
    { kind: 'sign', x: 18, y: 37, text: '3ばんどうろ\nきた カネヤマこうどう' },
    { kind: 'sign', x: 19, y: 5, text: 'カネヤマこうどう\nぬけると カネヤマちょう' },
    { kind: 'decor', x: 15, y: 4, sprite: 'pickaxe_rack', solid: true },
    { kind: 'decor', x: 19, y: 4, sprite: 'cart', solid: true, text: 'いしを はこぶ トロッコ。\nからっぽだ。' },
    { kind: 'trainer', x: 20, y: 37, trainer: 'route3_1', sprite: 'hiker', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 27, y: 28, trainer: 'route3_2', sprite: 'ace_f', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 14, y: 27, trainer: 'route3_3', sprite: 'hiker', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 12, y: 16, trainer: 'route3_4', sprite: 'worker', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 20, y: 7, trainer: 'route3_5', sprite: 'hiker', facing: 'left', sight: 3 },
    // ダブル（2 人組。どちらに 見つかっても しょうぶ）
    { kind: 'trainer', x: 19, y: 14, trainer: 'route3_pair', sprite: 'hiker', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 20, y: 14, trainer: 'route3_pair', id: 'trainer_route3_pair_2', sprite: 'boy', facing: 'down', sight: 3,
      after: 'にいちゃんと いっしょなら\nまけないと おもったのに！' },
    { kind: 'npc', x: 28, y: 18, sprite: 'hiker', facing: 'up', move: 'look',
      text: 'やまごやで やすんで いきな。\nおばちゃんが げんきに して くれるよ。' },
    { kind: 'npc', x: 8, y: 8, sprite: 'lass', facing: 'down', move: 'wander',
      text: 'こうどうに くろい ふくの ひとたちが\nはいって いったの。 なんだか こわい……。' },
    item('route3', 1, 31, 22, 'x_atk'),
    item('route3', 2, 3, 13, 'tm03', { hidden: true }),
    item('route3', 3, 31, 14, 'good_capsule'),
    item('route3', 4, 31, 5, 'cure_par'),
    item('route3', 5, 30, 38, 'repel_m', { hidden: true }),
    item('route3', 6, 30, 31, 'drop_m'),
    item('route3', 7, 3, 37, 'sunadokei_rock'),
  ],
  edges: { s: { to: 'komorebi', offset: 4 } },
  encounters: {
    grass: [
      { species: 'chibihebi', min: 19, max: 22, weight: 20 },
      { species: 'urinbo', min: 19, max: 22, weight: 16 },
      { species: 'jariko', min: 19, max: 21, weight: 16 },
      { species: 'urokoro', min: 20, max: 23, weight: 14 },
      { species: 'tsumujidori', min: 20, max: 23, weight: 14 },
      { species: 'onikko', min: 20, max: 23, weight: 12 },
      { species: 'kazebukuro', min: 21, max: 23, weight: 8 },
    ],
  },
};

// ───────── カネヤマこうどう ─────────
const G = NAMES.grunt;
const SG = NAMES.shigure;

const mineBoss: Script = async (s) => {
  s.face('mine_boss', 'left');
  await s.exclaim('mine_boss');
  await s.say('あっ！ おまえ、 もりで じゃまを した\nこどもだな！', G);
  await s.say('ここの ふるい いしは ヨイヤミだんが\nほりだすんだ！ かえれ かえれ！', G);
  if (!(await s.battle('mine_grunt_3'))) return;
  await s.say('ひいっ……！ シ、 シグレさまー！', G);
  await s.move('mine_boss', 'rrrr', { speed: 2 });
  s.hide('mine_boss');
  s.bgm('villain');
  s.show('shigure', 33, 17);
  await s.move('shigure', 'lllll');
  s.face('player', 'right');
  await s.say('……さわがしいと おもえば こどもが ひとり。\nわたしは ヨイヤミだん かんぶ、 シグレ。', SG);
  await s.say('この やまの ふかくには だいちの おうが\nねむっている。 いしは その ふういん。', SG);
  await s.say('かけらの ひとつ くらい くれてやろう。\nほんとうの かぎは ほかに ある。', SG);
  await s.say('ヨイヤミの よるが あけるとき……\nこの ソラツギの そらは かわる。', SG);
  await s.say('つぎに じゃまを したら ようしゃ しない。\n……ひくぞ。', SG);
  await s.move('shigure', 'rrrrr');
  s.hide('shigure');
  await s.fadeOut(12);
  s.hide('trainer_mine_grunt_1');
  s.hide('trainer_mine_grunt_2');
  s.set(F1.mineClear);
  await s.fadeIn(12);
  s.restoreBgm();
  await s.say('シグレの たっていた あたりに\nひかる いしの かけらが おちている……');
  await s.give('rune_shard');
  s.set(F1.runeShard);
};

const SEAL = 'ふしぎな もようが きざまれた いしの とびら。\nびくとも しない……';

const mine1f: MapDef = {
  id: 'kaneyama_mine', name: 'カネヤマこうどう', theme: 'cave', bgm: 'cave', battleBg: 'cave',
  rows: [
    'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'XXccccccXXXccccXXXXXXXXXcccccccccXXX',
    'XXcc^cccXXXccccXXXXXXXXXcccc^ccccXXX',
    'XXcccccccccccccXXXXXXXXXcccccccccXXX',
    'XXcccccccccccccXXXXXXXXXcccccccccXXX',
    'XXccccccXXXccccXXXXXXXXXcccccccccXXX',
    'XXccccccccccccXXXXXXXXXXXXXcccXXXXXX',
    'XXccccccccccocXXXXXXXXXXXXXcccXXXXXX',
    'XXcoccccccccccXXXXXXXXXXXXXcccXXXXXX',
    'XXccccccccccccXXXXXXcccccccccccccccX',
    'XXccccccccccccXXXXXXccoccccccccccccX',
    'XXXXXXXcccXXXXXXXXXXcccccccccccccccc',
    'XXgggXXcccXXXXXXXXXXcccccccccccccccX',
    'XXgggggcccXXXXXXXXXXcccccccccccocccX',
    'XXgggXXcccXXXXXXXXXXcccccccccccccccX',
    'XXgggXXcccXXXXXXXXXXXcccccXXXXXXXXXX',
    'XXXXXcccccccXXXXXXXXXcccccgXXXXXXXXX',
    'XXXXXcccccccXXXXXXXXXcccccggggggXXXX',
    'XXXXXcccccocXXXXXXXXXcccocggggggXXXX',
    'XXXXXcocccccXXXXXXXXXcccccggggggXXXX',
    'XXXXXcccccccXXXXXXXXXcccccggggggXXXX',
    'XXXXXcccccccXXXXXXXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXcXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  ],
  objects: [
    { kind: 'sign', x: 10, y: 21, text: 'カネヤマこうどう\nひがしの でぐちへは ちかを ぬける' },
    { kind: 'npc', x: 5, y: 9, sprite: 'worker', facing: 'right', move: 'look',
      text: 'ちかで くろい ふくの れんちゅうが\nかってに いしを ほってるんだ！' },
    { kind: 'trainer', x: 12, y: 10, trainer: 'mine_1', sprite: 'hiker', facing: 'left', sight: 4 },
    { kind: 'trainer', x: 30, y: 11, trainer: 'mine_4', sprite: 'worker', facing: 'down', sight: 3 },
    { kind: 'npc', x: 25, y: 12, sprite: 'hiker', facing: 'down', move: 'look',
      text: 'ひがしへ ぬければ カネヤマちょうだ。\nあと すこし がんばれよ！' },
    ...decor('cart', [[6, 17], [27, 14]]),
    ...decor('crate', [[11, 17], [21, 10]]),
    ...decor('pickaxe_rack', [[13, 2]]),
    item('kaneyama_mine', 1, 13, 3, 'drop_m'),
    item('kaneyama_mine', 2, 2, 13, 'return_thread'),
    item('kaneyama_mine', 3, 4, 16, 'cure_brn', { hidden: true }),
    item('kaneyama_mine', 4, 23, 21, 'drop_m'),
    item('kaneyama_mine', 5, 31, 21, 'pp_drop', { hidden: true }),
    item('kaneyama_mine', 6, 33, 10, 'repel_m'),
  ],
  warps: [
    { x: 8, y: 23, to: 'route3', tx: 17, ty: 4, facing: 'down' },
    { x: 4, y: 3, to: 'kaneyama_mine_b1', tx: 3, ty: 3, facing: 'down' },
    { x: 28, y: 3, to: 'kaneyama_mine_b1', tx: 36, ty: 3, facing: 'down' },
    { x: 35, y: 12, to: 'kaneyama', tx: 3, ty: 15, facing: 'down' },
  ],
  encounters: {
    cave: [
      { species: 'kawahori', min: 22, max: 25, weight: 24 },
      { species: 'moguta', min: 22, max: 25, weight: 20 },
      { species: 'jariko', min: 21, max: 21, weight: 18 },
      { species: 'urokoro', min: 23, max: 26, weight: 18 },
      { species: 'chibihebi', min: 22, max: 25, weight: 10 },
      { species: 'torokkon', min: 24, max: 26, weight: 10 },
    ],
  },
};

const mineB1: MapDef = {
  id: 'kaneyama_mine_b1', name: 'カネヤマこうどう B1', theme: 'cave', bgm: 'cave', battleBg: 'cave',
  rows: [
    'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'XXc^cccccccccXXXccccccccccXXXXXXXXcc^cXX',
    'XXcccccccccccXXXccccccccccXXXXXXXXccccXX',
    'XXcccccccccccccccccccccoccXXXXXXXXccccXX',
    'XXccccccccccccccccccccccccXXXXXXXXccccXX',
    'XXcccccccccccXXXccccccccccXXXXXXXXccccXX',
    'XXcccccccccccXXXccccccccccXXXXXXXXccccXX',
    'XXcccccccccccXXXccccccccccXXXXXXXXccccXX',
    'XXXXXcccXXXXXXXXXXXXccXXXXXXXXXXXXccccXX',
    'XXXXXcccXXXXXXXXXXXXccXXXXXXXcccccccccXX',
    'XXXXXcccXXXXXXXXXXXXccXXXXXXXcccccccccXX',
    'XXXXXcccXXXXXXccccccccccccccXccccoccccXX',
    'XXXXXcccXXXXXXccccccccccccccXcccccccccXX',
    'XXccccccccccXXccRRccccccRcccXcccccccccXX',
    'XXccccccccccXXccccccccccccccXcccccccccXX',
    'XXcccccccoccXXccccggggggccccXcccccccccXX',
    'XXccccccccccccccccggggggccccccccccccccXX',
    'XXccccccccccccccccggggggccccXcccccccccXX',
    'XXccccccccccccccccggggggccccXcccccccccXX',
    'XXccocccccccXXcccccccccccRccXcccccccocXX',
    'XXccccccccccXXcRccccccccccccXcccccccccXX',
    'XXccccccccccXXccccccccccccccXccoccccccXX',
    'XXXXXXXXXXXXXXXXXXXXccXXXXXXXcccccccccXX',
    'XXXXXXXXXXXXXXXXXXXXccXXXXXXXcccccccccXX',
    'XXXXXXXXXXXXXXXXXXXXccXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXXXXXX^cXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  ],
  objects: [
    // ほりかけの いせき（ヨイヤミ団）
    { kind: 'trainer', x: 18, y: 14, trainer: 'mine_grunt_1', sprite: 'grunt_m', facing: 'down', sight: 3, hideIf: F1.mineClear },
    { kind: 'trainer', x: 25, y: 18, trainer: 'mine_grunt_2', sprite: 'grunt_f', facing: 'left', sight: 3, hideIf: F1.mineClear },
    { kind: 'npc', id: 'mine_boss', x: 28, y: 17, sprite: 'grunt_m', facing: 'left', move: 'still', hideIf: F1.mineClear, script: mineBoss },
    // シグレ（イベントで s.show するまで 出てこない: showIf と hideIf が 同じ フラグ）
    { kind: 'npc', id: 'shigure', x: 33, y: 17, sprite: 'shigure', facing: 'left', move: 'still', showIf: F1.mineClear, hideIf: F1.mineClear },
    ...decor('pickaxe_rack', [[15, 12], [26, 12]]),
    ...decor('cart', [[22, 21], [14, 19]]),
    { kind: 'decor', x: 21, y: 13, sprite: 'ruin_block', solid: true, text: 'ほりだされた ふるい いしの ブロック。\nルーンの もじが きざまれている。' },
    // とじられた とびら（クリア後に ひらく）
    { kind: 'decor', x: 20, y: 24, sprite: 'ruin_wall', solid: true, hideIf: FLAGS.gameClear, text: SEAL },
    { kind: 'decor', x: 21, y: 24, sprite: 'ruin_wall', solid: true, hideIf: FLAGS.gameClear, text: SEAL },
    // ほかの トレーナー
    { kind: 'trainer', x: 8, y: 18, trainer: 'mine_2', sprite: 'worker', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 3, y: 15, trainer: 'mine_3', sprite: 'hiker', facing: 'right', sight: 4 },
    { kind: 'npc', x: 33, y: 22, sprite: 'worker', facing: 'up', move: 'look', showIf: F1.mineClear,
      text: 'あの れんちゅう、 いなく なったのか！\nたすかったよ。 これで しごとが できる。' },
    { kind: 'symbol', x: 22, y: 2, species: 'tsuruhashigi', level: 29, flag: 'sym_tsuruhashigi', text: 'くちばしで かべを つついている\nおおきな とりが いる……！' },
    item('kaneyama_mine_b1', 1, 24, 3, 'old_amber'),
    item('kaneyama_mine_b1', 2, 17, 8, 'moon_stone'),
    item('kaneyama_mine_b1', 3, 2, 22, 'tm30'),
    item('kaneyama_mine_b1', 4, 3, 8, 'revive', { hidden: true }),
    item('kaneyama_mine_b1', 5, 37, 24, 'drop_m'),
    item('kaneyama_mine_b1', 6, 29, 10, 'dusk_capsule', { count: 2 }),
    item('kaneyama_mine_b1', 7, 11, 21, 'cure_all', { hidden: true }),
    item('kaneyama_mine_b1', 8, 37, 15, 'endure_sash'),
  ],
  warps: [
    { x: 3, y: 2, to: 'kaneyama_mine', tx: 4, ty: 4, facing: 'down' },
    { x: 36, y: 2, to: 'kaneyama_mine', tx: 28, ty: 4, facing: 'down' },
    { x: 20, y: 26, to: 'kaneyama_mine_b2', tx: 10, ty: 13, facing: 'up' },
  ],
  encounters: {
    cave: [
      { species: 'kawahori', min: 23, max: 26, weight: 22 },
      { species: 'jariko', min: 21, max: 21, weight: 18 },
      { species: 'moguta', min: 23, max: 25, weight: 16 },
      { species: 'urokoro', min: 23, max: 26, weight: 16 },
      { species: 'torokkon', min: 24, max: 26, weight: 14 },
      { species: 'chibihebi', min: 23, max: 25, weight: 10 },
      { species: 'tsuruhashigi', min: 25, max: 26, weight: 4 },
    ],
  },
};

const mineB2: MapDef = {
  id: 'kaneyama_mine_b2', name: 'だいちの ねどこ', theme: 'cave', bgm: 'ruins', battleBg: 'ruins', dark: true,
  rows: [
    'XXXXXXXXXXXXXXXXXXXXXX',
    'XXXXRRRRRRRRRRRRRRXXXX',
    'XXXXRRccccccccccRRXXXX',
    'XXXXRccccccccccccRXXXX',
    'XXXXRccccccccccccRXXXX',
    'XXXXRRccccccccccRRXXXX',
    'XXXXRRRRRccccRRRRRXXXX',
    'XXXXXXXXXccccXXXXXXXXX',
    'XXXXXXXXXccccXXXXXXXXX',
    'XXXXXXXXXccccXXXXXXXXX',
    'XXXXXXXXccccccXXXXXXXX',
    'XXXXXXXXccccccXXXXXXXX',
    'XXXXXXXXccccccXXXXXXXX',
    'XXXXXXXXccccccXXXXXXXX',
    'XXXXXXXXcc^cccXXXXXXXX',
    'XXXXXXXXXXXXXXXXXXXXXX',
  ],
  objects: [
    { kind: 'symbol', x: 10, y: 3, species: 'tsuchinomiya', level: 85, legend: true, flag: 'sym_tsuchinomiya', showIf: FLAGS.gameClear,
      text: 'だいちが ふるえている……！\nねむれる だいちの おうが めを さました！' },
    ...decor('rune_stone', [[7, 3], [14, 3]], { text: 'ルーンの いしが ほのかに ひかっている。' }),
    { kind: 'sign', x: 11, y: 7, style: 'none', text: 'かべに ふるい もじ……\n「だいちの おう ここに ねむる」' },
  ],
  warps: [{ x: 10, y: 14, to: 'kaneyama_mine_b1', tx: 21, ty: 25, facing: 'up' }],
};

// ───────── カネヤマちょう ─────────
const kaneyama: MapDef = {
  id: 'kaneyama', name: 'カネヤマちょう', theme: 'mountain', bgm: 'town', fly: { x: 10, y: 24 }, townMap: { x: 0.50, y: 0.28 },
  rows: [
    'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
    'PPPP....................XXX.........PPPP',
    'PPP.....................XXX..........PPP',
    'PP.........o............XXX...........PP',
    'PP....................................PP',
    'PP..P.o.............................P.PP',
    'PP...P.............................P..PP',
    'PP.............................=......PP',
    'PP.................=============......PP',
    'PP.................=============......PP',
    'PPggggg............==.................PP',
    'PPggggg.....o......==..o...........o..PP',
    'PPggggg............==...............XXPP',
    'PPggggg............==...............XXPP',
    'PP======================================',
    'PP======================================',
    'PP.................==...............XXPP',
    'PP.................==...............XXPP',
    'PPP.............P..==..P.............PPP',
    'PPP...........o....==...............o.PP',
    'PP.................==.................PP',
    'PP.o...............==.............o...PP',
    'PP.................==.................PP',
    'PP......========================......PP',
    'PP......========================......PP',
    'PP.................==................PPP',
    'PPP..........ggggg.==.gggggg..........PP',
    'PPP..........ggggg.==.gggggg..........PP',
    'PPP.......P..ggggg.==.gggggg.P........PP',
    'PPP..........ggggg.==.gggggg.........PPP',
    'PPPP................................PPPP',
    'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
  ],
  objects: [
    { kind: 'building', x: 2, y: 12, sprite: 'cave_mouth', to: 'kaneyama_mine', tx: 34, ty: 12 },
    { kind: 'building', x: 15, y: 3, sprite: 'trial', to: 'trial3', tx: 11, ty: 20 },
    { kind: 'building', x: 28, y: 3, sprite: 'lab', to: 'kaneyama_lab', ...HOUSE_ENTRY },
    { kind: 'building', x: 7, y: 19, sprite: 'heal', to: 'kaneyama_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 25, y: 20, sprite: 'shop', to: 'kaneyama_shop', ...SHOP_ENTRY },
    { kind: 'building', x: 3, y: 26, sprite: 'house_red', to: 'kaneyama_house1', ...HOUSE_ENTRY },
    { kind: 'building', x: 31, y: 26, sprite: 'house_blue', to: 'kaneyama_house2', ...HOUSE_ENTRY },
    { kind: 'sign', x: 21, y: 17, text: 'カネヤマちょう\nいしと てつの こうざんの まち' },
    { kind: 'sign', x: 14, y: 9, text: 'カネヤマちょうの しれん\nしれんの ぬし テツジ 「いわを くだけ」' },
    { kind: 'sign', x: 35, y: 8, text: 'カネヤマ かせき けんきゅうじょ\nかせきの ふっかつ うけたまわります' },
    { kind: 'sign', x: 34, y: 17, text: 'ひがし 4ばんどうろ\nミナトし' },
    { kind: 'sign', x: 5, y: 17, text: 'にし カネヤマこうどう\n3ばんどうろ ・ コモレビむら' },
    // ひがしの みちの らくばん（試練3 の あとで テツジが くだく）
    ...decor('boulder', [[36, 15], [36, 16]], { hideIf: F1.trial3, text: 'おおきな いわが みちを ふさいでいる。' }),
    { kind: 'npc', x: 35, y: 14, sprite: 'worker', facing: 'down', move: 'still', hideIf: F1.trial3,
      text: 'ひがしの みちは らくばんで ふさがってる。\nテツジの おやかたなら くだけるんだが……。' },
    { kind: 'npc', x: 35, y: 18, sprite: 'worker', facing: 'left', move: 'look', showIf: F1.trial3,
      text: 'おやかたが いわを こなごなに したぜ！\nひがしの 4ばんどうろへ いけるぞ。' },
    { kind: 'npc', x: 16, y: 26, sprite: 'hiker', facing: 'down', move: 'wander',
      text: 'カネヤマの やまは いい いしが とれる。\nむかしの いせきの かけらも でるんだ。' },
    { kind: 'npc', x: 33, y: 10, sprite: 'boy', facing: 'left', move: 'wander',
      text: 'かせきの けんきゅうじょ だって！\nむかしの モンスター みてみたいな。' },
    { kind: 'npc', x: 12, y: 10, sprite: 'oldman', facing: 'right', move: 'still',
      text: 'テツジは いわの ように かたい おとこじゃ。\nくさや みずの わざが よう きくぞ。' },
    { kind: 'npc', x: 23, y: 22, sprite: 'woman', facing: 'down', move: 'look',
      text: 'こうどうから でてきたの？ えらいわね。\nいこいのいえで ゆっくり やすんでね。' },
    { kind: 'decor', x: 21, y: 28, sprite: 'statue', solid: true, text: 'こうざんを ひらいた こうふの ぞう。\nつるはしを たかく かかげている。' },
    ...decor('cart', [[15, 28], [24, 28]]),
    ...decor('pickaxe_rack', [[13, 27], [27, 27]]),
    ...decor('crate', [[30, 21], [30, 22], [14, 30]]),
    ...decor('barrel', [[8, 27], [26, 30]]),
    ...decor('lamp', [[8, 14], [16, 14], [24, 14], [32, 14], [18, 26], [22, 26]]),
    item('kaneyama', 1, 37, 4, 'drop_m', { hidden: true }),
    item('kaneyama', 2, 3, 23, 'cure_brn'),
  ],
  warps: [
    { x: 39, y: 15, to: 'route4', entry: 'from_kaneyama', tx: 0, ty: 0 },
    { x: 39, y: 16, to: 'route4', entry: 'from_kaneyama', tx: 0, ty: 0 },
  ],
  entries: { from_route4: { x: 38, y: 15, facing: 'left' } },
};

// ───────── 試練3: いわの しれん（つるはしで ひびの はいった いわを くだく）─────────
const pickaxeTalk: Script = async (s) => {
  const N = 'いしきり';
  if (s.flag(F1.pickaxe)) {
    await s.say('ひびの はいった いわの まえで\nつるはしを ふるうんだ！', N);
    return;
  }
  await s.say('いわの しれんへ ようこそ！\nこの さきは いわで ふさがって いる。', N);
  await s.say('この つるはしを かしてやろう。\nひびの はいった いわなら くだけるぞ！', N);
  await s.jingle('item');
  await s.say('{player}は つるはしを かりた！');
  s.set(F1.pickaxe);
};

function crackedRock(n: number, x: number, y: number) {
  const flag = `trial3_rock_${n}`;
  const script: Script = async (s) => {
    if (!s.flag(F1.pickaxe)) {
      await s.say('ひびの はいった おおきな いわ。\nどうぐが あれば くだけそうだ。');
      return;
    }
    if (!(await s.yesno('ひびの はいった いわだ。\nつるはしで くだきますか？'))) return;
    s.sfx('thud');
    await s.shake(12);
    s.set(flag);
    await s.say('いわが こなごなに くだけた！');
  };
  return { kind: 'decor' as const, x, y, sprite: 'boulder', solid: true, hideIf: flag, script };
}

const tetsujiScript: Script = async (s) => {
  const N = 'テツジ';
  if (s.flag(F1.trial3)) {
    await s.say('ひがしの みちの いわは くだいて おいた。\nミナトしへ いって こい！', N);
    await s.say('うみの まちにも しれんが ある。\nおまえさんの いしの かたさ、 ためして こい。', N);
    return;
  }
  await s.say('おう！ いわを くだいて ここまで\nきたか！ いい うでっぷしだ。', N);
  await s.say('おれは しれんの ぬし テツジ。\nおれの いわも くだけるか、 ためして みろ！', N);
  if (!(await s.battle('leader_tetsuji'))) return;
  await s.say('がっはっは！ まいった まいった！\nおまえさんの ほうが かたかったな！', N);
  await s.badge('b3');
  await s.say('こいつも もってけ。 とがった いわを\nたたきつける わざの まきものだ。', N);
  await s.give('tm29');
  s.set(F1.trial3);
  await s.say('ひがしの みちの らくばんは おれが\nくだいて おいてやる。 ミナトしへ いけ！', N);
};

const trial3: MapDef = {
  id: 'trial3', name: 'いわの しれん', theme: 'cave', bgm: 'trial', indoor: true, battleBg: 'mountain',
  rows: [
    'XXXXXXXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXgggggggXXXXXXXXX',
    'XXXXXXXXgggggggXXXXXXXXX',
    'XXXXXXXXgggggggXXXXXXXXX',
    'XXXXXXXXXXXgXXXXXXXXXXXX',
    'XXXggggggggggggggggggXXX',
    'XXXggggggggggggggggggXXX',
    'XXXgggogggggggggggoggXXX',
    'XXXvvvvvvvvvvvvvvvvgXXXX',
    'XXXggggggggggggggggggXXX',
    'XXXggggggggggggggggggXXX',
    'XXXggoggggggggggggoggXXX',
    'XXXggggggggggggggggggXXX',
    'XXXggggggggggggggggggXXX',
    'XXXXgvvvvvvvvvvvvvvvXXXX',
    'XXXXggggggggggggggggXXXX',
    'XXXXggggggggggggggggXXXX',
    'XXXXggggggggggggggggXXXX',
    'XXXXggggggggggggggggXXXX',
    'XXXXggggggggggggggggXXXX',
    'XXXXgggggggmggggggggXXXX',
    'XXXXXXXXXXXXXXXXXXXXXXXX',
  ],
  objects: [
    { kind: 'npc', x: 9, y: 17, sprite: 'worker', facing: 'down', move: 'still', script: pickaxeTalk },
    ...decor('pickaxe_rack', [[10, 16]]),
    ...decor('cart', [[16, 18]]),
    crackedRock(1, 4, 14),
    crackedRock(2, 19, 8),
    crackedRock(3, 11, 4),
    { kind: 'trainer', x: 12, y: 9, trainer: 'trial3_1', sprite: 'worker', facing: 'down', sight: 4 },
    { kind: 'trainer', x: 15, y: 5, trainer: 'trial3_2', sprite: 'hiker', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 10, y: 5, trainer: 'trial3_3', sprite: 'ace_m', facing: 'right', sight: 1 },
    { kind: 'npc', id: 'tetsuji', x: 11, y: 1, sprite: 'tetsuji', facing: 'down', move: 'still', script: tetsujiScript },
    item('trial3', 1, 20, 13, 'drop_m'),
    item('trial3', 2, 3, 5, 'x_def'),
  ],
  warps: [{ x: 11, y: 20, to: 'kaneyama', tx: 19, ty: 9, facing: 'down' }],
};

// ───────── 建物の中 ─────────
const FOSSILS: [string, string, string][] = [
  ['old_amber', 'kohakubane', 'こはくのかせき'],
  ['old_shell', 'gaikouo', 'うずまきのかせき'],
  ['old_wing', 'sebira', 'ひれのかせき'],
  ['old_bone', 'nagakubi', 'くびながのかせき'],
];

const fossilScript: Script = async (s) => {
  const N = 'かせきはかせ';
  const have = FOSSILS.filter(([it]) => s.has(it));
  if (!have.length) {
    await s.say('わしは かせきから いにしえの モンスターを\nよみがえらせる けんきゅうを しておる。', N);
    await s.say('かせきを みつけたら もって きなさい。\nこうどうの おくにも ねむって おるはずじゃ。', N);
    return;
  }
  await s.say('おお！ その かばんの なかから\nいにしえの においが するぞ！', N);
  const i = have.length === 1 ? 0 : await s.choose('どの かせきを よみがえらせる？', have.map((f) => f[2]), true);
  if (i < 0) return;
  const [it, species, name] = have[i];
  if (!(await s.yesno(`${name}を よみがえらせて みるかね？`))) {
    await s.say('そうか。 きが かわったら また おいで。', N);
    return;
  }
  s.take(it, 1);
  await s.say('よし、 まかせなさい！\nふっかつ そうち、 スイッチ オン！', N);
  await s.fadeOut(16);
  s.sfx('shine');
  await s.wait(40);
  await s.fadeIn(16);
  await s.say('できたぞ！ いにしえの モンスターが\nいま ここに よみがえった！', N);
  await s.giveMon(species, 25);
  await s.say('だいじに そだてて おくれ。\nまた かせきを みつけたら もって くるんじゃよ。', N);
};

const interiors: MapDef[] = [
  smallHouse('route3_hut', 'やまごや', { to: 'route3', x: 29, y: 17 }, [
    { kind: 'npc', x: 5, y: 3, sprite: 'oldwoman', facing: 'down', move: 'still', script: async (s) => {
      const N = 'やまごやの おばちゃん';
      await s.say('やまみちは つかれた だろう？\nあったかい おちゃでも のんで いきな。', N);
      await s.heal();
      await s.say('ほら、 みんな げんきに なったよ。\nこうどうは くらいから きを つけてね。', N);
    } },
  ], 'b'),
  healHouse('kaneyama_heal', 'カネヤマちょう いこいのいえ', { to: 'kaneyama', x: 10, y: 24 }, [
    { kind: 'npc', x: 9, y: 6, sprite: 'hiker', facing: 'left', move: 'look',
      text: 'こうどうで まよったら かえりみちのいとが\nべんりだぞ。 いっしゅんで ここに もどれる。' },
  ]),
  shopHouse('kaneyama_shop', 'カネヤマちょう よろずや', { to: 'kaneyama', x: 27, y: 24 },
    ['capsule', 'good_capsule', 'dusk_capsule', 'drop_s', 'drop_m', 'cure_psn', 'cure_par', 'cure_brn', 'cure_slp', 'repel_s', 'repel_m', 'return_thread'],
    [{ badges: 3, items: ['cure_all', 'revive', 'drop_l'] }],
    [{ kind: 'npc', x: 2, y: 5, sprite: 'worker', facing: 'right', move: 'look',
      text: 'よるカプセルは こうどうの なかで\nよく きくんだ。 ためして みな！' }]),
  smallHouse('kaneyama_lab', 'カネヤマ かせき けんきゅうじょ', { to: 'kaneyama', x: 31, y: 8 }, [
    { kind: 'npc', x: 4, y: 3, sprite: 'scientist', facing: 'down', move: 'still', script: fossilScript },
    { kind: 'decor', x: 5, y: 2, sprite: 'machine', solid: true, text: 'かせきの ふっかつ そうち。\nランプが ちかちか ひかっている。' },
    { kind: 'decor', x: 6, y: 2, sprite: 'pc', solid: true, text: 'いにしえの モンスターの データが\nびっしり ならんでいる。' },
    { kind: 'npc', x: 7, y: 5, sprite: 'scientist', facing: 'left', move: 'wander',
      text: 'かせきは この ちほうの あちこちに\nねむって いるらしい。 しまや いせきにもね。' },
  ]),
  smallHouse('kaneyama_house1', 'カネヤマちょうの いえ', { to: 'kaneyama', x: 5, y: 30 }, [
    { kind: 'npc', x: 3, y: 4, sprite: 'woman', facing: 'right', move: 'still',
      text: 'うちの ひとは テツジさんの しれんの\nてつだいを してるの。 いわを はこぶ かかりよ。' },
    { kind: 'npc', x: 6, y: 5, sprite: 'girl', facing: 'left', move: 'wander',
      text: 'いわタイプには くさと みずと かくとう、\nそれに じめんと はがねも つよいんだよ！' },
  ], 'b'),
  smallHouse('kaneyama_house2', 'こうふの いえ', { to: 'kaneyama', x: 33, y: 30 }, [
    { kind: 'npc', x: 5, y: 3, sprite: 'hiker', facing: 'down', move: 'still',
      script: giftScript('gift_kaneyama_shell', [
        'こうどうを ほってたら へんな いしが\nでてきてな。 うずまきの もようの いしだ。',
        'わしが もってても しかたない。\nけんきゅうじょで みてもらうと いい。',
      ], 'old_shell', 1, 'その かせき、 なにが でてくるかのう。\nたのしみじゃ わい。', 'こうふ') },
  ]),
];

export const MAPS_KANEYAMA: MapDef[] = [route3, mine1f, mineB1, mineB2, kaneyama, trial3, ...interiors];
