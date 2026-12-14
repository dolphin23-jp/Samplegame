/**
 * アシナミしつげんの できごと（docs/v2/STORY.md §3.9 の ヒシの 寄り道の 話、§5.2 A5〜A8、WORLD.md §4.4）。
 *  - 東の 入口の 潮の ひとこと、水門（内側から あけると みおすじが ひあがる）、島の 舟こぎ（取り残さない）
 *  - しおみばしら: ヨハク団（できごとの 数 mh_yohaku_inc で 3 通り。0 なら ハコベと タッグ）→ しるべいしを たてなおす → ヒシ
 *  - 霧の 中州に 取り残された 子（はりばこ）
 *  - しるべいし 2・3、くすりぐさ（依頼 Q16）、よるの あおび（依頼）
 */
import type { Script, ScriptCtx } from '../../types';
import { seaTide } from '../../../game/tide';
import { talk } from '../cast';
import { approach } from '../hatenashi/common';
import { AF, LM, Q, VAR_YOHAKU } from './flags';

const A = 'ぬりてA';
const B = 'ぬりてB';
const FISHER = 'りょうし';

/** いまの 海の 潮（雨・あらしの 日は みちしお） */
export async function tideNow(s: ScriptCtx): Promise<'high' | 'low'> {
  return s.ext(({ field }) => seaTide(field.time.minute, field.weather));
}

/** 3 つの しるべいしが そろったら あらまし図 */
function checkSurvey(s: ScriptCtx): void {
  if (s.flag(AF.st1) && s.flag(AF.st2) && s.flag(AF.st3)) s.set(AF.survey);
}

// ------------------------------------------------------------ 東の 入口（潮の ひとこと）
export const tideHintScript: Script = async (s) => {
  if (s.flag(AF.tideHint)) return;
  s.set(AF.tideHint);
  if ((await tideNow(s)) === 'high') {
    await s.say('みおすじに みずが なみなみと\nみちている……。');
    await s.say('みずの うえに あしの いかだが\nぷかぷか ういて いる。');
  } else {
    await s.say('みずが ひいて みおすじの\nそこの どろが みえている……。');
    await s.say('ところどころ すなの みちが\nかおを だして いる。');
  }
  await s.say('しおの みちひきで\nみちが かわる らしい。');
};

// ------------------------------------------------------------ 水門
export const gateScript: Script = async (s) => {
  const p = s.pos();
  if (s.flag(AF.suimon)) {
    await s.say('すいもんは ひらいている。\nひがしの みおすじは ひあがった ままだ。');
    await s.landmark(LM.suimon);
    return;
  }
  if (p.x >= 44) {
    await s.say('おおきな すいもんだ。\nくるまは むこうがわに ついている。');
    return;
  }
  await s.say('すいもんの くるまだ。\nまわすと とびらが あがる らしい。');
  if (!(await s.yesno('くるまを まわしますか？'))) return;
  s.sfx('crack');
  await s.say('{player}と {sp:lead}は\nちからいっぱい くるまを まわした！');
  s.shake(30);
  s.sfx('door');
  s.set(AF.suimon);
  await s.wait(30);
  await s.say('ゴゴゴゴ……！\nひがしの みおすじの みずが ひいていく！');
  await s.say('ひがしの いりぐちまで\nどろの ちかみちが できた！');
  await s.landmark(LM.suimon);
};

// ------------------------------------------------------------ 島の 舟こぎ（取り残さない）
export const boatmanScript: Script = async (s) => {
  const n = 'ふなこぎ';
  await s.say('みはりとうの しまは しおが みちると\nとりのこされる からね。', n);
  if (!(await s.yesno('まんなかの いたの みちまで のせて もらう？'))) {
    await s.say('かえりたく なったら\nいつでも いいな。', n);
    return;
  }
  await s.fadeOut(16);
  s.sfx('splash');
  await s.warp('ashinami', 40, 50, 'down');
  await s.fadeIn(16);
  await s.say('ぎっこ ぎっこ……\nまんなかの いたの みちに ついた。');
};

// ------------------------------------------------------------ しおみばしら
export const pillarScript: Script = async (s) => {
  if (!s.flag(AF.st1)) {
    await s.say('しおの めもりの ついた はしら。\n…… めもりが ずれて いる？');
    await s.say('しるべいしが ぬかれて\nはしらが かたむいた みたいだ。');
    return;
  }
  const t = await tideNow(s);
  await s.say(`しおみばしらの めもり。\nいまは ${t === 'high' ? 'みちしお' : 'ひきしお'}を さしている。`);
  await s.say('ひきしおは あさの 6じと\nよるの 6じから 6じかん。');
  await s.say('あめの ひは いちにちじゅう\nみちしお。 わすれずに。');
  await s.landmark(LM.shiomi);
};

