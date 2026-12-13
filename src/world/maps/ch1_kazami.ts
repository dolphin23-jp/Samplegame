/**
 * 第1章 その1: 1ばんどうろ・カザミし（とその中）・かぜの しれん（試練1 ひこう ハヤテ）。
 */
import { FLAGS, rivalTrainerId, VAR_STARTER } from '../story';
import type { MapDef, Script } from '../types';
import { healHouse, HEAL_ENTRY, HOUSE_ENTRY, shopHouse, SHOP_ENTRY, smallHouse } from './common';
import { decor, F1, giftScript, item, windTriggers, type WindVent } from './ch1_shared';

const KAI = '{rival}';

/** 1ばんどうろの北の門で カイが かけよってきて 勝負 */
const rival1Event: Script = async (s) => {
  const p = s.pos();
  s.face('player', 'up');
  s.bgm('rival');
  await s.exclaim('kai');
  await s.say('おーい！ {player}ー！\nまってたぞー！', KAI);
  const dx = p.x - 15;
  await s.move('kai', (dx < 0 ? 'l'.repeat(-dx) : 'r'.repeat(dx)) + 'ddddd', { speed: 2 });
  s.face('kai', 'down');
  await s.say('おそいぞ！ まちくたびれて\nモンスターと 10かいも とっくん しちゃったぜ。', KAI);
  await s.say('さあ しょうぶだ！ どっちの モンスターが\nつよいか、 ここで はっきり させようぜ！', KAI);
  const won = await s.battle(rivalTrainerId('rival1', s.getVar(VAR_STARTER)), { canLose: true });
  s.bgm('rival');
  if (won) await s.say('くっそー！ まけたー！\nいまのは ウォーミングアップ だからな！', KAI);
  else await s.say('へへっ、 おれの かちー！\nでも {player}も なかなか やるじゃん。', KAI);
  await s.say('あ、 そうだ。 はかせから これを\n{player}にも わたせって いわれてたんだ。', KAI);
  await s.give('town_map');
  s.set(F1.townMap);
  await s.say('ソラツギの ちずだってさ。 いった まちが\nぜんぶ のるんだぜ。 わくわく するよな！', KAI);
  await s.say('おれは さきに カザミしへ いくぜ！\nしれん いちばんのりは おれだ！ じゃあな！', KAI);
  await s.move('kai', 'uuuuuuuu', { speed: 2 });
  s.hide('kai');
  s.set(FLAGS.rival1);
  s.restoreBgm();
};

