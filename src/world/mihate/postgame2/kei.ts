/**
 * ケイとの 毎週の 勝負（docs/v2/STORY.md §2.8・§3.1「クリア後は 毎週」、WORLD.md §5「ケイ（毎週）80〜85」）。
 *  - クリアの あと、ケイは スミナワ ちずてん（motoi_suminawa）に いる。週に 1 回 勝負できる
 *  - 手持ちは 週ごとに 3 とおり（weekOf(day) % 3）× ケイの 1 匹め 3 とおり（主人公の 苦手な タイプ）
 *  - 勝つと mh_pg_kei_weekly（はじめて）、mh_kei_wins が ふえる。ほうびは 週ごと
 *  - ツヅリ（ケイの あね）も 家に もどって いる（はなすだけ）
 */
import type { MapObj, ScriptCtx, TrainerDef } from '../../types';
import { Q52 } from '../climax/letter';
import { CAST, talk } from '../cast';
import { keiTrainerId, MH_VARS } from '../story';
import { GAME_CLEAR, PG2, PG2V, weekNow, wonThisWeek } from './flags';
import type { MapPatch } from './patch';
import { strong } from './team';

/** ケイの 1 匹めの 3 だんめ（tensoku/trainers.ts と おなじ。主人公の 最初の 1 匹 0/1/2 → ほのお/みず/くさ） */
const KEI_ACE = ['noroshigami', 'kitaboshi', 'kokeyama'] as const;

/** 週ごとの 手持ち（エースの まえの 5 匹）。どれも ケイの これまでの なかまと ミハテの つよい 種 */
export const KEI_WEEK_VARIANTS: { name: string; mons: [string, number][] }[] = [
  { name: 'そら', mons: [['sorautai', 80], ['kagehakari', 81], ['kanatokage', 82], ['meiseki', 82], ['tsurugiuo', 83]] },
  { name: 'たに', mons: [['taniwatari', 81], ['kagiwake', 81], ['tsurugiuo', 82], ['raiseki', 82], ['kenkadako', 83]] },
  { name: 'うみ', mons: [['hauchiwa', 80], ['fuusha', 81], ['shiokaze', 82], ['hakuunseki', 83], ['kanatokage', 83]] },
];

export const keiWeeklyId = (variant: number, playerIndex: number): string => keiTrainerId(`mh_pg2_kei_${variant}`, playerIndex);
export const keiVariantOf = (week: number): number => ((week % KEI_WEEK_VARIANTS.length) + KEI_WEEK_VARIANTS.length) % KEI_WEEK_VARIANTS.length;

const KEI_INTROS = [
  'こんしゅうの ちずは そらから かいた。\n…… みせて やる！',
  'たにの そこから かいた ちずだ。\nこんどは まけない！',
  'うみの うえの せんも ひいた。\nぼくの ちずは まだ のびる！',
];

export const KEI_WEEKLY_TRAINERS: TrainerDef[] = KEI_WEEK_VARIANTS.flatMap((v, vi) => [0, 1, 2].map((pi): TrainerDef => ({
  id: keiWeeklyId(vi, pi), cls: 'そくずし', name: 'ケイ', sprite: CAST.kei.trainer, face: 'mh_kei_determined',
  prize: 120, ai: 3, bgm: 'mh_rival_battle', items: ['drop_max', 'drop_max'],
  party: [...v.mons.map(([sp, lv]) => strong(sp, lv)), strong(KEI_ACE[pi], 85, { item: 'endure_sash' })],
  intro: KEI_INTROS[vi],
  lose: '…… また まけた。\nでも、 きょうの ちずも わるく ない。',
  after: 'らいしゅうも ここで まってる。',
})));

export const KEI_FIRST_REWARD: [string, number] = ['pp_spring', 2];
export const KEI_WEEKLY_REWARD: [string, number] = ['pp_drop', 2];

