/**
 * 6→3 見せ合いランク対戦（「ランクマッチ」）用の本気 6 体構築データ（全 16 アーキタイプ）。
 * - すべての構築は標準シングルルール準拠（禁止伝説・幻なし、種族重複なし、もちもの重複なし、Lv50 フル育成）。
 * - すべての技・特性・もちものは既存検証済みセット（FACILITY_SETS 等）に基づき、種族の習得可能技のみを使用。
 * - CPU はプレイヤーの 6 体を見せ合いで見たうえで、この 6 体から相性補完・シナジー・先発適性を評価して最適な 3 体を選出する。
 */
import type { EvSpread, FacilitySet } from './facility';
import type { Stats } from './schema';
import { RANKED_EXTRA_TEAMS } from './rankedTeamsExtra';
import { buildRankedLadderPool } from './rankedLadderGen';
import { buildRankedExpansionTeams } from './rankedExpansion';
import { RANKED_EMPIRICAL_RATINGS } from './rankedRatings';
import { RANKED_DISCOVERED_RAW } from './rankedDiscovered';

export type RankedRole = 'lead' | 'sweeper' | 'wall' | 'pivot' | 'weather' | 'breaker';

export interface RankedMember extends FacilitySet {
  role: RankedRole;
}

export interface RankedOpponentTeam {
  id: string;
  /** トレーナー肩書 */
  cls: string;
  /** トレーナー名 */
  name: string;
  /** 構築アーキタイプ名（試合後やデバッグで表示） */
  archetype: string;
  /** 構築コンセプトの短い説明（サンプル構築選択・デバッグ用） */
  concept?: string;
  /** 見た目スプライト */
  sprite: string;
  bgm: string;
  /** 想定レート（マッチング帯の目安） */
  rating: number;
  intro: string;
  lose: string;
  team: readonly [RankedMember, RankedMember, RankedMember, RankedMember, RankedMember, RankedMember];
}

const M = (
  role: RankedRole,
  species: string,
  ability: string,
  item: string,
  nature: string,
  ev: EvSpread,
  moves: string[],
  customEvs?: Partial<Stats>,
): RankedMember => (customEvs
  ? { tier: 5, role, species, ability, item, nature, ev, moves, customEvs }
  : { tier: 5, role, species, ability, item, nature, ev, moves });