const route1: MapDef = {
  id: 'route1', name: '1ばんどうろ', theme: 'field', bgm: 'route1',
  rows: [
    'TTTTTTTTTTTTTT====TTTTTTTTTTTTTT',
    'TTTTTTTTTTTTT,====,TTTTTTTTTTTTT',
    'TTTTT*..,....T====T..*..TTTTTTTT',
    'TTTT...,......====..*....,TTTTTT',
    'TTT..*........====........TTTTTT',
    'TTT....TT.....====..,.....TTTTTT',
    'TTTT...TT..*..====....*...TTTTTT',
    'TTTTTT.....TTT====TTT....TTTTTTT',
    'TTTTTTTTTTTTTT====TTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTT====TTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTT====.."""....*..TT',
    'TTTTTTTTTTTTTT====...""""..,..TT',
    'TTTTTTTTTTTTTT====..."""""....TT',
    'TT.*..============...""""""...TT',
    'TT..,.============TTT""""""...TT',
    'TT.T..=="""""""""""TT"""....*.TT',
    'TT..*.==""".**.""""TT""..o....TT',
    'TT""".==""*~~~.""""TT"....""""TT',
    'TT""".=="".~~~~."""TT.."""""""TT',
    'TT""..==".~~~~~."""TT*."""""""TT',
    'TT"...=="*~~~~.*"""TT..,"""TT.TT',
    'TT.,..=="".~~..""""TT..."""TT.TT',
    'TT..*.==""".*."""""TT""".....*TT',
    'TTT...=="""""""""""TT"""""...,TT',
    'TTTT..=="""""."""""TT""""""...TT',
    'TT.T..===========..TT..""""..*TT',
    'TT..,.===========.,TT.,.""....TT',
    'TT*....."""....==..TT.........TT',
    'TTvvvvvvvvvvvv.==.vTTvvvvvvvvvTT',
    'TT..,.....*....==....,....*...TT',
    'TT.""""""""....==...""""""""".TT',
    'TT.""""""""..*.==.*.""""""""".TT',
    'TTT""""""""....==..."""""""""TTT',
    'TT.""""""""..,.==..,""""""""".TT',
    'TT.."""""".....==...""""""....TT',
    'TT.*...TT.....====.....*..T...TT',
    'TT...,.TT.....====..........T.TT',
    'TT.*..........====..*.....,...TT',
    'TTTTT.........====.......TTTTTTT',
    'TTTTTTTTTTTTTT====TTTTTTTTTTTTTT',
  ],
  objects: [
    { kind: 'sign', x: 13, y: 37, text: '1ばんどうろ\nきたへ すすむと カザミし' },
    { kind: 'sign', x: 18, y: 5, text: 'この さき カザミし\nおかを わたる かぜの まち' },
    { kind: 'npc', x: 13, y: 33, sprite: 'girl', facing: 'right', move: 'look',
      script: giftScript(F1.giftRoute1, [
        'あっ、 はじめて たびに でる ひと？\nわたしも きょねん そうだったの！',
        'これ おすそわけ！ モンスターが\nけがを したら つかってね。',
      ], 'drop_s', 2, 'くさむらには モンスターが かくれてるよ。\nよわらせてから カプセルを なげてね！') },
    { kind: 'npc', x: 9, y: 19, sprite: 'oldman', facing: 'right', move: 'still',
      text: 'この いけにも モンスターが すんどる。\nじゃが みずの うえは あるけんからのう。' },
    { kind: 'npc', x: 5, y: 29, sprite: 'boy', facing: 'right', move: 'wander',
      text: 'だんさは うえから とびおりられるけど\nしたからは のぼれないんだって！' },
    { kind: 'npc', x: 10, y: 4, sprite: 'man', facing: 'down', move: 'look',
      text: 'カザミしの ハヤテさんは ひこうタイプの\nつかいてだ。 かぜみたいに すばやいぞ。' },
    { kind: 'npc', id: 'kai', x: 15, y: 3, sprite: 'kai', facing: 'down', move: 'still', hideIf: FLAGS.rival1, text: 'おーい！ {player}ー！' },
    { kind: 'trigger', x: 14, y: 9, w: 4, hideIf: FLAGS.rival1, script: rival1Event },
    item('route1', 1, 14, 20, 'drop_s'),
    item('route1', 2, 28, 16, 'capsule', { count: 2 }),
    item('route1', 3, 22, 26, 'drop_s', { hidden: true }),
    item('route1', 4, 2, 22, 'repel_s', { hidden: true }),
    item('route1', 5, 23, 7, 'capsule'),
    item('route1', 6, 29, 21, 'cure_psn'),
    ...decor('bush', [[11, 36], [24, 37]], { solid: true }),
  ],
  edges: { s: { to: 'satoyama', offset: 0 }, n: { to: 'kazami', offset: 4 } },
  encounters: {
    grass: [
      { species: 'chunpi', min: 3, max: 5, weight: 25 },
      { species: 'kororin', min: 3, max: 5, weight: 20 },
      { species: 'watabo', min: 3, max: 5, weight: 20 },
      { species: 'pettan', min: 4, max: 6, weight: 13 },
      { species: 'horewan', min: 4, max: 6, weight: 12 },
      { species: 'moguta', min: 4, max: 6, weight: 10 },
    ],
    water: [
      { species: 'numapyon', min: 13, max: 19, weight: 70 },
      { species: 'sansho', min: 13, max: 19, weight: 30 },
    ],
  },
};

