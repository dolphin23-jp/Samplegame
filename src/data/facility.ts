/**
 * バトル施設「かざしるべの やかた」のデータ（クリア後。アマツシマの にしの こじま）。
 * - あいての くみあわせ（FACILITY_SETS）: 種族・わざ・せいかく・どりょくち・もちもの・とくせい。ランク 1〜5（つよさ）
 * - トレーナーの かたがき・なまえ、やかたの あるじ ミカゼの てもち
 * - ポイント（BP）の もらいかたと、こうかんの しなもの
 * しくみ（えらび方・れんしょうの きろく）は src/game/facility.ts、画面は src/ui/facilityMenu.ts、マップは src/world/maps/facility.ts。
 * ここの 種族は src/world/maps に 書かないので、tests/coverage.test.ts の「手に入るか」には かぞえない。
 */
import { EXTRA_DOUBLE_SETS } from './facilityDoubles';
import type { Stats } from './schema';
import { TOKOHARU_BANNED_LEGENDS } from './speciesTokoharu';
import { TOKOHARU_FACILITY_DOUBLE_SETS, TOKOHARU_FACILITY_SETS, TOKOHARU_FACILITY_UBER_SETS } from './facilityTokoharu';
import { TSUWAMONO_FACILITY_DOUBLE_SETS, TSUWAMONO_FACILITY_SETS } from './facilityTsuwamono';
import { TSUWAMONO2_FACILITY_DOUBLE_SETS, TSUWAMONO2_FACILITY_SETS } from './facilityTsuwamono2';
import { NEW_ERA_FACILITY_DOUBLE_SETS, NEW_ERA_FACILITY_SETS } from './facilityNewEra';

/** 施設の なまえ（会話・看板・トレーナーカード） */
export const FACILITY_NAME = 'かざしるべの やかた';

/** ミハテ図鑑の 禁止伝説・幻 3 種（標準ルール・ミハテルール共通で出禁） */
export const MIHATE_RULE_BANNED: readonly string[] = ['hitoyojima', 'ishibumi', 'amanoseki'];

/** 出せない 種族（ちからが ずばぬけた 伝説・幻 12 種。ほかの 伝説・準伝説は 出せる） */
export const FACILITY_BANNED: readonly string[] = [
  'amakakeru', 'tsuchinomiya', 'kakehashi',
  ...MIHATE_RULE_BANNED,
  ...TOKOHARU_BANNED_LEGENDS,
];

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
  /** カスタム努力値配分（指定時は EV_SPREADS[ev] の代わりに使用。合計 510 以内・各 0..252） */
  customEvs?: Partial<Stats>;
  moves: string[];
}

/** セットの実効努力値配分を返す（customEvs 優先） */
export function resolveSetEvs(s: Pick<FacilitySet, 'ev' | 'customEvs'>): Partial<Stats> {
  return s.customEvs ? { ...s.customEvs } : { ...EV_SPREADS[s.ev] };
}

const EV_SHORT_KEYS: readonly [keyof Stats, string][] = [
  ['hp', 'H'], ['atk', 'A'], ['def', 'B'], ['spa', 'C'], ['spd', 'D'], ['spe', 'S'],
];

/** セットの努力値配分を表示用テキスト（例: "AS252 H4" / "H188 A252 S68"）へ整形する */
export function formatSetEvs(s: Pick<FacilitySet, 'ev' | 'customEvs'>): string {
  if (!s.customEvs) {
    const map: Record<EvSpread, string> = {
      AS: 'AS252 H4', CS: 'CS252 H4', HA: 'HA252 D4',
      HC: 'HC252 B4', HB: 'HB252 D4', HD: 'HD252 B4',
    };
    return map[s.ev] ?? s.ev;
  }
  const parts: string[] = [];
  for (const [k, label] of EV_SHORT_KEYS) {
    const v = s.customEvs[k] ?? 0;
    if (v > 0) parts.push(`${label}${v}`);
  }
  return parts.length ? parts.join(' ') : '無振り';
}

const S = (tier: FacilitySet['tier'], species: string, ability: string, item: string, nature: string, ev: EvSpread, moves: string[]): FacilitySet =>
  ({ tier, species, ability, item, nature, ev, moves });

/**
 * あいての くみあわせ。ランクの めやす: 1 = 進化の とちゅう・しゅぞくちの ひくい さいしゅう進化、2 = 480〜485、3 = 490〜495、
 * 4 = 500 いじょう（と 3 の べつの かた）、5 = 600 ぞく・準伝説（と 4 の べつの かた）。
 * わざは その種族が おぼえる わざ（レベル・まきもの）だけ（tests/facility.test.ts で たしかめる）。
 */
