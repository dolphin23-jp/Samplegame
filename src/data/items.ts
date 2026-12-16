/**
 * 道具（効果は現行世代を継承、名前と説明文はオリジナル）。
 * わざのまきもの（技を覚えさせる道具）は技データの tm 番号から自動で作る（tm01〜tm40）。
 */
import { MOVE_LIST } from './moves';
import type { ItemData } from './schema';
import { TYPES, TYPE_NAMES } from './types';
import { EXTRA_HELD, withShopPrice } from './heldItems';

const I = (d: ItemData): ItemData => d;

const BASE: ItemData[] = [
  // ---- カプセル（捕獲の道具）
  I({ id: 'capsule', name: 'カプセル', pocket: 'balls', price: 200, ball: 1, desc: 'やせいの モンスターを つかまえる どうぐ。' }),
  I({ id: 'good_capsule', name: 'グッドカプセル', pocket: 'balls', price: 600, ball: 1.5, desc: 'ふつうの カプセルより つかまえやすい。' }),
  I({ id: 'high_capsule', name: 'ハイカプセル', pocket: 'balls', price: 1200, ball: 2, desc: 'グッドカプセルより さらに つかまえやすい。' }),
  I({ id: 'quick_capsule', name: 'はやわざカプセル', pocket: 'balls', price: 1000, ball: 1, ballKind: 'quick', desc: 'たたかいの さいしょの ターンに なげると とても つかまえやすい。' }),
  I({ id: 'dusk_capsule', name: 'よるカプセル', pocket: 'balls', price: 1000, ball: 1, ballKind: 'dusk', desc: 'よるや どうくつで つかいやすい カプセル。' }),
  I({ id: 'net_capsule', name: 'あみカプセル', pocket: 'balls', price: 1000, ball: 1, ballKind: 'net', desc: 'みずと むしの モンスターを つかまえやすい。' }),
  I({ id: 'repeat_capsule', name: 'リピートカプセル', pocket: 'balls', price: 1000, ball: 1, ballKind: 'repeat', desc: 'つかまえた ことの ある しゅるいに よく きく。' }),
  I({ id: 'timer_capsule', name: 'じかんカプセル', pocket: 'balls', price: 1000, ball: 1, ballKind: 'timer', desc: 'ターンが すすむほど つかまえやすく なる。' }),
  I({ id: 'heal_capsule', name: 'いやしカプセル', pocket: 'balls', price: 300, ball: 1, ballKind: 'heal', desc: 'つかまえた モンスターの HPと じょうたいが もとに もどる。' }),
  I({ id: 'dive_capsule', name: 'もぐりカプセル', pocket: 'balls', price: 1000, ball: 1, ballKind: 'dive', desc: 'すいじょうで であった モンスターに よく きく。' }),
  I({ id: 'rune_capsule', name: 'ルーンカプセル', pocket: 'balls', price: 0, ball: 255, ballKind: 'master', desc: 'いにしえの ルーンで できた カプセル。かならず つかまえられる。' }),

  // ---- くすり
  I({ id: 'drop_s', name: 'くすりのしずく', pocket: 'medicine', price: 200, heal: 20, desc: 'モンスターの HPを 20 かいふくする。' }),
  I({ id: 'drop_m', name: 'よくきくしずく', pocket: 'medicine', price: 600, heal: 60, desc: 'モンスターの HPを 60 かいふくする。' }),
  I({ id: 'drop_l', name: 'すごくきくしずく', pocket: 'medicine', price: 1200, heal: 120, desc: 'モンスターの HPを 120 かいふくする。' }),
  I({ id: 'drop_max', name: 'まんたんしずく', pocket: 'medicine', price: 2500, heal: 9999, desc: 'モンスターの HPを すべて かいふくする。' }),
  I({ id: 'drop_all', name: 'ばんのうしずく', pocket: 'medicine', price: 3000, heal: 9999, cure: 'all', desc: 'HPを すべて かいふくし じょうたいいじょうも なおす。' }),
  I({ id: 'cure_psn', name: 'どくけしそう', pocket: 'medicine', price: 200, cure: ['psn', 'tox'], desc: 'どくを なおす くすりそう。' }),
  I({ id: 'cure_brn', name: 'ひやしぐさ', pocket: 'medicine', price: 250, cure: ['brn'], desc: 'やけどを なおす ひんやりした くさ。' }),
  I({ id: 'cure_par', name: 'しびれとりそう', pocket: 'medicine', price: 250, cure: ['par'], desc: 'まひを なおす くすりそう。' }),
  I({ id: 'cure_slp', name: 'めざましそう', pocket: 'medicine', price: 250, cure: ['slp'], desc: 'ねむりを さます においの つよい くさ。' }),
  I({ id: 'cure_frz', name: 'ぬくもりそう', pocket: 'medicine', price: 250, cure: ['frz'], desc: 'こおりを とかす あたたかい くさ。' }),
  I({ id: 'cure_all', name: 'なんでもなおし', pocket: 'medicine', price: 600, cure: 'all', desc: 'すべての じょうたいいじょうを なおす。' }),
  I({ id: 'revive', name: 'めざめのはね', pocket: 'medicine', price: 2000, revive: 0.5, desc: 'ひんしの モンスターを HP はんぶんで げんきに する。' }),
  I({ id: 'revive_max', name: 'よみがえりのはね', pocket: 'medicine', price: 0, revive: 1, desc: 'ひんしの モンスターを HP まんたんで げんきに する。' }),
  I({ id: 'pp_drop', name: 'わざのしずく', pocket: 'medicine', price: 1200, pp: 10, desc: 'えらんだ わざの PPを 10 かいふくする。' }),
  I({ id: 'pp_spring', name: 'わざのいずみ', pocket: 'medicine', price: 0, pp: 99, desc: 'えらんだ わざの PPを すべて かいふくする。' }),
  I({ id: 'pp_all', name: 'ぜんわざのしずく', pocket: 'medicine', price: 0, pp: 10, ppAll: true, desc: 'すべての わざの PPを 10 かいふくする。' }),
  I({ id: 'grow_candy', name: 'せいちょうキャンディ', pocket: 'medicine', price: 0, rareCandy: true, desc: 'たべさせると レベルが 1 あがる ふしぎな あめだま。' }),
  I({ id: 'ex_hp', name: 'たいりょくエキス', pocket: 'medicine', price: 9800, ev: { hp: 10 }, desc: 'HPの どりょくちが 10 ふえる。' }),
  I({ id: 'ex_atk', name: 'こうげきエキス', pocket: 'medicine', price: 9800, ev: { atk: 10 }, desc: 'こうげきの どりょくちが 10 ふえる。' }),
  I({ id: 'ex_def', name: 'ぼうぎょエキス', pocket: 'medicine', price: 9800, ev: { def: 10 }, desc: 'ぼうぎょの どりょくちが 10 ふえる。' }),
  I({ id: 'ex_spa', name: 'とっこうエキス', pocket: 'medicine', price: 9800, ev: { spa: 10 }, desc: 'とくこうの どりょくちが 10 ふえる。' }),
  I({ id: 'ex_spd', name: 'とくぼうエキス', pocket: 'medicine', price: 9800, ev: { spd: 10 }, desc: 'とくぼうの どりょくちが 10 ふえる。' }),
  I({ id: 'ex_spe', name: 'すばやさエキス', pocket: 'medicine', price: 9800, ev: { spe: 10 }, desc: 'すばやさの どりょくちが 10 ふえる。' }),
  I({ id: 'forget_berry', name: 'わすれのみ', pocket: 'berries', price: 3000, ev: { hp: -999, atk: -999, def: -999, spa: -999, spd: -999, spe: -999 }, desc: 'たべると どりょくちが すべて 0に もどる。' }),
  I({ id: 'nature_mint', name: 'きまぐれミント', pocket: 'medicine', price: 20000, mint: 'choose', desc: 'においを かぐと のうりょくの のびかたが すきな せいかくと おなじに なる。' }),
  I({ id: 'switch_bell', name: 'きりかえのすず', pocket: 'medicine', price: 20000, abilityChange: 'swap', desc: 'きかせると ふたつ ある ふつうの とくせいが もう ひとつの ほうに いれかわる。' }),
  I({ id: 'hidden_drop', name: 'ひめたるしずく', pocket: 'medicine', price: 50000, abilityChange: 'hidden', desc: 'のませると めったに みられない かくれた とくせいに めざめる。 もとには もどせない。' }),
  I({ id: 'repel_s', name: 'よけのおこう', pocket: 'medicine', price: 400, repel: 100, desc: 'よわい やせいの モンスターが 100ぽ でてこなくなる。' }),
  I({ id: 'repel_m', name: 'よけのおこう+', pocket: 'medicine', price: 700, repel: 200, desc: 'よわい やせいの モンスターが 200ぽ でてこなくなる。' }),
  I({ id: 'repel_l', name: 'つよいよけのおこう', pocket: 'medicine', price: 900, repel: 250, desc: 'よわい やせいの モンスターが 250ぽ でてこなくなる。' }),
  I({ id: 'return_thread', name: 'かえりみちのいと', pocket: 'medicine', price: 550, desc: 'どうくつや いせきから さいごに よった いこいのいえに もどる。' }),

  // ---- たたかいの道具
  I({ id: 'x_atk', name: 'こうげきのつぶ', pocket: 'battle', price: 1000, battleBoost: { atk: 2 }, desc: 'たたかいの あいだ こうげきが 2だんかい あがる。' }),
  I({ id: 'x_def', name: 'ぼうぎょのつぶ', pocket: 'battle', price: 1000, battleBoost: { def: 2 }, desc: 'たたかいの あいだ ぼうぎょが 2だんかい あがる。' }),
  I({ id: 'x_spa', name: 'とっこうのつぶ', pocket: 'battle', price: 1000, battleBoost: { spa: 2 }, desc: 'たたかいの あいだ とくこうが 2だんかい あがる。' }),
  I({ id: 'x_spd', name: 'とくぼうのつぶ', pocket: 'battle', price: 1000, battleBoost: { spd: 2 }, desc: 'たたかいの あいだ とくぼうが 2だんかい あがる。' }),
  I({ id: 'x_spe', name: 'すばやさのつぶ', pocket: 'battle', price: 1000, battleBoost: { spe: 2 }, desc: 'たたかいの あいだ すばやさが 2だんかい あがる。' }),
  I({ id: 'x_acc', name: 'めいちゅうのつぶ', pocket: 'battle', price: 1000, battleBoost: { acc: 2 }, desc: 'たたかいの あいだ めいちゅうが 2だんかい あがる。' }),

  // ---- 持ち物
  I({ id: 'moss', name: 'いやしのこけ', pocket: 'held', price: 0, held: 'leftovers', desc: 'もたせると まいターン HPが すこしずつ かいふくする。' }),
  I({ id: 'power_orb', name: 'ちからのほうじゅ', pocket: 'held', price: 0, held: 'life_orb', desc: 'わざが 1.3ばいに なるが こうげきの たびに HPが へる。' }),
  I({ id: 'one_band', name: 'いっぽんのはちまき', pocket: 'held', price: 0, held: 'choice_band', desc: 'こうげきが 1.5ばいに なるが おなじ わざしか だせない。' }),
  I({ id: 'one_glasses', name: 'いっぽんのめがね', pocket: 'held', price: 0, held: 'choice_specs', desc: 'とくこうが 1.5ばいに なるが おなじ わざしか だせない。' }),
  I({ id: 'one_scarf', name: 'いっぽんのマフラー', pocket: 'held', price: 0, held: 'choice_scarf', desc: 'すばやさが 1.5ばいに なるが おなじ わざしか だせない。' }),
  I({ id: 'endure_sash', name: 'こらえのたすき', pocket: 'held', price: 0, held: 'focus_sash', desc: 'HPが まんたんの とき 1かいだけ HP1で たえる。' }),
  I({ id: 'super_belt', name: 'ばつぐんのベルト', pocket: 'held', price: 0, held: 'expert_belt', desc: 'こうかばつぐんの わざが 1.25ばいに なる。' }),
  I({ id: 'power_band', name: 'ちからのバンド', pocket: 'held', price: 0, held: 'muscle_band', desc: 'ぶつりわざが 1.15ばいに なる。' }),
  I({ id: 'wise_glasses', name: 'ちしきのめがね', pocket: 'held', price: 0, held: 'wise_glasses', desc: 'とくしゅわざが 1.15ばいに なる。' }),
  I({ id: 'spike_helmet', name: 'とげとげかぶと', pocket: 'held', price: 0, held: 'rocky_helmet', desc: 'ふれた あいてに さいだいHPの 6ぶんの1の ダメージを あたえる。' }),
  I({ id: 'battle_vest', name: 'いくさのベスト', pocket: 'held', price: 0, held: 'assault_vest', desc: 'とくぼうが 1.5ばいに なるが へんかわざが だせない。' }),
  I({ id: 'future_shard', name: 'みらいのかけら', pocket: 'held', price: 0, held: 'eviolite', desc: 'しんかまえの モンスターの ぼうぎょと とくぼうが 1.5ばいに なる。' }),
  I({ id: 'crit_lens', name: 'きゅうしょレンズ', pocket: 'held', price: 0, held: 'scope_lens', desc: 'わざが きゅうしょに あたりやすく なる。' }),
  I({ id: 'wide_lens', name: 'ひろめのレンズ', pocket: 'held', price: 0, held: 'wide_lens', desc: 'わざの めいちゅうが すこし あがる。' }),
  I({ id: 'learn_egg', name: 'ひらめきのたまご', pocket: 'held', price: 0, held: 'lucky_egg', desc: 'もたせると もらえる けいけんちが 1.5ばいに なる。' }),
  I({ id: 'luck_coin', name: 'きんうんのこばん', pocket: 'held', price: 0, held: 'amulet_coin', desc: 'もたせると たたかいで もらえる おかねが 2ばいに なる。' }),
  I({ id: 'stay_stone', name: 'とどまりのいし', pocket: 'held', price: 3000, held: 'everstone', desc: 'もたせると しんかしなくなる。' }),
  // あずかりや（docs/v2/FEATURES.md §7）: もたせた ほうの 性格が タマゴに うけつがれる（戦闘では 効かない）
  I({ id: 'kawarazu_omamori', name: 'かわらずのおまもり', pocket: 'held', price: 0, held: 'inherit_nature', desc: 'もたせて あずかりやに あずけると おなじ せいかくの タマゴが うまれる。' }),
  I({ id: 'long_clay', name: 'ながもちのねんど', pocket: 'held', price: 0, held: 'light_clay', desc: 'ひかりの かべなどが 8ターン つづくように なる。' }),
  I({ id: 'ember_orb', name: 'ひだねのたま', pocket: 'held', price: 0, held: 'flame_orb', desc: 'ターンの おわりに もちぬしを やけどに する。' }),
  I({ id: 'poison_orb', name: 'どくのたま', pocket: 'held', price: 0, held: 'toxic_orb', desc: 'ターンの おわりに もちぬしを もうどくに する。' }),

  // ---- きのみ（持たせると戦闘中に自動で使う）
  I({ id: 'bite_berry', name: 'ひとくちのみ', pocket: 'berries', price: 100, held: 'berry_10', heal: 10, desc: 'HPが はんぶんいかに なると HPを 10 かいふくする。' }),
  I({ id: 'full_berry', name: 'たっぷりのみ', pocket: 'berries', price: 400, held: 'berry_quarter', healPct: 0.25, desc: 'HPが はんぶんいかに なると HPを 4ぶんの1 かいふくする。' }),
  I({ id: 'clear_berry', name: 'すっきりのみ', pocket: 'berries', price: 400, held: 'berry_cure', cure: 'all', desc: 'じょうたいいじょうに なると すぐに なおす。' }),

  // ---- 進化の石
  I({ id: 'fire_stone', name: 'ほむらいし', pocket: 'evolution', price: 3000, evolve: true, desc: 'ほのおの ちからが やどる いし。ある モンスターを しんかさせる。' }),
  I({ id: 'water_stone', name: 'しずくいし', pocket: 'evolution', price: 3000, evolve: true, desc: 'すきとおった みずいろの いし。ある モンスターを しんかさせる。' }),
  I({ id: 'thunder_stone', name: 'いなずまいし', pocket: 'evolution', price: 3000, evolve: true, desc: 'いなずまの もようが ある いし。ある モンスターを しんかさせる。' }),
  I({ id: 'leaf_stone', name: 'わかばいし', pocket: 'evolution', price: 3000, evolve: true, desc: 'わかばの もようが ある いし。ある モンスターを しんかさせる。' }),
  I({ id: 'moon_stone', name: 'つきあかりいし', pocket: 'evolution', price: 0, evolve: true, desc: 'つきの ひかりを ためこんだ いし。ある モンスターを しんかさせる。' }),
  I({ id: 'sun_stone', name: 'ひだまりいし', pocket: 'evolution', price: 0, evolve: true, desc: 'たいようの ぬくもりが ある いし。ある モンスターを しんかさせる。' }),
  I({ id: 'ice_stone', name: 'しもばしらいし', pocket: 'evolution', price: 0, evolve: true, desc: 'さわると つめたい いし。ある モンスターを しんかさせる。' }),
  I({ id: 'dusk_stone', name: 'たそがれいし', pocket: 'evolution', price: 0, evolve: true, desc: 'ゆうやけいろの くらい いし。ある モンスターを しんかさせる。' }),
  I({ id: 'dawn_stone', name: 'あけぼのいし', pocket: 'evolution', price: 0, evolve: true, desc: 'よあけの そらの いろの いし。ある モンスターを しんかさせる。' }),
  I({ id: 'shiny_stone', name: 'きらめきいし', pocket: 'evolution', price: 0, evolve: true, desc: 'まぶしく かがやく いし。ある モンスターを しんかさせる。' }),
  I({ id: 'rune_stone', name: 'ルーンいし', pocket: 'evolution', price: 0, evolve: true, desc: 'いにしえの もじが きざまれた いし。ある モンスターを しんかさせる。' }),
  // 本編（ミハテ）: ホレワンに もたせて レベルアップ → カギワケ（docs/v2/MONSTERS.md §8.7。進化すると なくなる）
  I({ id: 'dowsing_pendulum', name: 'さぐりのふりこ', pocket: 'evolution', price: 0, desc: 'ちかの みずを さがす しんちゅうの ふりこ。もたせて レベルが あがると しんかする モンスターが いる。' }),

  // ---- 大事なもの
  I({ id: 'dex', name: 'モンスターずかん', pocket: 'key', price: 0, desc: 'であった モンスターを きろくする ずかん。' }),
  I({ id: 'hikari_omamori', name: 'ひかりのおまもり', pocket: 'key', price: 0, desc: 'ずかんを うめた あかし。 もっていると いろちがいの モンスターに であいやすく なる。' }),
  I({ id: 'learn_ring', name: 'がくしゅうのわ', pocket: 'key', price: 0, desc: 'たたかって いない なかまも けいけんちを もらえる。つかうと オンと オフが きりかわる。' }),
  I({ id: 'tide_board', name: 'うしおボード', pocket: 'key', price: 0, desc: 'みずの うえを わたれる ボード。みずべで つかう。' }),
  I({ id: 'wind_feather', name: 'かぜのはね', pocket: 'key', price: 0, desc: 'いちど いった まちへ かぜに のって とんで いける。' }),
  I({ id: 'town_map', name: 'ソラツギのちず', pocket: 'key', price: 0, desc: 'ソラツギちほうの ちず。いまいる ばしょが わかる。' }),
  I({ id: 'rune_shard', name: 'ルーンのかけら', pocket: 'key', price: 0, desc: 'いせきで みつけた ひかる いしの かけら。' }),
  I({ id: 'old_amber', name: 'こはくのかせき', pocket: 'key', price: 0, desc: 'いにしえの モンスターが とじこめられた こはく。' }),
  I({ id: 'old_shell', name: 'うずまきのかせき', pocket: 'key', price: 0, desc: 'うずまきの かたちを した かせき。' }),
  I({ id: 'old_wing', name: 'ひれのかせき', pocket: 'key', price: 0, desc: 'おおきな せびれの あとが のこる かせき。' }),
  I({ id: 'old_bone', name: 'くびながのかせき', pocket: 'key', price: 0, desc: 'とても ながい くびの ほねの かせき。' }),
  // 本編（ミハテ）の うつろいの遺跡の かせき（speciesMihateAct3.ts の MIHATE_FOSSILS。よみがえらせる 場所は まだ ない）
  I({ id: 'fang_fossil', name: 'きばのかせき', pocket: 'key', price: 0, desc: 'ながく するどい きばの かせき。うつろいの いせきで みつかる。' }),
  I({ id: 'antler_fossil', name: 'おおつののかせき', pocket: 'key', price: 0, desc: 'てのひらの ような おおきな つのの かせき。うつろいの いせきで みつかる。' }),
  I({ id: 'parcel', name: 'おとどけもの', pocket: 'key', price: 0, desc: 'いらいで あずかった にもつ。 とどけさきの ひとに わたそう。' }),
  I({ id: 'sky_key', name: 'てんのかぎ', pocket: 'key', price: 0, desc: 'てんの はしを ひらく かぎ。ルーンが あおく ひかっている。' }),

  // ---- 本編（ミハテ）の 調査道具（docs/v2/WORLD.md §2。もっていれば つかえる。地形は overworld/tiles.ts）
  I({ id: 'yabukiri', name: 'やぶきりナタ', pocket: 'key', price: 0, desc: 'とげの しげみを きりひらく なた。しげみに むかって しらべると つかえる。' }),
  I({ id: 'norikura', name: 'のりくら', pocket: 'key', price: 0, desc: 'モンスターの せなかに のせる くら。のると はやく はしれて やわらかい すなや ふかい ゆきも わたれる。' }),
  I({ id: 'ukigu', name: 'うきぐ', pocket: 'key', price: 0, desc: 'かわわたりの うきぐ。みずに むかって しらべると みずの うえを すすめる。' }),
  I({ id: 'iwawari', name: 'いわわりづち', pocket: 'key', price: 0, desc: 'ひびの はいった いわを くだく つち。いわに むかって しらべると つかえる。' }),
  I({ id: 'yojinobori', name: 'よじのぼりづな', pocket: 'key', price: 0, desc: 'つたの はった がけを のぼる つな。がけに むかって うえへ あるくと のぼれる。' }),
  I({ id: 'mogurimen', name: 'もぐりめん', pocket: 'key', price: 0, desc: 'ふかい ふちに もぐれる めん。ふちの うえで しらべると みずの そこへ いける。' }),
  I({ id: 'kazauke', name: 'かざうけのほ', pocket: 'key', price: 0, desc: 'かぜを うける ちいさな ほ。とびだしだいの うえで しらべると ひくい ところへ すべるように とべる。' }),
  I({ id: 'shirube_bell', name: 'しるべのすず', pocket: 'key', price: 0, desc: 'そくずいんの すず。ならすと いちど いった まちの しるべへ わたって いける。' }),
  I({ id: 'harikobako', name: 'おばあちゃんのはりばこ', pocket: 'key', price: 0, desc: 'おばあちゃんから もらった ふるい はりばこ。きりの なかで まよったら この はりを みなさい と いわれた。' }),
  // ---- 本編 第1幕 東（ハテナシ・ワダチ。docs/v2/STORY.md §11.31）
  I({ id: 'caravan_lantern', name: 'きゃらばんランタン', pocket: 'key', price: 0, desc: 'ワダチの きゃらばんの ランタン。 よるの のえいちに いる なかまに とどけよう。' }),
  I({ id: 'painting_herd', name: 'むれの え', pocket: 'key', price: 0, desc: 'たびの えかきが かいた ハテナシの むれの え。 りょうの へやに かざろう。' }),
  I({ id: 'herd_fluff', name: 'ふわふわのけ', pocket: 'key', price: 0, desc: 'むれの こが おとした やわらかい け。 くらやの じいさんが あつめている。' }),
  I({ id: 'watabou_seed', name: 'わたぼうしのたね', pocket: 'held', price: 0, held: 'type_boost', heldType: 'flying', desc: 'かぜみちで ひろった わたげの たね。 もたせると ひこうタイプの わざが すこし つよくなる。' }),
  I({ id: 'tm_normal', name: 'まきもの のかけ', pocket: 'tm', price: 0, tmMove: 'nokake', desc: 'のかけを おぼえさせる まきもの。 だれでも おぼえられる まいにちの わざ。 なんどでも つかえる。' }),
  // ---- 本編 第1幕 西（アシナミ・タカユカ）
  I({ id: 'bitter_grass', name: 'にがくさ', pocket: 'key', price: 0, desc: 'ひきしおの どろに だけ はえる にがい くさ。 くすりやの こが あつめている。' }),
  I({ id: 'herb_mud', name: 'どろの くすりぐさ', pocket: 'key', price: 0, desc: 'ひきしおの どろに はえる くすりぐさ。 ねつさましの もとに なる。' }),
  I({ id: 'reed_flower', name: 'あしの はな', pocket: 'key', price: 0, desc: 'みちしおの ときだけ ひらく うきあしの はな。' }),
  I({ id: 'glow_moss', name: 'ひかりごけ', pocket: 'key', price: 0, desc: 'よるに あおく ひかる こけ。 くすりの しあげに つかう。' }),
  I({ id: 'fever_medicine', name: 'ねつさましの くすり', pocket: 'key', price: 0, desc: 'ヒシが つくった ねつさましの くすり。 とても にがい。' }),
  I({ id: 'tower_journal', name: 'たいいんの にっし', pocket: 'key', price: 0, desc: 'しずみ みはりとうで みつけた ふるい にっし。 りょうしの おかみさんに とどけよう。' }),
  I({ id: 'tm_poison', name: 'まきもの どくのぬめり', pocket: 'tm', price: 0, tmMove: 'doku_no_numeri', desc: 'どくのぬめりを おぼえさせる まきもの。 どくの なかまが おぼえられる。 なんどでも つかえる。' }),
  // ---- 本編 第1幕 南（ベニガラだに・ベニガラまち）
  I({ id: 'beni_shirube', name: 'ベニガラのしるべいし', pocket: 'key', price: 0, desc: 'ヨハクだんが うえの ふちから ぬいた しるべいし。 もとの あなに もどそう。' }),
  I({ id: 'beni_kakera', name: 'あかいいしのかけら', pocket: 'key', price: 0, desc: 'だんの いきどまりで ひろった あかい いしの かけら。 えのぐやが あつめている。' }),
  I({ id: 'hani_enogu', name: 'ハニのえのぐ', pocket: 'key', price: 0, desc: 'ハニが ねった あかい えのぐ。 にもつに ぬると すこし あかく みえる……かも しれない。' }),
  I({ id: 'tm_ground', name: 'まきもの どしんどしん', pocket: 'tm', price: 0, tmMove: 'doshin_doshin', desc: 'どしんどしんを おぼえさせる まきもの。 じめんを ふみならす ちからの わざ。 なんどでも つかえる。' }),
  // ---- 本編 第2幕 西（イサゴの うみ・フイゴ）
  I({ id: 'satetsu', name: 'さてつ', pocket: 'key', price: 0, desc: 'よるの すなてつの すじで ひろった くろい すな。 じしゃくに くっつく。 かじやの でしが あつめている。' }),
  I({ id: 'kita_jishaku', name: 'きたさしいし', pocket: 'key', price: 0, desc: 'うもれた かんそくじょの おくに あった じしゃくの いし。 ほんとうの きたを さす という。' }),
  I({ id: 'tm_steel', name: 'まきもの かなづちうち', pocket: 'tm', price: 0, tmMove: 'kanazuchi_uchi', desc: 'かなづちうちを おぼえさせる まきもの。 はがねの なかまが おぼえられる。 なんどでも つかえる。' }),
  // ---- 本編 第2幕 東（ネユキの もり・シラカバむら）
  I({ id: 'yuki_kinomi', name: 'ゆきのしたのきのみ', pocket: 'key', price: 0, desc: 'ふかい ゆきの したで あまく なった あかい きのみ。 シラカバの きこりが あつめている。' }),
  I({ id: 'tm_ice', name: 'まきもの れいきビーム', pocket: 'tm', price: 0, tmMove: 'reiki_beam', desc: 'れいきビームを おぼえさせる まきもの。 つめたい ひかりを うつ こおりの わざ。 なんどでも つかえる。' }),
  // ---- 本編（ミハテ）の 物語の だいじなもの（docs/v2/STORY.md §11.31）
  I({ id: 'sokuzucho', name: 'そくずちょう', pocket: 'key', price: 0, desc: 'あるいた ところが ちずに なる ふしぎな ちょうめん。めじるしを しらべると かきこまれる。' }),
  I({ id: 'wansho', name: 'みならいのわんしょう', pocket: 'key', price: 0, desc: 'そくずいんの みならいの しるし。これが あれば ミハテの どこでも はかる ことが できる。' }),
  I({ id: 'hakarizao', name: 'はかりざお', pocket: 'key', price: 0, desc: 'めもりの ついた ながい さお。みなとの じむしょへ とどける。' }),
  I({ id: 'in_letter', name: 'いんちょうのてがみ', pocket: 'key', price: 0, desc: 'クガいんちょうの てがみ。ワダチむらの くらやさんへ とどける。なかみは ないしょ。' }),
  I({ id: 'fune_ita', name: 'わたしぶねのいた', pocket: 'key', price: 0, desc: 'きりに のまれた わたしぶねの いた。 せんどうが あつめている。' }),
  I({ id: 'fune_kaji', name: 'ふるいかじ', pocket: 'key', price: 0, desc: 'わたしの ふるい くらに あった かじ。 むかしの わたしぶねの もの らしい。' }),
  I({ id: 'ichiba_tsutsumi', name: 'いちばのつつみ', pocket: 'key', price: 0, desc: 'ヨツツジの いちばの おばさんに たのまれた ひがわりの しな。 まちの ひとへ とどける。' }),
  I({ id: 'nao_ruler', name: 'かすれたものさし', pocket: 'key', price: 0, desc: 'めもりの かすれた ものさし。みならいの ナオの もの。' }),
  // ---- 本編 第2幕 南（ソコゾラ）
  I({ id: 'so_shirube', name: 'ソコゾラのしるべいし', pocket: 'key', price: 0, desc: 'ヨハクだんが ほしぞこの ほらから ぬいた しるべいし。 もとの だいに もどそう。' }),
  I({ id: 'hoshidane', name: 'ほしのたね', pocket: 'key', price: 0, desc: 'きりしょうの ねもとで みつかった ちいさな けっしょう。 なかで ほしが ゆれている。' }),
  I({ id: 'tm_psychic', name: 'まきもの ひらめきずつき', pocket: 'tm', price: 0, tmMove: 'hirameki_zutsuki', desc: 'ひらめきずつきを おぼえさせる まきもの。 ひらめきの ちからで ぶつかる わざ。 なんどでも つかえる。' }),
  // ---- 本編 第3幕 西（ミシラズの うみ・ミツケじま）
  I({ id: 'tm_fairy', name: 'まきもの ゆめいろのひかり', pocket: 'tm', price: 0, tmMove: 'yumeiro_hikari', desc: 'ゆめいろのひかりを おぼえさせる まきもの。 フェアリーの なかまが おぼえられる。 なんどでも つかえる。' }),
  // ---- 本編 第3幕 東（あまのふち・イタダキむら）
  I({ id: 'tm_fighting', name: 'まきもの いきつぎパンチ', pocket: 'tm', price: 0, tmMove: 'ikitsugi_punch', desc: 'いきつぎパンチを おぼえさせる まきもの。 かくとうの なかまが おぼえられる。 なんどでも つかえる。' }),
  // ---- 本編 第3幕の おわり（ツヅリの 寝返り・きりの ね。docs/v2/STORY.md §2.5・§5.5 C5〜C10）
  I({ id: 'ura_nisshi', name: 'うらにっしのうつし', pocket: 'key', price: 0, desc: 'ツヅリが うつした スミナワ ハジメの うら にっし。 「わたしは そらが ほしかった」と かいてある。' }),
  I({ id: 'kiribue_kakera', name: 'きりぶえのかけら', pocket: 'key', price: 0, desc: 'ツヅリが こわした きりぶえの かけら。 ふいても もう なにも ならない。' }),
  I({ id: 'tsuzuri_letter', name: 'ツヅリのてがみ', pocket: 'key', price: 0, desc: 'ツヅリが はじめて いえに かいた てがみ。 モトイの スミナワ ちずてんへ とどける。' }),
  I({ id: 'suminawa_fuda', name: 'スミナワのふだ', pocket: 'key', price: 0, desc: 'すみなわと おもりの もんが はいった ふだ。 スミナワけの ともだちの しるし。' }),
  // ---- 本編 クリア後（雲の通い路。docs/v2/STORY.md §5.7）
  I({ id: 'kuuro_pass', name: 'くうろのゆるしぶみ', pocket: 'key', price: 0, desc: 'そくずいんの いんちょうが かいた ゆるしの ふみ。 てんそくの とうの うえから くもの かよいじへ ふみだせる。' }),
  // ---- 本編 クリア後 B（霧守の 依頼。docs/v2/STORY.md §5.7）
  I({ id: 'kirimori_fumi', name: 'きりもりのふみ', pocket: 'key', price: 0, desc: 'きりもりに なった ウスズミが かいた ふみ。 ニイハリの イトへ とどける。' }),
  I({ id: 'kiri_lantern', name: 'きりのランタン', pocket: 'key', price: 0, desc: 'きりもりが よぎりで つかう ランタン。 ガラスに うすく すみの あとが ある。' }),
  // ---- 本編の 依頼の のこり（docs/v2/STORY.md §7。world/mihate/irai/）
  I({ id: 'nagame_sketch', name: 'ナガメのスケッチ', pocket: 'key', price: 0, desc: 'ナガメが かいた いきものの すみかの スケッチ。 ずかんの すみかの ちずが こまかく なる。' }),
  I({ id: 'tm_water', name: 'まきもの しおどきのなみ', pocket: 'tm', price: 0, tmMove: 'shiodoki_no_nami', desc: 'しおどきのなみを おぼえさせる まきもの。 みずの なかまが おぼえられる。 なんどでも つかえる。' }),
  I({ id: 'maigo_tegami', name: 'まいごのてがみ', pocket: 'key', price: 0, desc: 'あてなの きえた ふるい てがみ。 けしいんを たよりに だしぬしを たどる。' }),
  I({ id: 'soratsugi_medal', name: 'ふたつぞらのメダル', pocket: 'key', price: 0, desc: 'ツクモはかせが くれた きねんの メダル。 ふたつの そらを つなぐ みちが きざまれている。' }),
  I({ id: 'kei_bento', name: 'ケイのべんとう', pocket: 'key', price: 0, desc: 'ケイの おかあさんが つくった べんとう。 まだ あたたかい。' }),
  I({ id: 'kei_tegami', name: 'ケイのてがみ', pocket: 'key', price: 0, desc: 'ケイが おかあさんに かいた てがみ。 じが すこし ゆれている。' }),
  I({ id: 'suminawa_rashin', name: 'スミナワのらしん', pocket: 'held', price: 0, held: 'wide_lens', desc: 'スミナワけに つたわる ふるい らしん。 もたせると わざの めいちゅうが すこし あがる。' }),
  I({ id: 'nushi_tategami', name: 'ぬしのたてがみ', pocket: 'held', price: 0, held: 'type_boost', heldType: 'normal', desc: 'はらの ぬしの たてがみ。 もたせると ノーマルタイプの わざが すこし つよくなる。' }),
  I({ id: 'fune_nafuda', name: 'ふねのなふだ', pocket: 'key', price: 0, desc: 'かわぞこに しずんでいた わたしぶねの なふだ。 せんどうが さがしている。' }),
  I({ id: 'ikimono_chizu', name: 'いきものちず', pocket: 'key', price: 0, desc: 'ハコベが かいた いきものの ちず。 ちずで えらんだ ばしょに まだ つかまえて いない こが どれだけ いるか わかる。' }),
  I({ id: 'fuuji_utsushi', name: 'ふうじきろくのうつし', pocket: 'key', price: 0, desc: 'ふうじ しょこの きろくの うつし。 ヨツツジの ぶんしょと ノロシの ぜんせんじょへ とどける。' }),
  I({ id: 'kuga_sao', name: 'いんちょうのはかりざお', pocket: 'held', price: 0, held: 'scope_lens', desc: 'クガいんちょうが つかった はかりざお。 もたせると わざが きゅうしょに あたりやすく なる。' }),
  // ---- フロンティア育成（手間なく すぐに 仕上げられる 道具）
  I({ id: 'candy_10', name: 'ぎんのアメ', pocket: 'medicine', price: 5000, levelJump: 10, desc: 'たべさせると レベルが 10 あがる おおきな あめだま。' }),
  I({ id: 'candy_50', name: 'きんのアメ', pocket: 'medicine', price: 10000, levelJump: 50, desc: 'たべさせると レベルが いっきに 50 あがる きんいろの あめだま。' }),
  I({ id: 'iv_zero_atk', name: 'さびたこて', pocket: 'medicine', price: 3000, ivZero: 'atk', desc: 'こうげきの こたいちを 0 と 31 で きりかえる。 イカサマ たいさくに。' }),
  I({ id: 'iv_zero_spe', name: 'さびたおもり', pocket: 'medicine', price: 3000, ivZero: 'spe', desc: 'すばやさの こたいちを 0 と 31 で きりかえる。 さかさまのへや ように。' }),
  // ---- フロンティア戦術 まきもの
  I({ id: 'tm_sub', name: 'まきもの みがわり', pocket: 'tm', price: 3000, tmMove: 'migawari_ningyou', desc: 'みがわりを おぼえさせる まきもの。 だれでも おぼえられる。 なんどでも つかえる。' }),
  I({ id: 'tm_encore', name: 'まきもの アンコール', pocket: 'tm', price: 3000, tmMove: 'mouichido', desc: 'アンコールを おぼえさせる まきもの。 あいての わざを しばる。 なんどでも つかえる。' }),
  I({ id: 'tm_parting', name: 'まきもの すてゼリフ', pocket: 'tm', price: 3000, tmMove: 'sutezerifu', desc: 'すてゼリフを おぼえさせる まきもの。 こうげきと とくこうを さげて こうたい。' }),
  I({ id: 'tm_clearsmog', name: 'まきもの クリアスモッグ', pocket: 'tm', price: 3000, tmMove: 'kuroi_kiri_dama', desc: 'クリアスモッグを おぼえさせる まきもの。 つみわざ たいさくに。 なんどでも つかえる。' }),
  I({ id: 'tm_web', name: 'まきもの ねばねばネット', pocket: 'tm', price: 3000, tmMove: 'nebaneba_ami', desc: 'ねばねばネットを おぼえさせる まきもの。 あいての すばやさを さげる しかけ。' }),
  I({ id: 'tm_tailwind', name: 'まきもの そよかぜマーチ', pocket: 'tm', price: 3000, tmMove: 'soyokaze_march', desc: 'そよかぜマーチを おぼえさせる まきもの。 みかたの すばやさが 2ばいに なる。' }),
  I({ id: 'tm_trickroom', name: 'まきもの さかさまのへや', pocket: 'tm', price: 3000, tmMove: 'sakasama_heya', desc: 'さかさまのへやを おぼえさせる まきもの。 おそい じゅんに うごける。' }),
  I({ id: 'tm_defog', name: 'まきもの そらそうじ', pocket: 'tm', price: 3000, tmMove: 'sora_souji', desc: 'そらそうじを おぼえさせる まきもの。 しかけと かべと きりを はらう。' }),
  I({ id: 'tm_wisp', name: 'まきもの ゆらめくひだま', pocket: 'tm', price: 3000, tmMove: 'yurameku_hidama', desc: 'ゆらめくひだまを おぼえさせる まきもの。 あいてを やけどに する。' }),
  I({ id: 'tm_twave', name: 'まきもの しびれなみ', pocket: 'tm', price: 3000, tmMove: 'shibire_nami', desc: 'しびれなみを おぼえさせる まきもの。 あいてを まひに する。' }),
  // ---- ダブル戦術 まきもの
  I({ id: 'tm_allyswitch', name: 'まきもの ばしょがえ', pocket: 'tm', price: 3000, tmMove: 'bashogae', desc: 'ばしょがえを おぼえさせる まきもの。 ダブルで みかたと たちいちを いれかえる。' }),
  I({ id: 'tm_fastguard', name: 'まきもの はやわざガード', pocket: 'tm', price: 3000, tmMove: 'hayawaza_guard', desc: 'はやわざガードを おぼえさせる まきもの。 みかたへの せんせいわざを ふせぐ。' }),
  I({ id: 'tm_coaching', name: 'まきもの かけごえコーチ', pocket: 'tm', price: 3000, tmMove: 'kakegoe_coach', desc: 'かけごえコーチを おぼえさせる まきもの。 みかたの こうげきと ぼうぎょを あげる。' }),
  I({ id: 'tm_lifedew', name: 'まきもの いのちのしずく', pocket: 'tm', price: 3000, tmMove: 'inochi_shizuku', desc: 'いのちのしずくを おぼえさせる まきもの。 じぶんと みかたの HPを かいふく。' }),
  I({ id: 'tm_pollenpuff', name: 'まきもの おすそわけだま', pocket: 'tm', price: 3000, tmMove: 'osusowake_dama', desc: 'おすそわけだまを おぼえさせる まきもの。 あいてに こうげき、みかたは かいふく。' }),
  I({ id: 'tm_afteryou', name: 'まきもの さきゆずり', pocket: 'tm', price: 3000, tmMove: 'sakiyuzuri', desc: 'さきゆずりを おぼえさせる まきもの。 みかたを すぐ うごかせる。' }),
  I({ id: 'tm_psychup', name: 'まきもの てをとりあう', pocket: 'tm', price: 3000, tmMove: 'te_wo_toriau', desc: 'てをとりあうを おぼえさせる まきもの。 みかたの のうりょくアップを きょうゆう。' }),
  I({ id: 'tm_focusfire', name: 'まきもの れんけいアタック', pocket: 'tm', price: 3000, tmMove: 'renkei_attack', desc: 'れんけいアタックを おぼえさせる まきもの。 みかたと しゅうちゅうこうげきで 1.3ばい。' }),
];

