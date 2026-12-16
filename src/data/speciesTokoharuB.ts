/**
 * 第 3 地方（トコハル）新種族 Wave B（全国図鑑 #283〜#332・50 種）。
 * - 単タイプ最終進化 後半 7 系統（虫・岩・霊・竜・悪・鋼・妖 = 14 種）。
 * - 希少・未実装複合タイプ 18 系統（草氷・無毒・虫氷・竜霊・炎飛・炎超・炎悪・炎竜・草岩・草超・草闘・虫地・虫毒・悪地・悪毒・闘毒・霊毒・悪氷 = 36 種）。
 * - 中速帯（S65〜105）・低 HP 個性派（H45〜65）・真の両刀を豊富に配置。
 */
import type { SpeciesData } from './schema';

export const TOKOHARU_SPECIES_B: SpeciesData[] = [
  // ───────── 単タイプ最終進化 後半 7 系統（7 × 2 = 14 種）─────────
  {
    id: 'usumushi', num: 283, name: 'ウスムシ', types: ['bug'], base: [34, 42, 36, 40, 44, 64],
    abilities: ['clean_exit', 'molt_escape'], hidden: 'compound_eyes', catchRate: 220, expYield: 56, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'usuhane', level: 22 }], style: 'mixed', coverage: ['flying', 'grass'], habitat: ['forest'], rarity: 'common',
    dex: { category: 'うすばねモンスター', height: 0.3, weight: 1.4, text: 'すきとおる はねを ふるわせて もりかげを とぶ。 あぶないと からを ぬいで にげだす。' },
    art: 'A tiny translucent lacewing nymph with pale mint-green glass-like wings, delicate antennae, and wide curious golden eyes.',
  },
  {
    id: 'usuhane', num: 284, name: 'ウスハネ', types: ['bug'], base: [52, 76, 62, 76, 85, 94],
    abilities: ['clean_exit', 'molt_escape'], hidden: 'compound_eyes', catchRate: 90, expYield: 168, growth: 'medium_fast', evYield: { spd: 1, spe: 1 },
    prevo: 'usumushi', style: 'mixed', coverage: ['flying', 'grass'], habitat: ['forest'], rarity: 'uncommon',
    eggMoves: ['nukegara_gaeri', 'kamikuiba', 'hirahira_gaeri', 'nebaneba_ami', 'sora_souji'],
    dex: { category: 'すきばねモンスター', height: 0.9, weight: 8.6, text: 'うすい はねは ひかりを とおし すがたを けす。 ぬけがらを おいて きれいに ひきさがる。' },
    art: 'A graceful slender lacewing moth with four gossamer celadon-and-silver stained-glass wings, slim dark limbs, and serene amber eyes; refined anime style.',
  },
  {
    id: 'kosekiko', num: 285, name: 'コセキコ', types: ['rock'], base: [50, 62, 86, 36, 48, 38],
    abilities: ['stone_memory', 'solid_rock'], hidden: 'sturdy', catchRate: 180, expYield: 66, growth: 'medium_slow', evYield: { def: 1 },
    evo: [{ to: 'monorisu', level: 30 }], style: 'defensive', coverage: ['ground', 'fighting'], habitat: ['mountain', 'cave'], rarity: 'common',
    dex: { category: 'いしぶみモンスター', height: 0.5, weight: 32.0, text: 'むかしの もようが きざまれた ちいさな いし。 かぜに ふかれても じっと うごかない。' },
    art: 'A small hexagonal standing-stone creature with carved pale rune grooves, warm slate-gray rock body, and two glowing turquoise eyes.',
  },
  {
    id: 'monorisu', num: 286, name: 'モノリス', types: ['rock'], base: [74, 102, 130, 56, 80, 68],
    abilities: ['stone_memory', 'solid_rock'], hidden: 'sturdy', catchRate: 60, expYield: 196, growth: 'medium_slow', evYield: { def: 2 },
    prevo: 'kosekiko', style: 'defensive', coverage: ['ground', 'fighting'], habitat: ['mountain', 'cave'], rarity: 'uncommon',
    eggMoves: ['ishibotoke_noroi', 'okure_uchi', 'ukiishi_wana', 'dosshiri_press', 'tsurutsuru_migaki'],
    dex: { category: 'きょせきモンスター', height: 1.9, weight: 280.0, text: 'ふるい きおくを やどした おおいわの まもりがみ。 いわわざを うつたび からだが かたく なる。' },
    art: 'A towering obsidian-and-basalt monolith guardian with floating carved stone shoulder slabs, glowing teal geometric markings, and grounded stalwart stance.',
  },
  {
    id: 'kageboshi', num: 287, name: 'カゲボシ', types: ['ghost'], base: [34, 44, 42, 68, 58, 66],
    abilities: ['echo_guard', 'prankster'], hidden: 'levitate', catchRate: 170, expYield: 62, growth: 'medium_fast', evYield: { spa: 1 },
    evo: [{ to: 'kagefumi', level: 28 }], style: 'special', coverage: ['dark', 'psychic'], habitat: ['cave', 'forest'], rarity: 'uncommon',
    dex: { category: 'かげぼうしモンスター', height: 0.5, weight: 1.2, text: 'ゆうぐれどきに ひとの かげへ まぎれこむ。 ふまれると くすくす わらって にげる。' },
    art: 'A playful floating shadow-silhouette sprite shaped like a small paper lantern-cloak, deep indigo smoke edges and bright violet crescent eyes.',
  },
  {
    id: 'kagefumi', num: 288, name: 'カゲフミ', types: ['ghost'], base: [48, 72, 68, 108, 94, 92],
    abilities: ['echo_guard', 'prankster'], hidden: 'levitate', catchRate: 65, expYield: 184, growth: 'medium_fast', evYield: { spa: 2 },
    prevo: 'kageboshi', style: 'special', coverage: ['dark', 'psychic'], habitat: ['cave', 'forest'], rarity: 'rare',
    eggMoves: ['kagenui_no_ya', 'hikikomi_wave', 'yurameku_hidama', 'sutezerifu', 'madowashi_akari'],
    dex: { category: 'かげふみモンスター', height: 1.3, weight: 6.5, text: 'あいての かげを ぬいつけて うごきを とめる。 じぶんの わざの ひびきを まもりに かえる。' },
    art: 'A lithe twilight phantom wearing a tattered midnight-indigo hakama of living shadow, holding ghostly violet sewing needles, sleek anime-cool.',
  },
  {
    id: 'wakaryuko', num: 289, name: 'ワカリュウ', types: ['dragon'], base: [50, 66, 52, 66, 54, 62],
    abilities: ['dual_craft', 'first_guard'], hidden: 'multiscale', catchRate: 90, expYield: 72, growth: 'slow', evYield: { atk: 1 },
    evo: [{ to: 'tokowaka', level: 36 }], style: 'mixed', coverage: ['fire', 'electric'], habitat: ['mountain', 'river'], rarity: 'uncommon',
    dex: { category: 'わかりゅうモンスター', height: 0.7, weight: 18.0, text: 'みどりの うろこが きらめく わかい りゅう。 つめと いぶきを まいにち かわるがわる きたえる。' },
    art: 'A lively young eastern dragon hatchling with celadon scales, white cloud-tuft mane, stubby antlers, and bright spirited gold eyes.',
  },
  {
    id: 'tokowaka', num: 290, name: 'トコワカ', types: ['dragon'], base: [78, 102, 82, 102, 82, 88],
    abilities: ['dual_craft', 'first_guard'], hidden: 'multiscale', catchRate: 45, expYield: 224, growth: 'slow', evYield: { atk: 1, spa: 1 },
    prevo: 'wakaryuko', style: 'mixed', coverage: ['fire', 'electric'], habitat: ['mountain', 'river'], rarity: 'rare',
    eggMoves: ['nitou_no_mai', 'uraomote_giri', 'ten_ni_noboru_mai', 'ryuu_todoroki', 'hitoyasumi'],
    dex: { category: 'とこわかりゅうモンスター', height: 2.1, weight: 112.0, text: 'いつも わかわかしい ちからを たもつ せいりゅう。 ぶつりと とくしゅを うつくしく つなぎあわせる。' },
    art: 'A noble evergreen-and-ivory serpentine dragon floating gracefully with twin golden whiskers, jade crest fins, and luminous mist ribbons.',
  },
  {
    id: 'kurokoma', num: 291, name: 'クロコマ', types: ['dark'], base: [48, 68, 46, 50, 48, 70],
    abilities: ['late_bloom', 'moxie'], hidden: 'bold_stance', catchRate: 150, expYield: 64, growth: 'medium_slow', evYield: { spe: 1 },
    evo: [{ to: 'yorukiba', level: 30 }], style: 'physical', coverage: ['fighting', 'steel'], habitat: ['field', 'mountain'], rarity: 'uncommon',
    dex: { category: 'よるいぬモンスター', height: 0.6, weight: 14.0, text: 'くらやみに まぎれて かけまわる くろい こいぬ。 おいつめられる ほど めが するどく ひかる。' },
    art: 'A nimble obsidian-furred wild hound pup with crimson ear tips, silver crescent mark on its forehead, and alert fierce posture.',
  },
  {
    id: 'yorukiba', num: 292, name: 'ヨルキバ', types: ['dark'], base: [72, 108, 72, 78, 76, 98],
    abilities: ['late_bloom', 'moxie'], hidden: 'bold_stance', catchRate: 55, expYield: 192, growth: 'medium_slow', evYield: { atk: 2 },
    prevo: 'kurokoma', style: 'physical', coverage: ['fighting', 'steel'], habitat: ['field', 'mountain'], rarity: 'rare',
    eggMoves: ['okure_uchi', 'mikiri_step', 'mochimono_otoshi', 'sutezerifu', 'garigari_kajiri'],
    dex: { category: 'やみのきばモンスター', height: 1.4, weight: 48.0, text: 'しんやに かける くろき おおかみ。 たたかいが ながびく ほど きばの きれあじが ましていく。' },
    art: 'A sleek midnight-black wolf with silver mane spikes, glowing ruby eyes, and metallic dark-crimson claws; dramatic anime-cool hero.',
  },
  {
    id: 'suzukane', num: 293, name: 'スズカネ', types: ['steel'], base: [40, 52, 88, 46, 66, 42],
    abilities: ['iron_core', 'rust_coat'], hidden: 'clear_body', catchRate: 150, expYield: 68, growth: 'medium_slow', evYield: { def: 1 },
    evo: [{ to: 'magatetsu', level: 32 }], style: 'defensive', coverage: ['rock', 'electric'], habitat: ['cave', 'mountain'], rarity: 'uncommon',
    dex: { category: 'すずがねモンスター', height: 0.4, weight: 28.0, text: 'すみきった ねいろを かなでる ちいさな すず。 かたい こうてつの しんを もっている。' },
    art: 'A hovering polished bronze-and-steel shrine bell creature with floating ring ornaments and tiny gleaming cyan slit eyes.',
  },
  {
    id: 'magatetsu', num: 294, name: 'マガテツ', types: ['steel'], base: [56, 86, 116, 84, 100, 68],
    abilities: ['iron_core', 'rust_coat'], hidden: 'clear_body', catchRate: 50, expYield: 205, growth: 'medium_slow', evYield: { def: 2, spd: 1 },
    prevo: 'suzukane', style: 'defensive', coverage: ['rock', 'electric'], habitat: ['cave', 'mountain'], rarity: 'rare',
    eggMoves: ['tetsudaku_yari', 'suigin_shower', 'dosshiri_press', 'ukiishi_wana', 'satetsu_no_yoroi'],
    dex: { category: 'まがてつモンスター', height: 1.5, weight: 215.0, text: 'まがった はがねの わを まとった しずかな まもり。 はがねの じくは ほのおにも くずれない。' },
    art: 'An imposing levitating steel-ring automaton with a forged iron bell-core torso, interlocking silver crescent shields, and calm electric-blue optical glow.',
  },
  {
    id: 'hoshinoko', num: 295, name: 'ホシノコ', types: ['fairy'], base: [44, 38, 46, 70, 68, 62],
    abilities: ['star_charge', 'magic_guard'], hidden: 'echo_guard', catchRate: 160, expYield: 64, growth: 'fast', evYield: { spa: 1 },
    evo: [{ to: 'hoshibito', level: 28 }], style: 'special', coverage: ['psychic', 'fire'], habitat: ['sky', 'mountain'], rarity: 'uncommon',
    dex: { category: 'ほしつぶモンスター', height: 0.3, weight: 1.8, text: 'よぞらから こぼれた ほしのかけらの ようせい。 ひかりを ためこんで つよく かがやく。' },
    art: 'A tiny floating pastel-gold star sprite wrapped in a translucent lavender ribbon scarf with sparkling sapphire eyes; adorable dreamy design.',
  },
  {
    id: 'hoshibito', num: 296, name: 'ホシビト', types: ['fairy'], base: [62, 54, 72, 114, 108, 90],
    abilities: ['star_charge', 'magic_guard'], hidden: 'echo_guard', catchRate: 55, expYield: 194, growth: 'fast', evYield: { spa: 2 },
    prevo: 'hoshinoko', style: 'special', coverage: ['psychic', 'fire'], habitat: ['sky', 'mountain'], rarity: 'rare',
    eggMoves: ['hoshi_no_kakera', 'kazamuki_gaeshi', 'tsukiyo_iyashi', 'asamoya_niwa', 'hisohiso_sakusen'],
    dex: { category: 'ほしびとモンスター', height: 1.2, weight: 18.0, text: 'ほしの みちびきを うけて まう せいれい。 たたかいの まえに ほしのかけらを まとって はなつ。' },
    art: 'An ethereal celestial fairy figure draped in a starry indigo-and-pearl cloak with floating golden starlight rings and serene luminous expression.',
  },

  // ───────── 未実装・希少複合 18 系統（18 × 2 = 36 種）─────────
  // 1. grass/ice
  {
    id: 'tsuyubana', num: 297, name: 'ツユバナ', types: ['grass', 'ice'], base: [48, 56, 52, 64, 58, 54],
    abilities: ['snow_warning', 'second_bloom'], hidden: 'deep_root', catchRate: 170, expYield: 64, growth: 'medium_slow', evYield: { spa: 1 },
    evo: [{ to: 'muhyouka', level: 30 }], style: 'mixed', coverage: ['water', 'ground'], habitat: ['snow', 'forest'], rarity: 'uncommon',
    dex: { category: 'しもばなモンスター', height: 0.4, weight: 4.5, text: 'あさしもを まとって さく ふゆの つぼみ。 つめたい つゆが こおると きれいに きらめく。' },
    art: 'A delicate frost-bud botanical creature with icy-cyan crystal petals cradling a small green sprout body and bright rosy eyes.',
  },
  {
    id: 'muhyouka', num: 298, name: 'ムヒョウカ', types: ['grass', 'ice'], base: [68, 94, 76, 102, 86, 82],
    abilities: ['snow_warning', 'second_bloom'], hidden: 'deep_root', catchRate: 60, expYield: 190, growth: 'medium_slow', evYield: { spa: 2 },
    prevo: 'tsuyubana', style: 'mixed', coverage: ['water', 'ground'], habitat: ['snow', 'forest'], rarity: 'rare',
    eggMoves: ['koori_tsubute', 'nitou_no_mai', 'suitori_tane', 'hinata_gochisou', 'wakaba_niwa'],
    dex: { category: 'むひょうモンスター', height: 1.5, weight: 52.0, text: 'こおりの はなびらを ひろげた ふゆの じゅもく。 こごえる かぜを うけるほど ねづよく さく。' },
    art: 'A tall frosted-blossom dryad with crystalline hoarfrost branches, evergreen skirt layered in snow-lace, and pale ice-blue crystal flowers.',
  },
  // 2. normal/poison
  {
    id: 'sumibuta', num: 299, name: 'スミブタ', types: ['normal', 'poison'], base: [48, 58, 46, 56, 48, 60],
    abilities: ['clean_exit', 'mire_step'], hidden: 'poison_point', catchRate: 190, expYield: 60, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'dokusumi', level: 26 }], style: 'mixed', coverage: ['dark', 'ground'], habitat: ['forest', 'field'], rarity: 'common',
    dex: { category: 'すみぶたモンスター', height: 0.5, weight: 12.0, text: 'くろい すみの ような しぶきを はなから ふきだす。 にげあしが はやく わるさが すき。' },
    art: 'A cheeky round charcoal-and-cream badger-piglet with purple ink-splatter markings on its snout and paws, sly expressive grin.',
  },
  {
    id: 'dokusumi', num: 300, name: 'ドクスミ', types: ['normal', 'poison'], base: [64, 92, 74, 92, 76, 86],
    abilities: ['clean_exit', 'mire_step'], hidden: 'poison_point', catchRate: 75, expYield: 178, growth: 'medium_fast', evYield: { atk: 1, spa: 1 },
    prevo: 'sumibuta', style: 'mixed', coverage: ['dark', 'ground'], habitat: ['forest', 'field'], rarity: 'uncommon',
    eggMoves: ['nukarumi_maki', 'uraomote_giri', 'doku_togemaki', 'sutezerifu', 'mochimono_otoshi'],
    dex: { category: 'どくすみモンスター', height: 1.2, weight: 46.0, text: 'どくを まぜた くろい すみで あしばを よごす。 ぬかるみの なかを かろやかに かけぬける。' },
    art: 'A swaggering ink-stained badger-boar trickster with a thick brush-like tail dripping violet-black venom ink, cream-and-slate coat, crisp anime style.',
  },
  // 3. bug/ice
  {
    id: 'yukimayu', num: 301, name: 'ユキマユ', types: ['bug', 'ice'], base: [40, 38, 54, 62, 58, 58],
    abilities: ['thin_skin', 'tinted_lens'], hidden: 'shield_dust', catchRate: 190, expYield: 60, growth: 'medium_fast', evYield: { spa: 1 },
    evo: [{ to: 'shimoga', level: 26 }], style: 'special', coverage: ['flying', 'water'], habitat: ['snow'], rarity: 'common',
    dex: { category: 'ゆきまゆモンスター', height: 0.4, weight: 3.6, text: 'こなゆきで つくった まゆに こもって そだつ。 うすい こおりの いとが きらきら ひかる。' },
    art: 'A plump snow-silk cocoon insect dusted in sparkling frost crystals, tiny pale-blue antennae and warm peeking eyes.',
  },
  {
    id: 'shimoga', num: 302, name: 'シモガ', types: ['bug', 'ice'], base: [56, 58, 64, 110, 94, 96],
    abilities: ['thin_skin', 'tinted_lens'], hidden: 'shield_dust', catchRate: 70, expYield: 180, growth: 'medium_fast', evYield: { spa: 2 },
    prevo: 'yukimayu', style: 'special', coverage: ['flying', 'water'], habitat: ['snow'], rarity: 'uncommon',
    eggMoves: ['koori_tsubute', 'koori_dokubari', 'habataki_mai', 'hirahira_gaeri', 'yuki_akari'],
    dex: { category: 'しもがモンスター', height: 1.1, weight: 22.0, text: 'しもの りんぷんを まきちらして ゆきやまを まう。 うすい からは やわらかいが わざが するどい。' },
    art: 'A dazzling frost-moth with snowflake-patterned glacial-blue and pearl wings, furry snow-white thorax, and icy crystal feelers.',
  },
  // 4. dragon/ghost
  {
    id: 'hitodatsu', num: 303, name: 'ヒトダツ', types: ['dragon', 'ghost'], base: [44, 66, 48, 66, 50, 68],
    abilities: ['dual_craft', 'levitate'], hidden: 'echo_guard', catchRate: 90, expYield: 68, growth: 'slow', evYield: { spe: 1 },
    evo: [{ to: 'kageryuu', level: 34 }], style: 'mixed', coverage: ['fire', 'dark'], habitat: ['cave', 'sky'], rarity: 'uncommon',
    dex: { category: 'おにびりゅうモンスター', height: 0.6, weight: 6.2, text: 'あおい ひとだまを まとって ただよう ちいさな りゅう。 かぜの ように すりぬけて とぶ。' },
    art: 'A wispy spectral baby wyrm made of pale teal-and-violet spirit flame with small translucent horns and trailing ghostly ribbon tail.',
  },
  {
    id: 'kageryuu', num: 304, name: 'カゲリュウ', types: ['dragon', 'ghost'], base: [62, 104, 72, 104, 80, 94],
    abilities: ['dual_craft', 'levitate'], hidden: 'echo_guard', catchRate: 45, expYield: 214, growth: 'slow', evYield: { atk: 1, spa: 1 },
    prevo: 'hitodatsu', style: 'mixed', coverage: ['fire', 'dark'], habitat: ['cave', 'sky'], rarity: 'rare',
    eggMoves: ['kagenui_no_ya', 'uraomote_giri', 'nitou_no_mai', 'yurameku_hidama', 'ryuu_todoroki'],
    dex: { category: 'かげりゅうモンスター', height: 2.0, weight: 34.0, text: 'かげの つばさで くらやみを すべる れいりゅう。 ぶつりと とくしゅの れんげきで ほころびを つく。' },
    art: 'A hauntingly sleek phantom dragon with tattered indigo spectral wings, glowing pale-jade spirit ribs, and twin drifting willow-fire orbs.',
  },
  // 5. fire/flying
  {
    id: 'hinokoji', num: 305, name: 'ヒノコジ', types: ['fire', 'flying'], base: [46, 62, 44, 58, 46, 70],
    abilities: ['wind_keeper', 'flame_body'], hidden: 'bold_stance', catchRate: 170, expYield: 62, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'akagera', level: 28 }], style: 'mixed', coverage: ['fighting', 'electric'], habitat: ['mountain', 'sky'], rarity: 'common',
    dex: { category: 'あかげらモンスター', height: 0.4, weight: 3.4, text: 'あかい はねで みきを つついて ひばなを だす。 じょうしょうきりゅうに のるのが とくい。' },
    art: 'A sprightly crimson-crested ember woodpecker chick with warm charcoal-and-orange plumage and fiery sparks flicking off its tail.',
  },
  {
    id: 'akagera', num: 306, name: 'アカゲラ', types: ['fire', 'flying'], base: [74, 102, 70, 92, 72, 98],
    abilities: ['wind_keeper', 'flame_body'], hidden: 'bold_stance', catchRate: 60, expYield: 188, growth: 'medium_fast', evYield: { atk: 1, spe: 1 },
    prevo: 'hinokoji', style: 'mixed', coverage: ['fighting', 'electric'], habitat: ['mountain', 'sky'], rarity: 'uncommon',
    eggMoves: ['hinoko_bashiri', 'kazamuki_gaeshi', 'hane_tatamu', 'soyokaze_march', 'hirahira_gaeri'],
    dex: { category: 'ほのおどりモンスター', height: 1.3, weight: 29.0, text: 'あつい かぜを まとい そらを きりさく あかい とり。 おいかぜを ながく たもって みかたを はこぶ。' },
    art: 'A striking scarlet-and-obsidian flame woodpecker raptor with blazing golden wingtips, sharp metallic beak, and dynamic wind-swept crest.',
  },
  // 6. fire/psychic
  {
    id: 'tomoshibi', num: 307, name: 'トモシビ', types: ['fire', 'psychic'], base: [42, 38, 46, 74, 62, 62],
    abilities: ['star_charge', 'magic_guard'], hidden: 'flash_fire', catchRate: 160, expYield: 64, growth: 'medium_slow', evYield: { spa: 1 },
    evo: [{ to: 'hiyomi', level: 30 }], style: 'special', coverage: ['fairy', 'ghost'], habitat: ['cave', 'mountain'], rarity: 'uncommon',
    dex: { category: 'ともしびモンスター', height: 0.4, weight: 4.0, text: 'ほのおの ゆらぎを みて あすの てんきを あてる。 ふしぎな ひかりが おでこで もえている。' },
    art: 'A small mystical floating brass-lantern sprite with a lavender-pink psychic flame crown and serene curved eyes.',
  },
  {
    id: 'hiyomi', num: 308, name: 'ヒヨミ', types: ['fire', 'psychic'], base: [60, 56, 70, 118, 102, 88],
    abilities: ['star_charge', 'magic_guard'], hidden: 'flash_fire', catchRate: 55, expYield: 196, growth: 'medium_slow', evYield: { spa: 2 },
    prevo: 'tomoshibi', style: 'special', coverage: ['fairy', 'ghost'], habitat: ['cave', 'mountain'], rarity: 'rare',
    eggMoves: ['hoshi_no_kakera', 'hinoko_bashiri', 'yurameku_hidama', 'sakasama_heya', 'fukai_kokyuu'],
    dex: { category: 'ひよみモンスター', height: 1.4, weight: 32.0, text: 'ほのおの いろから みらいを よみとく ぎょうじゃ。 たまった ひかりを いっきに はなつ。' },
    art: 'A graceful floating shrine-oracle creature robed in vermilion and amethyst flames, orbiting golden flame-beads around its shoulders.',
  },
  // 7. fire/dark
  {
    id: 'kemuriko', num: 309, name: 'ケムリコ', types: ['fire', 'dark'], base: [48, 64, 48, 64, 48, 64],
    abilities: ['dual_craft', 'intimidate'], hidden: 'late_bloom', catchRate: 150, expYield: 64, growth: 'medium_slow', evYield: { atk: 1 },
    evo: [{ to: 'yamibi', level: 30 }], style: 'mixed', coverage: ['fighting', 'ground'], habitat: ['volcano', 'cave'], rarity: 'uncommon',
    dex: { category: 'くろけむりモンスター', height: 0.5, weight: 11.0, text: 'くろい けむりを まとって いたずらを しかける。 はなから ぱちっと ひのこを とばす。' },
    art: 'A mischievous soot-black fox-imp cub with glowing ember paws, swirling charcoal smoke ruff, and bright orange-gold eyes.',
  },
  {
    id: 'yamibi', num: 310, name: 'ヤミビ', types: ['fire', 'dark'], base: [74, 102, 74, 102, 74, 90],
    abilities: ['dual_craft', 'intimidate'], hidden: 'late_bloom', catchRate: 55, expYield: 196, growth: 'medium_slow', evYield: { atk: 1, spa: 1 },
    prevo: 'kemuriko', style: 'mixed', coverage: ['fighting', 'ground'], habitat: ['volcano', 'cave'], rarity: 'rare',
    eggMoves: ['uraomote_giri', 'okure_uchi', 'hinoko_bashiri', 'mochimono_otoshi', 'sutezerifu'],
    dex: { category: 'やみびモンスター', height: 1.5, weight: 54.0, text: 'くろい ほのおを みにつけた よるの ようじゅう。 ながびく たたかいで しんかを はっきする。' },
    art: 'A sleek dark-flame jackal warrior wrapped in billowing obsidian smoke and crimson fire ribbons, sharp amber gaze, anime-cool.',
  },
  // 8. fire/dragon
  {
    id: 'kagutoko', num: 311, name: 'カグトコ', types: ['fire', 'dragon'], base: [52, 66, 56, 68, 54, 54],
    abilities: ['bold_stance', 'flame_body'], hidden: 'first_guard', catchRate: 90, expYield: 70, growth: 'slow', evYield: { spa: 1 },
    evo: [{ to: 'enryuu', level: 36 }], style: 'mixed', coverage: ['ground', 'rock'], habitat: ['volcano', 'mountain'], rarity: 'uncommon',
    dex: { category: 'ひとかげりゅうモンスター', height: 0.6, weight: 20.0, text: 'あつい いわの うえで ひなたぼっこする ほのおの こりゅう。 かまえた ときの いりょくが つよい。' },
    art: 'A sturdy vermilion-scaled baby fire-drake with volcanic obsidian dorsal plates, glowing ember belly, and proud determined posture.',
  },
  {
    id: 'enryuu', num: 312, name: 'エンリュウ', types: ['fire', 'dragon'], base: [82, 104, 86, 108, 78, 84],
    abilities: ['bold_stance', 'flame_body'], hidden: 'first_guard', catchRate: 45, expYield: 222, growth: 'slow', evYield: { spa: 2 },
    prevo: 'kagutoko', style: 'mixed', coverage: ['ground', 'rock'], habitat: ['volcano', 'mountain'], rarity: 'rare',
    eggMoves: ['hinoko_bashiri', 'nitou_no_mai', 'ryuu_todoroki', 'ten_ni_noboru_mai', 'yuge_bakuhatsu'],
    dex: { category: 'えんりゅうモンスター', height: 2.0, weight: 145.0, text: 'マグマの ように あつい ほのおを はく ひりゅう。 しょうめんから いどむ ほど ほのおが 燃えあがる。' },
    art: 'A majestic crimson-and-basalt fire dragon with molten gold scale seams, blazing horn crest, and powerful quadrupedal guardian pose.',
  },
  // 9. grass/rock
  {
    id: 'kokegoro', num: 313, name: 'コケゴロ', types: ['grass', 'rock'], base: [58, 60, 76, 48, 62, 34],
    abilities: ['deep_root', 'stone_memory'], hidden: 'sturdy', catchRate: 180, expYield: 64, growth: 'medium_slow', evYield: { def: 1 },
    evo: [{ to: 'iwamori', level: 30 }], style: 'defensive', coverage: ['ground', 'water'], habitat: ['forest', 'mountain'], rarity: 'common',
    dex: { category: 'こけいわモンスター', height: 0.5, weight: 26.0, text: 'やわらかい こけに おおわれた まるい いわ。 もりのおくで じっと あめを まっている。' },
    art: 'A round moss-blanketed boulder tortoise cub with tiny fern sprouts on its stone shell and gentle amber eyes.',
  },
  {
    id: 'iwamori', num: 314, name: 'イワモリ', types: ['grass', 'rock'], base: [84, 98, 118, 74, 92, 66],
    abilities: ['deep_root', 'stone_memory'], hidden: 'sturdy', catchRate: 60, expYield: 196, growth: 'medium_slow', evYield: { def: 2 },
    prevo: 'kokegoro', style: 'defensive', coverage: ['ground', 'water'], habitat: ['forest', 'mountain'], rarity: 'uncommon',
    eggMoves: ['niwa_kuzushi', 'nukarumi_maki', 'suitori_tane', 'ukiishi_wana', 'hinata_gochisou'],
    dex: { category: 'いわもりモンスター', height: 1.8, weight: 240.0, text: 'こけむす きょせきの からだに もりごと やどす。 ねを はった ばしょからは だれも おせない。' },
    art: 'A monumental mossy crag-golem bearing miniature cedar saplings and hanging ivy across its weathered stone shoulders; serene ancient forest protector.',
  },
  // 10. grass/psychic
  {
    id: 'kochouha', num: 315, name: 'コチョウハ', types: ['grass', 'psychic'], base: [44, 42, 46, 72, 66, 62],
    abilities: ['terrain_breaker', 'second_bloom'], hidden: 'natural_cure', catchRate: 170, expYield: 64, growth: 'medium_fast', evYield: { spa: 1 },
    evo: [{ to: 'hanayomi', level: 28 }], style: 'special', coverage: ['fairy', 'bug'], habitat: ['forest', 'field'], rarity: 'uncommon',
    dex: { category: 'はなちょうモンスター', height: 0.4, weight: 3.0, text: 'ちょうちょの ような はなびらを ひらいて ひかりを よむ。 ふしぎな かおりで こころを しずめる。' },
    art: 'A dainty orchid-petal spirit with butterfly-shaped pink and mint leaves hovering around its head and bright violet eyes.',
  },
  {
    id: 'hanayomi', num: 316, name: 'ハナヨミ', types: ['grass', 'psychic'], base: [65, 58, 74, 116, 102, 85],
    abilities: ['terrain_breaker', 'second_bloom'], hidden: 'natural_cure', catchRate: 60, expYield: 190, growth: 'medium_fast', evYield: { spa: 2 },
    prevo: 'kochouha', style: 'special', coverage: ['fairy', 'bug'], habitat: ['forest', 'field'], rarity: 'rare',
    eggMoves: ['niwa_kuzushi', 'hoshi_no_kakera', 'suitori_tane', 'yumeutsutsu_niwa', 'hinata_gochisou'],
    dex: { category: 'はなよみモンスター', height: 1.3, weight: 26.0, text: 'だいちの にわの けはいを よみとる はなの せいれい。 みだれた フィールドを はらって さきなおす。' },
    art: 'An elegant botanical sage floating atop a lotus-orchid chalice, emerald and magenta blossom sleeves glowing with psychic ripples.',
  },
  // 11. grass/fighting
  {
    id: 'takekobu', num: 317, name: 'タケコブ', types: ['grass', 'fighting'], base: [50, 68, 54, 42, 46, 66],
    abilities: ['bold_stance', 'technician'], hidden: 'iron_fist', catchRate: 170, expYield: 64, growth: 'medium_fast', evYield: { atk: 1 },
    evo: [{ to: 'morikobu', level: 28 }], style: 'physical', coverage: ['rock', 'dark'], habitat: ['forest'], rarity: 'common',
    dex: { category: 'たけこぶしモンスター', height: 0.6, weight: 15.0, text: 'たけの ふしを こぶしに まいて まいにち うちこむ。 ちいさくても きあいだけは まけない。' },
    art: 'An energetic bamboo-knuckle monkey cub with leaf-bandana ears, wooden bamboo wrist-wraps, and spirited martial stance.',
  },
  {
    id: 'morikobu', num: 318, name: 'モリコブ', types: ['grass', 'fighting'], base: [76, 112, 82, 60, 76, 92],
    abilities: ['bold_stance', 'technician'], hidden: 'iron_fist', catchRate: 60, expYield: 192, growth: 'medium_fast', evYield: { atk: 2 },
    prevo: 'takekobu', style: 'physical', coverage: ['rock', 'dark'], habitat: ['forest'], rarity: 'uncommon',
    eggMoves: ['mikiri_step', 'chikara_kurabe', 'shinkuu_no_ya', 'kitae_naoshi', 'mochimono_otoshi'],
    dex: { category: 'もりこぶしモンスター', height: 1.5, weight: 62.0, text: 'もりの きぎと ともに きたえた けんぽうか。 まっこうしょうぶの こぶしは おおいわも くだく。' },
    art: 'A confident bamboo-martial-artist ape with lush leafy shoulder scarf, hardened green bamboo gauntlets, and balanced agile fighting pose.',
  },
  // 12. bug/ground
  {
    id: 'tsuchimushi', num: 319, name: 'ツチムシ', types: ['bug', 'ground'], base: [44, 62, 60, 36, 44, 58],
    abilities: ['mire_step', 'sand_force'], hidden: 'compound_eyes', catchRate: 190, expYield: 60, growth: 'medium_fast', evYield: { atk: 1 },
    evo: [{ to: 'anagera', level: 26 }], style: 'physical', coverage: ['rock', 'steel'], habitat: ['field', 'cave'], rarity: 'common',
    dex: { category: 'けらむしモンスター', height: 0.4, weight: 8.5, text: 'ひらたい まえあしで ぬかるみを すいすい ほりすすむ。 じめんの なかから うたうように なく。' },
    art: 'A sturdy mole-cricket creature with warm ochre-brown carapace, broad spade-like forelegs, and bright shiny black eyes.',
  },
  {
    id: 'anagera', num: 320, name: 'アナゲラ', types: ['bug', 'ground'], base: [62, 106, 98, 56, 76, 80],
    abilities: ['mire_step', 'sand_force'], hidden: 'compound_eyes', catchRate: 75, expYield: 182, growth: 'medium_fast', evYield: { atk: 2 },
    prevo: 'tsuchimushi', style: 'physical', coverage: ['rock', 'steel'], habitat: ['field', 'cave'], rarity: 'uncommon',
    eggMoves: ['nukarumi_maki', 'kamikuiba', 'hirahira_gaeri', 'ukiishi_wana', 'igaiga_baramaki'],
    dex: { category: 'あなほりけらモンスター', height: 1.2, weight: 58.0, text: 'どろと つちを かきわけて すみかを ひろげる。 ぬかるみを まいて あいての あしを うばう。' },
    art: 'An armored mole-cricket excavator with bronze-earth carapace plates, massive serrated digging claws, and sleek folded wings.',
  },
  // 13. bug/poison
  {
    id: 'dokukumo', num: 321, name: 'ドククモ', types: ['bug', 'poison'], base: [40, 48, 46, 62, 54, 68],
    abilities: ['clean_exit', 'tinted_lens'], hidden: 'hazard_bloom', catchRate: 190, expYield: 60, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'yadokuga', level: 26 }], style: 'special', coverage: ['dark', 'psychic'], habitat: ['forest', 'cave'], rarity: 'common',
    dex: { category: 'どくいとモンスター', height: 0.3, weight: 2.9, text: 'むらさきの どくいとを はって えものを まつ。 てきが ちかづくと いとで すばやく にげる。' },
    art: 'A compact amethyst-and-obsidian jumping spider-larva with glowing lime venom markings and neat silk tufts.',
  },
  {
    id: 'yadokuga', num: 322, name: 'ヤドクガ', types: ['bug', 'poison'], base: [58, 74, 68, 102, 86, 95],
    abilities: ['clean_exit', 'tinted_lens'], hidden: 'hazard_bloom', catchRate: 70, expYield: 182, growth: 'medium_fast', evYield: { spa: 1, spe: 1 },
    prevo: 'dokukumo', style: 'special', coverage: ['dark', 'psychic'], habitat: ['forest', 'cave'], rarity: 'uncommon',
    eggMoves: ['koori_dokubari', 'nukegara_gaeri', 'doku_togemaki', 'nebaneba_ami', 'hirahira_gaeri'],
    dex: { category: 'やどくがモンスター', height: 1.1, weight: 20.0, text: 'どくびしの はなを さかせる よるの が。 いちど わなを しこむと こうたいして 様子を みる。' },
    art: 'A vivid nocturnal venom-moth with deep plum wings edged in neon chartreuse eyespots, sleek slender antennae, and misty toxic trails.',
  },
  // 14. dark/ground
  {
    id: 'dorokage', num: 323, name: 'ドロカゲ', types: ['dark', 'ground'], base: [52, 68, 54, 42, 48, 62],
    abilities: ['mire_step', 'moxie'], hidden: 'intimidate', catchRate: 160, expYield: 64, growth: 'medium_slow', evYield: { atk: 1 },
    evo: [{ to: 'kagedoro', level: 30 }], style: 'physical', coverage: ['rock', 'fighting'], habitat: ['cave', 'field'], rarity: 'uncommon',
    dex: { category: 'どろかげモンスター', height: 0.5, weight: 16.0, text: 'くらがり の どろたに ひそんで 獲物を ねらう。 あしあとを けして しずかに ちかづく。' },
    art: 'A sly mud-cloaked monitor lizard pup with dark umber scales, shadow-black stripe down its spine, and piercing yellow eyes.',
  },
  {
    id: 'kagedoro', num: 324, name: 'カゲドロ', types: ['dark', 'ground'], base: [80, 112, 84, 64, 76, 88],
    abilities: ['mire_step', 'moxie'], hidden: 'intimidate', catchRate: 55, expYield: 194, growth: 'medium_slow', evYield: { atk: 2 },
    prevo: 'dorokage', style: 'physical', coverage: ['rock', 'fighting'], habitat: ['cave', 'field'], rarity: 'rare',
    eggMoves: ['nukarumi_maki', 'hikikomi_wave', 'mochimono_otoshi', 'ukiishi_wana', 'isami_mai'],
    dex: { category: 'ぬまかげモンスター', height: 1.6, weight: 88.0, text: 'ぬかるみの かげから おどりだす くろき おおとかげ。 とらえた あいてを どろの なかへ ひきずりこむ。' },
    art: 'A formidable dark-earth crocodile-drake with matte obsidian mud-armor plates, ochre belly ridges, and glowing amber hunter eyes.',
  },
  // 15. dark/poison
  {
    id: 'kurodoku', num: 325, name: 'クロドク', types: ['dark', 'poison'], base: [48, 60, 52, 60, 52, 58],
    abilities: ['rust_coat', 'poison_point'], hidden: 'late_bloom', catchRate: 170, expYield: 64, growth: 'medium_slow', evYield: { atk: 1 },
    evo: [{ to: 'yamidoku', level: 28 }], style: 'mixed', coverage: ['steel', 'ground'], habitat: ['cave', 'sea'], rarity: 'uncommon',
    dex: { category: 'くろどくモンスター', height: 0.5, weight: 11.5, text: 'さびた てつを とかす くらい つよい どくを もつ。 よるの いわばで ひっそりと くらす。' },
    art: 'A compact spiny dark-violet scorpion-urchin creature with metallic rusted-copper barbs and gleaming magenta eyes.',
  },
  {
    id: 'yamidoku', num: 326, name: 'ヤミドク', types: ['dark', 'poison'], base: [74, 96, 84, 96, 82, 84],
    abilities: ['rust_coat', 'poison_point'], hidden: 'late_bloom', catchRate: 60, expYield: 192, growth: 'medium_slow', evYield: { atk: 1, spa: 1 },
    prevo: 'kurodoku', style: 'mixed', coverage: ['steel', 'ground'], habitat: ['cave', 'sea'], rarity: 'rare',
    eggMoves: ['suigin_shower', 'uraomote_giri', 'doku_togemaki', 'mochimono_otoshi', 'okure_uchi'],
    dex: { category: 'やみどくモンスター', height: 1.4, weight: 64.0, text: 'ふしょくの どくを まとった やみの さそり。 はがねの よろいさえ どくの しずくで とかしてしまう。' },
    art: 'A menacing sleek dark-plum scorpion knight with oxidized-copper venomous pincers, hooded shadow carapace, and glowing toxic tail stinger.',
  },
  // 16. fighting/poison
  {
    id: 'dokukobu', num: 327, name: 'ドクコブ', types: ['fighting', 'poison'], base: [44, 68, 46, 48, 48, 68],
    abilities: ['thin_skin', 'scrappy'], hidden: 'guts', catchRate: 170, expYield: 64, growth: 'medium_fast', evYield: { atk: 1 },
    evo: [{ to: 'shibirete', level: 28 }], style: 'physical', coverage: ['dark', 'ground'], habitat: ['forest', 'river'], rarity: 'common',
    dex: { category: 'どくがえるモンスター', height: 0.5, weight: 9.0, text: 'しびれる どくを てのひらに にじませて はりてを うつ。 すばしっこい うごきで てきを ほんろうする。' },
    art: 'A nimble cobalt-and-magenta poison-dart frog apprentice wearing wrappings around its hands, crouched in a snappy karate stance.',
  },
  {
    id: 'shibirete', num: 328, name: 'シビレテ', types: ['fighting', 'poison'], base: [64, 112, 68, 80, 74, 96],
    abilities: ['thin_skin', 'scrappy'], hidden: 'guts', catchRate: 60, expYield: 188, growth: 'medium_fast', evYield: { atk: 2 },
    prevo: 'dokukobu', style: 'physical', coverage: ['dark', 'ground'], habitat: ['forest', 'river'], rarity: 'uncommon',
    eggMoves: ['shinkuu_no_ya', 'inochi_kakehiki', 'mikiri_step', 'chikara_kurabe', 'moudoku_shizuku'],
    dex: { category: 'しびれてモンスター', height: 1.3, weight: 38.0, text: 'どくを やどした しゅとうで つぼを つく ぶどうか。 まもりは うすいが いちげきの きれは みごと。' },
    art: 'A lean agile poison-frog martial artist with sleek teal-and-violet skin, glowing venom palm-strikes, and dynamic anime-cool posture.',
  },
  // 17. ghost/poison
  {
    id: 'shoukikage', num: 329, name: 'ショウキコ', types: ['ghost', 'poison'], base: [38, 42, 48, 72, 64, 64],
    abilities: ['echo_guard', 'levitate'], hidden: 'prankster', catchRate: 170, expYield: 64, growth: 'medium_slow', evYield: { spa: 1 },
    evo: [{ to: 'dokuon', level: 30 }], style: 'special', coverage: ['dark', 'psychic'], habitat: ['cave'], rarity: 'uncommon',
    dex: { category: 'しょうきモンスター', height: 0.5, weight: 1.5, text: 'ぬまから わいた しょうきが たましいを やどした。 あやしい けむりで まわりを つつみこむ。' },
    art: 'A drifting translucent jade-and-violet miasma wisp wearing a cracked ceramic incense-burner lid like a hat, glowing eerie yellow eyes.',
  },
  {
    id: 'dokuon', num: 330, name: 'ドクオン', types: ['ghost', 'poison'], base: [54, 58, 76, 116, 104, 88],
    abilities: ['echo_guard', 'levitate'], hidden: 'prankster', catchRate: 55, expYield: 194, growth: 'medium_slow', evYield: { spa: 2 },
    prevo: 'shoukikage', style: 'special', coverage: ['dark', 'psychic'], habitat: ['cave'], rarity: 'rare',
    eggMoves: ['ishibotoke_noroi', 'kagenui_no_ya', 'doku_togemaki', 'yurameku_hidama', 'sutezerifu'],
    dex: { category: 'どくおんりょうモンスター', height: 1.4, weight: 8.2, text: 'ふるい こうろから わきだす どくの おんりょう。 じぶんの わざの よいんで まもりを かためる。' },
    art: 'A regal ghostly censer phantom exhaling swirling lavender-and-toxic-green vapor tendrils, floating bronze rings and haunting luminous eyes.',
  },
  // 18. dark/ice
  {
    id: 'tsurarame', num: 331, name: 'ツララメ', types: ['dark', 'ice'], base: [44, 66, 46, 62, 48, 74],
    abilities: ['frost_venom', 'pressure'], hidden: 'late_bloom', catchRate: 150, expYield: 66, growth: 'medium_slow', evYield: { spe: 1 },
    evo: [{ to: 'hyougan', level: 30 }], style: 'mixed', coverage: ['fighting', 'poison'], habitat: ['snow', 'cave'], rarity: 'uncommon',
    dex: { category: 'ひょうがんモンスター', height: 0.6, weight: 15.0, text: 'つららの ような するどい ひとみで ゆきよるを みつめる。 れいきと どくを かくしつめに ひそませる。' },
    art: 'A sleek snow-lynx cub with slate-black fur, crystalline icicle ear-tufts, and sharp glowing ice-blue eyes.',
  },
  {
    id: 'hyougan', num: 332, name: 'ヒョウガン', types: ['dark', 'ice'], base: [60, 100, 68, 98, 74, 102],
    abilities: ['frost_venom', 'pressure'], hidden: 'late_bloom', catchRate: 50, expYield: 196, growth: 'medium_slow', evYield: { atk: 1, spe: 1 },
    prevo: 'tsurarame', style: 'mixed', coverage: ['fighting', 'poison'], habitat: ['snow', 'cave'], rarity: 'rare',
    eggMoves: ['koori_tsubute', 'koori_dokubari', 'uraomote_giri', 'mochimono_otoshi', 'okure_uchi'],
    dex: { category: 'こおりめモンスター', height: 1.4, weight: 52.0, text: 'ふぶきの やみを しはいする こおりの やまねこ。 つめたい いちげきで あいての ねつを うばう。' },
    art: 'A poised midnight-and-glacier lynx predator with jagged translucent ice blades along its forearms, silver-white mane, and piercing cyan gaze.',
  },
];
