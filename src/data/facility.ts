/**
 * バトル施設「かざしるべの やかた」のデータ（クリア後。アマツシマの にしの こじま）。
 * - あいての くみあわせ（FACILITY_SETS）: 種族・わざ・せいかく・どりょくち・もちもの・とくせい。ランク 1〜5（つよさ）
 * - トレーナーの かたがき・なまえ、やかたの あるじ ミカゼの てもち
 * - ポイント（BP）の もらいかたと、こうかんの しなもの
 * しくみ（えらび方・れんしょうの きろく）は src/game/facility.ts、画面は src/ui/facilityMenu.ts、マップは src/world/maps/facility.ts。
 * ここの 種族は src/world/maps に 書かないので、tests/coverage.test.ts の「手に入るか」には かぞえない。
 */
import type { Stats } from './schema';

/** 施設の なまえ（会話・看板・トレーナーカード） */
export const FACILITY_NAME = 'かざしるべの やかた';

/** 出せない 種族（ちからが ずばぬけた 伝説。ほかの 伝説・準伝説は 出せる） */
export const FACILITY_BANNED: readonly string[] = ['amakakeru', 'tsuchinomiya', 'kakehashi'];

/** どりょくちの ふりかた（H=HP A=こうげき B=ぼうぎょ C=とくこう D=とくぼう S=すばやさ。252+252+4） */
export type EvSpread = 'AS' | 'CS' | 'HA' | 'HC' | 'HB' | 'HD';
export const EV_SPREADS: Record<EvSpread, Partial<Stats>> = {
  AS: { hp: 4, atk: 252, spe: 252 },
  CS: { hp: 4, spa: 252, spe: 252 },
  HA: { hp: 252, atk: 252, spd: 4 },
  HC: { hp: 252, spa: 252, def: 4 },
  HB: { hp: 252, def: 252, spd: 4 },
  HD: { hp: 252, spd: 252, def: 4 },
};

/** あいての 1 ぴき（レベルは ルールで そろえる） */
export interface FacilitySet {
  /** 1〜5。れんしょうが のびるほど 上の ランクが 出る */
  tier: 1 | 2 | 3 | 4 | 5;
  species: string;
  ability: string;
  item: string;
  nature: string;
  ev: EvSpread;
  moves: string[];
}

const S = (tier: FacilitySet['tier'], species: string, ability: string, item: string, nature: string, ev: EvSpread, moves: string[]): FacilitySet =>
  ({ tier, species, ability, item, nature, ev, moves });

/**
 * あいての くみあわせ。ランクの めやす: 1 = 進化の とちゅう・しゅぞくちの ひくい さいしゅう進化、2 = 480〜485、3 = 490〜495、
 * 4 = 500 いじょう（と 3 の べつの かた）、5 = 600 ぞく・準伝説（と 4 の べつの かた）。
 * わざは その種族が おぼえる わざ（レベル・まきもの）だけ（tests/facility.test.ts で たしかめる）。
 */
