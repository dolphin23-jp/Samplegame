/**
 * 天の橋 → アマツシマ（試練8 ドラゴン・空の祭壇）。
 * 天の橋: 大遺跡の さいだんから 雲の上を のぼる石の橋。とちゅうに 雲の小島と やすみば。クリア後 カケハシ。
 * アマツシマ: 空に浮かぶ町。試練8（かぜの みち）→ 東の空の祭壇で首領ユウナギ → アマカケル。北に天空の塔。
 */
import type { MapDef, MapObj, Script, ScriptCtx } from '../types';
import { FLAGS, rivalTrainerId, VAR_STARTER } from '../story';
import { healHouse, HEAL_ENTRY, HOUSE_ENTRY, shopHouse, SHOP_ENTRY, smallHouse } from './common';
import { heldVendor } from './vendors';
import { F3, rowWarps, WHO } from './ch3_util';
import { ENC } from './ch3_enc';

// ------------------------------------------------------------ 天の橋
const skyHealer: Script = async (s) => {
  await s.say('ここは はしの なかほどの やすみば。\nそらの かぜが つかれを はこんで いきます。', 'そらの みこ');
  if (await s.yesno('モンスターを やすませますか？')) {
    await s.heal();
    await s.say('いってらっしゃい。\nそらの ごかごが ありますように。', 'そらの みこ');
  }
};

/**
 * かんぶ 2 人の けじめ（寄り道のダブルバトル）。大遺跡で べつべつに たおした シグレと ツムジが、
 * はしの とちゅうで ふたりそろって まっている。どちらに 話しかけても はじまる。勝つと はしを さる。
 * たたかえる モンスターが 1 体だけなら ことわられる（TrainerDef の decline）。
 */
const adminDuo: Script = async (s) => {
  s.bgm('hq');
  s.faceToPlayer('d_shigure');
  s.faceToPlayer('d_tsumuji');
  await s.say('……きたわね。 ボスは そらの さいだんで\nあなたを まっているわ。', WHO.shigure);
  await s.say('けどよ！ オレたち ふたりとも おまえに\nまけっぱなしじゃ はなしが おわらねえ！', WHO.tsumuji);
  await s.say('これは だんの めいれいじゃない。\nわたしたちの けじめよ。', WHO.shigure);
  await s.say('あめと かぜ、 ふたりぶんの あらしだ！\nまとめて ふきとばしてやる！', WHO.tsumuji);
  if (!(await s.battle('d_admins'))) { s.restoreBgm(); return; }
  await s.say('……あめが やんで、 かぜも おさまった。', WHO.shigure);
  await s.say('ちぇっ。 ふたりがかりでも かてねえのかよ。', WHO.tsumuji);
  await s.say('いきなさい。 ユウナギさまを とめられるのは\nきっと あなただけ。', WHO.shigure);
  await s.say('……ボスに よろしくな！', WHO.tsumuji);
  s.sfx('run');
  s.hide('d_shigure');
  s.hide('d_tsumuji');
  s.restoreBgm();
};

