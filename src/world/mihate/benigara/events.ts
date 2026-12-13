/**
 * ベニガラだにの できごと（docs/v2/STORY.md §3.9・WORLD.md §4.6）。
 *  - はじめて 谷に 入る: がけを すでで のぼって くる ハニ
 *  - たおされた あかい つみいし（5 つ。たてなおすと そくずちょうに めじるし）
 *  - しるべいし 3 つ（1 は ヨハク団に ぬかれて いる → 坑道で とりかえして もどす）
 *  - 雨の 日の 谷底（川が あふれる）と うきぐの 川くだり
 *  - ひがしの メサの ふるい ちず（伝承 11）・がけの うえの す（依頼 Q27）
 */
import type { Script, ScriptCtx } from '../../types';
import { approach } from '../hatenashi/common';
import { BF, CAIRN, LM, Q } from './flags';

export const HANI = 'ハニ';

/** 3 つの しるべいしが そろったら あらまし図 */
export function checkSurvey(s: ScriptCtx): void {
  if (s.flag(BF.st1) && s.flag(BF.st2) && s.flag(BF.st3) && !s.flag(BF.survey)) s.set(BF.survey);
}

// ------------------------------------------------------------ 谷に 入った とき
/** 雨・あらしの 日は 谷底の 川床に 水が でる（入った ときの 天気で きめる。いる あいだに かわっても とじこめない） */
export const floodEnter: Script = async (s) => {
  const w = s.areaWeather();
  s.set(BF.flood, w === 'rain' || w === 'storm');
};

/** がけを すでで のぼって くる ハニ（はじめて 谷に 入った とき 1 回） */
export const haniClimbScript: Script = async (s) => {
  if (s.flag(BF.haniSeen)) return;
  s.set(BF.haniSeen);
  await s.say('…… がけの ほうから\nいしの ころがる おとが する。');
  await s.say('だれかが てがかりも つかわずに\nがけを よじのぼって くる！');
  await approach(s, 'hani_climb', 4, ['down', 'right', 'left', 'up']);
  await s.exclaim('hani_climb');
  await s.say('よっ…… と！\nふう、 いちばんのり！', HANI);
  await s.say('…… なに？ がけ くらい\nてで のぼれるでしょ。', HANI);
  await s.say('あ、 その わんしょう。\nそくずいんの ひと？', HANI);
  await s.say('あたしは ハニ。 ベニガラの\nしるべもり だよ。', HANI);
  await s.say('いま たには たいへんなの。\nあんぜんな みちの めじるし……', HANI);
  await s.say('あかい つみいしが だれかに\nけたおされちゃって。', HANI);
  await s.say('おまけに がけくずれで こうどうに\nほりての みんなが とじこめられてる！', HANI);
  await s.say('じいちゃんは「よそものの たすけは\nいらん」って いうけど……', HANI);
  await s.say('あたしは いく！\nてっぺんまで のぼった もん が かち！', HANI);
  await s.say('…… って、 いまは ちがうか。\nとにかく いそがなきゃ！', HANI);
  if (!s.flag(BF.asked)) await s.say('まちは たにの まんなかの だん、\nひがしの はし だよ。 じゃあね！', HANI);
  await s.fadeOut(12);
  s.hide('hani_climb');
  await s.fadeIn(12);
  await s.say('ハニは がけの したへ\nとびおりて いった……。');
};

// ------------------------------------------------------------ つみいし
export function cairnScript(n: number): Script {
  return async (s) => {
    if (s.flag(CAIRN[n])) {
      await s.say('あかい つみいしが しっかり たっている。\nあんぜんな みちの めじるしだ。');
      return;
    }
    await s.say('あかい いしが くずれて\nあたりに ちらばっている。');
    await s.say('…… だれかが けとばした\nあとが ある。');
    if (!(await s.yesno('いしを つみなおしますか？'))) return;
    s.sfx('confirm');
    await s.say('{player}は あかい いしを\nひとつ ずつ つみあげた。');
    s.set(CAIRN[n]);
    const k = CAIRN.filter((f) => s.flag(f)).length;
    if (k < CAIRN.length) {
      await s.say(`あかい つみいしが たった！\n（のこり ${CAIRN.length - k}つ）`);
      return;
    }
    await s.say('あかい つみいしが 5つ そろった！\nたにの あんぜんな みちが つながった。');
    s.set(BF.cairnsDone);
    await s.landmark(LM.tsumiishi);
  };
}

