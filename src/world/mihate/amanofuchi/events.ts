/**
 * あまのふちの できごと（docs/v2/STORY.md §2.5・§3.9 トウゲ「そらの はしり」・§4.3、WORLD.md §4.14）。
 *  1. れんしゅうの コース: ふもとの 台から まとへ とぶ（まとの はた）
 *  2. ながされた うきいわに とりのこされた でしの ソヨを たすける（トウゲが とんで くる）
 *  3. きりぶえの やぐら: ぬりて 2 人 → 3 かいで カスレ（第3幕の 2 つめの できごとなら ハコベと タッグ）→ やぐらの 半分を こわす
 *     → ふえの だいに されていた しるべいしを やぐらの したの だいに もどす（できごとの 数 +1）
 *  4. てんの いただき: きりが はれて、霧の むこうに 天測の塔の 影（ふるい 地図 伝承 24）
 * しるべいし 3 つ（やぐらの した・かぜみの おか・いただき）→ トウゲが 試練を ひらく（village.ts）。
 * ほかに: 入った ときの ひとこと・とびだし台・うきいわの 乗り場・かっくう きょうそうの はた（依頼 Q56）。
 */
import type { Script, ScriptCtx } from '../../types';
import { talk } from '../cast';
import { approach } from '../hatenashi/common';
import { ACT3_TAG_INC, AM, LM, Q, VAR_YOHAKU } from './flags';

const KASURE = 'カスレ';

/** 3 つの しるべいしが そろったら あらまし図 */
export function checkSurvey(s: ScriptCtx): void {
  if (s.flag(AM.st1) && s.flag(AM.st2) && s.flag(AM.st3) && !s.flag(AM.survey)) s.set(AM.survey);
}

// ------------------------------------------------------------ 入った とき・あるく とき
/** ソヨを たすけた あと、カスレを とめる までは やぐらの ふえで きりが たちこめる */
export const fogUntilKasure: Script = async (s) => {
  if (s.flag(AM.childSaved) && !s.flag(AM.kasureBeaten)) s.weather('fog');
};

/** はじめて あまのふちに 入った */
export const arriveScript: Script = async (s) => {
  if (s.flag(AM.arrive)) return;
  s.set(AM.arrive);
  await s.say('あしもとの さきは まっしろな\nくもの うみ……！');
  await s.say('くもの うえに いくつも りくが\nういている。 かぜが つよい。');
  await s.say('りくと りくの あいだは\nあるいては わたれ そうに ない。');
};

/** はじめて とびだし台に のった（のぼりかぜの ひとこと） */
export const padSeenScript: Script = async (s) => {
  if (s.flag(AM.padSeen)) return;
  s.set(AM.padSeen);
  await s.say('とびだしだいだ。 したの くもから\nつよい かぜが ふきあげて くる。');
  await s.say('かぜの すじが みえる ところを\nとべば、 とおくまで いけそうだ。');
  await s.say('かざうけの ほを ひろげるには、\nとびたい ほうを むいて しらべよう。');
};

/** うきいわの 乗り場の くい */
export const rockTalkScript: Script = async (s) => {
  await s.say('うきいわの のりば。 くいに\nこう ほって ある。');
  await s.say('「いわは あさ ひがし、 ゆう にしへ。\nひると よるは やすむ」');
  const t = s.time();
  if (t === 'morning') await s.say('いまは あさ。 いわが ひがしへ\nながれて いる。');
  else if (t === 'evening') await s.say('いまは ゆうがた。 いわが にしへ\nながれて いる。');
  else await s.say('いまは いわが とまっている。\nのりばまでは とどかない。');
  if (!s.flag(AM.rockTalk)) {
    s.set(AM.rockTalk);
    await s.say('ながれて くる ほうの のりばから\nながれる ほうへ あるけば のれる。');
  }
};

/** くもの うみの ながめ（たかだいの にしの ふち） */
export const viewScript: Script = async (s) => {
  if (await s.landmark(LM.kumonoumi)) await s.say('くもの うみが どこまでも\nつづいている……。');
};

// ------------------------------------------------------------ れんしゅうの コース（1）
export const courseFlagScript: Script = async (s) => {
  if (!s.flag(AM.asked) || s.flag(AM.course)) {
    await s.say('あかい はた。 ぬのに\n「ここまで とべたら いちにんまえ」');
    await s.landmark(LM.mato);
    return;
  }
  s.sfx('confirm');
  await s.say('{player}は まとの はたに\nてを ついた！');
  await s.say('―― れんしゅうの コースを\nとびきった！');
  s.set(AM.course);
  await s.landmark(LM.mato);
  await s.say('かえりは まとの みなみの だいから\nたかだいへ とべる。');
};