/** ヨハク団（しおみばしらの 丘に 入った とき・話しかけた とき） */
export const yohakuScript: Script = async (s) => {
  if (s.flag(AF.gruntsBeaten) || !s.flag(AF.asked)) return;
  const inc = s.getVar(VAR_YOHAKU);
  if (inc === 0) {
    await s.say('よーし、 ぬけた ぬけた！\nこれで めもりも でたらめだ。', A);
    await s.say('しおが よめなきゃ ひとも こない。\nしつげんは まっしろに もどる！', B);
  }
  s.faceToPlayer('grunt_a');
  s.faceToPlayer('grunt_b');
  void s.exclaim('grunt_b');
  await s.exclaim('grunt_a');
  s.bgm('mh_yohaku');
  if (inc === 0) {
    if (!s.flag(AF.hakobeMet)) {
      await s.say('うわっ、 だれだ！？\nどろだらけで よく ここまで！', A);
      await s.say('その わんしょう……\nそくずいんの みならい だな！', B);
      await s.say('いいか、 よく きけ！\nわたしたちは ヨハクだん！', A);
      await s.say('ちずに よはくを\nとりもどす もの！', B);
      await s.say('ちずに のれば ひとが くる。\nひとが くれば ぬまが にごる。', A);
      await s.say('だから しるべいしを ぬいて\nまっしろに もどして やるのさ！', B);
    } else {
      await s.say('また きたのか！\nこんどこそ ぬりつぶす！', A);
    }
    if (!s.flag(AF.hakobeMet)) {
      await talk(s, 'hakobe', 'きりっ', 'まったーーっ！！');
      await approach(s, 'hakobe_as', 5, ['up', 'right', 'left']);
      await talk(s, 'hakobe', 'しんぱい', 'はあ、 はあ……！ せんせいと\nしつげんの いきものを しらべてたら……');
      await talk(s, 'hakobe', 'ぷくー', 'しろい まる！ ニイハリの\nしるべぐいを ぬいたのも あなたたち？');
      await s.say('…… ニイハリ？\nあれは うちの はん じゃない。', B);
      await s.say('よけいな こと いうな！\nどっちに しても ヨハクだん だ！', A);
      await talk(s, 'hakobe', 'きりっ', '{player}、 いっしょに たたかお！\nわたしと {sp:yadomochi}も いく！');
      s.set(AF.hakobeMet);
    } else {
      await approach(s, 'hakobe_as', 5, ['up', 'right', 'left']);
      await talk(s, 'hakobe', 'きりっ', 'もう いちど！\n{player}、 いっしょに たたかお！');
    }
    if (!(await s.battle('mh_grunt_tag_ashinami', { partner: 'hakobe_tag1' }))) return;
    await s.say('うう…… ふたりがかりは\nずるいぞ……！', A);
    await s.say('…… なあ。 ひがたに とりのこされた\nりょうしの ひと、 だいじょうぶ かな。', B);
    await s.say('しっ！\nいまは それどころじゃ ない！', A);
    await s.say('…… わたしたちは だれも\nきずつけない。 けすのは ちずだけだ。', A);
    await s.say('おぼえて おけ！\nよはくは かならず とりもどす！', A);
  } else if (inc === 1) {
    await s.say('…… その わんしょう。\nおまえが うわさの みならい だな？', A);
    await s.say('よその くいきで なかまが\nやられたって きいたぞ。', B);
    await s.say('ここでは そうは いかない！\nよはくに かえれ！', A);
    if (!(await s.battle('mh_grunt_ashinami_a'))) return;
    if (!(await s.battle('mh_grunt_ashinami_b'))) return;
    await s.say('…… つよい。 これが\nそくずいんの みならい……。', B);
    await s.say('ひけ、 ひけー！\nランタンだけは わすれるな！', A);
  } else {
    await s.say('また おまえか！\nボカシさまの いった とおりだ……。', A);
    await s.say('「わんしょうの こには きを つけろ」\nって ほんとだった！', B);
    await s.say('…… ボカシさまは「ひとを\nきずつけるな」とも いってたけど。', A);
    await s.say('とにかく じゃまは させない！\nぬりつぶせー！', B);
    if (!(await s.battle('mh_grunt_ashinami_a'))) return;
    if (!(await s.battle('mh_grunt_ashinami_b'))) return;
    await s.say('おぼえてろー！\nボカシさまに いいつけてやる！', A);
  }
  await s.fadeOut(16);
  s.hide('grunt_a');
  s.hide('grunt_b');
  s.set(AF.gruntsBeaten);
  await s.fadeIn(16);
  s.restoreBgm();
  await s.say('ぬかれた しるべいしが\nどろの なかに ころがっている。');
  if (inc === 0) await talk(s, 'hakobe', 'にかっ', '{player}、 もとの あなに\nもどして あげよう！');
};

