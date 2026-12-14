/**
 * 終章 トオミじま と ヨハク団の 本拠の できごと（docs/v2/STORY.md §2.6・§4.2・§4.3・§5.6 F1〜F3、WORLD.md §4.15）。
 *  - 土手道を わたって 着く（ひとこと）→ 南の 門の ぬりて 2 人が 道を あける（「ひとが まよう の は いやだった」）
 *  - 院の 野営（ナガメ・ハコベ。ナガメが 回復）。F3 の あとは 北の はな（塔への 土手道の たもと）へ うつる
 *  - 本拠 2 かい: カスレ さいごの 勝負（F1 mh_kasure_last）
 *  - 本拠 3 かい: 団長 ウスズミ（F2 mh_usuzumi_defeated）→ イトの 親友・はりばこ・そくずちょう を 見て 杖を おく・天測儀と 刻みの主の はなし
 *    → 北の 霧が ひいて 塔への 土手道が あらわれる（F3 mh_tensoku_open）
 * 伝承 26（遠見台の 下の ウスズミの メモ）・27（本拠 3 かいの 裏日誌）。
 */
import type { Script, ScriptCtx } from '../../types';
import { talk } from '../cast';
import { TE } from '../tensoku/flags';
import { BASE_DOOR } from './field';
import { LM, TO } from './flags';

// ------------------------------------------------------------ トオミじま
/** 土手道の 上（はじめて 着いた とき） */
export const arriveScript: Script = async (s) => {
  if (s.flag(TO.arrive)) return;
  s.set(TO.arrive);
  await s.say('きりの かべが きえた あとに、\nながい どてみちが のびていた。');
  await s.say('―― トオミじま。 じゅうねん\nきりの なかに きえていた しま。');
  await s.landmark(LM.dotemichi);
  await s.say('しまの まんなかに ふるい とおみだい。\nしろい まるの はたが はためいている。');
};

/** 南の 門の ぬりて 2 人（道を あける） */
export const gruntGateScript: Script = async (s) => {
  if (s.flag(TO.gruntPass)) return;
  s.face('player', 'up');
  await s.exclaim('grunt_gate_a');
  await s.say('と、 とまれ！ ここから さきは\nヨハクだんの ほんきょ だ！', 'ヨハクだん ぬりて');
  await s.say('…… まって。\nこの こ、 ノロシで みた こ だよ。', 'ヨハクだん ぬりて');
  await s.say('のろしの ひが きえた よる、\nまちの ひとが まちの なまえを……', 'ヨハクだん ぬりて');
  await s.say('わすれて いくのを みてた。\nわたし、 なにも できなかった。', 'ヨハクだん ぬりて');
  await s.say('…… おれも だ。\nだれも きずつけない って きいたんだ。', 'ヨハクだん ぬりて');
  await s.say('ひとが まよう の は\nいやだった。 ほんとうは。', 'ヨハクだん ぬりて');
  await s.say('いけよ。 だんちょうは うえに いる。\nカスレさんは…… とめられない かも。', 'ヨハクだん ぬりて');
  await s.move('grunt_gate_a', 'uuul');
  await s.move('grunt_gate_b', 'uuur');
  s.face('grunt_gate_a', 'right');
  s.face('grunt_gate_b', 'left');
  s.set(TO.gruntPass);
};

/** 門の よこに よけた ぬりて */
export const gruntAsideA: Script = async (s) => {
  await s.say('しろい まるは なかが からっぽ。\nなにを いれるかは きめて なかった。', 'ヨハクだん ぬりて');
};
export const gruntAsideB: Script = async (s) => {
  if (s.flag(TO.usuzumi)) await s.say('だんちょうが つえを おいた って……\nほんとう なんだね。', 'ヨハクだん ぬりて');
  else await s.say('きを つけて。 うえの ほうは\nまだ みんな いきりたってる。', 'ヨハクだん ぬりて');
};

/** ナガメ（院の 野営。回復。F3 の あとは 北の はな） */
export const nagameScript: Script = async (s) => {
  if (!s.flag(TO.campTalk)) {
    s.set(TO.campTalk);
    await talk(s, 'nagame', 'わくわく', '{player}！ やっぱり きたね！\nトオミじま、 ほんとうに あった！');
    await talk(s, 'nagame', 'まじめ', 'いんちょうも ふねで こっちへ\nむかってる。 てんそくの とうへ。');
    await talk(s, 'nagame', 'かんがえる', 'でも とうは きたの きりの おく。\nまだ だれも ちかづけない の。');
    await talk(s, 'nagame', 'まじめ', 'きりを うごかせる のは……\nとおみだいの ヨハクだん だけ かも。');
  }
  if (s.flag(TO.tensokuOpen)) await talk(s, 'nagame', 'まじめ', 'この さきが てんそくの とう。\nげんきに して から いこう！');
  else await talk(s, 'nagame', 'にっこり', 'つかれたら ここで やすんで いって。\nなかまも げんきに して あげる！');
  await s.heal();
  await talk(s, 'nagame', 'にっこり', 'はい、 げんき いっぱい！\nいってらっしゃい！');
};