// ------------------------------------------------------------ ながされた うきいわ（2）
/** ソヨ（でしの 子）。トウゲの たのみの まえは しらせて ほしいと たのむ。あとは トウゲが とんで くる */
export const childScript: Script = async (s) => {
  const n = 'ソヨ';
  if (!s.flag(AM.childFound)) {
    s.set(AM.childFound);
    await s.landmark(LM.nagareiwa);
    await s.say('あっ…… ひと！ ひとだ！\nたすかったあ……！', n);
    await s.say('わたし ソヨ。 イタダキむらの\nトウゲせんせいの でし なの。', n);
    await s.say('うきいわで れんしゅう してたら、\nへんな ふえの おとが して……', n);
    await s.say('かぜが ぐるって まわって、\nいわごと ここまで ながされたの。', n);
    await s.say('ほも やぶれちゃって、\nとんで かえれないの。', n);
  }
  if (!s.flag(AM.asked)) {
    await s.say('おねがい、 むらの トウゲせんせいに\nわたしが ここに いるって しらせて！', n);
    return;
  }
  await rescue(s);
};

async function rescue(s: ScriptCtx): Promise<void> {
  const n = 'ソヨ';
  s.dismount();
  await s.say('せんせいが きて くれるって ほんと？\n…… あっ、 あれ！', n);
  await talk(s, 'touge', 'きあい', 'ソヨーーーーっ！！');
  await approach(s, 'touge_rescue', 4, ['down', 'left', 'right', 'up']);
  await talk(s, 'touge', 'なみだ', 'ばか！ ばか ばか！\nどれだけ しんぱい したと おもってんだ！');
  await s.say('せんせい、 ごめんなさい……\nふえの おとが して、 かぜが……', n);
  await talk(s, 'touge', 'むすっ', 'ふえ だって？\n…… あの やぐら か。');
  await s.say('たかだいの みなみの たかい やぐら。\nあそこから おとが したの。', n);
  await talk(s, 'touge', 'にかっ', '{player}、 ありがとな！\nあんたが みつけて くれた おかげだ。');
  await talk(s, 'touge', 'きあい', 'ソヨは あたしが せおって かえる。\nあんたは やぐらを みて きて くれ！');
  await talk(s, 'touge', 'むすっ', 'あたしも ソヨを むらに おいたら\nすぐ いく。 むちゃは するなよ！');
  await s.fadeOut(16);
  s.hide('soyo');
  s.hide('touge_rescue');
  s.set(AM.childSaved);
  await s.wait(10);
  await s.fadeIn(16);
  s.sfx('whoosh');
  await s.say('―― ピィィィ…… と、 とおくで\nひくい ふえの ねが ひびいた。');
  s.weather('fog');
  await s.say('くもの うみから きりが\nわきあがって くる……！');
}

// ------------------------------------------------------------ きりぶえの やぐら（3）
/** やぐらの とびら（ソヨを たすける までは しまっている） */
export const towerDoorScript: Script = async (s) => {
  if (s.flag(AM.childSaved) || s.pos().facing !== 'up') return;
  await s.say('きの くみあわせで できた たかい やぐら。\nとびらは なかから しめられている。');
  await s.say('うえの ほうで だれかが\nなにかを はこんでいる おとが する……。');
  await s.move('player', 'd');
};

