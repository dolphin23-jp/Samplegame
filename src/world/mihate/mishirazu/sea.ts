/**
 * ミシラズの うみ（`mishirazu`。112×96。docs/v2/WORLD.md §4.13）。しろい きりの うみと くろい いわの こじま。
 *  - ひがし: ノロシの ふなつき（`from_noroshi`。ノロシへ もどる 出口 → noroshi `from_mishirazu`）と せんどう。
 *    きたひがしの いりえは あさだけ ひらく ときの もん
 *  - まんなか（x 56〜79）: きりの おび（まよい霧。FogDef）。わたる みちは 3 つ:
 *      きた … ブイの みち（いつでも。あかりの ブイの ならびと はりばこの はり）
 *      まんなか … みちあかりの みち（ゆうがた〜よる だけ。ノロシの のろしの ひかりが まっすぐ さす。ひるは まよう）
 *      みなみ … きりが こすぎて とおれない。もぐりめんで うみの そこの ちかみち（mishirazu_umizoko）
 *  - にし: ミツケじま（村は mitsuke）・ブイの こじま（しるべいし 1）・みなみの くろいわ（しるべいし 3。はりばこの 霧の わ）・
 *    きりの こじま（まいごの こ）・ときの しまの ふなつき（あさの しま／かがみじま／よるの しま。時間の 窓で ひらく）・
 *    ゆうべの もん（ゆうがただけ）・うつろいじま（クリア後）・きたの きりの かべ（きりの ね。C8 の あと）
 * かならず 通る ところ（ミツケじま・しるべいし 3）は ブイの みち（いつでも）で いける。ゆうがた〜よるは みちあかりの みちも。
 * ときの もんの 中で 時間が かわって とじても、きりの まくを しらべれば そとへ 出られる（とじこめない）。
 */
import { fogRoute } from '../../../game/fog';
import type { EnvCond } from '../../../game/weather';
import type { DecorObj, FogDef, MapDef, MapObj, Script } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise } from '../hatenashi/grid';
import { AMB, AREA, BGM, BGM_NIGHT, MAP, notTime, stoneScript, WINDOW } from './common';
import { LM, MI } from './flags';

const W = 112;
const H = 96;
const M = MAP.sea;

/** きりの おび（x 56〜79） */
export const FOG_X = 56;
export const FOG_W = 24;
/** ブイの みち（きた。いつでも） */
export const BUOY_START = { x: FOG_X + FOG_W - 1, y: 22 };
export const BUOY_ROUTE = 'llllll' + 'uuu' + 'llllll' + 'dddd' + 'llllll' + 'uuuuu' + 'lllll';
/** みちあかりの みち（まんなか。ゆうがた〜よる） */
export const LANE_Y = 47;
/** みなみの くろいわの 霧の わ（しるべいし 3） */
export const SOUTH_FOG = { x: 14, y: 66, w: 22, h: 24 };
export const SOUTH_START = { x: 24, y: 66 };
export const SOUTH_ROUTE = 'ddd' + 'rrr' + 'ddd' + 'lllll' + 'dd' + 'rr' + 'd';
export const SOUTH_ISLET = { x: 20, y: 75, w: 9, h: 6 };

/** 出入口・場所 */
export const PIER = { x: 109, y: 47 };
export const DIVE_E = { x: 84, y: 70 };
export const DIVE_W = { x: 51, y: 70 };
export const STONE1 = { x: 50, y: 16 };
export const STONE3 = { x: 24, y: 78 };
export const KID = { x: 40, y: 31 };
/** ミツケじまの 村の 入口（森の なかの みち） */
export const VILLAGE_GATE = { x: 21, y: 47 };
/** ときの しまの ふなつき（ここを ふむと しまへ） */
export const LAND = {
  asa: { x: 14, y: 12 },
  kagami: { x: 36, y: 8 },
  kagamiRain: { x: 37, y: 8 },
  yoru: { x: 8, y: 84 },
} as const;
/** ときの もん（あさの もん・ゆうべの もん）の マス */
export const GATE_M = { x: 93, y: 15 };
export const GATE_E = { x: 47, y: 82 };
export const UTSUROI = { x: 2, y: 91 };
export const KIRI = { x: 43, y: 0 };

