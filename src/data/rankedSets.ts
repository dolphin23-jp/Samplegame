/**
 * ランクバトル多様化ラダー（200〜300+ 構築）用の競技向けセットライブラリ。
 * - 既存 64 構築から自動抽出されるセットに加え、環境上位モンスターや主要パーツの
 *   「微妙な技・持ち物・努力値・特性の型違い」を定義する。
 * - すべてのセットは標準シングルルール準拠（習得可能技・有効特性・有効持ち物）。
 */
import type { EvSpread } from './facility';
import type { RankedMember, RankedRole } from './rankedTeams';

const S = (
  role: RankedRole,
  species: string,
  ability: string,
  item: string,
  nature: string,
  ev: EvSpread,
  moves: string[],
): RankedMember => ({ tier: 5, role, species, ability, item, nature, ev, moves });

/**
 * 既存 64 構築に含まれない競技向けバリエーション型（約 90 型）。
 * 同じトップメタ種族でもパーティ構成に応じて持ち物・技・努力値・特性が微妙〜大きく変化し、
 * 選出画面での「覚えゲー」を防ぐ。
 */
export const EXTRA_COMPETITIVE_SETS: readonly RankedMember[] = [
  // ---- スナハヤテ（超定番: マルスケ／自信過剰／すなかきの多彩な派生）----
  S('sweeper', 'sunahayate', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayate_gotoku', 'hane_tatamu']),
  S('breaker', 'sunahayate', 'multiscale', 'battle_vest', 'いじっぱり', 'HA', ['ooyure', 'hayabusa_otoshi', 'hayate_gotoku', 'dashinuki_attack']),
  S('wall', 'sunahayate', 'multiscale', 'moss', 'わんぱく', 'HB', ['hane_tatamu', 'ooyure', 'hayate_gotoku', 'sutezerifu']),
  S('breaker', 'sunahayate', 'multiscale', 'clear_amulet', 'いじっぱり', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'hayate_gotoku']),
  S('breaker', 'sunahayate', 'sand_rush', 'one_band', 'いじっぱり', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
  S('sweeper', 'sunahayate', 'moxie', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'togari_iwa']),

  // ---- カグラビ（超定番: マジガ／かちき／ほしあつめ）----
  S('sweeper', 'kagurabi', 'magic_guard', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
  S('sweeper', 'kagurabi', 'magic_guard', 'battle_vest', 'ひかえめ', 'HC', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
  S('sweeper', 'kagurabi', 'star_charge', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'tsukiyo_iyashi', 'tsukiakari_hou', 'obake_dama']),
  S('lead', 'kagurabi', 'magic_guard', 'heavy_boots', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'yurameku_hidama', 'sutezerifu']),
  S('sweeper', 'kagurabi', 'competitive', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'shakunetsu_hou']),

  // ---- ナギウタ（超定番: すみかえ／ひばりごえ／再生力）----
  S('wall', 'nagiuta', 'sumikae', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'tsukiakari_hou', 'tsukiyo_iyashi', 'mouichido']),
  S('pivot', 'nagiuta', 'regenerator', 'heavy_boots', 'おだやか', 'HD', ['oonami_zabun', 'tsukiakari_hou', 'kururin_turn', 'tsukiyo_iyashi']),
  S('breaker', 'nagiuta', 'hibarigoe', 'one_glasses', 'ひかえめ', 'HC', ['hibikiwataru_koe', 'tsukiakari_hou', 'reiki_beam', 'kururin_turn']),
  S('sweeper', 'nagiuta', 'sumikae', 'power_orb', 'おくびょう', 'CS', ['uminari_ikari', 'tsukiakari_hou', 'reiki_beam', 'shizuku_uchi']),

  // ---- ヒバサミ（超定番: もらいび／テクニシャン／かたいツメ）----
  S('breaker', 'hibasami', 'technician', 'one_band', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'chikara_kagiri']),
  S('sweeper', 'hibasami', 'technician', 'clear_amulet', 'いじっぱり', 'HA', ['isami_mai', 'hagane_dekopin', 'ookabuto_zuki', 'mochimono_otoshi']),
  S('wall', 'hibasami', 'flash_fire', 'moss', 'しんちょう', 'HD', ['hane_tatamu', 'hagane_dekopin', 'mochimono_otoshi', 'hirahira_gaeri']),
  S('pivot', 'hibasami', 'flash_fire', 'battle_vest', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'chikara_kagiri']),

  // ---- ヒメイカヅチ（超定番: 蓄電／かちき／避雷針）----
  S('sweeper', 'himeikazuchi', 'competitive', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
  S('sweeper', 'himeikazuchi', 'volt_absorb', 'super_belt', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
  S('pivot', 'himeikazuchi', 'volt_absorb', 'moss', 'おだやか', 'HD', ['inazuma_gaeri', 'tsukiakari_hou', 'tsukiyo_iyashi', 'shibire_nami']),
  S('sweeper', 'himeikazuchi', 'competitive', 'endure_sash', 'おくびょう', 'CS', ['hisohiso_sakusen', 'ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam']),

  // ---- ツチヒメ（超定番: かたいツメ／再生力／砂の力）----
  S('breaker', 'tsuchihime', 'tough_claws', 'one_band', 'ようき', 'AS', ['ooyure', 'otenba_rush', 'kaen_kobushi', 'hyouga_otoshi']),
  S('breaker', 'tsuchihime', 'tough_claws', 'power_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'otenba_rush', 'hyouga_otoshi']),
  S('wall', 'tsuchihime', 'regenerator', 'heavy_boots', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'mochimono_otoshi', 'tsukiyo_iyashi']),
  S('sweeper', 'tsuchihime', 'sand_force', 'clear_amulet', 'ようき', 'AS', ['isami_mai', 'ooyure', 'otenba_rush', 'togari_iwa']),

  // ---- オボロムシャ（超定番: 型破り／正義の心／精神力）----
  S('sweeper', 'oboromusha', 'mold_breaker', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'shinobiyori']),
  S('breaker', 'oboromusha', 'mold_breaker', 'power_orb', 'ようき', 'AS', ['isami_mai', 'zenryoku_randa', 'urameshi_konbou', 'shinobiyori']),
  S('sweeper', 'oboromusha', 'inner_focus', 'clear_amulet', 'ようき', 'AS', ['isami_mai', 'zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi']),
  S('wall', 'oboromusha', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['takiutare', 'urameshi_konbou', 'dosshiri_press', 'yurameku_hidama']),

  // ---- リュウガネ（超定番: くろがねのしん／さびつき／クリアボディ）----
  S('breaker', 'ryuugane', 'iron_core', 'power_orb', 'ひかえめ', 'HC', ['ryuu_todoroki', 'giniro_beam', 'suna_kaminari', 'inazuma_gaeri']),
  S('wall', 'ryuugane', 'iron_core', 'air_balloon', 'ずぶとい', 'HB', ['kachikochi_body', 'dosshiri_press', 'suigin_shower', 'ryuu_todoroki']),
  S('sweeper', 'ryuugane', 'clear_body', 'weakness_policy', 'ようき', 'AS', ['ten_ni_noboru_mai', 'tetsudaku_yari', 'dosshiri_press', 'hagane_dekopin']),
  S('wall', 'ryuugane', 'rust_coat', 'moss', 'おだやか', 'HD', ['suigin_shower', 'ryuu_todoroki', 'inazuma_gaeri', 'dosshiri_press']),

  // ---- アラシワシ（超定番: 避雷針／威嚇／自信過剰）----
  S('sweeper', 'arashiwashi', 'lightning_rod', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'sakamaku_taki', 'hayabusa_otoshi', 'ooyure']),
  S('pivot', 'arashiwashi', 'intimidate', 'moss', 'わんぱく', 'HB', ['kururin_turn', 'hane_tatamu', 'sakamaku_taki', 'mochimono_otoshi']),
  S('sweeper', 'arashiwashi', 'moxie', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'sakamaku_taki', 'hayabusa_otoshi', 'ooyure']),
  S('breaker', 'arashiwashi', 'intimidate', 'one_band', 'いじっぱり', 'HA', ['sakamaku_taki', 'hayabusa_otoshi', 'ooyure', 'kururin_turn']),

  // ---- リュウケン（超定番: 不屈の構え／二刀流／精神力）----
  S('sweeper', 'ryuuken', 'bold_stance', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'zenryoku_randa', 'ryuu_tosshin', 'shunkan_jab']),
  S('sweeper', 'ryuuken', 'bold_stance', 'heavy_boots', 'ようき', 'AS', ['isami_mai', 'zenryoku_randa', 'ryuu_tosshin', 'mikiri_step']),
  S('breaker', 'ryuuken', 'dual_craft', 'clear_amulet', 'むじゃき', 'AS', ['zenryoku_randa', 'ryuu_tosshin', 'uraomote_giri', 'shinkuu_no_ya']),

  // ---- フユガネ（超定番: くろがねのしん／さびつき）----
  S('breaker', 'fuyugane', 'iron_core', 'clear_amulet', 'いじっぱり', 'HA', ['tetsudaku_yari', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
  S('breaker', 'fuyugane', 'iron_core', 'resist_fire', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
  S('wall', 'fuyugane', 'rust_coat', 'moss', 'わんぱく', 'HB', ['satetsu_no_yoroi', 'dosshiri_press', 'subayai_tsurara', 'hitoyasumi']),

  // ---- ウンリュウ（超定番: フェアリースキン／ふしぎなうろこ）----
  S('sweeper', 'unryu', 'pixilate', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'masshigura', 'hayate_gotoku', 'hane_tatamu']),
  S('breaker', 'unryu', 'pixilate', 'battle_vest', 'いじっぱり', 'HA', ['masshigura', 'hayate_gotoku', 'ryuu_tosshin', 'inazuma_gaeri']),
  S('sweeper', 'unryu', 'pixilate', 'clear_amulet', 'ようき', 'AS', ['ten_ni_noboru_mai', 'masshigura', 'ryuu_tosshin', 'hayate_gotoku']),

  // ---- チソウリュウ（超定番: ちそうのよろい／さめはだ／砂の力）----
  S('wall', 'chisouryuu', 'chisou_no_yoroi', 'moss', 'わんぱく', 'HB', ['satetsu_no_yoroi', 'dosshiri_press', 'ooyure', 'hitoyasumi']),
  S('breaker', 'chisouryuu', 'chisou_no_yoroi', 'battle_vest', 'いじっぱり', 'HA', ['dansou_zure', 'ooyure', 'dosshiri_press', 'kanazuchi_uchi']),
  S('sweeper', 'chisouryuu', 'sand_force', 'power_orb', 'いじっぱり', 'HA', ['ten_ni_noboru_mai', 'dansou_zure', 'ooyure', 'dosshiri_press']),

  // ---- カゲガタナ（超定番: テクニシャン／さびつき）----
  S('breaker', 'kagegatana', 'technician', 'battle_vest', 'いじっぱり', 'HA', ['hagane_dekopin', 'mochimono_otoshi', 'dashinuki_attack', 'tetsudaku_yari']),
  S('pivot', 'kagegatana', 'rust_coat', 'spike_helmet', 'わんぱく', 'HB', ['sutezerifu', 'mochimono_otoshi', 'hagane_dekopin', 'dosshiri_press']),

  // ---- ホシヨミ（超定番: 天測）----
  S('sweeper', 'hoshiyomi', 'tensoku', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'yozora_no_shirube', 'fushigina_katamari', 'yakiharai']),
  S('pivot', 'hoshiyomi', 'tensoku', 'heavy_boots', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'sutezerifu', 'mouichido']),

  // ---- シンカイオウ（BST600: 威嚇／頑丈顎）----
  S('lead', 'shinkaiou', 'intimidate', 'spike_helmet', 'わんぱく', 'HB', ['doku_togemaki', 'sutezerifu', 'mizukiri_yaiba', 'mochimono_otoshi']),
  S('sweeper', 'shinkaiou', 'strong_jaw', 'endure_sash', 'ようき', 'AS', ['ten_ni_noboru_mai', 'garigari_kajiri', 'uzushio_kiba', 'hyouga_otoshi']),
  S('breaker', 'shinkaiou', 'intimidate', 'clear_amulet', 'ようき', 'AS', ['ten_ni_noboru_mai', 'mizukiri_yaiba', 'mochimono_otoshi', 'hyouga_otoshi']),

  // ---- シマクジラ（BST580: 再生力）----
  S('wall', 'shimakujira', 'regenerator', 'heavy_boots', 'おだやか', 'HD', ['oonami_zabun', 'kusabana_arashi', 'kururin_turn', 'suitori_tane']),
  S('lead', 'shimakujira', 'regenerator', 'moss', 'ずぶとい', 'HB', ['nenne_kona', 'oonami_zabun', 'kusabana_arashi', 'kururin_turn']),

  // ---- アキツユ（BST580: みずけむり／しもやけ）----
  S('pivot', 'akitsuyu', 'steam_veil', 'moss', 'ずぶとい', 'HB', ['doku_togemaki', 'oonami_zabun', 'amagomori', 'kururin_turn']),
  S('sweeper', 'akitsuyu', 'steam_veil', 'one_scarf', 'おくびょう', 'CS', ['suiryuu_hou', 'doku_dango', 'reiki_beam', 'kururin_turn']),

  // ---- ナツボシ（BST580: ほしあつめ／二刀流）----
  S('sweeper', 'natsuboshi', 'star_charge', 'one_scarf', 'おくびょう', 'CS', ['kazan_ikari', 'raika_no_tsuchi', 'inazuma_gaeri', 'touki_hadou']),
  S('lead', 'natsuboshi', 'dual_craft', 'endure_sash', 'むじゃき', 'CS', ['raika_no_tsuchi', 'hidaruma_tackle', 'uraomote_giri', 'inazuma_gaeri']),

  // ---- スイリュウ・シオカゼ・カゲリュウ・エンリュウ・ギンヒメ ----
  S('sweeper', 'suiryuu', 'swift_swim', 'power_orb', 'おくびょう', 'CS', ['suiryuu_hou', 'ryuu_todoroki', 'uminari_ikari', 'reiki_beam']),
  S('wall', 'suiryuu', 'steam_veil', 'moss', 'ずぶとい', 'HB', ['amagomori', 'kururin_turn', 'ryuu_todoroki', 'yuge_bakuhatsu']),
  S('sweeper', 'shiokaze', 'multiscale', 'weakness_policy', 'おくびょう', 'CS', ['fukai_kokyuu', 'ryuu_todoroki', 'uminari_ikari', 'hane_tatamu']),
  S('pivot', 'kageryuu', 'levitate', 'eject_pack', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'obake_dama', 'shakunetsu_hou', 'sutezerifu']),
  S('sweeper', 'kageryuu', 'levitate', 'endure_sash', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'ryuu_todoroki', 'shakunetsu_hou']),
  S('sweeper', 'enryuu', 'bold_stance', 'one_scarf', 'ようき', 'AS', ['hidaruma_tackle', 'ryuu_tosshin', 'ooyure', 'ryuu_tsumeato']),
  S('wall', 'enryuu', 'first_guard', 'battle_vest', 'ひかえめ', 'HC', ['ryuu_todoroki', 'kazan_ikari', 'yuge_bakuhatsu', 'hoshifuru_ryuu']),
  S('breaker', 'ginhime', 'iron_core', 'one_band', 'ようき', 'AS', ['tetsudaku_yari', 'otenba_rush', 'hagane_dekopin', 'kanazuchi_uchi']),
  S('wall', 'ginhime', 'iron_core', 'moss', 'わんぱく', 'HB', ['kachikochi_body', 'dosshiri_press', 'tetsudaku_yari', 'tsukiyo_iyashi']),

  // ---- ケンカダコ・ジャオドリ・ミナソコ・シロガネヅル・モチヒメ・ハルカゼ ----
  S('sweeper', 'kenkadako', 'aerilate', 'endure_sash', 'ようき', 'AS', ['bikkuri_pachin', 'hayate_gotoku', 'zenryoku_randa', 'mochimono_otoshi']),
  S('pivot', 'jaodori', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['bikkuri_pachin', 'hayate_gotoku', 'kaen_kobushi', 'dosshiri_press']),
  S('wall', 'minasoko', 'rough_skin', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'kururin_turn', 'mizukiri_yaiba']),
  S('wall', 'minasoko', 'regenerator', 'moss', 'しんちょう', 'HD', ['ooyure', 'mizukiri_yaiba', 'kururin_turn', 'hitoyasumi']),
  S('wall', 'shiroganezuru', 'iron_barbs', 'red_card', 'わんぱく', 'HB', ['ukiishi_wana', 'hayabusa_otoshi', 'kanazuchi_uchi', 'hane_tatamu']),
  S('wall', 'shiroganezuru', 'iron_barbs', 'moss', 'しんちょう', 'HD', ['ukiishi_wana', 'hane_tatamu', 'kanazuchi_uchi', 'sutezerifu']),
  S('wall', 'shiroganezuru', 'sumikae', 'covert_cloak', 'わんぱく', 'HB', ['kachikochi_body', 'dosshiri_press', 'hane_tatamu', 'ukiishi_wana']),
  S('breaker', 'shiroganezuru', 'bold_stance', 'one_band', 'いじっぱり', 'HA', ['hayabusa_otoshi', 'kanazuchi_uchi', 'ooyure', 'hagane_dekopin']),
  S('wall', 'mochihime', 'natural_cure', 'heavy_boots', 'ずぶとい', 'HB', ['hitoyasumi', 'moudoku_shizuku', 'oozora_nage', 'shibire_nami']),
  S('wall', 'mochihime', 'serene_grace', 'moss', 'おだやか', 'HD', ['hitoyasumi', 'reiki_beam', 'oozora_nage', 'shibire_nami']),
  S('pivot', 'harukaze', 'first_guard', 'moss', 'ずぶとい', 'HB', ['tsukiakari_hou', 'ookaze_uzu', 'hane_tatamu', 'mouichido']),

  // ---- ミズトモシ・カガリガ・タキワタリ・イバラガネ・コケヤマ・カガミモリ ----
  S('pivot', 'mizutomoshi', 'levitate', 'spike_helmet', 'ずぶとい', 'HB', ['oonami_zabun', 'yurameku_hidama', 'inazuma_gaeri', 'reiki_beam']),
  S('sweeper', 'kagariga', 'star_charge', 'endure_sash', 'おくびょう', 'CS', ['habataki_mai', 'homura_ibuki', 'bunbun_chorus', 'kagerou_yurashi']),
  S('breaker', 'takiwatari', 'dual_craft', 'one_band', 'ようき', 'AS', ['bikkuri_pachin', 'hayate_gotoku', 'shizuku_uchi', 'kururin_turn']),
  S('wall', 'ibaragane', 'deep_root', 'battle_vest', 'いじっぱり', 'HA', ['tetsudaku_yari', 'taiboku_otoshi', 'hagane_dekopin', 'dosshiri_press']),
  S('wall', 'kokeyama', 'thick_fat', 'moss', 'わんぱく', 'HB', ['ukiishi_wana', 'taiboku_otoshi', 'ooyure', 'koke_no_futon']),
  S('breaker', 'kagamimori', 'clear_body', 'one_band', 'いじっぱり', 'HA', ['nagareboshi_punch', 'otenba_rush', 'hagane_dekopin', 'dosshiri_press']),

  // ---- ヒバナギリ・ノロシガミ・コハクオウ・トコワカ・ヤミリュウ・ホシリュウ ----
  S('sweeper', 'hibanagiri', 'flash_fire', 'clear_amulet', 'ようき', 'AS', ['isami_mai', 'hidaruma_tackle', 'hagane_dekopin', 'mochimono_otoshi']),
  S('sweeper', 'noroshigami', 'atooi', 'one_scarf', 'おくびょう', 'CS', ['homura_ibuki', 'obake_dama', 'hitodama_asobi', 'sutezerifu']),
  S('sweeper', 'kohakuou', 'tinted_lens', 'one_scarf', 'ようき', 'AS', ['inochigake_zutsuki', 'ookabuto_zuki', 'hirahira_gaeri', 'togari_iwa']),
  S('lead', 'kohakuou', 'compound_eyes', 'endure_sash', 'ようき', 'AS', ['nebaneba_ami', 'ukiishi_wana', 'togari_iwa', 'hirahira_gaeri']),
  S('sweeper', 'tokowaka', 'multiscale', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ryuu_tosshin', 'uraomote_giri', 'hitoyasumi']),
  S('breaker', 'yamiryu', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['ryuu_tosshin', 'mochimono_otoshi', 'uraomote_giri', 'tetsukabuto_zutsuki']),
  S('sweeper', 'hoshiryu', 'levitate', 'one_scarf', 'おくびょう', 'CS', ['ryuu_todoroki', 'fushigina_katamari', 'kokoro_oonami', 'torikaekko']),
  S('wall', 'yadotsukasa', 'unaware', 'heavy_boots', 'ずぶとい', 'HB', ['hitoyasumi', 'oonami_zabun', 'dosshiri_press', 'moudoku_shizuku']),

  // ---- 微妙な型違い・上位メタ専用テック派生（身代わり・挑発・コートチェンジ・半減実・風船など）----
  S('sweeper', 'sunahayate', 'multiscale', 'clear_berry', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'hayate_gotoku']),
  S('pivot', 'sunahayate', 'multiscale', 'heavy_boots', 'わんぱく', 'HB', ['kazamuki_gaeshi', 'hane_tatamu', 'ooyure', 'hayate_gotoku']),
  S('sweeper', 'sunahayate', 'multiscale', 'power_band', 'いじっぱり', 'HA', ['ooyure', 'hayabusa_otoshi', 'hayate_gotoku', 'hane_tatamu']),
  S('sweeper', 'kagurabi', 'magic_guard', 'endure_sash', 'おくびょう', 'CS', ['akkanbee', 'obake_dama', 'tsukiakari_hou', 'shakunetsu_hou']),
  S('sweeper', 'kagurabi', 'magic_guard', 'wise_glasses', 'おくびょう', 'CS', ['migawari_ningyou', 'obake_dama', 'tsukiakari_hou', 'shakunetsu_hou']),
  S('sweeper', 'kagurabi', 'competitive', 'super_belt', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
  S('wall', 'nagiuta', 'regenerator', 'covert_cloak', 'おだやか', 'HD', ['oonami_zabun', 'tsukiakari_hou', 'kururin_turn', 'kuroi_kiri_dama']),
  S('sweeper', 'nagiuta', 'hibarigoe', 'moss', 'ずぶとい', 'HB', ['hibikiwataru_koe', 'tsukiakari_hou', 'tsukiyo_iyashi', 'mouichido']),
  S('pivot', 'hibasami', 'flash_fire', 'heavy_boots', 'わんぱく', 'HB', ['akkanbee', 'hane_tatamu', 'mochimono_otoshi', 'hirahira_gaeri']),
  S('breaker', 'hibasami', 'technician', 'resist_fire', 'いじっぱり', 'HA', ['isami_mai', 'hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi']),
  S('sweeper', 'hibasami', 'tough_claws', 'clear_berry', 'いじっぱり', 'HA', ['isami_mai', 'hagane_dekopin', 'ookabuto_zuki', 'mochimono_otoshi']),
  S('sweeper', 'himeikazuchi', 'volt_absorb', 'clear_berry', 'おくびょう', 'CS', ['hisohiso_sakusen', 'ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam']),
  S('pivot', 'himeikazuchi', 'competitive', 'heavy_boots', 'おくびょう', 'CS', ['inazuma_gaeri', 'tsukiakari_hou', 'reiki_beam', 'akkanbee']),
  S('breaker', 'tsuchihime', 'tough_claws', 'resist_ice', 'ようき', 'AS', ['isami_mai', 'ooyure', 'otenba_rush', 'kaen_kobushi']),
  S('wall', 'tsuchihime', 'regenerator', 'covert_cloak', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'mochimono_otoshi', 'yurameku_hidama']),
  S('breaker', 'oboromusha', 'mold_breaker', 'clear_berry', 'ようき', 'AS', ['isami_mai', 'zenryoku_randa', 'urameshi_konbou', 'shinobiyori']),
  S('lead', 'oboromusha', 'mold_breaker', 'heavy_boots', 'ようき', 'AS', ['akkanbee', 'mochimono_otoshi', 'zenryoku_randa', 'shinobiyori']),
  S('wall', 'ryuugane', 'iron_core', 'covert_cloak', 'おだやか', 'HD', ['suigin_shower', 'ryuu_todoroki', 'inazuma_gaeri', 'dosshiri_press']),
  S('breaker', 'ryuugane', 'iron_core', 'resist_ground', 'ひかえめ', 'HC', ['ryuu_todoroki', 'giniro_beam', 'suna_kaminari', 'inazuma_gaeri']),
  S('sweeper', 'arashiwashi', 'lightning_rod', 'clear_berry', 'ようき', 'AS', ['ten_ni_noboru_mai', 'sakamaku_taki', 'hayabusa_otoshi', 'ooyure']),
  S('wall', 'arashiwashi', 'intimidate', 'heavy_boots', 'わんぱく', 'HB', ['kururin_turn', 'hane_tatamu', 'sakamaku_taki', 'kuroi_kiri_dama']),
  S('sweeper', 'ryuuken', 'bold_stance', 'clear_berry', 'ようき', 'AS', ['ten_ni_noboru_mai', 'zenryoku_randa', 'ryuu_tosshin', 'shunkan_jab']),
  S('breaker', 'ryuuken', 'inner_focus', 'super_belt', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tosshin', 'tetsukabuto_zutsuki', 'shunkan_jab']),
  S('wall', 'fuyugane', 'iron_core', 'air_balloon', 'わんぱく', 'HB', ['satetsu_no_yoroi', 'dosshiri_press', 'subayai_tsurara', 'hitoyasumi']),
  S('breaker', 'fuyugane', 'iron_core', 'resist_fighting', 'いじっぱり', 'HA', ['tetsudaku_yari', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
  S('sweeper', 'unryu', 'pixilate', 'clear_berry', 'ようき', 'AS', ['ten_ni_noboru_mai', 'masshigura', 'hayate_gotoku', 'ryuu_tosshin']),
  S('wall', 'unryu', 'marvel_scale', 'heavy_boots', 'ずぶとい', 'HB', ['hane_tatamu', 'hibikiwataru_koe', 'inazuma_gaeri', 'mouichido']),
  S('wall', 'chisouryuu', 'chisou_no_yoroi', 'covert_cloak', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'dosshiri_press', 'hitoyasumi']),
  S('breaker', 'chisouryuu', 'rough_skin', 'battle_vest', 'いじっぱり', 'HA', ['dansou_zure', 'ooyure', 'dosshiri_press', 'kanazuchi_uchi']),
  S('sweeper', 'kagegatana', 'technician', 'resist_fighting', 'ようき', 'AS', ['hagane_dekopin', 'dashinuki_attack', 'mochimono_otoshi', 'tetsudaku_yari']),
  S('sweeper', 'hoshiyomi', 'tensoku', 'covert_cloak', 'おくびょう', 'CS', ['fukai_kokyuu', 'yozora_no_shirube', 'fushigina_katamari', 'hitoyasumi']),
  S('sweeper', 'hoshiyomi', 'tensoku', 'resist_fairy', 'おくびょう', 'CS', ['hisohiso_sakusen', 'yozora_no_shirube', 'fushigina_katamari', 'yakiharai']),
  S('wall', 'shimakujira', 'regenerator', 'covert_cloak', 'ずぶとい', 'HB', ['oonami_zabun', 'kusabana_arashi', 'kururin_turn', 'kuroi_kiri_dama']),
  S('wall', 'shimakujira', 'tide_heart', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'kusabana_arashi', 'suitori_tane', 'hitoyasumi']),
  S('wall', 'minasoko', 'regenerator', 'covert_cloak', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'kururin_turn', 'kuroi_kiri_dama']),
  S('sweeper', 'shinkaiou', 'intimidate', 'resist_fairy', 'ようき', 'AS', ['ten_ni_noboru_mai', 'mizukiri_yaiba', 'mochimono_otoshi', 'hyouga_otoshi']),
  S('sweeper', 'akitsuyu', 'frost_venom', 'clear_berry', 'おくびょう', 'CS', ['bugaku_no_mai', 'suigin_shower', 'reiki_beam', 'oonami_zabun']),
  S('wall', 'akitsuyu', 'steam_veil', 'heavy_boots', 'ずぶとい', 'HB', ['doku_togemaki', 'kuroi_kiri_dama', 'oonami_zabun', 'kururin_turn']),
  S('sweeper', 'suiryuu', 'first_guard', 'super_belt', 'おくびょう', 'CS', ['suiryuu_hou', 'ryuu_todoroki', 'reiki_beam', 'kururin_turn']),
  S('wall', 'ibaragane', 'deep_root', 'heavy_boots', 'しんちょう', 'HD', ['ukiishi_wana', 'suitori_tane', 'tetsudaku_yari', 'taiboku_otoshi']),
  S('breaker', 'ibaragane', 'deep_root', 'resist_fire', 'いじっぱり', 'HA', ['tetsudaku_yari', 'taiboku_otoshi', 'hagane_dekopin', 'dosshiri_press']),
  S('sweeper', 'ginhime', 'iron_core', 'air_balloon', 'ようき', 'AS', ['isami_mai', 'tetsudaku_yari', 'otenba_rush', 'hagane_dekopin']),
  S('wall', 'harukaze', 'wind_keeper', 'covert_cloak', 'ずぶとい', 'HB', ['kazamuki_gaeshi', 'tsukiakari_hou', 'hane_tatamu', 'mouichido']),
  S('sweeper', 'kageryuu', 'levitate', 'clear_berry', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ryuu_tosshin', 'urameshi_konbou', 'shinobiyori']),
  S('breaker', 'enryuu', 'first_guard', 'resist_fairy', 'いじっぱり', 'HA', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ryuu_tsumeato', 'ooyure']),

  // ---- 新規発掘チャレンジャー実戦検証済みセット（Wave 1 & 2 勝率実証組・多彩な型バリエーション）----
  S('pivot', 'tenkuuki', 'analytic', 'heavy_boots', 'ひかえめ', 'HC', ['giniro_beam', 'ookaze_uzu', 'inazuma_gaeri', 'hane_tatamu']),
  S('wall', 'tenkuuki', 'analytic', 'spike_helmet', 'ずぶとい', 'HB', ['giniro_beam', 'ikazuchi_ya', 'ukiishi_wana', 'hane_tatamu']),
  S('wall', 'tenkuuki', 'clear_body', 'moss', 'おだやか', 'HD', ['giniro_beam', 'inazuma_gaeri', 'sutezerifu', 'hane_tatamu']),
  S('breaker', 'tenkuuki', 'analytic', 'battle_vest', 'ひかえめ', 'HC', ['giniro_beam', 'ookaze_uzu', 'ikazuchi_ya', 'inazuma_gaeri']),
  S('wall', 'tenkuuki', 'levitate', 'covert_cloak', 'ずぶとい', 'HB', ['fukai_kokyuu', 'giniro_beam', 'ookaze_uzu', 'hane_tatamu']),
  S('breaker', 'tenkuuki', 'analytic', 'one_glasses', 'ひかえめ', 'HC', ['giniro_beam', 'ookaze_uzu', 'ikazuchi_ya', 'torikaekko']),
  S('pivot', 'sabiwaka', 'rust_coat', 'battle_vest', 'いじっぱり', 'HA', ['mizukiri_yaiba', 'tetsudaku_yari', 'kururin_turn', 'ooyure']),
  S('wall', 'sabiwaka', 'rust_coat', 'spike_helmet', 'わんぱく', 'HB', ['tetsudaku_yari', 'kururin_turn', 'hitoyasumi', 'suigin_shower']),
  S('wall', 'sabiwaka', 'rust_coat', 'moss', 'しんちょう', 'HD', ['tetsudaku_yari', 'kururin_turn', 'hitoyasumi', 'mouichido']),
  S('pivot', 'sabiwaka', 'rust_coat', 'heavy_boots', 'いじっぱり', 'HA', ['mizukiri_yaiba', 'tetsudaku_yari', 'kururin_turn', 'hitoyasumi']),
  S('wall', 'sabiwaka', 'rust_coat', 'covert_cloak', 'わんぱく', 'HB', ['tetsudaku_yari', 'mizukiri_yaiba', 'kururin_turn', 'hitoyasumi']),
  S('pivot', 'sabiwaka', 'rust_coat', 'resist_ground', 'いじっぱり', 'HA', ['mizukiri_yaiba', 'tetsudaku_yari', 'kururin_turn', 'ooyure']),
  S('breaker', 'kamakuran', 'thick_fat', 'heavy_boots', 'ひかえめ', 'HC', ['shimikomu_reiki', 'shakunetsu_hou', 'daichi_unari', 'hitoyasumi']),
  S('wall', 'kamakuran', 'thick_fat', 'battle_vest', 'ひかえめ', 'HC', ['shimikomu_reiki', 'shakunetsu_hou', 'daichi_unari', 'yuki_ooarashi']),
  S('wall', 'kamakuran', 'flash_fire', 'moss', 'おだやか', 'HD', ['fukai_kokyuu', 'shimikomu_reiki', 'shakunetsu_hou', 'hitoyasumi']),
  S('breaker', 'kamakuran', 'thick_fat', 'power_orb', 'ひかえめ', 'HC', ['shimikomu_reiki', 'shakunetsu_hou', 'daichi_unari', 'hitoyasumi']),
  S('wall', 'kamakuran', 'thick_fat', 'covert_cloak', 'ずぶとい', 'HB', ['shimikomu_reiki', 'homura_ibuki', 'yurameku_hidama', 'hitoyasumi']),
  S('lead', 'kamakuran_mihate', 'thick_fat', 'spike_helmet', 'わんぱく', 'HB', ['ooyure', 'hidaruma_tackle', 'ukiishi_wana', 'hitoyasumi']),
  S('wall', 'kamakuran_mihate', 'thick_fat', 'moss', 'わんぱく', 'HB', ['ooyure', 'hidaruma_tackle', 'yurameku_hidama', 'hitoyasumi']),
  S('wall', 'kamakuran_mihate', 'flash_fire', 'heavy_boots', 'いじっぱり', 'HA', ['ooyure', 'hidaruma_tackle', 'igaiga_baramaki', 'hitoyasumi']),
  S('breaker', 'kamakuran_mihate', 'thick_fat', 'battle_vest', 'いじっぱり', 'HA', ['ooyure', 'hidaruma_tackle', 'togari_iwa', 'dosshiri_press']),
  S('wall', 'kamakuran_mihate', 'thick_fat', 'resist_water', 'わんぱく', 'HB', ['ooyure', 'hidaruma_tackle', 'ukiishi_wana', 'hitoyasumi']),
  S('sweeper', 'hauchiwa', 'moxie', 'one_scarf', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'hirahira_gaeri', 'zenryoku_randa']),
  S('breaker', 'hauchiwa', 'moxie', 'one_band', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'dashinuki_attack', 'hirahira_gaeri']),
  S('sweeper', 'hauchiwa', 'moxie', 'heavy_boots', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'hane_tatamu', 'hirahira_gaeri']),
  S('sweeper', 'hauchiwa', 'moxie', 'power_orb', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'dashinuki_attack', 'zenryoku_randa']),
  S('lead', 'hauchiwa', 'moxie', 'endure_sash', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'sutezerifu', 'dashinuki_attack']),
  S('sweeper', 'hauchiwa', 'moxie', 'clear_amulet', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'hirahira_gaeri', 'isami_mai']),
  S('pivot', 'yamibi', 'intimidate', 'heavy_boots', 'わんぱく', 'HB', ['hidaruma_tackle', 'mochimono_otoshi', 'sutezerifu', 'yurameku_hidama']),
  S('pivot', 'yamibi', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['hidaruma_tackle', 'mochimono_otoshi', 'ooyure', 'uraomote_giri']),
  S('wall', 'yamibi', 'intimidate', 'moss', 'しんちょう', 'HD', ['homura_ibuki', 'mochimono_otoshi', 'sutezerifu', 'hitoyasumi']),
  S('pivot', 'yamibi', 'intimidate', 'eject_button', 'わんぱく', 'HB', ['mochimono_otoshi', 'sutezerifu', 'yurameku_hidama', 'hitoyasumi']),
  S('wall', 'tamategame', 'magic_guard', 'power_orb', 'ずぶとい', 'HB', ['fukai_kokyuu', 'oonami_zabun', 'reiki_beam', 'hitoyasumi']),
  S('wall', 'tamategame', 'magic_guard', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'reiki_beam', 'fukai_kokyuu', 'hitoyasumi']),
  S('wall', 'tamategame', 'water_absorb', 'heavy_boots', 'おだやか', 'HD', ['oonami_zabun', 'kururin_turn', 'yurameku_hidama', 'hitoyasumi']),
  S('wall', 'tamategame', 'magic_guard', 'covert_cloak', 'ずぶとい', 'HB', ['fukai_kokyuu', 'oonami_zabun', 'kokoro_oonami', 'hitoyasumi']),
  S('pivot', 'tamategame', 'magic_guard', 'spike_helmet', 'ずぶとい', 'HB', ['oonami_zabun', 'kururin_turn', 'yurameku_hidama', 'hitoyasumi']),
  S('pivot', 'dengasa', 'volt_absorb', 'battle_vest', 'ひかえめ', 'HC', ['inazuma_gaeri', 'doku_dango', 'oonami_zabun', 'ikazuchi_ya']),
  S('pivot', 'dengasa', 'volt_absorb', 'moss', 'おだやか', 'HD', ['inazuma_gaeri', 'doku_dango', 'doku_togemaki', 'hitoyasumi']),
  S('wall', 'dengasa', 'volt_absorb', 'heavy_boots', 'ずぶとい', 'HB', ['inazuma_gaeri', 'doku_dango', 'kuroi_kiri_dama', 'hitoyasumi']),
  S('breaker', 'dengasa', 'volt_absorb', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'ikazuchi_ya', 'doku_dango', 'oonami_zabun']),
  S('sweeper', 'dengasa', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['inazuma_gaeri', 'doku_dango', 'oonami_zabun', 'torikaekko']),
  S('wall', 'dengasa', 'volt_absorb', 'covert_cloak', 'おだやか', 'HD', ['inazuma_gaeri', 'doku_dango', 'mouichido', 'hitoyasumi']),
  S('pivot', 'toudaimori', 'lightning_rod', 'battle_vest', 'ひかえめ', 'HC', ['inazuma_gaeri', 'giniro_beam', 'oonami_zabun', 'ikazuchi_ya']),
  S('wall', 'toudaimori', 'lightning_rod', 'spike_helmet', 'ずぶとい', 'HB', ['inazuma_gaeri', 'giniro_beam', 'oonami_zabun', 'hitoyasumi']),
  S('wall', 'toudaimori', 'lightning_rod', 'moss', 'おだやか', 'HD', ['inazuma_gaeri', 'giniro_beam', 'shibire_nami', 'hitoyasumi']),
  S('breaker', 'toudaimori', 'analytic', 'one_glasses', 'れいせい', 'HC', ['ikazuchi_ya', 'giniro_beam', 'oonami_zabun', 'inazuma_gaeri']),
  S('wall', 'toudaimori', 'sturdy', 'air_balloon', 'ひかえめ', 'HC', ['inazuma_gaeri', 'giniro_beam', 'touki_hadou', 'hitoyasumi']),
  S('wall', 'toudaimori', 'lightning_rod', 'covert_cloak', 'ずぶとい', 'HB', ['inazuma_gaeri', 'giniro_beam', 'mouichido', 'hitoyasumi']),
  S('weather', 'gokousou', 'drought', 'heavy_boots', 'ひかえめ', 'HC', ['shakunetsu_hou', 'kusabana_arashi', 'daichi_unari', 'hitoyasumi']),
  S('weather', 'gokousou', 'drought', 'clear_berry', 'れいせい', 'HC', ['sakasama_heya', 'shakunetsu_hou', 'kusabana_arashi', 'daichi_unari']),
  S('weather', 'gokousou', 'drought', 'kagerou_rock', 'ずぶとい', 'HB', ['shakunetsu_hou', 'kusabana_arashi', 'nenne_kona', 'hitoyasumi']),
  S('weather', 'gokousou', 'drought', 'moss', 'おだやか', 'HD', ['homura_ibuki', 'kusabana_arashi', 'suitori_tane', 'hitoyasumi']),
  S('breaker', 'gokousou', 'drought', 'one_glasses', 'ひかえめ', 'HC', ['shakunetsu_hou', 'kusabana_arashi', 'daichi_unari', 'hidamari_hou']),
  S('weather', 'gokousou', 'drought', 'covert_cloak', 'ひかえめ', 'HC', ['shakunetsu_hou', 'kusabana_arashi', 'yurameku_hidama', 'hitoyasumi']),
  S('breaker', 'mizusashi', 'adaptability', 'one_band', 'ようき', 'AS', ['hayabusa_otoshi', 'mizukiri_yaiba', 'kururin_turn', 'shibuki_dash']),
  S('sweeper', 'mizusashi', 'swift_swim', 'power_orb', 'ようき', 'AS', ['mizukiri_yaiba', 'hayabusa_otoshi', 'kururin_turn', 'shibuki_dash']),
  S('pivot', 'mizusashi', 'adaptability', 'heavy_boots', 'ようき', 'AS', ['hayabusa_otoshi', 'mizukiri_yaiba', 'kururin_turn', 'hane_tatamu']),
  S('sweeper', 'mizusashi', 'adaptability', 'one_scarf', 'ようき', 'AS', ['hayabusa_otoshi', 'mizukiri_yaiba', 'kururin_turn', 'sutezerifu']),
  S('sweeper', 'mizusashi', 'adaptability', 'clear_amulet', 'ようき', 'AS', ['isami_mai', 'hayabusa_otoshi', 'mizukiri_yaiba', 'shibuki_dash']),
  S('lead', 'mizusashi', 'adaptability', 'endure_sash', 'ようき', 'AS', ['hayabusa_otoshi', 'mizukiri_yaiba', 'sutezerifu', 'shibuki_dash']),
  S('sweeper', 'tonboryu', 'swift_swim', 'clear_amulet', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tosshin', 'mizukiri_yaiba', 'hirahira_gaeri']),
  S('sweeper', 'tonboryu', 'speed_boost', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ookabuto_zuki', 'ryuu_tosshin', 'mizukiri_yaiba']),
  S('breaker', 'tonboryu', 'swift_swim', 'one_band', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tosshin', 'mizukiri_yaiba', 'hirahira_gaeri']),
  S('wall', 'dokugasa_mihate', 'regenerator', 'moss', 'ずぶとい', 'HB', ['doku_dango', 'kokoro_oonami', 'hitoyasumi', 'sutezerifu']),
  S('lead', 'dokugasa_mihate', 'regenerator', 'mental_herb', 'れいせい', 'HC', ['sakasama_heya', 'doku_dango', 'kokoro_oonami', 'sutezerifu']),
  S('wall', 'dokugasa_mihate', 'regenerator', 'heavy_boots', 'おだやか', 'HD', ['doku_dango', 'doku_togemaki', 'hitoyasumi', 'sutezerifu']),
  S('wall', 'matsuryu', 'regenerator', 'moss', 'わんぱく', 'HB', ['taiboku_otoshi', 'ooyure', 'ryuu_nirami', 'ukiishi_wana']),
  S('breaker', 'matsuryu', 'regenerator', 'battle_vest', 'いじっぱり', 'HA', ['taiboku_otoshi', 'ryuu_tosshin', 'ooyure', 'dosshiri_press']),
  S('wall', 'matsuryu', 'overcoat', 'spike_helmet', 'わんぱく', 'HB', ['taiboku_otoshi', 'ooyure', 'suitori_tane', 'hinata_gochisou']),
  S('wall', 'yuagari', 'regenerator', 'heavy_boots', 'おだやか', 'HD', ['homura_ibuki', 'kururin_turn', 'hitoyasumi', 'yurameku_hidama']),
  S('pivot', 'yuagari', 'regenerator', 'moss', 'おだやか', 'HD', ['shakunetsu_hou', 'kururin_turn', 'hitoyasumi', 'yurameku_hidama']),
  S('wall', 'yuagari', 'thick_fat', 'spike_helmet', 'ずぶとい', 'HB', ['homura_ibuki', 'nemuke_sasoi', 'kururin_turn', 'hitoyasumi']),
  S('lead', 'mineoroshi', 'technician', 'endure_sash', 'ようき', 'AS', ['bikkuri_pachin', 'shunkan_jab', 'zenryoku_randa', 'hyouga_otoshi']),
  S('breaker', 'mineoroshi', 'technician', 'one_band', 'ようき', 'AS', ['bikkuri_pachin', 'shunkan_jab', 'zenryoku_randa', 'hyouga_otoshi']),
  S('sweeper', 'mineoroshi', 'technician', 'power_orb', 'ようき', 'AS', ['shunkan_jab', 'zenryoku_randa', 'hyouga_otoshi', 'mochimono_otoshi']),
  S('pivot', 'mineoroshi', 'technician', 'heavy_boots', 'ようき', 'AS', ['bikkuri_pachin', 'shunkan_jab', 'sutezerifu', 'mochimono_otoshi']),
  S('sweeper', 'kineusa', 'iron_fist', 'power_orb', 'ようき', 'AS', ['shunkan_jab', 'otenba_rush', 'zenryoku_randa', 'kaen_kobushi']),
  S('lead', 'kineusa', 'scrappy', 'endure_sash', 'ようき', 'AS', ['bikkuri_pachin', 'shunkan_jab', 'otenba_rush', 'zenryoku_randa']),
  S('breaker', 'bugakuhime', 'competitive', 'heavy_boots', 'おくびょう', 'CS', ['tsukiakari_hou', 'doku_dango', 'hisohiso_sakusen', 'mouichido']),
  S('breaker', 'bugakuhime', 'competitive', 'power_orb', 'おくびょう', 'CS', ['tsukiakari_hou', 'doku_dango', 'hisohiso_sakusen', 'tsukiyo_iyashi']),
  S('breaker', 'ashinami', 'mure_no_kizuna', 'one_scarf', 'ようき', 'AS', ['masshigura', 'hirahira_gaeri', 'ooyure', 'mochimono_otoshi']),
  S('sweeper', 'ashinami', 'reckless', 'power_orb', 'ようき', 'AS', ['masshigura', 'hayate_gotoku', 'zenryoku_randa', 'hirahira_gaeri']),
  S('lead', 'ashinami', 'mure_no_kizuna', 'endure_sash', 'ようき', 'AS', ['bikkuri_pachin', 'hayate_gotoku', 'hirahira_gaeri', 'mochimono_otoshi']),
  S('breaker', 'ashinami', 'mure_no_kizuna', 'heavy_boots', 'ようき', 'AS', ['masshigura', 'hayate_gotoku', 'hirahira_gaeri', 'sutezerifu']),
  S('lead', 'kirizou', 'iron_barbs', 'heavy_boots', 'わんぱく', 'HB', ['ukiishi_wana', 'hagane_dekopin', 'hirahira_gaeri', 'dosshiri_press']),
  S('wall', 'kirizou', 'iron_barbs', 'moss', 'わんぱく', 'HB', ['ukiishi_wana', 'tetsukabuto_zutsuki', 'hirahira_gaeri', 'dosshiri_press']),
  S('breaker', 'kirizou', 'sturdy', 'one_band', 'いじっぱり', 'HA', ['hagane_dekopin', 'ookabuto_zuki', 'hirahira_gaeri', 'ooyure']),
  S('pivot', 'ikariika', 'defiant', 'battle_vest', 'いじっぱり', 'HA', ['mizukiri_yaiba', 'tetsukabuto_zutsuki', 'kururin_turn', 'mochimono_otoshi']),
  S('wall', 'ikariika', 'sturdy', 'spike_helmet', 'わんぱく', 'HB', ['kururin_turn', 'tetsukabuto_zutsuki', 'mochimono_otoshi', 'hitoyasumi']),
  S('breaker', 'ikariika', 'defiant', 'one_band', 'いじっぱり', 'HA', ['mizukiri_yaiba', 'tetsukabuto_zutsuki', 'shibuki_dash', 'kururin_turn']),
  S('breaker', 'tsuchizumou', 'guts', 'ember_orb', 'いじっぱり', 'HA', ['ooyure', 'zenryoku_randa', 'ikitsugi_punch', 'mochimono_otoshi']),

  // ---- リベンジ新開拓型（v2 低迷組の巻き返し専用セット＆1,000構築用マイナーチェンジ派生）----
  S('pivot', 'takiwatari', 'dual_craft', 'battle_vest', 'むじゃき', 'AS', ['shimikomu_reiki', 'kururin_turn', 'hayate_gotoku', 'shizuku_uchi']),
  S('breaker', 'takiwatari', 'dual_craft', 'one_band', 'ようき', 'AS', ['masshigura', 'hayate_gotoku', 'kururin_turn', 'zenryoku_randa']),
  S('lead', 'takiwatari', 'dual_craft', 'endure_sash', 'むじゃき', 'AS', ['bikkuri_pachin', 'shimikomu_reiki', 'sutezerifu', 'hayate_gotoku']),
  S('breaker', 'kuwamogu', 'tough_claws', 'one_band', 'ようき', 'AS', ['ooyure', 'tetsukabuto_zutsuki', 'hagane_dekopin', 'hayate_gotoku']),
  S('lead', 'kuwamogu', 'tough_claws', 'endure_sash', 'ようき', 'AS', ['ukiishi_wana', 'ooyure', 'hagane_dekopin', 'mochimono_otoshi']),
  S('sweeper', 'kuwamogu', 'sand_rush', 'clear_amulet', 'ようき', 'AS', ['isami_mai', 'ooyure', 'tetsukabuto_zutsuki', 'togari_iwa']),
  S('pivot', 'suiryuu', 'steam_veil', 'battle_vest', 'おくびょう', 'CS', ['suiryuu_hou', 'ryuu_todoroki', 'reiki_beam', 'kururin_turn']),
  S('sweeper', 'suiryuu', 'first_guard', 'heavy_boots', 'おくびょう', 'CS', ['suiryuu_hou', 'tsukiakari_hou', 'reiki_beam', 'kururin_turn']),
  S('wall', 'suiryuu', 'steam_veil', 'moss', 'ずぶとい', 'HB', ['yuge_bakuhatsu', 'ryuu_nirami', 'kururin_turn', 'tsukiakari_hou']),
  S('lead', 'harukaze', 'first_guard', 'endure_sash', 'おくびょう', 'CS', ['nenne_kona', 'sutezerifu', 'tsukiakari_hou', 'kazamuki_gaeshi']),
  S('sweeper', 'harukaze', 'first_guard', 'power_orb', 'おくびょう', 'CS', ['tsukiakari_hou', 'ookaze_uzu', 'kokoro_oonami', 'hane_tatamu']),
  S('sweeper', 'harukaze', 'wind_keeper', 'one_scarf', 'おくびょう', 'CS', ['tsukiakari_hou', 'ookaze_uzu', 'sutezerifu', 'torikaekko']),
  S('wall', 'tokowaka', 'multiscale', 'heavy_boots', 'ずぶとい', 'HB', ['ryuu_nirami', 'inazuma_gaeri', 'shakunetsu_hou', 'hitoyasumi']),
  S('sweeper', 'tokowaka', 'multiscale', 'clear_berry', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ryuu_tosshin', 'uraomote_giri', 'hitoyasumi']),
  S('wall', 'tokowaka', 'multiscale', 'moss', 'おだやか', 'HD', ['ryuu_todoroki', 'shakunetsu_hou', 'inazuma_gaeri', 'hitoyasumi']),
  S('wall', 'hoshiryu', 'levitate', 'moss', 'おくびょう', 'CS', ['tsukiakari_hou', 'shakunetsu_hou', 'kazamuki_gaeshi', 'hitoyasumi']),
  S('sweeper', 'hoshiryu', 'star_charge', 'power_orb', 'おくびょう', 'CS', ['ryuu_todoroki', 'tsukiakari_hou', 'shakunetsu_hou', 'hitoyasumi']),
  S('pivot', 'hoshiryu', 'terrain_breaker', 'heavy_boots', 'おくびょう', 'CS', ['ryuu_todoroki', 'niwa_kuzushi', 'mouichido', 'hitoyasumi']),
  S('lead', 'kagegatana', 'technician', 'endure_sash', 'ようき', 'AS', ['hagane_dekopin', 'mochimono_otoshi', 'sutezerifu', 'zenryoku_randa']),
  S('breaker', 'kagegatana', 'technician', 'resist_fire', 'ようき', 'AS', ['hagane_dekopin', 'tetsudaku_yari', 'mochimono_otoshi', 'mikiri_step']),
  S('lead', 'haniwaou', 'sand_stream', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'dosshiri_press', 'hitoyasumi']),
  S('wall', 'haniwaou', 'sand_stream', 'moss', 'わんぱく', 'HB', ['ukiishi_wana', 'igaiga_baramaki', 'ooyure', 'hitoyasumi']),
  S('breaker', 'haniwaou', 'bold_stance', 'battle_vest', 'いじっぱり', 'HA', ['ooyure', 'togari_iwa', 'ikitsugi_punch', 'dosshiri_press']),
  S('pivot', 'jaodori', 'intimidate', 'heavy_boots', 'わんぱく', 'HB', ['bikkuri_pachin', 'sutezerifu', 'hayate_gotoku', 'hitoyasumi']),
  S('pivot', 'jaodori', 'intimidate', 'eject_pack', 'いじっぱり', 'HA', ['bikkuri_pachin', 'sutezerifu', 'hayate_gotoku', 'dosshiri_press']),
  S('breaker', 'jaodori', 'technician', 'power_orb', 'いじっぱり', 'HA', ['bikkuri_pachin', 'hayate_gotoku', 'futamata_shippo', 'dosshiri_press']),

  // ---- 1,000 構築用・上位メタ常連の微細な型違い（持ち物・特性・技マイナーチェンジ）----
  S('breaker', 'sunahayate', 'multiscale', 'resist_fairy', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'hayate_gotoku']),
  S('pivot', 'sunahayate', 'multiscale', 'eject_pack', 'いじっぱり', 'HA', ['ooyure', 'hayabusa_otoshi', 'hayate_gotoku', 'hane_tatamu']),
  S('sweeper', 'kagurabi', 'magic_guard', 'clear_berry', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'homura_ibuki']),
  S('pivot', 'kagurabi', 'competitive', 'heavy_boots', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'torikaekko']),
  S('pivot', 'himeikazuchi', 'volt_absorb', 'eject_pack', 'おくびょう', 'CS', ['inazuma_gaeri', 'tsukiakari_hou', 'reiki_beam', 'ikazuchi_ya']),
  S('sweeper', 'himeikazuchi', 'volt_absorb', 'resist_ground', 'おくびょう', 'CS', ['hisohiso_sakusen', 'ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam']),
  S('wall', 'shimakujira', 'regenerator', 'spike_helmet', 'ずぶとい', 'HB', ['oonami_zabun', 'kusabana_arashi', 'kururin_turn', 'hitoyasumi']),
  S('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['uminari_ikari', 'kusabana_arashi', 'reiki_beam', 'kururin_turn']),
  S('wall', 'nagiuta', 'regenerator', 'spike_helmet', 'ずぶとい', 'HB', ['oonami_zabun', 'tsukiakari_hou', 'kururin_turn', 'tsukiyo_iyashi']),
  S('pivot', 'hibasami', 'flash_fire', 'eject_button', 'わんぱく', 'HB', ['hirahira_gaeri', 'mochimono_otoshi', 'hagane_dekopin', 'hane_tatamu']),
  S('wall', 'fuyugane', 'iron_core', 'moss', 'しんちょう', 'HD', ['tetsudaku_yari', 'hyouga_otoshi', 'subayai_tsurara', 'hitoyasumi']),
  S('sweeper', 'tsuchihime', 'tough_claws', 'resist_water', 'ようき', 'AS', ['isami_mai', 'ooyure', 'otenba_rush', 'togari_iwa']),
  S('breaker', 'oboromusha', 'mold_breaker', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'shinobiyori']),
  S('wall', 'ryuugane', 'iron_core', 'spike_helmet', 'ずぶとい', 'HB', ['suigin_shower', 'ryuu_todoroki', 'inazuma_gaeri', 'dosshiri_press']),
  S('pivot', 'arashiwashi', 'lightning_rod', 'spike_helmet', 'わんぱく', 'HB', ['kururin_turn', 'sakamaku_taki', 'hayabusa_otoshi', 'hane_tatamu']),
  S('wall', 'minasoko', 'regenerator', 'clear_amulet', 'いじっぱり', 'HA', ['ooyure', 'mizukiri_yaiba', 'kururin_turn', 'hyouga_otoshi']),
  S('wall', 'shiroganezuru', 'iron_barbs', 'moss', 'しんちょう', 'HD', ['ukiishi_wana', 'kanazuchi_uchi', 'hayabusa_otoshi', 'hane_tatamu']),
];