export const FACILITY_SETS: FacilitySet[] = [
  // ---- ランク1（進化の途中・低種族値・入門構成）
  S(1, 'bakedanu', 'prankster', 'future_shard', 'いじっぱり', 'AS', ['taiboku_otoshi', 'ooyure', 'mochimono_otoshi', 'isami_mai']),
  S(1, 'hiitachi', 'flash_fire', 'charm_fire', 'ようき', 'AS', ['hidaruma_tackle', 'nagareboshi_punch', 'dosshiri_press', 'isami_mai']),
  S(1, 'namihashi', 'torrent', 'charm_water', 'ひかえめ', 'CS', ['uminari_ikari', 'hibikiwataru_koe', 'reiki_beam', 'gacchiri_guard']),
  S(1, 'nebukuro', 'thick_fat', 'charm_normal', 'わんぱく', 'HB', ['masshigura', 'ooyure', 'nemuke_sasoi', 'hitoyasumi']),
  S(1, 'watagumo', 'misty_surge', 'charm_fairy', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'kokoro_oonami', 'fukai_kokyuu']),
  S(1, 'kuwamogu', 'sand_rush', 'power_band', 'ようき', 'AS', ['tetsukabuto_zutsuki', 'ooyure', 'ishikoro_nage', 'isami_mai']),
  S(1, 'henoheno', 'insomnia', 'charm_ghost', 'ひかえめ', 'CS', ['komorebi_dama', 'obake_dama', 'kokoro_oonami', 'hisohiso_sakusen']),
  S(1, 'fukumaneki', 'technician', 'clear_berry', 'ひかえめ', 'CS', ['tsukiakari_hou', 'bikkuri_pachin', 'mouichido', 'wakeaikko']),
  S(1, 'yakkodako', 'aerilate', 'charm_fighting', 'ようき', 'AS', ['zenryoku_randa', 'hayate_gotoku', 'mochimono_otoshi', 'isami_mai']),
  S(1, 'dokugasa', 'poison_point', 'charm_grass', 'しんちょう', 'HD', ['komorebi_dama', 'doku_dango', 'suitori_tane', 'hitoyasumi']),
  S(1, 'kiraseki', 'sturdy', 'charm_rock', 'わんぱく', 'HB', ['togari_iwa', 'ooyure', 'biribiri_punch', 'hitoyasumi']),
  S(1, 'kokeshin', 'magic_guard', 'wise_glasses', 'おだやか', 'HD', ['tsukiakari_hou', 'obake_dama', 'kokoro_oonami', 'hitoyasumi']),
  S(1, 'fuuriri', 'keen_eye', 'charm_psychic', 'おくびょう', 'CS', ['kokoro_oonami', 'kogarashi_yaiba', 'tsukiakari_hou', 'fukai_kokyuu']),
  S(1, 'tsukimidango', 'thick_fat', 'full_berry', 'おだやか', 'HD', ['kokoro_oonami', 'hibikiwataru_koe', 'tsukiakari_hou', 'hitoyasumi']),
  S(1, 'karamusha', 'sturdy', 'future_shard', 'いじっぱり', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'isami_mai']),
  S(1, 'yamianko', 'intimidate', 'charm_dark', 'いじっぱり', 'AS', ['mizukiri_yaiba', 'mochimono_otoshi', 'murasaki_hari', 'isami_mai']),
  S(1, 'kumotatsu', 'pixilate', 'charm_dragon', 'いじっぱり', 'AS', ['ryuu_tsumeato', 'yasegaman', 'kirimomi_kuchibashi', 'ten_ni_noboru_mai']),
  S(1, 'hitsujigumo', 'kumogawari', 'charm_flying', 'ひかえめ', 'HC', ['mukumuku_gumo', 'soramoyou_ball', 'kogarashi_yaiba', 'hane_tatamu']),
  S(1, 'dokumidori', 'dokumi', 'charm_poison', 'おくびょう', 'CS', ['doku_dango', 'kogarashi_yaiba', 'kuroi_kiri_dama', 'hane_tatamu']),
  S(1, 'yadomochi', 'sumikae', 'moss', 'わんぱく', 'HB', ['mizukiri_yaiba', 'ooyure', 'hiebie_kiri', 'hitoyasumi']),
  S(1, 'utsushimi', 'kageutsushi', 'charm_steel', 'ずぶとい', 'HB', ['obake_dama', 'giniro_beam', 'yurameku_hidama', 'hitoyasumi']),
  S(1, 'shidabaku', 'overgrow', 'future_shard', 'いじっぱり', 'HA', ['taiboku_otoshi', 'koke_no_futon', 'isami_mai', 'hitoyasumi']),
  S(1, 'susurou', 'blaze', 'wide_lens', 'おくびょう', 'CS', ['kagerou_yurashi', 'sakatedori', 'kazan_ikari', 'hitoyasumi']),
  S(1, 'namibari', 'torrent', 'charm_ice', 'ひかえめ', 'CS', ['oonami_zabun', 'reiki_beam', 'uminari_ikari', 'gacchiri_guard']),
  S(1, 'sougan', 'rough_skin', 'charm_ground', 'いじっぱり', 'HA', ['ooyure', 'togari_iwa', 'yakeishi_nage', 'hitoyasumi']),
  // ---- ランク2
  S(2, 'ayatori', 'skill_link', 'loaded_dice', 'ようき', 'AS', ['hari_ame', 'mochimono_otoshi', 'dashinuki_attack', 'isami_mai']),
  S(2, 'torokkon', 'weak_armor', 'weakness_policy', 'ようき', 'AS', ['inochigake_zutsuki', 'nagareboshi_punch', 'ooyure', 'dosshiri_press']),
  S(2, 'mizusashi', 'adaptability', 'heavy_boots', 'ようき', 'AS', ['hayabusa_otoshi', 'mizukiri_yaiba', 'shibuki_dash', 'kururin_turn']),
  S(2, 'birisuzume', 'volt_absorb', 'heavy_boots', 'おくびょう', 'CS', ['inazuma_gaeri', 'ooikazuchi', 'kogarashi_yaiba', 'hane_tatamu']),
  S(2, 'horafuki', 'mega_launcher', 'wise_glasses', 'れいせい', 'HC', ['uzumaki_hadou', 'touki_hadou', 'yamiiro_wave', 'houseki_beam']),
  S(2, 'kamakuran', 'thick_fat', 'heavy_boots', 'ひかえめ', 'HC', ['shakunetsu_hou', 'shimikomu_reiki', 'yurameku_hidama', 'hitoyasumi']),
  S(2, 'nebukuro', 'unaware', 'moss', 'しんちょう', 'HD', ['oozora_nage', 'nemuke_sasoi', 'oiharai_koe', 'hitoyasumi']),
  S(2, 'dokugasa', 'regenerator', 'moss', 'しんちょう', 'HD', ['nenne_kona', 'suitori_tane', 'kuroi_kiri_dama', 'sakatedori']),
  S(2, 'hanasakainu', 'sand_rush', 'full_berry', 'ようき', 'AS', ['ooyure', 'otenba_rush', 'donguri_hou', 'isami_mai']),
  S(2, 'sumougaeru', 'guts', 'ember_orb', 'ようき', 'AS', ['zenryoku_randa', 'mizukiri_yaiba', 'ooyure', 'isami_mai']),
  S(2, 'kaitou', 'technician', 'moss', 'ようき', 'AS', ['masshigura', 'gabutto_hitokami', 'chonchon_geri', 'isami_mai']),
  S(2, 'kirizou', 'iron_barbs', 'spike_helmet', 'わんぱく', 'HB', ['hagane_dekopin', 'hirahira_gaeri', 'dosshiri_press', 'ukiishi_wana']),
  S(2, 'hagoromo', 'prankster', 'mental_herb', 'おくびょう', 'CS', ['suitori_tane', 'mouichido', 'nenne_kona', 'kusabana_arashi']),
  S(2, 'hikarimai', 'tinted_lens', 'heavy_boots', 'おくびょう', 'CS', ['ikazuchi_ya', 'bunbun_chorus', 'tsukiakari_hou', 'habataki_mai']),
  S(2, 'kamakenpou', 'technician', 'moss', 'ようき', 'AS', ['shunkan_jab', 'chonchon_geri', 'hirahira_gaeri', 'isami_mai']),
  S(2, 'nishikimori', 'grassy_surge', 'power_orb', 'いじっぱり', 'HA', ['taiboku_otoshi', 'ooyure', 'otenba_rush', 'isami_mai']),
  S(2, 'uwabami', 'intimidate', 'endure_sash', 'いじっぱり', 'HA', ['ooyure', 'doku_oonadare', 'mochimono_otoshi', 'doku_togemaki']),
  S(2, 'koumorigasa', 'unaware', 'heavy_boots', 'ずぶとい', 'HB', ['obake_dama', 'yurameku_hidama', 'hane_tatamu', 'hisohiso_sakusen']),
  S(2, 'maruuroko', 'solid_rock', 'spike_helmet', 'わんぱく', 'HB', ['dosshiri_press', 'ooyure', 'ukiishi_wana', 'kurukuru_harai']),
  S(2, 'tsuruhashigi', 'mold_breaker', 'endure_sash', 'ようき', 'AS', ['inochigake_zutsuki', 'hayabusa_otoshi', 'ooyure', 'hirahira_gaeri']),
  S(2, 'hanzaki', 'regenerator', 'moss', 'わんぱく', 'HB', ['ooyure', 'kururin_turn', 'ukiishi_wana', 'hitoyasumi']),
  S(2, 'naridaiko', 'electric_surge', 'full_berry', 'ゆうかん', 'HA', ['shunkan_jab', 'raikou_tosshin', 'ooyure', 'inazuma_gaeri']),
  S(2, 'dengasa', 'volt_absorb', 'moss', 'おくびょう', 'CS', ['doku_dango', 'inazuma_gaeri', 'oonami_zabun', 'hitoyasumi']),
  S(2, 'ikariika', 'defiant', 'endure_sash', 'いじっぱり', 'HA', ['mizukiri_yaiba', 'hagane_dekopin', 'mochimono_otoshi', 'isami_mai']),
  S(2, 'gangaze', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['dosshiri_press', 'doku_togemaki', 'kuroi_kiri_dama', 'hitoyasumi']),
  S(2, 'okibi', 'drought', 'heavy_boots', 'れいせい', 'HC', ['kazan_ikari', 'dosshiri_press', 'ukiishi_wana', 'nemuke_sasoi']),
  S(2, 'tamahanabi', 'competitive', 'one_glasses', 'おくびょう', 'CS', ['shakunetsu_hou', 'tsukiakari_hou', 'hibikiwataru_koe', 'ikazuchi_ya']),
  S(2, 'yunohana', 'poison_heal', 'poison_orb', 'おくびょう', 'CS', ['shakunetsu_hou', 'doku_dango', 'kuroi_kiri_dama', 'fukai_kokyuu']),
  S(2, 'ginyoku', 'tinted_lens', 'heavy_boots', 'おくびょう', 'CS', ['shimikomu_reiki', 'ookaze_uzu', 'hane_tatamu', 'fukai_kokyuu']),
  S(2, 'furappe', 'refrigerate', 'power_orb', 'おくびょう', 'CS', ['hibikiwataru_koe', 'tsukiakari_hou', 'shimikomu_reiki', 'fukai_kokyuu']),
  S(2, 'yomiakari', 'flash_fire', 'full_berry', 'おくびょう', 'CS', ['shakunetsu_hou', 'obake_dama', 'hitodama_asobi', 'hisohiso_sakusen']),
  S(2, 'daikichi', 'psychic_surge', 'endure_sash', 'おくびょう', 'CS', ['tsukiakari_hou', 'fushigina_katamari', 'kokoro_oonami', 'hisohiso_sakusen']),
  S(2, 'runemask', 'magic_guard', 'clear_berry', 'ずぶとい', 'HB', ['fukai_kokyuu', 'kasanegake_power', 'ukiishi_wana', 'hitoyasumi']),
  S(2, 'kohakubane', 'tinted_lens', 'one_band', 'ようき', 'AS', ['inochigake_zutsuki', 'ookabuto_zuki', 'ooyure', 'hirahira_gaeri']),
  S(2, 'karakurimaru', 'no_guard', 'power_orb', 'いじっぱり', 'HA', ['zenryoku_randa', 'nagareboshi_punch', 'hagane_dekopin', 'shunkan_jab']),
  S(2, 'tenkuuki', 'levitate', 'power_orb', 'ひかえめ', 'HC', ['giniro_beam', 'ookaze_uzu', 'hane_tatamu', 'fukai_kokyuu']),
  S(2, 'kiraboshi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['tsukiakari_hou', 'kokoro_oonami', 'shakunetsu_hou', 'hisohiso_sakusen']),
  S(2, 'senbazuru', 'serene_grace', 'full_berry', 'おくびょう', 'CS', ['tsukiakari_hou', 'ookaze_uzu', 'hane_tatamu', 'hisohiso_sakusen']),
  S(2, 'abekobe', 'prankster', 'mental_herb', 'わんぱく', 'HB', ['sutezerifu', 'mouichido', 'sakatedori', 'yurameku_hidama']),
  // ---- ランク3
  S(3, 'kazamidori', 'super_luck', 'crit_lens', 'ようき', 'AS', ['masshigura', 'hayabusa_otoshi', 'mochimono_otoshi', 'isami_mai']),
  S(3, 'watahime', 'misty_surge', 'moss', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'kokoro_oonami', 'fukai_kokyuu']),
  S(3, 'kineusa', 'guts', 'ember_orb', 'ようき', 'AS', ['zenryoku_randa', 'otenba_rush', 'ooyure', 'isami_mai']),
  S(3, 'hauchiwa', 'moxie', 'endure_sash', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'nagareboshi_punch', 'isami_mai']),
  S(3, 'moushishi', 'mold_breaker', 'power_orb', 'ようき', 'AS', ['masshigura', 'ooyure', 'togari_iwa', 'isami_mai']),
  S(3, 'tonboryu', 'speed_boost', 'moss', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tsumeato', 'hirahira_gaeri', 'gacchiri_guard']),
  S(3, 'toudaimori', 'analytic', 'spike_helmet', 'れいせい', 'HC', ['inazuma_gaeri', 'giniro_beam', 'touki_hadou', 'hitoyasumi']),
  S(3, 'sangohime', 'storm_drain', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'tsukiakari_hou', 'kururin_turn', 'hitoyasumi']),
  S(3, 'tamategame', 'magic_guard', 'clear_berry', 'ずぶとい', 'HB', ['oonami_zabun', 'fukai_kokyuu', 'kasanegake_power', 'hitoyasumi']),
  S(3, 'hikeri', 'speed_boost', 'full_berry', 'ようき', 'AS', ['zenryoku_randa', 'hidaruma_tackle', 'gacchiri_guard', 'isami_mai']),
  S(3, 'yuagari', 'regenerator', 'heavy_boots', 'しんちょう', 'HD', ['yurameku_hidama', 'nemuke_sasoi', 'oozora_nage', 'hitoyasumi']),
  S(3, 'fubukimashira', 'inner_focus', 'endure_sash', 'ようき', 'AS', ['zenryoku_randa', 'hyouga_otoshi', 'subayai_tsurara', 'shunkan_jab']),
  S(3, 'tsuraragi', 'sturdy', 'moss', 'ようき', 'AS', ['hagane_dekopin', 'subayai_tsurara', 'hyouga_otoshi', 'isami_mai']),
  S(3, 'kageegitsune', 'prankster', 'full_berry', 'おくびょう', 'CS', ['obake_dama', 'sutezerifu', 'yurameku_hidama', 'hisohiso_sakusen']),
  S(3, 'tekkougyo', 'strong_jaw', 'clear_berry', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'shibuki_dash', 'garigari_kajiri', 'kururin_turn']),
  S(3, 'hibanryu', 'sturdy', 'full_berry', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'hidaruma_tackle', 'ooyure', 'tsurutsuru_migaki']),
  S(3, 'kodairyu', 'stamina', 'moss', 'わんぱく', 'HB', ['dosshiri_press', 'ooyure', 'ukiishi_wana', 'hitoyasumi']),
  S(3, 'raiun', 'drizzle', 'heavy_boots', 'おくびょう', 'CS', ['inazuma_gaeri', 'ookaze_uzu', 'ooikazuchi', 'hane_tatamu']),
  S(3, 'kazebukuro', 'aerilate', 'wide_lens', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'hane_tatamu']),
  S(3, 'kanabou', 'intimidate', 'endure_sash', 'いじっぱり', 'HA', ['shunkan_jab', 'dashinuki_attack', 'mochimono_otoshi', 'kitae_naoshi']),
  S(3, 'tsukigane', 'iron_barbs', 'spike_helmet', 'わんぱく', 'HB', ['gyungyun_koma', 'dosshiri_press', 'yurameku_hidama', 'ukiishi_wana']),
  S(3, 'kintsugi', 'regenerator', 'clear_berry', 'れいせい', 'HC', ['sakasama_heya', 'daichi_unari', 'tsukiakari_hou', 'hitoyasumi']),
  S(3, 'houkiboshi', 'no_guard', 'heavy_boots', 'おくびょう', 'CS', ['yuki_ooarashi', 'houseki_beam', 'tsukiakari_hou', 'hisohiso_sakusen']),
  // ---- ランク4
  S(4, 'oobake', 'prankster', 'power_orb', 'いじっぱり', 'AS', ['taiboku_otoshi', 'mochimono_otoshi', 'dashinuki_attack', 'suitori_tane']),
  S(4, 'hibanagiri', 'flash_fire', 'one_band', 'ようき', 'AS', ['hidaruma_tackle', 'hagane_dekopin', 'mochimono_otoshi', 'dosshiri_press']),
  S(4, 'narukamo', 'torrent', 'wise_glasses', 'おくびょう', 'CS', ['uminari_ikari', 'inazuma_gaeri', 'shimikomu_reiki', 'hitoyasumi']),
  S(4, 'kazamidori', 'gale_wings', 'heavy_boots', 'ようき', 'AS', ['hayabusa_otoshi', 'hirahira_gaeri', 'hane_tatamu', 'isami_mai']),
  S(4, 'watahime', 'chlorophyll', 'charm_grass', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'suitori_tane', 'tsukiyo_iyashi']),
  S(4, 'kineusa', 'iron_fist', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'otenba_rush', 'ooyure', 'shunkan_jab']),
  S(4, 'hauchiwa', 'super_luck', 'one_scarf', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'hirahira_gaeri', 'dosshiri_press']),
  S(4, 'moushishi', 'reckless', 'wide_lens', 'ようき', 'AS', ['masshigura', 'ooyure', 'inochigake_zutsuki', 'dosshiri_press']),
  S(4, 'raiseki', 'rock_head', 'moss', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'raikou_tosshin', 'ooyure', 'gyungyun_koma']),
  S(4, 'tonboryu', 'compound_eyes', 'one_scarf', 'ようき', 'AS', ['ookabuto_zuki', 'ryuu_tsumeato', 'hirahira_gaeri', 'sora_circus']),
  S(4, 'toudaimori', 'analytic', 'clear_berry', 'れいせい', 'HC', ['ikazuchi_ya', 'giniro_beam', 'oonami_zabun', 'hitoyasumi']),
  S(4, 'sangohime', 'water_veil', 'one_scarf', 'おくびょう', 'CS', ['uminari_ikari', 'tsukiakari_hou', 'doku_dango', 'hibikiwataru_koe']),
  S(4, 'tamategame', 'water_absorb', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'kokoro_oonami', 'reiki_beam', 'hitoyasumi']),
  S(4, 'tsurugiuo', 'justified', 'power_orb', 'ようき', 'AS', ['zenryoku_randa', 'mizukiri_yaiba', 'shibuki_dash', 'shunkan_jab']),
  S(4, 'shiokaze', 'multiscale', 'one_glasses', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'uminari_ikari', 'shimikomu_reiki', 'hane_tatamu']),
  S(4, 'hikeri', 'flash_fire', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'hidaruma_tackle', 'ooyure', 'togari_iwa']),
  S(4, 'yuagari', 'flame_body', 'moss', 'わんぱく', 'HB', ['masshigura', 'ooyure', 'yurameku_hidama', 'hitoyasumi']),
  S(4, 'fubukimashira', 'ice_body', 'wide_lens', 'ようき', 'AS', ['zenryoku_randa', 'hyouga_otoshi', 'ooyure', 'subayai_tsurara']),
  S(4, 'tsuraragi', 'super_luck', 'crit_lens', 'ようき', 'AS', ['nagareboshi_punch', 'hyouga_otoshi', 'ooyure', 'subayai_tsurara']),
  S(4, 'kageegitsune', 'own_tempo', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'yamiiro_wave', 'shakunetsu_hou', 'torikaekko']),
  S(4, 'tekkougyo', 'rock_head', 'moss', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'mizukiri_yaiba', 'shibuki_dash', 'hitoyasumi']),
  S(4, 'hibanryu', 'flame_body', 'charm_rock', 'れいせい', 'HC', ['kazan_ikari', 'hibikiwataru_koe', 'daichi_unari', 'ukiishi_wana']),
  S(4, 'kodairyu', 'sturdy', 'spike_helmet', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'ryuu_tsumeato', 'dosshiri_press', 'ukiishi_wana']),
  S(4, 'matsuryu', 'regenerator', 'clear_berry', 'ゆうかん', 'HA', ['taiboku_otoshi', 'ryuu_tsumeato', 'dosshiri_press', 'hinata_gochisou']),
  S(4, 'raiun', 'levitate', 'one_scarf', 'おくびょう', 'CS', ['inazuma_gaeri', 'ookaze_uzu', 'oonami_zabun', 'hibikiwataru_koe']),
  S(4, 'kazebukuro', 'aerilate', 'one_scarf', 'おくびょう', 'CS', ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'kogarashi_yaiba']),
  S(4, 'kanabou', 'sheer_force', 'super_belt', 'いじっぱり', 'AS', ['zenryoku_randa', 'mochimono_otoshi', 'ooyure', 'togari_iwa']),
  S(4, 'tsukigane', 'stamina', 'moss', 'ゆうかん', 'HA', ['urameshi_konbou', 'gyungyun_koma', 'dosshiri_press', 'gacchiri_guard']),
  S(4, 'kintsugi', 'solid_rock', 'moss', 'わんぱく', 'HB', ['ooyure', 'dosshiri_press', 'ukiishi_wana', 'hitoyasumi']),
  S(4, 'houkiboshi', 'tinted_lens', 'one_scarf', 'おくびょう', 'CS', ['reiki_beam', 'houseki_beam', 'tsukiakari_hou', 'kokoro_oonami']),
  S(4, 'jaodori', 'intimidate', 'power_orb', 'ゆうかん', 'HA', ['hayate_gotoku', 'futamata_shippo', 'dosshiri_press', 'ten_ni_noboru_mai']),
  // ---- ランク5
  S(5, 'oobake', 'overgrow', 'wide_lens', 'いじっぱり', 'AS', ['taiboku_otoshi', 'mochimono_otoshi', 'ooyure', 'yamiyo_tsume']),
  S(5, 'hibanagiri', 'blaze', 'one_scarf', 'ようき', 'AS', ['hidaruma_tackle', 'nagareboshi_punch', 'mochimono_otoshi', 'dosshiri_press']),
  S(5, 'narukamo', 'swift_swim', 'one_scarf', 'おくびょう', 'CS', ['uminari_ikari', 'ikazuchi_ya', 'shimikomu_reiki', 'inazuma_gaeri']),
  S(5, 'raiseki', 'rock_head', 'spike_helmet', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'raikou_tosshin', 'ooyure', 'shibire_nami']),
  S(5, 'tsurugiuo', 'inner_focus', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'mizukiri_yaiba', 'kururin_turn', 'hyouga_otoshi']),
  S(5, 'shiokaze', 'swift_swim', 'one_scarf', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'uminari_ikari', 'shimikomu_reiki', 'reiki_beam']),
  S(5, 'oboromusha', 'mold_breaker', 'endure_sash', 'ようき', 'AS', ['zenryoku_randa', 'shinobiyori', 'mochimono_otoshi', 'isami_mai']),
  S(5, 'oboromusha', 'justified', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'tetsukabuto_zutsuki']),
  S(5, 'shinkaiou', 'intimidate', 'full_berry', 'ようき', 'AS', ['mizukiri_yaiba', 'mochimono_otoshi', 'shibuki_dash', 'ten_ni_noboru_mai']),
  S(5, 'shinkaiou', 'strong_jaw', 'one_scarf', 'ようき', 'AS', ['garigari_kajiri', 'uzushio_kiba', 'mizukiri_yaiba', 'kururin_turn']),
  S(5, 'unryu', 'pixilate', 'power_orb', 'ようき', 'AS', ['masshigura', 'ryuu_tsumeato', 'hane_tatamu', 'ten_ni_noboru_mai']),
  S(5, 'unryu', 'marvel_scale', 'one_scarf', 'おくびょう', 'CS', ['tsukiakari_hou', 'ryuu_todoroki', 'hibikiwataru_koe', 'ikazuchi_ya']),
  S(5, 'matsuryu', 'sturdy', 'moss', 'ずぶとい', 'HB', ['komorebi_dama', 'ryuu_todoroki', 'suitori_tane', 'hinata_gochisou']),
  S(5, 'jaodori', 'technician', 'crit_lens', 'ゆうかん', 'HA', ['bikkuri_pachin', 'futamata_shippo', 'dosshiri_press', 'hayate_gotoku']),
  S(5, 'shimakujira', 'regenerator', 'super_belt', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
  S(5, 'shimakujira', 'tide_heart', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'suitori_tane', 'reiki_beam', 'hitoyasumi']),
  S(5, 'enzan', 'drought', 'power_orb', 'いじっぱり', 'HA', ['hidaruma_tackle', 'ooyure', 'togari_iwa', 'isami_mai']),
  S(5, 'enzan', 'mold_breaker', 'clear_amulet', 'いじっぱり', 'HA', ['hidaruma_tackle', 'ooyure', 'togari_iwa', 'ukiishi_wana']),
  S(5, 'ginsetsu', 'snow_warning', 'endure_sash', 'おくびょう', 'CS', ['kokoro_oonami', 'shimikomu_reiki', 'tsukiakari_hou', 'fukai_kokyuu']),
  S(5, 'ginsetsu', 'ice_body', 'one_scarf', 'おくびょう', 'CS', ['kokoro_oonami', 'reiki_beam', 'tsukiakari_hou', 'oonami_zabun']),
  S(5, 'kagamimori', 'justified', 'endure_sash', 'いじっぱり', 'HA', ['hagane_dekopin', 'otenba_rush', 'dosshiri_press', 'isami_mai']),
  S(5, 'kagamimori', 'clear_body', 'wide_lens', 'いじっぱり', 'HA', ['nagareboshi_punch', 'otenba_rush', 'togari_iwa', 'hirameki_zutsuki']),
  S(5, 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['kokoro_oonami', 'ookaze_uzu', 'hane_tatamu', 'fukai_kokyuu']),
  S(5, 'kumoei', 'wind_keeper', 'one_scarf', 'おくびょう', 'CS', ['kokoro_oonami', 'ookaze_uzu', 'oonami_zabun', 'hibikiwataru_koe']),
  // ---- ミハテ勢・戦闘特化セット（ランク 2〜5）
  S(3, 'nebukuro_mihate', 'huge_power', 'heavy_boots', 'いじっぱり', 'HA', ['subayai_tsurara', 'bikkuri_pachin', 'ikitsugi_punch', 'isami_mai']),
  S(2, 'shiomachi', 'guts', 'ember_orb', 'ようき', 'AS', ['mizukiri_yaiba', 'shunkan_jab', 'ooyure', 'isami_mai']),
  S(3, 'yuukage', 'skill_link', 'heavy_boots', 'おくびょう', 'CS', ['yuugure_no_mure', 'ookaze_uzu', 'habataki_mai', 'migawari_ningyou']),
  S(3, 'sakigake', 'tough_claws', 'air_balloon', 'ようき', 'AS', ['ookabuto_zuki', 'hagane_dekopin', 'hirahira_gaeri', 'nebaneba_ami']),
  S(2, 'yadomochi', 'unaware', 'moss', 'わんぱく', 'HB', ['dosshiri_press', 'kururin_turn', 'hiebie_kiri', 'hitoyasumi']),
  S(2, 'utsushimi', 'unaware', 'moss', 'ずぶとい', 'HB', ['sakasama_heya', 'yurameku_hidama', 'yoru_maboroshi', 'hitoyasumi']),
  S(2, 'namitobi', 'adaptability', 'heavy_boots', 'ようき', 'AS', ['mizukiri_yaiba', 'hayabusa_otoshi', 'shibuki_dash', 'kururin_turn']),
  S(2, 'ashinami', 'mure_no_kizuna', 'clear_amulet', 'ようき', 'AS', ['masshigura', 'hayate_gotoku', 'ooyure', 'hirahira_gaeri']),
  S(2, 'fuusha', 'mawaridasu', 'air_balloon', 'おくびょう', 'CS', ['ikazuchi_ya', 'giniro_beam', 'nobori_kiryuu', 'inazuma_gaeri']),
  S(2, 'bugakuhime', 'competitive', 'covert_cloak', 'おくびょう', 'CS', ['doku_dango', 'tsukiakari_hou', 'bugaku_no_mai', 'mouichido']),
  S(2, 'yukienaga', 'slush_rush', 'heavy_boots', 'おくびょう', 'CS', ['shimikomu_reiki', 'tsukiakari_hou', 'mouichido', 'migawari_ningyou']),
  S(2, 'kiriga', 'misty_surge', 'heavy_boots', 'おくびょう', 'CS', ['tsukiakari_hou', 'bunbun_chorus', 'nebaneba_ami', 'habataki_mai']),
  S(2, 'daikyou', 'prankster', 'mental_herb', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'yamiiro_wave', 'kokoro_oonami']),
  S(2, 'nuritsubushi', 'prankster', 'mental_herb', 'ずぶとい', 'HB', ['sutezerifu', 'mouichido', 'yurameku_hidama', 'hitoyasumi']),
  S(2, 'orifune', 'drizzle', 'heavy_boots', 'おだやか', 'HD', ['kururin_turn', 'tsukiakari_hou', 'tsukiyo_iyashi', 'soyokaze_march']),
  S(2, 'samidare', 'mega_launcher', 'wise_glasses', 'おくびょう', 'CS', ['uzumaki_hadou', 'touki_hadou', 'yamiiro_wave', 'doku_dango']),
  S(2, 'hanzaki_mihate', 'rain_dish', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'kuroi_kiri_dama', 'doku_togemaki', 'hitoyasumi']),
  S(3, 'gokousou', 'drought', 'heavy_boots', 'れいせい', 'HC', ['shakunetsu_hou', 'hidamari_hou', 'suitori_tane', 'hinata_gochisou']),
  S(3, 'yomiakari_mihate', 'snow_warning', 'heavy_boots', 'ひかえめ', 'HC', ['yuki_ooarashi', 'shimikomu_reiki', 'obake_dama', 'sutezerifu']),
  S(3, 'tonboryu_mihate', 'dokunuma', 'heavy_boots', 'おくびょう', 'CS', ['doku_dango', 'ryuu_todoroki', 'oonami_zabun', 'hisohiso_sakusen']),
  S(3, 'sunagumo', 'sand_stream', 'covert_cloak', 'ひかえめ', 'HC', ['daichi_unari', 'inazuma_gaeri', 'ukiishi_wana', 'hitoyasumi']),
  S(3, 'mineoroshi', 'technician', 'clear_amulet', 'ようき', 'AS', ['shunkan_jab', 'chonchon_geri', 'iwahada_keri', 'isami_mai']),
  S(3, 'hakuunseki', 'levitate', 'weakness_policy', 'わんぱく', 'HB', ['dosshiri_press', 'tsukiakari_hou', 'ukiishi_wana', 'tsukiyo_iyashi']),
  S(3, 'kamakuran_mihate', 'hinatakabe', 'weakness_policy', 'いじっぱり', 'HA', ['hidaruma_tackle', 'ooyure', 'dosshiri_press', 'hitoyasumi']),
  S(3, 'dokugasa_mihate', 'regenerator', 'covert_cloak', 'おだやか', 'HD', ['doku_dango', 'fushigina_katamari', 'kuroi_kiri_dama', 'hitoyasumi']),
  S(3, 'yukiwatari', 'slush_rush', 'clear_amulet', 'ようき', 'AS', ['subayai_tsurara', 'shunkan_jab', 'zenryoku_randa', 'isami_mai']),
  S(3, 'hyougajika', 'refrigerate', 'clear_amulet', 'いじっぱり', 'HA', ['masshigura', 'subayai_tsurara', 'togari_iwa', 'ooyure']),
  S(3, 'nagakiba', 'strong_jaw', 'air_balloon', 'ようき', 'AS', ['garigari_kajiri', 'uzushio_kiba', 'togari_iwa', 'ten_ni_noboru_mai']),
  S(3, 'kanabou_mihate', 'intimidate', 'clear_amulet', 'いじっぱり', 'HA', ['shunkan_jab', 'hirameki_zutsuki', 'mochimono_otoshi', 'takiutare']),
  S(3, 'kyokkou', 'kyokkou', 'heavy_boots', 'おくびょう', 'CS', ['inazuma_gaeri', 'shimikomu_reiki', 'kyokkou_no_maku', 'fukai_kokyuu']),
  S(3, 'chikaboshi', 'tinted_lens', 'heavy_boots', 'おくびょう', 'CS', ['fushigina_katamari', 'bunbun_chorus', 'habataki_mai', 'inazuma_gaeri']),
  S(3, 'kanatokage', 'mold_breaker', 'air_balloon', 'ようき', 'AS', ['ooyure', 'nagareboshi_punch', 'kurukuru_harai', 'isami_mai']),
  S(4, 'kokeyama', 'thick_fat', 'weakness_policy', 'いじっぱり', 'HA', ['taiboku_otoshi', 'ooyure', 'dosshiri_press', 'koke_no_futon']),
  S(4, 'noroshigami', 'atooi', 'heavy_boots', 'おくびょう', 'CS', ['noroshiage', 'obake_dama', 'hisohiso_sakusen', 'yurameku_hidama']),
  S(4, 'kitaboshi', 'slush_rush', 'covert_cloak', 'ひかえめ', 'HC', ['uminari_ikari', 'shimikomu_reiki', 'yuki_ooarashi', 'fukai_kokyuu']),
  S(4, 'taniwatari', 'noborikaze', 'heavy_boots', 'ようき', 'AS', ['hayabusa_otoshi', 'dashinuki_attack', 'mochimono_otoshi', 'hane_tatamu']),
  S(4, 'kenkadako', 'aerilate', 'clear_amulet', 'ようき', 'AS', ['masshigura', 'subashiko_attack', 'iwahada_keri', 'isami_mai']),
  S(4, 'ichimatsu', 'magic_guard', 'power_orb', 'ひかえめ', 'HC', ['obake_dama', 'tsukiakari_hou', 'fukai_kokyuu', 'tsukiyo_iyashi']),
  S(4, 'matsuryu_mihate', 'slush_rush', 'weakness_policy', 'いじっぱり', 'HA', ['subayai_tsurara', 'yuki_oroshi', 'ooyure', 'ten_ni_noboru_mai']),
  S(4, 'nebukuro_mihate', 'huge_power', 'loaded_dice', 'いじっぱり', 'HA', ['tsurara_renda', 'subayai_tsurara', 'ikitsugi_punch', 'hitoyasumi']),
  S(5, 'chisouryuu', 'chisou_no_yoroi', 'weakness_policy', 'いじっぱり', 'HA', ['dansou_zure', 'ooyure', 'ten_ni_noboru_mai', 'dosshiri_press']),
  S(5, 'chisouryuu', 'rough_skin', 'clear_amulet', 'ようき', 'AS', ['dansou_zure', 'ooyure', 'yakeishi_nage', 'isami_mai']),
  S(5, 'hoshiyomi', 'tensoku', 'endure_sash', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'hisohiso_sakusen']),
  S(5, 'kenkadako', 'aerilate', 'one_scarf', 'ようき', 'AS', ['masshigura', 'zenryoku_randa', 'iwahada_keri', 'mochimono_otoshi']),
  ...TOKOHARU_FACILITY_SETS,
  ...TSUWAMONO_FACILITY_SETS,
  ...TSUWAMONO2_FACILITY_SETS,
  ...NEW_ERA_FACILITY_SETS,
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
  // ---- ミハテ勢・ダブル向けセット（ランク 1〜5）
  S(1, 'nebukuro_mihate', 'huge_power', 'clear_amulet', 'いじっぱり', 'HA', ['kocchi_kocchi', 'bikkuri_pachin', 'hyouga_otoshi', 'gacchiri_guard']),
  S(1, 'yuukage', 'skill_link', 'heavy_boots', 'おくびょう', 'CS', ['soyokaze_march', 'yuugure_no_mure', 'ookaze_uzu', 'gacchiri_guard']),
  S(2, 'gokousou', 'drought', 'kagerou_rock', 'れいせい', 'HC', ['kazan_ikari', 'kokoro_oonami', 'kuroi_kiri_dama', 'gacchiri_guard']),
  S(2, 'yomiakari_mihate', 'snow_warning', 'yukimuro_rock', 'おくびょう', 'CS', ['yuki_ooarashi', 'obake_dama', 'sutezerifu', 'gacchiri_guard']),
  S(2, 'daikyou', 'prankster', 'mental_herb', 'おくびょう', 'CS', ['sakasama_heya', 'sutezerifu', 'mouichido', 'yamiiro_wave']),
  S(2, 'fuusha', 'lightning_rod', 'air_balloon', 'おくびょう', 'CS', ['soyokaze_march', 'ikazuchi_ya', 'giniro_beam', 'gacchiri_guard']),
  S(3, 'sunagumo', 'sand_stream', 'covert_cloak', 'ひかえめ', 'HC', ['daichi_unari', 'ikazuchi_ya', 'oonami_zabun', 'gacchiri_guard']),
  S(3, 'kiriga', 'misty_surge', 'heavy_boots', 'おくびょう', 'CS', ['soyokaze_march', 'tsukiakari_hou', 'bunbun_chorus', 'gacchiri_guard']),
  S(3, 'kanabou_mihate', 'intimidate', 'clear_amulet', 'いじっぱり', 'HA', ['bikkuri_pachin', 'zenryoku_randa', 'gake_kuzushi', 'matomete_guard']),
  S(3, 'nuritsubushi', 'prankster', 'mental_herb', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'obake_dama', 'gacchiri_guard']),
  S(4, 'kokeyama', 'thick_fat', 'weakness_policy', 'いじっぱり', 'HA', ['ooyure', 'taiboku_otoshi', 'gake_kuzushi', 'gacchiri_guard']),
  S(4, 'kitaboshi', 'slush_rush', 'covert_cloak', 'おくびょう', 'CS', ['uminari_ikari', 'yuki_ooarashi', 'shimokaze', 'gacchiri_guard']),
  S(4, 'taniwatari', 'noborikaze', 'heavy_boots', 'ようき', 'AS', ['soyokaze_march', 'hayabusa_otoshi', 'sutezerifu', 'gacchiri_guard']),
  S(4, 'kenkadako', 'aerilate', 'clear_amulet', 'ようき', 'AS', ['bikkuri_pachin', 'soyokaze_march', 'zenryoku_randa', 'gacchiri_guard']),
  S(5, 'chisouryuu', 'chisou_no_yoroi', 'clear_amulet', 'いじっぱり', 'HA', ['ooyure', 'dansou_zure', 'gake_kuzushi', 'gacchiri_guard']),
  S(5, 'hoshiyomi', 'tensoku', 'covert_cloak', 'おくびょう', 'CS', ['yozora_no_shirube', 'kokoro_oonami', 'sutezerifu', 'gacchiri_guard']),
  ...TOKOHARU_FACILITY_DOUBLE_SETS,
  ...EXTRA_DOUBLE_SETS,
  ...TSUWAMONO_FACILITY_DOUBLE_SETS,
  ...TSUWAMONO2_FACILITY_DOUBLE_SETS,
  ...NEW_ERA_FACILITY_DOUBLE_SETS,
];