// ------------------------------------------------------------ 地形
function terrain(): string[] {
  const g = new Grid(W, H, '~');
  // ふかい ところ（まだらに）と くろい いわ
  g.paint('w', (x, y) => noise(Math.floor(x / 5), Math.floor(y / 5), 7301) > 0.72);
  g.paint('o', (x, y) => noise(x, y, 7303) > 0.985);
  // ---- ひがし: ノロシの がけと ふなつき
  g.rect(104, 0, 8, H, 'X');
  g.rect(100, 42, 12, 11, 'X');
  g.rect(100, 43, 11, 9, '.');
  g.rect(100, 43, 2, 9, 's');
  g.rect(111, 46, 1, 3, '.');
  g.path([[100, 47], [111, 47]], '=');
  g.path([[92, 47], [99, 47]], 'b');
  g.set(108, 44, 'T').set(109, 50, 'T').set(103, 44, 'T');
  // ひがしの こじま（どうぐ）
  g.ellipse(90, 28, 2, 1.5, 's');
  g.ellipse(97, 62, 2.5, 1.5, 's');
  // ---- きたひがし: あさの もんの いりえ
  g.rect(84, 0, 20, 16, 'X');
  g.ellipse(93, 7, 7, 4.5, 's');
  g.ellipse(93, 6, 4, 2.5, '"');
  g.rect(GATE_M.x, 12, 1, 4, 's');
  // ---- にし: ブイの こじま（しるべいし 1）
  g.ellipse(50, 17, 3, 2, 's');
  // きりの こじま（まいごの こ）
  g.ellipse(KID.x, KID.y, 2.5, 1.6, 's');
  // ミツケじま（森の おくに 村）
  g.ellipse(25, 47, 11, 9, 's');
  g.ellipse(25, 47, 9, 7, '.');
  g.paint('"', (x, y) => noise(Math.floor(x / 3), Math.floor(y / 3), 7307) > 0.6, '.');
  g.ellipse(23, 47, 6, 5, 'T');
  g.path([[36, 47], [VILLAGE_GATE.x, 47]], '=');
  g.set(26, 46, '.').set(26, 48, '.');
  g.path([[37, 47], [41, 47]], 'b');
  // みなみの くろいわ（しるべいし 3）
  g.ellipse(24, 78, 3, 2.2, 's');
  // ときの しまの ふなつき（すなの す。うしろの しまかげの ところは ひらけた みず）
  for (const l of Object.values(LAND)) g.rect(l.x - 2, l.y - 3, 5, 3, '~');
  g.rect(12, 12, 5, 2, 's');
  g.rect(34, 8, 5, 2, 's');
  g.rect(6, 84, 5, 2, 's');
  // ゆうべの もんの いりえ（みなみ）
  g.rect(38, 82, 18, 14, 'X');
  g.ellipse(47, 90, 5, 3.5, 's');
  g.ellipse(47, 91, 3, 1.6, '"');
  g.rect(GATE_E.x, 82, 1, 5, 's');
  // うつろいじま の ふなつき（クリア後）。すなの す の まわりを いわで かこむ（ふなつきの まえの 1 マスを とおる）
  g.rect(UTSUROI.x - 1, UTSUROI.y - 1, 6, 3, 'o');
  g.rect(UTSUROI.x, UTSUROI.y, 4, 1, 's');
  // きたの きりの かべ（きりの ね へ。C8 の あと）
  g.rect(KIRI.x - 1, 0, 3, 3, 'o');
  g.rect(KIRI.x, 0, 1, 3, 's');
  g.set(KIRI.x - 1, 2, 's').set(KIRI.x + 1, 2, 's');
  // もぐれる ふち
  for (const d of [DIVE_E, DIVE_W]) { g.ellipse(d.x, d.y, 2, 1.5, 'w'); g.set(d.x, d.y, 'W'); }
  // きりの おびの 道と その まわりは ひらけた みず（いわを どける）
  const keep = (fx: number, fy: number, r: number) => { for (let y = fy - r; y <= fy + r; y++) for (let x = fx - r; x <= fx + r; x++) if (g.get(x, y) === 'o') g.set(x, y, '~'); };
  for (const [x, y] of BUOY_PATH) keep(x, y, 2);
  for (const [x, y] of SOUTH_PATH) keep(x, y, 2);
  for (let x = FOG_X - 3; x < FOG_X + FOG_W + 3; x++) keep(x, LANE_Y, 2);
  // 出入口の まわり
  for (const p of [{ x: 81, y: 22 }, { x: 54, y: 18 }, { x: 81, y: 47 }, { x: 54, y: 47 }, { x: 24, y: 64 }, { x: 93, y: 16 }, { x: 47, y: 81 },
    { x: 6, y: 91 }, { x: 43, y: 3 }, { x: 14, y: 14 }, { x: 36, y: 10 }, { x: 8, y: 86 }, { x: 42, y: 47 }, { x: 91, y: 47 }, DIVE_E, DIVE_W]) keep(p.x, p.y, 1);
  // うつろいの いわは のこす
  g.rect(UTSUROI.x - 1, UTSUROI.y - 1, 6, 1, 'o');
  g.rect(UTSUROI.x - 1, UTSUROI.y + 1, 6, 1, 'o');
  g.set(UTSUROI.x - 1, UTSUROI.y, 'o');
  return g.rows();
}