export const RANKED_CORE_TEAMS: readonly RankedOpponentTeam[] = [
  // 1. 王道対面スタン（マスター帯）
  {
    id: 'stan_royal',
    cls: 'マスターランカー',
    name: 'カズハ',
    archetype: '王道対面スタン',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1880,
    intro: '6ひきの みせあい から しょうぶは はじまっている。\nさいぜんの 3ひきで こたえて みせろ！',
    lose: 'よみあい でも たいめん でも まけたか…… みごとだ！',
    team: [
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('wall', 'nagiuta', 'sumikae', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'tsukiakari_hou', 'reiki_beam', 'shizuku_uchi']),
      M('pivot', 'hibasami', 'flash_fire', 'moss', 'いじっぱり', 'HA', ['hane_tatamu', 'ookabuto_zuki', 'kanazuchi_uchi', 'chikara_kagiri']),
      M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'homura_ibuki']),
      M('sweeper', 'tsuchihime', 'tough_claws', 'one_scarf', 'ようき', 'AS', ['ooyure', 'otenba_rush', 'kaen_kobushi', 'togari_iwa']),
      M('breaker', 'arashiwashi', 'lightning_rod', 'clear_amulet', 'ようき', 'AS', ['ten_ni_noboru_mai', 'sakamaku_taki', 'hayabusa_otoshi', 'ooyure']),
    ],
  },

  // 2. 高速サイクル・つわもの軸（マスター帯）
  {
    id: 'stan_tsuwamono',
    cls: 'マスターランカー',
    name: 'レンゲ',
    archetype: '高速サイクル・つわもの軸',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1850,
    intro: 'こうたい と せんしゅつ で てんかいを にぎるわ。\nあなたの 3ひき、 みぬいて あげる！',
    lose: 'わたしの サイクルを うちやぶる なんて…… すごい！',
    team: [
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
      M('lead', 'minasoko', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['ooyure', 'mizukiri_yaiba', 'kururin_turn', 'ukiishi_wana']),
      M('wall', 'mochihime', 'own_tempo', 'moss', 'ずぶとい', 'HB', ['hitoyasumi', 'moudoku_shizuku', 'yoru_maboroshi', 'yurameku_hidama']),
      M('pivot', 'shiroganezuru', 'iron_barbs', 'heavy_boots', 'わんぱく', 'HB', ['hayabusa_otoshi', 'kanazuchi_uchi', 'hane_tatamu', 'ukiishi_wana']),
      M('pivot', 'mizutomoshi', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['ikazuchi_ya', 'oonami_zabun', 'inazuma_gaeri', 'reiki_beam']),
      M('breaker', 'ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tsumeato', 'mikiri_step', 'shinkuu_no_ya']),
    ],
  },

  // 3. 雨展開・すいすい制圧（プラチナ帯）
  {
    id: 'rain_tempest',
    cls: 'てんこう せんじゅつか',
    name: 'アマギ',
    archetype: '雨展開・すいすい制圧',
    sprite: 'ace_m',
    bgm: 'leader_battle',
    rating: 1780,
    intro: 'あめ の ちから で いっきに おしきって みせる！\nうけきれる かな？',
    lose: 'あらし を しのぎきったか…… おみごとだ！',
    team: [
      M('weather', 'raiun', 'drizzle', 'amaoto_rock', 'おくびょう', 'CS', ['inazuma_gaeri', 'ookaze_uzu', 'ooikazuchi', 'hane_tatamu']),
      M('sweeper', 'narukamo', 'swift_swim', 'one_glasses', 'おくびょう', 'CS', ['uminari_ikari', 'ikazuchi_ya', 'shimikomu_reiki', 'inazuma_gaeri']),
      M('sweeper', 'shiokaze', 'swift_swim', 'power_orb', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'uminari_ikari', 'shimikomu_reiki', 'reiki_beam']),
      M('pivot', 'hibasami', 'flash_fire', 'one_band', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'chikara_kagiri']),
      M('lead', 'minasoko', 'regenerator', 'moss', 'わんぱく', 'HB', ['ooyure', 'mizukiri_yaiba', 'kururin_turn', 'ukiishi_wana']),
      M('sweeper', 'kagurabi', 'competitive', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
    ],
  },

  // 4. 晴れ展開・超高火力突破（プラチナ帯）
  {
    id: 'sun_blaze',
    cls: 'てんこう せんじゅつか',
    name: 'ヒナタ',
    archetype: '晴れ展開・超高火力突破',
    sprite: 'ace_f',
    bgm: 'leader_battle',
    rating: 1760,
    intro: 'まぶしい ひざし の もとで ほのお と くさ が かがやくわ！',
    lose: 'ひざし が せいあつ された…… つよいのね！',
    team: [
      M('weather', 'enzan', 'drought', 'kagerou_rock', 'いじっぱり', 'HA', ['hidaruma_tackle', 'ooyure', 'togari_iwa', 'isami_mai']),
      M('sweeper', 'watahime', 'chlorophyll', 'power_orb', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'suitori_tane', 'tsukiyo_iyashi']),
      M('sweeper', 'kagariga', 'star_charge', 'heavy_boots', 'おくびょう', 'CS', ['hinoko_bashiri', 'shakunetsu_hou', 'bunbun_chorus', 'habataki_mai']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('wall', 'nagiuta', 'regenerator', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'tsukiakari_hou', 'tsukiyo_iyashi', 'kururin_turn']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
    ],
  },

  // 5. 砂展開・鋼地サイクル（プラチナ帯）
  {
    id: 'sand_fortress',
    cls: 'さばく の きし',
    name: 'サジン',
    archetype: '砂展開・鋼地サイクル',
    sprite: 'ace_m',
    bgm: 'leader_battle',
    rating: 1740,
    intro: 'すなあらし の なか では われら の ペース だ！',
    lose: 'すな の じょうさい を うちくだく とは……！',
    team: [
      M('weather', 'sunagumo', 'sand_stream', 'sunadokei_rock', 'ひかえめ', 'HC', ['daichi_unari', 'inazuma_gaeri', 'ukiishi_wana', 'hitoyasumi']),
      M('sweeper', 'kuwamogu', 'sand_rush', 'power_orb', 'ようき', 'AS', ['tetsukabuto_zutsuki', 'ooyure', 'gake_kuzushi', 'isami_mai']),
      M('sweeper', 'hanasakainu', 'sand_rush', 'clear_amulet', 'ようき', 'AS', ['ooyure', 'otenba_rush', 'donguri_hou', 'isami_mai']),
      M('wall', 'shiroganezuru', 'iron_barbs', 'spike_helmet', 'わんぱく', 'HB', ['hayabusa_otoshi', 'kanazuchi_uchi', 'hane_tatamu', 'ukiishi_wana']),
      M('wall', 'nagiuta', 'sumikae', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'tsukiakari_hou', 'reiki_beam', 'shizuku_uchi']),
      M('breaker', 'oboromusha', 'mold_breaker', 'endure_sash', 'ようき', 'AS', ['zenryoku_randa', 'shinobiyori', 'mochimono_otoshi', 'isami_mai']),
    ],
  },

  // 6. 雪展開・ゆきかき重火力（プラチナ帯）
  {
    id: 'snow_avalanche',
    cls: 'ひょうせつ の つかい',
    name: 'ユキネ',
    archetype: '雪展開・ゆきかき重火力',
    sprite: 'ace_f',
    bgm: 'leader_battle',
    rating: 1750,
    intro: 'ふぶき と ゆきかき の れんけい、 こおる まえに とめられる？',
    lose: 'ゆき が とけて しまったわ…… あっぱれね！',
    team: [
      M('weather', 'ginsetsu', 'snow_warning', 'yukimuro_rock', 'おくびょう', 'CS', ['kokoro_oonami', 'shimikomu_reiki', 'tsukiakari_hou', 'fukai_kokyuu']),
      M('sweeper', 'kitaboshi', 'slush_rush', 'covert_cloak', 'ひかえめ', 'HC', ['uminari_ikari', 'shimikomu_reiki', 'yuki_ooarashi', 'fukai_kokyuu']),
      M('sweeper', 'matsuryu_mihate', 'slush_rush', 'weakness_policy', 'いじっぱり', 'HA', ['subayai_tsurara', 'yuki_oroshi', 'ooyure', 'ten_ni_noboru_mai']),
      M('sweeper', 'yukiwatari', 'slush_rush', 'clear_amulet', 'ようき', 'AS', ['subayai_tsurara', 'shunkan_jab', 'zenryoku_randa', 'isami_mai']),
      M('pivot', 'hibasami', 'flash_fire', 'one_band', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'chikara_kagiri']),
      M('wall', 'mizutomoshi', 'levitate', 'moss', 'ひかえめ', 'HC', ['ikazuchi_ya', 'oonami_zabun', 'inazuma_gaeri', 'reiki_beam']),
    ],
  },

  // 7. ステロ展開・積みリレー（マスター帯）
  {
    id: 'hazard_stack',
    cls: 'マスターランカー',
    name: 'ゴウキ',
    archetype: 'ステロ展開・積みリレー',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1820,
    intro: 'ば を ととのえ、 1かい つめば 3たて だ。\nとめる しゅだん は ようい してきたか？',
    lose: 'つみ の きかい を ゆるして もらえなかったか……！',
    team: [
      M('lead', 'kodairyu', 'sturdy', 'spike_helmet', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'ryuu_tsumeato', 'dosshiri_press', 'ukiishi_wana']),
      M('sweeper', 'unryu', 'pixilate', 'power_orb', 'ようき', 'AS', ['masshigura', 'ryuu_tsumeato', 'hane_tatamu', 'ten_ni_noboru_mai']),
      M('sweeper', 'chisouryuu', 'chisou_no_yoroi', 'weakness_policy', 'いじっぱり', 'HA', ['dansou_zure', 'ooyure', 'ten_ni_noboru_mai', 'dosshiri_press']),
      M('sweeper', 'kagariga', 'star_charge', 'heavy_boots', 'おくびょう', 'CS', ['hinoko_bashiri', 'shakunetsu_hou', 'bunbun_chorus', 'habataki_mai']),
      M('sweeper', 'kagurabi', 'competitive', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
      M('breaker', 'tsuchihime', 'tough_claws', 'clear_amulet', 'ようき', 'AS', ['isami_mai', 'ooyure', 'otenba_rush', 'togari_iwa']),
    ],
  },

  // 8. ねばねばネット高速制圧（プラチナ帯）
  {
    id: 'sticky_web_offense',
    cls: 'トラップ せんじゅつか',
    name: 'クモハ',
    archetype: 'ねばねばネット高速制圧',
    sprite: 'ace_f',
    bgm: 'leader_battle',
    rating: 1720,
    intro: 'あしもと に ネット を はれば、 おそい じゅうかりょく が ぜんぶ せんせい するのよ！',
    lose: 'ネット の うえ から せめきられる なんて……！',
    team: [
      M('lead', 'sakigake', 'tough_claws', 'endure_sash', 'ようき', 'AS', ['ookabuto_zuki', 'hagane_dekopin', 'hirahira_gaeri', 'nebaneba_ami']),
      M('breaker', 'oobake', 'prankster', 'power_orb', 'いじっぱり', 'AS', ['taiboku_otoshi', 'mochimono_otoshi', 'dashinuki_attack', 'suitori_tane']),
      M('sweeper', 'kagegatana', 'technician', 'clear_amulet', 'ようき', 'AS', ['gabutto_hitokami', 'hagane_dekopin', 'tetsudaku_yari', 'mochimono_otoshi']),
      M('breaker', 'hoshibito', 'star_charge', 'one_glasses', 'おくびょう', 'CS', ['hoshi_no_kakera', 'tsukiakari_hou', 'shakunetsu_hou', 'kazamuki_gaeshi']),
      M('sweeper', 'takiwatari', 'dual_craft', 'heavy_boots', 'むじゃき', 'AS', ['shizuku_uchi', 'mizukiri_yaiba', 'reiki_beam', 'nitou_no_mai']),
      M('breaker', 'arashiwashi', 'lightning_rod', 'one_band', 'ようき', 'AS', ['sakamaku_taki', 'hayabusa_otoshi', 'ooyure', 'togari_iwa']),
    ],
  },

  // 9. とんボルチェン高速サイクル（マスター帯）
  {
    id: 'pivot_voltturn',
    cls: 'マスターランカー',
    name: 'ハヤセ',
    archetype: 'とんボルチェン高速サイクル',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1800,
    intro: 'ゆうり たいめん だけ を つくりつづける。\nそれが サイクルせん の しんずい だ！',
    lose: 'こうたい さき を ぴたり と よまれたか……！',
    team: [
      M('pivot', 'kazamidori', 'gale_wings', 'heavy_boots', 'ようき', 'AS', ['hayabusa_otoshi', 'hirahira_gaeri', 'hane_tatamu', 'isami_mai']),
      M('pivot', 'mizutomoshi', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['ikazuchi_ya', 'oonami_zabun', 'inazuma_gaeri', 'reiki_beam']),
      M('pivot', 'hibasami', 'flash_fire', 'one_band', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'chikara_kagiri']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('sweeper', 'tsurugiuo', 'inner_focus', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'mizukiri_yaiba', 'kururin_turn', 'hyouga_otoshi']),
      M('breaker', 'sunahayate', 'multiscale', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'hayate_gotoku']),
    ],
  },

  // 10. 受け攻め両立・高耐久バランス（マスター帯）
  {
    id: 'bulky_balance',
    cls: 'マスターランカー',
    name: 'シズク',
    archetype: '受け攻め両立・高耐久バランス',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1860,
    intro: 'かたい まもり で せめ を 受けきり、 しずかに つみあげて みせるわ。',
    lose: 'まもり の かなめ を きれいに くずされたわね…… おみごと！',
    team: [
      M('wall', 'mochihime', 'natural_cure', 'moss', 'ずぶとい', 'HB', ['hitoyasumi', 'moudoku_shizuku', 'oozora_nage', 'anshin_kane']),
      M('wall', 'ibaragane', 'deep_root', 'spike_helmet', 'わんぱく', 'HB', ['tetsudaku_yari', 'taiboku_otoshi', 'suitori_tane', 'hinata_gochisou']),
      M('wall', 'magatetsu', 'iron_core', 'covert_cloak', 'ずぶとい', 'HB', ['tetsudaku_yari', 'dosshiri_press', 'suigin_shower', 'satetsu_no_yoroi']),
      M('wall', 'nagiuta', 'sumikae', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'tsukiakari_hou', 'reiki_beam', 'shizuku_uchi']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'homura_ibuki']),
    ],
  },

  // 11. トリックルーム重火力（プラチナ帯）
  {
    id: 'trick_room_power',
    cls: 'くうかん けんきゅうか',
    name: 'サカサ',
    archetype: 'トリックルーム重火力',
    sprite: 'scientist',
    bgm: 'leader_battle',
    rating: 1680,
    intro: 'はやさ だけが すべて ではない！\nさかさま の せかい で じゅうかりょく を あじわえ！',
    lose: 'ターン を しっかり かんり されたか…… くやしい！',
    team: [
      M('lead', 'kintsugi', 'regenerator', 'clear_berry', 'れいせい', 'HC', ['sakasama_heya', 'daichi_unari', 'tsukiakari_hou', 'hitoyasumi']),
      M('lead', 'utsushimi', 'unaware', 'moss', 'ずぶとい', 'HB', ['sakasama_heya', 'yurameku_hidama', 'yoru_maboroshi', 'hitoyasumi']),
      M('breaker', 'raiseki', 'rock_head', 'spike_helmet', 'ゆうかん', 'HA', ['inochigake_zutsuki', 'raikou_tosshin', 'ooyure', 'shibire_nami']),
      M('breaker', 'oobora', 'mega_launcher', 'wise_glasses', 'ひかえめ', 'HC', ['touki_hadou', 'yamiiro_wave', 'houseki_beam', 'okure_uchi']),
      M('breaker', 'jaodori', 'technician', 'one_band', 'いじっぱり', 'HA', ['bikkuri_pachin', 'hayate_gotoku', 'futamata_shippo', 'dosshiri_press']),
      M('breaker', 'kokeyama', 'thick_fat', 'weakness_policy', 'いじっぱり', 'HA', ['taiboku_otoshi', 'ooyure', 'dosshiri_press', 'koke_no_futon']),
    ],
  },

  // 12. サイコ・ミストフィールド軸（プラチナ帯）
  {
    id: 'terrain_psychic',
    cls: 'にわ の けんじゃ',
    name: 'コトハ',
    archetype: 'サイコ・ミストフィールド軸',
    sprite: 'ace_f',
    bgm: 'leader_battle',
    rating: 1700,
    intro: 'せんせい わざ も じょうたい いじょう も、 にわ の ちから で ふうじて みせるわ。',
    lose: 'にわ を こえて せめきられる とは…… たいしたものね！',
    team: [
      M('lead', 'daikichi', 'psychic_surge', 'endure_sash', 'おくびょう', 'CS', ['tsukiakari_hou', 'fushigina_katamari', 'kokoro_oonami', 'hisohiso_sakusen']),
      M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['kokoro_oonami', 'ookaze_uzu', 'hane_tatamu', 'fukai_kokyuu']),
      M('wall', 'watahime', 'misty_surge', 'moss', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'kokoro_oonami', 'fukai_kokyuu']),
      M('breaker', 'kagamimori', 'clear_body', 'wide_lens', 'いじっぱり', 'HA', ['nagareboshi_punch', 'otenba_rush', 'togari_iwa', 'hirameki_zutsuki']),
      M('sweeper', 'shinkaiou', 'intimidate', 'full_berry', 'ようき', 'AS', ['mizukiri_yaiba', 'mochimono_otoshi', 'shibuki_dash', 'ten_ni_noboru_mai']),
      M('breaker', 'hibanagiri', 'flash_fire', 'one_band', 'ようき', 'AS', ['hidaruma_tackle', 'hagane_dekopin', 'mochimono_otoshi', 'dosshiri_press']),
    ],
  },

  // 13. エレキ・グラスフィールド展開（マツリュウ×トウダイモリ×シマクジラ補強版）
  {
    id: 'terrain_elec_grass',
    cls: 'にわ の まもりて',
    name: 'タイチ',
    archetype: 'エレキ・グラスフィールド展開',
    sprite: 'ace_m',
    bgm: 'leader_battle',
    rating: 1740,
    intro: 'いなずま と わかば の にわ、 ふたつ の ちから で おしきるぜ！',
    lose: 'にわ の けんか に まける なんて…… くそっ！',
    team: [
      M('lead', 'naridaiko', 'electric_surge', 'endure_sash', 'ようき', 'AS', ['shunkan_jab', 'raikou_tosshin', 'ooyure', 'inazuma_gaeri']),
      M('wall', 'matsuryu', 'regenerator', 'moss', 'わんぱく', 'HB', ['taiboku_otoshi', 'ooyure', 'ryuu_nirami', 'ukiishi_wana']),
      M('wall', 'toudaimori', 'lightning_rod', 'battle_vest', 'ひかえめ', 'HC', ['inazuma_gaeri', 'giniro_beam', 'oonami_zabun', 'ikazuchi_ya']),
      M('sweeper', 'tatarabi', 'dual_craft', 'heavy_boots', 'せっかち', 'CS', ['raika_no_tsuchi', 'shakunetsu_hou', 'inazuma_gaeri', 'ooyure']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
      M('wall', 'shimakujira', 'regenerator', 'spike_helmet', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
    ],
  },

  // 14. 状態異常・鬼火コントロール（見果てカマクラン×デンガサ×タマテガメ補強版）
  {
    id: 'status_control',
    cls: 'かげ の さくし',
    name: 'ヨミ',
    archetype: '状態異常・鬼火コントロール',
    sprite: 'scientist',
    bgm: 'leader_battle',
    rating: 1700,
    intro: 'やけど と どく で じわじわ と けずりきる…… それが わたしの やりかた だ。',
    lose: 'じょうたい いじょう を ものとも しない とは……！',
    team: [
      M('lead', 'kamakuran_mihate', 'thick_fat', 'spike_helmet', 'わんぱく', 'HB', ['ooyure', 'hidaruma_tackle', 'yurameku_hidama', 'hitoyasumi']),
      M('pivot', 'dengasa', 'volt_absorb', 'moss', 'おだやか', 'HD', ['inazuma_gaeri', 'doku_dango', 'doku_togemaki', 'hitoyasumi']),
      M('wall', 'tamategame', 'magic_guard', 'heavy_boots', 'ずぶとい', 'HB', ['oonami_zabun', 'yurameku_hidama', 'fukai_kokyuu', 'hitoyasumi']),
      M('wall', 'ryuugane', 'iron_core', 'battle_vest', 'ひかえめ', 'HC', ['suigin_shower', 'ryuu_todoroki', 'giniro_beam', 'dosshiri_press']),
      M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'homura_ibuki']),
      M('sweeper', 'tsuchihime', 'tough_claws', 'one_scarf', 'ようき', 'AS', ['ooyure', 'otenba_rush', 'kaen_kobushi', 'togari_iwa']),
    ],
  },

  // 15. トコハル新鋭スタンダード（プラチナ〜マスター帯）
  {
    id: 'tokoharu_vanguard',
    cls: 'トコハル せんじゅつか',
    name: 'アキト',
    archetype: 'トコハル新鋭スタンダード',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1790,
    intro: 'トコハル の しんせだい こうちく、 その しんか を みせて やる！',
    lose: 'しんせだい の ちから を うわまわる とは…… いい しょうぶ だった！',
    team: [
      M('wall', 'ryuugane', 'iron_core', 'moss', 'ひかえめ', 'HC', ['suigin_shower', 'ryuu_todoroki', 'giniro_beam', 'dosshiri_press']),
      M('sweeper', 'ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tsumeato', 'mikiri_step', 'shinkuu_no_ya']),
      M('pivot', 'harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['hoshi_no_kakera', 'tsukiakari_hou', 'ookaze_uzu', 'kazamuki_gaeshi']),
      M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'ooyure', 'okure_uchi']),
      M('sweeper', 'kagegatana', 'technician', 'power_orb', 'ようき', 'AS', ['gabutto_hitokami', 'hagane_dekopin', 'tetsudaku_yari', 'mochimono_otoshi']),
      M('sweeper', 'takiwatari', 'dual_craft', 'endure_sash', 'むじゃき', 'AS', ['shizuku_uchi', 'mizukiri_yaiba', 'reiki_beam', 'nitou_no_mai']),
    ],
  },

  // 16. 対面破壊・ハイパーオフェンス（最高峰マスター帯）
  {
    id: 'hyper_offense',
    cls: 'グランドマスター',
    name: 'クロガネ',
    archetype: '対面破壊・ハイパーオフェンス',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1920,
    intro: 'うけ など ふよう。 1ターンめ から ぜんりょく の うちあい だ！',
    lose: 'ぜんりょく の ぶつかりあい で おれ を こえたか…… さいこう だぜ！',
    team: [
      M('lead', 'hoshiyomi', 'tensoku', 'endure_sash', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'hisohiso_sakusen']),
      M('sweeper', 'oboromusha', 'justified', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'tetsukabuto_zutsuki']),
      M('sweeper', 'kenkadako', 'aerilate', 'clear_amulet', 'ようき', 'AS', ['masshigura', 'subashiko_attack', 'iwahada_keri', 'isami_mai']),
      M('sweeper', 'unryu', 'pixilate', 'power_orb', 'ようき', 'AS', ['masshigura', 'ryuu_tsumeato', 'hane_tatamu', 'ten_ni_noboru_mai']),
      M('breaker', 'chisouryuu', 'chisou_no_yoroi', 'weakness_policy', 'いじっぱり', 'HA', ['dansou_zure', 'ooyure', 'ten_ni_noboru_mai', 'dosshiri_press']),
      M('breaker', 'arashiwashi', 'lightning_rod', 'one_band', 'ようき', 'AS', ['sakamaku_taki', 'hayabusa_otoshi', 'ooyure', 'togari_iwa']),
    ],
  },
];

