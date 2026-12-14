/**
 * はりの とけいだい（`trial_fuigo_1f` / `trial_fuigo_2f`。24×24 ×2。docs/v2/WORLD.md §4.9・STORY.md §3.9 ヤスリ）。
 * 謎は「とけいの はり と かげ」（きまりは puzzles.ts）。どの じょうたいからも とけて、もとに もどせる。
 *  - 1F: まんなかの もじばんの まわりを ろうかが 1 しゅう。みじかい はり と ながい はりの さきが ろうかを ふさぐ。
 *    入口（みなみにしの かど）から 出口（きたひがしの かど → 2F）へは、にし＋きた か みなみ＋ひがし の どちらかが
 *    あいていれば いける。はりの レバー 2 つと もどしの ばんは 入口の 広間（いつでも さわれる）。
 *  - 2F: ひなたの 帯（あつくて あるけない）が 3 本。帯の 下の はしらの かげの マスだけ わたれる。
 *    おひさまの 向き（あさ・ひる・ゆうがた）で かげが うごく。どの 帯の まえにも おひさまの レバー。
 *    てっぺんで しるべもり ヤスリ。
 */
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { BADGE_HARI, IS } from './flags';
import {
  advanceHand, advanceSun, applyClock, applySun, DIR_NAME, DIRS, hourFlag, minFlag, resetClock, SHADOW_DX, SUN_NAME, sunFlag,
} from './puzzles';

const TW = 24;
const TH = 24;
const T1 = 'trial_fuigo_1f';
const T2 = 'trial_fuigo_2f';
export const T1_ENTRY = { x: 11, y: 22 };

// ------------------------------------------------------------ 1F
/** もじばんの まわりの ろうか（x 6〜16・y 4〜14 の 四角）と はりの さきが ふさぐ マス */
export const RING = { x0: 6, y0: 4, x1: 16, y1: 14 };
export const CUTS: Record<(typeof DIRS)[number], { x: number; y: number }> = {
  n: { x: 11, y: 4 }, e: { x: 16, y: 9 }, s: { x: 11, y: 14 }, w: { x: 6, y: 9 },
};
export const T1_STAIRS = { x: 16, y: 2 };

function floor1(): string[] {
  const g = new Grid(TW, TH, 'X');
  // 入口の 広間
  g.rect(2, 18, 20, 5, 'p');
  g.set(T1_ENTRY.x, TH - 1, 'p');
  // ろうか（四角の わ）と 広間からの 入口（みなみにしの かど）・2F への 出口（きたひがしの かど）
  g.frame(RING.x0, RING.y0, RING.x1 - RING.x0 + 1, RING.y1 - RING.y0 + 1, 'p');
  // もじばん（まんなかは ゆかの うえに おおきな もじばんの 置き物。とおれない）
  g.rect(RING.x0 + 1, RING.y0 + 1, RING.x1 - RING.x0 - 1, RING.y1 - RING.y0 - 1, 'p');
  g.rect(RING.x0, RING.y1 + 1, 1, 3, 'p');
  g.rect(T1_STAIRS.x, T1_STAIRS.y + 1, 1, 1, 'p');
  g.set(T1_STAIRS.x, T1_STAIRS.y, '^');
  return g.rows();
}

const leverScript = (which: 'hour' | 'min'): Script => async (s) => {
  if (!(await s.yesno(which === 'hour' ? 'みじかい はりの レバーを\nひきますか？' : 'ながい はりの レバーを\nひきますか？'))) return;
  s.sfx('thud');
  const d = advanceHand(s, which);
  await s.shake(8);
  await s.say(`がちゃん！ ${which === 'hour' ? 'みじかい' : 'ながい'} はりが\n${DIR_NAME[d]}を さした。`);
};

const resetScript: Script = async (s) => {
  await s.say('もどしの ばん。\n『はりを はじめの ときへ』');
  if (!(await s.yesno('はりを もとに もどしますか？'))) return;
  resetClock(s);
  s.sfx('confirm');
  await s.say('かちかち…… はりが\nもとの ばしょに もどった。');
};

const guideScript: Script = async (s) => {
  if (s.flag(IS.trialGuide)) return;
  s.set(IS.trialGuide);
  const n = 'しれんの あんない';
  await s.say('ようこそ、 はりの とけいだいへ！', n);
  await s.say('おくの もじばんの まわりを\nろうかが 1しゅう して います。', n);
  await s.say('はりの さきが ろうかを ふさぐの。\nレバーで はりを まわして ね。', n);
  await s.say('こまったら もどしの ばんで\nいつでも はじめから！', n);
};

function clockObjects(): MapObj[] {
  const out: MapObj[] = [
    prop('clock_face', RING.x0 + 1, RING.y0 + 1, { w: 9, h: 9 }),
  ];
  for (const d of DIRS) {
    out.push(prop(`clock_hour_${d}`, RING.x0 + 1, RING.y0 + 1, { w: 9, h: 9, solid: false, showIf: hourFlag(d) }));
    out.push(prop(`clock_min_${d}`, RING.x0 + 1, RING.y0 + 1, { w: 9, h: 9, solid: false, showIf: minFlag(d) }));
  }
  for (const d of DIRS) {
    const c = CUTS[d];
    out.push(prop('clock_hand', c.x, c.y, { showIf: hourFlag(d), text: 'みじかい はりの さきが\nろうかを ふさいでいる。' }));
    out.push(prop('clock_hand', c.x, c.y, { showIf: minFlag(d), text: 'ながい はりの さきが\nろうかを ふさいでいる。' }));
  }
  return out;
}

