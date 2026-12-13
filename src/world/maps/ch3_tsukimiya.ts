/**
 * 古都ツキミヤ: 鳥居と灯籠の参道、おおやしろ、いしぶみの庭、蓮の池。
 * おおやしろで首領ユウナギが「天の橋」の伝説を語り（戦わない）、外に出るとライバル戦 3。
 * 試練7（ゴースト、ミコ）の館は「ひとだまの じん」（ワープの魔法陣）。勝つと北東の門から大遺跡へ。
 */
import type { MapDef, Script } from '../types';
import { FLAGS, rivalTrainerId, VAR_STARTER } from '../story';
import { healHouse, HEAL_ENTRY, HOUSE_ENTRY, relearnScript, shopHouse, SHOP_ENTRY, smallHouse } from './common';
import { heldVendor } from './vendors';
import { F3, rowWarps, WHO } from './ch3_util';
import { ENC } from './ch3_enc';

/** おおやしろ: ユウナギが伝説を語る（入ってすぐの列を踏むと始まる） */
const shrineEvent: Script = async (s) => {
  s.bgm('hq');
  await s.say('……そらと だいちは かつて\nひとつに つながっていた。', WHO.yunagi);
  s.face('yunagi', 'down');
  await s.say('おや、 きゃくじんか。 ちょうど いい。\nすこし むかしばなしを しよう。', WHO.yunagi);
  await s.say('むかし この ちほうの だいちと\nそらの しま アマツシマは', WHO.yunagi);
  await s.say('「てんの はし」で つながっていた。\nひとも モンスターも ゆききしていたのだ。', WHO.yunagi);
  await s.say('だが ひとは そらの ちからを おそれ、\nルーンの ふういんで はしを とざした。', WHO.yunagi);
  await s.say('はしを ひらく かぎは きたの だいいせき。\nルーンの さいだんに ねむっている。', WHO.yunagi);
  s.face('miko', 'left');
  await s.say('……あなたが ヨイヤミだんの かしら、\nユウナギ ですね。', WHO.miko);
  await s.say('いかにも。 そして きみが {player}か。\nカネヤマでも ホムラでも せわに なった。', WHO.yunagi);
  await s.say('わたしは はしを ひらき、 そらの ちからを\nこの てに する。 じゃまは させない。', WHO.yunagi);
  await s.say('つぎに あうのは いせきの おくだ。\n……では しつれい。', WHO.yunagi);
  // 主人公とぶつからない列を通って出ていく
  const right = s.pos().x <= 6;
  await s.move('yunagi', right ? 'rrrdddd' : 'llldddd');
  s.sfx('door');
  s.hide('yunagi');
  s.restoreBgm();
  s.faceToPlayer('miko');
  await s.say('……あの ひと、 ほんきで はしを\nひらく つもりだわ。', WHO.miko);
  await s.say('わたしは しれんの ぬし ミコ。\nこの おおやしろの みこでも あります。', WHO.miko);
  await s.say('いせきへの もんは わたしが とじています。\nとおれるのは わたしの あかしを もつ ひと。', WHO.miko);
  await s.say('しれんの やかたで まっています。\n{player}さんの ちから、 みせて ください。', WHO.miko);
  s.sfx('shine');
  s.hide('miko');
  await s.say('ミコは すうっと すがたを けした……！');
  s.set(F3.yunagiMet);
};

/** おおやしろを出たところで ライバル戦 3 */
const rival3Event: Script = async (s) => {
  const p = s.pos();
  await s.say('おーい！ {player}ー！', WHO.rival);
  s.show('kai', 21, 19);
  const side = p.x < 21 ? 'l' : p.x > 21 ? 'r' : '';
  await s.move('kai', `uuu${side}u`, { speed: 2 });
  s.face('player', 'down');
  await s.exclaim('kai');
  await s.say('いま おおやしろから くろい コートの\nやつが でてきたぞ！ あれが ボスか！？', WHO.rival);
  await s.say('……ユウナギ？ はしを ひらく？\nへっ、 そんなの おれたちが とめてやる！', WHO.rival);
  await s.say('でも その まえに たしかめさせろ。\nどっちが つよく なったか しょうぶだ！', WHO.rival);
  if (!(await s.battle(rivalTrainerId('rival3', s.getVar(VAR_STARTER))))) return;
  await s.say('くっそー！ また まけた！\nおまえ ほんとに つよく なったな。', WHO.rival);
  await s.say('いせきへの もんは ミコさんの あかしが\nないと とおれないんだってさ。', WHO.rival);
  await s.say('おれは もっと きたえて くる！\nいせきで まってるからな！', WHO.rival);
  await s.move('kai', `${side === 'l' ? 'r' : side === 'r' ? 'l' : ''}ddddd`, { speed: 2 });
  s.hide('kai');
  s.set(F3.rival3);
};

