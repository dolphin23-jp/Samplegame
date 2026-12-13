/**
 * 2 章の本土: 4ばんどうろ（川ぞいの道・ライバル戦 2）→ ミナト市（倉庫のヨイヤミ団・試練4 でんき）。
 * 試練のあと「うしおボード」をもらい、ミナトの港から 5ばんすいどう（ch2_south.ts）へ出られる。
 */
import type { MapDef, Script } from '../types';
import { FLAGS, rivalTrainerId, VAR_STARTER } from '../story';
import { HEAL_ENTRY, healHouse, HOUSE_ENTRY, relearnScript, SHOP_ENTRY, shopHouse, smallHouse } from './common';
import { heldVendor } from './vendors';
import { comeTo, giftOnce, item } from './ch2_util';
import { ENC } from './ch2_enc';

const RIVAL = '{rival}';
const RAIKA = 'ライカ';
const TSUMUJI = 'ツムジ';

// ------------------------------------------------------------------ 4ばんどうろ

/** 橋をわたりきったところで カイが待っている（ライバル戦 2） */
const rival2: Script = async (s) => {
  if (s.flag('rival2_done')) return;
  s.bgm('rival');
  await s.exclaim('kai');
  await comeTo(s, 'kai', 31, 10);
  await s.say('よう {player}！ やっと きたな！\nカネヤマの しれんも こえたんだって？', RIVAL);
  await s.say('おれは この はしで ずっと まってたんだ。\nどっちが つよく なったか、 しょうぶだ！', RIVAL);
  const won = await s.battle(rivalTrainerId('rival2', s.getVar(VAR_STARTER)));
  if (!won) { s.restoreBgm(); return; }
  s.set('rival2_done');
  await s.say('……おまえ ほんとに つよく なったなあ。', RIVAL);
  await s.say('ミナトしの さきは うみだ。 しまの しれんには\nみたこと ない モンスターが いるらしいぜ！', RIVAL);
  await s.say('おれは ひとあし さきに いくぜ！\nつぎは まけないからな、 {player}！', RIVAL);
  await s.move('kai', 'rrrrrrr', { speed: 2 });
  s.hide('kai');
  s.restoreBgm();
};

const cabinPeople = [
  { kind: 'npc' as const, x: 6, y: 3, sprite: 'fisher', facing: 'down' as const, move: 'still' as const, script: (async (s) => {
    await giftOnce(s, 'gift_route4_cabin', 'net_capsule', [
      'ここは かわべの やすみごや。\nゆっくり して いきなされ。',
      'かわで モンスターを つかまえるなら\nこれが いちばんじゃ。 もって いけ。',
    ], 'あみカプセルは みずと むしの モンスターに\nよく きくんじゃよ。', 'かわの ばんにん', 3);
  }) as Script },
  { kind: 'npc' as const, x: 3, y: 4, sprite: 'girl', move: 'wander' as const, text: 'おじいちゃんは まいにち かわを みてるの。\nボードで かわを くだる ひとも いるんだって！' },
];

// ------------------------------------------------------------------ ミナト市

const raikaOutside: Script = async (s) => {
  if (s.flag('minato_met_raika')) {
    await s.say('そうこは みなみの みなとに あるよ。\nきを つけてね！', RAIKA);
    return;
  }
  await s.say('あっ、 きみ トレーナーだよね？\nちょうど よかった！', RAIKA);
  await s.say('わたしは ライカ。 この まちの しれんの ぬし。\n……なんだけど いまは それどころじゃないの！', RAIKA);
  await s.say('ヨイヤミだんが はつでんしょを とめて\nみなとの そうこに たてこもってるの。', RAIKA);
  await s.say('わたしは でんきを もどすので てが はなせない。\nおねがい！ そうこの ようすを みてきて！', RAIKA);
  s.set('minato_met_raika');
};

const byClear = (before: string, after: string): Script => async (s) => {
  await s.say(s.flag('minato_wh_cleared') ? after : before);
};

