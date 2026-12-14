/**
 * ソラツギ地方（何年も あと）。docs/v2/STORY.md §2.8・§5.7 Z3、WORLD.md §4.16。
 * 雲の通い路の さきの あたらしい 入口「そらの みなと」と、体験版の アマツシマ・てんの はし・ルーンの さいだん・
 * てんくうの とうの おくじょう を 何年も あとの すがたで おく（id は sg_ の 頭。体験版の マップは そのままに のこす）。
 *  sora_no_minato（新）: 北 → 空路の門、西 → アマツシマの 東、そらの ふね（モトイ・てんそくの とう へ いつでも かえれる）
 *  sg_amatsushima: 北東に きょうどう けんきゅうじょ（ツクモはかせ）・しれんの やかた（おさななじみ）・てんくうの とう（そらの おうじゃ）。
 *    西の はしから バトル施設「かざしるべの やかた」の 写し（sg_kazashirube・_lobby・_hall。src/world/maps/facility.ts の facilityMaps）。
 *    ロビーに「ミハテの ルール」の うけつけ（ミハテ図鑑の 種族だけ。src/game/facility.ts の FACILITY_RULES_MIHATE）
 *  sg_sky_bridge → sg_ruins_3f: だいいせきを なおす ユウナギ（あんないにん）。下の かいは なおして いる さいちゅう
 * 曲と 地形は 体験版の もの（体験版の 曲 island・sky・ruins・lab・trial・tower）。
 */
import { ENC } from '../../maps/ch3_enc';
import { RUINS_MAPS } from '../../maps/ch3_ruins';
import { SKY_MAPS } from '../../maps/ch3_sky';
import { TOWER_MAPS } from '../../maps/ch3_tower';
import { HEAL_ENTRY, healHouse, SHOP_ENTRY, shopHouse } from '../../maps/common';
import { facilityMaps } from '../../maps/facility';
import type { MapDef, MapObj } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import {
  friendScript, lettersText, minatoArriveScript, oujaScript, porterScript, skyShipScript, tsukumoScript, yunagiScript,
} from './events';
import { MINATO_GROUND, MINATO_LOOK, minatoScenery } from './look';

/** 体験版の 曲を つかう マップ（tests/mihateMaps.test.ts の 曲の きまりの のぞき） */
export const SORATSUGI_SIDE_MAPS = [
  'sora_no_minato', 'sg_amatsushima', 'sg_amatsushima_lab', 'sg_trial_hall', 'sg_sky_tower_top', 'sg_sky_bridge', 'sg_ruins_3f',
  'sg_kazashirube', 'sg_kazashirube_lobby', 'sg_kazashirube_hall',
] as const;

/** 体験版の マップ（地形と 置き物を うつす） */
function trial(id: string): MapDef {
  const m = [...SKY_MAPS, ...RUINS_MAPS, ...TOWER_MAPS].find((x) => x.id === id);
  if (!m) throw new Error(`体験版の マップ ${id} が ない`);
  return m;
}
/** 体験版の 置き物（できごとの ない もの）だけ */
function plainDecor(id: string, skip: (o: MapObj) => boolean = () => false): MapObj[] {
  return (trial(id).objects ?? []).filter((o) => o.kind === 'decor' && !o.script && !o.showIf && !o.hideIf && !skip(o));
}

const LOCKED = 'カギが かかっている。\nるすの ようだ。';
const DAY = ['morning', 'day'] as const;