const BUOY_PATH = routePoints(BUOY_START, BUOY_ROUTE);
const SOUTH_PATH = routePoints(SOUTH_START, SOUTH_ROUTE);

function routePoints(start: { x: number; y: number }, route: string): [number, number][] {
  return fogRoute({ x: 0, y: 0, w: 0, h: 0, start, route, back: start, lost: [] });
}

// ------------------------------------------------------------ 霧
const LOST = ['…… しろい きりの なかで ぐるりと まわり、\nもとの ところに もどされた。'];

export const FOGS: FogDef[] = [
  // きた: ブイの みち（いつでも。あかりの ブイと はりばこの はり）
  { x: FOG_X, y: 0, w: FOG_W, h: 40, start: BUOY_START, route: BUOY_ROUTE, slack: 1,
    back: { x: 81, y: 22, facing: 'right' }, back2: { x: 54, y: 18, facing: 'left' }, needle: 'harikobako', lost: LOST,
    first: { flag: MI.fogLost, text: ['ブイの あかりと はりばこの はり……\nどちらかを たよりに すすもう。'] } },
  // まんなか（あさ・ひる）: きりが こくて すぐ まよう
  { x: FOG_X, y: 40, w: FOG_W, h: 16, start: { x: FOG_X + FOG_W - 1, y: LANE_Y }, route: '', slack: 0,
    back: { x: 81, y: LANE_Y, facing: 'right' }, lost: [...LOST, 'ゆうがたに なれば ノロシの のろしが\nここに みちを てらす らしい。'],
    when: { time: ['morning', 'day'] } },
  // まんなか（ゆうがた・よる）: のろしの ひかりが まっすぐ さす みちあかりの みち
  { x: FOG_X, y: 40, w: FOG_W, h: 16, start: { x: FOG_X + FOG_W - 1, y: LANE_Y }, route: 'l'.repeat(FOG_W - 1), slack: 1,
    clear: { x: FOG_X, y: LANE_Y - 1, w: FOG_W, h: 3 },
    back: { x: 81, y: LANE_Y, facing: 'right' }, back2: { x: 54, y: LANE_Y, facing: 'left' }, lost: LOST,
    when: WINDOW.lane },
  // みなみ: きりが こすぎて とおれない（うみの そこを くぐる）
  { x: FOG_X, y: 56, w: FOG_W, h: 40, start: { x: FOG_X + FOG_W - 1, y: 75 }, route: '', slack: 0,
    back: { x: 81, y: 75, facing: 'right' }, lost: [...LOST, 'ここの きりは こすぎる。\nうみの そこを くぐれたら……。'] },
  // みなみの くろいわの まわり（はりばこの はりが さす ほそい みち。ブイは ない）
  { ...SOUTH_FOG, start: SOUTH_START, route: SOUTH_ROUTE, slack: 1, clear: SOUTH_ISLET,
    back: { x: SOUTH_START.x, y: SOUTH_START.y - 2, facing: 'up' }, needle: 'harikobako', lost: LOST },
];