/**
 * プレイヤーがレンタル／コピー＆改変／デバッグ検証で即試せる公式レンタル 6 体構築セット（全 20 構築）。
 * 真・最終環境（新 BIG 5・AI 発掘スター・新環境 30 傑ギミック・カスタム EV）を網羅しつつ、
 * そのまま 6→3 ランクバトルの対戦相手プール（ALL_RANKED_TEAMS）にも合流する。
 */
const RANKED_SAMPLE_PARTIES_RAW: readonly RankedOpponentTeam[] = [
  // サンプル 1: 新 BIG 5 最終環境ハイブリッド
  {
    id: 'sample_big5_hybrid',
    cls: 'サンプル構築 1',
    name: 'ソウタ',
    archetype: '新BIG5 最終環境ハイブリッド',
    concept: '真・最終環境を制した新BIG5（ヤブサメ・アオガネ・バクガン・クラゲノ・エンザン）にアケミコを添えた最先端ハイブリッド構築。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1960,
    intro: 'オープンリーグ さいしゅう かんきょう の てっぺん……\nしん BIG5 の そこぢから を みてくれ！',
    lose: 'さいせんたん の こうちく を しょうめん から うわまわられたか…… みごとだ！',
    team: [
      M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
      M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
      M('breaker', 'akemiko', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['homura_odori', 'tsukiakari_hou', 'komorebi_dama', 'kokoro_oonami'], { hp: 28, def: 4, spa: 244, spd: 4, spe: 228 }),
    ],
  },

  // サンプル 2: M* 収束王者・型破りオボロ×鉄芯フユガネ×シマクジラ（W4-E5）
  {
    id: 'sample_mstar_oboro_fuyugane',
    cls: 'サンプル構築 2',
    name: 'ホムラ',
    archetype: 'M* 収束王者・型破りオボロ×鉄芯フユガネ',
    concept: '全世代 PSRO 統合研究（28,708 戦）で首位に立った脱クモエイ・脱アオガネ新世代構築。HB 瞑想月光アケミコ・再生力チョッキシマクジラ・鉄芯フユガネ・かたやぶり珠オボロムシャ・弱保バクガン・スカーフヤブサメが完璧に噛み合う。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1990,
    intro: 'くろがね の しん と かたやぶり、 さいせいりょく と めいそう……\nけんきゅう しつくされた しんおうじゃ の ちから を みせるわ！',
    lose: 'しんおうじゃ の こうちく まで うわまわる なんて…… あっぱれね！',
    team: [
      M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
      M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari'], { hp: 228, def: 60, spa: 188, spd: 28, spe: 4 }),
      M('breaker', 'fuyugane', 'iron_core', 'heavy_boots', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
      M('sweeper', 'oboromusha', 'mold_breaker', 'power_orb', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'isami_mai']),
      M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
    ],
  },

  // サンプル 3: 新・雪＆毒氷『しもやけ』ルリバナ軸（先頭 akitsuyu 保持）
  {
    id: 'sample_frost_venom',
    cls: 'サンプル構築 3',
    name: 'ツララ',
    archetype: '新・雪＆毒氷『しもやけ』ルリバナ軸',
    concept: '鋼貫通のしもやけアキツユ＆ゆきふらし壁ルリバナを、くろがねのしんフユガネ・うかぶからだクラゲノ・スカーフツンドラ・アオガネで固めた現代雪毒サイクル。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1860,
    intro: 'はがね さえ つらぬく どく と こおり の れんけい、\nこごえて もらうわ！',
    lose: 'しもやけ の てんかい を たちきる なんて…… すごいわね！',
    team: [
      M('lead', 'akitsuyu', 'frost_venom', 'heavy_boots', 'おくびょう', 'CS', ['suigin_shower', 'oonami_zabun', 'reiki_beam', 'moudoku_shizuku']),
      M('lead', 'ruribana', 'snow_warning', 'long_clay', 'おくびょう', 'CS', ['nijiiro_tobari', 'shimikomu_reiki', 'tsukiakari_hou', 'mouichido']),
      M('wall', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'ooyure', 'okure_uchi'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
      M('wall', 'kurageno', 'levitate', 'spike_helmet', 'おだやか', 'HD', ['moudoku_shio', 'doku_dango', 'hitoyasumi', 'shizuku_uchi']),
      M('sweeper', 'tsundora', 'sheer_force', 'one_scarf', 'ようき', 'AS', ['daijishin_crash', 'hyouga_otoshi', 'togari_iwa', 'ryuu_tosshin']),
      M('wall', 'aogane', 'grassy_surge', 'moss', 'わんぱく', 'HB', ['wakaba_slash', 'kanazuchi_uchi', 'suitori_tane', 'mochimono_otoshi'], { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 }),
    ],
  },

  // サンプル 4: あまのじゃく二枚看板×急所スナイパー
  {
    id: 'sample_contrary_sniper',
    cls: 'サンプル構築 4',
    name: 'サカキ',
    archetype: 'あまのじゃく二枚看板×急所スナイパー',
    concept: 'オープンリーグ首位級の実績を誇るあまのじゃくサカマキ＆ゴウリキに、スカーフヤブサメ・テクニシャンカゲガタナ・クラゲノ・アオガネを合わせた超火力対面。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1950,
    intro: 'さかさま の きょうか に きゅうしょ の や……\nうけきれる もの なら うけて みろ！',
    lose: 'あまのじゃく の もうこう を いなされる とは…… まいった！',
    team: [
      M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
      M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
      M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      M('breaker', 'kagegatana', 'technician', 'charm_dark', 'いじっぱり', 'HA', ['garigari_kajiri', 'kanazuchi_uchi', 'yumeiro_hikari', 'uraomote_giri'], { hp: 236, atk: 252, spd: 20 }),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
      M('breaker', 'aogane', 'grassy_surge', 'super_belt', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
    ],
  },

  // サンプル 5: サイコフィールドマホロバ×天測ホシヨミ×型破りオボロ（W4-A3）
  {
    id: 'sample_psychic_mahoroba',
    cls: 'サンプル構築 5',
    name: 'マホロ',
    archetype: 'サイコフィールドマホロバ×先制封じ攻め',
    concept: 'チョッキサイコメイカーマホロバで悪戯心・グラスラ・不意打ち・先制技を全封鎖し、スカーフ天測ホシヨミ・鉢巻型破りオボロムシャ・マルスケ龍舞グレンオウ・HB瞑想アケミコ・バクガンで制圧。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1940,
    intro: 'ゆめうつつ の にわ で せんせい わざ は すべて ふうじたわ。\nじゅんすい な ちから くらべ を たのしみましょ！',
    lose: 'フィールド の しはい を くずされる なんて…… おみごとね！',
    team: [
      M('breaker', 'mahoroba', 'psychic_surge', 'battle_vest', 'ひかえめ', 'HC', ['yume_hadou', 'kogane_ame', 'tsukiakari_hou', 'giniro_beam'], { hp: 228, def: 44, spa: 212, spd: 20, spe: 4 }),
      M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
      M('sweeper', 'oboromusha', 'mold_breaker', 'one_band', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'uraomote_giri', 'shinobiyori']),
      M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
      M('sweeper', 'gurenou', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ryuu_tsumeato', 'hane_tatamu'], { hp: 116, atk: 252, def: 4, spd: 4, spe: 132 }),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
    ],
  },

  // サンプル 6: M* 悪戯心ヌエガミ×剣舞ポイヒサソリオン（W1 H3-5）
  {
    id: 'sample_prankster_sasorion',
    cls: 'サンプル構築 6',
    name: 'ホクト',
    archetype: 'M* 悪戯心ヌエガミ×剣舞サソリオン',
    concept: 'いたずらごころ捨て台詞・もういちど・しびれなみのヌエガミで起点を作り、ポイズンヒール剣舞みがわりサソリオンと新 BIG5 主力で制圧。M* 全世代リーグ上位常連の実証済み新型軸。',
    sprite: 'scientist',
    bgm: 'champion_battle',
    rating: 1960,
    intro: 'いたずらごころ の きてん から、 けんぶ サソリオン が ぜんぬき する！\nよみあい に ついて これる か！',
    lose: 'きてん づくり を たちきられた か…… たいした うでまえ だ！',
    team: [
      M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai'], { hp: 20, def: 4, spa: 236, spd: 4, spe: 244 }),
      M('sweeper', 'sasorion', 'poison_heal', 'poison_orb', 'ようき', 'AS', ['isami_mai', 'ooyure', 'mochimono_otoshi', 'migawari_ningyou']),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
      M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
    ],
  },

  // サンプル 7: M* あまのじゃく二枚×マジガクモエイ×バクガン融合（W2-6）
  {
    id: 'sample_contrary_kumoei',
    cls: 'サンプル構築 7',
    name: 'リュウセイ',
    archetype: 'M* あまのじゃく×マジガクモエイ融合',
    concept: 'あまのじゃくサカマキ＆ゴウリキに、チャレンジャー研究で覚醒したマジックガード珠クモエイと弱保バクガン・チョッキクラゲノ・鉢巻アオガネを融合した M* 屈指の総当たり勝率構築。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1970,
    intro: 'あまのじゃく と マジックガード クモエイ……\nさいきょう の ゆうごう こうちく を うけて みろ！',
    lose: 'ゆうごう こうちく の かりょく を しのぎきる とは…… あっぱれだ！',
    team: [
      M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
      M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
      M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
    ],
  },

  // サンプル 8: 旧 BIG6 リバイバル・王道スタン（ai_tactical.test.ts 基準構築）
  {
    id: 'sample_big6',
    cls: 'サンプル構築 8',
    name: 'カズト',
    archetype: '旧BIG6 リバイバル・王道スタン',
    concept: '前環境の王者 BIG6（スナハヤテ・カグラビ・ナギウタ・ヒバサミ・オボロムシャ・ツチヒメ）をそのまま体験・検証できる伝統の王道グッドスタッフ。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1840,
    intro: '6ひき すべてが エースきゅう！\nでんとう の おうどう BIG6 を みてくれ！',
    lose: 'おうどう を しょうめん から うわまわられたか…… みごとだ！',
    team: [
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'homura_ibuki']),
      M('wall', 'nagiuta', 'sumikae', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'tsukiakari_hou', 'reiki_beam', 'shizuku_uchi']),
      M('pivot', 'hibasami', 'flash_fire', 'spike_helmet', 'いじっぱり', 'HA', ['hane_tatamu', 'ookabuto_zuki', 'hirahira_gaeri', 'mochimono_otoshi']),
      M('lead', 'oboromusha', 'mold_breaker', 'endure_sash', 'ようき', 'AS', ['zenryoku_randa', 'shinobiyori', 'mochimono_otoshi', 'isami_mai']),
      M('sweeper', 'tsuchihime', 'tough_claws', 'one_scarf', 'ようき', 'AS', ['ooyure', 'otenba_rush', 'kaen_kobushi', 'togari_iwa']),
    ],
  },

  // サンプル 9: 重力バンジャク×ツンドラ必中砲台
  {
    id: 'sample_gravity_tundra',
    cls: 'サンプル構築 9',
    name: 'イワオ',
    archetype: '重力バンジャク×ツンドラ必中砲台',
    concept: 'じゅうりょくばバンジャクで飛行・浮遊を地面へ落とし、ちからずくツンドラの大地震＆バクガンの崖崩し・ピントレンズヤブサメで一掃する重力必中軸。',
    sprite: 'oldman',
    bgm: 'champion_battle',
    rating: 1890,
    intro: 'おもい じゅうりょく の した では そら も とべぬ！\nひっちゅう の だいじしん を くらう が よい！',
    lose: 'がっはは！ わし の じゅうりょく を うちやぶる とは あっぱれじゃ！',
    team: [
      M('lead', 'banjaku', 'gravity_field', 'moss', 'ずぶとい', 'HB', ['ukiishi_wana', 'houseki_beam', 'sutezerifu', 'hitoyasumi']),
      M('breaker', 'tsundora', 'sheer_force', 'power_orb', 'いじっぱり', 'HA', ['daijishin_crash', 'hyouga_otoshi', 'togari_iwa', 'subayai_tsurara']),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi']),
      M('sweeper', 'yabusame', 'sniper', 'crit_lens', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'hibikiwataru_koe', 'itten_nerai', 'inazuma_gaeri']),
    ],
  },

  // サンプル 10: エレキ×グラス二重フィールド展開
  {
    id: 'sample_electric_grass_surge',
    cls: 'サンプル構築 10',
    name: 'ライカ',
    archetype: 'エレキ×グラス二重フィールド展開',
    concept: 'エレキメイカーシデンカのらいひょうのやいばとグラスメイカー鉢巻アオガネの二大フィールドを状況に応じて展開し、蓄電ヒメイカヅチ・クラゲノ・エンザンで締める。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'いなずま と わかば、 ふたつ の フィールド で ば を しはい するわ！',
    lose: 'フィールド の きりかえ を よみきられた わね…… すばらしい！',
    team: [
      M('sweeper', 'shidenka', 'electric_surge', 'power_orb', 'おくびょう', 'CS', ['raihyou_yaiba', 'ikazuchi_ya', 'inazuma_gaeri', 'koori_tsubute']),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
      M('pivot', 'himeikazuchi', 'volt_absorb', 'battle_vest', 'ひかえめ', 'HC', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri'], { hp: 172, def: 20, spa: 252, spd: 20, spe: 44 }),
      M('wall', 'kurageno', 'levitate', 'spike_helmet', 'おだやか', 'HD', ['moudoku_shio', 'doku_dango', 'hitoyasumi', 'shizuku_uchi']),
      M('sweeper', 'akemiko', 'magic_guard', 'endure_sash', 'おくびょう', 'CS', ['hisohiso_sakusen', 'homura_odori', 'tsukiakari_hou', 'komorebi_dama']),
      M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
    ],
  },

  // サンプル 11: 連撃レンブキ×からやぶサザエキ×腹太鼓ノブスマ対面
  {
    id: 'sample_skilllink_smash',
    cls: 'サンプル構築 11',
    name: 'ゴウケン',
    archetype: '連撃レンブキ×からやぶサザエキ×太鼓ノブスマ',
    concept: 'テクニシャン猫神速ホヅミで先発荒らしを決め、スキルリンク鉢巻レンブキ・からやぶサザエキ・腹太鼓ちからもちノブスマ・ヤブサメ・ゴウリキで貫く超爆発対面。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1880,
    intro: 'れんげき、 からやぶ、 いちかばちか！\nまもり ごと ぶちぬいて やるぜ！',
    lose: 'おれ の こんしん の もうこう を しのぐ とは…… あっぱれだ！',
    team: [
      M('lead', 'hozumi', 'technician', 'endure_sash', 'いじっぱり', 'AS', ['hirahira_gaeri', 'bikkuri_pachin', 'hayate_gotoku', 'tane_tsubute']),
      M('breaker', 'renbuki', 'skill_link', 'one_band', 'ようき', 'AS', ['tsurara_renda', 'gorengeki', 'iwadama_rensha', 'subayai_tsurara']),
      M('sweeper', 'sazaeki', 'skill_link', 'white_herb', 'ようき', 'AS', ['kara_yaburi', 'iwadama_rensha', 'tsurara_renda', 'shibuki_dash']),
      M('sweeper', 'nobusuma', 'huge_power', 'full_berry', 'いじっぱり', 'HA', ['ichikabachika', 'shinobiyori', 'dashinuki_attack', 'ikitsugi_punch']),
      M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri']),
      M('sweeper', 'gouriki', 'contrary', 'power_orb', 'ようき', 'AS', ['gyakufuu_kairiki', 'zenryoku_randa', 'hyouga_otoshi', 'togari_iwa']),
    ],
  },

  // サンプル 12: 新・偽装スイッチ雨×ナミトビ（ai_tactical.test.ts 基準構築）
  {
    id: 'sample_switch_rain',
    cls: 'サンプル構築 12',
    name: 'ミズホ',
    archetype: '新・偽装スイッチ雨×ナミトビ',
    concept: 'ライウン＋スイリュウ＋ナルカモの伝統雨コアに、すいすいナミトビ・チョッキアオガネ・ゴツメクラゲノの裏選出を組み込んだ現代スイッチ雨。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1870,
    intro: 'あめ を だす か、 うら で いく か……\nみせあい で よみきれる かしら？',
    lose: 'うら せんしゅつ まで 読まれて いたのね…… まいったわ！',
    team: [
      M('weather', 'raiun', 'drizzle', 'amaoto_rock', 'おくびょう', 'CS', ['inazuma_gaeri', 'ookaze_uzu', 'ooikazuchi', 'hane_tatamu']),
      M('sweeper', 'suiryuu', 'swift_swim', 'one_glasses', 'おくびょう', 'CS', ['suiryuu_hou', 'ryuu_todoroki', 'uminari_ikari', 'reiki_beam']),
      M('sweeper', 'narukamo', 'swift_swim', 'power_orb', 'おくびょう', 'CS', ['uminari_ikari', 'ooikazuchi', 'shimikomu_reiki', 'inazuma_gaeri']),
      M('sweeper', 'namitobi', 'swift_swim', 'super_belt', 'ようき', 'AS', ['hayabusa_otoshi', 'kururin_turn', 'nokake', 'namikiri_kakkuu']),
      M('pivot', 'aogane', 'grassy_surge', 'battle_vest', 'いじっぱり', 'HA', ['wakaba_slash', 'kanazuchi_uchi', 'mochimono_otoshi', 'hirahira_gaeri']),
      M('wall', 'kurageno', 'levitate', 'spike_helmet', 'おだやか', 'HD', ['moudoku_shio', 'doku_dango', 'hitoyasumi', 'shizuku_uchi']),
    ],
  },

  // サンプル 13: 6T セキヒメ捨て台詞トリル×バクガン（ai_tactical.test.ts 基準構築）
  {
    id: 'sample_switch_tr',
    cls: 'サンプル構築 13',
    name: 'ミカゲ',
    archetype: '6T セキヒメ捨て台詞トリル×バクガン',
    concept: 'セキヒメのトリル捨て台詞からチソウリュウ＆ネブクロで制圧しつつ、裏に日照りトリルゴコウソウ・珠バクガン・チョッキクラゲノを備えた重トリル 2 枚体制。',
    sprite: 'scientist',
    bgm: 'champion_battle',
    rating: 1880,
    intro: '6ターン の さかさま くうかん！\nおそい もの こそ さいきょう の じだい だ！',
    lose: 'トリル の 6ターン を しのぎきる とは…… たいしたものだ！',
    team: [
      M('lead', 'sekihime', 'levitate', 'mental_herb', 'ずぶとい', 'HB', ['sakasama_heya', 'sutezerifu', 'ishibotoke_noroi', 'kagenui_no_ya']),
      M('breaker', 'chisouryuu', 'chisou_no_yoroi', 'weakness_policy', 'ゆうかん', 'HA', ['dansou_zure', 'ooyure', 'ten_ni_noboru_mai', 'dosshiri_press']),
      M('breaker', 'nebukuro_mihate', 'huge_power', 'loaded_dice', 'ゆうかん', 'HA', ['tsurara_renda', 'subayai_tsurara', 'ikitsugi_punch', 'hitoyasumi']),
      M('weather', 'gokousou', 'drought', 'heavy_boots', 'ずぶとい', 'HB', ['sakasama_heya', 'shakunetsu_hou', 'hidamari_hou', 'hibikiwataru_koe']),
      M('sweeper', 'bakugan', 'solid_rock', 'power_orb', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
    ],
  },

  // サンプル 14: 砂コクヨウ×ボルドグ×エンザン天候奪取（ai_tactical.test.ts 基準構築）
  {
    id: 'sample_sand_antimeta',
    cls: 'サンプル構築 14',
    name: 'ゲンブ',
    archetype: '砂コクヨウ×ボルドグ×天候奪取',
    concept: '新600族すなおこしコクヨウ＆すなかきボルドグの現代砂軸に、鉢巻スナハヤテ・かたやぶりエンザン・どしょくバクガン・スカーフヤブサメを配した実戦砂スタン。',
    sprite: 'oldman',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'すなあらし の なか で じょうしき を うらがえす……\nそれが メタゲーム の だいごみ じゃよ！',
    lose: 'ほっほ…… わし の すな の わな を すべて くぐりぬける とはな！',
    team: [
      M('weather', 'kokuyou', 'sand_stream', 'battle_vest', 'いじっぱり', 'HA', ['mochimono_otoshi', 'togari_iwa', 'ooyure', 'reiki_beam'], { hp: 204, atk: 228, def: 12, spd: 60, spe: 4 }),
      M('sweeper', 'borudogu', 'sand_rush', 'power_orb', 'いじっぱり', 'AS', ['ooyure', 'raikou_tosshin', 'hyouga_otoshi', 'togari_iwa']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
      M('sweeper', 'bakugan', 'earth_eater', 'resist_fighting', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri']),
    ],
  },

  // サンプル 15: 『かぜよみ』無期限壁×新環境積みリレー（ai_tactical.test.ts 基準構築）
  {
    id: 'sample_wind_wall',
    cls: 'サンプル構築 15',
    name: 'フウカ',
    archetype: '『かぜよみ』無期限壁×新環境積みリレー',
    concept: 'カゲエギツネの両壁捨て台詞から、壁を無期限化するハルカゼ、弱保剣舞バクガン、蝶舞カガリガ、竜舞グレンオウ、ばけのかわツクモビナで繋ぐ現代壁積み。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1870,
    intro: 'かぜよみ の かべ は きえない！\nつみあげた ちから を うけて みて！',
    lose: 'かべ ごし に うちぬかれる なんて…… おみごとね！',
    team: [
      M('lead', 'kageegitsune', 'prankster', 'long_clay', 'おくびょう', 'CS', ['kagami_tobari', 'nijiiro_tobari', 'sutezerifu', 'obake_dama']),
      M('wall', 'harukaze', 'wind_keeper', 'moss', 'おくびょう', 'CS', ['tsukiakari_hou', 'ookaze_uzu', 'kokoro_oonami', 'hane_tatamu']),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling']),
      M('sweeper', 'kagariga', 'star_charge', 'heavy_boots', 'おくびょう', 'CS', ['habataki_mai', 'homura_ibuki', 'bunbun_chorus', 'kagerou_yurashi']),
      M('sweeper', 'gurenou', 'multiscale', 'clear_amulet', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ooyure', 'hane_tatamu']),
      M('sweeper', 'tsukumobina', 'disguise', 'power_orb', 'ようき', 'AS', ['isami_mai', 'otenba_rush', 'urameshi_konbou', 'shinobiyori']),
    ],
  },

  // サンプル 16: M* 再生力要塞改（シマクジラ×シックイ×ワダツミ×マジガクモエイ×オウゴンキ / W2-7）
  {
    id: 'sample_modern_stall',
    cls: 'サンプル構築 16',
    name: 'タエ',
    archetype: 'M* 再生力要塞改（クモエイ×オウゴンキ入）',
    concept: '再生力シマクジラ＆シックイ・天然ワダツミ・黄金の守りオウゴンキの鉄壁 4 枚に、マジガ珠クモエイと弱保バクガンを添えた脱 BIG5 現代要塞（M* 収束環境 4.4% 柱）。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1930,
    intro: 'すべて の こうげき を うけとめ、 クモエイ と バクガン で しめる。\nそれが M* の げんだい ようさい ですわ。',
    lose: 'ようさい の かなめ を うちやぶられる とは…… すばらしい こうちく ね！',
    team: [
      M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'kusabana_arashi', 'reiki_beam', 'daichi_unari'], { hp: 228, def: 60, spa: 188, spd: 28, spe: 4 }),
      M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi'], { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 }),
      M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'hiebie_kiri', 'hane_tatamu'], { hp: 244, def: 204, spa: 4, spd: 52, spe: 4 }),
      M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
      M('sweeper', 'ougonki', 'golden_guard', 'moss', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi'], { hp: 244, def: 188, spa: 28, spd: 36, spe: 12 }),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
    ],
  },

  // サンプル 17: M* 龍舞頑丈顎シンカイオウ×鉄芯フユガネ×天測ホシヨミ（W3-A2）
  {
    id: 'sample_shinkaiou_fuyugane',
    cls: 'サンプル構築 17',
    name: 'サビオ',
    archetype: 'M* 龍舞シンカイオウ×鉄芯フユガネ×ホシヨミ',
    concept: 'Wave 3 で M2 均衡を塗り替えた脱クモエイ新覇権構築。龍舞頑丈顎シンカイオウ・鉄芯チョッキフユガネ・スカーフ天測ホシヨミ・HB 瞑想月光アケミコで悪戯心とあまのじゃくを正面粉砕。',
    sprite: 'scientist',
    bgm: 'champion_battle',
    rating: 1960,
    intro: 'りゅうのまい シンカイオウ と くろがねのしん フユガネ……\nクモエイ にも あまのじゃく にも まけない たいメタ じく だ！',
    lose: 'たいメタ の ほこ を かわされる とは…… みごと だ！',
    team: [
      M('sweeper', 'shinkaiou', 'strong_jaw', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'garigari_kajiri', 'sakamaku_taki', 'shibuki_dash']),
      M('breaker', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure'], { hp: 220, atk: 252, def: 4, spd: 28, spe: 4 }),
      M('breaker', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'sutezerifu']),
      M('sweeper', 'akemiko', 'purifying_flame', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'homura_odori', 'tsukiakari_hou', 'tsukiyo_iyashi'], { hp: 244, def: 188, spa: 28, spd: 20, spe: 28 }),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
    ],
  },

  // サンプル 18: M* あまのじゃく二枚×悪戯心ヌエガミ×エンザン（W4-E3）
  {
    id: 'sample_contrary_prankster',
    cls: 'サンプル構築 18',
    name: 'ユゲ',
    archetype: 'M* あまのじゃく×悪戯心ヌエガミ（進化G3）',
    concept: '3 世代進化的探索で発掘され、全世代 12 王者リーグで総当たり 1 位（66.6%）を叩き出した怪作。あまのじゃく二枚看板に悪戯心ヌエガミと HB エンザン・弱保バクガン・鉢巻アオガネを融合。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1970,
    intro: 'あまのじゃく と いたずらごころ の まさか の ゆうごう……\nしんか が うみだした かいさく を とめられる かしら？',
    lose: 'しんか の きわみ を うちくずされた…… おみごとね！',
    team: [
      M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
      M('sweeper', 'gouriki', 'contrary', 'resist_fairy', 'ようき', 'AS', ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'], { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
      M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
      M('pivot', 'nuegami', 'prankster', 'heavy_boots', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
    ],
  },

  // サンプル 19: M* マジガクモエイ入り新BIG5改（W1 H6-2）
  {
    id: 'sample_kumoei_big5',
    cls: 'サンプル構築 19',
    name: 'シノブ',
    archetype: 'M* マジガクモエイ入り新BIG5改',
    concept: 'チャレンジャー研究最大の衝撃となったマジックガード珠クモエイを新 BIG5 へ組み込んだ王道進化系。対ラダー上位（M0 Apex）勝率 85% を誇り、汎用性と突破力を極限まで高めた 6 体。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1960,
    intro: 'マジックガード ちからのオーブ の クモエイ……\nあらた な BIG5 の かんせいけい を みせて やる！',
    lose: 'クモエイ じく の かんせいけい を こえて くる とは…… みごと だ！',
    team: [
      M('sweeper', 'yabusame', 'sniper', 'one_scarf', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'itten_nerai', 'shizuku_uchi', 'inazuma_gaeri'], { hp: 4, spa: 252, spd: 32, spe: 220 }),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'], { hp: 212, atk: 236, def: 28, spd: 28, spe: 4 }),
      M('sweeper', 'bakugan', 'solid_rock', 'weakness_policy', 'いじっぱり', 'HA', ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'], { hp: 228, atk: 252, def: 12, spd: 12, spe: 4 }),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'], { hp: 212, def: 36, spa: 236, spd: 20, spe: 4 }),
      M('wall', 'enzan', 'mold_breaker', 'moss', 'わんぱく', 'HB', ['hidaruma_tackle', 'hitoyasumi', 'doshin_doshin', 'gacchiri_guard'], { hp: 252, atk: 16, def: 236, spd: 4 }),
      M('sweeper', 'kumoei', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['fushigina_katamari', 'ookaze_uzu', 'oonami_zabun', 'hane_tatamu']),
    ],
  },

  // サンプル 20: 晴れサンパワータマハナビ×コハクオウ崩し
  {
    id: 'sample_sun_solar_offense',
    cls: 'サンプル構築 20',
    name: 'サクラ',
    archetype: '晴れサンパワータマハナビ×コハクオウ崩し',
    concept: 'エンザン＆ゴコウソウのダブル日照りから、サンパワースカーフタマハナビ・色眼鏡弱保コハクオウ・あまのじゃくサカマキ・鉢巻アオガネで受けも対面も焼き払う現代晴れ。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'まばゆい たいよう の した で、 はなび も はな も いっきに さかせる わ！',
    lose: 'はれ の いっき せめ を しのぎきる なんて…… つよいのね！',
    team: [
      M('weather', 'enzan', 'drought', 'kagerou_rock', 'わんぱく', 'HB', ['hidaruma_tackle', 'doshin_doshin', 'hitoyasumi', 'ukiishi_wana']),
      M('sweeper', 'tamahanabi', 'solar_power', 'one_scarf', 'おくびょう', 'CS', ['hibana_tsubute', 'homura_ibuki', 'shakunetsu_hou', 'tsukiakari_hou']),
      M('weather', 'gokousou', 'drought', 'heavy_boots', 'ずぶとい', 'HB', ['sakasama_heya', 'shakunetsu_hou', 'hidamari_hou', 'hibikiwataru_koe']),
      M('breaker', 'kohakuou', 'tinted_lens', 'weakness_policy', 'いじっぱり', 'HA', ['inochigake_zutsuki', 'chuuchuu_sui', 'ookabuto_zuki', 'nokake']),
      M('breaker', 'sakamaki', 'contrary', 'wise_glasses', 'ひかえめ', 'HC', ['hidamari_hou', 'homura_ibuki', 'hoshifuru_ryuu', 'kusabana_arashi'], { hp: 252, def: 52, spa: 156, spd: 48 }),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
    ],
  },
];

