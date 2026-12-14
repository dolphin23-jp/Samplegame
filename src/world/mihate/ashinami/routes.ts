/**
 * アシナミの まえと あとの 道（docs/v2/WORLD.md §4.4）。
 *  - つつみみち（`sokusen2`。40×48）: モトイの 西。支流の つつみの 上の 道と 田んぼ。東 → モトイ、西 → アシナミ。
 *  - ひがたみち（`sokusen3`。48×32）: アシナミの 南。ひきしおで ひがたが 出る 浜の 道。北 → アシナミ、東 → ニイハリ。
 *    ニイハリ 側の さくは 入院の あと ひらく（mh_initiated。niihari.ts）。ひがたの 奥の 古い 箱は 夜の ひきしおだけ（依頼 Q28）。
 */
import type { MapDef, MapObj, Script } from '../../types';
import { item, person, prop, sign } from '../hatenashi/common';
import { Grid, smooth } from '../hatenashi/grid';
import { tideNow } from './events';
import { AF } from './flags';

// ------------------------------------------------------------ つつみみち
export const S2_EAST = { x: 39, y: 40 };
export const S2_WEST = { x: 0, y: 8 };

function tsutsumiTerrain(): string[] {
  const g = new Grid(40, 48, '.');
  g.paint(',', (x, y) => smooth(x, y, 5, 71) > 0.55);
  g.paint('"', (x, y) => smooth(x, y, 6, 72) > 0.6);
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, 39 - x, 47 - y);
    return d < 2 || (d < 3 && smooth(x, y, 3, 73) > 0.5);
  });
  // 北の 支流（いつも 水）と 川原
  g.paint('~', (x, y) => x >= 2 && x <= 37 && y >= 2 && y <= 4 + Math.round(smooth(x, 0, 5, 74) * 2));
  g.rect(2, 6, 34, 1, 's', '.,"');
  // 田んぼ（あぜで しきる。南西）
  g.rect(4, 14, 22, 28, '=');
  for (let py = 15; py < 40; py += 4) for (let px = 5; px < 24; px += 5) g.rect(px, py, 4, 3, (px + py) % 3 === 0 ? '~' : '"');
  // つつみの 上の 道（いつも 陸）: 東の 入口 → 北へ → 西
  g.path([[39, 40], [33, 40], [33, 18], [28, 18], [28, 8], [0, 8]], '=', 1);
  g.rect(37, 41, 3, 1, '=');
  // 道の まわりの 木は はらう
  const road: [number, number][] = [];
  for (let y = 0; y < 48; y++) for (let x = 0; x < 40; x++) if (g.get(x, y) === '=') road.push([x, y]);
  for (const [x, y] of road) for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) {
    const edge = Math.min(i, j, 39 - i, 47 - j);
    if (g.get(i, j) === 'T' && edge >= 2) g.set(i, j, ',');
  }
  // なおした つつみ（いしの かべ）
  g.rect(12, 7, 6, 1, 'o');
  g.rect(0, 7, 3, 3, ',').rect(0, 8, 3, 1, '=');
  g.rect(37, 39, 3, 3, ',').rect(37, 40, 3, 2, '=');
  return g.rows();
}

const S2 = 'sokusen2';