/** ブイの みちの あかりの ブイ（道から 2 マス はなれた 所。道の まがりかどの そと） */
function buoys(): DecorObj[] {
  const out: DecorObj[] = [];
  const near = (x: number, y: number) => Math.min(...BUOY_PATH.map(([px, py]) => Math.abs(px - x) + Math.abs(py - y)));
  BUOY_PATH.forEach(([x, y], i) => {
    if (i % 3 !== 0) return;
    for (const [bx, by] of [[x, y - 2], [x, y + 2], [x - 2, y], [x + 2, y]]) {
      if (bx < FOG_X || bx >= FOG_X + FOG_W || near(bx, by) !== 2) continue;
      if (out.some((o) => Math.abs(o.x - bx) + Math.abs(o.y - by) < 3)) continue;
      out.push(prop('lamp_buoy', bx, by));
    }
  });
  return out;
}

/** みちあかりの みちの ブイ（ゆうがた〜よる だけ ひかる） */
function laneBuoys(): DecorObj[] {
  const out: DecorObj[] = [];
  for (let x = FOG_X + 1; x < FOG_X + FOG_W; x += 4) {
    out.push(prop('lamp_buoy', x, LANE_Y - 2, { when: WINDOW.lane }), prop('lamp_buoy', x + 2, LANE_Y + 2, { when: WINDOW.lane }));
  }
  return out;
}

// ------------------------------------------------------------ できごと
/** はじめて ふなつきに 来た とき（せんどうが ふたつの みちを はなす） */
const arriveScript: Script = async (s) => {
  if (s.flag(MI.arrive)) return;
  s.set(MI.arrive);
  await s.say('しろい きりが うみを\nすっぽり つつんで いる……。');
  await s.say('おーい、 そこの しらべやさん！', 'せんどう');
  await ferryTalk(s);
};

async function ferryTalk(s: Parameters<Script>[0]): Promise<void> {
  const n = 'せんどう';
  await s.say('ミシラズの うみは ずっと きりの なか。\nにしの しまへ いく みちは ふたつ。', n);
  await s.say('ひとつは きたの ブイの みち。\nあかりの ブイを たどれば いつでも わたれる。', n);
  await s.say('もうひとつは まんなかの みちあかり。\nゆうがたから よるに のろしが てらす。', n);
  await s.say('ひるの まんなかは まようぞ。\nみなみは きりが こすぎて だめだ。', n);
  if (s.has('mogurimen')) await s.say('…… もぐりめんが あるなら、 ふかい ふちから\nうみの そこを くぐる てもある。', n);
}

const ferryScript: Script = async (s) => {
  const t = s.time();
  if (t === 'evening' || t === 'night') {
    await s.say('のろしが ともったな。\nまんなかの みちあかりが みえる だろう？', 'せんどう');
    await s.say('ひかりの すじから はずれなければ\nまっすぐ にしへ わたれる。', 'せんどう');
    return;
  }
  await ferryTalk(s);
};

/** ときの もん（あさの もん・ゆうべの もん）。とじている ときは きりの まく。中に いれば そとへ 出られる */
function gateScript(gate: { x: number; y: number }, open: EnvCond, name: string, opens: string, inside: 'up' | 'down'): Script {
  return async (s) => {
    const p = s.pos();
    const isIn = inside === 'up' ? p.y < gate.y : p.y > gate.y;
    const t = s.time();
    if (open.time?.includes(t)) {
      await s.say(`${name}。 いしの はしらに\nひと つきの わが きざまれて いる。`);
      await s.say(`いまは ${opens}。 もんが ひらいて いる。`);
      await s.landmark(LM.tokimon);
      return;
    }
    if (isIn) {
      await s.say('もんが きりの まくで とじて いる……。\nでも まくの むこうに うみが みえる。');
      if (!(await s.yesno('きりの まくを くぐって\nそとへ でますか？'))) return;
      await s.fadeOut(16);
      await s.warp(M, gate.x, gate.y + (inside === 'up' ? 1 : -1), inside === 'up' ? 'down' : 'up');
      await s.fadeIn(16);
      await s.say('きりの まくを くぐって\nそとに でた。');
      return;
    }
    await s.say(`${name}。 きりの まくが\nもんを ふさいで いる。`);
    await s.say(`${opens} だけ ひらく と\nいしに きざまれて いる。`);
    await s.landmark(LM.tokimon);
  };
}

