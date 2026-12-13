/**
 * 7ばんすいどう: ホムラ島（第2章）から うしおボードで北西へ。ふたつの小島・さんばし・しずんだ柱。
 * 北の浜から道を上がると 古都ツキミヤ。
 */
import type { MapDef } from '../types';
import { HOUSE_ENTRY, smallHouse } from './common';
import { rowWarps, colWarps } from './ch3_util';
import { ENC } from './ch3_enc';

export const SEA_MAPS: MapDef[] = [
  {
    id: 'sea_route7', name: '7ばんすいどう', theme: 'sea', bgm: 'sea',
    rows: [
      'TTTTTTT===TTTTTTTTTTTT~~~~~~~~~~~~~~wwww',
      'TTTTTT,===,TTTTTTTTTTT~~~~~~~~~~~wwwwwww',
      'TTTT..,===.""..,*.TTTT~~~~~~~~~~~wwwwwww',
      'TTT""".===""".....TTTT~~~~~~~~~~sss~~~~~',
      'TTT""".==="""......TTT~~~~~~~~~ssoss~~~~',
      'TTT""".==="......*.sTT~~~~~~~~~ss""ss~~~',
      'TTT""".===........ss~~~~~~~~~~~so""Ys~~~',
      'TT.""".=========sss~~~~~~~~~~~~~ssss~~~~',
      'TT.s""ssssssssssYs~~~~~~~~~~~~~~~~~~~~~~',
      'TT.ssssssssYsssss~~~~~~~~~~~~~~~~~~~~~~~',
      'TT.sssssssssssssbbbbbbbb~~oo~~~~~~~~~o~~',
      'TTssYssssssss~~~bbbbbbbb~~~~~~~~~~~~o~~~',
      'TTssssssss~~~~~~~~~~~~bb~~~~~oo~~~~~~~~~',
      'TTsssss~~~~~~~~~~~~~~~bboo~~~~o~~~~~~~~~',
      'TTYss~~~~~~~~~~~~~~~~~bb~~~~~~~~~~~~~~~~',
      'TTss~~~~~~~~~oo~~~~~~~bb~~~~~~~~oo~~~~~~',
      'TTs~~~~~~~~~~~o~~~~~~ssss~~~~~~~~o~~~~~~',
      'TT~~~~~~~~~~~~~~~~~sssYsssss~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~ss"""sssYsss~~~~~~~~~~',
      '~~~~o~~~ss~~~~~~~~s"""""ss"""ss~~~oo~~~~',
      '~~~o~~~ssos~~~~~~~s""""ssss""sY~~~~~~ooo',
      '~~~~~~~sYss~~~~~~~sYs""ss""""ss~~~~ooooo',
      '~~~~~~~~ss~~~~~~~~~sssssss""soo~~~~ooooo',
      '~~~~~~~~~~~~~~~~~~~~ssYsssss~~~~~~~ooooo',
      'TTs~~~~~~~~~~~~~o~~~~~sss~~~~~~~~~~ooooo',
      'TTsss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      'TssYss~~~~~~~~~~~R~~R~~~~~~~~~~~~~~~~~~~',
      'Tsss"ss~~~~~~oo~~ssR~~~~~~~~~~~~~~~~~~~~',
      'Tss""ss~~~~~~~o~Rsss~~~~~oo~~~~~~~~~~~~~',
      'TYsssss~~~~~~~~~~~R~~~~~~~o~~~~~~~~~~~~~',
      'TTsss~~~~~~~~wwwwwwwwww~~~~~~~~~~~~ooooo',
      'TTs~~~~~~wwwwwwwwwwwwwwwwwwwww~oo~~ooooo',
      '~~~~~~~~~wwwwwwwwwwwwwwwwwwwww~~~~~ooooo',
      '~~~~~~~~~wwwwwwwwwwwwwwwwwwwww~~~~~ooooo',
      '~~~~~~~~~wwwwwwwwwwwwwwwwwwwwwwwwww~oooo',
      '~~~~~~~~~wwwwwwwwwwwwwwwwwwwwwwwwww~oooo',
    ],
    objects: [
      { kind: 'building', x: 13, y: 3, sprite: 'cabin', to: 'sea7_hut', ...HOUSE_ENTRY },
      { kind: 'sign', x: 10, y: 2, text: '7ばんすいどう\nきた: こと ツキミヤ', style: 'post' },
      { kind: 'sign', x: 15, y: 9, text: 'さんばし\nふたごの こじまへ つづく', style: 'post' },
      { kind: 'decor', x: 14, y: 8, sprite: 'boat', solid: true, text: 'ふるい こぶね。 そこに すこし みずが たまっている。' },
      { kind: 'decor', x: 24, y: 9, sprite: 'buoy' },
      { kind: 'decor', x: 26, y: 16, sprite: 'buoy' },
      { kind: 'decor', x: 18, y: 26, sprite: 'ruin_broken', solid: true, text: 'うみに しずんだ ふるい はしらの かけら。\nルーンの もじが うっすら のこっている。' },
      // 浜の人
      { kind: 'npc', x: 12, y: 9, sprite: 'fisher', facing: 'down', move: 'look', text: 'ツキミヤの しれんは ゴーストタイプじゃ。\nノーマルと かくとうの わざは すりぬけるぞ。' },
      { kind: 'npc', x: 5, y: 12, sprite: 'swimmer_f', facing: 'right', move: 'wander', text: 'きたの みちを のぼれば こと ツキミヤ。\nよるの ちょうちんが とっても きれいなの！' },
      { kind: 'npc', x: 3, y: 9, sprite: 'oldwoman', facing: 'down', move: 'look', text: 'ここらの うみには むかしの はしらが\nしずんでおる。 そらの はしの なごりじゃと。' },
      // トレーナー
      { kind: 'trainer', x: 17, y: 10, trainer: 'sea7_sailor', sprite: 'sailor', facing: 'left', sight: 4 },
      { kind: 'trainer', x: 23, y: 13, trainer: 'sea7_fisher1', sprite: 'fisher', facing: 'up', sight: 3 },
      { kind: 'trainer', x: 33, y: 27, trainer: 'sea7_swim1', sprite: 'swimmer_m', facing: 'right', sight: 2 },
      { kind: 'trainer', x: 27, y: 15, trainer: 'sea7_swim2', sprite: 'swimmer_f', facing: 'down', sight: 2 },
      { kind: 'trainer', x: 11, y: 19, trainer: 'sea7_swim3', sprite: 'swimmer_m', facing: 'left', sight: 2 },
      { kind: 'trainer', x: 21, y: 22, trainer: 'sea7_fisher2', sprite: 'fisher', facing: 'right', sight: 4 },
      { kind: 'trainer', x: 4, y: 26, trainer: 'sea7_ace', sprite: 'ace_f', facing: 'down', sight: 3 },
      // ダブル（こじまの 2 人組。どちらに 見つかっても しょうぶ）
      { kind: 'trainer', x: 24, y: 17, trainer: 'sea7_pair', sprite: 'sailor', facing: 'down', sight: 3 },
      { kind: 'trainer', x: 25, y: 17, trainer: 'sea7_pair', id: 'trainer_sea7_pair_2', sprite: 'fisher', facing: 'down', sight: 3,
        after: 'あにきの おおゆれ、 たまに おれの\nふねまで ゆらすんだよなあ。' },
      // 道具
      { kind: 'item', x: 34, y: 4, item: 'high_capsule', count: 2, flag: 'item_sea_route7_1' },
      { kind: 'item', x: 29, y: 19, item: 'drop_l', flag: 'item_sea_route7_2' },
      { kind: 'item', x: 26, y: 23, item: 'pp_drop', flag: 'item_sea_route7_3', hidden: true },
      { kind: 'item', x: 1, y: 28, item: 'tm19', flag: 'item_sea_route7_4' },
      { kind: 'item', x: 18, y: 27, item: 'revive', flag: 'item_sea_route7_5', hidden: true },
      { kind: 'item', x: 8, y: 20, item: 'drop_max', flag: 'item_sea_route7_6', hidden: true },
      { kind: 'item', x: 17, y: 6, item: 'cure_all', count: 2, flag: 'item_sea_route7_7' },
      // つよい個体
      { kind: 'symbol', x: 32, y: 5, species: ENC.sea7Symbol.species, level: ENC.sea7Symbol.level, flag: 'sym_sea_route7', text: ENC.sea7Symbol.text },
    ],
    warps: [
      ...rowWarps(7, 9, 0, 'tsukimiya', 20, 36, 'up'),
      ...colWarps(39, 25, 29, 'homura', 0, 0).map((w) => ({ ...w, entry: 'from_route7' })),
    ],
    entries: { from_homura: { x: 38, y: 27, facing: 'left' }, from_tsukimiya: { x: 8, y: 1, facing: 'down' } },
    encounters: ENC.sea7,
  },
  smallHouse('sea7_hut', 'うみべの こや', { to: 'sea_route7', x: 15, y: 7 }, [
    {
      kind: 'npc', x: 3, y: 3, sprite: 'fisher', facing: 'down', move: 'look', script: async (s) => {
        if (!s.flag('ch3_hut_gift')) {
          await s.say('おお、 ホムラから ボードで きたのかい！\nたいした もんだ。 これを もっていきな。', 'りょうし');
          await s.give('dive_capsule', 5);
          s.set('ch3_hut_gift');
          await s.say('もぐりカプセルは みずの うえで あった\nモンスターに よく きく カプセルさ。', 'りょうし');
          return;
        }
        await s.say('ツキミヤの ひとは みんな おっとりしてる。\nけど しれんの ぬしは めっぽう つよいぞ。', 'りょうし');
      },
    },
    { kind: 'npc', x: 6, y: 5, sprite: 'boy', facing: 'left', move: 'wander', text: 'しずんだ はしらの ところで ひろいものを\nしたんだ！ ……なにかは ひみつ！' },
  ], 'b'),
];