/** ハコベ（院の 野営。島の いきものの はなし） */
export const hakobeScript: Script = async (s) => {
  if (s.flag(TO.tensokuOpen)) {
    await talk(s, 'hakobe', 'きりっ', 'わたしも あとから いくね。\nとうの いきもの、 しらべたいもん！');
    return;
  }
  await talk(s, 'hakobe', 'きらきら', 'じゅうねん だれも こなかった しま、\nいきもの だらけ なんだよ！');
  await talk(s, 'hakobe', 'しんぱい', 'でも ヨハクだんの ひとたち……\nみんな つかれた かお してた。');
};

/** 遠見台の 下の メモ（伝承 26） */
export const lore26Script: Script = async (s) => {
  await s.say('いしの すきまに おりたたんだ\nかみが はさまっている。');
  await s.say('ほそい ふでの じ。\n「わたしは しょこで それを よんだ。」');
  await s.say('「だれにも いえなかった。\nイトにも。」');
  if (!s.flag(TO.lore26)) {
    s.set(TO.lore26);
    await s.say('{player}は メモの ことを\nそくずちょうに かきうつした。');
  }
};

/** 旧測図隊の 野営の あと（くずれた いしぶみ） */
export const campRuinScript: Script = async (s) => {
  await s.say('くずれた いしぶみ。\n「そくずたい ここに やえいす」');
  await s.say('その したに、 あとから ほられた\nちいさな じ。「ここで ひとり しんだ」');
  if (!s.flag(TO.campRuin)) s.set(TO.campRuin);
  await s.landmark(LM.campRuin);
};

/** 北の はな（F3 の まえは 霧の むこうに なにも 見えない） */
export const northCapeScript: Script = async (s) => {
  await s.landmark(LM.kitanohana);
  if (s.flag(TO.tensokuOpen)) {
    await s.say('きりの はれた うみの むこうに\nしろい とうが そびえている。');
    await s.say('―― てんそくの とう。\nどてみちが まっすぐ つづいている。');
    return;
  }
  await s.say('きたの うみは まっしろな きり。\nおくに なにか たかい ものの かげ……');
  if (!s.flag(TO.northFog)) {
    s.set(TO.northFog);
    await s.say('きりに ちかい くいに しろい まるの\nランタンが いくつも つるされている。');
    await s.say('この きりは ヨハクだんが\nたもって いる のかも しれない。');
  }
};

// ------------------------------------------------------------ 本拠
export const baseEnterScript: Script = async (s) => {
  if (s.flag(TO.baseEnter)) return;
  s.set(TO.baseEnter);
  await s.say('かべと いう かべに しろい まる。\nそくずたいの しるしが ぬりつぶしてある。');
  await s.landmark(LM.toomidai);
};

/** 本拠 2 かい: カスレ さいごの 勝負（F1） */
export const kasureLastScript: Script = async (s) => {
  if (s.flag(TO.kasureLast)) return;
  s.face('player', 'up');
  s.bgm('mh_mystery');
  await talk(s, 'kasure', 'つめたい', '…… きたか。\nふえも、 やぐらも、 もう ない。');
  await s.exclaim('kasure_to');
  await talk(s, 'kasure', 'いかり', 'きりの ぬしは しずまり、\nしまは みつかった。 おまえの せいで。');
  await talk(s, 'kasure', 'なげき', 'おれの しまも そうだった。\nちずに のって、 ひとが きて……');
  await talk(s, 'kasure', 'なげき', 'やまは けずられ、 いりえは うまり、\nなまえだけが ちずに のこった。');
  await talk(s, 'kasure', 'にらむ', 'だから けす。 なにもかも。\n…… さいごの しょうぶだ。');
  if (!(await s.battle('mh_admin_kasure_to'))) return;
  s.bgm('mh_mystery');
  await talk(s, 'kasure', 'がくぜん', '…… まけた、 か。\nふえも なく、 おれ ひとりでは。');
  await talk(s, 'kasure', 'なげき', 'こどもの ころ、 あの しまの\nいりえで よく およいだ。');
  await talk(s, 'kasure', 'つめたい', 'もう どこにも ない。\n…… おまえの ちずにも、 ない。');
  await talk(s, 'kasure', 'つめたい', 'だんちょうは うえだ。\nいけ。 おれは もう とめない。');
  await s.fadeOut(16);
  s.hide('kasure_to');
  s.set(TO.kasureLast);
  await s.fadeIn(16);
  s.restoreBgm();
};

