/**
 * ワダチむら（`wadachi`。44×40。docs/v2/WORLD.md §4.5・STORY.md §11.20・§11.23・§11.25）と テントの 中。
 * にばしゃ（わぐるま）を 輪に ならべた 村。まんなかに ほしの いど、北の さくの むこうが まきばの しれん。
 *  - 西から はじめて 入る: アブミが もどらない（くらやの じいさんの たのみ・依頼 Q19）
 *  - アブミが もどった あと はじめて 入る: アブミと コマの さいかい
 *  - 試練の あと 北の さくの 前: 道具の 届け（証の 数で のりくら・うきぐ・院長の よびだし）と ケイ
 */
import { restScript, reliefScript, pcScript } from '../../maps/common';
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { approach, item, lines, person, prop, sign } from './common';
import { HF, LM, Q } from './flags';
import { Grid, noise, smooth } from './grid';
import { MH_FLAGS as F } from '../story';

const W = 44;
const H = 40;
const M = 'wadachi';
export const WD_WEST = { x: 0, y: 20 };
export const WD_GATE = { x: 22, y: 3 };
const WELL = { x: 22, y: 19 };

const KURAYA = 'くらやの じいさん';
const VILLAGER = 'むらびと';

/** テントの 中の 出口（外の 入口の 1 つ 下） */
const TENT_ENTRY = { tx: 4, ty: 6 };

// ------------------------------------------------------------ 地形
function terrain(): string[] {
  const g = new Grid(W, H, '.');
  g.paint(',', (x, y) => smooth(x, y, 5, 51) > 0.55);
  g.paint('*', (x, y) => noise(x, y, 52) > 0.97, '.,');
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 2 || (d < 3 && smooth(x, y, 3, 53) > 0.5);
  });
  // 北の まきばの さく（さくの むこうは まきば）
  g.rect(2, 3, W - 4, 1, '#');
  g.rect(2, 2, W - 4, 1, '"').rect(2, 1, W - 4, 1, '"');
  g.rect(21, 0, 3, 3, 'T').set(22, 1, '=').set(22, 2, '=').set(22, 3, '=');
  // 道（西の 入口 → いど → 北の さく）
  g.rect(0, 19, 3, 3, '.');
  g.path([[0, 20], [20, 20]], '=', 1);
  g.path([[22, 17], [22, 4]], '=', 1);
  // いどの まわりの ひろば
  g.ellipse(WELL.x, WELL.y + 1, 4.5, 3.5, 'g');
  g.ellipse(WELL.x, WELL.y + 1, 3, 2.2, '=', 'g');
  // 東の はたけ・ほしくさ
  g.rect(36, 8, 5, 6, '"');
  g.rect(35, 26, 6, 8, ',');
  return g.rows();
}

/** にばしゃの 輪（いどの まわり。西と 北は 道の ために あける） */
function wagonRing(): MapObj[] {
  const out: MapObj[] = [];
  const cx = WELL.x;
  const cy = WELL.y + 1;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const deg = (i * 360) / 16;
    if (deg === 180 || deg === 270 || deg === 157.5 || deg === 202.5) continue;
    const x = Math.round(cx + Math.cos(a) * 17) - 1;
    const y = Math.round(cy + Math.sin(a) * 13);
    out.push(prop('wagon', x, y, {
      w: 2, h: 1,
      ...(i === 1 ? { text: 'にばしゃを わの かたちに ならべて\nかぜよけに している。', landmark: LM.waguruma } : {}),
    }));
  }
  return out;
}

