/**
 * モトイの 室内（docs/v2/STORY.md §11.13〜§11.17）。
 * そくずいん 1かい（うけつけ・いきもの はん）と 2かい（いんちょうしつ・にゅういんしき）、みならい りょう、
 * いこいのいえ・よろずや・スミナワ ちずてん・みなとの じむしょ・いちば・てあわせじょ・いえ 1。
 */
import { INST_1F_ARCHIVE_OBJECTS, INST_1F_ARCHIVE_WARP } from './climax/archive';
import { MIHATE_DEX } from '../../data/dexMihate';
import { ITEMS } from '../../data/items';
import { SPECIES } from '../../data/species';
import { restUntil } from '../../game/clock';
import { LEGENDS } from '../../game/daycare';
import {
  nextResearchReward, pendingResearchRewards, RESEARCH_REWARD_VAR, RESEARCH_REWARDS, totalResearchLevel,
} from '../../game/research';
import { SHINY_CHARM } from '../../game/chain';
import { HEAL_ENTRY, healHouse, pcScript, reliefScript, restScript, SHOP_ENTRY, shopHouse, smallHouse } from '../maps/common';
import type { MapDef, MapObj, Script, ScriptCtx, TrainerDef, TrainerMon } from '../types';
import { CAST, talk } from './cast';
import { act1Report, hishoAct1 } from './chuuban/act1end';
import { kugaPostgameHint, kuuroPassScript } from './postgame/events';
import { MH_FLAGS as F, MH_VARS } from './story';

export { HEAL_ENTRY, SHOP_ENTRY };

// ------------------------------------------------------------ そくずいん 1かい（§11.13・§11.15）
/** 依頼板の がめん（script/quests.ts は world を よむので、ここでは あとから よみこむ） */
async function openBoard(s: ScriptCtx): Promise<void> {
  const { boardScript } = await import('../../script/quests');
  const game = await s.ext(({ game: g }) => g);
  await boardScript(game, 'motoi')(s);
}

const fusen: Script = async (s) => {
  if (!s.flag(F.initiated)) {
    await talk(s, 'fusen', null, 'そくずいんへ ようこそ！\nうけつけの フセンです。');
    await talk(s, 'fusen', null, 'あっ、 {player}さん！\nニイハリの みならいさん ですね。');
    await talk(s, 'fusen', null, 'にゅういんしきは 2かいの\nいんちょうしつ です。 どうぞ！');
    return;
  }
  if (!s.flag(F.questTutorial)) {
    await talk(s, 'fusen', null, 'わあ、 わんしょう\nにあって ますよ！');
    await talk(s, 'fusen', null, 'こちらが いらいばん。 まちの\nこまりごとが はって あります。');
    await talk(s, 'fusen', null, 'いらいを うけると そくずちょうの\n「いらいの きろく」に のります。');
    await talk(s, 'fusen', null, 'おわったら いらいぬしに はなして\nくださいね。 おれいが もらえます！');
    await talk(s, 'fusen', null, 'さっそく ひとつ どうですか？\nみなとの じむしょへ とどけもの です。');
    s.set(F.questTutorial);
    if (await s.yesno('うけますか？')) {
      await talk(s, 'fusen', null, 'たすかります！ この はかりざおを\nみなとの じむしょへ おねがいします。');
      await s.questStart('mh_q04');
    } else {
      await talk(s, 'fusen', null, 'いつでも どうぞ。\nいらいばんは にげませんから！');
    }
    await talk(s, 'fusen', null, 'それと、 まよったら そくずちょうの\n「つぎの めあて」を みてください。');
    await talk(s, 'fusen', null, 'いま なにを すると いいか\nメモが かいて あります。');
    return;
  }
  await talk(s, 'fusen', null, 'いらいばんを みますか？');
  if (await s.yesno('いらいばんを みる？')) await openBoard(s);
};

const nagame1f: Script = async (s) => {
  if (s.flag(F.incHatenashi)) {
    await talk(s, 'nagame', 'にっこり', 'ハコベから きいたよ。 きりの\nなかでしか みない こが いたって。');
    await talk(s, 'nagame', 'かんがえる', '…… きりは ちずの てき。\nそう おそわって きたけど……。');
    await talk(s, 'nagame', 'まじめ', 'いきもの には、 そうとも\nかぎらない のかもね。');
    await researchDesk(s, true);
    return;
  }
  await talk(s, 'nagame', 'にっこり', 'ずかん、 どんどん うめてね。\nよるも ゆうがたも、 ちがう こが でるよ！');
  await researchDesk(s);
};

/** ミハテ図鑑の 種族（データの ある もの） */
const dexSpecies = (): string[] => MIHATE_DEX.filter((id) => SPECIES[id]);

/**
 * いきもの はんの しらべの ごほうび（docs/v2/FEATURES.md §9）。
 * 図鑑の 種族の しらべの 段階（0〜5）を たした 数で、RESEARCH_REWARDS の 段を じゅんに わたす。
 */
