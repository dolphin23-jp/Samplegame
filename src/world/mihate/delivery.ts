/**
 * 試練の あとの 道具の 届け（docs/v2/STORY.md §5.2 A10・§11.25）。第1幕の どの 町でも つかう。
 * 証の 数で かわる: 1 つ → のりくら（と ケイの でばん）、2 つ → うきぐ、3 つ → 院長の よびだし。
 * 町ごとに かえるのは「のりくらを わたす 所」と「その町の ひとこと」だけ（§11.25 の おわりの 注）。
 * 出す 人（ハコベ・ケイ）は 町の マップに showIf: 'mh_<町>_never' の 人として 置いておき、id を わたす。
 */
import type { ScriptCtx } from '../types';
import { talk } from './cast';
import { approach } from './hatenashi/common';

export const TOOL_FLAGS = {
  norikura: 'mh_tool_norikura',
  ukigu: 'mh_tool_ukigu',
  keiCameo: 'mh_kei_cameo1',
  act1Called: 'mh_act1_called',
} as const;

export interface DeliveryOpts {
  /** この 町の 届けが すんだ フラグ（はじめに 立てる） */
  flag: string;
  /** ハコベ・ケイの 人の id（マップに かくして 置く） */
  hakobe: string;
  kei: string;
  /** ハコベが 来る 向き（approach の prefer） */
  from?: readonly ('right' | 'down' | 'left' | 'up')[];
  /**
   * 証 1 つの とき、のりくらを わたす 所（give まで ふくめて）。省略は ハコベが くらやから あずかって くる
   */
  norikura?: (s: ScriptCtx) => Promise<void>;
  /** ハコベと いっしょに さがる 人（のりくらを わたした 町の 人など） */
  alsoHide?: string[];
  /** 町だけの ひとこと（証の 数ごと。わたした あと、ハコベが かえる 前） */
  local?: Partial<Record<1 | 2 | 3, (s: ScriptCtx) => Promise<void>>>;
}

/** 道具の 届け（証の 数で かわる） */
export async function toolDelivery(s: ScriptCtx, o: DeliveryOpts): Promise<void> {
  s.set(o.flag);
  const n = s.badges();
  const from = o.from ?? ['down', 'right', 'left'];
  const leave = async (...ids: string[]) => {
    await s.fadeOut(12);
    for (const id of ids) s.hide(id);
    await s.fadeIn(12);
  };
  if (n <= 1) {
    await approach(s, o.hakobe, 5, from);
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ あかし、\nおめでとうー！');
    if (o.norikura) await o.norikura(s);
    else await hakobeNorikura(s);
    await o.local?.[1]?.(s);
    await talk(s, 'hakobe', 'きらきら', 'いいなあ、 のりくら！\nわたしも こんど のせてね！');
    await talk(s, 'hakobe', 'にかっ', 'わたしは せんせいに\nほうこくに もどるね。');
    await talk(s, 'hakobe', 'しんぱい', '…… そうだ。 きりの なかの こ、\nせんせいも しらない こ だったの。');
    await talk(s, 'hakobe', 'きりっ', 'ヨハクだんの こと と いっしょに\nちゃんと しらべて みる！');
    await leave(o.hakobe, ...(o.alsoHide ?? []));
    s.set(TOOL_FLAGS.norikura);
    if (!s.flag(TOOL_FLAGS.keiCameo)) await keiCameo(s, o.kei);
    return;
  }
  if (n === 2) {
    await approach(s, o.hakobe, 5, from);
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ ふたつめ、\nおめでとうー！');
    await talk(s, 'hakobe', 'きらきら', 'はい これ！ そくずいんから\nあたらしい しらべどうぐ！');
    await s.give('ukigu');
    await talk(s, 'hakobe', 'にかっ', 'これが あれば みずの うえを\nわたれるんだって！');
    await talk(s, 'hakobe', 'にかっ', '{sp:lead}が およいで ひいたり、\nうきぐに のって こいだり するの。');
    await o.local?.[2]?.(s);
    await leave(o.hakobe);
    s.set(TOOL_FLAGS.ukigu);
    return;
  }
  await approach(s, o.hakobe, 5, from);
  await talk(s, 'hakobe', 'にかっ', '{player}ー！\nみっつめ、 おめでとう！');
  await talk(s, 'hakobe', 'しんぱい', '…… あのね、 いんちょうが\nよんでるの。 モトイに すぐ もどれって。');
  await talk(s, 'hakobe', 'ふつう', 'みなみの 3くいきの ちずが\nそろったら、 ほうこくかい なんだって。');
  await o.local?.[3]?.(s);
  await talk(s, 'hakobe', 'にかっ', 'わたしも せんせいと いくから、\nむこうで あおうね！');
  await leave(o.hakobe);
  s.set(TOOL_FLAGS.act1Called);
}

/** ワダチ いがいの 町: ハコベが くらやの じいさんから のりくらを あずかって くる */
async function hakobeNorikura(s: ScriptCtx): Promise<void> {
  await talk(s, 'hakobe', 'きらきら', 'これ、 ワダチの くらやの\nじいさんから あずかって きたの！');
  await s.say('そくずいんの ゆるしぶみ。\n『のりくらの しよう を ゆるす』');
  await s.give('norikura');
  await talk(s, 'hakobe', 'にかっ', 'のりくらを つければ {sp:lead}の\nせなかに のって はしれるの！');
  await talk(s, 'hakobe', 'ふつう', 'ちいさい こなら そりを ひかせる\nかたちに なるって。');
  await talk(s, 'hakobe', 'きらきら', 'やわらかい すなも へっちゃら\nなんだって！');
  await s.say('C キー か「のる」ボタンで\nのったり おりたり できる！');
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
  s.set(TOOL_FLAGS.keiCameo);
}
