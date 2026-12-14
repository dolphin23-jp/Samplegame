/**
 * モトイ（ちずの はじまる かわぐちの まち。docs/v2/WORLD.md §4.2、台本は docs/v2/STORY.md §11.12〜§11.17・§11.28）。
 * まんなかを ヒトスジがわが ながれ、おおはしで にしと ひがしが つながる。にしに そくずいん・りょう・げんてんせき、
 * ひがしに いちば・てあわせじょ・みなと・とうだい。
 * もん: みなみ → しおかぜみち（sokusen1）、ひがし → あぜみち（sokusen4）・にし → つつみみち（sokusen2。どちらも にゅういん まで しまっている）、
 * きた → かわぞいみち（sokusen6。ほうこくかいの あと ひらく。chuuban/act1end.ts）。
 */
import type { GoalDef, QuestDef } from '../../game/quests';
import { HOUSE_ENTRY } from '../maps/common';
import type { MapDef, Script } from '../types';
import type { MihateArea } from './index';
import { KEI2_GOAL, motoiEnter, MOTOI_ACT1_OBJECTS, MOTOI_NORTH_WARPS, northGuard } from './chuuban/act1end';
import { DOJO_TRAINERS, HEAL_ENTRY, MOTOI_ROOMS, SHOP_ENTRY } from './motoi_rooms';
import { landmark, MH_FLAGS as F } from './story';
import { newsBoard } from './news';

// ------------------------------------------------------------ もんばん
const southArrive: Script = async (s) => {
  s.faceToPlayer('south_guard');
  s.face('player', 'left');
  const n = 'もんばん';
  await s.say('ようこそ モトイへ！\nミハテの ちずが はじまる まち だよ。', n);
  await s.say('その かお…… みならいさん だね？\nそくずいんは まちの まんなか。', n);
  await s.say('やねに おおきな コンパスが ある\nたてものさ。 まよったら みあげてごらん。', n);
  s.set(F.arrivedMotoi);
};

// きたの もん（ほうこくかいの あと ひらく）は chuuban/act1end.ts

const westGuard: Script = async (s) => {
  const n = 'もんばん';
  if (!s.flag(F.initiated)) await s.say('わんしょうが ないと そとの\nくいきには いけないよ。', n);
  else await s.say('にしは つつみみち。 その さきは\nアシナミしつげん。 しおの みちひに きを つけて！', n);
};
const westStop: Script = async (s) => { s.face('player', 'left'); await westGuard(s); await s.move('player', 'r'); };

const eastGuard: Script = async (s) => {
  const n = 'もんばん';
  if (!s.flag(F.initiated)) await s.say('わんしょうが ないと そとの\nくいきには いけないよ。', n);
  else await s.say('ひがしは ハテナシの はら。\nかぜが つよいから きを つけて！', n);
};
const eastStop: Script = async (s) => { s.face('player', 'right'); await eastGuard(s); await s.move('player', 'l'); };

// ------------------------------------------------------------ まちの ひと・めじるし
const genten: Script = async (s) => {
  await s.say('おおきな いしに もじが ほってある。');
  await s.say('『すべての ちずは ここから はじまる。\nそくずたいちょう スミナワ ハジメ』');
  await landmark(s, 'motoi_genten');
};

const compass: Script = async (s) => {
  await s.say('そくずいんの やねに おおきな\nコンパスが のっている。');
  await s.say('はりは まっすぐ きたを さして……\nいや、 すこし ゆれている？');
  await landmark(s, 'motoi_compass');
};

const bridgeLamp: Script = async (s) => {
  if (s.time() === 'night' || s.time() === 'evening') await s.say('おおはしの ランタン。\nかわに あかりが ゆれている。');
  else await s.say('おおはしの ランタン。\nよるに なると あかりが ともる。');
  await landmark(s, 'motoi_bridge');
};

const suminawaSign: Script = async (s) => {
  await s.say('スミナワ ちずてん\nミハテ いちばんの ちずを あなたに');
  await landmark(s, 'motoi_suminawa');
};

