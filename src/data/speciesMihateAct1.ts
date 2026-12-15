/**
 * ミハテ地方（本編）の 第 1 幕と なかほど（1番道路〜赤い峡谷・高原の交易都市・霧の群島）の 種族（docs/v2/MONSTERS.md §2）。
 * speciesMihate.ts の MIHATE_SPECIES_LIST の さいごに 1 行で たす（ほかの 幕の 種族とは べつの ファイル）。
 * - 番号は MONSTERS §8.1（§2 の ならびの まま 151 から）。地方の姿は 元と おなじ 番号
 * - 体験版の 種族から 進化する もの（カギワケ・オリフネ・サミダレ・ケンカダコ・スナグモ・メイセキ・ダイキョウ）は、
 *   体験版の 進化前（species.ts）の evo に 条件つきで 足してある（条件つきを 先に ならべる。§8.3）
 * - 専用技・この幕の 技は EXTRA_V2_ACT1（learnsets.ts の EXTRA_V2 に 1 行で たす）。この幕の 技は 自動生成に 入れない
 *   （movesMihateAct1.ts。前の 種族の 覚える技が ずれないように）
 * 図鑑の 文は ひらがなと 空白。art は 絵を 作るときの 英語の 指示（ほかの 作品の 名前は 書かない）。
 */
import type { SpeciesData } from './schema';

/** 地方の姿の 名前 */
const MIHATE_FORM = 'ミハテのすがた';

