/**
 * 試練の あとの 道具の 届け（どの 町でも おなじ 流れ。docs/v2/STORY.md §5.2 A10・§11.25）。
 * 証の 数で かわる:
 *  - 1 つ: そくずいんの ゆるしぶみ と のりくら（ワダチでは くらやの じいさん、ほかの 町では ハコベが あずかって くる）→ ケイ（どの 町でも 1 回）
 *  - 2 つ: うきぐ
 *  - 3 つ: 院長の よびだし（mh_act1_called）。ほうこくかいの あと（4 つめ から）は おいわい だけ
 * 町ごとに ちがうのは 人の id・はじめの ひとこと・町の ひとこと だけ（town で わたす）。
 */
import type { Script, ScriptCtx } from '../types';
import { talk } from './cast';
import { approach } from './hatenashi/common';

export const TOOL_FLAGS = {
  norikura: 'mh_tool_norikura',
  ukigu: 'mh_tool_ukigu',
  keiCameo: 'mh_kei_cameo1',
  act1Called: 'mh_act1_called',
  /** 証 4: いわわりづち・よじのぼりづな */
  act2Tools: 'mh_tool_iwawari',
  /** 証 5: ヨツツジで ケイが まっている（ケイ 3） */
  kei3Called: 'mh_kei3_called',
  /** 証 6: もぐりめん・かざうけの ほ と、院長が ヨツツジの ぶんしょへ くる */
  act2Called: 'mh_act2_called',
  /** 証 7: ノロシの のろしだいへ よるに いく（C5 ツヅリの 寝返りの まえぶれ。道具は もう ない） */
  act3Beacon: 'mh_act3_beacon_called',
} as const;

export interface DeliveryTown {
  /** 町の 届けが おわった しるし（町ごと） */
  doneFlag: string;
  /** かけよって くる ハコベ・ケイの id（ふだんは いない 人） */
  hakobe: string;
  kei: string;
  /** ハコベが どちらから くるか（あいている 向きを この 順に さがす） */
  from?: readonly ('right' | 'down' | 'left' | 'up')[];
  /** 証 1: のりくらを わたす（省略時は ハコベが ワダチの くらやから あずかった ものを わたす） */
  norikura?: Script;
  /** 証 1: わたした あとの 町の ひとこと */
  afterNorikura?: Script;
  /** 証 2: うきぐを わたした あとの 町の ひとこと */
  afterUkigu?: Script;
  /** 届けの おわりに いっしょに けす 人（のりくらを わたした 町の 人など） */
  extraHide?: string[];
}

/** ハコベが ワダチの くらやから あずかって きた のりくらを わたす */
async function hakobeNorikura(s: ScriptCtx): Promise<void> {
  await talk(s, 'hakobe', 'にかっ', 'それと これ！ くらやの じいさんから\nあずかって きたの！');
  await s.give('norikura');
}

export async function toolDelivery(s: ScriptCtx, town: DeliveryTown): Promise<void> {
  s.set(town.doneFlag);
  const from = town.from ?? ['down', 'right', 'left'];
  const leave = async () => {
    await s.fadeOut(12);
    s.hide(town.hakobe);
    for (const id of town.extraHide ?? []) s.hide(id);
    await s.fadeIn(12);
  };
  const n = s.badges();
  if (n <= 1) {
    await approach(s, town.hakobe, 5, from);
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ あかし、\nおめでとうー！');
    await talk(s, 'hakobe', 'きらきら', 'そくずいんから ゆるしの てがみを\nとどけに きたの！');
    await s.say('そくずいんの ゆるしぶみ。\n『のりくらの しよう を ゆるす』');
    await (town.norikura ?? hakobeNorikura)(s);
    await s.say('のりくらを つければ {sp:lead}の\nせなかに のって はしれる。');
    await s.say('ちいさい こなら そりを ひかせる\nかたちに なる。 やわらかい すなも へっちゃら！');
    if (town.afterNorikura) await town.afterNorikura(s);
    await s.say('C キー か「のる」ボタンで\nのったり おりたり できる！');
    await talk(s, 'hakobe', 'きらきら', 'いいなあ、 のりくら！\nわたしも こんど のせてね！');
    await talk(s, 'hakobe', 'にかっ', 'わたしは せんせいに\nほうこくに もどるね。');
    await talk(s, 'hakobe', 'しんぱい', '…… ヨハクだんの こと、\nせんせいと ちゃんと しらべて みる！');
    await leave();
    s.set('mh_tool_norikura');
    if (!s.flag(TOOL_FLAGS.keiCameo)) await keiCameo(s, town.kei);
    return;
  }
  if (n === 2) {
    await approach(s, town.hakobe, 5, from);
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ ふたつめ、\nおめでとうー！');
    await talk(s, 'hakobe', 'きらきら', 'はい これ！ そくずいんから\nあたらしい しらべどうぐ！');
    await s.give('ukigu');
    await talk(s, 'hakobe', 'にかっ', 'これが あれば みずの うえを\nわたれるんだって！');
    await talk(s, 'hakobe', 'にかっ', '{sp:lead}が およいで ひいたり、\nうきぐに のって こいだり するの。');
    if (town.afterUkigu) await town.afterUkigu(s);
    await leave();
    s.set('mh_tool_ukigu');
    return;
  }
  await approach(s, town.hakobe, 5, from);
  if (s.flag('mh_act1_report')) {
    // ほうこくかいの あと（しるべの すずは もう もっている。chuuban/act1end.ts）。第2幕の 3 区域は どの 順でも よい
    await act2Delivery(s, n, leave);
    return;
  }
  await talk(s, 'hakobe', 'にかっ', '{player}ー！\nみっつめ、 おめでとう！');
  await talk(s, 'hakobe', 'しんぱい', '…… あのね、 いんちょうが\nよんでるの。 モトイに すぐ もどれって。');
  await talk(s, 'hakobe', 'ふつう', 'みなみの 3くいきの ちずが\nそろったら、 ほうこくかい なんだって。');
  await talk(s, 'hakobe', 'にかっ', 'わたしも せんせいと いくから、\nむこうで あおうね！');
  await leave();
  s.set('mh_act1_called');
}

