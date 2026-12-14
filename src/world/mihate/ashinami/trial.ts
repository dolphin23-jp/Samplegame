/**
 * くすりの ぬまぞの（`trial_takayuka`。28×24。docs/v2/WORLD.md §4.4・STORY.md §3.9）。
 * 謎は「池の 水位」: 3 つの 池の 水門の ハンドルを まわすと 池の 水が あがったり さがったり する
 * （潮の 層 MapDef.tides の 四角を フラグで きりかえる。game/tide.ts）。海の 潮とは 関係なく いつでも とける。
 *  - 水が ひくと 泥の 道（f）が 歩ける・水が あがると うきあしの 橋（r）が 浮く
 *  1. 池 1: 泥の 道で 島へ → 島の ハンドルで 水を あげる → うきあしで 北の 岸へ
 *  2. 池 2: 岸の ハンドルで 水を あげる → うきあしで 島へ → 島の ハンドルで 水を さげる → 泥の 道で 北へ
 *  3. 池 3: 泥の 道で 島へ → 島の ハンドルで 水を あげる → うきあしで ヒシの おんしつへ
 * 入口の かねで はじめの 水位（ぜんぶ ひく）に もどる。入りなおしても もどる。試練の あとは 池が ひあがって どこでも 歩ける。
 */