/** タイプ強化の持ち物（そのタイプの技が 1.2 倍） */
const TYPE_CHARMS: ItemData[] = TYPES.map((t) => ({
  id: `charm_${t}`, name: `${TYPE_NAMES[t]}のおまもり`, pocket: 'held', price: 0, held: 'type_boost', heldType: t,
  desc: `もたせると ${TYPE_NAMES[t]}タイプの わざが すこし つよくなる。`,
}));

/** わざのまきもの（技データの tm 番号から作る。使っても なくならない） */
const SCROLLS: ItemData[] = MOVE_LIST.filter((m) => m.tm).sort((a, b) => (a.tm ?? 0) - (b.tm ?? 0)).map((m) => ({
  id: `tm${String(m.tm).padStart(2, '0')}`,
  name: `まきもの${String(m.tm).padStart(2, '0')} ${m.name}`,
  pocket: 'tm',
  price: m.power >= 90 ? 5000 : m.power >= 70 ? 3000 : 2000,
  tmMove: m.id,
  desc: `${m.name}を おぼえさせる まきもの。 なんどでも つかえる。`,
}));

export const ITEM_LIST: ItemData[] = [...BASE, ...TYPE_CHARMS, ...SCROLLS, ...EXTRA_HELD].map(withShopPrice);
export const ITEMS: Record<string, ItemData> = Object.fromEntries(ITEM_LIST.map((i) => [i.id, i]));

/** あとから道具を足す（イベント用の特別な道具など） */
export function registerItems(list: ItemData[]): void {
  for (const it of list) {
    if (ITEMS[it.id]) continue;
    ITEM_LIST.push(it);
    ITEMS[it.id] = it;
  }
}