/** 3 かい: カスレ（できごとの 数で 3 とおり。2 つめなら ハコベと タッグ）→ トウゲが きて やぐらを こわす */
export const kasureScript: Script = async (s) => {
  if (s.flag(AM.kasureBeaten)) return;
  const inc = s.getVar(VAR_YOHAKU);
  s.face('player', 'up');
  s.bgm('mh_mystery');
  await s.say('おおきな ふえの つつが くもの うみへ\nむけて すえつけて ある。');
  await s.say('ふえの だいに されて いるのは……\nそくずいんの しるべいし！');
  s.face('kasure_am', 'down');
  await s.exclaim('kasure_am');
  await talk(s, 'kasure', 'にらむ', '…… また きたか。\nネユキの みずうみの みならい。');
  if (inc <= ACT3_TAG_INC - 1) {
    await talk(s, 'kasure', 'つめたい', 'これが ほんものの きりぶえだ。\nみずうみの ふえの なんばいも ひびく。');
    await talk(s, 'kasure', 'あざける', 'この ねが くもの うみに とどけば、\nきりの ぬしが めを さます。');
  } else {
    await talk(s, 'kasure', 'あざける', 'ニジミの やつも しくじった らしいな。\nあれは あそびで やっている。');
    await talk(s, 'kasure', 'つめたい', 'わたしは ちがう。 きりの ぬしを\nしたがえ、 ミハテを きりで つつむ。');
  }
  if (s.flag('mh_tsuzuri_defect')) await talk(s, 'kasure', 'いかり', 'ボカシまで うらぎった。\n…… もう だれも あてに せん。');
  await talk(s, 'kasure', 'いかり', 'ちずに のれば ひとが くる。\nひとが くれば ほりつくされる。');
  await talk(s, 'kasure', 'なげき', 'わたしの しまの ように。\n…… だから ぜんぶ、 けして やる。');
  if (inc === ACT3_TAG_INC) {
    await talk(s, 'hakobe', 'きりっ', 'させないーーっ！！');
    await approach(s, 'hakobe_am', 4, ['right', 'left', 'down']);
    await talk(s, 'hakobe', 'しんぱい', 'はあ、 はあ……！ くもの うみが\nきりで まっしろ だって きいて……！');
    await talk(s, 'hakobe', 'ぷくー', 'しるべいしを ふえの だいに\nするなんて、 ひどい！');
    await talk(s, 'kasure', 'あざける', 'また こどもが ふたり。\n…… いいだろう。 ふたり まとめて だ。');
    await talk(s, 'hakobe', 'きりっ', '{player}、 いっしょに いこう！\nわたしたちの ちずを まもるの！');
    if (!(await s.battle('mh_admin_kasure_tag_am', { partner: 'hakobe_tag3_am', heal: true }))) return;
    await talk(s, 'hakobe', 'きらきら', 'やった……！ わたしたち、\nどんどん つよく なってる！');
  } else {
    await s.say('ぬりてども、 さがって いろ。\nこれは わたしが やる。', KASURE);
    if (!(await s.battle('mh_admin_kasure_am'))) return;
  }
  await talk(s, 'kasure', 'がくぜん', '…… また、 まけた。\nこの わたしが。');
  await talk(s, 'kasure', 'つめたい', '…… ふえの ねは もう くもに\nしみこんだ。 おそい。');
  await talk(s, 'kasure', 'いかり', 'つぎは きりの ねで あおう。\nそこで ぜんぶ おわらせる。');
  await s.say('カスレは ふえの つつを ひとなでして、\nきりの なかへ とびおりて きえた。');
  await s.fadeOut(16);
  s.hide('kasure_am');
  s.hide('grunt_am_top');
  s.hide('hakobe_am');
  s.set(AM.kasureBeaten);
  await s.fadeIn(16);
  s.restoreBgm();
  await breakTower(s, inc === ACT3_TAG_INC);
};

/** トウゲが かけつけて、ふえの つつと やぐらの 半分を こわす（しるべいしを とりもどす） */
async function breakTower(s: ScriptCtx, tag: boolean): Promise<void> {
  await talk(s, 'touge', 'きあい', '{player}ーー！ ぶじかーっ！');
  await approach(s, 'touge_tower', 4, ['down', 'left', 'right']);
  await talk(s, 'touge', 'むすっ', 'これが ふえの つつ か。\nソヨを ながした かぜの もと。');
  await talk(s, 'touge', 'きあい', 'はしって、 とんで、 なぐる！\nそれで ぜんぶ！ …… いくぞ！');
  s.sfx('thud');
  await s.shake(20);
  await s.say('トウゲの いちげきで ふえの つつが\nまっぷたつに われた！');
  s.sfx('thud');
  await s.shake(30);
  await s.say('ぐらり…… と やぐらが かたむき、\nうえの はんぶんが くずれおちた！');
  await s.fadeOut(20);
  s.set(AM.towerBroken);
  await s.wait(20);
  await s.fadeIn(20);
  await talk(s, 'touge', 'おおわらい', 'あっはっは！ すっきり した！\nはんぶん のこりゃ ものみに つかえる。');
  await s.say('{player}は がれきの なかから\nしるべいしを ほりだした。');
  await talk(s, 'touge', 'にかっ', 'その いし、 やぐらの したの だいに\nもどして やりな。 かぜも もどる。');
  if (tag) await talk(s, 'hakobe', 'にかっ', 'わたしは せんせいに しらせて くる！\nトウゲさん、 {player}、 またね！');
  await talk(s, 'touge', 'にかっ', 'あたしは むらに もどる。\nいただきの ようすも みて おいで！');
  await s.fadeOut(12);
  s.hide('touge_tower');
  s.hide('hakobe_am');
  await s.fadeIn(12);
}

