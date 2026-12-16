/**
 * つわもの 第2陣（全国図鑑 #388〜#393）: シングル 3 たい 3 の 対戦環境を 見て 設計した 6 種。
 * - どれも 合計種族値 574 以下（いっぱんせんで 出られる）。進化しない 単独の 種族。
 * - うつろいの遺跡 50 階から「つわもの枠（第2陣）」で 出る（TSUWAMONO2_FLOOR。src/game/utsuroi.ts）。
 * - 設計の ねらいと シミュレーションの 結果は docs/v3/MONSTERS_TSUWAMONO.md および docs/v3/PLAN_TSUWAMONO2.md。
 *
 * タイプの ねらい:
 *   モチヒメ     ノーマル/フェアリー: 圧倒的 HP と 特防で 特殊わざを 受けとめる 特殊受け（ゴースト・ドラゴン無効）
 *   ヒメイカヅチ でんき/フェアリー: ひこう・みず・ドラゴン・あくを まとめて 突く 環境メタ（でんきぐいで 電気無効）
 *   ツチヒメ     じめん/フェアリー: でんき・ドラゴン無効。つよいつめさき の 蹴りで 上から 叩く
 *   アラシワシ   みず/ひこう: かみなりよせ で でんき 4 ばいを 吸収し 弱点は いわ だけ
 *   ヒバサミ     むし/はがね: ひくらい で ほのお 4 ばいを 無効化し 弱点ゼロ
 *   ミズトモシ   みず/でんき: うかぶからだ で じめん無効、弱点は くさ だけ（強すぎないよう 合計 480）
 */
import type { SpeciesData } from './schema';

