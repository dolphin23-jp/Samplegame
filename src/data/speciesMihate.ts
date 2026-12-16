/**
 * ミハテ地方（本編）の 新しい 種族と 地方の姿（docs/v2/MONSTERS.md）。P2 縦切りで つかう 20 種と その 系統。
 * - 新種の 全国番号は 151 から（MONSTERS §8.1。§2 の ならびの まま。とちゅうの 番号は まだ 作っていない 種族）
 * - 地方の姿は 別の id（<元の id>_mihate）。num は 元と おなじで、regionalOf・formName を もつ（§8.2）
 * - 姿の かわる 種族（ヒツジグモ・シオマチ）は forms に 姿を ならべる（1 つめが ふだんの 姿。game/forms.ts）
 * - 覚える技は 体験版と おなじく style と coverage から 自動で 作り、専用技などは learnsets.ts の EXTRA_V2 で 足す
 * - 生息地（habitat）は 体験版の 分類で いちばん 近いもの（エリアの id は マップの 出現表で きめる。§8.6）
 * 図鑑の 文は ひらがなと 空白（体験版と おなじ）。art は 絵を 作るときの 英語の 指示（ほかの 作品の 名前は 書かない）。
 */
import type { SpeciesData } from './schema';
import { MIHATE_SPECIES_ACT1 } from './speciesMihateAct1';
import { MIHATE_ACT2_SPECIES } from './speciesMihateAct2';
import { MIHATE_ACT3_SPECIES } from './speciesMihateAct3';

/** 地方の姿の 名前 */
const MIHATE_FORM = 'ミハテのすがた';

