/**
 * 第 3 地方（トコハル）新種族 150 種のまとめと、専用技・新技のレベルアップ習得表（EXTRA_V3）。
 * - 全国図鑑 #233〜#382。既存の体験版 150 種・ミハテ 99 種には影響させず追加する。
 * - 画像は未生成（sprites.ts のタイプ色仮アイコンで動作。tools/gen/tokoharuArt.ts で一括生成可能）。
 */
import type { SpeciesData } from './schema';
import { TOKOHARU_SPECIES_A } from './speciesTokoharuA';
import { TOKOHARU_SPECIES_B } from './speciesTokoharuB';
import { TOKOHARU_SPECIES_C } from './speciesTokoharuC';

export const TOKOHARU_SPECIES_LIST: SpeciesData[] = [
  ...TOKOHARU_SPECIES_A,
  ...TOKOHARU_SPECIES_B,
  ...TOKOHARU_SPECIES_C,
];

/** トコハル新種族の ID 一覧（図鑑番号順 150 種） */
export const TOKOHARU_DEX: readonly string[] = TOKOHARU_SPECIES_LIST.map((s) => s.id);

/** トコハル御三家のたね */
export const TOKOHARU_STARTERS: readonly string[] = ['kusagane', 'himushi', 'kawausoko'];

/** 四季の準伝説（BST 580・フロンティア通常ルール出撃可） */
export const TOKOHARU_SUB_LEGENDS: readonly string[] = ['harukaze', 'natsuboshi', 'akitsuyu', 'fuyugane'];

/** 看板伝説・幻（BST 680 / 600・フロンティア通常ルール禁止／無制限ルール出撃可） */
export const TOKOHARU_BANNED_LEGENDS: readonly string[] = [
  'tokoharuo', 'meguriboshi', 'utsurigi', 'kageroi', 'suigetsu', 'kotowari',
];

/** トコハル伝説・幻の全 10 種（大きい正面絵 BIG_FRONT の対象） */
export const TOKOHARU_LEGENDS: readonly string[] = [
  ...TOKOHARU_SUB_LEGENDS,
  ...TOKOHARU_BANNED_LEGENDS,
];

/**
 * トコハル新種族にレベルアップで足す新技（EXTRA_V3）。
 * 新技 25 種は extraOnly: true のため既存 249 種の自動生成 learnset を一切ずらさない。
 */
