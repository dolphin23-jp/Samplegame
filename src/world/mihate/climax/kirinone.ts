/**
 * C9 きりの ね（`kiri_no_ne`。40×48。docs/v2/STORY.md §2.5・§5.5、WORLD.md §4.13）。霧の うみの まんなかの 霧の主の ねどこ。
 * ミシラズの うみの きたの はて（mh_noroshi_fog で ひらく 霧の かべ）から 入る。
 *  - みなみの ふなつき → まよい霧の あさせ（はりばこで ぬける。game/fog.ts）→ なかの こじま（ヨハク団の ぬりて 2 人）
 *    → はし → きたの しま（いわの わで かこまれ、はし から しか あがれない）
 *  - きたの しまの てまえで ハコベと タッグ（カスレ・ニジミ。mh_tag3_done）→ ニジミ「こんなの が みたかった わけじゃ ない」
 *    → ツヅリが きりぶえを こわす（mh_cl_flute_broken）→ 霧の主 ヒトヨジマ（つかまえられる。にげても まけても また いどめる）
 *  - しずめると（たおす か つかまえる）mh_kiri_calmed: 霧が ほどけ、トオミじまの 霧も ほどける。ノロシの 霧も はれる
 * 霧の主が しずまる まで 天気は ずっと 霧（入る たびに s.weather('fog')）。しずまった あとは まよい霧も きえる。
 */
