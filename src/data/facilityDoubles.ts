/**
 * ダブルバトル深化用: 施設ダブル専用構成（24 セット）＋シナジー前提 4 体アーキタイプ構築（8 パターン）。
 * 新持ち物 17 種・ダブル新技 8 種・トコハル新種族＆既存種族の連携を活かした実戦構築を収録。
 */
import type { FacilitySet } from './facility';

const S = (
  tier: FacilitySet['tier'],
  species: string,
  ability: string,
  item: string,
  nature: string,
  ev: FacilitySet['ev'],
  moves: string[],
): FacilitySet => ({ tier, species, ability, item, nature, ev, moves });

/** 追加のダブル専用施設構成（ランク 2〜5・24 セット） */
export const EXTRA_DOUBLE_SETS: FacilitySet[] = [
  // ---- ランク 2〜3（サイクル・サポート・中速連携）
  S(2, 'fumibato', 'first_guard', 'eject_button', 'おくびょう', 'CS', ['soyokaze_march', 'sakiyuzuri', 'hoshi_no_kakera', 'gacchiri_guard']),
  S(2, 'kamenko', 'echo_guard', 'mental_herb', 'ずぶとい', 'HB', ['bashogae', 'sakasama_heya', 'obake_dama', 'gacchiri_guard']),
  S(3, 'kazeori', 'wind_keeper', 'resist_ice', 'おくびょう', 'CS', ['soyokaze_march', 'inochi_shizuku', 'tsukiakari_hou', 'gacchiri_guard']),
  S(3, 'mizuhasu', 'second_bloom', 'resist_fairy', 'おだやか', 'HD', ['inochi_shizuku', 'oonami_zabun', 'komorebi_dama', 'gacchiri_guard']),
  S(3, 'dorogamo', 'mire_step', 'eject_pack', 'むじゃき', 'AS', ['ooyure', 'oonami_zabun', 'shizuku_uchi', 'gacchiri_guard']),
  S(3, 'kamakaze', 'molt_escape', 'endure_sash', 'ようき', 'AS', ['hayawaza_guard', 'renkei_attack', 'nukegara_gaeri', 'gacchiri_guard']),
  S(3, 'mayudokoro', 'bold_stance', 'punch_glove', 'ようき', 'AS', ['bikkuri_pachin', 'kakegoe_coach', 'zenryoku_randa', 'gacchiri_guard']),
  S(3, 'kurokobu', 'bold_stance', 'punch_glove', 'いじっぱり', 'HA', ['kakegoe_coach', 'zenryoku_randa', 'mochimono_otoshi', 'gacchiri_guard']),
  S(3, 'tsuchizumou', 'mire_step', 'room_service', 'ゆうかん', 'HA', ['ooyure', 'zenryoku_randa', 'okure_uchi', 'gacchiri_guard']),
  S(3, 'hanayomi', 'second_bloom', 'throat_spray', 'ひかえめ', 'HC', ['osusowake_dama', 'komorebi_dama', 'kokoro_oonami', 'gacchiri_guard']),
  S(3, 'shibireku', 'hazard_bloom', 'resist_fire', 'おくびょう', 'CS', ['osusowake_dama', 'ooikazuchi', 'komorebi_dama', 'gacchiri_guard']),
  S(3, 'yugedori', 'wind_keeper', 'eject_button', 'おくびょう', 'CS', ['soyokaze_march', 'oonami_zabun', 'kogarashi_yaiba', 'gacchiri_guard']),

  // ---- ランク 4（中核エース・トリル・天候・壁積み・コンボ）
  S(4, 'sekihime', 'stone_memory', 'mental_herb', 'のんき', 'HB', ['sakasama_heya', 'bashogae', 'ishibotoke_noroi', 'gacchiri_guard']),
  S(4, 'kanamori', 'iron_core', 'iron_ball', 'のんき', 'HB', ['matomete_guard', 'dosshiri_press', 'ooyure', 'gacchiri_guard']),
  S(4, 'hyoudoku', 'frost_venom', 'endure_sash', 'おくびょう', 'CS', ['yuki_ooarashi', 'suigin_shower', 'koori_tsubute', 'gacchiri_guard']),
  S(4, 'hyousui', 'steam_veil', 'resist_fighting', 'ひかえめ', 'HC', ['yuki_ooarashi', 'oonami_zabun', 'inochi_shizuku', 'gacchiri_guard']),
  S(4, 'takiwatari', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['nitou_no_mai', 'oonami_zabun', 'mizukiri_yaiba', 'gacchiri_guard']),
  S(4, 'kagariga', 'star_charge', 'throat_spray', 'おくびょう', 'CS', ['bunbun_chorus', 'osusowake_dama', 'shakunetsu_hou', 'gacchiri_guard']),
  S(4, 'ibaragane', 'deep_root', 'red_card', 'わんぱく', 'HB', ['dosshiri_press', 'tetsudaku_yari', 'inochi_shizuku', 'gacchiri_guard']),
  S(4, 'oobora', 'mega_launcher', 'room_service', 'れいせい', 'HC', ['touki_hadou', 'hibikiwataru_koe', 'houseki_beam', 'gacchiri_guard']),
  S(4, 'raichie', 'terrain_breaker', 'weakness_policy', 'おくびょう', 'CS', ['kokoro_oonami', 'ooikazuchi', 'bashogae', 'gacchiri_guard']),
  S(4, 'ginhime', 'iron_core', 'resist_ground', 'ようき', 'AS', ['te_wo_toriau', 'tsukiakari_hou', 'giniro_beam', 'gacchiri_guard']),
  S(4, 'suiryuu', 'steam_veil', 'shell_bell', 'おくびょう', 'CS', ['oonami_zabun', 'ryuu_todoroki', 'inochi_shizuku', 'gacchiri_guard']),
  S(4, 'akagane', 'iron_core', 'resist_water', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'giniro_beam', 'matomete_guard', 'gacchiri_guard']),
];