export const EXTRA_V3: Record<string, [number, string][]> = {
  // 御三家
  takeyari: [[26, 'tetsudaku_yari']],
  ibaragane: [[26, 'tetsudaku_yari'], [42, 'niwa_kuzushi']],
  hotarumayu: [[24, 'hinoko_bashiri']],
  kagariga: [[24, 'hinoko_bashiri'], [42, 'hoshi_no_kakera']],
  nagarekawa: [[24, 'shizuku_uchi'], [30, 'nitou_no_mai']],
  takiwatari: [[24, 'shizuku_uchi'], [30, 'nitou_no_mai'], [42, 'amagomori']],
  // 序盤 3 系統
  hayachidori: [[26, 'kazamuki_gaeshi']],
  kazechidori: [[26, 'kazamuki_gaeshi'], [38, 'mikiri_step']],
  mizugumo: [[24, 'shizuku_uchi']],
  amenbou: [[24, 'shizuku_uchi'], [36, 'nukegara_gaeri'], [42, 'amagomori']],
  edananafu: [[24, 'nukegara_gaeri']],
  morikakure: [[24, 'nukegara_gaeri'], [38, 'niwa_kuzushi']],
  // 夢の未実装 3 複合
  shimisuzu: [[18, 'kamikuiba']],
  fumikui: [[18, 'kamikuiba'], [34, 'chikara_kurabe']],
  tsurarabachi: [[18, 'koori_tsubute'], [24, 'koori_dokubari']],
  hyoudoku: [[18, 'koori_tsubute'], [24, 'koori_dokubari'], [38, 'suigin_shower']],
  kokebotoke: [[22, 'ishibotoke_noroi']],
  sekihime: [[22, 'ishibotoke_noroi'], [38, 'kagenui_no_ya']],
  // 単タイプ前半 7 系統
  homurao: [[28, 'hinoko_bashiri'], [38, 'uraomote_giri']],
  sakuramori: [[28, 'niwa_kuzushi'], [38, 'nitou_no_mai']],
  raiden: [[28, 'raika_no_tsuchi'], [38, 'mikiri_step']],
  hyouga: [[26, 'koori_tsubute'], [38, 'okure_uchi']],
  utsubodoku: [[28, 'suigin_shower'], [38, 'nukarumi_maki']],
  haniwaou: [[28, 'nukarumi_maki'], [38, 'ishibotoke_noroi']],
  mitamahime: [[28, 'hoshi_no_kakera'], [38, 'kazamuki_gaeshi']],
  // 希少複合 6 系統
  funtou: [[26, 'yuge_bakuhatsu'], [36, 'shizuku_uchi'], [42, 'amagomori']],
  tatarabi: [[26, 'raika_no_tsuchi'], [34, 'hinoko_bashiri'], [42, 'uraomote_giri']],
  sabikabuto: [[26, 'suigin_shower'], [34, 'tetsudaku_yari']],
  raihime: [[26, 'hoshi_no_kakera'], [36, 'raika_no_tsuchi']],
  shiranui: [[26, 'kagenui_no_ya'], [36, 'hikikomi_wave']],
  tsuchizumou: [[26, 'shinkuu_no_ya'], [34, 'chikara_kurabe'], [40, 'nukarumi_maki']],
  // 単タイプ後半 7 系統
  usuhane: [[26, 'nukegara_gaeri'], [34, 'kamikuiba']],
  monorisu: [[28, 'ishibotoke_noroi'], [38, 'okure_uchi']],
  kagefumi: [[28, 'kagenui_no_ya'], [38, 'hikikomi_wave']],
  tokowaka: [[30, 'nitou_no_mai'], [40, 'uraomote_giri']],
  yorukiba: [[30, 'okure_uchi'], [38, 'mikiri_step']],
  magatetsu: [[30, 'tetsudaku_yari'], [38, 'suigin_shower']],
  hoshibito: [[28, 'hoshi_no_kakera'], [38, 'kazamuki_gaeshi']],
  // Wave B 複合 18 系統
  muhyouka: [[28, 'koori_tsubute'], [38, 'nitou_no_mai']],
  dokusumi: [[26, 'nukarumi_maki'], [36, 'uraomote_giri']],
  shimoga: [[26, 'koori_tsubute'], [36, 'koori_dokubari']],
  kageryuu: [[30, 'kagenui_no_ya'], [40, 'uraomote_giri']],
  akagera: [[28, 'hinoko_bashiri'], [38, 'kazamuki_gaeshi']],
  hiyomi: [[28, 'hoshi_no_kakera'], [38, 'hinoko_bashiri']],
  yamibi: [[28, 'uraomote_giri'], [38, 'okure_uchi']],
  enryuu: [[30, 'hinoko_bashiri'], [42, 'nitou_no_mai']],
  iwamori: [[28, 'niwa_kuzushi'], [38, 'nukarumi_maki']],
  hanayomi: [[28, 'niwa_kuzushi'], [38, 'hoshi_no_kakera']],
  morikobu: [[28, 'mikiri_step'], [38, 'chikara_kurabe']],
  anagera: [[26, 'nukarumi_maki'], [36, 'kamikuiba']],
  yadokuga: [[26, 'koori_dokubari'], [36, 'nukegara_gaeri']],
  kagedoro: [[28, 'nukarumi_maki'], [38, 'hikikomi_wave']],
  yamidoku: [[28, 'suigin_shower'], [38, 'uraomote_giri']],
  shibirete: [[26, 'shinkuu_no_ya'], [36, 'inochi_kakehiki']],
  dokuon: [[28, 'ishibotoke_noroi'], [38, 'kagenui_no_ya']],
  hyougan: [[28, 'koori_tsubute'], [36, 'koori_dokubari']],
  // Wave C 3 段階・600 族
  kaganeryu: [[32, 'tetsudaku_yari']],
  ryuugane: [[32, 'tetsudaku_yari'], [46, 'suigin_shower'], [54, 'nitou_no_mai']],
  bujinryu: [[32, 'shinkuu_no_ya']],
  ryuuken: [[32, 'shinkuu_no_ya'], [46, 'mikiri_step'], [54, 'uraomote_giri']],
  raishin: [[28, 'niwa_kuzushi']],
  raichie: [[28, 'niwa_kuzushi'], [38, 'hoshi_no_kakera'], [46, 'raika_no_tsuchi']],
  // 既存種族の新進化 10 種
  mayudokoro: [[28, 'mikiri_step'], [38, 'chikara_kurabe']],
  kagegatana: [[28, 'tetsudaku_yari'], [38, 'uraomote_giri']],
  yukimogura: [[28, 'koori_tsubute'], [38, 'nukarumi_maki']],
  hiitomaki: [[28, 'hinoko_bashiri'], [38, 'nukegara_gaeri']],
  iouseki: [[28, 'suigin_shower'], [38, 'ishibotoke_noroi']],
  kuchihate: [[32, 'kagenui_no_ya'], [42, 'uraomote_giri']],
  kohakuou: [[32, 'kamikuiba'], [42, 'ishibotoke_noroi']],
  oofuku: [[30, 'hoshi_no_kakera'], [40, 'kazamuki_gaeshi']],
  oobora: [[32, 'okure_uchi'], [42, 'ishibotoke_noroi']],
  yadotsukasa: [[30, 'shizuku_uchi'], [40, 'amagomori']],
  // 単発種族 21 種
  utsusemi: [[24, 'nukegara_gaeri'], [34, 'kagenui_no_ya'], [42, 'kamikuiba']],
  shibireku: [[28, 'niwa_kuzushi'], [38, 'raika_no_tsuchi']],
  yomikage: [[28, 'kagenui_no_ya'], [38, 'hoshi_no_kakera']],
  hoshiryu: [[32, 'hoshi_no_kakera'], [42, 'niwa_kuzushi']],
  yamiryu: [[32, 'uraomote_giri'], [42, 'okure_uchi']],
  kanamori: [[28, 'tetsudaku_yari'], [38, 'ishibotoke_noroi']],
  yugedori: [[28, 'yuge_bakuhatsu'], [36, 'shizuku_uchi'], [42, 'kazamuki_gaeshi']],
  sabiwaka: [[28, 'tetsudaku_yari'], [36, 'suigin_shower']],
  tsuchikaze: [[28, 'niwa_kuzushi'], [38, 'nukarumi_maki']],
  kazeori: [[28, 'kazamuki_gaeshi'], [38, 'hoshi_no_kakera']],
  mizuhasu: [[28, 'shizuku_uchi'], [38, 'amagomori']],
  dorogamo: [[28, 'nukarumi_maki'], [38, 'shizuku_uchi']],
  kamakaze: [[26, 'kamikuiba'], [34, 'nukegara_gaeri'], [42, 'inochi_kakehiki']],
  hyousui: [[26, 'koori_tsubute'], [36, 'koori_dokubari'], [42, 'yuge_bakuhatsu']],
  nekkogami: [[28, 'nukarumi_maki'], [38, 'niwa_kuzushi']],
  fumibato: [[26, 'kazamuki_gaeshi'], [36, 'hoshi_no_kakera']],
  kurokobu: [[28, 'okure_uchi'], [38, 'chikara_kurabe']],
  kamenko: [[26, 'kagenui_no_ya'], [36, 'hikikomi_wave']],
  akagane: [[28, 'tetsudaku_yari'], [38, 'yuge_bakuhatsu']],
  suiryuu: [[30, 'shizuku_uchi'], [40, 'amagomori'], [48, 'yuge_bakuhatsu']],
  ginhime: [[30, 'tetsudaku_yari'], [40, 'mikiri_step'], [48, 'hoshi_no_kakera']],
  // 準伝説・伝説・幻 10 種
  harukaze: [[30, 'kazamuki_gaeshi'], [45, 'hoshi_no_kakera']],
  natsuboshi: [[30, 'hinoko_bashiri'], [45, 'raika_no_tsuchi'], [55, 'uraomote_giri']],
  akitsuyu: [[30, 'shizuku_uchi'], [45, 'suigin_shower'], [55, 'yuge_bakuhatsu']],
  fuyugane: [[30, 'koori_tsubute'], [45, 'tetsudaku_yari'], [55, 'okure_uchi']],
  tokoharuo: [[35, 'niwa_kuzushi'], [50, 'nitou_no_mai'], [60, 'uraomote_giri']],
  meguriboshi: [[35, 'hoshi_no_kakera'], [50, 'tetsudaku_yari'], [60, 'kazamuki_gaeshi']],
  utsurigi: [[35, 'kagenui_no_ya'], [50, 'kazamuki_gaeshi'], [60, 'hikikomi_wave']],
  kageroi: [[35, 'hinoko_bashiri'], [45, 'koori_tsubute'], [55, 'yuge_bakuhatsu']],
  suigetsu: [[35, 'shizuku_uchi'], [50, 'kagenui_no_ya'], [60, 'amagomori']],
  kotowari: [[35, 'shinkuu_no_ya'], [45, 'niwa_kuzushi'], [55, 'nitou_no_mai']],
};