export const TSUWAMONO2_SPECIES_LIST: SpeciesData[] = [
  {
    id: 'mochihime', num: 388, name: 'モチヒメ', types: ['normal', 'fairy'], base: [240, 10, 30, 70, 135, 55],
    abilities: ['natural_cure', 'own_tempo'], hidden: 'serene_grace', catchRate: 15, expYield: 270, growth: 'slow', evYield: { hp: 2, spd: 1 },
    style: 'defensive', coverage: ['ghost', 'fire'], habitat: ['field'], rarity: 'rare',
    eggMoves: ['nijiiro_tobari', 'oiharai_koe', 'hiebie_kiri', 'wakeaikko', 'tsukiyo_iyashi'],
    dex: { category: 'もちはだモンスター', height: 1.2, weight: 95.0, text: 'つきたての もちの ような からだ。 どんな こうげきも ふんわり うけとめて しばらく すると もとの かたちに もどる。' },
    art: 'A round, soft, squishy creature shaped like a big fresh rice-cake dumpling: plump white body with a faint pink blush, a tiny sleepy smiling face, two short stubby arms, a small sakura-petal ornament on its head, and a long soft ribbon-like tail; pastel white, cream and pale pink palette; gentle, sturdy and calm.',
    learnset: [[1, 'yumeiro_hikari'], [20, 'hibikiwataru_koe'], [28, 'hitoyasumi'], [32, 'yoru_maboroshi'], [36, 'moudoku_shizuku'], [40, 'yurameku_hidama'], [44, 'anshin_kane'], [48, 'oozora_nage'], [52, 'reiki_beam']],
  },
  {
    id: 'himeikazuchi', num: 389, name: 'ヒメイカヅチ', types: ['electric', 'fairy'], base: [78, 55, 75, 118, 100, 110],
    abilities: ['volt_absorb', 'competitive'], hidden: 'lightning_rod', catchRate: 15, expYield: 270, growth: 'slow', evYield: { spa: 2, spe: 1 },
    style: 'special', coverage: ['ice', 'grass'], habitat: ['mountain'], rarity: 'rare',
    eggMoves: ['hisohiso_sakusen', 'tsukiyo_iyashi', 'akkanbee', 'torikaekko', 'nijiiro_tobari'],
    dex: { category: 'ひめいかづちモンスター', height: 1.1, weight: 18.0, text: 'かみなりぐもの うえで うまれる。 まえがみの ほしから ちいさな いなずまを とばし あらしの よるを あかるく する。' },
    art: 'A small elegant fairy-like weasel creature with a slim pale-yellow body, a long lightning-bolt-shaped tail with a pink tip, a star-shaped crest on its forehead, large bright violet eyes, and two wispy cloud-like ribbons floating around its shoulders; lemon yellow, white and lilac palette; quick, bright and graceful.',
    learnset: [[1, 'yumeiro_hikari'], [20, 'ikazuchi_ya'], [28, 'tsukiakari_hou'], [34, 'inazuma_gaeri'], [40, 'reiki_beam'], [44, 'komorebi_dama'], [48, 'kokoro_oonami'], [52, 'ooikazuchi']],
  },
  {
    id: 'tsuchihime', num: 390, name: 'ツチヒメ', types: ['ground', 'fairy'], base: [95, 115, 95, 65, 85, 95],
    abilities: ['tough_claws', 'sand_force'], hidden: 'regenerator', catchRate: 15, expYield: 270, growth: 'slow', evYield: { atk: 2, spe: 1 },
    style: 'physical', coverage: ['rock', 'fire'], habitat: ['cave'], rarity: 'rare',
    eggMoves: ['ukiishi_wana', 'hyouga_otoshi', 'gake_kuzushi', 'oiharai_koe', 'mochimono_otoshi'],
    dex: { category: 'つちひめモンスター', height: 1.5, weight: 62.0, text: 'はなの さく がけに すむ。 つちを けりあげて まう すがたは うつくしいが その けりは いわを まっぷたつに する。' },
    art: 'A graceful long-legged hare-like creature with earthy terracotta fur, a skirt-like ring of pink flower petals around its waist, strong powerful hind legs with stone-gray hooves, long ears with flower buds at the tips, and a bold confident expression; terracotta, sand and blossom-pink palette; athletic and elegant.',
    learnset: [[1, 'kirakira_kick'], [20, 'doshin_doshin'], [28, 'otenba_rush'], [34, 'iwahada_keri'], [40, 'ooyure'], [44, 'kaen_kobushi'], [48, 'togari_iwa'], [52, 'isami_mai']],
  },
  {
    id: 'arashiwashi', num: 391, name: 'アラシワシ', types: ['water', 'flying'], base: [95, 125, 80, 60, 100, 81],
    abilities: ['lightning_rod', 'moxie'], hidden: 'intimidate', catchRate: 15, expYield: 270, growth: 'slow', evYield: { atk: 2, spe: 1 },
    style: 'physical', coverage: ['ground', 'rock'], habitat: ['sea'], rarity: 'rare',
    eggMoves: ['hyouga_otoshi', 'mochimono_otoshi', 'sora_souji', 'koori_wari_no_tsuno', 'oiharai_koe'],
    dex: { category: 'あらしわしモンスター', height: 1.8, weight: 58.0, text: 'かみなりの なかを わざと とぶ。 おちて くる いなずまを つばさで うけとめて じぶんの ちからに かえて しまう。' },
    art: 'A large fierce sea-eagle creature with deep navy and storm-gray feathers, wing edges shaped like curling ocean waves, a white crest that looks like sea spray, a hooked golden beak, sharp golden eyes, and a small lightning-rod-like horn on its head; navy, storm gray, white and gold palette; powerful and wild.',
    learnset: [[1, 'shibuki_dash'], [20, 'sakamaku_taki'], [28, 'mizukiri_yaiba'], [34, 'hane_tatamu'], [40, 'hayabusa_otoshi'], [44, 'ooyure'], [48, 'togari_iwa'], [52, 'ten_ni_noboru_mai']],
  },
  {
    id: 'hibasami', num: 392, name: 'ヒバサミ', types: ['bug', 'steel'], base: [70, 130, 100, 55, 80, 65],
    abilities: ['flash_fire', 'technician'], hidden: 'tough_claws', catchRate: 15, expYield: 270, growth: 'slow', evYield: { atk: 2, def: 1 },
    style: 'physical', coverage: ['dark', 'fighting'], habitat: ['volcano'], rarity: 'rare',
    eggMoves: ['mochimono_otoshi', 'kaen_kobushi', 'shunkan_jab', 'giragira_tsubasa', 'ukiishi_wana'],
    dex: { category: 'ひばさみモンスター', height: 1.3, weight: 88.0, text: 'かざんの ちかくで くらす。 ほのおを あびると からが あかく かがやき はさみの ちからが ますます つよく なる。' },
    art: 'A sturdy beetle-like creature with a dark iron-gray metallic shell that has glowing ember-orange seams, two big forge-tongs-shaped pincers, short thick legs, small determined amber eyes, and little heat-shimmer wisps rising from its back; iron gray, charcoal and ember orange palette; tough and stubborn.',
    learnset: [[1, 'hagane_dekopin'], [20, 'batten_giri'], [28, 'hirahira_gaeri'], [34, 'kanazuchi_uchi'], [40, 'isami_mai'], [44, 'ookabuto_zuki'], [48, 'chikara_kagiri'], [52, 'hane_tatamu']],
  },
  {
    id: 'mizutomoshi', num: 393, name: 'ミズトモシ', types: ['water', 'electric'], base: [70, 50, 95, 92, 95, 78],
    abilities: ['levitate', 'static'], hidden: 'regenerator', catchRate: 15, expYield: 270, growth: 'slow', evYield: { spa: 1, def: 1 },
    style: 'special', coverage: ['ice', 'grass'], habitat: ['river'], rarity: 'rare',
    eggMoves: ['ooikazuchi', 'komorebi_dama', 'hiebie_kiri', 'akkanbee', 'gacchiri_guard'],
    dex: { category: 'みずあかりモンスター', height: 0.6, weight: 4.5, text: 'よるの みずうみの うえに ふわふわ うかぶ。 みずの なかに ある あかりが ゆれると ちいさな いなずまが はしる。' },
    art: 'A small floating lantern-like creature: a round transparent water-bubble body with a little glowing electric spark core inside, a tiny happy face on the bubble, two short floating fin-like flaps, and a curly antenna with a small light at its tip; it hovers above the ground with no legs; aqua, deep blue and electric yellow palette; cute and mischievous.',
    learnset: [[1, 'inazuma_gaeri'], [20, 'oonami_zabun'], [28, 'ikazuchi_ya'], [34, 'yurameku_hidama'], [40, 'reiki_beam'], [44, 'wakeaikko'], [48, 'torikaekko'], [52, 'suiryuu_hou']],
  },
];

/** つわもの 第2陣の ID（図鑑番号順） */
export const TSUWAMONO2_DEX: readonly string[] = TSUWAMONO2_SPECIES_LIST.map((s) => s.id);