/** 試練7: ミコ */
const mikoScript: Script = async (s) => {
  if (s.flag(F3.b7)) {
    await s.say('きたの もんは ひらいて あります。\nどうか ユウナギを とめて ください。', WHO.miko);
    return;
  }
  await s.say('ようこそ、 しれんの やかたへ。\nひとだまの じんを よく ぬけましたね。', WHO.miko);
  await s.say('わたしの こたちは かげに すむ もの。\nみえない ちからに たえられますか？', WHO.miko);
  if (!(await s.battle('leader_miko'))) return;
  await s.say('……おみごと。 あなたの こころには\nくもりが ありませんね。', WHO.miko);
  await s.say('しれんを こえた しるしに\nこの 「ともしびの あかし」を どうぞ。', WHO.miko);
  await s.badge('b7');
  await s.say('{player}は ともしびの あかしを もらった！');
  s.set(F3.b7);
  await s.say('それから これも。 わたしの すきな わざです。', WHO.miko);
  await s.give('tm31');
  await s.say('おばけだまは ゴーストの わざ。\nゴーストにも エスパーにも よく ききます。', WHO.miko);
  await s.say('きたの もんを ひらいて おきました。\nだいいせきは もんの むこうです。', WHO.miko);
  await s.say('かえりは ひだりおくの じんを どうぞ。\nいりぐちまで おくって くれます。', WHO.miko);
};

/** ツキミヤの町の人（物語の進み具合で言うことが変わる） */
const greeterScript: Script = async (s) => {
  if (!s.flag(F3.yunagiMet)) {
    await s.say('ようこそ こと ツキミヤへ！\nつきと ともしびの みやこですよ。', 'あんないがかり');
    await s.say('さっき くろい コートの ひとが\nおおやしろへ はいって いきました。', 'あんないがかり');
    return;
  }
  if (!s.flag(F3.b7)) {
    await s.say('しれんの やかたは にしの ほうです。\nミコさまは ゴーストタイプの つかいて。', 'あんないがかり');
    return;
  }
  await s.say('ミコさまの あかしを もらったのですね！\nだいいせきへは きたひがしの もんから。', 'あんないがかり');
};

const gateGuardScript: Script = async (s) => {
  if (s.flag(FLAGS.gameClear)) {
    await s.say('てんの はしの まんなかで ふしぎな\nひかりを みたと いう はなしだ。', 'もんばん');
    await s.say('はしの もりびと カケハシかも しれんな。', 'もんばん');
    return;
  }
  if (!s.flag(F3.b7)) {
    await s.say('この さきは だいいせき。\nミコさまの いいつけで とおせない。', 'もんばん');
    await s.say('ミコさまの あかしを もつ ものだけが\nとおれるのだ。', 'もんばん');
    return;
  }
  await s.say('ミコさまの あかし、 たしかに。\nだいいせきへ どうぞ。 きを つけて。', 'もんばん');
};

