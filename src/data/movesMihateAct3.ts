/**
 * ミハテ地方 第 3 幕と クリア後（霧の群島・天のふち高地・消された島・うつろいの遺跡・伝説と幻）の 新しい 技
 * （docs/v2/MONSTERS.md §4）と、その 種族に 足す 技（learnsets.ts の EXTRA_V2 に 1 行で まぜる）。
 * - movesMihate.ts の MOVES_V2 の さいごに 1 行で まぜる（決まりは movesMihate.ts の はじめと おなじ）
 * - どれも exclusive か extraOnly（覚える技の 自動生成に 入れない。前の 幕の 種族の 覚える技を ずらさない）
 * - ほかの 幕で もう ある 技（きりのしずく・うきしまのかげ・くろぬり・よなきのこえ・こおりすべり・はねつき ほか）は
 *   そちらの 定義を つかう（ここには 書かない）
 * - 処理は battle/engine/mihateAct3.ts（cleanse・erase_map・carve・shimenawa・mind_map）と cond の しくみ
 *   （targetType・foeSwitchedIn・天気 fog）。きりのいのりは 戦闘の 天気 fog（霧）を よぶ
 */
import type { MoveData } from './schema';

export const MOVES_MIHATE_ACT3: MoveData[] = [
  // ── でんき ──
  { id: 'kanmon_raimei', name: 'かんもんらいめい', type: 'electric', cat: 'spec', power: 100, acc: 100, pp: 5, target: 'foes', flags: ['sound'], cond: { foeSwitchedIn: true }, condPower: 2, status: 'par', statusChance: 20, exclusive: true, desc: 'せきしょの かねを ならす。こうたいで でてきた あいてには 2ばい。ときどき まひ。' },
  // ── かくとう ──
  { id: 'takiutare', name: 'たきうたれ', type: 'fighting', cat: 'status', power: 0, acc: 0, pp: 10, target: 'self', special: 'cleanse', boosts: { def: 1, spd: 1 }, boostSelf: true, exclusive: true, desc: 'たきに うたれる。ぼうぎょと とくぼうが あがり どく・やけど・まひが なおる。' },
  { id: 'takane_otoshi', name: 'たかねおとし', type: 'fighting', cat: 'phys', power: 90, acc: 100, pp: 10, flags: ['contact'], cond: { targetType: 'flying' }, condPower: 2, exclusive: true, desc: 'たかい みねから とびかかる。ひこうタイプの あいてには 2ばい。' },
  // ── エスパー ──
  { id: 'kokoro_no_chizu', name: 'こころのちず', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 10, target: 'allySide', doubles: true, special: 'mind_map', extraOnly: true, desc: '5ターンの あいだ みかたの わざが きゅうしょに あたりやすく なる。' },
  // ── むし ──
  { id: 'moya_no_rinpun', name: 'もやのりんぷん', type: 'bug', cat: 'status', power: 0, acc: 100, pp: 20, target: 'foes', flags: ['powder'], boosts: { spa: -1 }, boostSelf: false, exclusive: true, desc: 'もやの ような りんぷんを まく。あいての とくこうを さげる。' },
  // ── いわ ──
  { id: 'chizukizami', name: 'ちずきざみ', type: 'rock', cat: 'phys', power: 90, acc: 100, pp: 10, flags: ['contact'], special: 'carve', boosts: { def: 1 }, boostSelf: true, boostChance: 50, exclusive: true, desc: 'あいての かべと おいかぜを くだいて きざむ。ときどき ぼうぎょが あがる。' },
  // ── ゴースト ──
  { id: 'shimagakushi_no_kiri', name: 'しまがくしのきり', type: 'ghost', cat: 'spec', power: 100, acc: 85, pp: 5, target: 'foes', weatherAcc: { fog: 0 }, boosts: { acc: -1 }, boostSelf: false, boostChance: 20, exclusive: true, desc: 'しまを かくす きりで つつむ。きりの なかでは かならず あたる。ときどき めいちゅうを さげる。' },
  { id: 'chizukeshi', name: 'ちずけし', type: 'ghost', cat: 'spec', power: 75, acc: 100, pp: 10, special: 'erase_map', exclusive: true, desc: 'ちずを しろく けして しまう。あてたあと りょうほうの ばの しかけと かべを けす。' },
  // ── あく ──
  { id: 'yozora_no_shirube', name: 'よぞらのしるべ', type: 'dark', cat: 'spec', power: 95, acc: 100, pp: 10, cond: { time: ['night'] }, condPower: 1.3, exclusive: true, desc: 'よぞらの ほしで ねらいを さだめる。よるは いりょくが あがる。' },
  // ── フェアリー ──
  { id: 'mamori_no_shimenawa', name: 'まもりのしめなわ', type: 'fairy', cat: 'status', power: 0, acc: 0, pp: 10, target: 'allySide', doubles: true, special: 'shimenawa', extraOnly: true, desc: '5ターンの あいだ みかたは ひるまず こんらんしない。' },
  { id: 'kiri_no_inori', name: 'きりのいのり', type: 'fairy', cat: 'status', power: 0, acc: 0, pp: 5, target: 'field', weather: 'fog', extraOnly: true, desc: 'いのって 5ターンの あいだ きりを よぶ。' },
];

