/**
 * ミハテ地方 第 3 幕と クリア後の 種族（docs/v2/MONSTERS.md §2.4.7〜§2.4.9・§2.5〜§2.8）。
 * 霧の群島・天のふち高地・消された島・うつろいの遺跡（クリア後）・伝説と幻。
 * speciesMihate.ts の MIHATE_SPECIES_LIST の さいごに 1 行で まぜる（決まりは speciesMihate.ts の はじめと おなじ）。
 * - 新種の 全国番号は §2 の ならび（モヤムシ 205〜ヌリツブシ 212、イチマツ 223、コキバ 224〜ウツシミ 228、
 *   ヒトヨジマ 229・イシブミ 230・ホシヨミ 231・アマノセキ 232）。地方の姿（オニッコ・カナボウ）は 元と おなじ 番号
 * - イチマツは 体験版の コケシンの 新しい 進化（species.ts の コケシンの evo に なつき度 220 で 霧の群島 isles を 足した。
 *   ミハテの 冒険の なかだけ）
 * - 化石（コキバ・ヒラツノ）は うつろいの遺跡で 見つけた 化石から 研究所で 復元する（§2.7）。化石と 種族の 対応は
 *   MIHATE_FOSSILS。遺跡の マップと 復元の できごとは まだ（クリア後の 作業）。野生の 出現表には 入れない
 * - 伝説・準伝説・幻（§2.8）は rarity special・habitat special・捕獲率 3。野生の 出現表には 入れず、物語の できごと
 *   （シンボル・legend: true）で 出す。ホシヨミは クリア後に 各地を 移動する 予定（その しくみは まだ）
 * - 覚える技の 足し（専用技など）は movesMihateAct3.ts の EXTRA_V2_ACT3
 * - 生息地: 霧の群島は sea（森は forest）、天のふち高地は sky・mountain、消された島は special、遺跡は ruins（§8.6）
 */
import type { SpeciesData } from './schema';

const MIHATE_FORM = 'ミハテのすがた';

