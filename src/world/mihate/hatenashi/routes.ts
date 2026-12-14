/**
 * ハテナシの まえと あとの 道（docs/v2/WORLD.md §4.5・STORY.md §11.18・§11.26）。
 *  - あぜみち（`sokusen4`。40×56）: モトイの 東。田んぼと すいしゃごや。西 → モトイ、北東 → ハテナシ。
 *  - すすきみち（`sokusen5`。40×56）: ハテナシの 南。すすきの 海と かれた かわどこ。南の はしの がけくずれは どけられて、
 *    ベニガラだにの 上の ふち（entry from_sokusen5）へ ぬける。
 */
import type { MapDef, Script } from '../../types';
import { restUntil } from '../../../game/clock';
import { item, person, prop, sign } from './common';
import { HF, LM } from './flags';
import { Grid, noise, smooth } from './grid';

// ------------------------------------------------------------ あぜみち
function azeTerrain(): string[] {
  const g = new Grid(40, 56, '.');
  g.paint(',', (x, y) => smooth(x, y, 5, 61) > 0.55);
  g.paint('"', (x, y) => smooth(x, y, 6, 62) > 0.62);
  g.paint('*', (x, y) => noise(x, y, 63) > 0.975, '.,');
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, 39 - x, 55 - y);
    return d < 2 || (d < 3 && smooth(x, y, 3, 64) > 0.5);
  });
  g.paint('T', (x, y) => smooth(x, y, 4, 65) > 0.85 && noise(x, y, 66) > 0.3);
  // 水路と すいしゃごや（西）
  g.rect(5, 0, 2, 40, '~').ellipse(6, 41, 3, 2, '~');
  g.rect(7, 35, 3, 4, '.');
  // 田んぼ（あぜ ＝ 道で しきる）
  g.rect(15, 33, 23, 19, '=');
  for (let py = 34; py < 50; py += 4) for (let px = 16; px < 36; px += 5) g.rect(px, py, 4, 3, '~');
  // はたけ（かかしの まわり）
  g.rect(17, 19, 8, 6, '"').rect(19, 21, 4, 2, ',');
  // とげの しげみの おく（やぶきりナタ）
  g.rect(27, 19, 7, 6, 'T').rect(28, 20, 5, 4, '.').set(30, 24, 'B').set(30, 25, '.');
  // 道
  g.path([[0, 46], [12, 46], [12, 30], [26, 30], [26, 14], [34, 14], [34, 6], [39, 6]], '=', 1);
  g.rect(0, 45, 3, 3, '.').rect(0, 46, 3, 1, '=');
  g.rect(37, 5, 3, 3, '.').rect(37, 6, 3, 1, '=');
  return g.rows();
}

const S4 = 'sokusen4';