export const MIHATE_SPECIES_ACT1: SpeciesData[] = [
  // ───────── 赤い峡谷（じめんの 試練）─────────
  {
    id: 'gakeko', num: 181, name: 'ガケコ', types: ['fighting'], base: [50, 65, 50, 30, 40, 60],
    abilities: ['gake_nobori', 'sturdy'], hidden: 'rock_head', catchRate: 190, expYield: 57, growth: 'medium_fast', evYield: { atk: 1 },
    evo: [{ to: 'zeppeki', level: 30 }], style: 'physical', coverage: ['rock', 'normal'], habitat: ['mountain'], rarity: 'common',
    dex: { category: 'がけやぎモンスター', height: 0.6, weight: 22.0, text: 'ほんの わずかな でっぱりにも たてる。 おちそうで おちない すがたに たびびとは ひやひや する。' },
    art: 'A sure-footed kid goat with stubby curled horns and split hooves gripping a rock ledge, a rusty red coat with a pale sandy chest and a determined face. Rust red, sand and charcoal; cute.',
  },
  {
    id: 'zeppeki', num: 182, name: 'ゼッペキ', types: ['fighting', 'rock'], base: [78, 128, 96, 40, 68, 90],
    abilities: ['gake_nobori', 'sturdy'], hidden: 'rock_head', catchRate: 45, expYield: 225, growth: 'medium_fast', evYield: { atk: 2 },
    prevo: 'gakeko', style: 'physical', coverage: ['ground', 'ice'], habitat: ['mountain'], rarity: 'uncommon', ride: true,
    eggMoves: ['inochigake_zutsuki', 'shunkan_jab', 'iwahada_keri', 'ukiishi_wana', 'isami_mai'],
    dex: { category: 'ぜっぺきモンスター', height: 1.5, weight: 110.0, text: 'ちそうのような つので いわかべを わり あしばを つくりながら のぼる。 がけの みちは ここから うまれた。' },
    art: 'A muscular wild ibex with huge ridged horns curving back in layered bands like canyon strata, rocky shoulder plates and hooves that grip sheer walls. Rust red, layered tan and stone grey; cool.',
  },
  {
    id: 'akatsuchi', num: 183, name: 'アカツチ', types: ['dragon', 'ground'], base: [55, 70, 60, 35, 40, 40],
    abilities: ['sand_force', 'rough_skin'], hidden: 'chisou_no_yoroi', catchRate: 45, expYield: 60, growth: 'slow', evYield: { atk: 1 },
    evo: [{ to: 'sougan', level: 30 }], style: 'physical', coverage: ['rock', 'fire'], habitat: ['mountain'], rarity: 'rare',
    dex: { category: 'あかつちモンスター', height: 0.6, weight: 24.0, text: 'あかつちを こねて せなかに ぬりつける。 かさねた つちの しまは いきてきた としの かず。' },
    art: 'A small stocky dragon pup made of red clay, layered horizontal stripes on its back like canyon strata, stubby digging claws, a blunt nose horn and round eyes. Rust red, ochre and cream bands; cute.',
  },
  {
    id: 'sougan', num: 184, name: 'ソウガン', types: ['dragon', 'ground'], base: [70, 100, 90, 45, 60, 55],
    abilities: ['sand_force', 'rough_skin'], hidden: 'chisou_no_yoroi', catchRate: 45, expYield: 144, growth: 'slow', evYield: { atk: 2 },
    evo: [{ to: 'chisouryuu', level: 55 }], prevo: 'akatsuchi', style: 'physical', coverage: ['rock', 'fire'], habitat: ['mountain'], rarity: 'rare',
    dex: { category: 'そうがんモンスター', height: 1.4, weight: 160.0, text: 'いわかべに からだを こすりつけて あたらしい そうを つくる。 はがれた そうから かせきが みつかる。' },
    art: 'A heavy-set four-legged dragon covered in thick layered rock plates banded red, ochre and cream like canyon strata, a shovel-like snout horn and powerful digging forelimbs. Rust red, ochre and grey; cool.',
  },
  {
    id: 'chisouryuu', num: 185, name: 'チソウリュウ', types: ['dragon', 'ground'], base: [106, 140, 126, 62, 86, 80],
    abilities: ['sand_force', 'rough_skin'], hidden: 'chisou_no_yoroi', catchRate: 45, expYield: 270, growth: 'slow', evYield: { atk: 3 },
    prevo: 'sougan', style: 'physical', coverage: ['rock', 'fire', 'steel'], habitat: ['mountain'], rarity: 'rare', ride: true,
    eggMoves: ['ukiishi_wana', 'ten_ni_noboru_mai', 'isami_mai', 'dosshiri_press', 'inochigake_zutsuki'],
    dex: { category: 'ちそうモンスター', height: 4.5, weight: 900.0, text: 'からだの しまの いっぽん いっぽんが だいちの ねんだいき。 あばれると きょうこくの かたちが かわる。' },
    art: 'A colossal four-legged dragon whose body is banded like a canyon wall in red, ochre and cream strata, fossil-like ridges along its back, a heavy horned head and massive claws splitting the ground. Rust red, ochre and cream; majestic.',
  },
  {
    id: 'taniwatari', num: 186, name: 'タニワタリ', types: ['flying', 'dark'], base: [82, 118, 74, 52, 74, 120],
    abilities: ['noborikaze', 'keen_eye'], hidden: 'rock_head', catchRate: 45, expYield: 185, growth: 'slow', evYield: { atk: 1, spe: 1 },
    style: 'physical', coverage: ['rock', 'dark'], habitat: ['mountain', 'sky'], rarity: 'rare',
    eggMoves: ['hayabusa_otoshi', 'dashinuki_attack', 'mochimono_otoshi', 'hane_tatamu', 'sora_souji'],
    dex: { category: 'たにわたりモンスター', height: 1.4, weight: 15.0, text: 'きょうこくの じょうしょうきりゅうに のって いちにちじゅう ほとんど はばたかない。' },
    art: 'A huge soaring vulture with a bare red-orange head, a fluffy white neck ruff, broad charcoal wings with layered rust-coloured bands and strong hooked talons. Rust, charcoal and a white ruff; majestic.',
  },
  // ───────── 地底の洞窟都市・湿原（ドクミ系）─────────
  {
    id: 'dokumi', num: 199, name: 'ドクミ', types: ['poison', 'flying'], base: [40, 40, 40, 55, 45, 65],
    abilities: ['dokumi', 'keen_eye'], hidden: 'soundproof', catchRate: 190, expYield: 56, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'dokumidori', level: 28 }], style: 'special', coverage: ['normal'], habitat: ['cave', 'river'], rarity: 'common',
    dex: { category: 'かなりあモンスター', height: 0.2, weight: 0.3, text: 'わるい くうきを かぐと かんむりばねの いろが かわる。 こうふは かならず いちわ つれて はいる。' },
    art: 'A tiny round yellow songbird with a single lamp-shaped crest feather glowing on its head, soot-smudged wing tips and a little orange beak. Canary yellow, soot black and lamp orange; cute.',
  },
  {
    id: 'dokumidori', num: 200, name: 'ドクミドリ', types: ['poison', 'flying'], base: [76, 42, 82, 92, 95, 68],
    abilities: ['dokumi', 'keen_eye'], hidden: 'soundproof', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { spa: 1, spe: 1 },
    prevo: 'dokumi', style: 'special', coverage: ['normal', 'psychic'], habitat: ['cave', 'river'], rarity: 'uncommon',
    eggMoves: ['hane_tatamu', 'sora_souji', 'doku_togemaki', 'kuroi_kiri_dama', 'moudoku_shizuku'],
    dex: { category: 'どくみモンスター', height: 0.5, weight: 1.5, text: 'どくに ちかづくほど はねが みどりに かわり けいこくの うたを うたう。 うたで おおくの こうふが たすかった。' },
    art: 'A sleek songbird whose yellow plumage fades to toxic green at the wings and tail, a lantern-like crest glowing on its head, a dark cap pattern and long tail streamers. Canary yellow, toxic green and soot black; cool.',
  },
  // ───────── 霧の群島（ハテナシの 霧にも 出る）─────────
  {
    id: 'hanegai', num: 203, name: 'ハネガイ', types: ['water'], base: [50, 30, 45, 60, 60, 45],
    abilities: ['water_veil', 'kiri_oyogi'], hidden: 'natural_cure', catchRate: 190, expYield: 56, growth: 'fast', evYield: { spd: 1 },
    // Lv30 いじょうで、霧の ときに レベルアップ（フィールドの 天気）
    evo: [{ to: 'minawa', level: 30, weather: ['fog'] }], style: 'special', coverage: ['ice', 'psychic'], habitat: ['sea'], rarity: 'common',
    dex: { category: 'はねがいモンスター', height: 0.2, weight: 0.2, text: 'すきとおった からだに ちいさな あかい しんぞうが みえる。 にまいの はねで きりの うみを ただよう。' },
    art: 'A tiny translucent sea slug with two wing-like flaps, a glowing orange heart visible inside its clear jelly body, a little hood-shaped head and dot eyes. Clear pale blue, orange and white; cute.',
  },
  {
    id: 'minawa', num: 204, name: 'ミナワ', types: ['fairy', 'water'], base: [86, 42, 74, 114, 114, 65],
    abilities: ['water_veil', 'kiri_oyogi'], hidden: 'natural_cure', catchRate: 45, expYield: 220, growth: 'fast', evYield: { spa: 1, spd: 1 },
    prevo: 'hanegai', style: 'special', coverage: ['ice', 'psychic'], habitat: ['sea'], rarity: 'uncommon',
    eggMoves: ['hitoyasumi', 'fukai_kokyuu', 'kururin_turn', 'shimikomu_reiki', 'anshin_kane'],
    dex: { category: 'みなわモンスター', height: 0.9, weight: 3.0, text: 'きりの なかを およぐように とぶ。 とおった あとには ちいさな あわが ひかって しばらく きえない。' },
    art: 'An elegant translucent sea slug with large flowing wing-fins trailing mist, a glowing heart-shaped core, a crown of small bubbles and a long ribbon tail, gliding through fog. Pearl white, pale blue and coral pink; ethereal.',
  },
  // ───────── 体験版の 系統の 新しい 進化（§2.5）─────────
  {
    id: 'kenkadako', num: 215, name: 'ケンカダコ', types: ['flying', 'fighting'], base: [72, 126, 72, 52, 78, 130],
    abilities: ['inner_focus', 'limber'], hidden: 'aerilate', catchRate: 45, expYield: 230, growth: 'medium_fast', evYield: { atk: 2, spe: 1 },
    prevo: 'yakkodako', style: 'physical', coverage: ['rock', 'dark'], habitat: ['field', 'sky'], rarity: 'rare',
    eggMoves: ['bikkuri_pachin', 'subashiko_attack', 'masshigura', 'iwahada_keri', 'isami_mai'],
    dex: { category: 'けんかだこモンスター', height: 1.8, weight: 6.0, text: 'いとに ガラスの こなを まとい くうちゅうで あいての いとを きりあう。 まけしらずの たこは かぜの みちの ぬし。' },
    art: 'A big square fighting kite creature with a fierce painted warrior face on its paper body, bamboo-frame arms, a glittering glass-coated string trailing like a whip and long paper tails. Indigo, vermilion and cream paper; cool.',
  },
  {
    id: 'daikyou', num: 216, name: 'ダイキョウ', types: ['psychic', 'dark'], base: [72, 48, 82, 102, 108, 73],
    abilities: ['super_luck', 'prankster'], hidden: 'fukitsu', catchRate: 45, expYield: 225, growth: 'fast', evYield: { spa: 2 },
    prevo: 'kujiko', style: 'special', coverage: ['ghost', 'normal'], habitat: ['ruins', 'city'], rarity: 'rare',
    eggMoves: ['sutezerifu', 'mouichido', 'torikaekko', 'sakasama_heya', 'akkanbee', 'yurameku_hidama'],
    dex: { category: 'だいきょうモンスター', height: 0.9, weight: 4.0, text: 'ひいた ものの あくうんを すいとって くろく なった おみくじ。 そばに いると ふしぎと さいなんを のがれる。' },
    art: 'A brooding paper fortune-slip spirit with a black folded paper body, a red string tied around it, hanging from a small dead branch, a single red seal-shaped eye and drifting ink-like streamers. Black, crimson and aged paper; eerie.',
  },
  {
    id: 'meiseki', num: 218, name: 'メイセキ', types: ['rock', 'psychic'], base: [85, 55, 115, 136, 94, 25],
    abilities: ['sturdy', 'rock_head'], hidden: 'sand_force', catchRate: 45, expYield: 230, growth: 'medium_slow', evYield: { def: 1, spa: 2 },
    prevo: 'kiraseki', style: 'mixed', coverage: ['ground', 'fairy'], habitat: ['cave'], rarity: 'rare',
    eggMoves: ['sakasama_heya', 'fukai_kokyuu', 'hisohiso_sakusen', 'ukiishi_wana', 'fushigina_katamari'],
    dex: { category: 'めいせきモンスター', height: 1.3, weight: 190.0, text: 'われた せなかから むらさきの けっしょうが のぞく。 ひたいの けっしょうには みる ものの かんがえが うつる。' },
    art: 'A sturdy grey stone creature shaped like a geode, its cracked-open back revealing glowing violet crystal points, a calm crystal gem on its brow and stubby stone legs. Stone grey, violet crystal and a soft glow; mysterious.',
  },
  {
    id: 'orifune', num: 219, name: 'オリフネ', types: ['fairy', 'water'], base: [92, 45, 86, 98, 112, 62],
    abilities: ['natural_cure', 'rain_dish'], hidden: 'drizzle', catchRate: 45, expYield: 225, growth: 'fast', evYield: { spa: 2 },
    prevo: 'oriko', style: 'special', coverage: ['flying', 'ice'], habitat: ['river', 'city'], rarity: 'rare',
    eggMoves: ['kururin_turn', 'tsukiyo_iyashi', 'anshin_kane', 'soyokaze_march', 'hitoyasumi'],
    dex: { category: 'おりふねモンスター', height: 0.8, weight: 1.0, text: 'かわに ながした ねがいの かみぶねが すがたを かえた。 なかの あかりが きえない かぎり どこまでも ながれる。' },
    art: 'A folded paper boat creature with a bird-head prow folded from paper, a little paper sail, blue wave-pattern folds on its hull and a warm lantern light glowing inside. Cream paper, indigo wave pattern and a red dot; cute.',
  },
  {
    id: 'samidare', num: 220, name: 'サミダレ', types: ['water', 'poison'], base: [80, 58, 72, 122, 85, 78],
    abilities: ['swift_swim', 'mega_launcher'], hidden: 'water_absorb', catchRate: 45, expYield: 220, growth: 'medium_slow', evYield: { atk: 1, spa: 1 },
    prevo: 'numapyon', style: 'mixed', coverage: ['ground', 'dark'], habitat: ['river'], rarity: 'rare',
    eggMoves: ['uzumaki_hadou', 'touki_hadou', 'yamiiro_wave', 'kururin_turn', 'doku_togemaki'],
    dex: { category: 'どくあめモンスター', height: 0.8, weight: 9.0, text: 'ながあめの きせつだけ あざやかな いろに なる。 ひふの どくは あめに とけて ぬまを きれいに する。' },
    art: 'A slender long-legged rain frog with vivid warning colours, electric blue legs, yellow stripes on a black back and raindrop-shaped glands, holding a big leaf like an umbrella. Electric blue, yellow and black; cool.',
  },
  {
    id: 'sunagumo', num: 221, name: 'スナグモ', types: ['electric', 'ground'], base: [88, 52, 102, 118, 90, 55],
    abilities: ['static', 'levitate'], hidden: 'sand_stream', catchRate: 45, expYield: 225, growth: 'medium_fast', evYield: { spa: 2 },
    prevo: 'mokumoku', style: 'special', coverage: ['rock', 'water'], habitat: ['mountain', 'sky'], rarity: 'rare',
    eggMoves: ['inazuma_gaeri', 'ukiishi_wana', 'hitoyasumi', 'fukai_kokyuu', 'soramoyou_ball'],
    dex: { category: 'すなぐもモンスター', height: 1.5, weight: 0.3, text: 'すなあらしを すいこんだ くも。 なかで すなつぶが こすれあい あかい いなずまが はしる。' },
    art: 'A swirling round dust-cloud creature of red sand with small red lightning bolts crackling inside, two glowing yellow eyes and sand streaming behind it like a tail. Rust red, ochre and electric yellow; cool.',
  },
  {
    id: 'kagiwake', num: 222, name: 'カギワケ', types: ['ground', 'psychic'], base: [78, 110, 74, 58, 92, 78],
    abilities: ['pickup', 'mold_breaker'], hidden: 'sand_rush', catchRate: 45, expYield: 225, growth: 'medium_fast', evYield: { atk: 2 },
    prevo: 'horewan', style: 'mixed', coverage: ['normal', 'fairy'], habitat: ['field', 'city'], rarity: 'rare',
    eggMoves: ['mochimono_otoshi', 'ukiishi_wana', 'torikaekko', 'kurukuru_harai', 'isami_mai'],
    dex: { category: 'さぐりモンスター', height: 0.9, weight: 26.0, text: 'ながい みみを ぴんと たてると ちかの みずや うもれた みちを あてる。 そくずいんで いちばんの はたらきもの。' },
    art: 'A clever lean dog with very long upright ears shaped like dowsing rods, a brass pendulum charm swinging from its collar and earth-brown fur with map-like line markings. Earth brown, cream and brass; cool.',
  },
  // ───────── ミハテのすがた ─────────
  {
    id: 'kazebukuro_mihate', num: 133, name: 'カゼブクロ', regionalOf: 'kazebukuro', formName: MIHATE_FORM, types: ['ground', 'flying'], base: [82, 116, 76, 62, 61, 108],
    abilities: ['sunatsumuji', 'own_tempo'], hidden: 'sand_force', catchRate: 60, expYield: 185, growth: 'medium_fast', evYield: { atk: 1, spe: 1 },
    style: 'physical', coverage: ['rock', 'dark'], habitat: ['mountain'], rarity: 'uncommon',
    eggMoves: ['ukiishi_wana', 'hane_tatamu', 'sora_souji', 'isami_mai', 'mochimono_otoshi'],
    dex: { category: 'すなぶくろモンスター', height: 1.3, weight: 12.0, text: 'ふくろに すなを すいこんで つむじかぜに なり きょうこくを はしる。' },
    art: 'A swirling dust-devil sprite with a patched cloth-bag body full of red sand, a knotted drawstring mouth, a sandy scarf and sand streaming below it in a small tornado tail. Rust red, ochre and beige; cool.',
  },
];

