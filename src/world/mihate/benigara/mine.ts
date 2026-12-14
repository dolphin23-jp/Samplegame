/**
 * べにの こうどう（`benigara_mine_1f` / `benigara_mine_b1`。40×40 ×2。docs/v2/WORLD.md §4.6・STORY.md §3.9）。
 *  - 1F: 入口の 広間（坑道の おやかた）。北へ 3 本の 坑道、西の 奥に B1 への 階段。
 *  - B1: まんなかの 広間に ヨハク団の ぬりて（上の ふちの しるべいしを ぬいて ここに かくれた。
 *    できごとの 数 mh_yohaku_inc で 3 通り。0 なら ハコベと タッグ）→ しるべいしを とりかえす。
 *    南の がけくずれの むこうに ほりての なかま → ハニと いっしょに がれきを どける（mh_hani_back）。
 *    西の 奥は ひびの はいった いわ（いわわりづち）。むこうに ふるい らくがき（伝承 10）。
 */
import type { MapDef, Script } from '../../types';
import { CAST, talk } from '../cast';
import { approach, item, prop, sign } from '../hatenashi/common';
import { Grid, noise } from '../hatenashi/grid';
import { sp } from '../planned';
import { BF, VAR_YOHAKU } from './flags';
import { HANI } from './events';

const F1 = 'benigara_mine_1f';
const B1 = 'benigara_mine_b1';
const BOSS = 'こうどうの おやかた';
const MINER = 'ほりて';
const A = 'ぬりてA';
const B = 'ぬりてB';

/** 坑道の かべの 中に 道を ほる（w は 太さ） */
function tunnels(paths: [number, number][][], rooms: [number, number, number, number][], w = 2): Grid {
  const g = new Grid(40, 40, 'X');
  for (const r of rooms) g.rect(r[0], r[1], r[2], r[3], 'c');
  for (const p of paths) g.path(p, 'c', w);
  // かべの でこぼこ
  g.paint('o', (x, y) => g.get(x, y) === 'c' && noise(x, y, 401) > 0.97 && x > 1 && y > 1);
  return g;
}

// ------------------------------------------------------------ 1F
function floor1(): string[] {
  const g = tunnels(
    [
      [[20, 33], [20, 20]],
      [[20, 20], [6, 20], [6, 6]],
      [[21, 20], [34, 20], [34, 8]],
      [[20, 20], [20, 9]],
      [[6, 12], [13, 12]],
    ],
    [[14, 32, 13, 7], [16, 5, 9, 6], [30, 5, 7, 5], [3, 3, 7, 6], [10, 17, 5, 3]],
  );
  // 入口
  g.rect(19, 38, 3, 2, 'c');
  // B1 への かいだん
  g.set(5, 3, '^');
  // まえの がけくずれで うまった 坑道（とおれない）
  g.rect(27, 24, 6, 2, 'c');
  return g.rows();
}

const bossScript: Script = async (s) => {
  if (s.flag(BF.minersSaved)) {
    await s.say('なかまが みんな もどって きた！\nほんとうに ありがとう よ。', BOSS);
    await s.say('じいさんにも よろしく いって おくれ。\nよそものも わるく ない ってな。', BOSS);
    return;
  }
  if (!s.flag(BF.mineHeard)) {
    s.set(BF.mineHeard);
    await s.say('…… みならいさん？\nここは あぶない。 でて いきな。', BOSS);
    await s.say('したの かいで がけくずれが あって、\nなかまが 3にん とじこめられてる。', BOSS);
    await s.say('くずれる まえに、 しろい まるの\nふくの れんちゅうが おりて いったんだ。', BOSS);
    await s.say('ハニも ひとりで おりて いった。\nとめたんだが…… きかなくてな。', BOSS);
    await s.say('…… たのむ。 ようすを\nみて きて くれないか。', BOSS);
    return;
  }
  await s.say('かいだんは にしの おく だ。\nきを つけて いけよ。', BOSS);
};