// ───────── カザミし ─────────
const kazami: MapDef = {
  id: 'kazami', name: 'カザミし', theme: 'city', bgm: 'city', fly: { x: 10, y: 18 }, townMap: { x: 0.22, y: 0.55 },
  rows: [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT.....TT...T.,...........TT......TTTTTT',
    'TT.......*....................T.....TTTT',
    'TT.........,...............*..........TT',
    'TT...................................*TT',
    'TT......*.............................TT',
    'TT........................,...........TT',
    'TT...............................p....TT',
    'TT..pppppppppppppppppppppppppppppp..*.TT',
    'TT.*....,......pppppppppp....*....,...TT',
    'TT......XXXXXXXXXXX^^XXXXXXXXXXXXXXXXXTT',
    'TTvvvvvvXXXXXXXXXXX^^XXXXXXXXXXXXXXXXXTT',
    'TT................pppp................TT',
    'TT..*.............pppp................TT',
    'TT................pppp................TT',
    'TTT,..............pppp...............*TT',
    'TTTT..............pppp................TT',
    'TT........p.......pppp....p...........TT',
    'TTpppppppppppppppppppppppppppppppppppppp',
    'TTpppppppppppppppppppppppppppppppppppppp',
    'TT..*..T..*...*...pppp..*....*....*...TT',
    'TT.T.....,....T...pppp................TT',
    'TT................pppp......,.........TT',
    'TTXXXXXXXXXXXXXXXXX^^XXXXXXXXXX.......TT',
    'TTXXXXXXXXXXXXXXXXX^^XXXXXXXXXXvvvvvvvTT',
    'TT................pppp................TT',
    'TT................pppp................TT',
    'TT.*..............pppp..............*.TT',
    'TT................pppp................TT',
    'TT................pppp................TT',
    'TT...pppppppppppppppppppppppppppppp...TT',
    'TT.*..TT..*.......pppp.....*....TT..*.TT',
    'TT....TT..........pppp..........TT....TT',
    'TT..,.........*...pppp...*............TT',
    'TT.T....*.........pppp.........*....T.TT',
    'TTTT..............pppp..............TTTT',
    'TTTTTTTTTTTTTTTTTT====TTTTTTTTTTTTTTTTTT',
  ],
  objects: [
    // 上の だん: かぜみの とう・しれんの やかた・けんきゅういんの いえ
    { kind: 'building', x: 3, y: 2, sprite: 'lighthouse', locked: 'かぜみの とう。\nとびらには かぎが かかっている。' },
    { kind: 'building', x: 16, y: 3, sprite: 'trial', to: 'trial1', tx: 11, ty: 20 },
    { kind: 'building', x: 31, y: 4, sprite: 'house_blue', to: 'kazami_house2', ...HOUSE_ENTRY },
    // まんなかの だん: いこいのいえ・よろずや・はつでんじょ
    { kind: 'building', x: 7, y: 13, sprite: 'heal', to: 'kazami_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 24, y: 14, sprite: 'shop', to: 'kazami_shop', ...SHOP_ENTRY },
    { kind: 'building', x: 31, y: 13, sprite: 'city_a', locked: 'かざぐるま はつでんじょ。\n「かんけいしゃ いがい たちいり きんし」' },
    // 下の だん: 民家
    { kind: 'building', x: 5, y: 27, sprite: 'house_red', to: 'kazami_house1', ...HOUSE_ENTRY },
    { kind: 'building', x: 29, y: 27, sprite: 'house_yellow', to: 'kazami_house3', ...HOUSE_ENTRY },

    { kind: 'sign', x: 17, y: 35, text: 'カザミし\nおかを わたる かぜの まち' },
    { kind: 'sign', x: 15, y: 8, text: 'カザミしの しれん\nしれんの ぬし ハヤテ 「かぜを よめ」' },
    { kind: 'sign', x: 6, y: 8, text: 'かぜみの とう\nむかし かぜの むきを しらべた とう' },
    { kind: 'sign', x: 37, y: 21, text: 'ひがし 2ばんどうろ\nささやきの もり ・ コモレビむら' },
    // 依頼板（調べると 受けられる 依頼の 一覧。world/quests.ts）
    { kind: 'sign', x: 14, y: 17, style: 'board', questBoard: 'kazami', text: 'カザミしの いらいばん\nまちの ひとからの おねがいが はってある。' },
    { kind: 'decor', x: 12, y: 5, sprite: 'statue', solid: true, text: 'かぜの かみさまの ぞう。\nおかの まちを みまもって いる。' },
    { kind: 'decor', x: 14, y: 28, sprite: 'fountain', solid: true, text: 'ふんすいの みずが かぜに ふかれて\nきらきら とんでいく。' },
    ...decor('lamp', [[16, 18], [23, 18], [17, 26], [22, 26], [17, 10], [25, 10]]),
    ...decor('bench', [[12, 30], [16, 30], [28, 10]]),
    ...decor('flowerbed', [[24, 28], [25, 28], [26, 28], [13, 15], [5, 16], [27, 6], [28, 6]]),
    ...decor('crate', [[29, 16], [29, 17]]),
    { kind: 'decor', x: 10, y: 30, sprite: 'mailbox', solid: true, text: 'ゆうびんうけ。 「かぜまち」と かいてある。' },
    { kind: 'decor', x: 28, y: 30, sprite: 'mailbox', solid: true, text: 'ゆうびんうけ。 たこの えが かいてある。' },

    { kind: 'npc', x: 20, y: 33, sprite: 'man', facing: 'down', move: 'look',
      text: 'ようこそ カザミしへ！ おかの うえから\nいつも かぜが ふきおろして くるんだ。' },
    { kind: 'npc', x: 30, y: 19, sprite: 'woman', facing: 'left', move: 'wander',
      text: 'よろずやで カプセルを かっておくと\nモンスターを たくさん つかまえられるわよ。' },
    { kind: 'npc', x: 13, y: 22, sprite: 'girl', facing: 'down', move: 'look',
      text: 'しれんの やかたは いちばん うえの だん。\nまんなかの かいだんを のぼってね！' },
    { kind: 'npc', x: 26, y: 9, sprite: 'oldman', facing: 'down', move: 'still',
      text: 'ハヤテの しれんは かぜに のる しれん。\nあおい ゆかを ふむと とばされるぞ。' },
    { kind: 'npc', x: 8, y: 5, sprite: 'boy', facing: 'right', move: 'wander',
      text: 'たこあげ してたら たこに そっくりな\nモンスターが いっしょに とんでたよ！' },
    { kind: 'npc', x: 34, y: 24, sprite: 'lass', facing: 'left', move: 'look',
      text: 'ここの だんさから とびおりると\nしたの だんまで ちかみち できるの。' },
    { kind: 'npc', x: 23, y: 10, sprite: 'kai', facing: 'left', move: 'still', showIf: FLAGS.rival1, hideIf: F1.trial1,
      text: 'ハヤテさん つよすぎだろ……！\nおれ もっと とっくんして くる！' },
    item('kazami', 1, 35, 36, 'drop_s', { hidden: true }),
    item('kazami', 2, 2, 2, 'cure_slp'),
    item('kazami', 3, 37, 13, 'repel_s', { hidden: true }),
  ],
  edges: { s: { to: 'route1', offset: -4 }, e: { to: 'route2', offset: 2 } },
};

// ───────── 試練1: かぜの しれん ─────────
/** 風の床（i）。踏むと となりの島へ 運ばれる。checker 用に export */
export const TRIAL1_VENTS: WindVent[] = [
  { x: 8, y: 18, path: 'luuuu' }, // 入口 → 左の島
  { x: 15, y: 18, path: 'rrrr' }, // 入口 → 小島
  { x: 19, y: 20, path: 'llll' }, // 小島 → 入口
  { x: 2, y: 9, path: 'rrrrrrrrrrrrrr' }, // 左の島 → 右の島
  { x: 21, y: 14, path: 'ruuuuuuuulllllll' }, // 右の島 → ぬしの島
  { x: 16, y: 14, path: 'dddl' }, // 右の島 → 入口（はずれ）
  { x: 8, y: 2, path: 'ddddddddddddddd' }, // ぬしの島 → 入口（かえりみち）
];

const hayateScript: Script = async (s) => {
  const N = 'ハヤテ';
  if (s.flag(F1.trial1)) {
    await s.say('かぜは まえから ふくとは かぎらない。\nうしろから おして くれる かぜも ある。', N);
    await s.say('ひがしの もりの むこう、 コモレビむらに\nつぎの しれんが あるよ。', N);
    return;
  }
  await s.say('ようこそ、 かぜの しれんへ。\nわたしが しれんの ぬし、 ハヤテ。', N);
  await s.say('かぜを よんで ここまで きたなら\nこんどは わたしの かぜを うけてみな！', N);
  if (!(await s.battle('leader_hayate'))) return;
  await s.say('……みごと。 きみと モンスターの いきが\nかぜみたいに ぴったり そろっていた。', N);
  await s.say('しれんを こえた しるしに\nこの あかしを わたそう。', N);
  await s.badge('b1');
  await s.say('それと これも。 かぜで きりさく\nわざの まきものだ。', N);
  await s.give('tm21');
  s.set(F1.trial1);
  await s.say('ひがしの ささやきの もりで あやしい\nれんちゅうを みたって はなしだ。 きをつけて。', N);
};

const trial1: MapDef = {
  id: 'trial1', name: 'かぜの しれん', theme: 'sky', bgm: 'trial', indoor: true, battleBg: 'sky',
  rows: [
    'CCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCippppppCCCCCCCCC',
    'CCCCCCCCpppppppCCCCCCCCC',
    'CCCCCCCCCCCpppCCCCCCCCCC',
    'CCCCCCCCCCCpppCCCCCCCCCC',
    'CCCCCCCCCCCpppppCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCC',
    'CCipppppCCCCCCCCppppppCC',
    'CCppppppCCCCCCCCppppppCC',
    'CCppppppCCCCCCCCppppppCC',
    'CCppppppCCCCCCCCppppppCC',
    'CCppppppCCCCCCCCppppppCC',
    'CCppppppCCCCCCCCippppiCC',
    'CCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCppppppppCCCCCCCC',
    'CCCCCCCCippppppiCCCpppCC',
    'CCCCCCCCppppppppCCCpppCC',
    'CCCCCCCCpppmppppCCCippCC',
    'CCCCCCCCCCCCCCCCCCCCCCCC',
  ],
  objects: [
    { kind: 'npc', x: 13, y: 20, sprite: 'guard', facing: 'left', move: 'still', script: async (s) => {
      await s.say('かぜの しれんへ ようこそ！\nあおい ゆかを ふむと かぜに はこばれます。', 'あんないがかり');
      await s.say('どの かぜが どこへ はこぶのか、\nよく みて ハヤテさまの もとへ どうぞ！', 'あんないがかり');
    } },
    { kind: 'trainer', x: 2, y: 11, trainer: 'trial1_1', sprite: 'lass', facing: 'right', sight: 5 },
    { kind: 'trainer', x: 16, y: 12, trainer: 'trial1_2', sprite: 'ace_m', facing: 'right', sight: 5 },
    { kind: 'trainer', x: 11, y: 5, trainer: 'trial1_3', sprite: 'ace_f', facing: 'right', sight: 2 },
    { kind: 'npc', id: 'hayate', x: 11, y: 2, sprite: 'hayate', facing: 'down', move: 'still', script: hayateScript },
    item('trial1', 1, 3, 14, 'cure_par'),
    item('trial1', 2, 21, 19, 'drop_m'),
    ...windTriggers(TRIAL1_VENTS),
  ],
  warps: [{ x: 11, y: 20, to: 'kazami', tx: 20, ty: 9, facing: 'down' }],
};

// ───────── カザミしの 建物の中 ─────────
const interiors: MapDef[] = [
  healHouse('kazami_heal', 'カザミし いこいのいえ', { to: 'kazami', x: 10, y: 18 }, [
    { kind: 'npc', x: 9, y: 6, sprite: 'man', facing: 'left', move: 'look',
      text: 'たおれて しまっても さいごに よった\nいこいのいえに もどって こられるんだ。' },
  ]),
  shopHouse('kazami_shop', 'カザミし よろずや', { to: 'kazami', x: 26, y: 18 },
    ['capsule', 'drop_s', 'cure_psn', 'cure_par', 'cure_slp', 'repel_s'],
    [{ badges: 1, items: ['drop_m', 'return_thread'] }],
    [{ kind: 'npc', x: 2, y: 5, sprite: 'boy', facing: 'right', move: 'look',
      text: 'あかしを もらうと おみせの しなものが\nふえるんだって！' }]),
  smallHouse('kazami_house1', 'カザミしの いえ', { to: 'kazami', x: 7, y: 31 }, [
    { kind: 'npc', x: 3, y: 4, sprite: 'oldwoman', facing: 'right', move: 'still',
      text: 'ささやきの もりの ほこらには\nむかしから ふしぎな いしが まつられとるよ。' },
    { kind: 'npc', id: 'kazami_girl', x: 6, y: 5, sprite: 'girl', facing: 'left', move: 'wander',
      text: 'わたしも おおきく なったら\nハヤテさんみたいに そらを とびたい！' },
  ], 'b'),
  smallHouse('kazami_house2', 'かぜの けんきゅういんの いえ', { to: 'kazami', x: 33, y: 8 }, [
    { kind: 'npc', x: 5, y: 3, sprite: 'scientist', facing: 'down', move: 'still',
      script: giftScript('gift_kazami_quick', [
        'わたしは かぜの けんきゅういん。\nきみ、 かぜの しれんに いどむのかい？',
        'はやい ものには はやい カプセル！\nさいしょの ターンに なげると いいよ。',
      ], 'quick_capsule', 2, 'しれんの かぜは いつも おなじ むきに\nふいている。 じゅんばんを おぼえるんだ。', 'けんきゅういん') },
  ]),
  smallHouse('kazami_house3', 'たこやの いえ', { to: 'kazami', x: 31, y: 31 }, [
    { kind: 'npc', id: 'kite_maker', x: 2, y: 4, sprite: 'oldman', facing: 'right', move: 'still',
      text: 'わしは たこを つくっとる。\nひこうタイプは いわや でんきに よわいぞ。' },
    { kind: 'npc', x: 7, y: 5, sprite: 'boy', facing: 'left', move: 'wander',
      text: '2ばんどうろの かぜの つよい ところに\nたこみたいな モンスターが いるんだよ！' },
  ], 'a'),
];

export const MAPS_KAZAMI: MapDef[] = [route1, kazami, trial1, ...interiors];