/** ころがった しるべいしを たてなおす → めもりが もどる → ヒシ */
export const stoneScript: Script = async (s) => {
  if (!s.flag(AF.gruntsBeaten)) {
    await s.say('ぬかれた しるべいしが\nどろの なかに ころがっている。');
    if (!s.flag(AF.asked)) await s.say('…… タカユカむらで\nはなしを きいて みよう。');
    return;
  }
  const inc = s.getVar(VAR_YOHAKU);
  const hakobe = inc === 0;
  await s.say('{player}は しるべいしを\nもとの あなに たてなおした。');
  s.sfx('confirm');
  await s.fadeOut(20);
  s.set(AF.st1);
  s.set(AF.inc);
  // とりのこされた りょうしは 村へ かえる
  s.hide('stuck_fisher');
  s.setVar(VAR_YOHAKU, inc + 1);
  if (hakobe) s.set(AF.tag1);
  checkSurvey(s);
  await s.wait(20);
  await s.fadeIn(30);
  await s.say('かたむいた しおみばしらが\nまっすぐ たった……！');
  await s.say('そくずちょうに しおみばしらの\nまわりが かきこまれた！');
  if (hakobe) {
    await talk(s, 'hakobe', 'きらきら', 'めもりが もどった！\nこれで しおが よめるね！');
    await talk(s, 'hakobe', 'しんぱい', '…… あの ひとたち、\nりょうしさんの こと しんぱい してた。');
    await talk(s, 'hakobe', 'しんぱい', 'わるい ひと ばっかり\nじゃ ないのかな……。');
  }
  // ヒシが 村から
  await talk(s, 'hishi', null, '…… はしらが まっすぐに なってる。');
  await approach(s, 'hishi_as', 5, ['up', 'left', 'right']);
  await talk(s, 'hishi', null, 'あなたが なおして くれたの。\nありがとう、 みならいさん。');
  await talk(s, 'hishi', null, 'めもりが もどれば りょうしは\nもう とりのこされない。');
  await talk(s, 'hishi', null, 'ねつの ひとたちも おちついた。\nわたしも やっと てが あいたわ。');
  if (hakobe) {
    await talk(s, 'hakobe', 'にかっ', 'ヒシさん！ どくの こたちは\nべつの いけに うつしたよ！');
    await talk(s, 'hishi', null, 'ありがとう、 ハコベちゃん。\nあの こたちも わるくは ないもの。');
    await talk(s, 'hishi', null, '…… どくと くすりは\nつかいかた ひとつ、 よ。');
  }
  await talk(s, 'hishi', null, 'さて。 そくずいんの みならいが\nきた わけは わかってる。');
  if (!s.flag(AF.survey)) {
    await talk(s, 'hishi', null, 'しるべいしは あと ふたつ。\nみおの わかれめと あしの めいろ。');
    await talk(s, 'hishi', null, 'どちらも しおで みちが かわる。\nいまの しおを よんで いきなさい。');
  }
  await talk(s, 'hishi', null, 'ぜんぶ そろったら むらの\nくすりの ぬまぞので まってるわ。');
  await talk(s, 'hishi', null, '…… あら、 にがかった？\nよく きく しょうこ よ。');
  await s.fadeOut(12);
  s.hide('hishi_as');
  if (hakobe) s.hide('hakobe_as');
  await s.fadeIn(12);
  s.set(AF.hishiBack);
  if (hakobe) await s.say('ハコベは ナガメせんせいの\nところへ もどって いった。');
};

// ------------------------------------------------------------ しるべいし 2・3
export function shirubeScript(n: 2 | 3): Script {
  const flag = n === 2 ? AF.st2 : AF.st3;
  return async (s) => {
    await s.say('しるべいしだ。 てっぺんに\nそくずいんの しるしが ある。');
    if (s.flag(flag)) return;
    await s.say('{player}は しるべいしに\nてを あてた。');
    s.sfx('confirm');
    await s.say(n === 2 ? 'そくずちょうに みおの\nわかれめが かきこまれた！' : 'そくずちょうに あしの\nめいろが かきこまれた！');
    s.set(flag);
    checkSurvey(s);
    if (s.flag(AF.survey)) await s.say('アシナミの しるべいしが\n3つ そろった！');
  };
}