async function keiWeekly(s: ScriptCtx): Promise<void> {
  if (wonThisWeek(s, PG2V.keiWeek)) {
    await talk(s, 'kei', 'すまし', 'こんしゅうの しょうぶは おわりだ。\nいまは つぎの ちずを かいてる。');
    await talk(s, 'kei', 'ほほえむ', 'らいしゅう また こい、 {player}。');
    return;
  }
  const wins = s.getVar(MH_VARS.keiWins);
  await talk(s, 'kei', 'すまし', wins >= 6 ? '{player}。 きたな。\nまってたよ。' : '{player}。 そくずしに なっても\nぼくらの しょうぶは つづく。');
  await talk(s, 'kei', 'きりっ', 'しゅうに いちど、 ここで しょうぶだ。\nスミナワの なまえで。');
  if (!(await s.yesno('ケイと しょうぶ しますか？'))) {
    await talk(s, 'kei', 'むっ', '…… じゅんびが できたら こい。');
    return;
  }
  const v = keiVariantOf(weekNow(s));
  const won = await s.battle(keiWeeklyId(v, s.getVar(MH_VARS.starter)), { canLose: true });
  if (!won) { await talk(s, 'kei', 'ほほえむ', '…… ぼくの かちだ。\nでも また いつでも こい。'); return; }
  s.setVar(PG2V.keiWeek, weekNow(s));
  s.setVar(MH_VARS.keiWins, wins + 1);
  const first = !s.flag(PG2.keiWeekly);
  s.set(PG2.keiWeekly);
  await talk(s, 'kei', 'ほほえむ', 'これ、 もって いけ。\nつぎも ぜんりょくで こいよ。');
  const [item, n] = first ? KEI_FIRST_REWARD : KEI_WEEKLY_REWARD;
  await s.give(item, n);
}

async function tsuzuriTalk(s: ScriptCtx): Promise<void> {
  // ノロシの やどで てがみを たのまれる まえに クリアした とき: いえで おなじ てがみを たのむ（とどけ先の おかあさんは おなじ へや）
  const q52 = s.quest(Q52);
  if (q52 === 'available') {
    await talk(s, 'tsuzuri', 'さみしくほほえむ', 'おかえり、 {player}。\n…… ねえ、 ひとつ たのんでも いい？');
    await talk(s, 'tsuzuri', 'なみだ', 'ノロシで かいた てがみ、 まだ\nわたせて いないの。 かおを みると いえなくて。');
    if (await s.questStart(Q52)) await talk(s, 'tsuzuri', 'ほっとする', 'かあさんは みせの おく。\n…… ありがとう。');
    return;
  }
  if (q52 === 'active') {
    await talk(s, 'tsuzuri', 'さみしくほほえむ', 'てがみ、 かあさんに\nわたして くれた？');
    return;
  }
  await talk(s, 'tsuzuri', 'ほっとする', 'おかえり、 {player}。\n…… ただいま、 かな。 わたしの ほうが。');
  await talk(s, 'tsuzuri', 'きめたかお', 'いま ケイと いえの ちずを\nいちから かきなおして いるの。');
  await talk(s, 'tsuzuri', 'さみしくほほえむ', 'ケイ、 まいしゅう あなたが くるのを\nたのしみに してるの。 ないしょね。');
}

const KEI_OBJECTS: MapObj[] = [
  { kind: 'npc', id: 'pg2_kei', x: 6, y: 5, sprite: CAST.kei.char, facing: 'down', move: 'still', showIf: GAME_CLEAR, script: keiWeekly },
  { kind: 'npc', id: 'pg2_tsuzuri', x: 11, y: 6, sprite: CAST.tsuzuri.char, facing: 'left', move: 'still', showIf: GAME_CLEAR, script: tsuzuriTalk },
];

export const KEI_PATCHES: MapPatch[] = [{ map: 'motoi_suminawa', objects: KEI_OBJECTS }];
