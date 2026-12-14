/**
 * モトイの 依頼の のこり（docs/v2/STORY.md §7）。
 *  - Q09 まいごの てがみ（ゆうびんや。5 段）: タカユカ → ヨツツジ → ノロシ → トオミじま → クリア後 ソラツギの ツクモ
 *    （とどけ先に 話すと すすむ。行ける ように なる 順に ならべた ので、とちゅうで とまっても つぎの 土地に 着けば すすむ）
 *  - Q10 あめの ひの うたごえ（うんがの こ）: 雨・あらしの 日だけ すいろの あしの かげで うたう ヌマピョン
 *  - Q11 よるの ひかりの さき（とうだいもり。物語の 依頼）: よるだけ とうだいの ひかりが さす 海の こいわ（うきぐ）
 *  - Q13 ケイの わすれもの（ケイの おかあさん。物語の 依頼）: ① おおはしの ケイに べんとう ② ヨツツジの やどで ケイの てがみ
 *    ③ おかあさんへ ④ クリア後 ツヅリの へやを あける
 *  - Q14 よいちの まぼろしの しな（よいちの おやじ。物語の 依頼）: ゆうがた・よるの よいちで 1 ばん 1 つ、ちがう ばんに 3 つ 買う
 *  - Q58 ふうじ しょこの そのあと（院長クガ。クリア後・くうろの ゆるしぶみの あと）: きろくの うつしを ヨツツジの ぶんしょ・
 *    ノロシの ぜんせんじょへ、さいごに モトイの ろうがくしゃに はなす
 */