/**
 * この幕の 種族に 足す技（learnsets.ts の EXTRA_V2 に たす。MONSTERS.md §4 の「覚える種族」）。
 * 進化前で 覚える ものは 進化後にも 書く。体験版の 進化前（ホレワン など）には 足さない（体験版の 覚える技を かえない）
 */
export const EXTRA_V2_ACT1: Record<string, [number, string][]> = {
  gakeko: [[12, 'iwahada_keri'], [24, 'shirube_ishi']],
  zeppeki: [[12, 'iwahada_keri'], [24, 'shirube_ishi'], [30, 'hibiware_no_chi'], [36, 'yakeishi_nage'], [42, 'kanazuchi_uchi']],
  akatsuchi: [[8, 'suna_moguri'], [16, 'sakeme_no_kiba'], [24, 'hibiware_no_chi'], [28, 'yakeishi_nage']],
  sougan: [[8, 'suna_moguri'], [16, 'sakeme_no_kiba'], [24, 'hibiware_no_chi'], [28, 'yakeishi_nage'], [40, 'chimyaku_no_uneri']],
  chisouryuu: [[8, 'suna_moguri'], [16, 'sakeme_no_kiba'], [24, 'hibiware_no_chi'], [28, 'yakeishi_nage'], [40, 'chimyaku_no_uneri'],
    [55, 'dansou_zure'], [60, 'doromizu_nagashi']],
  taniwatari: [[1, 'nobori_kiryuu'], [30, 'kuronuri']],
  dokumi: [[10, 'dokumi_no_saezuri'], [20, 'numa_no_dokuki']],
  dokumidori: [[10, 'dokumi_no_saezuri'], [20, 'numa_no_dokuki']],
  hanegai: [[12, 'kiri_no_shizuku'], [20, 'shiodoki_no_nami'], [26, 'shiodamari']],
  minawa: [[12, 'kiri_no_shizuku'], [20, 'shiodoki_no_nami'], [26, 'shiodamari'], [36, 'ukishima_no_kage']],
  kenkadako: [[1, 'takoito_giri'], [1, 'iwahada_keri'], [1, 'nobori_kiryuu']],
  daikyou: [[1, 'fukitsu_na_omikuji'], [22, 'niwa_kodama'], [28, 'yumeutsutsu_niwa'], [34, 'kuronuri']],
  meiseki: [[1, 'suishou_no_me'], [38, 'ukiiwa_kuzushi']],
  orifune: [[1, 'hanetsuki'], [29, 'shiodamari'], [36, 'yuureibune']],
  samidare: [[1, 'doku_no_numeri'], [24, 'shiodoki_no_nami'], [30, 'numa_no_dokuki'], [36, 'doromizu_nagashi']],
  sunagumo: [[1, 'suna_kaminari']],
  kagiwake: [[1, 'saguri_no_furiko'], [1, 'nokake'], [20, 'suna_moguri'], [26, 'chizu_wo_hirogeru'], [32, 'shirube_ishi']],
  kazebukuro_mihate: [[30, 'kuronuri']],
};