async function researchDesk(s: ScriptCtx, quiet = false): Promise<void> {
  const total = await s.ext(({ game }) => totalResearchLevel(game.save, dexSpecies()));
  const claimed = s.getVar(RESEARCH_REWARD_VAR);
  const pending = pendingResearchRewards(total, claimed);
  if (!pending.length) {
    if (quiet) return;
    const left = nextResearchReward(total, claimed);
    if (claimed === 0 && total === 0) {
      await talk(s, 'nagame', 'わくわく', 'おなじ こに なんども あったり\nつかまえたり すると しらべが すすむの。');
      await talk(s, 'nagame', 'にっこり', 'ずかんの「しらべ」で ★が ふえるよ。\nたくさん たまったら おれいを するね！');
    } else if (left !== null) {
      await talk(s, 'nagame', 'にっこり', `いまの しらべは ぜんぶで ★${total}こ。\nあと ★${left}こで つぎの おれいだよ。`);
    } else {
      await talk(s, 'nagame', 'てれわらい', `しらべ ★${total}こ！\nもう わたしより くわしいかも。`);
    }
    return;
  }
  await talk(s, 'nagame', 'わくわく', `わあ、 しらべが ★${total}こ！\nいきもの はんからの おれいだよ。`);
  for (const i of pending) {
    for (const [item, n] of RESEARCH_REWARDS[i]!.items) if (ITEMS[item]) await s.give(item, n);
    s.setVar(RESEARCH_REWARD_VAR, i + 1);
  }
  const left = nextResearchReward(total, s.getVar(RESEARCH_REWARD_VAR));
  if (left !== null) await talk(s, 'nagame', 'にっこり', `あと ★${left}こ あつまったら\nまた きてね！`);
}

const exhibit: Script = async (s) => {
  await s.say('『そらの おおあれ』の きろく。');
  await s.say('『100ねんまえ、 きりの まものが\nそらを さき、 ちほうを あらした』');
  await s.say('『そくずたいちょう スミナワ ハジメ、\nこれを しずめ、 ちずを まもる』');
  await s.say('かべに 「きりは ちずの てき」と\nおおきく かいて ある。');
};

const bigMap: Script = async (s) => {
  await s.say('ミハテちほうの おおきな ちず。\nきたの ほうは ほとんど まっしろだ。');
  await s.say('みなみの はしに ちいさく\nニイハリむらも かいてある。');
};

const INST_1F: MapDef = {
  id: 'motoi_institute_1f', name: 'そくずいん', theme: 'indoor', bgm: 'mh_institute', indoor: true,
  rows: [
    '||||||||||||||||||||||',
    '||||||||||||||||||||||',
    '|tttttttttttttttttttt^',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttKKKKKKttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '^tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttmtttttttttt|',
    '||||||||||||||||||||||',
  ],
  objects: [
    // おおきな ちず・てんじ・いらいばん
    { kind: 'decor', x: 9, y: 2, sprite: 'sign_board', solid: true, script: bigMap },
    { kind: 'decor', x: 10, y: 2, sprite: 'sign_board', solid: true, script: bigMap },
    { kind: 'decor', x: 6, y: 2, sprite: 'statue', solid: true, script: exhibit },
    { kind: 'sign', x: 14, y: 1, style: 'none', questBoard: 'motoi', showIf: F.initiated, text: 'モトイの いらいばん\nまちの こまりごとが はって ある。' },
    { kind: 'sign', x: 14, y: 1, style: 'none', hideIf: F.initiated, text: 'いらいばん。 わんしょうが ないと\nうけられない みたいだ。' },
    { kind: 'npc', id: 'fusen', x: 10, y: 5, sprite: CAST.fusen.char, facing: 'down', move: 'still', script: fusen },
    { kind: 'decor', x: 8, y: 5, sprite: 'desk', solid: true },
    { kind: 'decor', x: 12, y: 5, sprite: 'pc', solid: true },
    // いきもの はん（ひだり）
    { kind: 'npc', id: 'nagame', x: 3, y: 8, sprite: CAST.nagame.char, facing: 'right', move: 'still', showIf: F.initiated, script: nagame1f },
    { kind: 'decor', x: 1, y: 7, sprite: 'heal_machine', solid: true, text: 'すいそうに しおだまりの\nいきものが はいっている。' },
    { kind: 'decor', x: 1, y: 8, sprite: 'heal_machine', solid: true, text: 'すいそうの なかで こけが\nゆらゆら ゆれている。' },
    { kind: 'decor', x: 2, y: 10, sprite: 'desk', solid: true, text: 'いきものの スケッチが\nやまのように つんである。' },
    { kind: 'decor', x: 3, y: 10, sprite: 'desk', solid: true },
    { kind: 'decor', x: 1, y: 2, sprite: 'bookshelf', solid: true, text: '『ミハテ いきもの ずかん（したがき）』\nページの はんぶんが まっしろだ。' },
    { kind: 'decor', x: 2, y: 2, sprite: 'bookshelf', solid: true },
    { kind: 'decor', x: 1, y: 11, sprite: 'plant', solid: true },
    // せいず・どうぐ（みぎ）
    { kind: 'npc', x: 17, y: 4, sprite: 'worker', facing: 'down', move: 'still', script: async (s) => {
      await s.say('ちずは せんの あつまり。\nうその せんは いっぽんも だめ。', 'せいずがかり');
    } },
    { kind: 'decor', x: 16, y: 3, sprite: 'desk', solid: true, text: 'ひきかけの ちず。\nせんが ものさしで ひいてある。' },
    { kind: 'decor', x: 18, y: 3, sprite: 'desk', solid: true },
    { kind: 'npc', x: 18, y: 9, sprite: 'hiker', facing: 'left', move: 'still', script: async (s) => {
      const n = 'どうぐがかり';
      await s.say('しらべどうぐは あかしの かずで\nつかう ゆるしが でるんだ。', n);
      await s.say('どこの あかしでも かず さえ\nそろえば おなじ。 べんりだろ？', n);
    } },
    { kind: 'decor', x: 20, y: 8, sprite: 'pickaxe_rack', solid: true, text: 'しらべどうぐの たな。\nナタや くらが ならんでいる。' },
    { kind: 'decor', x: 20, y: 10, sprite: 'crate', solid: true },
    { kind: 'npc', x: 14, y: 10, sprite: 'ace_f', facing: 'left', move: 'look', script: async (s) => {
      if (!s.flag(F.initiated)) await s.say('ケイくん、 さっき ものすごい\nかおで 2かいへ いったよ。', 'みならい');
      else await s.say('いらいばんは まいにち\nすこしずつ かわるんだって。', 'みならい');
    } },
    { kind: 'decor', x: 6, y: 11, sprite: 'sofa', solid: true },
    { kind: 'decor', x: 13, y: 11, sprite: 'plant', solid: true },
    { kind: 'decor', x: 19, y: 2, sprite: 'clock', solid: true },
    { kind: 'decor', x: 9, y: 9, sprite: 'rug' },
    // にしの かいだん → ふうじ しょこ（C7。ばんにんは mh_archive_called で どく。climax/archive.ts）
    ...INST_1F_ARCHIVE_OBJECTS,
  ],
  warps: [
    { x: 21, y: 2, to: 'motoi_institute_2f', tx: 20, ty: 2, facing: 'left' },
    { x: 10, y: 12, to: 'motoi', tx: 17, ty: 16, facing: 'down' },
    INST_1F_ARCHIVE_WARP,
  ],
};