import { nightOf } from '../../../game/clock';
import type { QuestDef } from '../../../game/quests';
import type { Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { GAME_CLEAR } from '../postgame2/flags';
import type { MapPatch } from '../postgame2/patch';
import { MH_FLAGS as F } from '../story';
import { askTake, lines, npc, Q14_DAY_VAR, QF, QI } from './common';

// ------------------------------------------------------------ Q09 まいごの てがみ
const POSTMAN = 'ゆうびんや';
export const POSTMAN_NPC = { map: 'motoi', id: 'mh_postman', x: 11, y: 14 };
/** とどけ先（たどる 順） */
export const Q09_STOPS = [
  { map: 'takayuka', npc: 'qi_ty_elder', x: 16, y: 18, sprite: 'oldman', name: 'むらの ろうじん' },
  { map: 'yotsutsuji', npc: 'qi_yo_trader', x: 42, y: 23, sprite: 'oldwoman', name: 'ふるい あきんど' },
  { map: 'noroshi', npc: 'qi_no_sailor', x: 40, y: 22, sprite: 'sailor', name: 'としよりの ふなのり' },
  { map: 'toomi', npc: 'qi_to_painter', x: 40, y: 53, sprite: 'woman', name: 'もと ぬりて' },
] as const;

const Q09: QuestDef = {
  id: QI.q09, title: 'まいごの てがみ', kind: 'chain',
  giver: { map: POSTMAN_NPC.map, npc: POSTMAN_NPC.id, name: POSTMAN },
  summary: 'あてなの きえた ふるい てがみ。 けしいんを たよりに、 だしぬしと あてさきを たどる。',
  unlock: { flag: F.initiated },
  gives: [['maigo_tegami', 1]],
  steps: [
    {
      text: 'タカユカむらの ろうじんに てがみを みせる', where: 'takayuka',
      talk: { map: Q09_STOPS[0].map, npc: Q09_STOPS[0].npc, name: Q09_STOPS[0].name,
        lines: ['ふむ、 この けしいんは ヨツツジの\nいちばの もの じゃな。', 'あそこの ふるい あきんどに\nきいて みなされ。'] },
      onDone: async (s) => { await s.give('drop_m', 2); },
    },
    {
      text: 'ヨツツジの ふるい あきんどに てがみを みせる', where: 'yotsutsuji',
      talk: { map: Q09_STOPS[1].map, npc: Q09_STOPS[1].npc, name: Q09_STOPS[1].name,
        lines: ['あら なつかしい。 これは ノロシの\nふねに のせた てがみの いん。', 'ノロシの みなとの ふなのりなら\nおぼえて いるかもね。'] },
      onDone: async (s) => { await s.give('good_capsule', 3); },
    },
    {
      text: 'ノロシの みなとの ふなのりに てがみを みせる', where: 'noroshi',
      talk: { map: Q09_STOPS[2].map, npc: Q09_STOPS[2].npc, name: Q09_STOPS[2].name,
        lines: ['こいつは…… きりの しまへ\nはこんだ てがみだ。', 'うけとった のは しろい ふくの\nむすめ。 トオミの しまの もんだ。'] },
      onDone: async (s) => { await s.give('high_capsule', 2); },
    },
    {
      text: 'トオミじまで てがみの ことを きく', where: 'toomi',
      talk: { map: Q09_STOPS[3].map, npc: Q09_STOPS[3].npc, name: Q09_STOPS[3].name,
        lines: ['この あてなの じ…… ウスズミさまの\nじ だわ。 まちがい ない。', 'そらの むこうへ とどけたかった\nって いってた。 とどかなかったのね。', 'なかの てがみは べつの ひとの じ。\nそらの むこうの はかせ あて よ。'] },
      onDone: async (s) => { await s.give('revive', 2); },
    },
    {
      text: 'そらの むこうの はかせに てがみを とどける', where: 'sg_amatsushima_lab',
      talk: { map: 'sg_amatsushima_lab', npc: 'tsukumo', name: 'ツクモはかせ', take: ['maigo_tegami', 1],
        lines: ['ミハテから？ …… この じは\nナガメくんの じ じゃないか！', '『はじめまして。 そらの むこうの\nはかせへ』…… さいしょの てがみ だ。', 'なんじゅうねんも かけて\nとどいたんだね。 ありがとう。'] },
      onDone: async (s) => {
        await s.say('これは わたしの きねんの メダル。\nふたつの そらを つなぐ しるし だよ。', 'ツクモはかせ');
        await s.questClaim(QI.q09);
      },
    },
  ],
  reward: { items: [['soratsugi_medal', 1]], money: 5000 },
  lines: {
    offer: ['まいった まいった。 この てがみ、\nあてなが きえて よめないんだ。', 'けしいんは のこってる。 みならいさん、\nたびの ついでに たどって くれる？'],
    accept: 'たすかる！ さいしょの けしいんは\nタカユカむらの もの みたいだ。',
    decline: 'そうか……。 てがみは まいごの\nまま だなあ。',
    remind: 'けしいんを たどって いけば\nきっと とどく はずさ。',
    thanks: [],
  },
};

const postmanScript: Script = async (s) => {
  if (s.quest(QI.q09) === 'claimed') { await s.say('あの てがみ、 そらの むこうまで\nとどいたって！ ゆうびんやの ほまれ だ。', POSTMAN); return; }
  await s.say('てがみは ミハテの どこへでも。\nきりの しまだけは むずかしいけどね。', POSTMAN);
};

// ------------------------------------------------------------ Q10 あめの ひの うたごえ
const CANAL_KID = 'うんがの こ';
export const Q10_REEDS = { x: 33, y: 33 };

const singerScript: Script = async (s) => {
  if (s.flag(QF.q10Found)) { await s.say('あしの かげから\nあまおとと うたごえが きこえる。'); return; }
  await s.say('あめの なか、 あしの かげから\nうたごえが きこえる……。');
  await s.cry('numapyon');
  s.set(QF.q10Found);
  await s.say('うたって いたのは ヌマピョン！\nこちらに きづいて とびだして きた！');
  await s.wild('numapyon', 14);
};

const Q10: QuestDef = {
  id: QI.q10, title: 'あめの ひの うたごえ', kind: 'time',
  giver: { map: 'motoi', npc: 'canal_kid', name: CANAL_KID },
  summary: 'あめの ひに モトイの すいろで うたって いる いきものを みつける。',
  unlock: { flag: F.initiated },
  steps: [{ text: 'あめの ひに すいろの あしの かげを しらべる', done: { flag: QF.q10Found }, where: 'motoi' }],
  reward: { items: [['amaoto_rock', 1]] },
  lines: {
    offer: ['あめの ひに すいろで だれかが\nうたってるの。 ほんとだよ！', 'だれが うたってるのか\nみつけて くれない？'],
    accept: 'やったあ！ みなみの かわぞいの\nあしの あたりだと おもう！',
    decline: 'そっかあ……。',
    remind: 'あめの ひだよ。 はれの ひは\nぜんぜん きこえないの。',
    thanks: ['ヌマピョン だったの？\nかえるさんの うただったんだ！', 'これ、 あめの ひに ひろった いし。\nあめが ながく ふるんだって！'],
  },
};

// ------------------------------------------------------------ Q11 よるの ひかりの さき
const KEEPER = 'とうだいもり';
export const Q11_ROCK = { x: 52, y: 44 };

const lightRockScript: Script = async (s) => {
  if (s.flag(QF.q11Found)) { await s.say('とうだいの ひかりが さす こいわ。\nなみが しずかに うちよせる。'); return; }
  await s.say('とうだいの ひかりが こいわを\nてらして いる……。');
  await s.say('いわの すきまに しおに やけた\nかみきれが はさまって いる。');
  await s.say('ふるい ちずの きれはし だ！\nきたの うみに しまの てんが ならぶ。');
  await s.say('すみに ちいさく 「ひかりの さす\nさきに しま あり」と かいて ある。');
  s.set(QF.q11Found);
};

const Q11: QuestDef = {
  id: QI.q11, title: 'よるの ひかりの さき', kind: 'time', story: true,
  giver: { map: 'motoi', npc: 'lighthouse_keeper', name: KEEPER },
  summary: 'よるに とうだいの ひかりが さす うみの こいわへ、 うきぐで わたって しらべる。',
  unlock: { flag: 'mh_tool_ukigu' },
  steps: [{ text: 'よるに とうだいの ひかりが さす みなみひがしの こいわを しらべる', done: { flag: QF.q11Found }, where: 'motoi' }],
  reward: { items: [['high_capsule', 3]] },
  // 物語の 依頼なので ことばは keeperWrap が いう（remind は ひる・あさ・ゆうがたの ようすを きいた とき）
  lines: { remind: 'ひかりが さすのは よる だけ じゃ。\nうきぐで わたって おくれ。' },
};

const keeperWrap = (orig: Script): Script => async (s) => {
  const st = s.quest(QI.q11);
  if (st === 'done') {
    await s.say('きれはしが あったって？\nひかりの さきに しま あり、か。', KEEPER);
    await s.say('むかしの とうだいもりの しわざ かのう。\nほれ、 おれい じゃ。', KEEPER);
    await s.questClaim(QI.q11);
    return;
  }
  if (st === 'available') {
    await s.say('うきぐを もっとるのか。\nなら ひとつ たのまれて くれんか。', KEEPER);
    await s.say('よるに とうだいを ともすと、 ひかりが\nかならず おなじ こいわを さすんじゃ。', KEEPER);
    if (await askTake(s, 'よるの ひかりの さき')) {
      await s.questStart(QI.q11);
      await s.say('よるに みなとの みなみひがし、\nひかりの さきを みて おくれ。', KEEPER);
      return;
    }
  } else if (st === 'active') {
    await s.say(s.time() === 'night' ? 'ほれ、 いま ひかりが さして おる。\nみなみひがしの うみの こいわ じゃ。' : Q11.lines!.remind!, KEEPER);
    return;
  }
  await orig(s);
};

// ------------------------------------------------------------ Q13 ケイの わすれもの
const KEI_MAMA = 'ケイの おかあさん';
/** おおはしで しゅぎょう する ケイ（① の とどけ先。motoi の 入った ときに 出す） */
export const KEI_BRIDGE = { id: 'qi_kei_bridge', x: 36, y: 20 };

const Q13: QuestDef = {
  id: QI.q13, title: 'ケイの わすれもの', kind: 'chain', story: true,
  giver: { map: 'motoi_suminawa', npc: 'kei_mama', name: KEI_MAMA },
  summary: 'ケイの おかあさんに たのまれて、 ケイに べんとうを とどけ、 ケイからの てがみを はこぶ。',
  unlock: { badges: 1 },
  gives: [['kei_bento', 1]],
  steps: [
    {
      text: 'モトイの おおはしで しゅぎょう する ケイに べんとうを とどける', where: 'motoi',
      talk: { map: 'motoi', npc: KEI_BRIDGE.id, name: 'ケイ', take: ['kei_bento', 1],
        lines: ['…… かあさんの べんとう？\nわざわざ とどけに きたのか。', '…… べつに たのんで ない。\nでも、 もらって おく。'] },
    },
    {
      text: 'ヨツツジの やどで ケイからの あずかりものを うけとる', where: 'yotsutsuji',
      talk: { map: 'yotsutsuji_inn', npc: 'innkeeper', name: 'やどの おかみ',
        lines: ['あら、 {player}さん？ スミナワの\nぼっちゃんから あずかりものよ。', '「モトイに かえるなら たのむ」\nですって。 ぶっきらぼう ねえ。'] },
      onDone: async (s) => { await s.give('kei_tegami', 1); },
    },
    {
      text: 'ケイの てがみを モトイの おかあさんに わたす', where: 'motoi_suminawa',
      talk: { map: 'motoi_suminawa', npc: 'kei_mama', name: KEI_MAMA, take: ['kei_tegami', 1],
        lines: ['ケイから？ …… 「べんとう うまかった。\nねえさんは きっと みつける」……。', 'あの こ、 ひとりで せおわないで\nいいのに。 ありがとう、 {player}さん。'] },
    },
    { text: 'ツヅリが かえって きたら スミナワ ちずてんへ', done: { flag: QF.q13Room }, where: 'motoi_suminawa' },
  ],
  reward: { items: [['suminawa_rashin', 1]] },
};

const keiMamaWrap = (orig: Script): Script => async (s) => {
  const st = s.quest(QI.q13);
  if (st === 'available') {
    await s.say('あら、 ちょうど よかった。\nケイが べんとうを わすれて いったの。', KEI_MAMA);
    await s.say('おおはしの ほうで しゅぎょう して\nいる はず。 とどけて くれない？', KEI_MAMA);
    if (await askTake(s, 'ケイの わすれもの')) {
      await s.questStart(QI.q13);
      await s.say('ありがとう。 あの こ、 わたしが\nいくと にげちゃう のよ。', KEI_MAMA);
    } else await s.say('そう よね。 いそがしい わよね。', KEI_MAMA);
    return;
  }
  if (st === 'active') {
    const step = s.questStep(QI.q13);
    if (step === 3 && s.flag(GAME_CLEAR)) { await tsuzuriRoom(s); return; }
    if (step === 3) { await s.say('ツヅリの へやの かぎ……\nあの こが かえる ひまで あけないわ。', KEI_MAMA); return; }
    if (step === 0) { await s.say('ケイは おおはしの ほうよ。\nあかしを とった あとは よく いるの。', KEI_MAMA); return; }
    if (step === 1) { await s.say('ケイ、 ヨツツジまで いったのね。\nげんきに してるかしら。', KEI_MAMA); return; }
  }
  await orig(s);
};

/** ④ クリア後: ツヅリの へやを あける */
async function tsuzuriRoom(s: ScriptCtx): Promise<void> {
  await s.say('ツヅリが かえって きたの。\nだから…… これを つかって。', KEI_MAMA);
  await s.say('3ねん しめた ままの へやの かぎ。\nあなたに あけて ほしいの。', KEI_MAMA);
  await s.say('{player}は『ツヅリの へや』の\nかぎを あけた。');
  s.sfx('door');
  await s.fadeOut(10);
  await s.wait(20);
  await s.fadeIn(10);
  await s.say('へやの つくえに ふるい らしんが\nおいて あった。');
  await s.say('スミナワけの らしん。 ケイと ツヅリが\nこどもの ころ とりあった ものよ。', KEI_MAMA);
  await s.say('あの こたちの ともだちの あなたが\nもって いて。 きっと よろこぶわ。', KEI_MAMA);
  s.set(QF.q13Room);
  await s.questClaim(QI.q13);
}

/** モトイに 入った とき: ① の あいだ おおはしに ケイ（証 2 の ケイ 2 の まえは 出さない） */
const motoiEnter: Script = async (s) => {
  if (s.quest(QI.q13) !== 'active' || s.questStep(QI.q13) !== 0) return;
  if (s.badges() >= 2 && !s.flag(F.kei2Done)) return;
  s.show(KEI_BRIDGE.id, KEI_BRIDGE.x, KEI_BRIDGE.y);
  s.face(KEI_BRIDGE.id, 'down');
};

const keiBridgeScript: Script = async (s) => {
  await talk(s, 'kei', 'すまし', '…… なんだ。 ここは おれの\nしゅぎょうばだ。 じゃまするな。');
};

// ------------------------------------------------------------ Q14 よいちの まぼろしの しな
const YOICHI = 'よいちの おやじ';
/** ばんごとに ひとつ（買った 順） */
export const Q14_GOODS = [
  { flag: QF.q14a, item: 'pp_spring', count: 1, price: 1000, name: 'うみの そこの いずみの みず' },
  { flag: QF.q14b, item: 'revive', count: 2, price: 1200, name: 'よぞらを とぶ とりの はね' },
  { flag: QF.q14c, item: 'grow_candy', count: 1, price: 1500, name: 'つきの しずくの あめ' },
] as const;

const Q14: QuestDef = {
  id: QI.q14, title: 'よいちの まぼろしの しな', kind: 'time', story: true,
  giver: { map: 'motoi_market', npc: 'yoichi', name: YOICHI },
  summary: 'よいちで ひとばんに ひとつだけ でる まぼろしの しなを、 ちがう ばんに 3つ かう。',
  unlock: { flag: F.initiated },
  steps: Q14_GOODS.map((g, i) => ({ text: `よいちで ${i + 1}つめの まぼろしの しなを かう（ひとばん ひとつ）`, done: { flag: g.flag }, where: 'motoi_market' })),
  reward: { items: [['luck_coin', 1]] },
};

async function buyTonight(s: ScriptCtx): Promise<void> {
  const g = Q14_GOODS.find((x) => !s.flag(x.flag));
  if (!g) return;
  // ひとばん ひとつ: 日付では なく「ばん」で かぞえる（よなかの 0 時を こえても おなじ ばん。game/clock.ts の nightOf）
  if (s.getVar(Q14_DAY_VAR) === nightOf(s.clock()) + 1) { await s.say('こんやの まぼろしの しなは\nもう うりきれ だよ。 また あした！', YOICHI); return; }
  await s.say(`こんやの まぼろしの しなは\n「${g.name}」！`, YOICHI);
  if (!(await s.yesno(`${g.price}リンで かいますか？`))) { await s.say('そうかい。 こんやかぎり だよ！', YOICHI); return; }
  if (s.moneyNow() < g.price) { await s.say('おっと、 おかねが たりないね。', YOICHI); return; }
  s.money(-g.price);
  s.sfx('confirm');
  // 0 を「まだ」と わけるため ばんの 番号に 1 を 足して おぼえる
  s.setVar(Q14_DAY_VAR, nightOf(s.clock()) + 1);
  await s.give(g.item, g.count);
  s.set(g.flag);
}

const yoichiWrap = (orig: Script): Script => async (s) => {
  const st = s.quest(QI.q14);
  if (st === 'done') {
    await s.say('3ばん そろえたね！ あんたは\nよいちの じょうれんさんだ！', YOICHI);
    await s.say('これは とっておきの こばん。\nもって いると いい ことが あるよ。', YOICHI);
    await s.questClaim(QI.q14);
    return;
  }
  if (st === 'available') {
    await s.say('よいちには ひとばんに ひとつだけ\nまぼろしの しなが でるんだ。', YOICHI);
    await s.say('ちがう ばんに 3つ そろえたら\nとっておきを あげるよ。', YOICHI);
    if (await askTake(s, 'よいちの まぼろしの しな')) {
      await s.questStart(QI.q14);
      await buyTonight(s);
      return;
    }
  } else if (st === 'active') {
    await buyTonight(s);
    if (s.quest(QI.q14) === 'done') return;
  }
  await orig(s);
};

// ------------------------------------------------------------ Q58 ふうじ しょこの そのあと
const KUGA = 'クガ';
const Q58: QuestDef = {
  id: QI.q58, title: 'ふうじ しょこの そのあと', kind: 'chain', story: true,
  giver: { map: 'motoi_institute_2f', npc: 'kuga', name: KUGA },
  summary: 'ふうじ しょこの きろくの うつしを ヨツツジと ノロシへ とどけ、 まちの ひとの こえを きく。',
  unlock: { all: [{ flag: GAME_CLEAR }, { flag: 'mh_kuuro_pass' }] },
  gives: [['fuuji_utsushi', 2]],
  steps: [
    {
      text: 'ヨツツジの ぶんしょちょうに きろくの うつしを わたす', where: 'yotsutsuji_branch',
      talk: { map: 'yotsutsuji_branch', npc: 'branch_chief', name: 'ぶんしょちょう', take: ['fuuji_utsushi', 1],
        lines: ['…… これが ふうじ しょこの\nきろく ですか。', 'つらい なかみ です。 でも\nいちばの みんなにも よんで もらいます。'] },
    },
    {
      text: 'ノロシの ぜんせんじょに きろくの うつしを わたす', where: 'noroshi_outpost',
      talk: { map: 'noroshi_outpost', npc: 'outpost_chief', name: 'ぜんせんじょちょう', take: ['fuuji_utsushi', 1],
        lines: ['いんが じぶんで あやまちを\nひらく とはな。', 'のろしの ひと たちにも つたえよう。\nきりを うらむな、 と ね。'] },
    },
    {
      text: 'モトイの げんてんせきの ろうがくしゃに はなす', where: 'motoi',
      talk: { map: 'motoi', npc: 'rougakusha', name: 'ろうがくしゃ',
        lines: ['ハジメが…… そうか。\nえらい ひとでは なかったのか。', 'いや、 まちがいを のこした ひとを\nゆるす のも また ちずかきの しごと。', 'クガどのに つたえて くれ。\nこの いしは このまま たてて おく と。'] },
    },
  ],
  reward: { items: [['kuga_sao', 1], ['grow_candy', 2]] },
  lines: { remind: 'うつしは とどいたか。\nきみの あしで つたえて くれ。' },
};

/** Q58 の とちゅうで クガに 話した とき（段ごと。さいごは 依頼の remind） */
export const Q58_REMIND = [
  'うつしは まず ヨツツジの ぶんしょへ。\nぶんしょちょうに わたして くれ。',
  'つぎは ノロシの ぜんせんじょ だ。\nきりの まちにも しらせて ほしい。',
  'さいごに げんてんせきの ろうがくしゃ\nにも はなして くれ。 たのんだ。',
] as const;

const kugaWrap = (orig: Script): Script => async (s) => {
  if (!s.flag('mh_kuuro_pass')) { await orig(s); return; }
  const st = s.quest(QI.q58);
  if (st === 'done') {
    await talk(s, 'kuga', 'みとめる', '…… そうか。 いしは このまま。\nまちの ものが そう きめたか。');
    await talk(s, 'kuga', 'ほほえむ', 'これは わたしの はかりざお。\nもう きみの ほうが うまく つかえる。');
    await s.questClaim(QI.q58);
    return;
  }
  if (st === 'available') {
    await talk(s, 'kuga', 'きびしい', '{player}。 ひとつ たのみが ある。\nふうじ しょこの きろくの ことだ。');
    await talk(s, 'kuga', 'くやむ', 'うつしを ヨツツジと ノロシへ。\nかくさず みなに しらせたい。');
    if (await askTake(s, Q58.title)) {
      await s.questStart(QI.q58);
      await talk(s, 'kuga', 'きびしい', 'さいごに げんてんせきの ろうがくしゃ\nにも はなして くれ。 たのんだ。');
      return;
    }
    await talk(s, 'kuga', 'きびしい', 'いつでも いい。 きが むいたら こい。');
  } else if (st === 'active') {
    await talk(s, 'kuga', 'きびしい', Q58_REMIND[s.questStep(QI.q58)] ?? Q58.lines!.remind!);
    return;
  }
  await orig(s);
};

// ------------------------------------------------------------ まとめ
export const MOTOI_IRAI_QUESTS: QuestDef[] = [Q09, Q10, Q11, Q13, Q14, Q58];

export const MOTOI_IRAI_PATCHES: MapPatch[] = [
  {
    map: 'motoi',
    objects: [
      npc(POSTMAN_NPC.id, POSTMAN_NPC.x, POSTMAN_NPC.y, 'man', { move: 'look', script: postmanScript }),
      { kind: 'decor', x: Q10_REEDS.x, y: Q10_REEDS.y, sprite: 'reeds', when: { weather: ['rain', 'storm'] }, script: singerScript },
      { kind: 'decor', x: Q11_ROCK.x, y: Q11_ROCK.y, sprite: 'boulder', solid: true, when: { time: ['night'] }, light: { r: 44, color: '#fff2b0' }, script: lightRockScript },
      npc(KEI_BRIDGE.id, KEI_BRIDGE.x, KEI_BRIDGE.y, CAST.kei.char, { showIf: 'mh_qi_never', script: keiBridgeScript }),
    ],
    wrap: { lighthouse_keeper: keeperWrap },
    onEnter: motoiEnter,
  },
  { map: 'motoi_suminawa', wrap: { kei_mama: keiMamaWrap } },
  { map: 'motoi_market', wrap: { yoichi: yoichiWrap } },
  { map: 'motoi_institute_2f', wrap: { kuga: kugaWrap } },
  ...Q09_STOPS.map((p): MapPatch => ({
    map: p.map,
    objects: [npc(p.npc, p.x, p.y, p.sprite, { move: 'look', script: async (s) => { await lines(s, p.name, ['きょうも いい かぜ だねえ。']); } })],
  })),
];
