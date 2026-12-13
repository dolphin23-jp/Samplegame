/**
 * 大遺跡（ヨイヤミ団のアジト）。外の遺跡の野原 → 神殿 1〜3 かい。
 * 1 かい: ルーンいしを「ひ → つき → ほし」の順にさわると 扉が開く。奥で 幹部シグレ。
 * 2 かい: ルーンいしで 扉を 2 つ開ける。奥で 幹部ツムジ。
 * 3 かい: ルーンの さいだんで 首領ユウナギ。勝つと 天の橋が開き（FLAGS.bridgeOpen）、てんのかぎ をもらう。
 */
import type { MapDef, Script } from '../types';
import { FLAGS } from '../story';
import { F3, WHO } from './ch3_util';
import { ENC } from './ch3_enc';

const RUNE_NAMES = ['ひ', 'つき', 'ほし'] as const;
const VAR_RUNE = 'ch3_rune_step';

/** 1 かいの ルーンいし（ひ・つき・ほし の順にさわる） */
function runeStone(kind: 0 | 1 | 2): Script {
  return async (s) => {
    const name = RUNE_NAMES[kind];
    if (s.flag(F3.runeDoor)) {
      await s.say(`「${name}」の ルーンいしが しずかに ひかっている。`);
      return;
    }
    const step = s.getVar(VAR_RUNE);
    if (step === kind) {
      s.setVar(VAR_RUNE, step + 1);
      s.sfx('shine');
      await s.say(`「${name}」の ルーンいしに ふれた。\nルーンが あおく ひかった！`);
      if (step + 1 === 3) {
        await s.shake(30);
        s.set(F3.runeDoor);
        await s.say('ゴゴゴゴ……！\nどこかで おもい いしの とびらが ひらいた！');
      }
      return;
    }
    if (step > kind) {
      await s.say(`「${name}」の ルーンは もう ひかっている。`);
      return;
    }
    s.setVar(VAR_RUNE, kind === 0 ? 1 : 0);
    s.sfx('statDown');
    await s.say(`「${name}」の ルーンいしに ふれた。\n……ルーンの ひかりが ぜんぶ きえて しまった。`);
  };
}

/** 2 かいの ルーンいし（扉を 1 つ開ける） */
function gateStone(flag: string): Script {
  return async (s) => {
    if (s.flag(flag)) {
      await s.say('ルーンいしは しずかに ひかっている。');
      return;
    }
    s.sfx('shine');
    await s.say('ルーンいしに ふれた。 ひかりが ゆかを\nはしって いく……！');
    await s.shake(20);
    s.set(flag);
    await s.say('どこかで いしの とびらが ひらいた！');
  };
}

const profCamp: Script = async (s) => {
  if (!s.flag('ch3_prof_ruins')) {
    await s.say('{player}！ きみも きて くれたのか！', WHO.prof);
    await s.say('ヨイヤミだんが いせきを のっとって\nなかで なにかを しかけて いるんだ。', WHO.prof);
    await s.say('いせきの なかは ルーンの しかけだらけ。\nかべの もじを よく よんで すすむんだよ。', WHO.prof);
    s.set('ch3_prof_ruins');
  } else if (s.flag(FLAGS.bridgeOpen)) {
    await s.say('てんの はしは しんでんの さいじょうかいから\nそらへ つづいている。 いっておいで！', WHO.prof);
  } else {
    await s.say('ここを きょてんに すると いい。\nつかれたら いつでも もどって おいで。', WHO.prof);
  }
  if (await s.yesno('ひとやすみ していくかい？')) {
    await s.heal();
    await s.say('うん、 みんな げんきに なったね。\nきを つけて いくんだよ！', WHO.prof);
  }
};