// ------------------------------------------------------------ そくずいん 2かい（§11.14 にゅういんしき）
const initiation: Script = async (s) => {
  if (s.flag(F.initiated)) return;
  await s.move('player', 'ddddllllllllll');
  s.face('player', 'up');
  await talk(s, 'kuga', 'きびしい', '…… きたか。');
  await talk(s, 'kuga', 'きびしい', 'わたしが そくずいんちょう クガだ。\nながい みちのり、 ごくろう。');
  await talk(s, 'kuga', 'きびしい', 'スミナワ ケイ。\nニイハリの {player}。');
  await talk(s, 'kuga', 'きびしい', 'これより ふたりを\nそくずいんの みならいと する。');
  await s.give('wansho');
  await talk(s, 'kuga', 'きびしい', 'その わんしょうが あれば\nミハテの どこでも はかる ことが できる。');
  await talk(s, 'kuga', 'きびしい', 'よく ききなさい。');
  await talk(s, 'kuga', 'きびしい', 'ミハテの ちずは いまも\nはんぶんが しろい。');
  await talk(s, 'kuga', 'きびしい', 'きみたちの しごとは その しろい ところを\nあるき、 はかり、 かきこむ ことだ。');
  await talk(s, 'kuga', 'きびしい', 'ちほうには 8つの くいきが あり、\nそれぞれに 「しるべもり」が いる。');
  await talk(s, 'kuga', 'きびしい', 'しるべもりは くいきの しるべいしを\nまもり、 その とちを よく しる もの。');
  await talk(s, 'kuga', 'きびしい', 'しるべもりに くいきの ちずを\nみとめて もらえれば 「あかし」が でる。');
  await talk(s, 'kuga', 'きびしい', 'あかしが 8つ そろったら、\nてんそくの とうで さいごの しけんだ。');
  await talk(s, 'kuga', 'ほほえむ', 'しけんに うかれば、 きみたちは\nいちにんまえの そくずしと なる。');
  s.face('kei', 'up');
  await talk(s, 'kei', 'むっ', '…… いんちょう。 ひとつ いいですか。');
  await talk(s, 'kei', 'きりっ', 'てんそくの とうへの みちは いま\nきりの なかだと きいて います。');
  await talk(s, 'kuga', 'くやむ', '…… そうだ。');
  await talk(s, 'kuga', 'くやむ', '10ねん まえ、 とうへ わたる しま、\nトオミじまが きりに きえた。');
  await talk(s, 'kuga', 'くやむ', 'いらい さいごの しけんは\nひらかれて いない。');
  await talk(s, 'kuga', 'きびしい', 'だが きみたちが 8つ あつめる ころには\nなにかが かわって いるかも しれん。');
  await talk(s, 'nagame', 'まじめ', 'いんちょう、 けさ ニイハリでも\nしるべぐいが ぬかれて いました。');
  await talk(s, 'nagame', 'まじめ', 'そばの いわには\nなかが からっぽの しろい まる。');
  await talk(s, 'kuga', 'おこる', '…… ヨハクだん か。');
  s.face('kei', 'left');
  await talk(s, 'kei', 'がくぜん', 'ヨハクだん……？');
  await talk(s, 'kuga', 'きびしい', '「ちずに よはくを」と いって、\nしるべいしを ぬいて まわる れんちゅうだ。');
  await talk(s, 'kuga', 'きびしい', 'ばしょを きりに しずめ、\nちずから けして しまう。');
  await talk(s, 'kuga', 'きびしい', 'みならいが あいてに する ものでは ない。\nみかけたら すぐ ほうこく せよ。');
  // バン！ と とびらの おと。 ハコベが はしって くる
  s.sfx('door');
  await s.shake(8);
  s.show('hakobe', 20, 2);
  await s.move('hakobe', 'ddddlllllllll', { speed: 2 });
  s.face('hakobe', 'up');
  s.face('player', 'right');
  await talk(s, 'hakobe', 'しんぱい', 'す、 すみませーん！\nおくれましたー！');
  await talk(s, 'nagame', 'てれわらい', 'ハコベ……\nどろだらけ じゃない。');
  await talk(s, 'hakobe', 'てれ', 'とちゅうで ぬまの いきものを\nみつけて、 つい……！');
  s.face('player', 'up');
  await talk(s, 'kuga', 'ほほえむ', '…… ふむ。 いきもの はんの\nじょしゅ だな。 げんきで よろしい。');
  await talk(s, 'kuga', 'きびしい', 'さて。 はじめの くいきは 3つ。\nモトイの にし・ひがし・みなみ だ。');
  await talk(s, 'kuga', 'きびしい', 'にしは アシナミしつげん。\nしおで みちが かわる ぬまの くに。');
  await talk(s, 'kuga', 'きびしい', 'ひがしは ハテナシの はら。\nかぜの みちが はしる くさの うみ。');
  await talk(s, 'kuga', 'きびしい', 'みなみは ベニガラだに。\nあかい がけと だんさの たに。');
  await talk(s, 'kuga', 'きびしい', 'どこから いっても よい。\nじぶんの あしで きめなさい。');
  await talk(s, 'kuga', 'ほほえむ', 'それから これを。\nみならいの はじめの しらべどうぐだ。');
  await s.give('yabukiri');
  await talk(s, 'kuga', 'きびしい', 'とげの ある しげみを\nはらえる どうぐだ。');
  await talk(s, 'kuga', 'きびしい', 'しらべどうぐは あかしが ふえる たびに\nつかう ことを ゆるす。');
  await talk(s, 'kuga', 'きびしい', '…… いじょうだ。 いきなさい。');
  await talk(s, 'kuga', 'みとめる', 'ちずは あるいた ものに こたえる。');
  s.set(F.initiated);
  s.face('kei', 'left');
  s.face('player', 'right');
  await talk(s, 'kei', 'きりっ', '…… ぼくは みなみの ベニガラから いく。\nいちばん けわしい ところからだ。');
  await talk(s, 'kei', 'すまし', '{player}。 さきに 8つ そろえるのは\nぼくだ。 おぼえて おけ。');
  await s.move('kei', 'rrrrrrrruuu', { speed: 2 });
  s.hide('kei');
  s.face('player', 'left');
  await talk(s, 'nagame', 'しんぱい', '…… ケイくん、\nなんだか あせってるね。');
  await talk(s, 'nagame', 'かんがえる', 'スミナワけは ゆうめいな いえ だから。\nいろいろ あるのかも しれない。');
  s.face('player', 'right');
  await talk(s, 'hakobe', 'にかっ', 'わたしは せんせいと しつげんの\nいきものを しらべに いくの。');
  const i = await s.choose('{player}は どこから いく？', ['にし アシナミしつげん', 'ひがし ハテナシの はら', 'みなみ ベニガラだに', 'まだ きめてない'], false);
  if (i === 0) await talk(s, 'hakobe', 'にかっ', 'しつげん！ じゃあ むこうで\nあえるかもね！');
  else if (i === 1) await talk(s, 'hakobe', 'きらきら', 'ハテナシの はら！ むれで くらす\nいきものが いるって ほんと かなあ。');
  else if (i === 2) await talk(s, 'hakobe', 'しんぱい', 'ケイくんと おなじ！？\nけんか しないでね……。');
  else await talk(s, 'hakobe', 'にかっ', 'だよね！ フセンさんの いらいばんを\nみてから きめても いいかも！');
  s.face('player', 'left');
  await talk(s, 'nagame', 'にっこり', 'そうそう {player}。 そくずいんの\nとなりに みならい りょうが あるの。');
  await talk(s, 'nagame', 'にっこり', '{player}の へやも あるよ。\nベッドも パソコンも ある。');
  await talk(s, 'nagame', 'わくわく', 'わたしは 1かいの いきもの はんに\nいるからね。 ずかん、 みせに きて！');
  await s.fadeOut(12);
  s.hide('nagame');
  s.hide('hakobe');
  await s.fadeIn(12);
};

