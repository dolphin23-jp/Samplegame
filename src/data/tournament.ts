/**
 * PWT 型「オールスターとうぎじょう」データ（3 階級カップ × 各 8 名 = 全 24 名の本気 Lv50 構築）。
 *  - ソラツギ杯（12BP）: ソラツギの 8 人の しれんの ぬし
 *  - ミハテ杯（18BP）: ミハテの 8 人の しるべもり
 *  - チャンピオンズ杯（30BP）: してん 4 名＋ソラネ＋ミカゼ＋クガ＋ウスズミ（最高難度）
 * 全員シングル（3 匹）・ダブル（4 匹）両対応。新持ち物 17 種・ダブル新技 8 種・トコハル新種族も積極的に採用。
 */
import type { FacilitySet } from './facility';
import type { RibbonId } from '../game/ribbons';

export type CupId = 'soratsugi' | 'mihate' | 'champions';

export interface TournamentEntrant {
  id: string;
  name: string;
  cls: string;
  sprite: string;
  bgm: string;
  ai: 2 | 3;
  /** トーナメント表に表示する戦術ヒント */
  hint: string;
  /** 対戦前のひとこと */
  quote: string;
  /** 勝利後のひとこと */
  winQuote: string;
  single: readonly [FacilitySet, FacilitySet, FacilitySet];
  double: readonly [FacilitySet, FacilitySet, FacilitySet, FacilitySet];
}

export interface CupDef {
  id: CupId;
  name: string;
  subtitle: string;
  bpReward: number;
  ribbon: RibbonId;
  entrants: readonly TournamentEntrant[];
}

const S = (
  species: string,
  ability: string,
  item: string,
  nature: string,
  ev: FacilitySet['ev'],
  moves: string[],
): FacilitySet => ({ tier: 5, species, ability, item, nature, ev, moves });