export const SOKUSEN4: MapDef = {
  id: 'sokusen4', name: '4ばん そくせん あぜみち', theme: 'field', bgm: 'mh_route_a', area: 'prairie',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night', 'evening'] }, { id: 'wind_plains', volume: 0.5 }],
  rows: azeTerrain(),
  objects: [
    sign(3, 44, '4ばん そくせん あぜみち\nにし モトイ ・ きたひがし ハテナシの はら'),
    sign(36, 8, 'この さき ハテナシの はら\nかぜみち に ちゅうい'),
    prop('waterwheel', 7, 37, { w: 2, h: 1, text: 'ことこと まわる すいしゃ。\nやねの うえに なにか ひかってる。', landmark: LM.suisha }),
    prop('scarecrow', 20, 21), prop('haystack', 23, 20), prop('haystack', 18, 23),
    item(S4, 1, 30, 21, 'good_capsule'),
    item(S4, 2, 9, 12, 'drop_s', { hidden: true }),
    item(S4, 3, 31, 42, 'cure_psn'),
    person(14, 26, 'oldman', { script: async (s) => {
      await s.say('この あたりの かぜは な、\nひるは うみから やまへ ふく。', 'おじいさん');
      await s.say('よるは やまから うみへ。\nハテナシの くさも それで ながれる。', 'おじいさん');
      await s.say('ひるは きたへ、 よるは みなみへ。\nおぼえて おくと とくを するぞ。', 'おじいさん');
    } }),
    person(22, 23, 'woman', { facing: 'left', script: async (s) => {
      if (s.flag(HF.abumiBack)) { await s.say('きゃらばんが きたわ！\nこれで やさいも はこべる！', 'おばさん'); return; }
      await s.say('ワダチの きゃらばんが こなくて\nやさいが うれのこってるの。', 'おばさん');
      await s.say('なにか あったのかしら……。', 'おばさん');
    } }),
    person(9, 20, 'boy', { move: 'wander', text: 'あぜの くさむらには むしが いっぱい！\nよるは ちがう むしが でるよ！' }),
    { kind: 'trainer', x: 18, y: 28, trainer: 'mh_s4_mameta', sprite: 'mh_farmer', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 6, y: 24, trainer: 'mh_s4_kichi', sprite: 'bugkid', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 15, y: 40, trainer: 'mh_s4_rui', sprite: 'lass', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 29, y: 16, trainer: 'mh_s4_saya', sprite: 'mh_apprentice_f', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 20, y: 51, trainer: 'mh_s4_pair', sprite: 'mh_farmer', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 21, y: 51, trainer: 'mh_s4_pair', id: 'mh_s4_pair_2', sprite: 'mh_reedcutter', facing: 'up', sight: 2 },
  ],
  warps: [
    { x: 0, y: 46, to: 'motoi', tx: 1, ty: 1, entry: 'from_sokusen4' },
    { x: 39, y: 6, to: 'hatenashi', tx: 1, ty: 56, entry: 'from_sokusen4' },
  ],
  entries: {
    from_motoi: { x: 1, y: 46, facing: 'right' },
    from_hatenashi: { x: 38, y: 6, facing: 'left' },
  },
  townMap: { x: 0.6, y: 0.5 },
  encounters: {
    grass: [
      { species: 'kayane', min: 7, max: 10, weight: 30, time: ['morning', 'day', 'evening'] },
      { species: 'piichiku', min: 7, max: 10, weight: 22, time: ['morning', 'day'] },
      { species: 'hashiriko', min: 7, max: 10, weight: 22, time: ['morning', 'day'] },
      { species: 'horewan', min: 8, max: 11, weight: 10 },
      { species: 'mizugomori', min: 8, max: 11, weight: 12 },
      { species: 'yuukage', min: 11, max: 12, weight: 6, time: ['evening'] },
      { species: 'mizugomori', min: 8, max: 12, weight: 25, time: ['night'] },
      { species: 'kosodoro', min: 8, max: 11, weight: 20, time: ['night'] },
      { species: 'karasuke', min: 8, max: 11, weight: 15, time: ['evening', 'night'] },
    ],
  },
};

// ------------------------------------------------------------ すすきみち
function susukiTerrain(): string[] {
  const g = new Grid(40, 56, '"');
  g.paint(',', (x, y) => smooth(x, y, 4, 71) > 0.7);
  g.paint('.', (x, y) => smooth(x, y, 5, 72) > 0.72);
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, 39 - x, 55 - y);
    return d < 2 || (d < 3 && smooth(x, y, 3, 73) > 0.5);
  });
  // かれた かわどこ（北西から 南東へ）
  g.path([[2, 18], [12, 22], [24, 28], [37, 34]], 's', 3);
  g.paint('o', (x, y) => g.get(x, y) === 's' && noise(x, y, 74) > 0.9);
  // やすみごや
  g.rect(27, 8, 8, 8, '.');
  // やわらかい すなの ぬけみち（のりくら）
  g.ellipse(8, 42, 4, 3, 'd');
  // 道
  g.path([[20, 0], [20, 10], [14, 18], [14, 30], [24, 38], [24, 46], [20, 48], [20, 55]], '=', 1);
  g.rect(19, 0, 3, 2, '.').rect(20, 0, 1, 2, '=');
  // がけくずれ（南の はし）。まんなかを どけて ベニガラだにへの みちが ひらいた
  g.rect(2, 51, 36, 5, 'o');
  g.paint('T', (x, y) => y >= 51 && noise(x, y, 75) > 0.6, 'o');
  g.rect(18, 51, 5, 5, 'g').rect(20, 51, 1, 5, '=');
  g.rect(17, 52, 1, 3, '.').rect(23, 52, 1, 3, '.');
  return g.rows();
}

const S5 = 'sokusen5';