/** ひかりの おまもりを わたした しるし */
const SHINY_CHARM_FLAG = 'mh_shiny_charm';

const kugaAfter: Script = async (s) => {
  // クリア後: くうろの ゆるしぶみ（docs/v2/STORY.md §5.7 Z1）
  if (await kuuroPassScript(s)) return;
  // ミハテ図鑑（伝説を のぞく）を ぜんぶ つかまえたら ひかりの おまもり（docs/v2/FEATURES.md §8）
  if (!s.flag(SHINY_CHARM_FLAG)) {
    const done = await s.ext(({ game }) => {
      const caught = new Set(game.save.caught);
      return dexSpecies().filter((id) => !LEGENDS.has(id)).every((id) => caught.has(id));
    });
    if (done) {
      await talk(s, 'kuga', 'きびしい', '…… ずかんを みせてみろ。');
      await talk(s, 'kuga', 'きびしい', '…… ミハテの いきものを\nひとつ のこらず かきとめたか。');
      await talk(s, 'kuga', 'みとめる', 'これを もっていけ。\nめずらしい いろの こに であいやすく なる。');
      await s.give(SHINY_CHARM);
      s.set(SHINY_CHARM_FLAG);
      return;
    }
  }
  if (await kugaPostgameHint(s)) return;
  await talk(s, 'kuga', 'きびしい', '…… まだ いたのか。\nちずは へやの なかでは かけんぞ。');
};

