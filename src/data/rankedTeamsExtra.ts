/**
 * 6→3 見せ合いランク対戦（「ランクマッチ」）の多様化拡張プール（28 構築）。
 * - 既存の 16 構築（RANKED_TEAMS）＋公式サンプル 20 構築（RANKED_SAMPLE_PARTIES）と合流し、計 64 構築の環境を形成する。
 * - 強力な環境上位モンスターほど遭遇頻度が高くなるよう高レート帯に複数採用しつつ、
 *   パーティごとに持ち物・特性・努力値・技構成（型）を大きく変え、選出段階での「覚えゲー」を防ぐ設計。
 * - 王道BIG6派生・役割集中・脱出ボタン＆パック対面操作・毒菱祟り目・多層設置・トリックアンコ起点・
 *   おいはらいカード＆半減実積み・偽装スイッチトリル・そよかぜおいかぜ・2天候スイッチ・未開拓高種族値軸まで網羅。
 */
import type { EvSpread } from './facility';
import type { RankedMember, RankedOpponentTeam, RankedRole } from './rankedTeams';

const M = (
  role: RankedRole,
  species: string,
  ability: string,
  item: string,
  nature: string,
  ev: EvSpread,
  moves: string[],
): RankedMember => ({ tier: 5, role, species, ability, item, nature, ev, moves });