// ------------------------------------------------------------ できごと
/** 西から はじめて 入った: アブミが もどらない */
const arriveScript: Script = async (s) => {
  if (!s.flag(HF.wadachiArrive)) {
    s.set(HF.wadachiArrive);
    await s.say('むらの まんなかに\nひとが あつまっている……。');
    await s.move('player', 'rrrrrrrrrrrrrrr');
    await s.say('アブミさんが もどらない！\nもう 2にちだよ！', VILLAGER);
    await s.say('きりが こすぎて だれも\nさがしに いけない……。', VILLAGER);
    await talk(s, 'koma', null, '…… かあちゃん……。');
    await s.exclaim('tabi');
    await talk(s, 'tabi', null, 'あ、 さっきの みならいさん！\nきて くれたんだ！');
    await talk(s, 'tabi', null, 'この こは コマ。\nアブミさんの むすこ だよ。');
    await talk(s, 'koma', null, '…… そくずいんの ひと？\nかあちゃんを さがして くれるの？');
    await s.say('これ コマ、\nむりを いうでない。', KURAYA);
    await lines(s, KURAYA, [
      '…… じゃが、 みならいどの。\nわしからも たのみたい。',
      'わしは くらやの じじい。\nむれの こらの くらも わしが つくった。',
      'きりの よるに むれの こが\n3びき はぐれて しもうて な。',
      'アブミは その こらを さがしに\nきりへ はいった きりなんじゃ。',
      'かぜの もんと いしの わ でも\nこどもの なきごえを きいた もんが おる。',
      'ひとつ いわの まわりは まいばん\nきりが こく なる いっぽうじゃ。',
      'アブミは この はらの しるべもり。\nしるべいしの ことも しんぱい でな。',
      'むれの こらを、 それに アブミを\nさがして くれんか。',
    ]);
    await talk(s, 'koma', null, '…… おねがい します！');
    s.set(HF.asked);
    await s.questStart(Q.q19);
    await talk(s, 'tabi', null, 'かぜの もんは はらの きた。\nひるの かぜみちに のれば すぐだよ。');
    await talk(s, 'tabi', null, 'いしの わは みなみにし。\nよるの かぜみちなら ひとっとび！');
    await talk(s, 'tabi', null, 'もちろん あるいて いっても\nいけるからね。 くさは ふかいけど！');
    await talk(s, 'koma', null, 'ぼく、 ほしの いどで まってる。\nかあちゃんと みんなを まってる。');
    s.hide('kuraya_v');
    return;
  }
  if (s.flag(HF.abumiBack) && !s.flag(HF.wadachiReunion)) await reunionScript(s);
};

/** アブミが もどった あと はじめて 入った: さいかい */
async function reunionScript(s: ScriptCtx): Promise<void> {
  s.set(HF.wadachiReunion);
  await s.move('player', 'rrrrrrrrrrrrrrr');
  await talk(s, 'koma', null, 'かあちゃーん！\nどこ いってたんだよー！');
  await talk(s, 'abumi', 'わらう', 'ごめん ごめん！\nきりの なかで ちょっと さんぽ をね！');
  await talk(s, 'abumi', 'まじめ', '…… しんぱい かけたね、 コマ。\nよく まってた。');
  s.faceToPlayer('abumi_v');
  await talk(s, 'abumi', 'わらう', 'みんな！ この みならいさんが\nきりを はらって くれたんだよ！');
  await s.say('ありがとう、 みならいさん！\nこれで きゃらばんが だせる！', VILLAGER);
  await talk(s, 'abumi', 'ふつう', 'さて、 そくずいんの みならいが\nワダチに きた わけは ひとつ だね。');
  await talk(s, 'abumi', 'ふつう', 'あたしは ハテナシの しるべもり。\nこの はらの しるべいしを まもってる。');
  if (!s.flag(HF.survey)) {
    await talk(s, 'abumi', 'まじめ', 'しれんを うけたいなら\nまずは あらまし図だ。');
    await talk(s, 'abumi', 'まじめ', 'ひとつ いわ、 かぜの もん、\nいしの わ。 3つの しるべいしだよ。');
    await talk(s, 'abumi', 'わらう', 'ぜんぶ さわったら きたの\nまきばへ おいで！');
  } else {
    await talk(s, 'abumi', 'ふつう', 'その そくずちょう、\nちょっと みせて ごらん。');
    await talk(s, 'abumi', 'わらう', '…… うん！ ハテナシの かたちが\nちゃんと とれてる。');
  }
  await talk(s, 'abumi', 'きりっ', 'きたの さくの むこうが\nまきばの しれんだ。 まってるよ！');
  await talk(s, 'koma', null, 'ぼく、 しれんの あんないがかり\nなんだ！ さきに いってるね！');
  await s.fadeOut(12);
  s.hide('abumi_v');
  s.hide('koma');
  await s.fadeIn(12);
}

