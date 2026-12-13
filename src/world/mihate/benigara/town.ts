/**
 * ベニガラまち（`benigara`。40×48。docs/v2/WORLD.md §4.6・STORY.md §3.9）と 家の 中。
 * あかい がけの 3 つの 段に 家が ならぶ 町。べにがら（あかい えのぐ）を ほって ねる。
 *  - したの 段: 谷からの 入口（西）・いこいの いえ・みせ・えのぐや・べにじいの ほしば
 *  - なかの 段: ハニの いえ・いえ・がけのぼりの こ（依頼 Q27）
 *  - うえの 段: がけのぼりの しれん（べにじいが みとめると ひらく。しるべいし 3 つも いる）
 *  - 試練の あと うえの 段の かいだんの 前: 道具の 届け（../toolDelivery.ts）
 */
import { pcScript, reliefScript, restScript } from '../../maps/common';
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST } from '../cast';
import { lines, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { toolDelivery } from '../toolDelivery';
import { BF, Q } from './flags';
import { HANI } from './events';

const W = 40;
const H = 48;
const M = 'benigara';
const BENIJII = 'べにじい';

/** 谷からの 入口（西）・試練の 入口 */
export const BG_WEST = { x: 0, y: 38 };
export const BG_TRIAL_DOOR = { x: 20, y: 8 };
/** 試練の 前の かいだん（ここを 下へ 歩くと 道具の 届け・上へ 歩くと 試練の しらべ） */
export const BG_GATE = { x: 20, y: 10 };

// ------------------------------------------------------------ 地形
function terrain(): string[] {
  const g = new Grid(W, H, 'g');
  g.paint('s', (x, y) => smooth(x, y, 5, 501) > 0.66);
  g.paint('"', (x, y) => smooth(x, y, 4, 502) > 0.76 && (x < 6 || x > 33));
  // まわりの がけ
  g.paint('X', (x, y) => x < 2 || x > W - 3 || y < 1 || y > H - 3 || (x > W - 4 && noise(x, y, 503) > 0.5));
  // 段の あいだの がけ（2 行）
  g.rect(0, 13, W, 2, 'X');
  g.rect(0, 28, W, 2, 'X');
  // かいだん
  g.rect(20, 13, 2, 2, '^');
  g.rect(10, 28, 2, 2, '^');
  g.rect(30, 28, 2, 2, '^');
  // うえの 段 → したの 段の 段差（ちかみち）
  g.rect(34, 28, 3, 1, 'g').rect(34, 29, 3, 1, 'v');
  // 道
  g.rect(0, BG_WEST.y, 3, 2, '=');
  g.path([[2, 38], [36, 38]], '=', 2);
  g.path([[10, 30], [10, 37]], '=', 2);
  g.path([[30, 30], [30, 37]], '=', 2);
  g.path([[10, 16], [10, 27]], '=', 2);
  g.path([[30, 16], [30, 27]], '=', 2);
  g.path([[10, 24], [31, 24]], '=', 2);
  g.path([[20, 15], [20, 24]], '=', 2);
  g.path([[20, 9], [20, 12]], '=', 2);
  g.path([[8, 11], [32, 11]], '=', 1);
  return g.rows();
}

// ------------------------------------------------------------ 人の 台本
/** べにじい（顔料の おやかた。依頼 Q25 べにの みちしるべ） */
const benijiiScript: Script = async (s) => {
  if (!s.flag(BF.asked)) {
    await s.say('…… なんじゃ、 そくずいんの\nみならい か。', BENIJII);
    await s.say('よそものの たすけは いらん。\nたにの ことは たにの もんで やる。', BENIJII);
    await s.say('…… と いいたい ところ じゃが。\nいまは ちと てが たりん。', BENIJII);
    await s.say('だれかが あかい つみいしを\nけたおして まわっておる。', BENIJII);
    await s.say('つみいしは たにの あんぜんな\nみちしるべ。 5つ ある。', BENIJII);
    await s.say('こうどうは がけくずれで うまって、\nほりてが とじこめられた。', BENIJII);
    await s.say('うえの ふちの しるべいしまで\nぬかれた そうじゃ。', BENIJII);
    await s.say('…… ハニの ばかは ひとりで\nとびだして いきおった。', BENIJII);
    await s.say('みならい。 ほんとうに ちずを\nかく きなら、 その あしで みせてみい。', BENIJII);
    s.set(BF.asked);
    await s.questStart(Q.q25);
    return;
  }
  if (s.flag(BF.trialOpen)) {
    if (s.flag(BF.trialDone)) await s.say('ハニの やつ、 まけて\nうれしそうに しておったわい。', BENIJII);
    else await s.say('しれんは うえの だんじゃ。\nハニが まっとる。', BENIJII);
    return;
  }
  const cairns = s.flag(BF.cairnsDone);
  const hani = s.flag(BF.haniBack);
  const stone = s.flag(BF.st1);
  if (!(cairns && hani && stone)) {
    await s.say('…… まだ おわっとらん。', BENIJII);
    if (!cairns) await s.say('あかい つみいしは 5つ。\nだんの あちこちに ある。', BENIJII);
    if (!hani) await s.say('こうどうの ほりてと ハニが\nまだ もどらん。', BENIJII);
    else if (!stone) await s.say('とりかえした しるべいしは\nうえの ふちの みはらしへ もどせ。', BENIJII);
    return;
  }
  await s.say('…… つみいしも、 しるべいしも、\nこうどうの ほりても……。', BENIJII);
  await s.say('ぜんぶ おまえが\nもどして くれたのか。', BENIJII);
  await s.say('わしは ながい こと「よそもの」\nと いうて きた。', BENIJII);
  await s.say('…… じゃが、 この たにを\nこんなに あるいた よそものは おらん。', BENIJII);
  await s.say('おまえの ちず、 たしかに\nたにの いろを して おる。', BENIJII);
  await s.say('うえの だんの しれんへ いけ。\nハニに いうて ある。', BENIJII);
  s.set(BF.trialOpen);
  if (s.quest(Q.q25) === 'done') await s.questClaim(Q.q25);
};

/** 試練の 前の かいだん: 上へ 歩くと しらべ、下へ（試練の あと）道具の 届け */
const gateScript: Script = async (s) => {
  const p = s.pos();
  if (p.facing === 'down') {
    if (s.flag(BF.trialDone) && !s.flag(BF.delivered)) await deliver(s);
    return;
  }
  if (!s.flag(BF.trialOpen)) {
    s.faceToPlayer('be_gate_deshi');
    await s.say('しれんは いま おやすみ。\nべにじいが ゆるさないと ひらかないの。', 'しるべの でし');
    await s.move('player', 'd');
    return;
  }
  if (!s.flag(BF.survey)) {
    s.faceToPlayer('be_gate_deshi');
    await s.say('あらまし図が まだ みたいだね。\nたにの しるべいしは 3つ だよ。', 'しるべの でし');
    await s.move('player', 'd');
  }
};

async function deliver(s: ScriptCtx): Promise<void> {
  await toolDelivery(s, {
    doneFlag: BF.delivered,
    hakobe: 'hakobe_bg',
    kei: 'kei_bg',
    afterNorikura: async (sc) => {
      await sc.say('いいなあ、 それ。 のりくらで\nがけも はしれたら いいのに！', HANI);
    },
    afterUkigu: async (sc) => {
      await sc.say('あめの ひの たにの かわ、\nそれで くだれるよ。 いかだで ね！', HANI);
    },
  });
}

/** ハニ（試練の あと 町に いる） */
const haniTownScript: Script = async (s) => {
  if (s.flag(BF.trialDone)) {
    await s.say('つぎは もっと たかい がけで\nしょうぶ しよ！', HANI);
    await s.say('…… いつか そらから たにを\nみて みたいな。', HANI);
    return;
  }
  await s.say('しれんの したく、 ばっちり！\nうえの だんで まってるからね！', HANI);
};

// ------------------------------------------------------------ 物
function objects(): MapObj[] {
  return [
    sign(4, 36, 'ベニガラまち\nべにの いろの まち'),
    // 試練の 入口の 前は かいだん（BG_GATE）からだけ 入れる（左は 看板・右は でし）
    sign(19, 9, 'がけのぼりの しれん\nしるべもり ハニ', { style: 'post' }),
    { kind: 'building', x: 16, y: 3, sprite: 'trial', to: 'trial_benigara', tx: 11, ty: 38 },
    // したの 段
    { kind: 'building', x: 13, y: 31, sprite: 'heal', to: 'benigara_heal', tx: 4, ty: 6 },
    { kind: 'building', x: 22, y: 32, sprite: 'shop', to: 'benigara_shop', tx: 4, ty: 6 },
    { kind: 'building', x: 25, y: 40, sprite: 'house_yellow', to: 'benigara_enogu', tx: 4, ty: 6 },
    sign(24, 43, 'えのぐや\nべにの いろ あります', { style: 'post' }),
    // べにじいの ほしば
    { kind: 'npc', id: 'benijii', x: 8, y: 42, sprite: 'oldman', facing: 'right', move: 'still', script: benijiiScript },
    prop('dye_cloth', 4, 41), prop('dye_cloth', 5, 41), prop('dye_cloth', 4, 44), prop('dye_cloth', 5, 44),
    prop('pigment_jar', 11, 41), prop('pigment_jar', 12, 41), prop('pigment_jar', 11, 44),
    prop('barrel', 14, 44), prop('crate', 15, 44),
    person(33, 41, 'worker', { script: async (s) => {
      if (s.flag(BF.minersSaved)) await s.say('こうどうが また ひらいた！\nあしたから しごとだ！', 'べにほり');
      else await s.say('こうどうが うまって\nしごとが できん……。', 'べにほり');
    } }),
    person(18, 41, 'woman', { move: 'wander', script: async (s) => {
      await s.say('ベニガラの あかは ちずの インクに\nなるのよ。 そくずいんにも おろしてるの。', 'まちの ひと');
    } }),
    person(6, 33, 'girl', { when: { time: ['night'] }, text: 'よるに なると こうどうの いしが\nぼうっと ひかるん だって。' }),
    prop('lantern', 8, 37), prop('lantern', 32, 37), prop('lantern', 19, 23), prop('lantern', 14, 10),
    // なかの 段
    { kind: 'building', x: 4, y: 17, sprite: 'house_red', to: 'benigara_hani', tx: 4, ty: 6 },
    { kind: 'building', x: 25, y: 17, sprite: 'house_blue', to: 'benigara_house1', tx: 4, ty: 6 },
    { kind: 'npc', id: 'climbkid', x: 34, y: 23, sprite: 'boy', facing: 'left', move: 'look',
      text: 'おおきく なったら ハニみたいに\nがけを のぼるんだ！' },
    person(15, 20, 'oldwoman', { script: async (s) => {
      await s.say('この まちは ぜんぶ がけの うえ。\nあしこしが つよく なるよ。', 'おばあさん');
    } }),
    prop('dye_cloth', 15, 17), prop('dye_cloth', 16, 17), prop('pigment_jar', 35, 18),
    // うえの 段
    { kind: 'npc', id: 'hani_town', x: 24, y: 9, sprite: 'girl', facing: 'down', move: 'look', showIf: BF.haniBack, script: haniTownScript },
    { kind: 'npc', id: 'be_gate_deshi', x: 21, y: 9, sprite: 'ace_m', facing: 'left', move: 'still', script: async (s) => {
      if (!s.flag(BF.trialOpen)) await s.say('しれんは いま おやすみ。\nべにじいが ゆるさないと ひらかないの。', 'しるべの でし');
      else if (!s.flag(BF.survey)) await s.say('あらまし図が まだ みたいだね。\nたにの しるべいしは 3つ だよ。', 'しるべの でし');
      else await s.say('どうぞ！\nてっぺんで ハニが まってるよ。', 'しるべの でし');
    } },
    { kind: 'trigger', x: BG_GATE.x, y: BG_GATE.y, w: 1, h: 1, script: gateScript },
    sign(6, 4, 'みはらしだい。\nあかい たにが まるごと みえる。', { style: 'none' }),
    prop('bench', 7, 6, { solid: false }), prop('bench', 30, 6, { solid: false }),
    // 道具の 届けの 人（ふだんは いない）
    { kind: 'npc', id: 'hakobe_bg', x: 20, y: 11, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_be_never' },
    { kind: 'npc', id: 'kei_bg', x: 21, y: 11, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_be_never' },
  ];
}

export const BENIGARA: MapDef = {
  id: M, name: 'ベニガラまち', theme: 'canyon', area: 'canyon',
  bgm: 'mh_wadachi', // TODO(bgm): mh_benigara
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'wind_plains', volume: 0.4 }],
  rows: terrain(),
  objects: objects(),
  warps: [
    { x: BG_WEST.x, y: BG_WEST.y, to: 'benigara_dani', tx: 62, ty: 36, entry: 'from_benigara' },
    { x: BG_WEST.x, y: BG_WEST.y + 1, to: 'benigara_dani', tx: 62, ty: 37, entry: 'from_benigara' },
  ],
  entries: {
    from_dani: { x: 1, y: 38, facing: 'right' },
    from_trial: { x: BG_TRIAL_DOOR.x, y: BG_TRIAL_DOOR.y + 1, facing: 'down' },
  },
  fly: { x: 12, y: 38 },
  townMap: { x: 0.56, y: 0.8 },
};

// ------------------------------------------------------------ 家の 中
/** 家の 中（10×8。出口の マットは (4, 6)。外は 扉の 1 つ 下） */
function room(id: string, name: string, door: { x: number; y: number }, objs: MapObj[], bgm = 'mh_home'): MapDef {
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
    warps: [{ x: 4, y: 6, to: M, tx: door.x, ty: door.y + 1, facing: 'down' }],
  };
}