const INST_2F: MapDef = {
  id: 'motoi_institute_2f', name: 'いんちょうしつ', theme: 'indoor', bgm: 'mh_institute', indoor: true,
  rows: [
    '||||||||||||||||||||||',
    '||||||||||||||||||||||',
    '|tttttttttttttttttttt^',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '|tttttttttttttttttttt|',
    '||||||||||||||||||||||',
  ],
  objects: [
    { kind: 'npc', id: 'kuga', x: 10, y: 3, sprite: CAST.kuga.char, facing: 'down', move: 'still', script: kugaAfter },
    { kind: 'decor', x: 9, y: 4, sprite: 'desk', solid: true, text: 'いんちょうの つくえ。 ふるい\nコンパスが おもしに なっている。' },
    { kind: 'decor', x: 10, y: 4, sprite: 'desk', solid: true, text: 'いんちょうの つくえ。 ふるい\nコンパスが おもしに なっている。' },
    { kind: 'decor', x: 11, y: 4, sprite: 'desk', solid: true, text: 'いんちょうの つくえ。 ふるい\nコンパスが おもしに なっている。' },
    { kind: 'npc', id: 'nagame', x: 8, y: 5, sprite: CAST.nagame.char, facing: 'up', move: 'still', hideIf: F.initiated },
    { kind: 'npc', id: 'kei', x: 12, y: 5, sprite: CAST.kei.char, facing: 'up', move: 'still', hideIf: F.initiated },
    { kind: 'npc', id: 'hakobe', x: 20, y: 2, sprite: CAST.hakobe.char, facing: 'down', move: 'still', showIf: 'mh_never' },
    { kind: 'npc', id: 'hisho', x: 16, y: 4, sprite: 'woman', facing: 'down', move: 'still', script: async (s) => {
      if (await hishoAct1(s)) return;
      await s.say('いんちょうは きびしい けど\nみならいの ことを いつも きに かけて いるのよ。', 'ひしょ');
    } },
    { kind: 'decor', x: 15, y: 3, sprite: 'desk', solid: true },
    { kind: 'decor', x: 17, y: 3, sprite: 'machine', solid: true, text: 'ちきゅうぎ…… では なく、\nミハテの ちほうぎ。 きたは まっしろ。' },
    { kind: 'decor', x: 1, y: 2, sprite: 'bookshelf', solid: true, text: '『そくずいん にっし』が\nなんじゅっさつも ならんでいる。' },
    { kind: 'decor', x: 2, y: 2, sprite: 'bookshelf', solid: true },
    { kind: 'decor', x: 3, y: 2, sprite: 'bookshelf', solid: true },
    { kind: 'decor', x: 6, y: 2, sprite: 'window', text: 'まどから ヒトスジがわが みえる。\nきたへ ずっと のびている。' },
    { kind: 'decor', x: 14, y: 2, sprite: 'window' },
    { kind: 'decor', x: 1, y: 10, sprite: 'plant', solid: true },
    { kind: 'decor', x: 20, y: 10, sprite: 'plant', solid: true },
    { kind: 'decor', x: 10, y: 8, sprite: 'rug' },
    { kind: 'decor', x: 4, y: 8, sprite: 'sofa', solid: true },
    { kind: 'decor', x: 5, y: 8, sprite: 'table', solid: true },
    { kind: 'sign', x: 10, y: 1, style: 'none', text: 'がくに いれた ちず。\n『ミハテ そくず だい1ばん スミナワ ハジメ』' },
  ],
  warps: [{ x: 21, y: 2, to: 'motoi_institute_1f', tx: 20, ty: 2, facing: 'left' }],
  // 入院式（§11.14）と、証 3 の ほうこくかい（chuuban/act1end.ts）
  onEnter: async (s) => { await initiation(s); await act1Report(s); },
};

// ------------------------------------------------------------ みならい りょう（§11.16）
const bedScript: Script = async (s) => {
  const c = s.clock();
  if (c.real) {
    if (!(await s.yesno('ふかふかの ベッド。\nやすみますか？'))) return;
    await s.fadeOut(24);
    await s.heal();
    await s.wait(30);
    await s.fadeIn(24);
    await s.say('{player}は ぐっすり ねむった……。');
    return;
  }
  const i = await s.choose('ふかふかの ベッド。\nやすみますか？', ['あさまで', 'よるまで', 'やめる'], true, 2);
  if (i !== 0 && i !== 1) return;
  await s.fadeOut(24);
  await s.heal();
  const to = restUntil(c, i === 0 ? 'morning' : 'night');
  s.setClock(to.day, to.minute);
  await s.wait(40);
  await s.fadeIn(24);
  await s.say('{player}は ぐっすり ねむった……。');
};