export const TRIAL_FUIGO_1F: MapDef = {
  id: T1, name: 'はりの とけいだい', theme: 'indoor', bgm: 'mh_trial', battleBg: 'trial', indoor: true,
  rows: floor1(),
  objects: [
    ...clockObjects(),
    prop('clock_lever', 7, 18, { script: leverScript('hour') }),
    sign(8, 18, 'みじかい はりの レバー', { style: 'none' }),
    prop('clock_lever', 15, 18, { script: leverScript('min') }),
    sign(14, 18, 'ながい はりの レバー', { style: 'none' }),
    prop('stone_tablet', 11, 18, { script: resetScript }),
    sign(3, 19, '『にしと きた、 みなみと ひがし。\nはりの いない がわを ゆけ』', { style: 'none' }),
    { kind: 'npc', x: 13, y: 21, sprite: 'lass', facing: 'left', move: 'still', script: async (s) => {
      await s.say('はりの さきが ろうかを ふさぐ。\nふさがって いない がわを とおってね。', 'しれんの あんない');
      await s.say('こまったら もどしの ばんで\nはじめから！', 'しれんの あんない');
    } },
    { kind: 'trainer', x: 19, y: 19, trainer: 'mh_tr_isago_1', sprite: 'mh_smith', facing: 'left', sight: 2 },
    prop('anvil', 3, 21), prop('barrel', 20, 21),
  ],
  warps: [
    { x: T1_ENTRY.x, y: TH - 1, to: 'fuigo', tx: 20, ty: 10, entry: 'from_trial' },
    { x: T1_STAIRS.x, y: T1_STAIRS.y, to: T2, tx: 11, ty: 21, entry: 'from_1f' },
  ],
  entries: {
    from_fuigo: { x: T1_ENTRY.x, y: T1_ENTRY.y, facing: 'up' },
    from_2f: { x: T1_STAIRS.x, y: T1_STAIRS.y + 1, facing: 'down' },
  },
  onEnter: async (s) => {
    applyClock(s);
    await guideScript(s);
  },
};

// ------------------------------------------------------------ 2F
/** ひなたの 帯（y）と 帯の 下の はしら（x）。かげは はしらの まうえの 帯の マスから SHADOW_DX だけ ずれる */
export const BANDS = [{ y: 17, px: 6 }, { y: 12, px: 16 }, { y: 7, px: 11 }] as const;
/**
 * かげの マスの うち つかえない もの（まうしろの ひる は はしらで、もう 1 つは つみにで ふさがる）。
 * こたえ: 1 つめの 帯 あさ・2 つめ ゆうがた・3 つめ あさ（帯の あいだの レバーで かえる）
 */
export const SUN_ANSWER = [0, 2, 0] as const;
export const SUN_CRATES = [{ x: 8, y: 16 }, { x: 14, y: 11 }, { x: 13, y: 6 }] as const;
export const T2_STAIRS = { x: 11, y: 22 };
export const YASURI_AT = { x: 11, y: 3 };
/** フイゴの とけいだいの 扉の まえ（fuigo の from_trial） */
const TOWER_FRONT = { x: 20, y: 10 };
const BAND_X0 = 2;
const BAND_X1 = 21;

function floor2(): string[] {
  const g = new Grid(TW, TH, 'X');
  g.rect(2, 2, 20, 20, 'p');
  g.set(T2_STAIRS.x, T2_STAIRS.y, '^');
  return g.rows();
}

const sunLever: Script = async (s) => {
  if (!(await s.yesno('おひさまの レバーを\nひきますか？'))) return;
  s.sfx('thud');
  const k = advanceSun(s);
  await s.say(`がちゃん！ てんじょうの まどが まわって\nおひさまが ${SUN_NAME[k]}の むきに なった。`);
};

function sunObjects(): MapObj[] {
  const out: MapObj[] = [];
  for (const b of BANDS) {
    const shade = SHADOW_DX.map((dx) => b.px + dx);
    for (let x = BAND_X0; x <= BAND_X1; x++) {
      const k = shade.indexOf(x);
      // かげに なる かもしれない マスは その おひさまの ときだけ ひなたが きえる
      out.push(prop('sunbeam', x, b.y, { ...(k >= 0 ? { hideIf: sunFlag(k) } : {}), text: 'ひなたの ゆかが やけるように あつい。\nとても あるけない。' }));
      if (k >= 0) out.push(prop('shadow_strip', x, b.y, { solid: false, showIf: sunFlag(k) }));
    }
    out.push(prop('pillar_sun', b.px, b.y + 1, { text: 'かげを おとす はしら。\nおひさまの はんたいに かげが のびる。' }));
    out.push(prop('clock_lever', b.px === 6 ? 14 : b.px === 16 ? 5 : 16, b.y + 2, { script: sunLever }));
  }
  for (const c of SUN_CRATES) out.push(prop('crate', c.x, c.y, { text: 'おもい かなとこの つみに。\nびくとも しない。' }));
  return out;
}

