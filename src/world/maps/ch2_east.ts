/**
 * 2 章の東の海: 6ばんすいどう → ホムラ島（火山のヨイヤミ団基地・試練6 ほのお カガリ）。
 * 基地で幹部シグレを倒すと FLAGS.volcanoBaseCleared。試練6 のあと 北西の水道から 7ばんすいどう（3 章）へ。
 */
import type { MapDef, MapObj, Script } from '../types';
import { FLAGS } from '../story';
import { HEAL_ENTRY, healHouse, HOUSE_ENTRY, SHOP_ENTRY, shopHouse, smallHouse } from './common';
import { heldVendor } from './vendors';
import { comeTo, giftOnce, item } from './ch2_util';
import { ENC } from './ch2_enc';

const KAGARI = 'カガリ';
const SHIGURE = 'シグレ';

const kagariOutside: Script = async (s) => {
  if (s.flag('homura_met_kagari')) {
    await s.say('かざんの ほらあなは まちの きた、\nホムラやまの なかほどだ。 たのんだぜ！', KAGARI);
    return;
  }
  await s.say('おう、 しれんの ちょうせんしゃか！\n……わりいが いまは それどころじゃねえ。', KAGARI);
  await s.say('ヨイヤミだんの れんちゅうが かざんの ほらあなに\nいすわって やまの ねつを すいとってやがる。', KAGARI);
  await s.say('おかげで かじばの ろの ひが よわって\nしれんの やかたも つかえねえんだ。', KAGARI);
  await s.say('おれは まちを まもらなきゃ ならねえ。\nあいつらを おいだして くれねえか！', KAGARI);
  s.set('homura_met_kagari');
};

const dockSailor: Script = async (s) => {
  if (s.flag('trial6_done')) {
    await s.say('ふねは どかしたぜ！ この さきが\nツキミヤへ つづく 7ばんすいどうだ。');
    return;
  }
  await s.say('この さきは ツキミヤへ つづく うみ。\nいまは かざんばいが ふって あぶないんだ。');
  await s.say('カガリさんの しれんを こえた ものなら\nとおして やっても いいんだがな。');
};

/** 1F の あいことばパネル */
const panel: Script = async (s) => {
  if (s.flag('base_gate_open')) { await s.say('「ゲート かいほう ちゅう」'); return; }
  await s.say('「あいことばを どうぞ」\nパネルが あかく ひかっている。');
  const i = await s.choose('あいことばは？', ['あおい うみ', 'あかい つき', 'しろい くも']);
  if (i === 1) {
    s.sfx('confirm');
    s.set('base_gate_open');
    await s.shake(20);
    await s.say('「あいことば かくにん」\nにもつの バリケードが どいた！');
  } else if (i >= 0) {
    s.sfx('cancel');
    await s.say('ブブーッ！\n「あいことばが ちがいます」');
  }
};

/** 2F: シグレ戦 → 基地を止める */
const shigureEvent: Script = async (s) => {
  if (s.flag(FLAGS.volcanoBaseCleared)) return;
  s.bgm('hq');
  await s.exclaim('shigure');
  await comeTo(s, 'shigure', 15, 11);
  await s.say('あら、 ツムジが いってた こどもね。\nわたしは ヨイヤミだん かんぶの シグレ。', SHIGURE);
  await s.say('この きかいで かざんの ねつを\nあおい いしに ためこんで いるの。', SHIGURE);
  await s.say('ユウナギさまの ためよ。\nじゃまを するなら…… かさを ひらく じかんね。', SHIGURE);
  if (!(await s.battle('shigure1'))) { s.restoreBgm(); return; }
  await s.say('いいわ、 ここは ひきあげて あげる。', SHIGURE);
  await s.say('いしの ちからは もう じゅうぶん ためたもの。\nつぎは ツキミヤで あいましょう。', SHIGURE);
  await s.fadeOut();
  s.hide('shigure');
  s.hide('trainer_base_grunt4');
  s.set(FLAGS.volcanoBaseCleared);
  s.restoreBgm();
  await s.fadeIn();
  await s.say('シグレたちは いしを もって さって いった……');
  await s.shake(30);
  await s.say('ゴゴゴ…… きかいが とまり\nかざんの うなりが しずまって いく。');
  await s.say('おくの ようがんの へやから\nなにかの けはいが する……');
};

const enzanText = 'ようがんの なかから おおきな せなかが\nもりあがった！ かこうを せおった モンスターだ！';

