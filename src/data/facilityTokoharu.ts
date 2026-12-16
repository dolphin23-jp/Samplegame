/**
 * 第 3 地方（トコハル）新種族のバトル施設「かざしるべの やかた」向け構成（シングル 22 種・ダブル 6 種・てんかいせん 6 種）。
 * 新特性 20 種・新技 25 種のシナジーを活かした対戦構成で、既存施設セットへそのまま合流させる。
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

/** トコハル新種族のシングル構成（ランク 1〜5・22 セット） */
export const TOKOHARU_FACILITY_SETS: FacilitySet[] = [
  // ---- ランク 1〜2（低種族値ギミック・個性派）
  S(1, 'usuhane', 'clean_exit', 'heavy_boots', 'おくびょう', 'CS', ['nukegara_gaeri', 'bunbun_chorus', 'nebaneba_ami', 'sora_souji']),
  S(1, 'fumibato', 'first_guard', 'moss', 'おくびょう', 'CS', ['hoshi_no_kakera', 'kokoro_oonami', 'kazamuki_gaeshi', 'sutezerifu']),
  S(2, 'utsusemi', 'molt_escape', 'endure_sash', 'むじゃき', 'AS', ['nukegara_gaeri', 'kagenui_no_ya', 'kamikuiba', 'yurameku_hidama']),
  S(2, 'kamenko', 'echo_guard', 'mental_herb', 'おくびょう', 'CS', ['kagenui_no_ya', 'hibikiwataru_koe', 'hikikomi_wave', 'sutezerifu']),
  // ---- ランク 3（中速帯・新複合・低 HP 特化）
  S(3, 'fumikui', 'dual_craft', 'endure_sash', 'ようき', 'AS', ['kamikuiba', 'masshigura', 'chikara_kurabe', 'isami_mai']),
  S(3, 'hyoudoku', 'frost_venom', 'heavy_boots', 'おくびょう', 'CS', ['koori_tsubute', 'koori_dokubari', 'reiki_beam', 'doku_dango']),
  S(3, 'sekihime', 'stone_memory', 'moss', 'ずぶとい', 'HB', ['ishibotoke_noroi', 'kagenui_no_ya', 'obake_dama', 'hitoyasumi']),
  S(3, 'funtou', 'steam_veil', 'heavy_boots', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'shizuku_uchi', 'shakunetsu_hou', 'amagomori']),
  S(3, 'tatarabi', 'dual_craft', 'power_orb', 'せっかち', 'CS', ['raika_no_tsuchi', 'hinoko_bashiri', 'uraomote_giri', 'inazuma_gaeri']),
  S(3, 'sabikabuto', 'rust_coat', 'spike_helmet', 'わんぱく', 'HB', ['tetsudaku_yari', 'suigin_shower', 'dosshiri_press', 'ukiishi_wana']),
  // ---- ランク 4（御三家・単タイプ・既存新進化・希少複合・尖り準強枠）
  S(4, 'ibaragane', 'deep_root', 'moss', 'わんぱく', 'HB', ['tetsudaku_yari', 'taiboku_otoshi', 'suitori_tane', 'hinata_gochisou']),
  S(4, 'kagariga', 'star_charge', 'heavy_boots', 'おくびょう', 'CS', ['hinoko_bashiri', 'shakunetsu_hou', 'bunbun_chorus', 'habataki_mai']),
  S(4, 'takiwatari', 'dual_craft', 'power_orb', 'むじゃき', 'AS', ['shizuku_uchi', 'mizukiri_yaiba', 'reiki_beam', 'nitou_no_mai']),
  S(4, 'magatetsu', 'iron_core', 'moss', 'ずぶとい', 'HB', ['tetsudaku_yari', 'dosshiri_press', 'suigin_shower', 'satetsu_no_yoroi']),
  S(4, 'hoshibito', 'star_charge', 'one_glasses', 'おくびょう', 'CS', ['hoshi_no_kakera', 'tsukiakari_hou', 'shakunetsu_hou', 'kazamuki_gaeshi']),
  S(4, 'kagegatana', 'technician', 'power_orb', 'ようき', 'AS', ['tetsudaku_yari', 'mochimono_otoshi', 'uraomote_giri', 'mikiri_step']),
  S(4, 'oobora', 'mega_launcher', 'wise_glasses', 'ひかえめ', 'HC', ['touki_hadou', 'yamiiro_wave', 'houseki_beam', 'okure_uchi']),
  S(4, 'yadotsukasa', 'sumikae', 'moss', 'わんぱく', 'HB', ['shizuku_uchi', 'dosshiri_press', 'amagomori', 'hitoyasumi']),
  // ---- ランク 5（600 族 2 種・四季の準伝説 4 種）
  S(5, 'ryuugane', 'iron_core', 'moss', 'ひかえめ', 'HC', ['suigin_shower', 'ryuu_todoroki', 'giniro_beam', 'dosshiri_press']),
  S(5, 'ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tsumeato', 'mikiri_step', 'shinkuu_no_ya']),
  S(5, 'harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['hoshi_no_kakera', 'tsukiakari_hou', 'ookaze_uzu', 'kazamuki_gaeshi']),
  S(5, 'fuyugane', 'iron_core', 'clear_amulet', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'ooyure', 'okure_uchi']),
];

