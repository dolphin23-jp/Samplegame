/**
 * 本編（ミハテ）の 新しい 技（docs/v2/MONSTERS.md §4）。P2 で つかう 種族の ぶん。
 * - 体験版の MOVE_LIST とは べつの 表（MOVE_LIST に 足すと 体験版の 150 種の 覚える技が ずれるため。§8.4）。
 *   体験版の 種族は MOVE_LIST だけ、新しい 種族は 両方から 自動で えらぶ（learnsets.ts）
 * - exclusive（専用技）は 自動で えらばず、learnsets.ts の EXTRA_V2 で 覚えさせる
 * - 天気・時間・フィールド・おいかぜの 条件は cond と condPower・condPrio・condHits・condBoosts（処理は battle/engine/mihate.ts）。
 *   霧（fog）は 戦闘の 天気（フィールドの 霧と きりのいのり。処理は battle/engine/mihateAct3.ts）
 * - わざマシンの 番号（45〜）は 技マシンの 置き場所と あわせて あとで きめる
 * - まだの 技: ダブル用（むれでかける・かたぐるま など）、どろかべ など（きりのいのりは movesMihateAct3.ts）
 *   （しおだまり・ひびわれのち・しるべいし・うきしまのかげ ほかは movesMihateAct1.ts）
 */
import { MOVES_MIHATE_ACT1 } from './movesMihateAct1';
import { MOVES_MIHATE_ACT2 } from './movesMihateAct2';
import { MOVES_MIHATE_ACT3 } from './movesMihateAct3';
import { MOVES_MIHATE_SHARED } from './movesMihateShared';
import { MOVES_TOKOHARU } from './movesTokoharu';
import { MOVES_NEW_ERA } from './movesNewEra';
import { MOVES_DOUBLES } from './movesDoubles';
import type { MoveData } from './schema';