/** 試練6 の ひばち。ひがし → にし → まんなか の じゅんに ともす */
const brazier = (which: 'e' | 'w' | 'c'): Script => async (s) => {
  if (s.flag('t6_open')) { await s.say('ひばちの ほのおが あかあかと もえている。'); return; }
  const fail = async () => {
    s.set('t6_e', false);
    s.set('t6_w', false);
    s.sfx('cancel');
    await s.say('ひが ふっと きえて しまった……\n（ともす じゅんばんが ちがうようだ）');
  };
  if (which === 'e') {
    if (s.flag('t6_e')) { await s.say('ひがしの ひばちは もえている。'); return; }
    if (s.flag('t6_w')) { await fail(); return; }
    s.set('t6_e'); s.sfx('confirm');
    await s.say('ひがしの ひばちに ひを ともした！');
  } else if (which === 'w') {
    if (s.flag('t6_w')) { await s.say('にしの ひばちは もえている。'); return; }
    if (!s.flag('t6_e')) { await fail(); return; }
    s.set('t6_w'); s.sfx('confirm');
    await s.say('にしの ひばちに ひを ともした！');
  } else {
    if (!(s.flag('t6_e') && s.flag('t6_w'))) { await fail(); return; }
    s.set('t6_open'); s.sfx('confirm');
    await s.say('まんなかの ひばちに ひを ともした！');
    await s.shake(30);
    await s.say('ゴゴゴ……\nおくの いわの とびらが ひらいた！');
  }
};

/** ひばち 1 つ（ともる前は たきぎ、ともったら ちょうちん） */
const brazierAt = (x: number, y: number, which: 'e' | 'w' | 'c'): MapObj[] => {
  const flag = which === 'e' ? 't6_e' : which === 'w' ? 't6_w' : 't6_open';
  return [
    { kind: 'decor', x, y, sprite: 'firewood', solid: true, hideIf: flag, script: brazier(which) },
    { kind: 'decor', x, y, sprite: 'lantern', solid: true, showIf: flag, script: brazier(which) },
  ];
};

const kagariTrial: Script = async (s) => {
  if (s.flag('trial6_done')) {
    await s.say('ツキミヤへの ふねは どかして おいたぜ。\nおまえの ほのお、 もっと でかく しな！', KAGARI);
    return;
  }
  await s.say('よく きた！ かざんを しずめて くれた\nおんじんでも しょうぶは てかげん しねえ！', KAGARI);
  await s.say('てつは あつい うちに うて！\nおまえの こころも きたえて やる！', KAGARI);
  if (!(await s.battle('leader_kagari'))) return;
  await s.say('……っかー！ ひさしぶりに\nむねの ろに ひが ついたぜ！', KAGARI);
  await s.badge('b6');
  await s.say('{player}は カガリから\n「ほむらの あかし」を もらった！');
  s.set('trial6_done');
  await s.say('こいつも もってけ！ おれの じまんの わざだ。', KAGARI);
  await s.give('tm04');
  await s.say('ほむらいぶきは まっすぐ もえる ほのおの いき。\nやけどを させる ことも あるぜ。', KAGARI);
  await s.say('きたにしの すいどうの ふねも どかすよう\nいって おいた。 その さきは ツキミヤだ。', KAGARI);
  await s.say('ヨイヤミだんの やつら、 ツキミヤで なにか\nたくらんでる らしい。 きを つけて いけよ！', KAGARI);
  await s.warp('trial6', 11, 16, 'down');
};