export const FACILITY_SETS: FacilitySet[] = [
  // ---- ランク1
  S(1, 'bakedanu', 'prankster', 'future_shard', 'いじっぱり', 'AS', ['taiboku_otoshi', 'ooyure', 'mochimono_otoshi', 'isami_mai']),
  S(1, 'hiitachi', 'flash_fire', 'future_shard', 'ようき', 'AS', ['hidaruma_tackle', 'nagareboshi_punch', 'dosshiri_press', 'isami_mai']),
  S(1, 'namihashi', 'torrent', 'future_shard', 'ひかえめ', 'CS', ['uminari_ikari', 'hibikiwataru_koe', 'reiki_beam', 'gacchiri_guard']),
  S(1, 'nebukuro', 'thick_fat', 'moss', 'ようき', 'AS', ['masshigura', 'ooyure', 'donguri_hou', 'isami_mai']),
  S(1, 'watagumo', 'misty_surge', 'future_shard', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'kokoro_oonami', 'fukai_kokyuu']),
  S(1, 'kuwamogu', 'tough_claws', 'clear_berry', 'ようき', 'AS', ['nagareboshi_punch', 'ooyure', 'hayate_gotoku', 'isami_mai']),
  S(1, 'henoheno', 'tinted_lens', 'full_berry', 'ひかえめ', 'CS', ['kusabana_arashi', 'obake_dama', 'kokoro_oonami', 'hisohiso_sakusen']),
  S(1, 'fukumaneki', 'technician', 'clear_berry', 'ひかえめ', 'CS', ['tsukiakari_hou', 'hoshikuzu_shower', 'kokoro_oonami', 'fukai_kokyuu']),
  S(1, 'yakkodako', 'aerilate', 'clear_berry', 'ようき', 'AS', ['zenryoku_randa', 'hayate_gotoku', 'mochimono_otoshi', 'isami_mai']),
  S(1, 'dokugasa', 'regenerator', 'charm_grass', 'しんちょう', 'HD', ['taiboku_otoshi', 'doku_oonadare', 'ooyure', 'hitoyasumi']),
  S(1, 'ayatori', 'sniper', 'crit_lens', 'ようき', 'AS', ['ookabuto_zuki', 'mochimono_otoshi', 'murasaki_hari', 'isami_mai']),
  S(1, 'kiraseki', 'sturdy', 'future_shard', 'わんぱく', 'HB', ['inochigake_zutsuki', 'ooyure', 'biribiri_punch', 'hitoyasumi']),
  S(1, 'torokkon', 'sturdy', 'moss', 'ようき', 'AS', ['inochigake_zutsuki', 'nagareboshi_punch', 'ooyure', 'tsurutsuru_migaki']),
  S(1, 'mizusashi', 'sniper', 'crit_lens', 'ようき', 'AS', ['hayabusa_otoshi', 'mizukiri_yaiba', 'tetsukabuto_zutsuki', 'isami_mai']),
  S(1, 'birisuzume', 'volt_absorb', 'moss', 'ようき', 'AS', ['hayabusa_otoshi', 'raikou_tosshin', 'nagareboshi_punch', 'isami_mai']),
  S(1, 'horafuki', 'competitive', 'moss', 'ずぶとい', 'HB', ['hibikiwataru_koe', 'houseki_beam', 'oonami_zabun', 'hitoyasumi']),
  S(1, 'kamakuran', 'thick_fat', 'charm_ice', 'ずぶとい', 'HB', ['shakunetsu_hou', 'reiki_beam', 'hibikiwataru_koe', 'hitoyasumi']),
  S(1, 'kokeshin', 'magic_guard', 'wise_glasses', 'おだやか', 'HD', ['tsukiakari_hou', 'obake_dama', 'kokoro_oonami', 'hitoyasumi']),
  S(1, 'fuuriri', 'serene_grace', 'full_berry', 'おくびょう', 'CS', ['kokoro_oonami', 'ookaze_uzu', 'tsukiakari_hou', 'fukai_kokyuu']),
  S(1, 'tsukimidango', 'regenerator', 'moss', 'おだやか', 'HD', ['kokoro_oonami', 'hibikiwataru_koe', 'tsukiakari_hou', 'hitoyasumi']),
  S(1, 'karamusha', 'sturdy', 'future_shard', 'いじっぱり', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'isami_mai']),
  S(1, 'yamianko', 'intimidate', 'future_shard', 'いじっぱり', 'AS', ['mizukiri_yaiba', 'mochimono_otoshi', 'murasaki_hari', 'isami_mai']),
  S(1, 'kumotatsu', 'pixilate', 'future_shard', 'いじっぱり', 'AS', ['ryuu_tsumeato', 'yasegaman', 'kirimomi_kuchibashi', 'ten_ni_noboru_mai']),
  // ---- ランク2
  S(2, 'hanasakainu', 'sand_rush', 'full_berry', 'ようき', 'AS', ['ooyure', 'otenba_rush', 'donguri_hou', 'isami_mai']),
  S(2, 'sumougaeru', 'guts', 'ember_orb', 'ようき', 'AS', ['zenryoku_randa', 'mizukiri_yaiba', 'ooyure', 'isami_mai']),
  S(2, 'kaitou', 'technician', 'moss', 'ようき', 'AS', ['masshigura', 'gabutto_hitokami', 'chonchon_geri', 'isami_mai']),
  S(2, 'kirizou', 'sturdy', 'crit_lens', 'ようき', 'AS', ['ookabuto_zuki', 'nagareboshi_punch', 'ooyure', 'togari_iwa']),
  S(2, 'hagoromo', 'technician', 'one_glasses', 'おくびょう', 'CS', ['kusabana_arashi', 'ookaze_uzu', 'tsukiakari_hou', 'hibikiwataru_koe']),
  S(2, 'hikarimai', 'tinted_lens', 'moss', 'おくびょう', 'CS', ['ikazuchi_ya', 'bunbun_chorus', 'tsukiakari_hou', 'habataki_mai']),
  S(2, 'kamakenpou', 'technician', 'moss', 'ようき', 'AS', ['zenryoku_randa', 'mochimono_otoshi', 'sora_circus', 'kitae_naoshi']),
  S(2, 'nishikimori', 'grassy_surge', 'power_orb', 'ようき', 'AS', ['masshigura', 'ooyure', 'otenba_rush', 'isami_mai']),
  S(2, 'uwabami', 'intimidate', 'endure_sash', 'いじっぱり', 'AS', ['ooyure', 'doku_oonadare', 'mochimono_otoshi', 'isami_mai']),
  S(2, 'koumorigasa', 'unaware', 'full_berry', 'おくびょう', 'CS', ['obake_dama', 'ookaze_uzu', 'kokoro_oonami', 'hisohiso_sakusen']),
  S(2, 'maruuroko', 'solid_rock', 'spike_helmet', 'わんぱく', 'HB', ['inochigake_zutsuki', 'ooyure', 'tetsukabuto_zutsuki', 'ukiishi_wana']),
  S(2, 'tsuruhashigi', 'sheer_force', 'endure_sash', 'ようき', 'AS', ['inochigake_zutsuki', 'hayabusa_otoshi', 'ooyure', 'isami_mai']),
  S(2, 'hanzaki', 'regenerator', 'clear_berry', 'わんぱく', 'HB', ['ooyure', 'mizukiri_yaiba', 'togari_iwa', 'ukiishi_wana']),
  S(2, 'naridaiko', 'electric_surge', 'full_berry', 'いじっぱり', 'AS', ['zenryoku_randa', 'raikou_tosshin', 'ooyure', 'isami_mai']),
  S(2, 'dengasa', 'volt_absorb', 'moss', 'おくびょう', 'CS', ['doku_dango', 'ikazuchi_ya', 'oonami_zabun', 'fukai_kokyuu']),
  S(2, 'ikariika', 'defiant', 'endure_sash', 'いじっぱり', 'AS', ['mizukiri_yaiba', 'nagareboshi_punch', 'urameshi_konbou', 'isami_mai']),
  S(2, 'gangaze', 'rough_skin', 'spike_helmet', 'わんぱく', 'HB', ['doku_oonadare', 'mizukiri_yaiba', 'ooyure', 'moudoku_shizuku']),
  S(2, 'okibi', 'flash_fire', 'clear_berry', 'ゆうかん', 'HA', ['hidaruma_tackle', 'togari_iwa', 'ooyure', 'ukiishi_wana']),
  S(2, 'tamahanabi', 'competitive', 'one_glasses', 'おくびょう', 'CS', ['shakunetsu_hou', 'tsukiakari_hou', 'hibikiwataru_koe', 'ikazuchi_ya']),
  S(2, 'yunohana', 'poison_heal', 'poison_orb', 'おくびょう', 'CS', ['shakunetsu_hou', 'doku_dango', 'hibikiwataru_koe', 'daichi_unari']),
  S(2, 'ginyoku', 'insomnia', 'power_orb', 'おくびょう', 'CS', ['reiki_beam', 'ookaze_uzu', 'kokoro_oonami', 'fukai_kokyuu']),
  S(2, 'furappe', 'refrigerate', 'power_orb', 'おくびょう', 'CS', ['hibikiwataru_koe', 'tsukiakari_hou', 'oonami_zabun', 'fukai_kokyuu']),
  S(2, 'yomiakari', 'flash_fire', 'full_berry', 'おくびょう', 'CS', ['shakunetsu_hou', 'obake_dama', 'kokoro_oonami', 'hisohiso_sakusen']),
  S(2, 'daikichi', 'psychic_surge', 'endure_sash', 'おくびょう', 'CS', ['tsukiakari_hou', 'kokoro_oonami', 'hibikiwataru_koe', 'fukai_kokyuu']),
  S(2, 'runemask', 'magic_guard', 'clear_berry', 'わんぱく', 'HB', ['inochigake_zutsuki', 'ooyure', 'urameshi_konbou', 'ukiishi_wana']),
  S(2, 'kohakubane', 'tinted_lens', 'one_band', 'ようき', 'AS', ['inochigake_zutsuki', 'ookabuto_zuki', 'ooyure', 'sora_circus']),
  S(2, 'karakurimaru', 'iron_fist', 'power_orb', 'いじっぱり', 'AS', ['zenryoku_randa', 'nagareboshi_punch', 'togari_iwa', 'isami_mai']),
  S(2, 'tenkuuki', 'levitate', 'power_orb', 'ひかえめ', 'CS', ['giniro_beam', 'ookaze_uzu', 'kokoro_oonami', 'fukai_kokyuu']),
  S(2, 'kiraboshi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['tsukiakari_hou', 'kokoro_oonami', 'shakunetsu_hou', 'fukai_kokyuu']),
  S(2, 'senbazuru', 'serene_grace', 'full_berry', 'おくびょう', 'CS', ['tsukiakari_hou', 'ookaze_uzu', 'kokoro_oonami', 'fukai_kokyuu']),
  S(2, 'abekobe', 'prankster', 'moss', 'ようき', 'AS', ['mochimono_otoshi', 'otenba_rush', 'hirameki_zutsuki', 'isami_mai']),
  // ---- ランク3
  S(3, 'kazamidori', 'super_luck', 'crit_lens', 'ようき', 'AS', ['masshigura', 'hayabusa_otoshi', 'mochimono_otoshi', 'isami_mai']),
  S(3, 'watahime', 'misty_surge', 'moss', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'kokoro_oonami', 'fukai_kokyuu']),
  S(3, 'kineusa', 'guts', 'ember_orb', 'ようき', 'AS', ['zenryoku_randa', 'otenba_rush', 'ooyure', 'isami_mai']),
  S(3, 'hauchiwa', 'moxie', 'endure_sash', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'nagareboshi_punch', 'isami_mai']),
  S(3, 'moushishi', 'thick_fat', 'power_orb', 'ようき', 'AS', ['masshigura', 'ooyure', 'togari_iwa', 'isami_mai']),
  S(3, 'tonboryu', 'speed_boost', 'moss', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tsumeato', 'mizukiri_yaiba', 'ten_ni_noboru_mai']),
  S(3, 'toudaimori', 'sturdy', 'spike_helmet', 'れいせい', 'HC', ['ikazuchi_ya', 'giniro_beam', 'oonami_zabun', 'hitoyasumi']),
  S(3, 'sangohime', 'storm_drain', 'crit_lens', 'ひかえめ', 'CS', ['uminari_ikari', 'tsukiakari_hou', 'doku_dango', 'hibikiwataru_koe']),
  S(3, 'tamategame', 'magic_guard', 'clear_berry', 'ずぶとい', 'HB', ['uminari_ikari', 'kokoro_oonami', 'hibikiwataru_koe', 'hitoyasumi']),
  S(3, 'hikeri', 'speed_boost', 'full_berry', 'ようき', 'AS', ['zenryoku_randa', 'hidaruma_tackle', 'ooyure', 'isami_mai']),
  S(3, 'yuagari', 'thick_fat', 'clear_berry', 'わんぱく', 'HB', ['masshigura', 'ooyure', 'mizukiri_yaiba', 'hitoyasumi']),
  S(3, 'fubukimashira', 'inner_focus', 'endure_sash', 'ようき', 'AS', ['zenryoku_randa', 'hyouga_otoshi', 'ooyure', 'kitae_naoshi']),
  S(3, 'tsuraragi', 'sturdy', 'moss', 'ようき', 'AS', ['nagareboshi_punch', 'hyouga_otoshi', 'ooyure', 'isami_mai']),
  S(3, 'kageegitsune', 'prankster', 'full_berry', 'おくびょう', 'CS', ['obake_dama', 'yamiiro_wave', 'shakunetsu_hou', 'hisohiso_sakusen']),
  S(3, 'tekkougyo', 'strong_jaw', 'clear_berry', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'mizukiri_yaiba', 'garigari_kajiri', 'hitoyasumi']),
  S(3, 'hibanryu', 'sturdy', 'full_berry', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'hidaruma_tackle', 'ooyure', 'tsurutsuru_migaki']),
  S(3, 'kodairyu', 'thick_fat', 'moss', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'ryuu_tsumeato', 'ooyure', 'ukiishi_wana']),
  S(3, 'raiun', 'drizzle', 'one_glasses', 'おくびょう', 'CS', ['ikazuchi_ya', 'ookaze_uzu', 'oonami_zabun', 'hibikiwataru_koe']),
  S(3, 'kazebukuro', 'aerilate', 'wide_lens', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'hane_tatamu']),
  S(3, 'kanabou', 'intimidate', 'endure_sash', 'いじっぱり', 'AS', ['zenryoku_randa', 'mochimono_otoshi', 'ooyure', 'isami_mai']),
  S(3, 'tsukigane', 'sturdy', 'moss', 'ゆうかん', 'HA', ['urameshi_konbou', 'nagareboshi_punch', 'ooyure', 'gacchiri_guard']),
  S(3, 'kintsugi', 'regenerator', 'clear_berry', 'れいせい', 'HC', ['kokoro_oonami', 'daichi_unari', 'tsukiakari_hou', 'ukiishi_wana']),
  S(3, 'houkiboshi', 'levitate', 'endure_sash', 'おくびょう', 'CS', ['reiki_beam', 'houseki_beam', 'tsukiakari_hou', 'fukai_kokyuu']),
  // ---- ランク4
  S(4, 'oobake', 'prankster', 'power_orb', 'いじっぱり', 'AS', ['taiboku_otoshi', 'mochimono_otoshi', 'ooyure', 'isami_mai']),
  S(4, 'hibanagiri', 'flash_fire', 'one_band', 'ようき', 'AS', ['hidaruma_tackle', 'nagareboshi_punch', 'mochimono_otoshi', 'dosshiri_press']),
  S(4, 'narukamo', 'torrent', 'wise_glasses', 'おくびょう', 'CS', ['uminari_ikari', 'ikazuchi_ya', 'hibikiwataru_koe', 'shibire_nami']),
  S(4, 'kazamidori', 'keen_eye', 'one_scarf', 'ようき', 'AS', ['masshigura', 'hayabusa_otoshi', 'mochimono_otoshi', 'nagareboshi_punch']),
  S(4, 'watahime', 'chlorophyll', 'charm_grass', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'kokoro_oonami', 'gacchiri_guard']),
  S(4, 'kineusa', 'iron_fist', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'otenba_rush', 'ooyure', 'shunkan_jab']),
  S(4, 'hauchiwa', 'super_luck', 'one_scarf', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'nagareboshi_punch', 'dosshiri_press']),
  S(4, 'moushishi', 'reckless', 'wide_lens', 'ようき', 'AS', ['masshigura', 'ooyure', 'togari_iwa', 'dosshiri_press']),
  S(4, 'raiseki', 'sturdy', 'moss', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'raikou_tosshin', 'ooyure', 'shibire_nami']),
  S(4, 'tonboryu', 'compound_eyes', 'one_scarf', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tsumeato', 'mizukiri_yaiba', 'sora_circus']),
  S(4, 'toudaimori', 'analytic', 'clear_berry', 'れいせい', 'HC', ['ikazuchi_ya', 'giniro_beam', 'oonami_zabun', 'hitoyasumi']),
  S(4, 'sangohime', 'water_veil', 'one_scarf', 'おくびょう', 'CS', ['uminari_ikari', 'tsukiakari_hou', 'doku_dango', 'hibikiwataru_koe']),
  S(4, 'tamategame', 'water_absorb', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'kokoro_oonami', 'reiki_beam', 'hitoyasumi']),
  S(4, 'tsurugiuo', 'justified', 'power_orb', 'ようき', 'AS', ['zenryoku_randa', 'mizukiri_yaiba', 'tetsukabuto_zutsuki', 'isami_mai']),
  S(4, 'shiokaze', 'multiscale', 'one_glasses', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'uminari_ikari', 'hibikiwataru_koe', 'reiki_beam']),
  S(4, 'hikeri', 'flash_fire', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'hidaruma_tackle', 'ooyure', 'togari_iwa']),
  S(4, 'yuagari', 'flame_body', 'moss', 'わんぱく', 'HB', ['masshigura', 'ooyure', 'mizukiri_yaiba', 'hitoyasumi']),
  S(4, 'fubukimashira', 'ice_body', 'wide_lens', 'ようき', 'AS', ['zenryoku_randa', 'hyouga_otoshi', 'ooyure', 'mizukiri_yaiba']),
  S(4, 'tsuraragi', 'super_luck', 'crit_lens', 'ようき', 'AS', ['nagareboshi_punch', 'hyouga_otoshi', 'ooyure', 'gacchiri_guard']),
  S(4, 'kageegitsune', 'own_tempo', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'yamiiro_wave', 'shakunetsu_hou', 'kokoro_oonami']),
  S(4, 'tekkougyo', 'rock_head', 'moss', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'mizukiri_yaiba', 'mochimono_otoshi', 'hitoyasumi']),
  S(4, 'hibanryu', 'flame_body', 'charm_rock', 'れいせい', 'HC', ['shakunetsu_hou', 'hibikiwataru_koe', 'daichi_unari', 'ukiishi_wana']),
  S(4, 'kodairyu', 'sturdy', 'spike_helmet', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'ryuu_tsumeato', 'ooyure', 'ukiishi_wana']),
  S(4, 'matsuryu', 'regenerator', 'clear_berry', 'ゆうかん', 'HA', ['taiboku_otoshi', 'ryuu_tsumeato', 'ooyure', 'hinata_gochisou']),
  S(4, 'raiun', 'levitate', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'ookaze_uzu', 'oonami_zabun', 'hibikiwataru_koe']),
  S(4, 'kazebukuro', 'aerilate', 'one_scarf', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'kogarashi_yaiba']),
  S(4, 'kanabou', 'sheer_force', 'super_belt', 'いじっぱり', 'AS', ['zenryoku_randa', 'mochimono_otoshi', 'ooyure', 'togari_iwa']),
  S(4, 'tsukigane', 'stamina', 'moss', 'ゆうかん', 'HA', ['urameshi_konbou', 'nagareboshi_punch', 'ooyure', 'gacchiri_guard']),
  S(4, 'kintsugi', 'solid_rock', 'moss', 'わんぱく', 'HB', ['ooyure', 'togari_iwa', 'ukiishi_wana', 'kokoro_oonami']),
  S(4, 'houkiboshi', 'tinted_lens', 'one_scarf', 'おくびょう', 'CS', ['reiki_beam', 'houseki_beam', 'tsukiakari_hou', 'kokoro_oonami']),
  S(4, 'jaodori', 'intimidate', 'power_orb', 'ゆうかん', 'HA', ['masshigura', 'ryuu_tsumeato', 'dosshiri_press', 'ten_ni_noboru_mai']),
  // ---- ランク5
  S(5, 'oobake', 'overgrow', 'wide_lens', 'いじっぱり', 'AS', ['taiboku_otoshi', 'mochimono_otoshi', 'ooyure', 'yamiyo_tsume']),
  S(5, 'hibanagiri', 'blaze', 'one_scarf', 'ようき', 'AS', ['hidaruma_tackle', 'nagareboshi_punch', 'mochimono_otoshi', 'dosshiri_press']),
  S(5, 'narukamo', 'swift_swim', 'one_scarf', 'おくびょう', 'CS', ['uminari_ikari', 'ikazuchi_ya', 'hibikiwataru_koe', 'reiki_beam']),
  S(5, 'raiseki', 'rock_head', 'spike_helmet', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'raikou_tosshin', 'ooyure', 'shibire_nami']),
  S(5, 'tsurugiuo', 'inner_focus', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'mizukiri_yaiba', 'tetsukabuto_zutsuki', 'hyouga_otoshi']),
  S(5, 'shiokaze', 'swift_swim', 'one_scarf', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'uminari_ikari', 'hibikiwataru_koe', 'reiki_beam']),
  S(5, 'oboromusha', 'sturdy', 'endure_sash', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'isami_mai']),
  S(5, 'oboromusha', 'justified', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'tetsukabuto_zutsuki']),
  S(5, 'shinkaiou', 'intimidate', 'full_berry', 'ようき', 'AS', ['mizukiri_yaiba', 'mochimono_otoshi', 'hyouga_otoshi', 'isami_mai']),
  S(5, 'shinkaiou', 'strong_jaw', 'one_scarf', 'ようき', 'AS', ['garigari_kajiri', 'mizukiri_yaiba', 'hyouga_otoshi', 'kururin_turn']),
  S(5, 'unryu', 'pixilate', 'power_orb', 'ようき', 'AS', ['yasegaman', 'ryuu_tsumeato', 'kirimomi_kuchibashi', 'ten_ni_noboru_mai']),
  S(5, 'unryu', 'marvel_scale', 'one_scarf', 'おくびょう', 'CS', ['tsukiakari_hou', 'ryuu_todoroki', 'hibikiwataru_koe', 'ikazuchi_ya']),
  S(5, 'matsuryu', 'sturdy', 'moss', 'ずぶとい', 'HB', ['komorebi_dama', 'ryuu_todoroki', 'hibikiwataru_koe', 'hinata_gochisou']),
  S(5, 'jaodori', 'technician', 'crit_lens', 'ゆうかん', 'HA', ['masshigura', 'ryuu_tsumeato', 'dosshiri_press', 'gacchiri_guard']),
  S(5, 'shimakujira', 'regenerator', 'super_belt', 'おくびょう', 'CS', ['kusabana_arashi', 'uminari_ikari', 'hibikiwataru_koe', 'gacchiri_guard']),
  S(5, 'shimakujira', 'tide_heart', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'hitoyasumi']),
  S(5, 'enzan', 'drought', 'power_orb', 'ようき', 'AS', ['hidaruma_tackle', 'ooyure', 'togari_iwa', 'isami_mai']),
  S(5, 'enzan', 'pressure', 'crit_lens', 'ようき', 'AS', ['hidaruma_tackle', 'ooyure', 'togari_iwa', 'ukiishi_wana']),
  S(5, 'ginsetsu', 'snow_warning', 'endure_sash', 'おくびょう', 'CS', ['kokoro_oonami', 'reiki_beam', 'tsukiakari_hou', 'fukai_kokyuu']),
  S(5, 'ginsetsu', 'ice_body', 'one_scarf', 'おくびょう', 'CS', ['kokoro_oonami', 'reiki_beam', 'tsukiakari_hou', 'oonami_zabun']),
  S(5, 'kagamimori', 'justified', 'endure_sash', 'ようき', 'AS', ['nagareboshi_punch', 'otenba_rush', 'togari_iwa', 'isami_mai']),
  S(5, 'kagamimori', 'clear_body', 'wide_lens', 'ようき', 'AS', ['nagareboshi_punch', 'otenba_rush', 'togari_iwa', 'hirameki_zutsuki']),
  S(5, 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['kokoro_oonami', 'ookaze_uzu', 'oonami_zabun', 'fukai_kokyuu']),
  S(5, 'kumoei', 'pressure', 'one_scarf', 'おくびょう', 'CS', ['kokoro_oonami', 'ookaze_uzu', 'oonami_zabun', 'hibikiwataru_koe']),
];