// ------------------------------------------------------------ そらの みなと
const MW = 34;
const MH = 24;
/** 着く ところ（雲の通い路から）・西の 出口 */
export const MINATO_ROAD = { x: 14, y: 1 };
export const MINATO_WEST = { x: 0, y: 12 };
const ROWS_MINATO = (() => {
  const g = new Grid(MW, MH, 'C');
  g.rect(2, 3, 26, 18, '.');
  // ふちを すこし 雲に
  for (const [x, y] of [[2, 3], [27, 3], [2, 20], [27, 20], [3, 20], [26, 20], [2, 4], [27, 19]] as [number, number][]) g.set(x, y, 'C');
  // 雲の通い路の はし（北）と 西の 道・ふねの のりば（東）
  g.rect(MINATO_ROAD.x, 0, 1, 4, 'p');
  g.path([[MINATO_ROAD.x, 4], [MINATO_ROAD.x, MINATO_WEST.y], [MINATO_WEST.x, MINATO_WEST.y]], '=', 1);
  g.path([[MINATO_ROAD.x, MINATO_WEST.y], [24, MINATO_WEST.y]], '=', 1);
  g.rect(24, 11, 6, 3, 'p');
  // くさむら（ミハテから わたって きた モンスター）
  g.rect(4, 15, 8, 4, '"').rect(18, 16, 7, 3, '"');
  return g.rows();
})();
const OBJ_MINATO: MapObj[] = [
  sign(MINATO_ROAD.x + 1, 4, 'そらの みなと\n↑ くもの かよいじ ／ ← アマツシマ', { style: 'post' }),
  { kind: 'npc', id: 'pg_porter', x: 16, y: 5, sprite: 'sailor', facing: 'left', move: 'look', script: porterScript },
  prop('sky_ship', 30, 9, { w: 4, h: 5, solid: false, script: skyShipScript }),
  { kind: 'npc', x: 27, y: 11, sprite: 'sailor', facing: 'down', move: 'still', script: skyShipScript },
  sign(26, 14, 'そらの ふね のりば\nミハテ モトイ・てんそくの とう ゆき', { style: 'post' }),
  prop('crate', 22, 9), prop('crate', 23, 9), prop('barrel', 21, 9), prop('anchor', 25, 15),
  prop('lamp', 13, 3), prop('lamp', 15, 3), prop('bench', 8, 9), prop('bench', 9, 9),
  { kind: 'npc', x: 6, y: 7, sprite: 'nurse', facing: 'down', move: 'still', script: async (s) => {
    await s.say('みなとの いこいば です。\nながい たびで つかれたでしょう。', 'みなとの かかりの ひと');
    if (await s.yesno('モンスターを やすませますか？')) {
      await s.heal();
      await s.say('いってらっしゃいませ！', 'みなとの かかりの ひと');
    }
  } },
  { kind: 'npc', x: 9, y: 13, sprite: 'boy', facing: 'down', move: 'wander', text: 'くさむらに みたことない モンスターが\nいるんだ！ くもの むこうから きたって！' },
  { kind: 'npc', x: 20, y: 6, sprite: 'scientist', facing: 'down', move: 'look', script: async (s) => {
    await s.say('ミハテの そくずいんから きた\nけんきゅういん です。', 'けんきゅういん');
    await s.say('ナガメさんの てがみ、 いつも\nはかせが たのしみに して いますよ。', 'けんきゅういん');
  } },
  item('sora_no_minato', 1, 3, 18, 'rune_capsule', { count: 3 }),
  item('sora_no_minato', 2, 26, 4, 'pp_all', { hidden: true }),
];
export const SORA_NO_MINATO: MapDef = {
  id: 'sora_no_minato', name: 'そらの みなと', theme: 'sky', battleBg: 'sky', bgm: 'island',
  ambience: { id: 'wind_plains', volume: 0.4 },
  rows: ROWS_MINATO,
  objects: OBJ_MINATO,
  groundTex: MINATO_GROUND,
  look: MINATO_LOOK,
  scenery: minatoScenery({ x: MINATO_ROAD.x, y: MINATO_WEST.y }),
  onEnter: minatoArriveScript,
  warps: [
    { x: MINATO_ROAD.x, y: 0, to: 'kayoiji_gate', tx: 12, ty: 1, entry: 'from_minato' },
    { x: MINATO_WEST.x, y: MINATO_WEST.y, to: 'sg_amatsushima', tx: 42, ty: 13, entry: 'from_minato' },
  ],
  entries: {
    from_road: { x: MINATO_ROAD.x, y: MINATO_ROAD.y, facing: 'down' },
    from_amatsushima: { x: MINATO_WEST.x + 1, y: MINATO_WEST.y, facing: 'right' },
  },
  encounters: {
    grass: [
      { species: 'hitsujigumo', min: 66, max: 70, weight: 20 },
      { species: 'sorautai', min: 66, max: 70, weight: 14, time: [...DAY] },
      { species: 'hakuunseki', min: 66, max: 70, weight: 14 },
      { species: 'kazebukuro_mihate', min: 66, max: 70, weight: 14 },
      { species: 'hagoromo', min: 66, max: 69, weight: 12, time: [...DAY] },
      { species: 'kiraboshi', min: 67, max: 70, weight: 12, time: ['evening', 'night'] },
      { species: 'ayatori_mihate', min: 67, max: 70, weight: 8, weather: ['storm', 'cloudy'] },
      { species: 'fuusha', min: 67, max: 71, weight: 6, weather: ['storm'] },
    ],
  },
};

