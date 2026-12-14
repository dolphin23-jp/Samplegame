/**
 * イサゴの うみの できごと（docs/v2/STORY.md §3.9 ヤスリ・WORLD.md §4.9）。
 *  - はじめて 入る: すなわたりの はなし（ながれずな・かげ・すなてつ）
 *  - しんきろう（ひるだけ。しらべると きえる。マップに 入るたびに もどる）
 *  - すなてつ（よるだけ ひかる。Q38）・ほんものの いずみ（ひるだけ。Q39）
 *  - すなあらし（入った ときの 天気。あらしの あとに うもれた とびら。Q41）
 *  - しるべいし 3 つ（おおばりの わの 向きが きざまれて いる）
 */
import type { Script, ScriptCtx } from '../../types';
import { DIR_NAME, COMPASS_TARGET } from './puzzles';
import { IS, LM, MIRAGE, Q, SATETSU } from './flags';

export const YASURI = 'ヤスリ';

/** 3 つの しるべいしが そろったら あらまし図 */
export function checkSurvey(s: ScriptCtx): void {
  if (s.flag(IS.st1) && s.flag(IS.st2) && s.flag(IS.st3) && !s.flag(IS.survey)) s.set(IS.survey);
}

// ------------------------------------------------------------ 入った とき
/** しんきろうを もどす。すなあらしの 中を あるいたら しるし（あらしの あとに うもれた とびらが でる） */
export const isagoEnter: Script = async (s) => {
  for (const f of MIRAGE) s.set(f, false);
  if (s.areaWeather() === 'sand') s.set(IS.stormSeen);
};

/** はじめて すなの うみに 入った とき（東の 入口） */
export const arriveScript: Script = async (s) => {
  if (s.flag(IS.arrive)) return;
  s.set(IS.arrive);
  await s.say('―― みわたす かぎり すなの おか。\nイサゴの うみ だ。');
  await s.say('すなの うえを かぜが はしる。\nとおくに とけいだいの ような とうが みえる。');
  const t = s.time();
  if (t === 'night') await s.say('ところどころ すなの うえに\nあおく ひかる すじが ある……。');
  else await s.say('とうの ながい かげが\nすなの うえを まっすぐ のびている。');
};

// ------------------------------------------------------------ しんきろう
/** しんきろう（ひる）。しらべると ゆらいで きえる（マップに 入りなおすと もどる） */
export function mirageScript(i: number, what: 'rock' | 'spring' | 'dune'): Script {
  return async (s) => {
    if (what === 'spring') {
      await s.say('きらきら ひかる いずみだ。\nてを のばして みると……');
      await s.say('…… すなを つかんだ！\nしんきろう だった！');
    } else if (what === 'dune') {
      await s.say('みちを ふさぐ すなの おか。\n…… ふちが ゆらゆら ゆれている。');
      await s.say('さわろうと すると すりぬけた！\nしんきろう だったんだ！');
    } else {
      await s.say('おおきな いわ……？\nかげが ない。 ゆらゆら ゆれている。');
      await s.say('てを のばすと すりぬけた！\nしんきろう だった！');
    }
    s.sfx('whoosh');
    s.set(MIRAGE[i]);
    if (s.quest(Q.q39) === 'active' && what === 'spring') await s.say('ほんものの いずみは\nほかに ある みたいだ……。');
  };
}

// ------------------------------------------------------------ いずみ（Q39）
/** ほんものの いずみ（ひる: みずが わく・よる: すなに すわれる） */
export const springScript: Script = async (s) => {
  const t = s.time();
  if (t === 'night' || t === 'evening') {
    await s.say('くぼみの そこが しめっている。\nみずは すなに すわれて しまった ようだ。');
    await s.say('ひるに くれば みずが\nわいて いるかも しれない。');
    return;
  }
  await s.say('ヤシに かこまれた ちいさな いずみ。\nてを いれると…… つめたい！');
  await s.say('ほんものの いずみだ！');
  await s.landmark(LM.izumi);
  if (!s.flag(IS.springFound)) {
    s.set(IS.springFound);
    s.sfx('sparkle');
    await s.say('いずみの まわりに いきものの\nあしあとが たくさん ある。');
  }
};