// ============================================================ ソラツギ杯（8 人の しれんの ぬし）
const SORATSUGI_ENTRANTS: readonly TournamentEntrant[] = [
  {
    id: 'pwt_hayate', name: 'ハヤテ', cls: 'しれんの ぬし', sprite: 'hayate', bgm: 'leader_battle', ai: 3,
    hint: 'ひこう・おいかぜ 高速展開',
    quote: 'かぜに のった れんけい、 ついて こられるかな！',
    winQuote: 'おみごと！ きみの かぜの ほうが はやかったよ！',
    single: [
      S('kazamidori', 'gale_wings', 'heavy_boots', 'ようき', 'AS', ['hayabusa_otoshi', 'hayate_gotoku', 'hane_tatamu', 'isami_mai']),
      S('kazechidori', 'wind_keeper', 'eject_button', 'おくびょう', 'CS', ['soyokaze_march', 'inazuma_gaeri', 'kazamuki_gaeshi', 'ookaze_uzu']),
      S('kazebukuro', 'aerilate', 'one_scarf', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'kogarashi_yaiba']),
    ],
    double: [
      S('kazechidori', 'wind_keeper', 'endure_sash', 'おくびょう', 'CS', ['soyokaze_march', 'inazuma_gaeri', 'kazamuki_gaeshi', 'gacchiri_guard']),
      S('kazebukuro', 'aerilate', 'throat_spray', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'gacchiri_guard']),
      S('kazeori', 'wind_keeper', 'resist_ice', 'おくびょう', 'CS', ['soyokaze_march', 'inochi_shizuku', 'tsukiakari_hou', 'gacchiri_guard']),
      S('kazamidori', 'gale_wings', 'heavy_boots', 'ようき', 'AS', ['hayabusa_otoshi', 'hayawaza_guard', 'renkei_attack', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_hotaru', name: 'ホタル', cls: 'しれんの ぬし', sprite: 'hotaru', bgm: 'leader_battle', ai: 3,
    hint: 'むし・おすそわけ＆交代サイクル',
    quote: 'むしたちの ひかりの れんけい、 みせてあげる！',
    winQuote: 'うわぁ、 すごい！ むしたちも よろこんでるよ！',
    single: [
      S('tonboryu', 'compound_eyes', 'one_scarf', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tsumeato', 'hirahira_gaeri', 'sora_circus']),
      S('kagariga', 'star_charge', 'heavy_boots', 'おくびょう', 'CS', ['hinoko_bashiri', 'shakunetsu_hou', 'bunbun_chorus', 'habataki_mai']),
      S('kamakaze', 'molt_escape', 'endure_sash', 'ようき', 'AS', ['nukegara_gaeri', 'kamikuiba', 'kogarashi_yaiba', 'isami_mai']),
    ],
    double: [
      S('kagariga', 'star_charge', 'throat_spray', 'おくびょう', 'CS', ['bunbun_chorus', 'osusowake_dama', 'shakunetsu_hou', 'gacchiri_guard']),
      S('kamakaze', 'molt_escape', 'endure_sash', 'ようき', 'AS', ['hayawaza_guard', 'renkei_attack', 'nukegara_gaeri', 'gacchiri_guard']),
      S('hanayomi', 'second_bloom', 'resist_fire', 'ひかえめ', 'HC', ['osusowake_dama', 'komorebi_dama', 'kokoro_oonami', 'gacchiri_guard']),
      S('tonboryu', 'compound_eyes', 'clear_amulet', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tsumeato', 'renkei_attack', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_tetsuji', name: 'テツジ', cls: 'しれんの ぬし', sprite: 'tetsuji', bgm: 'leader_battle', ai: 3,
    hint: 'いわ・はがね トリル重装甲',
    quote: 'いわのように かたい まもり、 うちくだけるか！',
    winQuote: 'ガハハ！ みごとな ぶちぬきっぷり だったぞ！',
    single: [
      S('raiseki', 'rock_head', 'spike_helmet', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'raikou_tosshin', 'ooyure', 'shibire_nami']),
      S('kanamori', 'iron_core', 'moss', 'わんぱく', 'HB', ['dosshiri_press', 'ooyure', 'tetsudaku_yari', 'gacchiri_guard']),
      S('oobora', 'mega_launcher', 'wise_glasses', 'ひかえめ', 'HC', ['touki_hadou', 'hibikiwataru_koe', 'houseki_beam', 'okure_uchi']),
    ],
    double: [
      S('sekihime', 'stone_memory', 'mental_herb', 'のんき', 'HB', ['sakasama_heya', 'bashogae', 'ishibotoke_noroi', 'gacchiri_guard']),
      S('kanamori', 'iron_core', 'iron_ball', 'のんき', 'HB', ['matomete_guard', 'dosshiri_press', 'ooyure', 'gacchiri_guard']),
      S('raiseki', 'rock_head', 'room_service', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'raikou_tosshin', 'ooyure', 'gacchiri_guard']),
      S('oobora', 'mega_launcher', 'resist_fighting', 'れいせい', 'HC', ['touki_hadou', 'hibikiwataru_koe', 'houseki_beam', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_raika', name: 'ライカ', cls: 'しれんの ぬし', sprite: 'raika', bgm: 'leader_battle', ai: 3,
    hint: 'でんき・高速ボルトチェンジ軸',
    quote: 'ビリッと くる しょうぶを はじめようぜ！',
    winQuote: 'しびれたぜ！ きみの センス、 さいこうだな！',
    single: [
      S('raiun', 'levitate', 'one_scarf', 'おくびょう', 'CS', ['inazuma_gaeri', 'ookaze_uzu', 'oonami_zabun', 'hibikiwataru_koe']),
      S('shibireku', 'hazard_bloom', 'resist_fire', 'おくびょう', 'CS', ['ooikazuchi', 'komorebi_dama', 'inazuma_gaeri', 'gacchiri_guard']),
      S('raichie', 'terrain_breaker', 'power_orb', 'おくびょう', 'CS', ['kokoro_oonami', 'ooikazuchi', 'hoshi_no_kakera', 'inazuma_gaeri']),
    ],
    double: [
      S('raiun', 'drizzle', 'amaoto_rock', 'ひかえめ', 'CS', ['ooikazuchi', 'ookaze_uzu', 'reiki_beam', 'gacchiri_guard']),
      S('shibireku', 'hazard_bloom', 'throat_spray', 'おくびょう', 'CS', ['osusowake_dama', 'ooikazuchi', 'komorebi_dama', 'gacchiri_guard']),
      S('raichie', 'terrain_breaker', 'weakness_policy', 'おくびょう', 'CS', ['kokoro_oonami', 'ooikazuchi', 'bashogae', 'gacchiri_guard']),
      S('narukamo', 'swift_swim', 'resist_ground', 'おくびょう', 'CS', ['uminari_ikari', 'ooikazuchi', 'reiki_beam', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_nagisa', name: 'ナギサ', cls: 'しれんの ぬし', sprite: 'nagisa', bgm: 'leader_battle', ai: 3,
    hint: 'みず・あめ＆回復サイクル',
    quote: 'おだやかな なみも、 ひとたび あれれば とめられないわ。',
    winQuote: 'きれいな しょうぶ だったわ。 また なみうちぎわでね。',
    single: [
      S('tsurugiuo', 'justified', 'power_orb', 'ようき', 'AS', ['zenryoku_randa', 'mizukiri_yaiba', 'shibuki_dash', 'shunkan_jab']),
      S('suiryuu', 'steam_veil', 'shell_bell', 'おくびょう', 'CS', ['oonami_zabun', 'ryuu_todoroki', 'reiki_beam', 'amagomori']),
      S('yadotsukasa', 'sumikae', 'moss', 'わんぱく', 'HB', ['shizuku_uchi', 'daichi_unari', 'amagomori', 'hitoyasumi']),
    ],
    double: [
      S('shiokaze', 'swift_swim', 'wide_lens', 'ひかえめ', 'CS', ['uminari_ikari', 'hoshifuru_ryuu', 'shimokaze', 'gacchiri_guard']),
      S('suiryuu', 'steam_veil', 'shell_bell', 'おくびょう', 'CS', ['oonami_zabun', 'ryuu_todoroki', 'inochi_shizuku', 'gacchiri_guard']),
      S('mizuhasu', 'second_bloom', 'resist_fairy', 'おだやか', 'HD', ['inochi_shizuku', 'oonami_zabun', 'komorebi_dama', 'gacchiri_guard']),
      S('takiwatari', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['nitou_no_mai', 'oonami_zabun', 'shizuku_uchi', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_kagari', name: 'カガリ', cls: 'しれんの ぬし', sprite: 'kagari', bgm: 'leader_battle', ai: 3,
    hint: 'ほのお・蒸気＆高火力押し切り',
    quote: 'もえあがる ほのおの いきおい、 うけとめて みろ！',
    winQuote: 'あつい しょうぶ だったぜ！ むねが すっとした！',
    single: [
      S('hibanagiri', 'blaze', 'one_scarf', 'ようき', 'AS', ['hidaruma_tackle', 'nagareboshi_punch', 'mochimono_otoshi', 'dosshiri_press']),
      S('funtou', 'steam_veil', 'covert_cloak', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'oonami_zabun', 'shakunetsu_hou', 'amagomori']),
      S('akagane', 'iron_core', 'resist_water', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'giniro_beam', 'kazan_ikari', 'hinoko_bashiri']),
    ],
    double: [
      S('funtou', 'steam_veil', 'covert_cloak', 'ひかえめ', 'HC', ['oonami_zabun', 'yuge_bakuhatsu', 'shakunetsu_hou', 'gacchiri_guard']),
      S('akagane', 'iron_core', 'resist_water', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'giniro_beam', 'matomete_guard', 'gacchiri_guard']),
      S('hibanryu', 'flame_body', 'room_service', 'れいせい', 'HC', ['shakunetsu_hou', 'hibikiwataru_koe', 'ooyure', 'gacchiri_guard']),
      S('hikeri', 'flash_fire', 'punch_glove', 'ようき', 'AS', ['zenryoku_randa', 'hidaruma_tackle', 'renkei_attack', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_miko', name: 'ミコ', cls: 'しれんの ぬし', sprite: 'miko', bgm: 'leader_battle', ai: 3,
    hint: 'ゴースト・エスパー 幻惑トリル',
    quote: 'みえない いのりと かげの まどわし…… みきれるかしら。',
    winQuote: 'まっすぐな ひとみね。 かげも はれて しまったわ。',
    single: [
      S('kageegitsune', 'own_tempo', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'yamiiro_wave', 'shakunetsu_hou', 'torikaekko']),
      S('yomikage', 'echo_guard', 'throat_spray', 'おくびょう', 'CS', ['obake_dama', 'kokoro_oonami', 'inochi_kakehiki', 'hikikomi_wave']),
      S('tsukigane', 'stamina', 'moss', 'ゆうかん', 'HA', ['urameshi_konbou', 'gyungyun_koma', 'guruguru_drill', 'gacchiri_guard']),
    ],
    double: [
      S('kamenko', 'echo_guard', 'mental_herb', 'ずぶとい', 'HB', ['bashogae', 'sakasama_heya', 'obake_dama', 'gacchiri_guard']),
      S('yomikage', 'echo_guard', 'resist_fairy', 'おくびょう', 'CS', ['obake_dama', 'kokoro_oonami', 'bashogae', 'gacchiri_guard']),
      S('tsukigane', 'stamina', 'room_service', 'ゆうかん', 'HA', ['urameshi_konbou', 'guruguru_drill', 'kagenui_no_ya', 'gacchiri_guard']),
      S('kageegitsune', 'prankster', 'long_clay', 'おくびょう', 'CS', ['sutezerifu', 'obake_dama', 'yamiiro_wave', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_ryuzen', name: 'リュウゼン', cls: 'しれんの ぬし', sprite: 'ryuzen', bgm: 'leader_battle', ai: 3,
    hint: 'ドラゴン・600族の正攻法',
    quote: 'りゅうの ほこりを かけた いちげき、 しのいでみせよ！',
    winQuote: 'みごとじゃ！ そなたの きずな、 りゅうにも とどいたぞ！',
    single: [
      S('unryu', 'pixilate', 'power_orb', 'ようき', 'AS', ['masshigura', 'ryuu_tsumeato', 'hane_tatamu', 'ten_ni_noboru_mai']),
      S('ryuugane', 'iron_core', 'moss', 'ひかえめ', 'HC', ['tetsudaku_yari', 'ryuu_todoroki', 'giniro_beam', 'suna_kaminari']),
      S('ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tsumeato', 'mikiri_step', 'shinkuu_no_ya']),
    ],
    double: [
      S('ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tsumeato', 'renkei_attack', 'gacchiri_guard']),
      S('ryuugane', 'iron_core', 'resist_ground', 'ひかえめ', 'HC', ['ryuu_todoroki', 'giniro_beam', 'suna_kaminari', 'gacchiri_guard']),
      S('unryu', 'marvel_scale', 'resist_ice', 'おくびょう', 'CS', ['tsukiakari_hou', 'ryuu_todoroki', 'hibikiwataru_koe', 'gacchiri_guard']),
      S('enryuu', 'bold_stance', 'white_herb', 'むじゃき', 'CS', ['shakunetsu_hou', 'ryuu_todoroki', 'nitou_no_mai', 'gacchiri_guard']),
    ],
  },
];

// ============================================================ ミハテ杯（8 人の しるべもり）
const MIHATE_ENTRANTS: readonly TournamentEntrant[] = [
  {
    id: 'pwt_hishi', name: 'ヒシ', cls: 'しるべもり', sprite: 'mh_hishi', bgm: 'mh_leader_battle', ai: 3,
    hint: 'みず・どく ぬかるみ耐久戦術',
    quote: 'ふぁあ…… まあ、 ほどほどに つきあって よ。',
    winQuote: 'やるじゃん…… ねむけも さめた よ。',
    single: [
      S('dorogamo', 'mire_step', 'eject_pack', 'むじゃき', 'AS', ['ooyure', 'oonami_zabun', 'shizuku_uchi', 'nukarumi_maki']),
      S('tamategame', 'water_absorb', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'kokoro_oonami', 'reiki_beam', 'hitoyasumi']),
      S('utsubodoku', 'hazard_bloom', 'spike_helmet', 'ずぶとい', 'HB', ['suigin_shower', 'doku_dango', 'nukarumi_maki', 'daichi_unari']),
    ],
    double: [
      S('dorogamo', 'mire_step', 'eject_pack', 'むじゃき', 'AS', ['ooyure', 'oonami_zabun', 'shizuku_uchi', 'gacchiri_guard']),
      S('mizuhasu', 'second_bloom', 'resist_fairy', 'おだやか', 'HD', ['inochi_shizuku', 'oonami_zabun', 'komorebi_dama', 'gacchiri_guard']),
      S('utsubodoku', 'hazard_bloom', 'moss', 'ずぶとい', 'HB', ['suigin_shower', 'daichi_unari', 'gacchiri_guard', 'moudoku_shizuku']),
      S('yadotsukasa', 'sumikae', 'red_card', 'わんぱく', 'HB', ['shizuku_uchi', 'daichi_unari', 'amagomori', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_hani', name: 'ハニ', cls: 'しるべもり', sprite: 'mh_hani', bgm: 'mh_leader_battle', ai: 3,
    hint: 'じめん・いわ ぶっ飛び重火力',
    quote: 'あたしの どろと いわ、 まっすぐ うけてみなさいよ！',
    winQuote: 'くやしいっ！ つぎは もっと どっしり いくからね！',
    single: [
      S('haniwaou', 'bold_stance', 'power_orb', 'いじっぱり', 'HA', ['ooyure', 'togari_iwa', 'okure_uchi', 'dosshiri_press']),
      S('kintsugi', 'solid_rock', 'moss', 'わんぱく', 'HB', ['ooyure', 'daichi_unari', 'ukiishi_wana', 'fukai_kokyuu']),
      S('tsuchizumou', 'mire_step', 'punch_glove', 'いじっぱり', 'HA', ['ooyure', 'zenryoku_randa', 'okure_uchi', 'nukarumi_maki']),
    ],
    double: [
      S('haniwaou', 'bold_stance', 'resist_water', 'いじっぱり', 'HA', ['ooyure', 'togari_iwa', 'matomete_guard', 'gacchiri_guard']),
      S('tsuchizumou', 'mire_step', 'room_service', 'ゆうかん', 'HA', ['ooyure', 'zenryoku_randa', 'okure_uchi', 'gacchiri_guard']),
      S('kintsugi', 'solid_rock', 'moss', 'わんぱく', 'HB', ['matomete_guard', 'ooyure', 'daichi_unari', 'gacchiri_guard']),
      S('iwamori', 'deep_root', 'resist_ice', 'ゆうかん', 'HA', ['taiboku_otoshi', 'ooyure', 'tetsudaku_yari', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_yasuri', name: 'ヤスリ', cls: 'しるべもり', sprite: 'mh_yasuri', bgm: 'mh_leader_battle', ai: 3,
    hint: 'はがね・かくとう 非接触パンチ軸',
    quote: 'きたえぬいた こうてつの いちげき、 けいさん どおりに いきますよ。',
    winQuote: 'わたしの けいさんを こえましたね…… すばらしいです。',
    single: [
      S('magatetsu', 'iron_core', 'moss', 'ずぶとい', 'HB', ['tetsudaku_yari', 'kanazuchi_uchi', 'suigin_shower', 'satetsu_no_yoroi']),
      S('kagegatana', 'technician', 'power_orb', 'ようき', 'AS', ['tetsudaku_yari', 'mochimono_otoshi', 'uraomote_giri', 'sakatedori']),
      S('ginhime', 'iron_core', 'resist_ground', 'ようき', 'AS', ['tsukiakari_hou', 'giniro_beam', 'hoshi_no_kakera', 'mikiri_step']),
    ],
    double: [
      S('mayudokoro', 'bold_stance', 'punch_glove', 'ようき', 'AS', ['bikkuri_pachin', 'kakegoe_coach', 'renkei_attack', 'gacchiri_guard']),
      S('ginhime', 'iron_core', 'resist_ground', 'ようき', 'AS', ['te_wo_toriau', 'tsukiakari_hou', 'giniro_beam', 'gacchiri_guard']),
      S('magatetsu', 'iron_core', 'moss', 'ずぶとい', 'HB', ['kanazuchi_uchi', 'giniro_beam', 'matomete_guard', 'gacchiri_guard']),
      S('kagegatana', 'technician', 'clear_amulet', 'ようき', 'AS', ['hayawaza_guard', 'uraomote_giri', 'renkei_attack', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_zarame', name: 'ザラメ', cls: 'しるべもり', sprite: 'mh_zarame', bgm: 'mh_leader_battle', ai: 3,
    hint: 'こおり・どく・フェアリー ゆきコンボ',
    quote: 'つめたくて あまい しも、 じわじわ きいてくるよ。',
    winQuote: '……あたたかいね。 きみの チーム、 すきかも。',
    single: [
      S('muhyouka', 'snow_warning', 'endure_sash', 'おくびょう', 'CS', ['yuki_ooarashi', 'komorebi_dama', 'koori_tsubute', 'gacchiri_guard']),
      S('hyoudoku', 'frost_venom', 'resist_fire', 'おくびょう', 'CS', ['yuki_ooarashi', 'suigin_shower', 'koori_dokubari', 'koori_tsubute']),
      S('hoshibito', 'star_charge', 'one_glasses', 'おくびょう', 'CS', ['hoshi_no_kakera', 'tsukiakari_hou', 'shakunetsu_hou', 'kazamuki_gaeshi']),
    ],
    double: [
      S('muhyouka', 'snow_warning', 'endure_sash', 'おくびょう', 'CS', ['yuki_ooarashi', 'komorebi_dama', 'koori_tsubute', 'gacchiri_guard']),
      S('hyoudoku', 'frost_venom', 'resist_fire', 'おくびょう', 'CS', ['yuki_ooarashi', 'suigin_shower', 'koori_dokubari', 'gacchiri_guard']),
      S('hyousui', 'steam_veil', 'moss', 'ひかえめ', 'HC', ['yuki_ooarashi', 'oonami_zabun', 'inochi_shizuku', 'gacchiri_guard']),
      S('oofuku', 'prankster', 'mental_herb', 'おだやか', 'HD', ['ouen_yell', 'tsukiakari_hou', 'kazamuki_gaeshi', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_yumeji', name: 'ユメジ', cls: 'しるべもり', sprite: 'mh_yumeji', bgm: 'mh_leader_battle', ai: 3,
    hint: 'エスパー・さかさまのへや 盤面操作',
    quote: 'ゆめと うつつの さかいめへ、 ようこそ。',
    winQuote: 'ふふ…… さめない ゆめを みせて もらったよ。',
    single: [
      S('mitamahime', 'star_charge', 'throat_spray', 'おくびょう', 'CS', ['kokoro_oonami', 'obake_dama', 'hikikomi_wave', 'hoshi_no_kakera']),
      S('hoshiryu', 'star_charge', 'white_herb', 'おくびょう', 'CS', ['ryuu_todoroki', 'kokoro_oonami', 'niwa_kuzushi', 'hoshi_no_kakera']),
      S('houkiboshi', 'tinted_lens', 'one_scarf', 'おくびょう', 'CS', ['reiki_beam', 'houseki_beam', 'tsukiakari_hou', 'kokoro_oonami']),
    ],
    double: [
      S('kamenko', 'echo_guard', 'mental_herb', 'ずぶとい', 'HB', ['sakasama_heya', 'bashogae', 'obake_dama', 'gacchiri_guard']),
      S('mitamahime', 'star_charge', 'throat_spray', 'ひかえめ', 'HC', ['kokoro_oonami', 'te_wo_toriau', 'hoshi_no_kakera', 'gacchiri_guard']),
      S('hoshiryu', 'terrain_breaker', 'resist_fairy', 'ひかえめ', 'HC', ['ryuu_todoroki', 'kokoro_oonami', 'bashogae', 'gacchiri_guard']),
      S('fumibato', 'first_guard', 'eject_button', 'おくびょう', 'CS', ['sakiyuzuri', 'soyokaze_march', 'hoshi_no_kakera', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_otogi', name: 'オトギ', cls: 'しるべもり', sprite: 'mh_otogi', bgm: 'mh_leader_battle', ai: 3,
    hint: 'くさ・フェアリー 回復＆壁展開',
    quote: 'むかしばなしの ように、 しずかに つつみこんで あげる。',
    winQuote: 'すてきな ものがたり だったわ。 つぎの ページも たのしみね。',
    single: [
      S('ibaragane', 'deep_root', 'moss', 'わんぱく', 'HB', ['tetsudaku_yari', 'taiboku_otoshi', 'suitori_tane', 'hinata_gochisou']),
      S('sakuramori', 'second_bloom', 'resist_fire', 'ひかえめ', 'HC', ['komorebi_dama', 'tsukiakari_hou', 'kusabana_arashi', 'suitori_tane']),
      S('watahime', 'chlorophyll', 'power_orb', 'ひかえめ', 'CS', ['komorebi_dama', 'tsukiakari_hou', 'suitori_tane', 'gacchiri_guard']),
    ],
    double: [
      S('ibaragane', 'deep_root', 'red_card', 'わんぱく', 'HB', ['dosshiri_press', 'tetsudaku_yari', 'inochi_shizuku', 'gacchiri_guard']),
      S('hanayomi', 'second_bloom', 'throat_spray', 'ひかえめ', 'HC', ['osusowake_dama', 'komorebi_dama', 'kokoro_oonami', 'gacchiri_guard']),
      S('sakuramori', 'second_bloom', 'resist_fire', 'おだやか', 'HD', ['inochi_shizuku', 'komorebi_dama', 'tsukiakari_hou', 'gacchiri_guard']),
      S('oofuku', 'prankster', 'mental_herb', 'おだやか', 'HD', ['ouen_yell', 'tsukiakari_hou', 'kazamuki_gaeshi', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_touge', name: 'トウゲ', cls: 'しるべもり', sprite: 'mh_touge', bgm: 'mh_leader_battle', ai: 3,
    hint: 'ひこう・ドラゴン 高速連撃',
    quote: 'みねの むこうまで ひとっとびだ！ ぜんりょくで こい！',
    winQuote: 'ははっ、 まいった！ とうげの いただきは きみに ゆずるよ！',
    single: [
      S('hauchiwa', 'super_luck', 'one_scarf', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'kirimomi_kuchibashi', 'dosshiri_press']),
      S('akagera', 'wind_keeper', 'heavy_boots', 'ようき', 'AS', ['soyokaze_march', 'shakunetsu_hou', 'kogarashi_yaiba', 'hinoko_bashiri']),
      S('tokowaka', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['nitou_no_mai', 'ryuu_tsumeato', 'ryuu_todoroki', 'uraomote_giri']),
    ],
    double: [
      S('yugedori', 'wind_keeper', 'eject_button', 'おくびょう', 'CS', ['soyokaze_march', 'oonami_zabun', 'ookaze_uzu', 'gacchiri_guard']),
      S('akagera', 'wind_keeper', 'resist_water', 'ようき', 'AS', ['soyokaze_march', 'shakunetsu_hou', 'renkei_attack', 'gacchiri_guard']),
      S('tokowaka', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['nitou_no_mai', 'ryuu_todoroki', 'ryuu_tsumeato', 'gacchiri_guard']),
      S('hauchiwa', 'super_luck', 'crit_lens', 'ようき', 'AS', ['hayawaza_guard', 'hayabusa_otoshi', 'mochimono_otoshi', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_abumi', name: 'アブミ', cls: 'しるべもり', sprite: 'mh_abumi', bgm: 'mh_leader_battle', ai: 3,
    hint: 'かくとう・あく 先制＆コーチ軸',
    quote: 'おおっ、 いい めを してるな！ せいせいどうどう ぶつかろうぜ！',
    winQuote: 'ガハハ！ さいこうの けいこ だったぞ！',
    single: [
      S('kurokobu', 'bold_stance', 'punch_glove', 'いじっぱり', 'HA', ['zenryoku_randa', 'mochimono_otoshi', 'okure_uchi', 'shinkuu_no_ya']),
      S('shibirete', 'thin_skin', 'endure_sash', 'ようき', 'AS', ['zenryoku_randa', 'suigin_shower', 'doku_oonadare', 'shinkuu_no_ya']),
      S('kenkadako', 'aerilate', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'nobori_kiryuu', 'mochimono_otoshi', 'togari_iwa']),
    ],
    double: [
      S('kenkadako', 'aerilate', 'clear_amulet', 'ようき', 'AS', ['bikkuri_pachin', 'soyokaze_march', 'zenryoku_randa', 'gacchiri_guard']),
      S('kurokobu', 'bold_stance', 'punch_glove', 'いじっぱり', 'HA', ['kakegoe_coach', 'zenryoku_randa', 'mochimono_otoshi', 'gacchiri_guard']),
      S('mayudokoro', 'bold_stance', 'resist_fairy', 'ようき', 'AS', ['bikkuri_pachin', 'kakegoe_coach', 'renkei_attack', 'gacchiri_guard']),
      S('yamiryu', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['uraomote_giri', 'ryuu_todoroki', 'sakatedori', 'gacchiri_guard']),
    ],
  },
];

// ============================================================ チャンピオンズ杯（両地方トップ 8 名）
const CHAMPIONS_ENTRANTS: readonly TournamentEntrant[] = [
  {
    id: 'pwt_hyoka', name: 'ヒョウカ', cls: 'してん', sprite: 'e_hyoka', bgm: 'champion_battle', ai: 3,
    hint: 'こおり・ゆき 絶対零度コンボ',
    quote: 'こおりつくような せいかくさ、 みせてさしあげますわ。',
    winQuote: 'あっぱれですわ…… こおりが とけるほど あつい しょうぶでした。',
    single: [
      S('fuyugane', 'iron_core', 'clear_amulet', 'いじっぱり', 'HA', ['tetsudaku_yari', 'hyouga_otoshi', 'ooyure', 'okure_uchi']),
      S('tsuraragi', 'super_luck', 'crit_lens', 'ようき', 'AS', ['nagareboshi_punch', 'hyouga_otoshi', 'ooyure', 'subayai_tsurara']),
      S('hyougan', 'frost_venom', 'endure_sash', 'ようき', 'AS', ['koori_dokubari', 'uraomote_giri', 'koori_tsubute', 'hyouga_otoshi']),
    ],
    double: [
      S('muhyouka', 'snow_warning', 'endure_sash', 'おくびょう', 'CS', ['yuki_ooarashi', 'komorebi_dama', 'koori_tsubute', 'gacchiri_guard']),
      S('fuyugane', 'iron_core', 'resist_fire', 'いじっぱり', 'HA', ['tetsudaku_yari', 'hyouga_otoshi', 'ooyure', 'gacchiri_guard']),
      S('hyousui', 'steam_veil', 'moss', 'ひかえめ', 'HC', ['yuki_ooarashi', 'oonami_zabun', 'inochi_shizuku', 'gacchiri_guard']),
      S('tsuraragi', 'super_luck', 'crit_lens', 'ようき', 'AS', ['hyouga_otoshi', 'nagareboshi_punch', 'renkei_attack', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_gouki', name: 'ゴウキ', cls: 'してん', sprite: 'e_gouki', bgm: 'champion_battle', ai: 3,
    hint: 'かくとう・コーチ＆れんけい突破',
    quote: 'こぶしと こぶしの かたりあい、 いくぞっ！',
    winQuote: 'ぬうっ、 つよい！ じつに いい しょうぶ だった！',
    single: [
      S('ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tsumeato', 'mikiri_step', 'shinkuu_no_ya']),
      S('oboromusha', 'justified', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'tetsukabuto_zutsuki']),
      S('kanabou', 'sheer_force', 'punch_glove', 'いじっぱり', 'AS', ['zenryoku_randa', 'mochimono_otoshi', 'ooyure', 'togari_iwa']),
    ],
    double: [
      S('mayudokoro', 'bold_stance', 'punch_glove', 'ようき', 'AS', ['bikkuri_pachin', 'kakegoe_coach', 'renkei_attack', 'gacchiri_guard']),
      S('ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tsumeato', 'renkei_attack', 'gacchiri_guard']),
      S('oboromusha', 'inner_focus', 'resist_fairy', 'ようき', 'AS', ['bikkuri_pachin', 'urameshi_konbou', 'zenryoku_randa', 'gacchiri_guard']),
      S('kurokobu', 'bold_stance', 'eject_pack', 'いじっぱり', 'HA', ['kakegoe_coach', 'zenryoku_randa', 'mochimono_otoshi', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_yami', name: 'ヤミ', cls: 'してん', sprite: 'e_yami', bgm: 'champion_battle', ai: 3,
    hint: 'あく・ゴースト 奇襲＆先制封じ',
    quote: 'やみの なかから しのびよる いって…… かわしてみな。',
    winQuote: 'くくっ…… その どきょう、 ほれぼれ するぜ。',
    single: [
      S('yamiryu', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['uraomote_giri', 'ryuu_todoroki', 'sakatedori', 'okure_uchi']),
      S('kagegatana', 'technician', 'power_orb', 'ようき', 'AS', ['tetsudaku_yari', 'mochimono_otoshi', 'uraomote_giri', 'sakatedori']),
      S('dokuon', 'echo_guard', 'throat_spray', 'おくびょう', 'CS', ['obake_dama', 'suigin_shower', 'hibikiwataru_koe', 'kagenui_no_ya']),
    ],
    double: [
      S('kageegitsune', 'prankster', 'long_clay', 'おくびょう', 'CS', ['sutezerifu', 'obake_dama', 'yamiiro_wave', 'gacchiri_guard']),
      S('yamiryu', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['uraomote_giri', 'ryuu_todoroki', 'sakatedori', 'gacchiri_guard']),
      S('kagegatana', 'technician', 'clear_amulet', 'ようき', 'AS', ['hayawaza_guard', 'uraomote_giri', 'renkei_attack', 'gacchiri_guard']),
      S('dokuon', 'echo_guard', 'throat_spray', 'おくびょう', 'CS', ['obake_dama', 'suigin_shower', 'bashogae', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_hime', name: 'ヒメ', cls: 'してん', sprite: 'e_hime', bgm: 'champion_battle', ai: 3,
    hint: 'フェアリー・積み共有＆星集め',
    quote: 'きらめく ほしと はなの まい、 こころゆくまで たのしんで。',
    winQuote: 'うふふ、 なんて かがやき…… わたしの まねは できないわね。',
    single: [
      S('harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['hoshi_no_kakera', 'tsukiakari_hou', 'ookaze_uzu', 'kazamuki_gaeshi']),
      S('ginhime', 'iron_core', 'resist_ground', 'ようき', 'AS', ['tsukiakari_hou', 'giniro_beam', 'hoshi_no_kakera', 'mikiri_step']),
      S('hoshibito', 'star_charge', 'one_glasses', 'おくびょう', 'CS', ['hoshi_no_kakera', 'tsukiakari_hou', 'shakunetsu_hou', 'kazamuki_gaeshi']),
    ],
    double: [
      S('harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['soyokaze_march', 'tsukiakari_hou', 'hoshi_no_kakera', 'gacchiri_guard']),
      S('ginhime', 'iron_core', 'resist_ground', 'ようき', 'AS', ['te_wo_toriau', 'tsukiakari_hou', 'giniro_beam', 'gacchiri_guard']),
      S('oofuku', 'prankster', 'mental_herb', 'おだやか', 'HD', ['ouen_yell', 'tsukiakari_hou', 'inochi_shizuku', 'gacchiri_guard']),
      S('unryu', 'pixilate', 'throat_spray', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ryuu_todoroki', 'tsukiakari_hou', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_sorane', name: 'ソラネ', cls: 'そらの おうじゃ', sprite: 'champion', bgm: 'champion_battle', ai: 3,
    hint: '天空の王者・バランス極致構築',
    quote: 'また あえたね！ そらの いただきで ぜんりょくを みせてよ！',
    winQuote: 'さすが チャンピオン！ きみとの しょうぶは いつも さいこうだよ！',
    single: [
      S('natsuboshi', 'star_charge', 'clear_amulet', 'おくびょう', 'CS', ['raika_no_tsuchi', 'hinoko_bashiri', 'ooikazuchi', 'shakunetsu_hou']),
      S('shiokaze', 'multiscale', 'one_glasses', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'uminari_ikari', 'shimikomu_reiki', 'hane_tatamu']),
      S('ryuugane', 'iron_core', 'moss', 'ひかえめ', 'HC', ['tetsudaku_yari', 'ryuu_todoroki', 'giniro_beam', 'suna_kaminari']),
    ],
    double: [
      S('harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['soyokaze_march', 'tsukiakari_hou', 'hoshi_no_kakera', 'gacchiri_guard']),
      S('natsuboshi', 'star_charge', 'clear_amulet', 'おくびょう', 'CS', ['raika_no_tsuchi', 'hinoko_bashiri', 'ooikazuchi', 'gacchiri_guard']),
      S('shiokaze', 'multiscale', 'wide_lens', 'ひかえめ', 'CS', ['uminari_ikari', 'hoshifuru_ryuu', 'shimokaze', 'gacchiri_guard']),
      S('ryuugane', 'iron_core', 'resist_ground', 'ひかえめ', 'HC', ['ryuu_todoroki', 'giniro_beam', 'suna_kaminari', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_mikaze', name: 'ミカゼ', cls: 'やかたの あるじ', sprite: 'mikaze', bgm: 'champion_battle', ai: 3,
    hint: '施設の主・最強サイクル構築',
    quote: 'かざしるべの あるじとして、 とっておきの チームで おむかえします。',
    winQuote: 'おみごとです！ やかたの れきしに のこる しょうぶでした。',
    single: [
      S('akitsuyu', 'steam_veil', 'moss', 'ひかえめ', 'HC', ['oonami_zabun', 'suigin_shower', 'amagomori', 'koori_tsubute']),
      S('takiwatari', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['nitou_no_mai', 'mizukiri_yaiba', 'reiki_beam', 'shizuku_uchi']),
      S('jaodori', 'intimidate', 'power_orb', 'ゆうかん', 'HA', ['hayate_gotoku', 'futamata_shippo', 'dosshiri_press', 'ten_ni_noboru_mai']),
    ],
    double: [
      S('kazechidori', 'wind_keeper', 'eject_button', 'おくびょう', 'CS', ['soyokaze_march', 'inazuma_gaeri', 'kazamuki_gaeshi', 'gacchiri_guard']),
      S('akitsuyu', 'steam_veil', 'moss', 'ひかえめ', 'HC', ['oonami_zabun', 'suigin_shower', 'inochi_shizuku', 'gacchiri_guard']),
      S('takiwatari', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['nitou_no_mai', 'oonami_zabun', 'shizuku_uchi', 'gacchiri_guard']),
      S('ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tsumeato', 'renkei_attack', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_kuga', name: 'クガ', cls: 'いんちょう', sprite: 'mh_kuga', bgm: 'mh_kuga_battle', ai: 3,
    hint: 'ミハテ院長・緻密な盤面制御',
    quote: 'はかりに かけて みよう…… きみの くみあげた せんじゅつの おもさを。',
    winQuote: 'なるほど…… みごとに わたしを うわまわったな。',
    single: [
      S('hoshiyomi', 'tensoku', 'covert_cloak', 'おくびょう', 'CS', ['yozora_no_shirube', 'kokoro_oonami', 'sutezerifu', 'kokoro_no_chizu']),
      S('chisouryuu', 'chisou_no_yoroi', 'clear_amulet', 'いじっぱり', 'HA', ['ooyure', 'dansou_zure', 'gake_kuzushi', 'chimyaku_no_uneri']),
      S('suiryuu', 'steam_veil', 'shell_bell', 'おくびょう', 'CS', ['oonami_zabun', 'ryuu_todoroki', 'reiki_beam', 'amagomori']),
    ],
    double: [
      S('hoshiyomi', 'tensoku', 'covert_cloak', 'おくびょう', 'CS', ['yozora_no_shirube', 'kokoro_oonami', 'bashogae', 'gacchiri_guard']),
      S('chisouryuu', 'chisou_no_yoroi', 'clear_amulet', 'いじっぱり', 'HA', ['ooyure', 'dansou_zure', 'matomete_guard', 'gacchiri_guard']),
      S('suiryuu', 'steam_veil', 'shell_bell', 'おくびょう', 'CS', ['oonami_zabun', 'ryuu_todoroki', 'inochi_shizuku', 'gacchiri_guard']),
      S('akagane', 'iron_core', 'resist_water', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'giniro_beam', 'matomete_guard', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pwt_usuzumi', name: 'ウスズミ', cls: 'ヨハクの とうしゅ', sprite: 'mh_usuzumi', bgm: 'mh_usuzumi_battle', ai: 3,
    hint: 'ヨハクの頭首・高圧突破構築',
    quote: 'すべての しろを うめる ちから、 ここで たしかめよう。',
    winQuote: 'みとめよう…… きみの えがく いろは、 じつに あざやかだ。',
    single: [
      S('hoshiryu', 'star_charge', 'white_herb', 'おくびょう', 'CS', ['ryuu_todoroki', 'kokoro_oonami', 'niwa_kuzushi', 'hoshi_no_kakera']),
      S('fuyugane', 'iron_core', 'resist_fire', 'いじっぱり', 'HA', ['tetsudaku_yari', 'hyouga_otoshi', 'ooyure', 'okure_uchi']),
      S('shinkaiou', 'strong_jaw', 'one_scarf', 'ようき', 'AS', ['garigari_kajiri', 'sakamaku_taki', 'mizukiri_yaiba', 'kururin_turn']),
    ],
    double: [
      S('sekihime', 'stone_memory', 'mental_herb', 'のんき', 'HB', ['sakasama_heya', 'bashogae', 'ishibotoke_noroi', 'gacchiri_guard']),
      S('fuyugane', 'iron_core', 'resist_fire', 'いじっぱり', 'HA', ['tetsudaku_yari', 'hyouga_otoshi', 'ooyure', 'gacchiri_guard']),
      S('hoshiryu', 'terrain_breaker', 'weakness_policy', 'ひかえめ', 'HC', ['ryuu_todoroki', 'kokoro_oonami', 'bashogae', 'gacchiri_guard']),
      S('natsuboshi', 'star_charge', 'clear_amulet', 'おくびょう', 'CS', ['raika_no_tsuchi', 'hinoko_bashiri', 'ooikazuchi', 'gacchiri_guard']),
    ],
  },
];

export const TOURNAMENT_CUPS: readonly CupDef[] = [
  {
    id: 'soratsugi',
    name: 'ソラツギ杯',
    subtitle: 'ソラツギの 8 にんの しれんの ぬし',
    bpReward: 12,
    ribbon: 'pwt_soratsugi',
    entrants: SORATSUGI_ENTRANTS,
  },
  {
    id: 'mihate',
    name: 'ミハテ杯',
    subtitle: 'ミハテの 8 にんの しるべもり',
    bpReward: 18,
    ribbon: 'pwt_mihate',
    entrants: MIHATE_ENTRANTS,
  },
  {
    id: 'champions',
    name: 'チャンピオンズ杯',
    subtitle: '両地方の ちょうてん 8 にん',
    bpReward: 30,
    ribbon: 'pwt_champions',
    entrants: CHAMPIONS_ENTRANTS,
  },
];

export const CUPS_BY_ID: Record<CupId, CupDef> = Object.fromEntries(TOURNAMENT_CUPS.map((c) => [c.id, c])) as Record<CupId, CupDef>;