// ------------------------------------------------------------ 霧の 中州（取り残された 子）
export const fogGuardScript: Script = async (s) => {
  if (s.flag(AF.child)) {
    await s.say('むすこを つれて かえって くれて\nほんとうに ありがとう！', FISHER);
    return;
  }
  await s.say('むすこが なかすで あそんでたら\nきりが でて……！', FISHER);
  await s.say('なかに はいると まよって\nここに もどされちまうんだ。', FISHER);
  if (s.has('harikobako')) {
    await s.say('{player}は はりばこを みせた。');
    await s.say('ほうい じしゃく？ それなら\nきりの なかでも……！ たのむ！', FISHER);
  }
};

export const fogEntryScript: Script = async (s) => {
  if (s.flag(AF.fogSeen)) return;
  s.set(AF.fogSeen);
  await s.say('きりが こくて まわりが\nほとんど みえない……。');
  if (s.has('harikobako')) {
    await s.say('{player}は おばあちゃんの\nはりばこを とりだした。');
    await s.say('はりが ふるえて……\nある ほうを さしている！');
  }
};

export const childScript: Script = async (s) => {
  const n = 'りょうしの こ';
  await s.say('…… だれ？\nとうちゃんの ともだち？', n);
  await s.say('きりで みちが わからなく なって\nずっと ここに いたんだ……。', n);
  await s.say('{player}は はりばこの はりを\nみせて あげた。');
  await s.say('はりが みちを おしえて くれるの？\n…… いっしょに かえる！', n);
  await s.fadeOut(20);
  s.hide('fog_child');
  s.set(AF.child);
  await s.warp('ashinami', 44, 64, 'left');
  await s.fadeIn(20);
  await s.say('{player}は はりの さす みちを\nたどって こどもを つれ だした！');
  await s.say('とうちゃん！', n);
  await s.say('ああ、 よかった……！\nほんとうに ありがとう！', FISHER);
  await s.say('むすこは タカユカの いえに\nつれて かえるよ。 あとで よって くれ！', FISHER);
  await s.say('…… なかすの きりが\nうすく なって いく。');
};

// ------------------------------------------------------------ くすりぐさ（依頼 Q16）・よるの あおび
const HERB = {
  mud: { flag: AF.herbMud, item: 'herb_mud', text: 'どろの なかに くすりぐさが\nはえている。' },
  reed: { flag: AF.herbReed, item: 'reed_flower', text: 'うきあしに むらさきの\nあしの はなが さいている。' },
  moss: { flag: AF.herbMoss, item: 'glow_moss', text: 'いしの かげに こけが\nびっしり はえている。' },
} as const;

export function herbScript(kind: keyof typeof HERB): Script {
  const h = HERB[kind];
  return async (s) => {
    if (kind === 'moss' && s.time() !== 'night' && s.time() !== 'evening') {
      await s.say('いしの かげに こけが\nはえている。 …… ひるまは ふつうの こけだ。');
      return;
    }
    if (kind === 'mud' && (await tideNow(s)) === 'high') {
      await s.say('みずの そこに なにか\nはえて いる……。 ひきしおを まとう。');
      return;
    }
    await s.say(kind === 'moss' ? 'いしの かげの こけが\nあおく ひかって いる！' : h.text);
    if (s.flag(h.flag) || s.quest(Q.q16) !== 'active') return;
    await s.say('ヒシさんの いっていた\nくすりぐさ だ！');
    await s.give(h.item);
    if (kind === 'mud') s.set(AF.herbMud);
    else if (kind === 'reed') s.set(AF.herbReed);
    else s.set(AF.herbMoss);
  };
}

export function aobiScript(n: 1 | 2 | 3): Script {
  const flag = n === 1 ? AF.aobi1 : n === 2 ? AF.aobi2 : AF.aobi3;
  return async (s) => {
    const dark = s.time() === 'night' || s.time() === 'evening';
    if (!dark) {
      await s.say('ぬれた こけの うえに\nちいさな あしあとが たくさん。');
      return;
    }
    await s.say('あおい ひかりが ふわふわ\nただよって いる……。');
    await s.say('よく みると ひかって いるのは\n{sp:komai}の むれ だ！');
    if (s.quest(Q.aobi) !== 'active' || s.flag(flag)) return;
    await s.say('{player}は あおびの ばしょを\nそくずちょうに かきとめた。');
    if (n === 1) s.set(AF.aobi1);
    else if (n === 2) s.set(AF.aobi2);
    else s.set(AF.aobi3);
  };
}

// ------------------------------------------------------------ ぬし
export const nushiNearScript: Script = async (s) => {
  if (s.flag(AF.nushiNear)) return;
  s.set(AF.nushiNear);
  await s.say('…… いけの そこから おおきな\nけはい。 いまは まだ はやい かも。');
};