export const MIHATE_ACT3_SPECIES: SpeciesData[] = [
  // ───────── 霧の群島（フェアリーの試練）─────────
  {
    id: 'moyamushi', num: 205, name: 'モヤムシ', types: ['bug'], base: [50, 40, 50, 50, 55, 45],
    abilities: ['shield_dust', 'overcoat'], hidden: 'misty_surge', catchRate: 190, expYield: 56, growth: 'medium_fast', evYield: { spd: 1 },
    evo: [{ to: 'kiriga', level: 26 }], style: 'special', coverage: ['fairy'], habitat: ['forest', 'sea'], rarity: 'common',
    dex: { category: 'もやむしモンスター', height: 0.4, weight: 1.0, text: 'ふわふわの けから あさもやの ような ゆげが でる。 さわると しっとり ぬれる。' },
    art: 'A fuzzy grey caterpillar covered in soft wispy hairs like morning mist, with little stubby legs and dewdrop eyes. Mist grey and pale lilac; cute.',
  },
  {
    id: 'kiriga', num: 206, name: 'キリガ', types: ['bug', 'fairy'], base: [68, 45, 65, 112, 95, 115],
    abilities: ['shield_dust', 'overcoat'], hidden: 'misty_surge', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { spa: 1, spe: 1 },
    prevo: 'moyamushi', style: 'special', coverage: ['psychic', 'flying'], habitat: ['forest', 'sea'], rarity: 'uncommon',
    eggMoves: ['habataki_mai', 'hirahira_gaeri', 'sora_souji', 'mouichido', 'tsukiyo_iyashi'],
    dex: { category: 'きりがモンスター', height: 1.1, weight: 6.0, text: 'はばたく たびに ひかる りんぷんの きりを まく。 この きりに つつまれた しまは ちずから きえると いう。' },
    art: 'A large pale moth with wide powdery wings that shed glittering fog, feathery antennae and a fluffy collar. Mist grey, lilac and pearly white; mysterious.',
  },
  // コケシン（体験版）の 新しい 進化（§2.5）
  {
    id: 'ichimatsu', num: 223, name: 'イチマツ', types: ['ghost', 'fairy'], base: [78, 52, 98, 122, 112, 68],
    abilities: ['own_tempo', 'natural_cure'], hidden: 'magic_guard', catchRate: 45, expYield: 230, growth: 'fast', evYield: { spa: 2, spd: 1 },
    prevo: 'kokeshin', style: 'special', coverage: ['psychic', 'fire'], habitat: ['sea', 'ruins'], rarity: 'rare',
    eggMoves: ['fukai_kokyuu', 'tsukiyo_iyashi', 'yurameku_hidama', 'sakasama_heya', 'torikaekko'],
    dex: { category: 'いれこモンスター', height: 1.0, weight: 8.0, text: 'からだの なかに ちいさな じぶんが なんたいも はいっている。 いったいずつ そとに でて かぞくの ゆめの ばんを する。' },
    art: 'A set of nesting wooden dolls stacked into one figure with a painted checkered kimono pattern, the smaller dolls peeking out and floating around it, a faint ghostly glow. Lacquer red, black-and-white checks and pale wood; eerie-cute.',
  },
  // ───────── 天のふち高地（かくとうの試練）─────────
  {
    id: 'takaneko', num: 207, name: 'タカネコ', types: ['fighting'], base: [50, 70, 40, 35, 40, 65],
    abilities: ['inner_focus', 'limber'], hidden: 'technician', catchRate: 120, expYield: 58, growth: 'medium_slow', evYield: { atk: 1 },
    evo: [{ to: 'mineoroshi', level: 32 }], style: 'physical', coverage: ['ice', 'dark'], habitat: ['mountain', 'sky'], rarity: 'uncommon',
    dex: { category: 'たかねこモンスター', height: 0.6, weight: 18.0, text: 'ふとい しっぽを だいて いわかげで ねむる。 ちいさくても がけから がけへ とぶ あしの ちからは おとなに まけない。' },
    art: 'A fluffy snow leopard cub with a very thick tail, grey rosettes, oversized paws and a fierce little scowl. Smoky grey, white and black rosettes; cute.',
  },
  {
    id: 'mineoroshi', num: 208, name: 'ミネオロシ', types: ['fighting'], base: [68, 132, 62, 48, 75, 130],
    abilities: ['inner_focus', 'limber'], hidden: 'technician', catchRate: 45, expYield: 225, growth: 'medium_slow', evYield: { atk: 2 },
    prevo: 'takaneko', style: 'physical', coverage: ['ice', 'dark', 'rock'], habitat: ['mountain', 'sky'], rarity: 'rare',
    eggMoves: ['shunkan_jab', 'chonchon_geri', 'iwahada_keri', 'bikkuri_pachin', 'isami_mai'],
    dex: { category: 'ゆきひょうモンスター', height: 1.5, weight: 60.0, text: 'みねから ふきおろす かぜの ように いっきに おそいかかる。 あしあとを のこさないので みた ひとは すくない。' },
    art: 'A powerful snow leopard with a long plume tail like mountain wind, rosettes forming swirl patterns and cloth-wrapped forearms like a martial artist. Smoky grey, white and indigo wraps; cool.',
  },
  {
    id: 'fuwaishi', num: 209, name: 'フワイシ', types: ['rock', 'fairy'], base: [50, 45, 70, 55, 60, 20],
    abilities: ['levitate', 'sturdy'], hidden: 'natural_cure', catchRate: 190, expYield: 58, growth: 'slow', evYield: { def: 1 },
    evo: [{ to: 'hakuunseki', level: 36 }], style: 'defensive', coverage: ['psychic', 'grass'], habitat: ['sky'], rarity: 'common',
    dex: { category: 'うきいしモンスター', height: 0.3, weight: 15.0, text: 'ちいさな くもを ざぶとんに して うかぶ いし。 かぜが やむと そのまま ねむって しまう。' },
    art: 'A small floating round stone with a moss tuft on top, two dot eyes and a little cloud cushion underneath it. Pale grey, moss green and white; cute.',
  },
  {
    id: 'hakuunseki', num: 210, name: 'ハクウンセキ', types: ['rock', 'fairy'], base: [95, 50, 138, 72, 125, 20],
    abilities: ['levitate', 'sturdy'], hidden: 'natural_cure', catchRate: 45, expYield: 220, growth: 'slow', evYield: { def: 1, spd: 1 },
    prevo: 'fuwaishi', style: 'defensive', coverage: ['psychic', 'grass', 'ground'], habitat: ['sky'], rarity: 'uncommon',
    eggMoves: ['dosshiri_press', 'ukiishi_wana', 'tsukiyo_iyashi', 'sakasama_heya', 'anshin_kane'],
    dex: { category: 'うきしまモンスター', height: 3.2, weight: 2800.0, text: 'せなかに ちいさな もりと たきを のせて うかぶ。 こうちの うきいわの おおくは この いちぞくの ぬけがら。' },
    art: 'A large levitating rock island with tiny trees and a waterfall pouring into clouds below, a serene face in the cliff, flanked by orbiting pebbles. White stone, moss green and sky blue; majestic.',
  },
  {
    id: 'onikko_mihate', num: 134, name: 'オニッコ', regionalOf: 'onikko', formName: MIHATE_FORM, types: ['fighting', 'psychic'], base: [60, 60, 50, 50, 45, 35],
    abilities: ['intimidate', 'guts'], hidden: 'gyouja', catchRate: 120, expYield: 58, growth: 'medium_slow', evYield: { atk: 1 },
    evo: [{ to: 'kanabou_mihate', level: 36 }], style: 'mixed', coverage: ['rock'], habitat: ['mountain', 'sky'], rarity: 'uncommon',
    dex: { category: 'しゅぎょうモンスター', height: 0.6, weight: 18.0, text: 'こうちの たきで しゅぎょうする こおに。 ほらがいを ふいて かぜを よぶ。' },
    art: 'A small chubby horned imp in a mountain ascetic checkered vest and pom-pom sash, holding a conch horn, with bushy brows. Moss green, white and orange pom-poms; cute.',
  },
  {
    id: 'kanabou_mihate', num: 135, name: 'カナボウ', regionalOf: 'kanabou', formName: MIHATE_FORM, types: ['fighting', 'psychic'], base: [102, 136, 95, 65, 72, 40],
    abilities: ['intimidate', 'guts'], hidden: 'gyouja', catchRate: 45, expYield: 225, growth: 'medium_slow', evYield: { atk: 2 },
    prevo: 'onikko_mihate', style: 'mixed', coverage: ['rock', 'ice'], habitat: ['mountain', 'sky'], rarity: 'rare',
    eggMoves: ['shunkan_jab', 'ikitsugi_punch', 'sakasama_heya', 'mochimono_otoshi', 'kitae_naoshi'],
    dex: { category: 'たきぎょうモンスター', height: 2.1, weight: 180.0, text: 'たきに うたれて こころを きたえた おに。 わの ついた つえを つくと いわが うく。' },
    art: 'A tall mountain ogre ascetic with a ringed staff, a small black cap, a checkered robe over its muscular frame and calm closed eyes. Moss green, white and gold; cool.',
  },
  // ───────── 消された島（敵の本拠地）─────────
  {
    id: 'hakeko', num: 211, name: 'ハケコ', types: ['normal', 'ghost'], base: [50, 50, 50, 55, 50, 45],
    abilities: ['hakushi', 'insomnia'], hidden: 'prankster', catchRate: 120, expYield: 58, growth: 'medium_fast', evYield: { spa: 1 },
    evo: [{ to: 'nuritsubushi', level: 32 }], style: 'special', coverage: ['dark'], habitat: ['special'], rarity: 'rare',
    dex: { category: 'はけモンスター', height: 0.5, weight: 2.0, text: 'さわった ものの いろを ぬきとって しまう。 けされた ばしょの しろい じめんから うまれると いう。' },
    art: 'A small ghostly paintbrush creature with white bristles for hair, dripping blank white paint that erases what it touches, and hollow eyes. White, pale grey and a black outline; eerie.',
  },
  {
    id: 'nuritsubushi', num: 212, name: 'ヌリツブシ', types: ['normal', 'ghost'], base: [84, 52, 96, 100, 96, 42],
    abilities: ['hakushi', 'insomnia'], hidden: 'prankster', catchRate: 45, expYield: 225, growth: 'medium_fast', evYield: { spa: 2 },
    prevo: 'hakeko', style: 'special', coverage: ['dark', 'psychic'], habitat: ['special'], rarity: 'rare',
    eggMoves: ['yurameku_hidama', 'hitoyasumi', 'sutezerifu', 'mouichido', 'yoru_maboroshi', 'hiebie_kiri'],
    dex: { category: 'ぬりつぶしモンスター', height: 1.9, weight: 30.0, text: 'とおった あとの けしきを しろく ぬりつぶす。 ちずの くうはくは こいつの あしあとかも しれない。' },
    art: 'A tall figure made of layered white paint and torn blank map paper with a broad brush for a tail, leaving blank white patches where it passes. Bone white, ink black and faded sepia; eerie.',
  },
  // ───────── うつろいの遺跡（クリア後）: 化石と 遺跡だけの 種族（§2.7）─────────
  {
    id: 'kokiba', num: 224, name: 'コキバ', types: ['rock', 'dark'], base: [55, 80, 65, 30, 40, 50],
    abilities: ['strong_jaw', 'rock_head'], hidden: 'moxie', catchRate: 45, expYield: 65, growth: 'medium_fast', evYield: { atk: 1 },
    evo: [{ to: 'nagakiba', level: 40 }], style: 'physical', coverage: ['ground', 'fighting'], habitat: ['ruins'], rarity: 'special',
    dex: { category: 'こだいねこモンスター', height: 0.6, weight: 30.0, text: 'おおむかしの そうげんで むれを つくった おおきな きば。 ふっかつ すると ねこの ように まるく なって ねむる。' },
    art: 'A stocky prehistoric cat cub with two oversized sabre fangs, a rock-plated brow, stubby legs and amber eyes. Stone grey, sandy tan and amber; cute.',
  },
  {
    id: 'nagakiba', num: 225, name: 'ナガキバ', types: ['rock', 'dark'], base: [80, 138, 86, 40, 62, 104],
    abilities: ['strong_jaw', 'rock_head'], hidden: 'moxie', catchRate: 45, expYield: 225, growth: 'medium_fast', evYield: { atk: 2 },
    prevo: 'kokiba', style: 'physical', coverage: ['ground', 'fighting'], habitat: ['ruins'], rarity: 'special',
    eggMoves: ['inochigake_zutsuki', 'garigari_kajiri', 'uzushio_kiba', 'dashinuki_attack', 'ten_ni_noboru_mai'],
    dex: { category: 'つるぎばモンスター', height: 1.8, weight: 280.0, text: 'いしの たんとうの ような ながい きばで ひょうがの じだいを いきのびた。' },
    art: 'A massive sabre-toothed cat with long curved fangs like stone daggers, rock armour plates along its spine and a short bobbed tail. Stone grey, tan and dark stripes; cool.',
  },
  {
    id: 'hiratsuno', num: 226, name: 'ヒラツノ', types: ['rock', 'ice'], base: [60, 60, 70, 50, 55, 25],
    abilities: ['ice_body', 'sturdy'], hidden: 'slush_rush', catchRate: 45, expYield: 65, growth: 'slow', evYield: { def: 1 },
    evo: [{ to: 'hyougajika', level: 40 }], style: 'mixed', coverage: ['ground', 'normal'], habitat: ['ruins'], rarity: 'special',
    dex: { category: 'こだいじかモンスター', height: 1.0, weight: 90.0, text: 'ひらたい つのの めは こおりで できている。 あたたかい ところでは つのが とけて ちいさく なる。' },
    art: 'A gangly ancient deer calf with stubby flat palm-shaped antler buds of ice, a rocky hide and frost on its back. Stone grey, ice blue and cream; cute.',
  },
  {
    id: 'hyougajika', num: 227, name: 'ヒョウガジカ', types: ['rock', 'ice'], base: [96, 128, 102, 62, 72, 40],
    abilities: ['ice_body', 'refrigerate'], hidden: 'slush_rush', catchRate: 45, expYield: 225, growth: 'slow', evYield: { atk: 2 },
    prevo: 'hiratsuno', style: 'mixed', coverage: ['ground', 'normal'], habitat: ['ruins'], rarity: 'special', ride: true,
    eggMoves: ['subayai_tsurara', 'tsurara_renda', 'iwadama_rensha', 'masshigura', 'ukiishi_wana'],
    dex: { category: 'ひょうがじかモンスター', height: 2.5, weight: 600.0, text: 'てのひらの ように ひろい つのは ひょうがの こおり。 おおむかし この せに のって うみの こおりを わたった ひとが いた。' },
    art: 'A giant ice-age elk with enormous palm-shaped antlers made of glacial ice and stone, a shaggy mane and frosty breath. Stone grey, glacier blue and cream; majestic.',
  },
  {
    id: 'utsushimi', num: 228, name: 'ウツシミ', types: ['ghost', 'steel'], base: [64, 50, 122, 82, 122, 25],
    abilities: ['kageutsushi'], hidden: 'unaware', catchRate: 30, expYield: 185, growth: 'slow', evYield: { spa: 2 },
    style: 'special', coverage: ['fighting', 'dark', 'fire'], habitat: ['ruins'], rarity: 'special',
    eggMoves: ['sakasama_heya', 'yurameku_hidama', 'hitoyasumi', 'yoru_maboroshi', 'torikaekko'],
    dex: { category: 'うつしみモンスター', height: 1.2, weight: 5.0, text: 'いせきに まよいこんだ ものの すがたを うつして まねる。 ほんとうの すがたを みた ものは いない。' },
    art: 'A floating hollow mask-like spirit made of mirrored shards, its surface reflecting whatever stands before it, trailing ribbons of faded ruin patterns. Silver mirror, slate and pale cyan; eerie.',
  },
  // ───────── 伝説・準伝説・幻（§2.8。野生の 出現表には 入れない）─────────
  {
    id: 'hitoyojima', num: 229, name: 'ヒトヨジマ', types: ['water', 'ghost'], base: [100, 100, 110, 150, 120, 100],
    eggGroups: ['none'],
    abilities: ['atokata_nashi'], hidden: 'pressure', catchRate: 3, expYield: 340, growth: 'slow', evYield: { spa: 3 },
    style: 'special', coverage: ['psychic', 'ice', 'fairy'], habitat: ['special'], rarity: 'special',
    eggMoves: ['hitoyasumi', 'fukai_kokyuu', 'yurameku_hidama', 'shimikomu_reiki'],
    dex: { category: 'きりのぬしモンスター', height: 12.0, weight: 3200.0, text: 'はいた きりで しまを つつみ ひとよの うちに しまを うみへ かくす。 ちずに ない しまは これが つくった まぼろしだと いう。' },
    art: 'A colossal clam-dragon whose huge pearly shell opens like a gate around a misty island with a few tiny pines, its long serpentine body trailing fog and glowing eyes in the haze. Pearl white, sea grey and pale teal; majestic.',
  },
  {
    id: 'ishibumi', num: 230, name: 'イシブミ', types: ['rock', 'steel'], base: [120, 150, 140, 80, 110, 80],
    eggGroups: ['none'],
    abilities: ['ishizue'], hidden: 'sturdy', catchRate: 3, expYield: 340, growth: 'slow', evYield: { atk: 1, def: 2 },
    style: 'physical', coverage: ['ground', 'fighting', 'dragon'], habitat: ['special'], rarity: 'special',
    eggMoves: ['ukiishi_wana', 'dosshiri_press', 'isami_mai', 'gyungyun_koma'],
    dex: { category: 'きざみのぬしモンスター', height: 9.0, weight: 4800.0, text: 'せなかの せきひに とちの かたちを きざみつけ しまを うみに つなぎとめる。 きざまれた ばしょは にどと きえない。' },
    art: 'A colossal tortoise-dragon carrying a towering stone stele engraved with a glowing map pattern, chisel-shaped iron claws and tail, moss and rope bindings on its shell. Granite grey, iron black and gold engraving; majestic.',
  },
  {
    id: 'hoshiyomi', num: 231, name: 'ホシヨミ', types: ['dark', 'psychic'], base: [80, 62, 74, 136, 116, 112],
    eggGroups: ['none'],
    abilities: ['tensoku'], hidden: 'keen_eye', catchRate: 3, expYield: 300, growth: 'slow', evYield: { spa: 2, spe: 1 },
    style: 'special', coverage: ['psychic', 'ice', 'fire'], habitat: ['special'], rarity: 'special',
    eggMoves: ['hisohiso_sakusen', 'fukai_kokyuu', 'torikaekko', 'sutezerifu'],
    dex: { category: 'ほしよみモンスター', height: 2.0, weight: 52.0, text: 'よぞらの ほしの いちから しまじまの きょりを はかると いう とり。 むかしの そくずたいは この とりを おって かいずを つくった。' },
    art: 'A tall night heron with star-speckled indigo plumage, a long crest plume like a comet tail and a brass astrolabe ring around its neck, standing on one leg. Indigo, silver stars and gold; majestic.',
  },
  {
    id: 'amanoseki', num: 232, name: 'アマノセキ', types: ['electric', 'dragon'], base: [92, 128, 92, 92, 92, 104],
    eggGroups: ['none'],
    abilities: ['kanmon'], hidden: 'mold_breaker', catchRate: 3, expYield: 300, growth: 'slow', evYield: { hp: 1, atk: 1, def: 1 },
    style: 'mixed', coverage: ['steel', 'fire', 'flying'], habitat: ['special'], rarity: 'special', ride: true,
    eggMoves: ['ten_ni_noboru_mai', 'inazuma_gaeri', 'raikou_tosshin', 'hayate_gotoku'],
    dex: { category: 'そらのせきもりモンスター', height: 2.4, weight: 250.0, text: 'ソラツギへ つづく そらの みちの せきしょを まもる けもの。 とおる ものの こころを みて とおすか おいかえすかを きめる。' },
    art: 'A lion-dog gate guardian beast with bronze dragon scales, a mane of storm clouds, gate-shaped ornaments on its shoulders, a large thunder bell at its chest and lightning-tipped tail tufts. Bronze, cloud white and vermilion; majestic.',
  },
];

/** うつろいの遺跡の 化石（だいじなもの）と 復元される 種族（§2.7・§8.7。復元の できごとは クリア後の 作業） */
export const MIHATE_FOSSILS: readonly (readonly [item: string, species: string])[] = [
  ['fang_fossil', 'kokiba'],
  ['antler_fossil', 'hiratsuno'],
];

/** 伝説・準伝説・幻（野生の 出現表に 入れない。物語の できごとで 出す。§2.8・§8.8） */
export const MIHATE_LEGENDS: readonly string[] = ['hitoyojima', 'ishibumi', 'hoshiyomi', 'amanoseki'];
