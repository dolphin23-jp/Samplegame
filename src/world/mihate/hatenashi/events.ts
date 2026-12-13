/**
 * ハテナシの はらの できごと（docs/v2/STORY.md §11.19・§11.21・§11.22。台本の ことばを そのまま 写す）。
 *  - 西の 入口の タビ、霧の みはり、北の おかの ぬしの 知らせ
 *  - はぐれた むれの 子（風の門・いしの わ）と しるべいし 2・3
 *  - ひとつ岩の 霧: ヨハク団（できごとの 数 mh_yohaku_inc で 3 通り）・ハコベと タッグ・しるべいしを たてなおす・アブミ
 *  - 雷雨の よるの ひとり木（依頼 Q23）
 */
import type { Script, ScriptCtx } from '../../types';
import { talk } from '../cast';
import { approach } from './common';
import { HF, LM, Q, VAR_YOHAKU } from './flags';

const GUARD = 'ワダチの みはり';
const A = 'ぬりてA';
const B = 'ぬりてB';

/** 3 つの しるべいしが そろったら あらまし図 */
function checkSurvey(s: ScriptCtx): void {
  if (s.flag(HF.st1) && s.flag(HF.st2) && s.flag(HF.st3)) s.set(HF.survey);
}

// ------------------------------------------------------------ 西の 入口（タビ）
export const tabiIntroScript: Script = async (s) => {
  if (s.flag(HF.metTabi)) return;
  s.bgm('mh_plains');
  await s.wait(20);
  await s.say('……！\nどこまでも くさの うみが つづいている。');
  await approach(s, 'tabi_intro', 9, ['right', 'up', 'down']);
  await talk(s, 'tabi', null, 'おーい！ そこの きみ！\nその わんしょう、 そくずいんの ひと？');
  await talk(s, 'tabi', null, 'ぼくは タビ。 ワダチむらの のりて。\n…… まだ みならい だけどね。');
  await talk(s, 'tabi', null, 'ハテナシは はじめて？\nなら「かぜみち」を おしえて あげる。');
  await talk(s, 'tabi', null, 'ほら、 くさが ひとつの むきに\nながれてる ところ が あるでしょ。');
  await talk(s, 'tabi', null, 'あれが かぜみち。 のると かぜに\nはこばれて いっきに すすめるんだ。');
  await talk(s, 'tabi', null, 'ひるは うみかぜで きたへ。\nよるは やまかぜで みなみへ。');
  await talk(s, 'tabi', null, 'とちゅうの はなの わの ところで\nおりられるよ。 ためして みて！');
  await talk(s, 'tabi', null, '…… それより きいて。\nワダチは いま たいへん なんだ。');
  await talk(s, 'tabi', null, 'ひとつ いわの ほうから まいばん\nきりが ひろがって きて……');
  await talk(s, 'tabi', null, 'むれの こどもが 3びき\nはぐれちゃった。');
  await talk(s, 'tabi', null, 'ぼくらの おかしらの アブミさんも\nさがしに いった きり もどらない。');
  await talk(s, 'tabi', null, 'ワダチむらは この はらの ひがし。\nみんなに はなしを きいて あげて！');
  await talk(s, 'tabi', null, 'あ、 それと きたの おかには\nまだ ちかづかない ほうが いいよ。');
  await talk(s, 'tabi', null, 'でっかい ぬしが いるんだ。\nぼく まえに ふっとばされた。');
  await s.fadeOut(12);
  s.hide('tabi_intro');
  await s.fadeIn(12);
  s.set(HF.metTabi);
  s.restoreBgm();
};

// ------------------------------------------------------------ 霧の みはり
export const guardScript: Script = async (s) => {
  if (s.flag(HF.inc)) {
    await s.say('きりが はれた！ ひとつ いわが\nこんなに おおきかったとは！', GUARD);
    return;
  }
  if (!s.flag(HF.asked)) {
    await s.say('この きりの なかは まよう ばかりだ。\nはいると いりぐちに もどされる。', GUARD);
    await s.say('まずは ワダチむらで\nわけを きいて きて くれないか。', GUARD);
    return;
  }
  if (s.has('harikobako')) {
    await s.say('{player}は はりばこを みせた。');
    await s.say('はりばこ？ ほうい じしゃく か。\nそれが あれば きりの なかでも……。', GUARD);
  }
  await s.say('たのむ、 みならいさん。\nアブミさんを さがして くれ！', GUARD);
};