export const TSUKIMIYA_MAPS: MapDef[] = [
  {
    id: 'tsukimiya', name: 'こと ツキミヤ', theme: 'shrine', bgm: 'shrine',
    fly: { x: 16, y: 32 }, townMap: { x: 0.68, y: 0.34 },
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT====TTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT====TTTTTT',
      'TTTTTTTTTTTTTTT##############....T====T...TT',
      'TTTTT...T...TTT#TT........TT#.......==...TTT',
      'TTTT.""......TT#T.pppppp...T#.......==.T..TT',
      'TTTTo""..."".TT#..pppppp.TT.#.......==..T.TT',
      'TTTT.""..o"".TT#..pppppp..T.#.......==....TT',
      'TTTT.""..."".TT#..pppppp....#*...*..==....TT',
      'TTTT.......o.TT#..pppppp....#.......==.TT.TT',
      'TTTTTTT==TTTTTT#.ppppppppp..#.TT....==....TT',
      'TTTTTTT==TTTTTT#....ppp.....#..~~~~.==....TT',
      'TT.............#.**.ppp.***.#.~~~~..==....TT',
      'TT.pppppppp....#T**.ppp.***T#.......==.T..TT',
      'TT.pppppppp..T.#T...ppp....T#..ppppp==..T.TT',
      'TT.pppppppp..T.#####ppp######..ppppp==....TT',
      'TT.pppppppp.T.......ppp........ppppp==....TT',
      'TT.pppppppp.........ppp........ppppp==.T..TT',
      'TT.pppppppp.........ppp..........p..==....TT',
      'TT.....p............ppp..........p..==....TT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'TTppppppppppppppppppppppppppppppppppppppppTT',
      'TT..................ppp...................TT',
      'TT..~~~~~~~...*...*.ppp..ppppp..ppppp.T...TT',
      'TT.~~~~~~~~~...*....ppp..ppppp..ppppp.....TT',
      'TT.~~~sssbbbp.......ppp.Tppppp..ppppp...T.TT',
      'TT.~~~sss~~~........ppp..ppppp..ppppp...T.TT',
      'TT.~~~~~~~~~........pppppppppppppppp......TT',
      'TT..~~~~~~~..pppppp.ppp........*......T...TT',
      'TT...........pppppp.ppp..ppppp*..ppppp..*.TT',
      'TT...........pppppp.ppp..ppppp...ppppp....TT',
      'TTT.*.....T..pppppp.ppp..ppppp.T.ppppp....TT',
      'TTT..*.....T.pppppp.ppp..ppppp...ppppp....TT',
      'TT.............pppppppppppppp......p...T..TT',
      'TT.............pppppppppppppppppppppp...T.TT',
      'TT..........*.......===...............*...TT',
      'TT...........*......===...................TT',
      'TTTTTTTTTTTTTTTTTTTT===TTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTT===TTTTTTTTTTTTTTTTTTTTT',
    ],
    objects: [
      // 建物
      { kind: 'building', x: 18, y: 4, sprite: 'shrine', to: 'tsukimiya_shrine', tx: 6, ty: 8 },
      { kind: 'building', x: 3, y: 12, sprite: 'trial', hideIf: F3.yunagiMet, locked: 'とびらに はりがみが ある。\n「ミコは おおやしろへ でかけています」' },
      { kind: 'building', x: 3, y: 12, sprite: 'trial', showIf: F3.yunagiMet, to: 'trial7', tx: 10, ty: 20 },
      { kind: 'building', x: 13, y: 27, sprite: 'heal', to: 'tsukimiya_heal', ...HEAL_ENTRY },
      { kind: 'building', x: 25, y: 28, sprite: 'shop', to: 'tsukimiya_shop', ...SHOP_ENTRY },
      { kind: 'building', x: 25, y: 22, sprite: 'house_green', to: 'tsukimiya_house1', ...HOUSE_ENTRY },
      { kind: 'building', x: 32, y: 22, sprite: 'house_yellow', to: 'tsukimiya_house2', ...HOUSE_ENTRY },
      { kind: 'building', x: 33, y: 28, sprite: 'house_red', to: 'tsukimiya_house3', ...HOUSE_ENTRY },
      { kind: 'building', x: 31, y: 13, sprite: 'house_blue', to: 'tsukimiya_house4', ...HOUSE_ENTRY },
      { kind: 'building', x: 34, y: 0, sprite: 'gate', hideIf: F3.b7, locked: 'いせきへの もんは かたく とざされている。' },
      { kind: 'building', x: 34, y: 0, sprite: 'gate', showIf: F3.b7, to: 'ruins', tx: 19, ty: 38 },
      // 参道の鳥居と灯籠
      { kind: 'decor', x: 21, y: 13, sprite: 'torii' },
      { kind: 'decor', x: 21, y: 17, sprite: 'torii' },
      { kind: 'decor', x: 21, y: 25, sprite: 'torii' },
      { kind: 'decor', x: 18, y: 9, sprite: 'statue', solid: true, text: 'まもりの いぬの せきぞう。\nおおきな くちを あけて わらっている。' },
      { kind: 'decor', x: 24, y: 9, sprite: 'statue', solid: true, text: 'まもりの いぬの せきぞう。\nくちを きゅっと とじている。' },
      ...[[19, 10], [23, 10], [19, 12], [23, 12], [19, 16], [23, 16], [19, 22], [23, 22], [19, 34], [23, 34], [35, 6], [38, 6], [35, 12], [38, 12]]
        .map(([x, y]) => ({ kind: 'decor' as const, x, y, sprite: 'lantern', solid: true })),
      { kind: 'decor', x: 25, y: 10, sprite: 'well', solid: true, text: 'てみずの いど。 つめたい みずが わいている。' },
      { kind: 'decor', x: 8, y: 5, sprite: 'rune_stone', solid: true, text: 'いしぶみに ルーンが きざまれている。\n「そら と だいち を つなぐ もの ここに ねむる」' },
      { kind: 'decor', x: 6, y: 30, sprite: 'bench', solid: true },
      { kind: 'decor', x: 8, y: 33, sprite: 'flowerbed', solid: true },
      { kind: 'decor', x: 37, y: 34, sprite: 'flowerbed', solid: true },
      { kind: 'decor', x: 30, y: 7, sprite: 'bench', solid: true },
      // 看板
      { kind: 'sign', x: 24, y: 35, text: 'こと ツキミヤ\nつきと ともしびの みやこ', style: 'post' },
      { kind: 'sign', x: 6, y: 18, text: 'しれんの やかた\nしれんの ぬし ミコ ― ゴーストの しれん', style: 'post' },
      { kind: 'sign', x: 24, y: 15, text: 'ツキミヤ おおやしろ', style: 'post' },
      { kind: 'sign', x: 39, y: 2, text: 'きた: だいいせき\nゆるしの ない ものの たちいりを きんず', style: 'post' },
      // 町の人
      { kind: 'npc', x: 23, y: 33, sprite: 'shrine', facing: 'left', move: 'look', script: greeterScript },
      { kind: 'npc', x: 38, y: 3, sprite: 'guard', facing: 'left', move: 'still', script: gateGuardScript },
      { kind: 'npc', x: 9, y: 18, sprite: 'mystic', facing: 'down', move: 'look', text: 'ゴーストタイプには ゴーストと あくの\nわざが よく きくのよ。 おぼえて おいてね。' },
      { kind: 'npc', x: 12, y: 23, sprite: 'boy', facing: 'left', move: 'wander', text: 'いけの なかの しまに なにか\nひかる ものが あるんだ！ はしから いけるよ。' },
      { kind: 'npc', x: 10, y: 8, sprite: 'oldwoman', facing: 'left', move: 'look', text: 'ここは いしぶみの にわ。 むかしの ひとの\nねがいが ねむって おるのじゃ。' },
      { kind: 'npc', x: 28, y: 19, sprite: 'woman', facing: 'down', move: 'wander', text: 'よるに なると ちょうちんの あかりに\nゴーストたちが あつまって くるのよ。' },
      { kind: 'npc', x: 15, y: 20, sprite: 'man', facing: 'up', move: 'wander', script: async (s) => {
        if (!s.flag(F3.b7)) await s.say('しれんの ぬし ミコさまは\nふだんは おおやしろの みこさまさ。', 'まちの ひと');
        else if (!s.flag(FLAGS.bridgeOpen)) await s.say('だいいせきの ほうで ゴゴゴって\nじなりが するんだ。 だいじょうぶかな……', 'まちの ひと');
        else await s.say('そらに ひかる はしが かかったのを みた！\nむかしばなしは ほんとう だったんだ！', 'まちの ひと');
      } },
      { kind: 'npc', x: 39, y: 27, sprite: 'girl', facing: 'left', move: 'look', text: 'ツキミヤの くさむらには あまり\nはいらないの。 ……でるから。' },
      { kind: 'npc', x: 12, y: 32, sprite: 'hiker', facing: 'right', move: 'look', showIf: FLAGS.gameClear, script: async (s) => {
        await s.say('カネヤマ こうどうの いちばん おくで\nだいちが うなるのを きいたんだ。', 'たびの やまあるき');
        await s.say('だいちの おう ツチノミヤが\nめを さましたのかも しれないぞ！', 'たびの やまあるき');
      } },
      // ライバル（イベントで出る）
      { kind: 'npc', id: 'kai', x: 21, y: 19, sprite: 'kai', facing: 'up', move: 'still', showIf: F3.never },
      { kind: 'trigger', x: 20, y: 14, w: 3, h: 1, showIf: F3.yunagiMet, hideIf: F3.rival3, script: rival3Event },
      // 道具
      { kind: 'item', x: 11, y: 7, item: 'dusk_stone', flag: 'item_tsukimiya_1', hidden: true },
      // かがみの ほこら（つよい野生 カガミモリ）
      { kind: 'decor', x: 10, y: 3, sprite: 'altar', solid: true, text: 'くもった ふるい かがみが まつられている。\nのぞくと だれかに みられている きがする……' },
      { kind: 'sign', x: 12, y: 8, style: 'post', text: 'かがみの ほこら\nかがみの もりびとの ねむりを さまたげぬ こと' },
      { kind: 'symbol', x: 6, y: 3, species: ENC.kagamimori.species, level: ENC.kagamimori.level, flag: 'sym_kagamimori', text: ENC.kagamimori.text },
      { kind: 'item', x: 6, y: 25, item: 'tm36', flag: 'item_tsukimiya_2' },
      { kind: 'item', x: 40, y: 10, item: 'pp_drop', flag: 'item_tsukimiya_3', hidden: true },
      { kind: 'item', x: 3, y: 34, item: 'drop_l', flag: 'item_tsukimiya_4' },
    ],
    warps: rowWarps(20, 22, 37, 'sea_route7', 7, 1, 'down'),
    entries: { from_ruins: { x: 36, y: 3, facing: 'down' } },
    encounters: ENC.tsukimiya,
  },
  // おおやしろ（ユウナギとミコ）
  {
    id: 'tsukimiya_shrine', name: 'ツキミヤ おおやしろ', theme: 'indoor', bgm: 'shrine', indoor: true,
    rows: [
      '|||||||||||||',
      '|||||||||||||',
      '|fffffffffff|',
      '|fffffffffff|',
      '|fffffffffff|',
      '|fffffffffff|',
      '|fffffffffff|',
      '|fffffffffff|',
      '|fffffmfffff|',
      '|||||||||||||',
    ],
    objects: [
      { kind: 'decor', x: 6, y: 2, sprite: 'altar', solid: true, script: async (s) => {
        await s.say('かべに ふるい えが ある。\nそらへ のびる はしと、 つばさの ある りゅう。');
        await s.say('はしの たもとには しろがねの まもりびとが\nえがかれている……');
      } },
      { kind: 'decor', x: 3, y: 2, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 9, y: 2, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 1, y: 2, sprite: 'vase', solid: true },
      { kind: 'decor', x: 11, y: 2, sprite: 'vase', solid: true },
      { kind: 'decor', x: 5, y: 5, sprite: 'cushion' },
      { kind: 'decor', x: 7, y: 5, sprite: 'cushion' },
      { kind: 'npc', id: 'yunagi', x: 6, y: 4, sprite: 'yunagi', facing: 'up', move: 'still', hideIf: F3.yunagiMet },
      { kind: 'npc', id: 'miko', x: 8, y: 3, sprite: 'miko', facing: 'left', move: 'still', hideIf: F3.yunagiMet },
      { kind: 'npc', x: 10, y: 5, sprite: 'shrine', facing: 'left', move: 'look', script: async (s) => {
        if (s.flag(FLAGS.gameClear)) {
          await s.say('つばさの おう アマカケル、 だいちの おう\nツチノミヤ、 そして はしの もりびと カケハシ。', 'おやしろの ひと');
          await s.say('カケハシは はしが ふたたび かかるとき\nすがたを みせると つたえられています。', 'おやしろの ひと');
          return;
        }
        await s.say('この えには そらの おうと だいちの おう、\nそして はしの もりびとが えがかれています。', 'おやしろの ひと');
        await s.say('ミコさまは よく この えを みあげて\nなにかを かんがえて いらっしゃいます。', 'おやしろの ひと');
      } },
      { kind: 'trigger', x: 1, y: 7, w: 11, h: 1, hideIf: F3.yunagiMet, script: shrineEvent },
    ],
    warps: [{ x: 6, y: 8, to: 'tsukimiya', tx: 21, ty: 9, facing: 'down' }],
  },
  // 試練7: ひとだまの じん（踏むと飛ばされる魔法陣。灯籠の前の陣だけが先へ進む）
  {
    id: 'trial7', name: 'ツキミヤ しれんの やかた', theme: 'indoor', bgm: 'trial', indoor: true, dark: true, battleBg: 'night',
    rows: [
      '|||||||||||||||||||||',
      '|||||||||||||||||||||',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|||||||||||||||||||||',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|tttttt|||||||tttttt|',
      '|tttttt|||||||tttttt|',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|||||||||||||||||||||',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|ttttttttttttttttttt|',
      '|tttttttttmttttttttt|',
      '|||||||||||||||||||||',
    ],
    objects: [
      // 1 の間（入口）
      { kind: 'sign', x: 8, y: 19, style: 'board', text: 'ひとだまの じん\nともしびの まえの じんだけが まことの みち' },
      { kind: 'decor', x: 4, y: 16, sprite: 'rug' },
      { kind: 'decor', x: 10, y: 16, sprite: 'rug' },
      { kind: 'decor', x: 16, y: 16, sprite: 'rug' },
      { kind: 'decor', x: 4, y: 15, sprite: 'vase', solid: true },
      { kind: 'decor', x: 10, y: 15, sprite: 'statue', solid: true, text: 'にやりと わらう いしの ぞう。' },
      { kind: 'decor', x: 16, y: 15, sprite: 'lantern', solid: true, text: 'あおじろい ひが ゆらめいている。' },
      { kind: 'trainer', x: 13, y: 18, trainer: 'trial7_1', sprite: 'shrine', facing: 'left', sight: 3 },
      { kind: 'item', x: 1, y: 15, item: 'drop_l', flag: 'item_trial7_1', hidden: true },
      // 2 の間
      { kind: 'decor', x: 3, y: 9, sprite: 'rug' },
      { kind: 'decor', x: 10, y: 9, sprite: 'rug' },
      { kind: 'decor', x: 17, y: 9, sprite: 'rug' },
      { kind: 'decor', x: 3, y: 8, sprite: 'plant', solid: true },
      { kind: 'decor', x: 10, y: 8, sprite: 'lantern', solid: true, text: 'あおじろい ひが ゆらめいている。' },
      { kind: 'decor', x: 17, y: 8, sprite: 'vase', solid: true },
      { kind: 'trainer', x: 5, y: 12, trainer: 'trial7_2', sprite: 'mystic', facing: 'right', sight: 4 },
      { kind: 'trainer', x: 15, y: 9, trainer: 'trial7_3', sprite: 'shrine', facing: 'left', sight: 3 },
      // 3 の間（ミコ）
      { kind: 'decor', x: 10, y: 2, sprite: 'altar', solid: true },
      { kind: 'decor', x: 6, y: 2, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 14, y: 2, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 2, y: 5, sprite: 'rug' },
      { kind: 'sign', x: 2, y: 3, style: 'board', text: 'かえりの じん\nいりぐちへ もどれます' },
      { kind: 'npc', id: 'miko', x: 10, y: 3, sprite: 'miko', facing: 'down', move: 'still', script: mikoScript },
    ],
    warps: [
      { x: 10, y: 20, to: 'tsukimiya', tx: 7, ty: 18, facing: 'down' },
      // 1 の間
      { x: 4, y: 16, to: 'trial7', tx: 10, ty: 19, facing: 'up' },
      { x: 10, y: 16, to: 'trial7', tx: 10, ty: 19, facing: 'up' },
      { x: 16, y: 16, to: 'trial7', tx: 16, ty: 13, facing: 'up' },
      // 2 の間
      { x: 3, y: 9, to: 'trial7', tx: 10, ty: 19, facing: 'up' },
      { x: 10, y: 9, to: 'trial7', tx: 10, ty: 6, facing: 'up' },
      { x: 17, y: 9, to: 'trial7', tx: 10, ty: 19, facing: 'up' },
      // 3 の間（かえり）
      { x: 2, y: 5, to: 'trial7', tx: 10, ty: 19, facing: 'up' },
    ],
  },
  healHouse('tsukimiya_heal', 'ツキミヤ いこいのいえ', { to: 'tsukimiya', x: 16, y: 32 }, [
    { kind: 'npc', x: 8, y: 6, sprite: 'mystic', facing: 'left', move: 'look', text: 'ゴーストの わざは ノーマルタイプに\nあたらないの。 にげる ときに べんりよ。' },
  ]),
  shopHouse('tsukimiya_shop', 'ツキミヤ よろずや', { to: 'tsukimiya', x: 27, y: 32 },
    ['capsule', 'good_capsule', 'high_capsule', 'dusk_capsule', 'drop_m', 'drop_l', 'cure_all', 'revive', 'repel_m', 'repel_l', 'return_thread'],
    [{ badges: 7, items: ['drop_max', 'timer_capsule', 'x_atk', 'x_spa', 'x_spe'] }],
    [{ kind: 'npc', x: 2, y: 5, sprite: 'oldman', facing: 'right', move: 'look', text: 'よるカプセルは どうくつや いせきで\nよく きくんじゃ。 だいいせきにも もってゆけ。' },
      heldVendor('tsukimiya', 7, 5)]),
  smallHouse('tsukimiya_house1', 'ちょうちん こうぼう', { to: 'tsukimiya', x: 27, y: 26 }, [
    { kind: 'npc', x: 3, y: 3, sprite: 'oldman', facing: 'down', move: 'look', script: async (s) => {
      if (!s.flag('ch3_gift_charm')) {
        await s.say('ちょうちんの あかりは たましいを\nやさしく みちびく ものなんじゃ。', 'ちょうちん しょくにん');
        await s.say('しれんに いどむ なら これを もってゆけ。', 'ちょうちん しょくにん');
        await s.give('charm_ghost');
        s.set('ch3_gift_charm');
        return;
      }
      await s.say('ゴーストの わざが すこし つよく なる\nおまもりじゃ。 だいじに するんじゃぞ。', 'ちょうちん しょくにん');
    } },
    { kind: 'npc', x: 6, y: 4, sprite: 'woman', facing: 'left', move: 'wander', text: 'おとうさんの ちょうちんは\nまちの みんなの じまんなの。' },
  ], 'b'),
  smallHouse('tsukimiya_house2', 'かたりべの いえ', { to: 'tsukimiya', x: 34, y: 26 }, [
    { kind: 'npc', x: 5, y: 3, sprite: 'oldwoman', facing: 'down', move: 'still', script: async (s) => {
      await s.say('むかし むかし、 そらには つばさの おう\nアマカケルが すんでおった。', 'かたりべ');
      await s.say('だいちの そこには だいちの おう\nツチノミヤが ねむって おった。', 'かたりべ');
      await s.say('ふたりの あいだに はしを かけたのが\nはしの もりびと カケハシ じゃ。', 'かたりべ');
      if (s.flag(FLAGS.gameClear)) {
        await s.say('ツチノミヤは カネヤマの ちの そこ、\nいちばん ふかい ところに ねむると いう。', 'かたりべ');
        await s.say('カケハシは てんの はしの まんなかで\nはしを わたる ものを まって おるそうな。', 'かたりべ');
      } else {
        await s.say('……ちからで はしを ひらけば\nおうたちの いかりに ふれるじゃろう。', 'かたりべ');
      }
    } },
  ], 'b'),
  smallHouse('tsukimiya_house3', 'ツキミヤの やどや', { to: 'tsukimiya', x: 35, y: 32 }, [
    { kind: 'npc', x: 2, y: 3, sprite: 'oldman', facing: 'down', move: 'still', script: relearnScript },
    { kind: 'npc', x: 6, y: 5, sprite: 'hiker', facing: 'up', move: 'look', text: 'ここの おもいだし やさんは うでが いい。\nわすれた わざも すぐ おもいだせるぞ。' },
  ]),
  smallHouse('tsukimiya_house4', 'ツキミヤの いえ', { to: 'tsukimiya', x: 33, y: 17 }, [
    { kind: 'npc', x: 3, y: 4, sprite: 'girl', facing: 'right', move: 'look', script: async (s) => {
      if (!s.flag('ch3_gift_scarf')) {
        await s.say('わたし はやい モンスターが だいすき！\nあなたにも これ あげる！', 'おんなのこ');
        await s.give('one_scarf');
        s.set('ch3_gift_scarf');
        await s.say('もたせると すばやく なるけど\nおなじ わざしか だせなく なるの。', 'おんなのこ');
        return;
      }
      await s.say('いっぽんの マフラーは すばやさ じまんの\nこより、 おそい こに もたせるのが コツ！', 'おんなのこ');
    } },
    { kind: 'npc', x: 6, y: 3, sprite: 'woman', facing: 'down', move: 'look', text: 'よるの おおやしろは ちょっと こわいけど\nとても きれいなのよ。' },
  ]),
];