const BRIDGE: MapDef = {
  id: 'sky_bridge', name: 'てんの はし', theme: 'sky', bgm: 'sky',
  rows: [
    'CCCCCCCCCCCCpppCCCCCCCCCCCCC',
    'CCCCCCCCCCCCpppCCCCCCCCCCCCC',
    'CCCCCCCCCCCCpppCCCCCCCCCCCCC',
    'CCCCCCCCCCCCppp..........CCC',
    'CC.....CCCCCppp.."""""""..CC',
    'C.ppppp.CCCCppp.."""""""..CC',
    'C.p...p.CCCCppp.."""""""..CC',
    'C.p...p.CCCCppppp.........CC',
    'C.p...p.CCCCppppp.........CC',
    'C.p...p.ppppppp.....""""".CC',
    'C.ppppp.ppppppp.....""""".CC',
    'C.......ppppppp.....""""".CC',
    'CC"""...ppCCCCCC.........CCC',
    'CC"""CCpppCCCCCCCCCCCCCCCCCC',
    'CCCCCCCpppCCCCCCCCCCCCCCCCCC',
    'CCCCCCCpppCCCCCCCCCCCCCCCCCC',
    'CCCCCCCpppCCCCCCCCCCCCCCCCCC',
    'CCCCCCCpppCCCCCCCCCCCCCCCCCC',
    'CCCCCCCpppppppppppppp.....CC',
    'CCCCCCCpppppppppppppp""""".C',
    'CCCCCCCpppppppppppppp""""".C',
    'CCCCCCCCCCCCCCC...ppp""""".C',
    'CCCCCCCCCCCCCCC...ppp""""".C',
    'CCCCCCCCCCCCCCC...ppp......C',
    'CCCCCCCCCCCCCCC...ppp......C',
    'CCCCCCCCCCCCCCC.""ppp."""".C',
    'CCCCCCCCCCCCCCC.""ppp."""".C',
    'CCCCCCCCCCCCCCCC""ppp.....CC',
    'CCCCCCCCCCCCCCCCCCpppCCCCCCC',
    'CCCCCCCCCCCCCCCCCCpppCCCCCCC',
    'CCC........CCCCCCCpppCCCCCCC',
    'CC.""""....CCCCCCCpppCCCCCCC',
    'CC.""""....CCCCCCCpppCCCCCCC',
    'CC.""""ppppppppppppppCCCCCCC',
    'CC.""""ppppppppppppppCCCCCCC',
    'CC.........ppppppppppCCCCCCC',
    'CC.""""""..pppCCCCCCCCCCCCCC',
    'CC.""""""..pppCCCCCCCCCCCCCC',
    'CCC.......CpppCCCCCCCCCCCCCC',
    'CCCCCCCCCCCpppCCCCCCCCCCCCCC',
    'CCCCCCCCCCCpppCCCCCCCCCCCCCC',
    'CCCCCCCCCCCpppCCCCCCCCCCCCCC',
    'CCCCCCCCCRpppppRCCCCCCCCCCCC',
    'CCCCCCCCCpppppppCCCCCCCCCCCC',
    'CCCCCCCCCpppppppCCCCCCCCCCCC',
    'CCCCCCCCCpppppppCCCCCCCCCCCC',
    'CCCCCCCCCRpppppRCCCCCCCCCCCC',
    'CCCCCCCCCCCC^CCCCCCCCCCCCCCC',
  ],
  objects: [
    { kind: 'sign', x: 10, y: 45, style: 'post', text: 'てんの はし\n↑ アマツシマ ／ ↓ ルーンの しんでん' },
    { kind: 'decor', x: 10, y: 43, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 14, y: 43, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 18, y: 10, sprite: 'bench', solid: true },
    { kind: 'decor', x: 2, y: 5, sprite: 'rune_stone', solid: true },
    { kind: 'decor', x: 6, y: 5, sprite: 'rune_stone', solid: true },
    { kind: 'decor', x: 2, y: 10, sprite: 'rune_stone', solid: true },
    { kind: 'decor', x: 6, y: 10, sprite: 'rune_stone', solid: true },
    { kind: 'sign', x: 5, y: 11, style: 'post', text: 'はしもりの ほこら\nはしを まもる ものが ここで ねむる' },
    // クリア前は せきぞう、クリア後は カケハシ
    { kind: 'decor', x: 4, y: 7, sprite: 'statue', solid: true, hideIf: FLAGS.gameClear, text: 'はしを まもる モンスターの せきぞう。\nいまは ふかい ねむりに ついている……' },
    { kind: 'symbol', x: 4, y: 7, species: ENC.kakehashi.species, level: ENC.kakehashi.level, flag: 'sym_kakehashi', text: ENC.kakehashi.text, legend: true, showIf: FLAGS.gameClear },
    { kind: 'npc', x: 16, y: 22, sprite: 'shrine', facing: 'right', move: 'still', script: skyHealer },
    { kind: 'npc', x: 25, y: 9, sprite: 'boy', facing: 'left', move: 'wander', text: 'くもって ふわふわ してそうなのに\nのると すりぬけちゃうんだって！ こわい！' },
    { kind: 'trainer', x: 13, y: 38, trainer: 'bridge_1', sprite: 'ace_f', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 4, y: 35, trainer: 'bridge_2', sprite: 'mystic', facing: 'right', sight: 5 },
    { kind: 'trainer', x: 18, y: 30, trainer: 'bridge_3', sprite: 'hiker', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 24, y: 23, trainer: 'bridge_4', sprite: 'ace_m', facing: 'left', sight: 5 },
    { kind: 'trainer', x: 7, y: 14, trainer: 'bridge_5', sprite: 'scientist', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 20, y: 8, trainer: 'bridge_6', sprite: 'oldman', facing: 'left', sight: 4 },
    // かんぶ 2 人の ダブルバトル（寄り道。勝つと いなくなる）
    { kind: 'npc', id: 'd_shigure', x: 8, y: 32, sprite: 'shigure', facing: 'down', move: 'still', hideIf: 'trainer_d_admins', script: adminDuo },
    { kind: 'npc', id: 'd_tsumuji', x: 9, y: 32, sprite: 'tsumuji', facing: 'down', move: 'still', hideIf: 'trainer_d_admins', script: adminDuo },
    { kind: 'item', x: 9, y: 31, item: 'tm21', flag: 'item_sky_bridge_1' },
    { kind: 'item', x: 25, y: 24, item: 'high_capsule', count: 3, flag: 'item_sky_bridge_2' },
    { kind: 'item', x: 2, y: 36, item: 'drop_max', flag: 'item_sky_bridge_3', hidden: true },
    { kind: 'item', x: 24, y: 4, item: 'pp_all', flag: 'item_sky_bridge_4' },
    { kind: 'item', x: 16, y: 26, item: 'revive_max', flag: 'item_sky_bridge_5', hidden: true },
    { kind: 'item', x: 2, y: 11, item: 'rune_capsule', count: 3, flag: 'item_sky_bridge_6' },
    { kind: 'item', x: 20, y: 3, item: 'ex_spe', flag: 'item_sky_bridge_7', hidden: true },
    { kind: 'item', x: 10, y: 30, item: 'tm41', flag: 'item_sky_bridge_8' },
  ],
  warps: [
    { x: 12, y: 47, to: 'ruins_3f', tx: 12, ty: 3, facing: 'down' },
    ...rowWarps(12, 14, 0, 'amatsushima', 20, 38, 'up'),
  ],
  encounters: ENC.sky,
};