import type { MapDef, MapObj, Script, ScriptCtx, TideBasin } from '../../types';
import { CAST, talk } from '../cast';
import { prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { AF, BADGE_HISHI } from './flags';
import { medicineScript } from './takayuka';

export const TT_W = 28;
export const TT_H = 24;
/** 池（行の はんい） */
export const PONDS = [
  { flag: AF.pond1, y: 14, h: 4 },
  { flag: AF.pond2, y: 9, h: 4 },
  { flag: AF.pond3, y: 5, h: 3 },
] as const;
/** ハンドル（池の 番号 0〜2） */
export const HANDLES: { x: number; y: number; pond: 0 | 1 | 2 }[] = [
  { x: 10, y: 15, pond: 0 },
  { x: 3, y: 13, pond: 1 },
  { x: 8, y: 10, pond: 1 },
  { x: 22, y: 6, pond: 2 },
];
export const TT_ENTRY = { x: 14, y: 22 };
export const HISHI_AT = { x: 14, y: 4 };

interface TrialTerrain { rows: string[]; layer: string[] }

function terrain(): TrialTerrain {
  const g = new Grid(TT_W, TT_H, '.');
  const t = new Grid(TT_W, TT_H, ' ');
  g.frame(0, 0, TT_W, TT_H, 'T');
  g.set(TT_ENTRY.x, TT_H - 1, '=');
  // 池（ふだんは どろの みおすじ）
  for (const p of PONDS) { g.rect(1, p.y, TT_W - 2, p.h, 'g'); t.rect(1, p.y, TT_W - 2, p.h, 'c'); }
  const island = (x: number, y: number, w: number, h: number) => { g.rect(x, y, w, h, '.'); t.rect(x, y, w, h, ' '); };
  // 池 1
  island(10, 15, 5, 2);
  t.set(12, 17, 'f');
  t.set(13, 14, 'r');
  t.rect(5, 15, 1, 3, 'r');
  t.rect(20, 17, 4, 1, 'f');
  // 池 2
  island(4, 10, 5, 2);
  t.set(6, 12, 'r');
  t.set(5, 9, 'f');
  t.rect(20, 11, 1, 2, 'f');
  t.rect(22, 9, 1, 2, 'r');
  // 池 3
  island(18, 6, 5, 1);
  t.set(20, 7, 'f');
  t.set(19, 5, 'r');
  t.rect(8, 6, 1, 2, 'f');
  // 岸の 花
  g.rect(2, 1, 8, 3, ',').rect(18, 1, 8, 3, ',');
  g.set(3, 2, '*').set(6, 1, '*').set(20, 2, '*').set(24, 3, '*').set(2, 20, '*').set(25, 19, '*').set(4, 21, '*');
  return { rows: g.rows(), layer: t.rows() };
}

const TER = terrain();

/** 池の 水位: ふだんは ひく。ハンドルの フラグで あがる。試練の あとは ひあがる */
export const TRIAL_BASINS: TideBasin[] = [
  ...PONDS.map((p): TideBasin => ({ x: 1, y: p.y, w: TT_W - 2, h: p.h, level: 'low', flag: p.flag, flagLevel: 'high' })),
  { x: 1, y: 5, w: TT_W - 2, h: 13, flag: AF.trialDone, flagLevel: 'dry' },
];

function handleScript(pond: 0 | 1 | 2): Script {
  const flag = PONDS[pond].flag;
  return async (s) => {
    if (s.flag(AF.trialDone)) { await s.say('いけの すいもんの ハンドル。\nいまは みずが ぬいて ある。'); return; }
    const up = s.flag(flag);
    await s.say(`${pond + 1}ばんの いけの ハンドルだ。\nいまは みずが ${up ? 'あがって' : 'さがって'} いる。`);
    if (!(await s.yesno(up ? 'ハンドルを まわして みずを さげますか？' : 'ハンドルを まわして みずを あげますか？'))) return;
    s.sfx('crack');
    s.set(flag, !up);
    await s.wait(20);
    await s.say(up ? 'ゴボゴボ……\nいけの みずが ひいて どろの みちが でた！' : 'ザザーッ……\nいけに みずが みちて うきあしが ういた！');
  };
}

function resetPonds(s: ScriptCtx): void {
  for (const p of PONDS) s.set(p.flag, false);
}

const bellScript: Script = async (s) => {
  if (s.flag(AF.trialDone)) { await s.say('やりなおしの かね。\nいけは もう ひあがって いる。'); return; }
  if (!(await s.yesno('やりなおしの かねだ。 ならしますか？'))) return;
  s.sfx('chime');
  await s.say('カラーン、 カラーン！');
  await s.fadeOut(10);
  resetPonds(s);
  await s.fadeIn(10);
  await s.say('いけの みずが ぜんぶ\nはじめの ように ひいた！');
};

const guideScript: Script = async (s) => {
  if (s.flag(AF.trialGuide)) return;
  s.set(AF.trialGuide);
  s.faceToPlayer('tt_guide');
  const n = 'くすりの でし';
  await s.say('ようこそ、 くすりの ぬまぞのへ！\nヒシさまは おくの おんしつ。', n);
  await s.say('いけの ハンドルを まわすと\nみずが あがったり さがったり。', n);
  await s.say('みずが ひくと どろの みち。\nみずが みちると うきあしの はし。', n);
  await s.say('こまったら いりぐちの かねを ならしてね。\nいけが はじめに もどるよ。', n);
};

async function hasBadge(s: ScriptCtx, id: string): Promise<boolean> {
  return s.ext(({ game }) => game.save.badges.includes(id));
}

const hishiScript: Script = async (s) => {
  if (await medicineScript(s)) return;
  if (s.flag(AF.trialDone)) {
    await talk(s, 'hishi', null, 'どくと くすりは つかいかた ひとつ。\nわすれないで ね。');
    await talk(s, 'hishi', null, '…… ねむい。 おやすみ。');
    return;
  }
  const n = s.badges();
  await talk(s, 'hishi', null, '…… きたわね、 {player}。\nいけの みず、 ちゃんと よめてた。');
  if (n === 0) {
    await talk(s, 'hishi', null, 'あかしは まだ ひとつも ないの？\nなら わたしが いちばん さいしょ。');
    await talk(s, 'hishi', null, 'さいしょの くすりは にがい ほうが\nよく きくのよ。');
  } else if (n === 1) {
    if (await hasBadge(s, 'mb_wadachi')) await talk(s, 'hishi', null, 'アブミの あかし……。 あの ひと、\nまた おおごえで わらってた でしょ。');
    else await talk(s, 'hishi', null, 'あかしを ひとつ もってるのね。\nなら こちらも てかげん しない。');
  } else {
    await talk(s, 'hishi', null, 'うわさは きいてる。 はらも たにも\nかけぬけた みならいさん。');
    await talk(s, 'hishi', null, 'さいごが わたし なのね。\n…… にがさも さいごの いっぱい。');
  }
  await talk(s, 'hishi', null, 'しおは うそを つかない。\nうそを つくのは ひとの め。');
  await talk(s, 'hishi', null, 'あなたの めが ほんとうに\nしおを よめるか……');
  await talk(s, 'hishi', null, 'タカユカの しるべもり ヒシ。\n…… にがいわよ？');
  if (!(await s.battle('mh_leader_hishi'))) return;
  await talk(s, 'hishi', null, '…… あら。\nわたしの ほうが にがかった。');
  await talk(s, 'hishi', null, 'じゃあ アシナミの ちずを\nみせて もらえる？');
  await s.say('{player}は そくずちょうを\nヒシに みせた。');
  await talk(s, 'hishi', null, '…… ひきしおの すなの みち、\nみちしおの うきあしの はし。');
  await talk(s, 'hishi', null, 'しおみばしらの めもりまで。\nうん、 しおを あるいた ひとの ちず。');
  await talk(s, 'hishi', null, 'アシナミの しるべもりと して、\nこの ちずを みとめるわ。');
  await s.badge(BADGE_HISHI);
  await s.say('{player}は ヒシから\nひしの あかしを もらった！');
  await talk(s, 'hishi', null, 'それと これ。\nどくの わざの まきもの。');
  await s.give('tm_poison');
  await talk(s, 'hishi', null, 'どくの こに おしえて あげて。\nつかいかたを まちがえないで ね。');
  const now = s.badges();
  if (now <= 1) await talk(s, 'hishi', null, '…… そとで あなたの ともだちが\nまってた。 にもつを かかえてね。');
  else if (now === 2) await talk(s, 'hishi', null, 'そとで ハコベちゃんが まってる。\nなにか だいじな ものを もって。');
  else {
    await talk(s, 'hishi', null, 'みなみの 3くいき、 ぜんぶ\nまわったのね。 …… すごいわ。');
    await talk(s, 'hishi', null, 'そとで ハコベちゃんが まってる。\nいそいでた みたい。');
  }
  await talk(s, 'hishi', null, 'いけの みずは ぬいて おくわ。\n…… きを つけて かえって ね。');
  s.set(AF.trialDone);
};

function objects(): MapObj[] {
  return [
    // おんしつと ヒシ
    prop('greenhouse', 12, 1, { w: 4, h: 3, text: 'ヒシの おんしつ。\nガラスの なかで くすりぐさが しげっている。' }),
    { kind: 'npc', id: 'hishi_tr', x: HISHI_AT.x, y: HISHI_AT.y, sprite: CAST.hishi.char, facing: 'down', move: 'still', showIf: AF.hishiBack, script: hishiScript },
    sign(10, 4, 'しるべもり ヒシ\n「どくと くすりは つかいかた ひとつ」'),
    prop('herb_mud', 4, 2, { solid: true, text: 'にがそうな くすりぐさ。' }),
    prop('reed_flower', 23, 2, { solid: true, text: 'むらさきの あしの はな。' }),
    prop('drying_rack', 6, 3, { w: 2, h: 1 }),
    prop('drying_rack', 20, 3, { w: 2, h: 1 }),
    // ハンドル
    ...HANDLES.map((h) => prop('pond_handle', h.x, h.y, { script: handleScript(h.pond) })),
    // 弟子
    { kind: 'trainer', x: 16, y: 18, trainer: 'mh_tr_takayuka_1', sprite: 'mh_apothecary', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 16, y: 13, trainer: 'mh_tr_takayuka_2', sprite: 'mh_apothecary', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 23, y: 8, trainer: 'mh_tr_takayuka_3', sprite: 'mh_apothecary', facing: 'left', sight: 3 },
    // 入口
    prop('bell_post', 11, 21, { script: bellScript }),
    { kind: 'npc', id: 'tt_guide', x: 16, y: 21, sprite: 'girl', facing: 'left', move: 'still', script: async (s) => {
      await s.say('ハンドルで みずを あげさげ！\nこまったら かね！', 'くすりの でし');
    } },
    { kind: 'trigger', x: TT_ENTRY.x, y: TT_ENTRY.y, w: 1, h: 1, hideIf: AF.trialGuide, script: guideScript },
    prop('reeds', 1, 18), prop('reeds2', 26, 20), prop('reeds', 26, 13), prop('reeds2', 1, 8),
  ];
}

export const TRIAL_TAKAYUKA: MapDef = {
  id: 'trial_takayuka', name: 'くすりの ぬまぞの', theme: 'field', bgm: 'mh_trial', area: 'marsh', battleBg: 'field', noRide: true,
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night', 'evening'] }],
  rows: TER.rows,
  objects: objects(),
  tides: { layer: TER.layer, basins: TRIAL_BASINS },
  // 入りなおすと 池は はじめの 水位（ぜんぶ ひく）
  onEnter: async (s) => { if (!s.flag(AF.trialDone)) resetPonds(s); },
  warps: [{ x: TT_ENTRY.x, y: TT_H - 1, to: 'takayuka', tx: 20, ty: 1, entry: 'from_trial' }],
  entries: { from_takayuka: { x: TT_ENTRY.x, y: TT_ENTRY.y, facing: 'up' } },
};

