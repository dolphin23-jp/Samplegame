/**
 * きりの とうげ・ノロシの トレーナー（レベルは docs/v2/WORLD.md §5「第3幕の道」46〜50）。
 * - きりの とうげ（sokusen12）4 人: 50〜54
 * - ノロシの みなと: ふなのりの ふうふ（ダブル。WORLD §7）48〜50
 * - のろし台の ぬりて 2 人（ゆうがた〜よる だけ。依頼 Q50）: 証 6 で 52〜54、証 7 で 57〜59
 * - みさきの てあわせじょ（まいしゅう ちがう 5 にん。証 6 / 7 / 8 で 50〜52 / 56〜58 / 62〜64）
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { CAST } from '../cast';

const mon = (species: string, level: number): TrainerMon => ({ species, level });

const ROUTE = { ai: 2 as const, prize: 40, bgm: 'mh_trainer_battle' };

export const NOROSHI_TRAINERS: TrainerDef[] = [
  // ---- きりの とうげ
  { id: 'mh_s12_iwao', cls: 'やまあるき', name: 'イワオ', sprite: 'hiker', ...ROUTE,
    party: [mon('hakuunseki', 50), mon('zeppeki', 51)],
    intro: 'とうげの くもは あしもとから\nわいて くるんだ。 しょうぶ！',
    lose: 'くもに まかれた きぶんだ……。',
    after: 'うえの きりは みちを まちがえると\nもとの ところへ もどされるぞ。' },
  { id: 'mh_s12_kazane', cls: 'かざうけ', name: 'カザネ', sprite: 'mh_glider', ...ROUTE,
    party: [mon('sorautai', 51), mon('taniwatari', 51), mon('agehibari', 52)],
    intro: 'かざうけの ほで とんで きたの。\nそらの こたちと しょうぶ よ！',
    lose: 'むかいかぜ だった みたい。',
    after: 'がけの とびだしだいから とべば\nしたの だんへ ひとっとび！' },
  { id: 'mh_s12_tsumugi', cls: 'たびの しょうにん', name: 'ツムギ', sprite: 'mh_merchant', ...ROUTE, prize: 70,
    party: [mon('kagehakari', 51), mon('shinkirou', 52), mon('mineoroshi', 52)],
    intro: 'ノロシで しいれた さかなを\nヨツツジへ はこぶ ところ。 いざ！',
    lose: 'にもつが おもくて\nうごけなかった……。',
    after: 'ノロシの したの みなとは\nきりの ひは まよいやすいんだ。' },
  { id: 'mh_s12_sen', cls: 'みならい そくずし', name: 'セン', sprite: 'mh_apprentice_m', ...ROUTE, prize: 50,
    party: [mon('kagehakari', 52), mon('chikaboshi', 53), mon('hakuunseki', 54)],
    intro: 'ぜんせんじょへ いく とちゅう？\nぼくも だ。 うでを みせて くれ。',
    lose: 'さすが あかし むっつ。\nかなわないや。',
    after: 'ぜんせんじょは のろしだいの\nひがしに あるよ。' },

  // ---- ノロシの みなと（ふなのりの ふうふ。ダブル）
  { id: 'mh_no_pair', cls: 'ふなのりの ふうふ', name: 'ウミと ナギ', sprite: 'sailor', sprite2: 'lass', format: 'double', ...ROUTE, prize: 48,
    party: [mon('namitobi', 52), mon('shiomachi', 52), mon('hanegai', 53), mon('orifune', 54)],
    intro: 'ふねを だせない きりの ひは\nふたりで しょうぶ するの！',
    lose: 'いきが あわなかったか……。\nまた れんしゅうだな。',
    after: 'よるの ていきせんは のろしの\nひかりを たよりに でるのよ。' },

  // ---- のろし台の ぬりて（ゆうがた〜よる。依頼 Q50 のろしの ばん）
  { id: 'mh_grunt_no_a', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_m.trainer, ai: 2, prize: 44, bgm: 'mh_yohaku_battle',
    party: [mon('nuritsubushi', 52), mon('dokumidori', 53)],
    tiers: { 6: [mon('nuritsubushi', 52), mon('dokumidori', 53)], 7: [mon('nuritsubushi', 57), mon('dokumidori', 58)] },
    intro: 'のろしの ひなんか きえれば いい。\nきりに ぜんぶ まかせれば いいんだ。',
    lose: 'ひが…… まぶしい……。',
    after: 'ちっ。 きょうは ひきあげだ。' },
  { id: 'mh_grunt_no_b', cls: 'ヨハクだん', name: 'ぬりて', sprite: CAST.yohaku_f.trainer, ai: 2, prize: 44, bgm: 'mh_yohaku_battle',
    party: [mon('hakeko', 52), mon('samidare', 53), mon('nuritsubushi', 54)],
    tiers: { 6: [mon('hakeko', 52), mon('samidare', 53), mon('nuritsubushi', 54)], 7: [mon('hakeko', 57), mon('samidare', 58), mon('nuritsubushi', 59)] },
    intro: 'てっぺんの ひに みずを かければ\nおわり。 じゃま しないで。',
    lose: 'うそ…… ひが きえない……。',
    after: 'きりは ちずを けして くれるのに。\nなんで ひなんか ともすの。' },
];

// ------------------------------------------------------------ ノロシの てあわせじょ
/** みさきの てあわせじょの あいて（証 6 から。第3幕の 道の トレーナーを つよく した もの） */
export const NOROSHI_DOJO_TRAINERS: TrainerDef[] = ([
  ['mh_ndojo_1', 'ふなのり', 'カモメ', 'sailor', ['namitobi', 'shiomachi', 'orifune']],
  ['mh_ndojo_2', 'やまあるき', 'ゴロウ', 'hiker', ['hakuunseki', 'zeppeki', 'kanatokage']],
  ['mh_ndojo_3', 'かざうけ', 'ソヨ', 'mh_glider', ['sorautai', 'taniwatari', 'kenkadako']],
  ['mh_ndojo_4', 'からて おう', 'タケル', 'ace_m', ['mineoroshi', 'yukiwatari', 'shiomachi']],
  ['mh_ndojo_5', 'つりびと', 'アミ', 'fisher', ['hanegai', 'samidare', 'namitobi']],
  ['mh_ndojo_6', 'きりよみ', 'モヤ', 'mystic', ['kiriga', 'chikaboshi', 'minawa']],
  ['mh_ndojo_7', 'みならい そくずし', 'ハル', 'mh_apprentice_m', ['mihariko', 'kagehakari', 'higeakari']],
  ['mh_ndojo_8', 'のろしもりの でし', 'アカリ', 'lass', ['gokousou', 'kyokkou', 'hakuunseki']],
] as const).map(([id, cls, name, sprite, [a, b, c]]) => ({
  id, cls, name, sprite, prize: 40, ai: 2 as const, bgm: 'mh_trainer_battle',
  party: [mon(a, 50), mon(b, 51), mon(c, 52)],
  tiers: {
    6: [mon(a, 50), mon(b, 51), mon(c, 52)],
    7: [mon(a, 56), mon(b, 57), mon(c, 58)],
    8: [mon(a, 62), mon(b, 63), mon(c, 64)],
  },
  intro: 'ノロシの てあわせ、\nきりより こいぞ！',
  lose: 'まいった！\nのろしより あつい うでだ。',
  after: 'また らいしゅう。\nあいては かわって いるぞ。',
} satisfies TrainerDef));

/** その 週の 5 にん（週の 番号で ずらす） */
export function noroshiDojoLineup(week: number): string[] {
  const n = NOROSHI_DOJO_TRAINERS.length;
  const start = ((week % n) + n) % n;
  return Array.from({ length: 5 }, (_, i) => NOROSHI_DOJO_TRAINERS[(start + i * 3) % n].id);
}
