/**
 * つわもの 第2陣（#388〜#393）の バトル施設「かざしるべの やかた」向けの シングル構成（ランク 4〜5・12 セット）。
 * どれも 1 たい 1 と 3 たい 3 の シミュレーションで いちばん よかった 型と、受け・積みの 型（docs/v3/PLAN_TSUWAMONO2.md）。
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

export const TSUWAMONO2_FACILITY_SETS: FacilitySet[] = [
  S(5, 'mochihime', 'regenerator', 'moss', 'ずぶとい', 'HB', ['hitoyasumi', 'moudoku_shizuku', 'yoru_maboroshi', 'yurameku_hidama']),
  S(4, 'mochihime', 'natural_cure', 'moss', 'ずぶとい', 'HB', ['hitoyasumi', 'moudoku_shizuku', 'oozora_nage', 'anshin_kane']),
  S(5, 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
  S(4, 'himeikazuchi', 'competitive', 'moss', 'おくびょう', 'CS', ['tsukiyo_iyashi', 'tsukiakari_hou', 'ikazuchi_ya', 'reiki_beam']),
  S(5, 'tsuchihime', 'tough_claws', 'one_scarf', 'ようき', 'AS', ['ooyure', 'otenba_rush', 'kaen_kobushi', 'togari_iwa']),
  S(4, 'tsuchihime', 'tough_claws', 'power_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'otenba_rush', 'togari_iwa']),
  S(5, 'arashiwashi', 'lightning_rod', 'one_band', 'ようき', 'AS', ['sakamaku_taki', 'hayabusa_otoshi', 'ooyure', 'togari_iwa']),
  S(4, 'arashiwashi', 'lightning_rod', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'sakamaku_taki', 'hayabusa_otoshi', 'ooyure']),
  S(5, 'hibasami', 'flash_fire', 'one_band', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'chikara_kagiri']),
  S(4, 'hibasami', 'flash_fire', 'moss', 'いじっぱり', 'HA', ['hane_tatamu', 'ookabuto_zuki', 'kanazuchi_uchi', 'chikara_kagiri']),
  S(5, 'mizutomoshi', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['ikazuchi_ya', 'oonami_zabun', 'inazuma_gaeri', 'reiki_beam']),
  S(4, 'mizutomoshi', 'levitate', 'one_scarf', 'ひかえめ', 'CS', ['ikazuchi_ya', 'oonami_zabun', 'torikaekko', 'inazuma_gaeri']),
];

/** つわもの 第2陣の ダブル構成（ランク 4〜5・12 セット）。全体わざと がっちりガード */
export const TSUWAMONO2_FACILITY_DOUBLE_SETS: FacilitySet[] = [
  S(4, 'mochihime', 'regenerator', 'mental_herb', 'ずぶとい', 'HB', ['hibikiwataru_koe', 'yurameku_hidama', 'hitoyasumi', 'gacchiri_guard']),
  S(5, 'himeikazuchi', 'volt_absorb', 'covert_cloak', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'susukinami', 'gacchiri_guard']),
  S(5, 'tsuchihime', 'tough_claws', 'clear_amulet', 'ようき', 'AS', ['ooyure', 'gake_kuzushi', 'otenba_rush', 'gacchiri_guard']),
  S(5, 'arashiwashi', 'lightning_rod', 'covert_cloak', 'ようき', 'AS', ['sakamaku_taki', 'hayabusa_otoshi', 'gake_kuzushi', 'gacchiri_guard']),
  S(4, 'hibasami', 'flash_fire', 'endure_sash', 'いじっぱり', 'HA', ['hagane_dekopin', 'ookabuto_zuki', 'chikara_kagiri', 'gacchiri_guard']),
  S(4, 'mizutomoshi', 'levitate', 'mental_herb', 'ひかえめ', 'HC', ['oonami_zabun', 'ikazuchi_ya', 'susukinami', 'gacchiri_guard']),
  S(5, 'mochihime', 'natural_cure', 'moss', 'おだやか', 'HD', ['hibikiwataru_koe', 'moudoku_shizuku', 'hitoyasumi', 'gacchiri_guard']),
  S(4, 'himeikazuchi', 'tinted_lens', 'one_glasses', 'ひかえめ', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'susukinami', 'reiki_beam']),
  S(4, 'tsuchihime', 'regenerator', 'one_scarf', 'ようき', 'AS', ['ooyure', 'gake_kuzushi', 'otenba_rush', 'kaen_kobushi']),
  S(4, 'arashiwashi', 'intimidate', 'one_band', 'ようき', 'AS', ['sakamaku_taki', 'hayabusa_otoshi', 'gake_kuzushi', 'ooyure']),
  S(5, 'hibasami', 'flash_fire', 'clear_amulet', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'chikara_kagiri', 'gacchiri_guard']),
  S(5, 'mizutomoshi', 'levitate', 'covert_cloak', 'ずぶとい', 'HB', ['oonami_zabun', 'ikazuchi_ya', 'yurameku_hidama', 'gacchiri_guard']),
];