/**
 * 第 3 幕と クリア後の 種族に 足す 技（専用技と、§4 の「覚える種族」に 書かれた 技）。進化前で 覚える ものは 進化後にも 書く。
 * learnsets.ts の EXTRA_V2 に まぜる
 */
export const EXTRA_V2_ACT3: Record<string, [number, string][]> = {
  // 霧の群島
  moyamushi: [[14, 'moya_no_rinpun'], [20, 'kiri_no_shizuku'], [24, 'kiri_no_inori']],
  kiriga: [[14, 'moya_no_rinpun'], [20, 'kiri_no_shizuku'], [24, 'kiri_no_inori'], [34, 'ukishima_no_kage']],
  ichimatsu: [[1, 'hanetsuki'], [1, 'kiri_no_shizuku'], [36, 'mamori_no_shimenawa']],
  // 天のふち高地
  takaneko: [[10, 'koori_suberi'], [20, 'iwahada_keri'], [28, 'takane_otoshi']],
  mineoroshi: [[10, 'koori_suberi'], [20, 'iwahada_keri'], [28, 'takane_otoshi']],
  fuwaishi: [[16, 'koke_no_futon'], [24, 'ukiiwa_kuzushi']], hakuunseki: [[16, 'koke_no_futon'], [24, 'ukiiwa_kuzushi']],
  onikko_mihate: [[24, 'takiutare']], kanabou_mihate: [[24, 'takiutare']],
  // 消された島
  hakeko: [[14, 'hanetsuki'], [20, 'kuronuri'], [26, 'yonaki_no_koe']],
  nuritsubushi: [[14, 'hanetsuki'], [20, 'kuronuri'], [26, 'yonaki_no_koe'], [32, 'chizukeshi']],
  // うつろいの遺跡
  kokiba: [[22, 'yonaki_no_koe']], nagakiba: [[22, 'yonaki_no_koe'], [40, 'sakeme_no_kiba']],
  hyougajika: [[40, 'koori_suberi']],
  utsushimi: [[30, 'ukishima_no_kage']],
  // 伝説・準伝説・幻
  hoshiyomi: [[1, 'chizu_wo_hirogeru'], [40, 'yozora_no_shirube'], [50, 'kokoro_no_chizu']],
  hitoyojima: [[1, 'kiri_no_inori'], [30, 'ukishima_no_kage'], [40, 'yuureibune'], [50, 'shimagakushi_no_kiri']],
  ishibumi: [[1, 'hibiware_no_chi'], [30, 'ukiiwa_kuzushi'], [40, 'kanazuchi_uchi'], [45, 'chimyaku_no_uneri'], [50, 'chizukizami']],
  amanoseki: [[1, 'inabikari_no_michi'], [35, 'mamori_no_shimenawa'], [45, 'chimyaku_no_uneri'], [50, 'kanmon_raimei']],
};