/**
 * 「てんかいせん」（伝説・幻解禁ルール）専用の 相手セット。
 * 通常の FACILITY_SETS とは 分けておき、ubers ルールの ランク 4〜5 に 混ぜる。
 */
export const FACILITY_UBER_SETS: FacilitySet[] = [
  S(4, 'kakehashi', 'rune_ward', 'covert_cloak', 'おくびょう', 'CS', ['kokoro_oonami', 'tsukiakari_hou', 'fukai_kokyuu', 'gacchiri_guard']),
  S(4, 'amanoseki', 'kanmon', 'air_balloon', 'ようき', 'AS', ['kanmon_raimei', 'ryuu_tosshin', 'shakunetsu_hou', 'isami_mai']),
  S(4, 'tsuchinomiya', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['ooyure', 'togari_iwa', 'gake_kuzushi', 'gacchiri_guard']),
  S(5, 'amakakeru', 'sky_sovereign', 'clear_amulet', 'ようき', 'AS', ['hoshifuru_ryuu', 'hayabusa_otoshi', 'shakunetsu_hou', 'isami_mai']),
  S(5, 'amakakeru', 'multiscale', 'weakness_policy', 'おくびょう', 'CS', ['ryuu_todoroki', 'ikazuchi_ya', 'shakunetsu_hou', 'hitoyasumi']),
  S(5, 'tsuchinomiya', 'sand_stream', 'clear_amulet', 'いじっぱり', 'HA', ['ooyure', 'inochigake_zutsuki', 'dosshiri_press', 'isami_mai']),
  S(5, 'kakehashi', 'serene_grace', 'mental_herb', 'ひかえめ', 'HC', ['rune_hikari', 'tsukiakari_hou', 'ikazuchi_ya', 'sakasama_heya']),
  S(5, 'hitoyojima', 'atokata_nashi', 'heavy_boots', 'おくびょう', 'CS', ['uminari_ikari', 'obake_dama', 'tsukiakari_hou', 'fukai_kokyuu']),
  S(5, 'hitoyojima', 'atokata_nashi', 'covert_cloak', 'ひかえめ', 'HC', ['shimagakushi_no_kiri', 'oonami_zabun', 'obake_dama', 'gacchiri_guard']),
  S(5, 'ishibumi', 'ishizue', 'weakness_policy', 'いじっぱり', 'HA', ['chizukizami', 'nagareboshi_punch', 'ooyure', 'hitoyasumi']),
  S(5, 'ishibumi', 'sturdy', 'clear_amulet', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'nagareboshi_punch', 'gake_kuzushi', 'gacchiri_guard']),
  S(5, 'amanoseki', 'kanmon', 'covert_cloak', 'ようき', 'AS', ['raikou_tosshin', 'ryuu_tosshin', 'soyokaze_march', 'gacchiri_guard']),
  ...TOKOHARU_FACILITY_UBER_SETS,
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