/** トコハル新種族のダブル構成（ランク 3〜5・6 セット。すべて fitsDoubles を満たす） */
export const TOKOHARU_FACILITY_DOUBLE_SETS: FacilitySet[] = [
  S(3, 'kazechidori', 'wind_keeper', 'endure_sash', 'おくびょう', 'CS', ['soyokaze_march', 'inazuma_gaeri', 'kazamuki_gaeshi', 'gacchiri_guard']),
  S(4, 'muhyouka', 'snow_warning', 'endure_sash', 'おくびょう', 'CS', ['yuki_ooarashi', 'komorebi_dama', 'koori_tsubute', 'gacchiri_guard']),
  S(4, 'oofuku', 'prankster', 'mental_herb', 'おだやか', 'HD', ['ouen_yell', 'tsukiakari_hou', 'kazamuki_gaeshi', 'gacchiri_guard']),
  S(4, 'funtou', 'steam_veil', 'covert_cloak', 'ひかえめ', 'HC', ['oonami_zabun', 'yuge_bakuhatsu', 'shakunetsu_hou', 'gacchiri_guard']),
  S(5, 'natsuboshi', 'star_charge', 'clear_amulet', 'おくびょう', 'CS', ['raika_no_tsuchi', 'hinoko_bashiri', 'ooikazuchi', 'gacchiri_guard']),
  S(5, 'akitsuyu', 'steam_veil', 'moss', 'ひかえめ', 'HC', ['oonami_zabun', 'suigin_shower', 'amagomori', 'gacchiri_guard']),
];

/** トコハル看板伝説・幻の「てんかいせん」専用セット（ランク 5・6 セット） */
export const TOKOHARU_FACILITY_UBER_SETS: FacilitySet[] = [
  S(5, 'tokoharuo', 'second_bloom', 'clear_amulet', 'むじゃき', 'CS', ['niwa_kuzushi', 'ryuu_todoroki', 'shakunetsu_hou', 'nitou_no_mai']),
  S(5, 'meguriboshi', 'star_charge', 'covert_cloak', 'おくびょう', 'CS', ['hoshi_no_kakera', 'giniro_beam', 'kokoro_oonami', 'tetsudaku_yari']),
  S(5, 'utsurigi', 'echo_guard', 'moss', 'おくびょう', 'CS', ['kagenui_no_ya', 'obake_dama', 'kazamuki_gaeshi', 'sutezerifu']),
  S(5, 'kageroi', 'steam_veil', 'heavy_boots', 'おくびょう', 'CS', ['hinoko_bashiri', 'koori_tsubute', 'yuge_bakuhatsu', 'reiki_beam']),
  S(5, 'suigetsu', 'first_guard', 'moss', 'おくびょう', 'CS', ['shizuku_uchi', 'oonami_zabun', 'kagenui_no_ya', 'amagomori']),
  S(5, 'kotowari', 'dual_craft', 'clear_amulet', 'せっかち', 'AS', ['shinkuu_no_ya', 'zenryoku_randa', 'kokoro_oonami', 'nitou_no_mai']),
];