export const SOKUSEN2: MapDef = {
  id: 'sokusen2', name: '2ばん そくせん つつみみち', theme: 'field', bgm: 'mh_route_a', area: 'marsh',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night', 'evening'] }, { id: 'wind_plains', volume: 0.5 }],
  rows: tsutsumiTerrain(),
  objects: [
    sign(36, 38, '2ばん そくせん つつみみち\nひがし モトイ ・ にし アシナミしつげん'),
    sign(3, 10, 'この さき アシナミしつげん\nしおの みちひきに ちゅうい'),
    person(15, 9, 'worker', { id: 'levee_worker', facing: 'up', move: 'still', script: async (s) => {
      await s.say('この まえの おおあめで\nつつみが きれちまってな。', 'つつみの しょくにん');
      await s.say('いしを つんで なおした ところだ。\nもう とおれるぞ！', 'つつみの しょくにん');
      s.set(AF.levee);
    } }),
    prop('crate', 18, 9), prop('pickaxe_rack', 11, 9),
    person(30, 26, 'fisher', { when: { time: ['morning', 'evening'] }, text: 'しおが みちて くる じかんは\nかわの みずも ふえるんだ。' }),
    person(20, 12, 'oldwoman', { text: 'たんぼの みずは しつげんから\nひいてるのよ。 しおの めぐみね。' }),
    { kind: 'trainer', x: 22, y: 10, trainer: 'mh_s2_kawa', sprite: 'worker', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 9, y: 30, trainer: 'mh_s2_nae', sprite: 'girl', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 35, y: 28, trainer: 'mh_s2_iso', sprite: 'fisher', facing: 'left', sight: 1 },
    { kind: 'trainer', x: 29, y: 22, trainer: 'mh_s2_hotaru', sprite: 'mh_apprentice_f', facing: 'down', sight: 2 },
    item(S2, 1, 6, 44, 'drop_s', { count: 2 }),
    item(S2, 2, 24, 38, 'cure_psn'),
    item(S2, 3, 36, 12, 'capsule', { count: 2, hidden: true }),
    item(S2, 4, 14, 27, 'repel_s', { hidden: true }),
  ],
  warps: [
    { x: S2_EAST.x, y: S2_EAST.y, to: 'motoi', tx: 1, ty: 20, entry: 'from_sokusen2' },
    { x: S2_EAST.x, y: S2_EAST.y + 1, to: 'motoi', tx: 1, ty: 21, entry: 'from_sokusen2' },
    { x: S2_WEST.x, y: S2_WEST.y, to: 'ashinami', tx: 78, ty: 40, entry: 'from_sokusen2' },
  ],
  entries: {
    from_motoi: { x: 38, y: 40, facing: 'left' },
    from_ashinami: { x: 1, y: 8, facing: 'right' },
  },
  townMap: { x: 0.36, y: 0.58 },
  encounters: {
    grass: [
      { species: 'numapyon', min: 8, max: 11, weight: 25, time: ['morning', 'day'] },
      { species: 'mizugomori', min: 8, max: 11, weight: 20, time: ['morning', 'day', 'evening'] },
      { species: 'piichiku', min: 8, max: 10, weight: 15, time: ['morning', 'day'] },
      { species: 'zazenbo', min: 8, max: 11, weight: 12 },
      { species: 'horewan', min: 8, max: 11, weight: 10 },
      { species: 'komai', min: 9, max: 12, weight: 20, time: ['evening', 'night'] },
      { species: 'kosodoro', min: 9, max: 11, weight: 15, time: ['night'] },
      { species: 'umimou', min: 9, max: 12, weight: 15, weather: ['rain', 'storm'] },
    ],
    water: [
      { species: 'numapyon', min: 9, max: 12, weight: 40 },
      { species: 'umimou', min: 9, max: 12, weight: 35 },
      { species: 'tobiko', min: 9, max: 12, weight: 25 },
    ],
  },
};

// ------------------------------------------------------------ ひがたみち
export const S3_NORTH = { x: 24, y: 0 };
export const S3_EAST = { x: 47, y: 18 };
/** ひがたの 奥の 古い 箱（夜の ひきしお。依頼 Q28） */
export const OLD_BOX = { x: 6, y: 28 };

interface S3Terrain { rows: string[]; layer: string[] }

