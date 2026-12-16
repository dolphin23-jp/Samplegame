/**
 * つわもの（#383〜#387）の バトル施設「かざしるべの やかた」向けの シングル構成（ランク 4〜5・10 セット）。
 * どれも 1 たい 1 と 3 たい 3 の シミュレーションで いちばん よかった 型と、受け・積みの 型（docs/v3/MONSTERS_TSUWAMONO.md）。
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

export const TSUWAMONO_FACILITY_SETS: FacilitySet[] = [
  S(5, 'nagiuta', 'sumikae', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'tsukiakari_hou', 'reiki_beam', 'shizuku_uchi']),
  S(4, 'nagiuta', 'regenerator', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'tsukiakari_hou', 'tsukiyo_iyashi', 'kururin_turn']),
  S(5, 'shiroganezuru', 'iron_barbs', 'one_scarf', 'ようき', 'AS', ['hayabusa_otoshi', 'kanazuchi_uchi', 'ooyure', 'togari_iwa']),
  S(4, 'shiroganezuru', 'iron_barbs', 'moss', 'わんぱく', 'HB', ['hayabusa_otoshi', 'kanazuchi_uchi', 'hane_tatamu', 'ukiishi_wana']),
  S(5, 'minasoko', 'rough_skin', 'one_band', 'いじっぱり', 'HA', ['ooyure', 'mizukiri_yaiba', 'togari_iwa', 'shibuki_dash']),
  S(4, 'minasoko', 'regenerator', 'moss', 'わんぱく', 'HB', ['ooyure', 'mizukiri_yaiba', 'kururin_turn', 'ukiishi_wana']),
  S(5, 'kagurabi', 'competitive', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
  S(4, 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'homura_ibuki']),
  S(5, 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
  S(4, 'sunahayate', 'multiscale', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'hayate_gotoku']),
];

/** つわものの ダブル構成（ランク 4〜5・10 セット）。全体わざ（ひびきわたるこえ・がけくずし・どろみずながし・やきはらい・おおゆれ）と がっちりガード */
export const TSUWAMONO_FACILITY_DOUBLE_SETS: FacilitySet[] = [
  S(5, 'nagiuta', 'sumikae', 'covert_cloak', 'ひかえめ', 'HC', ['hibikiwataru_koe', 'oonami_zabun', 'reiki_beam', 'gacchiri_guard']),
  S(4, 'shiroganezuru', 'iron_barbs', 'clear_amulet', 'ようき', 'AS', ['gake_kuzushi', 'hayabusa_otoshi', 'kanazuchi_uchi', 'gacchiri_guard']),
  S(5, 'minasoko', 'regenerator', 'moss', 'いじっぱり', 'HA', ['doromizu_nagashi', 'gake_kuzushi', 'mizukiri_yaiba', 'gacchiri_guard']),
  S(5, 'kagurabi', 'competitive', 'endure_sash', 'おくびょう', 'CS', ['yakiharai', 'tsukiakari_hou', 'obake_dama', 'gacchiri_guard']),
  S(4, 'sunahayate', 'multiscale', 'mental_herb', 'ようき', 'AS', ['ooyure', 'gake_kuzushi', 'hayabusa_otoshi', 'gacchiri_guard']),
  S(4, 'nagiuta', 'regenerator', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'tsukiakari_hou', 'tsukiyo_iyashi', 'gacchiri_guard']),
  S(5, 'shiroganezuru', 'iron_barbs', 'one_scarf', 'ようき', 'AS', ['gake_kuzushi', 'hayabusa_otoshi', 'kanazuchi_uchi', 'ooyure']),
  S(4, 'minasoko', 'rough_skin', 'battle_vest', 'いじっぱり', 'HA', ['doromizu_nagashi', 'ooyure', 'mizukiri_yaiba', 'togari_iwa']),
  S(4, 'kagurabi', 'magic_guard', 'one_glasses', 'ひかえめ', 'CS', ['yakiharai', 'tsukiakari_hou', 'obake_dama', 'kokoro_oonami']),
  S(5, 'sunahayate', 'moxie', 'one_band', 'ようき', 'AS', ['ooyure', 'gake_kuzushi', 'hayabusa_otoshi', 'togari_iwa']),
];