/** 北の さく（しれんの 入口）: 入る 前の しらべ と 試練の あとの 道具の 届け */
const gateScript: Script = async (s) => {
  const p = s.pos();
  if (p.facing === 'down') {
    if (s.flag(HF.trialDone) && !s.flag(HF.wadachiDelivered)) await toolDelivery(s);
    return;
  }
  if (!s.flag(HF.abumiBack)) {
    s.faceToPlayer('gate_deshi');
    await s.say('しるべもりの アブミさんが\nいないと しれんは できないんだ。', 'しるべの でし');
    await s.move('player', 'd');
    return;
  }
  if (!s.flag(HF.survey)) {
    s.faceToPlayer('gate_deshi');
    await s.say('あらまし図が まだ みたいだね。\nしるべいしは 3つ だよ。', 'しるべの でし');
    await s.move('player', 'd');
  }
};

/** 試練の あとの 道具の 届け（証の 数で かわる。§11.25） */
export async function toolDelivery(s: ScriptCtx): Promise<void> {
  s.set(HF.wadachiDelivered);
  const n = s.badges();
  if (n <= 1) {
    await approach(s, 'hakobe_wd', 5, ['down', 'right', 'left']);
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ あかし、\nおめでとうー！');
    await talk(s, 'hakobe', 'きらきら', 'そくずいんから ゆるしの てがみを\nとどけに きたの！');
    await s.say('そくずいんの ゆるしぶみ。\n『のりくらの しよう を ゆるす』');
    const p = s.pos();
    s.show('kuraya_wd', p.x - 1, p.y + 1);
    s.face('kuraya_wd', 'up');
    await s.say('ふぉっふぉっ。\nでは わしの でばん じゃな。', KURAYA);
    const q08 = s.quest(Q.q08);
    if (q08 === 'claimed' || q08 === 'done') await s.say('いんちょうどのの ちゅうもんどおり、\nとびきりの くらを こしらえた。', KURAYA);
    else await s.say('アブミの ぶんまで おれいを こめて\nとびきりの くらを こしらえた。', KURAYA);
    await s.give('norikura');
    await s.say('のりくらを つければ {sp:lead}の\nせなかに のって はしれる。', KURAYA);
    await s.say('ちいさい こなら そりを ひかせる\nかたちに なる。 しんぱい いらん。', KURAYA);
    await s.say('やわらかい すなも へっちゃら。\nむれと ならんで はしる ことも できる。', KURAYA);
    await talk(s, 'koma', null, 'むれの さきがしらに ついて いくと\nひみつの ばしょに つれて いって くれるよ！');
    await s.say('C キー か「のる」ボタンで\nのったり おりたり できる！');
    await talk(s, 'hakobe', 'きらきら', 'いいなあ、 のりくら！\nわたしも こんど のせてね！');
    await talk(s, 'hakobe', 'にかっ', 'わたしは せんせいに\nほうこくに もどるね。');
    await talk(s, 'hakobe', 'しんぱい', '…… そうだ。 きりの なかの こ、\nせんせいも しらない こ だったの。');
    await talk(s, 'hakobe', 'きりっ', 'ヨハクだんの こと と いっしょに\nちゃんと しらべて みる！');
    await s.fadeOut(12);
    s.hide('hakobe_wd');
    s.hide('kuraya_wd');
    await s.fadeIn(12);
    s.set(HF.norikura);
    if (!s.flag(HF.keiCameo)) await keiCameo(s);
    return;
  }
  if (n === 2) {
    await approach(s, 'hakobe_wd', 5, ['down', 'right', 'left']);
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ ふたつめ、\nおめでとうー！');
    await talk(s, 'hakobe', 'きらきら', 'はい これ！ そくずいんから\nあたらしい しらべどうぐ！');
    await s.give('ukigu');
    await talk(s, 'hakobe', 'にかっ', 'これが あれば みずの うえを\nわたれるんだって！');
    await talk(s, 'hakobe', 'にかっ', '{sp:lead}が およいで ひいたり、\nうきぐに のって こいだり するの。');
    await talk(s, 'koma', null, 'ハテナシの おがわの うえの ほうにも\nいけるよ！ いずみが あるんだ！');
    await talk(s, 'hakobe', 'てれわらい', '…… アブミさん、 わたしにまで\nごちそう くれたの。 おなか いっぱい！');
    await s.fadeOut(12);
    s.hide('hakobe_wd');
    await s.fadeIn(12);
    s.set(HF.ukigu);
    return;
  }
  await approach(s, 'hakobe_wd', 5, ['down', 'right', 'left']);
  if (s.flag(F.act1Report)) {
    // ほうこくかいの あと（しるべの すずは もう もっている。chuuban/act1end.ts）
    await talk(s, 'hakobe', 'にかっ', '{player}ー！ また あかし、\nおめでとう！');
    await talk(s, 'hakobe', 'きらきら', 'しるべの すずで ヨツツジにも\nすぐ もどれるね！');
    await s.fadeOut(12);
    s.hide('hakobe_wd');
    await s.fadeIn(12);
    s.set(HF.act1Called);
    return;
  }
  await talk(s, 'hakobe', 'にかっ', '{player}ー！\nみっつめ、 おめでとう！');
  await talk(s, 'hakobe', 'しんぱい', '…… あのね、 いんちょうが\nよんでるの。 モトイに すぐ もどれって。');
  await talk(s, 'hakobe', 'ふつう', 'みなみの 3くいきの ちずが\nそろったら、 ほうこくかい なんだって。');
  await talk(s, 'hakobe', 'にかっ', 'わたしも せんせいと いくから、\nむこうで あおうね！');
  await s.fadeOut(12);
  s.hide('hakobe_wd');
  await s.fadeIn(12);
  s.set(HF.act1Called);
}