const benchScript: Script = async (s) => {
  await s.say('ふるい ベンチ。 すすきの\nなみが さわさわ ゆれている。');
  if (!(await s.yesno('すこし やすみますか？'))) return;
  await s.fadeOut(20);
  const c = s.clock();
  if (!c.real) {
    const t = s.time();
    const to = restUntil(c, t === 'night' || t === 'evening' ? 'morning' : 'night');
    s.setClock(to.day, to.minute);
  }
  await s.wait(30);
  await s.fadeIn(20);
  await s.say('{player}は ベンチで\nひとやすみ した……。');
};

export const SOKUSEN5: MapDef = {
  id: 'sokusen5', name: '5ばん そくせん すすきみち', theme: 'field', bgm: 'mh_route_a', area: 'prairie',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night'] }, { id: 'wind_plains', volume: 0.8 }],
  rows: susukiTerrain(),
  objects: [
    sign(21, 2, '5ばん そくせん すすきみち\nきた ハテナシの はら ・ みなみ ベニガラだに'),
    { kind: 'building', x: 29, y: 9, sprite: 'cabin', locked: 'やすみごやの とびらは\nかぎが かかっている。' },
    prop('bench', 30, 14, { script: benchScript }),
    prop('boulder', 26, 29, { text: 'むかしの かわの あと。\nいしが まるく けずれている。', landmark: LM.kawadoko }),
    person(9, 26, 'oldwoman', { text: 'すすきが ぎんいろに なる ゆうがたが\nいちばん きれい なのよ。' }),
    // がけくずれを どけた はたらく ひと（ハニが てつだって みちが ひらいた）
    person(18, 50, 'worker', { id: 'landslide_worker', move: 'still', facing: 'right', script: async (s) => {
      if (!s.flag('mh_be_slide_open')) {
        s.set('mh_be_slide_open');
        await s.say('おう、 みならいさん！\nがけくずれは やっと どけたぞ。', 'はたらく ひと');
        await s.say('ベニガラの ハニって こが\nおおいわを すでで どけて くれてな。', 'はたらく ひと');
        await s.say('…… たにの こうどうも おなじ\nがけくずれで うまったらしい。', 'はたらく ひと');
      }
      await s.say('この さきは ベニガラだにの\nうえの ふち。 だんさに きを つけな！', 'はたらく ひと');
    } }),
    prop('crate', 18, 49), prop('pickaxe_rack', 22, 49),
    { kind: 'trainer', x: 26, y: 20, trainer: 'mh_s5_otane', sprite: 'mh_merchant', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 22, y: 44, trainer: 'mh_s5_iwao', sprite: 'hiker', facing: 'right', sight: 2 },
    item(S5, 1, 8, 42, 'good_capsule', { count: 2 }),
    item(S5, 2, 33, 31, 'drop_m', { hidden: true }),
    item(S5, 3, 5, 30, 'repel_s'),
  ],
  warps: [
    { x: 20, y: 0, to: 'hatenashi', tx: 60, ty: 78, entry: 'from_sokusen5' },
    { x: 20, y: 55, to: 'benigara_dani', tx: 31, ty: 1, entry: 'from_sokusen5' },
  ],
  entries: {
    from_hatenashi: { x: 20, y: 1, facing: 'down' },
    from_benigara_dani: { x: 20, y: 54, facing: 'up' },
  },
  townMap: { x: 0.66, y: 0.62 },
  encounters: {
    grass: [
      { species: 'kayane', min: 9, max: 12, weight: 30, time: ['morning', 'day', 'evening'] },
      { species: 'hozumi', min: 12, max: 13, weight: 5, time: ['evening'] },
      { species: 'pettan', min: 9, max: 12, weight: 15 },
      { species: 'watabo', min: 9, max: 12, weight: 20, time: ['evening'] },
      { species: 'hashiriko', min: 9, max: 12, weight: 15, time: ['morning', 'day'] },
      { species: 'horewan', min: 9, max: 12, weight: 10 },
      { species: 'urinbo', min: 10, max: 13, weight: 25, time: ['night'] },
      { species: 'kosodoro', min: 10, max: 12, weight: 15, time: ['night'] },
      { species: 'karasuke', min: 9, max: 12, weight: 10, time: ['evening', 'night'] },
    ],
  },
};
