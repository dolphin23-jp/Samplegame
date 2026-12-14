/**
 * ネユキの もりの できごと（docs/v2/STORY.md §3.9「はじめての しるべもり」・§4.3・§5.4、WORLD.md §4.10）。
 *  1. こおった おがわで ザラメと こおりの あつさを しらべる（すべる 床の 3 つの めもりぐい）
 *  2. こおりの みずうみで カスレが きりぶえを ためす（オーロラが きえる・こおりが うすい）。できごとの 数で 3 とおり
 *     （2 つめなら ハコベと タッグ）。ぬかれた しるべいしを たてなおす と オーロラが もどる
 *  3. 晴れた 夜、先代の しるべもりの 小屋で オーロラの はなし（伝承 17）
 *  4. しるべいし 3 つ（みずうみ・もりの まんなか・きたの みち）→ ザラメが「やって みる」と 試練を ひらく（town.ts）
 * ほかに: うすい こおりの かわの ひとこと・オーロラの いし（伝承 16）・みずうみの しま（依頼 Q44）・りょうしの こや（Q45）・
 * きたのねみちの みはり（いまの 版の おわり）。
 */
import type { Script, ScriptCtx } from '../../types';
import { talk } from '../cast';
import { approach } from '../hatenashi/common';
import { LM, NF, Q, VAR_YOHAKU } from './flags';

const A = 'ぬりて';
const KASURE = 'カスレ';

/** 3 つの しるべいしが そろったら あらまし図 */
export function checkSurvey(s: ScriptCtx): void {
  if (s.flag(NF.st1) && s.flag(NF.st2) && s.flag(NF.st3) && !s.flag(NF.survey)) s.set(NF.survey);
}

// ------------------------------------------------------------ 入った とき
/** カスレの できごとが すむ までは オーロラの 夜でも 空に ひかりの おびが 出ない（きりが かかる） */
export const auroraGone: Script = async (s) => {
  if (s.flag(NF.kasureBeaten)) return;
  if (s.areaWeather() === 'aurora') s.weather('fog');
};

/** うすい こおりの かわ（はじめて 岸に きた とき） */
export const thinIceScript: Script = async (s) => {
  if (s.flag(NF.thinSeen)) return;
  s.set(NF.thinSeen);
  const frozen = s.time() === 'night' || s.time() === 'morning';
  await s.say('かわが うすい こおりで\nおおわれている。');
  if (frozen) {
    await s.say('いまは かたく こおって いる。\nのれば むこうぎしまで すべって いけそうだ。');
  } else {
    await s.say('ひるの ひざしで こおりが とけて\nみずが のぞいている。');
    await s.say('うきぐが あれば みずに うかんで\nわたれそうだ。 よるに なれば また こおる。');
  }
  await s.landmark(LM.usugoori);
};

// ------------------------------------------------------------ こおった おがわ（1）
const GAUGES = [NF.gauge1, NF.gauge2, NF.gauge3] as const;

/** こおりの めもりぐい（3 つ。すべって となりまで 行く） */
export function gaugeScript(n: 0 | 1 | 2): Script {
  return async (s) => {
    if (!s.flag(NF.asked)) {
      await s.say('こおりに さした あかと しろの くい。\nこおりの あつさを はかる めもりが ある。');
      return;
    }
    if (s.flag(GAUGES[n])) {
      await s.say(n === 2 ? 'めもりは あさい ところで とまっている。\nみずうみの ほうの こおりが うすい……。' : 'めもりは ふかい ところまで\nしずんで いる。 こおりは あつい。');
      return;
    }
    s.sfx('confirm');
    await s.say('{player}は めもりぐいを\nのぞきこんだ。');
    if (n < 2) await s.say('めもりは ふかい ところまで\nしずんで いる。 ここの こおりは あつい！');
    else {
      await s.say('…… めもりが あさい！\nみずうみに ちかい ここだけ、 こおりが うすい。');
      await s.say('こおりの ふちに しろい まるの\nいたずらがきが ある……。');
    }
    s.set(GAUGES[n]);
    const k = GAUGES.filter((f) => s.flag(f)).length;
    if (k < 3) { await s.say(`こおりの あつさを かきとめた！\n（のこり ${3 - k}つ）`); return; }
    await s.landmark(LM.koorigawa);
    await creekDone(s);
  };
}

