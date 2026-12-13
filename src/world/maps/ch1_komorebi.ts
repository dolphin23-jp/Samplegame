/**
 * 第1章 その2: 2ばんどうろ・ささやきの もり（ヨイヤミ団 初登場）・コモレビむら・ほたるの しれん（試練2 むし ホタル）。
 */
import type { MapDef, Script } from '../types';
import { healHouse, HEAL_ENTRY, HOUSE_ENTRY, relearnScript, shopHouse, SHOP_ENTRY, smallHouse } from './common';
import { decor, F1, giftScript, item, NAMES, stamp } from './ch1_shared';

// ───────── 2ばんどうろ ─────────
const keeperGate: Script = async (s) => {
  await s.say('ここから さきは ささやきの もり。\nいま もりに あやしい れんちゅうが いてね。', NAMES.keeper);
  await s.say('カザミの しれんを こえた トレーナー しか\nとおせないんだ。 わるいね。', NAMES.keeper);
};

const route2: MapDef = {
  id: 'route2', name: '2ばんどうろ', theme: 'field', bgm: 'route2',
  rows: [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT==TTTTTTTTTT',
    'TTTTTTTTTTTTTT~~TTTTTTTTTTTTTTTT==TTTTTTTTTT',
    'TTTT.....TTTTT~~TTT.........TTTT==TTTTTTTTTT',
    'TT..*..""TT...~~T..""""".....TTT==T.....TTTT',
    'TT.""""""..T..~~T..""""".....,TT==T..*...TTT',
    'TT.""""""""...~~...""""""....TTT==T.......TT',
    'TT..""""""....~~.....""""......T==T...T...TT',
    'TTT..*....,...~~..T.........*...==...TT...TT',
    'TT..,.....====bb=====........TT.==........TT',
    'TT.T......T...~~....""".~~~~.TT.==T.""""..TT',
    'TT...""".....*~~...""""~~~~~....==T.""""".TT',
    'TT..""""".....~~..*""""~~~~~....==T..""".*TT',
    'TT..""""""T...~~...""""".~~~..*.==T.......TT',
    'TT..."""".....~~....""""".....TT==TTTTvvvvTT',
    'TTT...*...,...~~T...........TTTT==........TT',
    'TT.....TT.....~~TT..*.....TTTTTT==..*..,..TT',
    'TT..*..TT..T..~~TTT.......TTTTTT==........TT',
    'TT..........*.~~TTTT.....TTTTTTT==.T......TT',
    'TTTT...==...TT~~TTTTTTT...TTTTTT==........TT',
    'TTTTT..==..TTT~~TTTTTTT...TTTTTT==...*....TT',
    'TT....*==.....~~......*..,......==........TT',
    '==============bb==================........TT',
    '==============bb==================........TT',
    'TT......*.....~~.......*......T......*....TT',
    'TT.##########.~~..""""""".....TT..........TT',
    'TT.#,,,,,,,,#.~~.""""""""...TTTT.......T..TT',
    'TT.#,,,,,,,,#.~~..""""""""..TTTT......TT..TT',
    'TT.#,,,,,,,,#.~~...""""""""...*...........TT',
    'TT.####.#####.~~....,..""""""........*....TT',
    'TT.....*......~~..*......"""...T..TT.....TTT',
    'TT..T......*..~~..........*....TTTTTT...TTTT',
    'TTTTTTTTTTTTTT~~TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ],
  objects: [
    { kind: 'sign', x: 4, y: 20, text: '2ばんどうろ\nにし カザミし ・ きた ささやきの もり' },
    { kind: 'sign', x: 34, y: 7, text: 'この さき ささやきの もり\nもりの おくに ふるい ほこら あり' },
    { kind: 'npc', x: 32, y: 4, sprite: 'shrine', facing: 'down', move: 'still', hideIf: F1.trial1, script: keeperGate },
    { kind: 'decor', x: 33, y: 4, sprite: 'lantern', solid: true, hideIf: F1.trial1 },
    { kind: 'npc', x: 31, y: 7, sprite: 'shrine', facing: 'right', move: 'still', showIf: F1.trial1,
      text: 'ハヤテの あかし、 たしかに！\nもりの おくの ほこらを たのんだよ。' },
    { kind: 'trainer', x: 10, y: 23, trainer: 'route2_1', sprite: 'boy', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 26, y: 20, trainer: 'route2_2', sprite: 'lass', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 39, y: 6, trainer: 'route2_3', sprite: 'bugkid', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 29, y: 10, trainer: 'route2_4', sprite: 'fisher', facing: 'left', sight: 1 },
    { kind: 'npc', x: 8, y: 26, sprite: 'oldman', facing: 'down', move: 'wander',
      script: giftScript('gift_route2_berry', [
        'わしの はたけの じまんの きのみじゃ。\nひとつ もってけ、 ほれ。',
      ], 'bite_berry', 2, 'はたけの かかし？ わしは たてた\nおぼえは ないんじゃがのう……。', 'のうか の じいさん') },
    { kind: 'symbol', x: 5, y: 25, species: 'henoheno', level: 16, flag: 'sym_henoheno', text: 'かかしが じっと こちらを みている……\nいま うごいた ような？' },
    { kind: 'npc', x: 21, y: 4, sprite: 'girl', facing: 'down', move: 'wander',
      text: 'かぜの つよい ひは たこみたいな\nモンスターが くさむらから とびだすの！' },
    item('route2', 1, 40, 19, 'tm02'),
    item('route2', 2, 40, 4, 'repel_s', { hidden: true }),
    item('route2', 3, 2, 5, 'capsule'),
    item('route2', 4, 11, 25, 'drop_s', { hidden: true }),
    item('route2', 5, 24, 29, 'drop_s'),
    item('route2', 6, 36, 29, 'good_capsule'),
    ...decor('firewood', [[12, 23]]),
    ...decor('barrel', [[11, 23]]),
    ...decor('stump', [[20, 13], [9, 14]]),
  ],
  edges: { w: { to: 'kazami', offset: -2 }, n: { to: 'sasayaki_forest', offset: -12 } },
  encounters: {
    grass: [
      { species: 'chunpi', min: 10, max: 13, weight: 15 },
      { species: 'kororin', min: 10, max: 13, weight: 15 },
      { species: 'kamakko', min: 10, max: 13, weight: 15 },
      { species: 'karasuke', min: 11, max: 13, weight: 15 },
      { species: 'komaneki', min: 11, max: 14, weight: 14 },
      { species: 'birisuzume', min: 12, max: 14, weight: 10 },
      { species: 'yakkodako', min: 12, max: 14, weight: 10 },
      { species: 'henoheno', min: 12, max: 14, weight: 6 },
    ],
    water: [
      { species: 'numapyon', min: 16, max: 22, weight: 40 },
      { species: 'sansho', min: 16, max: 22, weight: 25 },
      { species: 'yagori', min: 16, max: 22, weight: 25 },
      { species: 'mizusashi', min: 18, max: 22, weight: 10 },
    ],
  },
};

// ───────── ささやきの もり ─────────
const G = NAMES.grunt;
const A = NAMES.assistant;

const ringTalk: Script = async (s) => {
  await s.say('{player}！ けがは ないかい？\nぼくは ツクモはかせの じょしゅ だよ。', A);
  await s.say('ほこらを まもって くれて ありがとう！\nはかせから きみへ とどけものが あるんだ。', A);
  await s.give('learn_ring');
  s.set(F1.learnRing);
  await s.say('がくしゅうのわ が あれば、 たたかって いない\nなかまも けいけんちを もらえるよ。', A);
  await s.say('ヨイヤミだん……。 いせきの いしを\nあつめて なにを する つもりだろう。', A);
};

const gruntBoss: Script = async (s) => {
  s.face('grunt_boss', 'down');
  await s.exclaim('grunt_boss');
  await s.say('なんだ おまえ！ ここは ヨイヤミだんが\nとりこみちゅう だ！', G);
  await s.say('ほこらの ルーンのかけらは われらが\nいただく！ じゃまするなら ようしゃ しないぞ！', G);
  if (!(await s.battle('forest_grunt_3'))) return;
  await s.say('くっ……！ この とびら、 ちっとも\nあかないし、 こどもには まけるし……！', G);
  await s.say('おぼえてろ！ ヨイヤミの よるは\nかならず くるんだからな！', G);
  await s.fadeOut(12);
  for (const id of ['grunt_boss', 'trainer_forest_grunt_1', 'trainer_forest_grunt_2', 'lookout_a', 'lookout_b']) s.hide(id);
  s.set(F1.forestClear);
  await s.fadeIn(12);
  await s.wait(20);
  s.show('assistant', 22, 12);
  await s.move('assistant', 'uu');
  s.face('player', 'down');
  await ringTalk(s);
  await s.move('assistant', 'dd');
  s.hide('assistant');
  s.show('keeper', 18, 8);
};

const keeperTalk: Script = async (s) => {
  await s.say('ほこらを まもって くれたんだね。\nありがとう、 わかい トレーナーさん。', 'もりばん');
  await s.say('ここには ルーンのかけらが ねむっている。\nむかし その はんぶんは やまへ はこばれた。', 'もりばん');
  await s.say('きたの やまの カネヤマ……。 あの れんちゅう、\nつぎは そっちを ねらうかも しれないね。', 'もりばん');
};

const forest: MapDef = {
  id: 'sasayaki_forest', name: 'ささやきの もり', theme: 'forest', bgm: 'forest', battleBg: 'forest',
  rows: [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT==TTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT==TTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT==TTTTTTTT',
    'TTTTTTTTTTTTTT.....,......TTTTTTTT==TTTTTTTT',
    'TTTTTTTTTTTT..*.........*...TTTTTT==TTTTTTTT',
    'TTTTTTTTTTT..................TTTTT==TTTTTTTT',
    'TTTTTTTTTTT.......................=..TTTTTTT',
    'TTTTTTTTTT.....*..................=...TTTTTT',
    'TTTTTTTTTT........................=...TTTTTT',
    'TTTTTTTTTT..*...........................TTTT',
    'TTTTTTTTTT............................,.TTTT',
    'TTTTTTTTTTT...........................TTTTTT',
    'TTTTTTTTTTTT................TT==TTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTT',
    'TTTTTTTTTT"""TTTT""""TTTTT...T=..TTTTTTTTTTT',
    'TTTTTTTTT.=======================..TTTTTTTTT',
    'TTTTTTTTT.=======================.TTTTTTTTTT',
    'TTTTTTTTTT=="TTTTTTTTTTTTTTTTTTTT.TTTTTTTTTT',
    'TTTTTTTTT"=="TTTTTTTTTTTTTTTTTTTT.......TTTT',
    'TTTTTTTTT"==.TTTTTTTTTTTTTTTTTTTT.""""""..TT',
    'TTTTTTTTT.==.TTTTTTTT"""""..TTTTT.""""""".TT',
    'TTTTTTTTT.==========..""".*.TTTTT..""""""TTT',
    'TTTTTTTTT"==..TTTTTT.."""""..TTTT.""""...TTT',
    'TTTTTTTTT"==.TTTTTTTT.....,"TTTTT...""".TTTT',
    'TTTTTTTTT.==.TTTTTTTTTT.....TTTTTT......TTTT',
    'TTTTTTTTT.==TTTTTTTTTTTTTTTTTTTTTTT..*..TTTT',
    'TTTTTTTTT.=================..TTTTTTTTTTTTTTT',
    'TTTTTTTTT.=================..TTTTTTTTTTTTTTT',
    'TTTTTTTTTT..""".."""..==""".TTTTTTTTTTTTTTTT',
    'TTTTTT""""....."""".""==""".TTTTTTTTTTTTTTTT',
    'TTTT."""""""..TT".""..==......TTTTTTTTTTTTTT',
    'TTTT.""""""""..TT."".*==...*..TTTTTTTTTTTTTT',
    'TTT..""""""""..T."""..==......TTTTTTTTTTTTTT',
    'TTT...""""""..........==.......TTTTTTTTTTTTT',
    'TTTT.."""""........................TTTTTTTTT',
    'TTTT..."""..........................TTTTTTTT',
    'TTTT.......*........==.......,.....TTTTTTTTT',
    'TTTTT......T.......*==.*.........TTTTTTTTTTT',
    'TTTTT.*...TT........==..........TTTTTTTTTTTT',
    'TTTTTT...TTT........==.........TTTTTTTTTTTTT',
    'TTTTTTTT..TT........==........TTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTTTTTT',
  ],
  objects: [
    { kind: 'building', x: 19, y: 3, sprite: 'shrine', locked: 'ふるい ほこら。 とびらは かたく\nとざされている。' },
    ...decor('lantern', [[21, 8], [23, 8]]),
    { kind: 'decor', x: 16, y: 4, sprite: 'rune_stone', solid: true, text: 'ふるい いしぶみ。 よめない もじが\nびっしり きざまれている。' },
    { kind: 'npc', id: 'grunt_boss', x: 22, y: 8, sprite: 'grunt_m', facing: 'up', move: 'still', hideIf: F1.forestClear, script: gruntBoss },
    { kind: 'trainer', x: 29, y: 11, trainer: 'forest_grunt_1', sprite: 'grunt_f', facing: 'right', sight: 3, hideIf: F1.forestClear },
    { kind: 'trainer', x: 22, y: 11, trainer: 'forest_grunt_2', sprite: 'grunt_m', facing: 'up', sight: 2, hideIf: F1.forestClear },
    { kind: 'npc', id: 'lookout_a', x: 34, y: 4, sprite: 'grunt_m', facing: 'down', move: 'still', hideIf: F1.forestClear,
      text: 'この さきは とおさないぜ！\nヨイヤミだんの おしごと ちゅう だ！' },
    { kind: 'npc', id: 'lookout_b', x: 35, y: 4, sprite: 'grunt_f', facing: 'down', move: 'still', hideIf: F1.forestClear,
      text: 'みはりも らくじゃ ないのよ。\nあっち いってて ちょうだい！' },
    { kind: 'npc', id: 'assistant', x: 22, y: 10, sprite: 'scientist', facing: 'up', move: 'still', showIf: F1.forestClear, hideIf: F1.learnRing, script: ringTalk },
    { kind: 'npc', id: 'keeper', x: 18, y: 8, sprite: 'shrine', facing: 'right', move: 'still', showIf: F1.forestClear, script: keeperTalk },
    { kind: 'trainer', x: 25, y: 31, trainer: 'forest_1', sprite: 'bugkid', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 15, y: 28, trainer: 'forest_2', sprite: 'mystic', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 19, y: 14, trainer: 'forest_3', sprite: 'lass', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 5, y: 33, trainer: 'forest_4', sprite: 'bugkid', facing: 'up', sight: 3 },
    { kind: 'trainer', x: 24, y: 22, trainer: 'forest_5', sprite: 'ace_m', facing: 'left', sight: 3 },
    { kind: 'symbol', x: 40, y: 19, species: 'runemask', level: 21, flag: 'sym_runemask', text: 'ふしぎな もようの おめんが\nこちらを じっと みつめている……' },
    { kind: 'sign', x: 19, y: 36, text: 'ささやきの もり\nきに みちを きいては いけません' },
    item('sasayaki_forest', 1, 5, 36, 'drop_s'),
    item('sasayaki_forest', 2, 21, 23, 'net_capsule'),
    item('sasayaki_forest', 3, 39, 24, 'tm17', { hidden: true }),
    item('sasayaki_forest', 4, 12, 5, 'drop_m'),
    item('sasayaki_forest', 5, 38, 10, 'repel_s', { hidden: true }),
    item('sasayaki_forest', 6, 29, 36, 'cure_slp'),
    item('sasayaki_forest', 7, 12, 29, 'capsule', { count: 2 }),
    item('sasayaki_forest', 8, 7, 39, 'moss'),
    ...decor('stump', [[13, 36], [27, 38], [36, 22]]),
    ...decor('bush', [[8, 35], [31, 34]]),
  ],
  edges: { s: { to: 'route2', offset: 12 }, n: { to: 'komorebi', offset: -16 } },
  encounters: {
    grass: [
      { species: 'donmushi', min: 9, max: 9, weight: 16 },
      { species: 'momoppa', min: 14, max: 17, weight: 14 },
      { species: 'mowatake', min: 14, max: 17, weight: 14 },
      { species: 'itomaki', min: 15, max: 17, weight: 14 },
      { species: 'chikari', min: 15, max: 18, weight: 12 },
      { species: 'kanoko', min: 15, max: 18, weight: 12 },
      { species: 'urinbo', min: 15, max: 18, weight: 10 },
      { species: 'kosodoro', min: 16, max: 18, weight: 8 },
    ],
  },
};

// ───────── コモレビむら ─────────
const komorebi: MapDef = {
  id: 'komorebi', name: 'コモレビむら', theme: 'forest', bgm: 'town', fly: { x: 6, y: 18 }, townMap: { x: 0.36, y: 0.42 },
  rows: [
    'TTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTT',
    'TTTTT.....TTTTTTTTTT==TTTTTTTTTTTTTTTTTT',
    'TTTT.......TTTTTTTT.==.T..........TTTTTT',
    'TTT.........*.TT....==..*............TTT',
    'TTT...........T.....==................TT',
    'TTT.......*.........==................TT',
    'TT..................==................TT',
    'TT....,......TT.....==...........*....TT',
    'TTT.........TTT.....==................TT',
    'TT..================================..TT',
    'TT.......TTT........==........TTT.....TT',
    'TT...*...TTT........==........TTT..*..TT',
    'TT..............========..............TT',
    'TT..............==....==..............TT',
    'TT..............==....==..............TT',
    'TT..............==....==..............TT',
    'TT..............==....==..............TT',
    'TT..............========...........TTTTT',
    'TT..================================..TT',
    'TT................==..................TT',
    'TT.....*...TT.....==......*.....TT....TT',
    'TT.........TT.....==.............T....TT',
    'TT................==..................TT',
    'TT..TT............==..................TT',
    'TT..TT............==..............TT..TT',
    'TT................==..................TT',
    'TT......=======================.......TT',
    'TT....*...........==.......*..........TT',
    'TT~~~~~~bb~~~~~~~~bb~~~~~~~~~~~~~~~~~~TT',
    'TT~~~~~~bb~~~~~~~~bb~~~~~~~~~~~~~~~~~~TT',
    'TT....*.==........==..................TT',
    'TT......==........==.......TT.........TT',
    'TT....====........==......TTTT........TT',
    'TTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTTTT',
  ],
  objects: [
    { kind: 'building', x: 4, y: 3, sprite: 'cabin', to: 'komorebi_elder', ...HOUSE_ENTRY },
    { kind: 'building', x: 26, y: 3, sprite: 'trial', to: 'trial2', tx: 11, ty: 18 },
    { kind: 'building', x: 3, y: 13, sprite: 'heal', to: 'komorebi_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 30, y: 14, sprite: 'shop', to: 'komorebi_shop', ...SHOP_ENTRY },
    { kind: 'building', x: 6, y: 23, sprite: 'house_green', to: 'komorebi_house1', ...HOUSE_ENTRY },
    { kind: 'building', x: 28, y: 23, sprite: 'cabin', to: 'komorebi_house2', ...HOUSE_ENTRY },
    { kind: 'decor', x: 18, y: 14, sprite: 'sacred_tree', solid: true, w: 4, h: 4,
      text: 'なわと かざりの まかれた ごしんぼく。\nみきに ふれると ほんのり あたたかい。' },
    { kind: 'sign', x: 24, y: 13, text: 'ごしんぼく\nむらを まもる 1000ねんの おおきな き' },
    { kind: 'sign', x: 22, y: 33, text: 'コモレビむら\nこもれびの ふる きの むら' },
    { kind: 'sign', x: 25, y: 9, text: 'コモレビむらの しれん\nしれんの ぬし ホタル 「ひかりを さがせ」' },
    ...decor('lantern', [[16, 12], [23, 12]]),
    ...decor('stump', [[13, 7], [36, 7], [2, 20]]),
    ...decor('firewood', [[8, 4], [27, 21]]),
    ...decor('flowerbed', [[9, 17], [10, 17], [26, 17], [27, 17]]),
    ...decor('bench', [[14, 21], [24, 26]]),
    { kind: 'decor', x: 12, y: 24, sprite: 'well', solid: true, text: 'ふかい いど。 ひんやりした かぜが\nあがって くる。' },
    { kind: 'npc', x: 20, y: 2, sprite: 'worker', facing: 'down', move: 'still', hideIf: F1.trial2,
      text: 'いま やまみちの いわを どけてる ところだ。\nもう すこし まってて くれ！' },
    { kind: 'decor', x: 21, y: 2, sprite: 'boulder', solid: true, hideIf: F1.trial2 },
    { kind: 'npc', x: 12, y: 8, sprite: 'girl', facing: 'down', move: 'wander',
      text: 'コモレビむらへ ようこそ！ おおきな きの\nこかげで みんな のんびり くらしてるの。' },
    { kind: 'npc', x: 24, y: 20, sprite: 'bugkid', facing: 'left', move: 'wander',
      text: 'ホタルさんの しれんは まっくらな にわ！\nあかりの ある かどを まがるんだって。' },
    { kind: 'npc', x: 14, y: 16, sprite: 'oldwoman', facing: 'right', move: 'still',
      text: 'ごしんぼくの こかげで ひるねを すると\nいい ゆめが みられるんだよ。' },
    { kind: 'npc', id: 'komorebi_guide', x: 35, y: 20, sprite: 'woman', facing: 'left', move: 'look',
      text: 'きたの やまを こえると カネヤマちょう。\nいしを ほる まちよ。' },
    { kind: 'npc', x: 25, y: 31, sprite: 'fisher', facing: 'up', move: 'still',
      text: 'この かわにも モンスターが おるぞ。\nみずの うえを すすめたら いいんだがなあ。' },
    item('komorebi', 1, 3, 32, 'sun_stone'),
    item('komorebi', 2, 36, 5, 'drop_m', { hidden: true }),
    item('komorebi', 3, 37, 31, 'cure_par'),
  ],
  edges: { s: { to: 'sasayaki_forest', offset: 16 }, n: { to: 'route3', offset: -4 } },
  encounters: {
    water: [
      { species: 'sansho', min: 20, max: 26, weight: 35 },
      { species: 'yagori', min: 20, max: 26, weight: 30 },
      { species: 'numapyon', min: 20, max: 23, weight: 20 },
      { species: 'mizusashi', min: 22, max: 26, weight: 15 },
    ],
  },
};

// ───────── 試練2: ほたるの しれん（くらい 生け垣の めいろ。あかりの 角を まがる）─────────
const hotaruScript: Script = async (s) => {
  const N = 'ホタル';
  if (s.flag(F1.trial2)) {
    await s.say('くらやみの なかでも ちいさな ひかりを\nみつけられる ひとは つよいよ。', N);
    await s.say('きたの やまみち、 もう とおれるって。\nカネヤマちょうへ いって ごらん。', N);
    return;
  }
  await s.say('よく きたね。 くらい にわで まよわなかった？\nあかりが みちしるべ だったでしょ。', N);
  await s.say('わたしは しれんの ぬし ホタル。\nむしたちの ひかり、 みせて あげる！', N);
  if (!(await s.battle('leader_hotaru'))) return;
  await s.say('わあ……！ きみたちの ひかりの ほうが\nずっと まぶしかったな。', N);
  await s.badge('b2');
  await s.say('これも あげる。 ひらりと こうげきして\nいれかわる わざの まきもの だよ。', N);
  await s.give('tm27');
  s.set(F1.trial2);
  await s.say('そうそう、 きたの やまみちの いわ、\nもう どけおわったって。 さきへ すすめるよ。', N);
};

const MAZE_ROWS = [
  'TTTTTTTTTTTTTTTTTTTTT',
  'TTTTTTTT.......TTTTTT',
  'TTTTTTTT.......TTTTTT',
  'TTTTTTTT.......TTTTTT',
  'TT%%%%%%%%%.%L%%%%%TT',
  'TT%...%.....%.....%TT',
  'TT%%%.%.%%..%.%.%%%TT',
  'TT%...%.L...%.%...LTT',
  'TT%.%%%.%.%L%.%L%.%TT',
  'TT%.%...%.....L...%TT',
  'TT%.%.%%%L%%%%%...%TT',
  'TT%...L.........%.%TT',
  'TT%.%%%.%%%%%%%L%.%TT',
  'TT%...%.......L...%TT',
  'TT%%%.%L%%.%%.%.%%%TT',
  'TT%.......L...%...%TT',
  'TT%%%%%%%%%.%L%%%%%TT',
  'TTTTTTTTTT...TTTTTTTT',
  'TTTTTTTTTTTmTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTT',
];
const maze = stamp(MAZE_ROWS, {
  '%': { sprite: 'bush' },
  L: { sprite: 'lantern', text: 'ほたるの あかりが ともっている。' },
}, ',');

const trial2: MapDef = {
  id: 'trial2', name: 'ほたるの しれん', theme: 'forest', bgm: 'trial', indoor: true, dark: true, battleBg: 'forest',
  rows: maze.rows,
  objects: [
    ...maze.objects,
    { kind: 'npc', x: 10, y: 17, sprite: 'guard', facing: 'right', move: 'still', script: async (s) => {
      await s.say('ほたるの にわへ ようこそ。\nなかは まっくらです。', 'あんないがかり');
      await s.say('あかりの ある かどが ただしい みち。\nホタルさまは いちばん おくです！', 'あんないがかり');
    } },
    { kind: 'trainer', x: 10, y: 14, trainer: 'trial2_1', sprite: 'bugkid', facing: 'up', sight: 1 },
    { kind: 'trainer', x: 16, y: 10, trainer: 'trial2_2', sprite: 'lass', facing: 'up', sight: 1 },
    { kind: 'trainer', x: 10, y: 6, trainer: 'trial2_3', sprite: 'ace_f', facing: 'right', sight: 1 },
    { kind: 'npc', id: 'hotaru', x: 11, y: 1, sprite: 'hotaru', facing: 'down', move: 'still', script: hotaruScript },
    item('trial2', 1, 3, 5, 'drop_m'),
    item('trial2', 2, 17, 15, 'net_capsule'),
  ],
  warps: [{ x: 11, y: 18, to: 'komorebi', tx: 30, ty: 9, facing: 'down' }],
};

// ───────── コモレビむらの 建物の中 ─────────
const interiors: MapDef[] = [
  healHouse('komorebi_heal', 'コモレビむら いこいのいえ', { to: 'komorebi', x: 6, y: 18 }, [
    { kind: 'npc', x: 2, y: 4, sprite: 'lass', facing: 'right', move: 'look',
      text: 'がくしゅうのわ って べんりよね。\nひかえの こも つよく なれるもの。' },
  ]),
  shopHouse('komorebi_shop', 'コモレビむら よろずや', { to: 'komorebi', x: 32, y: 18 },
    ['capsule', 'good_capsule', 'drop_s', 'drop_m', 'cure_psn', 'cure_par', 'cure_slp', 'repel_s', 'return_thread'],
    [{ badges: 2, items: ['cure_all', 'repel_m', 'net_capsule'] }],
    [{ kind: 'npc', x: 6, y: 5, sprite: 'bugkid', facing: 'left', move: 'wander',
      text: 'あみカプセルは むしと みずの\nモンスターに よく きくんだぜ！' }]),
  smallHouse('komorebi_house1', 'にわしの いえ', { to: 'komorebi', x: 8, y: 27 }, [
    { kind: 'npc', x: 6, y: 3, sprite: 'man', facing: 'down', move: 'still', script: async (s) => {
      const N = 'にわし';
      if (s.flag('gift_komorebi_tm08')) { await s.say('こもれびの ひかりを あつめて うつ わざさ。\nくさタイプの なかまに おしえて あげな。', N); return; }
      if (!s.flag(F1.trial2)) { await s.say('わしは ホタルさんの にわの せわを しとる。\nあの にわ、 よるは ほんとうに まっくらでな。', N); return; }
      await s.say('おお、 ホタルさんの あかしを もらったか！\nそれなら これを やろう。', N);
      await s.give('tm08');
      s.set('gift_komorebi_tm08');
    } },
    { kind: 'npc', id: 'kite_boy', x: 2, y: 5, sprite: 'boy', facing: 'right', move: 'wander',
      text: 'たいようの いしって しってる？\nひかりが だいすきな モンスターが しんかするの。' },
  ]),
  smallHouse('komorebi_house2', 'おもいだし やの いえ', { to: 'komorebi', x: 30, y: 27 }, [
    { kind: 'npc', x: 5, y: 3, sprite: 'mystic', facing: 'down', move: 'still', script: relearnScript },
    { kind: 'npc', x: 2, y: 5, sprite: 'oldwoman', facing: 'right', move: 'still',
      text: 'わすれた わざも ちゃんと こころの\nどこかに のこって いるものさ。' },
  ], 'b'),
  smallHouse('komorebi_elder', 'むらおさの いえ', { to: 'komorebi', x: 6, y: 7 }, [
    { kind: 'npc', x: 4, y: 3, sprite: 'oldman', facing: 'down', move: 'still', script: async (s) => {
      const N = 'むらおさ';
      await s.say('この むらの いいつたえを しっとるか？\nカネヤマの やまの ふかくに……', N);
      await s.say('だいちの おうと よばれる モンスターが\nねむって おるそうじゃ。', N);
      await s.say('ルーンの いしは その ねむりを まもる\nふうじの いし だったとも いうのう。', N);
    } },
    { kind: 'decor', x: 7, y: 5, sprite: 'cushion', solid: false },
  ], 'b'),
];

export const MAPS_KOMOREBI: MapDef[] = [route2, forest, komorebi, trial2, ...interiors];