export const MINE_1F: MapDef = {
  id: F1, name: 'べにの こうどう', theme: 'cave', area: 'canyon', battleBg: 'cave',
  bgm: 'mh_cavern',
  rows: floor1(),
  objects: [
    { kind: 'npc', id: 'mine_boss', x: 17, y: 34, sprite: 'worker', facing: 'down', move: 'still', script: bossScript },
    { kind: 'npc', x: 24, y: 35, sprite: 'worker', facing: 'left', move: 'look', hideIf: BF.minersSaved,
      text: 'いわを どけようと したけど\nまた くずれそうで てが だせない。' },
    { kind: 'npc', x: 24, y: 35, sprite: 'worker', facing: 'left', move: 'look', showIf: BF.minersSaved,
      text: 'とじこめられてた なかまも\nげんきだ。 ハニの おかげ だな！' },
    prop('cart', 15, 33), prop('pickaxe_rack', 25, 32), prop('lantern', 14, 37), prop('lantern', 26, 37), prop('crate', 25, 37),
    prop('rubble', 30, 24, { w: 3, h: 2, text: 'まえの がけくずれで うまった\nこうどう。 もう つかって いない。' }),
    sign(8, 4, 'したへ おりる かいだん。\nあしもとに ちゅうい！', { style: 'none' }),
    prop('lantern', 4, 4), prop('cart', 18, 6), prop('pigment_jar', 22, 6), prop('pigment_jar', 23, 6),
    { kind: 'trainer', x: 34, y: 14, trainer: 'mh_be_m_tsuru', sprite: 'mh_miner', facing: 'down', sight: 3 },
    item(F1, 1, 35, 6, 'drop_m'),
    item(F1, 2, 12, 18, 'capsule', { count: 2 }),
    item(F1, 3, 16, 7, 'cure_all', { hidden: true }),
    item(F1, 4, 3, 8, 'beni_kakera'),
  ],
  warps: [
    { x: 20, y: 39, to: 'benigara_dani', tx: 11, ty: 50, entry: 'from_mine' },
    { x: 19, y: 39, to: 'benigara_dani', tx: 11, ty: 50, entry: 'from_mine' },
    { x: 21, y: 39, to: 'benigara_dani', tx: 11, ty: 50, entry: 'from_mine' },
    { x: 5, y: 3, to: B1, tx: 6, ty: 5, entry: 'from_1f' },
  ],
  entries: {
    from_dani: { x: 20, y: 38, facing: 'up' },
    from_b1: { x: 5, y: 4, facing: 'down' },
  },
  encounters: {
    cave: [
      { species: 'moguta', min: 12, max: 15, weight: 30 },
      { species: 'jariko', min: 12, max: 15, weight: 30 },
      { species: 'chibihebi', min: 12, max: 14, weight: 20 },
      { species: 'tsuruhashigi', min: 13, max: 15, weight: 10 },
      { species: 'kiraseki', min: 15, max: 16, weight: 5 },
      { species: sp('akatsuchi', 'sorakko'), min: 14, max: 16, weight: 1 },
    ],
  },
};

// ------------------------------------------------------------ B1
function floorB1(): string[] {
  const g = tunnels(
    [
      [[6, 5], [20, 5], [20, 16]],
      [[20, 22], [20, 27]],
      [[16, 19], [8, 19], [8, 34]],
      [[24, 19], [32, 19], [32, 10]],
    ],
    [[15, 15, 11, 8], [16, 28, 9, 6], [29, 6, 7, 5], [4, 36, 10, 3], [4, 3, 4, 4]],
  );
  // ひびの はいった いわ（いわわりづち）
  g.rect(8, 35, 2, 1, 'k');
  g.set(5, 4, '^');
  return g.rows();
}

