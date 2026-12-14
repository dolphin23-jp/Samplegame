/**
 * うもれた かんそくじょ（`isago_obs_1f` / `isago_obs_b1`。32×32 ×2。docs/v2/WORLD.md §4.9・STORY.md §2.4・§3.9・§8 #14）。
 * 旧測図隊が すなの うみに たてた かんそくじょ。いまは すなに うもれて いる。
 *  - 1F: 入口の 広間・まんなかの 広間（いせきほり）・北西の へや（B1 への かいだん。ヨハク団の ぬりて）・北東の へや。
 *    東の すみは ひびの はいった いわ（いわわりづち）。
 *  - B1: まんなかの ほりば で ニジミが 旧測図隊の「きざみぐい」を ほりだしている（できごとの 数 mh_yohaku_inc で 3 とおり。
 *    第2幕の 2 つめ（== 4）なら ハコベと タッグ）。おいはらうと 北の おくの へやへ（きたさしいし）。
 *    南東の へやに ふるい にっし（伝承 #14）。
 */
import type { MapDef, Script } from '../../types';
import { CAST, talk } from '../cast';
import { approach, item, prop, sign } from '../hatenashi/common';
import { Grid, noise } from '../hatenashi/grid';
import { IS, VAR_YOHAKU } from './flags';

const F1 = 'isago_obs_1f';
const B1 = 'isago_obs_b1';
const GRUNT = 'ぬりて';

/** すなに うもれた へやと ろうか（'p' の ゆか、ところどころ すなの ふきだまり） */
function halls(paths: [number, number][][], rooms: [number, number, number, number][], w = 2): Grid {
  const g = new Grid(32, 32, 'X');
  for (const r of rooms) g.rect(r[0], r[1], r[2], r[3], 'p');
  for (const p of paths) g.path(p, 'p', w);
  g.paint('s', (x, y) => g.get(x, y) === 'p' && noise(x, y, 451) > 0.86);
  g.paint('R', (x, y) => g.get(x, y) === 'p' && noise(x, y, 452) > 0.985 && x > 2 && y > 2);
  return g;
}

// ------------------------------------------------------------ 1F
function floor1(): string[] {
  const g = halls(
    [
      [[15, 30], [15, 19]],
      [[9, 14], [5, 9]],
      [[22, 14], [26, 9]],
      [[23, 18], [27, 23]],
    ],
    [[11, 24, 9, 6], [8, 12, 16, 8], [2, 2, 8, 8], [22, 2, 8, 8], [25, 22, 4, 4]],
    3,
  );
  g.rect(14, 30, 3, 2, 'p');
  g.set(4, 3, '^');
  // 東の すみ: ひびの はいった いわ（いわわりづち）
  g.rect(24, 20, 6, 2, 'X').set(26, 21, 'k').rect(25, 22, 4, 4, 'p');
  g.rect(23, 18, 1, 3, 'X');
  return g.rows();
}

export const OBS_1F: MapDef = {
  id: F1, name: 'うもれた かんそくじょ', theme: 'ruins', area: 'desert', battleBg: 'ruins', bgm: 'mh_mystery', roofed: true,
  rows: floor1(),
  objects: [
    sign(13, 28, 'そくずたい だい7 かんそくじょ\n…… すなで よめない。'),
    prop('sand_drift', 12, 25), prop('sand_drift', 18, 26), prop('ruin_broken', 9, 13), prop('ruin_block', 22, 18),
    prop('kizamigui', 20, 13, { text: 'ほりだされて ころがった くろい くい。\nきざみめが びっしり ある。' }),
    prop('crate', 3, 8, { text: 'ヨハクだんの にもつ。\nスコップと しろい ペンキ。' }),
    { kind: 'trainer', x: 12, y: 16, trainer: 'mh_is_o_muro', sprite: 'mh_miner', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 7, y: 6, trainer: 'mh_grunt_isago_a', sprite: CAST.yohaku_m.char, facing: 'down', sight: 3, hideIf: IS.nijimiBeaten },
    { kind: 'trainer', x: 27, y: 4, trainer: 'mh_grunt_isago_b', sprite: CAST.yohaku_f.char, facing: 'left', sight: 3, hideIf: IS.nijimiBeaten },
    item(F1, 1, 28, 3, 'good_capsule', { count: 2 }),
    item(F1, 2, 23, 8, 'drop_m', { hidden: true }),
    item(F1, 3, 27, 24, 'pp_spring', { hidden: true }),
    item(F1, 4, 18, 28, 'repel_m'),
  ],
  warps: [
    { x: 14, y: 31, to: 'isago', tx: 15, ty: 11, entry: 'from_observatory' },
    { x: 15, y: 31, to: 'isago', tx: 15, ty: 11, entry: 'from_observatory' },
    { x: 16, y: 31, to: 'isago', tx: 15, ty: 11, entry: 'from_observatory' },
    { x: 4, y: 3, to: B1, tx: 5, ty: 4, entry: 'from_1f' },
  ],
  entries: {
    from_isago: { x: 15, y: 29, facing: 'up' },
    from_b1: { x: 5, y: 4, facing: 'down' },
  },
  encounters: {
    cave: [
      { species: 'kiraseki', min: 37, max: 40, weight: 25 },
      { species: 'sunaoyogi', min: 37, max: 40, weight: 25 },
      { species: 'kobuko', min: 37, max: 40, weight: 20 },
      { species: 'sakigake', min: 38, max: 41, weight: 10 },
      { species: 'torokkon', min: 39, max: 41, weight: 10 },
      { species: 'meiseki', min: 39, max: 41, weight: 10 },
    ],
  },
};