/** 霧に はじめて 入った */
export const fogEntryScript: Script = async (s) => {
  if (s.flag(HF.fogSeen)) return;
  s.set(HF.fogSeen);
  await s.say('きりが こくて まわりが\nほとんど みえない……。');
  if (s.has('harikobako')) {
    await s.say('{player}は おばあちゃんの\nはりばこを とりだした。');
    await s.say('はりが ふるえて……\nある ほうを さしている！');
  }
};

// ------------------------------------------------------------ 北の おかの ぬし
export const nushiNearScript: Script = async (s) => {
  if (s.flag(HF.nushiNear)) return;
  s.set(HF.nushiNear);
  await s.say('…… おおきな けものの けはい。\nいまは まだ はやい かも しれない。');
};

// ------------------------------------------------------------ はぐれた 子
/** 風の門の 子（とげの しげみに かこまれている） */
export const youngNScript: Script = async (s) => {
  await s.say('むれの こどもだ！\nとげの しげみに かこまれて うごけない。');
  await s.say('{sp:hanekoma}は こわがって\nふるえている……。');
  if (!s.has('yabukiri')) {
    await s.say('とげの ある しげみだ。\nなにか きる どうぐが あれば……。');
    return;
  }
  if (!(await s.yesno('やぶきりナタで しげみを きりますか？'))) {
    await s.say('…… このまま には\nして おけない。');
    return;
  }
  s.sfx('whoosh');
  await s.say('{player}と {sp:lead}は\nそっと しげみを きりひらいた！');
  await s.cry('hanekoma');
  await s.say('{sp:hanekoma}は {player}の\nにおいを くんくん かいだ。');
  await s.say('…… そして かぜみちの ほうへ\nかけだして いった！');
  s.hide('young_n');
  await s.say('きっと ワダチへ かえったのだろう。');
  s.set(HF.youngN);
};

/** いしの わの 子（おびえて にげまわる → つれあるきの 子が よりそう） */
export const youngSwScript: Script = async (s) => {
  await s.say('むれの こどもだ！\nいしの わの なかで まるく なってる。');
  await s.say('{player}が ちかづくと……');
  await s.exclaim('young_sw');
  // いしの わの 中を ぐるっと 1 しゅう
  await s.move('young_sw', 'uulllddddrrruu', { speed: 2 });
  await s.say('{sp:hanekoma}は おびえて\nにげまわっている！');
  await s.say('{sp:lead}が そっと\nよりそった……。');
  await s.say('{sp:hanekoma}は すこし\nおちついた みたいだ。');
  await s.cry('hanekoma');
  await s.say('{sp:hanekoma}は ひがしの ほうへ\nかけだして いった！');
  s.hide('young_sw');
  await s.say('きっと ワダチへ かえったのだろう。');
  s.set(HF.youngSw);
};

/** しるべいし（n: 風の門・sw: いしの わ）。子が 前に いる あいだは さわれない */
export function shirubeScript(which: 'n' | 'sw'): Script {
  const flag = which === 'n' ? HF.st2 : HF.st3;
  return async (s) => {
    await s.say('しるべいしだ。 てっぺんに\nそくずいんの しるしが ある。');
    if (s.flag(flag)) return;
    await s.say('{player}は しるべいしに\nてを あてた。');
    s.sfx('confirm');
    await s.say(which === 'n' ? 'そくずちょうに ハテナシの\nきたがわが かきこまれた！' : 'そくずちょうに ハテナシの\nみなみがわが かきこまれた！');
    s.set(flag);
    checkSurvey(s);
  };
}

// ------------------------------------------------------------ ひとつ岩
export const rockScript: Script = async (s) => {
  if (!s.flag(HF.inc)) { await s.say('おおきな いわだ。\nきりで てっぺんが みえない。'); return; }
  await s.say('くさの うみに ひとつだけ\nそびえる おおきな いわ。');
  await s.landmark(LM.hitotsuiwa);
};

