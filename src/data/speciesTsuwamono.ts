/**
 * つわもの（全国図鑑 #383〜#387）: シングル 3 たい 3 の 対戦環境を 見て 設計した 環境上位の 5 種。
 * - どれも 合計種族値 574 以下（いっぱんせんで 出られる）。進化しない 単独の 種族。
 * - うつろいの遺跡 40 階から「つわもの枠」で 出る（TSUWAMONO_FLOOR。src/game/utsuroi.ts）。
 * - 設計の ねらいと シミュレーションの 結果は docs/v3/MONSTERS_TSUWAMONO.md。
 *
 * タイプの ねらい（その とき 上位 40 構築の 攻撃わざの 分布から 見た 受けの 強さ）:
 *   ナギウタ    みず/フェアリー: あく・こおり・かくとうを まとめて 受け、ドラゴン無効。弱点は でんき・くさ・どく
 *   シロガネヅル ひこう/はがね: 弱点は ほのお・でんきの 2 つだけ。いわ・じめんに つよい
 *   ミナソコ    みず/じめん: 弱点は くさ（4 ばい）だけ。でんき無効
 *   カグラビ    ゴースト/フェアリー: ノーマル・かくとう・ドラゴン無効。弱点は ゴースト・はがね
 *   スナハヤテ  じめん/ひこう: でんき・じめん無効。こおり 4 ばいを かさねうろこで おぎなう
 */
import type { SpeciesData } from './schema';