const gateMorning = gateScript(GATE_M, WINDOW.gateMorning, 'あさの もん', 'あさ', 'up');
const gateEvening = gateScript(GATE_E, WINDOW.gateEvening, 'ゆうべの もん', 'ゆうがた', 'down');

/** ときの もんの 置き物（ひらいた アーチ と とじた きりの まく） */
function timeGate(gate: { x: number; y: number }, open: EnvCond, script: Script): DecorObj[] {
  return [
    prop('kiri_wall', gate.x, gate.y, { when: notTime(open), script }),
    prop('toki_mon', gate.x, gate.y, { solid: false, script }),
  ];
}

/** ときの しまの ふなつき（みえる しま／きりの かたまり と 立て札） */
function isleLanding(land: { x: number; y: number }, name: string, open: EnvCond, when: string): MapObj[] {
  return [
    prop('phantom_isle', land.x - 1, land.y - 2, { w: 3, when: open }),
    prop('isle_mist', land.x - 1, land.y - 2, { w: 3, when: notTime(open) }),
    sign(land.x + 2, land.y + 1, `${name}\n${when}に きりの なかから あらわれる`, { style: 'post' }),
  ];
}

/** まいごの こ（きりの こじま） */
const kidScript: Script = async (s) => {
  const n = 'まいごの こ';
  await s.say('…… ぐすっ。 かえりみちが\nわからなく なっちゃった。', n);
  await s.say('きりの なかで ふえを ふいたら、\nみんなの いえが きえちゃったの。', n);
  await s.say('ミツケじまの こ らしい。\nいっしょに つれて かえろう。');
  await s.fadeOut(16);
  s.hide('mi_kid');
  s.set(MI.kidFound);
  await s.wait(20);
  await s.fadeIn(16);
  await s.say('{player}は まいごの こを\nミツケじまの はまべまで おくった。');
  await s.say('「ありがとう！ むらの みんなに\nおしえて くるね！」 と はしって いった。');
};

/** みなみの きりの かべ: うつろいじま（クリア後） */
const utsuroiScript: Script = async (s) => {
  if (s.flag('mh_game_clear')) return;
  await s.say('きりの おくに しまかげが ある。\nうつろいじま…… と よばれる しま らしい。');
  await s.say('きりが うずを まいて いて、\nいまは ちかづけない。');
  await s.move('player', 'r');
};

/** きたの きりの かべ（きりの ね。ノロシが きりに のまれた あと ひらく。STORY.md §5.5 C8） */
const kiriScript: Script = async (s) => {
  if (s.flag('mh_noroshi_fog')) return;
  if (!s.flag(MI.kiriSeen)) {
    s.set(MI.kiriSeen);
    await s.say('きたの はての きりは かべの ように\nかたく、 ふかく うずまいて いる……。');
    await s.say('きりの おくから ひくい こえが\nきこえた きが した。');
  } else await s.say('きりの かべ。 きりの ね へ\nつづく みち らしい。 いまは とおれない。');
  await s.landmark(LM.kiri);
  await s.move('player', 'd');
};

/** はじめて みちあかりの みちを とおる とき */
const laneScript: Script = async (s) => {
  if (s.flag(MI.lane)) return;
  s.set(MI.lane);
  await s.say('ひがしの がけの うえで のろしが ゆれる。\nきりの なかに ひかりの すじが のびて いる！');
  await s.say('ひかりの すじから はずれないように\nまっすぐ にしへ すすもう。');
};

/** ブイの こじまの しるべいし（1）。ブイの みちの にしの はし */
const stone1Script: Script = async (s) => {
  await stoneScript(MI.st1, 'ブイの こじま')(s);
  await s.landmark(LM.buoy);
};