export const MOVES_V2: MoveData[] = [
  // ── ノーマル ──
  { id: 'nokake', name: 'のかけ', type: 'normal', cat: 'phys', power: 70, acc: 100, pp: 15, flags: ['contact'], boosts: { spe: 1 }, boostSelf: true, desc: 'のはらを かけぬけて ぶつかる。じぶんの すばやさが あがる。' },
  { id: 'mukumuku_gumo', name: 'むくむくぐも', type: 'normal', cat: 'spec', power: 80, acc: 100, pp: 10, special: 'form_type', exclusive: true, desc: 'けの くもを ふくらませて ぶつける。すがたの タイプの わざに なる。' },
  { id: 'fuyugomori', name: 'ふゆごもり', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 5, target: 'self', special: 'rest', cond: { weather: ['snow'] }, desc: 'ねむって HPと じょうたいを なおす。ゆきなら はやく おきる。' },
  // ── ほのお ──
  { id: 'noroshiage', name: 'のろしあげ', type: 'fire', cat: 'spec', power: 70, acc: 100, pp: 20, special: 'pivot', exclusive: true, desc: 'のろしを あげて こうげきし てもちの なかまと こうたいする。' },
  { id: 'yakiharai', name: 'やきはらい', type: 'fire', cat: 'spec', power: 80, acc: 100, pp: 15, target: 'foes', special: 'clear_grassy', cond: { terrain: 'grassy' }, condPower: 1.5, desc: 'くさを やきはらう。わかばのにわを けすと いりょくが あがる。' },
  { id: 'kagerou_yurashi', name: 'かげろうゆらし', type: 'fire', cat: 'spec', power: 85, acc: 85, pp: 10, weatherAcc: { sun: 0 }, confuse: 30, desc: 'かげろうで まどわせる。はれなら かならず あたり こんらんも。' },
  { id: 'yukidoke_no_homura', name: 'ゆきどけのほむら', type: 'fire', cat: 'spec', power: 80, acc: 100, pp: 10, flags: ['thaw'], cond: { weather: ['snow'] }, condPower: 2, exclusive: true, desc: 'ゆきを とかす ほのおを はなつ。ゆきの ときは いりょく 2ばい。' },
  // ── みず ──
  { id: 'kitaboshi_shirube', name: 'きたぼしのしるべ', type: 'water', cat: 'spec', power: 90, acc: 0, pp: 10, exclusive: true, desc: 'きたぼしの ひかりを つのに あつめて うつ。かならず あたる。' },
  { id: 'shiodoki_no_nami', name: 'しおどきのなみ', type: 'water', cat: 'spec', power: 60, acc: 100, pp: 15, cond: { weather: ['rain'] }, condPower: 2, desc: 'しおの みちる なみを ぶつける。あめの ときは いりょく 2ばい。' },
  { id: 'doromizu_nagashi', name: 'どろみずながし', type: 'water', cat: 'phys', power: 85, acc: 90, pp: 10, target: 'foes', boosts: { acc: -1 }, boostSelf: false, boostChance: 30, desc: 'どろみずを ながして おしよせる。ときどき めいちゅうを さげる。' },
  { id: 'koori_wari_no_tsuno', name: 'こおりわりのつの', type: 'water', cat: 'phys', power: 80, acc: 100, pp: 15, flags: ['contact'], special: 'screen_break', desc: 'つので あいての かべを わってから つきさす。' },
  // ── くさ ──
  { id: 'michihiraki', name: 'みちひらき', type: 'grass', cat: 'phys', power: 75, acc: 100, pp: 10, flags: ['contact'], special: 'rapid_spin', exclusive: true, desc: 'みちを きりひらく たいあたり。じぶんの ばの しかけを はらう。' },
  { id: 'koke_no_futon', name: 'こけのふとん', type: 'grass', cat: 'status', power: 0, acc: 0, pp: 10, target: 'self', special: 'moss_heal', desc: 'こけに くるまって HPを かいふく。あめなら たくさん なおる。' },
  { id: 'susukinami', name: 'すすきなみ', type: 'grass', cat: 'spec', power: 70, acc: 100, pp: 15, target: 'foes', flags: ['wind'], boosts: { spe: -1 }, boostSelf: false, boostChance: 30, desc: 'すすきを なびかせる かぜ。ときどき すばやさを さげる。' },
  { id: 'hozue_uchi', name: 'ほずえうち', type: 'grass', cat: 'phys', power: 75, acc: 100, pp: 15, flags: ['slice'], crit: 1, exclusive: true, desc: 'みのった ほで うちすえる。きゅうしょに あたりやすい。' },
  // ── でんき ──
  { id: 'mawari_denki', name: 'まわりでんき', type: 'electric', cat: 'spec', power: 75, acc: 100, pp: 15, cond: { sideBreeze: true }, condPower: 2, desc: 'はねを まわして でんきを おこす。おいかぜの なかなら 2ばい。' },
  // ── こおり ──
  { id: 'yuki_shimaki', name: 'ゆきしまき', type: 'ice', cat: 'spec', power: 70, acc: 95, pp: 15, target: 'foes', flags: ['wind'], status: 'frz', statusChance: 10, cond: { weather: ['snow'] }, condPower: 1.5, desc: 'ゆきを まきあげる かぜ。ゆきなら つよい。ときどき こおらせる。' },
  { id: 'koori_suberi', name: 'こおりすべり', type: 'ice', cat: 'phys', power: 60, acc: 100, pp: 20, flags: ['contact'], cond: { weather: ['snow'] }, condPrio: 1, desc: 'こおりの うえを すべって ぶつかる。ゆきなら さきに うごける。' },
  // ── かくとう ──
  { id: 'iwahada_keri', name: 'いわはだけり', type: 'fighting', cat: 'phys', power: 70, acc: 100, pp: 20, flags: ['contact'], special: 'pivot', desc: 'いわはだを けって とびのき てもちの なかまと こうたいする。' },
  { id: 'dorohane_jump', name: 'どろはねジャンプ', type: 'fighting', cat: 'phys', power: 85, acc: 90, pp: 10, flags: ['contact'], boosts: { acc: -1 }, boostSelf: false, boostChance: 30, exclusive: true, desc: 'どろを はねあげて とびかかる。ときどき めいちゅうを さげる。' },
  // ── どく ──
  { id: 'bugaku_no_mai', name: 'ぶがくのまい', type: 'poison', cat: 'status', power: 0, acc: 0, pp: 20, target: 'self', boosts: { spa: 1, spe: 1 }, boostSelf: true, exclusive: true, desc: 'しずかに まう。とくこうと すばやさが あがる。' },
  { id: 'numa_no_dokuki', name: 'ぬまのどくき', type: 'poison', cat: 'spec', power: 75, acc: 100, pp: 15, target: 'foes', status: 'psn', statusChance: 30, desc: 'ぬまの どくの けむりを ふきつける。ときどき どくに する。' },
  { id: 'doku_no_numeri', name: 'どくのぬめり', type: 'poison', cat: 'spec', power: 65, acc: 100, pp: 20, boosts: { spe: -1 }, boostSelf: false, boostChance: 50, desc: 'どくの ぬめりを あびせる。すばやさを さげる ことが おおい。' },
  // ── ひこう ──
  { id: 'hibari_no_koe', name: 'ひばりのこえ', type: 'flying', cat: 'spec', power: 90, acc: 100, pp: 10, flags: ['sound'], boosts: { spa: -1 }, boostSelf: false, boostChance: 30, exclusive: true, desc: 'そらから たかく さえずる。ときどき あいての とくこうを さげる。' },
  { id: 'nobori_kiryuu', name: 'のぼりきりゅう', type: 'flying', cat: 'status', power: 0, acc: 0, pp: 15, target: 'self', boosts: { spe: 1 }, boostSelf: true, cond: { weather: ['sun'] }, condBoosts: { spe: 2 }, desc: 'のぼる かぜに のる。すばやさが あがる。はれなら ぐーんと。' },
  { id: 'namikiri_kakkuu', name: 'なみきりかっくう', type: 'flying', cat: 'phys', power: 80, acc: 100, pp: 10, flags: ['contact'], cond: { weather: ['rain'] }, condPower: 1.5, desc: 'なみを きって かっくうし ぶつかる。あめの ときは つよい。' },
  // ── むし ──
  { id: 'yuugure_no_mure', name: 'ゆうぐれのむれ', type: 'bug', cat: 'spec', power: 20, acc: 100, pp: 15, hits: [2, 5], cond: { time: ['evening', 'night'] }, condHits: [5, 5], exclusive: true, desc: 'むれで おそう。2〜5かい あたる。ゆうがたと よるは 5かい。' },
  { id: 'sakibashiri', name: 'さきばしり', type: 'bug', cat: 'phys', power: 45, acc: 100, pp: 20, prio: 1, flags: ['contact'], exclusive: true, desc: 'だれよりも さきに はしりこむ。かならず さきに こうげきできる。' },
  { id: 'fuwari_ito', name: 'ふわりいと', type: 'bug', cat: 'status', power: 0, acc: 0, pp: 10, target: 'self', special: 'float', boosts: { spe: 1 }, boostSelf: true, exclusive: true, desc: 'いとで うかぶ。すばやさが あがり 3ターン じめんの わざを うけない。' },
  // ── ゴースト ──
  { id: 'yuureibune', name: 'ゆうれいぶね', type: 'ghost', cat: 'phys', power: 90, acc: 90, pp: 10, dualType: 'water', desc: 'まぼろしの ふねで のりあげる。みずの あいしょうも かかる。' },
  // ── ドラゴン ──
  { id: 'sakeme_no_kiba', name: 'さけめのきば', type: 'dragon', cat: 'phys', power: 80, acc: 100, pp: 15, flags: ['contact', 'bite'], boosts: { def: -1 }, boostSelf: false, boostChance: 30, desc: 'だいちの さけめのような きばで かむ。ぼうぎょを さげる ことも。' },
  // ── あく ──
  { id: 'yonaki_no_koe', name: 'よなきのこえ', type: 'dark', cat: 'spec', power: 70, acc: 100, pp: 15, target: 'foes', flags: ['sound'], boosts: { atk: -1 }, boostSelf: false, boostChance: 30, desc: 'よるに なきさけぶ。ときどき あいての こうげきを さげる。' },
  // ── はがね ──
  { id: 'satetsu_no_yoroi', name: 'さてつのよろい', type: 'steel', cat: 'status', power: 0, acc: 0, pp: 15, target: 'self', boosts: { def: 1 }, boostSelf: true, cond: { weather: ['sand'] }, condBoosts: { def: 1, spd: 1 }, desc: 'さてつを まとう。ぼうぎょが あがる。すなあらしなら とくぼうも。' },
  { id: 'kanazuchi_uchi', name: 'かなづちうち', type: 'steel', cat: 'phys', power: 85, acc: 100, pp: 10, flags: ['contact'], boosts: { def: -1 }, boostSelf: false, boostChance: 20, desc: 'かなづちのように うちつける。ときどき ぼうぎょを さげる。' },
  // ── フェアリー ──
  { id: 'kiri_no_shizuku', name: 'きりのしずく', type: 'fairy', cat: 'spec', power: 70, acc: 100, pp: 15, cond: { weather: ['fog'] }, condPower: 2, desc: 'きりの しずくを とばす。きりの なかでは いりょく 2ばい。' },
  // ───── 第 1 幕と なかほど（movesMihateAct1.ts）─────
  ...MOVES_MIHATE_ACT1,
  // 第 2 幕（砂の海・雪の森・地底の洞窟都市）と、ほかの 幕と かさなる 技
  ...MOVES_MIHATE_ACT2,
  ...MOVES_MIHATE_SHARED,
  // 第 3 幕と クリア後（霧の群島・天のふち高地・消された島・うつろいの遺跡・伝説と幻）
  ...MOVES_MIHATE_ACT3,
  // 第 3 地方（トコハル）の 新しい 技（25 種。すべて extraOnly: true）
  ...MOVES_TOKOHARU,
  // 新環境（30 傑）の 新しい 技（14 種。すべて extraOnly: true）
  ...MOVES_NEW_ERA,
  ...MOVES_DOUBLES,
];