/** 3 つ はかりおえた: ザラメが かけよって くる */
async function creekDone(s: ScriptCtx): Promise<void> {
  if (s.flag(NF.iceChecked)) return;
  await approach(s, 'zarame_creek', 6, ['left', 'down', 'up', 'right']);
  await talk(s, 'zarame', 'むひょうじょう', '…… ぜんぶ、 はかった？');
  await s.say('{player}は 3つの めもりを\nザラメに みせた。');
  await talk(s, 'zarame', 'ふあん', '…… おがわは あつい。\nでも みずうみの ほうだけ、 うすい。');
  await talk(s, 'zarame', 'ふあん', 'じいちゃんの ころは、 こんな こと\nなかった って。 …… へん。');
  await talk(s, 'zarame', 'きりっ', 'みずうみ、 いく。\n…… いっしょに、 きて。');
  await s.say('ザラメは みずうみの ほうへ\nはしって いった。');
  await s.fadeOut(12);
  s.hide('zarame_creek');
  s.set(NF.iceChecked);
  await s.fadeIn(12);
}

/** おがわの きしの ザラメ（たのまれた あと） */
export const zarameCreekScript: Script = async (s) => {
  const k = GAUGES.filter((f) => s.flag(f)).length;
  if (k === 0) {
    await talk(s, 'zarame', 'むひょうじょう', '…… きた。');
    await talk(s, 'zarame', 'むひょうじょう', 'こおりの めもりぐい、 3つ。\nおがわの なかに さして ある。');
    await talk(s, 'zarame', 'ふあん', 'こおりは すべる。 とまるのは\nいわ か、 ゆきだまり か、 くいの まえ。');
    await talk(s, 'zarame', 'むひょうじょう', '…… わたし、 まだ じょうずに\nすべれない。 たのむ。');
    return;
  }
  await talk(s, 'zarame', 'むひょうじょう', `…… あと ${3 - k}つ。\nとまる ばしょ、 よく みて。`);
};

// ------------------------------------------------------------ こおりの みずうみ（2）
/** カスレの できごと（みずうみの きたの きしに 入った とき） */
export const kasureScript: Script = async (s) => {
  if (s.flag(NF.kasureBeaten) || !s.flag(NF.iceChecked)) return;
  const inc = s.getVar(VAR_YOHAKU);
  s.dismount();
  s.face('player', 'down');
  s.bgm('mh_mystery');
  await s.say('―― ピィィィ…… と、 ひくく\nながい ふえの ねが ひびいた。');
  await s.say('みずうみの うえに しろい きりが\nうずを まいて あつまって くる……。');
  await s.wait(20);
  s.face('kasure_ne', 'up');
  await talk(s, 'kasure', 'つめたい', '…… こたえぬか。\nこの ていどの ふえでは。');
  await s.say('ふえを くちから はなした おとこが\nこちらを ふりかえった。');
  void s.exclaim('grunt_ne_a');
  await s.exclaim('kasure_ne');
  await talk(s, 'kasure', 'にらむ', '…… わんしょう。\nそくずいんの いぬか。');
  if (inc <= 3) {
    await talk(s, 'kasure', 'つめたい', 'わたしは カスレ。\nヨハクだんの カスレだ。');
    await talk(s, 'kasure', 'あざける', 'これは きりぶえ。\nきりの ぬしを よぶ ふえだ。');
    await talk(s, 'kasure', 'つめたい', 'ここの こおりは ためしに ちょうど いい。\nふえの ねが よく とおる。');
    await talk(s, 'zarame', 'ふあん', '…… こおり、 うすく したの、\nあなた？ ひとが、 おちた。');
    await talk(s, 'kasure', 'つめたい', 'しらん。 おちるような ところを\nちずに かいた ものが わるい。');
  } else {
    await talk(s, 'kasure', 'あざける', 'うわさの みならい か。\nなかまが よく やられて いる。');
    await talk(s, 'kasure', 'つめたい', 'だが、 わたしは ほかの ものとは\nちがう。 ふえの ためしの じゃまだ。');
  }
  await talk(s, 'kasure', 'いかり', 'ちずに のれば ひとが くる。\nひとが くれば ほりつくされる。');
  await talk(s, 'kasure', 'なげき', '…… わたしの しまも そうだった。\nいまは もう、 だれも すめない。');
  if (inc === 4) {
    // 第2幕の タッグ（2 つめの できごと）: ハコベが かけつける
    await talk(s, 'hakobe', 'きりっ', 'まったーーっ！！');
    await approach(s, 'hakobe_ne', 5, ['right', 'left', 'up', 'down']);
    await talk(s, 'hakobe', 'しんぱい', 'はあ、 はあ……！ オーロラが\nきえたって きいて、 とんで きたの！');
    await talk(s, 'hakobe', 'ぷくー', 'みずうみを きりで うめるなんて、\nぜったい だめ！');
    await talk(s, 'kasure', 'あざける', 'こどもが ふたり。\n…… いいだろう、 まとめて こい。');
    await talk(s, 'hakobe', 'きりっ', '{player}、 いっしょに たたかお！\nわたしの こたちも つよく なったよ！');
    if (!(await s.battle('mh_admin_kasure_tag_ne', { partner: 'hakobe_tag2_ne', heal: true }))) return;
    await talk(s, 'hakobe', 'きらきら', 'みた！？ わたしの ツムジドリ、\nカザミドリに なったの！');
  } else {
    await s.say('つかいすての ぬりてどもで\nじゅうぶんだ。 …… やれ。', KASURE);
    const grunt = inc <= 3 ? 'mh_grunt_neyuki_a' : 'mh_grunt_neyuki_b';
    await s.say(inc <= 3 ? 'はい、 カスレさま！\nよはくに かえれー！' : 'カスレさまの まえで\nまけるもんか！', A);
    if (!(await s.battle(grunt))) return;
    await s.say('う、 うう…… つめたい……。', A);
    await talk(s, 'kasure', 'にらむ', '…… つかえん。\nわたしが やる。');
    if (!(await s.battle('mh_admin_kasure_ne'))) return;
  }
  await talk(s, 'kasure', 'がくぜん', '…… この わたしが、\nちずかきの こどもに。');
  await talk(s, 'kasure', 'つめたい', '…… まあ いい。\nふえの ためしは すんだ。');
  await talk(s, 'kasure', 'いかり', 'つぎは もっと おおきな\nきりを よぶ。 おぼえて おけ。');
  await s.say('カスレは しるべいしを こおりの うえに\nなげすてると、 きりの なかへ きえた。');
  await s.fadeOut(16);
  s.hide('kasure_ne');
  s.hide('grunt_ne_a');
  s.hide('hakobe_ne');
  s.set(NF.kasureBeaten);
  await s.fadeIn(16);
  s.restoreBgm();
  await talk(s, 'zarame', 'ふあん', '…… しるべいし。\nもとに、 もどさなきゃ。');
  if (inc === 4) await talk(s, 'hakobe', 'にかっ', 'わたしは せんせいに しらせて くる！\n{player}、 ザラメちゃん、 またね！');
};