function objects(): MapObj[] {
  return [
    // ---- ひがし: ふなつき
    sign(102, 49, 'ミシラズの うみ\nにし ミツケじま ・ ひがし ノロシ', { style: 'board' }),
    { kind: 'trigger', x: 105, y: 43, w: 1, h: 9, hideIf: MI.arrive, script: arriveScript },
    { kind: 'npc', id: 'mi_ferry', x: 101, y: 45, sprite: 'sailor', facing: 'down', move: 'look', script: ferryScript },
    prop('boat', 98, 45), prop('anchor', 102, 51), prop('barrel', 103, 45), prop('net_rack', 106, 50),
    prop('lamp_buoy', 91, 45), prop('lamp_buoy', 91, 49),
    item(M, 1, 101, 50, 'drop_l', { hidden: true }),
    // ひがしの うみ
    item(M, 2, 90, 28, 'pp_spring'),
    item(M, 3, 97, 62, 'high_capsule'),
    item(M, 4, 96, 62, 'revive', { hidden: true }),
    { kind: 'trainer', x: 88, y: 38, trainer: 'mh_mi_t_umi', sprite: 'sailor', facing: 'down', sight: 4 },
    { kind: 'trainer', x: 86, y: 58, trainer: 'mh_mi_t_nagi', sprite: 'swimmer_f', facing: 'left', sight: 4 },
    // あさの もんの いりえ
    ...timeGate(GATE_M, WINDOW.gateMorning, gateMorning),
    { kind: 'trainer', x: 90, y: 6, trainer: 'mh_mi_t_isari', sprite: 'fisher', facing: 'right', sight: 3 },
    item(M, 5, 97, 7, 'timer_capsule'),
    item(M, 6, 93, 4, 'dawn_stone', { hidden: true }),
    prop('shell', 88, 8), prop('big_rock', 98, 4),
    // ---- きりの おび
    ...buoys(),
    ...laneBuoys(),
    // 霧の 中の いちばん ひがしの 列（ひかりの すじの はば ぜんぶ。みちあかりの みちを とおれば かならず ふむ）
    { kind: 'trigger', x: FOG_X + FOG_W - 1, y: LANE_Y - 1, w: 1, h: 3, hideIf: MI.lane, when: WINDOW.lane, script: laneScript },
    // ---- にし: ブイの こじま（しるべいし 1）
    prop('shirube_stone', STONE1.x, STONE1.y, { script: stone1Script }),
    sign(52, 18, 'ブイの こじま\nブイの みちの にしの はし', { style: 'post' }),
    { kind: 'trainer', x: 48, y: 17, trainer: 'mh_mi_t_shima1', sprite: 'mh_islander', facing: 'down', sight: 3 },
    // きりの こじま（まいごの こ）
    { kind: 'npc', id: 'mi_kid', x: KID.x, y: KID.y, sprite: 'girl', facing: 'down', move: 'look', hideIf: MI.kidFound, script: kidScript },
    prop('lamp_buoy', KID.x + 3, KID.y - 1),
    { kind: 'trainer', x: 44, y: 24, trainer: 'mh_mi_t_oyogi', sprite: 'swimmer_m', facing: 'down', sight: 4 },
    // ミツケじま（村は 森の おく）
    sign(30, 46, 'ミツケじま\nもりの おくに むら', { style: 'board' }),
    prop('lantern', 26, 46), prop('lantern', 26, 48),
    prop('boat', 39, 45), prop('net_rack', 31, 51),
    { kind: 'npc', x: 33, y: 49, sprite: 'oldwoman', facing: 'left', move: 'look', when: { weather: ['fog'] }, script: async (s) => {
      await s.say('…… しっ。 こえを おおきく しないで。\nしまの ことは そとの ひとに ないしょ。', 'しまびと');
      await s.say('きりの ひだけ はまに でるの。\nきりが あれば みつからない から。', 'しまびと');
    } },
    { kind: 'trainer', x: 31, y: 54, trainer: 'mh_mi_t_shima2', sprite: 'mh_islander', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 17, y: 42, trainer: 'mh_mi_d_kyoudai', sprite: 'boy', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 18, y: 42, trainer: 'mh_mi_d_kyoudai', sprite: 'girl', facing: 'down', sight: 3 },
    item(M, 7, 15, 50, 'net_capsule'),
    item(M, 8, 34, 42, 'pp_all', { hidden: true }),
    // みなみの くろいわ（しるべいし 3）
    prop('shirube_stone', STONE3.x, STONE3.y, { script: stoneScript(MI.st3, 'みなみの くろいわ') }),
    item(M, 9, 26, 79, 'repel_l', { hidden: true }),
    // ときの しま の ふなつき
    ...isleLanding(LAND.asa, 'あさの しま', WINDOW.asa, 'あさと ひる'),
    ...isleLanding(LAND.kagami, 'かがみじま', WINDOW.kagami, 'ひると ゆうがた（あめの ひも）'),
    prop('phantom_isle', LAND.kagami.x - 1, LAND.kagami.y - 2, { w: 3, when: WINDOW.kagamiRain }),
    ...isleLanding(LAND.yoru, 'よるの しま', WINDOW.yoru, 'ゆうがたと よる'),
    // ゆうべの もんの いりえ
    ...timeGate(GATE_E, WINDOW.gateEvening, gateEvening),
    item(M, 10, 45, 92, 'dusk_stone'),
    item(M, 11, 50, 89, 'grow_candy', { hidden: true }),
    prop('glow_moss', 43, 90, { solid: false }), prop('glow_moss', 51, 91, { solid: false }),
    // うつろいじま（クリア後）
    prop('isle_mist', UTSUROI.x, UTSUROI.y - 4, { w: 3, solid: false }),
    { kind: 'trigger', x: UTSUROI.x + 1, y: UTSUROI.y, w: 1, h: 1, script: utsuroiScript },
    // きたの きりの かべ（きりの ね）
    prop('kiri_wall', KIRI.x, KIRI.y, { solid: false }),
    prop('kiri_wall', KIRI.x, KIRI.y + 1, { solid: false }),
    { kind: 'trigger', x: KIRI.x, y: KIRI.y + 1, w: 1, h: 1, script: kiriScript },
    sign(KIRI.x + 1, KIRI.y + 2, 'きたの はて きりの ね\nきりの ぬしの すむ ところ', { style: 'post' }),
  ];
}