/** ケイの でばん（証 1 の とき。どの 町でも 1 回） */
async function keiCameo(s: ScriptCtx): Promise<void> {
  await approach(s, 'kei_wd', 6, ['down', 'left', 'right']);
  await talk(s, 'kei', 'すまし', '…… {player}か。');
  await talk(s, 'kei', 'すまし', 'ひとつめ か。\nぼくも さっき ひとつめを とった。');
  await talk(s, 'kei', 'むっ', 'これで ならんだ だけだ。\nいい きに なるなよ。');
  await talk(s, 'kei', 'きりっ', '…… ひとつ きく。');
  await talk(s, 'kei', 'きりっ', 'ヨハクだんの しろい まる。\nおまえ、 ちかくで みたか？');
  await talk(s, 'kei', 'かなしい', '…… あの もよう、 どこかで\nみた きが するんだ。');
  await talk(s, 'kei', 'むっ', '…… いや、\nなんでも ない。');
  await talk(s, 'kei', 'すまし', 'わすれろ。\nぼくは つぎの くいきへ いく。');
  await s.fadeOut(12);
  s.hide('kei_wd');
  await s.fadeIn(12);
  s.set(HF.keiCameo);
}

// ------------------------------------------------------------ 村の 人
const tabiScript: Script = async (s) => {
  if (s.has('norikura')) { await talk(s, 'tabi', null, 'のりくら、 どう？ むれと\nならんで はしると きもち いいよ！'); return; }
  if (s.flag(HF.abumiBack)) { await talk(s, 'tabi', null, 'アブミさんが もどって よかった……！\nあの ひと、 ほんと がんじょう だよね。'); return; }
  await talk(s, 'tabi', null, 'かぜの もんは ひるの かぜみち、\nいしの わは よるの かぜみち！');
};

/** はぐれた 子が もどった ようす（むらびと） */
const youngNewsScript: Script = async (s) => {
  const back = Number(s.flag(HF.youngN)) + Number(s.flag(HF.youngSw));
  if (s.flag(HF.abumiBack)) { await s.say('アブミさんも こどもらも\nみんな かえって きた！ よかった……。', VILLAGER); return; }
  if (back >= 2) { await s.say('2ひきめも もどった！\nあとは 1ぴきと アブミさん だけ……。', VILLAGER); return; }
  if (back === 1) { await s.say('こどもが ひとりで かえって きた！\nみならいさんの おかげ だね！', VILLAGER); return; }
  await s.say('アブミさんが もどらない！\nもう 2にちだよ！', VILLAGER);
};