/** 倉庫の奥: ツムジ戦 → ツムジが逃げ、ライカがかけつける */
const tsumujiEvent: Script = async (s) => {
  if (s.flag('minato_wh_cleared')) return;
  s.bgm('hq');
  await s.exclaim('tsumuji');
  s.face('player', 'up');
  await s.say('おっと！ ここから さきは とおせねえぜ。', TSUMUJI);
  await s.say('オイラは ヨイヤミだん かんぶの ツムジさま。\nこの そうこは いま オイラたちの もんだ！', TSUMUJI);
  await s.say('なに？ でていけ だと？\nじゃあ つむじかぜで ふきとばして やるよ！', TSUMUJI);
  if (!(await s.battle('tsumuji1'))) { s.restoreBgm(); return; }
  await s.say('ガキの くせに やるじゃねえか。', TSUMUJI);
  await s.say('ま、 いいさ。 おめあての いしは とっくに\nふねで ホムラじまへ おくった あとだ！', TSUMUJI);
  await s.say('むこうでは シグレの あねごが まってる。\nあばよ！', TSUMUJI);
  const p = s.pos();
  await s.fadeOut();
  s.hide('tsumuji');
  s.hide('trainer_wh_grunt1');
  s.hide('trainer_wh_grunt2');
  s.show('raika', p.x, p.y + 1);
  s.face('raika', 'up');
  s.face('player', 'down');
  s.set('minato_wh_cleared');
  s.restoreBgm();
  await s.fadeIn();
  await s.say('ツムジたちは うらぐちから にげて いった……');
  await s.say('だいじょうぶ！？ ヨイヤミだんが にげて いくのが\nみえたから とんで きたの！', RAIKA);
  await s.say('きみが おいはらって くれたんだね。 ありがとう！\nはつでんしょも もとどおりに なったよ。', RAIKA);
  await s.say('おれいは しれんで たっぷり させてね！\nやかたで まってるよ！', RAIKA);
  await s.fadeOut();
  s.hide('raika');
  await s.fadeIn();
};

const hostage: Script = async (s) => {
  if (!s.flag('minato_wh_cleared')) {
    await s.say('ん〜！ ん〜！\n（なわで しばられて うごけない ようだ）');
    return;
  }
  await giftOnce(s, 'gift_minato_wh', 'tm34', [
    'ぷはっ！ たすかったよ！\nあいつら にもつを かきまわして いったんだ。',
    'これ、 ヨイヤミだんが おとして いった まきもの。\nきみが つかって くれ！',
  ], 'もちものおとしは あいての もちものを\nはたきおとす わざなんだって。', 'そうこばん');
};

/** 試練4 の床スイッチ: でんきのゲートが きりかわる */
const switchT4: Script = async (s) => {
  s.sfx('confirm');
  s.set('t4_sw', !s.flag('t4_sw'));
  await s.shake(10);
  await s.say('カチッ！ スイッチを ふんだ。\nでんきの ゲートが きりかわった！');
};

const raikaTrial: Script = async (s) => {
  if (s.flag('trial4_done')) {
    await s.say('ボードの ちょうしは どう？\nうみの むこうでも きみらしく がんばってね！', RAIKA);
    return;
  }
  await s.say('ようこそ いかずちの しれんへ！\nスイッチの しかけ、 たのしんで くれた？', RAIKA);
  await s.say('そうこの おれい、 たっぷり させてもらうよ。\nビリビリ しびれる しょうぶに しよう！', RAIKA);
  if (!(await s.battle('leader_raika'))) return;
  await s.say('ふふっ、 わたしの いかずちより\nきみの ほうが はやかったね。', RAIKA);
  await s.badge('b4');
  await s.say('{player}は ライカから\n「いかずちの あかし」を もらった！');
  s.set('trial4_done');
  await s.say('それと これ！ わたしの とっておきの わざ。', RAIKA);
  await s.give('tm10');
  await s.say('いなずまがえりは こうげき したあと\nてもちの なかまと いれかわれる わざなの。', RAIKA);
  await s.say('あと もう ひとつ！ ふなだいくの ゲンゾウさんから\nきみに わたしてって たのまれてたんだ。', RAIKA);
  await s.give('tide_board');
  s.set(FLAGS.gotTideBoard);
  await s.say('うしおボードが あれば みずの うえを すすめるよ。\nみずべを しらべると のれるからね！', RAIKA);
  await s.say('みなみの シオサイじまに つぎの しれんが あるよ。\nナギサさんに よろしくね！', RAIKA);
  await s.say('さ、 でぐちまで おくって あげる！', RAIKA);
  await s.warp('trial4', 10, 14, 'down');
};

