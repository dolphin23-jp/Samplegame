/**
 * 体験版（ソラツギ地方）の つぎの 目あて（docs/v2/FEATURES.md §10、物語の 流れは docs/WORLD.md §3）。
 * 表の 順に 見て、まだ おわっていない 先頭が いまの 目あて（game/quests.ts の currentGoals）。
 * target は 目あての マップ（地図の 印と、せってい「みちしるべ」の 矢印の 行き先）。
 */
import type { GoalDef } from '../game/quests';
import { FLAGS } from './story';

export const GOALS: GoalDef[] = [
  // 序章
  { until: { flag: FLAGS.gotStarter }, text: 'けんきゅうじょで ツクモはかせに あおう', target: 'lab_in' },
  { until: { flag: FLAGS.rival1 }, text: '1ばんどうろを きたへ すすもう', target: 'kazami' },
  // 第1章
  { until: { badge: 'b1' }, text: 'カザミしの しれんで ハヤテに いどもう', target: 'trial1' },
  { until: { flag: 'forest_grunts_gone' }, text: 'ひがしの ささやきの もりへ いこう', target: 'sasayaki_forest' },
  { until: { badge: 'b2' }, text: 'コモレビむらの しれんで ホタルに いどもう', target: 'trial2' },
  { until: { flag: 'mine_event_done' }, text: 'カネヤマこうどうの おくを しらべよう', target: 'kaneyama_mine_b1' },
  { until: { badge: 'b3' }, text: 'カネヤマちょうの しれんで テツジに いどもう', target: 'trial3' },
  // 第2章
  { until: { flag: 'rival2_done' }, text: '4ばんどうろを ひがしへ すすもう', target: 'minato' },
  { until: { flag: 'minato_met_raika' }, text: 'みなとまちの ミナトしへ いこう', target: 'minato' },
  { until: { flag: 'minato_wh_cleared' }, text: 'みなとの そうこの ようすを みにいこう', target: 'minato_warehouse' },
  { until: { badge: 'b4' }, text: 'ミナトしの しれんで ライカに いどもう', target: 'trial4' },
  { until: { badge: 'b5' }, text: 'うみを わたって シオサイじまの しれんへ', target: 'trial5' },
  { until: { flag: FLAGS.gotWindFeather }, text: 'シオサイじまの とうだいもりに あおう', target: 'shiosai' },
  { until: { flag: FLAGS.volcanoBaseCleared }, text: 'ホムラじまの ひみつきちを とめよう', target: 'volcano_base_2f' },
  { until: { badge: 'b6' }, text: 'ホムラじまの しれんで カガリに いどもう', target: 'trial6' },
  // 第3章
  { until: { flag: 'ch3_yunagi_met' }, text: 'こと ツキミヤの おおやしろへ いこう', target: 'tsukimiya_shrine' },
  { until: { flag: 'ch3_rival3_done' }, text: 'ツキミヤで {rival}が よんでいる', target: 'tsukimiya' },
  { until: { badge: 'b7' }, text: 'ツキミヤの しれんで ミコに いどもう', target: 'trial7' },
  { until: { flag: FLAGS.bridgeOpen }, text: 'だいいせきの おくへ すすもう', target: 'ruins_3f' },
  { until: { badge: 'b8' }, text: 'アマツシマの しれんで リュウゼンに いどもう', target: 'trial8' },
  { until: { flag: FLAGS.yunagiDefeated }, text: 'そらの さいだんで ユウナギを とめよう', target: 'sky_altar' },
  { until: { flag: FLAGS.gameClear }, text: 'てんくうの とうの いただきを めざそう', target: 'sky_tower_top' },
  // クリアの あと
  { when: { flag: FLAGS.gameClear }, until: { visited: 'kazashirube_lobby' }, text: 'アマツシマの にしの こじまへ いってみよう', target: 'kazashirube' },
];
