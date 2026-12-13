/**
 * ミハテ地方 第 2 幕（砂の海・雪の森・地底の洞窟都市）の 新しい 技（docs/v2/MONSTERS.md §4）と、
 * 第 2 幕の 種族に 足す 技（learnsets.ts の EXTRA_V2 に 1 行で まぜる）。
 * - movesMihate.ts の MOVES_V2 の さいごに 1 行で まぜる（決まりは movesMihate.ts の はじめと おなじ）
 * - ここに 書くのは §4 で 第 2 幕の 種族が おもに 覚える 技だけ。ほかの 幕の 種族が おもに 覚える 技
 *   （すなかみなり・うきしまのかげ・くろぬり）は movesMihateShared.ts（ほかの 幕と かさなったら まとめる）
 * - 処理は battle/engine/mihateAct2.ts（bloom_type・end_snow）と 今の cond の しくみ
 * - まだの 技（ダブル・場の 状態・しかけ）: ちずをひろげる・むれでかける・かたぐるま・くさりつなぎ・しるべいし・ひびわれのち
 */
import type { MoveData } from './schema';

export const MOVES_MIHATE_ACT2: MoveData[] = [
  // ── ほのお ──
  { id: 'yakeishi_nage', name: 'やけいしなげ', type: 'fire', cat: 'phys', power: 85, acc: 100, pp: 10, flags: ['bullet'], status: 'brn', statusChance: 10, cond: { weather: ['sand'] }, condPower: 1.3, desc: 'やけた いしを なげつける。すなあらしでは つよい。ときどき やけど。' },
  // ── くさ ──
  { id: 'yoimachi_no_hana', name: 'よいまちのはな', type: 'grass', cat: 'spec', power: 90, acc: 100, pp: 10, special: 'bloom_type', exclusive: true, desc: 'はなの ひかりを はなつ。ゆうがたと よるは フェアリーの わざに なる。' },
  // ── でんき ──
  { id: 'inabikari_no_michi', name: 'いなびかりのみち', type: 'electric', cat: 'phys', power: 70, acc: 100, pp: 15, flags: ['contact'], cond: { terrain: 'electric' }, condPrio: 1, desc: 'いなずまの みちを はしって ぶつかる。いなずまのにわでは さきに うごける。' },
  // ── こおり ──
  { id: 'kyokkou_no_maku', name: 'きょっこうのまく', type: 'ice', cat: 'spec', power: 90, acc: 100, pp: 10, status: 'par', statusChance: 30, exclusive: true, desc: 'オーロラの まくを おろす。ときどき まひさせる。' },
  { id: 'yuki_oroshi', name: 'ゆきおろし', type: 'ice', cat: 'phys', power: 100, acc: 90, pp: 10, special: 'end_snow', cond: { weather: ['snow'] }, condPower: 2, exclusive: true, desc: 'ためた ゆきを いっきに おとす。ゆきなら 2ばいで そのあと ゆきが やむ。' },
  // ── じめん ──
  { id: 'suna_moguri', name: 'すなもぐり', type: 'ground', cat: 'phys', power: 60, acc: 100, pp: 20, flags: ['contact'], cond: { weather: ['sand'] }, condPrio: 1, desc: 'すなに もぐって したから ぶつかる。すなあらしなら さきに うごける。' },
  // ── エスパー ──
  { id: 'hoshizora_no_ito', name: 'ほしぞらのいと', type: 'psychic', cat: 'spec', power: 70, acc: 100, pp: 15, boosts: { spe: -1 }, boostSelf: false, boostChance: 50, exclusive: true, desc: 'ひかる いとを からませる。すばやさを さげる ことが おおい。' },
  // ── ゴースト ──
  { id: 'yuki_akari', name: 'ゆきあかり', type: 'ghost', cat: 'spec', power: 80, acc: 100, pp: 10, status: 'frz', statusChance: 10, cond: { weather: ['snow'] }, condPower: 1.5, exclusive: true, desc: 'ゆきの あかりで まどわせる。ゆきなら つよい。ときどき こおらせる。' },
  // ── はがね ──
  { id: 'hikage_no_hari', name: 'ひかげのはり', type: 'steel', cat: 'phys', power: 80, acc: 100, pp: 10, cond: { time: ['morning', 'day'] }, condPower: 1.5, exclusive: true, desc: 'ひどけいの はりで つく。あさと ひるは いりょくが あがる。' },
  { id: 'satetsu_arashi', name: 'さてつあらし', type: 'steel', cat: 'spec', power: 90, acc: 90, pp: 10, target: 'foes', weatherAcc: { sand: 0 }, exclusive: true, desc: 'さてつの あらしを ふきつける。すなあらしなら かならず あたる。' },
];

/**
 * 第 2 幕の 種族に 足す 技（専用技と、§4 の「覚える種族」に 書かれた 技）。進化前で 覚える ものは 進化後にも 書く。
 * learnsets.ts の EXTRA_V2 に まぜる
 */
export const EXTRA_V2_ACT2: Record<string, [number, string][]> = {
  // 砂の海
  yoimachi: [[18, 'yoimachi_no_hana'], [28, 'kagerou_yurashi'], [36, 'koke_no_futon']],
  sunaoyogi: [[12, 'suna_moguri'], [22, 'satetsu_no_yoroi'], [26, 'yakeishi_nage'], [30, 'satetsu_arashi']],
  kanatokage: [[12, 'suna_moguri'], [22, 'satetsu_no_yoroi'], [26, 'yakeishi_nage'], [30, 'satetsu_arashi'], [38, 'kanazuchi_uchi'], [44, 'suna_kaminari']],
  kobuko: [[16, 'suna_moguri'], [26, 'yakeishi_nage']],
  shinkirou: [[16, 'suna_moguri'], [26, 'yakeishi_nage'], [34, 'kagerou_yurashi'], [38, 'yuureibune'], [42, 'ukishima_no_kage'], [46, 'kuronuri']],
  kagehakari: [[30, 'hikage_no_hari'], [34, 'satetsu_no_yoroi'], [40, 'kanazuchi_uchi']],
  kamakuran_mihate: [[20, 'yakeishi_nage'], [32, 'kagerou_yurashi']],
  // 雪の森
  yukienaga: [[26, 'yuki_shimaki']],
  soriko: [[8, 'koori_suberi']], yukiwatari: [[8, 'koori_suberi'], [30, 'nokake']],
  kororin_mihate: [[10, 'koori_suberi'], [24, 'fuyugomori']], nebukuro_mihate: [[10, 'koori_suberi'], [24, 'fuyugomori']],
  bonbori_mihate: [[18, 'yuki_akari'], [28, 'yuki_shimaki']], yomiakari_mihate: [[18, 'yuki_akari'], [28, 'yuki_shimaki']],
  kyokkou: [[20, 'yuki_shimaki'], [30, 'kyokkou_no_maku']],
  matsuryu_mihate: [[1, 'koke_no_futon'], [30, 'sakeme_no_kiba'], [38, 'yuki_oroshi'], [44, 'yuki_shimaki']],
  // 地底の洞窟都市
  itoboshi: [[16, 'hoshizora_no_ito']], chikaboshi: [[16, 'hoshizora_no_ito']],
  pirihige: [[12, 'inabikari_no_michi']], higeakari: [[12, 'inabikari_no_michi'], [34, 'kuronuri'], [38, 'yonaki_no_koe']],
  mowatake_mihate: [[14, 'doku_no_numeri']], dokugasa_mihate: [[14, 'doku_no_numeri']],
};