/** ヨハク団（B1 の 広間に 入った とき） */
const gruntScript: Script = async (s) => {
  if (s.flag(BF.gruntsBeaten)) return;
  const inc = s.getVar(VAR_YOHAKU);
  s.face('be_grunt_a', 'down');
  s.face('be_grunt_b', 'down');
  if (inc === 0) {
    await s.say('よーし、 いしは かくした。\nあとは この こうどうも……', A);
    await s.say('ちずから けして しまえば\nだれも ほりに こなく なる。', B);
  }
  s.faceToPlayer('be_grunt_a');
  s.faceToPlayer('be_grunt_b');
  void s.exclaim('be_grunt_b');
  await s.exclaim('be_grunt_a');
  s.bgm('mh_yohaku');
  if (inc === 0) {
    if (!s.flag(BF.hakobeMine)) {
      await s.say('うわっ、 だれだ！？\nこんな ふかくまで おりて きて！', A);
      await s.say('その わんしょう……\nそくずいんの みならい だな！', B);
      await s.say('いいか、 よく きけ！\nわたしたちは ヨハクだん！', A);
      await s.say('ちずに よはくを\nとりもどす もの！', B);
      await s.say('ちずに のれば ひとが くる。\nひとが くれば とちが ほられる。', A);
      await s.say('だから しるべいしを ぬいて\nちずを まっしろに もどすのさ！', B);
      await talk(s, 'hakobe', 'きりっ', 'まったーーっ！！');
      await approach(s, 'hakobe_mine', 4, ['down', 'left', 'right']);
      await talk(s, 'hakobe', 'しんぱい', 'はあ、 はあ……！ {player}の\nあしあと、 おいかけて きたの！');
      await talk(s, 'hakobe', 'ぷくー', 'その しろい まる！ ひがたの\nしるべぐいを ぬいたのも あなたたち？');
      await s.say('…… ひがた？\nああ、 あれは うちの はん じゃない。', B);
      await s.say('よけいな こと いうな！\nどっちに しても ヨハクだん だ！', A);
      await talk(s, 'hakobe', 'きりっ', '{player}、 いっしょに たたかお！\nわたしと {sp:yadomochi}も いく！');
      s.set(BF.hakobeMine);
    } else {
      await s.say('また きたのか！\nこんどこそ ぬりつぶす！', A);
      await approach(s, 'hakobe_mine', 4, ['down', 'left', 'right']);
      await talk(s, 'hakobe', 'きりっ', 'もう いちど！\n{player}、 いっしょに たたかお！');
    }
    if (!(await s.battle('mh_grunt_tag_benigara', { partner: 'hakobe_tag1' }))) return;
    await s.say('うう…… ふたりがかりは\nずるいぞ……！', A);
    await s.say('…… なあ。 くずれた いわの むこう、\nひとの こえが しなかったか？', B);
    await s.say('しっ！ わたしたちは だれも\nきずつけない。 けすのは ちずだけだ。', A);
    await s.say('…… くずれたのは わざとじゃ ない。\nほんとだ。', B);
  } else if (inc === 1) {
    await s.say('…… その わんしょう。\nおまえが うわさの みならい だな？', A);
    await s.say('よその くいきで なかまが\nやられたって きいたぞ。', B);
    await s.say('ここでは そうは いかない！\nよはくに かえれ！', A);
    if (!(await s.battle('mh_grunt_benigara_a'))) return;
    if (!(await s.battle('mh_grunt_benigara_b'))) return;
    await s.say('…… つよい。 これが\nそくずいんの みならい……。', B);
  } else {
    await s.say('また おまえか！\nボカシさまの いった とおりだ……。', A);
    await s.say('「わんしょうの こには きを つけろ」\nって ほんとだった！', B);
    await s.say('…… ボカシさまは「ひとを\nきずつけるな」とも いってたけど。', A);
    await s.say('とにかく じゃまは させない！\nぬりつぶせー！', B);
    if (!(await s.battle('mh_grunt_benigara_a'))) return;
    if (!(await s.battle('mh_grunt_benigara_b'))) return;
  }
  await s.say('おぼえてろー！\nよはくは かならず とりもどす！', A);
  await s.fadeOut(16);
  s.hide('be_grunt_a');
  s.hide('be_grunt_b');
  s.set(BF.gruntsBeaten);
  s.set(BF.inc);
  s.setVar(VAR_YOHAKU, inc + 1);
  if (inc === 0) s.set(BF.tag1);
  await s.fadeIn(16);
  s.restoreBgm();
  await s.say('ぬりてたちの いた ところに\nしるべいしが ころがっている！');
  await s.give('beni_shirube');
  await s.say('うえの ふちの みはらしに\nもどして あげよう。');
  if (inc === 0) {
    await talk(s, 'hakobe', 'しんぱい', '{player}、 きいて！\nくずれた いわの むこうから こえが するの！');
    await talk(s, 'hakobe', 'きりっ', 'わたし、 うえの ひとを\nよんで くる！ まってて！');
    await s.fadeOut(12);
    s.hide('hakobe_mine');
    await s.fadeIn(12);
  }
};

/** がけくずれの がれき（ぬりての あとで ハニと どける） */
const rubbleScript: Script = async (s) => {
  if (s.flag(BF.minersSaved)) return;
  await s.say('いわが くずれて みちを\nふさいでいる。');
  await s.say('…… むこうから かすかに\nこえが きこえる！');
  if (!s.flag(BF.gruntsBeaten)) {
    await s.say('おくの ひろまの ほうで\nだれかが さわいでいる……。');
    return;
  }
  await s.say('おーい！ だれか いるのかー！', MINER);
  await approach(s, 'hani_mine', 4, ['left', 'right', 'up']);
  await s.say('はあ、 はあ……！ たてあなを\nすでで おりて きた！', HANI);
  await s.say('…… また あんた？\nよそものは ひっこんでな！', HANI);
  await s.say('…… って、 いってる ばあいじゃ\nないか。 てつだって！', HANI);
  await s.say('あたしが うえの いわを ささえる。\nあんたと {sp:lead}は したの いわを！', HANI);
  s.sfx('thud');
  await s.shake(20);
  await s.say('{player}と {sp:lead}は\nがれきを ひとつ ずつ どけた！');
  s.sfx('thud');
  await s.shake(20);
  s.set(BF.minersSaved);
  await s.say('たすかった！\nひかりが みえた！', MINER);
  await s.say('ハニ！ それに……\nみならいさん かい？', MINER);
  await s.say('…… みんな、 けが ない？\nよかった……。', HANI);
  await s.say('…… ありがと。', HANI);
  await s.say('べ、 べつに あんたが いなくても\nなんとか なったん だからね！', HANI);
  await s.say('じいちゃんに はなして くる。\nしれんの したくも しとく！', HANI);
  await s.say('あかい つみいしと しるべいしが\nもどったら まちに おいで！', HANI);
  await s.fadeOut(16);
  s.hide('hani_mine');
  // ほりてたちは ハニと いっしょに そとへ（おれいを いう 1 人は のこる。出なおすと いない）
  for (const id of ['be_miner1', 'be_miner2']) s.hide(id);
  s.set(BF.haniBack);
  await s.fadeIn(16);
  await s.say('おれいだ。 こうどうで\nほりだした ものだよ。', MINER);
  await s.give('drop_m', 2);
};