// ------------------------------------------------------------ アマツシマ（何年も あと）
/** きょうどう けんきゅうじょ（北東の くさむらの あと） */
export const LAB = { x: 31, y: 3 };
export const LAB_DOOR = { x: LAB.x + 3, y: LAB.y + 4 };
const ROWS_AMATSU = (() => {
  const g = trial('amatsushima').rows.map((r) => [...r]);
  // 北東の くさむらを ならして けんきゅうじょを たてる
  for (let y = 3; y <= 9; y++) for (let x = 30; x <= 40; x++) if (g[y][x] === '"') g[y][x] = '.';
  for (let y = LAB_DOOR.y + 1; y <= 10; y++) g[y][LAB_DOOR.x] = 'p';
  return g.map((r) => r.join(''));
})();
const AMATSU_DECOR = plainDecor('amatsushima');
const OBJ_AMATSU: MapObj[] = [
  { kind: 'building', x: 18, y: 2, sprite: 'tower', to: 'sg_sky_tower_top', tx: 8, ty: 11 },
  { kind: 'building', x: 5, y: 12, sprite: 'trial', to: 'sg_trial_hall', tx: 6, ty: 10 },
  { kind: 'building', x: 13, y: 28, sprite: 'heal', to: 'sg_amatsushima_heal', ...HEAL_ENTRY },
  { kind: 'building', x: 30, y: 23, sprite: 'shop', to: 'sg_amatsushima_shop', ...SHOP_ENTRY },
  { kind: 'building', x: 5, y: 21, sprite: 'house_blue', locked: LOCKED },
  { kind: 'building', x: 31, y: 15, sprite: 'house_green', locked: LOCKED },
  { kind: 'building', x: 24, y: 32, sprite: 'house_yellow', locked: LOCKED },
  { kind: 'building', x: LAB.x, y: LAB.y, sprite: 'lab', to: 'sg_amatsushima_lab', tx: 6, ty: 8 },
  ...AMATSU_DECOR,
  { kind: 'sign', x: 19, y: 35, style: 'post', text: 'そらの みやこ アマツシマ\nくもの うえの ちいさな まち' },
  { kind: 'sign', x: 14, y: 17, style: 'post', text: 'しれんの やかた\nあたらしい しれんの ぬしが まつ' },
  { kind: 'sign', x: 24, y: 10, style: 'board', text: 'てんくうの とう\nいただきに そらの おうじゃが まつ' },
  { kind: 'sign', x: 35, y: 12, style: 'post', text: '→ そらの みなと\nくもの かよいじ・そらの ふね' },
  { kind: 'sign', x: LAB_DOOR.x + 2, y: LAB_DOOR.y + 2, style: 'post', text: 'ソラツギ・ミハテ\nきょうどう けんきゅうじょ' },
  // 人（何年も あと）
  { kind: 'npc', x: 18, y: 36, sprite: 'woman', facing: 'right', move: 'look', script: async (s) => {
    await s.say('ようこそ アマツシマへ！ ひがしの\nそらの みなとから きたの？', 'あんないにん');
    await s.say('くもの みちが つながって\nまちじゅう おおさわぎ なのよ。', 'あんないにん');
  } },
  { kind: 'npc', x: 17, y: 21, sprite: 'oldman', facing: 'down', move: 'look', script: async (s) => {
    await s.say('むかし この しまに ちいさな\nトレーナーが のぼって きてな。', 'おじいさん');
    await s.say('いまでは てんくうの とうの うえで\nそらの おうじゃを つとめて おる。', 'おじいさん');
  } },
  { kind: 'npc', x: 25, y: 21, sprite: 'girl', facing: 'down', move: 'wander', text: 'ミハテの モンスター みた？\nふわふわの ひつじ みたいな こ！' },
  { kind: 'npc', x: 11, y: 26, sprite: 'boy', facing: 'right', move: 'wander', text: 'おうじゃさまの さいしょの あいぼう、\nいまも いっしょ なんだって！' },
  { kind: 'npc', x: 29, y: 13, sprite: 'man', facing: 'down', move: 'look', text: 'てんの はしも すっかり なおった。\nしたの せかいとも いききが ふえたよ。' },
  // にしの はしの バトル施設（「ミハテの ルール」の へやが ふえた。docs/v2/STORY.md §5.7）
  { kind: 'sign', x: 3, y: 18, style: 'post', text: '← かざしるべの やかた\n「ミハテの ルール」の へや できました！' },
  item('sg_amatsushima', 1, 38, 8, 'grow_candy'),
];
export const SG_AMATSUSHIMA: MapDef = {
  id: 'sg_amatsushima', name: 'アマツシマ', theme: 'sky', bgm: 'island',
  rows: ROWS_AMATSU,
  objects: OBJ_AMATSU,
  warps: [
    ...[20, 21, 22].map((x) => ({ x, y: 39, to: 'sg_sky_bridge', tx: 12 + (x - 20), ty: 1, facing: 'down' as const })),
    { x: 43, y: 13, to: 'sora_no_minato', tx: 1, ty: 12, entry: 'from_amatsushima' },
    { x: 0, y: 19, to: 'sg_kazashirube', tx: 22, ty: 11, facing: 'left' },
  ],
  entries: {
    from_minato: { x: 42, y: 13, facing: 'left' },
  },
  encounters: {
    grass: [
      ...(ENC.amatsushima.grass ?? []),
      { species: 'hitsujigumo', min: 66, max: 69, weight: 6 },
      { species: 'sorautai', min: 66, max: 69, weight: 4, time: [...DAY] },
    ],
  },
};