// ------------------------------------------------------------ アマツシマ
const disciple: Script = async (s) => {
  await s.say('この さきは そらの さいだん。\nリュウゼンさまに みとめられた ものしか\nとおす わけには いきません。', 'りゅうの でし');
  await s.say('しれんの やかたは まちの にしに あります。', 'りゅうの でし');
};

const kaiPostgame: Script = async (s) => {
  if (s.flag('ch3_rival5_done')) {
    await s.say('つぎは どこへ いこうかな。\nカネヤマの おくも きに なるし……', WHO.rival);
    await s.say('{player}、 また しょうぶ しような！', WHO.rival);
    return;
  }
  await s.say('おっ、 {player}！ おうじゃさまの おでましだ！', WHO.rival);
  await s.say('でんどういりの あとも ずっと しゅぎょう\nしてたんだ。 しょうぶ しようぜ！', WHO.rival);
  if (!(await s.battle(rivalTrainerId('rival5', s.getVar(VAR_STARTER))))) return;
  s.set('ch3_rival5_done');
  await s.say('……まだまだ かなわないな。\nでも おれ、 いまが いちばん たのしいよ。', WHO.rival);
};

const amatsuGreeter: Script = async (s) => {
  if (s.flag(FLAGS.gameClear)) {
    await s.say('あたらしい おうじゃさま！ ようこそ！\nてんの はしの ほこらが ひかっていたそうですよ。', 'あんないにん');
  } else if (s.flag(FLAGS.yunagiDefeated)) {
    await s.say('そらの さけびごえ、 きこえましたか？\nいまは きたの てんくうの とうが ひらいています。', 'あんないにん');
  } else {
    await s.say('ようこそ、 そらの みやこ アマツシマへ！\nはしを わたって くる ひとは ひさしぶり！', 'あんないにん');
  }
};

const towerHint: Script = async (s) => {
  if (!s.flag(F3.b8)) {
    await s.say('しれんの やかたの リュウゼンさまは\nこの しまで いちばんの ものしりじゃ。', 'おじいさん');
    await s.say('かぜの みちに のる ときは\nいたの もじを よく よむのじゃぞ。', 'おじいさん');
  } else if (!s.flag(FLAGS.yunagiDefeated)) {
    await s.say('くろい コートの おとこが\nひがしの さいだんへ いったきり もどらん。', 'おじいさん');
  } else {
    await s.say('きたの てんくうの とうは\n8つの あかしを もつ ものの みち。', 'おじいさん');
    await s.say('てっぺんには そらの おうじゃが\nまって おられる。', 'おじいさん');
  }
};

const stoneSeller: Script = async (s) => {
  await s.say('おうじゃさまに だけ とくべつに。\nちほうじゅうの しんかの いしを そろえました。', 'いしうり');
  await s.shop(['fire_stone', 'water_stone', 'thunder_stone', 'leaf_stone', 'moon_stone', 'sun_stone', 'ice_stone', 'dusk_stone', 'dawn_stone', 'shiny_stone', 'rune_stone']);
};