/** 「てんかいせん」（伝説・幻解禁）の あるじ ミカゼの てもち */
export const FACILITY_MASTER_UBERS = {
  silver: [
    S(5, 'amakakeru', 'sky_sovereign', 'clear_amulet', 'ようき', 'AS', ['hoshifuru_ryuu', 'hayabusa_otoshi', 'shakunetsu_hou', 'isami_mai']),
    S(5, 'kakehashi', 'rune_ward', 'covert_cloak', 'おくびょう', 'CS', ['kokoro_oonami', 'tsukiakari_hou', 'fukai_kokyuu', 'gacchiri_guard']),
    S(5, 'amanoseki', 'kanmon', 'air_balloon', 'ようき', 'AS', ['kanmon_raimei', 'ryuu_tosshin', 'shakunetsu_hou', 'isami_mai']),
  ],
  gold: [
    S(5, 'amakakeru', 'multiscale', 'weakness_policy', 'おくびょう', 'CS', ['ryuu_todoroki', 'ikazuchi_ya', 'shakunetsu_hou', 'hitoyasumi']),
    S(5, 'hitoyojima', 'atokata_nashi', 'heavy_boots', 'おくびょう', 'CS', ['uminari_ikari', 'obake_dama', 'tsukiakari_hou', 'fukai_kokyuu']),
    S(5, 'ishibumi', 'ishizue', 'clear_amulet', 'いじっぱり', 'HA', ['chizukizami', 'nagareboshi_punch', 'ooyure', 'hitoyasumi']),
  ],
  double: {
    silver: [
      S(5, 'amakakeru', 'sky_sovereign', 'clear_amulet', 'ようき', 'AS', ['hoshifuru_ryuu', 'hayabusa_otoshi', 'soyokaze_march', 'gacchiri_guard']),
      S(5, 'tsuchinomiya', 'sand_stream', 'weakness_policy', 'いじっぱり', 'HA', ['ooyure', 'gake_kuzushi', 'togari_iwa', 'gacchiri_guard']),
      S(5, 'kakehashi', 'rune_ward', 'covert_cloak', 'おくびょう', 'CS', ['kokoro_oonami', 'tsukiakari_hou', 'fukai_kokyuu', 'gacchiri_guard']),
      S(5, 'amanoseki', 'kanmon', 'air_balloon', 'ようき', 'AS', ['kanmon_raimei', 'ryuu_tosshin', 'shakunetsu_hou', 'gacchiri_guard']),
    ],
    gold: [
      S(5, 'amakakeru', 'multiscale', 'weakness_policy', 'おくびょう', 'CS', ['ryuu_todoroki', 'ikazuchi_ya', 'shakunetsu_hou', 'gacchiri_guard']),
      S(5, 'hitoyojima', 'atokata_nashi', 'covert_cloak', 'ひかえめ', 'HC', ['shimagakushi_no_kiri', 'oonami_zabun', 'obake_dama', 'gacchiri_guard']),
      S(5, 'ishibumi', 'ishizue', 'clear_amulet', 'いじっぱり', 'HA', ['chizukizami', 'nagareboshi_punch', 'gake_kuzushi', 'gacchiri_guard']),
      S(5, 'kakehashi', 'serene_grace', 'mental_herb', 'ひかえめ', 'HC', ['rune_hikari', 'tsukiakari_hou', 'ikazuchi_ya', 'sakasama_heya']),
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
      { id: 'heavy_boots', cost: 24 }, { id: 'clear_amulet', cost: 24 }, { id: 'covert_cloak', cost: 24 }, { id: 'weakness_policy', cost: 24 },
      { id: 'loaded_dice', cost: 24 }, { id: 'air_balloon', cost: 16 }, { id: 'mental_herb', cost: 16 },
      { id: 'eject_button', cost: 24 }, { id: 'eject_pack', cost: 24 }, { id: 'red_card', cost: 24 },
      { id: 'white_herb', cost: 16 }, { id: 'power_herb', cost: 16 }, { id: 'throat_spray', cost: 16 },
      { id: 'room_service', cost: 16 }, { id: 'iron_ball', cost: 12 }, { id: 'metronome_item', cost: 20 },
      { id: 'punch_glove', cost: 24 }, { id: 'shell_bell', cost: 20 },
      { id: 'resist_fire', cost: 8 }, { id: 'resist_water', cost: 8 }, { id: 'resist_ice', cost: 8 },
      { id: 'resist_ground', cost: 8 }, { id: 'resist_fighting', cost: 8 }, { id: 'resist_fairy', cost: 8 },
      { id: 'one_band', cost: 32 }, { id: 'one_glasses', cost: 32 }, { id: 'one_scarf', cost: 32 }, { id: 'power_orb', cost: 32 },
      { id: 'moss', cost: 32 }, { id: 'battle_vest', cost: 28 }, { id: 'endure_sash', cost: 24 }, { id: 'super_belt', cost: 24 },
      { id: 'spike_helmet', cost: 24 }, { id: 'future_shard', cost: 24 }, { id: 'crit_lens', cost: 16 }, { id: 'wide_lens', cost: 16 },
      { id: 'long_clay', cost: 16 }, { id: 'ember_orb', cost: 12 }, { id: 'poison_orb', cost: 12 }, { id: 'full_berry', cost: 2 },
      { id: 'clear_berry', cost: 2 },
    ],
  },
  {
    name: 'きたえる',
    items: [
      { id: 'ex_hp', cost: 1 }, { id: 'ex_atk', cost: 1 }, { id: 'ex_def', cost: 1 }, { id: 'ex_spa', cost: 1 }, { id: 'ex_spd', cost: 1 },
      { id: 'ex_spe', cost: 1 }, { id: 'forget_berry', cost: 1 }, { id: 'nature_mint', cost: 8 }, { id: 'switch_bell', cost: 10 },
      { id: 'hidden_drop', cost: 16 }, { id: 'grow_candy', cost: 2 }, { id: 'candy_10', cost: 8 }, { id: 'candy_50', cost: 20 },
      { id: 'iv_zero_atk', cost: 4 }, { id: 'iv_zero_spe', cost: 4 }, { id: 'pp_spring', cost: 4 },
    ],
  },
  {
    name: 'まきもの',
    items: [
      { id: 'tm_sub', cost: 12 }, { id: 'tm_encore', cost: 12 }, { id: 'tm_parting', cost: 16 }, { id: 'tm_clearsmog', cost: 12 },
      { id: 'tm_web', cost: 16 }, { id: 'tm_tailwind', cost: 16 }, { id: 'tm_trickroom', cost: 16 }, { id: 'tm_defog', cost: 12 },
      { id: 'tm_wisp', cost: 12 }, { id: 'tm_twave', cost: 12 },
      { id: 'tm_allyswitch', cost: 16 }, { id: 'tm_fastguard', cost: 16 }, { id: 'tm_coaching', cost: 16 }, { id: 'tm_lifedew', cost: 16 },
      { id: 'tm_pollenpuff', cost: 16 }, { id: 'tm_afteryou', cost: 16 }, { id: 'tm_psychup', cost: 16 }, { id: 'tm_focusfire', cost: 16 },
      { id: 'tm01', cost: 24 }, { id: 'tm11', cost: 24 }, { id: 'tm40', cost: 24 }, { id: 'tm37', cost: 24 }, { id: 'tm09', cost: 16 },
      { id: 'tm14', cost: 16 }, { id: 'tm15', cost: 16 }, { id: 'tm16', cost: 16 }, { id: 'tm28', cost: 16 }, { id: 'tm35', cost: 16 },
      { id: 'tm38', cost: 16 }, { id: 'tm39', cost: 16 }, { id: 'tm25', cost: 12 }, { id: 'tm20', cost: 12 },
    ],
  },
];