const DORM: MapDef = {
  id: 'motoi_dorm', name: 'みならい りょう', theme: 'indoor', bgm: 'mh_home', indoor: true,
  rows: [
    '||||||||||||',
    '||||||||||||',
    '|ffffffffff|',
    '|ffffffffff|',
    '|ffffffffff|',
    '|ffffffffff|',
    '|ffffffffff|',
    '|ffffffffff|',
    '|fffffmffff|',
    '||||||||||||',
  ],
  objects: [
    { kind: 'npc', x: 3, y: 5, sprite: 'oldwoman', facing: 'right', move: 'look', script: async (s) => {
      const n = 'りょうの おばさん';
      await s.say('ここは みならい りょう。\n{player}さんの へやは おくよ。', n);
      await s.say('つかれたら いつでも ねて いきなさい。\nごはんは でないけど ね！', n);
    } },
    { kind: 'decor', x: 9, y: 2, sprite: 'bed', solid: true, script: bedScript },
    { kind: 'decor', x: 9, y: 3, sprite: 'bed', solid: true, script: bedScript },
    { kind: 'decor', x: 6, y: 2, sprite: 'desk', solid: true, hideIf: 'mh_game_clear', text: 'しろい かみが ひろげてある。\nここに じぶんの ちずを かいていこう。' },
    // クリアの あと（エンディングの さいごの 場面。tensoku/events.ts）: よはくの ある ちず
    { kind: 'decor', x: 6, y: 2, sprite: 'desk', solid: true, showIf: 'mh_game_clear',
      text: 'よはくの ある ちずが ひろげてある。\nよはくは まだ みぬ もの の ため。' },
    { kind: 'decor', x: 7, y: 2, sprite: 'pc', solid: true, script: pcScript },
    { kind: 'decor', x: 4, y: 2, sprite: 'window', text: 'まどから ヒトスジがわが みえる。\nきたへ ずっと つづいている。' },
    { kind: 'decor', x: 1, y: 2, sprite: 'bookshelf', solid: true, text: 'みならいの せんぱいたちが\nのこして いった ほんが ならぶ。' },
    { kind: 'decor', x: 2, y: 2, sprite: 'bookshelf', solid: true },
    { kind: 'decor', x: 10, y: 7, sprite: 'plant', solid: true },
    { kind: 'decor', x: 1, y: 7, sprite: 'plant', solid: true },
    { kind: 'decor', x: 8, y: 5, sprite: 'rug' },
  ],
  warps: [{ x: 6, y: 8, to: 'motoi', tx: 25, ty: 16, facing: 'down' }],
};

// ------------------------------------------------------------ スミナワ ちずてん（§11.12）
const SUMINAWA: MapDef = {
  id: 'motoi_suminawa', name: 'スミナワ ちずてん', theme: 'indoor', bgm: 'mh_motoi', indoor: true,
  rows: [
    '||||||||||||||',
    '||||||||||||||',
    '|ffffffffffff|',
    '|KKKKffffffff|',
    '|ffffffffffff|',
    '|ffffffffffff|',
    '|ffffffffffff|',
    '|ffffffffffff|',
    '|fffffmffffff|',
    '||||||||||||||',
  ],
  objects: [
    { kind: 'npc', id: 'kei_mama', x: 2, y: 2, sprite: 'woman', facing: 'down', move: 'still', script: async (s) => {
      const n = 'ケイの おかあさん';
      await s.say('いらっしゃい。 ケイの ともだち？\nあの こ、 しっかり やってるかしら。', n);
      await s.say('…… ケイには あねが いるの。\n3ねんまえに いえを でた きり。', n);
      await s.say('あの こ、 それから ずっと\nひとりで せおいこんで いるのよ。', n);
    } },
    { kind: 'sign', x: 11, y: 1, style: 'none', text: '『ツヅリの へや』と かいた ふだ。\nかぎが かかっている。' },
    { kind: 'decor', x: 12, y: 2, sprite: 'vase', solid: true },
    { kind: 'decor', x: 6, y: 2, sprite: 'sign_board', solid: true, script: async (s) => {
      await s.say('スミナワけの ちず。\nせんが まっすぐで うつくしい。');
      await s.say('ちずの すみに\n『ハジメ』の いんが ある。');
    } },
    { kind: 'decor', x: 7, y: 2, sprite: 'bookshelf', solid: true, text: 'まきものに なった ちずが\nぎっしり つまっている。' },
    { kind: 'decor', x: 8, y: 2, sprite: 'bookshelf', solid: true },
    { kind: 'decor', x: 9, y: 5, sprite: 'desk', solid: true, text: 'うつしかけの ちず。\nすみの いろが まだ ぬれている。' },
    { kind: 'decor', x: 10, y: 5, sprite: 'desk', solid: true },
    { kind: 'decor', x: 1, y: 7, sprite: 'plant', solid: true },
    { kind: 'decor', x: 12, y: 7, sprite: 'clock', solid: true },
  ],
  warps: [{ x: 5, y: 8, to: 'motoi', tx: 26, ty: 28, facing: 'down' }],
};

// ------------------------------------------------------------ いちば（ひるは さかなや、よるは よいち）
const MARKET: MapDef = {
  id: 'motoi_market', name: 'みなとの いちば', theme: 'indoor', bgm: 'mh_motoi', indoor: true,
  rows: [
    '||||||||||||||||',
    '||||||||||||||||',
    '|tttttttttttttt|',
    '|tKKKKttttKKKKt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttmtttttt|',
    '||||||||||||||||',
  ],
  objects: [
    { kind: 'npc', x: 3, y: 2, sprite: 'fisher', facing: 'down', move: 'still', script: async (s) => {
      await s.say('ヒトスジがわの みずと うみの みずが\nまじる ところは さかなが うまいよ！', 'さかなや');
    } },
    { kind: 'decor', x: 2, y: 2, sprite: 'barrel', solid: true },
    { kind: 'decor', x: 5, y: 2, sprite: 'crate', solid: true, text: 'あさどれの さかなが\nならんでいる。' },
    { kind: 'npc', x: 12, y: 2, sprite: 'man', facing: 'down', move: 'still', when: { time: ['evening', 'night'] }, script: async (s) => {
      await s.say('よるだけの しなが あるよ！\nみて いって！', 'よいちの おやじ');
      await s.shop(['dusk_capsule', 'repel_s', 'pp_drop', 'cure_slp']);
    } },
    { kind: 'npc', x: 12, y: 2, sprite: 'woman', facing: 'down', move: 'still', when: { time: ['morning', 'day'] }, script: async (s) => {
      await s.say('みなとの いちば。 あさどれの\nさかなが ならんでいる。');
      await s.say('よるに なると よいちが たつのよ。\nめずらしい しなも でるわ。', 'おみせの ひと');
    } },
    { kind: 'decor', x: 14, y: 2, sprite: 'shelf_goods', solid: true },
    { kind: 'decor', x: 9, y: 2, sprite: 'shelf_goods', solid: true },
    { kind: 'npc', x: 6, y: 6, sprite: 'oldwoman', move: 'wander', script: async (s) => {
      await s.say('きょうは なにを にようかねえ。\nうみと かわの さかなを はんぶんずつ。', 'かいものきゃく');
    } },
    { kind: 'decor', x: 1, y: 7, sprite: 'barrel', solid: true },
    { kind: 'decor', x: 14, y: 7, sprite: 'crate', solid: true },
  ],
  warps: [{ x: 7, y: 8, to: 'motoi', tx: 44, ty: 8, facing: 'down' }],
};