// ------------------------------------------------------------ B1
function floorB1(): string[] {
  const g = halls(
    [
      [[5, 8], [5, 17], [10, 17]],
      [[16, 11], [16, 8]],
      [[21, 20], [26, 24]],
    ],
    [[2, 2, 8, 7], [10, 12, 13, 10], [12, 3, 9, 6], [23, 23, 7, 6]],
  );
  g.set(4, 3, '^');
  // ほりば の まんなかは すな（ほった あと）
  g.rect(14, 15, 5, 3, 's');
  return g.rows();
}

/** ニジミ（ほりばに 入った とき） */
const nijimiScript: Script = async (s) => {
  if (s.flag(IS.nijimiBeaten)) return;
  const inc = s.getVar(VAR_YOHAKU);
  s.face('player', 'right');
  await s.say('―― ざく、 ざく。\nすなを ほる おとが する。');
  await talk(s, 'nijimi', 'にやにや', 'よいしょ、 よいしょ。\nまた 1ぽん でて きた！', );
  await s.say('ニジミさま、 この くい\nどう するんです？', GRUNT);
  await talk(s, 'nijimi', 'まじめ', 'すなの いちばん そこへ ぽい。\nにどと だれにも みつからない ように。');
  s.faceToPlayer('is_nijimi');
  await s.exclaim('is_nijimi');
  s.bgm('mh_yohaku');
  if (inc <= 3) {
    await talk(s, 'nijimi', 'びっくり', 'おや おや！ おきゃくさん？\nこんな すなの そこまで？');
    await talk(s, 'nijimi', 'ウインク', 'わたしは ニジミ。 ヨハクだんの\nかんぶ。 にじむ どうけし さ！');
    await talk(s, 'nijimi', 'にやにや', 'わたしの ショー、 みて いく？\nしんきろうより ふしぎだよ！');
    if (!(await s.battle('mh_admin_nijimi_isago'))) return;
  } else if (inc === 4) {
    await talk(s, 'nijimi', 'にやにや', 'でたね、 うわさの みならい！\nこんどは ふたりで あそぼう！');
    await s.say('ぬりつぶせー！', GRUNT);
    await talk(s, 'hakobe', 'きりっ', 'まったーーっ！！');
    await approach(s, 'hakobe_obs', 4, ['left', 'down', 'up']);
    await talk(s, 'hakobe', 'しんぱい', 'はあ、 はあ……！ すなの うみで\n{player}の あしあと みつけたの！');
    await talk(s, 'hakobe', 'きりっ', 'ふたり なら こっちも ふたり！\nいっしょに たたかお！');
    if (!(await s.battle('mh_tag_isago', { partner: 'hakobe_tag2' }))) return;
    s.set(IS.tag2);
    await talk(s, 'hakobe', 'きらきら', 'みて！ この こ、 たたかいの\nあいだに すこし おおきく なった！');
  } else {
    await talk(s, 'nijimi', 'つまらない', 'あー、 きみ か。 カスレも\nボカシも きみの はなし ばかり。');
    await talk(s, 'nijimi', 'にやり', 'じゃあ わたしも\nたっぷり あそんで あげよう！');
    if (!(await s.battle('mh_admin_nijimi_isago'))) return;
  }
  await talk(s, 'nijimi', 'おどろく', 'あれれ…… たねも しかけも\nばれちゃった？');
  await talk(s, 'nijimi', 'まじめ', '…… ねえ。 この くろい くい、\nなんだか しってる？');
  await talk(s, 'nijimi', 'まじめ', 'きざみぐい。 むかしの そくずたいが\nしまや ぬしを うちとめた くい さ。');
  await talk(s, 'nijimi', 'まじめ', 'こんな もの が あるから、 また\nだれか が そら を ほしがる。');
  await talk(s, 'nijimi', 'にやにや', 'だから すなの そこへ すてる。\n…… ま、 つまらない はなし だけど！');
  await talk(s, 'nijimi', 'ウインク', 'きょうは ここまで！\nまた どこかの まぼろしで あおう！');
  await s.fadeOut(16);
  s.hide('is_nijimi');
  s.hide('is_grunt');
  s.set(IS.nijimiBeaten);
  s.set(IS.inc);
  s.setVar(VAR_YOHAKU, inc + 1);
  await s.fadeIn(16);
  s.restoreBgm();
  await s.say('ほりばの すなが くずれて\nきたの おくへ いける ように なった。');
  if (inc === 4) {
    await talk(s, 'hakobe', 'しんぱい', 'きざみぐい…… せんせいに\nしらせなきゃ。 さきに いくね！');
    await s.fadeOut(12);
    s.hide('hakobe_obs');
    await s.fadeIn(12);
  }
};