import type { FogDef, MapDef, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { approach, item, person, prop } from '../hatenashi/common';
import { Grid, noise } from '../hatenashi/grid';
import { AMB, AREA, BLACK_SAND, MAP } from '../mishirazu/common';
import { CL, KIRI_LORD, KIRI_LORD_LEVEL, LMC } from './flags';

const W = 40;
const H = 48;
const M = MAP.kiri;
const NEVER = 'mh_cl_never';

/** まよい霧の あさせ（よこ いっぱい。うきぐで まわりこんでも まよう） */
export const KIRI_FOG = { x: 0, y: 24, w: W, h: 16 } as const;
export const KIRI_FOG_START = { x: 20, y: 39 } as const;
export const KIRI_FOG_ROUTE = 'uuuu' + 'llllll' + 'uuuu' + 'rrrrrrrrrr' + 'uuu' + 'llll' + 'uuuu';
/** タッグの はじまる 列（きたの しまの いりぐち） */
export const TAG_ROW = { x: 16, y: 11, w: 9, h: 1 } as const;
/** 霧の主の いる ところ */
export const NUSHI = { x: 20, y: 4 } as const;

function routeTiles(): [number, number][] {
  const out: [number, number][] = [[KIRI_FOG_START.x, KIRI_FOG_START.y]];
  let [x, y] = [KIRI_FOG_START.x, KIRI_FOG_START.y];
  for (const c of KIRI_FOG_ROUTE) {
    if (c === 'u') y--; else if (c === 'd') y++; else if (c === 'l') x--; else x++;
    out.push([x, y]);
  }
  return out;
}

function terrain(): string[] {
  const g = new Grid(W, H, 'X');
  g.ellipse(20, 25, 19, 23, '~');
  // まよい霧の あさせ（くろい すなの ひろい あさせ。いわが ちらばる）
  g.ellipse(20, 31.5, 16, 8.5, 's', '~');
  g.paint('o', (x, y) => y >= KIRI_FOG.y && y < KIRI_FOG.y + KIRI_FOG.h && noise(x, y, 7342) > 0.86, 's');
  for (const [x, y] of routeTiles()) g.set(x, y, 's');
  // ふなつき（みなみ）
  g.rect(17, 40, 7, 8, 's');
  g.rect(16, 46, 1, 2, 'o').rect(24, 46, 1, 2, 'o');
  // なかの こじま（ぬりて 2 人）
  g.ellipse(20, 19.5, 8, 3.5, 's', '~');
  g.ellipse(14, 18, 3, 1.5, '"', 's');
  g.ellipse(26, 21, 3, 1.5, '"', 's');
  g.rect(20, 16, 1, 8, 's');
  // きたの しま（いわの わで かこむ。はし から しか あがれない）
  g.ellipse(20, 7, 12, 6.5, 'o', '~');
  g.ellipse(20, 7, 11, 5.5, 's');
  g.ellipse(13, 8, 2.5, 2, '"', 's');
  g.ellipse(27, 8, 2.5, 2, '"', 's');
  // はし（こじま → きたの しま）
  g.rect(20, 13, 1, 3, 'b');
  g.set(20, 12, 's');
  return g.rows();
}

const FOGS: FogDef[] = [{
  ...KIRI_FOG, start: KIRI_FOG_START, route: KIRI_FOG_ROUTE, slack: 0,
  back: { x: 20, y: 40, facing: 'up' }, back2: { x: 20, y: 22, facing: 'down' }, needle: 'harikobako',
  hideIf: CL.kiriCalmed,
  lost: ['…… きりの なかで ぐるりと まわり、\nもとの ところに もどされた。'],
  first: { flag: CL.kiriFog, text: ['ぬしの きりは ふかい。\nはりばこの はりだけが たよりだ。'] },
}];

// ------------------------------------------------------------ 入った とき
const enterScene = async (s: ScriptCtx): Promise<void> => {
  await approach(s, 'hakobe_kn', 3, ['up', 'left', 'right']);
  await talk(s, 'hakobe', 'しんぱい', 'ここが きりの ね……。\nなにも みえないね。');
  await approach(s, 'tsuzuri_kn', 3, ['right', 'left', 'up']);
  await talk(s, 'tsuzuri', 'まじめ', 'きたの しまに ふえの おとが する。\nカスレは そこ。');
  await talk(s, 'tsuzuri', 'きめたかお', 'あさせの きりは まよいぎり。\nはりばこの はりを みて。');
  await talk(s, 'hakobe', 'きりっ', 'わたしたちは さきに\nようすを みて くるね！');
  s.set(CL.kiriEnter);
  await s.fadeOut(12);
  s.hide('hakobe_kn');
  s.hide('tsuzuri_kn');
  await s.fadeIn(12);
};

const onEnter: Script = async (s) => {
  if (!s.flag(CL.kiriCalmed)) s.weather('fog');
  if (!s.flag(CL.kiriEnter)) await enterScene(s);
};

// ------------------------------------------------------------ タッグ → きりぶえ → 霧の主
const tagScene: Script = async (s) => {
  if (s.flag(CL.tag3Done)) return;
  s.bgm('mh_yohaku');
  await s.exclaim('player');
  s.face('player', 'up');
  await talk(s, 'kasure', 'いかり', 'きたか、 そくずいんの こども。');
  await talk(s, 'kasure', 'あざける', 'ぬしは めざめた。 あとは この\nふえで したがえる だけ だ。');
  await talk(s, 'nijimi', 'つまらない', '…… ねえ カスレ。\nぬし、 ずっと くるしそう だよ。');
  await talk(s, 'kasure', 'つめたい', 'だまれ。');
  await approach(s, 'hakobe_kn', 2, ['down', 'left', 'right']);
  await talk(s, 'hakobe', 'きりっ', 'まって！\n{player}ひとりで いかせないよ！');
  await talk(s, 'hakobe', 'きりっ', 'ナガメせんせいの でし、 ハコベ！\nいっしょに たたかう！');
  const won = await s.battle('mh_admin_kasure_nijimi_kn', { partner: 'hakobe_tag4', heal: true });
  if (!won) return;
  s.set(CL.tag3Done);
  s.bgm('mh_sad');
  await talk(s, 'nijimi', 'まじめ', '…… こんなの が\nみたかった わけじゃ ない。');
  await s.say('ニジミは ふえから てを はなした。');
  await talk(s, 'kasure', 'いかり', 'ニジミ！？ …… いい。\nおれ ひとりで ふく！');
  s.sfx('whoosh');
  await s.shake(30);
  await s.say('カスレが きりぶえを ふきならす。\nしまが ふるえる……！');
  s.show('tsuzuri_kn', 15, 7);
  await s.move('tsuzuri_kn', 'rrr', { speed: 2 });
  await talk(s, 'tsuzuri', 'きめたかお', 'もう やめて、 カスレ！');
  s.sfx('crack');
  await s.shake(20);
  s.set(CL.fluteBroken);
  await s.say('ツヅリが きりぶえの つつを\nたたきわった！');
  await talk(s, 'kasure', 'がくぜん', 'ツヅリ…… きさま！');
  s.show('kiri_nushi', NUSHI.x, NUSHI.y);
  await s.cry(KIRI_LORD);
  await s.shake(30);
  await s.say('【きりの ぬし】ヒトヨジマが\nいけの そこから あらわれた！');
  await talk(s, 'nijimi', 'おどろく', 'ぬしが…… こっちを みてる。\nカスレ、 にげよう！');
  await talk(s, 'kasure', 'なげき', '…… なぜだ。 きりが あれば\nだれも もう みつけられない のに……。');
  await s.fadeOut(12);
  s.hide('kasure_kn');
  s.hide('nijimi_kn');
  await s.fadeIn(12);
  await talk(s, 'hakobe', 'しんぱい', 'ぬし、 くるしそう……。\nしずめて あげなきゃ！');
  await talk(s, 'tsuzuri', 'まじめ', '{player}、 おねがい。\nぬしを しずめて。');
  await nushiBattle(s);
};

/** 霧の主と たたかう（しずまる まで。にげても まけても また はなしかければ いどめる） */
async function nushiBattle(s: ScriptCtx): Promise<void> {
  s.face('player', 'up');
  await s.cry(KIRI_LORD);
  const r = await s.wild(KIRI_LORD, KIRI_LORD_LEVEL, {
    legend: true, bgm: 'mh_legend_battle', build: { aura: { spa: 1, spd: 1 }, nature: 'ひかえめ' },
  });
  // まけた ときは 全滅の 処理（さいごに 回復した 所へ）。霧の主は のこる
  if (r === 'lose') return;
  if (r === 'run') {
    s.restoreBgm();
    await s.say('ヒトヨジマは きりの なかで\nひくく うなって いる……。');
    return;
  }
  if (r === 'caught') s.set(CL.kiriCaught);
  s.hide('kiri_nushi');
  await calmScene(s, r === 'caught');
}

async function calmScene(s: ScriptCtx, caught: boolean): Promise<void> {
  s.set(CL.kiriCalmed);
  s.weather(null);
  s.bgm('mh_kayoiji');
  if (!caught) await s.say('ヒトヨジマは しずかに なり、\nいけの そこへ しずんで いった。');
  await s.say('―― きりが ゆっくりと\nほどけて いく……。');
  await s.say('きたの そらの むこう、 10ねん ぶりに\nしまの かげが うかびあがる。');
  await talk(s, 'hakobe', 'きらきら', 'みて！ あれ、\nトオミじま……！');
  await talk(s, 'tsuzuri', 'ほっとする', 'ぬしが じぶんから ほどいたのね。\n10ねん つつんで きた きりを。');
  await talk(s, 'tsuzuri', 'さみしくほほえむ', 'これは きりぶえの かけら。\nもう なにも よばない。 もって いて。');
  await s.give('kiribue_kakera');
  await talk(s, 'hakobe', 'にかっ', 'ノロシに もどろう！\nのろしの ひも きっと もどってる！');
  await s.fadeOut(12);
  s.hide('hakobe_kn');
  s.hide('tsuzuri_kn');
  await s.fadeIn(12);
  s.restoreBgm();
}

/** 霧の主（きりぶえが こわれた あと。しずまる まえは たたかう、しずまった あとは つかまえる まで また いどめる） */
const nushiScript: Script = async (s) => {
  if (!s.flag(CL.kiriCalmed)) {
    await s.say('ヒトヨジマが きりの なかで\nうなって いる……！');
    await nushiBattle(s);
    return;
  }
  await s.say('ヒトヨジマが いけの うえで\nしずかに ねむって いる。');
  if (!(await s.yesno('ちかづきますか？'))) return;
  await s.cry(KIRI_LORD);
  const r = await s.wild(KIRI_LORD, KIRI_LORD_LEVEL, { legend: true, bgm: 'mh_legend_battle' });
  if (r === 'caught') {
    s.set(CL.kiriCaught);
    s.hide('kiri_nushi');
  } else if (r === 'win') {
    s.hide('kiri_nushi');
    await s.say('ヒトヨジマは また いけの そこへ\nしずんで いった。');
  }
};

/** いしぶみ（伝承 #23） */
const tabletScript: Script = async (s) => {
  await s.say('おおきな いしぶみ。 きりに ぬれて\nもじが ひかって いる。');
  await s.say('「やぶれた そらを つつむ もの、\nここに ねむる」');
  s.set(CL.kiriStone);
  await s.landmark(LMC.kiriStone);
};

export const KIRI_NO_NE: MapDef = {
  id: M, name: 'きりの ね', theme: 'fog_sea', bgm: 'mh_kayoiji', area: AREA, battleBg: 'sea',
  ambience: AMB,
  groundTex: BLACK_SAND,
  rows: terrain(),
  onEnter,
  objects: [
    // きたの しま
    prop('stone_tablet', 20, 2, { script: tabletScript }),
    prop('fog_horn', 19, 7, { w: 3, hideIf: CL.fluteBroken, text: 'カスレの きりぶえ。\nひくい おとが しまを ゆらして いる。' }),
    prop('fog_horn_broken', 19, 7, { w: 3, showIf: CL.fluteBroken, text: 'まっぷたつに われた きりぶえ。\nもう ならない。' }),
    { kind: 'npc', id: 'kasure_kn', x: 18, y: 9, sprite: CAST.kasure.char, facing: 'down', move: 'still', hideIf: CL.fluteBroken },
    { kind: 'npc', id: 'nijimi_kn', x: 22, y: 9, sprite: CAST.nijimi.char, facing: 'down', move: 'still', hideIf: CL.fluteBroken },
    { kind: 'npc', id: 'kiri_nushi', x: NUSHI.x, y: NUSHI.y, sprite: `mon:${KIRI_LORD}`, facing: 'down', move: 'still',
      showIf: CL.fluteBroken, hideIf: CL.kiriCaught, script: nushiScript },
    { kind: 'trigger', ...TAG_ROW, hideIf: CL.tag3Done, script: tagScene },
    // できごとで 出る 人
    { kind: 'npc', id: 'hakobe_kn', x: 20, y: 43, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: NEVER },
    { kind: 'npc', id: 'tsuzuri_kn', x: 21, y: 43, sprite: CAST.tsuzuri.char, facing: 'up', move: 'still', showIf: NEVER },
    // なかの こじまの ぬりて
    { kind: 'trainer', x: 15, y: 20, trainer: 'mh_grunt_kn_a', sprite: 'mh_yohaku_m', facing: 'right', sight: 5 },
    { kind: 'trainer', x: 25, y: 19, trainer: 'mh_grunt_kn_b', sprite: 'mh_yohaku_f', facing: 'left', sight: 5 },
    // ふなつき
    person(22, 44, 'sailor', { facing: 'left', script: async (s) => {
      const n = 'ふなのり';
      if (s.flag(CL.kiriCalmed)) { await s.say('きりが うすく なった。\nこれなら ふねも まよわない。', n); return; }
      await s.say('ぬしの ねどこまで ふねを だした\nのは はじめて だ。 …… きを つけな。', n);
    } }),
    prop('wreck', 32, 42, { text: 'きりで まよった ふねの なれのはて。' }),
    prop('isle_mist', 6, 30, { solid: false }), prop('isle_mist', 33, 26, { solid: false }),
    item(M, 1, 30, 9, 'revive_max'),
    item(M, 2, 10, 22, 'pp_all', { hidden: true }),
  ],
  warps: [
    { x: 19, y: H - 1, to: MAP.sea, tx: 0, ty: 0, entry: 'from_kiri_no_ne' },
    { x: 20, y: H - 1, to: MAP.sea, tx: 0, ty: 0, entry: 'from_kiri_no_ne' },
    { x: 21, y: H - 1, to: MAP.sea, tx: 0, ty: 0, entry: 'from_kiri_no_ne' },
  ],
  entries: { from_mishirazu: { x: 20, y: 45, facing: 'up' } },
  fogs: FOGS,
  encounters: {
    grass: [
      { species: 'kiriga', min: 54, max: 58, weight: 35 },
      { species: 'moyamushi', min: 54, max: 57, weight: 30 },
      { species: 'minawa', min: 55, max: 58, weight: 20 },
      { species: 'ichimatsu', min: 56, max: 60, weight: 15, weather: ['fog'] },
    ],
    water: [
      { species: 'minawa', min: 55, max: 59, weight: 40 },
      { species: 'tobiko', min: 54, max: 58, weight: 30 },
      { species: 'hanegai', min: 55, max: 59, weight: 30 },
    ],
  },
};
