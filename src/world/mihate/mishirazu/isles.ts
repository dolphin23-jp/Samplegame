/**
 * ミシラズの うみの まわりの 小さな マップ（docs/v2/WORLD.md §4.13）。
 *  - mishirazu_umizoko「うみの そこ」: きりの おびの 下を くぐる ちかみち（もぐりめん）。しずんだ そくずたいの ふね
 *  - mishirazu_asa「あさの しま」（あさ・ひる）・mishirazu_yoru「よるの しま」（ゆうがた・よる）: うたの いし。
 *    よるの しまには そくずたいの ねぐらと 隊員 3 の にっし（伝承 21）
 *  - utsuroi_isle「うつろいじま」: クリア後（いまは はまだけ。いせきの とびらは とじて いる）
 *  - kiri_no_ne「きりの ね」: C9 の 場所（いまは かたち だけ。STORY.md §5.5）
 * ときの しまは 出口（ふなつき）に 時間の 条件が ない（窓が とじても かえれる）。
 */
import type { MapDef, Script } from '../../types';
import { item, person, prop, sign } from '../hatenashi/common';
import { Grid, noise } from '../hatenashi/grid';
import { AMB, AREA, BGM, BGM_NIGHT, BLACK_SAND, MAP } from './common';
import { LM, MI } from './flags';

// ------------------------------------------------------------ うみの そこ（もぐりめん）
function floorRows(): string[] {
  const g = new Grid(40, 14, 'X');
  g.rect(1, 2, 38, 10, 's');
  g.paint('X', (x, y) => (y === 2 || y === 11) && noise(x, y, 7311) > 0.5, 's');
  for (const [x, y] of [[8, 4], [12, 9], [27, 4], [31, 9], [16, 10], [23, 3]]) g.set(x, y, 'o');
  return g.rows();
}

const wreckScript: Script = async (s) => {
  await s.say('しずんだ ふね。 ふなべりに\nあおい ほしの しるしが ある……。');
  await s.say('むかしの そくずたいの ふね らしい。\nきりの なかで いわに ぶつかったのだろう。');
  s.set(MI.wreck);
  await s.landmark(LM.wreck);
};

export const MISHIRAZU_FLOOR: MapDef = {
  id: MAP.floor, name: 'ミシラズの うみの そこ', theme: 'fog_sea', bgm: 'mh_mystery', area: AREA, underwater: true, noRide: true,
  rows: floorRows(),
  objects: [
    prop('wreck', 18, 6, { w: 4, h: 2, script: wreckScript }),
    sign(5, 8, 'ひかりの さす ところで しらべると\nうきあがれる。', { style: 'post' }),
    item(MAP.floor, 1, 20, 9, 'revive_max'),
    item(MAP.floor, 2, 22, 5, 'pp_spring', { hidden: true }),
    prop('shell', 10, 7), prop('shell', 29, 6), prop('glow_moss', 14, 5, { solid: false }), prop('glow_moss', 33, 8, { solid: false }),
  ],
  entries: { from_e: { x: 36, y: 7, facing: 'left' }, from_w: { x: 3, y: 7, facing: 'right' } },
  dives: [
    { x: 36, y: 7, to: MAP.sea, entry: 'dive_e', up: true },
    { x: 3, y: 7, to: MAP.sea, entry: 'dive_w', up: true },
  ],
};

// ------------------------------------------------------------ ときの しま（あさ・よる）
/** 24×24 の しま（みなみに ふなつき。出口は (12, 23)、入口は (12, 21)） */
function isleRows(seed: number): Grid {
  const g = new Grid(24, 24, '~');
  g.ellipse(12, 11, 10, 9, 's');
  g.ellipse(12, 10, 8, 7, '.');
  g.paint('"', (x, y) => noise(Math.floor(x / 2), Math.floor(y / 2), seed) > 0.55, '.');
  g.paint('T', (x, y) => noise(x, y, seed + 1) > 0.86, '.');
  g.rect(11, 19, 3, 3, 's');
  g.rect(12, 21, 1, 3, 'b');
  g.rect(11, 2, 3, 2, '.');
  return g;
}

/** 置き物・人の マスの 木を どける */
function clearTrees(g: Grid, pts: [number, number][]): string[] {
  for (const [x, y] of pts) if (g.get(x, y) === 'T') g.set(x, y, '.');
  return g.rows();
}