/** みずうみの しるべいしの だい（カスレの あと たてなおす → オーロラが もどる） */
export const lakeStoneScript: Script = async (s) => {
  if (s.flag(NF.st1)) {
    await s.say('ネユキの しるべいし。\nこおりの みずうみを みまもっている。');
    return;
  }
  if (!s.flag(NF.kasureBeaten)) {
    await s.say('しるべいしの だいだけが のこって いる。\nいしは ぬかれて しまった ようだ。');
    await s.say('だいの すみに しろい まるの\nしるしが かかれている……。');
    return;
  }
  const inc = s.getVar(VAR_YOHAKU);
  await s.say('{player}は こおりの うえの しるべいしを\nもとの だいに たてなおした。');
  s.sfx('confirm');
  await s.fadeOut(20);
  s.set(NF.st1);
  s.set(NF.inc);
  s.setVar(VAR_YOHAKU, inc + 1);
  if (inc === 4) s.set(NF.tag2);
  checkSurvey(s);
  await s.wait(20);
  await s.fadeIn(30);
  await s.say('みずうみの きりが すうっと\nはれていく……！');
  await s.say('そくずちょうに こおりの みずうみが\nかきこまれた！');
  await talk(s, 'zarame', 'うれしい', '…… よかった。\nこれで よる、 オーロラ、 もどる。');
  await talk(s, 'zarame', 'むひょうじょう', 'じいちゃんの まえの しるべもり……\nひいじいちゃんの こや、 きたの きしに ある。');
  await talk(s, 'zarame', 'むひょうじょう', 'はれた よる、 そこで まってる。\n…… はなし、 ある。');
  await s.fadeOut(12);
  s.hide('zarame_lake');
  await s.fadeIn(12);
};

/** もりの まんなか（2）・きたの みち（3）の しるべいし */
export function shirubeScript(n: 2 | 3): Script {
  const flag = n === 2 ? NF.st2 : NF.st3;
  return async (s) => {
    await s.say('しるべいしだ。 ゆきを かぶった\nてっぺんに そくずいんの しるしが ある。');
    if (s.flag(flag)) return;
    await s.say('{player}は ゆきを はらって\nしるべいしに てを あてた。');
    s.sfx('confirm');
    await s.say(n === 2 ? 'そくずちょうに ネユキの もりの\nまんなかが かきこまれた！' : 'そくずちょうに きたの みちの\nいりぐちが かきこまれた！');
    s.set(flag);
    checkSurvey(s);
  };
}