/**
 * ダブルの あいてだけが つかう くみあわせ（ランクの めやすは シングルと おなじ）。ダブルでは この ほかに、シングルの くみあわせの うち
 * ダブルにも むくもの（src/game/facility.ts の fitsDoubles）も まざる（こちらの ほうが 2 ばい 出やすい）。
 * まとめて あたる 技・がっちりガード・こっちこっち・おうえんエール・まとめてガード・びっくりパチン・そよかぜマーチ・さかさまのへや・
 * 天気と にわを よぶ 技や 特性・すばやさを さげる まとめ技 など、2 たい 2 の たたかいかたを 見せる。
 */
export const FACILITY_DOUBLE_SETS: FacilitySet[] = [
  // ---- ランク1
  S(1, 'nebukuro', 'thick_fat', 'future_shard', 'わんぱく', 'HB', ['kocchi_kocchi', 'bikkuri_pachin', 'zusshiri_dive', 'gacchiri_guard']),
  S(1, 'fukumaneki', 'technician', 'charm_normal', 'ひかえめ', 'CS', ['hoshikuzu_shower', 'tsukiakari_hou', 'ikazuchi_ya', 'gacchiri_guard']),
  S(1, 'tsukimidango', 'regenerator', 'full_berry', 'れいせい', 'HC', ['sakasama_heya', 'kokoro_oonami', 'hibikiwataru_koe', 'ouen_yell']),
  S(1, 'horafuki', 'sturdy', 'charm_rock', 'ひかえめ', 'HC', ['hibikiwataru_koe', 'houseki_beam', 'daichi_unari', 'gacchiri_guard']),
  S(1, 'kamakuran', 'flash_fire', 'charm_fire', 'ひかえめ', 'CS', ['kazan_ikari', 'shimokaze', 'reiki_beam', 'gacchiri_guard']),
  S(1, 'namihashi', 'swift_swim', 'charm_water', 'ひかえめ', 'CS', ['amagumo_inori', 'uminari_ikari', 'ikazuchi_ya', 'gacchiri_guard']),
  S(1, 'dokugasa', 'regenerator', 'charm_poison', 'いじっぱり', 'HA', ['doku_oonadare', 'taiboku_otoshi', 'ooyure', 'gacchiri_guard']),
  S(1, 'birisuzume', 'volt_absorb', 'wise_glasses', 'おくびょう', 'CS', ['soyokaze_march', 'ikazuchi_ya', 'kogarashi_yaiba', 'gacchiri_guard']),
  S(1, 'kuwamogu', 'tough_claws', 'charm_ground', 'いじっぱり', 'AS', ['ooyure', 'gake_kuzushi', 'nagareboshi_punch', 'gacchiri_guard']),
  S(1, 'yakkodako', 'aerilate', 'power_band', 'ようき', 'AS', ['bikkuri_pachin', 'hayate_gotoku', 'zenryoku_randa', 'soyokaze_march']),
  S(1, 'kiraseki', 'sturdy', 'charm_rock', 'いじっぱり', 'HA', ['gake_kuzushi', 'ooyure', 'inochigake_zutsuki', 'gacchiri_guard']),
  S(1, 'fuuriri', 'serene_grace', 'wise_glasses', 'おくびょう', 'CS', ['soyokaze_march', 'kokoro_oonami', 'ookaze_uzu', 'gacchiri_guard']),
  // ---- ランク2
  S(2, 'maruuroko', 'sturdy', 'charm_ground', 'いじっぱり', 'HA', ['matomete_guard', 'ooyure', 'gake_kuzushi', 'inochigake_zutsuki']),
  S(2, 'runemask', 'solid_rock', 'charm_psychic', 'れいせい', 'HC', ['sakasama_heya', 'matomete_guard', 'kokoro_oonami', 'houseki_beam']),
  S(2, 'senbazuru', 'serene_grace', 'clear_berry', 'おくびょう', 'CS', ['soyokaze_march', 'ouen_yell', 'tsukiakari_hou', 'ookaze_uzu']),
  S(2, 'hagoromo', 'chlorophyll', 'charm_grass', 'おくびょう', 'CS', ['nenne_kona', 'soyokaze_march', 'komorebi_dama', 'ookaze_uzu']),
  S(2, 'naridaiko', 'electric_surge', 'niwa_stake', 'いじっぱり', 'AS', ['bikkuri_pachin', 'raikou_tosshin', 'zenryoku_randa', 'gacchiri_guard']),
  S(2, 'dengasa', 'volt_absorb', 'wise_glasses', 'ひかえめ', 'CS', ['shibire_nami', 'ikazuchi_ya', 'doku_dango', 'gacchiri_guard']),
  S(2, 'yunohana', 'flash_fire', 'kagerou_rock', 'おくびょう', 'CS', ['ohisama_inori', 'kazan_ikari', 'doku_dango', 'gacchiri_guard']),
  S(2, 'furappe', 'refrigerate', 'charm_ice', 'ひかえめ', 'CS', ['hibikiwataru_koe', 'tsukiakari_hou', 'yukigumo_inori', 'gacchiri_guard']),
  S(2, 'kirizou', 'sturdy', 'endure_sash', 'ようき', 'AS', ['kumoito_maki', 'ookabuto_zuki', 'nagareboshi_punch', 'gacchiri_guard']),
  S(2, 'uwabami', 'intimidate', 'moss', 'いじっぱり', 'HA', ['ooyure', 'gake_kuzushi', 'doku_oonadare', 'gacchiri_guard']),
  S(2, 'tenkuuki', 'levitate', 'wide_lens', 'ひかえめ', 'CS', ['hoshikuzu_shower', 'ookaze_uzu', 'giniro_beam', 'gacchiri_guard']),
  S(2, 'hanzaki', 'regenerator', 'spike_helmet', 'いじっぱり', 'HA', ['shimokaze', 'mizukiri_yaiba', 'ooyure', 'gacchiri_guard']),
  S(2, 'tamahanabi', 'solar_power', 'power_orb', 'おくびょう', 'CS', ['kazan_ikari', 'tsukiakari_hou', 'ohisama_inori', 'gacchiri_guard']),
  // ---- ランク3
  S(3, 'kazamidori', 'gale_wings', 'power_band', 'ようき', 'AS', ['bikkuri_pachin', 'soyokaze_march', 'hayabusa_otoshi', 'masshigura']),
  S(3, 'sangohime', 'storm_drain', 'wise_glasses', 'ひかえめ', 'HC', ['uminari_ikari', 'shimokaze', 'tsukiakari_hou', 'gacchiri_guard']),
  S(3, 'toudaimori', 'lightning_rod', 'battle_vest', 'れいせい', 'HC', ['ikazuchi_ya', 'giniro_beam', 'kokoro_oonami', 'inazuma_gaeri']),
  S(3, 'tamategame', 'water_absorb', 'moss', 'れいせい', 'HC', ['sakasama_heya', 'oonami_zabun', 'kokoro_oonami', 'gacchiri_guard']),
  S(3, 'watahime', 'chlorophyll', 'endure_sash', 'おくびょう', 'CS', ['nenne_kona', 'kusabana_arashi', 'tsukiakari_hou', 'gacchiri_guard']),
  S(3, 'yuagari', 'thick_fat', 'charm_fire', 'ひかえめ', 'HC', ['bikkuri_pachin', 'kazan_ikari', 'hibikiwataru_koe', 'gacchiri_guard']),
  S(3, 'raiun', 'drizzle', 'amaoto_rock', 'おくびょう', 'CS', ['ooikazuchi', 'soyokaze_march', 'ookaze_uzu', 'gacchiri_guard']),
  S(3, 'kazebukuro', 'aerilate', 'charm_flying', 'おくびょう', 'CS', ['hibikiwataru_koe', 'soyokaze_march', 'reiki_beam', 'gacchiri_guard']),
  S(3, 'fubukimashira', 'inner_focus', 'clear_berry', 'ようき', 'AS', ['bikkuri_pachin', 'hyouga_otoshi', 'zenryoku_randa', 'gacchiri_guard']),
  S(3, 'kanabou', 'intimidate', 'full_berry', 'いじっぱり', 'HA', ['bikkuri_pachin', 'zenryoku_randa', 'sakatedori', 'gake_kuzushi']),
  S(3, 'kodairyu', 'thick_fat', 'moss', 'ゆうかん', 'HA', ['matomete_guard', 'gake_kuzushi', 'ryuu_tsumeato', 'gacchiri_guard']),
  S(3, 'kintsugi', 'regenerator', 'spike_helmet', 'れいせい', 'HC', ['sakasama_heya', 'daichi_unari', 'kokoro_oonami', 'gacchiri_guard']),
  S(3, 'houkiboshi', 'levitate', 'yukimuro_rock', 'おくびょう', 'CS', ['yukigumo_inori', 'yuki_ooarashi', 'houseki_beam', 'gacchiri_guard']),
  // ---- ランク4
  S(4, 'jaodori', 'intimidate', 'super_belt', 'ひかえめ', 'HC', ['kocchi_kocchi', 'bikkuri_pachin', 'hoshifuru_ryuu', 'homura_ibuki']),
  S(4, 'narukamo', 'swift_swim', 'power_orb', 'おくびょう', 'CS', ['uminari_ikari', 'ooikazuchi', 'shimokaze', 'gacchiri_guard']),
  S(4, 'oobake', 'prankster', 'full_berry', 'いじっぱり', 'AS', ['bikkuri_pachin', 'nenne_kona', 'taiboku_otoshi', 'mochimono_otoshi']),
  S(4, 'hibanagiri', 'flash_fire', 'charm_fire', 'ようき', 'AS', ['bikkuri_pachin', 'hidaruma_tackle', 'nagareboshi_punch', 'gacchiri_guard']),
  S(4, 'raiseki', 'sturdy', 'charm_rock', 'ゆうかん', 'HA', ['gake_kuzushi', 'raikou_tosshin', 'ooyure', 'gacchiri_guard']),
  S(4, 'shiokaze', 'multiscale', 'wide_lens', 'おくびょう', 'CS', ['uminari_ikari', 'hoshifuru_ryuu', 'soyokaze_march', 'gacchiri_guard']),
  S(4, 'matsuryu', 'regenerator', 'niwa_stake', 'ゆうかん', 'HA', ['wakaba_niwa', 'taiboku_otoshi', 'ryuu_tsumeato', 'gacchiri_guard']),
  S(4, 'tsurugiuo', 'justified', 'clear_berry', 'ようき', 'AS', ['bikkuri_pachin', 'mizukiri_yaiba', 'zenryoku_randa', 'gacchiri_guard']),
  S(4, 'tonboryu', 'speed_boost', 'power_orb', 'ようき', 'AS', ['gacchiri_guard', 'ookabuto_zuki', 'ryuu_tsumeato', 'kumoito_maki']),
  S(4, 'hauchiwa', 'moxie', 'charm_flying', 'ようき', 'AS', ['soyokaze_march', 'hayabusa_otoshi', 'sakatedori', 'gacchiri_guard']),
  S(4, 'tsuraragi', 'slush_rush', 'charm_ice', 'ようき', 'AS', ['hyouga_otoshi', 'nagareboshi_punch', 'ooyure', 'gacchiri_guard']),
  S(4, 'kageegitsune', 'prankster', 'long_clay', 'おくびょう', 'CS', ['kagami_tobari', 'nijiiro_tobari', 'obake_dama', 'yamiiro_wave']),
  S(4, 'kazebukuro', 'aerilate', 'one_glasses', 'おくびょう', 'CS', ['hibikiwataru_koe', 'reiki_beam', 'kogarashi_yaiba', 'shimikomu_reiki']),
  // ---- ランク5
  S(5, 'enzan', 'drought', 'kagerou_rock', 'いじっぱり', 'AS', ['hidaruma_tackle', 'ooyure', 'gake_kuzushi', 'gacchiri_guard']),
  S(5, 'ginsetsu', 'snow_warning', 'yukimuro_rock', 'れいせい', 'HC', ['yuki_ooarashi', 'kokoro_oonami', 'sakasama_heya', 'gacchiri_guard']),
  S(5, 'kumoei', 'magic_guard', 'moss', 'おくびょう', 'CS', ['soyokaze_march', 'ookaze_uzu', 'kokoro_oonami', 'gacchiri_guard']),
  S(5, 'shimakujira', 'tide_heart', 'wise_glasses', 'おくびょう', 'CS', ['uminari_ikari', 'kusabana_arashi', 'shimokaze', 'gacchiri_guard']),
  S(5, 'shinkaiou', 'intimidate', 'charm_water', 'ようき', 'AS', ['bikkuri_pachin', 'mizukiri_yaiba', 'sakatedori', 'gacchiri_guard']),
  S(5, 'unryu', 'pixilate', 'charm_fairy', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ryuu_todoroki', 'soyokaze_march', 'gacchiri_guard']),
  S(5, 'kagamimori', 'clear_body', 'spike_helmet', 'ようき', 'AS', ['bikkuri_pachin', 'nagareboshi_punch', 'otenba_rush', 'gacchiri_guard']),
  S(5, 'oboromusha', 'inner_focus', 'charm_ghost', 'ようき', 'AS', ['bikkuri_pachin', 'urameshi_konbou', 'zenryoku_randa', 'gacchiri_guard']),
  S(5, 'jaodori', 'technician', 'charm_normal', 'ひかえめ', 'HC', ['kocchi_kocchi', 'hoshikuzu_shower', 'hoshifuru_ryuu', 'gacchiri_guard']),
  S(5, 'narukamo', 'swift_swim', 'amaoto_rock', 'おくびょう', 'CS', ['amagumo_inori', 'ooikazuchi', 'uminari_ikari', 'gacchiri_guard']),
  S(5, 'shiokaze', 'swift_swim', 'charm_dragon', 'おくびょう', 'CS', ['uminari_ikari', 'hoshifuru_ryuu', 'reiki_beam', 'gacchiri_guard']),
  S(5, 'matsuryu', 'sturdy', 'battle_vest', 'れいせい', 'HC', ['komorebi_dama', 'ryuu_todoroki', 'daichi_unari', 'hibikiwataru_koe']),
];

/** トレーナーの かたがき（絵は 戦闘の絵・歩く絵 どちらも sprite）。minTier より 下の ランクでは 出てこない */
export interface FacilityClass {
  cls: string;
  sprite: string;
  /** なまえの リスト（FACILITY_NAMES の どれか） */
  names: 'm' | 'f' | 'n';
  minTier: number;
  intro: string;
  lose: string;
}

export const FACILITY_CLASSES: FacilityClass[] = [
  { cls: 'かざみの しゅぎょうにん', sprite: 'ace_m', names: 'm', minTier: 1, intro: 'やかたで きたえた うでまえ\nためさせて もらうよ！', lose: 'くっ…… しゅぎょうの しなおしだ。' },
  { cls: 'かざみの しゅぎょうにん', sprite: 'ace_f', names: 'f', minTier: 1, intro: 'かぜの むきを よむのが\nしょうぶの こつ なんだって！', lose: 'かぜに のりそこねちゃった……' },
  { cls: 'やんちゃぼうず', sprite: 'boy', names: 'm', minTier: 1, intro: 'こどもだと おもって\nあまく みないでよね！', lose: 'ちぇー！ つぎは まけないもん！' },
  { cls: 'おてんばむすめ', sprite: 'girl', names: 'f', minTier: 1, intro: 'わたしの こたち\nとっても つよいんだから！', lose: 'うー、 くやしい～！' },
  { cls: 'くもまの およぎて', sprite: 'swimmer_m', names: 'm', minTier: 1, intro: 'くもの うみで きたえた からだ！\nいくぞ！', lose: 'いきつぎを わすれてた……' },
  { cls: 'くもまの およぎて', sprite: 'swimmer_f', names: 'f', minTier: 1, intro: 'ひと およぎ まえの\nじゅんび うんどうに つきあって！', lose: 'あなた はやいのね……' },
  { cls: 'たびの つりびと', sprite: 'fisher', names: 'm', minTier: 1, intro: 'そらでも つりは できるんだ。\nきょうの えものは きみだ！', lose: 'ばらされちまった……' },
  { cls: 'むしの めききや', sprite: 'bugkid', names: 'm', minTier: 1, intro: 'えりすぐりの なかまを\nみせて あげる！', lose: 'まだ そだて たりないや。' },
  { cls: 'すましや おじょう', sprite: 'lass', names: 'f', minTier: 2, intro: 'わたくしの おあいて\nつとまるかしら？', lose: 'あら…… おみごと ですこと。' },
  { cls: 'わざの けんきゅういん', sprite: 'scientist', names: 'm', minTier: 2, intro: 'わざの くみあわせの\nじっけんに つきあって もらうよ。', lose: 'データが たりなかった……' },
  { cls: 'やかたの だいく', sprite: 'worker', names: 'm', minTier: 2, intro: 'この やかたを たてたのは おれたちだ！\nしょうぶも かたいぜ！', lose: 'くずされちまった！' },
  { cls: 'くもうみの ふなのり', sprite: 'sailor', names: 'm', minTier: 2, intro: 'くもの なみを こえて きた\nおれの なかまを みろ！', lose: 'かじを とりそこねた……' },
  { cls: 'たびの やまびと', sprite: 'hiker', names: 'm', minTier: 2, intro: 'やまの つぎは そらだ！\nいっちょ もんで やろう！', lose: 'うーむ、 てっぺんは まだ とおい。' },
  { cls: 'ほしよみ', sprite: 'mystic', names: 'f', minTier: 3, intro: 'ほしは あなたの まけを\nつげて いるわ……', lose: 'ほしよみ ちがい だったかしら。' },
  { cls: 'かぜの かんぬし', sprite: 'shrine', names: 'm', minTier: 3, intro: 'かぜの かみさまに\nこの しょうぶを ささげよう。', lose: 'よい かぜが ふいて おるな。' },
  { cls: 'こおりの すべりて', sprite: 'skier', names: 'n', minTier: 3, intro: 'さむい ところで きたえた\nスピード みせて あげる！', lose: 'すべって ころんじゃった……' },
  { cls: 'ろうれんの つわもの', sprite: 'oldman', names: 'm', minTier: 4, intro: 'ながい ことの たたかいで\nみに つけた わざ、 みせて やろう。', lose: 'ほっほ、 わかい かぜは つよいのう。' },
  { cls: 'かざしるべの つわもの', sprite: 'ace_m', names: 'm', minTier: 4, intro: 'ここまで きたか。\nだが れんしょうは ここで とまる！', lose: '……みとめよう。 きみは ほんものだ。' },
  { cls: 'かざしるべの つわもの', sprite: 'ace_f', names: 'f', minTier: 4, intro: 'あなたの れんしょう、\nここで おわらせて あげる。', lose: 'ふふ…… たのしかったわ。' },
];

export const FACILITY_NAMES: Record<FacilityClass['names'], string[]> = {
  m: ['アキト', 'イサム', 'ウシオ', 'エイジ', 'カズマ', 'キョウ', 'ケンジ', 'コウタ', 'サトル', 'シンゴ', 'スバル', 'セイジ', 'タクミ', 'ツバサ',
    'テツヤ', 'トオル', 'ナオキ', 'ノボル', 'ハヤト', 'ヒロキ', 'フウタ', 'マコト', 'ミナト', 'ユウゴ', 'ヨシキ', 'リク', 'レン', 'ワタル', 'ソウマ', 'ダイチ'],
  f: ['アカネ', 'イズミ', 'ウララ', 'エミ', 'カエデ', 'キリコ', 'クルミ', 'コハル', 'サクラ', 'シオリ', 'スズカ', 'セナ', 'タマキ', 'チアキ',
    'ツグミ', 'ナナミ', 'ノドカ', 'ハルカ', 'ヒナタ', 'フブキ', 'マイ', 'ミドリ', 'ユズハ', 'ヨウコ', 'リン', 'ルリ', 'レイカ', 'ワカナ', 'アヤメ', 'モモカ'],
  n: ['チヒロ', 'ヒカル', 'アオイ', 'ミズキ', 'ナツキ', 'ユウキ', 'カオル', 'シノブ'],
};

/** やかたの あるじ（オリジナルの 人物。銀の しるし = 21 せんめ、金の しるし = 49 せんめ） */
export const FACILITY_MASTER = {
  cls: 'やかたの あるじ',
  name: 'ミカゼ',
  sprite: 'mikaze',
  silver: [
    S(5, 'kazebukuro', 'aerilate', 'wide_lens', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'hane_tatamu']),
    S(5, 'raiun', 'drizzle', 'moss', 'ひかえめ', 'CS', ['ooikazuchi', 'oonami_zabun', 'ookaze_uzu', 'hane_tatamu']),
    S(5, 'tonboryu', 'speed_boost', 'power_orb', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tosshin', 'mizukiri_yaiba', 'ten_ni_noboru_mai']),
  ],
  gold: [
    S(5, 'unryu', 'pixilate', 'power_orb', 'ようき', 'AS', ['yasegaman', 'ryuu_tosshin', 'kirimomi_kuchibashi', 'ten_ni_noboru_mai']),
    S(5, 'kumoei', 'magic_guard', 'battle_vest', 'おくびょう', 'CS', ['kokoro_oonami', 'ookaze_uzu', 'ikazuchi_ya', 'oonami_zabun']),
    S(5, 'kazebukuro', 'aerilate', 'one_scarf', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'kogarashi_yaiba']),
  ],
  /** ダブルの てもち（4 ひき。銀は あめ＋あまおよぎ、金は そよかぜマーチ と まとめて あたる 技で かぜを よむ） */
  double: {
    silver: [
      S(5, 'kazebukuro', 'aerilate', 'wide_lens', 'おくびょう', 'CS', ['hibikiwataru_koe', 'soyokaze_march', 'reiki_beam', 'gacchiri_guard']),
      S(5, 'raiun', 'drizzle', 'amaoto_rock', 'ひかえめ', 'CS', ['ooikazuchi', 'ookaze_uzu', 'reiki_beam', 'gacchiri_guard']),
      S(5, 'tonboryu', 'speed_boost', 'power_orb', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tosshin', 'mizukiri_yaiba', 'gacchiri_guard']),
      S(5, 'shiokaze', 'swift_swim', 'clear_berry', 'ひかえめ', 'CS', ['uminari_ikari', 'ryuu_todoroki', 'shimokaze', 'gacchiri_guard']),
    ],
    gold: [
      S(5, 'unryu', 'pixilate', 'power_orb', 'ようき', 'AS', ['yasegaman', 'ryuu_tosshin', 'kirimomi_kuchibashi', 'gacchiri_guard']),
      S(5, 'kumoei', 'magic_guard', 'moss', 'おくびょう', 'CS', ['soyokaze_march', 'ookaze_uzu', 'kokoro_oonami', 'gacchiri_guard']),
      S(5, 'kazebukuro', 'aerilate', 'super_belt', 'おくびょう', 'CS', ['hibikiwataru_koe', 'reiki_beam', 'kogarashi_yaiba', 'gacchiri_guard']),
      S(5, 'shiokaze', 'multiscale', 'wide_lens', 'ひかえめ', 'CS', ['uminari_ikari', 'hoshifuru_ryuu', 'shimokaze', 'gacchiri_guard']),
    ],
  },
  intro: {
    silver: 'よくぞ 20れんしょう まで たどりついた。\nわたしが この やかたの あるじ ミカゼだ。\nかぜを よむ ちから、 みせて もらおう！',
    gold: 'また あえたね。 ここまで かちぬいて くるとは……\nきみの かぜは ほんものだ。\nこんどは ほんきの ほんきで いこう！',
  },
  /** ダブルの ときの ことば */
  introDouble: {
    silver: 'ダブルで 20れんしょう とは みごとだ。\nわたしが この やかたの あるじ ミカゼ。\n2つの かぜを あわせる ちから、 みせて もらおう！',
    gold: 'ダブルでも ここまで きたか……\nならば わたしの 4ひきの かぜで こたえよう。\nほんきの ほんきで いくよ！',
  },
  lose: {
    silver: 'みごとだ！ きみの かぜが\nわたしの かぜを こえて いった。',
    gold: '……ふふ、 まいった。\nきみこそ かざしるべの あるじに ふさわしい。',
  },
} as const;

/**
 * 「ミハテの ルール」の へや（本編 ミハテの クリア後。ミハテ図鑑の 種族だけ）。
 * あいては FACILITY_SETS・FACILITY_DOUBLE_SETS の うち ミハテ図鑑に いる 種族の もの。あるじ ミカゼの てもちも ミハテの 種族で くみなおす
 * （どれも 上の くみあわせと おなじ もの。わざは tests/facility.test.ts で たしかめる）。
 */
export const MIHATE_RULE_BANNED: readonly string[] = ['hitoyojima', 'ishibumi', 'amanoseki'];
export const FACILITY_MASTER_MIHATE = {
  silver: [
    S(5, 'raiun', 'drizzle', 'moss', 'ひかえめ', 'CS', ['ooikazuchi', 'oonami_zabun', 'ookaze_uzu', 'hane_tatamu']),
    S(5, 'shiokaze', 'swift_swim', 'one_scarf', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'uminari_ikari', 'hibikiwataru_koe', 'reiki_beam']),
    S(5, 'raiseki', 'rock_head', 'spike_helmet', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'raikou_tosshin', 'ooyure', 'shibire_nami']),
  ],
  gold: [
    S(5, 'oboromusha', 'justified', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'tetsukabuto_zutsuki']),
    S(5, 'tsurugiuo', 'justified', 'power_orb', 'ようき', 'AS', ['zenryoku_randa', 'mizukiri_yaiba', 'tetsukabuto_zutsuki', 'isami_mai']),
    S(5, 'raiun', 'drizzle', 'moss', 'ひかえめ', 'CS', ['ooikazuchi', 'oonami_zabun', 'ookaze_uzu', 'hane_tatamu']),
  ],
  double: {
    silver: [
      S(5, 'raiun', 'drizzle', 'amaoto_rock', 'ひかえめ', 'CS', ['ooikazuchi', 'ookaze_uzu', 'reiki_beam', 'gacchiri_guard']),
      S(5, 'shiokaze', 'swift_swim', 'clear_berry', 'ひかえめ', 'CS', ['uminari_ikari', 'ryuu_todoroki', 'shimokaze', 'gacchiri_guard']),
      S(5, 'raiseki', 'sturdy', 'charm_rock', 'ゆうかん', 'HA', ['gake_kuzushi', 'raikou_tosshin', 'ooyure', 'gacchiri_guard']),
      S(5, 'hauchiwa', 'moxie', 'charm_flying', 'ようき', 'AS', ['soyokaze_march', 'hayabusa_otoshi', 'sakatedori', 'gacchiri_guard']),
    ],
    gold: [
      S(5, 'oboromusha', 'inner_focus', 'charm_ghost', 'ようき', 'AS', ['bikkuri_pachin', 'urameshi_konbou', 'zenryoku_randa', 'gacchiri_guard']),
      S(5, 'shiokaze', 'multiscale', 'wide_lens', 'ひかえめ', 'CS', ['uminari_ikari', 'hoshifuru_ryuu', 'shimokaze', 'gacchiri_guard']),
      S(5, 'kageegitsune', 'prankster', 'long_clay', 'おくびょう', 'CS', ['kagami_tobari', 'nijiiro_tobari', 'obake_dama', 'yamiiro_wave']),
      S(5, 'tsuraragi', 'slush_rush', 'charm_ice', 'ようき', 'AS', ['hyouga_otoshi', 'nagareboshi_punch', 'ooyure', 'gacchiri_guard']),
    ],
  },
} as const;