const lighthouseKeeper: Script = async (s) => {
  const n = 'とうだいもり';
  await s.say('かわぐちの とうだいは むかし\nきたの うみへ ひかりを おくってた。', n);
  await s.say('てんそくの とうへの あいず だった\nらしい。 いまは きりで とどかんがね。', n);
  await landmark(s, 'motoi_lighthouse');
};

const canalKid: Script = async (s) => {
  const n = 'うんがの こ';
  const w = s.areaWeather();
  if (w === 'rain' || w === 'storm') { await s.say('あめの ひは すいろで だれかが\nうたってるの。 きこえる？', n); return; }
  await s.say('まちの すいろは ふねで\nどこへでも いけるんだって。', n);
  await s.say('うきぐが あれば じぶんで\nわたれるのになあ。', n);
};

const bridgeLady: Script = async (s) => {
  const n = 'おねえさん';
  if (s.time() === 'night') await s.say('ほら、 きれい でしょ？ かわに\nひかりが うつって みちが ふたつ。', n);
  else await s.say('この おおはしは よるに なると\nランタンが ともって きれい なの。', n);
};

const merchant: Script = async (s) => {
  const n = 'しょうにん';
  if (s.flag(F.abumiBack)) {
    await s.say('きゃらばんが きた！ ワダチの\nにくまんじゅう、 たべた？ うまいぞ！', n);
    return;
  }
  await s.say('ワダチの きゃらばんが こないんだ。\nもう 5にちも。', n);
  await s.say('ハテナシの はらで なにか あったのかな。\nひがしの あぜみちの さき だよ。', n);
};

const naoMotoi: Script = async (s) => {
  await s.say('きみ、 あるくの はやいね。\nぼくも みならって みるよ。', 'ナオ');
};