export const RANKED_EXTRA_TEAMS: readonly RankedOpponentTeam[] = [
  // ====================================================================
  // A. 王道＆BIG6 派生・型誤認スタン（8構築 / R1870–1940）
  // ====================================================================

  // 17. マルスケHBスナハヤテ＋のどスプレーナギウタ軸
  {
    id: 'stan_marusuke_cycle',
    cls: 'グランドマスター',
    name: 'ツバキ',
    archetype: 'HBマルスケ×のどスプレー王道スタン',
    concept: '鉢巻読みを裏切るHBゴツメステロ羽休めスナハヤテと、のどスプレーひばりごえナギウタでテンポを握る上位スタン。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1930,
    intro: 'みおぼえ の ある 6ひき に みえる かしら？\nかた まで ぜんぶ よみきって みせて！',
    lose: 'かた の ちがい まで みぬかれた わね…… すばらしい！',
    team: [
      M('wall', 'sunahayate', 'multiscale', 'spike_helmet', 'わんぱく', 'HB', ['hane_tatamu', 'ooyure', 'hayate_gotoku', 'ukiishi_wana']),
      M('sweeper', 'nagiuta', 'hibarigoe', 'throat_spray', 'ひかえめ', 'CS', ['hibikiwataru_koe', 'tsukiakari_hou', 'reiki_beam', 'tsukiyo_iyashi']),
      M('sweeper', 'hibasami', 'technician', 'power_orb', 'いじっぱり', 'HA', ['isami_mai', 'hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi']),
      M('breaker', 'kagurabi', 'competitive', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'torikaekko']),
      M('breaker', 'oboromusha', 'mold_breaker', 'one_band', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'mochimono_otoshi']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'endure_sash', 'おくびょう', 'CS', ['hisohiso_sakusen', 'ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam']),
    ],
  },

  // 18. 自信過剰スカーフ×フェアリースキン鉢巻神速スタン
  {
    id: 'stan_moxie_tempo',
    cls: 'グランドマスター',
    name: 'レオン',
    archetype: '自信過剰スカーフ×スキン神速スタン',
    concept: 'マルスケ読みを崩す自信過剰スカーフスナハヤテ、フェアリースキン鉢巻神速ウンリュウ、威嚇HBアラシワシの攻めスタン。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1920,
    intro: '1ぴき たおせば とまらない！\nじょうしき はずれ の こんび で 押しきるぜ！',
    lose: 'よみ の ふかさ で まけたな…… さいこう の しょうぶ だ！',
    team: [
      M('sweeper', 'sunahayate', 'moxie', 'one_scarf', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'kanazuchi_uchi']),
      M('pivot', 'arashiwashi', 'intimidate', 'spike_helmet', 'わんぱく', 'HB', ['kururin_turn', 'hane_tatamu', 'sakamaku_taki', 'mochimono_otoshi']),
      M('breaker', 'unryu', 'pixilate', 'one_band', 'いじっぱり', 'HA', ['hayate_gotoku', 'masshigura', 'ryuu_tosshin', 'kirakira_kick']),
      M('wall', 'hoshiyomi', 'tensoku', 'battle_vest', 'ひかえめ', 'HC', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'kokoro_oonami']),
      M('breaker', 'tsuchihime', 'tough_claws', 'clear_amulet', 'いじっぱり', 'HA', ['ooyure', 'otenba_rush', 'kaen_kobushi', 'hyouga_otoshi']),
      M('pivot', 'ryuugane', 'iron_core', 'eject_pack', 'ひかえめ', 'HC', ['hoshifuru_ryuu', 'giniro_beam', 'inazuma_gaeri', 'suigin_shower']),
    ],
  },

  // 19. シンカイオウ威嚇サイクルスタン
  {
    id: 'stan_shinkaiou_intimidate',
    cls: 'マスターランカー',
    name: 'カイリ',
    archetype: 'シンカイオウ威嚇×かちき眼鏡サイクル',
    concept: '威嚇チョッキクイックターンのシンカイオウ＋かちき眼鏡ヒメイカヅチ＋のどスプレー瞑想ウンリュウの重厚サイクル。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1910,
    intro: 'いかく と こうたい わざ で じわりと おいつめる。\nぬけだせる かな？',
    lose: 'サイクル の つぎめ を みごとに いぬかれた……！',
    team: [
      M('pivot', 'shinkaiou', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['kururin_turn', 'mizukiri_yaiba', 'mochimono_otoshi', 'shibuki_dash']),
      M('breaker', 'himeikazuchi', 'competitive', 'one_glasses', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
      M('breaker', 'fuyugane', 'iron_core', 'one_band', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
      M('lead', 'kagurabi', 'magic_guard', 'endure_sash', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'yurameku_hidama', 'mouichido']),
      M('sweeper', 'unryu', 'pixilate', 'throat_spray', 'おくびょう', 'CS', ['hibikiwataru_koe', 'fukai_kokyuu', 'hane_tatamu', 'inazuma_gaeri']),
      M('wall', 'minasoko', 'regenerator', 'moss', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'kururin_turn', 'moudoku_shizuku']),
    ],
  },

  // 20. 龍鋼役割集中（ドラゴン・オーバーロード）
  {
    id: 'stan_dragmag_overload',
    cls: 'マスターランカー',
    name: 'リュウガ',
    archetype: '龍鋼役割集中（ドラゴン過負荷）',
    concept: 'フェアリー・鋼の受け1枚を、ウンリュウ・龍舞物理カゲリュウ・眼鏡エンリュウ・スカーフリュウケンの4龍で押し潰す役割集中。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'うけ 1ぴき じゃ たりない ぜ！\nりゅう の なみ で まとめて おしきって やる！',
    lose: 'りゅう の あらし を とめきる とは…… おそれいった！',
    team: [
      M('breaker', 'unryu', 'pixilate', 'one_band', 'いじっぱり', 'HA', ['hayate_gotoku', 'masshigura', 'ryuu_tosshin', 'kirakira_kick']),
      M('sweeper', 'kageryuu', 'levitate', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ryuu_tosshin', 'urameshi_konbou', 'shinobiyori']),
      M('breaker', 'enryuu', 'first_guard', 'one_glasses', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'kazan_ikari', 'ryuu_todoroki', 'yuge_bakuhatsu']),
      M('sweeper', 'ryuuken', 'bold_stance', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tosshin', 'tetsukabuto_zutsuki', 'uraomote_giri']),
      M('wall', 'ginhime', 'iron_core', 'spike_helmet', 'わんぱく', 'HB', ['kachikochi_body', 'dosshiri_press', 'tetsudaku_yari', 'tsukiyo_iyashi']),
      M('pivot', 'hibasami', 'tough_claws', 'battle_vest', 'いじっぱり', 'HA', ['hagane_dekopin', 'ookabuto_zuki', 'mochimono_otoshi', 'chikara_kagiri']),
    ],
  },

  // 21. 先制技6枚・対面縛りビートダウン
  {
    id: 'stan_priority_beat',
    cls: 'マスターランカー',
    name: 'ハヤテ',
    archetype: '先制技6枚・対面縛りビート',
    concept: '飛行スキン猫騙し＆神速ケンカダコを筆頭に、全員が強力な先制技を備え、HPを少し削った瞬間に縛り切る対面ビート。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1890,
    intro: 'すばやさ なんて かんけいない！\nぜんいん せんせい わざ で しばりきって やるぜ！',
    lose: 'せんせい わざ の れんさ を たちきられたか……！',
    team: [
      M('sweeper', 'kenkadako', 'aerilate', 'one_band', 'ようき', 'AS', ['bikkuri_pachin', 'hayate_gotoku', 'zenryoku_randa', 'mochimono_otoshi']),
      M('sweeper', 'kagegatana', 'technician', 'endure_sash', 'ようき', 'AS', ['mochimono_otoshi', 'hagane_dekopin', 'dashinuki_attack', 'tetsudaku_yari']),
      M('sweeper', 'sunahayate', 'multiscale', 'weakness_policy', 'いじっぱり', 'HA', ['ten_ni_noboru_mai', 'ooyure', 'hayate_gotoku', 'hane_tatamu']),
      M('breaker', 'hibasami', 'technician', 'power_orb', 'いじっぱり', 'HA', ['isami_mai', 'hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi']),
      M('sweeper', 'takiwatari', 'dual_craft', 'clear_amulet', 'むじゃき', 'AS', ['bikkuri_pachin', 'hayate_gotoku', 'shizuku_uchi', 'uminari_ikari']),
      M('sweeper', 'oboromusha', 'justified', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'mochimono_otoshi']),
    ],
  },

  // 22. 特殊役割集中＆トリック崩し
  {
    id: 'stan_special_overload',
    cls: 'マスターランカー',
    name: 'アヤメ',
    archetype: '特殊役割集中＆トリック崩し',
    concept: '眼鏡カグラビ・スカーフホシヨミのトリックで特殊受けを機能停止させ、珠悪巧みヒメイカヅチ＆眼鏡リュウガネで貫く特殊軸。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1880,
    intro: 'とくしゅ うけ を 1ぴき つれてきた くらい じゃ、 とめられない わよ！',
    lose: 'トリック も かりょく も しのぎきったのね…… おみごと！',
    team: [
      M('breaker', 'kagurabi', 'competitive', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'torikaekko']),
      M('sweeper', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'torikaekko']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam']),
      M('pivot', 'nagiuta', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'tsukiakari_hou', 'reiki_beam', 'kururin_turn']),
      M('breaker', 'ryuugane', 'iron_core', 'wise_glasses', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'giniro_beam', 'suna_kaminari', 'inazuma_gaeri']),
      M('lead', 'tsuchihime', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'tsukiyo_iyashi', 'yurameku_hidama']),
    ],
  },

  // 23. 物理役割集中＆ゴツメ削り
  {
    id: 'stan_physical_overload',
    cls: 'マスターランカー',
    name: 'タケル',
    archetype: '物理役割集中＆さめはだゴツメ削り',
    concept: 'さめはだゴツメ設置チソウリュウで場を荒らし、鉢巻オボロムシャ・自信過剰アラシワシ・グローブ龍舞リュウケン・ダイスフユガネで物理受けを破壊。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1870,
    intro: 'ぶつり の あつ で ゴリおす！ どんな てっぺき も へしおって やるぜ！',
    lose: 'おれ の ぶつり ぐんだん を うけきるとは な……！',
    team: [
      M('lead', 'chisouryuu', 'rough_skin', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'hibiware_no_chi', 'ooyure', 'hitoyasumi']),
      M('breaker', 'oboromusha', 'mold_breaker', 'one_band', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'mochimono_otoshi']),
      M('sweeper', 'arashiwashi', 'moxie', 'one_scarf', 'ようき', 'AS', ['sakamaku_taki', 'hayabusa_otoshi', 'ooyure', 'hyouga_otoshi']),
      M('sweeper', 'ryuuken', 'bold_stance', 'punch_glove', 'ようき', 'AS', ['ten_ni_noboru_mai', 'shunkan_jab', 'ikitsugi_punch', 'ryuu_tosshin']),
      M('breaker', 'fuyugane', 'iron_core', 'loaded_dice', 'ようき', 'AS', ['tsurara_renda', 'hagane_dekopin', 'ooyure', 'tetsudaku_yari']),
      M('breaker', 'tsuchihime', 'tough_claws', 'clear_amulet', 'ようき', 'AS', ['isami_mai', 'ooyure', 'otenba_rush', 'kaen_kobushi']),
    ],
  },

  // 24. 再生力3枚＋チョッキマルスケ現代バランス
  {
    id: 'stan_balance_bulky',
    cls: 'マスターランカー',
    name: 'シオリ',
    archetype: '再生力3枚×チョッキマルスケ現代バランス',
    concept: 'シマクジラ・ツチヒメ・ナギウタの再生力3枚で無限に交代しながら、チョッキスナハヤテ・隠密瞑想カグラビ・鉢巻リュウケンで詰める。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'こうたい する たび に HP が もどる…… じきゅうせん の じゅんび は いい？',
    lose: 'さいせいりょく の ループ を うちぬく かりょく…… おみごとね！',
    team: [
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kururin_turn', 'suitori_tane', 'oonami_zabun', 'kusabana_arashi']),
      M('pivot', 'tsuchihime', 'regenerator', 'battle_vest', 'いじっぱり', 'HA', ['ooyure', 'otenba_rush', 'mochimono_otoshi', 'hyouga_otoshi']),
      M('wall', 'nagiuta', 'regenerator', 'spike_helmet', 'ずぶとい', 'HB', ['oonami_zabun', 'kururin_turn', 'mouichido', 'tsukiyo_iyashi']),
      M('breaker', 'sunahayate', 'multiscale', 'resist_ice', 'いじっぱり', 'HA', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'hayate_gotoku']),
      M('sweeper', 'kagurabi', 'star_charge', 'covert_cloak', 'おくびょう', 'CS', ['fukai_kokyuu', 'tsukiyo_iyashi', 'tsukiakari_hou', 'obake_dama']),
      M('breaker', 'ryuuken', 'inner_focus', 'one_band', 'ようき', 'AS', ['zenryoku_randa', 'ryuu_tosshin', 'shunkan_jab', 'tetsukabuto_zutsuki']),
    ],
  },

  // ====================================================================
  // B. 異戦術・ギミック＆戦術アイテム特化（8構築 / R1760–1850）
  // ====================================================================

  // 25. 脱出ボタン＆脱出パック超対面操作
  {
    id: 'tactic_eject_pivot',
    cls: 'せんじゅつ めいじん',
    name: 'タクミ',
    archetype: '脱出ボタン＆パック超対面操作',
    concept: '威嚇脱出ボタンジャオドリ＆脱出パック火山怒りナツボシで強引に有利対面を作り、頑丈顎鉢巻シンカイオウ＆眼鏡リュウガネを無償着地させる。',
    sprite: 'scientist',
    bgm: 'champion_battle',
    rating: 1850,
    intro: 'ボタン と パック で むしょう ちゃくち！ ずっと おれ の ゆうり たいめん だ！',
    lose: 'だっしゅつ の タイミング まで よみきられたか……！',
    team: [
      M('pivot', 'jaodori', 'intimidate', 'eject_button', 'わんぱく', 'HB', ['bikkuri_pachin', 'sutezerifu', 'hayate_gotoku', 'hitoyasumi']),
      M('pivot', 'natsuboshi', 'dual_craft', 'eject_pack', 'むじゃき', 'CS', ['kazan_ikari', 'raika_no_tsuchi', 'inazuma_gaeri', 'uraomote_giri']),
      M('breaker', 'ryuugane', 'iron_core', 'one_glasses', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'giniro_beam', 'suna_kaminari', 'inazuma_gaeri']),
      M('breaker', 'shinkaiou', 'strong_jaw', 'one_band', 'ようき', 'AS', ['garigari_kajiri', 'uzushio_kiba', 'hyouga_otoshi', 'kururin_turn']),
      M('lead', 'kagurabi', 'magic_guard', 'endure_sash', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'yurameku_hidama', 'mouichido']),
      M('pivot', 'arashiwashi', 'lightning_rod', 'battle_vest', 'いじっぱり', 'HA', ['sakamaku_taki', 'hayabusa_otoshi', 'ooyure', 'kururin_turn']),
    ],
  },

  // 26. 毒菱×祟り目＆みずけむり耐久崩し
  {
    id: 'tactic_tspikes_hex',
    cls: 'かげ の せんじゅつか',
    name: 'キリヤ',
    archetype: '毒菱×祟り目＆しもやけ耐久崩し',
    concept: '水無効みずけむりアキツユの毒菱から、珠祟り目ノロシガミ＆スカーフ祟り目カゲリュウで倍化火力を叩き込み、残飯瞑想ホシヨミで詰める。',
    sprite: 'scientist',
    bgm: 'champion_battle',
    rating: 1830,
    intro: 'どくびし と おにび で ば を そめれば、 たたりめ が すべて を うちぬく！',
    lose: 'じょうたい いじょう を うまく かわされたか…… みごとだ！',
    team: [
      M('lead', 'akitsuyu', 'steam_veil', 'spike_helmet', 'ずぶとい', 'HB', ['doku_togemaki', 'kururin_turn', 'oonami_zabun', 'amagomori']),
      M('sweeper', 'noroshigami', 'atooi', 'power_orb', 'おくびょう', 'CS', ['hitodama_asobi', 'yurameku_hidama', 'homura_ibuki', 'sutezerifu']),
      M('sweeper', 'kageryuu', 'levitate', 'one_scarf', 'おくびょう', 'CS', ['hitodama_asobi', 'ryuu_todoroki', 'shakunetsu_hou', 'sutezerifu']),
      M('wall', 'shimakujira', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['suiryuu_hou', 'kusabana_arashi', 'reiki_beam', 'kururin_turn']),
      M('wall', 'hibasami', 'flash_fire', 'heavy_boots', 'わんぱく', 'HB', ['hane_tatamu', 'ukiishi_wana', 'mochimono_otoshi', 'hagane_dekopin']),
      M('sweeper', 'hoshiyomi', 'tensoku', 'moss', 'ずぶとい', 'HB', ['fukai_kokyuu', 'kasanegake_power', 'yozora_no_shirube', 'hitoyasumi']),
    ],
  },

  // 27. ステロ＋まきびし＋毒菱 多層設置ハザード
  {
    id: 'tactic_hazard_stack_core',
    cls: 'トラップ マスター',
    name: 'イシマル',
    archetype: 'ステロ＋まきびし＋毒菱・多層設置',
    concept: 'チソウリュウ＆シロガネヅル＆アキツユで罠を重ね、鉢巻カゲガタナとチョッキボルチェンヒメイカヅチ、マルスケ羽休めウンリュウで削り切る。',
    sprite: 'oldman',
    bgm: 'champion_battle',
    rating: 1840,
    intro: 'あしもと に なんじゅう も わな を しかけたぞ！ こうたい する たび に けずれるわい！',
    lose: 'わな を ものとも せず せめきるとは…… わかい ちから じゃな！',
    team: [
      M('lead', 'chisouryuu', 'rough_skin', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'hibiware_no_chi', 'ooyure', 'hitoyasumi']),
      M('wall', 'shiroganezuru', 'iron_barbs', 'heavy_boots', 'わんぱく', 'HB', ['kachikochi_body', 'dosshiri_press', 'hane_tatamu', 'ukiishi_wana']),
      M('lead', 'akitsuyu', 'frost_venom', 'endure_sash', 'おくびょう', 'CS', ['doku_togemaki', 'bugaku_no_mai', 'suigin_shower', 'oonami_zabun']),
      M('breaker', 'kagegatana', 'technician', 'one_band', 'ようき', 'AS', ['hagane_dekopin', 'dashinuki_attack', 'mochimono_otoshi', 'tetsudaku_yari']),
      M('pivot', 'himeikazuchi', 'volt_absorb', 'battle_vest', 'ひかえめ', 'HC', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
      M('wall', 'unryu', 'marvel_scale', 'moss', 'ずぶとい', 'HB', ['hane_tatamu', 'hibikiwataru_koe', 'shibire_nami', 'inazuma_gaeri']),
    ],
  },

  // 28. スカーフトリック＆アンコール起点ハメ
  {
    id: 'tactic_trick_encore_lock',
    cls: 'さくせん けんきゅうか',
    name: 'マヤ',
    archetype: 'スカーフトリック＆アンコ起点ハメ',
    concept: 'トリックやアンコールで相手の技を縛り、半減実マルスケ龍舞スナハヤテ・弱保ギンヒメ・残飯瞑想ナギウタの無償積みを決める。',
    sprite: 'ace_f',
    bgm: 'leader_battle',
    rating: 1810,
    intro: 'わざ を 1つ に しばって、 その すき に つみあげるわ！',
    lose: 'しばられる まえ に うちぬかれちゃった…… つよいのね！',
    team: [
      M('pivot', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'torikaekko', 'sutezerifu']),
      M('pivot', 'harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['shibire_nami', 'mouichido', 'tsukiakari_hou', 'hane_tatamu']),
      M('lead', 'kagurabi', 'magic_guard', 'endure_sash', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'mouichido', 'yurameku_hidama']),
      M('sweeper', 'sunahayate', 'multiscale', 'resist_ice', 'いじっぱり', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'hayate_gotoku']),
      M('sweeper', 'ginhime', 'iron_core', 'weakness_policy', 'ようき', 'AS', ['isami_mai', 'tetsudaku_yari', 'otenba_rush', 'tsukiyo_iyashi']),
      M('wall', 'nagiuta', 'regenerator', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'tsukiakari_hou', 'tsukiyo_iyashi', 'kururin_turn']),
    ],
  },

  // 29. おいはらいカード＆半減実カウンター積み
  {
    id: 'tactic_redcard_setup',
    cls: 'カウンター めいじん',
    name: 'テツオ',
    archetype: 'おいはらいカード＆半減実カウンター',
    concept: 'おいはらいカードモチヒメで相手の積みエースを強制退場させ、半減実や弱保を盾に龍舞スナハヤテ・チソウリュウ・スカーフシンカイオウで逆転する。',
    sprite: 'oldman',
    bgm: 'leader_battle',
    rating: 1810,
    intro: 'じゃくてん を ついた つもり か？ それが わな なのさ！',
    lose: 'はんげん の み まで よみきるとは…… たいしたものだ！',
    team: [
      M('wall', 'mochihime', 'natural_cure', 'red_card', 'ずぶとい', 'HB', ['hitoyasumi', 'oozora_nage', 'shibire_nami', 'moudoku_shizuku']),
      M('sweeper', 'sunahayate', 'multiscale', 'resist_ice', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayate_gotoku', 'hane_tatamu']),
      M('breaker', 'chisouryuu', 'chisou_no_yoroi', 'weakness_policy', 'いじっぱり', 'HA', ['ten_ni_noboru_mai', 'dansou_zure', 'ooyure', 'dosshiri_press']),
      M('sweeper', 'shinkaiou', 'intimidate', 'one_scarf', 'ようき', 'AS', ['mizukiri_yaiba', 'mochimono_otoshi', 'hyouga_otoshi', 'kururin_turn']),
      M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'homura_ibuki']),
      M('wall', 'fuyugane', 'iron_core', 'spike_helmet', 'いじっぱり', 'HA', ['tetsudaku_yari', 'subayai_tsurara', 'ooyure', 'hitoyasumi']),
    ],
  },

  // 30. 偽装スイッチトリル（高速4＋トリル2）
  {
    id: 'tactic_switch_tr_offense',
    cls: 'マスターランカー',
    name: 'ウララ',
    archetype: '偽装スイッチトリル（高速×鈍足2軸）',
    concept: '高速対面に見せかけてイチマツ＆セキヒメのスイッチトリルを忍ばせ、鉢巻マツリュウ＆チョッキコケヤマで切り返す変幻構築。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1840,
    intro: 'はやく せめる か、 おそく ひっくりかえす か…… どっち だと おもう？',
    lose: '2つ の じく に どっち も たいおう されたわ…… すごい！',
    team: [
      M('lead', 'ichimatsu', 'magic_guard', 'mental_herb', 'ずぶとい', 'HB', ['sakasama_heya', 'obake_dama', 'tsukiakari_hou', 'tsukiyo_iyashi']),
      M('lead', 'sekihime', 'sturdy', 'spike_helmet', 'わんぱく', 'HB', ['sakasama_heya', 'sutezerifu', 'ukiishi_wana', 'ishibotoke_noroi']),
      M('breaker', 'matsuryu_mihate', 'overcoat', 'one_band', 'ゆうかん', 'HA', ['yuki_oroshi', 'ryuu_tosshin', 'ooyure', 'subayai_tsurara']),
      M('wall', 'kokeyama', 'thick_fat', 'battle_vest', 'ゆうかん', 'HA', ['taiboku_otoshi', 'ooyure', 'dosshiri_press', 'okure_uchi']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
      M('sweeper', 'oboromusha', 'mold_breaker', 'endure_sash', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'isami_mai']),
    ],
  },

  // 31. おいかぜ（そよかぜマーチ）＆しるべいし超高速制圧
  {
    id: 'tactic_tailwind_hyper',
    cls: 'かぜ の せんじゅつか',
    name: 'ソヨギ',
    archetype: 'そよかぜ＆しるべいし中速重火力制圧',
    concept: 'かたがわりハルカゼのそよかぜマーチ＋色眼鏡コハクオウのしるべいしから、鉢巻チソウリュウ・眼鏡エンリュウ・チョッキオボロムシャを上から通す。',
    sprite: 'ace_f',
    bgm: 'leader_battle',
    rating: 1790,
    intro: 'おいかぜ に のった じゅうかりょく は、 だれにも とめられないわよ！',
    lose: 'かぜ の ターン を かぞえきられたわ…… みごとね！',
    team: [
      M('lead', 'harukaze', 'first_guard', 'heavy_boots', 'おくびょう', 'CS', ['soyokaze_march', 'tsukiakari_hou', 'ookaze_uzu', 'hane_tatamu']),
      M('lead', 'kohakuou', 'tinted_lens', 'endure_sash', 'ようき', 'AS', ['shirube_ishi', 'inochigake_zutsuki', 'ookabuto_zuki', 'hirahira_gaeri']),
      M('breaker', 'jaodori', 'technician', 'power_orb', 'いじっぱり', 'HA', ['bikkuri_pachin', 'hayate_gotoku', 'dosshiri_press', 'kaen_kobushi']),
      M('breaker', 'chisouryuu', 'chisou_no_yoroi', 'one_band', 'いじっぱり', 'HA', ['dansou_zure', 'ooyure', 'kanazuchi_uchi', 'inochigake_zutsuki']),
      M('breaker', 'enryuu', 'first_guard', 'one_glasses', 'ひかえめ', 'CS', ['hoshifuru_ryuu', 'kazan_ikari', 'ryuu_todoroki', 'yuge_bakuhatsu']),
      M('pivot', 'oboromusha', 'inner_focus', 'battle_vest', 'いじっぱり', 'HA', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'mochimono_otoshi']),
    ],
  },

  // 32. 電磁波・眠り粉・捨て台詞コントロール
  {
    id: 'tactic_status_parafusion',
    cls: 'かげ の さくし',
    name: 'シオン',
    archetype: '電磁波・眠り粉×マルスケ瞑想コントロール',
    concept: 'HBブーツ電磁波アンコヒメイカヅチ＆眠り粉シマクジラ＆さびつき捨て台詞カゲガタナで盤面を制し、マルスケ瞑想シオカゼで詰ませる。',
    sprite: 'ace_m',
    bgm: 'leader_battle',
    rating: 1760,
    intro: 'しびれ て ねむって、 うごけなく なった ところ を つみきる さ。',
    lose: 'じょうたい いじょう を ものとも せず せめて くるか……！',
    team: [
      M('pivot', 'himeikazuchi', 'volt_absorb', 'heavy_boots', 'ずぶとい', 'HB', ['shibire_nami', 'tsukiyo_iyashi', 'mouichido', 'inazuma_gaeri']),
      M('wall', 'shimakujira', 'regenerator', 'spike_helmet', 'ずぶとい', 'HB', ['nenne_kona', 'kururin_turn', 'suiryuu_hou', 'kusabana_arashi']),
      M('pivot', 'kagegatana', 'rust_coat', 'moss', 'わんぱく', 'HB', ['sutezerifu', 'mochimono_otoshi', 'hagane_dekopin', 'dosshiri_press']),
      M('sweeper', 'shiokaze', 'multiscale', 'covert_cloak', 'ずぶとい', 'HB', ['fukai_kokyuu', 'hane_tatamu', 'ryuu_todoroki', 'uminari_ikari']),
      M('sweeper', 'kenkadako', 'aerilate', 'clear_amulet', 'ようき', 'AS', ['isami_mai', 'hayate_gotoku', 'zenryoku_randa', 'mochimono_otoshi']),
      M('breaker', 'hibanagiri', 'flash_fire', 'one_band', 'ようき', 'AS', ['hidaruma_tackle', 'hagane_dekopin', 'mochimono_otoshi', 'tetsukabuto_zutsuki']),
    ],
  },

  // ====================================================================
  // C. 天候＆フィールド新軸・2天候スイッチ（6構築 / R1800–1860）
  // ====================================================================

  // 33. 晴れ×砂 2天候スイッチ偽装
  {
    id: 'weather_dual_sun_sand',
    cls: 'てんこう マスター',
    name: 'サハラ',
    archetype: '晴れ×砂 2天候スイッチ偽装',
    concept: 'エンザンの晴れとハニワオウの砂を相手に合わせて切り替え、すなかきスナハヤテ・眼鏡ナツボシ・スカーフカグラビを再生力シマクジラで支える2天候スイッチ。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1860,
    intro: 'たいよう と すなあらし、 ふたつ の てんき を じざい に あやつる ぜ！',
    lose: 'ふたつの てんこう を まとめて おさえられる とは……！',
    team: [
      M('weather', 'enzan', 'drought', 'battle_vest', 'いじっぱり', 'HA', ['hidaruma_tackle', 'ooyure', 'togari_iwa', 'kaen_kobushi']),
      M('weather', 'haniwaou', 'sand_stream', 'sunadokei_rock', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'dosshiri_press', 'hitoyasumi']),
      M('sweeper', 'sunahayate', 'sand_rush', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'togari_iwa']),
      M('sweeper', 'kagurabi', 'competitive', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'torikaekko']),
      M('breaker', 'natsuboshi', 'star_charge', 'one_glasses', 'おくびょう', 'CS', ['kazan_ikari', 'raika_no_tsuchi', 'inazuma_gaeri', 'touki_hadou']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'kusabana_arashi', 'kururin_turn', 'hitoyasumi']),
    ],
  },

  // 34. 脱出雨×すいすい眼鏡シオカゼ＆必中雷
  {
    id: 'weather_rain_multiscale',
    cls: 'てんこう マスター',
    name: 'シズメ',
    archetype: '脱出雨×眼鏡シオカゼ＆みずけむりスイリュウ',
    concept: '脱出ボタンライウンから眼鏡すいすいシオカゼと必中雷ヒメイカヅチを即展開し、みずけむりHBスイリュウ＆テクニシャンヒバサミで支える。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1850,
    intro: 'あめ が ふった しゅんかん、 もう わたしたち の ターン よ！',
    lose: 'あめ の もうこう を しのぎきった のね…… すばらしい！',
    team: [
      M('weather', 'raiun', 'drizzle', 'eject_button', 'ずぶとい', 'HB', ['inazuma_gaeri', 'sutezerifu', 'ooikazuchi', 'hane_tatamu']),
      M('sweeper', 'shiokaze', 'swift_swim', 'one_glasses', 'おくびょう', 'CS', ['suiryuu_hou', 'ryuu_todoroki', 'uminari_ikari', 'reiki_beam']),
      M('wall', 'suiryuu', 'steam_veil', 'spike_helmet', 'ずぶとい', 'HB', ['amagomori', 'kururin_turn', 'ryuu_todoroki', 'yuge_bakuhatsu']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'power_orb', 'おくびょう', 'CS', ['ooikazuchi', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
      M('pivot', 'hibasami', 'technician', 'battle_vest', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'chikara_kagiri']),
      M('wall', 'tsuchihime', 'regenerator', 'moss', 'いじっぱり', 'HA', ['ooyure', 'otenba_rush', 'hyouga_otoshi', 'ukiishi_wana']),
    ],
  },

  // 35. 両壁雪×ちからもち鉢巻ネブクロ＆鉄壁フユガネ
  {
    id: 'weather_snow_veil_offense',
    cls: 'ひょうせつ の せんじゅつか',
    name: 'フブキ',
    archetype: '両壁雪×鉢巻ネブクロ＆鉄壁フユガネ',
    concept: 'ギンセツの雪＋両壁から、雪で防御1.5倍になった鉄壁フユガネ＆ちからもち鉢巻神速ネブクロ＆スカーフヨミアカリで押し切る雪ビート。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1830,
    intro: 'ゆき と かべ で ぼうぎょ は かんぺき！ こおり の いちげき を くらえ！',
    lose: 'ゆき の まもり を つきぬける とは…… あっぱれね！',
    team: [
      M('weather', 'ginsetsu', 'snow_warning', 'long_clay', 'おくびょう', 'CS', ['kagami_tobari', 'nijiiro_tobari', 'yuki_ooarashi', 'kururin_turn']),
      M('wall', 'fuyugane', 'iron_core', 'moss', 'わんぱく', 'HB', ['satetsu_no_yoroi', 'dosshiri_press', 'subayai_tsurara', 'hitoyasumi']),
      M('breaker', 'nebukuro_mihate', 'huge_power', 'one_band', 'いじっぱり', 'HA', ['hayate_gotoku', 'hyouga_otoshi', 'subayai_tsurara', 'dosshiri_press']),
      M('sweeper', 'yomiakari_mihate', 'snow_warning', 'one_scarf', 'おくびょう', 'CS', ['yuki_ooarashi', 'obake_dama', 'reiki_beam', 'sutezerifu']),
      M('pivot', 'arashiwashi', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['sakamaku_taki', 'hayabusa_otoshi', 'ooyure', 'kururin_turn']),
      M('sweeper', 'kagurabi', 'magic_guard', 'power_orb', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'homura_ibuki']),
    ],
  },

  // 36. ミストフィールド状態異常拒否×マルスケトコワカ積み
  {
    id: 'terrain_misty_setup',
    cls: 'にわ の けんじゃ',
    name: 'カスミ',
    archetype: 'ミスト状態異常拒否×マルスケトコワカ積み',
    concept: '脱出ボタンワタヒメのミストフィールドで鬼火・電磁波・毒を完全シャットアウトし、弱保マルスケトコワカ・龍舞シンカイオウ・鉄壁カガミモリで全抜き。',
    sprite: 'ace_f',
    bgm: 'leader_battle',
    rating: 1820,
    intro: 'きり の にわ では おにび も どく も きかない わ！ そのまま つみあげる のみ！',
    lose: 'にわ の じかん を たくみ に いなされた わね……！',
    team: [
      M('lead', 'watahime', 'misty_surge', 'eject_button', 'ずぶとい', 'HB', ['tsukiakari_hou', 'kagami_tobari', 'nijiiro_tobari', 'tsukiyo_iyashi']),
      M('sweeper', 'tokowaka', 'multiscale', 'weakness_policy', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ryuu_tosshin', 'uraomote_giri', 'hitoyasumi']),
      M('sweeper', 'shinkaiou', 'strong_jaw', 'power_orb', 'ようき', 'AS', ['ten_ni_noboru_mai', 'uzushio_kiba', 'garigari_kajiri', 'hyouga_otoshi']),
      M('wall', 'kagamimori', 'clear_body', 'moss', 'わんぱく', 'HB', ['kachikochi_body', 'dosshiri_press', 'tetsukabuto_zutsuki', 'tsukiyo_iyashi']),
      M('breaker', 'hoshiyomi', 'tensoku', 'one_glasses', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'yakiharai', 'kokoro_oonami']),
      M('pivot', 'ryuuken', 'dual_craft', 'battle_vest', 'むじゃき', 'AS', ['zenryoku_randa', 'ryuu_tosshin', 'uraomote_giri', 'shinkuu_no_ya']),
    ],
  },

  // 37. エレキフィールド超火力ボルチェン
  {
    id: 'terrain_electric_volt',
    cls: 'でんげき せんじゅつか',
    name: 'ライゾウ',
    archetype: 'エレキフィールド超火力ボルチェン',
    concept: 'エレキメイカーナリダイコ＋スカーフライチエ＋二刀の舞ナツボシ＋眼鏡かちきヒメイカヅチで地面を誘い、ミナソコ＆鉢巻スナハヤテで刈る。',
    sprite: 'ace_m',
    bgm: 'leader_battle',
    rating: 1810,
    intro: 'エレキ の にわ で はねあがった でんげき、 うけきれる かな！？',
    lose: 'でんげき の ループ を とめられた…… しびれる しょうぶ だ！',
    team: [
      M('lead', 'naridaiko', 'electric_surge', 'battle_vest', 'ゆうかん', 'HA', ['raikou_tosshin', 'ooyure', 'inazuma_gaeri', 'shunkan_jab']),
      M('sweeper', 'raichie', 'star_charge', 'one_scarf', 'おくびょう', 'CS', ['inazuma_gaeri', 'raika_no_tsuchi', 'fushigina_katamari', 'torikaekko']),
      M('sweeper', 'natsuboshi', 'dual_craft', 'power_orb', 'むじゃき', 'CS', ['nitou_no_mai', 'raika_no_tsuchi', 'hidaruma_tackle', 'uraomote_giri']),
      M('breaker', 'himeikazuchi', 'competitive', 'one_glasses', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
      M('wall', 'minasoko', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'kururin_turn', 'mizukiri_yaiba']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
    ],
  },

  // 38. グラスフィールド超回復重サイクル
  {
    id: 'terrain_grassy_bulky',
    cls: 'もりの まもりて',
    name: 'ミドリ',
    archetype: 'グラスフィールド超回復×鉢巻コケヤマ',
    concept: 'グラスメイカー捨て台詞ニシキモリから、地震半減＋毎ターン回復を受ける鉄壁イバラガネ・鉢巻コケヤマ・もらいびヒバサミをスカーフスイリュウで支える。',
    sprite: 'ace_f',
    bgm: 'leader_battle',
    rating: 1810,
    intro: 'みどり の にわ が みんな を いやし、 くさ の かりょく を たかめる のよ！',
    lose: 'にわ の まもり を やぶられた わ…… すごい ちから ね！',
    team: [
      M('lead', 'nishikimori', 'grassy_surge', 'niwa_stake', 'いじっぱり', 'HA', ['taiboku_otoshi', 'sutezerifu', 'ooyure', 'tsukiyo_iyashi']),
      M('wall', 'ibaragane', 'deep_root', 'moss', 'わんぱく', 'HB', ['satetsu_no_yoroi', 'dosshiri_press', 'suitori_tane', 'taiboku_otoshi']),
      M('breaker', 'kokeyama', 'thick_fat', 'one_band', 'いじっぱり', 'HA', ['taiboku_otoshi', 'ooyure', 'dosshiri_press', 'hayate_gotoku']),
      M('sweeper', 'suiryuu', 'first_guard', 'one_scarf', 'おくびょう', 'CS', ['suiryuu_hou', 'ryuu_todoroki', 'reiki_beam', 'kururin_turn']),
      M('breaker', 'kageryuu', 'levitate', 'one_glasses', 'おくびょう', 'CS', ['ryuu_todoroki', 'obake_dama', 'shakunetsu_hou', 'sutezerifu']),
      M('wall', 'hibasami', 'flash_fire', 'spike_helmet', 'わんぱく', 'HB', ['hane_tatamu', 'hirahira_gaeri', 'mochimono_otoshi', 'hagane_dekopin']),
    ],
  },

  // ====================================================================
  // D. 未開拓強豪エース＆中堅〜上位ランク帯の多様化（6構築 / R1620–1850）
  // ====================================================================

  // 39. 色眼鏡コハクオウ×かたがわりトコワカ破壊サイクル
  {
    id: 'ace_kohakuou_tinted',
    cls: 'マスターランカー',
    name: 'コハク',
    archetype: '色眼鏡コハクオウ×鉢巻もろは破壊',
    concept: '半減を等倍にする色眼鏡鉢巻コハクオウの超高火力もろは＆とんぼを軸に、かたがわりチョッキトコワカ・眼鏡ナギウタ・襷剣舞ツチヒメで攻める。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1840,
    intro: 'はんげん で うける つもり か？ いろめがね の まえ じゃ いみ が ない ぜ！',
    lose: 'いろめがね の いちげき を かわしきる とは…… おみごと！',
    team: [
      M('breaker', 'kohakuou', 'tinted_lens', 'one_band', 'ようき', 'AS', ['inochigake_zutsuki', 'ookabuto_zuki', 'hirahira_gaeri', 'togari_iwa']),
      M('pivot', 'tokowaka', 'first_guard', 'battle_vest', 'ひかえめ', 'HC', ['ryuu_todoroki', 'inazuma_gaeri', 'yakiharai', 'uraomote_giri']),
      M('breaker', 'nagiuta', 'regenerator', 'one_glasses', 'ひかえめ', 'HC', ['uminari_ikari', 'tsukiakari_hou', 'reiki_beam', 'kururin_turn']),
      M('wall', 'shiroganezuru', 'iron_barbs', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'hayabusa_otoshi', 'kanazuchi_uchi', 'hane_tatamu']),
      M('sweeper', 'kagurabi', 'competitive', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'torikaekko']),
      M('sweeper', 'tsuchihime', 'tough_claws', 'endure_sash', 'ようき', 'AS', ['isami_mai', 'ooyure', 'otenba_rush', 'kaen_kobushi']),
    ],
  },

  // 40. しもやけぶがくのまいアキツユ×鋼竜サイクル
  {
    id: 'ace_akitsuyu_dance',
    cls: 'マスターランカー',
    name: 'ツユキ',
    archetype: 'しもやけ舞アキツユ×威嚇スカーフヤミリュウ',
    concept: '鋼を貫くしもやけ珠ぶがくのまいアキツユを主軸に、HBゴツメ鉄壁リュウガネ・威嚇スカーフヤミリュウ・眼鏡ハルカゼ・隠密モチヒメで固める。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1850,
    intro: 'しずか に まって、 はがね も こおり も まとめて つらぬく わ！',
    lose: 'ぶがく の まい を とめられた わね…… すばらしい わ！',
    team: [
      M('sweeper', 'akitsuyu', 'frost_venom', 'power_orb', 'おくびょう', 'CS', ['bugaku_no_mai', 'suigin_shower', 'oonami_zabun', 'reiki_beam']),
      M('wall', 'ryuugane', 'rust_coat', 'spike_helmet', 'わんぱく', 'HB', ['kachikochi_body', 'dosshiri_press', 'suigin_shower', 'ryuu_todoroki']),
      M('wall', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'ooyure', 'subayai_tsurara']),
      M('pivot', 'yamiryu', 'intimidate', 'one_scarf', 'ようき', 'AS', ['ryuu_tosshin', 'mochimono_otoshi', 'sutezerifu', 'tetsukabuto_zutsuki']),
      M('breaker', 'harukaze', 'first_guard', 'one_glasses', 'おくびょう', 'CS', ['tsukiakari_hou', 'ookaze_uzu', 'kokoro_oonami', 'hoshi_no_kakera']),
      M('wall', 'mochihime', 'natural_cure', 'covert_cloak', 'ずぶとい', 'HB', ['hitoyasumi', 'moudoku_shizuku', 'anshin_kane', 'yumeiro_hikari']),
    ],
  },

  // 41. 頑丈顎スカーフシンカイオウ×高速対面展開
  {
    id: 'ace_shinkaiou_jaw',
    cls: 'マスターランカー',
    name: 'ワダツミ',
    archetype: '頑丈顎スカーフシンカイオウ×高速対面',
    concept: '威嚇読みを裏切る頑丈顎スカーフシンカイオウの噛み砕く＆渦潮牙で奇襲し、珠ケンカダコ・襷剣舞ヒバナギリ・浮遊ホシリュウで畳みかける。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1830,
    intro: 'しんかい の きば は にがさない ぜ！ いっきに かみくだいて やる！',
    lose: 'きば の まえ に たじろがない とは…… いい しょうぶ だった！',
    team: [
      M('sweeper', 'shinkaiou', 'strong_jaw', 'one_scarf', 'ようき', 'AS', ['garigari_kajiri', 'uzushio_kiba', 'hyouga_otoshi', 'kururin_turn']),
      M('sweeper', 'kenkadako', 'aerilate', 'power_orb', 'ようき', 'AS', ['bikkuri_pachin', 'hayate_gotoku', 'zenryoku_randa', 'mochimono_otoshi']),
      M('sweeper', 'hibanagiri', 'flash_fire', 'endure_sash', 'ようき', 'AS', ['isami_mai', 'hidaruma_tackle', 'hagane_dekopin', 'mochimono_otoshi']),
      M('sweeper', 'hoshiryu', 'levitate', 'clear_amulet', 'おくびょう', 'CS', ['fukai_kokyuu', 'ryuu_todoroki', 'fushigina_katamari', 'hitoyasumi']),
      M('pivot', 'minasoko', 'regenerator', 'battle_vest', 'いじっぱり', 'HA', ['ooyure', 'mizukiri_yaiba', 'kururin_turn', 'hyouga_otoshi']),
      M('sweeper', 'unryu', 'pixilate', 'weakness_policy', 'ようき', 'AS', ['ten_ni_noboru_mai', 'masshigura', 'ryuu_tosshin', 'hane_tatamu']),
    ],
  },

  // 42. ゴールド帯・王道タイプ補完スタン
  {
    id: 'mid_gold_standard',
    cls: 'ゴールドランカー',
    name: 'ハルト',
    archetype: '王道タイプ補完・攻防バランス',
    concept: '炎・水・地面・電気・鋼・竜をバランスよく並べ、かたがわりスイリュウ・鉢巻ヒバナギリ・マルスケシオカゼで堅実に戦う中堅スタン。',
    sprite: 'ace_m',
    bgm: 'leader_battle',
    rating: 1680,
    intro: 'タイプ ほかん は ばっちり だ！ しょうめん から いどませて もらうぜ！',
    lose: 'タイプ ほかん の うえ を いかれたか…… いい べんきょう に なった！',
    team: [
      M('pivot', 'suiryuu', 'first_guard', 'battle_vest', 'ひかえめ', 'HC', ['suiryuu_hou', 'ryuu_todoroki', 'reiki_beam', 'kururin_turn']),
      M('breaker', 'hibanagiri', 'flash_fire', 'one_band', 'ようき', 'AS', ['hidaruma_tackle', 'tetsukabuto_zutsuki', 'hagane_dekopin', 'mochimono_otoshi']),
      M('wall', 'tsuchihime', 'regenerator', 'moss', 'いじっぱり', 'HA', ['ooyure', 'otenba_rush', 'tsukiyo_iyashi', 'ukiishi_wana']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'power_orb', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
      M('sweeper', 'kagegatana', 'technician', 'clear_amulet', 'ようき', 'AS', ['hagane_dekopin', 'dashinuki_attack', 'mochimono_otoshi', 'tetsudaku_yari']),
      M('wall', 'shiokaze', 'multiscale', 'heavy_boots', 'ひかえめ', 'HC', ['ryuu_todoroki', 'uminari_ikari', 'hane_tatamu', 'kururin_turn']),
    ],
  },

  // 43. シルバー帯・明快対面ビート
  {
    id: 'mid_silver_offense',
    cls: 'シルバーランカー',
    name: 'コタロウ',
    archetype: '明快対面・積み＆スカーフビート',
    concept: '分かりやすく強い積みエースとスカーフ枠を組み合わせ、初戦の力試しにも最適な対面ビート構築。',
    sprite: 'ace_m',
    bgm: 'leader_battle',
    rating: 1620,
    intro: 'おれ の じまん の エース たち で まっすぐ しょうぶ だ！',
    lose: 'つよい なあ！ もっと たちまわり を みがかない と！',
    team: [
      M('sweeper', 'arashiwashi', 'lightning_rod', 'clear_amulet', 'ようき', 'AS', ['ten_ni_noboru_mai', 'sakamaku_taki', 'hayabusa_otoshi', 'ooyure']),
      M('sweeper', 'ryuuken', 'bold_stance', 'endure_sash', 'ようき', 'AS', ['isami_mai', 'zenryoku_randa', 'ryuu_tosshin', 'shunkan_jab']),
      M('sweeper', 'kagariga', 'star_charge', 'power_orb', 'おくびょう', 'CS', ['habataki_mai', 'homura_ibuki', 'bunbun_chorus', 'kagerou_yurashi']),
      M('wall', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'ooyure', 'subayai_tsurara']),
      M('sweeper', 'oboromusha', 'justified', 'one_scarf', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'shinobiyori']),
      M('pivot', 'mizutomoshi', 'levitate', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'yurameku_hidama', 'inazuma_gaeri', 'reiki_beam']),
    ],
  },

  // 44. マスター帯・王道受け攻めサイクル
  {
    id: 'mid_silver_cycle',
    cls: 'マスターランカー',
    name: 'アオイ',
    archetype: '王道受け攻め・シマクジラ鉄壁サイクル',
    concept: 'シマクジラ＆鉄壁リュウガネの受けに、スナハヤテ・襷カグラビ・ナギウタ・ブーツヒバサミの環境定番を添えた完成度の高い王道サイクル。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1880,
    intro: 'まもり ながら チャンス を まつ の が わたし の スタイル よ！',
    lose: 'サイクル の くずしかた、 とっても うまかったわ！',
    team: [
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'kusabana_arashi', 'kururin_turn', 'hitoyasumi']),
      M('wall', 'ryuugane', 'iron_core', 'spike_helmet', 'わんぱく', 'HB', ['kachikochi_body', 'dosshiri_press', 'suigin_shower', 'ryuu_todoroki']),
      M('wall', 'nagiuta', 'sumikae', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'tsukiakari_hou', 'reiki_beam', 'shizuku_uchi']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'kagurabi', 'magic_guard', 'endure_sash', 'おくびょう', 'CS', ['hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou', 'homura_ibuki']),
      M('pivot', 'hibasami', 'flash_fire', 'heavy_boots', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'hane_tatamu']),
    ],
  },

  // ====================================================================
  // E. 対環境トップ専用アンチメタ構築（8構築 / R1890–1940）
  // ====================================================================

  // 45. 対シマクジラ・高耐久サイクル粉砕（挑発×毒氷＆色眼鏡）
  {
    id: 'anti_cycle_taunt_breaker',
    cls: 'メタハンター',
    name: 'クオン',
    archetype: '対高耐久サイクル粉砕（挑発×しもやけ×色眼鏡）',
    concept: 'シマクジラ・ナギウタ・リュウガネ・モチヒメの上位受けサイクルを、しもやけアキツユ・色眼鏡鉢巻コハクオウ・挑発はたき型破りオボロムシャ・眼鏡ヒメイカヅチで粉砕する。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1930,
    intro: 'かたい サイクル も、 くずし に とっか した 6ひき の まえ じゃ もろい ぜ！',
    lose: 'サイクル ぶれいく を しのぎきる とは…… ほんもの だ！',
    team: [
      M('sweeper', 'akitsuyu', 'frost_venom', 'power_orb', 'おくびょう', 'CS', ['bugaku_no_mai', 'suigin_shower', 'reiki_beam', 'oonami_zabun']),
      M('breaker', 'kohakuou', 'tinted_lens', 'one_band', 'ようき', 'AS', ['inochigake_zutsuki', 'ookabuto_zuki', 'hirahira_gaeri', 'togari_iwa']),
      M('breaker', 'oboromusha', 'mold_breaker', 'endure_sash', 'ようき', 'AS', ['akkanbee', 'mochimono_otoshi', 'zenryoku_randa', 'urameshi_konbou']),
      M('breaker', 'himeikazuchi', 'competitive', 'one_glasses', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
      M('wall', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsudaku_yari', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
      M('pivot', 'hibasami', 'flash_fire', 'spike_helmet', 'わんぱく', 'HB', ['hane_tatamu', 'mochimono_otoshi', 'hirahira_gaeri', 'hagane_dekopin']),
    ],
  },

  // 46. 対BIG6＆王道スタン・逆張り型誤認メタ
  {
    id: 'anti_big6_mirror_trap',
    cls: 'グランドマスター',
    name: 'レイジ',
    archetype: '対BIG6逆張りメタ（風船リュウガネ×半減実ヒバサミ）',
    concept: 'BIG6常連のスナハヤテ・ツチヒメを風船鉄壁リュウガネで完封し、カグラビの炎技をひよけのみ剣舞ヒバサミで返り討ちにする上位スタンキラー。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1940,
    intro: 'おうどう スタン の 6ひき、 ぜんぶ メタりきって あるぜ！',
    lose: 'メタ の うら を かかれたか…… すごい よみ だ！',
    team: [
      M('wall', 'ryuugane', 'iron_core', 'air_balloon', 'ずぶとい', 'HB', ['kachikochi_body', 'dosshiri_press', 'suigin_shower', 'ryuu_todoroki']),
      M('sweeper', 'hibasami', 'technician', 'resist_fire', 'いじっぱり', 'HA', ['isami_mai', 'hagane_dekopin', 'mochimono_otoshi', 'hirahira_gaeri']),
      M('breaker', 'oboromusha', 'mold_breaker', 'one_band', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'mochimono_otoshi']),
      M('sweeper', 'kagurabi', 'star_charge', 'covert_cloak', 'おくびょう', 'CS', ['fukai_kokyuu', 'tsukiyo_iyashi', 'tsukiakari_hou', 'obake_dama']),
      M('sweeper', 'shinkaiou', 'strong_jaw', 'one_scarf', 'ようき', 'AS', ['garigari_kajiri', 'uzushio_kiba', 'hyouga_otoshi', 'kururin_turn']),
      M('pivot', 'nagiuta', 'regenerator', 'battle_vest', 'ひかえめ', 'HC', ['oonami_zabun', 'tsukiakari_hou', 'reiki_beam', 'kururin_turn']),
    ],
  },

  // 47. 対多層設置＆壁積み・かざむきがえしカウンター
  {
    id: 'anti_hazard_court_change',
    cls: 'メタハンター',
    name: 'フウジン',
    archetype: '対設置＆壁・かざむきがえしカウンター',
    concept: '勝率上位の多層設置・両壁構築を、かざむきがえし（コートチェンジ）搭載のハルカゼ＆ホシリュウで丸ごと奪い返し、厚底ブーツ組で押し切るメタ構築。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1910,
    intro: 'せっち も かべ も、 ぜんぶ そっくり そのまま おかえし するわ！',
    lose: 'かざむき を よみきられた か…… あっぱれね！',
    team: [
      M('pivot', 'harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['kazamuki_gaeshi', 'tsukiakari_hou', 'ookaze_uzu', 'hane_tatamu']),
      M('sweeper', 'hoshiryu', 'levitate', 'one_scarf', 'おくびょう', 'CS', ['kazamuki_gaeshi', 'ryuu_todoroki', 'fushigina_katamari', 'torikaekko']),
      M('sweeper', 'sunahayate', 'multiscale', 'clear_amulet', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayate_gotoku', 'hane_tatamu']),
      M('pivot', 'yugedori', 'steam_veil', 'moss', 'おくびょう', 'CS', ['kazamuki_gaeshi', 'yuge_bakuhatsu', 'hane_tatamu', 'kururin_turn']),
      M('sweeper', 'kagariga', 'star_charge', 'power_orb', 'おくびょう', 'CS', ['habataki_mai', 'homura_ibuki', 'bunbun_chorus', 'kagerou_yurashi']),
      M('breaker', 'oboromusha', 'mold_breaker', 'endure_sash', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'shinobiyori', 'mochimono_otoshi']),
    ],
  },

  // 48. 対カグラビ・ウンリュウ・ナギウタ「鋼毒フェアリーハンター」
  {
    id: 'anti_fairy_dragon_steel',
    cls: 'メタハンター',
    name: 'ハガネ',
    archetype: '対妖龍メタ・鋼毒フェアリーハンター',
    concept: '使用率最上位のカグラビ・ナギウタ・ウンリュウ・ヒメイカヅチ・スナハヤテを、鉢巻フユガネ・チョッキアカガネ・しもやけアキツユ・スカーフヒバナギリで徹底狩り。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1920,
    intro: 'フェアリー も ドラゴン も、 はがね と どく の まえ じゃ むりょく だ！',
    lose: 'はがね ぐんだん を やぶる とは…… つよいな！',
    team: [
      M('breaker', 'fuyugane', 'iron_core', 'one_band', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'subayai_tsurara', 'ooyure']),
      M('wall', 'akagane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsudaku_yari', 'hidaruma_tackle', 'ooyure', 'hagane_dekopin']),
      M('sweeper', 'akitsuyu', 'frost_venom', 'power_orb', 'おくびょう', 'CS', ['bugaku_no_mai', 'suigin_shower', 'reiki_beam', 'oonami_zabun']),
      M('breaker', 'ryuugane', 'iron_core', 'air_balloon', 'おくびょう', 'CS', ['hoshifuru_ryuu', 'giniro_beam', 'suna_kaminari', 'inazuma_gaeri']),
      M('sweeper', 'hibanagiri', 'flash_fire', 'one_scarf', 'ようき', 'AS', ['hidaruma_tackle', 'tetsukabuto_zutsuki', 'mochimono_otoshi', 'hagane_dekopin']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['oonami_zabun', 'kusabana_arashi', 'kururin_turn', 'suitori_tane']),
    ],
  },

  // 49. 対再生力＆受けループ「はたき＋トリック＋クリアスモッグ崩し」
  {
    id: 'anti_regen_knock_stallbreak',
    cls: 'ブレイク マスター',
    name: 'キリコ',
    archetype: '対受けループ特化・はたき＆トリック崩し',
    concept: '再生力＆受けループの要である道具と積み技を、はたきカゲガタナ・スカーフトリックホシヨミ・眼鏡トリックカグラビ・クリアスモッグアキツユで徹底破壊する。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1910,
    intro: 'もちもの を はたいて、 トリック で しばれば、 うけループ は おしまい よ！',
    lose: 'くずし の プラン を ぜんぶ しのぎきられた わ……！',
    team: [
      M('sweeper', 'kagegatana', 'technician', 'endure_sash', 'ようき', 'AS', ['mochimono_otoshi', 'hagane_dekopin', 'dashinuki_attack', 'tetsudaku_yari']),
      M('pivot', 'hoshiyomi', 'tensoku', 'one_scarf', 'おくびょう', 'CS', ['yozora_no_shirube', 'fushigina_katamari', 'torikaekko', 'sutezerifu']),
      M('breaker', 'kagurabi', 'competitive', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'torikaekko']),
      M('lead', 'akitsuyu', 'steam_veil', 'spike_helmet', 'ずぶとい', 'HB', ['doku_togemaki', 'kuroi_kiri_dama', 'oonami_zabun', 'amagomori']),
      M('breaker', 'oboromusha', 'mold_breaker', 'one_band', 'ようき', 'AS', ['zenryoku_randa', 'urameshi_konbou', 'mochimono_otoshi', 'shinobiyori']),
      M('wall', 'sunahayate', 'multiscale', 'moss', 'わんぱく', 'HB', ['hane_tatamu', 'ooyure', 'hayate_gotoku', 'ukiishi_wana']),
    ],
  },

  // 50. 対積みHO＆先制ビート「サイコ×天然×威嚇カウンター」
  {
    id: 'anti_offense_unaware_wall',
    cls: 'カウンター マスター',
    name: 'ゲンゾウ',
    archetype: '対積み＆先制ビート・天然×サイコ×威嚇要塞',
    concept: '先制技ビートをサイコメイカーダイキチで封じ、積みエースを天然ヤドツカサ・威嚇脱出ジャオドリ・おいはらいモチヒメで無力化する対攻め特化構築。',
    sprite: 'oldman',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'せんせい わざ も つみ わざ も、 わし の まえ では つうよう せんぞ！',
    lose: 'ほっほ…… わし の たいさく を こえて くる とは あっぱれじゃ！',
    team: [
      M('lead', 'daikichi', 'psychic_surge', 'endure_sash', 'おくびょう', 'CS', ['tsukiakari_hou', 'fushigina_katamari', 'mouichido', 'torikaekko']),
      M('wall', 'yadotsukasa', 'unaware', 'spike_helmet', 'ずぶとい', 'HB', ['hitoyasumi', 'oonami_zabun', 'kuroi_kiri_dama', 'moudoku_shizuku']),
      M('pivot', 'jaodori', 'intimidate', 'eject_button', 'わんぱく', 'HB', ['bikkuri_pachin', 'sutezerifu', 'hayate_gotoku', 'hitoyasumi']),
      M('wall', 'mochihime', 'natural_cure', 'red_card', 'ずぶとい', 'HB', ['hitoyasumi', 'oozora_nage', 'shibire_nami', 'moudoku_shizuku']),
      M('wall', 'shiroganezuru', 'iron_barbs', 'heavy_boots', 'わんぱく', 'HB', ['ukiishi_wana', 'hayabusa_otoshi', 'kanazuchi_uchi', 'hane_tatamu']),
      M('sweeper', 'kagurabi', 'competitive', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
    ],
  },

  // 51. 対天候＆フィールド万能アンチメタ
  {
    id: 'anti_weather_cloud_breaker',
    cls: 'メタハンター',
    name: 'ソラヤ',
    archetype: '対天候＆フィールド万能破壊メタ',
    concept: '雨・雪・エレキ・グラスの上位展開を、みずけむりフントウ・日照りエンザン・にわくずしホシリュウ・蓄電ヒメイカヅチ・しもよけスナハヤテでまとめて切り返す。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1890,
    intro: 'あめ でも ゆき でも にわ でも、 ぜんぶ うばって こわして やるぜ！',
    lose: 'てんこう なし でも まっしょうめん で かつ とは……！',
    team: [
      M('pivot', 'funtou', 'steam_veil', 'heavy_boots', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'shakunetsu_hou', 'kururin_turn', 'kuroi_kiri_dama']),
      M('weather', 'enzan', 'drought', 'battle_vest', 'いじっぱり', 'HA', ['hidaruma_tackle', 'ooyure', 'togari_iwa', 'kaen_kobushi']),
      M('breaker', 'hoshiryu', 'terrain_breaker', 'one_glasses', 'おくびょう', 'CS', ['ryuu_todoroki', 'fushigina_katamari', 'niwa_kuzushi', 'kokoro_oonami']),
      M('pivot', 'himeikazuchi', 'volt_absorb', 'moss', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
      M('sweeper', 'sunahayate', 'multiscale', 'resist_ice', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ooyure', 'hayabusa_otoshi', 'hayate_gotoku']),
      M('breaker', 'ginhime', 'iron_core', 'one_band', 'ようき', 'AS', ['tetsudaku_yari', 'otenba_rush', 'hagane_dekopin', 'kanazuchi_uchi']),
    ],
  },

  // 52. 対サイクル＆ミラー専用「身代わり×アンコール×高火力詰め」
  {
    id: 'anti_meta_sub_encore_mirror',
    cls: 'グランドマスター',
    name: 'カズマ',
    archetype: '身代わり×アンコール・最上位ミラーメタ',
    concept: '低速クッションや補助技の前で身代わりを残すマジガカグラビ＆マルスケスナハヤテに、アンコ電磁波ハルカゼ・スカーフヒメイカヅチ・鉢巻ヒバサミを添えた最上位メタ構築。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1930,
    intro: 'みがわり と アンコール で、 1ターン の すき も ゆるさない ぜ！',
    lose: 'みがわり の まえ に きれいに たいおう されたな…… みごとだ！',
    team: [
      M('sweeper', 'kagurabi', 'magic_guard', 'moss', 'おくびょう', 'CS', ['migawari_ningyou', 'hisohiso_sakusen', 'obake_dama', 'tsukiakari_hou']),
      M('sweeper', 'sunahayate', 'multiscale', 'clear_amulet', 'ようき', 'AS', ['migawari_ningyou', 'ten_ni_noboru_mai', 'ooyure', 'hayate_gotoku']),
      M('pivot', 'harukaze', 'wind_keeper', 'heavy_boots', 'おくびょう', 'CS', ['mouichido', 'shibire_nami', 'tsukiakari_hou', 'hane_tatamu']),
      M('sweeper', 'himeikazuchi', 'competitive', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'inazuma_gaeri']),
      M('breaker', 'hibasami', 'flash_fire', 'one_band', 'いじっぱり', 'HA', ['hagane_dekopin', 'hirahira_gaeri', 'mochimono_otoshi', 'chikara_kagiri']),
      M('pivot', 'shinkaiou', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['kururin_turn', 'mizukiri_yaiba', 'mochimono_otoshi', 'shibuki_dash']),
    ],
  },

  // ============================================================
  // ⑥ 新規発掘・未開拓チャレンジャー代表構築 8 選（500 構築環境 勝率 60〜71% 実証組）
  // ============================================================

  // 53. 見果てドクガサ×見果てカマクラン×ゴコウソウ重厚サイクル（対 500 構築 71.3% 実証）
  {
    id: 'sleeper_dokugasa_kamakuran_sun',
    cls: 'グランドマスター',
    name: 'カマド',
    archetype: '見果てカマクラン×ゴコウソウ重厚サイクル',
    concept: 'あついしぼう物理要塞の見果てカマクランと日照りチョッキゴコウソウ・再生力見果てドクガサ＆シマクジラで盤面を制圧し、スナハヤテ＆ヒメイカヅチで締める新世代サイクル。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'あつい まもり と ひざし の じゅんかん、 くずせる もの なら くずして みろ！',
    lose: 'この じゅうこう サイクル を うちぬく とは…… みごと だぜ！',
    team: [
      M('wall', 'dokugasa_mihate', 'regenerator', 'moss', 'ずぶとい', 'HB', ['doku_dango', 'kokoro_oonami', 'hitoyasumi', 'sutezerifu']),
      M('lead', 'kamakuran_mihate', 'thick_fat', 'spike_helmet', 'わんぱく', 'HB', ['ooyure', 'hidaruma_tackle', 'ukiishi_wana', 'hitoyasumi']),
      M('weather', 'gokousou', 'drought', 'battle_vest', 'ひかえめ', 'HC', ['shakunetsu_hou', 'kusabana_arashi', 'daichi_unari', 'hidamari_hou']),
      M('wall', 'shimakujira', 'regenerator', 'heavy_boots', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
    ],
  },

  // 54. サビワカ×蓄電デンガサ×テンクウキ新鋼毒サイクル（対 500 構築 67.3% 実証）
  {
    id: 'sleeper_sabiwaka_dengasa_tenkuu',
    cls: 'グランドマスター',
    name: 'サビネ',
    archetype: 'サビワカ×蓄電デンガサ×テンクウキ鋼毒サイクル',
    concept: 'さびつきクイタンのサビワカ、蓄電ボルチェンのデンガサ、アナライズ鋼飛テンクウキの 3 枚で環境上位の電気・妖・雨をシャットアウトし、ゴコウソウ＆スナハヤテ＆カグラビで制圧。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1890,
    intro: 'さび と でんき と はがね の つばさ、 じょうしき やぶり の サイクル を みせるわ！',
    lose: 'あたらしい かみあわせ まで 対応して くる なんて…… やるわね！',
    team: [
      M('pivot', 'sabiwaka', 'rust_coat', 'battle_vest', 'いじっぱり', 'HA', ['mizukiri_yaiba', 'tetsudaku_yari', 'kururin_turn', 'ooyure']),
      M('pivot', 'dengasa', 'volt_absorb', 'moss', 'ひかえめ', 'HC', ['inazuma_gaeri', 'doku_dango', 'oonami_zabun', 'hitoyasumi']),
      M('wall', 'tenkuuki', 'analytic', 'spike_helmet', 'ずぶとい', 'HB', ['giniro_beam', 'ikazuchi_ya', 'ukiishi_wana', 'hane_tatamu']),
      M('weather', 'gokousou', 'drought', 'heavy_boots', 'ひかえめ', 'HC', ['shakunetsu_hou', 'kusabana_arashi', 'daichi_unari', 'hitoyasumi']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'kagurabi', 'magic_guard', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
    ],
  },

  // 55. 威嚇ヤミビ×ゴコウソウ×マジガタマテガメ炎水草スイッチ（対 500 構築 66.7% 実証）
  {
    id: 'sleeper_yamibi_gokousou_tamate',
    cls: 'マスターランカー',
    name: 'ウラシマ',
    archetype: '威嚇ヤミビ×ゴコウソウ×マジガタマテガメ FWG',
    concept: '威嚇捨て台詞ヤミビとマジックガード瞑想タマテガメ、日照りゴコウソウ＋避雷針トウダイモリの盤石な属性補完から、鉢巻スナハヤテ＆スカーフヒメイカヅチを通す。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1880,
    intro: 'いかく と じょうたいいじょう むこう の 要塞、 突破 できるか ためして やる！',
    lose: 'タマテガメ の 城 を うちくずす とは…… あっぱれだ！',
    team: [
      M('pivot', 'yamibi', 'intimidate', 'heavy_boots', 'わんぱく', 'HB', ['hidaruma_tackle', 'mochimono_otoshi', 'sutezerifu', 'yurameku_hidama']),
      M('weather', 'gokousou', 'drought', 'battle_vest', 'ひかえめ', 'HC', ['shakunetsu_hou', 'kusabana_arashi', 'daichi_unari', 'hidamari_hou']),
      M('wall', 'tamategame', 'magic_guard', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'reiki_beam', 'fukai_kokyuu', 'hitoyasumi']),
      M('wall', 'toudaimori', 'lightning_rod', 'spike_helmet', 'ずぶとい', 'HB', ['inazuma_gaeri', 'giniro_beam', 'oonami_zabun', 'hitoyasumi']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
    ],
  },

  // 56. ゴコウソウ主軸・新日照りスチーム＆ユアガリ循環（対 500 構築 64.7% 実証）
  {
    id: 'sleeper_gokousou_yuagari_sun',
    cls: 'マスターランカー',
    name: 'ヨウコ',
    archetype: 'ゴコウソウ×ユアガリ新日照り循環',
    concept: '実測勝率トップ級のゴコウソウを軸に、H145 再生力クイタンのユアガリと葉緑素ワタヒメ・星集めカガリガ・避雷針トウダイモリで晴れとサイクルを両立する。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1860,
    intro: 'おひさま と ゆけむり の リズム、 ついて これる かしら？',
    lose: 'ひざし の ながれ を しっかり たちきられたわね…… おみごと！',
    team: [
      M('weather', 'gokousou', 'drought', 'battle_vest', 'ひかえめ', 'HC', ['shakunetsu_hou', 'kusabana_arashi', 'daichi_unari', 'hidamari_hou']),
      M('pivot', 'yuagari', 'regenerator', 'moss', 'おだやか', 'HD', ['shakunetsu_hou', 'kururin_turn', 'hitoyasumi', 'yurameku_hidama']),
      M('sweeper', 'watahime', 'chlorophyll', 'power_orb', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'suitori_tane', 'tsukiyo_iyashi']),
      M('sweeper', 'kagariga', 'star_charge', 'heavy_boots', 'おくびょう', 'CS', ['hinoko_bashiri', 'shakunetsu_hou', 'bunbun_chorus', 'habataki_mai']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('wall', 'toudaimori', 'lightning_rod', 'spike_helmet', 'ずぶとい', 'HB', ['inazuma_gaeri', 'giniro_beam', 'oonami_zabun', 'hitoyasumi']),
    ],
  },

  // 57. S130 ミネオロシ×S128 キネウサ超高速格闘×勝気ブガクヒメ（対 500 構築 63.3% 実証）
  {
    id: 'sleeper_mine_kine_bugaku_beat',
    cls: 'マスターランカー',
    name: 'オトハ',
    archetype: 'S130ミネオロシ×S128キネウサ超速格闘ビート',
    concept: 'てだれ猫騙し＋先制格闘のミネオロシと S128 格闘妖キネウサ、勝気アンコのブガクヒメで高速圧殺を仕掛け、裏のトウダイモリ＆シマクジラ＆スナハヤテで受けて締める。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1850,
    intro: 'はやさ も パンチ も ぶがく の まい も、 ぜんぶ みせて あげるわ！',
    lose: 'さいそく の れんげき を うけとめきる なんて…… すごい！',
    team: [
      M('lead', 'mineoroshi', 'technician', 'endure_sash', 'ようき', 'AS', ['bikkuri_pachin', 'shunkan_jab', 'zenryoku_randa', 'hyouga_otoshi']),
      M('sweeper', 'kineusa', 'iron_fist', 'power_orb', 'ようき', 'AS', ['shunkan_jab', 'otenba_rush', 'zenryoku_randa', 'kaen_kobushi']),
      M('breaker', 'bugakuhime', 'competitive', 'heavy_boots', 'おくびょう', 'CS', ['tsukiakari_hou', 'doku_dango', 'hisohiso_sakusen', 'mouichido']),
      M('wall', 'toudaimori', 'lightning_rod', 'battle_vest', 'ひかえめ', 'HC', ['inazuma_gaeri', 'giniro_beam', 'oonami_zabun', 'ikazuchi_ya']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
    ],
  },

  // 58. 蓄電デンガサ×フリドラ原種カマクラン×テンクウキ補完（対 500 構築 61.3% 実証）
  {
    id: 'sleeper_dengasa_kamakuran_ice',
    cls: 'マスターランカー',
    name: 'ユキト',
    archetype: '蓄電デンガサ×フリドラ原種カマクラン補完',
    concept: 'しみこむれいき＋しゃくねつほう＋だいちのうなりで全タイプへ等倍以上を突く原種カマクランを、蓄電デンガサ＆アナライズテンクウキ＆シマクジラで支える属性補完構築。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1840,
    intro: 'こおり と ほのお を 同時に あつかう カマクラン の ほこさき、 うけきれるか？',
    lose: 'ぜんたい ほかん を きれいに こじあけられたな…… まいった！',
    team: [
      M('pivot', 'dengasa', 'volt_absorb', 'battle_vest', 'ひかえめ', 'HC', ['inazuma_gaeri', 'doku_dango', 'oonami_zabun', 'ikazuchi_ya']),
      M('breaker', 'kamakuran', 'thick_fat', 'heavy_boots', 'ひかえめ', 'HC', ['shimikomu_reiki', 'shakunetsu_hou', 'daichi_unari', 'hitoyasumi']),
      M('wall', 'tenkuuki', 'analytic', 'spike_helmet', 'ずぶとい', 'HB', ['giniro_beam', 'ikazuchi_ya', 'ukiishi_wana', 'hane_tatamu']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'kagurabi', 'magic_guard', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
    ],
  },

  // 59. マジガタマテガメ×鋼飛テンクウキ×威嚇ヤミビ要塞サイクル（対 500 構築 60.7% 実証）
  {
    id: 'sleeper_tamate_tenkuu_fortress',
    cls: 'マスターランカー',
    name: 'ホクト',
    archetype: 'マジガ珠タマテガメ×鋼飛テンクウキ要塞',
    concept: '命の珠反動も毒もステロも無効のマジックガード瞑想タマテガメを、アナライズテンクウキ・威嚇チョッキヤミビ・再生力シマクジラで支えて詰ませる高耐久バランス。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1840,
    intro: 'じょうたい いじょう も はんどう も きかない ようさい、 おとして みせろ！',
    lose: 'ようさい の つみあがり を とめられたか…… いい しょうぶ だった！',
    team: [
      M('wall', 'tamategame', 'magic_guard', 'power_orb', 'ずぶとい', 'HB', ['fukai_kokyuu', 'oonami_zabun', 'reiki_beam', 'hitoyasumi']),
      M('pivot', 'tenkuuki', 'analytic', 'heavy_boots', 'ひかえめ', 'HC', ['giniro_beam', 'ookaze_uzu', 'inazuma_gaeri', 'hane_tatamu']),
      M('pivot', 'yamibi', 'intimidate', 'battle_vest', 'いじっぱり', 'HA', ['hidaruma_tackle', 'mochimono_otoshi', 'ooyure', 'uraomote_giri']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
    ],
  },

  // 60. 自信過剰ハウチワ×適応力ミズサシ×S145アシナミ超速飛行ビート（対 500 構築 59.7% 実証）
  {
    id: 'sleeper_hauchiwa_mizusashi_volt',
    cls: 'マスターランカー',
    name: 'ハヤブサ',
    archetype: '自信過剰ハウチワ×適応力ミズサシ超速ビート',
    concept: 'S115 自信過剰スカーフハウチワと S125 適応力鉢巻ミズサシの超火力対面操作を、見果てカマクラン・避雷針トウダイモリ・再生力シマクジラ・S145 アシナミで回す高速ビート。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1830,
    intro: 'そら と みず の ちょうそく れんけい、 つかまえられる かな？',
    lose: 'はやさ に まどわされず しっかり 受けきられたな…… やるぜ！',
    team: [
      M('sweeper', 'hauchiwa', 'moxie', 'one_scarf', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'hirahira_gaeri', 'zenryoku_randa']),
      M('breaker', 'mizusashi', 'adaptability', 'one_band', 'ようき', 'AS', ['hayabusa_otoshi', 'mizukiri_yaiba', 'kururin_turn', 'shibuki_dash']),
      M('lead', 'kamakuran_mihate', 'thick_fat', 'spike_helmet', 'わんぱく', 'HB', ['ooyure', 'hidaruma_tackle', 'ukiishi_wana', 'hitoyasumi']),
      M('wall', 'toudaimori', 'lightning_rod', 'battle_vest', 'ひかえめ', 'HC', ['inazuma_gaeri', 'giniro_beam', 'oonami_zabun', 'ikazuchi_ya']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('sweeper', 'ashinami', 'mure_no_kizuna', 'endure_sash', 'ようき', 'AS', ['masshigura', 'hayate_gotoku', 'hirahira_gaeri', 'mochimono_otoshi']),
    ],
  },

  // ============================================================
  // ⑦ 低迷型リベンジ＆環境カウンター代表構築 8 選（代表 68 構築へ拡充）
  // ============================================================

  // 61. 雪リベンジ：対晴れ＆対鋼キタボシ×原種カマクラン×フユガネ
  {
    id: 'revenge_snow_anti_sun',
    cls: 'ひょうせつ の せんじゅつか',
    name: 'フブキ',
    archetype: '雪リベンジ：対晴れ＆対鋼フリドラ雪',
    concept: 'ゴコウソウ＆鋼勢に押された雪軸の逆襲。ゆきふらし捨て台詞ヨミアカリから、キタボシ・フリドラ原種カマクラン・くろがねフユガネ・シマクジラで晴れも鋼も貫く。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1840,
    intro: 'ひざし に も はがね に も とけない、 あたらしい ふぶき を みせて あげるわ！',
    lose: 'ゆき の ぎゃくしゅう を うけとめる とは…… みごと ね！',
    team: [
      M('weather', 'yomiakari_mihate', 'snow_warning', 'yukimuro_rock', 'ひかえめ', 'HC', ['yuki_ooarashi', 'shimikomu_reiki', 'obake_dama', 'sutezerifu']),
      M('sweeper', 'kitaboshi', 'slush_rush', 'one_glasses', 'ひかえめ', 'CS', ['yuki_ooarashi', 'uminari_ikari', 'shimikomu_reiki', 'fukai_kokyuu']),
      M('breaker', 'kamakuran', 'thick_fat', 'heavy_boots', 'ひかえめ', 'HC', ['shimikomu_reiki', 'shakunetsu_hou', 'daichi_unari', 'hitoyasumi']),
      M('wall', 'fuyugane', 'iron_core', 'battle_vest', 'いじっぱり', 'HA', ['tetsukabuto_zutsuki', 'hyouga_otoshi', 'ooyure', 'okure_uchi']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
    ],
  },

  // 62. 砂リベンジ：硬い爪＆砂かきクワモグ×ハニワオウ新砂サイクル
  {
    id: 'revenge_kuwamogu_sand_claws',
    cls: 'さばく の せんじゅつか',
    name: 'サバク',
    archetype: '砂リベンジ：硬い爪クワモグ×ハニワオウ砂',
    concept: '単型で低迷したハニワオウ＆クワモグを刷新。硬い爪鉢巻クワモグのバレパン神速とゴツメステロハニワオウに、すなかきスナハヤテ＆テンクウキ＆シマクジラを添えた現代砂。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1830,
    intro: 'すな が なくても つよい！ かたいつめ と すなあらし の 二段がまえ だ！',
    lose: 'しん・すな こうちく を うちやぶる とは…… やるな！',
    team: [
      M('lead', 'haniwaou', 'sand_stream', 'spike_helmet', 'わんぱく', 'HB', ['ukiishi_wana', 'ooyure', 'dosshiri_press', 'hitoyasumi']),
      M('breaker', 'kuwamogu', 'tough_claws', 'one_band', 'ようき', 'AS', ['ooyure', 'tetsukabuto_zutsuki', 'hagane_dekopin', 'hayate_gotoku']),
      M('sweeper', 'sunahayate', 'sand_rush', 'power_orb', 'いじっぱり', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'ten_ni_noboru_mai']),
      M('pivot', 'tenkuuki', 'analytic', 'heavy_boots', 'ひかえめ', 'HC', ['giniro_beam', 'ookaze_uzu', 'inazuma_gaeri', 'hane_tatamu']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
    ],
  },

  // 63. 龍水リベンジ：みずけむりスイリュウ×フリドラタキワタリ×蛇睨みトコワカ
  {
    id: 'revenge_suiryuu_steam_dragon',
    cls: 'りゅう の つかい',
    name: 'リョウガ',
    archetype: '龍水リベンジ：みずけむりスイリュウ×タキワタリ',
    concept: 'こだわり解除で化けるみずけむりチョッキスイリュウと、フリドラ神速タキワタリ・蛇睨みボルチェントコワカで環境トップの雨＆サイクルを切り返すリベンジ龍水。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1830,
    intro: 'みず を むこう化 し、 ふりどら と へびにらみ で りゅう の 意地 を みせるぜ！',
    lose: 'みずけむり の かまえ まで 突破 されたか…… あっぱれだ！',
    team: [
      M('pivot', 'suiryuu', 'steam_veil', 'battle_vest', 'おくびょう', 'CS', ['suiryuu_hou', 'ryuu_todoroki', 'reiki_beam', 'kururin_turn']),
      M('breaker', 'takiwatari', 'dual_craft', 'one_band', 'ようき', 'AS', ['masshigura', 'hayate_gotoku', 'kururin_turn', 'zenryoku_randa']),
      M('wall', 'tokowaka', 'multiscale', 'heavy_boots', 'ずぶとい', 'HB', ['ryuu_nirami', 'inazuma_gaeri', 'shakunetsu_hou', 'hitoyasumi']),
      M('pivot', 'toudaimori', 'lightning_rod', 'spike_helmet', 'ずぶとい', 'HB', ['inazuma_gaeri', 'giniro_beam', 'oonami_zabun', 'hitoyasumi']),
      M('weather', 'gokousou', 'drought', 'moss', 'おだやか', 'HD', ['homura_ibuki', 'kusabana_arashi', 'suitori_tane', 'hitoyasumi']),
      M('sweeper', 'kagurabi', 'magic_guard', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
    ],
  },

  // 64. 星サイクルリベンジ：かたがわり眠り粉ハルカゼ×ホシリュウ×タマテガメ
  {
    id: 'revenge_harukaze_hoshiryu_star',
    cls: 'ほし の けんじゃ',
    name: 'スバル',
    archetype: '星リベンジ：眠り粉ハルカゼ×ホシリュウ星軸',
    concept: '低迷したホシリュウ＆ハルカゼを「かたがわり襷眠り粉捨て台詞ハルカゼ＋星集め珠再生ホシリュウ＋マジガタマテガメ」で再設計した高火力起点サイクル。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1820,
    intro: 'ねむりごな と すてぜりふ から、 ほし の りゅう が めざめるわ！',
    lose: 'ほし の てんかい を まえに とめられたわね…… おみごと！',
    team: [
      M('lead', 'harukaze', 'first_guard', 'endure_sash', 'おくびょう', 'CS', ['nenne_kona', 'sutezerifu', 'tsukiakari_hou', 'kazamuki_gaeshi']),
      M('sweeper', 'hoshiryu', 'star_charge', 'power_orb', 'おくびょう', 'CS', ['ryuu_todoroki', 'tsukiakari_hou', 'shakunetsu_hou', 'hitoyasumi']),
      M('wall', 'tamategame', 'magic_guard', 'moss', 'ずぶとい', 'HB', ['oonami_zabun', 'reiki_beam', 'fukai_kokyuu', 'hitoyasumi']),
      M('wall', 'tenkuuki', 'analytic', 'spike_helmet', 'ずぶとい', 'HB', ['giniro_beam', 'ikazuchi_ya', 'ukiishi_wana', 'hane_tatamu']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
    ],
  },

  // 65. 先制対面リベンジ：威嚇捨て台詞ジャオドリ×襷カゲガタナ×アシナミ
  {
    id: 'revenge_jaodori_kagegatana_prio',
    cls: 'マスターランカー',
    name: 'ソウジ',
    archetype: '先制リベンジ：威嚇ジャオドリ×カゲガタナ対面',
    concept: '勝率 32% だったジャオドリを「威嚇＋猫騙し＋捨て台詞＋神速＋厚底靴」の対面操作役へ完全転向し、襷カゲガタナ・鉢巻アシナミ・ゴコウソウで畳み掛ける先制ビート。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1830,
    intro: 'いかく・ねこだまし・すてぜりふ！ じぶん の ペース は ぜったい に わたさない！',
    lose: 'ジャオドリ の テンポ を うわまわる とは…… まいったぜ！',
    team: [
      M('pivot', 'jaodori', 'intimidate', 'heavy_boots', 'わんぱく', 'HB', ['bikkuri_pachin', 'sutezerifu', 'hayate_gotoku', 'hitoyasumi']),
      M('lead', 'kagegatana', 'technician', 'endure_sash', 'ようき', 'AS', ['hagane_dekopin', 'mochimono_otoshi', 'sutezerifu', 'zenryoku_randa']),
      M('breaker', 'ashinami', 'mure_no_kizuna', 'one_band', 'ようき', 'AS', ['masshigura', 'hayate_gotoku', 'hirahira_gaeri', 'ooyure']),
      M('weather', 'gokousou', 'drought', 'battle_vest', 'ひかえめ', 'HC', ['shakunetsu_hou', 'kusabana_arashi', 'daichi_unari', 'hidamari_hou']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('sweeper', 'kagurabi', 'magic_guard', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
    ],
  },

  // 66. 草龍再生リベンジ：マツリュウ原種×タマテガメ×ユアガリ新耐久サイクル
  {
    id: 'revenge_matsuryu_tamate_regen',
    cls: 'マスターランカー',
    name: 'シゲル',
    archetype: '草龍リベンジ：厚い衣マツリュウ×マジガタマテガメ',
    concept: '再生力単調型で沈んだマツリュウ原種を「ぼうじんゴツメ光合成宿り木」へ転換し、マジガ瞑想タマテガメ＆再生力ユアガリ＆アナライズテンクウキと鉄壁の補完を組む。',
    sprite: 'oldman',
    bgm: 'champion_battle',
    rating: 1830,
    intro: 'こな も てんこう も きかぬ たいぼく の まもり、 こえて みせよ！',
    lose: 'ほっほ…… この ふかい もり を ぬけて くる とはな！',
    team: [
      M('wall', 'matsuryu', 'overcoat', 'spike_helmet', 'わんぱく', 'HB', ['taiboku_otoshi', 'ooyure', 'suitori_tane', 'hinata_gochisou']),
      M('wall', 'tamategame', 'magic_guard', 'power_orb', 'ずぶとい', 'HB', ['fukai_kokyuu', 'oonami_zabun', 'reiki_beam', 'hitoyasumi']),
      M('wall', 'yuagari', 'regenerator', 'heavy_boots', 'おだやか', 'HD', ['homura_ibuki', 'kururin_turn', 'hitoyasumi', 'yurameku_hidama']),
      M('pivot', 'tenkuuki', 'analytic', 'battle_vest', 'ひかえめ', 'HC', ['giniro_beam', 'ookaze_uzu', 'ikazuchi_ya', 'inazuma_gaeri']),
      M('breaker', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'himeikazuchi', 'volt_absorb', 'one_scarf', 'おくびょう', 'CS', ['ikazuchi_ya', 'tsukiakari_hou', 'reiki_beam', 'komorebi_dama']),
    ],
  },

  // 67. 鋼水リベンジ：さびつきチョッキサビワカ×キネウサ×自信過剰ハウチワ
  {
    id: 'revenge_sabiwaka_kineusa_core',
    cls: 'マスターランカー',
    name: 'ミオ',
    archetype: '鋼水リベンジ：さびつきサビワカ×キネウサ×ハウチワ',
    concept: '本領のさびつきチョッキクイタンに特化したサビワカをクッションに、S128 格闘妖キネウサ＆S115 自信過剰ハウチワの高火力二枚看板を無償降臨させる攻防スイッチ。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1830,
    intro: 'さびつき クイックターン から、 さいそく の エース を つなげるわ！',
    lose: 'こうたい の タイミング まで 読まれて いた のね…… まいったわ！',
    team: [
      M('pivot', 'sabiwaka', 'rust_coat', 'battle_vest', 'いじっぱり', 'HA', ['mizukiri_yaiba', 'tetsudaku_yari', 'kururin_turn', 'ooyure']),
      M('lead', 'kineusa', 'scrappy', 'endure_sash', 'ようき', 'AS', ['bikkuri_pachin', 'shunkan_jab', 'otenba_rush', 'zenryoku_randa']),
      M('sweeper', 'hauchiwa', 'moxie', 'one_scarf', 'ようき', 'AS', ['hayabusa_otoshi', 'mochimono_otoshi', 'hirahira_gaeri', 'zenryoku_randa']),
      M('weather', 'gokousou', 'drought', 'heavy_boots', 'ひかえめ', 'HC', ['shakunetsu_hou', 'kusabana_arashi', 'daichi_unari', 'hitoyasumi']),
      M('wall', 'shimakujira', 'regenerator', 'moss', 'おだやか', 'HD', ['kusabana_arashi', 'uminari_ikari', 'kururin_turn', 'hitoyasumi']),
      M('wall', 'tenkuuki', 'analytic', 'spike_helmet', 'ずぶとい', 'HB', ['giniro_beam', 'ikazuchi_ya', 'ukiishi_wana', 'hane_tatamu']),
    ],
  },

  // 68. フィールドリベンジ：ミスト状態異常拒否×ラム竜舞トコワカ×テンクウキ
  {
    id: 'revenge_terrain_misty_tokowaka',
    cls: 'にわ の けんじゃ',
    name: 'キリコ',
    archetype: 'フィールドリベンジ：ミスト×竜舞トコワカ積み',
    concept: 'フィールド軸とトコワカの同時リベンジ。ミストワタヒメで状態異常をシャットアウトし、マルスケラム竜舞トコワカ＆適応力ミズサシ＆避雷針トウダイモリで一気に抜き去る。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1820,
    intro: 'きり の にわ の なか で、 りゅう の まい は とまらないわよ！',
    lose: 'ミスト の まもり ごと おしきられる とは…… すばらしい わ！',
    team: [
      M('wall', 'watahime', 'misty_surge', 'moss', 'ひかえめ', 'CS', ['kusabana_arashi', 'tsukiakari_hou', 'suitori_tane', 'tsukiyo_iyashi']),
      M('sweeper', 'tokowaka', 'multiscale', 'clear_berry', 'ようき', 'AS', ['ten_ni_noboru_mai', 'ryuu_tosshin', 'uraomote_giri', 'hitoyasumi']),
      M('breaker', 'mizusashi', 'adaptability', 'one_band', 'ようき', 'AS', ['hayabusa_otoshi', 'mizukiri_yaiba', 'kururin_turn', 'shibuki_dash']),
      M('pivot', 'toudaimori', 'lightning_rod', 'battle_vest', 'ひかえめ', 'HC', ['inazuma_gaeri', 'giniro_beam', 'oonami_zabun', 'ikazuchi_ya']),
      M('wall', 'tenkuuki', 'analytic', 'spike_helmet', 'ずぶとい', 'HB', ['giniro_beam', 'ikazuchi_ya', 'ukiishi_wana', 'hane_tatamu']),
      M('sweeper', 'kagurabi', 'magic_guard', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
    ],
  },

  // ====================================================================
  // G. 新環境 30 傑・大改訂代表構築（12 構築 / #69〜#80）
  // ====================================================================

  // 69. 新環境 BIG6：ヌエガミ×新600族×鉄壁要塞
  {
    id: 'newera_apex_nuegami',
    cls: 'グランドマスター',
    name: 'ヌエマル',
    archetype: '新環境BIG6：ヌエガミ×グレンオウ×ムクロリュ',
    concept: '物理・特殊・起点すべてをこなす怪物ヌエガミを中心に、マルスケ竜舞グレンオウ・最速すりぬけムクロリュ・天然ワダツミ・グラスアオガネ・黄金オウゴンキで組む新時代の王道スタン。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1930,
    intro: 'あたらしい かんきょう の ちょうてん を、 この 6ひき で しめす ぜ！',
    lose: 'しんかんきょう の かいぶつ たち を おさえこむ とは…… みごとだ！',
    team: [
      M('sweeper', 'nuegami', 'adaptability', 'power_orb', 'おくびょう', 'CS', ['yamiyo_mai', 'tsukiakari_hou', 'hisohiso_sakusen', 'hirahira_gaeri']),
      M('sweeper', 'gurenou', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ooyure', 'hane_tatamu']),
      M('breaker', 'mukuroryu', 'infiltrator', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'hoshifuru_ryuu', 'homura_ibuki', 'hirahira_gaeri']),
      M('wall', 'wadatsumi', 'unaware', 'spike_helmet', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'kururin_turn', 'hane_tatamu']),
      M('wall', 'aogane', 'grassy_surge', 'moss', 'わんぱく', 'HB', ['wakaba_slash', 'kanazuchi_uchi', 'suitori_tane', 'mochimono_otoshi']),
      M('sweeper', 'ougonki', 'golden_guard', 'one_scarf', 'おくびょう', 'CS', ['kogane_ame', 'obake_dama', 'touki_hadou', 'torikaekko']),
    ],
  },

  // 70. 重力展開：バンジャク×ツンドラ必中だいじしんくだき
  {
    id: 'newera_gravity_tundra',
    cls: 'じゅうりょく せんじゅつか',
    name: 'オモツ',
    archetype: '重力軸：バンジャク×ツンドラ必中大地震砕き',
    concept: '登場即重力のバンジャクから捨て台詞でちからずく珠ツンドラを降臨させ、浮遊・飛行ごと必中だいじしんくだきで粉砕。裏にはクラゲノ・グレンオウ・シックイ・ムクロリュを構える。',
    sprite: 'scientist',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'じゅうりょく の もと では そら も とべない！ ひっちゅう の いちげき を くらえ！',
    lose: 'おもい じゅうりょく を はねのける とは…… あっぱれだ！',
    team: [
      M('lead', 'banjaku', 'gravity_field', 'moss', 'ずぶとい', 'HB', ['ukiishi_wana', 'houseki_beam', 'sutezerifu', 'hitoyasumi']),
      M('breaker', 'tsundora', 'sheer_force', 'power_orb', 'いじっぱり', 'HA', ['daijishin_crash', 'hyouga_otoshi', 'togari_iwa', 'subayai_tsurara']),
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      M('sweeper', 'gurenou', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ooyure', 'hane_tatamu']),
      M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi']),
      M('breaker', 'mukuroryu', 'infiltrator', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'hoshifuru_ryuu', 'homura_ibuki', 'hirahira_gaeri']),
    ],
  },

  // 71. 急所スナイパー：ヤブサメ×雪壁ルリバナ×トリカブ
  {
    id: 'newera_sniper_crit',
    cls: 'そげき の めいしゅ',
    name: 'ユミハル',
    archetype: '急所スナイパー：ヤブサメ確定2.25倍貫通',
    concept: '最速雪壁ルリバナ＋悪戯ヌエガミ＋再生トリカブで場を整え、ピントレンズ＋ねらいすますヤブサメが確定急所 2.25 倍のいってんねらい＆流星群で壁も積みも貫き通す。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1890,
    intro: 'どんな かべ も つみ も、 きゅうしょ の いちげき で うちぬいて みせる！',
    lose: 'ねらい を さだめる まえ に せめきられたか…… いい しょうぶ だ！',
    team: [
      M('sweeper', 'yabusame', 'sniper', 'crit_lens', 'おくびょう', 'CS', ['neraisumashi', 'itten_nerai', 'hoshifuru_ryuu', 'reiki_beam']),
      M('lead', 'ruribana', 'snow_warning', 'long_clay', 'おくびょう', 'CS', ['nijiiro_tobari', 'shimikomu_reiki', 'tsukiakari_hou', 'mouichido']),
      M('wall', 'torikabu', 'regenerator', 'heavy_boots', 'しんちょう', 'HD', ['mochimono_otoshi', 'doku_oonadare', 'sutezerifu', 'doku_togemaki']),
      M('pivot', 'borudogu', 'volt_absorb', 'battle_vest', 'ようき', 'AS', ['ooyure', 'inazuma_gaeri', 'raikou_tosshin', 'hyouga_otoshi']),
      M('weather', 'kokuyou', 'sand_stream', 'one_band', 'いじっぱり', 'HA', ['mochimono_otoshi', 'inochigake_zutsuki', 'ooyure', 'gake_kuzushi']),
      M('pivot', 'nuegami', 'prankster', 'endure_sash', 'おくびょう', 'CS', ['sutezerifu', 'mouichido', 'shibire_nami', 'yamiyo_mai']),
    ],
  },

  // 72. あまのじゃく二枚看板：サカマキ×ゴウリキ反逆ビート
  {
    id: 'newera_contrary_twin',
    cls: 'ぎゃくてん の せんじゅつか',
    name: 'サカキ',
    archetype: 'あまのじゃく二枚看板：サカマキ×ゴウリキ',
    concept: '撃つほど特攻＋2のスカーフサカマキと撃つほどAB＋1のチョッキゴウリキで威嚇・能力低下を完全逆用。裏をワダツミ・オウゴンキ・アケミコ・シックイで固める攻防一体構築。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'いかく も でばふ も だいかんげい！ あまのじゃく の ぎゃくしゅう よ！',
    lose: 'はんてん の ちから を ものともしない とは…… おみごとね！',
    team: [
      M('sweeper', 'sakamaki', 'contrary', 'one_scarf', 'おくびょう', 'CS', ['kusabana_arashi', 'hoshifuru_ryuu', 'homura_ibuki', 'daichi_unari']),
      M('breaker', 'gouriki', 'contrary', 'battle_vest', 'いじっぱり', 'HA', ['gyakufuu_kairiki', 'mochimono_otoshi', 'dashinuki_attack', 'hyouga_otoshi']),
      M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'kururin_turn', 'hane_tatamu']),
      M('sweeper', 'ougonki', 'golden_guard', 'moss', 'ずぶとい', 'HB', ['hisohiso_sakusen', 'kogane_ame', 'obake_dama', 'hitoyasumi']),
      M('breaker', 'akemiko', 'purifying_flame', 'one_glasses', 'ひかえめ', 'CS', ['shakunetsu_hou', 'tsukiakari_hou', 'komorebi_dama', 'kokoro_oonami']),
      M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi']),
    ],
  },

  // 73. スキルリンク×からやぶ×ばけのかわ超対面ホープ
  {
    id: 'newera_skilllink_smash',
    cls: 'たいめん の きわみ',
    name: 'レンゲ',
    archetype: '超対面：連撃レンブキ×からやぶサザエキ×ツクモビナ',
    concept: '襷・身代わり・化けの皮を貫く 5 連撃レンブキ、頑丈白ハーブからやぶサザエキ、ばけのかわ珠剣舞ツクモビナ、腹太鼓ノブスマを並べた極限の対面破壊構築。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1910,
    intro: '5れんげき に からやぶり に ばけのかわ！ たいめん なら だれにも まけない！',
    lose: 'たいめん の いちげき を すべて さばききる とは…… まいったぜ！',
    team: [
      M('sweeper', 'renbuki', 'skill_link', 'endure_sash', 'ようき', 'AS', ['tsurara_renda', 'gorengeki', 'iwadama_rensha', 'shunkan_jab']),
      M('sweeper', 'sazaeki', 'sturdy', 'white_herb', 'いじっぱり', 'AS', ['kara_yaburi', 'mizukiri_yaiba', 'iwadama_rensha', 'tsurara_renda']),
      M('sweeper', 'tsukumobina', 'disguise', 'power_orb', 'ようき', 'AS', ['isami_mai', 'otenba_rush', 'urameshi_konbou', 'shinobiyori']),
      M('sweeper', 'nobusuma', 'huge_power', 'full_berry', 'いじっぱり', 'HA', ['ichikabachika', 'shinobiyori', 'dashinuki_attack', 'ikitsugi_punch']),
      M('pivot', 'borudogu', 'volt_absorb', 'battle_vest', 'ようき', 'AS', ['ooyure', 'inazuma_gaeri', 'raikou_tosshin', 'hyouga_otoshi']),
      M('breaker', 'nuegami', 'adaptability', 'one_band', 'ようき', 'AS', ['yamiyo_mai', 'otenba_rush', 'dashinuki_attack', 'hirahira_gaeri']),
    ],
  },

  // 74. 第1弾オリジナル要塞サイクル：クラゲノ×ワダツミ×シックイ×アケミコ
  {
    id: 'newera_bulky_wave1',
    cls: 'ようさい の しゅごしゃ',
    name: 'クラマ',
    archetype: '新環境要塞サイクル：クラゲノ×ワダツミ×シックイ',
    concept: '地面無効の水毒クラゲノ・物理要塞ワダツミ・再生クッションシックイの鉄壁三銃士に、状態異常無効アケミコ・ポイヒサソリオン・どしょくバクガンを組み合わせた第 1 弾完結サイクル。',
    sprite: 'oldman',
    bgm: 'champion_battle',
    rating: 1910,
    intro: 'うきくらげ・うみとりで・しろかべ！ この ようさい は びくとも せぬぞ！',
    lose: 'ほっほ…… われら の てっぺき を うちやぶる とは みごとじゃ！',
    team: [
      M('breaker', 'kurageno', 'levitate', 'battle_vest', 'ひかえめ', 'HC', ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi']),
      M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'kururin_turn', 'hane_tatamu']),
      M('wall', 'shikkui', 'regenerator', 'spike_helmet', 'わんぱく', 'HB', ['urameshi_konbou', 'dosshiri_press', 'yurameku_hidama', 'hitoyasumi']),
      M('sweeper', 'akemiko', 'purifying_flame', 'one_scarf', 'おくびょう', 'CS', ['homura_odori', 'tsukiakari_hou', 'shakunetsu_hou', 'torikaekko']),
      M('wall', 'sasorion', 'poison_heal', 'poison_orb', 'わんぱく', 'HB', ['ooyure', 'mochimono_otoshi', 'gacchiri_guard', 'migawari_ningyou']),
      M('breaker', 'bakugan', 'earth_eater', 'one_band', 'いじっぱり', 'HA', ['togari_iwa', 'hidaruma_tackle', 'ooyure', 'ishitsubute_gatling']),
    ],
  },

  // 75. 変化技完全拒否：マジックミラーヤタトリ×こがねのまもりオウゴンキ
  {
    id: 'newera_mirror_gold',
    cls: 'かがみ の けんじゃ',
    name: 'ヤタロウ',
    archetype: '妨害拒否サイクル：ヤタトリ×オウゴンキ×ニエガマ',
    concept: '設置・状態異常を跳ね返すヤタトリと変化技を無効化するオウゴンキで絡め手を完封。貯水ニエガマ・再生トリカブ・砂王コクヨウ・最速ムクロリュで盤面を制圧する。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'せっち も どく も おにび も、 かがみ と おうごん で ぜんぶ はじきかえす わ！',
    lose: 'じゅんすい な ちから で おしきられた わね…… すばらしい わ！',
    team: [
      M('pivot', 'yatatori', 'magic_bounce', 'heavy_boots', 'おくびょう', 'CS', ['kokoro_oonami', 'tsukiakari_hou', 'sutezerifu', 'hane_tatamu']),
      M('breaker', 'ougonki', 'golden_guard', 'one_glasses', 'ひかえめ', 'HC', ['kogane_ame', 'obake_dama', 'ikazuchi_ya', 'torikaekko']),
      M('pivot', 'niegama', 'water_absorb', 'battle_vest', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'homura_ibuki', 'kururin_turn', 'daichi_unari']),
      M('wall', 'torikabu', 'intimidate', 'spike_helmet', 'わんぱく', 'HB', ['mochimono_otoshi', 'yurameku_hidama', 'sutezerifu', 'mouichido']),
      M('weather', 'kokuyou', 'sand_stream', 'moss', 'しんちょう', 'HD', ['ukiishi_wana', 'mochimono_otoshi', 'gake_kuzushi', 'oiharai_koe']),
      M('breaker', 'mukuroryu', 'clear_body', 'one_band', 'ようき', 'AS', ['futamata_shippo', 'urameshi_konbou', 'hirahira_gaeri', 'homura_ibuki']),
    ],
  },

  // 76. 新フィールド三重奏：エレキシデンカ×グラスアオガネ×サイコマホロバ
  {
    id: 'newera_electric_grass',
    cls: 'にわ の マスター',
    name: 'シデン',
    archetype: '新フィールド三極：シデンカ×アオガネ×マホロバ',
    concept: '電氷シデンカ・草鋼アオガネ・鋼超マホロバの 3 大フィールドメイカーを自在に切り替え、先制封じ・グラススライダー・必中雷氷刃を押し付ける現代フィールド構築。',
    sprite: 'ace_m',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'でんき・くさ・サイコ…… みっつ の にわ を おれ の もの に する ぜ！',
    lose: 'にわ の ぬりかえ に まで たいおう される とは…… みごとだ！',
    team: [
      M('pivot', 'shidenka', 'electric_surge', 'heavy_boots', 'おくびょう', 'CS', ['inazuma_gaeri', 'raihyou_yaiba', 'ikazuchi_ya', 'koori_tsubute']),
      M('breaker', 'aogane', 'grassy_surge', 'one_band', 'いじっぱり', 'HA', ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri']),
      M('breaker', 'mahoroba', 'psychic_surge', 'one_glasses', 'ひかえめ', 'HC', ['yume_hadou', 'giniro_beam', 'tsukiakari_hou', 'touki_hadou']),
      M('pivot', 'borudogu', 'volt_absorb', 'battle_vest', 'ようき', 'AS', ['ooyure', 'inazuma_gaeri', 'raikou_tosshin', 'hyouga_otoshi']),
      M('sweeper', 'gurenou', 'multiscale', 'weakness_policy', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'hayate_gotoku', 'ooyure']),
      M('sweeper', 'nuegami', 'adaptability', 'one_scarf', 'おくびょう', 'CS', ['yamiyo_mai', 'tsukiakari_hou', 'hirahira_gaeri', 'torikaekko']),
    ],
  },

  // 77. 加速レップウ×変幻自在イロドリ×ばけのかわ奇襲
  {
    id: 'newera_speed_protean',
    cls: 'かぜ の きじゅつし',
    name: 'イロハ',
    archetype: '奇襲展開：加速レップウ×変幻イロドリ×ニエガマ',
    concept: '毎ターン加速する珠レップウと全技一致の変幻自在スカーフイロドリで相手の想定を狂わせ、ツクモビナ・ニエガマ・アオガネ・コクヨウで受けと詰みを両立させる変幻構築。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1890,
    intro: 'かそく に へんげんじざい！ つぎ の いって、 よめる かしら？',
    lose: 'へんげん の わな を すべて みぬかれた わ…… すごい わね！',
    team: [
      M('sweeper', 'reppuu', 'speed_boost', 'power_orb', 'ひかえめ', 'CS', ['gacchiri_guard', 'bunbun_chorus', 'hoshifuru_ryuu', 'homura_ibuki']),
      M('sweeper', 'irodori', 'protean', 'one_scarf', 'むじゃき', 'AS', ['hirahira_gaeri', 'zenryoku_randa', 'reiki_beam', 'homura_ibuki']),
      M('sweeper', 'tsukumobina', 'disguise', 'endure_sash', 'ようき', 'AS', ['isami_mai', 'otenba_rush', 'urameshi_konbou', 'shinobiyori']),
      M('pivot', 'niegama', 'water_absorb', 'battle_vest', 'ひかえめ', 'HC', ['yuge_bakuhatsu', 'homura_ibuki', 'kururin_turn', 'daichi_unari']),
      M('wall', 'aogane', 'grassy_surge', 'moss', 'わんぱく', 'HB', ['wakaba_slash', 'kanazuchi_uchi', 'suitori_tane', 'mochimono_otoshi']),
      M('weather', 'kokuyou', 'sand_stream', 'one_band', 'いじっぱり', 'HA', ['mochimono_otoshi', 'inochigake_zutsuki', 'ooyure', 'gake_kuzushi']),
    ],
  },

  // 78. 新砂王コクヨウ×すなかきボルドグ×どしょくバクガン
  {
    id: 'newera_sand_obsidian',
    cls: 'さじん の おうじゃ',
    name: 'コクマ',
    archetype: '新砂展開：コクヨウ×すなかきボルドグ×バクガン',
    concept: '砂嵐で特防 1.5 倍となる新 600 族コクヨウを始動役に、すなかき珠ボルドグ＆どしょく鉢巻バクガンで砂の暴力を叩き込み、ヤタトリ・ワダツミ・ムクロリュで盤石の補完を組む。',
    sprite: 'hiker',
    bgm: 'champion_battle',
    rating: 1900,
    intro: 'こくよう の すなあらし が すべて を のみこむ！ いくぞっ！',
    lose: 'すな の おうじゃ が おしきる まえ に とめられたか…… いい うで だ！',
    team: [
      M('weather', 'kokuyou', 'sand_stream', 'battle_vest', 'いじっぱり', 'HA', ['mochimono_otoshi', 'togari_iwa', 'ooyure', 'reiki_beam']),
      M('sweeper', 'borudogu', 'sand_rush', 'power_orb', 'いじっぱり', 'AS', ['ooyure', 'raikou_tosshin', 'hyouga_otoshi', 'togari_iwa']),
      M('breaker', 'bakugan', 'earth_eater', 'one_band', 'いじっぱり', 'HA', ['togari_iwa', 'hidaruma_tackle', 'ooyure', 'ishitsubute_gatling']),
      M('pivot', 'yatatori', 'magic_bounce', 'heavy_boots', 'おくびょう', 'CS', ['kokoro_oonami', 'tsukiakari_hou', 'sutezerifu', 'hane_tatamu']),
      M('wall', 'wadatsumi', 'intimidate', 'spike_helmet', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'kururin_turn', 'hane_tatamu']),
      M('breaker', 'mukuroryu', 'infiltrator', 'one_glasses', 'おくびょう', 'CS', ['obake_dama', 'hoshifuru_ryuu', 'homura_ibuki', 'hirahira_gaeri']),
    ],
  },

  // 79. 最速雪壁ルリバナ×腹太鼓ノブスマ×からやぶ超積み展開
  {
    id: 'newera_snow_veil',
    cls: 'ふぶき の せんじゅつか',
    name: 'ルリカ',
    archetype: '最速雪壁積み：ルリバナ×腹太鼓ノブスマ×グレンオウ',
    concept: 'S112 の雪降らしルリバナが上からオーロラベールを貼り、腹太鼓ちからもちノブスマ・からやぶサザエキ・竜舞グレンオウ・ばけのかわツクモビナ・悪巧みヌエガミの 5 連積みリレーで制圧。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1910,
    intro: 'まっしろ な かべ の なか で、 とまらない つみ リレー を はじめる わよ！',
    lose: 'オーロラ の かべ ごと うちぬかれた わ…… すごい かりょく ね！',
    team: [
      M('lead', 'ruribana', 'snow_warning', 'long_clay', 'おくびょう', 'CS', ['nijiiro_tobari', 'shimikomu_reiki', 'tsukiakari_hou', 'mouichido']),
      M('sweeper', 'nobusuma', 'huge_power', 'full_berry', 'いじっぱり', 'HA', ['ichikabachika', 'shinobiyori', 'dashinuki_attack', 'ikitsugi_punch']),
      M('sweeper', 'sazaeki', 'sturdy', 'white_herb', 'いじっぱり', 'AS', ['kara_yaburi', 'mizukiri_yaiba', 'iwadama_rensha', 'tsurara_renda']),
      M('sweeper', 'tsukumobina', 'disguise', 'power_orb', 'ようき', 'AS', ['isami_mai', 'otenba_rush', 'urameshi_konbou', 'shinobiyori']),
      M('sweeper', 'gurenou', 'multiscale', 'heavy_boots', 'ようき', 'AS', ['ten_ni_noboru_mai', 'hidaruma_tackle', 'ooyure', 'hane_tatamu']),
      M('sweeper', 'nuegami', 'adaptability', 'endure_sash', 'おくびょう', 'CS', ['yamiyo_mai', 'tsukiakari_hou', 'hisohiso_sakusen', 'hirahira_gaeri']),
    ],
  },

  // 80. 旧環境王者×新環境怪物ハイブリッドBIG6
  {
    id: 'newera_old_meets_new',
    cls: 'グランドマスター',
    name: 'ツグミ',
    archetype: '新旧融合BIG6：スナハヤテ×カグラビ×ヌエガミ',
    concept: '旧環境の二大王者スナハヤテ＆カグラビに、新環境の怪物ヌエガミ・物理要塞ワダツミ・こがねのまもりオウゴンキ・グラスアオガネを融合させた現環境最強候補ハイブリッド。',
    sprite: 'ace_f',
    bgm: 'champion_battle',
    rating: 1940,
    intro: 'ふるき おうじゃ と あらたな かいぶつ、 ふたつ の じだい の けっしょう よ！',
    lose: 'しんきゅう さいきょう の ならび を こえて くる とは…… おみごとね！',
    team: [
      M('sweeper', 'sunahayate', 'multiscale', 'one_band', 'ようき', 'AS', ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku']),
      M('sweeper', 'kagurabi', 'magic_guard', 'one_scarf', 'おくびょう', 'CS', ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami']),
      M('sweeper', 'nuegami', 'adaptability', 'power_orb', 'おくびょう', 'CS', ['yamiyo_mai', 'tsukiakari_hou', 'hisohiso_sakusen', 'hirahira_gaeri']),
      M('wall', 'wadatsumi', 'unaware', 'heavy_boots', 'わんぱく', 'HB', ['yuge_bakuhatsu', 'dosshiri_press', 'kururin_turn', 'hane_tatamu']),
      M('breaker', 'ougonki', 'golden_guard', 'one_glasses', 'ひかえめ', 'HC', ['kogane_ame', 'obake_dama', 'ikazuchi_ya', 'torikaekko']),
      M('wall', 'aogane', 'grassy_surge', 'moss', 'わんぱく', 'HB', ['wakaba_slash', 'kanazuchi_uchi', 'suitori_tane', 'mochimono_otoshi']),
    ],
  },
];