/** 本拠 3 かいの 裏日誌（伝承 27） */
export const lore27Script: Script = async (s) => {
  await s.say('ふるい にっしの ほんもの。\nひょうしに「スミナワ ハジメ」。');
  await s.say('「わたしは そらが ほしかった。\nだれより さきに、 だれより たかく」');
  if (!s.flag(TO.lore27)) {
    s.set(TO.lore27);
    await s.say('ツヅリが うつした ページと\nおなじ ことばだ……。');
  }
};

/** 本拠 3 かい: 団長 ウスズミ（F2）→ 塔への 土手道（F3） */
export const usuzumiScript: Script = async (s) => {
  if (s.flag(TO.usuzumi)) return;
  s.face('player', 'up');
  s.bgm('mh_mystery');
  await talk(s, 'usuzumi', 'しずか', '…… よく きたね、 {player}。\nイトの まご。');
  await talk(s, 'usuzumi', 'ほほえむ', 'おどろいた？ わたしと イトは\nむかし、 いんの みならい どうし。');
  await talk(s, 'usuzumi', 'しずか', 'その はりばこ。\nわたしが イトに おくった もの。');
  s.sfx('shine');
  await s.say('{player}の はりばこが\nかすかに あおく ひかった。');
  s.set(TO.needleGlow);
  await talk(s, 'usuzumi', 'かなしい', 'はりには きりの ぬしの うろこ。\nきりの なかでも まよわない ように。');
  await talk(s, 'usuzumi', 'きびしい', 'でも わたしは しょこで ほんとうの\nきろくを よんで しまった。');
  await talk(s, 'usuzumi', 'きびしい', 'ちずに のれば ひとが くる。\nひとが くれば うばう。');
  await talk(s, 'usuzumi', 'くるしむ', 'わたしは…… それしか\nみて こなかった。');
  await talk(s, 'usuzumi', 'きびしい', 'みせて ごらん、 あなたの ちず。\n…… たたかいで。');
  if (!(await s.battle('mh_boss_usuzumi'))) return;
  s.bgm('mh_mystery');
  await talk(s, 'usuzumi', 'しずか', '…… つよい こ。\nその そくずちょう、 みせて くれる？');
  await s.say('{player}は そくずちょうを\nひらいて みせた。');
  await talk(s, 'usuzumi', 'しずか', 'これは…… いきものの しるし。\nハコベって こ の じ かしら。');
  await talk(s, 'usuzumi', 'ほほえむ', 'ここは きえた しまの ところ。\n「ときどき みえる」…… ですって。');
  await talk(s, 'usuzumi', 'かなしい', 'うばう ための せん じゃ ない。\nまよわない ための せん。');
  await talk(s, 'usuzumi', 'ほほえむ', '…… よはくは のこして ある のね。\nわたしの ねがいも、 ここに ある。');
  s.sfx('thud');
  await s.say('ウスズミは しずかに\nつえを ゆかに おいた。');
  s.set(TO.usuzumi);
  s.hide('usuzumi_to');
  s.show('usuzumi_after');
  await talk(s, 'usuzumi', 'きめたかお', 'きいて、 {player}。\nだいじな はなしが ある。');
  await talk(s, 'usuzumi', 'きびしい', 'てんそくの とうの てっぺんの\nてんそくぎは、 いまも そらの つぎめを');
  await talk(s, 'usuzumi', 'きびしい', 'おさえている。 その したに\nきざみの ぬしが ねむっている。');
  await talk(s, 'usuzumi', 'くるしむ', 'ぬしが めを さませば、 そらを\nずっと とじるか…… また さくか。');
  await talk(s, 'usuzumi', 'きめたかお', 'とうへの みちを ひらく。\nきたの きりは わたしたちが たもっていた。');
  await s.fadeOut(16);
  s.sfx('whoosh');
  await s.wait(20);
  await s.fadeIn(16);
  await s.say('とおくで きりが ほどけて いく\nおとが した……。');
  s.set(TO.tensokuOpen);
  await talk(s, 'usuzumi', 'しずか', 'きたの はなから どてみちを。\nイトに…… よろしく。');
  s.restoreBgm();
};

/** 杖を おいた あとの ウスズミ */
export const usuzumiAfterScript: Script = async (s: ScriptCtx) => {
  if (s.flag(TE.kizamiDone)) {
    await talk(s, 'usuzumi', 'ほほえむ', 'そらに みちが うかんだ のね。\nここからも よく みえた。');
    return;
  }
  await talk(s, 'usuzumi', 'しずか', 'きざみの ぬしは いかって いる。\nでも、 にくまないで あげて。');
  if (!(await s.yesno('したまで おくろうか？'))) return;
  await s.fadeOut(16);
  // 遠見台の 扉の 前（field.ts の BASE_DOOR の ひとつ 下）
  await s.warp('toomi', BASE_DOOR.x, BASE_DOOR.y + 1, 'down');
  await s.fadeIn(16);
};