/** ヨハク団の できごと（晴れた 所に 入った とき） */
export const yohakuScript: Script = async (s) => {
  if (s.flag(HF.gruntsBeaten)) return;
  const inc = s.getVar(VAR_YOHAKU);
  s.face('grunt_a', 'up');
  s.face('grunt_b', 'up');
  if (inc === 0) {
    await s.say('よーし、 ぬけた ぬけた！\nこれで ひとつ いわも まっしろだ。', A);
    await s.say('ランタンの きり、\nもうすこし こく しとこうか。', B);
  }
  s.faceToPlayer('grunt_a');
  s.faceToPlayer('grunt_b');
  void s.exclaim('grunt_b');
  await s.exclaim('grunt_a');
  s.bgm('mh_yohaku');
  if (inc === 0) {
    if (!s.flag(HF.hakobeFog)) {
      await s.say('うわっ、 だれだ！？\nこの きりを どうやって ぬけて きた！', A);
      await s.say('その わんしょう……\nそくずいんの みならい だな！', B);
      await s.say('いいか、 よく きけ！\nわたしたちは ヨハクだん！', A);
      await s.say('ちずに よはくを\nとりもどす もの！', B);
      await s.say('ちずに のれば ひとが くる。\nひとが くれば とちが あらされる。', A);
      await s.say('だから かかれる まえに\nまっしろに もどして やるのさ！', B);
      await s.say('じゃまを するなら\nおまえも ぬりつぶす！', A);
    } else {
      await s.say('また きたのか！\nこんどこそ ぬりつぶす！', A);
    }
    // ハコベが 霧の 中から はしって くる
    if (!s.flag(HF.hakobeFog)) {
      await talk(s, 'hakobe', 'きりっ', 'まったーーっ！！');
      await approach(s, 'hakobe_fog', 4, ['down', 'right', 'left']);
      await talk(s, 'hakobe', 'しんぱい', 'はあ、 はあ……！ {player}の\nあしあと、 おいかけて きたの！');
      await talk(s, 'hakobe', 'ぷくー', 'その しろい まる！ ひがたの\nしるべぐいを ぬいたのも あなたたち？');
      await s.say('…… ひがた？\nああ、 あれは うちの はん じゃない。', B);
      await s.say('よけいな こと いうな！\nどっちに しても ヨハクだん だ！', A);
      await talk(s, 'hakobe', 'きりっ', '{player}、 いっしょに たたかお！\nわたしと {sp:yadomochi}も いく！');
      s.set(HF.hakobeFog);
    } else {
      await approach(s, 'hakobe_fog', 4, ['down', 'right', 'left']);
      await talk(s, 'hakobe', 'きりっ', 'もう いちど！\n{player}、 いっしょに たたかお！');
    }
    if (!(await s.battle('mh_grunt_tag_hatenashi', { partner: 'hakobe_tag1' }))) return;
    await s.say('うう…… ふたりがかりは\nずるいぞ……！', A);
    await s.say('…… なあ。 きりの なかで ないてた\nむれの こ、 だいじょうぶ かな。', B);
    await s.say('しっ！\nいまは それどころじゃ ない！', A);
    await s.say('…… わたしたちは だれも\nきずつけない。 けすのは ちずだけだ。', A);
    await s.say('ちずが ふえれば ひとが くる……\nって だんちょうも いってたし。', B);
    await s.say('おぼえて おけ！\nよはくは かならず とりもどす！', A);
  } else if (inc === 1) {
    await s.say('…… その わんしょう。\nおまえが うわさの みならい だな？', A);
    await s.say('よその くいきで なかまが\nやられたって きいたぞ。', B);
    await s.say('ここでは そうは いかない！\nよはくに かえれ！', A);
    if (!(await s.battle('mh_grunt_hatenashi_a'))) return;
    if (!(await s.battle('mh_grunt_hatenashi_b'))) return;
    await s.say('…… つよい。 これが\nそくずいんの みならい……。', B);
    await s.say('ひけ、 ひけー！\nランタンだけは わすれるな！', A);
  } else {
    await s.say('また おまえか！\nボカシさまの いった とおりだ……。', A);
    await s.say('「わんしょうの こには きを つけろ」\nって ほんとだった！', B);
    await s.say('…… ボカシさまは「ひとを\nきずつけるな」とも いってたけど。', A);
    await s.say('とにかく じゃまは させない！\nぬりつぶせー！', B);
    if (!(await s.battle('mh_grunt_hatenashi_a'))) return;
    if (!(await s.battle('mh_grunt_hatenashi_b'))) return;
    await s.say('おぼえてろー！\nボカシさまに いいつけてやる！', A);
  }
  // ぬりて 2 人 にげる
  await s.fadeOut(16);
  s.hide('grunt_a');
  s.hide('grunt_b');
  s.set(HF.gruntsBeaten);
  await s.fadeIn(16);
  s.restoreBgm();
  await s.say('ぬかれた しるべいしが\nころがっている。');
  if (inc === 0) await talk(s, 'hakobe', 'にかっ', '{player}、 もとの あなに\nもどして あげよう！');
};