const WATER = [
  { species: 'hanegai', min: 54, max: 57, weight: 30 },
  { species: 'namitobi', min: 54, max: 56, weight: 15 },
  { species: 'namitobi', min: 56, max: 59, weight: 20, time: ['morning', 'day'] as const },
  { species: 'fuuriri', min: 56, max: 59, weight: 10 },
  { species: 'minawa', min: 57, max: 60, weight: 15, weather: ['fog'] as const },
  { species: 'kiriga', min: 57, max: 60, weight: 12, time: ['night'] as const },
];

export const MISHIRAZU: MapDef = {
  id: M, name: 'ミシラズの うみ', theme: 'fog_sea', bgm: BGM, bgmNight: BGM_NIGHT, area: AREA, battleBg: 'sea',
  ambience: AMB,
  townMap: { x: 0.17, y: 0.2 },
  rows: terrain(),
  objects: objects(),
  fogs: FOGS,
  rate: 1 / 14,
  encounters: { water: WATER.map((e) => ({ ...e, time: e.time && [...e.time], weather: e.weather && [...e.weather] })) },
  zones: [
    // きりの おび: もやむし（あさ）・キリガ（よる）・ミナワ（きり）
    { x: FOG_X, y: 0, w: FOG_W, h: H, encounters: { water: [
      { species: 'hanegai', min: 55, max: 58, weight: 25 },
      { species: 'kiriga', min: 55, max: 58, weight: 25, time: ['morning'] },
      { species: 'kiriga', min: 58, max: 61, weight: 25, time: ['evening', 'night'] },
      { species: 'minawa', min: 58, max: 61, weight: 20 },
      { species: 'fuuriri', min: 56, max: 59, weight: 10 },
    ] } },
    // あさの もんの いりえ
    { x: 84, y: 0, w: 20, h: 16, encounters: { grass: [
      { species: 'kiriga', min: 56, max: 59, weight: 40 },
      { species: 'kokeshin', min: 56, max: 59, weight: 30 },
      { species: 'fuuriri', min: 57, max: 60, weight: 20 },
      { species: 'kiriga', min: 59, max: 61, weight: 10 },
    ] } },
    // ゆうべの もんの いりえ（テカゲ）
    { x: 38, y: 82, w: 18, h: 14, encounters: { grass: [
      { species: 'tekage', min: 56, max: 59, weight: 45 },
      { species: 'kokeshin', min: 56, max: 59, weight: 30 },
      { species: 'kageegitsune', min: 60, max: 62, weight: 10 },
      { species: 'kiriga', min: 58, max: 60, weight: 15 },
    ] } },
    // ミツケじまの くさむら
    { x: 14, y: 38, w: 23, h: 19, encounters: { grass: [
      { species: 'kokeshin', min: 55, max: 58, weight: 40 },
      { species: 'hanegai', min: 54, max: 56, weight: 20 },
      { species: 'fuuriri', min: 56, max: 58, weight: 25 },
      { species: 'kiriga', min: 55, max: 57, weight: 15, time: ['morning', 'night'] },
    ] } },
  ],
  warps: [
    // ノロシへ（ノロシの 区域の ファイルが entry from_mishirazu を もつ）
    { x: 111, y: 46, to: MAP.noroshi, tx: 0, ty: 0, entry: 'from_mishirazu' },
    { x: 111, y: 47, to: MAP.noroshi, tx: 0, ty: 0, entry: 'from_mishirazu' },
    { x: 111, y: 48, to: MAP.noroshi, tx: 0, ty: 0, entry: 'from_mishirazu' },
    // ミツケじまの 村
    { x: VILLAGE_GATE.x, y: VILLAGE_GATE.y, to: MAP.village, tx: 0, ty: 0, entry: 'from_sea' },
    // ときの しま（時間の 窓で ひらく）
    { x: LAND.asa.x, y: LAND.asa.y, to: MAP.asa, tx: 0, ty: 0, entry: 'from_sea', when: WINDOW.asa,
      closedText: 'しまは きりの むこうに かくれて いる。\nあさか ひるに また こよう。' },
    { x: LAND.kagami.x, y: LAND.kagami.y, to: MAP.kagami, tx: 0, ty: 0, entry: 'from_sea', when: WINDOW.kagami,
      closedText: 'しまは きりの むこうに かくれて いる。\nひるか ゆうがたに また こよう。' },
    { x: LAND.kagamiRain.x, y: LAND.kagamiRain.y, to: MAP.kagami, tx: 0, ty: 0, entry: 'from_sea', when: WINDOW.kagamiRain,
      closedText: 'あめの ひは うみが かがみに なって\nしまが うつる らしい。' },
    { x: LAND.yoru.x, y: LAND.yoru.y, to: MAP.yoru, tx: 0, ty: 0, entry: 'from_sea', when: WINDOW.yoru,
      closedText: 'しまは きりの むこうに かくれて いる。\nゆうがたか よるに また こよう。' },
    // うつろいじま（クリア後）・きりの ね（C8 の あと。できごとの 判定は 手前の トリガー）
    { x: UTSUROI.x, y: UTSUROI.y, to: MAP.utsuroi, tx: 0, ty: 0, entry: 'from_sea' },
    { x: KIRI.x, y: KIRI.y, to: MAP.kiri, tx: 0, ty: 0, entry: 'from_mishirazu' },
  ],
  entries: {
    from_noroshi: { x: PIER.x, y: PIER.y, facing: 'left' },
    from_mitsuke: { x: VILLAGE_GATE.x + 1, y: VILLAGE_GATE.y, facing: 'right' },
    from_asa: { x: LAND.asa.x, y: LAND.asa.y + 1, facing: 'down' },
    from_kagami: { x: LAND.kagami.x, y: LAND.kagami.y + 1, facing: 'down' },
    from_yoru: { x: LAND.yoru.x, y: LAND.yoru.y + 1, facing: 'down' },
    from_utsuroi: { x: UTSUROI.x + 2, y: UTSUROI.y, facing: 'right' },
    from_kiri_no_ne: { x: KIRI.x, y: KIRI.y + 2, facing: 'down' },
    dive_e: { x: DIVE_E.x, y: DIVE_E.y, facing: 'down' },
    dive_w: { x: DIVE_W.x, y: DIVE_W.y, facing: 'down' },
  },
  dives: [
    { x: DIVE_E.x, y: DIVE_E.y, to: MAP.floor, entry: 'from_e' },
    { x: DIVE_W.x, y: DIVE_W.y, to: MAP.floor, entry: 'from_w' },
  ],
};