const shigureScript: Script = async (s) => {
  await s.say('あら、 また あなた。\nホムラでは ふかくを とったけれど……', WHO.shigure);
  await s.say('きょうは そうは いかないわ。\nここは わたしたちの しろよ。', WHO.shigure);
  await s.say('ユウナギさまの じゃまは させない。\nつめたい あめに うたれて おねむりなさい。', WHO.shigure);
  if (!(await s.battle('ruins_shigure'))) return;
  await s.say('……つよく なったのね。\nでも もう おそいわ。', WHO.shigure);
  await s.say('さいだんの ルーンは そろっている。\nはしが ひらくのは じかんの もんだいよ。', WHO.shigure);
  s.sfx('run');
  await s.fadeOut(12);
  s.hide('shigure');
  await s.fadeIn(12);
};

const tsumujiScript: Script = async (s) => {
  await s.say('ヒャッハー！ ミナトの ときの こどもか！\nあいかわらず しつこいなあ！', WHO.tsumuji);
  await s.say('この さきは ボスの いる さいだんだ。\nオレの つむじかぜで ふきとばしてやる！', WHO.tsumuji);
  if (!(await s.battle('ruins_tsumuji'))) return;
  await s.say('うそだろ……オレの かぜが やんじまった。', WHO.tsumuji);
  await s.say('……ボスは ほんきだぜ。 そらの ちからで\nこの ちほうを つくりかえるって。', WHO.tsumuji);
  s.sfx('run');
  await s.fadeOut(12);
  s.hide('tsumuji');
  await s.fadeIn(12);
};

/** 3 かい: ルーンの さいだん。首領ユウナギ → 天の橋が開く */
const altarEvent: Script = async (s) => {
  await s.say('……きたか、 {player}。', WHO.yunagi);
  s.face('yunagi', 'down');
  await s.say('みたまえ。 この さいだんに\nルーンの ちからが すべて そろった。', WHO.yunagi);
  await s.say('ひとは そらを おそれて はしを とざした。\nだが そらの ちからは ひとを かえられる。', WHO.yunagi);
  await s.say('わたしは その ちからで この ちほうを\nあたらしく つくりかえる。', WHO.yunagi);
  await s.say('それでも とめると いうのなら……\nその ちから、 みせて もらおう！', WHO.yunagi);
  if (!(await s.battle('ruins_yunagi'))) return;
  await s.say('……みごとだ。\nだが さいごの ルーンは もう めざめている。', WHO.yunagi);
  s.face('yunagi', 'up');
  s.sfx('shine');
  await s.shake(40);
  await s.say('ゴゴゴゴゴ……！！');
  await s.say('さいだんが まばゆく ひかり、 そらへ むかって\nひかりの はしが のびていく……！');
  s.set(FLAGS.bridgeOpen);
  s.face('yunagi', 'down');
  await s.say('てんの はしは ひらかれた。\nわたしは さきに そらで まつ。', WHO.yunagi);
  await s.say('アマツシマの そらの さいだん……\nそこで すべてを おわらせよう。', WHO.yunagi);
  await s.move('yunagi', 'luuru', { speed: 2 });
  s.hide('yunagi');
  await s.wait(20);
  if (s.has('rune_shard')) {
    await s.say('……！ {player}の ルーンのかけらが\nはしと おなじ いろに ひかりだした！');
    s.take('rune_shard');
    s.sfx('sparkle');
    await s.say('かけらは ひかりの なかで\nかぎの かたちに かわった！');
  } else {
    s.sfx('sparkle');
    await s.say('さいだんの うえに あおく ひかる\nかぎが のこされている……！');
  }
  await s.give('sky_key');
  await s.say('{player}！ ぶじか！', WHO.prof);
  s.show('prof', 12, 18);
  await s.move('prof', 'uuuuuuuu', { speed: 2 });
  s.faceToPlayer('prof');
  await s.say('すごい ひかりだった……！\nそうか、 ユウナギは そらへ むかったのか。', WHO.prof);
  await s.say('その かぎ……はしの ルーンと おなじ ひかりだ。\nきっと きみを アマツシマへ みちびいて くれる。', WHO.prof);
  await s.say('はしは さいだんの おくの かいだんから\nそらへ つづいている。', WHO.prof);
  await s.say('わたしは したの キャンプで まっているよ。\nむりは しないでくれよ、 {player}！', WHO.prof);
  await s.move('prof', 'dddddddd', { speed: 2 });
  s.hide('prof');
};