export const TSUWAMONO_SPECIES_LIST: SpeciesData[] = [
  {
    id: 'nagiuta', num: 383, name: 'ナギウタ', types: ['water', 'fairy'], base: [82, 60, 80, 108, 104, 84],
    abilities: ['sumikae', 'hibarigoe'], hidden: 'regenerator', catchRate: 15, expYield: 270, growth: 'slow', evYield: { spa: 2, spd: 1 },
    style: 'special', coverage: ['ice', 'normal'], habitat: ['sea'], rarity: 'rare',
    eggMoves: ['hiebie_kiri', 'anshin_kane', 'nijiiro_tobari', 'shiokara_nami', 'yumeiro_hikari'],
    dex: { category: 'なぎうたモンスター', height: 1.4, weight: 28.0, text: 'うみが なぐ よるに だけ うたう。 その うたを きいた ふねは あらしの なかでも みちに まよわない という。' },
    art: 'A floating ethereal sea-angel creature: a translucent bell-shaped body in pale aqua with a soft rose-pink glow inside like a lantern, two wide wing-like fins it flaps like a slow dance, a small crescent-moon crest on its head, gentle large teal eyes, and a long ribbon tail that curls like a calm wave; seafoam, pearl-white and rose palette, graceful and serene.',
    learnset: [[1, 'shizuku_uchi'], [1, 'hoshi_no_kakera'], [20, 'oonami_zabun'], [30, 'tsukiakari_hou'], [36, 'hibikiwataru_koe'], [40, 'reiki_beam'], [44, 'tsukiyo_iyashi'], [48, 'kururin_turn'], [52, 'uminari_ikari']],
  },
  {
    id: 'shiroganezuru', num: 384, name: 'シロガネヅル', types: ['flying', 'steel'], base: [95, 100, 115, 50, 88, 80],
    abilities: ['iron_barbs', 'sumikae'], hidden: 'bold_stance', catchRate: 15, expYield: 270, growth: 'slow', evYield: { def: 2, atk: 1 },
    style: 'physical', coverage: ['ground', 'rock'], habitat: ['mountain'], rarity: 'rare',
    eggMoves: ['sora_souji', 'oiharai_koe', 'dosshiri_press', 'giragira_tsubasa', 'akkanbee'],
    dex: { category: 'はがねづるモンスター', height: 1.7, weight: 96.0, text: 'はねの 1まい 1まいが うすい はがねの いた。 ゆきの みねに ひとあしで たち なんにちも うごかずに みはりを する。' },
    art: 'A tall graceful crane creature covered in layered shiny silver metallic feathers, a long elegant neck, a crimson crest like a tassel on its head, a polished silver beak, wings with gleaming metal-plated edges, and calm dignified eyes; standing on one thin leg; white, silver and crimson palette.',
    learnset: [[1, 'hagane_dekopin'], [20, 'kirimomi_kuchibashi'], [30, 'kanazuchi_uchi'], [36, 'hane_tatamu'], [40, 'ukiishi_wana'], [44, 'ooyure'], [48, 'hayabusa_otoshi'], [52, 'togari_iwa']],
  },
  {
    id: 'minasoko', num: 385, name: 'ミナソコ', types: ['water', 'ground'], base: [110, 108, 110, 55, 90, 65],
    abilities: ['regenerator', 'rough_skin'], hidden: 'mire_step', catchRate: 15, expYield: 270, growth: 'slow', evYield: { hp: 2, def: 1 },
    style: 'physical', coverage: ['rock', 'ice'], habitat: ['river'], rarity: 'rare',
    eggMoves: ['moudoku_shizuku', 'oiharai_koe', 'sakamaku_taki', 'gussuri_oyasumi', 'koori_wari_no_tsuno'],
    dex: { category: 'みなそこモンスター', height: 1.9, weight: 210.0, text: 'おおきな かわの そこで ひゃくねん ねむる。 めを さますと かわの ながれが かわる ほど からだが おもい。' },
    art: 'A massive giant-salamander creature with a broad flat head and a wide calm mouth, mottled mud-brown and riverbed-teal skin, stone-like armored ridges running down its back like river rocks, small wise eyes, thick short legs with webbed claws, and frilled gills like waving river weeds; heavy, sturdy and ancient-looking.',
    learnset: [[1, 'shibuki_dash'], [20, 'doromizu_nagashi'], [28, 'kururin_turn'], [32, 'mizukiri_yaiba'], [36, 'ukiishi_wana'], [40, 'ooyure'], [44, 'hitoyasumi'], [48, 'togari_iwa'], [52, 'hyouga_otoshi']],
  },
  {
    id: 'kagurabi', num: 386, name: 'カグラビ', types: ['ghost', 'fairy'], base: [74, 55, 74, 126, 95, 122],
    abilities: ['competitive', 'star_charge'], hidden: 'magic_guard', catchRate: 15, expYield: 270, growth: 'slow', evYield: { spa: 2, spe: 1 },
    style: 'special', coverage: ['fire', 'psychic'], habitat: ['ruins'], rarity: 'rare',
    eggMoves: ['yurameku_hidama', 'akkanbee', 'hitodama_asobi', 'yumeiro_hikari', 'kagerou_yurashi'],
    dex: { category: 'まいびモンスター', height: 1.0, weight: 3.5, text: 'ふるい まつりの よるに あらわれて ひとばん じゅう まいおどる。 その ひを みた ものは つぎの まつりまで わすれられない。' },
    art: 'A small chibi floating spirit-flame fox creature: a round little body of pale violet will-o-wisp fire with a big head, large playful eyes and fluffy flame-tipped tail, a long rose-pink ribbon sash looping around it like a festival dancer, and two tiny bell-shaped violet flames floating beside its paws; no glow, no aura; violet, white and rose palette.',
    learnset: [[1, 'hoshi_no_kakera'], [20, 'obake_dama'], [28, 'tsukiakari_hou'], [34, 'hisohiso_sakusen'], [40, 'homura_ibuki'], [44, 'kokoro_oonami'], [48, 'shakunetsu_hou'], [52, 'tsukiyo_iyashi']],
  },
  {
    id: 'sunahayate', num: 387, name: 'スナハヤテ', types: ['ground', 'flying'], base: [90, 108, 85, 54, 86, 100],
    abilities: ['multiscale', 'sand_rush'], hidden: 'moxie', catchRate: 15, expYield: 270, growth: 'slow', evYield: { atk: 2, spe: 1 },
    style: 'physical', coverage: ['rock', 'steel'], habitat: ['sky'], rarity: 'rare',
    eggMoves: ['isami_mai', 'gake_kuzushi', 'sora_souji', 'guruguru_drill', 'dashinuki_attack'],
    dex: { category: 'すなかぜモンスター', height: 2.0, weight: 72.0, text: 'すなあらしの なかを ひとはばたきで かけぬける。 とおったあとには すなの みちが ながく のこる。' },
    art: 'A sleek sand-colored dragon-bird creature with long swept-back wings made of layered dune-like feathers, a streamlined head with a sharp ridged crest, swirling sand currents trailing from its long tail, keen amber eyes and strong taloned feet; desert ochre, sandstone and slate-blue palette; fast and aerodynamic.',
    learnset: [[1, 'hayate_gotoku'], [20, 'kirimomi_kuchibashi'], [24, 'suna_moguri'], [28, 'ooyure'], [34, 'ten_ni_noboru_mai'], [40, 'togari_iwa'], [44, 'kanazuchi_uchi'], [48, 'hayabusa_otoshi']],
  },
];

/** つわものの ID（図鑑番号順） */
export const TSUWAMONO_DEX: readonly string[] = TSUWAMONO_SPECIES_LIST.map((s) => s.id);