export const MOTOI: MapDef = {
  id: 'motoi', name: 'モトイ', theme: 'city', bgm: 'mh_motoi', bgmNight: 'mh_motoi_night', area: 'hub1',
  fly: { x: 6, y: 28 }, townMap: { x: 0.36, y: 0.72 },
  rows: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTppTTT~~~~TTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTppTTT~~~~TTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTpp..s~~~~s.........TTTTTTTT',
      'TTTT.....,..............TTTT.pp..s~~~~s.........TTTTTTTT',
      'TTTT.........**.....**..TTTT.pp..s~~~~s...............TT',
      'TTTT.........................pp..s~~~~s...............TT',
      'TTTT...............,.........pp..s~~~~s...............TT',
      'TTTT...................,.....pp..s~~~~s...............TT',
      'TT...........................pp..s~~~~s....pp.........TT',
      'TT...........................pp..s~~~~s....pp.........TT',
      'TT...........................pp,.s~~~~s....pp.........TT',
      'TT...........................pp..s~~~~s....pp......**.TT',
      'TTTT.........................pp..s~~~~s..,.pp.........TT',
      'TTTT...pp....................pp..s~~~~s....pp.........TT',
      'TT.....pp....................pp..s~~~~s....pp.........TT',
      'TT.....pp....................pp..s~~~~s....pp........,TT',
      'TT...ppppppppppppppppppppppppppppp~~~~s....pp.........TT',
      'TT...ppppppppppppppppppppppppppppp~~~~s....pp.........TT',
      'TT...........................pp..s~~~~s....pp....pp...TT',
      'TT....*...................*..pp..s~~~~s....pp....pp...TT',
      'ppppppppppppppppppppppppppppppppppbbbbpppppppppppppppppp',
      'ppppppppppppppppppppppppppppppppppbbbbpppppppppppppppppp',
      'TT.**.....pp.....pp..............s~~~~s.pp............TT',
      'TT........ppppppppppppp..........s~~~~s.pp............TT',
      'TT........ppppppppppppp.........*s~~~~s.pp........TTTTTT',
      'TT........ppppppppppppp........*.s~~~~s.pp........TTTTTT',
      'TT........ppppppppppppp..........s~~~~s.pp........TTTTTT',
      'TT........ppppppppppppp..........s~~~~s.pp............TT',
      'TT....ppppppppppppppppppppppp....s~~~~s.pp....,.......TT',
      'TT........pp.....pp....pppppp....s~~~~s.pp..........*.TT',
      'TTTT.....,pp.....pp..............s~~~~s.pp......*.....TT',
      'TTTT......pp.....pp...........*..s~~~~s.pp............TT',
      'TTTT......pp.....pp.......,......s~~~~s.pp............TT',
      'TTTT......pp.....pp......**......s~~~~s.pp............TT',
      'TT..pppppppp.....pp..............s~~~~s.pp..p.........TT',
      'TT..pppppppp.....pp..............s~~~~s.pp..p.........TT',
      'TT......~~~~~~~~~bb~~~~~~~~~~~~~~~~~~~s.pppppppppppp..TT',
      'TT......~~~~~~~~~bb~~~~~~~~~~~~~~~~~~~s.pppppppppppp..TT',
      'TT....*..........pp..............~~~~~ssssssppssssssss~~',
      'TT...............pp..............~~~~~ssssssbbssssssss~~',
      'TT...TTT....TT...pp.....ssssss~~~~~~~~~~~~~~bb~~~~~~~~~~',
      'TT...TTT..*.TT...pp...ssssssss~~~~~~~~~~~~~~bb~~~~~~~~~~',
      'TT...TTT......*..pp.ssssssssss~~~~~~~~~~~~~~bb~~~~~~~~~~',
      'TT...............pp.sssssssssswwwwwwwwwwwwwwbbwwwwwwwwww',
      'TT..............pppp~~~~~~~~~~wwwwwwwwwwwwwwwwwwwwwwwwww',
      'TT..............pppp~~~~~~~~~~wwwwwwwwwwwwwwwwwwwwwwwwww',
      'TTTTTTTTTTTTTTTTppppTTTTTTTTTTwwwwwwwwwwwwwwwwwwwwwwwwww',
      'TTTTTTTTTTTTTTTTppppTTTTTTTTTTwwwwwwwwwwwwwwwwwwwwwwwwww',
  ],
  objects: [
    // たてもの
    { kind: 'building', x: 13, y: 10, sprite: 'kazashirube', to: 'motoi_institute_1f', tx: 10, ty: 12 },
    { kind: 'building', x: 22, y: 10, sprite: 'city_a', to: 'motoi_dorm', tx: 6, ty: 8 },
    { kind: 'building', x: 5, y: 9, sprite: 'house_red', to: 'motoi_house1', ...HOUSE_ENTRY },
    { kind: 'building', x: 3, y: 23, sprite: 'heal', to: 'motoi_heal', ...HEAL_ENTRY },
    { kind: 'building', x: 4, y: 29, sprite: 'shop', to: 'motoi_shop', ...SHOP_ENTRY },
    { kind: 'building', x: 24, y: 24, sprite: 'house_yellow', to: 'motoi_suminawa', tx: 5, ty: 8 },
    { kind: 'building', x: 40, y: 4, sprite: 'harbor', to: 'motoi_market', tx: 7, ty: 8 },
    { kind: 'building', x: 46, y: 12, sprite: 'trial', to: 'motoi_dojo', tx: 7, ty: 12 },
    { kind: 'building', x: 42, y: 31, sprite: 'gate', to: 'motoi_harbor', ...HOUSE_ENTRY },
    { kind: 'building', x: 50, y: 29, sprite: 'lighthouse', locked: 'かわぐちの とうだい。\nとびらに かぎが かかっている。' },
    // たてふだ
    { kind: 'sign', x: 15, y: 43, style: 'post', text: 'モトイ\nちずの はじまる かわぐちの まち' },
    { kind: 'sign', x: 15, y: 24, style: 'post', text: 'げんてんせき\nミハテの すべての ちずは ここから はかる' },
    { kind: 'sign', x: 21, y: 16, style: 'post', text: 'ミハテ そくずいん\nとなり みならい りょう' },
    { kind: 'sign', x: 45, y: 8, style: 'post', text: 'みなとの いちば\nよるは よいちが たちます' },
    { kind: 'sign', x: 48, y: 18, style: 'post', text: 'てあわせじょ\nあかし 1こから うけつけ' },
    { kind: 'sign', x: 3, y: 18, style: 'post', text: 'にし つつみみち\nアシナミしつげん ゆき' },
    { kind: 'sign', x: 52, y: 22, style: 'post', text: 'ひがし あぜみち\nハテナシの はら ・ ワダチむら ゆき' },
    { kind: 'sign', x: 31, y: 4, style: 'post', text: 'きた かわぞいみち\nヒトスジの わたし ゆき' },
    { kind: 'decor', x: 29, y: 27, sprite: 'sign_board', solid: true, script: suminawaSign },
    // けいじばん（きょうの 大量発生。news.ts）
    { kind: 'decor', x: 18, y: 15, sprite: 'sign_board', solid: true, script: newsBoard('モトイ') },
    { kind: 'decor', x: 21, y: 15, sprite: 'sign_board', solid: true, script: compass },
    // げんてんせきの ひろば
    { kind: 'decor', x: 14, y: 25, sprite: 'rune_stone', solid: true, script: genten },
    { kind: 'decor', x: 20, y: 25, sprite: 'fountain', solid: true, text: 'ふんすい。 ヒトスジがわの みずが\nひかれて いる。' },
    { kind: 'decor', x: 12, y: 23, sprite: 'flowerbed', solid: true },
    { kind: 'decor', x: 22, y: 23, sprite: 'flowerbed', solid: true },
    { kind: 'decor', x: 12, y: 27, sprite: 'bench', solid: true },
    { kind: 'decor', x: 22, y: 27, sprite: 'bench', solid: true },
    // おおはしの ランタン
    { kind: 'decor', x: 33, y: 19, sprite: 'lantern', solid: true, script: bridgeLamp, light: { r: 36, color: '#ffcf7a' } },
    { kind: 'decor', x: 38, y: 19, sprite: 'lantern', solid: true, script: bridgeLamp, light: { r: 36, color: '#ffcf7a' } },
    { kind: 'decor', x: 33, y: 22, sprite: 'lantern', solid: true, script: bridgeLamp, light: { r: 36, color: '#ffcf7a' } },
    { kind: 'decor', x: 38, y: 22, sprite: 'lantern', solid: true, script: bridgeLamp, light: { r: 36, color: '#ffcf7a' } },
    // まちなみ
    { kind: 'decor', x: 4, y: 19, sprite: 'lamp', solid: true },
    { kind: 'decor', x: 12, y: 19, sprite: 'lamp', solid: true },
    { kind: 'decor', x: 24, y: 19, sprite: 'lamp', solid: true },
    { kind: 'decor', x: 42, y: 19, sprite: 'lamp', solid: true },
    { kind: 'decor', x: 12, y: 15, sprite: 'flowerbed', solid: true },
    { kind: 'decor', x: 28, y: 15, sprite: 'flowerbed', solid: true },
    { kind: 'decor', x: 10, y: 13, sprite: 'mailbox', solid: true },
    { kind: 'decor', x: 9, y: 22, sprite: 'well', solid: true },
    { kind: 'decor', x: 39, y: 8, sprite: 'cart', solid: true, text: 'いちばの にぐるま。\nさかなの においが する。' },
    { kind: 'decor', x: 48, y: 8, sprite: 'barrel', solid: true },
    { kind: 'decor', x: 49, y: 8, sprite: 'crate', solid: true },
    { kind: 'decor', x: 47, y: 34, sprite: 'barrel', solid: true },
    { kind: 'decor', x: 48, y: 34, sprite: 'crate', solid: true },
    { kind: 'decor', x: 39, y: 35, sprite: 'crate', solid: true },
    { kind: 'decor', x: 46, y: 40, sprite: 'boat', solid: true },
    { kind: 'decor', x: 42, y: 41, sprite: 'boat', solid: true },
    { kind: 'decor', x: 49, y: 42, sprite: 'buoy', solid: true },
    { kind: 'decor', x: 26, y: 42, sprite: 'anchor', solid: true },
    { kind: 'decor', x: 23, y: 34, sprite: 'bench', solid: true },
    { kind: 'decor', x: 8, y: 38, sprite: 'statue', solid: true, text: 'そくずたいの ぞう。 てに\nながい はかりざおを もっている。' },
    { kind: 'decor', x: 25, y: 7, sprite: 'stump', solid: true },
    { kind: 'decor', x: 16, y: 6, sprite: 'bush', solid: true },
    // もんばん
    { kind: 'npc', id: 'south_guard', x: 15, y: 45, sprite: 'guard', facing: 'right', move: 'still', script: async (s) => {
      await s.say('まちの そとは そくせん。\nくさむらには きを つけてね。', 'もんばん');
    } },
    { kind: 'npc', x: 31, y: 3, sprite: 'guard', facing: 'left', move: 'still', script: northGuard },
    { kind: 'npc', x: 2, y: 19, sprite: 'guard', facing: 'down', move: 'still', script: westGuard },
    { kind: 'npc', x: 53, y: 19, sprite: 'guard', facing: 'down', move: 'still', script: eastGuard },
    // まちの ひと
    { kind: 'npc', id: 'rougakusha', x: 16, y: 27, sprite: 'oldman', facing: 'left', move: 'still', script: async (s) => {
      const n = 'ろうがくしゃ';
      await s.say('この げんてんせきから はかって\nミハテの ちずは かかれて おる。', n);
      await s.say('100ねんまえ、 「そらの おおあれ」\nと よばれる おおあらしが あった。', n);
      await s.say('その あと スミナワ ハジメが\nすえた いし じゃ。 えらい ひとよ。', n);
    } },
    { kind: 'npc', x: 21, y: 26, sprite: 'girl', facing: 'left', move: 'look', script: async (s) => {
      const n = 'おんなのこ';
      await s.say('ヨハクだん って しってる？\nしろい まるの マントの ひとたち！', n);
      await s.say('わるい こと してない って いう ひとも\nいるよ。 ふしぎ だよね。', n);
    } },
    { kind: 'npc', x: 47, y: 37, sprite: 'sailor', facing: 'down', move: 'look', script: async (s) => {
      const n = 'ふなのり';
      await s.say('さいきん うみの きりが こくてな。\nきのうまで みえた こじまが ない。', n);
      await s.say('…… きりの なかに きえちまった\nって うわさだ。 こわい ねえ。', n);
    } },
    { kind: 'npc', id: 'canal_kid', x: 24, y: 35, sprite: 'boy', facing: 'down', move: 'look', script: canalKid },
    { kind: 'npc', x: 32, y: 22, sprite: 'woman', facing: 'right', move: 'look', script: bridgeLady },
    { kind: 'npc', x: 47, y: 19, sprite: 'man', facing: 'down', move: 'look', script: async (s) => {
      const n = 'おとこ';
      await s.say('てあわせじょ では まいしゅう\nちがう あいてと たたかえるぞ！', n);
      await s.say('あかしを 1つ もってる ひとから\nうけつけ だってさ。', n);
    } },
    { kind: 'npc', x: 50, y: 22, sprite: 'hiker', facing: 'left', move: 'look', script: merchant },
    { kind: 'npc', id: 'lighthouse_keeper', x: 49, y: 35, sprite: 'oldman', facing: 'right', move: 'still', script: lighthouseKeeper },
    { kind: 'npc', x: 8, y: 25, sprite: 'lass', move: 'wander', script: async (s) => {
      const n = 'さがしもの ずき';
      await s.say('さがしもの ずきの わたし。\nヒントを ひとつ あげよう。', n);
      await s.say('『しろい たてふだの みなみ、\nいわと いわの あいだ』…… ふふ。', n);
    } },
    { kind: 'npc', id: 'nao', x: 13, y: 28, sprite: 'scientist', facing: 'right', move: 'still', showIf: F.initiated, script: naoMotoi },
    { kind: 'npc', x: 27, y: 6, sprite: 'woman', move: 'wander', script: async (s) => {
      await s.say('そくずいんの みならいさんは\nまちの じまん なのよ。', 'まちの ひと');
    } },
    { kind: 'npc', x: 41, y: 26, sprite: 'fisher', facing: 'left', move: 'still', script: async (s) => {
      await s.say('かわと うみの さかいめは\nいい つりばだ。 しおの においが かわる。', 'つりびと');
    } },
    // 道具
    { kind: 'item', x: 3, y: 41, item: 'drop_s', flag: 'item_motoi_1', hidden: true },
    { kind: 'item', x: 52, y: 6, item: 'capsule', count: 2, flag: 'item_motoi_2' },
    { kind: 'item', x: 31, y: 33, item: 'repel_s', flag: 'item_motoi_3', hidden: true },
    { kind: 'item', x: 22, y: 41, item: 'pp_drop', flag: 'item_motoi_4' },
    // できごと・もん
    { kind: 'trigger', x: 16, y: 45, w: 4, h: 1, hideIf: F.arrivedMotoi, script: southArrive },
    // 第1幕の おわり（おおはしの ケイ 2・きたの もん）
    ...MOTOI_ACT1_OBJECTS,
    { kind: 'trigger', x: 1, y: 20, w: 1, h: 2, hideIf: F.initiated, script: westStop },
    { kind: 'trigger', x: 54, y: 20, w: 1, h: 2, hideIf: F.initiated, script: eastStop },
  ],
  warps: [
    { x: 0, y: 20, to: 'sokusen2', tx: 38, ty: 40, entry: 'from_motoi' },
    { x: 0, y: 21, to: 'sokusen2', tx: 38, ty: 41, entry: 'from_motoi' },
    { x: 55, y: 20, to: 'sokusen4', tx: 1, ty: 20, entry: 'from_motoi' },
    { x: 55, y: 21, to: 'sokusen4', tx: 1, ty: 21, entry: 'from_motoi' },
    ...MOTOI_NORTH_WARPS,
  ],
  edges: { s: { to: 'sokusen1', offset: -3 } },
  entries: {
    from_sokusen1: { x: 17, y: 46, facing: 'up' },
    from_sokusen4: { x: 53, y: 20, facing: 'left' },
    from_sokusen2: { x: 1, y: 20, facing: 'right' },
    from_sokusen6: { x: 29, y: 1, facing: 'down' },
  },
  onEnter: motoiEnter,
};