/** うたの いし（ときの しまに ひとつずつ） */
function songScript(flag: string, lyric: string[], lm: string): Script {
  return async (s) => {
    await s.landmark(lm);
    if (s.flag(flag)) {
      await s.say('うたの いし。 なみの おとに まざって\nうたが かすかに きこえる。');
      return;
    }
    await s.say('なみの すじが ほられた まるい いし。\nてを あてると……');
    s.sfx('confirm');
    for (const l of lyric) await s.say(l);
    s.set(flag);
    const n = [MI.songAsa, MI.songYoru, MI.songKagami].filter((f) => s.flag(f)).length;
    await s.say(`なくした うたを ひとつ みつけた！\n（${n} / 3）`);
    if (n === 3 && !s.flag(MI.songsDone)) {
      s.set(MI.songsDone);
      await s.say('うたが 3つ そろった。\nオトギに しらせよう。');
    }
  };
}

const asaRows = (() => {
  const g = isleRows(7321);
  g.ellipse(17, 8, 2, 1.5, '~');
  return clearTrees(g, [[8, 9], [8, 10], [8, 11], [18, 12], [5, 12], [6, 5], [16, 17], [9, 9], [10, 9]]);
})();

export const MISHIRAZU_ASA: MapDef = {
  id: MAP.asa, name: 'あさの しま', theme: 'fog_sea', bgm: BGM, bgmNight: BGM_NIGHT, area: AREA, battleBg: 'beach',
  ambience: AMB,
  rows: asaRows,
  objects: [
    prop('song_stone', 12, 3, { script: songScript(MI.songAsa, [
      '「あさの きりは しろい ぬの」',
      '「みつけた こは つつんで かえせ」',
    ], LM.asa) }),
    sign(14, 19, 'あさの しま\nあさと ひるだけ きりから でる', { style: 'post' }),
    { kind: 'trainer', x: 8, y: 9, trainer: 'mh_mi_t_asa', sprite: 'lass', facing: 'right', sight: 3 },
    item(MAP.asa, 1, 18, 12, 'sun_stone'),
    item(MAP.asa, 2, 5, 12, 'timer_capsule', { hidden: true }),
    prop('lone_tree', 6, 5), prop('shell', 16, 17),
  ],
  rate: 1 / 10,
  encounters: { grass: [
    { species: 'moyamushi', min: 46, max: 49, weight: 40, time: ['morning'] },
    { species: 'moyamushi', min: 46, max: 49, weight: 15, time: ['day'] },
    { species: 'kokeshin', min: 46, max: 49, weight: 30 },
    { species: 'fuuriri', min: 47, max: 50, weight: 20 },
    { species: 'hanegai', min: 45, max: 47, weight: 15 },
  ] },
  warps: [{ x: 12, y: 23, to: MAP.sea, tx: 0, ty: 0, entry: 'from_asa' }],
  entries: { from_sea: { x: 12, y: 21, facing: 'up' } },
};

/** よるの しまの たいいんの にっし（伝承 21） */
const journalScript: Script = async (s) => {
  await s.say('いわの すきまに ふるい にっしが\nはさまって いる。 そくずたいの もの だ。');
  await s.say('『たいいん 3 の きろく』');
  await s.say('「たいちょうは きりの ぬし を\nおいはらえ と めいじた」');
  await s.say('「わたしたちは ぬしを\nいしで おった」');
  await s.say('…… その さきは しおで\nにじんで よめない。');
  s.set(MI.journal);
};

const yoruRows = (() => {
  const g = isleRows(7331);
  g.rect(15, 5, 4, 3, 'g');
  return clearTrees(g, [[7, 9], [8, 9], [9, 9], [10, 9], [4, 11], [19, 13], [9, 14], [16, 12], [6, 7]]);
})();

