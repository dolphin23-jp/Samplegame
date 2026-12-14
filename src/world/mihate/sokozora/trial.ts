/**
 * ほしよみの まど（`trial_sokozora`。28×28。まっくら。docs/v2/WORLD.md §4.11・STORY.md §3.9 ユメジ）。
 * 謎は「ほしよみ」: 3 つの 間（みなみから きたへ）に 星の いしが 4 つ ずつ。間の 入口の まど（看板）の なぞかけの 順に
 * ふれると いしが ともる。4 つ ともると つぎの 間の 結晶の とびらが とける。まちがえると ぜんぶ きえる（stars.ts）。
 *  1 はじまりの まど（y 20〜25）: みなみの いし から きたの いし へ
 *  2 かがみの まど（y 12〜18）:   まどに うつる「にしから ひがし」は かがみ → ひがしから にしへ
 *  3 ときの まど（y 5〜10）:      ひる（あさ・ひる）は ほしの 多い いしから、よる（ゆうがた・よる）は 少ない いしから
 * いちばん うえ（y 1〜3）で しるべもり ユメジ。
 */
import type { DarkLamp, MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { CAVE_AMB, CRYSTAL_GROUND } from './common';
import { BADGE_HOSHIZOKO, SO } from './flags';
import { isDayTime, starOrder, type StarRoom, touchStar } from './stars';

const M = 'trial_sokozora';
export const TRIAL_ENTRY = { x: 14, y: 26 };
export const TRIAL_YUMEJI = { x: 14, y: 1 };
/** 間の あいだの 結晶の とびら（y は かべの 行） */
export const STAR_DOORS = [{ x: 14, y: 19 }, { x: 14, y: 11 }, { x: 14, y: 4 }];

const sf = (room: number, i: number) => `mh_so_star${room}_${i}`;

export const STAR_ROOMS: StarRoom[] = [
  {
    n: 1, done: SO.room1, flags: [0, 1, 2, 3].map((i) => sf(1, i)),
    stones: [{ x: 5, y: 24, size: 1 }, { x: 9, y: 21, size: 1 }, { x: 19, y: 23, size: 1 }, { x: 23, y: 20, size: 1 }],
  },
  {
    n: 2, done: SO.room2, flags: [0, 1, 2, 3].map((i) => sf(2, i)),
    stones: [{ x: 5, y: 14 }, { x: 11, y: 17 }, { x: 18, y: 13 }, { x: 22, y: 16 }].map((p) => ({ ...p, size: 1 })),
  },
  {
    n: 3, done: SO.room3, flags: [0, 1, 2, 3].map((i) => sf(3, i)),
    stones: [{ x: 5, y: 7, size: 2 }, { x: 10, y: 9, size: 4 }, { x: 18, y: 6, size: 1 }, { x: 22, y: 8, size: 3 }],
  },
];

export function trialRows(): string[] {
  const g = new Grid(28, 28, 'X');
  g.rect(6, 1, 16, 3, 'c');
  g.rect(2, 5, 24, 6, 'c');
  g.rect(2, 12, 24, 7, 'c');
  g.rect(2, 20, 24, 6, 'c');
  for (const d of STAR_DOORS) g.set(d.x, d.y, 'c');
  g.rect(TRIAL_ENTRY.x, 26, 1, 2, 'c');
  return g.rows();
}

const WINDOW: Record<1 | 2 | 3, string[]> = {
  1: ['はじまりの まど。', '「ほしは ひくい ところ から のぼる。\nみなみの いしから きたの いしへ」'],
  2: ['かがみの まど。 まどに ほしの みちが\nうつっている。', '「にしの いしから ひがしの いしへ」\n…… でも、 この まどは かがみ だ。'],
  3: ['ときの まど。 そとの じかんで\nこたえが かわる らしい。'],
};

async function windowScript(s: ScriptCtx, n: 1 | 2 | 3): Promise<void> {
  for (const l of WINDOW[n]) await s.say(l);
  if (n !== 3) return;
  if (isDayTime(s.time())) await s.say('「ひの ある うちは、 ほしの\nおおい いしから すくない いしへ」');
  else await s.say('「よるは ほしの すくない いしから\nおおい いしへ」');
}

function stoneScript(room: StarRoom, i: number): Script {
  return async (s) => {
    const lit = room.flags.map((f) => s.flag(f));
    if (s.flag(room.done) || lit[i]) {
      await s.say('星の いしが ひかっている。');
      return;
    }
    const n = room.stones[i].size;
    await s.say(room.n === 3 ? `星の いし。 ほしが ${n}つ\nきざまれている。` : '星の いし。 ほしが ひとつ\nきざまれている。');
    if (!(await s.yesno('いしに ふれますか？'))) return;
    const res = touchStar(starOrder(room, s.time()), lit, i);
    res.lit.forEach((v, k) => s.set(room.flags[k], v));
    if (res.result === 'wrong') {
      s.sfx('cancel');
      await s.shake(12);
      await s.say('…… ふっ と ほしの ひかりが きえた。\nともって いた いしも ぜんぶ きえた。');
      return;
    }
    s.sfx('confirm');
    if (res.result === 'right') { await s.say('星の いしが ともった！'); return; }
    await s.say('4つの 星の いしが ならんで ひかった！');
    s.sfx('door');
    await s.say('おくの 結晶の とびらが\nしずかに とけた。');
    s.set(room.done);
  };
}

const guideScript: Script = async (s) => {
  if (s.flag(SO.trialGuide)) return;
  s.set(SO.trialGuide);
  const n = 'しれんの あんない';
  await s.say('ようこそ、 ほしよみの まどへ。', n);
  await s.say('まどの なぞかけの じゅんに\n星の いしに ふれて。', n);
  await s.say('まちがえたら ほしは ぜんぶ きえる。\nあせらず、 よく よんでね。', n);
};

const yumejiScript: Script = async (s) => {
  if (s.flag(SO.trialDone)) {
    await talk(s, 'yumeji', 'ねむそう', 'ふあ……。 そこの そら、\nきょうも よく みえる。');
    return;
  }
  await talk(s, 'yumeji', 'ねむそう', 'やあ。 まどを ぜんぶ よんで\nきたんだ。 ねむく ならなかった？');
  await talk(s, 'yumeji', 'まじめ', '…… ぼくは そらを みた ことが ない。\nうまれも そだちも ソコゾラ だから。');
  await talk(s, 'yumeji', 'かんがえる', 'でも てんじょうの 結晶で\nうえの そらの じかんは わかる。');
  await talk(s, 'yumeji', 'にやり', 'みえない ものを よむ のが\nほしよみ。 ちずも おなじ でしょ？');
  await talk(s, 'yumeji', 'まじめ', 'ソコゾラの しるべもり ユメジ。\nほしは した にも ある。 みあげ かた しだい さ。');
  if (!(await s.battle('mh_leader_yumeji'))) return;
  await talk(s, 'yumeji', 'おどろく', '…… ふあ。 めが さめた。\nきみの かちだ。');
  await talk(s, 'yumeji', 'ねむそう', 'ちず、 みせて くれる？');
  await s.say('{player}は そくずちょうを\nユメジに みせた。');
  await talk(s, 'yumeji', 'かんがえる', 'いりぐちどう、 ほしぞこの ほら、\nちていこ…… くらい ところ ばかり だ。');
  await talk(s, 'yumeji', 'わらう', 'くらい ところを ちゃんと あるいた\nひとの ちずだ。 みとめるよ。');
  await s.badge(BADGE_HOSHIZOKO);
  await s.say('{player}は ユメジから\nほしぞこの あかしを もらった！');
  await talk(s, 'yumeji', 'にやり', 'それと これ。 エスパーの\nわざの まきもの。');
  await s.give('tm_psychic');
  await talk(s, 'yumeji', 'ねむそう', 'ひらめいたら あたまから\nぶつかる。 かんたん でしょ？');
  await talk(s, 'yumeji', 'まじめ', '…… そとで だれかが まってたよ。\nおおきな にもつを かかえて。');
  s.set(SO.trialDone);
};

function roomObjects(): { objs: MapObj[]; lamps: DarkLamp[] } {
  const objs: MapObj[] = [];
  const lamps: DarkLamp[] = [];
  for (const room of STAR_ROOMS) {
    room.stones.forEach((st, i) => {
      const script = stoneScript(room, i);
      objs.push(prop('star_stone_off', st.x, st.y, { hideIf: room.flags[i], script }));
      objs.push(prop('star_stone_on', st.x, st.y, { showIf: room.flags[i], script }));
      lamps.push({ x: st.x, y: st.y, flag: room.flags[i], r: 56, color: '#fff0a8', small: true });
    });
    const d = STAR_DOORS[room.n - 1];
    objs.push(prop('crystal_door', d.x, d.y, { hideIf: room.done, text: '結晶の とびら。\n星の いしが ぜんぶ ともれば とける。' }));
    // まど（なぞかけ。時間で かわるので 置き物の しらべ）は 間の 入口の わき
    const wy = room.n === 1 ? 25 : d.y + 7 - (room.n === 3 ? 1 : 0);
    objs.push(prop('stone_tablet', 16, wy, { script: async (s) => windowScript(s, room.n) }));
  }
  return { objs, lamps };
}

const ROOMS = roomObjects();

export const TRIAL_SOKOZORA: MapDef = {
  id: M, name: 'ほしよみの まど', theme: 'cave', bgm: 'mh_trial', area: 'undercity', battleBg: 'cave', noRide: true,
  ambience: CAVE_AMB,
  groundTex: CRYSTAL_GROUND,
  rows: trialRows(),
  darkness: {
    radius: 72, grow: 0, depth: 0.9, stars: true,
    lamps: [
      { x: TRIAL_YUMEJI.x, y: TRIAL_YUMEJI.y, r: 80, color: '#c8d8ff' },
      { x: TRIAL_ENTRY.x, y: 26, r: 60, color: '#ffe2b8' },
      ...ROOMS.lamps,
    ],
  },
  objects: [
    { kind: 'npc', id: 'yumeji_tr', x: TRIAL_YUMEJI.x, y: TRIAL_YUMEJI.y, sprite: CAST.yumeji.char, facing: 'down', move: 'still', script: yumejiScript },
    prop('crystal_cluster', 7, 1), prop('crystal_cluster', 20, 1),
    sign(17, 2, 'しるべもり ユメジ\n「ほしは した にも ある」', { style: 'none' }),
    { kind: 'trigger', x: TRIAL_ENTRY.x, y: 25, w: 1, h: 1, hideIf: SO.trialGuide, script: guideScript },
    ...ROOMS.objs,
    // 弟子（それぞれの 間）
    { kind: 'trainer', x: 21, y: 24, trainer: 'mh_tr_sokozora_1', sprite: 'mh_starreader', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 7, y: 16, trainer: 'mh_tr_sokozora_2', sprite: 'lass', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 20, y: 9, trainer: 'mh_tr_sokozora_3', sprite: 'mh_starreader', facing: 'left', sight: 3 },
  ],
  warps: [{ x: TRIAL_ENTRY.x, y: 27, to: 'sokozora', tx: 30, ty: 11, entry: 'from_trial' }],
  entries: { from_town: { x: TRIAL_ENTRY.x, y: TRIAL_ENTRY.y, facing: 'up' } },
};