const wellScript: Script = async (s) => {
  if (s.time() === 'night') await s.say('いどの そこに ほしが\nうつって ひかっている。');
  else await s.say('ふかい いど。 のぞきこむと\nつめたい かぜが あがって くる。');
  await s.landmark(LM.hoshinoido);
};

const campfireScript: Script = async (s) => {
  if (s.time() !== 'night' || !s.flag(HF.abumiBack)) { await s.say('たきびが ぱちぱち はぜている。'); return; }
  await s.say('たきびを かこんで むらびとが\nうたっている。');
  await s.say('『ひゃくねん まえ、\nそらから いしが ふった』');
  await s.say('『かわが さかさに\nながれた』');
  await s.say('…… ふしぎな うただ。');
};

function objects(): MapObj[] {
  const o: MapObj[] = [...wagonRing()];
  o.push(
    sign(4, 18, 'ワダチむら\nかぜと ともに たびする わぐるまの むら'),
    sign(25, 3, 'きたの さくの むこうは\nまきばの しれん。', { style: 'none' }),
    prop('well', WELL.x, WELL.y, { script: wellScript }),
    prop('shirube_stone', 25, 18, { text: 'ワダチの しるべいし。\nかぜに のって たびする ひとの めじるし。' }),
    prop('campfire', 18, 24, { script: campfireScript }),
    prop('firewood', 16, 24), prop('bench', 18, 26, { solid: false }), prop('bench', 20, 23, { solid: false }),
    prop('haystack', 37, 9), prop('haystack', 39, 11), prop('haystack', 36, 12), prop('scarecrow', 38, 13),
    prop('crate', 33, 14), prop('barrel', 34, 14), prop('crate', 10, 23), prop('barrel', 11, 23),
    prop('lantern', 19, 18), prop('lantern', 25, 22),
    // 建物（テント）
    { kind: 'building', x: 14, y: 9, sprite: 'tent', to: 'wadachi_abumi', ...TENT_ENTRY },
    sign(15, 11, 'アブミの おおテント。\nあかい ぬのが かぜに はためく。', { style: 'none', landmark: LM.ootento }),
    { kind: 'building', x: 26, y: 9, sprite: 'tent', to: 'wadachi_heal', ...TENT_ENTRY },
    { kind: 'building', x: 30, y: 16, sprite: 'tent', to: 'wadachi_shop', ...TENT_ENTRY },
    { kind: 'building', x: 9, y: 15, sprite: 'cabin', to: 'wadachi_kuraya', ...TENT_ENTRY },
    { kind: 'building', x: 27, y: 25, sprite: 'tent', to: 'wadachi_tent1', ...TENT_ENTRY },
    sign(30, 18, 'きゃらばんの みせ', { style: 'none' }),
    sign(27, 11, 'いこいの テント', { style: 'none' }),
    // 北の さく（しれんの 入口）
    { kind: 'npc', id: 'gate_deshi', x: 23, y: 4, sprite: 'ace_m', facing: 'left', move: 'still', script: async (s) => {
      if (!s.flag(HF.abumiBack)) await s.say('しるべもりの アブミさんが\nいないと しれんは できないんだ。', 'しるべの でし');
      else if (!s.flag(HF.survey)) await s.say('あらまし図が まだ みたいだね。\nしるべいしは 3つ だよ。', 'しるべの でし');
      else await s.say('どうぞ！\nコマが なかで まってるよ。', 'しるべの でし');
    } },
    { kind: 'trigger', x: WD_GATE.x, y: WD_GATE.y, w: 1, h: 1, script: gateScript },
    // 西の 入口（はじめて・さいかい）
    { kind: 'trigger', x: 2, y: 19, w: 1, h: 3, hideIf: HF.wadachiReunion, script: arriveScript },
    // いどの まわりの 人
    { kind: 'npc', id: 'koma', x: 21, y: 21, sprite: CAST.koma.char, facing: 'left', move: 'still', hideIf: HF.wadachiReunion,
      script: async (s) => talk(s, 'koma', null, 'ぼく、 ほしの いどで まってる。\nかあちゃんと みんなを まってる。') },
    { kind: 'npc', id: 'kuraya_v', x: 20, y: 21, sprite: 'oldman', facing: 'right', move: 'still', hideIf: HF.asked },
    { kind: 'npc', id: 'abumi_v', x: 22, y: 22, sprite: CAST.abumi.char, facing: 'up', move: 'still', showIf: HF.abumiBack, hideIf: HF.wadachiReunion },
    { kind: 'npc', id: 'koma_v', x: 24, y: 23, sprite: CAST.koma.char, facing: 'down', move: 'look', showIf: HF.wadachiReunion,
      script: async (s) => talk(s, 'koma', null, 'かあちゃんの しれん、\nむれおい なんだよ！') },
    { kind: 'npc', id: 'tabi', x: 24, y: 20, sprite: CAST.tabi.char, facing: 'left', move: 'look', script: tabiScript },
    person(19, 20, 'woman', { id: 'villager1', facing: 'right', script: youngNewsScript }),
    person(23, 17, 'man', { id: 'villager2', facing: 'down', script: youngNewsScript }),
    // きゃらばんの おとこ（ひるの トチ）・にもつの おばさん・こども・ほしよみ
    person(31, 20, 'worker', { id: 'tochi_day', when: { time: ['morning', 'day', 'evening'] }, script: async (s) => {
      if (s.quest(Q.q21) === 'active') { await s.say('ひるの かぜは きたむき だぜ。\nよるまで まつか、 あるいて いきな。', 'トチ'); return; }
      if (s.flag(HF.abumiBack)) await s.say('あしたの あさ いちばんに\nモトイへ でるぞ！ にもつ つみだ！', 'トチ');
      else await s.say('きゃらばんが だせないと\nモトイへ にもつが とどかない。', 'トチ');
    } }),
    person(6, 24, 'worker', { id: 'tochi', facing: 'right', when: { time: ['night'] }, text: 'よるの かぜは みなみへ ふく。\nあしたも はやいぞ。' }),
    person(12, 26, 'woman', { move: 'look', script: async (s) => {
      if (s.flag(HF.abumiBack)) await s.say('こどもらも かえったし、\nこんやは ごちそう よ！', 'おばさん');
      else await s.say('むれの こは みんな\nアブミさんに なついてるのよ。', 'おばさん');
    } }),
    person(28, 22, 'boy', { move: 'wander', script: async (s) => {
      await s.say('ワダチは うごく むら なんだ。\nきせつで ばしょを かえるんだよ。', 'こども');
      await s.say('でも ほしの いどの ところには\nかならず もどって くるの。', 'こども');
    } }),
    person(26, 21, 'oldwoman', { when: { time: ['night'] }, facing: 'up', script: async (s) => {
      await s.say('そらを ごらん。 ほしが\nやけに ちかい よる じゃ。', 'ほしよみの おばあさん');
      await s.say('きたの そらの はしに むかし\nもう ひとつ そらが あった という。', 'ほしよみの おばあさん');
      await s.say('…… わらべうたの はなしさ。\nとしよりの たわごと じゃよ。', 'ほしよみの おばあさん');
    } }),
    // たびの えかき（依頼 Q23。テント 1 の そと）
    person(31, 28, 'scientist', { id: 'painter', facing: 'left', move: 'look',
      text: 'ハテナシの むれを かきに きたの。\nかぜが つよくて えのぐが とんじゃう。' }),
    // 道具の 届けの 人（ふだんは いない）
    { kind: 'npc', id: 'hakobe_wd', x: 22, y: 8, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_wd_never' },
    { kind: 'npc', id: 'kuraya_wd', x: 21, y: 8, sprite: 'oldman', facing: 'up', move: 'still', showIf: 'mh_wd_never' },
    { kind: 'npc', id: 'kei_wd', x: 22, y: 9, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_wd_never' },
    // かくし 道具 2
    item(M, 1, 35, 30, 'drop_m', { hidden: true }),
    item(M, 2, 8, 30, 'capsule', { hidden: true, count: 2 }),
  );
  return o;
}

export const WADACHI: MapDef = {
  id: 'wadachi', name: 'ワダチむら', theme: 'village', bgm: 'mh_wadachi', area: 'prairie',
  // よるは たき火（村の まんなかの うたの 輪）
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'campfire', time: ['night', 'evening'] }, { id: 'wind_plains', volume: 0.5 }],
  rows: terrain(),
  objects: objects(),
  warps: [
    { x: WD_WEST.x, y: WD_WEST.y, to: 'hatenashi', tx: 94, ty: 28, entry: 'from_wadachi' },
    { x: 22, y: 1, to: 'trial_wadachi', tx: 14, ty: 24, entry: 'from_wadachi' },
  ],
  entries: {
    from_hatenashi: { x: 1, y: 20, facing: 'right' },
    from_trial: { x: 22, y: 2, facing: 'down' },
  },
  fly: { x: 25, y: 19 },
  townMap: { x: 0.86, y: 0.36 },
};

