/**
 * 第 3 地方（トコハル）の 新しい 技 25 種。
 * - すべて extraOnly: true にして、体験版（ソラツギ）および ミハテの 自動生成 learnsetOf を 一切ずらさない。
 * - 特殊先制技 5 種、両刀・低 HP・中速戦術技 10 種、希少・未実装タイプ複合の 看板技 10 種。
 * - 処理は src/battle/engine/tokoharu.ts。
 */
import type { MoveData } from './schema';

export const MOVES_TOKOHARU: MoveData[] = [
  // ── A. 特殊先制技（5 種） ──
  { id: 'shinkuu_no_ya', name: 'しんくうのや', type: 'fighting', cat: 'spec', power: 40, acc: 100, pp: 30, prio: 1, extraOnly: true, desc: 'くうきの やいばを はなつ。かならず さきに こうげきできる。' },
  { id: 'shizuku_uchi', name: 'しずくうち', type: 'water', cat: 'spec', power: 40, acc: 100, pp: 30, prio: 1, extraOnly: true, desc: 'みずの しずくを すばやく とばす。かならず さきに こうげきできる。' },
  { id: 'hinoko_bashiri', name: 'ひのこばしり', type: 'fire', cat: 'spec', power: 40, acc: 100, pp: 30, prio: 1, extraOnly: true, desc: 'ひのこを はしらせて うつ。かならず さきに こうげきできる。' },
  { id: 'koori_tsubute', name: 'こおりつぶて', type: 'ice', cat: 'spec', power: 40, acc: 100, pp: 30, prio: 1, extraOnly: true, desc: 'こおりの つぶてを とばす。かならず さきに こうげきできる。' },
  { id: 'hoshi_no_kakera', name: 'ほしのかけら', type: 'fairy', cat: 'spec', power: 40, acc: 100, pp: 30, prio: 1, extraOnly: true, desc: 'きらめく かけらを とばす。かならず さきに こうげきできる。' },

  // ── B. 両刀・低 HP・中速 戦術技（10 種） ──
  { id: 'uraomote_giri', name: 'うらおもてぎり', type: 'dark', cat: 'phys', power: 85, acc: 100, pp: 10, special: 'dual_edge', extraOnly: true, desc: 'じぶんの たかい こうげきで あいての ひくい まもりを つく。' },
  { id: 'nitou_no_mai', name: 'にとうのまい', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 15, target: 'self', boosts: { atk: 1, spa: 1, spe: 1, def: -1, spd: -1 }, boostSelf: true, extraOnly: true, desc: 'まもりを すてて こうげきと とくこうと すばやさを あげる。' },
  { id: 'inochi_kakehiki', name: 'いのちのかけひき', type: 'ghost', cat: 'spec', power: 50, acc: 100, pp: 15, special: 'low_hp_power', extraOnly: true, desc: 'じぶんの さいだいHPが あいてより ひくいほど いりょくが あがる。' },
  { id: 'mikiri_step', name: 'みきりステップ', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 15, prio: 2, target: 'self', special: 'parry_prio', extraOnly: true, desc: 'そのターン あいての せんせいわざを ふせぎ すばやさを あげる。' },
  { id: 'okure_uchi', name: 'おくれうち', type: 'fighting', cat: 'phys', power: 75, acc: 0, pp: 15, prio: -1, flags: ['contact'], boosts: { def: -1 }, boostSelf: false, extraOnly: true, desc: 'あとから かならず あたる いちげき。あいての ぼうぎょを さげる。' },
  { id: 'kazamuki_gaeshi', name: 'かざむきがえし', type: 'flying', cat: 'status', power: 0, acc: 0, pp: 10, target: 'field', special: 'court_swap', extraOnly: true, desc: 'おたがいの ばの しかけや かべと おいかぜを いれかえる。' },
  { id: 'chikara_kurabe', name: 'ちからくらべ', type: 'normal', cat: 'spec', power: 60, acc: 100, pp: 15, special: 'stat_swap_hit', extraOnly: true, desc: 'こうげきしつつ じぶんと あいての のうりょくへんかを いれかえる。' },
  { id: 'niwa_kuzushi', name: 'にわくずし', type: 'normal', cat: 'phys', power: 85, acc: 100, pp: 10, flags: ['contact'], special: 'break_terrain', extraOnly: true, desc: 'フィールドが あると それを こわして いりょくが 1.5ばいに なる。' },
  { id: 'nukarumi_maki', name: 'ぬかるみまき', type: 'ground', cat: 'status', power: 0, acc: 0, pp: 15, target: 'foeSide', special: 'mire_trap', extraOnly: true, desc: 'あいての ばに ぬかるみを まく。こうたいわざを よわめ すばやさも さげる。' },
  { id: 'hikikomi_wave', name: 'ひきこみウェーブ', type: 'psychic', cat: 'spec', power: 65, acc: 100, pp: 15, special: 'delay_foe', extraOnly: true, desc: 'ふしぎな はどうで あいての つぎの こうどうを おくらせる。' },

  // ── C. 希少・未実装複合 看板技（10 種） ──
  { id: 'kamikuiba', name: 'かみくいば', type: 'bug', cat: 'phys', power: 70, acc: 100, pp: 15, flags: ['contact', 'bite'], special: 'ignore_item', extraOnly: true, desc: 'もちものの こうかを むしして かむ。もっていれば いりょく 1.3ばい。' },
  { id: 'koori_dokubari', name: 'こおりどくばり', type: 'ice', cat: 'phys', power: 75, acc: 100, pp: 15, status: 'tox', statusChance: 30, special: 'venom_chill', extraOnly: true, desc: 'ときどき もうどくに する。どくの あいてには いりょく 1.5ばい。' },
  { id: 'ishibotoke_noroi', name: 'いしぼとけのろい', type: 'rock', cat: 'spec', power: 80, acc: 100, pp: 10, special: 'strip_boosts', extraOnly: true, desc: 'ふるい いのりで あいての あがった のうりょくを 1だんかい けずる。' },
  { id: 'yuge_bakuhatsu', name: 'ゆげばくはつ', type: 'fire', cat: 'spec', power: 85, acc: 100, pp: 10, status: 'brn', statusChance: 20, special: 'steam_hit', extraOnly: true, desc: 'あつい ゆげで つつむ。みずタイプにも ふつうに とおり ときどき やけど。' },
  { id: 'raika_no_tsuchi', name: 'らいかのつち', type: 'electric', cat: 'phys', power: 90, acc: 100, pp: 10, flags: ['contact'], status: 'par', statusChance: 20, dualType: 'fire', extraOnly: true, desc: 'ほのおを まとう いかずちの つち。ほのおの あいしょうも かかる。' },
  { id: 'tetsudaku_yari', name: 'てつだくのやり', type: 'grass', cat: 'phys', power: 80, acc: 100, pp: 15, special: 'ignore_def_boost', extraOnly: true, desc: 'かたいたけの やりを なげる。あいての ぼうぎょじょうしょうを むしする。' },
  { id: 'suigin_shower', name: 'すいぎんシャワー', type: 'poison', cat: 'spec', power: 80, acc: 100, pp: 10, boosts: { spe: -1 }, boostSelf: false, boostChance: 30, special: 'corrode_steel', extraOnly: true, desc: 'はがねタイプにも とおる どくの あめ。ときどき すばやさを さげる。' },
  { id: 'kagenui_no_ya', name: 'かげぬいのや', type: 'ghost', cat: 'phys', power: 80, acc: 100, pp: 10, special: 'shadow_pin', extraOnly: true, desc: 'あとから だすと 1.3ばい。あいては つぎの ターン せんせいわざを だせない。' },
  { id: 'nukegara_gaeri', name: 'ぬけがらがえり', type: 'bug', cat: 'phys', power: 55, acc: 100, pp: 15, flags: ['contact'], special: 'shell_pivot', extraOnly: true, desc: 'こうげきの あと こうたいし ひかえに 1ターン まもりの からを わたす。' },
  { id: 'amagomori', name: 'あまごもり', type: 'water', cat: 'status', power: 0, acc: 0, pp: 10, target: 'self', special: 'rain_guard_heal', extraOnly: true, desc: 'HPを かいふくする。あめの ときは おおく かいふくし ぼうぎょも あがる。' },
];