/** 建物の 扉（BUILDINGS の door）の マス */
const DOOR = {
  heal: { x: 16, y: 35 },
  shop: { x: 24, y: 35 },
  enogu: { x: 27, y: 43 },
  hani: { x: 6, y: 20 },
  house1: { x: 27, y: 20 },
};

const healScript: Script = async (s) => {
  await s.say('いこいの いえへ ようこそ。\nモンスターを やすませますか？', 'うけつけ');
  if (!(await s.yesno('モンスターを やすませますか？'))) { await s.say('また いつでも どうぞ。', 'うけつけ'); return; }
  await s.heal();
  await s.say('はい、 げんきいっぱい！\nがけに きを つけてね。', 'うけつけ');
  await reliefScript(s);
};

const shopScript: Script = async (s) => {
  await s.say('いらっしゃい！\nたにの みせ だよ！', 'てんいん');
  const list = ['capsule', 'drop_s', 'cure_psn', 'cure_par', 'cure_slp', 'repel_s', 'return_thread'];
  if (s.badges() >= 1) list.push('good_capsule', 'drop_m');
  await s.shop(list);
};

export const BENIGARA_ROOMS: MapDef[] = [
  room('benigara_heal', 'いこいの いえ', DOOR.heal, [
    { kind: 'npc', id: 'bg_nurse', x: 4, y: 2, sprite: 'nurse', facing: 'down', move: 'still', script: healScript },
    prop('bed', 7, 2, { script: async (s) => {
      await s.say('かたい けど よく ねむれる ベッド。');
      if (await s.yesno('やすみますか？')) await restScript(s);
    } }),
    prop('pc_terminal', 1, 2, { script: pcScript }),
    prop('plant', 8, 5),
  ], 'heal'),
  room('benigara_shop', 'たにの みせ', DOOR.shop, [
    { kind: 'npc', id: 'bg_clerk', x: 2, y: 2, sprite: 'clerk', facing: 'down', move: 'still', script: shopScript },
    prop('shelf_goods', 5, 2), prop('shelf_goods', 6, 2), prop('crate', 8, 2), prop('barrel', 8, 4),
  ], 'shop'),
  room('benigara_enogu', 'えのぐや', DOOR.enogu, [
    { kind: 'npc', id: 'enoguya', x: 4, y: 2, sprite: 'woman', facing: 'down', move: 'still',
      text: 'いらっしゃい。 べにの いろは\nいかが？ ちずの インクにも なるのよ。' },
    prop('pigment_jar', 1, 2), prop('pigment_jar', 2, 2), prop('pigment_jar', 7, 2), prop('pigment_jar', 8, 2),
    prop('table', 6, 4),
    sign(5, 2, 'あか・しゅ・べんがら・たいしゃ。\nおなじ あかでも いろいろ ある。', { style: 'none' }),
  ]),
  room('benigara_hani', 'ハニの いえ', DOOR.hani, [
    prop('desk', 6, 2, { script: async (s) => {
      await s.say('がけの スケッチが たくさん。\nてっぺんに ○が つけて ある。');
    } }),
    prop('bed', 1, 2),
    sign(4, 2, 'かべに はった え。\nそらの うえから みた たにの え。', { style: 'none' }),
    person(7, 4, 'oldwoman', { facing: 'left', script: async (s) => {
      await lines(s, 'ハニの おばあさん', [
        'ハニと じいさんは けんか ばかり。\nにた もの どうし なのよ。',
        'じいさんも むかしは がけを\nすでで のぼって いたんだから。',
      ]);
    } }),
  ]),
  room('benigara_house1', 'ベニガラの いえ', DOOR.house1, [
    person(2, 4, 'man', { facing: 'right', script: async (s) => {
      await s.say('むかし そくずたいが この たにで\nあかい インクを たくさん かって いった。', 'おじさん');
      await s.say('そらの ちずを かくんだ って\nいってた そうだ。 へんな はなしだよな。', 'おじさん');
    } }),
    person(6, 3, 'girl', { facing: 'left', text: 'あめの ひは たにに たきが\nできるの。 すっごく きれい！' }),
    prop('table', 4, 3),
  ]),
];