// ------------------------------------------------------------ すなてつ（Q38）
export function satetsuScript(i: number): Script {
  return async (s) => {
    await s.say('くろい すなが あおく ひかって\nすじの ように ならんでいる。');
    await s.give('satetsu');
    s.set(SATETSU[i]);
    const n = SATETSU.filter((f) => s.flag(f)).length;
    if (n < SATETSU.length) await s.say(`さてつを ひろった。\n（すなの うみの さてつ ${n}/${SATETSU.length}）`);
    else await s.say('すなの うみの さてつを\nぜんぶ ひろった！');
  };
}

// ------------------------------------------------------------ しるべいし
const STONE_LINE = [
  '『いちの わ、 ひの しずむ ほう』',
  '『にの わ、 うごかぬ ほしの ほう』',
  '『さんの わ、 ひの のぼる ほう』',
];

/** しるべいし n（1〜3）。おおばりの わの 向きが きざまれて いる */
export function shirubeScript(n: 1 | 2 | 3): Script {
  const flag = [IS.st1, IS.st2, IS.st3][n - 1];
  return async (s) => {
    await s.say('しるべいしだ。 すなに うもれ\nかけた だいに ことばが ほってある。');
    await s.say(STONE_LINE[n - 1]);
    await s.say(`（${['いち', 'に', 'さん'][n - 1]}の わ → ${DIR_NAME[COMPASS_TARGET[n - 1]]}。\nそくずちょうに かきとめた）`);
    if (s.flag(flag)) return;
    await s.say('{player}は しるべいしに\nてを あてた。');
    s.sfx('confirm');
    await s.say(['そくずちょうに すなの うみの\nひがしが かきこまれた！',
      'そくずちょうに すなの うみの\nにしが かきこまれた！',
      'そくずちょうに すなの うみの\nきたが かきこまれた！'][n - 1]);
    s.set(flag);
    checkSurvey(s);
    if (s.flag(IS.survey)) await s.say('しるべいしが 3つ そろった！\nすなの うみの あらまし図が できた。');
  };
}

// ------------------------------------------------------------ めじるし
export const boneScript: Script = async (s) => {
  await s.say('しろい いわが ほねの ように\nアーチを つくっている。');
  await s.say('かぜに けずられて できた\nかたち らしい。');
  await s.landmark(LM.hone);
};

export const shadowSign: Script = async (s) => {
  await s.say('とおくの とけいだいの かげが\nすなの うえに ながく のびている。');
  await s.say('かげの うえだけ すなが かたい。\nかげを たどれば しずまない みたいだ。');
  await s.landmark(LM.kage);
};

export const ironSign: Script = async (s) => {
  await s.say('すなてつが あおく ひかって\nすなの うえに すじを えがいている。');
  await s.say('すじの うえだけ すなが かたい。\nすじを たどれば しずまない みたいだ。');
  await s.landmark(LM.satetsu);
};

export const lakeSign: Script = async (s) => {
  await s.say('あめが すなの くぼみに たまって\nおおきな みずうみに なっている！');
  await s.say('はれれば すぐに すなに\nすわれて きえて しまう という。');
  await s.landmark(LM.mizuumi);
};

export const lakeDrySign: Script = async (s) => {
  await s.say('ひろい すなの くぼみ。\nそこの すなが しま もように なっている。');
  await s.say('あめが ふると ここに\nみずが たまる らしい。');
};

// ------------------------------------------------------------ うもれた とびら（Q41）
export const buriedDoorScript: Script = async (s) => {
  await s.say('すなあらしで すなが とばされて\nいしの とびらが かおを だしている！');
  if (!(await s.yesno('なかへ はいりますか？'))) return;
  await s.fadeOut(12);
  await s.warp('isago_buried', 4, 7, 'up');
  await s.fadeIn(12);
};

/** かれのみちの すなわたり（すなの うみの はなし） */
export const routeTalk: Script = async (s) => {
  const n = 'すなわたり';
  await s.say('すなの うみへ いくのかい？\nなら ふたつ おぼえて おきな。', n);
  await s.say('ひるは とけいだいの かげの うえ、\nよるは あおく ひかる すじの うえ。', n);
  await s.say('そこを はずれると ながれずなに\nのまれて ふちまで ながされる。', n);
  await s.say('それと ひるの いずみや いわは\nたいてい しんきろう だ。 さわって みな。', n);
  s.set(IS.routeTalk);
};
