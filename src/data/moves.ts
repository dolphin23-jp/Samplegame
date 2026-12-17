/**
 * 技（効果は現行世代を継承、名前と説明文はオリジナル。設計書 §2）。
 * special の効果は src/battle/engine が id ごとに処理する。わざマシン（tm）は 1〜44（41〜44 は フィールドの技）。
 * フィールドの技（terrain）と にわのこだま は、覚える技の自動生成には 入れない（src/data/learnsets.ts の EXTRA で 足す）。
 * 並びはタイプごと（攻撃技はおおむね威力の順、そのあとに変化技）。ダブルバトル向けの 技は 最後に まとめる。
 * target（対象）は ダブルバトルで つかう（targetOf()。シングルでは 自分・場の技 以外は みな 相手 1 体）。
 */
import { MOVES_V2 } from './movesMihate';
import type { MoveData, MoveTarget } from './schema';

export const MOVE_LIST: MoveData[] = [
  // ── ノーマル ──
  { id: 'wata_atari', name: 'わたあたり', type: 'normal', cat: 'phys', power: 40, acc: 100, pp: 35, flags: ['contact'], desc: 'ふわふわの からだで あいてに ぶつかって こうげきする。' },
  { id: 'subashiko_attack', name: 'すばしこアタック', type: 'normal', cat: 'phys', power: 40, acc: 100, pp: 30, prio: 1, flags: ['contact'], desc: 'めにも とまらぬ はやさで とびかかる。かならず さきに こうげきできる。' },
  { id: 'bikkuri_pachin', name: 'びっくりパチン', type: 'normal', cat: 'phys', power: 40, acc: 100, pp: 10, prio: 3, flags: ['contact'], special: 'fake_out', desc: 'てを パチンと たたいて ひるませる。でてすぐの ターンしか きかない。' },
  { id: 'kurukuru_harai', name: 'くるくるはらい', type: 'normal', cat: 'phys', power: 50, acc: 100, pp: 40, flags: ['contact'], special: 'rapid_spin', desc: 'くるくる まわって ぶつかり まわりの しかけを はらう。すばやさも あがる。' },
  { id: 'niwa_kodama', name: 'にわのこだま', type: 'normal', cat: 'spec', power: 50, acc: 100, pp: 10, target: 'any', flags: ['pulse'], special: 'terrain_pulse', desc: 'あしもとの ようすで タイプが かわる はどうを うつ。にわの なかでは いりょく 2ばい。' },
  { id: 'soramoyou_ball', name: 'そらもようボール', type: 'normal', cat: 'spec', power: 50, acc: 100, pp: 10, flags: ['bullet'], special: 'weather_ball', desc: 'てんきに あわせて タイプと いりょくが かわる ふしぎな たまを うつ。' },
  { id: 'tsuntsun_rush', name: 'つんつんラッシュ', type: 'normal', cat: 'phys', power: 25, acc: 85, pp: 10, flags: ['contact'], hits: [2, 5], desc: 'しっぽの さきで つんつん つつく。2〜5かい つづけて あたる。' },
  { id: 'hoshikuzu_shower', name: 'ほしくずシャワー', type: 'normal', cat: 'spec', power: 60, acc: 0, pp: 20, target: 'foes', desc: 'きらめく ほしくずを ふらせて こうげきする。かならず あたる。' },
  { id: 'yasegaman', name: 'やせがまん', type: 'normal', cat: 'phys', power: 70, acc: 100, pp: 20, flags: ['contact'], special: 'facade', desc: 'どく まひ やけどの ときに がまんして だすと いりょくが 2ばいに なる。' },
  { id: 'hayate_gotoku', name: 'はやてのごとく', type: 'normal', cat: 'phys', power: 80, acc: 100, pp: 5, prio: 2, flags: ['contact'], desc: 'はやてのような はやさで ぶつかる。とても さきに こうげきできる。' },
  { id: 'zusshiri_dive', name: 'ずっしりダイブ', type: 'normal', cat: 'phys', power: 85, acc: 100, pp: 15, flags: ['contact'], status: 'par', statusChance: 30, desc: 'おもい からだで とびのって おしつぶす。ときどき まひさせる。' },
  { id: 'hibikiwataru_koe', name: 'ひびきわたるこえ', type: 'normal', cat: 'spec', power: 90, acc: 100, pp: 10, target: 'foes', flags: ['sound'], tm: 1, desc: 'おおきな こえを ひびかせて あいてを こうげきする。' },
  { id: 'masshigura', name: 'まっしぐら', type: 'normal', cat: 'phys', power: 120, acc: 100, pp: 15, flags: ['contact'], recoil: 0.33, desc: 'あとさき かんがえず まっすぐ ぶつかる。じぶんも はんどうを うける。' },
  { id: 'zenshin_beam', name: 'ぜんしんビーム', type: 'normal', cat: 'spec', power: 150, acc: 90, pp: 5, special: 'recharge', desc: 'ぜんしんの ちからを こうせんに して うつ。つぎの ターンは うごけない。' },
  { id: 'zenshin_tackle', name: 'ぜんしんタックル', type: 'normal', cat: 'phys', power: 150, acc: 90, pp: 5, flags: ['contact'], special: 'recharge', desc: 'ぜんしんの ちからで ぶつかる。つぎの ターンは うごけない。' },
  { id: 'saigo_hanabi', name: 'さいごのはなび', type: 'normal', cat: 'phys', power: 250, acc: 100, pp: 5, target: 'all', special: 'explosion', desc: 'おおきな はなびのように ばくはつする。じぶんは ひんしに なる。' },
  { id: 'hanbunko', name: 'はんぶんこ', type: 'normal', cat: 'phys', power: 0, acc: 90, pp: 10, flags: ['contact'], special: 'half_hp', desc: 'するどい まえばで かじって あいての HPを はんぶんに する。' },
  { id: 'struggle', name: 'やけっぱち', type: 'normal', cat: 'phys', power: 50, acc: 0, pp: 1, target: 'randomFoe', flags: ['contact'], special: 'struggle', desc: 'だせる わざが ない ときに やけっぱちで ぶつかる。じぶんも ダメージを うける。' },
  { id: 'furifuri_shippo', name: 'ふりふりしっぽ', type: 'normal', cat: 'status', power: 0, acc: 100, pp: 30, target: 'foes', boosts: { def: -1 }, boostSelf: false, desc: 'しっぽを ふりふりして ゆだんさせ あいての ぼうぎょを さげる。' },
  { id: 'kawaii_nakimane', name: 'かわいいなきまね', type: 'normal', cat: 'status', power: 0, acc: 100, pp: 40, target: 'foes', flags: ['sound'], boosts: { atk: -1 }, boostSelf: false, desc: 'かわいい こえで ないて ゆだんさせ あいての こうげきを さげる。' },
  { id: 'nemuke_sasoi', name: 'ねむけさそい', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 10, special: 'yawn', desc: 'のんびりした ねむけを うつす。つぎの ターンの おわりに あいてを ねむらせる。' },
  { id: 'oiharai_koe', name: 'おいはらいのこえ', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 20, prio: -6, flags: ['sound'], special: 'roar', desc: 'おおごえで おどかして あいてを ひっこませる。やせいなら にげていく。' },
  { id: 'wakeaikko', name: 'わけあいっこ', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 20, special: 'pain_split', desc: 'じぶんと あいての HPを たして なかよく はんぶんずつに わける。' },
  { id: 'anshin_kane', name: 'あんしんのかね', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 5, target: 'self', flags: ['sound'], special: 'heal_bell', desc: 'やさしい かねの おとで なかま ぜんいんの じょうたいいじょうを なおす。' },
  { id: 'munyamunya', name: 'むにゃむにゃ', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 10, special: 'sleep_talk', desc: 'ねむっている ときだけ つかえる。おぼえている べつの わざを でたらめに だす。' },
  { id: 'hitoyasumi', name: 'ひとやすみ', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 5, target: 'self', heal: 0.5, desc: 'ひとやすみして さいだいHPの はんぶんを かいふくする。' },
  { id: 'gacchiri_guard', name: 'がっちりガード', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 10, prio: 4, target: 'self', special: 'protect', tm: 2, desc: 'みを かためて あいての こうげきを ふせぐ。つづけて だすと しっぱいしやすい。' },
  { id: 'nebarigoshi', name: 'ねばりごし', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 10, prio: 4, target: 'self', special: 'endure', desc: 'どんな こうげきも HP1で もちこたえる。つづけて だすと しっぱいしやすい。' },
  { id: 'isami_mai', name: 'いさみのまい', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 20, target: 'self', boosts: { atk: 2 }, boostSelf: true, tm: 3, desc: 'いさましく おどって きあいを いれる。こうげきが ぐーんと あがる。' },
  { id: 'neraisumashi', name: 'ねらいすまし', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 30, target: 'self', special: 'focus_energy', desc: 'あいての すきを じっと ねらう。きゅうしょに あたりやすく なる。' },
  { id: 'ichikabachika', name: 'いちかばちか', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 10, target: 'self', special: 'belly_drum', desc: 'HPを はんぶん けずって こうげきを さいだいまで あげる。' },

  // ── ほのお ──
  { id: 'hibana_tsubute', name: 'ひばなのつぶて', type: 'fire', cat: 'spec', power: 40, acc: 100, pp: 25, status: 'brn', statusChance: 10, desc: 'ちいさな ひばなを つぶてのように ぶつける。ときどき やけどに する。' },
  { id: 'moeru_kakeashi', name: 'もえるかけあし', type: 'fire', cat: 'phys', power: 50, acc: 100, pp: 20, flags: ['contact'], boosts: { spe: 1 }, boostSelf: true, desc: 'ほのおを まとって かけだし ぶつかる。じぶんの すばやさが あがる。' },
  { id: 'hinotama_shot', name: 'ひのたまショット', type: 'fire', cat: 'spec', power: 70, acc: 100, pp: 20, flags: ['bullet'], status: 'brn', statusChance: 20, desc: 'まるい ひのたまを まっすぐ うちだす。ときどき やけどに する。' },
  { id: 'kaen_kobushi', name: 'かえんのこぶし', type: 'fire', cat: 'phys', power: 75, acc: 100, pp: 15, flags: ['contact', 'punch'], status: 'brn', statusChance: 10, desc: 'ほのおを こめた こぶしで なぐる。ときどき やけどに する。' },
  { id: 'homura_ibuki', name: 'ほむらのいぶき', type: 'fire', cat: 'spec', power: 90, acc: 100, pp: 15, status: 'brn', statusChance: 10, tm: 4, desc: 'あつい ほのおの いきを ふきかける。ときどき やけどに する。' },
  { id: 'hidaruma_tackle', name: 'ひだるまタックル', type: 'fire', cat: 'phys', power: 120, acc: 100, pp: 15, flags: ['contact', 'thaw'], recoil: 0.33, status: 'brn', statusChance: 10, desc: 'ほのおに つつまれて とっしんする。はんどうを うけるが ときどき やけどに する。' },
  { id: 'shakunetsu_hou', name: 'しゃくねつほう', type: 'fire', cat: 'spec', power: 130, acc: 90, pp: 5, boosts: { spa: -2 }, boostSelf: true, tm: 5, desc: 'ありったけの ねつを うちだす。じぶんの とくこうが がくっと さがる。' },
  { id: 'kazan_ikari', name: 'かざんのいかり', type: 'fire', cat: 'spec', power: 125, acc: 100, pp: 5, target: 'foes', special: 'eruption', desc: 'かざんのように ほのおを ふきあげる。じぶんの HPが おおいほど つよい。' },
  { id: 'yurameku_hidama', name: 'ゆらめくひだま', type: 'fire', cat: 'status', power: 0, acc: 85, pp: 15, status: 'brn', desc: 'ゆらゆら もえる ふしぎな ひだまで あいてを やけどに する。' },
  { id: 'ohisama_inori', name: 'おひさまのいのり', type: 'fire', cat: 'status', power: 0, acc: 0, pp: 5, target: 'field', weather: 'sun', desc: 'おひさまに いのって 5ターンの あいだ てんきを はれに する。' },

  // ── みず ──
  { id: 'shibuki_dash', name: 'しぶきダッシュ', type: 'water', cat: 'phys', power: 40, acc: 100, pp: 20, prio: 1, flags: ['contact'], desc: 'しぶきを あげて すばやく ぶつかる。かならず さきに こうげきできる。' },
  { id: 'shiofuki', name: 'うしおのいぶき', type: 'water', cat: 'spec', power: 50, acc: 100, pp: 25, desc: 'うみの みずを いきおいよく ふきだして こうげきする。' },
  { id: 'kururin_turn', name: 'くるりんターン', type: 'water', cat: 'phys', power: 60, acc: 100, pp: 20, flags: ['contact'], special: 'pivot', desc: 'みずの なかで くるりと まわって ぶつかり てもちと こうたいする。' },
  { id: 'uzumaki_hadou', name: 'うずまきはどう', type: 'water', cat: 'spec', power: 60, acc: 100, pp: 20, target: 'any', flags: ['pulse'], confuse: 20, desc: 'うずまく みずの はどうを うつ。ときどき あいてを こんらんさせる。' },
  { id: 'shiokara_nami', name: 'しおからなみ', type: 'water', cat: 'spec', power: 65, acc: 100, pp: 10, special: 'brine', desc: 'しょっぱい なみを ぶつける。あいての HPが はんぶん いかだと いりょく 2ばい。' },
  { id: 'sakamaku_taki', name: 'さかまくたき', type: 'water', cat: 'phys', power: 80, acc: 100, pp: 15, flags: ['contact'], flinch: 20, desc: 'さかまく たきのような いきおいで ぶつかる。ときどき ひるませる。' },
  { id: 'mizukiri_yaiba', name: 'みずきりのやいば', type: 'water', cat: 'phys', power: 85, acc: 100, pp: 10, flags: ['contact', 'slice'], boosts: { def: -1 }, boostSelf: false, boostChance: 20, tm: 6, desc: 'みずを まとった やいばで きる。ときどき あいての ぼうぎょを さげる。' },
  { id: 'oonami_zabun', name: 'おおなみざぶん', type: 'water', cat: 'spec', power: 90, acc: 100, pp: 15, target: 'all', tm: 7, desc: 'おおきな なみを ざぶんと おこして あいてを のみこむ。' },
  { id: 'suiryuu_hou', name: 'すいりゅうほう', type: 'water', cat: 'spec', power: 110, acc: 80, pp: 5, desc: 'すさまじい いきおいの みずを うちだす。めいちゅうは ひくい。' },
  { id: 'uminari_ikari', name: 'うみなりのいかり', type: 'water', cat: 'spec', power: 125, acc: 100, pp: 5, target: 'foes', special: 'eruption', desc: 'うみなりのような おおなみを おこす。じぶんの HPが おおいほど つよい。' },
  { id: 'amagumo_inori', name: 'あまぐものいのり', type: 'water', cat: 'status', power: 0, acc: 0, pp: 5, target: 'field', weather: 'rain', desc: 'あまぐもを よんで 5ターンの あいだ てんきを あめに する。' },

  // ── くさ ──
  { id: 'tsuyu_susuri', name: 'つゆすすり', type: 'grass', cat: 'spec', power: 40, acc: 100, pp: 15, drain: 0.5, desc: 'あいての げんきを つゆのように すする。ダメージの はんぶんを かいふく。' },
  { id: 'tane_tsubute', name: 'たねつぶて', type: 'grass', cat: 'phys', power: 25, acc: 100, pp: 30, flags: ['bullet'], hits: [2, 5], desc: 'かたい たねを いきおいよく とばす。2〜5かい つづけて あたる。' },
  { id: 'nekko_suiage', name: 'ねっこのすいあげ', type: 'grass', cat: 'spec', power: 75, acc: 100, pp: 10, drain: 0.5, desc: 'ねっこを のばして げんきを すいあげる。ダメージの はんぶんを かいふく。' },
  { id: 'donguri_hou', name: 'どんぐりほう', type: 'grass', cat: 'phys', power: 80, acc: 100, pp: 15, flags: ['bullet'], desc: 'かたい どんぐりを いきおいよく うちだして ぶつける。' },
  { id: 'midori_yaiba', name: 'みどりのやいば', type: 'grass', cat: 'phys', power: 90, acc: 100, pp: 15, flags: ['contact', 'slice'], crit: 1, desc: 'するどい はっぱの やいばで きりつける。きゅうしょに あたりやすい。' },
  { id: 'komorebi_dama', name: 'こもれびだま', type: 'grass', cat: 'spec', power: 95, acc: 100, pp: 10, flags: ['bullet'], boosts: { spd: -1 }, boostSelf: false, boostChance: 10, tm: 8, desc: 'こもれびを あつめた たまを うつ。ときどき あいての とくぼうを さげる。' },
  { id: 'taiboku_otoshi', name: 'たいぼくおとし', type: 'grass', cat: 'phys', power: 120, acc: 100, pp: 15, flags: ['contact'], recoil: 0.33, desc: 'ふとい みきを たたきつける。じぶんも はんどうを うける。' },
  { id: 'hidamari_hou', name: 'ひだまりほう', type: 'grass', cat: 'spec', power: 120, acc: 100, pp: 10, special: 'solar_beam', tm: 9, desc: '1ターン ひかりを ためて うつ。はれの ときは すぐに うてる。' },
  { id: 'kusabana_arashi', name: 'くさばなあらし', type: 'grass', cat: 'spec', power: 130, acc: 90, pp: 5, boosts: { spa: -2 }, boostSelf: true, desc: 'くさばなの あらしを まきおこす。じぶんの とくこうが がくっと さがる。' },
  { id: 'nenne_kona', name: 'ねんねのこな', type: 'grass', cat: 'status', power: 0, acc: 75, pp: 15, flags: ['powder'], status: 'slp', desc: 'ねむくなる こなを ふりかけて あいてを ねむらせる。' },
  { id: 'suitori_tane', name: 'すいとりのたね', type: 'grass', cat: 'status', power: 0, acc: 90, pp: 10, special: 'leech_seed', desc: 'たねを うえつけて まいターン HPを すいとる。くさタイプには きかない。' },
  { id: 'wakaba_niwa', name: 'わかばのにわ', type: 'grass', cat: 'status', power: 0, acc: 0, pp: 10, target: 'field', terrain: 'grassy', tm: 42, desc: 'あしもとに わかばを しげらせる。5ターン くさの わざが つよくなり HPが かいふくする。' },
  { id: 'hinata_gochisou', name: 'ひなたのごちそう', type: 'grass', cat: 'status', power: 0, acc: 0, pp: 5, target: 'self', special: 'weather_heal', desc: 'おひさまの ひかりを たべて HPを かいふく。てんきで かいふくりょうが かわる。' },

  // ── でんき ──
  { id: 'pachipachi_inazuma', name: 'ぱちぱちいなずま', type: 'electric', cat: 'spec', power: 40, acc: 100, pp: 30, status: 'par', statusChance: 10, desc: 'ぱちぱちと でんきを はなつ。ときどき あいてを まひさせる。' },
  { id: 'tamekomi_beam', name: 'ためこみビーム', type: 'electric', cat: 'spec', power: 50, acc: 90, pp: 10, boosts: { spa: 1 }, boostSelf: true, boostChance: 70, desc: 'でんきを ためこんで うつ。じぶんの とくこうが あがりやすい。' },
  { id: 'inazuma_gaeri', name: 'いなずまがえり', type: 'electric', cat: 'spec', power: 70, acc: 100, pp: 20, special: 'pivot', tm: 10, desc: 'でんげきを あびせて すぐに てもちと こうたいする。' },
  { id: 'biribiri_punch', name: 'びりびりパンチ', type: 'electric', cat: 'phys', power: 75, acc: 100, pp: 15, flags: ['contact', 'punch'], status: 'par', statusChance: 10, desc: 'でんきを まとった こぶしで なぐる。ときどき あいてを まひさせる。' },
  { id: 'ikazuchi_ya', name: 'いかずちのや', type: 'electric', cat: 'spec', power: 90, acc: 100, pp: 15, status: 'par', statusChance: 10, tm: 11, desc: 'いかずちの やを はなつ。ときどき あいてを まひさせる。' },
  { id: 'ooikazuchi', name: 'おおいかずち', type: 'electric', cat: 'spec', power: 110, acc: 70, pp: 10, status: 'par', statusChance: 30, weatherAcc: { rain: 0, sun: 50 }, desc: 'そらから おおきな いかずちを おとす。あたりにくいが ときどき まひさせる。' },
  { id: 'raikou_tosshin', name: 'らいこうとっしん', type: 'electric', cat: 'phys', power: 120, acc: 100, pp: 15, flags: ['contact'], recoil: 0.33, status: 'par', statusChance: 10, desc: 'でんきを まとって とっしんする。はんどうを うけるが ときどき まひさせる。' },
  { id: 'shibire_nami', name: 'しびれのなみ', type: 'electric', cat: 'status', power: 0, acc: 90, pp: 20, status: 'par', desc: 'よわい でんきの なみを あてて あいてを まひさせる。' },
  { id: 'inazuma_niwa', name: 'いなずまのにわ', type: 'electric', cat: 'status', power: 0, acc: 0, pp: 10, target: 'field', terrain: 'electric', tm: 41, desc: 'あしもとに でんきを はしらせる。5ターン でんきの わざが つよくなり ねむらなくなる。' },
  { id: 'fushigina_denpa', name: 'ふしぎなでんぱ', type: 'electric', cat: 'status', power: 0, acc: 100, pp: 15, boosts: { spa: -2 }, boostSelf: false, desc: 'ふしぎな でんぱで ぼんやりさせ あいての とくこうを がくっと さげる。' },

  // ── こおり ──
  { id: 'subayai_tsurara', name: 'すばやいつらら', type: 'ice', cat: 'phys', power: 40, acc: 100, pp: 30, prio: 1, desc: 'ちいさな つららを すばやく なげる。かならず さきに こうげきできる。' },
  { id: 'tsurara_renda', name: 'つらられんだ', type: 'ice', cat: 'phys', power: 25, acc: 100, pp: 30, hits: [2, 5], desc: 'とがった つららを 2〜5かい つづけて うちこむ。' },
  { id: 'shimokaze', name: 'しもかぜ', type: 'ice', cat: 'spec', power: 55, acc: 95, pp: 15, target: 'foes', flags: ['wind'], boosts: { spe: -1 }, boostSelf: false, desc: 'しもを ふくんだ つめたい かぜで あいての すばやさを さげる。' },
  { id: 'shimikomu_reiki', name: 'しみこむれいき', type: 'ice', cat: 'spec', power: 70, acc: 100, pp: 20, status: 'frz', statusChance: 10, special: 'freeze_dry', desc: 'しみこむ れいきで ひやす。みずタイプにも よく きき ときどき こおらせる。' },
  { id: 'tsumetai_genkotsu', name: 'つめたいげんこつ', type: 'ice', cat: 'phys', power: 75, acc: 100, pp: 15, flags: ['contact', 'punch'], status: 'frz', statusChance: 10, desc: 'ひえきった げんこつで なぐる。ときどき あいてを こおらせる。' },
  { id: 'hyouga_otoshi', name: 'ひょうがおとし', type: 'ice', cat: 'phys', power: 85, acc: 90, pp: 10, flinch: 30, desc: 'おおきな こおりの かたまりを おとす。ときどき あいてを ひるませる。' },
  { id: 'reiki_beam', name: 'れいきビーム', type: 'ice', cat: 'spec', power: 90, acc: 100, pp: 10, status: 'frz', statusChance: 10, tm: 12, desc: 'ひえきった こうせんを うつ。ときどき あいてを こおらせる。' },
  { id: 'yuki_ooarashi', name: 'ゆきのおおあらし', type: 'ice', cat: 'spec', power: 110, acc: 70, pp: 5, target: 'foes', flags: ['wind'], status: 'frz', statusChance: 10, weatherAcc: { snow: 0 }, tm: 13, desc: 'はげしい ゆきの あらしを おこす。あたりにくいが ときどき こおらせる。' },
  { id: 'hiebie_kiri', name: 'ひえびえのきり', type: 'ice', cat: 'status', power: 0, acc: 0, pp: 30, target: 'field', special: 'haze', desc: 'つめたい きりで ばの みんなの のうりょくの へんかを もとに もどす。' },
  { id: 'yukigumo_inori', name: 'ゆきぐものいのり', type: 'ice', cat: 'status', power: 0, acc: 0, pp: 10, target: 'field', weather: 'snow', desc: 'ゆきぐもを よんで 5ターンの あいだ てんきを ゆきに する。' },

  // ── かくとう ──
  { id: 'chonchon_geri', name: 'ちょんちょんげり', type: 'fighting', cat: 'phys', power: 30, acc: 100, pp: 30, flags: ['contact'], hits: [2, 2], desc: 'ちょんちょんと かるい けりを 2かい つづけて いれる。' },
  { id: 'nobizakari_punch', name: 'のびざかりパンチ', type: 'fighting', cat: 'phys', power: 40, acc: 100, pp: 20, flags: ['contact', 'punch'], boosts: { atk: 1 }, boostSelf: true, desc: 'うつたびに つよく なる パンチ。じぶんの こうげきが あがる。' },
  { id: 'shunkan_jab', name: 'しゅんかんジャブ', type: 'fighting', cat: 'phys', power: 40, acc: 100, pp: 30, prio: 1, flags: ['contact', 'punch'], desc: 'いっしゅんで ジャブを うつ。かならず さきに こうげきできる。' },
  { id: 'ikitsugi_punch', name: 'いきつぎパンチ', type: 'fighting', cat: 'phys', power: 75, acc: 100, pp: 10, flags: ['contact', 'punch'], drain: 0.5, desc: 'なぐりながら いきを ととのえる。ダメージの はんぶんを かいふくする。' },
  { id: 'touki_hadou', name: 'とうきのはどう', type: 'fighting', cat: 'spec', power: 80, acc: 0, pp: 20, target: 'any', flags: ['pulse', 'bullet'], tm: 14, desc: 'からだの なかの とうきを はどうに して うつ。かならず あたる。' },
  { id: 'dosshiri_press', name: 'どっしりプレス', type: 'fighting', cat: 'phys', power: 80, acc: 100, pp: 10, flags: ['contact'], special: 'body_press', tm: 15, desc: 'かたい からだで おしつぶす。こうげきの かわりに ぼうぎょで ダメージが きまる。' },
  { id: 'dotanba_gaeshi', name: 'どたんばがえし', type: 'fighting', cat: 'phys', power: 0, acc: 100, pp: 15, flags: ['contact'], special: 'reversal', desc: 'どたんばで ちからを ふりしぼる。じぶんの HPが すくないほど つよい。' },
  { id: 'oozora_nage', name: 'おおぞらなげ', type: 'fighting', cat: 'phys', power: 0, acc: 100, pp: 20, flags: ['contact'], special: 'fixed_level', desc: 'あいてを おおぞらへ なげとばす。じぶんの レベルと おなじ ダメージ。' },
  { id: 'ukete_kaeshi', name: 'うけてかえし', type: 'fighting', cat: 'phys', power: 0, acc: 100, pp: 20, prio: -5, flags: ['contact'], special: 'counter', desc: 'うけた ぶつりこうげきの ダメージを 2ばいに して かえす。かならず あとに うごく。' },
  { id: 'zenryoku_randa', name: 'ぜんりょくらんだ', type: 'fighting', cat: 'phys', power: 115, acc: 100, pp: 5, flags: ['contact'], boosts: { def: -1, spd: -1 }, boostSelf: true, desc: 'まもりを すてて うちまくる。じぶんの ぼうぎょと とくぼうが さがる。' },
  { id: 'chikara_kagiri', name: 'ちからのかぎり', type: 'fighting', cat: 'phys', power: 120, acc: 100, pp: 5, flags: ['contact'], boosts: { atk: -1, def: -1 }, boostSelf: true, desc: 'ちからの かぎり こうげきする。じぶんの こうげきと ぼうぎょが さがる。' },
  { id: 'kitae_naoshi', name: 'きたえなおし', type: 'fighting', cat: 'status', power: 0, acc: 0, pp: 20, target: 'self', boosts: { atk: 1, def: 1 }, boostSelf: true, desc: 'からだを きたえなおして こうげきと ぼうぎょを あげる。' },

  // ── どく ──
  { id: 'moyamoya_gas', name: 'もやもやガス', type: 'poison', cat: 'spec', power: 40, acc: 100, pp: 30, target: 'foes', status: 'psn', statusChance: 30, desc: 'もやもやした ガスを ふきつける。ときどき どくに する。' },
  { id: 'tokasu_eki', name: 'とかすえき', type: 'poison', cat: 'spec', power: 40, acc: 100, pp: 20, flags: ['bullet'], boosts: { spd: -2 }, boostSelf: false, desc: 'ものを とかす えきを かける。あいての とくぼうを がくっと さげる。' },
  { id: 'jiwajiwa_dokueki', name: 'じわじわどくえき', type: 'poison', cat: 'spec', power: 65, acc: 100, pp: 10, special: 'venoshock', desc: 'じわじわ しみる どくえきを かける。どくの あいてには いりょくが 2ばい。' },
  { id: 'doku_kagizume', name: 'どくのかぎづめ', type: 'poison', cat: 'phys', power: 70, acc: 100, pp: 20, flags: ['contact', 'slice'], crit: 1, status: 'psn', statusChance: 10, desc: 'どくの かぎづめで きりさく。きゅうしょに あたりやすく ときどき どくに する。' },
  { id: 'murasaki_hari', name: 'むらさきのはり', type: 'poison', cat: 'phys', power: 80, acc: 100, pp: 20, flags: ['contact'], status: 'psn', statusChance: 30, desc: 'どくの ある はりで つきさす。ときどき どくに する。' },
  { id: 'doku_dango', name: 'どくだんご', type: 'poison', cat: 'spec', power: 90, acc: 100, pp: 10, flags: ['bullet'], status: 'psn', statusChance: 30, tm: 16, desc: 'どくを まるめた だんごを なげつける。ときどき どくに する。' },
  { id: 'doku_oonadare', name: 'どくのおおなだれ', type: 'poison', cat: 'phys', power: 120, acc: 85, pp: 5, status: 'psn', statusChance: 30, desc: 'どくの おおなだれを あびせる。あたりにくいが ときどき どくに する。' },
  { id: 'moudoku_shizuku', name: 'もうどくのしずく', type: 'poison', cat: 'status', power: 0, acc: 90, pp: 10, status: 'tox', tm: 17, desc: 'もうどくの しずくを たらす。どくの ダメージが ターンごとに ふえていく。' },
  { id: 'doku_togemaki', name: 'どくのとげまき', type: 'poison', cat: 'status', power: 0, acc: 0, pp: 20, target: 'foeSide', special: 'toxic_spikes', desc: 'あいての ばに どくの とげを まく。でてきた あいてを どくに する。' },

  // ── じめん ──
  { id: 'dorohane', name: 'どろはね', type: 'ground', cat: 'spec', power: 20, acc: 100, pp: 10, boosts: { acc: -1 }, boostSelf: false, desc: 'どろを はねかけて こうげきする。あいての めいちゅうを さげる。' },
  { id: 'doronko_tackle', name: 'どろんこタックル', type: 'ground', cat: 'phys', power: 50, acc: 100, pp: 25, flags: ['contact'], desc: 'どろんこの からだで いきおいよく ぶつかる。' },
  { id: 'doshin_doshin', name: 'どしんどしん', type: 'ground', cat: 'phys', power: 75, acc: 100, pp: 10, flags: ['contact'], desc: 'じめんを どしんどしんと ふみならして あいてを ふみつける。' },
  { id: 'guruguru_drill', name: 'ぐるぐるドリル', type: 'ground', cat: 'phys', power: 80, acc: 95, pp: 10, flags: ['contact'], crit: 1, desc: 'からだを ドリルのように まわして つっこむ。きゅうしょに あたりやすい。' },
  { id: 'mogutte_attack', name: 'もぐってアタック', type: 'ground', cat: 'phys', power: 80, acc: 100, pp: 10, flags: ['contact'], special: 'charge_turn', desc: '1ターンめに じめんに もぐり 2ターンめに とびだして こうげきする。' },
  { id: 'daichi_unari', name: 'だいちのうなり', type: 'ground', cat: 'spec', power: 90, acc: 100, pp: 10, boosts: { spd: -1 }, boostSelf: false, boostChance: 10, tm: 18, desc: 'だいちの ちからを ふきださせる。ときどき あいての とくぼうを さげる。' },
  { id: 'ooyure', name: 'おおゆれ', type: 'ground', cat: 'phys', power: 100, acc: 100, pp: 10, target: 'all', flags: ['quake'], tm: 19, desc: 'じめんを おおきく ゆらして まわりの あいてを こうげきする。' },
  { id: 'igaiga_baramaki', name: 'いがいがばらまき', type: 'ground', cat: 'status', power: 0, acc: 0, pp: 20, target: 'foeSide', special: 'spikes', desc: 'あいての ばに いがいがを まく。でてきた あいてに ダメージを あたえる。' },
  { id: 'sunakemuri', name: 'すなけむり', type: 'ground', cat: 'status', power: 0, acc: 100, pp: 15, boosts: { acc: -1 }, boostSelf: false, desc: 'すなけむりを たてて めくらましを する。あいての めいちゅうを さげる。' },

  // ── ひこう ──
  { id: 'tsumujikaze', name: 'つむじかぜ', type: 'flying', cat: 'spec', power: 40, acc: 100, pp: 35, target: 'any', flags: ['wind'], desc: 'つむじかぜを おこして あいてに ぶつける。' },
  { id: 'sora_circus', name: 'そらのサーカス', type: 'flying', cat: 'phys', power: 55, acc: 100, pp: 15, flags: ['contact'], special: 'acrobatics', tm: 20, desc: 'そらを かるがると とびまわって こうげき。もちものが ないと いりょく 2ばい。' },
  { id: 'hirari_giri', name: 'ひらりぎり', type: 'flying', cat: 'phys', power: 60, acc: 0, pp: 20, flags: ['contact', 'slice'], desc: 'ひらりと まいながら きりつける。かならず あたる。' },
  { id: 'kogarashi_yaiba', name: 'こがらしのやいば', type: 'flying', cat: 'spec', power: 75, acc: 95, pp: 15, target: 'any', flags: ['slice'], flinch: 30, tm: 21, desc: 'こがらしを やいばに して きりつける。ときどき あいてを ひるませる。' },
  { id: 'kirimomi_kuchibashi', name: 'きりもみくちばし', type: 'flying', cat: 'phys', power: 80, acc: 100, pp: 20, flags: ['contact'], desc: 'からだを きりもみに まわして くちばしで つく。' },
  { id: 'kumoiri_dive', name: 'くもいりダイブ', type: 'flying', cat: 'phys', power: 90, acc: 95, pp: 15, flags: ['contact'], special: 'charge_turn', desc: '1ターンめに くもの うえまで とび 2ターンめに まいおりて こうげきする。' },
  { id: 'ookaze_uzu', name: 'おおかぜのうず', type: 'flying', cat: 'spec', power: 110, acc: 70, pp: 10, target: 'any', flags: ['wind'], confuse: 30, weatherAcc: { rain: 0, sun: 50 }, desc: 'おおかぜの うずに まきこむ。あたりにくいが ときどき こんらんさせる。' },
  { id: 'hayabusa_otoshi', name: 'はやぶさおとし', type: 'flying', cat: 'phys', power: 120, acc: 100, pp: 15, flags: ['contact'], recoil: 0.33, desc: 'たかい そらから いっきに まいおりて ぶつかる。はんどうを うける。' },
  { id: 'hane_tatamu', name: 'はねをたたむ', type: 'flying', cat: 'status', power: 0, acc: 0, pp: 5, target: 'self', heal: 0.5, special: 'roost', desc: 'はねを たたんで やすみ HPを はんぶん かいふく。そのターンは とばなくなる。' },
  { id: 'soyokaze_march', name: 'そよかぜマーチ', type: 'flying', cat: 'status', power: 0, acc: 0, pp: 15, target: 'allySide', flags: ['wind'], special: 'tailwind', desc: 'せなかを おす かぜを ふかせ 4ターン みかたの すばやさを 2ばいに する。' },
  { id: 'sora_souji', name: 'そらそうじ', type: 'flying', cat: 'status', power: 0, acc: 0, pp: 15, special: 'defog', desc: 'りょうほうの ばの しかけや かべを ふきはらう。あいての かいひも さげる。' },

  // ── エスパー ──
  { id: 'kasanegake_power', name: 'かさねがけパワー', type: 'psychic', cat: 'spec', power: 20, acc: 100, pp: 10, special: 'stored_power', desc: 'じぶんの のうりょくが あがっているほど いりょくが あがる。' },
  { id: 'yuragi_nenpa', name: 'ゆらぎのねんぱ', type: 'psychic', cat: 'spec', power: 50, acc: 100, pp: 25, confuse: 10, desc: 'ゆらめく ねんぱを あてる。ときどき あいてを こんらんさせる。' },
  { id: 'rune_hikari', name: 'ルーンのひかり', type: 'psychic', cat: 'spec', power: 70, acc: 100, pp: 15, boosts: { spd: -1 }, boostSelf: false, boostChance: 20, desc: 'ルーンもじの ひかりを あてる。ときどき あいての とくぼうを さげる。' },
  { id: 'fushigina_katamari', name: 'ふしぎなかたまり', type: 'psychic', cat: 'spec', power: 90, acc: 100, pp: 10, special: 'psyshock', tm: 22, desc: 'ねんの ちからを かたまりに して ぶつける。あいての ぼうぎょで ダメージが きまる。' },
  { id: 'hirameki_zutsuki', name: 'ひらめきずつき', type: 'psychic', cat: 'phys', power: 80, acc: 90, pp: 15, flags: ['contact'], flinch: 20, desc: 'ひらめきの ちからを あたまに こめて ずつき。ときどき あいてを ひるませる。' },
  { id: 'kokoro_oonami', name: 'こころのおおなみ', type: 'psychic', cat: 'spec', power: 95, acc: 100, pp: 10, boosts: { spd: -1 }, boostSelf: false, boostChance: 15, tm: 23, desc: 'つよい ねんの なみを ぶつける。ときどき あいての とくぼうを さげる。' },
  { id: 'yume_tsumamigui', name: 'ゆめのつまみぐい', type: 'psychic', cat: 'spec', power: 100, acc: 100, pp: 15, drain: 0.5, special: 'dream_eater', desc: 'ねむっている あいての ゆめを たべる。ダメージの はんぶんを かいふくする。' },
  { id: 'kagami_gaeshi', name: 'かがみがえし', type: 'psychic', cat: 'spec', power: 0, acc: 100, pp: 20, prio: -5, special: 'mirror_coat', desc: 'うけた とくしゅこうげきの ダメージを 2ばいに して かえす。かならず あとに うごく。' },
  { id: 'torikaekko', name: 'とりかえっこ', type: 'psychic', cat: 'status', power: 0, acc: 100, pp: 10, special: 'trick', desc: 'すばやく じぶんと あいての もちものを とりかえる。' },
  { id: 'fukai_kokyuu', name: 'ふかいこきゅう', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 20, target: 'self', boosts: { spa: 1, spd: 1 }, boostSelf: true, tm: 24, desc: 'ふかく いきを すって こころを しずめる。とくこうと とくぼうが あがる。' },
  { id: 'karappo_atama', name: 'からっぽあたま', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 20, target: 'self', boosts: { spd: 2 }, boostSelf: true, desc: 'あたまを からっぽに して なにも きにしない。とくぼうが ぐーんと あがる。' },
  { id: 'gussuri_oyasumi', name: 'ぐっすりおやすみ', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 5, target: 'self', special: 'rest', desc: '2ターン ぐっすり ねむって HPと じょうたいいじょうを ぜんぶ なおす。' },
  { id: 'kagami_tobari', name: 'かがみのとばり', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 20, target: 'allySide', special: 'reflect', tm: 25, desc: 'ふしぎな かがみで 5ターンの あいだ ぶつりこうげきの ダメージを へらす。' },
  { id: 'nijiiro_tobari', name: 'にじいろのとばり', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 30, target: 'allySide', special: 'light_screen', tm: 26, desc: 'にじいろの まくで 5ターンの あいだ とくしゅこうげきの ダメージを へらす。' },
  { id: 'yumeutsutsu_niwa', name: 'ゆめうつつのにわ', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 10, target: 'field', terrain: 'psychic', tm: 43, desc: 'ふしぎな ちからを ひろげる。5ターン エスパーの わざが つよまり さきに だす わざを ふせぐ。' },
  { id: 'sakasama_heya', name: 'さかさまのへや', type: 'psychic', cat: 'status', power: 0, acc: 0, pp: 5, prio: -7, target: 'field', special: 'trick_room', desc: 'おそい モンスターから さきに うごく ふしぎな へやを つくる（シングル6・ダブル5ターン）。' },

  // ── むし ──
  { id: 'hari_ame', name: 'はりのあめ', type: 'bug', cat: 'phys', power: 25, acc: 95, pp: 20, hits: [2, 5], desc: 'ほそい はりを あめのように 2〜5かい うちこむ。' },
  { id: 'kajikaji', name: 'かじかじ', type: 'bug', cat: 'phys', power: 40, acc: 100, pp: 25, flags: ['contact', 'bite'], desc: 'ちいさな あごで かじかじ かじって こうげきする。' },
  { id: 'hirahira_gaeri', name: 'ひらひらがえり', type: 'bug', cat: 'phys', power: 70, acc: 100, pp: 20, flags: ['contact'], special: 'pivot', tm: 27, desc: 'ひらひら とびかかって こうげきし すぐに てもちと こうたいする。' },
  { id: 'yurayura_kousen', name: 'ゆらゆらこうせん', type: 'bug', cat: 'spec', power: 75, acc: 100, pp: 15, confuse: 10, desc: 'ゆらゆら ひかる ふしぎな こうせんを うつ。ときどき こんらんさせる。' },
  { id: 'chuuchuu_sui', name: 'ちゅうちゅうすい', type: 'bug', cat: 'phys', power: 80, acc: 100, pp: 10, flags: ['contact'], drain: 0.5, desc: 'ちゅうちゅう すいとって ダメージの はんぶんを かいふくする。' },
  { id: 'batten_giri', name: 'ばってんぎり', type: 'bug', cat: 'phys', power: 80, acc: 100, pp: 15, flags: ['contact', 'slice'], desc: 'かまや はさみを ばってんに かさねて きりつける。' },
  { id: 'bunbun_chorus', name: 'ぶんぶんコーラス', type: 'bug', cat: 'spec', power: 90, acc: 100, pp: 10, flags: ['sound'], boosts: { spd: -1 }, boostSelf: false, boostChance: 10, tm: 28, desc: 'はねの おとを ひびかせる。ときどき あいての とくぼうを さげる。' },
  { id: 'ookabuto_zuki', name: 'おおかぶとづき', type: 'bug', cat: 'phys', power: 120, acc: 85, pp: 10, flags: ['contact'], desc: 'おおきな つのを ふりかざして ちからいっぱい つく。' },
  { id: 'habataki_mai', name: 'はばたきのまい', type: 'bug', cat: 'status', power: 0, acc: 0, pp: 20, target: 'self', boosts: { spa: 1, spd: 1, spe: 1 }, boostSelf: true, desc: 'かろやかに はばたいて まう。とくこうと とくぼうと すばやさが あがる。' },
  { id: 'kumoito_maki', name: 'くもいとまき', type: 'bug', cat: 'status', power: 0, acc: 95, pp: 40, target: 'foes', boosts: { spe: -2 }, boostSelf: false, desc: 'ねばる いとを まきつけて あいての すばやさを がくっと さげる。' },

  // ── いわ ──
  { id: 'iwadama_rensha', name: 'いわだまれんしゃ', type: 'rock', cat: 'phys', power: 25, acc: 90, pp: 10, flags: ['bullet'], hits: [2, 5], desc: 'まるい いわの たまを 2〜5かい つづけて うちだす。' },
  { id: 'ishikoro_nage', name: 'いしころなげ', type: 'rock', cat: 'phys', power: 50, acc: 90, pp: 15, desc: 'いしころを ひろって あいてに なげつける。' },
  { id: 'ishi_manazashi', name: 'いしのまなざし', type: 'rock', cat: 'spec', power: 60, acc: 100, pp: 15, boosts: { acc: -1 }, boostSelf: false, boostChance: 30, desc: 'いしのように つめたい まなざしで にらむ。ときどき あいての めいちゅうを さげる。' },
  { id: 'iwa_ori', name: 'いわのおり', type: 'rock', cat: 'phys', power: 60, acc: 95, pp: 15, boosts: { spe: -1 }, boostSelf: false, desc: 'いわを つみあげて とじこめる。あいての すばやさを さげる。' },
  { id: 'gake_kuzushi', name: 'がけくずし', type: 'rock', cat: 'phys', power: 85, acc: 95, pp: 10, target: 'foes', flinch: 30, desc: 'がけを くずして いわを おとす。ときどき あいてを ひるませる。' },
  { id: 'houseki_beam', name: 'ほうせきビーム', type: 'rock', cat: 'spec', power: 90, acc: 100, pp: 20, desc: 'ほうせきのように きらめく ひかりを はなって こうげきする。' },
  { id: 'togari_iwa', name: 'とがりいわ', type: 'rock', cat: 'phys', power: 100, acc: 85, pp: 5, crit: 1, tm: 29, desc: 'とがった いわで つきさす。きゅうしょに あたりやすい。' },
  { id: 'inochigake_zutsuki', name: 'いのちがけずつき', type: 'rock', cat: 'phys', power: 150, acc: 80, pp: 5, flags: ['contact'], recoil: 0.5, desc: 'いのちがけの ずつきを する。じぶんも おおきな はんどうを うける。' },
  { id: 'ukiishi_wana', name: 'うきいしのわな', type: 'rock', cat: 'status', power: 0, acc: 0, pp: 20, target: 'foeSide', special: 'stealth_rock', tm: 30, desc: 'あいての ばに うかぶ いしを しかける。でてきた あいてに ダメージ。' },
  { id: 'sunakaze_inori', name: 'すなかぜのいのり', type: 'rock', cat: 'status', power: 0, acc: 0, pp: 10, target: 'field', weather: 'sand', desc: 'すなかぜを よんで 5ターンの あいだ てんきを すなあらしに する。' },
  { id: 'tsurutsuru_migaki', name: 'つるつるみがき', type: 'rock', cat: 'status', power: 0, acc: 0, pp: 20, target: 'self', boosts: { spe: 2 }, boostSelf: true, desc: 'からだを つるつるに みがいて すばやさを ぐーんと あげる。' },

  // ── ゴースト ──
  { id: 'zokuzoku_touch', name: 'ぞくぞくタッチ', type: 'ghost', cat: 'phys', power: 30, acc: 100, pp: 30, flags: ['contact'], status: 'par', statusChance: 30, desc: 'つめたい てで そっと さわる。ときどき あいてを まひさせる。' },
  { id: 'shinobiyori', name: 'しのびより', type: 'ghost', cat: 'phys', power: 40, acc: 100, pp: 30, prio: 1, flags: ['contact'], desc: 'かげに まぎれて しのびよる。かならず さきに こうげきできる。' },
  { id: 'yuurei_kaze', name: 'ゆうれいかぜ', type: 'ghost', cat: 'spec', power: 60, acc: 100, pp: 5, flags: ['wind'], boosts: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, boostSelf: true, boostChance: 10, desc: 'ぶきみな かぜを ふかせる。ときどき じぶんの のうりょくが ぜんぶ あがる。' },
  { id: 'hitodama_asobi', name: 'ひとだまあそび', type: 'ghost', cat: 'spec', power: 65, acc: 100, pp: 10, special: 'hex', desc: 'ひとだまで いたずらする。じょうたいいじょうの あいてには いりょくが 2ばい。' },
  { id: 'yamiyo_tsume', name: 'やみよのつめ', type: 'ghost', cat: 'phys', power: 70, acc: 100, pp: 15, flags: ['contact', 'slice'], crit: 1, desc: 'やみよの かげで できた つめで きりさく。きゅうしょに あたりやすい。' },
  { id: 'obake_dama', name: 'おばけだま', type: 'ghost', cat: 'spec', power: 80, acc: 100, pp: 15, flags: ['bullet'], boosts: { spd: -1 }, boostSelf: false, boostChance: 20, tm: 31, desc: 'ふわふわ ただよう おばけの たまを ぶつける。ときどき とくぼうを さげる。' },
  { id: 'urameshi_konbou', name: 'うらめしこんぼう', type: 'ghost', cat: 'phys', power: 85, acc: 100, pp: 10, boosts: { def: -1 }, boostSelf: false, boostChance: 20, desc: 'うらみの こもった こんぼうで なぐる。ときどき あいての ぼうぎょを さげる。' },
  { id: 'yoru_maboroshi', name: 'よるのまぼろし', type: 'ghost', cat: 'spec', power: 0, acc: 100, pp: 15, special: 'fixed_level', desc: 'こわい よるの まぼろしを みせる。じぶんの レベルと おなじ ダメージ。' },
  { id: 'madowashi_akari', name: 'まどわしのあかり', type: 'ghost', cat: 'status', power: 0, acc: 100, pp: 10, confuse: 100, desc: 'ふしぎな あかりで まどわせて あいてを こんらんさせる。' },

  // ── ドラゴン ──
  { id: 'ryuusenpuu', name: 'りゅうせんぷう', type: 'dragon', cat: 'spec', power: 40, acc: 100, pp: 20, target: 'foes', flags: ['wind'], flinch: 20, desc: 'りゅうの ちからで つむじかぜを おこす。ときどき あいてを ひるませる。' },
  { id: 'futamata_shippo', name: 'ふたまたしっぽ', type: 'dragon', cat: 'phys', power: 40, acc: 90, pp: 15, flags: ['contact'], hits: [2, 2], desc: 'ふたまたに わかれた しっぽで 2かい つづけて たたく。' },
  { id: 'ryuu_tameiki', name: 'りゅうのためいき', type: 'dragon', cat: 'spec', power: 60, acc: 100, pp: 20, status: 'par', statusChance: 30, desc: 'りゅうの あつい ためいきを ふきかける。ときどき まひさせる。' },
  { id: 'uzushio_kiba', name: 'うずしおのきば', type: 'dragon', cat: 'phys', power: 65, acc: 95, pp: 15, flags: ['contact', 'bite'], flinch: 10, desc: 'うずしおのように からだを ひねって かみつく。ときどき ひるませる。' },
  { id: 'ryuu_tsumeato', name: 'りゅうのつめあと', type: 'dragon', cat: 'phys', power: 80, acc: 100, pp: 15, flags: ['contact', 'slice'], tm: 32, desc: 'りゅうの するどい つめで ふかい あとが のこるほど ひっかく。' },
  { id: 'ryuu_todoroki', name: 'りゅうのとどろき', type: 'dragon', cat: 'spec', power: 85, acc: 100, pp: 10, flags: ['sound'], tm: 33, desc: 'りゅうの ほえごえを とどろかせて あいてを ふるわせる。' },
  { id: 'ryuu_tosshin', name: 'りゅうのとっしん', type: 'dragon', cat: 'phys', power: 100, acc: 75, pp: 10, flags: ['contact'], flinch: 20, desc: 'すさまじい いきおいで とっしんする。ときどき あいてを ひるませる。' },
  { id: 'hoshifuru_ryuu', name: 'ほしふるりゅう', type: 'dragon', cat: 'spec', power: 130, acc: 90, pp: 5, boosts: { spa: -2 }, boostSelf: true, desc: 'そらから ほしを ふらせる。じぶんの とくこうが がくっと さがる。' },
  { id: 'ten_ni_noboru_mai', name: 'てんにのぼるまい', type: 'dragon', cat: 'status', power: 0, acc: 0, pp: 20, target: 'self', boosts: { atk: 1, spe: 1 }, boostSelf: true, desc: 'てんに のぼる りゅうのように まう。こうげきと すばやさが あがる。' },
  { id: 'ryuu_nirami', name: 'りゅうのにらみ', type: 'dragon', cat: 'status', power: 0, acc: 100, pp: 10, boosts: { spe: -2 }, boostSelf: false, desc: 'りゅうの めで にらんで すくませる。あいての すばやさを がくっと さげる。' },

  // ── あく ──
  { id: 'yarikaeshi', name: 'やりかえし', type: 'dark', cat: 'phys', power: 50, acc: 100, pp: 10, flags: ['contact'], special: 'payback', desc: 'あいてより あとに うごくと いりょくが 2ばいに なる。' },
  { id: 'gabutto_hitokami', name: 'がぶっとひとかみ', type: 'dark', cat: 'phys', power: 60, acc: 100, pp: 25, flags: ['contact', 'bite'], flinch: 30, desc: 'がぶっと かみつく。ときどき あいてを ひるませる。' },
  { id: 'itadaki_attack', name: 'いただきアタック', type: 'dark', cat: 'phys', power: 60, acc: 100, pp: 25, flags: ['contact'], special: 'thief', desc: 'こうげきの ついでに あいての もちものを いただく。' },
  { id: 'mochimono_otoshi', name: 'もちものおとし', type: 'dark', cat: 'phys', power: 65, acc: 100, pp: 20, flags: ['contact'], special: 'knock_off', tm: 34, desc: 'あいての もちものを はたいて おとす。もっていると いりょくが あがる。' },
  { id: 'dashinuki_attack', name: 'だしぬきアタック', type: 'dark', cat: 'phys', power: 70, acc: 100, pp: 5, prio: 1, flags: ['contact'], special: 'sucker_punch', desc: 'あいてを だしぬいて さきに なぐる。あいてが こうげきする ときだけ せいこう。' },
  { id: 'kurayami_giri', name: 'くらやみぎり', type: 'dark', cat: 'phys', power: 70, acc: 100, pp: 15, flags: ['contact', 'slice'], crit: 1, desc: 'くらやみに まぎれて きりつける。きゅうしょに あたりやすい。' },
  { id: 'garigari_kajiri', name: 'がりがりかじり', type: 'dark', cat: 'phys', power: 80, acc: 100, pp: 15, flags: ['contact', 'bite'], boosts: { def: -1 }, boostSelf: false, boostChance: 20, tm: 35, desc: 'がりがりと かじりつく。ときどき あいての ぼうぎょを さげる。' },
  { id: 'yamiiro_wave', name: 'やみいろウェーブ', type: 'dark', cat: 'spec', power: 80, acc: 100, pp: 15, target: 'any', flags: ['pulse'], flinch: 20, tm: 36, desc: 'やみいろの なみを はなつ。ときどき あいてを ひるませる。' },
  { id: 'sakatedori', name: 'さかてどり', type: 'dark', cat: 'phys', power: 95, acc: 100, pp: 15, flags: ['contact'], special: 'foul_play', desc: 'あいての ちからを さかてに とる。あいての こうげきで ダメージが きまる。' },
  { id: 'hisohiso_sakusen', name: 'ひそひそさくせん', type: 'dark', cat: 'status', power: 0, acc: 0, pp: 20, target: 'self', boosts: { spa: 2 }, boostSelf: true, tm: 37, desc: 'ひそひそと わるい さくせんを ねる。とくこうが ぐーんと あがる。' },
  { id: 'akkanbee', name: 'あっかんべー', type: 'dark', cat: 'status', power: 0, acc: 100, pp: 20, special: 'taunt', desc: 'あっかんべーで おこらせる。あいては 3ターン へんかわざが だせなくなる。' },

  // ── はがね ──
  { id: 'hagane_dekopin', name: 'はがねのでこぴん', type: 'steel', cat: 'phys', power: 40, acc: 100, pp: 30, prio: 1, flags: ['contact'], desc: 'はがねの ゆびで でこぴんする。かならず さきに こうげきできる。' },
  { id: 'kurogane_tsume', name: 'くろがねのつめ', type: 'steel', cat: 'phys', power: 50, acc: 95, pp: 35, flags: ['contact', 'slice'], boosts: { atk: 1 }, boostSelf: true, boostChance: 10, desc: 'くろがねの つめで ひっかく。ときどき じぶんの こうげきが あがる。' },
  { id: 'gyungyun_koma', name: 'ぎゅんぎゅんこま', type: 'steel', cat: 'phys', power: 0, acc: 100, pp: 5, flags: ['contact', 'bullet'], special: 'gyro_ball', desc: 'こまのように まわって ぶつかる。あいてが はやいほど いりょくが あがる。' },
  { id: 'giragira_tsubasa', name: 'ぎらぎらつばさ', type: 'steel', cat: 'phys', power: 70, acc: 90, pp: 25, flags: ['contact'], boosts: { def: 1 }, boostSelf: true, boostChance: 10, desc: 'ぎらぎら ひかる かたい つばさで うつ。ときどき じぶんの ぼうぎょが あがる。' },
  { id: 'giniro_beam', name: 'ぎんいろビーム', type: 'steel', cat: 'spec', power: 80, acc: 100, pp: 10, boosts: { spd: -1 }, boostSelf: false, boostChance: 10, tm: 38, desc: 'ぎんいろの ひかりを はなつ。ときどき あいての とくぼうを さげる。' },
  { id: 'tetsukabuto_zutsuki', name: 'てつかぶとずつき', type: 'steel', cat: 'phys', power: 80, acc: 100, pp: 15, flags: ['contact'], flinch: 30, tm: 39, desc: 'てつの かぶとのような あたまで ずつき。ときどき あいてを ひるませる。' },
  { id: 'nagareboshi_punch', name: 'ながれぼしパンチ', type: 'steel', cat: 'phys', power: 90, acc: 90, pp: 10, flags: ['contact', 'punch'], boosts: { atk: 1 }, boostSelf: true, boostChance: 20, desc: 'ながれぼしのような パンチ。ときどき じぶんの こうげきが あがる。' },
  { id: 'kachikochi_body', name: 'かちこちボディ', type: 'steel', cat: 'status', power: 0, acc: 0, pp: 15, target: 'self', boosts: { def: 2 }, boostSelf: true, desc: 'からだを かちこちに かためる。ぼうぎょが ぐーんと あがる。' },
  { id: 'kiikii_oto', name: 'きいきいおと', type: 'steel', cat: 'status', power: 0, acc: 85, pp: 40, flags: ['sound'], boosts: { spd: -2 }, boostSelf: false, desc: 'きいきい ひびく いやな おとを だす。あいての とくぼうを がくっと さげる。' },

  // ── フェアリー ──
  { id: 'hohoemi_kaze', name: 'ほほえみのかぜ', type: 'fairy', cat: 'spec', power: 40, acc: 100, pp: 30, target: 'foes', flags: ['wind'], desc: 'ほほえみの かぜを ふかせて こうげきする。' },
  { id: 'pokapoka_punch', name: 'ぽかぽかパンチ', type: 'fairy', cat: 'phys', power: 40, acc: 100, pp: 25, flags: ['contact', 'punch'], desc: 'ちいさな こぶしで ぽかぽか たたいて こうげきする。' },
  { id: 'hoppe_ni_chuu', name: 'ほっぺにちゅう', type: 'fairy', cat: 'spec', power: 50, acc: 100, pp: 10, flags: ['contact'], drain: 0.75, desc: 'ほっぺに ちゅうして げんきを もらう。ダメージの おおくを かいふくする。' },
  { id: 'kirakira_kick', name: 'きらきらキック', type: 'fairy', cat: 'phys', power: 75, acc: 100, pp: 15, flags: ['contact'], boosts: { spa: -1 }, boostSelf: false, desc: 'きらきら かがやく けりを いれる。あいての とくこうを さげる。' },
  { id: 'yumeiro_hikari', name: 'ゆめいろのひかり', type: 'fairy', cat: 'spec', power: 80, acc: 100, pp: 10, desc: 'ゆめいろの ひかりで あいてを つつみこんで こうげきする。' },
  { id: 'otenba_rush', name: 'おてんばラッシュ', type: 'fairy', cat: 'phys', power: 90, acc: 90, pp: 10, target: 'randomFoe', flags: ['contact'], boosts: { atk: -1 }, boostSelf: false, boostChance: 10, desc: 'おてんばに あばれまわる。ときどき あいての こうげきを さげる。' },
  { id: 'tsukiakari_hou', name: 'つきあかりほう', type: 'fairy', cat: 'spec', power: 95, acc: 100, pp: 15, boosts: { spa: -1 }, boostSelf: false, boostChance: 30, tm: 40, desc: 'つきあかりの ちからを うちだす。ときどき あいての とくこうを さげる。' },
  { id: 'tsukiyo_iyashi', name: 'つきよのいやし', type: 'fairy', cat: 'status', power: 0, acc: 0, pp: 5, target: 'self', special: 'weather_heal', desc: 'つきあかりを あびて HPを かいふく。てんきで かいふくりょうが かわる。' },
  { id: 'uruuru_onegai', name: 'うるうるおねがい', type: 'fairy', cat: 'status', power: 0, acc: 100, pp: 20, boosts: { atk: -2 }, boostSelf: false, desc: 'うるうるの めで おねがいする。あいての こうげきを がくっと さげる。' },
  { id: 'asamoya_niwa', name: 'あさもやのにわ', type: 'fairy', cat: 'status', power: 0, acc: 0, pp: 10, target: 'field', terrain: 'misty', tm: 44, desc: 'あさもやを ひろげる。5ターン じょうたいいじょうに ならず ドラゴンの わざが よわまる。' },
  { id: 'yurikago_uta', name: 'ゆりかごのうた', type: 'fairy', cat: 'status', power: 0, acc: 60, pp: 15, flags: ['sound'], status: 'slp', desc: 'ゆりかごの うたを やさしく うたって あいてを ねむらせる。' },

  // ── ダブルバトル向け（doubles: 覚える技の 自動生成には 入れず、learnsets.ts の EXTRA で 一部の 種族だけが 覚える） ──
  { id: 'ouen_yell', name: 'おうえんエール', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 20, prio: 5, target: 'ally', special: 'ally_cheer', doubles: true, desc: 'なかまを おうえんする。そのターン なかまの わざの いりょくが 1.5ばいに なる。' },
  { id: 'kocchi_kocchi', name: 'こっちこっち', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 20, prio: 2, target: 'self', special: 'draw_fire', doubles: true, desc: 'てを ふって めだち そのターン あいての わざを じぶんに ひきつける。' },
  { id: 'matomete_guard', name: 'まとめてガード', type: 'rock', cat: 'status', power: 0, acc: 0, pp: 10, prio: 3, target: 'allySide', special: 'spread_guard', doubles: true, desc: 'いわの かべで みかたを まもる。まわり ぜんぶを ねらう わざを ふせぐ。' },
];

