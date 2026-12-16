/**
 * 6→3 見せ合いランク対戦（「ランクマッチ」）用の本気 6 体構築データ（全 16 アーキタイプ）。
 * - すべての構築は標準シングルルール準拠（禁止伝説・幻なし、種族重複なし、もちもの重複なし、Lv50 フル育成）。
 * - すべての技・特性・もちものは既存検証済みセット（FACILITY_SETS 等）に基づき、種族の習得可能技のみを使用。
 * - CPU はプレイヤーの 6 体を見せ合いで見たうえで、この 6 体から相性補完・シナジー・先発適性を評価して最適な 3 体を選出する。
 */
import type { EvSpread, FacilitySet } from './facility';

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
): RankedMember => ({ tier: 5, role, species, ability, item, nature, ev, moves });

export const RANKED_TEAMS: readonly RankedOpponentTeam[] = [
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
      M('sweeper', 'kagegatana', 'technician', 'clear_amulet', 'ようき', 'AS', ['tetsudaku_yari', 'mochimono_otoshi', 'uraomote_giri', 'mikiri_step']),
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
      M('breaker', 'fuyugane', 'iron_core', 'clear_amulet', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'ooyure', 'okure_uchi']),
      M('breaker', 'nebukuro_mihate', 'huge_power', 'loaded_dice', 'いじっぱり', 'HA', ['tsurara_renda', 'subayai_tsurara', 'ikitsugi_punch', 'hitoyasumi']),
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

  // 13. エレキ・グラスフィールド展開（ゴールド〜プラチナ帯）
  {
    id: 'terrain_elec_grass',
    cls: 'にわ の まもりて',
    name: 'タイチ',
    archetype: 'エレキ・グラスフィールド展開',
    sprite: 'ace_m',
    bgm: 'leader_battle',
    rating: 1650,
    intro: 'いなずま と わかば の にわ、 ふたつ の ちから で おしきるぜ！',
    lose: 'にわ の けんか に まける なんて…… くそっ！',
    team: [
      M('lead', 'naridaiko', 'electric_surge', 'full_berry', 'ゆうかん', 'HA', ['shunkan_jab', 'raikou_tosshin', 'ooyure', 'inazuma_gaeri']),
      M('breaker', 'nishikimori', 'grassy_surge', 'power_orb', 'いじっぱり', 'HA', ['taiboku_otoshi', 'ooyure', 'otenba_rush', 'isami_mai']),
      M('wall', 'matsuryu', 'sturdy', 'moss', 'ずぶとい', 'HB', ['komorebi_dama', 'ryuu_todoroki', 'suitori_tane', 'hinata_gochisou']),
      M('sweeper', 'tatarabi', 'dual_craft', 'one_scarf', 'せっかち', 'CS', ['raika_no_tsuchi', 'hinoko_bashiri', 'uraomote_giri', 'inazuma_gaeri']),
      M('pivot', 'harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['hoshi_no_kakera', 'tsukiakari_hou', 'ookaze_uzu', 'kazamuki_gaeshi']),
      M('sweeper', 'takiwatari', 'dual_craft', 'clear_amulet', 'むじゃき', 'AS', ['shizuku_uchi', 'mizukiri_yaiba', 'reiki_beam', 'nitou_no_mai']),
    ],
  },

  // 14. 状態異常・鬼火コントロール（ゴールド帯）
  {
    id: 'status_control',
    cls: 'かげ の さくし',
    name: 'ヨミ',
    archetype: '状態異常・鬼火コントロール',
    sprite: 'scientist',
    bgm: 'leader_battle',
    rating: 1600,
    intro: 'やけど と どく で じわじわ と けずりきる…… それが わたしの やりかた だ。',
    lose: 'じょうたい いじょう を ものとも しない とは……！',
    team: [
      M('lead', 'noroshigami', 'atooi', 'heavy_boots', 'おくびょう', 'CS', ['noroshiage', 'obake_dama', 'hisohiso_sakusen', 'yurameku_hidama']),
      M('wall', 'yuagari', 'regenerator', 'spike_helmet', 'しんちょう', 'HD', ['yurameku_hidama', 'nemuke_sasoi', 'oozora_nage', 'hitoyasumi']),
      M('wall', 'dokugasa_mihate', 'regenerator', 'covert_cloak', 'おだやか', 'HD', ['doku_dango', 'fushigina_katamari', 'kuroi_kiri_dama', 'hitoyasumi']),
      M('pivot', 'kageegitsune', 'prankster', 'full_berry', 'おくびょう', 'CS', ['obake_dama', 'sutezerifu', 'yurameku_hidama', 'hisohiso_sakusen']),
      M('wall', 'ryuugane', 'iron_core', 'moss', 'ひかえめ', 'HC', ['suigin_shower', 'ryuu_todoroki', 'giniro_beam', 'dosshiri_press']),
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
      M('sweeper', 'kagegatana', 'technician', 'power_orb', 'ようき', 'AS', ['tetsudaku_yari', 'mochimono_otoshi', 'uraomote_giri', 'mikiri_step']),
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
 * プレイヤーがレンタル／デバッグ検証で即試せる公式サンプル 6 体構築セット（全 8 構築）。
 * そのまま 6→3 ランクバトルの対戦相手プール（RANKED_TEAMS）にも合流し、使う側・戦う側の両方で検証できる。
 */
export const RANKED_SAMPLE_PARTIES: readonly RankedOpponentTeam[] = [
  // サンプル 1: 王道対面×サイクル BIG6 グッドスタッフ
  {
    id: 'sample_big6',
    cls: 'サンプル構築 1',
    name: 'ソウタ',
    archetype: 'BIG6 グッドスタッフ',
    concept: '単体性能とタイプ補完を極めた王道スタン。対面3枚・サイクル3枚のどちらでも戦える。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1900,
    intro: '6ひき すべてが エースきゅう！\nおうどう スタン の そこぢから を みてくれ！',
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

  // サンプル 2: 偽装スイッチ雨 × 虫鋼ホシヨミ裏選出
  {
    id: 'sample_switch_rain',
    cls: 'サンプル構築 2',
    name: 'ミズホ',
    archetype: '偽装スイッチ雨×ホシヨミ',
    concept: '雨で草・水・特殊受けを選出誘導し、裏のヒバサミ＋ミナソコ＋ホシヨミで刈り取る2軸構築。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1860,
    intro: 'あめ を だす か、 うら で いく か……\nみせあい で よみきれる かしら？',
    lose: 'うら せんしゅつ まで 読まれて いたのね…… まいったわ！',
    team: [
      M('weather', 'raiun', 'drizzle', 'amaoto_rock', 'おくびょう', 'CS', ['inazuma_gaeri', 'ookaze_uzu', 'ooikazuchi', 'hane_tatamu']),
      M('sweeper', 'suiryuu', 'swift_swim', 'one_glasses', 'おくびょう', 'CS', ['suiryuu_hou', 'ryuu_todoroki', 'uminari_ikari', 'reiki_beam']),
      M('sweeper', 'narukamo', 'swift_swim', 'power_orb', 'おくびょう', 'CS', ['uminari_ikari', 'ooikazuchi', 'shimikomu_reiki', 'inazuma_gaeri']),
      M('breaker', 'hibasami', 'flash_fire', 'one_band', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'chikara_kagiri']),
      M('lead', 'minasoko', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['ooyure', 'mizukiri_yaiba', 'kururin_turn', 'ukiishi_wana']),
      M('sweeper', 'hoshiyomi', 'tensoku', 'endure_sash', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'hisohiso_sakusen']),
    ],
  },

  // サンプル 3: 雪＆毒氷『しもやけ』鋼貫通サイクル
  {
    id: 'sample_frost_venom',
    cls: 'サンプル構築 3',
    name: 'ツララ',
    archetype: '雪＆毒氷『しもやけ』',
    concept: '鋼貫通のしもやけ毒＋毒相手へ氷1.4倍＋くろがねのしんフユガネで鋼サイクルも受けも貫く。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1840,
    intro: 'はがね さえ つらぬく どく と こおり の れんけい、\nこごえて もらうわ！',
    lose: 'しもやけ の てんかい を たちきる なんて…… すごいわね！',
    team: [
      M('lead', 'akitsuyu', 'frost_venom', 'heavy_boots', 'おくびょう', 'CS', ['suigin_shower', 'oonami_zabun', 'reiki_beam', 'moudoku_shizuku']),
      M('sweeper', 'hyoudoku', 'frost_venom', 'endure_sash', 'おくびょう', 'CS', ['doku_togemaki', 'suigin_shower', 'yuki_ooarashi', 'shimikomu_reiki']),
      M('weather', 'ginsetsu', 'snow_warning', 'yukimuro_rock', 'おくびょう', 'CS', ['kokoro_oonami', 'shimikomu_reiki', 'tsukiakari_hou', 'fukai_kokyuu']),
      M('wall', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'ooyure', 'okure_uchi']),
      M('pivot', 'mizutomoshi', 'levitate', 'one_scarf', 'ひかえめ', 'CS', ['ikazuchi_ya', 'oonami_zabun', 'torikaekko', 'inazuma_gaeri']),
      M('wall', 'tsuchihime', 'regenerator', 'moss', 'いじっぱり', 'HA', ['ooyure', 'otenba_rush', 'kaen_kobushi', 'togari_iwa']),
    ],
  },

  // サンプル 4: 6T セキヒメ捨て台詞トリル × 弱保チソウリュウ
  {
    id: 'sample_switch_tr',
    cls: 'サンプル構築 4',
    name: 'ミカゲ',
    archetype: '6T セキヒメ捨て台詞トリル',
    concept: '6ターン化したトリルをセキヒメの捨て台詞で起動し、弱保ちそうチソウリュウ＆ダイスネブクロで制圧。',
    sprite: 'scientist',
    bgm: 'champion_battle',
    rating: 1830,
    intro: '6ターン の さかさま くうかん！\nおそい もの こそ さいきょう の じだい だ！',
    lose: 'トリル の 6ターン を しのぎきる とは…… たいしたものだ！',
    team: [
      M('lead', 'sekihime', 'levitate', 'mental_herb', 'ずぶとい', 'HB', ['sakasama_heya', 'sutezerifu', 'ishibotoke_noroi', 'kagenui_no_ya']),
      M('breaker', 'chisouryuu', 'chisou_no_yoroi', 'weakness_policy', 'ゆうかん', 'HA', ['dansou_zure', 'ooyure', 'ten_ni_noboru_mai', 'dosshiri_press']),
      M('breaker', 'nebukuro_mihate', 'huge_power', 'loaded_dice', 'ゆうかん', 'HA', ['tsurara_renda', 'subayai_tsurara', 'ikitsugi_punch', 'hitoyasumi']),
      M('breaker', 'oobora', 'mega_launcher', 'power_orb', 'れいせい', 'HC', ['touki_hadou', 'yamiiro_wave', 'houseki_beam', 'okure_uchi']),
      M('lead', 'kintsugi', 'regenerator', 'spike_helmet', 'れいせい', 'HC', ['sakasama_heya', 'daichi_unari', 'tsukiakari_hou', 'ukiishi_wana']),
      M('sweeper', 'kagurabi', 'competitive', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
    ],
  },

  // サンプル 5: 『かぜよみ』無期限壁 × 星集め積みリレー
  {
    id: 'sample_wind_wall',
    cls: 'サンプル構築 5',
    name: 'フウカ',
    archetype: '『かぜよみ』無期限壁積み',
    concept: '両壁＋捨て台詞から、かぜよみで壁ターンを固定するハルカゼ＆クモエイ、ほしあつめカガリガで全抜き。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1850,
    intro: 'かぜよみ の かべ は きえない！\nつみあげた ほし の ちから を うけて みて！',
    lose: 'かべ ごし に うちぬかれる なんて…… おみごとね！',
    team: [
      M('lead', 'kageegitsune', 'prankster', 'long_clay', 'おくびょう', 'CS', ['kagami_tobari', 'nijiiro_tobari', 'sutezerifu', 'obake_dama']),
      M('wall', 'harukaze', 'wind_keeper', 'moss', 'おくびょう', 'CS', ['tsukiakari_hou', 'ookaze_uzu', 'kokoro_oonami', 'hane_tatamu']),
      M('sweeper', 'kumoei', 'wind_keeper', 'weakness_policy', 'おくびょう', 'CS', ['kokoro_oonami', 'ookaze_uzu', 'fukai_kokyuu', 'hane_tatamu']),
      M('sweeper', 'kagariga', 'star_charge', 'heavy_boots', 'おくびょう', 'CS', ['habataki_mai', 'homura_ibuki', 'bunbun_chorus', 'kagerou_yurashi']),
      M('sweeper', 'unryu', 'pixilate', 'power_orb', 'ようき', 'AS', ['masshigura', 'ryuu_tsumeato', 'hane_tatamu', 'ten_ni_noboru_mai']),
      M('breaker', 'natsuboshi', 'dual_craft', 'eject_pack', 'むじゃき', 'CS', ['raika_no_tsuchi', 'hidaruma_tackle', 'kazan_ikari', 'uraomote_giri']),
    ],
  },

  // サンプル 6: S138 ねばねばネット × 『うつせみ』対面操作
  {
    id: 'sample_web_molt',
    cls: 'サンプル構築 6',
    name: 'セツナ',
    archetype: 'S138 ネット×うつせみ対面',
    concept: '最速ネット＋致死攻撃を耐えて交代するうつせみカマカゼで、高火力エースを上から押し付ける。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1820,
    intro: 'ネット で あし を とめ、 うつせみ で かわす！\n1ターン の すき も あたえない ぜ！',
    lose: 'うつせみ の テンポ を くずされたか…… たのしかった ぜ！',
    team: [
      M('lead', 'sakigake', 'tough_claws', 'endure_sash', 'ようき', 'AS', ['nebaneba_ami', 'ookabuto_zuki', 'hagane_dekopin', 'hirahira_gaeri']),
      M('pivot', 'kamakaze', 'molt_escape', 'heavy_boots', 'ようき', 'AS', ['kamikuiba', 'hayabusa_otoshi', 'hirahira_gaeri', 'mikiri_step']),
      M('sweeper', 'ryuuken', 'bold_stance', 'clear_amulet', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tosshin', 'mikiri_step', 'uraomote_giri']),
      M('sweeper', 'kagegatana', 'technician', 'power_orb', 'ようき', 'AS', ['tetsudaku_yari', 'mochimono_otoshi', 'uraomote_giri', 'mikiri_step']),
      M('sweeper', 'takiwatari', 'dual_craft', 'white_herb', 'むじゃき', 'AS', ['nitou_no_mai', 'masshigura', 'uminari_ikari', 'shimikomu_reiki']),
      M('breaker', 'arashiwashi', 'lightning_rod', 'one_band', 'ようき', 'AS', ['sakamaku_taki', 'hayabusa_otoshi', 'ooyure', 'togari_iwa']),
    ],
  },

  // サンプル 7: 攻め駒入り「現代版受けループ」
  {
    id: 'sample_modern_stall',
    cls: 'サンプル構築 7',
    name: 'タエ',
    archetype: '攻め駒入り現代版受けループ',
    concept: '受け5枚の鉄壁サイクルに高速スカーフのヒメイカヅチを添え、受け2＋締め1で詰ませる現代型。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1870,
    intro: 'すべて の こうげき を うけとめ、 さいご に ひとふり で しめる。\nそれが げんだい の うけ ですわ。',
    lose: 'うけ も しめ も うちやぶられる とは…… すばらしい こうちく ね！',
    team: [
      M('wall', 'mochihime', 'natural_cure', 'moss', 'ずぶとい', 'HB', ['hitoyasumi', 'moudoku_shizuku', 'oozora_nage', 'anshin_kane']),
      M('wall', 'minasoko', 'regenerator', 'heavy_boots', 'わんぱく', 'HB', ['ooyure', 'mizukiri_yaiba', 'kururin_turn', 'ukiishi_wana']),
      M('wall', 'shiroganezuru', 'iron_barbs', 'spike_helmet', 'わんぱく', 'HB', ['hayabusa_otoshi', 'kanazuchi_uchi', 'hane_tatamu', 'ukiishi_wana']),
      M('wall', 'ibaragane', 'deep_root', 'covert_cloak', 'わんぱく', 'HB', ['tetsudaku_yari', 'taiboku_otoshi', 'suitori_tane', 'hinata_gochisou']),
      M('wall', 'ryuugane', 'iron_core', 'battle_vest', 'ひかえめ', 'HC', ['suigin_shower', 'ryuu_todoroki', 'giniro_beam', 'dosshiri_press']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
    ],
  },

  // サンプル 8: 砂偽装スナハヤテ × 天候奪取＆地形破壊アンチメタ
  {
    id: 'sample_sand_antimeta',
    cls: 'サンプル構築 8',
    name: 'ゲンブ',
    archetype: '砂偽装×天候奪取アンチメタ',
    concept: 'すなかきスナハヤテの型誤認に、対雨雪エンザン・対フィールドホシリュウ・対積みヤドツカサを完備。',
    sprite: 'oldman',
    bgm: 'champion_battle',
    rating: 1890,
    intro: 'かんきょう の じょうしき を うらがえす……\nそれが メタゲーム の だいごみ じゃよ！',
    lose: 'ほっほ…… わし の わな を すべて くぐりぬける とはな！',
    team: [
      M('weather', 'haniwaou', 'sand_stream', 'sunadokei_rock', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'dosshiri_press', 'hitoyasumi']),
      M('sweeper', 'sunahayate', 'sand_rush', 'power_orb', 'いじっぱり', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'ten_ni_noboru_mai']),
      M('breaker', 'ginhime', 'iron_core', 'clear_amulet', 'ようき', 'AS', ['tetsudaku_yari', 'otenba_rush', 'kanazuchi_uchi', 'tsukiyo_iyashi']),
      M('weather', 'enzan', 'drought', 'battle_vest', 'いじっぱり', 'HA', ['hidaruma_tackle', 'ooyure', 'togari_iwa', 'kaen_kobushi']),
      M('breaker', 'hoshiryu', 'terrain_breaker', 'one_glasses', 'おくびょう', 'CS', ['ryuu_todoroki', 'kokoro_oonami', 'fushigina_katamari', 'niwa_kuzushi']),
      M('wall', 'yadotsukasa', 'unaware', 'moss', 'ずぶとい', 'HB', ['hitoyasumi', 'dosshiri_press', 'oonami_zabun', 'moudoku_shizuku']),
    ],
  },
];

/** 既存の 16 構築＋サンプル 8 構築（計 24 構築）を統合したランク対戦全プール */
export const ALL_RANKED_TEAMS: readonly RankedOpponentTeam[] = [...RANKED_TEAMS, ...RANKED_SAMPLE_PARTIES];

