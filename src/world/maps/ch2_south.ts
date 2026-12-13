/**
 * 2 章の南の海: 5ばんすいどう → シオサイ島（とうだい・試練5 みず ナギサ）。
 * シオサイの北の水道は試練5 を越えるまで あらなみで進めない（6ばんすいどうへ）。
 */
import type { MapDef, Script } from '../types';
import { FLAGS } from '../story';
import { HEAL_ENTRY, healHouse, HOUSE_ENTRY, SHOP_ENTRY, shopHouse, smallHouse } from './common';
import { heldVendor } from './vendors';
import { giftOnce, item, pushBack } from './ch2_util';
import { ENC } from './ch2_enc';

const NAGISA = 'ナギサ';
const KEEPER = 'とうだいもりの ミサゴ';

/** とうだいもりが かぜのはねを くれる（試練5 のあと） */
const giveFeather: Script = async (s) => {
  await s.say('あなたが ナギサの しれんを こえた\nトレーナーね。 まって いたのよ。', KEEPER);
  await s.say('この はねを もって いきなさい。\nとうだいに すむ かぜの とりの はねよ。', KEEPER);
  await s.give('wind_feather');
  s.set(FLAGS.gotWindFeather);
  await s.say('かぜのはねを つかえば いちど いった まちへ\nひとっとびで もどれるわ。', KEEPER);
  await s.say('おそとで バッグから つかってね。\nたびの ぶじを いのって いるわ。', KEEPER);
};

const keeperOutside: Script = async (s) => {
  if (s.flag(FLAGS.gotWindFeather)) return;
  s.faceToPlayer('keeper');
  await giveFeather(s);
  await s.say('さて、 とうだいに もどらなくちゃ。\nよるの うみを てらさないとね。', KEEPER);
  await s.fadeOut();
  s.hide('keeper');
  await s.fadeIn();
};

const keeperInside: Script = async (s) => {
  if (!s.flag(FLAGS.gotWindFeather) && s.flag('trial5_done')) { await giveFeather(s); return; }
  if (s.flag(FLAGS.gotWindFeather)) {
    await s.say('かぜのはねは べんりでしょう？\nとうだいの あかりが いつも まって いるわ。', KEEPER);
    return;
  }
  await s.say('ここは シオサイの とうだい。\nよるの うみを てらして ふねを まもるのよ。', KEEPER);
  await s.say('ナギサの しれんを こえたら また おいで。\nあなたに わたしたい ものが あるの。', KEEPER);
};

const roughWaves: Script = async (s) => {
  await pushBack(s, 'd', 'なみが あらくて これいじょう すすめない！\n（しれんを こえれば のりかたが わかるかも）');
};

/** うずしお: 同じ部屋の べつの プールへ 流される */
const swirl = (x: number, y: number): Script => async (s) => {
  s.sfx('run');
  await s.say('ザザーッ！ うずしおに のみこまれた！');
  await s.warp('trial5', x, y);
};

const nagisaTrial: Script = async (s) => {
  if (s.flag('trial5_done')) {
    await s.say('きたの うみの あらなみも いまの あなたなら\nのりこえられるはずよ。', NAGISA);
    return;
  }
  await s.say('ようこそ うしおの しれんへ。\nうずしおの まよいみち、 よく ぬけて きたわね。', NAGISA);
  await s.say('しずかな うみほど ふかく つよいの。\nさあ、 おしよせる なみを うけとめて。', NAGISA);
  if (!(await s.battle('leader_nagisa'))) return;
  await s.say('あなたの ながれは\nだれにも せきとめられないわ。', NAGISA);
  await s.badge('b5');
  await s.say('{player}は ナギサから\n「うしおの あかし」を もらった！');
  s.set('trial5_done');
  await s.say('それと これを。 わたしの すきな わざよ。', NAGISA);
  await s.give('tm07');
  await s.say('おおなみざぶんは おおきな なみで\nあいてを まるごと のみこむ わざよ。', NAGISA);
  await s.say('きたの すいどうの あらなみも いまなら こえられる。\nその さきに ホムラじまが あるわ。', NAGISA);
  await s.say('そうそう、 とうだいの ミサゴさんが\nあなたを まって いたわよ。', NAGISA);
  await s.warp('trial5', 10, 17, 'down');
};