const SG_AMATSU_ROOMS: MapDef[] = [
  healHouse('sg_amatsushima_heal', 'アマツシマの いこいのいえ', { to: 'sg_amatsushima', x: 16, y: 33 }, [
    { kind: 'npc', x: 8, y: 5, sprite: 'oldwoman', facing: 'left', move: 'look', text: 'ミハテの ひとも おなじ あじの\nおちゃを のむのかねえ。' },
  ]),
  shopHouse('sg_amatsushima_shop', 'アマツシマの よろずや', { to: 'sg_amatsushima', x: 32, y: 27 },
    ['high_capsule', 'quick_capsule', 'timer_capsule', 'rune_capsule', 'drop_l', 'drop_max', 'drop_all', 'cure_all', 'revive', 'revive_max', 'pp_drop', 'repel_l']),
];

// ------------------------------------------------------------ きょうどう けんきゅうじょ
const LAB_IN: MapDef = {
  id: 'sg_amatsushima_lab', name: 'きょうどう けんきゅうじょ', theme: 'indoor', bgm: 'lab', indoor: true,
  rows: [
    '|||||||||||||',
    '|||||||||||||',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '||||||m||||||',
  ],
  objects: [
    prop('machine', 1, 2, { text: 'ルーンを よみとる きかい。\nミハテの しるべいしの かけらが のっている。' }),
    prop('machine', 2, 2),
    prop('bookshelf', 4, 2, { text: '『ミハテの いきもの ずかん（ナガメ ちょ）』\nふせんが いっぱい はって ある。' }),
    prop('bookshelf', 5, 2),
    prop('bookshelf', 9, 2),
    prop('bookshelf', 10, 2),
    prop('pc', 11, 2, { script: async (s) => { s.sfx('pc'); await s.say('{player}は パソコンの スイッチを いれた！'); await s.pc(); } }),
    prop('desk', 8, 5, { text: lettersText }),
    prop('table', 4, 5, { text: 'ミハテの ちずと ソラツギの ちずが\nならべて ひろげて ある。' }),
    prop('plant', 1, 8), prop('plant', 11, 8),
    { kind: 'npc', id: 'tsukumo', x: 6, y: 3, sprite: 'tsukumo', facing: 'down', move: 'still', script: tsukumoScript },
    { kind: 'npc', x: 3, y: 7, sprite: 'scientist', facing: 'right', move: 'wander',
      text: 'はかせと ナガメさんの てがみ、\nもう なんびゃく つうに なるかな。' },
  ],
  warps: [{ x: 6, y: 9, to: 'sg_amatsushima', tx: LAB_DOOR.x, ty: LAB_DOOR.y + 1, facing: 'down' }],
};

// ------------------------------------------------------------ しれんの やかた（おさななじみ）
const TRIAL_HALL: MapDef = {
  id: 'sg_trial_hall', name: 'しれんの やかた', theme: 'indoor', bgm: 'trial', indoor: true, battleBg: 'sky',
  rows: [
    '|||||||||||||',
    '|||||||||||||',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '|ttttttttttt|',
    '||||||m||||||',
  ],
  objects: [
    { kind: 'npc', id: 'pg_friend', x: 6, y: 3, sprite: 'kai', facing: 'down', move: 'still', script: friendScript },
    prop('statue', 3, 2, { text: 'りゅうの ぞう。 ふるい しれんの\nぬしの なまえが きざまれている。' }),
    prop('statue', 9, 2, { text: 'あたらしい しれんの ぬしの なまえが\nきざまれて いる。' }),
    prop('lantern', 2, 6), prop('lantern', 10, 6),
    { kind: 'npc', x: 4, y: 9, sprite: 'mystic', facing: 'right', move: 'look', text: 'ぬしさまは まいにち とうの うえを\nみあげては しゅぎょう して いるの。' },
  ],
  warps: [{ x: 6, y: 11, to: 'sg_amatsushima', tx: 9, ty: 18, facing: 'down' }],
};