function hikataTerrain(): S3Terrain {
  const g = new Grid(48, 32, 's');
  const t = new Grid(48, 32, ' ');
  // 北の 湿原の ふち（あし）と 浜の 草
  g.paint('"', (x, y) => y < 10 && smooth(x, y, 5, 81) > 0.45);
  g.paint(',', (x, y) => y < 14 && smooth(x, y, 4, 82) > 0.6, 's');
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, 47 - x);
    return d < 2 || (y < 12 && d < 3 && smooth(x, y, 3, 83) > 0.5);
  });
  // 南の ひがた（ひきしおで 歩ける。みちしおで 浅い 水）と うみ
  g.rect(2, 20, 44, 12, 'g');
  t.rect(2, 20, 44, 12, 'f');
  g.paint('s', (x, y) => y >= 20 && smooth(x, y, 4, 84) > 0.6, 'g');
  // ひがたの みおすじ（ひきしおでも ふかい どろ）
  t.paint('c', (x, y) => y >= 22 && Math.abs(x - (16 + Math.round(Math.sin(y / 2) * 2))) <= 0 && y < 31);
  t.paint('c', (x, y) => y >= 24 && Math.abs(x - (33 + Math.round(Math.cos(y / 2) * 2))) <= 0 && y < 31);
  // みおすじの わたりの とびいし（いつも 歩ける）
  for (const [x, y] of [[16 + Math.round(Math.sin(13) * 2), 26], [33 + Math.round(Math.cos(14) * 2), 28]] as [number, number][]) { t.set(x, y, 's'); g.set(x, y, 's'); }
  // いちばん 南は いつも 海
  g.rect(0, 31, 48, 1, '~');
  t.rect(0, 31, 48, 1, ' ');
  // 道（いつも 陸）: 北の 湿原 → 浜 → 東の ニイハリ
  g.path([[24, 0], [24, 12], [30, 18], [47, 18]], '=', 1);
  g.rect(44, 19, 4, 1, '=');
  g.rect(22, 0, 5, 2, 's').rect(24, 0, 1, 2, '=');
  g.rect(44, 17, 4, 4, 's', 'T"').rect(44, 18, 4, 2, '=');
  // 道の まわりの 木は はらう
  for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) {
    if (g.get(x, y) !== '=') continue;
    for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (g.get(i, j) === 'T' && Math.min(i, 47 - i) >= 2) g.set(i, j, ',');
  }
  return { rows: g.rows(), layer: t.rows() };
}

const S3T = hikataTerrain();
const S3 = 'sokusen3';

/** ひがたの 奥の 古い 箱 */
const oldBoxScript: Script = async (s) => {
  if (s.flag(AF.oldBox)) { await s.say('からっぽの ふるい はこ。'); return; }
  await s.say('ひがたに うもれた\nふるい きの はこだ。');
  if (s.time() !== 'night') {
    await s.say('ふたが どろで かたまって\nびくとも しない。');
    await s.say('…… よるの つめたい どろなら\nはがれる かも しれない。');
    return;
  }
  await s.say('{player}は よるの どろを\nそっと はがした……。');
  s.sfx('confirm');
  await s.say('なかから ぼろぼろの\nちずの きれはしが でてきた！');
  await s.say('いまより しまの おおい うみ。\nひがしの はしに ×の しるしと\n「きざみぐい」の もじ。');
  await s.say('{player}は きれはしを\nそくずちょうに うつした。');
  s.set(AF.oldBox);
};

/** ふたご（たたかった あとは 話す 人に かわる。依頼 Q28 の 頼み手） */
const twinsTalk: Script = async (s) => {
  if (s.flag(AF.oldBox)) { await s.say('はこの なかみ、 なんだった？\nちず？ すごーい！', 'アサリ'); return; }
  await s.say('おおしおの よるは ひがたの\nいちばん おくまで あるけるの！', 'アサリ');
  await s.say('おくに ふるい はこが うまってるんだ。\nぼくたちじゃ あけられなかった。', 'シジミ');
};