export const MAPS: MapDef[] = [
  {
    id: 'sea_route6', name: '6ばんすいどう', theme: 'sea', bgm: 'sea',
    rows: [
      'XXXXXX~wwwwwwwwww~XXXXXXXXXXXXXXXXXX',
      'XXXXXX~wwwwwwwwww~XXXXXXXXXXXXXXXXXX',
      'XXXXXX~~~~~~~~~~~~XXXXooo~~~~~~~~~XX',
      'XXXXo~~~~~~~~~~~~~XXXoo~~~~~~~~~~~XX',
      'XXXo~~~~~~~~~~~~~~XXo~~~~~~~~~~o~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~oo~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~oo~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~sss~~~~~~~~~~~~~~~~~~~~oo~~~~~XX',
      'XX~ss""ss~wwwwwwwww~~~~~~~~~o~~~~~XX',
      'XX~s""""s~wwwwwwwww~~~~~~~~~~~~~~~XX',
      'XX~s"T""sswwwwwwwww~~~~~~~~~~~~~~~XX',
      'XX~ss""ss~wwwwwwwww~~~~~~~~~~~~~~~XX',
      'XX~~ssss~~wwwwwwwww~~~~~~~~~~~~~~~~~',
      'XX~~~~~~~~wwwwwwwww~~~~~~~~~~~~~~~~~',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      'XX~~~~~~~~~~~~~~~~~~~~~ssss~~~~~~~~~',
      'XX~~~~~~~~~~~~~~~~~~~~ssYsss~~~~~~~~',
      'XX~~~~~~~~~~~~~~~~~~~sss""sss~~~~~~~',
      'XX~~~~~~~oo~~~~~~~~~sss""""ss~~~~~~~',
      'XX~~~~~~~~~~~~~~~~~~ssT""""ss~~~~~~~',
      'XX~~~~~~~~~~~~~~~~~~~sss""ss~~~~~~~~',
      'XX~~~~~~~~~~~~~~~~~~~~sssss~~~~~~~~~',
      'XX~~~oo~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      'XX~~~~o~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      'XX~~~~~~~~~~~~~oo~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~o~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~oo~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~wwwwwwwww~~~~~~~~~oo~~XX',
      'XX~~~ssss~~~wwwwwwwww~~~~~~~~~~~~~XX',
      'XX~~ssYss~~~wwwwwwwww~~~~~wwwwwww~XX',
      'XX~~ssss~~~~wwwwwwwww~~~~~wwwwwww~XX',
      'XX~~~~~~~~~~wwwwwwwww~~~~~wwwwwww~XX',
      'XX~~~~~~~~~~wwwwwwwww~~~~~wwwwwww~XX',
      'XX~~~~~~~~~~wwwwwwwww~~~~~wwwwwww~XX',
      'XX~~~~~~~~~~~~~~~~~~~~sssswwwwwww~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~ssswwwwwww~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~wwwwwww~XX',
      'XX~~~~~~oo~~~~~~~~~~~~~~~~wwwwwww~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~oo~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~o~~~~~~~~~~~~oo~sss~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~ssss~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~ss~~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XXXXXXXXXX~~~~~~~~XXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXX~~~~~~~~XXXXXXXXXXXXXXXXXX',
    ],
    objects: [
      { kind: 'sign', x: 4, y: 33, text: '6ばんすいどう\nきた ユキミじま ／ ひがし ホムラじま', style: 'post' },
      { kind: 'decor', x: 12, y: 25, sprite: 'buoy', solid: true },
      { kind: 'decor', x: 26, y: 12, sprite: 'buoy', solid: true },
      { kind: 'decor', x: 20, y: 41, sprite: 'buoy', solid: true },
      { kind: 'decor', x: 6, y: 13, sprite: 'rune_stone', solid: true, text: 'きりに つつまれた いしぶみ。\n「ほのおの しまと こおりの しま ふたつの えん」' },
      { kind: 'trainer', x: 9, y: 6, trainer: 'sr6_swim1', sprite: 'swimmer_f', facing: 'down', sight: 3 },
      { kind: 'trainer', x: 8, y: 12, trainer: 'sr6_mystic', sprite: 'mystic', facing: 'right', sight: 2 },
      { kind: 'trainer', x: 25, y: 18, trainer: 'sr6_ace', sprite: 'ace_m', facing: 'down', sight: 2 },
      { kind: 'trainer', x: 8, y: 32, trainer: 'sr6_sailor', sprite: 'sailor', facing: 'right', sight: 4 },
      { kind: 'trainer', x: 23, y: 37, trainer: 'sr6_fisher', sprite: 'fisher', facing: 'left', sight: 4 },
      { kind: 'trainer', x: 17, y: 22, trainer: 'sr6_swim2', sprite: 'swimmer_m', facing: 'right', sight: 4 },
      item(4, 10, 'x_spd', 'item_sea_route6_1', { hidden: true }),
      item(24, 21, 'tm29', 'item_sea_route6_2'),
      item(5, 31, 'drop_l', 'item_sea_route6_3'),
      item(30, 45, 'revive', 'item_sea_route6_4', { hidden: true }),
      item(24, 38, 'high_capsule', 'item_sea_route6_5', { count: 2 }),
    ],
    edges: { s: { to: 'shiosai', offset: 6 }, e: { to: 'homura', offset: 4 }, n: { to: 'yukimi', offset: 8 } },
    encounters: ENC.sea_route6,
  },

  {
    id: 'homura', name: 'ホムラじま', theme: 'volcano', bgm: 'volcano', fly: { x: 13, y: 20 }, townMap: { x: 0.90, y: 0.56 },
    rows: [
      'XXX~~~XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXX~~~XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXX~~~XXXXXXXXaaaaaaaaaaaaaaaaLLLLLLaaaaXXXX',
      'XXX~~~XXXXXXXXooaaaaaaaaaaaaaaXLLLLLXaaaXXXX',
      'XXX~~~XXXXXXXXoaaaaaaaaaaaoaaaXXLLLXaaaaaaXX',
      'XXX~~~XXXXXXXXaaaaaaaaaaaaaaaaXXXLXXaaaoaaXX',
      'XXX~~~XXXXXXaaaaaaaaaaaaaaaaaaaaaLaaaaaaaaXX',
      'XXXo~oXXXXXXaaaaaaaaoaaaaaaaaaaaaLaaaaaaaaXX',
      'XXX~~~ssssXXaaaaaaaaaaaaaaaaaaaaaLaaaaaaaaXX',
      'XXX~~~bsssXXaaaaaaaaaaaaaaaaaaaaLLLaaaaaaaXX',
      'XXX~~~bsssTTaaaaoaaaaaaaaaaaaaaaaLaaaaaaaaXX',
      'XXX~~~~sssTTaaaaaaaaaoaaaaaaaaaaaLaaaaoaaaXX',
      'XXX~~~~sssTTaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaXX',
      'XX~~~~~ssXXXXXvvvvvvvvvX==XXXXXXXXXXXXXXXXXX',
      'XX~~~~~ssT..............==TT........TTTTTTXX',
      'XX~~~~~ss.......T.....T.==..........TTTTTTXX',
      'XX~~~~~ss...............==..........TTTTTTXX',
      'XX~~~~~ss...............==..........TTTTTTXX',
      '~~~~~~~ss...............==..........TTTTTTXX',
      '~~~~~~~ss...............==..........TTTTTTXX',
      '~~~~~~~ss...............==..........TTTTTTXX',
      '~~~~~~~ss...............==..........TTTTTTXX',
      '~~~~~~~ss=================================XX',
      '~~~~~~~ss=================================XX',
      '~~~~~~~ss...............==...........aaTTTXX',
      '~~~~~~~ssT..............==...ooooo...aaTTTXX',
      '~~~~~~~ss...............==...o~~~o..*aaTTTXX',
      '~~~~~~~ss...............==...o~~~o..*aaaaaXX',
      '~~~~~~~ss...............==...ooooo...aaaaaXX',
      '~~~~~~~ss...............==...........aaaaaXX',
      'XX~~~~~ss...............==...........aaaaaXX',
      'XX~~~~~ss.....**....**..==...........aaaaaXX',
      'XX~~~~~ss.T...........T.==...........aaaaaXX',
      'XX~~~~~ss...............==...........aaaaaXX',
      'XX~~~~~ss...............==................XX',
      'XX~~~~~~~TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTXX',
      'XX~~~~~~~TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTXX',
      'XX~~~~~~~TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    ],
    objects: [
      { kind: 'building', x: 10, y: 15, sprite: 'heal', to: 'homura_heal', ...HEAL_ENTRY },
      { kind: 'building', x: 17, y: 16, sprite: 'shop', to: 'homura_shop', ...SHOP_ENTRY },
      { kind: 'building', x: 28, y: 15, sprite: 'trial', to: 'trial6', tx: 11, ty: 17 },
      { kind: 'building', x: 11, y: 26, sprite: 'house_red', to: 'homura_house1', ...HOUSE_ENTRY },
      { kind: 'building', x: 17, y: 26, sprite: 'house_green', to: 'homura_house2', ...HOUSE_ENTRY },
      { kind: 'building', x: 33, y: 30, sprite: 'cabin', to: 'homura_smithy', ...HOUSE_ENTRY },
      { kind: 'building', x: 28, y: 9, sprite: 'cave_mouth', to: 'volcano_base_1f', tx: 14, ty: 22 },
      { kind: 'sign', x: 9, y: 21, text: 'ホムラじま\nひの やまと かじの しま', style: 'post' },
      { kind: 'sign', x: 27, y: 21, text: 'ホムラの しれん\nぬし カガリ ― もえる てつの こころ', style: 'board' },
      { kind: 'sign', x: 23, y: 12, text: 'ホムラやま\nようがんに ちかづかないこと！', style: 'post' },
      { kind: 'sign', x: 28, y: 24, text: 'ホムラ おんせん\n（いまは ゆが あつすぎて はいれません）', style: 'post' },
      { kind: 'decor', x: 4, y: 7, sprite: 'boat', solid: true, hideIf: 'trial6_done' },
      { kind: 'decor', x: 9, y: 9, sprite: 'anchor', solid: true },
      { kind: 'decor', x: 37, y: 30, sprite: 'firewood', solid: true },
      { kind: 'decor', x: 32, y: 31, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 32, y: 33, sprite: 'pickaxe_rack', solid: true },
      { kind: 'decor', x: 16, y: 21, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 23, y: 24, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 15, y: 13, sprite: 'boulder', solid: true },
      { kind: 'decor', x: 35, y: 3, sprite: 'boulder', solid: true },
      { kind: 'npc', id: 'kagari', x: 32, y: 21, sprite: 'kagari', facing: 'down', move: 'still', hideIf: FLAGS.volcanoBaseCleared, script: kagariOutside },
      { kind: 'npc', id: 'boatman', x: 4, y: 7, sprite: 'sailor', facing: 'down', move: 'still', hideIf: 'trial6_done', script: dockSailor },
      { kind: 'npc', x: 7, y: 9, sprite: 'fisher', facing: 'left', move: 'look', text: 'すいどうの ふねは みはりの ふねさ。\nカガリさんの いうことしか きかないんだ。' },
      { kind: 'npc', x: 27, y: 26, sprite: 'oldwoman', facing: 'right', move: 'look', script: async (s) => {
        if (s.flag(FLAGS.volcanoBaseCleared)) await s.say('かざんが しずまって ゆかげんも\nちょうど よく なって きたよ。');
        else await s.say('かざんが あばれて おんせんが\nにえたぎって しまったんだよ。 やれやれ。');
      } },
      { kind: 'npc', x: 21, y: 25, sprite: 'boy', move: 'wander', text: 'カガリさんは かたなも なべも つくれる\nすごい かじやなんだ！' },
      { kind: 'npc', x: 34, y: 24, sprite: 'worker', move: 'look', script: async (s) => {
        if (s.flag(FLAGS.volcanoBaseCleared)) await s.say('ろの ひが もどった！\nこれで しごとが できるぜ！');
        else await s.say('ろの ひが よわくて てつが うてねえ。\nかざんの ほうで なにか おきてるんだ。');
      } },
      { kind: 'npc', x: 8, y: 27, sprite: 'fisher', facing: 'left', move: 'still', text: 'ここから にしへ いけば 6ばんすいどう。\nきたへ のぼれば ユキミじまだ。' },
      { kind: 'trainer', x: 18, y: 6, trainer: 'homura_hiker', sprite: 'hiker', facing: 'down', sight: 4 },
      { kind: 'trainer', x: 37, y: 8, trainer: 'homura_sci', sprite: 'scientist', facing: 'left', sight: 3 },
      item(39, 3, 'sun_stone', 'item_homura_1'),
      item(12, 7, 'tm18', 'item_homura_2'),
      item(22, 2, 'drop_l', 'item_homura_3', { hidden: true }),
      item(41, 28, 'clear_berry', 'item_homura_4', { hidden: true }),
      item(41, 33, 'charm_fire', 'item_homura_5'),
    ],
    warps: [
      { x: 3, y: 0, to: 'sea_route7', entry: 'from_homura', tx: 0, ty: 0 },
      { x: 4, y: 0, to: 'sea_route7', entry: 'from_homura', tx: 0, ty: 0 },
      { x: 5, y: 0, to: 'sea_route7', entry: 'from_homura', tx: 0, ty: 0 },
    ],
    edges: { w: { to: 'sea_route6', offset: -4 } },
    entries: { from_route7: { x: 4, y: 1, facing: 'down' } },
    encounters: ENC.homura,
  },
  healHouse('homura_heal', 'ホムラじま いこいのいえ', { to: 'homura', x: 13, y: 20 }, [
    { kind: 'npc', x: 8, y: 6, sprite: 'hiker', move: 'look', text: 'みずの わざは ほのおに よく きくぞ。\nいわや じめんの わざも たのもしい。' },
  ]),
  shopHouse('homura_shop', 'ホムラの よろずや', { to: 'homura', x: 19, y: 20 },
    ['good_capsule', 'high_capsule', 'dusk_capsule', 'drop_m', 'drop_l', 'cure_brn', 'cure_frz', 'cure_all', 'revive', 'repel_l', 'x_def', 'x_spd'],
    [{ badges: 6, items: ['drop_max', 'quick_capsule'] }], [
      { kind: 'npc', x: 6, y: 5, sprite: 'woman', move: 'look', text: 'やけどなおしは ホムラの ひつじゅひん。\nおんせんでも やけどするのよ。 ほんとよ。' },
      heldVendor('homura', 7, 5),
    ]),
  smallHouse('homura_house1', 'ホムラの いえ', { to: 'homura', x: 13, y: 30 }, [
    { kind: 'npc', x: 3, y: 3, sprite: 'woman', move: 'look', text: 'かざんの ほらあなに ヨイヤミだんが\nすみついてから やまが ずっと うなってるの。' },
    { kind: 'npc', x: 6, y: 5, sprite: 'girl', move: 'wander', text: 'ほらあなの おくには あいことばで ひらく\nとびらが あるんだって。 ひみつきち みたい！' },
  ], 'a'),
  smallHouse('homura_house2', 'ホムラの いえ', { to: 'homura', x: 19, y: 30 }, [
    { kind: 'npc', x: 6, y: 3, sprite: 'oldman', facing: 'down', move: 'still', script: async (s) => {
      await giftOnce(s, 'gift_homura_house2', 'clear_berry', [
        'ほっほ、 よう きなすった。\nかざんの ふもとで そだてた きのみじゃ。',
      ], 'すっきりのみは どくや やけどを\nすぐに なおして くれるんじゃ。', 'ごいんきょ', 2);
    } },
    { kind: 'npc', x: 3, y: 4, sprite: 'boy', move: 'look', text: 'かざんの ふかい ところには やまを しずめる\nモンスターが ねむってるって じいちゃんが いってた。' },
  ], 'b'),
  smallHouse('homura_smithy', 'カガリの かじば', { to: 'homura', x: 35, y: 34 }, [
    { kind: 'npc', x: 3, y: 3, sprite: 'worker', facing: 'down', move: 'still', script: async (s) => {
      if (!s.flag('trial6_done')) {
        await s.say('おれは カガリさんの でし。\nろの ひが もどれば しれんも ひらくんだが……', 'でし');
        return;
      }
      await giftOnce(s, 'gift_homura_smithy', 'spike_helmet', [
        'ししょうに かったんだって！？ すげえ！',
        'これ、 おれが はじめて うった かぶと。\nおいわいに もって いって くれ！',
      ], 'とげとげかぶとを もたせると さわった あいてが\nけがを するんだ。', 'でし');
    } },
    { kind: 'decor', x: 6, y: 3, sprite: 'stove', solid: true, text: 'まっかに やけた ろ。 すごい ねつだ。' },
  ], 'b'),

  {
    id: 'volcano_base_1f', name: 'ホムラやま ひみつきち', theme: 'volcano', bgm: 'hq', rate: 0.05, roofed: true,
    rows: [
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXaaaaaaaaaaaaaaaaaaXaaaaaXXX',
      'XXXaaaaaaaaaaaaaaaaaaXaa^aaXXX',
      'XXXaaaaaaaaaaaaaaaaaaXaaaaaXXX',
      'XXXaaoaaXXXXXXaaXXXXXXXaaaXXXX',
      'XXXaaaaaXXXXXXaaXXXXXXXaaaXXXX',
      'XXXaaaaaXLLXXXaaXXXLLXXaaaXXXX',
      'XXXaaaaaXLLaaaaaaaaLLXXoaaXXXX',
      'XXXaaaoaXLLaaaaaaaaLLXXaaaXXXX',
      'XXXaaaaaXLLaaaaaaaaLLXXaaoXXXX',
      'XXXaaaaaXLLaaaaaaaaLLXXaaaXXXX',
      'XXXaaaaaXLLXXXXXXXXLLXXaaaXXXX',
      'XXXaaaaaaaaaaaaaaaaaaaaaaaaXXX',
      'XXXaaaaaaaaaaaaaaaaaaaaaaaaXXX',
      'XXXaaaaaaaaaaaaaaaaaaaaaaaaXXX',
      'XXXXXXXXXXXXaaaaaaXXXXXXXXXXXX',
      'XXXXXXXXXXXXaaaaaaXXXXXXXXXXXX',
      'XXXXXXXXXXXXaaaaaaXXXXXXXXXXXX',
      'XXXXXXXXXXXXaaaaaaXXXXXXXXXXXX',
      'XXXXXXXXXXXXaaaaaaXXXXXXXXXXXX',
      'XXXXXXXXXXXXaaaaaaXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXaaXXXXXXXXXXXXXX',
    ],
    objects: [
      ...[23, 24, 25].map((x) => ({ kind: 'decor' as const, x, y: 6, sprite: 'crate', solid: true, hideIf: 'base_gate_open', text: 'にもつの バリケード。\nびくとも しない。' })),
      { kind: 'decor', x: 23, y: 8, sprite: 'machine', solid: true, script: panel },
      { kind: 'decor', x: 12, y: 9, sprite: 'desk', solid: true, text: 'メモが おいてある。\n「きょうの あいことばは あかい つき」' },
      { kind: 'decor', x: 17, y: 9, sprite: 'pc', solid: true, text: 'がめんに かざんの ずが うつっている。\n「ねつ きゅうしゅう ちゅう」' },
      { kind: 'decor', x: 4, y: 3, sprite: 'machine', solid: true },
      { kind: 'decor', x: 7, y: 3, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 20, y: 3, sprite: 'crate', solid: true },
      { kind: 'decor', x: 3, y: 16, sprite: 'crate', solid: true },
      { kind: 'decor', x: 26, y: 14, sprite: 'barrel', solid: true },
      { kind: 'trainer', x: 13, y: 18, trainer: 'base_grunt1', sprite: 'grunt_m', facing: 'down', sight: 4, hideIf: FLAGS.volcanoBaseCleared },
      { kind: 'trainer', x: 16, y: 10, trainer: 'base_grunt2', sprite: 'grunt_f', facing: 'left', sight: 3, hideIf: FLAGS.volcanoBaseCleared },
      { kind: 'trainer', x: 5, y: 8, trainer: 'base_sci', sprite: 'scientist', facing: 'down', sight: 4, hideIf: FLAGS.volcanoBaseCleared },
      { kind: 'trainer', x: 24, y: 13, trainer: 'base_grunt3', sprite: 'grunt_m', facing: 'down', sight: 2, hideIf: FLAGS.volcanoBaseCleared },
      item(3, 13, 'tm05', 'item_volcano_base_1', { hidden: true }),
      item(26, 16, 'drop_l', 'item_volcano_base_2'),
      item(18, 12, 'revive', 'item_volcano_base_3'),
      item(25, 7, 'kagerou_rock', 'item_volcano_base_7'),
    ],
    warps: [
      { x: 14, y: 23, to: 'homura', tx: 29, ty: 12, facing: 'down' },
      { x: 15, y: 23, to: 'homura', tx: 29, ty: 12, facing: 'down' },
      { x: 24, y: 4, to: 'volcano_base_2f', tx: 23, ty: 19, facing: 'left' },
    ],
    encounters: ENC.volcano_base,
  },
  {
    id: 'volcano_base_2f', name: 'ホムラやま ひみつきち', theme: 'volcano', bgm: 'hq', rate: 0.05, roofed: true,
    rows: [
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXaaaaXXXX',
      'XXXaaaaaaaaaaaaaaaaLLLaaaaLXXX',
      'XXXaaaaaaaaaaaaaaaaaaaaaaaLXXX',
      'XXXaaaaaaaaaaaaaaaaLLLaaaaLXXX',
      'XXXaaaaaaaaaaaaaaaaLLLaaaaLXXX',
      'XXXaaaaXXXXXaaaaaaaLLLLLLLLXXX',
      'XXXaaaaXXXXXaaaaaaaXXLLLLLLXXX',
      'XXXaoaaXXXXXaaaaaaaXXLLLLLLXXX',
      'XXXaaaaXXXXXaaaaaaaXXLLLLLLXXX',
      'XXXaaaaXXXXXaaaaaaaXXLLLLLLXXX',
      'XXXaaaaXXXXXaaaaaaaXXLLLLLLXXX',
      'XXXaaoaXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXaaaaXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXaaaaXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXaaaaaaaaaaaaaaaaaaaaaaaaXXX',
      'XXXaaaaaoaaaaaaoaaaaaaaaaaaXXX',
      'XXXaaaaaaaaaaaaaaaaaaaaaaaaXXX',
      'XXXXXXXXXXXXXXXXXXXXaaaa^aaXXX',
      'XXXXXXXXXXXXXXXXXXXXaaaaaaaXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    ],
    objects: [
      { kind: 'decor', x: 19, y: 4, sprite: 'machine', solid: true, hideIf: FLAGS.volcanoBaseCleared, text: 'ヨイヤミだんの そうちが みちを ふさいでいる。' },
      { kind: 'decor', x: 15, y: 12, sprite: 'machine', solid: true, script: async (s) => {
        if (s.flag(FLAGS.volcanoBaseCleared)) await s.say('おおきな きかいは とまっている。');
        else await s.say('おおきな きかいが ゴウンゴウンと\nかざんの ねつを すいあげている！');
      } },
      { kind: 'decor', x: 13, y: 12, sprite: 'machine', solid: true },
      { kind: 'decor', x: 17, y: 12, sprite: 'machine', solid: true },
      { kind: 'decor', x: 3, y: 3, sprite: 'crate', solid: true },
      { kind: 'decor', x: 18, y: 16, sprite: 'barrel', solid: true },
      { kind: 'npc', id: 'shigure', x: 15, y: 11, sprite: 'shigure', facing: 'up', move: 'still', hideIf: FLAGS.volcanoBaseCleared, text: '……' },
      { kind: 'trigger', x: 12, y: 9, w: 7, h: 1, hideIf: FLAGS.volcanoBaseCleared, script: shigureEvent },
      { kind: 'trainer', x: 6, y: 10, trainer: 'base_grunt4', sprite: 'grunt_f', facing: 'left', sight: 3, hideIf: FLAGS.volcanoBaseCleared },
      { kind: 'symbol', x: 24, y: 3, species: 'enzan', level: 52, flag: 'sym_enzan', text: enzanText },
      item(22, 6, 'charm_fire', 'item_volcano_base_4'),
      item(3, 18, 'drop_l', 'item_volcano_base_5', { hidden: true }),
      item(18, 3, 'cure_all', 'item_volcano_base_6'),
    ],
    warps: [{ x: 24, y: 19, to: 'volcano_base_1f', tx: 24, ty: 5, facing: 'down' }],
    encounters: ENC.volcano_base,
  },

  {
    id: 'trial6', name: 'ほむらの しれん', theme: 'volcano', bgm: 'trial', indoor: true,
    rows: [
      'XXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXX',
      'XXLLLLaaaaaaaaaaLLLLXX',
      'XXLLLLaaaaaaaaaaLLLLXX',
      'XXLLLLaaaaaaaaaaLLLLXX',
      'XXLLLLLLLLLaLLLLLLLLXX',
      'XXaaaaaaaaaaaaaaaaaaXX',
      'XXaaaaaaaaaaaaaaaaaaXX',
      'XXaaaaaaaaaaaaaaaaaaXX',
      'XXaaaaaaaaaaaaaaaaaaXX',
      'XXaaaaaaaaaaaaaaaaaaXX',
      'XXLLLLLaaaaaaaaLLLLLXX',
      'XXLLLLLaaaaaaaaLLLLLXX',
      'XXaaaaaaaLLLLaaaaaaaXX',
      'XXaaaaaaaaaaaaaaaaaaXX',
      'XXaaaaaaaaaaaaaaaaaaXX',
      'XXaaaaaaaaaaaaaaaaaaXX',
      'XXaaaaaaaaamaaaaaaaaXX',
      'XXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXX',
    ],
    objects: [
      { kind: 'sign', x: 9, y: 16, text: 'ほむらの いしぶみ\n「ひは ひがしより のぼり にしへ しずむ」', style: 'board' },
      { kind: 'sign', x: 13, y: 16, text: 'ほむらの いしぶみ\n「さいごに まんなかの こころに ひを ともせ」', style: 'board' },
      ...brazierAt(17, 7, 'e'),
      ...brazierAt(4, 7, 'w'),
      ...brazierAt(11, 8, 'c'),
      { kind: 'decor', x: 11, y: 5, sprite: 'boulder', solid: true, hideIf: 't6_open', text: 'おおきな いわの とびら。\nびくとも しない。' },
      { kind: 'decor', x: 7, y: 2, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 14, y: 2, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 3, y: 17, sprite: 'pickaxe_rack', solid: true },
      { kind: 'decor', x: 18, y: 17, sprite: 'firewood', solid: true },
      { kind: 'trainer', x: 5, y: 15, trainer: 'trial6_1', sprite: 'worker', facing: 'right', sight: 3 },
      { kind: 'trainer', x: 16, y: 14, trainer: 'trial6_2', sprite: 'worker', facing: 'left', sight: 3 },
      { kind: 'trainer', x: 8, y: 7, trainer: 'trial6_3', sprite: 'lass', facing: 'right', sight: 2 },
      { kind: 'npc', x: 11, y: 2, sprite: 'kagari', facing: 'down', move: 'still', script: kagariTrial },
    ],
    warps: [{ x: 11, y: 17, to: 'homura', tx: 32, ty: 21, facing: 'down' }],
  },
];
