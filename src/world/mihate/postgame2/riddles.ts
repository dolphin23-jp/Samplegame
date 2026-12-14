/**
 * ニジミの なぞなぞ（docs/v2/STORY.md §2.8・§4.4・§7 Q60）。
 *  - クリアの あと、ニジミは ヨツツジの いちば（yotsutsuji_market）で あそんで いる
 *  - 1 日 1 もん（日の 番号で えらぶ。こたえたら つぎの 日まで おしまい）。こたえは ミハテの 場所・モンスター・人の 3 たく
 *  - あたると ちいさな ほうび。5 もん あたると ニジミの とっておき（1 回だけ）
 */
import type { Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { dayHash, GAME_CLEAR, PG2, PG2V } from './flags';
import type { MapPatch } from './patch';

export interface Riddle {
  /** といかけ（1〜2 行） */
  q: string;
  /** えらぶ こたえ（3 つ） */
  choices: [string, string, string];
  /** あたりの ばんごう */
  answer: number;
}

export const RIDDLES: Riddle[] = [
  { q: 'ヒシが どくの しれんを ひらく\nまちは どーこだ？', choices: ['ワダチ', 'タカユカ', 'フイゴ'], answer: 1 },
  { q: 'ゆきの まち シラカバの\nしるべもりは だーれだ？', choices: ['ユメジ', 'トウゲ', 'ザラメ'], answer: 2 },
  { q: 'きりの うみで ねむって いた\nきりの ぬしの なまえは？', choices: ['ヒトヨジマ', 'イシブミ', 'アマノセキ'], answer: 0 },
  { q: 'ニイハリの さいしょの 3びき。\nみずの こは だーれだ？', choices: ['メバク', 'ハリコ', 'ヒコロ'], answer: 1 },
  { q: 'てんそくの とうの よにん。\nゆうひの まを まもるのは？', choices: ['コチ', 'ホクシン', 'イリヒ'], answer: 2 },
  { q: 'ちかの ほしぞこの ほらが\nある まちは どーこだ？', choices: ['ソコゾラ', 'イサゴ', 'ネユキ'], answer: 0 },
  { q: 'ヒツジグモの もう ひとつの\nタイプは なーんだ？', choices: ['くさ', 'こおり', 'ひこう'], answer: 2 },
  { q: 'くもの かよいじの もんを\nまもって いた ぬしは？', choices: ['アマノセキ', 'ホシヨミ', 'ヒトヨジマ'], answer: 0 },
  { q: 'ケイの いえの ちずてんの\nなまえは なーんだ？', choices: ['フイゴ', 'ワダチ', 'スミナワ'], answer: 2 },
  { q: 'アブミの むすこで しれんの\nあんないがかりは だーれだ？', choices: ['コマ', 'タビ', 'ハコベ'], answer: 0 },
  { q: 'ヨハクだんの だんちょう だった\nひとは だーれだ？', choices: ['カスレ', 'ウスズミ', 'ボカシ'], answer: 1 },
  { q: 'はれた よるにだけ そらを\nわたる ほしの こは？', choices: ['ホシヨミ', 'キタボシ', 'ノロシガミ'], answer: 0 },
];

/** あたりの ほうび（日で かわる） */
export const RIDDLE_REWARDS: [string, number][] = [['pp_drop', 1], ['high_capsule', 2], ['revive', 1], ['cure_all', 2], ['repel_l', 2]];
/** 5 もん あたった ときの とっておき（1 回だけ） */
export const RIDDLE_BONUS: [string, number] = ['nature_mint', 2];
export const RIDDLE_BONUS_AT = 5;

export const riddleOfDay = (day: number): number => dayHash(day) % RIDDLES.length;

export const NIJIMI_MAP = 'yotsutsuji_market';
export const NIJIMI_NPC = 'pg2_nijimi';

const nijimiScript: Script = async (s: ScriptCtx) => {
  const day = s.clock().day;
  const first = !s.flag(PG2.nijimiMet);
  s.set(PG2.nijimiMet);
  if (first) {
    await talk(s, 'nijimi', 'にやにや', 'あっ、 {player}！ ひまなの？\nひま だよね？');
    await talk(s, 'nijimi', 'ウインク', 'まいにち ひとつ なぞなぞ だすから\nあてて みて。 あたったら いい もの あげる！');
  }
  if (s.getVar(PG2V.riddleDay) === day + 1) {
    await talk(s, 'nijimi', 'ふくれる', 'きょうの なぞなぞは おしまい！\nあした また きてね。');
    return;
  }
  const r = RIDDLES[riddleOfDay(day)];
  await talk(s, 'nijimi', 'にやにや', 'じゃあ いくよー。');
  await talk(s, 'nijimi', null, r.q);
  const pick = await s.choose('こたえは どれ？', r.choices, false);
  s.setVar(PG2V.riddleDay, day + 1);
  if (pick !== r.answer) {
    await talk(s, 'nijimi', 'にやにや', `ぶっぶー！ こたえは\n${r.choices[r.answer]} でした！`);
    await talk(s, 'nijimi', 'ウインク', 'あした また ちょうせん してね！');
    return;
  }
  const wins = s.getVar(PG2V.riddleWins) + 1;
  s.setVar(PG2V.riddleWins, wins);
  await talk(s, 'nijimi', 'びっくり', 'せいかーい！ やるじゃん！');
  const [item, n] = RIDDLE_REWARDS[day % RIDDLE_REWARDS.length];
  await s.give(item, n);
  if (wins === RIDDLE_BONUS_AT) {
    await talk(s, 'nijimi', 'まじめ', `${RIDDLE_BONUS_AT}もんも あてた ひとは はじめて。\n…… これ、 とっておき。`);
    await s.give(RIDDLE_BONUS[0], RIDDLE_BONUS[1]);
  }
};

export const NIJIMI_PATCHES: MapPatch[] = [{
  map: NIJIMI_MAP,
  objects: [{ kind: 'npc', id: NIJIMI_NPC, x: 13, y: 5, sprite: CAST.nijimi.char, facing: 'left', move: 'still', showIf: GAME_CLEAR, script: nijimiScript }],
}];