export const MIHATE_SPECIES_LIST: SpeciesData[] = [
  // ───────── 最初の 3 匹（ニイハリむらの 集会所）─────────
  {
    id: 'mebaku', num: 151, name: 'メバク', types: ['grass'], base: [50, 55, 58, 45, 52, 50],
    eggMoves: ['hozue_uchi', 'nebarigoshi', 'hohoemi_kaze', 'doronko_tackle'],
    abilities: ['overgrow'], hidden: 'thick_fat', catchRate: 45, expYield: 62, growth: 'medium_slow', evYield: { def: 1 },
    evo: [{ to: 'shidabaku', level: 16 }], style: 'physical', coverage: ['ground', 'normal'], habitat: ['beach'], rarity: 'special',
    dex: { category: 'こばくモンスター', height: 0.5, weight: 18.0, text: 'ゆめを たべると いう ばくの こども。 はなさきの わかばで つちの においを かぎわけ みちあんないを する。' },
    art: 'A small round tapir calf with cream-and-moss stripes like a melon, a short trunk ending in a curled leaf sprout, stubby legs and big sleepy eyes. Soft greens and cream; cute.',
  },
  {
    id: 'shidabaku', num: 152, name: 'シダバク', types: ['grass'], base: [65, 72, 78, 58, 70, 62],
    abilities: ['overgrow'], hidden: 'thick_fat', catchRate: 45, expYield: 142, growth: 'medium_slow', evYield: { atk: 1, def: 1 },
    evo: [{ to: 'kokeyama', level: 36 }], prevo: 'mebaku', style: 'physical', coverage: ['ground', 'normal'], habitat: ['beach'], rarity: 'special',
    dex: { category: 'しだのはらモンスター', height: 1.1, weight: 95.0, text: 'せなかの シダが にくらの かたちに そだつ。 まよった たびびとを せに のせて よるでも ふるい みちを たどって かえる。' },
    art: 'A stocky young tapir with fern fronds sprouting along its back like a mane, mossy stripes, a longer trunk with a leaf tip and a pack-saddle shaped bark plate. Fern green, brown and cream; cool.',
  },
  {
    id: 'kokeyama', num: 153, name: 'コケヤマ', types: ['grass', 'ground'], base: [112, 122, 116, 62, 83, 35],
    abilities: ['overgrow'], hidden: 'thick_fat', catchRate: 45, expYield: 265, growth: 'medium_slow', evYield: { atk: 2, def: 1 },
    prevo: 'shidabaku', style: 'physical', coverage: ['rock', 'normal', 'fighting'], habitat: ['beach'], rarity: 'special',
    eggMoves: ['suitori_tane', 'ukiishi_wana', 'taiboku_otoshi', 'dosshiri_press', 'isami_mai'],
    dex: { category: 'こけやまモンスター', height: 2.6, weight: 420.0, text: 'こけむした せなかに いしづみの みちしるべを のせて あるく。 とおった あとは ふみかためられ あたらしい みちに なる。' },
    art: 'A massive tapir whose back is a mossy hill carrying a stacked stone cairn and small trees, thick pillar legs with root-like toes, a trunk swinging a leafy tip. Moss green, earth brown and grey stone; majestic.',
  },
  {
    id: 'hikoro', num: 154, name: 'ヒコロ', types: ['fire'], base: [44, 58, 42, 56, 45, 65],
    eggMoves: ['kaen_kobushi', 'shinobiyori', 'ukete_kaeshi', 'hohoemi_kaze'],
    abilities: ['blaze'], hidden: 'atooi', catchRate: 45, expYield: 62, growth: 'medium_slow', evYield: { spe: 1 },
    evo: [{ to: 'susurou', level: 16 }], style: 'mixed', coverage: ['dark', 'normal'], habitat: ['beach'], rarity: 'special',
    dex: { category: 'けむりいぬモンスター', height: 0.4, weight: 9.0, text: 'しっぽの さきから ほそい けむりを あげる こおおかみ。 けむりの むきで かぜを よみ なかまに あいずする。' },
    art: 'A small grey-and-ember wolf pup with a curling tail that trails a thin wisp of smoke, ash-tipped ears and bright amber eyes. Ash grey and ember orange; cute.',
  },
  {
    id: 'susurou', num: 155, name: 'ススロウ', types: ['fire'], base: [58, 76, 55, 70, 58, 88],
    abilities: ['blaze'], hidden: 'atooi', catchRate: 45, expYield: 142, growth: 'medium_slow', evYield: { spe: 2 },
    evo: [{ to: 'noroshigami', level: 36 }], prevo: 'hikoro', style: 'mixed', coverage: ['dark', 'normal'], habitat: ['beach'], rarity: 'special',
    dex: { category: 'すすおおかみモンスター', height: 1.0, weight: 38.0, text: 'すすけた けなみの たてがみに のこりびを ためる。 えものの あしあとを なんにちでも おいかけて いく。' },
    art: 'A lean soot-grey wolf with a ruff of smouldering embers, smoke curling from its tail like a signal plume and dark paw prints that glow. Charcoal, ember orange and pale smoke; cool.',
  },
  {
    id: 'noroshigami', num: 156, name: 'ノロシガミ', types: ['fire', 'ghost'], base: [74, 88, 68, 118, 74, 108],
    abilities: ['blaze'], hidden: 'atooi', catchRate: 45, expYield: 265, growth: 'medium_slow', evYield: { atk: 1, spa: 1, spe: 1 },
    prevo: 'susurou', style: 'mixed', coverage: ['dark', 'fighting', 'ground'], habitat: ['beach'], rarity: 'special',
    eggMoves: ['hisohiso_sakusen', 'yurameku_hidama', 'sutezerifu', 'hitodama_asobi', 'sora_souji'],
    dex: { category: 'のろしモンスター', height: 1.9, weight: 110.0, text: 'たてがみから たつ けむりの はしらは とおい しまからも みえる。 まよいびとを いえまで おくりとどけると いう。' },
    art: 'A tall spectral wolf whose mane and tail rise as a pillar of signal smoke, a faint flame lantern hanging from its collar, eyes glowing gold through the haze. Charcoal, ember orange and ghostly lavender smoke; anime-cool.',
  },
  {
    id: 'hariko', num: 157, name: 'ハリコ', types: ['water'], base: [52, 50, 52, 56, 55, 45],
    eggMoves: ['subayai_tsurara', 'ryuusenpuu', 'kururin_turn', 'anshin_kane'],
    abilities: ['torrent'], hidden: 'slush_rush', catchRate: 45, expYield: 62, growth: 'medium_slow', evYield: { spa: 1 },
    evo: [{ to: 'namibari', level: 16 }], style: 'special', coverage: ['ice', 'normal'], habitat: ['beach'], rarity: 'special',
    dex: { category: 'つのくじらモンスター', height: 0.5, weight: 12.0, text: 'まだ みじかい らせんの つのは ねむっている ときも かならず きたの ほうを むいている。' },
    art: 'A chubby baby narwhal with a short spiralled tusk like a compass needle, a white belly, star-shaped freckles on its grey-blue back and tiny flippers. Ice blue, slate and white; cute.',
  },
  {
    id: 'namibari', num: 158, name: 'ナミバリ', types: ['water'], base: [68, 62, 66, 76, 70, 63],
    abilities: ['torrent'], hidden: 'slush_rush', catchRate: 45, expYield: 142, growth: 'medium_slow', evYield: { spa: 2 },
    evo: [{ to: 'kitaboshi', level: 36 }], prevo: 'hariko', style: 'special', coverage: ['ice', 'normal'], habitat: ['beach'], rarity: 'special',
    dex: { category: 'なみばりモンスター', height: 1.6, weight: 80.0, text: 'せなかの そばかすが せいざの かたちに ならぶ。 つのの さきが きらりと ひかった ほうがくには りくが ある。' },
    art: 'A sleek young narwhal with a longer spiral tusk that glints at the tip, freckles forming a constellation along its back, fins edged with frost. Slate blue, white and silver; cool.',
  },
  {
    id: 'kitaboshi', num: 159, name: 'キタボシ', types: ['water', 'ice'], base: [92, 92, 82, 116, 86, 62],
    abilities: ['torrent'], hidden: 'slush_rush', catchRate: 45, expYield: 265, growth: 'medium_slow', evYield: { spa: 3 },
    prevo: 'namibari', style: 'special', coverage: ['psychic', 'flying'], habitat: ['beach'], rarity: 'special',
    eggMoves: ['shimikomu_reiki', 'subayai_tsurara', 'kururin_turn', 'hitoyasumi', 'fukai_kokyuu'],
    dex: { category: 'きたぼしモンスター', height: 3.4, weight: 520.0, text: 'つのの さきに きたの ほしの ひかりを やどす。 きりの うみでも この つのだけは ほうがくを まちがえない。' },
    art: 'A great narwhal with a long spiral tusk tipped by a glowing north-star point, a back mapped with star freckles, ice-floe plates on its shoulders and a broad tail. Deep navy, ice white and a gold star; majestic.',
  },
  // ───────── 序盤の ふつうの 種族 ─────────
  {
    id: 'piichiku', num: 160, name: 'ピーチク', types: ['flying'], base: [40, 45, 38, 40, 37, 55],
    eggMoves: ['hane_tatamu', 'oiharai_koe', 'sora_souji'],
    abilities: ['early_bird', 'keen_eye'], hidden: 'hibarigoe', catchRate: 255, expYield: 50, growth: 'medium_slow', evYield: { spe: 1 },
    evo: [{ to: 'agehibari', level: 14 }], style: 'mixed', coverage: ['normal'], habitat: ['beach', 'field'], rarity: 'common',
    dex: { category: 'ひばりモンスター', height: 0.2, weight: 0.6, text: 'あさ いちばんに さえずりはじめる。 かいたくむらでは めざましの かわりに かわれている。' },
    art: 'A tiny brown-streaked skylark chick with a fluffy crest, a round body and a wide-open beak mid-chirp. Wheat brown, cream and a touch of sky blue; cute.',
  },
  {
    id: 'agehibari', num: 161, name: 'アゲヒバリ', types: ['flying'], base: [58, 68, 55, 60, 54, 95],
    abilities: ['early_bird', 'keen_eye'], hidden: 'hibarigoe', catchRate: 120, expYield: 122, growth: 'medium_slow', evYield: { spe: 2 },
    evo: [{ to: 'sorautai', level: 32 }], prevo: 'piichiku', style: 'mixed', coverage: ['normal'], habitat: ['field'], rarity: 'uncommon',
    dex: { category: 'あげひばりモンスター', height: 0.6, weight: 6.0, text: 'そらの いってんに とまって なきつづけ きゅうに くさむらへ おちるように おりて すを かくす。' },
    art: 'A slim skylark with a raised spiky crest and long wings held up as it hovers, streaked wheat-coloured plumage and a sky-blue throat patch. Wheat brown, cream and sky blue; cool.',
  },
  {
    id: 'sorautai', num: 162, name: 'ソラウタイ', types: ['flying'], base: [72, 62, 62, 112, 72, 125],
    abilities: ['early_bird', 'keen_eye'], hidden: 'hibarigoe', catchRate: 45, expYield: 230, growth: 'medium_slow', evYield: { spe: 3 },
    prevo: 'agehibari', style: 'mixed', coverage: ['normal', 'fairy'], habitat: ['sky'], rarity: 'rare',
    eggMoves: ['hibikiwataru_koe', 'hane_tatamu', 'sora_souji', 'soyokaze_march', 'hisohiso_sakusen'],
    dex: { category: 'そらうたいモンスター', height: 1.2, weight: 22.0, text: 'くもより たかく あがって うたう。 その こえが とどく ところは はれが つづくと いいつたえられる。' },
    art: 'A proud songbird with a tall crest shaped like a slender baton, long streaming tail feathers and sound-ripple patterns on its wings, singing high above the grassland. Wheat gold, cream and sky blue; majestic.',
  },
  {
    id: 'kayane', num: 163, name: 'カヤネ', types: ['normal'], base: [40, 50, 40, 35, 40, 75],
    eggMoves: ['bikkuri_pachin', 'gabutto_hitokami', 'oiharai_koe'],
    abilities: ['run_away', 'technician'], hidden: 'sap_sipper', catchRate: 255, expYield: 52, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'hozumi', level: 22 }], style: 'physical', coverage: ['grass'], habitat: ['field'], rarity: 'common',
    dex: { category: 'かやねずみモンスター', height: 0.2, weight: 0.4, text: 'かやの はを あんだ まるい すを せおって はしる。 すの なかには ひろった たねが ぎっしり。' },
    art: 'A tiny harvest mouse with a long gripping tail curled around a grass stem, round ears and a woven grass-ball nest on its back. Straw orange and cream; cute.',
  },
  {
    id: 'hozumi', num: 164, name: 'ホヅミ', types: ['normal', 'grass'], base: [66, 108, 60, 48, 70, 133],
    abilities: ['run_away', 'technician'], hidden: 'sap_sipper', catchRate: 90, expYield: 170, growth: 'medium_fast', evYield: { spe: 2 },
    prevo: 'kayane', style: 'physical', coverage: ['dark', 'ground'], habitat: ['field'], rarity: 'uncommon',
    eggMoves: ['bikkuri_pachin', 'tane_tsubute', 'subashiko_attack', 'hirahira_gaeri', 'isami_mai'],
    dex: { category: 'ほずみモンスター', height: 0.7, weight: 7.0, text: 'たてがみは みのった いなほ。 あきの だいそうげんを かぜより はやく かけ ほなみに まぎれて きえる。' },
    art: 'A nimble field mouse with a mane of golden rice ears, a long tail ending in a tassel of grain, carrying a sickle-shaped leaf on its back. Golden straw, warm brown and green; cool.',
  },
  {
    id: 'mizugomori', num: 165, name: 'ミズゴモリ', types: ['bug', 'water'], base: [40, 35, 55, 45, 50, 40],
    abilities: ['shield_dust', 'compound_eyes'], hidden: 'tinted_lens', catchRate: 230, expYield: 54, growth: 'medium_fast', evYield: { def: 1 },
    // Lv18 いじょうで、ゆうがたか よるに レベルアップ
    evo: [{ to: 'yuukage', level: 18, time: ['evening', 'night'] }], style: 'special', coverage: ['water'], habitat: ['river'], rarity: 'common',
    dex: { category: 'みずごもりモンスター', height: 0.3, weight: 0.8, text: 'かわぞこの いしに しがみついて なんねんも くらす。 ゆうやけの ひにだけ みなもへ うかんでくる。' },
    art: 'A small aquatic nymph with three feathery tail filaments, leaf-like gills along its sides and big glossy eyes, clinging to a pebble. Pond green, amber and clear blue; cute.',
  },
  {
    id: 'yuukage', num: 166, name: 'ユウカゲ', types: ['bug', 'flying'], base: [54, 42, 50, 116, 86, 142],
    abilities: ['skill_link', 'compound_eyes'], hidden: 'tinted_lens', catchRate: 90, expYield: 170, growth: 'medium_fast', evYield: { spa: 1, spe: 1 },
    prevo: 'mizugomori', style: 'special', coverage: ['water', 'psychic'], habitat: ['river', 'field'], rarity: 'uncommon',
    eggMoves: ['habataki_mai', 'hirahira_gaeri', 'sora_souji', 'nebaneba_ami', 'hane_tatamu'],
    dex: { category: 'かげろうモンスター', height: 0.6, weight: 0.3, text: 'ゆうぐれの みずべで むれに なって まう。 よあけには すがたを けし つぎの ゆうがたに また あらわれる。' },
    art: 'A delicate mayfly with four translucent sunset-tinted wings, three long trailing tail threads and a slender glowing body, dancing in evening light. Amber, rose and violet dusk; elegant.',
  },
  {
    id: 'hashiriko', num: 167, name: 'ハシリコ', types: ['bug'], base: [40, 60, 40, 30, 40, 80],
    eggMoves: ['hari_ame', 'batten_giri', 'yurayura_kousen'],
    abilities: ['run_away', 'hustle'], hidden: 'tough_claws', catchRate: 230, expYield: 56, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'sakigake', level: 24 }], style: 'physical', coverage: ['ground'], habitat: ['field'], rarity: 'common',
    dex: { category: 'みちあんないモンスター', height: 0.2, weight: 0.5, text: 'ひとの すこし さきを はしっては ふりかえる。 ついていくと なぜか ちかみちに でる。' },
    art: 'A small metallic beetle with long legs, big curved jaws and iridescent spots, posed mid-dash and glancing back over its shoulder. Metallic green, red and gold spots; cute.',
  },
  {
    id: 'sakigake', num: 168, name: 'サキガケ', types: ['bug', 'steel'], base: [72, 116, 70, 38, 61, 138],
    abilities: ['run_away', 'hustle'], hidden: 'tough_claws', catchRate: 60, expYield: 175, growth: 'medium_fast', evYield: { atk: 1, spe: 1 },
    prevo: 'hashiriko', style: 'physical', coverage: ['rock', 'dark'], habitat: ['mountain'], rarity: 'uncommon',
    eggMoves: ['hagane_dekopin', 'hirahira_gaeri', 'isami_mai', 'mochimono_otoshi'],
    dex: { category: 'さきがけモンスター', height: 0.9, weight: 18.0, text: 'だれよりも さきに あたらしい とちへ ふみこむ。 サキガケの とおった みちは くずれないと いわれる。' },
    art: 'A swift armoured beetle with sickle jaws, long sprinting legs, iridescent shell bands, always one step ahead on the road. Metallic green, crimson and gold; cool.',
  },
  {
    id: 'hanekoma', num: 169, name: 'ハネコマ', types: ['normal'], base: [50, 60, 45, 30, 40, 75],
    eggMoves: ['tsuntsun_rush', 'kirakira_kick', 'anshin_kane'],
    abilities: ['run_away', 'mure_no_kizuna'], hidden: 'reckless', catchRate: 190, expYield: 58, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'ashinami', level: 30 }], style: 'physical', coverage: ['ground'], habitat: ['field'], rarity: 'common',
    dex: { category: 'こうまモンスター', height: 0.9, weight: 45.0, text: 'うまれて はんにちで はしりだす。 むれの まんなかに いれば どんな あらしの よるも へいき。' },
    art: 'A leggy wild foal with a short wind-tossed mane, a star on its forehead and a fluffy tail, bucking playfully. Chestnut, cream and a green scarf-like mane; cute.',
  },
  {
    id: 'ashinami', num: 170, name: 'アシナミ', types: ['normal'], base: [76, 112, 72, 42, 63, 145],
    abilities: ['run_away', 'mure_no_kizuna'], hidden: 'reckless', catchRate: 45, expYield: 225, growth: 'medium_fast', evYield: { atk: 1, spe: 1 },
    prevo: 'hanekoma', style: 'physical', coverage: ['ground', 'fighting', 'dark'], habitat: ['field'], rarity: 'uncommon',
    eggMoves: ['masshigura', 'hayate_gotoku', 'hirahira_gaeri', 'bikkuri_pachin', 'isami_mai'],
    dex: { category: 'のうまモンスター', height: 1.8, weight: 420.0, text: 'むれ ぜんたいが あしなみを そろえて かける。 じなりのような あしおとは とおくの まちまで とどく。' },
    art: 'A powerful wild horse with a long mane that ripples like wind over grass, a white stripe down its face and a braided tail, galloping. Chestnut, cream and a grass-green mane; cool.',
  },
  // ───────── 姿の かわる 種族（戦闘の とちゅうでは かわらない）─────────
  {
    // 持ち物の 姿（つぼ・かぶと・さんご・びん）は 道具が できてから（P2 は かいがらの すがた だけ）
    id: 'yadomochi', num: 171, name: 'ヤドモチ', types: ['water'], base: [84, 72, 142, 42, 80, 25],
    abilities: ['sumikae', 'unaware'], hidden: 'sturdy', catchRate: 120, expYield: 165, growth: 'medium_fast', evYield: { def: 2 },
    evo: [{ to: 'yadotsukasa', item: 'dawn_stone', campaign: 'mihate' }], style: 'defensive', coverage: ['normal', 'ground'], habitat: ['beach'], rarity: 'uncommon',
    eggMoves: ['dosshiri_press', 'hitoyasumi', 'hiebie_kiri', 'kururin_turn', 'moudoku_shizuku'],
    dex: { category: 'やどかりモンスター', height: 0.4, weight: 9.0, text: 'きに いった ものを いえに する。 いえを かえる たびに せいかくまで すこし かわる。' },
    art: 'A hermit crab with one big and one small claw peeking from a spiral seashell, beady stalk eyes and a curious pose. Sand beige, coral orange and sea teal; cute.',
  },
  {
    id: 'hitsujigumo', num: 172, name: 'ヒツジグモ', types: ['normal', 'flying'], base: [88, 42, 82, 95, 95, 58],
    abilities: ['kumogawari'], hidden: 'thick_fat', catchRate: 75, expYield: 175, growth: 'medium_fast', evYield: { spa: 1, spd: 1 },
    style: 'special', coverage: ['water', 'fire', 'ice', 'electric'], habitat: ['field', 'sky'], rarity: 'rare',
    eggMoves: ['soramoyou_ball', 'hane_tatamu', 'sora_souji', 'soyokaze_march', 'anshin_kane'],
    dex: { category: 'ひつじぐもモンスター', height: 1.0, weight: 0.9, text: 'そらの いろを けに ためこむ。 さいごに あびた てんきの すがたで つぎの てんきまで すごす。' },
    art: 'A fluffy sheep made of a cumulus cloud with curled ram horns and tiny hooves dangling beneath, drifting in the air; its fleece takes on the colours of the sky. White and sky blue; cute.',
    // フィールドの 天気で 姿が かわる（くもがわり）。天気の ない ところでは 最後の 姿の まま
    forms: [
      { key: 'aozora', name: 'あおぞらのすがた', trigger: 'fieldWeather', weather: ['clear', 'cloudy', 'aurora'] },
      { key: 'hizakari', name: 'ひざかりのすがた', trigger: 'fieldWeather', weather: ['sun'], types: ['fire', 'flying'], sprite: 'hitsujigumo_hizakari',
        art: 'fleece glowing warm orange like a sunset cloud, sun-shaped golden horns' },
      { key: 'kosame', name: 'こさめのすがた', trigger: 'fieldWeather', weather: ['rain', 'storm'], types: ['water', 'flying'], sprite: 'hitsujigumo_kosame',
        art: 'dark grey rain-cloud fleece dripping raindrops, blue horns' },
      { key: 'sunabokori', name: 'すなぼこりのすがた', trigger: 'fieldWeather', weather: ['sand'], types: ['ground', 'flying'], sprite: 'hitsujigumo_sunabokori',
        art: 'dusty ochre fleece swirling with sand, brown horns' },
      { key: 'yukimoyoi', name: 'ゆきもよいのすがた', trigger: 'fieldWeather', weather: ['snow', 'blizzard'], types: ['ice', 'flying'], sprite: 'hitsujigumo_yukimoyoi',
        art: 'pale blue-white fleece shedding snowflakes, icy horns' },
      { key: 'asagiri', name: 'あさぎりのすがた', trigger: 'fieldWeather', weather: ['fog'], types: ['fairy', 'flying'], sprite: 'hitsujigumo_asagiri',
        art: 'thin misty lilac fleece fading at the edges, pearl horns' },
    ],
  },
  {
    id: 'shiomachi', num: 173, name: 'シオマチ', types: ['water', 'fighting'], base: [80, 118, 64, 44, 62, 112],
    abilities: ['shiodoki'], hidden: 'guts', catchRate: 150, expYield: 170, growth: 'medium_fast', evYield: { atk: 2 },
    style: 'physical', coverage: ['ground', 'rock'], habitat: ['beach', 'river'], rarity: 'common',
    eggMoves: ['shibuki_dash', 'shunkan_jab', 'kururin_turn', 'isami_mai', 'bikkuri_pachin'],
    dex: { category: 'むつごろうモンスター', height: 0.7, weight: 14.0, text: 'しおが ひくのを まって ひがたで とっくみあう。 かった ほうが むなびれを はたのように たてる。' },
    art: 'A muscular mudskipper with bulging eyes on top of its head, strong pectoral fins like arms in a wrestling stance and a dorsal fin raised like a flag. Mud brown, teal spots and an orange fin; cute.',
    // 潮で 姿が かわる（しおどき）。潮の ある エリアで 出会う・戦闘を はじめる ときに その 潮の 姿
    forms: [
      { key: 'michishio', name: 'みちしおのすがた', trigger: 'tide', tide: 'high' },
      { key: 'hikishio', name: 'ひきしおのすがた', trigger: 'tide', tide: 'low', types: ['ground', 'fighting'], base: [80, 120, 106, 44, 78, 52], sprite: 'shiomachi_hikishio',
        art: 'mud-caked skin, fins folded like arms on the mudflat, dorsal flag lowered; darker mud brown' },
    ],
  },
  // ───────── エリアの 系統 ─────────
  {
    id: 'komai', num: 175, name: 'コマイ', types: ['poison'], base: [50, 35, 45, 65, 60, 45],
    abilities: ['doku_no_hanabira', 'own_tempo'], hidden: 'competitive', catchRate: 190, expYield: 58, growth: 'medium_fast', evYield: { spa: 1 },
    // Lv28 いじょうで、あさに レベルアップ
    evo: [{ to: 'bugakuhime', level: 28, time: ['morning'] }], style: 'special', coverage: ['fairy', 'grass'], habitat: ['river'], rarity: 'common',
    dex: { category: 'とりかぶとモンスター', height: 0.4, weight: 3.0, text: 'はなの ぼうしを かぶって あさつゆの うえで まう。 ぼうしに さわると てが しびれる。' },
    art: 'A small purple flower sprite shaped like a monkshood bloom, the hooded petal worn as a tall dancer hat, leaf sleeves held out in a pose. Violet and deep green; cute.',
  },
  {
    id: 'bugakuhime', num: 176, name: 'ブガクヒメ', types: ['poison', 'fairy'], base: [74, 44, 72, 122, 102, 96],
    abilities: ['doku_no_hanabira', 'own_tempo'], hidden: 'competitive', catchRate: 45, expYield: 225, growth: 'medium_fast', evYield: { spa: 2 },
    prevo: 'komai', style: 'special', coverage: ['grass', 'psychic'], habitat: ['river'], rarity: 'rare',
    eggMoves: ['doku_togemaki', 'tsukiyo_iyashi', 'mouichido', 'hisohiso_sakusen', 'kuroi_kiri_dama'],
    dex: { category: 'ぶがくモンスター', height: 1.4, weight: 12.0, text: 'あさぎりの なかで ひとりで まう。 そでから ちる かふんは くすりにも どくにも なる。' },
    art: 'A graceful dancer whose body is a tall cluster of violet monkshood blooms, a petal hood like a crested court headdress, flowing leaf sleeves trailing pollen. Violet, indigo and gold trim; elegant.',
  },
  {
    id: 'zazenbo', num: 177, name: 'ザゼンボ', types: ['grass'], base: [60, 45, 60, 55, 60, 20],
    abilities: ['hatsunetsu', 'inner_focus'], hidden: 'own_tempo', catchRate: 190, expYield: 58, growth: 'medium_slow', evYield: { spd: 1 },
    evo: [{ to: 'gokousou', level: 32 }], style: 'special', coverage: ['fire'], habitat: ['river', 'snow'], rarity: 'common',
    dex: { category: 'ざぜんモンスター', height: 0.4, weight: 6.0, text: 'ずきんのような はの なかで すわったまま うごかない。 その まわりだけ ゆきが とけている。' },
    art: 'A squat plant creature sitting cross-legged inside a hooded maroon spathe like a robe, a knobbly yellow spadix head and faint warm steam rising. Maroon, mustard and moss green; cute.',
  },
  {
    id: 'gokousou', num: 178, name: 'ゴコウソウ', types: ['grass', 'fire'], base: [108, 52, 95, 122, 108, 30],
    abilities: ['hatsunetsu', 'inner_focus'], hidden: 'drought', catchRate: 45, expYield: 225, growth: 'medium_slow', evYield: { spd: 2 },
    prevo: 'zazenbo', style: 'special', coverage: ['ground', 'psychic'], habitat: ['river', 'snow'], rarity: 'uncommon',
    eggMoves: ['hidamari_hou', 'hinata_gochisou', 'suitori_tane', 'sakasama_heya', 'yurameku_hidama'],
    dex: { category: 'ごこうモンスター', height: 1.5, weight: 60.0, text: 'からだの ねつで ごこうのように ひかる。 ふゆの たびびとは この そばで さむい よるを こす。' },
    art: 'A large meditating plant wrapped in a glowing maroon spathe hood shaped like a halo, its spadix glowing like a coal, a faint warm glow around it. Maroon, ember orange and moss green; serene.',
  },
  {
    id: 'kazaguru', num: 179, name: 'カザグル', types: ['electric'], base: [45, 35, 45, 60, 45, 60],
    eggMoves: ['tsumujikaze', 'kiikii_oto', 'inazuma_niwa'],
    abilities: ['static', 'mawaridasu'], hidden: 'lightning_rod', catchRate: 190, expYield: 56, growth: 'medium_fast', evYield: { spa: 1 },
    evo: [{ to: 'fuusha', level: 30 }], style: 'special', coverage: ['flying', 'normal'], habitat: ['field'], rarity: 'common',
    dex: { category: 'かざぐるまモンスター', height: 0.5, weight: 2.0, text: 'かぜを うけて あたまの はねを まわすと からだに でんきが たまる。 むふうの ひは しょんぼり している。' },
    art: 'A little pinwheel creature with four paper vanes for a head and a stick-like body with tiny feet, sparks crackling as the vanes spin. Red, yellow and white paper colours; cute.',
  },
  {
    id: 'fuusha', num: 180, name: 'フウシャ', types: ['electric', 'steel'], base: [68, 45, 78, 118, 78, 113],
    abilities: ['static', 'mawaridasu'], hidden: 'lightning_rod', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { spa: 2 },
    prevo: 'kazaguru', style: 'special', coverage: ['flying', 'steel'], habitat: ['field', 'sky'], rarity: 'uncommon',
    eggMoves: ['inazuma_gaeri', 'ookaze_uzu', 'sora_souji', 'soyokaze_march', 'kagami_tobari'],
    dex: { category: 'ふうしゃモンスター', height: 2.4, weight: 65.0, text: 'おおきな ほぐるまを まわして らいうんを よぶ。 こなひきごやに すみつく ことも ある。' },
    art: 'A tall windmill-like creature with a sail-wheel crown that spins and crackles with electricity, an iron-lattice body with gear joints and wing-shaped canvas sails. Weathered white, iron grey, brick red and electric yellow; cool.',
  },
  {
    id: 'tobiko', num: 213, name: 'トビコ', types: ['water'], base: [40, 45, 40, 45, 40, 70],
    eggMoves: ['subayai_tsurara', 'hane_tatamu', 'shiofuki'],
    abilities: ['swift_swim', 'keen_eye'], hidden: 'run_away', catchRate: 255, expYield: 52, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'namitobi', level: 26 }], style: 'physical', coverage: ['flying'], habitat: ['sea'], rarity: 'common',
    dex: { category: 'とびうおモンスター', height: 0.3, weight: 0.6, text: 'なみの うえを はねて ふねを おいかける。 むれで とぶと かいめんに ぎんいろの はしが できる。' },
    art: 'A tiny flying fish with oversized wing-like pectoral fins, a silver body and bright orange roe-bead eyes, caught mid-leap. Silver blue and orange; cute.',
  },
  {
    id: 'namitobi', num: 214, name: 'ナミトビ', types: ['water', 'flying'], base: [62, 114, 58, 58, 68, 135],
    abilities: ['swift_swim', 'keen_eye'], hidden: 'adaptability', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { spe: 2 },
    prevo: 'tobiko', style: 'physical', coverage: ['flying', 'ice'], habitat: ['sea'], rarity: 'uncommon',
    eggMoves: ['kururin_turn', 'shibuki_dash', 'hayabusa_otoshi', 'isami_mai', 'hane_tatamu'],
    dex: { category: 'なみとびモンスター', height: 1.1, weight: 12.0, text: 'ひろげた むなびれで なみから なみへ なんびゃくメートルも かっくうする。 そくずせんの せんどうやく。' },
    art: 'A sleek flying fish with huge glider fins spread like wings, a streamlined blue-silver body and a forked tail, gliding low. Silver, deep blue and orange; cool.',
  },
  // ───────── ミハテのすがた（地方の姿。num は 元と おなじ）─────────
  {
    id: 'sansho_mihate', num: 62, name: 'サンショ', regionalOf: 'sansho', formName: MIHATE_FORM, types: ['poison', 'water'], base: [60, 45, 55, 50, 45, 30],
    abilities: ['akahara', 'hydration'], hidden: 'regenerator', catchRate: 190, expYield: 56, growth: 'medium_fast', evYield: { hp: 1 },
    evo: [{ to: 'hanzaki_mihate', level: 30 }], style: 'special', coverage: ['ground'], habitat: ['river'], rarity: 'common',
    dex: { category: 'さんしょううおモンスター', height: 0.5, weight: 6.0, text: 'おなかが もえるように あかい。 しつげんの どくの みずでも へいきで くらしている。' },
    art: 'A small newt-like salamander with a jet-black back and a flaming red-orange belly, frilly gills and bright yellow eyes. Black, red-orange and yellow; cute.',
  },
  {
    id: 'hanzaki_mihate', num: 63, name: 'ハンザキ', regionalOf: 'hanzaki', formName: MIHATE_FORM, types: ['poison', 'water'], base: [112, 65, 98, 92, 93, 35],
    abilities: ['akahara', 'rain_dish'], hidden: 'regenerator', catchRate: 45, expYield: 225, growth: 'medium_fast', evYield: { hp: 2 },
    prevo: 'sansho_mihate', style: 'special', coverage: ['ground', 'dark'], habitat: ['river'], rarity: 'rare',
    eggMoves: ['hitoyasumi', 'doku_togemaki', 'kuroi_kiri_dama', 'hiebie_kiri', 'kururin_turn'],
    dex: { category: 'ぬまのぬしモンスター', height: 1.6, weight: 120.0, text: 'しつげんの ぬし。 あかい おなかを みせつけると どんな あいても だまって みちを ゆずる。' },
    art: 'A huge flat salamander with a black warty back, a vivid red underside shown as a warning, and a wide frowning mouth. Black, red-orange and mossy green; cool.',
  },
  {
    id: 'yagori_mihate', num: 64, name: 'ヤゴリ', regionalOf: 'yagori', formName: MIHATE_FORM, types: ['bug', 'poison'], base: [50, 60, 50, 40, 45, 35],
    abilities: ['swift_swim', 'poison_point'], hidden: 'dokunuma', catchRate: 190, expYield: 55, growth: 'medium_slow', evYield: { atk: 1 },
    evo: [{ to: 'tonboryu_mihate', level: 30 }], style: 'physical', coverage: ['water'], habitat: ['river'], rarity: 'common',
    dex: { category: 'やごモンスター', height: 0.3, weight: 1.6, text: 'しつげんの どくの どろに もぐって そだつ。 のびる あごの さきに するどい どくが ある。' },
    art: 'A dragonfly nymph with a purple-banded body, an extendable hooked lower jaw dripping toxin and stubby wing buds. Murky purple, olive and yellow; cute.',
  },
  {
    id: 'tonboryu_mihate', num: 65, name: 'トンボリュウ', regionalOf: 'tonboryu', formName: MIHATE_FORM, types: ['poison', 'dragon'], base: [76, 68, 78, 118, 78, 87],
    abilities: ['swift_swim', 'poison_point'], hidden: 'dokunuma', catchRate: 45, expYield: 225, growth: 'medium_slow', evYield: { atk: 1, spe: 1 },
    prevo: 'yagori_mihate', style: 'mixed', coverage: ['bug', 'water'], habitat: ['river'], rarity: 'rare',
    eggMoves: ['doku_togemaki', 'jiwajiwa_dokueki', 'hirahira_gaeri', 'ryuu_todoroki', 'hisohiso_sakusen'],
    dex: { category: 'とんぼりゅうモンスター', height: 1.8, weight: 30.0, text: 'どくの きりを はねで おこして とぶ。 どくの しるべもりの きりふだとも いわれている。' },
    art: 'A dragon-like dragonfly with four violet wings veined in toxic green, a long segmented tail with a stinger-like tip and a horned head. Violet, toxic green and black; cool.',
  },
  {
    id: 'itomaki_mihate', num: 43, name: 'イトマキ', regionalOf: 'itomaki', formName: MIHATE_FORM, types: ['bug', 'flying'], base: [45, 50, 45, 45, 40, 60],
    abilities: ['swarm', 'keen_eye'], hidden: 'technician', catchRate: 200, expYield: 54, growth: 'medium_fast', evYield: { spe: 1 },
    evo: [{ to: 'ayatori_mihate', level: 24 }], style: 'physical', coverage: ['normal'], habitat: ['field'], rarity: 'common',
    dex: { category: 'いとまきモンスター', height: 0.2, weight: 0.6, text: 'いとを たこのように かぜに ながして そらを たびする。 あさの だいそうげんは いとで ひかる。' },
    art: 'A small fuzzy spider holding up a silk thread like a kite string, floating on the breeze, with a thread-spool pattern on its back. Straw yellow, white and brown; cute.',
  },
  {
    id: 'ayatori_mihate', num: 44, name: 'アヤトリ', regionalOf: 'ayatori', formName: MIHATE_FORM, types: ['bug', 'flying'], base: [68, 108, 66, 102, 46, 120],
    abilities: ['swarm', 'keen_eye'], hidden: 'technician', catchRate: 45, expYield: 220, growth: 'medium_fast', evYield: { spe: 2 },
    prevo: 'itomaki_mihate', style: 'mixed', coverage: ['normal', 'fighting'], habitat: ['field', 'sky'], rarity: 'uncommon',
    eggMoves: ['hirahira_gaeri', 'sora_circus', 'nebaneba_ami', 'sora_souji', 'habataki_mai'],
    dex: { category: 'あやとりモンスター', height: 1.0, weight: 14.0, text: 'いとで あんだ おおきな ほを ひろげて かぜの みちを なんにちも とびつづける。' },
    art: 'A long-legged spider riding a large sail woven from silk threads in string-figure patterns, legs spread like rigging. Straw gold, white and brown; cool.',
  },
  // ───────── 第 1 幕と なかほど（speciesMihateAct1.ts）─────────
  ...MIHATE_SPECIES_ACT1,
  // 第 2 幕（砂の海・雪の森・地底の洞窟都市）
  ...MIHATE_ACT2_SPECIES,
  // 第 3 幕と クリア後（霧の群島・天のふち高地・消された島・うつろいの遺跡・伝説と幻）
  ...MIHATE_ACT3_SPECIES,
];