/** 1 しょうぶに かったときの BP など（数字は src/game/facility.ts の pointsForWin で つかう） */
export const FACILITY_POINTS = {
  /** 1 勝ごと: 1 + ラウンド（0 から）。この数が 上限 */
  winMax: 5,
  /** 7 勝めの ボーナス: 3 + ラウンド × 2（上限 13） */
  roundBase: 3,
  roundStep: 2,
  roundMax: 13,
  /** あるじに かったとき */
  master: { silver: 20, gold: 30 },
} as const;

/** こうかんの しなもの（BP） */
export interface ExchangeTab { name: string; items: { id: string; cost: number }[] }
export const FACILITY_EXCHANGE: ExchangeTab[] = [
  {
    name: 'もちもの',
    items: [
      { id: 'one_band', cost: 48 }, { id: 'one_glasses', cost: 48 }, { id: 'one_scarf', cost: 48 }, { id: 'power_orb', cost: 48 },
      { id: 'moss', cost: 48 }, { id: 'battle_vest', cost: 40 }, { id: 'endure_sash', cost: 32 }, { id: 'super_belt', cost: 32 },
      { id: 'spike_helmet', cost: 32 }, { id: 'future_shard', cost: 32 }, { id: 'crit_lens', cost: 24 }, { id: 'wide_lens', cost: 24 },
      { id: 'long_clay', cost: 24 }, { id: 'ember_orb', cost: 16 }, { id: 'poison_orb', cost: 16 }, { id: 'full_berry', cost: 2 },
      { id: 'clear_berry', cost: 2 },
    ],
  },
  {
    name: 'きたえる',
    items: [
      { id: 'ex_hp', cost: 3 }, { id: 'ex_atk', cost: 3 }, { id: 'ex_def', cost: 3 }, { id: 'ex_spa', cost: 3 }, { id: 'ex_spd', cost: 3 },
      { id: 'ex_spe', cost: 3 }, { id: 'forget_berry', cost: 2 }, { id: 'nature_mint', cost: 24 }, { id: 'switch_bell', cost: 32 },
      { id: 'hidden_drop', cost: 48 }, { id: 'grow_candy', cost: 8 }, { id: 'pp_spring', cost: 6 },
    ],
  },
  {
    name: 'まきもの',
    items: [
      { id: 'tm01', cost: 32 }, { id: 'tm11', cost: 32 }, { id: 'tm40', cost: 32 }, { id: 'tm37', cost: 32 }, { id: 'tm09', cost: 24 },
      { id: 'tm14', cost: 24 }, { id: 'tm15', cost: 24 }, { id: 'tm16', cost: 24 }, { id: 'tm28', cost: 24 }, { id: 'tm35', cost: 24 },
      { id: 'tm38', cost: 24 }, { id: 'tm39', cost: 24 }, { id: 'tm25', cost: 16 }, { id: 'tm20', cost: 16 },
    ],
  },
];