// ------------------------------------------------------------ てんくうの とう おくじょう（そらの おうじゃ）
const TOWER_TOP: MapDef = {
  id: 'sg_sky_tower_top', name: 'てんくうの とう おくじょう', theme: 'sky', bgm: 'tower', battleBg: 'sky',
  rows: trial('sky_tower_top').rows,
  objects: [
    ...plainDecor('sky_tower_top'),
    { kind: 'npc', id: 'pg_ouja', x: 8, y: 4, sprite: 'player', facing: 'down', move: 'still', script: oujaScript },
  ],
  warps: [{ x: 8, y: 12, to: 'sg_amatsushima', tx: 21, ty: 10, facing: 'down' }],
  entries: { from_town: { x: 8, y: 11, facing: 'up' } },
};

// ------------------------------------------------------------ てんの はし・ルーンの さいだん
const BRIDGE: MapDef = {
  id: 'sg_sky_bridge', name: 'てんの はし', theme: 'sky', bgm: 'sky',
  rows: trial('sky_bridge').rows,
  objects: [
    ...plainDecor('sky_bridge'),
    { kind: 'sign', x: 10, y: 45, style: 'post', text: 'てんの はし\n↑ アマツシマ ／ ↓ ルーンの さいだん' },
    { kind: 'npc', x: 16, y: 22, sprite: 'shrine', facing: 'right', move: 'still', script: async (s) => {
      await s.say('はしの なかほどの やすみば です。\nそらの かぜが つかれを はこびます。', 'そらの みこ');
      if (await s.yesno('モンスターを やすませますか？')) await s.heal();
    } },
    { kind: 'npc', x: 25, y: 9, sprite: 'boy', facing: 'left', move: 'wander', text: 'したの いせきに ユウナギって ひとが\nいるよ。 むかしは こわかったんだって。' },
  ],
  warps: [
    ...[12, 13, 14].map((x) => ({ x, y: 0, to: 'sg_amatsushima', tx: 20 + (x - 12), ty: 38, facing: 'up' as const })),
    { x: 12, y: 47, to: 'sg_ruins_3f', tx: 12, ty: 3, facing: 'down' },
  ],
  encounters: ENC.sky,
};

const RUINS_TOP: MapDef = {
  id: 'sg_ruins_3f', name: 'ルーンの さいだん', theme: 'ruins', bgm: 'ruins', battleBg: 'ruins', roofed: true,
  rows: trial('ruins_3f').rows,
  objects: [
    ...plainDecor('ruins_3f'),
    { kind: 'npc', id: 'pg_yunagi', x: 12, y: 7, sprite: 'yunagi', facing: 'down', move: 'look', script: yunagiScript },
    { kind: 'npc', x: 12, y: 18, sprite: 'worker', facing: 'up', move: 'still', text: 'したの かいは なおしている さいちゅう。\nあぶないから とおれないよ。' },
    prop('crate', 10, 18), prop('crate', 14, 18),
    { kind: 'sign', x: 12, y: 3, style: 'none', text: 'かいだんの むこうから そらの\nかぜが ふきこんで くる。' },
    item('sg_ruins_3f', 1, 21, 12, 'rune_capsule', { count: 3 }),
  ],
  warps: [{ x: 12, y: 2, to: 'sg_sky_bridge', tx: 12, ty: 46, facing: 'up' }],
};

/** バトル施設の 写し（こじまの 東の はしから アマツシマの にしの はしへ もどる） */
const FACILITY: MapDef[] = facilityMaps('sg_', { to: 'sg_amatsushima', x: 1, y: 19 }, true);

export const SORATSUGI_MAPS: MapDef[] = [SORA_NO_MINATO, SG_AMATSUSHIMA, ...SG_AMATSU_ROOMS, LAB_IN, TRIAL_HALL, TOWER_TOP, BRIDGE, RUINS_TOP, ...FACILITY];