export const MAPS: MapDef[] = [
  {
    id: 'sea_route5', name: '5ばんすいどう', theme: 'sea', bgm: 'sea',
    rows: [
      'XX~~wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww~~XX',
      'XX~~wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XXss~~~~~~~~~~~~~~~~~~~~~~oo~~~~~~~~~~~~~~XX',
      'XXsss~~~~~~~~~~~~~~~wwwwww~~~~~~~~~~~~~~~~XX',
      'XXsTss~~~~~sss~~~~~~wwwwww~~~~~~~~~~~~~~~~XX',
      'XXTTss~~~~ssYsss~~~~wwwwww~~~~~~~~~~~~~~~~XX',
      'XXTT"ss~~~sYsss~~~~~wwwwww~~~~~~~~~~~~~~~~XX',
      'XXTT""ss~~~~sso~~~~~wwwwww~~~~~~~~~~~~~~~~XX',
      'XXTT""ss~~~~ss~~~~~~~~~~~~~~~~oo~~~~~~~~~~XX',
      'XXT"""s~~~~~~~~~~~~~~~~~~~~~~~~o~~~~~~~~~~XX',
      'XXT""ss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XXTsss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XX',
      'XXss~~~~~~~~~~~~~~~~~ssss~~~~~~~~~~~~oo~~~XX',
      'XXs~~~~~oo~~~~~~~~~ssssYsss~~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~sssTT"""ss~~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~ssYT""""""ss~~~~~~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~sssT""o"""ss~~~~wwwwwwww~~~',
      'XX~~~~~~~~~~~~~~~~ssTT"""""ss~~~~wwwwwwww~~~',
      'XX~~~~~~~~~~~~o~~~~sssTT"""s~~~~~wwwwwwww~~~',
      'XX~~~~~~~~~~~~~~~~~~ssssTTss~~~~~wwwwwwww~~~',
      'XXs~~~~~~~~~~~~~~~~~~sss~ss~~~~~~wwwwwwww~~~',
      'XXss~~~~~~~~~~~~~~~~~~ss~~~~~~~~~~~~~~~~~~~~',
      'XXsYs~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~oo~~~',
      'XXsss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      'XXss"s~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      'XXsT""s~~~~~~oo~~~~~~~~~~~~~~~~~sss~~~~~~~~~',
      'XXsT""ss~~~~~~~~~~~~~~~~~~~~~~~sssss~~~~~~~~',
      'XXsTTsss~~~~~~ssss~~~~~~~~~~~~~ssYss~~~~~~~~',
      'XXsTTTss~~~~~~~sss~~~~o~~~~~~~~~sss~~~~~~~~~',
      'XXssssss~~~~~~~~~~~~~~~o~~~~~~~~~~~~~~~~~~~~',
      'XXXXXXXXXo~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      'XX~~~~~~wwwwwwwwwww~~~~~wwwwwww~~~~~~~~~~~~~',
      'XX~~~~~~wwwwwwwwwww~~~~~wwwwwww~~~o~~~~~~~XX',
      'XX~~~~~~wwwwwwwwwww~oo~~wwwwwww~~~~oo~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~o~~~~~~~XX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    ],
    objects: [
      { kind: 'sign', x: 21, y: 14, text: '5ばんすいどう\nきた ミナトし ／ ひがし シオサイじま', style: 'post' },
      { kind: 'sign', x: 33, y: 27, text: 'この さき シオサイじま\nとうだいが めじるし', style: 'post' },
      { kind: 'decor', x: 17, y: 29, sprite: 'shell' },
      { kind: 'decor', x: 15, y: 30, sprite: 'shell' },
      { kind: 'decor', x: 20, y: 3, sprite: 'buoy', solid: true },
      { kind: 'decor', x: 33, y: 8, sprite: 'buoy', solid: true },
      { kind: 'decor', x: 30, y: 25, sprite: 'buoy', solid: true },
      { kind: 'trainer', x: 8, y: 4, trainer: 'sr5_swim1', sprite: 'swimmer_m', facing: 'down', sight: 3 },
      { kind: 'trainer', x: 13, y: 8, trainer: 'sr5_sailor', sprite: 'sailor', facing: 'right', sight: 3 },
      { kind: 'trainer', x: 30, y: 14, trainer: 'sr5_swim2', sprite: 'swimmer_f', facing: 'left', sight: 4 },
      { kind: 'trainer', x: 27, y: 19, trainer: 'sr5_fisher', sprite: 'fisher', facing: 'right', sight: 4 },
      { kind: 'trainer', x: 12, y: 24, trainer: 'sr5_swim3', sprite: 'swimmer_m', facing: 'right', sight: 3 },
      { kind: 'symbol', x: 34, y: 35, species: 'shimakujira', level: 43, flag: 'sym_shimakujira',
        text: 'うみに うかぶ ちいさな しまが…… いきを している！？' },
      item(23, 17, 'tm06', 'item_sea_route5_1'),
      item(12, 6, 'drop_l', 'item_sea_route5_2', { hidden: true }),
      item(6, 9, 'cure_all', 'item_sea_route5_3'),
      item(16, 29, 'revive', 'item_sea_route5_4', { hidden: true }),
      item(2, 31, 'high_capsule', 'item_sea_route5_5'),
      item(34, 29, 'pp_drop', 'item_sea_route5_6', { hidden: true }),
      item(5, 12, 'amaoto_rock', 'item_sea_route5_7'),
    ],
    edges: { n: { to: 'minato', offset: 0 }, e: { to: 'shiosai', offset: -14 } },
    encounters: ENC.sea_route5,
  },

  {
    id: 'shiosai', name: 'シオサイじま', theme: 'beach', bgm: 'island', fly: { x: 12, y: 11 }, townMap: { x: 0.78, y: 0.82 },
    rows: [
      'XXXXXXXXXXXXXXXX~wwwwww~XXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXX~wwwwww~XXXXXXXXXXXXXXXX',
      'XXTTTTTTTTTTTTTT~wwwwww~TTTTTTTTTTTTTTXX',
      'XXTYTYTYTYTYTYTo~~~~~~~~oTTTTTssssssssXX',
      '~~XX~~~ssssYsYso~~~~~~~~osssssssssssssXX',
      '~~~~~~~~sYssssssssss==ssssssssssssssssXX',
      '~~~~~~~~ssssssssssss==ssssssssssssssYsXX',
      'wwww~~~~ssssssssssss==ssssssssssssssssXX',
      'wwww~~~~~sssssssssss==ssssssssssssssssXX',
      'wwww~~~~~sssssssssss==ssssssssssssssssXX',
      'wwww~~~~~sssssssssss==ssssssssYssssssoXX',
      'wwwwbbbbb=======================sssssoXX',
      'wwwwbbbbb=======================ssssssXX',
      'wwww~~~~~sssssssssss==ssssssssssssssssXX',
      'wwww~~~~~sssssssssss==ssssssssssssssYsXX',
      'wwww~~~~~sssssssss*s==s*sssssssssssssYXX',
      'wwww~~~~ssssssssss*s==s*ssssssssssssssXX',
      '~~~~~~~~sYssssssssss==ssssssssssssssssXX',
      '~~~~~~~~ssYsssssssss==ssssssssssssssssXX',
      '~~~~~~~ssYssssssssss==ssssssssssssssssXX',
      'XXssssssssssssssssss==sssssYsssssYssssXX',
      'XXssssssssssYsssssss==ssssssssssssssssXX',
      'XXsss""""sssssssssss==ssssssssssssssssXX',
      'XXss""""""ssssssssss==ssssssssssssssssXX',
      'XXss"""""""sssssssss==sss"""""ssssssssXX',
      'XXsss""""""sssssssss==ss"""""""sssssssXX',
      'XXssss""""ssssssssss==ss""""""ssssssssXX',
      'XXssssssssssssssssss==sss""""sssssssssXX',
      'XXssssssssssssssssss==ssssssssssssssssXX',
      'XX~~~~~~~~~sssssssssssssssssss~~~~~~~~XX',
      'XX~~~~~~~~~~~~~~~~~~~~~~~~~~o~~~~~~~~~XX',
      'XX~~~~~~~~~~~~oo~~~~~~~~~~~~~~~~~o~~~~XX',
      'XXwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwXX',
      'XXwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    ],
    objects: [
      { kind: 'building', x: 9, y: 6, sprite: 'heal', to: 'shiosai_heal', ...HEAL_ENTRY },
      { kind: 'building', x: 24, y: 6, sprite: 'shop', to: 'shiosai_shop', ...SHOP_ENTRY },
      { kind: 'building', x: 33, y: 3, sprite: 'lighthouse', to: 'shiosai_lighthouse', tx: 4, ty: 7 },
      { kind: 'building', x: 11, y: 14, sprite: 'trial', to: 'trial5', tx: 10, ty: 18 },
      { kind: 'building', x: 24, y: 14, sprite: 'house_yellow', to: 'shiosai_house1', ...HOUSE_ENTRY },
      { kind: 'building', x: 30, y: 14, sprite: 'house_blue', to: 'shiosai_house2', ...HOUSE_ENTRY },
      { kind: 'building', x: 14, y: 24, sprite: 'tent', to: 'shiosai_hut', ...HOUSE_ENTRY },
      { kind: 'sign', x: 19, y: 10, text: 'シオサイじま\nしおさいと とうだいの しま', style: 'post' },
      { kind: 'sign', x: 19, y: 19, text: 'シオサイの しれん\nぬし ナギサ ― しずかなる うしお', style: 'board' },
      { kind: 'decor', x: 7, y: 9, sprite: 'boat', solid: true },
      { kind: 'decor', x: 6, y: 14, sprite: 'boat', solid: true },
      { kind: 'decor', x: 3, y: 5, sprite: 'buoy', solid: true },
      { kind: 'decor', x: 5, y: 27, sprite: 'shell' },
      { kind: 'decor', x: 12, y: 28, sprite: 'shell' },
      { kind: 'decor', x: 28, y: 28, sprite: 'shell' },
      { kind: 'decor', x: 17, y: 8, sprite: 'bench', solid: true },
      { kind: 'decor', x: 23, y: 11, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 18, y: 13, sprite: 'lamp', solid: true },
      { kind: 'npc', x: 9, y: 13, sprite: 'sailor', facing: 'left', move: 'look', text: 'ようこそ シオサイじまへ！\nボードで きたのか？ たいした もんだ！' },
      { kind: 'npc', x: 19, y: 5, sprite: 'oldman', facing: 'up', move: 'look', script: async (s) => {
        if (s.flag('trial5_done')) await s.say('おお、 なみが おまえさんを みとめたようじゃ。\nきたへ すすめば ホムラじまじゃよ。');
        else await s.say('きたの すいどうは なみが あらくての。\nナギサの しれんを こえた ものしか とおれん。');
      } },
      { kind: 'npc', x: 16, y: 22, sprite: 'girl', move: 'wander', text: 'すなはまの くさむらには\nホラフキが かくれてるの。 ほんとだよ！' },
      { kind: 'npc', x: 22, y: 29, sprite: 'fisher', facing: 'down', move: 'still', text: 'みなみの うみには こじまくらいの\nおおきな モンスターが いるって うわさだ。' },
      { kind: 'npc', x: 29, y: 12, sprite: 'woman', move: 'wander', text: 'とうだいの ミサゴさんは もの しりなの。\nこまったら たずねて みて。' },
      { kind: 'npc', id: 'keeper', x: 16, y: 20, sprite: 'oldwoman', facing: 'left', move: 'still', showIf: 'trial5_done', hideIf: FLAGS.gotWindFeather, script: keeperOutside },
      { kind: 'trainer', x: 8, y: 21, trainer: 'shiosai_1', sprite: 'swimmer_m', facing: 'down', sight: 3 },
      { kind: 'trainer', x: 31, y: 25, trainer: 'shiosai_2', sprite: 'lass', facing: 'left', sight: 4 },
      // ダブル（きょうだい。どちらに 見つかっても しょうぶ）
      { kind: 'trainer', x: 35, y: 23, trainer: 'shiosai_pair', sprite: 'swimmer_f', facing: 'left', sight: 4 },
      { kind: 'trainer', x: 35, y: 24, trainer: 'shiosai_pair', id: 'trainer_shiosai_pair_2', sprite: 'swimmer_m', facing: 'left', sight: 4,
        after: 'ねえちゃんの さくせん、 まけると\nいつも ぼくの せいに されるんだ……' },
      { kind: 'trigger', x: 16, y: 2, w: 8, h: 1, hideIf: 'trial5_done', script: roughWaves },
      item(36, 4, 'pp_drop', 'item_shiosai_1', { hidden: true }),
      item(2, 26, 'drop_l', 'item_shiosai_2'),
      item(36, 28, 'revive', 'item_shiosai_3', { hidden: true }),
      item(37, 21, 'dive_capsule', 'item_shiosai_4', { count: 2 }),
    ],
    edges: { w: { to: 'sea_route5', offset: 14 }, n: { to: 'sea_route6', offset: -6 } },
    encounters: ENC.shiosai,
  },
  healHouse('shiosai_heal', 'シオサイじま いこいのいえ', { to: 'shiosai', x: 12, y: 11 }, [
    { kind: 'npc', x: 8, y: 6, sprite: 'swimmer_f', move: 'look', text: 'およいだ あとは ここで ひとやすみ。\nモンスターも わたしも げんき いっぱい！' },
  ]),
  shopHouse('shiosai_shop', 'シオサイの よろずや', { to: 'shiosai', x: 26, y: 10 },
    ['capsule', 'good_capsule', 'net_capsule', 'dive_capsule', 'drop_m', 'drop_l', 'cure_par', 'cure_psn', 'cure_all', 'revive', 'repel_m'],
    [{ badges: 5, items: ['high_capsule', 'repel_l'] }, { badges: 6, items: ['drop_max'] }], [
      { kind: 'npc', x: 6, y: 5, sprite: 'sailor', move: 'look', text: 'もぐりカプセルは うみの モンスターに\nよく きくんだ。 ふなのりの ひつじゅひん！' },
      heldVendor('shiosai', 7, 5),
    ]),
  smallHouse('shiosai_house1', 'シオサイの いえ', { to: 'shiosai', x: 26, y: 18 }, [
    { kind: 'npc', x: 3, y: 3, sprite: 'woman', move: 'look', text: 'ナギサさんの しれんは うずしお。\nどの うずに のるかで いきさきが かわるの。' },
    { kind: 'npc', x: 6, y: 5, sprite: 'boy', move: 'wander', text: 'ナギサさんって おこると こわいんだよ。\nうみみたいに しずかに おこるんだ。' },
  ], 'a'),
  smallHouse('shiosai_house2', 'りょうしの いえ', { to: 'shiosai', x: 32, y: 18 }, [
    { kind: 'npc', x: 6, y: 3, sprite: 'oldwoman', facing: 'down', move: 'still', script: async (s) => {
      await giftOnce(s, 'gift_shiosai_house2', 'full_berry', [
        'まあまあ、 とおくから よく きたねえ。',
        'うちの にわで とれた きのみだよ。\nもって おいき。',
      ], 'たっぷりのみを もたせて おくと\nピンチの ときに たべて くれるよ。', 'りょうしの おばあさん', 2);
    } },
    { kind: 'npc', x: 3, y: 4, sprite: 'fisher', move: 'look', text: 'ホムラじまの ほうの うみが\nこのごろ やけに あったかいんだ。' },
  ], 'b'),
  smallHouse('shiosai_hut', 'うみの いえ', { to: 'shiosai', x: 16, y: 27 }, [
    { kind: 'npc', x: 3, y: 3, sprite: 'swimmer_m', move: 'look', text: 'むかし むかし、 おおきな クジラの せなかに\nサンゴが はえて できたのが この しまなんだって。' },
    { kind: 'npc', x: 6, y: 4, sprite: 'swimmer_f', move: 'look', text: 'その クジラは いまも みなみの うみを\nただよって いるらしいわ。 ロマンよね！' },
  ], 'b'),
  {
    id: 'shiosai_lighthouse', name: 'シオサイの とうだい', theme: 'indoor', bgm: 'home', indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|fffmffff|',
      '||||||||||',
    ],
    objects: [
      { kind: 'decor', x: 4, y: 2, sprite: 'machine', solid: true, text: 'とうだいの おおきな あかり。\nあたたかい ひかりが ゆっくり まわっている。' },
      { kind: 'decor', x: 1, y: 2, sprite: 'bookshelf', solid: true, text: 'ふねと うみの ほんが ぎっしり。' },
      { kind: 'decor', x: 2, y: 2, sprite: 'bookshelf', solid: true },
      { kind: 'decor', x: 8, y: 2, sprite: 'plant', solid: true },
      { kind: 'decor', x: 7, y: 5, sprite: 'table', solid: true },
      { kind: 'decor', x: 8, y: 5, sprite: 'chair', solid: true },
      { kind: 'decor', x: 2, y: 5, sprite: 'rug' },
      { kind: 'npc', x: 6, y: 3, sprite: 'oldwoman', facing: 'down', move: 'still', script: keeperInside },
    ],
    warps: [{ x: 4, y: 7, to: 'shiosai', tx: 34, ty: 10, facing: 'down' }],
  },

  {
    id: 'trial5', name: 'うしおの しれん', theme: 'indoor', bgm: 'trial', indoor: true,
    rows: [
      '||||||||||||||||||||||',
      '||||||||||||||||||||||',
      '|tttttttttttttttttttt|',
      '|tttttttttttttttttttt|',
      '|ooooooooo~~ooooooooo|',
      '|~~~~~~~~~~~~~~~~~~~~|',
      '|~~~~~~~~~~~~~~~w~~~~|',
      '|~~~~~~~~~~~~~~~~~~~~|',
      '|oooooooooooooooooooo|',
      '|~~~~~~~~~oo~~~~~~~~~|',
      '|~~~~~~w~~oo~~w~~~~~~|',
      '|~~w~~~~~~oo~~~~~~w~~|',
      '|oooooooooooooooooooo|',
      '|~~~~~~~~~~~~~~~~~~~~|',
      '|~~~w~~~~~~~~~~~~w~~~|',
      '|~~~~~~~~~~~~~~~~~~~~|',
      '|tttttttttttttttttttt|',
      '|tttttttttttttttttttt|',
      '|tttttttttmtttttttttt|',
      '||||||||||||||||||||||',
    ],
    objects: [
      { kind: 'sign', x: 3, y: 16, text: 'うしおの しれん\nブイの うずしおに のると べつの プールへ！', style: 'board' },
      { kind: 'decor', x: 2, y: 2, sprite: 'shell' },
      { kind: 'decor', x: 19, y: 2, sprite: 'shell' },
      { kind: 'decor', x: 5, y: 2, sprite: 'statue', solid: true },
      { kind: 'decor', x: 15, y: 2, sprite: 'statue', solid: true },
      { kind: 'decor', x: 1, y: 17, sprite: 'plant', solid: true },
      { kind: 'decor', x: 20, y: 17, sprite: 'plant', solid: true },
      // うずしお（A: 入口のプール / B: 左 / C: 右 / D: いちばん奥）。ブイが めじるし
      ...([[4, 14], [17, 14], [7, 10], [3, 11], [14, 10], [18, 11], [16, 6]] as const).map(([x, y]) => ({ kind: 'decor' as const, x, y, sprite: 'buoy' })),
      { kind: 'trigger', x: 4, y: 14, script: swirl(2, 9) },
      { kind: 'trigger', x: 17, y: 14, script: swirl(19, 9) },
      { kind: 'trigger', x: 7, y: 10, script: swirl(10, 15) },
      { kind: 'trigger', x: 3, y: 11, script: swirl(12, 11) },
      { kind: 'trigger', x: 14, y: 10, script: swirl(13, 6) },
      { kind: 'trigger', x: 18, y: 11, script: swirl(10, 15) },
      { kind: 'trigger', x: 16, y: 6, script: swirl(10, 15) },
      { kind: 'trainer', x: 14, y: 13, trainer: 'trial5_1', sprite: 'swimmer_m', facing: 'down', sight: 2 },
      { kind: 'trainer', x: 5, y: 9, trainer: 'trial5_2', sprite: 'swimmer_f', facing: 'left', sight: 3 },
      { kind: 'trainer', x: 16, y: 9, trainer: 'trial5_3', sprite: 'swimmer_m', facing: 'right', sight: 3 },
      item(20, 16, 'drop_l', 'item_trial5_1'),
      { kind: 'npc', x: 10, y: 2, sprite: 'nagisa', facing: 'down', move: 'still', script: nagisaTrial },
    ],
    warps: [{ x: 10, y: 18, to: 'shiosai', tx: 15, ty: 20, facing: 'down' }],
  },
];