// ------------------------------------------------------------ てあわせじょ（まいしゅう ちがう 5にん）
const tm = (species: string, level: number): TrainerMon => ({ species, level });

/** てあわせじょの あいて（証の 数で 手持ちが かわる。docs/v2/WORLD.md §5 の 試練の弟子の 高さ） */
export const DOJO_TRAINERS: TrainerDef[] = [
  ['mh_dojo_1', 'みならい そくずし', 'ユズ', 'ace_f', ['kayane', 'hanekoma']],
  ['mh_dojo_2', 'やまあるき', 'ゴロウ', 'hiker', ['horewan', 'zazenbo']],
  ['mh_dojo_3', 'しおひがり', 'ナミ', 'swimmer_f', ['shiomachi', 'tobiko']],
  ['mh_dojo_4', 'むしあつめ', 'セミ', 'bugkid', ['itomaki_mihate', 'komai']],
  ['mh_dojo_5', 'おしゃまさん', 'リン', 'lass', ['watabo', 'hitsujigumo']],
  ['mh_dojo_6', 'りょうし', 'カツオ', 'fisher', ['mizugomori', 'umimou']],
  ['mh_dojo_7', 'げんきっこ', 'ハヤ', 'boy', ['hashiriko', 'kazaguru']],
  ['mh_dojo_8', 'ふなのり', 'イカリ', 'sailor', ['birikura', 'mizusashi']],
].map(([id, cls, name, sprite, sp]) => {
  const [a, b] = sp as string[];
  return {
    id: id as string, cls: cls as string, name: name as string, sprite: sprite as string, prize: 30, ai: 1 as const, bgm: 'mh_trainer_battle',
    party: [tm(a, 17), tm(b, 18)],
    tiers: {
      1: [tm(a, 17), tm(b, 18)],
      2: [tm(a, 24), tm(b, 25)],
      3: [tm(a, 31), tm(b, 32)],
      5: [tm(a, 45), tm(b, 46)],
    },
    intro: 'てあわせ ねがおう！\nてかげんは なしだ！',
    lose: 'まいった！\nいい うでだ。',
    after: 'また らいしゅう\nてあわせ しよう。',
  } satisfies TrainerDef;
});

/** その 週の 5 にん（週の 番号で ずらす） */
export function dojoLineup(week: number): string[] {
  const n = DOJO_TRAINERS.length;
  const start = ((week % n) + n) % n;
  return Array.from({ length: 5 }, (_, i) => DOJO_TRAINERS[(start + i * 3) % n].id);
}

const dojoMaster: Script = async (s) => {
  const n = 'しはん';
  if (s.badges() < 1) { await s.say('あかしを ひとつ もって から\nおいで。 まって いるぞ。', n); return; }
  const week = Math.floor(s.clock().day / 7) + 1;
  if (s.getVar(MH_VARS.dojoWeek) === week) {
    await s.say('こんしゅうの 5にんは もう ぬいたな。\nらいしゅう また おいで。', n);
    return;
  }
  await s.say('ここは てあわせじょ。 まいしゅう\nちがう 5にんが まっている。', n);
  await s.say('5にん ぬいたら しるしを あげよう。\nさあ、 てあわせ ねがおう！', n);
  if (!(await s.yesno('てあわせ しますか？'))) { await s.say('いつでも まって いるぞ。', n); return; }
  const lineup = dojoLineup(week);
  for (let i = 0; i < lineup.length; i++) {
    await s.say(`${i + 1}にんめ！`, n);
    const won = await s.battle(lineup[i], { canLose: true });
    if (!won) { await s.say('おしい！ からだを やすめて\nまた いどみなさい。', n); return; }
    if (i < lineup.length - 1) await s.heal();
  }
  s.setVar(MH_VARS.dojoWeek, week);
  await s.say('みごと！ 5にん ぬきだ！\nこれは しるしの しな。', n);
  await s.give('good_capsule', 3);
};