function hikataObjects(): MapObj[] {
  return [
    sign(26, 3, '3ばん そくせん ひがたみち\nきた アシナミしつげん ・ ひがし ニイハリむら'),
    sign(43, 16, 'この さき ニイハリむら'),
    prop('crate', OLD_BOX.x, OLD_BOX.y, { script: oldBoxScript }),
    // しおひがりの ふたご（ダブル。たたかった あとは 話す 人に）
    { kind: 'trainer', x: 34, y: 16, trainer: 'mh_s3_twins', sprite: 'mh_clamdigger', facing: 'down', sight: 1, hideIf: 'trainer_mh_s3_twins' },
    { kind: 'trainer', x: 35, y: 16, trainer: 'mh_s3_twins', id: 'mh_s3_twins_2', sprite: 'boy', facing: 'down', sight: 1, hideIf: 'trainer_mh_s3_twins' },
    person(34, 16, 'girl', { id: 'twins_a', showIf: 'trainer_mh_s3_twins', script: twinsTalk }),
    person(35, 16, 'boy', { id: 'twins_b', showIf: 'trainer_mh_s3_twins', script: twinsTalk }),
    { kind: 'trainer', x: 12, y: 15, trainer: 'mh_s3_kaito', sprite: 'fisher', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 20, y: 6, trainer: 'mh_s3_hana', sprite: 'mh_apprentice_f', facing: 'right', sight: 2 },
    person(40, 21, 'swimmer_m', { when: { time: ['morning', 'day'] }, script: async (s) => {
      const t = await tideNow(s);
      if (t === 'high') await s.say('みちしおの あいだは\nひがたが うみに なる。 およぎ ほうだい！', 'およぎて');
      else await s.say('ひきしおの あいだは\nひがたを あるいて どこまでも いける！', 'およぎて');
    } }),
    item(S3, 1, 22, 26, 'good_capsule', { hidden: true }),
    item(S3, 2, 40, 27, 'drop_m', { hidden: true }),
    item(S3, 3, 8, 13, 'cure_psn', { count: 2 }),
    // ひがたみちを ぬけた（つぎの 目あての おわり）
    { kind: 'trigger', x: 45, y: 17, w: 2, h: 4, hideIf: AF.south, script: async (s) => { s.set(AF.south); } },
  ];
}

export const SOKUSEN3: MapDef = {
  id: 'sokusen3', name: '3ばん そくせん ひがたみち', theme: 'beach', bgm: 'mh_route_a', area: 'marsh', battleBg: 'beach',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night'] }, { id: 'waves_shore', volume: 0.7 }],
  rows: S3T.rows,
  objects: hikataObjects(),
  tides: { layer: S3T.layer },
  warps: [
    { x: S3_NORTH.x, y: S3_NORTH.y, to: 'ashinami', tx: 40, ty: 70, entry: 'from_sokusen3' },
    { x: S3_EAST.x, y: S3_EAST.y, to: 'niihari', tx: 1, ty: 18, entry: 'from_sokusen3' },
    { x: S3_EAST.x, y: S3_EAST.y + 1, to: 'niihari', tx: 1, ty: 19, entry: 'from_sokusen3' },
  ],
  entries: {
    from_ashinami: { x: 24, y: 1, facing: 'down' },
    from_niihari: { x: 46, y: 18, facing: 'left' },
  },
  townMap: { x: 0.22, y: 0.82 },
  encounters: {
    grass: [
      { species: 'piichiku', min: 8, max: 11, weight: 20, time: ['morning', 'day'] },
      { species: 'numapyon', min: 8, max: 11, weight: 20 },
      { species: 'kayane', min: 8, max: 11, weight: 15, time: ['morning', 'day', 'evening'] },
      { species: 'komai', min: 9, max: 12, weight: 20, time: ['evening', 'night'] },
      { species: 'kosodoro', min: 9, max: 11, weight: 15, time: ['night'] },
      { species: 'umimou', min: 9, max: 12, weight: 15, weather: ['rain', 'storm'] },
    ],
    cave: [
      { species: 'shiomachi', min: 9, max: 12, weight: 40 },
      { species: 'yadomochi', min: 9, max: 12, weight: 25 },
      { species: 'tobiko', min: 9, max: 12, weight: 20 },
      { species: 'sansho_mihate', min: 10, max: 12, weight: 15, time: ['evening', 'night'] },
    ],
    water: [
      { species: 'tobiko', min: 9, max: 12, weight: 40 },
      { species: 'umimou', min: 9, max: 12, weight: 35 },
      { species: 'yadomochi', min: 10, max: 12, weight: 25 },
    ],
  },
};