const yasuriScript: Script = async (s) => {
  if (s.flag(IS.trialDone)) {
    await talk(s, 'yasuri', 'ほほえむ', 'はりは うそを つかない。\nうそを つくのは よみかた です。');
    if (await s.yesno('とけいだいの したまで おりますか？')) await downstairs(s);
    return;
  }
  const n = s.badges();
  await talk(s, 'yasuri', 'まじめ', 'ようこそ、 {player}さん。\nはりも かげも よめた ようですね。');
  if (n <= 3) await talk(s, 'yasuri', 'こまる', 'たかはらで はじめての しれん……\nでしたら、 すこし てかげんを……。');
  else if (n === 4) await talk(s, 'yasuri', 'まじめ', 'あかしが よっつ。\nほかの しるべもりにも みとめられた。');
  else await talk(s, 'yasuri', 'めがね', 'あかしが いつつ……。\nでは、 わたしも いちばん せいかくに。');
  await talk(s, 'yasuri', 'まじめ', 'ししょうは いつも いって いました。\nはりは うそを つかない、 と。');
  await talk(s, 'yasuri', 'こまる', 'わたしは よみかたを まちがえて ばかり。\nでも あなたの ちずは……。');
  await talk(s, 'yasuri', 'めがね', 'フイゴの しるべもり ヤスリ。\n…… しょうぶ、 おねがい します。');
  if (!(await s.battle('mh_leader_yasuri'))) return;
  await talk(s, 'yasuri', 'ほっとする', 'あなたの はりは、 さいごまで\nまっすぐ でした。');
  await talk(s, 'yasuri', 'まじめ', 'そくずちょうを みせて いただけますか。');
  await s.say('{player}は そくずちょうを\nヤスリに みせた。');
  await talk(s, 'yasuri', 'ほほえむ', 'ながれずなの みち、 しんきろう、\nうもれた かんそくじょ……。');
  await talk(s, 'yasuri', 'ほほえむ', 'ひるも よるも あるいた ちず です。\nはりの ように せいかく。');
  await talk(s, 'yasuri', 'まじめ', 'フイゴの しるべもりと して、\nこの ちずを みとめます。');
  await s.badge(BADGE_HARI);
  await s.say('{player}は ヤスリから\nはりの あかしを もらった！');
  await talk(s, 'yasuri', 'まじめ', 'それと これを。\nはがねの わざの まきもの です。');
  await s.give('tm_steel');
  await talk(s, 'yasuri', 'めがね', 'かなづちの ように うちつける わざ。\nはがねの こに どうぞ。');
  await talk(s, 'yasuri', 'こまる', '…… そとで だれかが\nまって いる ようです。 いそいで いた ような。');
  s.set(IS.trialDone);
  await talk(s, 'yasuri', 'まじめ', 'したまで しょうこうきで\nおくりましょう。');
  await downstairs(s);
};

/** しれんの あと: しょうこうきで とけいだいの まえへ（ひなたの 帯を もどらなくて よい） */
async function downstairs(s: ScriptCtx): Promise<void> {
  s.sfx('thud');
  await s.fadeOut(12);
  await s.warp('fuigo', TOWER_FRONT.x, TOWER_FRONT.y, 'down');
  await s.fadeIn(12);
}

export const TRIAL_FUIGO_2F: MapDef = {
  id: T2, name: 'はりの とけいだい 2F', theme: 'indoor', bgm: 'mh_trial', battleBg: 'trial', indoor: true,
  rows: floor2(),
  objects: [
    ...sunObjects(),
    { kind: 'npc', id: 'yasuri_tr', x: YASURI_AT.x, y: YASURI_AT.y, sprite: CAST.yasuri.char, facing: 'down', move: 'still', script: yasuriScript },
    sign(14, 2, 'しるべもり ヤスリ\n「はりは うそを つかない」', { style: 'none' }),
    prop('anvil', 4, 3), prop('forge', 17, 2, { w: 2 }),
    sign(3, 20, '『かげは おひさまの はんたい。\nあさは にし、 ゆうがたは ひがし』', { style: 'none' }),
    { kind: 'trainer', x: 3, y: 15, trainer: 'mh_tr_isago_2', sprite: 'mh_smith', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 20, y: 9, trainer: 'mh_tr_isago_3', sprite: 'mh_smith', facing: 'left', sight: 2 },
  ],
  warps: [{ x: T2_STAIRS.x, y: T2_STAIRS.y, to: T1, tx: T1_STAIRS.x, ty: T1_STAIRS.y + 1, entry: 'from_2f' }],
  entries: { from_1f: { x: T2_STAIRS.x, y: T2_STAIRS.y - 1, facing: 'up' } },
  onEnter: async (s) => applySun(s),
};