const altarScript: Script = async (s) => {
  if (s.flag(IS.lodestone)) {
    await s.say('いしの だい。 なにも\nのって いない。');
    return;
  }
  await s.say('いしの だいの うえに くろい いし。\nもつと てが きたへ ひっぱられる！');
  await s.give('kita_jishaku');
  s.set(IS.lodestone);
  await s.say('これが ほんとうの きたを さす いし……。\nフイゴの ヤスリに とどけよう。');
};

const journalScript: Script = async (s) => {
  await s.say('すなに うもれた つくえに\nふるい にっしが のこっている。');
  await s.say('「きざみぐい を うつ たびに\nぬし が なく。」');
  await s.say('「わたしは もう\nうちたくない」');
  await s.say('…… そくずたいの たいいんの\nことば だろうか。');
  s.set(IS.journal);
};

export const OBS_B1: MapDef = {
  id: B1, name: 'うもれた かんそくじょ B1', theme: 'ruins', area: 'desert', battleBg: 'ruins', bgm: 'mh_mystery', roofed: true,
  rows: floorB1(),
  objects: [
    // ほりばの ニジミ
    { kind: 'npc', id: 'is_nijimi', x: 17, y: 14, sprite: CAST.nijimi.char, facing: 'up', move: 'still', hideIf: IS.nijimiBeaten },
    { kind: 'npc', id: 'is_grunt', x: 15, y: 14, sprite: CAST.yohaku_m.char, facing: 'up', move: 'still', hideIf: IS.nijimiBeaten },
    { kind: 'trigger', x: 10, y: 16, w: 1, h: 2, hideIf: IS.nijimiBeaten, script: nijimiScript },
    { kind: 'npc', id: 'hakobe_obs', x: 9, y: 17, sprite: CAST.hakobe.char, facing: 'right', move: 'still', showIf: 'mh_is_never' },
    prop('kizamigui', 14, 13, { text: 'ほりだされた きざみぐい。\nさわると すこし つめたい。' }),
    prop('kizamigui', 19, 13, { text: 'ほりだされた きざみぐい。\nきざみめが びっしり ある。' }),
    prop('kizamigui', 21, 19, { text: 'ほりだされた きざみぐい。\nさきが ぬれた ように くろい。' }),
    prop('sand_drift', 16, 10, { w: 2, hideIf: IS.nijimiBeaten, text: 'すなが どっさり つまって\nきたへ すすめない。' }),
    prop('crate', 11, 20), prop('lantern', 11, 13), prop('lantern', 21, 13),
    // おくの へや（きたさしいし）
    prop('lodestone_altar', 16, 4, { script: altarScript }),
    sign(14, 4, 'かべに ほうがくの ず。\nきたの しるしが ふたつ ある。', { style: 'none' }),
    // 南東の へや（ふるい にっし）
    prop('old_journal', 26, 24, { script: journalScript }),
    sign(24, 24, 'かんそくじょの すみに ふるい ちずが\nはって ある。 しまが たくさん。', { style: 'none' }),
    item(B1, 1, 28, 27, 'revive', { hidden: true }),
    item(B1, 2, 19, 5, 'drop_l'),
    item(B1, 3, 3, 7, 'cure_all', { hidden: true }),
  ],
  warps: [{ x: 4, y: 3, to: F1, tx: 5, ty: 4, entry: 'from_b1' }],
  entries: { from_1f: { x: 5, y: 4, facing: 'down' } },
  encounters: {
    cave: [
      { species: 'kiraseki', min: 39, max: 42, weight: 20 },
      { species: 'kobuko', min: 39, max: 42, weight: 20 },
      { species: 'shinkirou', min: 40, max: 43, weight: 10 },
      { species: 'kanatokage', min: 40, max: 43, weight: 10 },
      { species: 'torokkon', min: 40, max: 43, weight: 15 },
      { species: 'meiseki', min: 40, max: 43, weight: 15 },
      { species: 'kujiko', min: 39, max: 41, weight: 10 },
    ],
  },
};