/**
 * 技の 対象（MoveTarget）。データに target が なければ 効果から きめる:
 * 自分を 強化・回復する技と まもる系は self、しかけは foeSide、かべ・おいかぜは allySide、天気・フィールドなどは field、
 * やけっぱちは randomFoe、ほかは foe（となりの 相手 1 体）。
 */
export function targetOf(mv: MoveData): MoveTarget {
  if (mv.target) return mv.target;
  if (mv.special === 'struggle') return 'randomFoe';
  if (mv.cat !== 'status') return 'foe';
  if (mv.weather || mv.terrain) return 'field';
  switch (mv.special) {
    case 'stealth_rock': case 'spikes': case 'toxic_spikes': case 'sticky_web': case 'mire_trap': return 'foeSide';
    case 'reflect': case 'light_screen': case 'tailwind': case 'spread_guard': case 'fast_guard': case 'life_dew': return 'allySide';
    case 'trick_room': case 'haze': case 'court_swap': case 'gravity': return 'field';
    case 'heal_bell': case 'protect': case 'endure': case 'rest': case 'focus_energy': case 'belly_drum': case 'weather_heal':
    case 'roost': case 'draw_fire': case 'moss_heal': case 'float': case 'parry_prio': case 'rain_guard_heal': case 'ally_switch': return 'self';
    case 'ally_cheer': case 'coaching': case 'after_you': case 'psych_up_ally': return 'ally';
  }
  if (mv.heal || (mv.boosts && mv.boostSelf)) return 'self';
  return 'foe';
}

/** まとめて あたる 技（ダブルで 2 体以上に あたると 威力 0.75 倍） */
export function isSpread(t: MoveTarget): boolean {
  return t === 'foes' || t === 'all';
}

/** 相手を ひとり えらぶ 技（ダブルで 対象を えらぶ） */
export function picksTarget(t: MoveTarget): boolean {
  return t === 'foe' || t === 'any';
}

/** 体験版の 技（MOVE_LIST）と 本編の 技（movesMihate.ts の MOVES_V2）の 全部 */
export const MOVES: Record<string, MoveData> = Object.fromEntries([...MOVE_LIST, ...MOVES_V2].map((m) => [m.id, m]));
export { MOVES_V2 };