/** やぐらの したの しるべいしの だい（カスレの あと もどす → きりが はれる） */
export const towerStoneScript: Script = async (s) => {
  if (s.flag(AM.st1)) {
    await s.say('あまのふちの しるべいし。\nくもの うみを みおろしている。');
    return;
  }
  if (!s.flag(AM.kasureBeaten)) {
    await s.say('しるべいしの だいだけが のこっている。\nいしは ぬかれて しまった ようだ。');
    await s.say('だいの すみに しろい まるの\nしるしが かかれている……。');
    return;
  }
  const inc = s.getVar(VAR_YOHAKU);
  await s.say('{player}は がれきから ほりだした\nしるべいしを だいに たてなおした。');
  s.sfx('confirm');
  await s.fadeOut(20);
  s.set(AM.st1);
  s.set(AM.inc);
  s.setVar(VAR_YOHAKU, inc + 1);
  if (inc === ACT3_TAG_INC) s.set(AM.tag);
  checkSurvey(s);
  s.weather(null);
  await s.wait(20);
  await s.fadeIn(30);
  await s.say('くもの うみの きりが すうっと\nひいて いく……！');
  await s.say('そくずちょうに ひがしの たかだいが\nかきこまれた！');
};

/** かぜみの おか（2）・いただき（3）の しるべいし */
export function shirubeScript(n: 2 | 3): Script {
  const flag = n === 2 ? AM.st2 : AM.st3;
  return async (s) => {
    await s.say('しるべいしだ。 かぜで みがかれた\nてっぺんに そくずいんの しるしが ある。');
    if (s.flag(flag)) return;
    await s.say('{player}は しるべいしに\nてを あてた。');
    s.sfx('confirm');
    await s.say(n === 2 ? 'そくずちょうに かぜみの おかが\nかきこまれた！' : 'そくずちょうに てんの いただきが\nかきこまれた！');
    s.set(flag);
    checkSurvey(s);
  };
}

// ------------------------------------------------------------ てんの いただき（4）
/** いただきの はし（ながめ）。カスレの まえは きりで なにも みえない */
export const peakViewScript: Script = async (s) => {
  if (!s.flag(AM.kasureBeaten)) {
    if (s.pos().facing !== 'up') return;
    await s.say('きりが こくて なにも みえない。\nふえの おとが まだ きこえる……。');
    return;
  }
  if (s.flag(AM.peakView)) return;
  s.dismount();
  s.face('player', 'up');
  await s.say('いただきの さきから くもの うみを\nみわたした……。');
  await s.wait(20);
  await s.say('きりの ずっと むこうに、 なにか\nほそながい かげが うかんでいる。');
  await s.say('…… とう だ。 くもを つきぬける\nたかい とうの かげ！');
  s.set(AM.peakView);
  await s.landmark(LM.itadaki);
  await s.say('きりが うごいて、 かげは\nすぐに みえなく なった。');
  await s.say('―― ノロシの ひとたちが いっていた、\nきえた しまの とう だろうか。');
};

/** いただきの ふるい 地図（伝承 24） */
export const oldMapScript: Script = async (s) => {
  await s.say('いわの すきまに ふるい ちずが\nはさまって いた。');
  await s.say('しまの とうから そらへ、\nいっぽんの せんが ひかれている。');
  await s.say('せんの さきに ちいさな もじ。\n「ソラツギ」……？');
  s.set(AM.oldMap);
};

// ------------------------------------------------------------ かっくう きょうそう（依頼 Q56）
const RACE = [AM.flag1, AM.flag2, AM.flag3] as const;

export function raceFlagScript(n: 1 | 2 | 3): Script {
  return async (s) => {
    const f = RACE[n - 1];
    if (s.quest(Q.q56) !== 'active' || s.flag(f)) {
      await s.say('あおい はた。 かっくう きょうそうの\nめじるしだ。');
      return;
    }
    s.sfx('confirm');
    if (n === 1) s.set(AM.flag1);
    else if (n === 2) s.set(AM.flag2);
    else s.set(AM.flag3);
    const k = RACE.filter((x) => s.flag(x)).length;
    await s.say(k < 3 ? `はたに しるしを つけた！\n（のこり ${3 - k}つ）` : 'みっつ ぜんぶの はたに\nしるしを つけた！');
  };
}