// ------------------------------------------------------------ 依頼（§11.28）
const MOTOI_BOARD = { map: 'motoi_institute_1f', npc: 'fusen', name: 'フセン' };

export const MOTOI_QUESTS: QuestDef[] = [
  {
    id: 'mh_q04', title: 'はじめての いらい', kind: 'deliver',
    giver: MOTOI_BOARD,
    summary: 'フセンに たのまれて、 はかりざおを みなとの じむしょへ とどける。',
    unlock: { flag: F.questTutorial },
    gives: [['hakarizao', 1]],
    steps: [{
      text: 'みなとの じむしょへ はかりざおを とどける',
      talk: {
        map: 'motoi_harbor', npc: 'harbor_clerk', name: 'じむしょの ひと', take: ['hakarizao', 1],
        lines: ['それは…… はかりざお！\nフセンさんから？ たすかった！', 'これで ふなつきばの ふかさが\nはかれる。 おれいに これを！'],
      },
      onDone: async (s) => {
        await s.give('capsule', 3);
        await s.say('フセンさんに よろしく。\nあの ひと ふせんだらけ でしょ？', 'じむしょの ひと');
      },
    }],
    reward: {},
    lines: {
      offer: ['さっそく ひとつ どうですか？\nみなとの じむしょへ とどけもの です。'],
      accept: 'たすかります！ この はかりざおを\nみなとの じむしょへ おねがいします。',
      decline: 'いつでも どうぞ。\nいらいばんは にげませんから！',
      remind: 'みなとの じむしょは おおはしを わたって\nみなみの ほう です。',
      thanks: ['とどけて くれたんですね！\nいらいの きろくも「おわり」です。', 'この ちょうしで どんどん\nいらいばんを みて くださいね！'],
    },
  },
  {
    id: 'mh_q05', title: 'なくした ものさし', kind: 'fetch',
    giver: { map: 'motoi', npc: 'nao', name: 'ナオ' },
    summary: 'みならいの せんぱい ナオが しおかぜみちで ものさしを なくした。 さがして あげよう。',
    unlock: { flag: F.initiated },
    steps: [{ text: 'しおかぜみちで めもりの かすれた ものさしを さがす', done: { item: ['nao_ruler', 1] }, where: 'sokusen1' }],
    takes: [['nao_ruler', 1]],
    reward: { items: [['drop_s', 3]] },
    lines: {
      offer: ['やあ、 また あったね。\nぼく、 ものさしを なくしちゃって。'],
      accept: 'しおかぜみちの どこか だと\nおもうんだ。 みつけたら おしえて！',
      decline: 'そっか……。 じぶんで\nもう いちど さがして みるよ。',
      remind: 'めもりが かすれてる ものさし。\nがけの したの ほうかなあ……。',
      thanks: ['それ！ ぼくの ものさし！\nありがとう、 ありがとう！', 'おれいに これ。 …… ぼくも\nそろそろ あかし ほしいなあ。'],
    },
  },
  {
    id: 'mh_q06', title: 'ずかんの はじまり', kind: 'catch',
    giver: { map: 'motoi_institute_1f', npc: 'nagame', name: 'ナガメ' },
    summary: 'ナガメはかせに たのまれて、 モンスターを 10しゅるい つかまえる。',
    unlock: { flag: F.initiated },
    steps: [{ text: 'モンスターを 10しゅるい つかまえる', done: { dex: 10 } }],
    reward: { items: [['learn_ring', 1]] },
    lines: {
      offer: ['{player}、 いらっしゃい！\nここが いきもの はんの へや。', 'ずかん、 どのくらい うまった？\nまずは 10しゅるい めざそう！'],
      accept: '10しゅるい つかまえたら\nみせに きてね。 いい もの あげる。',
      decline: 'そっか。 きが むいたら\nいつでも おいで！',
      remind: 'つかまえた かずが 10に なったら\nおいで。 くさむらを くまなく ね！',
      thanks: ['わあ、 もう 10しゅるい！\nいい ちょうしね！', 'はい、 がくしゅうのわ。\nたたかって いない こも つよく なれるの。'],
    },
  },
  {
    // Q07（STORY §7）。Q06 の つづき。ナガメの スケッチ（nagame_sketch）で 図鑑の すみかの 地図が こまかく なる（ui/dex.ts・ui/regionMap.ts）
    id: 'mh_q07', title: 'ずかん 40', kind: 'catch',
    giver: { map: 'motoi_institute_1f', npc: 'nagame', name: 'ナガメ' },
    summary: 'ナガメはかせに たのまれて、 モンスターを 40しゅるい つかまえる。',
    unlock: { quest: 'mh_q06' },
    steps: [{ text: 'モンスターを 40しゅるい つかまえる', done: { dex: 40 } }],
    reward: { items: [['good_capsule', 5], ['nagame_sketch', 1]] },
    lines: {
      offer: ['10しゅるいの つぎは 40しゅるい！\nみなみの しまじまを ぜんぶ まわる くらいね。'],
      accept: '40しゅるいに なったら\nまた みせに きてね！',
      decline: 'そっか。 いつでも\nこえ かけてね。',
      remind: 'つかまえた かずが 40に なったら\nおいで。 よる だけ でる こも いるよ。',
      thanks: ['40しゅるい！ ずかんが\nにぎやかに なって きたね！', 'はい、 グッドカプセル。\nそれと わたしの スケッチ も！', 'ずかんの すみかの ちずが\nこまかく なるよ。 じかんも てんきも ね！'],
    },
  },
  {
    // Q12（STORY §7）。てあわせじょの しはんが その 週の 5 にんを みせる ときに うける（postgame2/dojo.ts の dojoRun）
    id: 'mh_q12', title: 'てあわせ いっしゅう', kind: 'battle',
    giver: { map: 'motoi_dojo', npc: 'dojo_master', name: 'しはん' },
    summary: 'モトイの てあわせじょで、 その しゅうの 5にんと でしがしらに つづけて かつ。',
    unlock: { badges: 1 },
    steps: [{ text: 'てあわせじょで 5にんと でしがしらに かちぬく', done: { flag: 'mh_q12_won' }, where: 'motoi_dojo' }],
    reward: { items: [['grow_candy', 1]] },
    story: true,
  },
  {
    id: 'mh_q08', title: 'いんちょうの おつかい', kind: 'deliver',
    giver: { map: 'motoi_institute_2f', npc: 'hisho', name: 'ひしょ' },
    summary: 'いんちょうの てがみを ワダチむらの くらやへ とどける。',
    unlock: { flag: F.initiated },
    gives: [['in_letter', 1]],
    steps: [{
      text: 'ワダチむらの くらやの じいさんに てがみを わたす',
      talk: {
        map: 'wadachi_kuraya', npc: 'kuraya', name: 'くらやの じいさん', take: ['in_letter', 1],
        lines: ['ほう、 クガどのからか。\n…… ふむふむ。', 'よかろう。 みならいの ための\nとびきりの くら、 こしらえて おこう。', 'これは はこびちん じゃ。\nとっときなされ。'],
      },
      // くらやで わたしたら そこで おわり（ひしょに もどらなくて よい）
      onDone: async (s) => {
        s.money(1000);
        await s.jingle('item');
        await s.say('{player}は 1000リン うけとった！');
        await s.questClaim('mh_q08');
      },
    }],
    reward: {},
    lines: {
      offer: ['みならいさん、 ひがしへ いくなら\nひとつ おねがいが あります。', 'いんちょうの てがみを ワダチの\nくらやさんへ とどけて ください。'],
      accept: 'なかみは ないしょ です。\nでも いい ものの ちゅうもんしょ よ。',
      decline: 'あら、 ざんねん。\nきが かわったら こえを かけてね。',
      remind: 'ワダチむらは ハテナシの はらの\nひがし。 くらやさんに わたしてね。',
      thanks: [],
    },
  },
];

export const MOTOI_GOALS: GoalDef[] = [
  { until: { flag: F.initiated }, text: 'モトイの そくずいん 2かいの いんちょうしつへ', target: 'motoi_institute_2f' },
  { until: { flag: F.questTutorial }, text: 'そくずいん 1かいの フセンに はなしかけよう', target: 'motoi_institute_1f' },
  // 証 2 で おおはしの ケイ（chuuban/act1end.ts）
  KEI2_GOAL,
];

export const MOTOI_AREA: MihateArea = {
  id: 'motoi',
  maps: [MOTOI, ...MOTOI_ROOMS],
  trainers: DOJO_TRAINERS,
  quests: MOTOI_QUESTS,
  goals: MOTOI_GOALS,
  landmarks: ['motoi_genten', 'motoi_compass', 'motoi_bridge', 'motoi_suminawa', 'motoi_lighthouse'],
};