export interface DoublesArchetype {
  id: string;
  name: string;
  tier: 3 | 4 | 5;
  sets: readonly [FacilitySet, FacilitySet, FacilitySet, FacilitySet];
}

/** シナジー前提のダブル 4 体アーキタイプ構築（ランク 3〜5 の施設ダブルで抽選） */
export const DOUBLES_ARCHETYPES: readonly DoublesArchetype[] = [
  {
    id: 'rain_tailwind',
    name: 'あめおいかぜ',
    tier: 5,
    sets: [
      S(5, 'kazechidori', 'wind_keeper', 'endure_sash', 'おくびょう', 'CS', ['soyokaze_march', 'inazuma_gaeri', 'kazamuki_gaeshi', 'gacchiri_guard']),
      S(5, 'suiryuu', 'steam_veil', 'shell_bell', 'おくびょう', 'CS', ['oonami_zabun', 'ryuu_todoroki', 'inochi_shizuku', 'gacchiri_guard']),
      S(5, 'yugedori', 'wind_keeper', 'eject_button', 'おくびょう', 'CS', ['kogarashi_yaiba', 'oonami_zabun', 'ookaze_uzu', 'gacchiri_guard']),
      S(5, 'takiwatari', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['nitou_no_mai', 'oonami_zabun', 'shizuku_uchi', 'gacchiri_guard']),
    ],
  },
  {
    id: 'trick_room_heavy',
    name: 'さかさまじゅうかりょく',
    tier: 4,
    sets: [
      S(4, 'sekihime', 'stone_memory', 'mental_herb', 'のんき', 'HB', ['sakasama_heya', 'bashogae', 'ishibotoke_noroi', 'gacchiri_guard']),
      S(4, 'tsuchizumou', 'mire_step', 'room_service', 'ゆうかん', 'HA', ['ooyure', 'zenryoku_randa', 'okure_uchi', 'gacchiri_guard']),
      S(4, 'kanamori', 'iron_core', 'iron_ball', 'のんき', 'HB', ['matomete_guard', 'dosshiri_press', 'ooyure', 'gacchiri_guard']),
      S(4, 'oobora', 'mega_launcher', 'resist_fighting', 'れいせい', 'HC', ['touki_hadou', 'hibikiwataru_koe', 'houseki_beam', 'gacchiri_guard']),
    ],
  },
  {
    id: 'snow_venom',
    name: 'ゆきどくコンボ',
    tier: 4,
    sets: [
      S(4, 'muhyouka', 'snow_warning', 'endure_sash', 'おくびょう', 'CS', ['yuki_ooarashi', 'komorebi_dama', 'koori_tsubute', 'gacchiri_guard']),
      S(4, 'hyoudoku', 'frost_venom', 'resist_fire', 'おくびょう', 'CS', ['yuki_ooarashi', 'suigin_shower', 'koori_dokubari', 'gacchiri_guard']),
      S(4, 'hyousui', 'steam_veil', 'moss', 'ひかえめ', 'HC', ['yuki_ooarashi', 'oonami_zabun', 'inochi_shizuku', 'gacchiri_guard']),
      S(4, 'akitsuyu', 'steam_veil', 'covert_cloak', 'ひかえめ', 'HC', ['oonami_zabun', 'suigin_shower', 'amagomori', 'gacchiri_guard']),
    ],
  },
  {
    id: 'coaching_bruisers',
    name: 'コーチぶつりれんげき',
    tier: 5,
    sets: [
      S(5, 'mayudokoro', 'bold_stance', 'punch_glove', 'ようき', 'AS', ['bikkuri_pachin', 'kakegoe_coach', 'renkei_attack', 'gacchiri_guard']),
      S(5, 'kurokobu', 'bold_stance', 'resist_fairy', 'いじっぱり', 'HA', ['kakegoe_coach', 'zenryoku_randa', 'mochimono_otoshi', 'gacchiri_guard']),
      S(5, 'ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tsumeato', 'renkei_attack', 'gacchiri_guard']),
      S(5, 'ginhime', 'iron_core', 'resist_ground', 'ようき', 'AS', ['te_wo_toriau', 'tsukiakari_hou', 'giniro_beam', 'gacchiri_guard']),
    ],
  },
  {
    id: 'pollen_sustain',
    name: 'おすそわけたいきゅう',
    tier: 4,
    sets: [
      S(4, 'hanayomi', 'second_bloom', 'throat_spray', 'ひかえめ', 'HC', ['osusowake_dama', 'komorebi_dama', 'kokoro_oonami', 'gacchiri_guard']),
      S(4, 'ibaragane', 'deep_root', 'red_card', 'わんぱく', 'HB', ['dosshiri_press', 'tetsudaku_yari', 'inochi_shizuku', 'gacchiri_guard']),
      S(4, 'kagariga', 'star_charge', 'heavy_boots', 'おくびょう', 'CS', ['osusowake_dama', 'bunbun_chorus', 'shakunetsu_hou', 'gacchiri_guard']),
      S(4, 'akagane', 'iron_core', 'moss', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'giniro_beam', 'matomete_guard', 'gacchiri_guard']),
    ],
  },
  {
    id: 'after_you_cannon',
    name: 'さきゆずりほうだい',
    tier: 3,
    sets: [
      S(3, 'fumibato', 'first_guard', 'eject_button', 'おくびょう', 'CS', ['sakiyuzuri', 'soyokaze_march', 'hoshi_no_kakera', 'gacchiri_guard']),
      S(3, 'funtou', 'steam_veil', 'covert_cloak', 'ひかえめ', 'HC', ['oonami_zabun', 'yuge_bakuhatsu', 'shakunetsu_hou', 'gacchiri_guard']),
      S(3, 'oofuku', 'prankster', 'mental_herb', 'おだやか', 'HD', ['ouen_yell', 'tsukiakari_hou', 'kazamuki_gaeshi', 'gacchiri_guard']),
      S(3, 'kanamori', 'iron_core', 'resist_ground', 'のんき', 'HB', ['ooyure', 'dosshiri_press', 'matomete_guard', 'gacchiri_guard']),
    ],
  },
  {
    id: 'fast_cycle',
    name: 'こうそくサイクル',
    tier: 3,
    sets: [
      S(3, 'kamakaze', 'molt_escape', 'endure_sash', 'ようき', 'AS', ['hayawaza_guard', 'renkei_attack', 'nukegara_gaeri', 'gacchiri_guard']),
      S(3, 'dorogamo', 'mire_step', 'eject_pack', 'むじゃき', 'AS', ['ooyure', 'oonami_zabun', 'shizuku_uchi', 'gacchiri_guard']),
      S(3, 'kazeori', 'wind_keeper', 'resist_ice', 'おくびょう', 'CS', ['soyokaze_march', 'inochi_shizuku', 'tsukiakari_hou', 'gacchiri_guard']),
      S(3, 'shibireku', 'hazard_bloom', 'throat_spray', 'おくびょう', 'CS', ['osusowake_dama', 'ooikazuchi', 'komorebi_dama', 'gacchiri_guard']),
    ],
  },
  {
    id: 'seasonal_apex',
    name: 'しきのかぜダブル',
    tier: 5,
    sets: [
      S(5, 'harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['soyokaze_march', 'tsukiakari_hou', 'hoshi_no_kakera', 'gacchiri_guard']),
      S(5, 'natsuboshi', 'star_charge', 'clear_amulet', 'おくびょう', 'CS', ['raika_no_tsuchi', 'hinoko_bashiri', 'ooikazuchi', 'gacchiri_guard']),
      S(5, 'akitsuyu', 'steam_veil', 'moss', 'ひかえめ', 'HC', ['oonami_zabun', 'suigin_shower', 'inochi_shizuku', 'gacchiri_guard']),
      S(5, 'fuyugane', 'iron_core', 'resist_fire', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'ooyure', 'gacchiri_guard']),
    ],
  },
];
