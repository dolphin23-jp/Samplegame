/**
 * ミハテ地方 第 2 幕の 種族と 地方の姿（docs/v2/MONSTERS.md §2.3〜§2.6）。砂の海・雪の森・地底の洞窟都市。
 * speciesMihate.ts の MIHATE_SPECIES_LIST の さいごに 1 行で まぜる（決まりは speciesMihate.ts の はじめと おなじ）。
 * - 新種の 全国番号は §2 の ならび（ヨイマチ 174、スナオヨギ 187〜カゲハカリ 192、ユキマメ 193〜ユキワタリ 196、
 *   イトボシ 197・チカボシ 198、ピリヒゲ 201・ヒゲアカリ 202、キョッコウ 217）
 * - 地方の姿は <元の id>_mihate（num・名前は 元と おなじ。合計の 種族値も 元と おなじ）
 * - キョッコウは 体験版の ミゾレコの 新しい 進化（species.ts の ミゾレコの evo に 雪の森で 夜に レベルアップ を 足した）
 * - 覚える技の 足し（専用技など）は movesMihateAct2.ts の EXTRA_V2_ACT2
 * - 生息地: 砂の海は special（§8.6）、雪の森は snow、地底の洞窟都市は cave
 */
import type { SpeciesData } from './schema';

const MIHATE_FORM = 'ミハテのすがた';