/**
 * 第2幕（証 4〜6）の 届け。証の 数だけで きまる（どの 区域から まわっても おなじ 順）。
 *  - 4: いわわりづち と よじのぼりづな
 *  - 5: ケイが ヨツツジで まっている（ケイ 3 は ヨツツジの できごと）
 *  - 6: もぐりめん と かざうけの ほ。院長が ヨツツジの ぶんしょへ くる（北の とうげ）
 *  - 7（第3幕）: 道具は もう ない。ノロシの のろしだいの 人が よるに まっている（STORY.md §5.5 C5）
 */
async function act2Delivery(s: ScriptCtx, n: number, leave: () => Promise<void>): Promise<void> {
  if (n === 4 && !s.flag(TOOL_FLAGS.act2Tools)) {
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ よっつめ、\nおめでとうー！');
    await talk(s, 'hakobe', 'きらきら', 'そくずいんから あたらしい\nしらべどうぐが ふたつも！');
    await s.give('iwawari');
    await s.say('ひびの はいった いわに むかって\nしらべると、 いわわりづちで くだける。');
    await s.give('yojinobori');
    await s.say('つたの はった がけに むかって\nうえへ あるくと、 よじのぼりづなで のぼれる。');
    await talk(s, 'hakobe', 'にかっ', 'まえに とおった ところにも\nいけなかった みちが あるかもね！');
    await leave();
    s.set(TOOL_FLAGS.act2Tools);
    s.set('mh_tool_yojinobori');
    return;
  }
  if (n === 5 && !s.flag(TOOL_FLAGS.kei3Called)) {
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ いつつめ！\nすごい すごい！');
    await talk(s, 'hakobe', 'しんぱい', 'あのね、 ケイが ヨツツジの\nひろばで まってるって。');
    await talk(s, 'hakobe', 'ふつう', '「いつつ そろったら こい」\nって いってたよ。');
    await leave();
    s.set(TOOL_FLAGS.kei3Called);
    return;
  }
  if (n >= 6 && !s.flag(TOOL_FLAGS.act2Called)) {
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ むっつめ……！\nほんとうに おめでとう！');
    await talk(s, 'hakobe', 'きらきら', 'さいごの しらべどうぐだって！\nふたつ あるよ！');
    await s.give('mogurimen');
    await s.say('ふかい ふちの うえで しらべると、\nもぐりめんで みずの そこへ いける。');
    await s.give('kazauke');
    await s.say('とびだしだいの うえで しらべると、\nかざうけの ほで ひくい ところへ とべる。');
    await talk(s, 'hakobe', 'しんぱい', 'それと…… いんちょうが ヨツツジの\nぶんしょに きてるの。 きたの はなし だって。');
    await leave();
    s.set(TOOL_FLAGS.act2Called);
    s.set('mh_tool_mogurimen');
    return;
  }
  if (n === 7 && !s.flag(TOOL_FLAGS.act3Beacon)) {
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ ななつめ……！\nあと ひとつ だね！');
    await talk(s, 'hakobe', 'ふつう', 'もう とどける どうぐは ないけど、\nことづけが ひとつ あるの。');
    await talk(s, 'hakobe', 'しんぱい', 'ノロシの のろしだいの ひとが\n「よるに きて」 だって。');
    await talk(s, 'hakobe', 'しんぱい', 'よるの のろしだいに だれかが\nくるって…… きを つけてね。');
    await leave();
    s.set(TOOL_FLAGS.act3Beacon);
    return;
  }
  await talk(s, 'hakobe', 'にかっ', '{player}ー！ また あかし、\nおめでとう！');
  await talk(s, 'hakobe', 'きらきら', 'しるべの すずで ヨツツジにも\nすぐ もどれるね！');
  await leave();
}

/** ケイの でばん（証 1 の とき。どの 町でも 1 回） */
async function keiCameo(s: ScriptCtx, kei: string): Promise<void> {
  await approach(s, kei, 6, ['down', 'left', 'right']);
  await talk(s, 'kei', 'すまし', '…… {player}か。');
  await talk(s, 'kei', 'すまし', 'ひとつめ か。\nぼくも さっき ひとつめを とった。');
  await talk(s, 'kei', 'むっ', 'これで ならんだ だけだ。\nいい きに なるなよ。');
  await talk(s, 'kei', 'きりっ', '…… ひとつ きく。');
  await talk(s, 'kei', 'きりっ', 'ヨハクだんの しろい まる。\nおまえ、 ちかくで みたか？');
  await talk(s, 'kei', 'かなしい', '…… あの もよう、 どこかで\nみた きが するんだ。');
  await talk(s, 'kei', 'むっ', '…… いや、\nなんでも ない。');
  await talk(s, 'kei', 'すまし', 'わすれろ。\nぼくは つぎの くいきへ いく。');
  await s.fadeOut(12);
  s.hide(kei);
  await s.fadeIn(12);
  s.set('mh_kei_cameo1');
}