// ------------------------------------------------------------ テントの 中
/** テントの 中（10×8。出口の マットは (4, 6)。外は 入口の 1 つ 下） */
function tentRoom(id: string, name: string, door: { x: number; y: number }, objs: MapObj[], bgm = 'mh_wadachi'): MapDef {
  return {
    id, name, theme: 'indoor', bgm, indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|fffmffff|',
      '||||||||||',
    ],
    objects: [prop('rug', 3, 3, { solid: false }), ...objs],
    warps: [{ x: 4, y: 6, to: 'wadachi', tx: door.x, ty: door.y + 1, facing: 'down' }],
  };
}

/** 建物の 扉（BUILDINGS の door）の マス */
const DOOR = {
  abumi: { x: 16, y: 11 },
  heal: { x: 28, y: 11 },
  shop: { x: 32, y: 18 },
  kuraya: { x: 11, y: 18 },
  tent1: { x: 29, y: 27 },
};

const healScript: Script = async (s) => {
  await s.say('いこいの テントへ ようこそ。\nモンスターを やすませますか？', 'うけつけ');
  if (!(await s.yesno('モンスターを やすませますか？'))) { await s.say('また いつでも どうぞ。', 'うけつけ'); return; }
  await s.heal();
  await s.say('はい、 げんきいっぱい！\nかぜに きを つけてね。', 'うけつけ');
  await reliefScript(s);
};