export const MIHATE_ACT2_SPECIES: SpeciesData[] = [
  // ───────── 砂の海（はがねの試練）─────────
  {
    id: 'yoimachi', num: 174, name: 'ヨイマチ', types: ['grass', 'ground'], base: [92, 50, 118, 92, 103, 35],
    abilities: ['yoimachi'], hidden: 'water_absorb', catchRate: 75, expYield: 175, growth: 'medium_fast', evYield: { def: 1, spa: 1 },
    style: 'special', coverage: ['fairy', 'psychic', 'rock'], habitat: ['special'], rarity: 'uncommon',
    eggMoves: ['suitori_tane', 'hinata_gochisou', 'ukiishi_wana', 'fukai_kokyuu', 'sakasama_heya'],
    dex: { category: 'よいまちモンスター', height: 0.8, weight: 30.0, text: 'ひるは つぼみを かたく とじて すなに たえる。 つきが のぼると ひとばん だけの しろい はなを さかせる。' },
    art: 'A round barrel cactus with a sleepy face, sand-coloured spines and a closed pale bud on top, stubby root feet. Sage green, sand and moon white; cute.',
    // 時間帯で 姿が かわる（よいまち）。出会った とき・戦闘の はじめの 時間帯で きまる
    forms: [
      { key: 'tsubomi', name: 'つぼみのすがた', trigger: 'time', time: ['morning', 'day'] },
      { key: 'hanazakari', name: 'はなざかりのすがた', trigger: 'time', time: ['evening', 'night'], types: ['grass', 'fairy'], base: [78, 45, 76, 128, 108, 55],
        sprite: 'yoimachi_hanazakari', art: 'a large glowing white moonflower fully open on top, petals trailing soft light, its sleepy face now smiling' },
    ],
  },
  {
    id: 'sunaoyogi', num: 187, name: 'スナオヨギ', types: ['ground'], base: [45, 55, 50, 40, 40, 70],
    abilities: ['sand_rush', 'shed_skin'], hidden: 'sand_force', catchRate: 190, expYield: 58, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'kanatokage', level: 32 }], style: 'physical', coverage: ['steel', 'rock'], habitat: ['special'], rarity: 'common',
    dex: { category: 'すなおよぎモンスター', height: 0.5, weight: 4.0, text: 'すなの なかを さかなの ように およぐ。 さきゅうに できる なみの もようは この とおりみち。' },
    art: 'A sleek little sand-swimming skink with a wedge-shaped snout, tiny tucked legs and glossy scales striped like dunes, half-buried in sand. Sand gold and tan stripes; cute.',
  },
  {
    id: 'kanatokage', num: 188, name: 'カナトカゲ', types: ['ground', 'steel'], base: [76, 122, 102, 45, 68, 92],
    abilities: ['sand_rush', 'mold_breaker'], hidden: 'sand_force', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { atk: 1, def: 1 },
    prevo: 'sunaoyogi', style: 'physical', coverage: ['rock', 'dark'], habitat: ['special'], rarity: 'uncommon',
    eggMoves: ['kurukuru_harai', 'ukiishi_wana', 'isami_mai', 'hagane_dekopin', 'mochimono_otoshi'],
    dex: { category: 'さてつモンスター', height: 1.6, weight: 140.0, text: 'さてつを あつめて うろこに する。 すなあらしの なかでは からだが じしゃくの ように なりひびく。' },
    art: 'A long armoured lizard with iron-sand scales that shimmer like magnetic filings, a chisel snout and a finned tail for swimming through dunes. Dark iron grey and sand gold; cool.',
  },
  {
    id: 'kobuko', num: 189, name: 'コブコ', types: ['ground'], base: [65, 50, 55, 45, 55, 30],
    abilities: ['thick_fat', 'takuwae_kobu'], hidden: 'own_tempo', catchRate: 190, expYield: 58, growth: 'medium_slow', evYield: { hp: 1 },
    evo: [{ to: 'shinkirou', level: 34 }], style: 'mixed', coverage: ['normal', 'ghost'], habitat: ['special'], rarity: 'common',
    dex: { category: 'こらくだモンスター', height: 0.9, weight: 60.0, text: 'こぶに みずと なぜか とおい まちの けしきを ためている。 のぞきこむと しらない いちばが みえる。' },
    art: 'A baby camel with one floppy hump, long eyelashes, knobby knees and a little woven saddle blanket. Sand beige and terracotta; cute.',
  },
  {
    id: 'shinkirou', num: 190, name: 'シンキロウ', types: ['ground', 'ghost'], base: [118, 65, 92, 110, 95, 20],
    abilities: ['thick_fat', 'takuwae_kobu'], hidden: 'own_tempo', catchRate: 45, expYield: 225, growth: 'medium_slow', evYield: { hp: 2 },
    prevo: 'kobuko', style: 'mixed', coverage: ['normal', 'psychic', 'fire'], habitat: ['special'], rarity: 'uncommon', ride: true,
    eggMoves: ['sakasama_heya', 'yurameku_hidama', 'hitoyasumi', 'fukai_kokyuu', 'hibiware_no_chi'],
    dex: { category: 'しんきろうモンスター', height: 2.2, weight: 480.0, text: 'こぶの なかの まぼろしの まちへ たびびとを さそう。 のりこなせば すなの うみを まよわず わたれる。' },
    art: 'A tall double-humped camel with translucent humps holding shimmering mirage images of distant towns, ghostly lanterns hanging from its harness. Sand beige, terracotta and pale violet mirage; mysterious.',
  },
  {
    id: 'mihariko', num: 191, name: 'ミハリコ', types: ['normal'], base: [45, 50, 45, 40, 50, 70],
    abilities: ['keen_eye', 'hidokei'], hidden: 'early_bird', catchRate: 190, expYield: 58, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'kagehakari', level: 30 }], style: 'physical', coverage: ['steel', 'ground'], habitat: ['special'], rarity: 'common',
    dex: { category: 'みはりモンスター', height: 0.4, weight: 1.0, text: 'さきゅうの うえで まっすぐ たって みはりを する。 かげの ながさで いまの じかんを しっている。' },
    art: 'A small meerkat standing bolt upright and alert with a little brass sundial plate on its belly and a thin tail used as a prop. Sand tan, brass and dark eye patches; cute.',
  },
  {
    id: 'kagehakari', num: 192, name: 'カゲハカリ', types: ['steel', 'normal'], base: [78, 116, 106, 42, 78, 75],
    abilities: ['keen_eye', 'hidokei'], hidden: 'early_bird', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { atk: 2 },
    prevo: 'mihariko', style: 'physical', coverage: ['ground', 'fighting'], habitat: ['special'], rarity: 'uncommon',
    eggMoves: ['hagane_dekopin', 'isami_mai', 'ukiishi_wana', 'mochimono_otoshi', 'hitoyasumi'],
    dex: { category: 'ひどけいモンスター', height: 1.3, weight: 70.0, text: 'むねの ひどけいで ときを きざみ むれの こうたいを きめる。 むかしの そくずたいは とけいの かわりに した。' },
    art: 'A tall meerkat sentinel in brass armour with a sundial disc on its chest and a gnomon-like crest casting a sharp shadow, holding a measuring staff. Brass, sand tan and dark brown; cool.',
  },
  // ───────── 雪の森（こおりの試練）─────────
  {
    id: 'yukimame', num: 193, name: 'ユキマメ', types: ['ice'], base: [40, 40, 40, 55, 55, 60],
    abilities: ['ice_body', 'keen_eye'], hidden: 'slush_rush', catchRate: 190, expYield: 56, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'yukienaga', level: 26 }], style: 'special', coverage: ['flying', 'normal'], habitat: ['snow'], rarity: 'common',
    dex: { category: 'ゆきまめモンスター', height: 0.1, weight: 0.1, text: 'ゆきだまと みわけが つかない。 えだに ならんで とまり おしくらまんじゅうで さむさを しのぐ。' },
    art: 'A tiny round snow-white bird like a fluffy rice cake with black bead eyes, a minuscule beak and a short tail. White, pale grey and black accents; cute.',
  },
  {
    id: 'yukienaga', num: 194, name: 'ユキエナガ', types: ['ice', 'fairy'], base: [58, 45, 55, 112, 90, 135],
    abilities: ['ice_body', 'keen_eye'], hidden: 'slush_rush', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { spe: 2 },
    prevo: 'yukimame', style: 'special', coverage: ['flying', 'normal'], habitat: ['snow'], rarity: 'uncommon',
    eggMoves: ['shimikomu_reiki', 'tsukiyo_iyashi', 'mouichido', 'hane_tatamu', 'hisohiso_sakusen'],
    dex: { category: 'えながモンスター', height: 0.3, weight: 0.2, text: 'ながい おを なびかせて とぶと あとに こまかい ゆきが まう。 みかけると こううんが くると いわれる。' },
    art: 'A fluffy white long-tailed songbird with an extra-long tail like a ribbon of falling snow and tiny frost crystals on its wings, perched on a branch. White, frost blue and black; cute.',
  },
  {
    id: 'soriko', num: 195, name: 'ソリコ', types: ['ice'], base: [55, 60, 45, 35, 45, 60],
    abilities: ['slush_rush', 'run_away'], hidden: 'thick_fat', catchRate: 190, expYield: 58, growth: 'medium_fast', evYield: { atk: 1 },
    evo: [{ to: 'yukiwatari', level: 30 }], style: 'physical', coverage: ['normal', 'fighting'], habitat: ['snow'], rarity: 'common',
    dex: { category: 'そりいぬモンスター', height: 0.5, weight: 10.0, text: 'ちいさな そりを ひくのが だいすき。 にもつが おもいほど うれしそうに しっぽを ふる。' },
    art: 'A fluffy sled-dog pup with a little harness, a frosty blue-white coat, a curled tail and one blue and one amber eye and a tiny sled harness strap. White, slate grey and ice blue; cute.',
  },
  {
    id: 'yukiwatari', num: 196, name: 'ユキワタリ', types: ['ice', 'fighting'], base: [78, 120, 70, 44, 68, 120],
    abilities: ['slush_rush', 'run_away'], hidden: 'thick_fat', catchRate: 45, expYield: 225, growth: 'medium_fast', evYield: { atk: 1, spe: 1 },
    prevo: 'soriko', style: 'physical', coverage: ['fighting', 'dark', 'ground'], habitat: ['snow'], rarity: 'uncommon', ride: true,
    eggMoves: ['subayai_tsurara', 'shunkan_jab', 'ikitsugi_punch', 'isami_mai', 'iwahada_keri'],
    dex: { category: 'ゆきわたりモンスター', height: 1.4, weight: 75.0, text: 'ふかい ゆきでも しずまない ひろい あしを もつ。 ふぶきの よる はぐれた ひとを むらまで ひいて かえる。' },
    art: 'A strong sled dog with a thick mane of frost-tipped fur, harness bells, broad snowshoe paws and a plume tail streaming snow. White, slate grey and a red harness; cool.',
  },
  {
    // ミゾレコ（体験版）の 新しい 進化。雪の森で 夜に レベルアップ（しもばしらいし → フラッペ は そのまま）
    id: 'kyokkou', num: 217, name: 'キョッコウ', types: ['ice', 'electric'], base: [74, 48, 68, 126, 94, 95],
    abilities: ['ice_body', 'own_tempo'], hidden: 'kyokkou', catchRate: 45, expYield: 225, growth: 'fast', evYield: { spa: 2 },
    prevo: 'mizoreko', style: 'special', coverage: ['water', 'psychic'], habitat: ['snow'], rarity: 'rare',
    eggMoves: ['inazuma_gaeri', 'shimikomu_reiki', 'ooikazuchi', 'fukai_kokyuu', 'hitoyasumi'],
    dex: { category: 'きょっこうモンスター', height: 1.0, weight: 22.0, text: 'オーロラの よるに うまれる。 あたまから たれる シロップは ゆらめく ひかりの まくに なった。' },
    art: 'A shaved-ice spirit in a tall crystalline glass cup, its melon-green syrup turned into a shimmering aurora curtain flowing from its crown, small sparks crackling around it. Ice white, aurora green and violet; ethereal.',
  },
  // ───────── 地底の洞窟都市（エスパーの試練）─────────
  {
    id: 'itoboshi', num: 197, name: 'イトボシ', types: ['bug', 'psychic'], base: [45, 30, 40, 65, 55, 55],
    abilities: ['hoshiakari', 'shield_dust'], hidden: 'tinted_lens', catchRate: 190, expYield: 56, growth: 'medium_fast', evYield: { spa: 1 },
    evo: [{ to: 'chikaboshi', level: 30 }], style: 'special', coverage: ['fairy'], habitat: ['cave'], rarity: 'common',
    dex: { category: 'つちぼしモンスター', height: 0.3, weight: 0.5, text: 'ひかる しずくを つけた いとを てんじょうから たらす。 どうくつとしの ひとは それを したの ほしと よぶ。' },
    art: 'A small glowworm larva hanging from silk threads dotted with glowing droplets like tiny stars, with a soft translucent body. Teal glow, dark blue and silver; cute.',
  },
  {
    id: 'chikaboshi', num: 198, name: 'チカボシ', types: ['psychic', 'bug'], base: [64, 40, 66, 124, 96, 105],
    abilities: ['hoshiakari', 'shield_dust'], hidden: 'tinted_lens', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { spa: 2 },
    prevo: 'itoboshi', style: 'special', coverage: ['fairy', 'electric'], habitat: ['cave'], rarity: 'uncommon',
    eggMoves: ['habataki_mai', 'inazuma_gaeri', 'nebaneba_ami', 'fushigina_katamari', 'hitoyasumi'],
    dex: { category: 'ちかぼしモンスター', height: 1.2, weight: 8.0, text: 'どうくつの てんじょう いっぱいに ひかる いとを はり ちの そこに もうひとつの ほしぞらを つくる。' },
    art: 'A glowing moth-like creature that weaves curtains of luminous silk threads into a starry sky on cave ceilings, with wings patterned like constellations. Teal glow, midnight blue and silver; mysterious.',
  },
  {
    id: 'pirihige', num: 201, name: 'ピリヒゲ', types: ['electric'], base: [60, 50, 45, 55, 45, 35],
    abilities: ['static', 'hoshiakari'], hidden: 'volt_absorb', catchRate: 190, expYield: 56, growth: 'medium_fast', evYield: { hp: 1 },
    evo: [{ to: 'higeakari', level: 30 }], style: 'mixed', coverage: ['water'], habitat: ['cave', 'river'], rarity: 'common',
    dex: { category: 'どうくつなまずモンスター', height: 0.5, weight: 8.0, text: 'ひげの さきで ちいさな でんきを ひからせ まっくらな ちていこで えさを さがす。' },
    art: 'A small blind cave catfish with long whiskers that glow and spark at the tips, a pale bluish body and tiny eyes. Pale slate blue and electric yellow whisker tips; cute.',
  },
  {
    id: 'higeakari', num: 202, name: 'ヒゲアカリ', types: ['electric', 'dark'], base: [115, 108, 72, 108, 67, 25],
    abilities: ['static', 'hoshiakari'], hidden: 'volt_absorb', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { hp: 1, atk: 1 },
    prevo: 'pirihige', style: 'mixed', coverage: ['water', 'ground'], habitat: ['cave', 'river'], rarity: 'uncommon',
    eggMoves: ['inazuma_gaeri', 'dashinuki_attack', 'mochimono_otoshi', 'yamiiro_wave', 'nemuke_sasoi'],
    dex: { category: 'ひげあかりモンスター', height: 1.8, weight: 95.0, text: 'ひげの あかりで ちていこの すいろを てらす。 どうくつとしの ふなびとは この あかりを めじるしに すすむ。' },
    art: 'A large dark catfish with a wide grin and four long glowing whiskers crackling with electricity that light up underground lakes, its body patterned like cave stone. Slate black, electric yellow and teal; cool.',
  },
  // ───────── ミハテのすがた（地方の姿。num は 元と おなじ）─────────
  {
    id: 'kamakuran_mihate', num: 97, name: 'カマクラン', regionalOf: 'kamakuran', formName: MIHATE_FORM, types: ['ground', 'fire'], base: [112, 95, 128, 65, 75, 30],
    abilities: ['hinatakabe', 'thick_fat'], hidden: 'flash_fire', catchRate: 75, expYield: 175, growth: 'medium_fast', evYield: { def: 2 },
    style: 'defensive', coverage: ['rock', 'normal'], habitat: ['special'], rarity: 'uncommon',
    eggMoves: ['hitoyasumi', 'ukiishi_wana', 'dosshiri_press', 'yurameku_hidama', 'hibiware_no_chi'],
    dex: { category: 'ひぼしれんがモンスター', height: 1.1, weight: 160.0, text: 'ひぼしれんがで できた いえ。 なかは ひるでも ひんやり よるは ぽかぽかで たびびとが やすみに くる。' },
    art: 'A dome-shaped creature made of sun-dried mud bricks with a round doorway mouth, a glowing hearth inside and a palm-leaf awning over its brow. Adobe tan, terracotta and ember orange; cute.',
  },
  {
    id: 'kororin_mihate', num: 13, name: 'コロリン', regionalOf: 'kororin', formName: MIHATE_FORM, types: ['normal', 'ice'], base: [60, 48, 48, 35, 45, 49],
    abilities: ['toumin', 'run_away'], hidden: 'thick_fat', catchRate: 255, expYield: 52, growth: 'medium_fast', evYield: { hp: 1 },
    evo: [{ to: 'nebukuro_mihate', level: 20 }], style: 'physical', coverage: ['ice', 'normal'], habitat: ['snow'], rarity: 'common',
    dex: { category: 'ゆきごもりモンスター', height: 0.2, weight: 1.2, text: 'ふゆの あいだ ずっと ゆきの なかで ねむる。 ねいきで ゆきに ちいさな あなが あく。' },
    art: 'A round dormouse with snow-white fluffy fur, oversized round ears, a frosty striped tail curled around itself and sleepy half-closed eyes. White, pale blue and soft grey; cute.',
  },
  {
    id: 'nebukuro_mihate', num: 14, name: 'ネブクロ', regionalOf: 'nebukuro', formName: MIHATE_FORM, types: ['normal', 'ice'], base: [104, 76, 78, 38, 80, 74],
    abilities: ['toumin', 'huge_power'], hidden: 'thick_fat', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { hp: 2 },
    prevo: 'kororin_mihate', style: 'physical', coverage: ['ice', 'fighting'], habitat: ['snow'], rarity: 'uncommon',
    eggMoves: ['subayai_tsurara', 'bikkuri_pachin', 'shunkan_jab', 'ikitsugi_punch', 'isami_mai'],
    dex: { category: 'ゆきねぶくろモンスター', height: 0.8, weight: 32.0, text: 'ゆきの ねぶくろに くるまって はるを まつ。 むりに おこすと ものすごく きげんが わるい。' },
    art: 'A plump dormouse wrapped in a quilted snow sleeping bag with frost on its whiskers, a nightcap of icicles and a big yawn. White, ice blue and grey; cute.',
  },
  {
    id: 'bonbori_mihate', num: 98, name: 'ボンボリ', regionalOf: 'bonbori', formName: MIHATE_FORM, types: ['ghost', 'ice'], base: [45, 30, 45, 70, 55, 45],
    abilities: ['yukidourou', 'insomnia'], hidden: 'ice_body', catchRate: 190, expYield: 56, growth: 'medium_slow', evYield: { spa: 1 },
    // しもばしらいし（元の 姿は たそがれいし）
    evo: [{ to: 'yomiakari_mihate', item: 'ice_stone' }], style: 'special', coverage: ['fairy', 'psychic'], habitat: ['snow'], rarity: 'common',
    dex: { category: 'ゆきあかりモンスター', height: 0.4, weight: 2.0, text: 'かためた ゆきで できた ぼんぼり。 なかの あおい ひは どんなに ふぶいても きえない。' },
    art: 'A small floating lantern spirit made of packed snow with a soft blue flame inside, tiny ice-crystal handles, two dot eyes and a sleepy face. Snow white and pale blue flame; cute.',
  },
  {
    id: 'yomiakari_mihate', num: 99, name: 'ヨミアカリ', regionalOf: 'yomiakari', formName: MIHATE_FORM, types: ['ghost', 'ice'], base: [76, 45, 84, 124, 105, 76],
    abilities: ['yukidourou', 'insomnia'], hidden: 'snow_warning', catchRate: 45, expYield: 225, growth: 'medium_slow', evYield: { spa: 2 },
    prevo: 'bonbori_mihate', style: 'special', coverage: ['fairy', 'psychic'], habitat: ['snow'], rarity: 'rare',
    eggMoves: ['shimikomu_reiki', 'yurameku_hidama', 'hitodama_asobi', 'wakeaikko', 'sakasama_heya'],
    dex: { category: 'ゆきどうろうモンスター', height: 1.5, weight: 30.0, text: 'ゆきの とうろうに あおい たましいの ひを ともす。 オーロラの よる もりの みちを ひとつずつ てらす。' },
    art: 'A tall floating snow-lantern spirit stacked like a stone garden lantern made of ice, blue spirit flames glowing in its windows and frost ribbons trailing. Snow white, ice blue and pale violet; eerie.',
  },
  {
    id: 'matsuryu_mihate', num: 128, name: 'マツリュウ', regionalOf: 'matsuryu', formName: MIHATE_FORM, types: ['ice', 'dragon'], base: [102, 132, 98, 75, 73, 35],
    abilities: ['overcoat', 'sturdy'], hidden: 'slush_rush', catchRate: 45, expYield: 190, growth: 'slow', evYield: { atk: 2 },
    style: 'physical', coverage: ['grass', 'ground'], habitat: ['snow'], rarity: 'rare',
    eggMoves: ['subayai_tsurara', 'tsurara_renda', 'ten_ni_noboru_mai', 'kurukuru_harai', 'isami_mai'],
    dex: { category: 'ゆきまつモンスター', height: 1.0, weight: 70.0, text: 'ゆきを かぶった まつの りゅう。 えだを ゆすると ためこんだ ゆきが なだれの ように おちてくる。' },
    art: 'A bonsai-like dragon shaped as a snow-laden pine with drooping white branches, icicle whiskers, a gnarled bark trunk body and calm amber eyes. Pine green, snow white and bark brown; majestic.',
  },
  {
    id: 'mowatake_mihate', num: 39, name: 'モワタケ', regionalOf: 'mowatake', formName: MIHATE_FORM, types: ['poison', 'psychic'], base: [55, 40, 55, 65, 55, 10],
    abilities: ['madoi_no_houshi', 'poison_point'], hidden: 'regenerator', catchRate: 200, expYield: 55, growth: 'medium_fast', evYield: { spa: 1 },
    evo: [{ to: 'dokugasa_mihate', level: 24 }], style: 'special', coverage: ['grass'], habitat: ['cave'], rarity: 'common',
    dex: { category: 'まどいだけモンスター', height: 0.3, weight: 2.0, text: 'くらがりで あおじろく ひかる きのこ。 ほうしを すうと ありもしない みちが みえて くる。' },
    art: 'A small round glowing mushroom with a bluish bioluminescent cap, spores drifting like sparks, stubby feet and a sleepy face on its stalk. Pale cyan glow, violet and cream; cute.',
  },
  {
    id: 'dokugasa_mihate', num: 40, name: 'ドクガサ', regionalOf: 'dokugasa', formName: MIHATE_FORM, types: ['poison', 'psychic'], base: [102, 50, 95, 118, 108, 32],
    abilities: ['madoi_no_houshi', 'poison_point'], hidden: 'regenerator', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { spa: 2 },
    prevo: 'mowatake_mihate', style: 'special', coverage: ['grass', 'dark'], habitat: ['cave'], rarity: 'uncommon',
    eggMoves: ['sakasama_heya', 'hitoyasumi', 'kuroi_kiri_dama', 'fukai_kokyuu', 'fushigina_katamari'],
    dex: { category: 'うずがさモンスター', height: 1.2, weight: 18.0, text: 'かさの うらの ひだが うずを まいて ひかる。 じっと みつめると ほうがくが わからなく なる。' },
    art: 'A tall luminous mushroom creature with a wide umbrella cap whose spiral gills glow in hypnotic rings, a slender stem body with arms, drifting spores and a long lace veil. Cyan glow, violet and pale cream; mysterious.',
  },
];