const shopStock = ['capsule', 'good_capsule', 'heal_capsule', 'drop_s', 'drop_m', 'cure_psn', 'cure_par', 'cure_slp', 'cure_brn', 'cure_frz', 'cure_all', 'revive', 'repel_s', 'repel_m', 'return_thread'];
const shopMore = [
  { badges: 4, items: ['high_capsule', 'drop_l', 'net_capsule', 'dive_capsule', 'x_atk', 'x_def', 'x_spe'] },
  { badges: 5, items: ['repel_l', 'quick_capsule', 'timer_capsule', 'x_spa', 'x_spd'] },
  { badges: 6, items: ['drop_max', 'repeat_capsule', 'dusk_capsule'] },
];

export const MAPS: MapDef[] = [
  {
    id: 'route4', name: '4ばんどうろ', theme: 'field', bgm: 'route2',
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTT~~~~TTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTT~~~~TTTTTTTTTTTTTTTTTTTT',
      'TT.""""""TTT""""""sss.~~~~TT......TT......TTTT',
      'TT.""""""TTT""""""sss~~~~~TT""""""TT......TTTT',
      'TT."""""".o.""""""sss~~~~.TT""""""TT.......TTT',
      'TT**..............sss~~~~.TT"""""".......**.TT',
      '================.....~~~~~TT"""""".......**.TT',
      '================.....~~~~~TT...........=....TT',
      'TTT........TT.==**..o.~~~~TT........###=###.TT',
      'TTT""""""""...==,,....~~~~~............=....TT',
      'TTT""""""""...========bbbbb========.........TT',
      'TTT""""""""...========bbbbb========.........TT',
      'TTT...............ssss~~~~~......==T.......TTT',
      'TTvvvvvvvvvvvvvvvvssss~~~~~~.TTo.==T.""""""TTT',
      'TT...............Tsss~~~~~~~.TT..==T."""""".TT',
      'TT.."""""""""....Tsss~~~~~~~~....==T."""""".TT',
      'TT.."""""""""....Tss~~wwwwww~~..T==T........TT',
      'TTT.""""""""".o..Tss~~wwwwwww~~..==To.......TT',
      'TTT..............Tss~~wwwssww~~..==T........TT',
      'TTvvvvvvvvvvvvvvvTsss~~wwssww~~..==vvvvvvvvvTT',
      'TTTT..............sss~~wwwwww~~..==..,,.....TT',
      'TTTT........TT....ssss~~~~~~~~~..==.......o.TT',
      'TTTT........TT....ssss~~~~~~~~...=============',
      'TTTT."""""........sssss~~~~~~~...=============',
      'TTTT."""""........sssss~~~~~~~ss..........TTTT',
      'TTTT.""""".**.....ssssss~~~~~~ss....TT....TTTT',
      'TTTTTT.....*..o...ssssss~~~~~~ss....TT....TTTT',
      'TTTTTT............ssssss~~~~~~ss.......**.TTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTT~~~~~~TTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTT~~~~~~TTTTTTTTTTTTTTTT',
    ],
    objects: [
      { kind: 'sign', x: 4, y: 5, text: '4ばんどうろ\nにし カネヤマちょう ／ ひがし ミナトし', style: 'post' },
      { kind: 'sign', x: 21, y: 9, text: 'かわぞいの みち\nはしを わたって ひがしへ すすもう', style: 'post' },
      { kind: 'sign', x: 32, y: 21, text: 'この さき ミナトし\nうみと ひかりの みなとまち', style: 'post' },
      { kind: 'building', x: 37, y: 3, sprite: 'cabin', to: 'route4_cabin', ...HOUSE_ENTRY },
      { kind: 'npc', x: 20, y: 4, sprite: 'oldman', facing: 'right', move: 'look', text: 'この かわは ミナトの うみまで つづいとる。\nうしおボードが あれば かわも くだれるぞい。' },
      { kind: 'npc', x: 37, y: 21, sprite: 'woman', move: 'look', text: 'ミナトしの しれんの ぬしは でんきの つかいて。\nじめんタイプが いると こころづよいわよ。' },
      { kind: 'trainer', x: 13, y: 5, trainer: 'r4_lass', sprite: 'lass', facing: 'down', sight: 2 },
      { kind: 'trainer', x: 15, y: 16, trainer: 'r4_hiker', sprite: 'hiker', facing: 'left', sight: 4 },
      { kind: 'trainer', x: 18, y: 21, trainer: 'r4_fisher', sprite: 'fisher', facing: 'right', sight: 3 },
      { kind: 'trainer', x: 30, y: 8, trainer: 'r4_boy', sprite: 'boy', facing: 'down', sight: 3 },
      { kind: 'trainer', x: 40, y: 16, trainer: 'r4_bugkid', sprite: 'bugkid', facing: 'left', sight: 3 },
      { kind: 'trainer', x: 41, y: 21, trainer: 'r4_ace', sprite: 'ace_f', facing: 'down', sight: 2 },
      // ダブル（ふたご。どちらに 見つかっても しょうぶ）
      { kind: 'trainer', x: 34, y: 25, trainer: 'r4_twins', sprite: 'lass', facing: 'up', sight: 2 },
      { kind: 'trainer', x: 35, y: 25, trainer: 'r4_twins', id: 'trainer_r4_twins_2', sprite: 'girl', facing: 'up', sight: 2,
        after: 'ミミちゃんの ほうが おねえちゃん なんだよ。\n……5ふん だけ だけど。' },
      { kind: 'npc', id: 'kai', x: 31, y: 10, sprite: 'kai', facing: 'left', move: 'still', hideIf: 'rival2_done', text: '……' },
      { kind: 'trigger', x: 27, y: 10, w: 1, h: 2, hideIf: 'rival2_done', script: rival2 },
      item(15, 21, 'drop_m', 'item_route4_1'),
      item(6, 26, 'good_capsule', 'item_route4_2', { hidden: true, count: 2 }),
      item(3, 14, 'cure_par', 'item_route4_3'),
      item(29, 2, 'repel_m', 'item_route4_4'),
      item(43, 18, 'revive', 'item_route4_5'),
      item(38, 27, 'drop_m', 'item_route4_6', { hidden: true }),
      item(25, 18, 'charm_water', 'item_route4_7'),
      item(2, 2, 'x_atk', 'item_route4_8', { hidden: true }),
    ],
    warps: [
      { x: 0, y: 6, to: 'kaneyama', entry: 'from_route4', tx: 0, ty: 0 },
      { x: 0, y: 7, to: 'kaneyama', entry: 'from_route4', tx: 0, ty: 0 },
    ],
    edges: { e: { to: 'minato', offset: -10 } },
    entries: { from_kaneyama: { x: 1, y: 6, facing: 'right' } },
    encounters: ENC.route4,
  },
  smallHouse('route4_cabin', 'かわべの やすみごや', { to: 'route4', x: 39, y: 7 }, cabinPeople, 'b'),

  {
    id: 'minato', name: 'ミナトし', theme: 'city', bgm: 'port', fly: { x: 6, y: 10 }, townMap: { x: 0.62, y: 0.60 },
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTT.....TT.....TT.....TT......TT.........TT',
      'TTT.......................................TT',
      'TT.............................###........TT',
      'TT...............*.....*.......#..........TT',
      'TT...............*.....*.......#..........TT',
      'TT.............................#..........TT',
      'TT.............................#..........TT',
      'TT........................................TT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'ppppppppppppppppppppppppppppppppppppppppppTT',
      'ppppppppppppppppppppppppppppppppppppppppppTT',
      'TTT.........pppppppppppppp..........TTTTTTTT',
      'TTT.........pppppppppppppp..........TTTTTTTT',
      'TTT.........pppppppppppppp..........".""""TT',
      'TTT......**.pppppppppppppp........."""""""TT',
      'TTT......**.pppppppppppppp........."""""""TT',
      'TT..........pppppppppppppp..........""""""TT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'XXppppppppppppppppppppppppppppppppppppppppXX',
      'XXppppppppppppppppppppppppppppppppppppppppXX',
      'XX~~~~~~pp~~~~~~~~~~pp~~~~~~~~~~pp~~~~~~~~XX',
      'XX~~~~~~pp~~~~~~~~~~pp~~~~~~~~~~pp~~~~~~~~XX',
      'XX~~~~~~pp~~~~~~~~~~pp~~~~~~~~~~pp~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~pp~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww~~XX',
      'XX~~wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww~~XX',
    ],
    objects: [
      { kind: 'building', x: 3, y: 5, sprite: 'heal', to: 'minato_heal', ...HEAL_ENTRY },
      { kind: 'building', x: 11, y: 6, sprite: 'shop', to: 'minato_shop', ...SHOP_ENTRY },
      { kind: 'building', x: 18, y: 6, sprite: 'house_green', to: 'minato_house1', ...HOUSE_ENTRY },
      { kind: 'building', x: 25, y: 4, sprite: 'city_b', to: 'minato_apt', ...HOUSE_ENTRY },
      { kind: 'building', x: 34, y: 4, sprite: 'trial', to: 'trial4', tx: 10, ty: 15 },
      { kind: 'building', x: 4, y: 15, sprite: 'house_blue', to: 'minato_house2', ...HOUSE_ENTRY },
      { kind: 'building', x: 28, y: 14, sprite: 'city_a', to: 'minato_office', ...HOUSE_ENTRY },
      { kind: 'building', x: 4, y: 22, sprite: 'harbor', to: 'minato_warehouse', tx: 9, ty: 12 },
      { kind: 'building', x: 15, y: 22, sprite: 'harbor', locked: 'そうこ。 にもつが ぎっしり つまっている。' },
      { kind: 'building', x: 29, y: 22, sprite: 'gate', locked: 'シオサイじま いきの ふなのりば。\n「ほんじつの ふねは まんいんです」' },
      { kind: 'sign', x: 3, y: 14, text: 'ミナトし\nうみと ひかりの みなとまち', style: 'post' },
      { kind: 'sign', x: 33, y: 9, text: 'ミナトしの しれん\nぬし ライカ ― ひらめきの いかずち', style: 'board' },
      { kind: 'sign', x: 13, y: 26, text: 'ミナトこう\nふねの でいりに ちゅうい！', style: 'post' },
      { kind: 'sign', x: 35, y: 16, text: 'ミナト こうえん\nくさむらの モンスターに ちゅうい', style: 'post' },
      { kind: 'decor', x: 32, y: 6, sprite: 'machine', solid: true, text: 'はつでんきが ブーンと うなっている。' },
      { kind: 'decor', x: 32, y: 8, sprite: 'machine', solid: true, text: 'はつでんきが ブーンと うなっている。' },
      { kind: 'decor', x: 18, y: 16, sprite: 'fountain', solid: true, text: 'ふんすいの みずが きらきら ひかっている。' },
      { kind: 'decor', x: 12, y: 14, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 25, y: 14, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 2, y: 10, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 41, y: 10, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 15, y: 18, sprite: 'bench', solid: true },
      { kind: 'decor', x: 22, y: 18, sprite: 'bench', solid: true },
      { kind: 'decor', x: 2, y: 22, sprite: 'crate', solid: true },
      { kind: 'decor', x: 3, y: 22, sprite: 'crate', solid: true },
      { kind: 'decor', x: 2, y: 23, sprite: 'crate', solid: true },
      { kind: 'decor', x: 13, y: 22, sprite: 'crate', solid: true },
      { kind: 'decor', x: 14, y: 22, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 23, y: 22, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 35, y: 22, sprite: 'crate', solid: true },
      { kind: 'decor', x: 36, y: 22, sprite: 'crate', solid: true },
      { kind: 'decor', x: 35, y: 23, sprite: 'crate', solid: true },
      { kind: 'decor', x: 41, y: 22, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 41, y: 23, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 26, y: 27, sprite: 'anchor', solid: true, text: 'ふるい いかり。 ミナトの まもりがみ らしい。' },
      { kind: 'decor', x: 11, y: 30, sprite: 'boat', solid: true },
      { kind: 'decor', x: 23, y: 31, sprite: 'boat', solid: true },
      { kind: 'decor', x: 35, y: 30, sprite: 'boat', solid: true },
      { kind: 'decor', x: 5, y: 33, sprite: 'buoy', solid: true },
      { kind: 'decor', x: 27, y: 33, sprite: 'buoy', solid: true },
      { kind: 'decor', x: 39, y: 32, sprite: 'buoy', solid: true },
      { kind: 'npc', id: 'raika', x: 38, y: 10, sprite: 'raika', facing: 'down', move: 'still', hideIf: 'minato_wh_cleared', script: raikaOutside },
      { kind: 'npc', x: 3, y: 11, sprite: 'sailor', move: 'look', script: byClear(
        'ようこそ ミナトしへ！ ……と いいたいが\nいまは ヨイヤミだんの せいで おおさわぎさ。',
        'ようこそ ミナトしへ！\nうみと ひかりの みなとまちだよ。') },
      { kind: 'npc', x: 9, y: 12, sprite: 'woman', move: 'wander', text: 'でんきタイプは みずや ひこうに つよいの。\nでも じめんタイプには まったく きかないのよ。' },
      { kind: 'npc', x: 17, y: 15, sprite: 'boy', move: 'wander', script: byClear(
        'あやしい ひとたちが みなとの そうこに\nはいって いくのを みたよ！',
        'ヨイヤミだんを おいはらったんだって？\nすっげー！ かっこいい！') },
      { kind: 'npc', x: 21, y: 17, sprite: 'oldwoman', move: 'look', text: 'みなみの シオサイじまには おおきな とうだいが\nあるの。 よるの うみを まもって くれるのよ。' },
      { kind: 'npc', x: 3, y: 27, sprite: 'worker', move: 'look', script: byClear(
        'たいへんだ！ ヨイヤミだんに\nそうこを のっとられちまった！',
        'たすかったぜ！ にもつも ぶじだった！\nあんた たいした トレーナーだな。') },
      { kind: 'npc', x: 5, y: 27, sprite: 'worker', move: 'look', script: byClear(
        'そうこの まえに みはりが いるんだ。\nおれたちじゃ ちかづけねえ……',
        'しごと さいかいだ！\nさあ にもつを はこぶぞ！') },
      { kind: 'npc', x: 21, y: 32, sprite: 'fisher', facing: 'down', move: 'still', text: 'うみの モンスターを つかまえたいなら\nうしおボードで おきに でるんだな。' },
      { kind: 'npc', x: 28, y: 26, sprite: 'sailor', move: 'look', script: async (s) => {
        if (!s.flag('minato_wh_cleared')) await s.say('ていでんで シオサイじま いきの ふねが\nうごかないんだ。 こまったなあ……');
        else if (!s.flag(FLAGS.gotTideBoard)) await s.say('でんきは もどったけど ふねは あしたまで\nまんいんだってさ。 ついてないなあ。');
        else await s.say('うしおボードか！ それなら みなみの しまにも\nじぶんの ちからで いけるな！');
      } },
      { kind: 'trainer', x: 10, y: 26, trainer: 'minato_grunt', sprite: 'grunt_m', facing: 'left', sight: 2, hideIf: 'minato_wh_cleared' },
      item(41, 3, 'drop_l', 'item_minato_1', { hidden: true }),
      item(41, 19, 'repel_m', 'item_minato_2', { hidden: true }),
    ],
    edges: { w: { to: 'route4', offset: 10 }, s: { to: 'sea_route5', offset: 0 } },
    encounters: ENC.minato,
  },
  healHouse('minato_heal', 'ミナトし いこいのいえ', { to: 'minato', x: 6, y: 10 }, [
    { kind: 'npc', x: 8, y: 6, sprite: 'sailor', move: 'look', text: 'しまの いこいのいえも おなじ つくりなんだ。\nどこでも あんしんして やすめるぞ。' },
  ]),
  shopHouse('minato_shop', 'ミナトの よろずや', { to: 'minato', x: 13, y: 10 }, shopStock, shopMore, [
    { kind: 'npc', x: 6, y: 5, sprite: 'lass', move: 'look', text: 'しれんの あかしが ふえると いい カプセルを\nうって もらえるのよ。 たのしみ！' },
    heldVendor('minato', 7, 5),
  ]),
  smallHouse('minato_house1', 'ふなだいくの いえ', { to: 'minato', x: 20, y: 10 }, [
    { kind: 'npc', x: 3, y: 3, sprite: 'worker', facing: 'down', move: 'still', script: async (s) => {
      const N = 'ふなだいく ゲンゾウ';
      if (s.flag(FLAGS.gotTideBoard)) {
        await s.say('わしの ボードの のりごこちは どうじゃ？\nなみの うえも すいすいじゃろう！', N);
        return;
      }
      await s.say('わしは うしおボードを つくっとる ふなだいくじゃ。', N);
      await s.say('できたての ボードは ライカに あずけてある。\nしれんを こえた もの だけが つかえる きまりでな。', N);
    } },
    { kind: 'npc', x: 6, y: 5, sprite: 'boy', move: 'wander', text: 'ボードが あれば うみの うえを すすめるんだ。\nはやく おおきく なって のりたいなあ！' },
  ]),
  smallHouse('minato_apt', 'ミナト マンション', { to: 'minato', x: 27, y: 10 }, [
    { kind: 'npc', x: 2, y: 4, sprite: 'oldman', facing: 'right', move: 'still', script: relearnScript },
    { kind: 'npc', x: 6, y: 3, sprite: 'woman', facing: 'down', move: 'look', script: async (s) => {
      await giftOnce(s, 'gift_minato_apt', 'tm26', [
        'あら いらっしゃい。 わたし きれいな ものが すきなの。',
        'この まきもの、 にじいろが きれいでしょ？\nあなたに あげるわ。',
      ], 'にじいろのとばりは 5ターンの あいだ とくしゅな\nこうげきを よわめる わざ。 ながい たたかいに やくだつわ。');
    } },
  ], 'a'),
  smallHouse('minato_house2', 'ミナトの いえ', { to: 'minato', x: 6, y: 19 }, [
    { kind: 'npc', x: 3, y: 3, sprite: 'girl', move: 'wander', text: 'でんきタイプの モンスターって かわいいよね！\nでも さわると ビリッと するの。' },
    { kind: 'npc', x: 6, y: 4, sprite: 'woman', facing: 'left', move: 'look', text: 'ミナトの しれんは ゆかの スイッチで\nでんきの ゲートを きりかえて すすむそうよ。' },
  ], 'b'),
  smallHouse('minato_office', 'ミナト かいうん', { to: 'minato', x: 31, y: 20 }, [
    { kind: 'npc', x: 4, y: 3, sprite: 'sailor', facing: 'down', move: 'still', script: async (s) => {
      const N = 'せんちょう';
      if (!s.flag('minato_wh_cleared')) {
        await s.say('ヨイヤミだんめ…… ていでんで ふねが\nぜんぶ とまって しまったよ。', N);
        return;
      }
      await giftOnce(s, 'gift_minato_office', 'luck_coin', [
        'でんきが もどった！ きみの おかげだ。',
        'おれいに これを もって いきなさい。\nふなのりの おまもりだ。',
      ], 'きんうんのこばんを もたせると しょうぶで\nもらえる おかねが ふえるんだ。', N);
    } },
    { kind: 'npc', x: 6, y: 5, sprite: 'woman', move: 'wander', text: 'ここは ミナト かいうん。 しまと しまを むすぶ\nふねを だしているの。' },
  ], 'a'),

  {
    id: 'minato_warehouse', name: 'ミナトこう そうこ', theme: 'indoor', bgm: 'hq', indoor: true,
    rows: [
      '||||||||||||||||||',
      '||||||||||||||||||',
      '|ffffffffffffffff|',
      '|ffffffffffffffff|',
      '|ffffffffffffffff|',
      '|ffffffffffffffff|',
      '|ffffffffffffffff|',
      '|ffffffffffffffff|',
      '|ffffffffffffffff|',
      '|ffffffffffffffff|',
      '|ffffffffffffffff|',
      '|ffffffffffffffff|',
      '|ffffffffmfffffff|',
      '||||||||||||||||||',
    ],
    objects: [
      ...[1, 2, 3, 4, 5, 6, 12, 13, 14, 15, 16].map((x) => ({ kind: 'decor' as const, x, y: 5, sprite: 'crate', solid: true })),
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((x) => ({ kind: 'decor' as const, x, y: 8, sprite: x % 4 === 1 ? 'barrel' : 'crate', solid: true })),
      { kind: 'decor', x: 1, y: 2, sprite: 'crate', solid: true },
      { kind: 'decor', x: 2, y: 2, sprite: 'crate', solid: true },
      { kind: 'decor', x: 1, y: 3, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 5, y: 2, sprite: 'crate', solid: true },
      { kind: 'decor', x: 6, y: 2, sprite: 'crate', solid: true },
      { kind: 'decor', x: 12, y: 2, sprite: 'crate', solid: true },
      { kind: 'decor', x: 13, y: 2, sprite: 'crate', solid: true },
      { kind: 'decor', x: 1, y: 10, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 1, y: 11, sprite: 'crate', solid: true },
      { kind: 'decor', x: 2, y: 11, sprite: 'crate', solid: true },
      { kind: 'decor', x: 9, y: 2, sprite: 'rune_stone', solid: true, text: 'あおく ひかる もじが きざまれた いし……\nシオサイじまで ほりだされた ものらしい。' },
      { kind: 'npc', id: 'tsumuji', x: 9, y: 3, sprite: 'tsumuji', facing: 'down', move: 'still', hideIf: 'minato_wh_cleared', text: 'ひゅ〜♪' },
      { kind: 'npc', id: 'raika', x: 9, y: 11, sprite: 'raika', facing: 'up', move: 'still', showIf: 'minato_raika_never', text: '……' },
      { kind: 'npc', x: 16, y: 2, sprite: 'worker', facing: 'left', move: 'still', script: hostage },
      { kind: 'trainer', x: 13, y: 9, trainer: 'wh_grunt1', sprite: 'grunt_f', facing: 'right', sight: 3, hideIf: 'minato_wh_cleared' },
      { kind: 'trainer', x: 16, y: 7, trainer: 'wh_grunt2', sprite: 'grunt_m', facing: 'left', sight: 4, hideIf: 'minato_wh_cleared' },
      { kind: 'trigger', x: 7, y: 5, w: 5, h: 1, hideIf: 'minato_wh_cleared', script: tsumujiEvent },
      item(1, 9, 'drop_m', 'item_minato_wh_1'),
      item(1, 4, 'x_spa', 'item_minato_wh_2', { hidden: true }),
    ],
    warps: [{ x: 9, y: 12, to: 'minato', tx: 8, ty: 26, facing: 'down' }],
  },

  {
    id: 'trial4', name: 'いかずちの しれん', theme: 'indoor', bgm: 'trial', indoor: true,
    rows: [
      '||||||||||||||||||||',
      '||||||||||||||||||||',
      '|tttttttttttttttttt|',
      '|tttttttttttttttttt|',
      '|tttttttttttttttttt|',
      '|tttttttttttttttttt|',
      '|tttttttttttttttttt|',
      '|||||||||||||||t||||',
      '|tttttttttttttttttt|',
      '|tttttttttttttttttt|',
      '|tttttttttttttttttt|',
      '||||t|||||||||||||||',
      '|tttttttttttttttttt|',
      '|tttttttttttttttttt|',
      '|tttttttttttttttttt|',
      '|tttttttttmtttttttt|',
      '||||||||||||||||||||',
    ],
    objects: [
      { kind: 'sign', x: 12, y: 14, text: 'いかずちの しれん\nゆかの スイッチで でんきの ゲートが きりかわる！', style: 'board' },
      { kind: 'decor', x: 4, y: 11, sprite: 'machine', solid: true, hideIf: 't4_sw', text: 'でんきの ゲート。\nビリビリ して とおれない！' },
      { kind: 'decor', x: 15, y: 7, sprite: 'machine', solid: true, showIf: 't4_sw', text: 'でんきの ゲート。\nビリビリ して とおれない！' },
      { kind: 'decor', x: 17, y: 13, sprite: 'rug' },
      { kind: 'decor', x: 17, y: 9, sprite: 'rug' },
      { kind: 'trigger', x: 17, y: 13, script: switchT4 },
      { kind: 'trigger', x: 17, y: 9, script: switchT4 },
      { kind: 'decor', x: 2, y: 2, sprite: 'machine', solid: true, text: 'おおきな はつでんき。 ひかりが ピカピカ。' },
      { kind: 'decor', x: 17, y: 2, sprite: 'machine', solid: true, text: 'おおきな はつでんき。 ひかりが ピカピカ。' },
      { kind: 'decor', x: 5, y: 2, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 14, y: 2, sprite: 'lamp', solid: true },
      { kind: 'trainer', x: 6, y: 12, trainer: 'trial4_1', sprite: 'worker', facing: 'down', sight: 3 },
      { kind: 'trainer', x: 9, y: 8, trainer: 'trial4_2', sprite: 'scientist', facing: 'down', sight: 2 },
      { kind: 'trainer', x: 13, y: 10, trainer: 'trial4_3', sprite: 'worker', facing: 'up', sight: 2 },
      { kind: 'npc', x: 9, y: 3, sprite: 'raika', facing: 'down', move: 'still', script: raikaTrial },
    ],
    warps: [{ x: 10, y: 15, to: 'minato', tx: 38, ty: 10, facing: 'down' }],
  },
];