const bedScript: Script = async (s) => {
  await s.say('ふかふかの わらの ベッド。');
  if (await s.yesno('やすみますか？')) await restScript(s);
};

const shopScript: Script = async (s) => {
  if (!s.flag(HF.abumiBack)) {
    await s.say('きゃらばんが でられなくて\nしいれも できないの。 ごめんね。', 'てんいん');
    await s.shop(['capsule', 'drop_s']);
    return;
  }
  await s.say('いらっしゃい！\nきゃらばんの しなもの だよ！', 'てんいん');
  const list = ['capsule', 'drop_s', 'cure_psn', 'cure_par', 'cure_slp', 'repel_s'];
  if (s.badges() >= 1) list.push('good_capsule', 'drop_m', 'dusk_capsule');
  await s.shop(list);
};

/** くらやの じいさん（依頼 Q22 と ふだんの 話。Q08 の とどけ先でも ある） */
const kurayaScript: Script = async (s) => {
  const q22 = s.quest(Q.q22);
  if (s.badges() >= 1 && q22 === 'available') {
    await lines(s, KURAYA, [
      'のりくらの ぐあいは どうじゃ？\nもっと よく したく ないかの。',
      'むれの こが おとす ふわふわの けを\n5つ あつめて きて くれんか。',
      'くらの ぬのを はりかえて\nやろう。 いろも えらべるぞ。',
    ]);
    if (await s.yesno('いらい「ふわふわの け」を\nひきうけますか？')) await s.questStart(Q.q22);
    else await s.say('そうか。 きが むいたら\nまた おいで。', KURAYA);
    return;
  }
  if (q22 === 'active') { await s.say('むれが とおった あとの\nくさむらに おちとる はずじゃ。', KURAYA); return; }
  if (q22 === 'done') {
    await s.say('おお、 いい けじゃ！\nどれ、 すこし まっとれ……。', KURAYA);
    await s.fadeOut(20);
    await s.wait(30);
    await s.fadeIn(20);
    await s.say('できたぞ！\nすきな いろを えらびなされ。', KURAYA);
    const colors = ['そらいろ', 'くさいろ', 'ゆうやけいろ', 'すすきいろ'];
    const i = Math.max(0, await s.choose('どの いろに する？', colors));
    s.setVar('mh_norikura_color', i);
    await s.questClaim(Q.q22);
    await s.say(`のりくらの ぬのが\n${colors[i]}に なった！`);
    return;
  }
  if (!s.flag(HF.abumiBack)) { await s.say('…… アブミは まだか。\nたのんだぞ、 みならいどの。', KURAYA); return; }
  if (s.badges() === 0) {
    await s.say('ありがとう よ。 アブミの しれん、\nがんばって きなされ。', KURAYA);
    await s.say('わしは いま たいせつな くらを\nこしらえて おる。 ふぉっふぉっ。', KURAYA);
    return;
  }
  await s.say('のりくらの ぐあいは どうじゃ？\nむれと はしるのは きもち いいぞ。', KURAYA);
};

