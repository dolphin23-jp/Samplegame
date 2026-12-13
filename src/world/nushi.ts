/**
 * ぬし（シンボルで いる つよい 個体）と 伝説の 型。キーは マップの SymbolObj.flag。
 * - aura: 戦闘の はじめに あがる 能力ランク（「つよい オーラを まとっている！」）。ぬしは 1 つ、伝説は 3 つ。
 * - 持ち物は つかまえると そのまま ついてくる（ぬしを つかまえる ごほうび）。
 * - 特性を かかなければ かくれ特性（シンボルは かくれ特性で でてくる）。
 * レベルは マップの ほう（docs/WORLD.md §4: その場所の 控え +2〜+4、伝説は もうすこし 上）。
 */
import type { SymbolBuild } from './types';

export const NUSHI: Record<string, SymbolBuild> = {
  // コモレビむら の かかし（くさ/ゴースト）: やどりぎで けずって ゴーストで しとめる
  sym_henoheno: {
    aura: { spa: 1 }, item: 'bite_berry', nature: 'ひかえめ', evs: { hp: 85, spa: 85 },
    moves: ['yuurei_kaze', 'tsuyu_susuri', 'suitori_tane', 'furifuri_shippo'],
  },
  // ささやきの もり の おめん（いわ/エスパー）: ひかりの かべを はって じっくり
  sym_runemask: {
    aura: { spd: 1 }, item: 'long_clay', nature: 'ひかえめ', evs: { hp: 85, spa: 85 },
    moves: ['ishi_manazashi', 'yuragi_nenpa', 'nijiiro_tobari', 'guruguru_drill'],
  },
  // カネヤマこうざん の つるはし どり（いわ/ひこう）: わなを まいて すばやく つつく
  sym_tsuruhashigi: {
    aura: { atk: 1 }, item: 'endure_sash', nature: 'ようき', evs: { atk: 85, spe: 85 }, ability: 'sheer_force',
    moves: ['kirimomi_kuchibashi', 'ishikoro_nage', 'ukiishi_wana', 'tsurutsuru_migaki'],
  },
  // 5ばんすいどう の しま くじら（みず/くさ）: たいりょくで おしきる
  sym_shimakujira: {
    aura: { def: 1 }, item: 'moss', nature: 'ひかえめ', evs: { hp: 252, spa: 252, spd: 4 }, ability: 'regenerator',
    moves: ['oonami_zabun', 'nekko_suiage', 'reiki_beam', 'suitori_tane'],
  },
  // かざんの アジト の おく（ほのお/じめん）: ひでりの なかで あばれる
  sym_enzan: {
    aura: { atk: 1 }, item: 'kagerou_rock', nature: 'いじっぱり', evs: { hp: 252, atk: 252, def: 4 }, ability: 'drought',
    moves: ['hidaruma_tackle', 'ooyure', 'togari_iwa', 'igaiga_baramaki'],
  },
  // ユキミの はら の ぎんいろの しか（こおり/エスパー）: ゆきの なかの ふぶき
  sym_ginsetsu: {
    aura: { spd: 1 }, item: 'yukimuro_rock', nature: 'ひかえめ', evs: { hp: 4, spa: 252, spe: 252 }, ability: 'snow_warning',
    moves: ['yuki_ooarashi', 'kokoro_oonami', 'yumeiro_hikari', 'fukai_kokyuu'],
  },
  // ユキミの どうくつ の サル（こおり/かくとう）: ゆきを よんで ゆきかきで せんせい
  sym_fubukimashira: {
    aura: { atk: 1 }, item: 'power_band', nature: 'いじっぱり', evs: { hp: 252, atk: 252, def: 4 }, ability: 'slush_rush',
    moves: ['yukigumo_inori', 'hyouga_otoshi', 'zenryoku_randa', 'subayai_tsurara'],
  },
  // 7ばんすいどう の りゅう（みず/ドラゴン）: あまごいから すいすい
  sym_sea_route7: {
    aura: { spa: 1 }, item: 'amaoto_rock', nature: 'ひかえめ', evs: { hp: 4, spa: 252, spe: 252 }, ability: 'swift_swim',
    moves: ['amagumo_inori', 'suiryuu_hou', 'ryuu_todoroki', 'reiki_beam'],
  },
  // ツキミヤの もり の かがみの まもりて（はがね/フェアリー）: まいを まって なぐる
  sym_kagamimori: {
    aura: { def: 1 }, item: 'charm_fairy', nature: 'いじっぱり', evs: { hp: 252, atk: 252, def: 4 },
    moves: ['isami_mai', 'nagareboshi_punch', 'otenba_rush', 'hagane_dekopin'],
  },
  // つきの いせき の かね（はがね/ゴースト）: かたく まもって まどわす
  sym_ruins: {
    aura: { def: 1 }, item: 'spike_helmet', nature: 'わんぱく', evs: { hp: 252, def: 252, atk: 4 },
    moves: ['urameshi_konbou', 'nagareboshi_punch', 'madowashi_akari', 'kachikochi_body'],
  },
  // アマツシマ の そらの エイ（ひこう/エスパー）: こだわりメガネを おしつける
  sym_kumoei: {
    aura: { spe: 1 }, item: 'one_glasses', nature: 'おくびょう', evs: { hp: 4, spa: 252, spe: 252 },
    moves: ['torikaekko', 'kokoro_oonami', 'ookaze_uzu', 'ikazuchi_ya'],
  },
  // 伝説 アマカケル（ドラゴン/ひこう）: そらの おう。まいで たかまる
  sym_amakakeru: {
    aura: { atk: 1, def: 1, spe: 1 }, item: 'full_berry', nature: 'ようき', evs: { hp: 4, atk: 252, spe: 252 }, ability: 'sky_sovereign',
    moves: ['ten_ni_noboru_mai', 'hayabusa_otoshi', 'ryuu_tsumeato', 'biribiri_punch'],
  },
  sym_amakakeru_2: {
    aura: { atk: 1, def: 1, spe: 1 }, item: 'full_berry', nature: 'ようき', evs: { hp: 4, atk: 252, spe: 252 }, ability: 'sky_sovereign',
    moves: ['ten_ni_noboru_mai', 'hayabusa_otoshi', 'ryuu_tsumeato', 'biribiri_punch'],
  },
  // 伝説 ツチノミヤ（じめん/いわ）: すなあらしの なかの だいちの おう
  sym_tsuchinomiya: {
    aura: { atk: 1, def: 1, spd: 1 }, item: 'sunadokei_rock', nature: 'いじっぱり', evs: { hp: 252, atk: 252, def: 4 }, ability: 'sand_stream',
    moves: ['ooyure', 'togari_iwa', 'isami_mai', 'ukiishi_wana'],
  },
  // 伝説 カケハシ（エスパー/はがね）: てんの はしの まもりて
  sym_kakehashi: {
    aura: { spa: 1, spd: 1, spe: 1 }, item: 'moss', nature: 'ひかえめ', evs: { hp: 252, spa: 252, spe: 4 }, ability: 'rune_ward',
    moves: ['fukai_kokyuu', 'kokoro_oonami', 'giniro_beam', 'tsukiakari_hou'],
  },
};