export const RUINS_MAPS: MapDef[] = [
  {
    id: 'ruins', name: 'だいいせき', theme: 'ruins', bgm: 'ruins',
    rows: [
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXppppppppXXXXppppppppppXXXXRggggggRXXX',
      'XXXp......pXXXppppppppppppXXXggggggggXXX',
      'XXXp......pXXXppppppppppppXXXggRgggggXXX',
      'XXXp......pXXXppppppppppppXXXggggggggXXX',
      'XXXp......pXXXppppppppppppXXXgggggRggXXX',
      'XXXp......pXXXppppppppppppXXXggggggggXXX',
      'XXXppppppppXXXppppppppppppXXXRggggggRXXX',
      'XXXXXX^^XXXXXRppppppppppppRXXXXX^^XXXXXX',
      'XX...........ppppp^^^^ppppRXXXXX^^XXXXXX',
      'XXXXXXXXXXXXXRppppppppppRXT.........TTXX',
      'XXXXXXXXXXXXXppppppppppppX."""""""""".XX',
      'XXT.."""""..TppppppppppppX."""""""""".XX',
      'XXT.........TppppppppppppX."""""""""".XX',
      'XX.ppppppppppppppppppppppX."""""""""".XX',
      'XX.ppppppppppppppppppppppX."""""""""".XX',
      'XX..~~~bb~~~.pppppppppppp^pppp........XX',
      'XX..~~~bb~~~.RppppppppppR^pppp.......TXX',
      'XX.."""pp""".....ppppp...X....""""""".XX',
      'XX.."""pp"""....RpppppR..X....""""""".XX',
      'XX.."""pp""".....ppppp...X....""""""".XX',
      'XX..~~~bb~~~....RpppppR..X....""""""".XX',
      'XX..~~~bb~~~.....ppppp...X....""""""".XX',
      'XX.""""..""""...RpppppR..X....""""""".XX',
      'XX.""""..""""....ppppp...XT...""""""".XX',
      'XX.""""..""""...RpppppR..X...T........XX',
      'XX.""""..""""....ppppp...XvvvvvvvvvvvvXX',
      'XXT.........T...RpppppR...............XX',
      'XXT........T......ggg.................XX',
      'XX.T.....o.....T..ggg........T.......TXX',
      'XX."""""""".......ggggggggggg"""""""".XX',
      'XX."""""""".T.....ggggggggggg"""""""".XX',
      'XX.""""""""...o...ggggggggggg"""""""".XX',
      'XX."""""""".......ggggggggggg"""""""".XX',
      'XX.""""""""..T....ggggggggggg"""""""".XX',
      'XXT.""""".........ggggggggggg."""""".TXX',
      'XXXXXXXXXXXXXXXXXXgggXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXgggXXXXXXXXXXXXXXXXXXX',
    ],
    objects: [
      { kind: 'building', x: 17, y: 4, sprite: 'ruin_gate', to: 'ruins_1f', tx: 13, ty: 20 },
      { kind: 'building', x: 23, y: 33, sprite: 'tent', locked: 'テントの なかは けんきゅうの どうぐで\nいっぱいだ。' },
      { kind: 'npc', x: 22, y: 35, sprite: 'tsukumo', facing: 'down', move: 'look', script: profCamp },
      { kind: 'npc', x: 27, y: 35, sprite: 'scientist', facing: 'left', move: 'look', text: 'はかせの じょしゅです！ いせきの まわりは\nヨイヤミだんの みはりで いっぱいですよ。' },
      { kind: 'decor', x: 27, y: 33, sprite: 'crate', solid: true },
      { kind: 'decor', x: 22, y: 33, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 21, y: 36, sprite: 'firewood', solid: true },
      // 遺跡の かざり
      { kind: 'decor', x: 18, y: 15, sprite: 'statue', solid: true, text: 'つばさを ひろげた りゅうの せきぞう。\nだいざに 「そらへ かえる ひを まつ」と ある。' },
      { kind: 'decor', x: 19, y: 15, sprite: 'statue', solid: true, text: 'つばさを ひろげた りゅうの せきぞう。\nだいざに 「そらへ かえる ひを まつ」と ある。' },
      { kind: 'decor', x: 15, y: 13, sprite: 'rune_stone', solid: true, text: 'ルーンの もじ: 「はしは みっつの ちからで ひらく。\nそら だいち そして ひと」' },
      { kind: 'decor', x: 22, y: 13, sprite: 'rune_stone', solid: true, text: 'ルーンの もじ: 「ちからで ひらく はしは\nおうの いかりを よぶ」' },
      { kind: 'decor', x: 14, y: 27, sprite: 'ruin_wall', solid: true },
      { kind: 'decor', x: 24, y: 23, sprite: 'ruin_block', solid: true },
      { kind: 'decor', x: 13, y: 21, sprite: 'ruin_broken', solid: true },
      { kind: 'decor', x: 24, y: 30, sprite: 'ruin_broken', solid: true },
      { kind: 'decor', x: 6, y: 6, sprite: 'rune_stone', solid: true, text: 'ふるい ルーンいし。 さわると ほのかに あたたかい。' },
      { kind: 'decor', x: 31, y: 15, sprite: 'ruin_wall', solid: true },
      { kind: 'decor', x: 34, y: 22, sprite: 'ruin_block', solid: true },
      { kind: 'sign', x: 17, y: 37, text: 'だいいせき\nそらと だいちを つないだ ひとびとの みやこあと', style: 'post' },
      { kind: 'sign', x: 21, y: 9, text: 'ルーンの しんでん\n―― ヨイヤミだん いがい たちいり きんし！ ――', style: 'board' },
      // ヨイヤミ団
      { kind: 'trainer', x: 19, y: 31, trainer: 'ruins_g1', sprite: 'grunt_m', facing: 'down', sight: 5 },
      { kind: 'trainer', x: 18, y: 25, trainer: 'ruins_g2', sprite: 'grunt_f', facing: 'down', sight: 4 },
      { kind: 'trainer', x: 14, y: 14, trainer: 'ruins_g3', sprite: 'grunt_m', facing: 'right', sight: 5 },
      { kind: 'trainer', x: 23, y: 10, trainer: 'ruins_g4', sprite: 'grunt_f', facing: 'left', sight: 3 },
      { kind: 'trainer', x: 33, y: 18, trainer: 'ruins_ace', sprite: 'ace_m', facing: 'left', sight: 4 },
      // 道具
      { kind: 'item', x: 8, y: 6, item: 'old_bone', flag: 'item_ruins_1' },
      { kind: 'item', x: 33, y: 6, item: 'tm22', flag: 'item_ruins_2' },
      { kind: 'item', x: 12, y: 28, item: 'grow_candy', flag: 'item_ruins_3', hidden: true },
      { kind: 'item', x: 37, y: 14, item: 'high_capsule', count: 2, flag: 'item_ruins_4' },
      { kind: 'item', x: 27, y: 37, item: 'drop_max', flag: 'item_ruins_5', hidden: true },
      { kind: 'item', x: 3, y: 30, item: 'dusk_capsule', count: 3, flag: 'item_ruins_6' },
      { kind: 'item', x: 35, y: 4, item: 'ex_spd', flag: 'item_ruins_7', hidden: true },
      { kind: 'symbol', x: 7, y: 21, species: ENC.ruinsSymbol.species, level: ENC.ruinsSymbol.level, flag: 'sym_ruins', text: ENC.ruinsSymbol.text },
    ],
    warps: [
      { x: 18, y: 39, to: 'tsukimiya', tx: 36, ty: 3, facing: 'down' },
      { x: 19, y: 39, to: 'tsukimiya', tx: 36, ty: 3, facing: 'down' },
      { x: 20, y: 39, to: 'tsukimiya', tx: 37, ty: 3, facing: 'down' },
    ],
    entries: { from_tsukimiya: { x: 19, y: 38, facing: 'up' } },
    encounters: ENC.ruins,
  },
  {
    id: 'ruins_1f', name: 'ルーンの しんでん 1かい', theme: 'ruins', bgm: 'hq', battleBg: 'ruins', roofed: true,
    rows: [
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXgppppXXXXXX^XXXXXXXpppppXX',
      'XXpppppXXXXppppppXXXXpppppXX',
      'XXpppppXXXXppppppXXXXpppppXX',
      'XXpppppXXXXppppppXXXXpppppXX',
      'XXpppppXXXXppppppXXXXpppppXX',
      'XXXXpXXXXXXXXpXXXXXXXXXpXXXX',
      'XXppppppppppppppppgggpppppXX',
      'XXppppppppppppppppgggpppppXX',
      'XXpppRppppRppppppRppppRpppXX',
      'XXppppppppppppppppppppppppXX',
      'XXppppppppppppppppppppppppXX',
      'XXpppRppppRppppppRppppRpppXX',
      'XXpppppgggppppppppppppppppXX',
      'XXpppppgggppppppppppppppppXX',
      'XXXXpXXXXXXppppppXXXXXpXXXXX',
      'XXpppppXXXXppppppXXXppppppXX',
      'XXpppppXXXXppppppXXXppppppXX',
      'XXpppppXXXXppppppXXXppppppXX',
      'XXpppppXXXXppmpppXXXpppppgXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    ],
    objects: [
      { kind: 'sign', x: 11, y: 17, style: 'board', text: 'あさに 「ひ」が のぼり、 よるに 「つき」が のぼる。\nさいごに 「ほし」が またたく とき みちは ひらかれん。' },
      { kind: 'decor', x: 4, y: 3, sprite: 'rune_stone', solid: true, script: runeStone(0) },
      { kind: 'decor', x: 23, y: 3, sprite: 'rune_stone', solid: true, script: runeStone(1) },
      { kind: 'decor', x: 4, y: 19, sprite: 'rune_stone', solid: true, script: runeStone(2) },
      { kind: 'sign', x: 3, y: 2, style: 'none', text: 'かべに たいようの もようが ほられている。' },
      { kind: 'sign', x: 24, y: 2, style: 'none', text: 'かべに みかづきの もようが ほられている。' },
      { kind: 'sign', x: 5, y: 17, style: 'none', text: 'かべに ほしの もようが ほられている。' },
      { kind: 'decor', x: 13, y: 7, sprite: 'ruin_block', solid: true, hideIf: F3.runeDoor, text: 'ルーンの ふういんで とざされた いしの とびら。' },
      { kind: 'decor', x: 12, y: 15, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 15, y: 15, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 2, y: 8, sprite: 'crate', solid: true },
      { kind: 'decor', x: 25, y: 8, sprite: 'crate', solid: true },
      { kind: 'decor', x: 25, y: 9, sprite: 'barrel', solid: true },
      { kind: 'trainer', x: 8, y: 11, trainer: 'ruins_g5', sprite: 'grunt_m', facing: 'right', sight: 4 },
      { kind: 'trainer', x: 20, y: 12, trainer: 'ruins_g6', sprite: 'grunt_f', facing: 'left', sight: 4 },
      { kind: 'npc', id: 'shigure', x: 13, y: 3, sprite: 'shigure', facing: 'down', move: 'still', hideIf: 'trainer_ruins_shigure', script: shigureScript },
      { kind: 'trigger', x: 13, y: 6, hideIf: 'trainer_ruins_shigure', script: async (s) => { await s.exclaim('shigure'); await shigureScript(s); } },
      { kind: 'item', x: 2, y: 20, item: 'shiny_stone', flag: 'item_ruins_1f_1' },
      { kind: 'item', x: 25, y: 20, item: 'revive', flag: 'item_ruins_1f_2', hidden: true },
      { kind: 'item', x: 21, y: 18, item: 'drop_l', count: 2, flag: 'item_ruins_1f_3' },
      { kind: 'item', x: 25, y: 5, item: 'niwa_stake', flag: 'item_ruins_1f_4' },
      { kind: 'item', x: 3, y: 4, item: 'tm44', flag: 'item_ruins_1f_5' },
    ],
    warps: [
      { x: 13, y: 20, to: 'ruins', tx: 20, ty: 9, facing: 'down' },
      { x: 13, y: 2, to: 'ruins_2f', tx: 13, ty: 19, facing: 'up' },
    ],
    encounters: ENC.ruinsIn, rate: 0.05,
  },
  {
    id: 'ruins_2f', name: 'ルーンの しんでん 2かい', theme: 'ruins', bgm: 'hq', battleBg: 'ruins', roofed: true,
    rows: [
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX^XXX',
      'XXppppppXXRppppppRXpppppppXX',
      'XXppppppXXppppppppXpggppppXX',
      'XXppppppXXppppppppXpggppppXX',
      'XXppppppXXppppppppXpppppppXX',
      'XXppppppXXppppppppXpppppppXX',
      'XXppRpppXXppppppppppppppppXX',
      'XXppppppXXpggpppppXppRpRppXX',
      'XXppppppXXpggpppppXpppppppXX',
      'XXpppRppXXppppppppXpppppppXX',
      'XXppppppXXRppppppRXpppppppXX',
      'XXpgggppXXXXXpXXXXXXXXXXXXXX',
      'XXpgggppRppppppppppRXXXXXXXX',
      'XXppppppppppppppppppXXXXXXXX',
      'XXppppppppppppppppppXXXXXXXX',
      'XXppppppppppppppppppXXXXXXXX',
      'XXXXXXXXppppppppppppXXXXXXXX',
      'XXXXXXXXppppppppppppXXXXXXXX',
      'XXXXXXXXXXXXX^XXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    ],
    objects: [
      { kind: 'sign', x: 12, y: 18, style: 'board', text: 'にしの ルーンが きたを ひらき、\nきたの ルーンが ひがしを ひらく。' },
      { kind: 'decor', x: 3, y: 4, sprite: 'rune_stone', solid: true, script: gateStone('ch3_r2_west') },
      { kind: 'decor', x: 13, y: 4, sprite: 'rune_stone', solid: true, script: gateStone('ch3_r2_north') },
      { kind: 'decor', x: 13, y: 13, sprite: 'ruin_block', solid: true, hideIf: 'ch3_r2_west', text: 'ルーンの ふういんで とざされた いしの とびら。' },
      { kind: 'decor', x: 18, y: 8, sprite: 'ruin_block', solid: true, hideIf: 'ch3_r2_north', text: 'ルーンの ふういんで とざされた いしの とびら。' },
      { kind: 'decor', x: 9, y: 15, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 18, y: 15, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 7, y: 3, sprite: 'crate', solid: true },
      { kind: 'decor', x: 25, y: 12, sprite: 'machine', solid: true, text: 'ヨイヤミだんの きかい。\nルーンの ちからを はかっているようだ。' },
      { kind: 'trainer', x: 5, y: 7, trainer: 'ruins_g7', sprite: 'grunt_m', facing: 'down', sight: 4 },
      { kind: 'trainer', x: 15, y: 10, trainer: 'ruins_g8', sprite: 'grunt_f', facing: 'left', sight: 4 },
      { kind: 'npc', id: 'tsumuji', x: 24, y: 3, sprite: 'tsumuji', facing: 'down', move: 'still', hideIf: 'trainer_ruins_tsumuji', script: tsumujiScript },
      { kind: 'item', x: 2, y: 3, item: 'rune_stone', flag: 'item_ruins_2f_1' },
      { kind: 'item', x: 25, y: 11, item: 'grow_candy', flag: 'item_ruins_2f_2', hidden: true },
      { kind: 'item', x: 11, y: 3, item: 'tm30', flag: 'item_ruins_2f_3' },
      { kind: 'item', x: 19, y: 17, item: 'cure_all', count: 2, flag: 'item_ruins_2f_4' },
    ],
    warps: [
      { x: 13, y: 20, to: 'ruins_1f', tx: 13, ty: 3, facing: 'down' },
      { x: 24, y: 2, to: 'ruins_3f', tx: 12, ty: 18, facing: 'up' },
    ],
    encounters: ENC.ruinsIn, rate: 0.05,
  },
  {
    id: 'ruins_3f', name: 'ルーンの さいだん', theme: 'ruins', bgm: 'hq', battleBg: 'ruins', roofed: true,
    rows: [
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXX^XXXXXXXXXXX',
      'XXXXXXXXXXXpppXXXXXXXXXX',
      'XXXXXXXXXpppppppXXXXXXXX',
      'XXXXXXXXXpppppppXXXXXXXX',
      'XXXXXXXXXpppppppXXXXXXXX',
      'XXXXXXXXXpppppppXXXXXXXX',
      'XXXXXXXXXpppppppXXXXXXXX',
      'XXXXXXXXXXXpppXXXXXXXXXX',
      'XXXXpRppppppppppppRpXXXX',
      'XXXXppppppppppppppppXXXX',
      'XXpppRppppppppppppRpppXX',
      'XXppppppppppppppppppppXX',
      'XXpppRppppppppppppRpppXX',
      'XXppppppppppppppppppppXX',
      'XXpppRppppppppppppRpppXX',
      'XXXXppppppppppppppppXXXX',
      'XXXXpRppppppppppppRpXXXX',
      'XXXXXXXXXXXX^XXXXXXXXXXX',
    ],
    objects: [
      { kind: 'decor', x: 12, y: 4, sprite: 'altar', solid: true, text: 'ルーンの さいだん。\nいくつもの ルーンいしが はめこまれている。' },
      { kind: 'decor', x: 12, y: 2, sprite: 'rune_stone', solid: true, hideIf: FLAGS.bridgeOpen, text: 'ルーンの ふういん。 びくとも しない。' },
      { kind: 'decor', x: 9, y: 5, sprite: 'rune_stone', solid: true },
      { kind: 'decor', x: 15, y: 5, sprite: 'rune_stone', solid: true },
      { kind: 'decor', x: 9, y: 8, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 15, y: 8, sprite: 'lamp', solid: true },
      { kind: 'trainer', x: 7, y: 15, trainer: 'ruins_g9', sprite: 'grunt_m', facing: 'right', sight: 4 },
      { kind: 'trainer', x: 16, y: 12, trainer: 'ruins_g10', sprite: 'grunt_f', facing: 'left', sight: 4 },
      { kind: 'npc', id: 'yunagi', x: 12, y: 5, sprite: 'yunagi', facing: 'up', move: 'still', hideIf: FLAGS.bridgeOpen },
      { kind: 'npc', id: 'prof', x: 12, y: 18, sprite: 'tsukumo', facing: 'up', move: 'still', showIf: F3.never },
      { kind: 'trigger', x: 11, y: 9, w: 3, h: 1, hideIf: FLAGS.bridgeOpen, script: altarEvent },
      { kind: 'item', x: 2, y: 16, item: 'drop_all', flag: 'item_ruins_3f_1', hidden: true },
      { kind: 'item', x: 21, y: 12, item: 'pp_all', flag: 'item_ruins_3f_2' },
      { kind: 'sign', x: 12, y: 3, style: 'none', text: 'かいだんの むこうから つよい かぜが\nふきこんで くる……' },
    ],
    warps: [
      { x: 12, y: 19, to: 'ruins_2f', tx: 24, ty: 3, facing: 'down' },
      { x: 12, y: 2, to: 'sky_bridge', tx: 12, ty: 46, facing: 'up' },
    ],
  },
];