export const WADACHI_ROOMS: MapDef[] = [
  tentRoom('wadachi_heal', 'いこいの テント', DOOR.heal, [
    { kind: 'npc', id: 'wd_nurse', x: 4, y: 2, sprite: 'nurse', facing: 'down', move: 'still', script: healScript },
    prop('bed', 7, 2, { script: bedScript }),
    prop('pc_terminal', 1, 2, { script: pcScript }),
    prop('plant', 8, 5),
  ], 'heal'),
  tentRoom('wadachi_shop', 'きゃらばんの みせ', DOOR.shop, [
    { kind: 'npc', id: 'wd_clerk', x: 2, y: 2, sprite: 'clerk', facing: 'down', move: 'still', script: shopScript },
    prop('shelf_goods', 5, 2), prop('shelf_goods', 6, 2), prop('crate', 8, 2), prop('barrel', 8, 4),
  ], 'shop'),
  tentRoom('wadachi_kuraya', 'くらや', DOOR.kuraya, [
    { kind: 'npc', id: 'kuraya', x: 4, y: 2, sprite: 'oldman', facing: 'down', move: 'still', script: kurayaScript },
    prop('shelf_goods', 1, 2, { text: 'いろいろな おおきさの くらが\nならんでいる。 ちいさい そりも ある。' }),
    prop('shelf_goods', 2, 2, { text: 'いろいろな おおきさの くらが\nならんでいる。 ちいさい そりも ある。' }),
    prop('table', 6, 3),
    prop('crate', 8, 5),
  ]),
  tentRoom('wadachi_abumi', 'アブミの おおテント', DOOR.abumi, [
    prop('desk', 6, 2, { script: async (s) => {
      if (!s.flag(HF.abumiBack)) await s.say('アブミの おおテント。\nだれも いない。');
      await s.say('かきかけの しょるいが やまもり。\n…… あまり すすんで いない ようだ。');
    } }),
    prop('bed', 1, 2),
    sign(4, 2, 'クレヨンで かいた え。\n『かあちゃんと むれ』', { style: 'none' }),
    prop('cushion', 4, 4, { solid: false }),
  ]),
  tentRoom('wadachi_tent1', 'ワダチの テント', DOOR.tent1, [
    person(2, 4, 'oldman', { facing: 'right', move: 'still', script: async (s) => {
      await s.say('ワダチの ものは みんな\nうまれた ときから のりてじゃ。', 'おじいさん');
      await s.say('こどもらは あるく より さきに\nむれの せなかを おぼえる。', 'おじいさん');
    } }),
    person(6, 3, 'woman', { facing: 'left', text: 'むれの けは あったかいのよ。\nおちてる けを あつめて ふくに するの。' }),
    prop('kotatsu', 4, 3),
  ]),
];
