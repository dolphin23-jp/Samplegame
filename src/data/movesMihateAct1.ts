/**
 * 本編（ミハテ）第 1 幕と なかほどの 種族（speciesMihateAct1.ts）で つかう 新しい 技（docs/v2/MONSTERS.md §4）。
 * - どれも extraOnly（または exclusive）: 覚える技の 自動生成に 入れず、learnsets.ts の EXTRA_V2（EXTRA_V2_ACT1）で 覚えさせる。
 *   あとから 足した 技で、もう ある 本編の 種族の 覚える技が ずれないように
 * - 処理は battle/engine/mihate.ts（random_power・ignore_evasion・lock_on・crack・survey・guidepost・tidepool）
 * - うきしまのかげの「霧のときは 60%」は 霧を 戦闘の 天気に 入れるまで はたらかない（P3）。いまは いつも 30%
 */
import type { MoveData } from './schema';

export const MOVES_MIHATE_ACT1: MoveData[] = [
  // ── ノーマル ──
  { id: 'chizu_wo_hirogeru', name: 'ちずをひろげる', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 10, target: 'allySide', doubles: true, special: 'survey', extraOnly: true, desc: '5ターンの あいだ みかたの わざが あたりやすく なる。' },
  // ── ほのお ──
  { id: 'yakeishi_nage', name: 'やけいしなげ', type: 'fire', cat: 'phys', power: 85, acc: 100, pp: 10, flags: ['bullet'], status: 'brn', statusChance: 10, cond: { weather: ['sand'] }, condPower: 1.3, extraOnly: true, desc: 'やけた いしを なげつける。すなあらしで つよく ときどき やけど。' },
  // ── みず ──
  { id: 'shiodamari', name: 'しおだまり', type: 'water', cat: 'status', power: 0, acc: 0, pp: 10, target: 'allySide', doubles: true, special: 'tidepool', extraOnly: true, desc: '5ターンの あいだ みかた ぜんいんの HPが すこしずつ もどる。' },
  // ── どく ──
  { id: 'dokumi_no_saezuri', name: 'どくみのさえずり', type: 'poison', cat: 'spec', power: 70, acc: 100, pp: 15, flags: ['sound'], special: 'venoshock', exclusive: true, desc: 'けいこくの うたを うたう。あいてが どくなら いりょく 2ばい。' },
  // ── じめん ──
  { id: 'dansou_zure', name: 'だんそうずれ', type: 'ground', cat: 'phys', power: 120, acc: 85, pp: 5, target: 'all', flags: ['quake'], boosts: { spe: -1 }, boostSelf: true, exclusive: true, desc: 'だいちの そうを ずらす。うったあと じぶんの すばやさが さがる。' },
  { id: 'suna_moguri', name: 'すなもぐり', type: 'ground', cat: 'phys', power: 60, acc: 100, pp: 20, flags: ['contact'], cond: { weather: ['sand'] }, condPrio: 1, extraOnly: true, desc: 'すなに もぐって ぶつかる。すなあらしなら さきに うごける。' },
  { id: 'hibiware_no_chi', name: 'ひびわれのち', type: 'ground', cat: 'status', power: 0, acc: 0, pp: 20, target: 'foeSide', special: 'crack', extraOnly: true, desc: 'あいての ばの じめんを ひびわれさせ でてきた あいてを きずつける。' },
  // ── ひこう ──
  { id: 'takoito_giri', name: 'たこいとぎり', type: 'flying', cat: 'phys', power: 85, acc: 100, pp: 10, flags: ['slice'], crit: 1, exclusive: true, desc: 'ガラスを まぶした いとで きりつける。きゅうしょに あたりやすい。' },
  // ── エスパー ──
  { id: 'ukishima_no_kage', name: 'うきしまのかげ', type: 'psychic', cat: 'spec', power: 85, acc: 100, pp: 10, boosts: { acc: -1 }, boostSelf: false, boostChance: 30, extraOnly: true, desc: 'うかぶ しまの かげを みせる。ときどき めいちゅうを さげる。' },
  { id: 'suishou_no_me', name: 'すいしょうのめ', type: 'psychic', cat: 'spec', power: 80, acc: 100, pp: 10, crit: 1, special: 'ignore_evasion', exclusive: true, desc: 'すいしょうの めで みぬいて うつ。かいひを むしし きゅうしょにも。' },
  { id: 'saguri_no_furiko', name: 'さぐりのふりこ', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 15, target: 'foe', special: 'lock_on', exclusive: true, desc: 'ふりこで もちものを さぐる。つぎの ターン わざが かならず あたる。' },
  // ── いわ ──
  { id: 'ukiiwa_kuzushi', name: 'うきいわくずし', type: 'rock', cat: 'spec', power: 80, acc: 100, pp: 10, target: 'foes', flinch: 10, extraOnly: true, desc: 'うかんだ いわを くずして おとす。ときどき ひるませる。' },
  { id: 'shirube_ishi', name: 'しるべいし', type: 'rock', cat: 'status', power: 0, acc: 0, pp: 20, target: 'allySide', special: 'guidepost', extraOnly: true, desc: '5ターンの あいだ こうたいで でた みかたの すばやさが あがる。' },
  // ── ドラゴン ──
  { id: 'chimyaku_no_uneri', name: 'ちみゃくのうねり', type: 'dragon', cat: 'spec', power: 85, acc: 100, pp: 10, target: 'foes', cond: { weather: ['sand'] }, condPower: 1.3, extraOnly: true, desc: 'ちみゃくを うねらせて おそう。すなあらしの ときは つよい。' },
  // ── あく ──
  { id: 'fukitsu_na_omikuji', name: 'ふきつなおみくじ', type: 'dark', cat: 'spec', power: 0, acc: 100, pp: 10, special: 'random_power', exclusive: true, desc: 'おみくじを ひいて なげつける。いりょくは ひいて みるまで わからない。' },
  { id: 'kuronuri', name: 'くろぬり', type: 'dark', cat: 'spec', power: 80, acc: 100, pp: 15, boosts: { acc: -1 }, boostSelf: false, boostChance: 20, extraOnly: true, desc: 'すみで くろく ぬりつぶす。ときどき めいちゅうを さげる。' },
  // ── フェアリー ──
  { id: 'hanetsuki', name: 'はねつき', type: 'fairy', cat: 'phys', power: 70, acc: 100, pp: 15, flags: ['bullet'], boosts: { acc: -1 }, boostSelf: false, boostChance: 30, extraOnly: true, desc: 'はねを うちかえして ぶつける。ときどき めいちゅうを さげる。' },
  // ── でんき ──
  { id: 'suna_kaminari', name: 'すなかみなり', type: 'electric', cat: 'spec', power: 90, acc: 90, pp: 10, weatherAcc: { sand: 0 }, status: 'par', statusChance: 10, exclusive: true, desc: 'すなの なかで かみなりを おとす。すなあらしなら かならず あたる。' },
];