// ------------------------------------------------------------ しるべいし
/** 上の ふちの みはらし（ぬかれた しるべいしの あな → 坑道で とりかえして もどす） */
export const rimSocketScript: Script = async (s) => {
  if (s.flag(BF.st1)) {
    await s.say('ベニガラの しるべいし。\nたにぜんたいを みおろしている。');
    return;
  }
  await s.say('しるべいしの だいだけが のこって いる。\nいしは ぬかれて しまった ようだ。');
  await s.say('だいの すみに しろい まるの\nしるしが かかれている……。');
  if (!s.has('beni_shirube')) return;
  if (!(await s.yesno('とりかえした しるべいしを\nもとの あなに もどしますか？'))) return;
  s.take('beni_shirube');
  s.sfx('confirm');
  await s.say('{player}は しるべいしを\nもとの あなに たてなおした。');
  s.set(BF.st1);
  await s.say('そくずちょうに たにの\nうえの ふちが かきこまれた！');
  checkSurvey(s);
};

/** 谷底の わかれみち（2）・町の 上の いわだな（3） */
export function shirubeScript(n: 2 | 3): Script {
  const flag = n === 2 ? BF.st2 : BF.st3;
  return async (s) => {
    await s.say('しるべいしだ。 てっぺんに\nそくずいんの しるしが ある。');
    if (s.flag(flag)) return;
    await s.say('{player}は しるべいしに\nてを あてた。');
    s.sfx('confirm');
    await s.say(n === 2 ? 'そくずちょうに たにの\nそこが かきこまれた！' : 'そくずちょうに たにの\nまんなかの だんが かきこまれた！');
    s.set(flag);
    checkSurvey(s);
  };
}

// ------------------------------------------------------------ 雨の 日の 川くだり（うきぐ）
export function raftScript(end: { x: number; y: number }): Script {
  return async (s) => {
    if (!s.flag(BF.flood)) {
      await s.say('ふるい いかだが つないで ある。\nかわどこは かわいて いて うかべられない。');
      return;
    }
    if (!s.has('ukigu')) {
      await s.say('ふるい いかだ。 あかい みずが\nごうごうと ながれている。');
      await s.say('みずに うく どうぐが あれば\nかわを くだれそうだ……。');
      return;
    }
    if (!(await s.yesno('うきぐを いかだに つけて\nかわを くだりますか？'))) return;
    s.sfx('whoosh');
    await s.say('{player}と {sp:lead}は\nいかだに とびのった！');
    await s.fadeOut(16);
    s.sfx('whoosh');
    await s.wait(30);
    await s.warp('benigara_dani', end.x, end.y, 'left');
    await s.say('ざぶん！ あっと いう まに\nたにの でぐちまで ながされた！');
  };
}

// ------------------------------------------------------------ ひがしの メサ・がけの うえの す
/** ひがしの メサ（かざうけで わたる）。ふるい ちずの きれはし（伝承 11） */
export const mesaScript: Script = async (s) => {
  await s.say('いわの すきまに ふるい かみが\nはさまっている。');
  await s.say('ふるい ちずの きれはしだ。\nいまより しまが たくさん かいてある。');
  await s.say('しまじまに 7つの「×」と、\n「きざみぐい」の もじ……。');
  await s.landmark(LM.mesa);
};

/** よじのぼりの す（依頼 Q27: みる だけ。とらない） */
export const nestScript: Script = async (s) => {
  await s.say('がけの だなに おおきな とりの す。\nまだらの たまごが 3つ ならんでいる。');
  if (s.quest(Q.q27) === 'active' && !s.flag(BF.nest)) {
    await s.say('…… そっと みるだけに しておこう。\nがけのぼりの こに おしえて あげよう。');
    s.set(BF.nest);
  }
};