export const MISHIRAZU_YORU: MapDef = {
  id: MAP.yoru, name: 'よるの しま', theme: 'fog_sea', bgm: BGM_NIGHT, area: AREA, battleBg: 'beach',
  ambience: AMB,
  groundTex: BLACK_SAND,
  rows: yoruRows,
  objects: [
    prop('song_stone', 12, 3, { script: songScript(MI.songYoru, [
      '「よるの きりは くろい ぬの」',
      '「みつけないで と うたう こえ」',
    ], LM.yoru) }),
    sign(14, 19, 'よるの しま\nゆうがたと よるだけ きりから でる', { style: 'post' }),
    // そくずたいの ねぐら（伝承 21）
    prop('caravan_tent', 15, 5, { w: 2, text: 'やぶれた ふるい テント。\nあおい ほしの しるしが ぬいつけて ある。' }),
    prop('campfire', 17, 7, { solid: false }),
    prop('old_journal', 18, 6, { script: journalScript }),
    { kind: 'trainer', x: 7, y: 9, trainer: 'mh_mi_t_yoru', sprite: 'mystic', facing: 'right', sight: 3 },
    item(MAP.yoru, 1, 4, 11, 'moon_stone'),
    item(MAP.yoru, 2, 19, 13, 'dusk_capsule', { hidden: true }),
    prop('glow_moss', 9, 14, { solid: false }), prop('glow_moss', 16, 12, { solid: false }), prop('glow_moss', 6, 7, { solid: false }),
  ],
  rate: 1 / 10,
  encounters: { grass: [
    { species: 'kiriga', min: 47, max: 50, weight: 40, time: ['night'] },
    { species: 'tekage', min: 46, max: 49, weight: 35, time: ['evening'] },
    { species: 'kiriga', min: 47, max: 50, weight: 10, time: ['evening'] },
    { species: 'kageegitsune', min: 50, max: 52, weight: 10 },
    { species: 'kokeshin', min: 46, max: 49, weight: 20 },
    { species: 'minawa', min: 47, max: 50, weight: 15, weather: ['fog'] },
  ] },
  warps: [{ x: 12, y: 23, to: MAP.sea, tx: 0, ty: 0, entry: 'from_yoru' }],
  entries: { from_sea: { x: 12, y: 21, facing: 'up' } },
};

// ------------------------------------------------------------ うつろいじま（クリア後。いまは はまだけ）
const utsuroiRows = (() => {
  const g = new Grid(24, 24, '~');
  g.ellipse(12, 12, 10, 10, 's');
  g.ellipse(12, 10, 7, 6, 'g');
  g.rect(9, 2, 7, 5, 'X');
  g.rect(12, 21, 1, 3, 'b');
  return g.rows();
})();

export const UTSUROI_ISLE: MapDef = {
  id: MAP.utsuroi, name: 'うつろいじま', theme: 'fog_sea', bgm: 'mh_mystery', area: AREA, battleBg: 'beach',
  ambience: AMB,
  groundTex: BLACK_SAND,
  rows: utsuroiRows,
  objects: [
    prop('rock_arch', 12, 7, { text: 'ふるい いしの もん。 おくは\nきりで とじて いて すすめない。' }),
    sign(14, 18, 'うつろいじま\nうつろいの いせき（まだ ひらかない）', { style: 'post' }),
    prop('stone_tablet', 9, 9, { text: '「ときが うつろう ところ」と\nだけ よめる。' }),
  ],
  warps: [{ x: 12, y: 23, to: MAP.sea, tx: 0, ty: 0, entry: 'from_utsuroi' }],
  entries: { from_sea: { x: 12, y: 21, facing: 'up' } },
};

// ------------------------------------------------------------ きりの ね（C9。いまは かたち だけ）
const kiriRows = (() => {
  const g = new Grid(40, 48, 'X');
  g.ellipse(20, 26, 17, 21, '~');
  g.paint('o', (x, y) => noise(x, y, 7341) > 0.93, '~');
  g.rect(19, 40, 3, 8, 's');
  g.ellipse(20, 10, 7, 4, 's');
  g.path([[20, 40], [20, 14]], '~', 3);
  return g.rows();
})();

/** いしぶみ（伝承 23。C9 で ひらく） */
const tabletScript: Script = async (s) => {
  await s.say('おおきな いしぶみ。 きりに ぬれて\nもじが ひかって いる。');
  await s.say('「やぶれた そらを つつむ もの、\nここに ねむる」');
};

export const KIRI_NO_NE: MapDef = {
  id: MAP.kiri, name: 'きりの ね', theme: 'fog_sea', bgm: BGM_NIGHT, area: AREA, battleBg: 'sea', weather: 'fog',
  ambience: AMB,
  groundTex: BLACK_SAND,
  rows: kiriRows,
  objects: [
    prop('stone_tablet', 20, 8, { script: tabletScript }),
    prop('kiri_wall', 17, 9, { solid: false }), prop('kiri_wall', 23, 9, { solid: false }),
    person(19, 43, 'sailor', { text: 'ここから さきは きりの ぬしの ねどこ。\nいまは しずかに ねむって いる……。' }),
  ],
  warps: [
    { x: 20, y: 47, to: MAP.sea, tx: 0, ty: 0, entry: 'from_kiri_no_ne' },
    { x: 19, y: 47, to: MAP.sea, tx: 0, ty: 0, entry: 'from_kiri_no_ne' },
    { x: 21, y: 47, to: MAP.sea, tx: 0, ty: 0, entry: 'from_kiri_no_ne' },
  ],
  entries: { from_mishirazu: { x: 20, y: 45, facing: 'up' } },
};