export const MINE_B1: MapDef = {
  id: B1, name: 'べにの こうどう B1', theme: 'cave', area: 'canyon', battleBg: 'cave',
  bgm: 'mh_cavern',
  rows: floorB1(),
  objects: [
    // ヨハク団
    { kind: 'npc', id: 'be_grunt_a', x: 19, y: 19, sprite: CAST.yohaku_m.char, facing: 'up', move: 'still', hideIf: BF.gruntsBeaten },
    { kind: 'npc', id: 'be_grunt_b', x: 21, y: 19, sprite: CAST.yohaku_f.char, facing: 'up', move: 'still', hideIf: BF.gruntsBeaten },
    { kind: 'trigger', x: 19, y: 15, w: 3, h: 1, hideIf: BF.gruntsBeaten, script: gruntScript },
    { kind: 'npc', id: 'hakobe_mine', x: 20, y: 14, sprite: CAST.hakobe.char, facing: 'down', move: 'still', showIf: 'mh_be_never' },
    prop('crate', 23, 21, { text: 'ヨハクだんの にもつ。\nしろい ペンキの かんが はいっている。' }),
    // がけくずれ と とじこめられた ほりて
    prop('rubble', 20, 25, { w: 2, h: 1, hideIf: BF.minersSaved, script: rubbleScript }),
    { kind: 'npc', id: 'hani_mine', x: 20, y: 22, sprite: CAST.hani.char, facing: 'right', move: 'still', showIf: 'mh_be_never' },
    { kind: 'npc', id: 'be_miner1', x: 18, y: 30, sprite: 'worker', facing: 'up', move: 'still', hideIf: BF.minersSaved, text: 'だれか…… だれか いないか……。' },
    { kind: 'npc', id: 'be_miner2', x: 21, y: 31, sprite: 'worker', facing: 'up', move: 'still', hideIf: BF.minersSaved, text: '…… みずが のみたい……。' },
    { kind: 'npc', id: 'be_miner3', x: 23, y: 29, sprite: 'hiker', facing: 'left', move: 'still', hideIf: BF.minersSaved, text: 'しっかり しろ！\nきっと たすけが くる！' },
    prop('lantern', 17, 29), prop('cart', 23, 32),
    // 西の 奥（いわわりづち）: ふるい らくがき
    prop('wall_paint', 6, 36, { text: 'いわに あかい インクの らくがき……。\n「べにの インクで そらを かく」' , script: async (s) => {
      await s.say('いわに あかい インクで\nなにか かかれている。');
      await s.say('「べにの インクで そらを かく。\nたいちょうは そらが ほしい」');
      await s.say('…… ふるい そくずたいの\nらくがき だろうか。');
    } }),
    item(B1, 1, 11, 37, 'charm_ground', { hidden: true }),
    item(B1, 2, 12, 36, 'drop_l'),
    // 東の 坑道
    { kind: 'trainer', x: 32, y: 13, trainer: 'mh_be_m_kura', sprite: 'mh_miner', facing: 'down', sight: 3 },
    item(B1, 3, 34, 7, 'good_capsule', { count: 2 }),
    item(B1, 4, 5, 33, 'revive', { hidden: true }),
    prop('lantern', 7, 4), prop('pigment_jar', 30, 7), prop('pickaxe_rack', 33, 6),
  ],
  warps: [{ x: 5, y: 4, to: F1, tx: 5, ty: 4, entry: 'from_b1' }],
  entries: { from_1f: { x: 6, y: 5, facing: 'right' } },
  encounters: {
    cave: [
      { species: 'moguta', min: 14, max: 17, weight: 25 },
      { species: 'jariko', min: 14, max: 17, weight: 20 },
      { species: 'kiraseki', min: 16, max: 19, weight: 15 },
      { species: 'chibihebi', min: 14, max: 17, weight: 15 },
      { species: 'kuwamogu', min: 18, max: 19, weight: 3 },
      { species: sp('akatsuchi', 'sorakko'), min: 15, max: 18, weight: 3 },
      { species: 'tsuruhashigi', min: 15, max: 17, weight: 10 },
    ],
  },
};