/** 実測 AI4 リーグ（5,000 戦）で算出したキャリブレーションレートを各構築へ適用する */
function applyEmpiricalRating(team: RankedOpponentTeam): RankedOpponentTeam {
  const calibrated = RANKED_EMPIRICAL_RATINGS[team.id];
  return calibrated !== undefined && calibrated !== team.rating
    ? { ...team, rating: calibrated }
    : team;
}

const RAW_RANKED_SAMPLE_PARTIES: readonly RankedOpponentTeam[] = RANKED_SAMPLE_PARTIES_RAW;
export const RANKED_SAMPLE_PARTIES: readonly RankedOpponentTeam[] = RAW_RANKED_SAMPLE_PARTIES.map(applyEmpiricalRating);

/** 代表ラダー 52 構築（既存 16 ＋拡張 28 ＋対上位アンチメタ 8・実測 Elo 適用済み） */
export const RANKED_TEAMS: readonly RankedOpponentTeam[] = [
  ...RANKED_CORE_TEAMS,
  ...RANKED_EXTRA_TEAMS,
].map(applyEmpiricalRating);
export { RANKED_EXTRA_TEAMS };

/** 多様化ラダープール 912 構築（決定論的生成・既存構築の微妙な型違い 120 ＋ 21 設計図 792・実測 Elo 適用済み） */
export const RANKED_LADDER_POOL: readonly RankedOpponentTeam[] = buildRankedLadderPool([
  ...RANKED_CORE_TEAMS,
  ...RANKED_EXTRA_TEAMS,
  ...RAW_RANKED_SAMPLE_PARTIES,
]).map(applyEmpiricalRating);