const AMATSU: MapDef = {
  id: 'amatsushima', name: 'アマツシマ', theme: 'sky', bgm: 'island',
  rows: [
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCC..................................CCCCC',
    'CCCCC........................."""""""""..CCC',
    'CCC."""""""".TT............TT."""""""""..CCC',
    'CCC."""""""".................."""""""""..CCC',
    'CCC."""""""".................."""""""""...CC',
    'CC.."""""""".............o...."""""""""...CC',
    'CC..""""""""..............................CC',
    'CC..""""""""..............................CC',
    'CC....""""......ppppppppppp..........CCCCCCC',
    'CC....""""......ppppppppppp..........CCCCCCC',
    'CC.T............ppppppppppp..........CCCCCCC',
    'CC.T................ppp.............ppppppp^',
    'CC...........T......ppp....T........pCCCCCCC',
    'CC..................ppp.............pCCCCCCC',
    'CC..................ppp.............pCCCCCCC',
    'CC..................ppp.............pCCCCCCC',
    'CC....pppppppp......ppp.............pCCCCCCC',
    'ppppppppppppppppppppppppppppppppppppp.....CC',
    'CC..ppppppppppppppppppppppppppppppppp.....CC',
    'CC..................ppp...................CC',
    'CC...........T......ppp.....T...........T.CC',
    'CC..................ppp.................T.CC',
    'CC............ppppppppppppppp.............CC',
    'CC.T..........ppppppppppppppp.............CC',
    'CC.T......o...ppppppppppppppp.............CC',
    'CC............ppppppppppppppp.............CC',
    'CC..................ppp........""""""..T..CC',
    'CC..""""""""........ppp.~~~~..."""""".....CC',
    'CC..""""""""........ppp.~~~~."""""""""....CC',
    'CC..""""""""........ppp.~~~~."""""""""....CC',
    'CC..""""""""........ppp......"""""""""....CC',
    'CCC.""""""""T.......ppp......"""""""""...CCC',
    'CCC.""""""""........ppp......"""""""""...CCC',
    'CCCCC"""""......T...ppp......"""""""""...CCC',
    'CCCCC...............ppp.....CCCCCCCCCC...CCC',
    'CCCCCCCCCCCCCCCCCC..ppp.....CCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCpppCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCpppCCCCCCCCCCCCCCCCCCCCC',
  ],
  objects: [
    { kind: 'building', x: 18, y: 2, sprite: 'tower', to: 'sky_tower', tx: 7, ty: 9 },
    { kind: 'building', x: 5, y: 12, sprite: 'trial', to: 'trial8', tx: 11, ty: 22 },
    { kind: 'building', x: 13, y: 28, sprite: 'heal', to: 'amatsushima_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 30, y: 23, sprite: 'shop', to: 'amatsushima_shop', ...SHOP_ENTRY },
    { kind: 'building', x: 5, y: 21, sprite: 'house_blue', to: 'amatsushima_house1', ...HOUSE_ENTRY },
    { kind: 'building', x: 31, y: 15, sprite: 'house_green', to: 'amatsushima_house2', ...HOUSE_ENTRY },
    { kind: 'building', x: 24, y: 32, sprite: 'house_yellow', to: 'amatsushima_house3', ...HOUSE_ENTRY },
    { kind: 'sign', x: 19, y: 35, style: 'post', text: 'そらの みやこ アマツシマ\nくもの うえの ちいさな まち' },
    { kind: 'sign', x: 14, y: 17, style: 'post', text: 'しれんの やかた\nしれんの ぬし リュウゼン ―― ドラゴンの しれん' },
    { kind: 'sign', x: 24, y: 10, style: 'board', text: 'てんくうの とう\n8つの あかしを もつ ものだけが のぼれる' },
    { kind: 'sign', x: 35, y: 12, style: 'post', text: '→ そらの さいだん' },
    { kind: 'decor', x: 17, y: 25, sprite: 'fountain', solid: true },
    { kind: 'decor', x: 15, y: 27, sprite: 'bench', solid: true },
    { kind: 'decor', x: 27, y: 24, sprite: 'bench', solid: true },
    { kind: 'decor', x: 16, y: 10, sprite: 'statue', solid: true, text: 'つばさを ひろげた そらの おうの ぞう。' },
    { kind: 'decor', x: 26, y: 10, sprite: 'statue', solid: true, text: 'つばさを ひろげた そらの おうの ぞう。' },
    { kind: 'decor', x: 19, y: 37, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 23, y: 37, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 36, y: 21, sprite: 'flowerbed' },
    { kind: 'decor', x: 10, y: 20, sprite: 'flowerbed' },
    // 人
    { kind: 'npc', x: 18, y: 36, sprite: 'woman', facing: 'right', move: 'look', script: amatsuGreeter },
    { kind: 'npc', x: 17, y: 21, sprite: 'oldman', facing: 'down', move: 'look', script: towerHint },
    { kind: 'npc', x: 25, y: 21, sprite: 'girl', facing: 'down', move: 'wander', text: 'アマカケルは そらの おう。 いかると\nかみなりの はねで くもを ひきさくんだって！' },
    { kind: 'npc', x: 11, y: 26, sprite: 'boy', facing: 'right', move: 'wander', text: 'したの せかいって ほんとに あるの？\nうみって しょっぱいって ほんと？' },
    { kind: 'npc', x: 29, y: 13, sprite: 'man', facing: 'down', move: 'look', text: 'この しまは むかし したの せかいと\nはしで つながっていたんだ。 ゆめみたいだね。' },
    { kind: 'npc', x: 37, y: 13, sprite: 'mystic', facing: 'left', move: 'still', hideIf: F3.b8, script: disciple },
    // クリア後
    { kind: 'npc', id: 'kai', x: 24, y: 28, sprite: 'kai', facing: 'down', move: 'look', showIf: FLAGS.gameClear, script: kaiPostgame },
    { kind: 'npc', x: 12, y: 20, sprite: 'scientist', facing: 'down', move: 'look', showIf: FLAGS.gameClear, text: 'カネヤマこうどうの いちばん おくで\nじめんが うなる おとが するらしい。\nだいちの おう ツチノミヤかも しれない！' },
    // クリア後: にしの はしから バトル施設の こじまへ（クリアまでは みはりが とおさない）
    { kind: 'npc', x: 1, y: 19, sprite: 'guard', facing: 'right', move: 'still', hideIf: FLAGS.gameClear, text: 'この さきの こじまは つよい トレーナーの やかた。\nそらの おうじゃに なった ものしか とおせないよ。' },
    { kind: 'sign', x: 3, y: 18, style: 'post', text: '← かざしるべの やかた\nそらの おうじゃに なった トレーナーの しょうぶの やかた' },
    { kind: 'symbol', x: 39, y: 8, species: ENC.kumoei.species, level: ENC.kumoei.level, flag: 'sym_kumoei', text: ENC.kumoei.text },
    { kind: 'item', x: 6, y: 36, item: 'dawn_stone', flag: 'item_amatsushima_1' },
    { kind: 'item', x: 40, y: 3, item: 'tm23', flag: 'item_amatsushima_2' },
    { kind: 'item', x: 3, y: 8, item: 'drop_all', flag: 'item_amatsushima_3', hidden: true },
    { kind: 'item', x: 41, y: 24, item: 'high_capsule', count: 3, flag: 'item_amatsushima_4' },
    { kind: 'item', x: 28, y: 29, item: 'grow_candy', flag: 'item_amatsushima_5', hidden: true },
    { kind: 'item', x: 12, y: 3, item: 'tm24', flag: 'item_amatsushima_6' },
  ],
  warps: [
    ...rowWarps(20, 22, 39, 'sky_bridge', 12, 1, 'down'),
    { x: 43, y: 13, to: 'sky_altar', tx: 9, ty: 24, facing: 'up' },
    { x: 0, y: 19, to: 'kazashirube', tx: 22, ty: 11, facing: 'left' },
  ],
  encounters: ENC.amatsushima,
  fly: { x: 16, y: 33 },
  townMap: { x: 0.44, y: 0.07 },
};

const AMATSU_ROOMS: MapDef[] = [
  healHouse('amatsushima_heal', 'アマツシマの いこいのいえ', { to: 'amatsushima', x: 16, y: 33 }, [
    { kind: 'npc', x: 8, y: 5, sprite: 'oldwoman', facing: 'left', move: 'look', text: 'そらの うえでも いこいのいえは\nおなじ あじが するねえ。 ほっとするよ。' },
  ]),
  shopHouse('amatsushima_shop', 'アマツシマの よろずや', { to: 'amatsushima', x: 32, y: 27 },
    ['high_capsule', 'quick_capsule', 'timer_capsule', 'drop_l', 'drop_max', 'drop_all', 'cure_all', 'revive', 'pp_drop', 'repel_l', 'return_thread'],
    [{ badges: 8, items: ['revive_max', 'x_atk', 'x_def', 'x_spa', 'x_spd', 'x_spe', 'x_acc', 'switch_bell', 'hidden_drop'] }],
    [{ kind: 'npc', x: 1, y: 5, sprite: 'mystic', facing: 'right', move: 'still', showIf: FLAGS.gameClear, script: stoneSeller },
      heldVendor('amatsushima', 7, 5)]),
  smallHouse('amatsushima_house1', 'りゅうまつりの いえ', { to: 'amatsushima', x: 7, y: 25 }, [
    { kind: 'npc', x: 5, y: 3, sprite: 'oldwoman', facing: 'down', move: 'still', script: async (s) => {
      if (!s.flag('ch3_gift_dragon')) {
        await s.say('したの せかいから きたのかい。\nとおい ところを よく きたねえ。', 'おばあさん');
        await s.say('りゅうの まつりの おまもりを あげよう。\nドラゴンの わざが すこし つよくなるよ。', 'おばあさん');
        await s.give('charm_dragon');
        s.set('ch3_gift_dragon');
      } else {
        await s.say('アマカケルさまは この しまを\nずっと まもって くださって いるんだよ。', 'おばあさん');
      }
    } },
    { kind: 'npc', x: 2, y: 5, sprite: 'girl', facing: 'right', move: 'wander', text: 'おばあちゃんの はなしは ながいの。\nでも りゅうの はなしは すき！' },
  ], 'b'),
  smallHouse('amatsushima_house2', 'くもみの いえ', { to: 'amatsushima', x: 33, y: 19 }, [
    { kind: 'npc', x: 6, y: 3, sprite: 'man', facing: 'down', move: 'still', script: async (s) => {
      if (!s.flag('ch3_gift_coin')) {
        await s.say('くもを みて てんきを あてるのが\nわたしの しごと。 きみには これを。', 'くもみの おとこ');
        await s.give('luck_coin');
        s.set('ch3_gift_coin');
      } else {
        await s.say('あしたは はれ。 そのつぎも はれ。\nこの しまは だいたい はれだ。', 'くもみの おとこ');
      }
    } },
  ]),
  smallHouse('amatsushima_house3', 'たびびとの いえ', { to: 'amatsushima', x: 26, y: 36 }, [
    { kind: 'npc', x: 3, y: 4, sprite: 'hiker', facing: 'right', move: 'still', script: async (s) => {
      if (s.flag(FLAGS.gameClear)) {
        await s.say('てんの はしの いしの ほこら……\nせきぞうが きえて ひかる なにかが いたぞ！', 'たびびと');
        await s.say('それに カネヤマこうどうの おくにも\nなにかが ねむって いるらしい。', 'たびびと');
      } else {
        await s.say('てんの はしの とちゅうに いしの ほこらが\nあっただろう？ はしもりの せきぞうさ。', 'たびびと');
        await s.say('いつか めを さます ひが くる……\nって いいつたえが あるんだ。', 'たびびと');
      }
    } },
    { kind: 'npc', x: 6, y: 5, sprite: 'lass', facing: 'left', move: 'look', text: 'したの せかいの おみやげ、 なにが いいかな。\nしおあめ？ ほしいもの？' },
  ], 'b'),
];

// ------------------------------------------------------------ 試練8（かぜの みち）
function lane(x: number, y: number, path: string): MapObj[] {
  return [
    { kind: 'decor', x, y, sprite: 'rug' },
    { kind: 'trigger', x, y, script: async (s: ScriptCtx) => {
      s.sfx('jump');
      await s.move('player', path, { speed: 2 });
    } },
  ];
}

const ryuzenScript: Script = async (s) => {
  if (s.flag(F3.b8)) {
    await s.say('てんりゅうの あかしを もつ ものよ。\nそらの さいだんで まつ ものを とめるのじゃ。', WHO.ryuzen);
    return;
  }
  await s.say('ふぉっふぉ。 かぜの みちを よみきって\nここまで きたか。 わしが リュウゼンじゃ。', WHO.ryuzen);
  await s.say('りゅうは そらと だいちの あいだに いきる もの。\nおぬしの こころが どちらを むいて おるか……', WHO.ryuzen);
  await s.say('この ほねの ずいまで みさせて もらおう！', WHO.ryuzen);
  if (!(await s.battle('leader_ryuzen'))) return;
  await s.say('みごと！ おぬしの きもちは まっすぐ\nそらへ のびて おる。', WHO.ryuzen);
  await s.badge('b8');
  s.set(F3.b8);
  await s.say('{player}は てんりゅうの あかしを もらった！');
  await s.say('この まきものも もっていけ。\nりゅうの とどろきを ひめた わざじゃ。', WHO.ryuzen);
  await s.give('tm33');
  await s.say('……くろい コートの おとこが ひがしの\nそらの さいだんへ むかったのを みた。', WHO.ryuzen);
  await s.say('でしには みちを あけるよう いうておく。\nそらの おうを みだりに おこしては ならん！', WHO.ryuzen);
  await s.say('かえりは うしろの じゅうたんに のれば\nいりぐちまで かぜが はこんで くれる。', WHO.ryuzen);
};

const TRIAL8: MapDef = {
  id: 'trial8', name: 'しれんの やかた', theme: 'indoor', bgm: 'trial', indoor: true, battleBg: 'sky',
  rows: [
    '|||||||||||||||||||||||',
    '|||||||||||||||||||||||',
    '|CCCCCCCtttttttCCCCCCC|',
    '|CCCCCCCtttttttCCCtttC|',
    '|CCCCCCCtttttttCCCtttC|',
    '|CCCCCCCtttttttCCCtttC|',
    '|CCCCCCCtttttttCCCCCCC|',
    '|CCCCCCCCCCCCCCCCCCCCC|',
    '|CCCCCCCCCCCCCCCCCCCCC|',
    '|CtttttttCtttCtttttttC|',
    '|CtttttttCtttCtttttttC|',
    '|CtttttttCtttCtttttttC|',
    '|CtttttttCCCCCtttttttC|',
    '|CtttttttCCCCCtttttttC|',
    '|CCCCCCCCCCCCCCCCCCCCC|',
    '|CCCCCCCCCCCCCCCCCCCCC|',
    '|CCCCCCCCCCCCCCCCCCCCC|',
    '|CCCCCCtttttttttCCCCCC|',
    '|CCCCCCtttttttttCCCCCC|',
    '|CCCCCCtttttttttCCCCCC|',
    '|CCCCCCtttttttttCCCCCC|',
    '|CCCCCCtttttttttCCCCCC|',
    '|||||||||||m|||||||||||',
    '|||||||||||||||||||||||',
  ],
  objects: [
    { kind: 'sign', x: 9, y: 21, style: 'board', text: 'ひかる じゅうたんに のると かぜが はこぶ。\nにしの かぜは しの もとへ、 ひがしの かぜは たからへ。' },
    { kind: 'sign', x: 13, y: 21, style: 'board', text: 'まんなかの かぜは きまぐれ。\nどこへ ゆくかは のって みての おたのしみ。' },
    ...lane(8, 17, 'uuuu'),
    ...lane(11, 17, 'uuuuuu'),
    ...lane(14, 17, 'uuuu'),
    ...lane(12, 9, 'dddddddd'),
    ...lane(8, 9, 'uuu'),
    ...lane(2, 13, 'dddddrrrrr'),
    ...lane(19, 9, 'uuuu'),
    ...lane(20, 3, 'dddddd'),
    ...lane(20, 13, 'ddddddlllll'),
    ...lane(13, 6, 'ddddddddddd'),
    { kind: 'decor', x: 8, y: 2, sprite: 'statue', solid: true, text: 'りゅうの せきぞう。 めが そらを みている。' },
    { kind: 'decor', x: 14, y: 2, sprite: 'statue', solid: true, text: 'りゅうの せきぞう。 めが そらを みている。' },
    { kind: 'decor', x: 2, y: 9, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 20, y: 11, sprite: 'lantern', solid: true },
    { kind: 'trainer', x: 4, y: 11, trainer: 'trial8_1', sprite: 'ace_m', facing: 'right', sight: 4 },
    { kind: 'trainer', x: 16, y: 10, trainer: 'trial8_2', sprite: 'ace_f', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 12, y: 5, trainer: 'trial8_3', sprite: 'ace_m', facing: 'left', sight: 3 },
    { kind: 'npc', x: 11, y: 3, sprite: 'ryuzen', facing: 'down', move: 'still', script: ryuzenScript },
    { kind: 'item', x: 10, y: 9, item: 'drop_max', flag: 'item_trial8_1' },
    { kind: 'item', x: 18, y: 3, item: 'super_belt', flag: 'item_trial8_2' },
  ],
  warps: [
    { x: 11, y: 22, to: 'amatsushima', tx: 9, ty: 18, facing: 'down' },
  ],
};

// ------------------------------------------------------------ 空の祭壇
const AMAKA = 'sym_amakakeru';
const AMAKA2 = 'sym_amakakeru_2';
const VAR_DEX = 'ch3_dex';

/** アマカケルと戦ったあと、つかまえたか（図鑑の数がふえたか）を調べる */
function judgeAmakakeru(s: ScriptCtx): 'caught' | 'fled' | null {
  if (s.flag('ch3_amaka_caught')) return null;
  const fought = (s.flag(AMAKA) && !s.flag('ch3_amaka_judged')) || s.flag(AMAKA2);
  if (!fought) return null;
  s.set('ch3_amaka_judged');
  if (s.caughtCount() > s.getVar(VAR_DEX)) {
    s.set('ch3_amaka_caught');
    s.set('ch3_amaka_retry', false);
    return 'caught';
  }
  s.set(AMAKA2, false);
  if (s.flag(FLAGS.gameClear)) s.set('ch3_amaka_retry');
  return 'fled';
}

const altarEvent: Script = async (s) => {
  await s.say('……きたか、 {player}。', WHO.yunagi);
  await s.move('player', 'uu'); // さいだんが みえる ところまで すすむ
  await s.say('この さいだんの うえで そらの おう\nアマカケルが ねむっている。', WHO.yunagi);
  await s.say('ルーンの ちからで おうを めざめさせ\nその ちからで ちほうを つくりなおす。', WHO.yunagi);
  await s.say('あらそいも なみだも ない そらの したへ。\nそれが わたしの ねがいだ。', WHO.yunagi);
  s.face('yunagi', 'down');
  await s.say('だが きみは なんど でも まえに たつ。\n……いいだろう。 これが さいごだ！', WHO.yunagi);
  if (!(await s.battle('altar_yunagi'))) return;
  await s.say('……ふしぎだな。 くやしさより\nきみたちの まっすぐな めが こころに のこる。', WHO.yunagi);
  s.set(FLAGS.yunagiDefeated);
  s.bgm(null);
  await s.shake(40);
  await s.say('ゴゴゴゴゴ……！！');
  s.face('yunagi', 'up');
  await s.cry(ENC.amakakeru.species);
  s.bgm('legend_battle');
  await s.say('さいだんの うえに まばゆい ひかりが\nあつまっていく……！');
  await s.say('……おうが めざめた。 わたしの ねがいに\nこたえたのでは ない。', WHO.yunagi);
  await s.say('そらを みだした ものへの いかりだ。\nわたしは まちがえていたのかも しれないな。', WHO.yunagi);
  s.face('yunagi', 'down');
  await s.say('{player}。 おうの いかりを しずめられるのは\nきっと きみだけだ。', WHO.yunagi);
  await s.say('……きたの てんくうの とうで\nそらの おうじゃが きみを まっている。 さらばだ。', WHO.yunagi);
  await s.fadeOut(16);
  s.hide('yunagi');
  await s.fadeIn(16);
  s.restoreBgm();
};

const ALTAR: MapDef = {
  id: 'sky_altar', name: 'そらの さいだん', theme: 'sky', bgm: 'sky', battleBg: 'sky',
  rows: [
    'CCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCC',
    'CCCCRppppppppppRCCCC',
    'CCCCppppppppppppCCCC',
    'CCCCppppppppppppCCCC',
    'CCCCppppppppppppCCCC',
    'CCCCRppppppppppRCCCC',
    'CCCCppppppppppppCCCC',
    'CCCCppppppppppppCCCC',
    'CCCCppppppppppppCCCC',
    'CCCCRppppppppppRCCCC',
    'CCCCCCCCppppCCCCCCCC',
    'CCCCCCCCppppCCCCCCCC',
    'CCCCCCCCppppCCCCCCCC',
    'CCCCC...ppppCCCCCCCC',
    'CCCCC...ppppCCCCCCCC',
    'CCCCC...ppppCCCCCCCC',
    'CCCCCCCCpppp...CCCCC',
    'CCCCCCCCpppp...CCCCC',
    'CCCCCCCCpppp...CCCCC',
    'CCCCCCCCppppCCCCCCCC',
    'CCCCCCRppppppRCCCCCC',
    'CCCCCCppppppppCCCCCC',
    'CCCCCCppppppppCCCCCC',
    'CCCCCCppppppppCCCCCC',
    'CCCCCCCCC^^CCCCCCCCC',
  ],
  objects: [
    { kind: 'decor', x: 9, y: 3, sprite: 'altar', solid: true, text: 'そらの さいだん。 おおきな はねの\nもようが きざまれている。' },
    { kind: 'decor', x: 6, y: 3, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 13, y: 3, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 7, y: 8, sprite: 'rune_stone', solid: true },
    { kind: 'decor', x: 12, y: 8, sprite: 'rune_stone', solid: true },
    { kind: 'npc', id: 'yunagi', x: 9, y: 6, sprite: 'yunagi', facing: 'up', move: 'still', hideIf: FLAGS.yunagiDefeated },
    { kind: 'trigger', x: 8, y: 10, w: 4, h: 1, hideIf: FLAGS.yunagiDefeated, script: altarEvent },
    { kind: 'symbol', x: 9, y: 5, species: ENC.amakakeru.species, level: ENC.amakakeru.level, flag: AMAKA, text: ENC.amakakeru.text, legend: true, showIf: FLAGS.yunagiDefeated },
    { kind: 'symbol', x: 9, y: 5, species: ENC.amakakeru.species, level: ENC.amakakeru.level, flag: AMAKA2, text: 'アマカケルが そらから もどってきた！\nいかりの いなずまが はしる！', legend: true, showIf: 'ch3_amaka_retry' },
    { kind: 'trigger', x: 8, y: 20, w: 4, h: 1, showIf: AMAKA, hideIf: 'ch3_amaka_caught', script: async (s) => {
      if (judgeAmakakeru(s) === 'fled') {
        await s.say('アマカケルは そらの かなたへ とびさった……\nいつか また あえるかも しれない。');
      }
    } },
    { kind: 'trainer', x: 7, y: 15, trainer: 'altar_g1', sprite: 'grunt_m', facing: 'right', sight: 4 },
    { kind: 'trainer', x: 12, y: 18, trainer: 'altar_g2', sprite: 'grunt_f', facing: 'left', sight: 4 },
    { kind: 'item', x: 14, y: 19, item: 'tm32', flag: 'item_sky_altar_1' },
    { kind: 'item', x: 5, y: 16, item: 'revive_max', flag: 'item_sky_altar_2', hidden: true },
    { kind: 'item', x: 5, y: 14, item: 'drop_all', flag: 'item_sky_altar_3' },
  ],
  warps: [
    { x: 9, y: 25, to: 'amatsushima', tx: 42, ty: 13, facing: 'left' },
    { x: 10, y: 25, to: 'amatsushima', tx: 42, ty: 13, facing: 'left' },
  ],
  onEnter: async (s) => {
    judgeAmakakeru(s);
    if (!s.flag('ch3_amaka_caught')) s.setVar(VAR_DEX, s.caughtCount());
    if (!s.flag(FLAGS.yunagiDefeated)) s.bgm('hq');
  },
};

export const SKY_MAPS: MapDef[] = [BRIDGE, AMATSU, ...AMATSU_ROOMS, TRIAL8, ALTAR];