/** ころがった しるべいしを たてなおす → 霧が 晴れる → アブミ */
export const stoneScript: Script = async (s) => {
  if (!s.flag(HF.gruntsBeaten)) {
    await s.say('ぬかれた しるべいしが\nころがっている。');
    return;
  }
  const inc = s.getVar(VAR_YOHAKU);
  const hakobe = inc === 0;
  await s.say('{player}は しるべいしを\nもとの あなに たてなおした。');
  s.sfx('confirm');
  await s.fadeOut(20);
  s.set(HF.st1);
  s.set(HF.inc);
  s.setVar(VAR_YOHAKU, inc + 1);
  if (hakobe) s.set(HF.tag1);
  checkSurvey(s);
  await s.wait(20);
  await s.fadeIn(30);
  s.bgm('mh_plains');
  await s.say('きりが すうっと\nはれていく……！');
  await s.say('そくずちょうに ひとつ いわの\nまわりが かきこまれた！');
  if (hakobe) {
    await talk(s, 'hakobe', 'びっくり', '…… あれ？ さっきまで ここに\nいた こが いない。');
    await talk(s, 'hakobe', 'しんぱい', 'きりの なかで しか みた こと\nない いきもの だったのに……。');
    await talk(s, 'hakobe', 'しんぱい', 'きりが はれたら\nいなく なっちゃった。');
    await talk(s, 'hakobe', 'きりっ', '…… きりの なかでしか\nくらせない こも いるのかな。 メモ しとこ。');
  }
  // アブミが 3 匹めの 子を つれて 東から
  await talk(s, 'abumi', 'わらう', 'おーい！ だれか いるのかい！');
  await approach(s, 'abumi_fog', 5, ['right', 'down', 'up', 'left']);
  await talk(s, 'abumi', 'ふつう', 'きりが はれたと おもったら……\nこどもが いるじゃ ないか！');
  if (hakobe) {
    await talk(s, 'hakobe', 'ぷくー', 'こ、 こどもって いわないで ください！\nわたしは ナガメせんせいの じょしゅ です！');
    await talk(s, 'abumi', 'わらう', 'あっはっは！ そりゃ しつれい！');
  }
  await talk(s, 'abumi', 'ふつう', 'きりを はらって くれたのは\nあんた かい？');
  await talk(s, 'abumi', 'わらう', 'たすかったよ！ ほんとに\nたすかった！');
  await talk(s, 'abumi', 'ふつう', 'あたしは アブミ。 ワダチむらの\nきゃらばんの おかしら さ。');
  await talk(s, 'abumi', 'ふつう', 'この こは 3びきめの はぐれっこ。\nきりの なかで やっと みつけたんだ。');
  await talk(s, 'abumi', 'ふつう', '…… けど そこから まる 2にち、\nでぐちが わからなくてね！');
  await talk(s, 'abumi', 'わらう', 'いやー、 まいった まいった！\nあっはっは！');
  if (s.flag(HF.youngN) && s.flag(HF.youngSw)) {
    await talk(s, 'abumi', 'まじめ', '…… え？ ほかの ふたりも\nあんたが みつけて くれたって？');
    await talk(s, 'abumi', 'わらう', 'なんて こった。 あたまが\nあがらないよ！');
  } else {
    await talk(s, 'abumi', 'まじめ', 'のこりの こたちも\nどこかで ないてる はず……。');
    await talk(s, 'abumi', 'まじめ', 'かぜの もんと いしの わ。\nあたしも これから さがすよ。');
  }
  await talk(s, 'abumi', 'まじめ', '…… その わんしょう。 そうか、\nあんた そくずいんの みならい だね。');
  await talk(s, 'abumi', 'ふつう', 'むらへ かえったら\nおれいを させとくれ。');
  await talk(s, 'abumi', 'わらう', 'さきに いってるよ！\nコマが まちくたびれてる だろうからね！');
  await s.fadeOut(12);
  s.hide('abumi_fog');
  await s.fadeIn(12);
  s.set(HF.abumiBack);
  if (hakobe) {
    await talk(s, 'hakobe', 'にかっ', 'わたしは ここで もうすこし\nしらべていく！');
    await talk(s, 'hakobe', 'きらきら', 'きりの なかの あの こ、\nまた あえる かも しれないもん。');
    await talk(s, 'hakobe', 'にかっ', 'またね、 {player}！\nアブミさんに よろしく！');
    await s.fadeOut(12);
    s.hide('hakobe_fog');
    await s.fadeIn(12);
  }
};

// ------------------------------------------------------------ 雷雨の よるの ひとり木（Q23）
export const stormTreeScript: Script = async (s) => {
  if (s.flag(HF.q23Seen)) return;
  if (s.quest(Q.q23) !== 'active') return;
  await s.say('ひとり木の したに むれが\nよりそって いる……。');
  await s.say('その まんなかに ひときわ\nおおきな かげが みえた。');
  await s.shake(20);
  await s.say('ゴロゴロ…… ピカッ！\nかげは きたの おかへ きえた。');
  s.set(HF.q23Seen);
};