// ------------------------------------------------------------ 先代の 小屋（3）
/** 小屋の ザラメ（はれた 夜に オーロラの はなし） */
export const zarameCabinScript: Script = async (s) => {
  if (s.flag(NF.auroraTalk)) {
    await talk(s, 'zarame', 'むひょうじょう', '…… しるべいし、 3つ そろったら\nむらの しれんの まえに きて。');
    return;
  }
  if (s.time() !== 'night') {
    await talk(s, 'zarame', 'むひょうじょう', '…… オーロラは よる。\nよるに ならないと、 はなせない。');
    if (!(await s.yesno('よるまで まちますか？'))) return;
    await s.fadeOut(24);
    const c = s.clock();
    s.setClock(c.minute >= 21 * 60 ? c.day + 1 : c.day, 21 * 60);
    await s.wait(20);
    await s.fadeIn(24);
    await s.say('…… あたりが すっかり\nくらく なった。');
  }
  s.weather('aurora');
  await talk(s, 'zarame', 'むひょうじょう', '…… まど、 みて。');
  await s.say('まどの そとに みどりと むらさきの\nひかりの おびが ゆれている……！');
  await talk(s, 'zarame', 'うれしい', 'オーロラ。 …… もどった。');
  await talk(s, 'zarame', 'むひょうじょう', 'ひいじいちゃんは いってた。\n「ひかりの おびは そらの みちを さす」。');
  await talk(s, 'zarame', 'むひょうじょう', 'たびびとは オーロラを みて\nきたを しる。 だから ここは しるべ。');
  await talk(s, 'zarame', 'ふあん', '…… じいちゃんが たおれて、\nきゅうに わたしが しるべもり。');
  await talk(s, 'zarame', 'ふあん', 'じしん、 ない。 こおりも\nまだ じょうずに すべれない。');
  await talk(s, 'zarame', 'むひょうじょう', 'でも、 {player}が すべるの、\nみてた。 とまる ところ、 さがしてた。');
  await talk(s, 'zarame', 'きりっ', '…… わたしも、 さがす。\nしるべもりの やりかた。');
  await talk(s, 'zarame', 'むひょうじょう', 'しるべいし、 あと 2つ。 もりの まんなかと\nきたの みち。 そろったら、 むらに きて。');
  s.set(NF.auroraTalk);
  await s.landmark(LM.sendaiKoya);
};

/** 先代の 日誌（伝承 17） */
export const cabinJournalScript: Script = async (s) => {
  await s.say('つくえの うえに ふるい にっしが ある。\nくすりの はなしが こまかく かいて ある。');
  await s.say('「きりは きずを ふさぐ ほうたい。\nはがせば ちが でる」');
  await s.say('…… さいごの ページは\nそこで おわっている。');
  await s.landmark(LM.sendaiKoya);
};

/** みずうみの ほとりの オーロラの いし（伝承 16） */
export const auroraStoneScript: Script = async (s) => {
  await s.say('ふるい いしぶみ。 ゆきの したに\nもじが ほって ある。');
  await s.say('「ひかりの おびは\nそらの みちを さす」');
  await s.landmark(LM.auroraIshi);
};

/** みずうみの しま（オーロラの 夜に たつ。依頼 Q44） */
export const islandScript: Script = async (s) => {
  if (!s.flag(NF.kasureBeaten)) return;
  const aurora = s.time() === 'night' && s.areaWeather() === 'aurora';
  if (!aurora) return;
  if (!s.flag(NF.auroraIsland)) {
    await s.say('しまの まんなかから みあげると、\nオーロラが そら いっぱいに ひろがった……！');
    s.set(NF.auroraIsland);
    if (s.quest(Q.q44) === 'active') await s.say('むらの こに おしえて あげよう！');
  }
  await s.landmark(LM.auroraYoru);
};

/** 森の おくの りょうしの こや（依頼 Q45。中の つくえ） */
export const hutScript: Script = async (s) => {
  await s.say('りょうしの こやの きろくちょう。\nふゆの けものの みちが かいて ある。');
  await s.say('「オーロラの よる、 けものは\nみな きたを むいて ねむる」');
  await s.say('「きたの そらの つぎめから\nかぜが ふく と いう」');
  s.set(NF.hutSeen);
  await s.landmark(LM.ryoushiKoya);
};

// ------------------------------------------------------------ きたのねみち の みはり（院長の ゆるし mh_act2_report で とおす）
export const northGuardScript: Script = async (s) => {
  const n = 'みはり';
  if (s.flag('mh_act2_report')) {
    await s.say('いんちょうさんの ゆるしが でたな。\nとおれ。 この さきが ノロシだ。', n);
    await s.say('のろしだいの ひが みえたら\nまちは すぐ そこ だ。', n);
    return;
  }
  s.set(NF.northGuard);
  if (s.badges() < 6) {
    await s.say('この さきは のろしの まちへ つづく\nきたの とうげ だ。', n);
    await s.say('あかし 6つの みならい しか\nとおす わけには いかん。', n);
  } else {
    await s.say('あかし 6つ…… たいした ものだ。\nだが とうげは いま とざされて いる。', n);
    await s.say('いんちょうさんの ゆるしを もらって\nこい。 ヨツツジの ぶんしょだ。', n);
  }
};