const DOJO: MapDef = {
  id: 'motoi_dojo', name: 'てあわせじょ', theme: 'indoor', bgm: 'mh_motoi', indoor: true,
  rows: [
    '||||||||||||||||',
    '||||||||||||||||',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttmtttttt|',
    '||||||||||||||||',
  ],
  objects: [
    { kind: 'npc', x: 7, y: 3, sprite: 'ace_m', facing: 'down', move: 'still', script: dojoMaster },
    { kind: 'sign', x: 7, y: 1, style: 'none', text: 'かけじく。\n『あるいた ぶんだけ つよく なる』' },
    { kind: 'decor', x: 1, y: 2, sprite: 'vase', solid: true },
    { kind: 'decor', x: 14, y: 2, sprite: 'vase', solid: true },
    { kind: 'decor', x: 1, y: 11, sprite: 'plant', solid: true },
    { kind: 'decor', x: 14, y: 11, sprite: 'plant', solid: true },
    { kind: 'npc', x: 13, y: 8, sprite: 'boy', facing: 'left', move: 'look', script: async (s) => {
      await s.say('こんしゅうの あいては だれかな。\nまいしゅう どきどき するよ！', 'けんがくの こ');
    } },
  ],
  warps: [{ x: 7, y: 12, to: 'motoi', tx: 50, ty: 18, facing: 'down' }],
};

// ------------------------------------------------------------ みなとの じむしょ・いえ・いこいのいえ・よろずや
function house(id: string, name: string, exit: { to: string; x: number; y: number }, people: MapObj[], style: 'a' | 'b' = 'a'): MapDef {
  return { ...smallHouse(id, name, exit, people, style), bgm: 'mh_home' };
}

const HARBOR = house('motoi_harbor', 'みなとの じむしょ', { to: 'motoi', x: 44, y: 34 }, [
  { kind: 'npc', id: 'harbor_clerk', x: 4, y: 3, sprite: 'sailor', facing: 'down', move: 'still', script: async (s) => {
    const n = 'じむしょの ひと';
    if (s.quest('mh_q04') === 'claimed' || s.quest('mh_q04') === 'done') { await s.say('フセンさんに よろしく。\nあの ひと ふせんだらけ でしょ？', n); return; }
    await s.say('ふねの ちずを なおしたいのに\nはかりざおが とどかなくて……。', n);
  } },
  { kind: 'decor', x: 6, y: 5, sprite: 'anchor', solid: true, text: 'ふるい いかり。\nかざり らしい。' },
]);
HARBOR.bgm = 'mh_motoi';

const HOUSE1 = house('motoi_house1', 'モトイの いえ', { to: 'motoi', x: 7, y: 13 }, [
  { kind: 'npc', x: 3, y: 3, sprite: 'woman', facing: 'down', move: 'look', script: async (s) => {
    const n = 'おかあさん';
    await s.say('ナガメせんせいは まいつき\nとおくの ひとに てがみを だすの。', n);
    await s.say('くもの むこうの ひと だって。\nロマンチック よねえ。', n);
  } },
  { kind: 'npc', x: 6, y: 5, sprite: 'boy', move: 'wander', script: async (s) => {
    await s.say('おおきく なったら そくずしに なる！\nちずの まっしろな ところ ぜんぶ うめる！', 'こども');
  } },
  { kind: 'npc', x: 2, y: 5, sprite: 'oldman', facing: 'right', move: 'still', script: async (s) => {
    await s.say('わしが わかい ころは きたの うみに\nもっと しまが みえたもんじゃ。', 'おじいさん');
  } },
], 'b');

const HEAL: MapDef = {
  ...healHouse('motoi_heal', 'モトイの いこいのいえ', { to: 'motoi', x: 6, y: 28 }, [
    { kind: 'npc', x: 9, y: 6, sprite: 'ace_f', facing: 'left', move: 'look', script: async (s) => {
      const n = 'みならい';
      await s.say('きりの なかで まよったら\nいりぐちに もどされる だけ。', n);
      await s.say('とじこめられる ことは ないから\nおちついて ね。', n);
    } },
  ]),
};

const SHOP: MapDef = shopHouse('motoi_shop', 'モトイの よろずや', { to: 'motoi', x: 6, y: 33 },
  ['capsule', 'drop_s', 'cure_psn', 'cure_par', 'repel_s'],
  [{ badges: 1, items: ['good_capsule', 'drop_m', 'cure_all'] }, { badges: 3, items: ['high_capsule', 'drop_l', 'revive'] }],
  [{ kind: 'npc', x: 2, y: 5, sprite: 'man', facing: 'right', move: 'look', script: async (s) => {
    await s.say('カプセルは よわらせてから\nなげると いいって。 しってた？', 'きゃく');
  } }],
);

/** ひな形の 人の ことばを ミハテの 台本（§11.17）に かえる */
function reword(def: MapDef, id: string, script: Script): void {
  for (const o of def.objects ?? []) if (o.kind === 'npc' && o.id === id) o.script = script;
}
reword(HEAL, 'nurse', async (s) => {
  const n = 'うけつけ';
  await s.say('いこいのいえへ ようこそ。\nモンスターを やすませますか？', n);
  if (!(await s.yesno('モンスターを やすませますか？'))) { await s.say('また いつでも どうぞ。', n); return; }
  await s.heal();
  await s.say('はい、 みんな げんきに\nなりましたよ。 いって らっしゃい！', n);
  await reliefScript(s);
  await restScript(s);
});
reword(SHOP, 'clerk', async (s) => {
  const n = 'てんいん';
  await s.say('いらっしゃいませ！\nたびの そなえは よろずやで！', n);
  const list = ['capsule', 'drop_s', 'cure_psn', 'cure_par', 'repel_s'];
  if (s.badges() >= 1) list.push('good_capsule', 'drop_m', 'cure_all');
  if (s.badges() >= 3) list.push('high_capsule', 'drop_l', 'revive');
  await s.shop(list);
  await s.say('ありがとう ございました！', n);
});

export const MOTOI_ROOMS: MapDef[] = [INST_1F, INST_2F, DORM, SUMINAWA, MARKET, DOJO, HARBOR, HOUSE1, HEAL, SHOP];