/** 階層厚み増強・カスタムEV最上位プール 200 構築（チャレンジャー中堅 100 ＋ カスタムEV最上位 100・実測 Elo 適用済み） */
export const RANKED_EXPANSION_TEAMS: readonly RankedOpponentTeam[] = buildRankedExpansionTeams([
  ...RANKED_TEAMS,
  ...RANKED_SAMPLE_PARTIES,
  ...RANKED_LADDER_POOL,
]).map(applyEmpiricalRating);

/** 超大規模 型発掘（tools/dev/meta_forge.mts）で 親構築より 強いと 確かめられ、自動で 追加された 派生構築（世代ごとに ふえる・実測 Elo 適用済み） */
export const RANKED_DISCOVERED_TEAMS: readonly RankedOpponentTeam[] = RANKED_DISCOVERED_RAW.map(applyEmpiricalRating);

/** 代表ラダー 80 ＋公式サンプル 20 ＋多様化ラダー 900 ＋階層増強＆カスタムEV 200（計 1,200 構築）＋発掘構築を統合したランク対戦全プール */
export const ALL_RANKED_TEAMS: readonly RankedOpponentTeam[] = [
  ...RANKED_TEAMS,
  ...RANKED_SAMPLE_PARTIES,
  ...RANKED_LADDER_POOL,
  ...RANKED_EXPANSION_TEAMS,
  ...RANKED_DISCOVERED_TEAMS,
];
