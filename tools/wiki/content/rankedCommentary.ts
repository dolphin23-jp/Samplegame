/**
 * ランクバトル（6→3・1,200 構築・60,000 戦 ＆ PSRO 収束研究 M* 28,708 戦）の実績に基づく
 * 上位構築・採用上位モンスターの実戦攻略解説データ。
 *
 * - すべての {sp:id} / {move:id} / {ab:id} / {item:id} は Wiki ビルド時に検証されクリックリンクへ変換される。
 * - 実測 Elo・勝率・採用数などの数値は guideAuto.ts / collect.ts が最新実測データから自動結合する。
 */

export interface RankedBuildGuide {
  /** ALL_RANKED_TEAMS 上の構築 ID（実測 Elo・勝敗・6 体構成を自動参照） */
  teamId: string;
  /** 位置づけラベル（例: 6万戦 Elo 1位 / PSRO M* 首位） */
  badge: string;
  /** 強み・勝ち筋 */
  strength: string;
  /** 選出・動かし方のコツ */
  howToPlay: string;
  /** 主な対策・苦手相手 */
  counters: string;
}

export interface RankedSpeciesGuide {
  /** 種族 ID */
  id: string;
  /** 主な役割 */
  role: string;
  /** 採用理由・環境での強み */
  strength: string;
  /** 定番型・注目新型 */
  signatureSets: string;
  /** 対面時の対策ポイント */
  counters: string;
}

export const RANKED_TOP_BUILD_GUIDES: readonly RankedBuildGuide[] = [
  {
    teamId: 'sample_big5_hybrid',
    badge: '6万戦 Elo 1位 / M* 復権',
    strength: '環境トップクラスの総合値を持つ新BIG5（{sp:yabusame}・{sp:aogane}・{sp:bakugan}・{sp:kurageno}・{sp:enzan}）に{ab:magic_guard}{sp:akemiko}を添えた隙のない王道。対面・サイクル・先制の全てを高い水準でこなす。',
    howToPlay: '{sp:aogane}の{ab:grassy_surge}と{sp:kurageno}で盤面を整え、{sp:bakugan}の{item:weakness_policy}や{item:one_scarf}{sp:yabusame}で締める。全世代統合 PSRO でも最新王者（オボロ×フユガネ軸）へ 68% で勝ち越す底力を持つ。',
    counters: '能力反転で受けを崩す{sp:sakamaki}＆{sp:gouriki}のあまのじゃく二枚看板や、{ab:prankster}{sp:nuegami}＋{sp:sasorion}の起点展開。',
  },
  {
    teamId: 'sample_contrary_sniper',
    badge: '6万戦 Elo 2位 / M* 2位(14.0%)',
    strength: '{ab:contrary}の{sp:sakamaki}と{sp:gouriki}が攻撃しながら能力を積み上げ、受け出しを許さない超火力対面。悪鋼{sp:kagegatana}が{sp:kumoei}・エスパー系への強力なメタとして機能する。',
    howToPlay: '{sp:aogane}や{sp:kurageno}で有利対面を作り、{sp:sakamaki}の{move:hoshifuru_ryuu}・{move:kusabana_arashi}や{sp:gouriki}の{move:zenryoku_randa}・{move:gyakufuu_kairiki}で一気に崩す。',
    counters: '龍舞{sp:shinkaiou}＋{ab:iron_core}{sp:fuyugane}（対あまのじゃく 88%）や、超高速の{sp:mukuroryu}・{sp:shidenka}、{ab:mold_breaker}{sp:oboromusha}。',
  },
  {
    teamId: 'sample_prankster_sasorion',
    badge: '6万戦 Top5 / M* 3位(13.0%)',
    strength: '{ab:prankster}{sp:nuegami}の先制{move:sutezerifu}・{move:mouichido}・{move:shibire_nami}で相手を縛り、{ab:poison_heal}{sp:sasorion}の{move:isami_mai}＋{move:migawari_ningyou}で詰ませる研究発掘の新機軸。',
    howToPlay: '初手{sp:nuegami}で相手の積みや補助技を{move:mouichido}でロックし、{move:sutezerifu}から安全に{sp:sasorion}や{sp:bakugan}を着地させる。あまのじゃく×クモエイ軸へ 90%、オボロ×フユガネ軸へも 57〜68% と有利。',
    counters: '悪戯心を無効化する悪タイプ（{sp:hoshiyomi}・{sp:shinkaiou}）、変化技完全無効の{ab:golden_guard}{sp:ougonki}、先制変化技を封じる{ab:psychic_surge}{sp:mahoroba}。',
  },
  {
    teamId: 'sample_mstar_oboro_fuyugane',
    badge: 'PSRO M* 首位(40.5%) / 脱クモエイ完成形',
    strength: '3 世代進化的探索で発掘された新世代王者。{sp:kumoei}も{sp:aogane}も使わず、{ab:mold_breaker}{item:power_orb}{sp:oboromusha}と{ab:iron_core}{sp:fuyugane}が上位メタの防御特性を貫通する。',
    howToPlay: '再生力{item:battle_vest}{sp:shimakujira}とHB{move:fukai_kokyuu}{sp:akemiko}で殴り合いを制し、削れた相手を{sp:oboromusha}（{ab:solid_rock}や{ab:levitate}無視）と{item:one_scarf}{sp:yabusame}で一掃する。',
    counters: '対面性能で殴り勝つ新BIG5ハイブリッド（68%）、{sp:kumoei}入りあまのじゃく融合（60%）、{ab:prankster}{sp:nuegami}×{sp:sasorion}（57%）。',
  },
  {
    teamId: 'sample_electric_grass_surge',
    badge: '6万戦 Top7 / M* 4.6%',
    strength: '{ab:electric_surge}{sp:shidenka}と{ab:grassy_surge}{sp:aogane}の二重フィールドで相手フィールドを上書きしつつ、{ab:volt_absorb}{sp:himeikazuchi}・{sp:kurageno}・{sp:enzan}で固めた高速サイクル。',
    howToPlay: '氷電範囲の{sp:shidenka}で龍・飛行・水へ圧力をかけ、{move:inazuma_gaeri}と{move:hirahira_gaeri}の対面操作から高火力を通す。',
    counters: '高耐久炎受け（HB{sp:akemiko}・{sp:enzan}）や、エレキ＆グラス双方に耐性を持つ{sp:aogane}・{sp:sakamaki}。',
  },
  {
    teamId: 'sample_modern_stall',
    badge: 'M* 4.4% / 脱BIG5 現代要塞',
    strength: '{ab:regenerator}の{sp:shimakujira}＆{sp:shikkui}、積み無効の{ab:unaware}{sp:wadatsumi}、変化技無効の{ab:golden_guard}{sp:ougonki}の鉄壁 4 枚に、珠{sp:kumoei}と弱保{sp:bakugan}の勝ち筋を融合。',
    howToPlay: '物理・特殊・積み・状態異常の全てを 4 枚の要塞でいなしたのち、反動ゼロの{sp:kumoei}や{move:hisohiso_sakusen}{sp:ougonki}で安全に詰め切る。',
    counters: '{ab:contrary}で強制火力上昇する{sp:sakamaki}＆{sp:gouriki}や、{ab:unaware}を無視する{ab:mold_breaker}{sp:oboromusha}。',
  },
  {
    teamId: 'sample_contrary_kumoei',
    badge: 'M* 4位(9.8%) / PSRO RR 61.6%',
    strength: 'あまのじゃく二枚看板に、Wave 1 最大の発掘である{ab:magic_guard}{item:power_orb}{sp:kumoei}を合流させた超破壊力ハイブリッド。全世代総当たり勝率 61.6%（全体 2 位）。',
    howToPlay: '{sp:sakamaki}・{sp:gouriki}・{sp:kumoei}の 3 枚で相手の受けを完全に破壊し、{sp:bakugan}と{sp:aogane}の先制技で縛る。オボロ×フユガネ軸へ 60%、龍舞シンカイオウ軸へ 74% と極めて強い。',
    counters: '悪戯心{sp:nuegami}×{sp:sasorion}（10〜16% と大幅不利）および{sp:kagegatana}入りのあまのじゃくスナイパー。',
  },
  {
    teamId: 'sample_contrary_prankster',
    badge: 'PSRO 総当たり 1位(66.6%) / 進化G3',
    strength: '3 世代進化的探索が生み出した異色融合。あまのじゃく二枚看板に{ab:prankster}{sp:nuegami}とHB{sp:enzan}を組み込み、悪戯心サソリオン（90%）や龍舞シンカイオウ（78%）を圧倒。',
    howToPlay: '{sp:nuegami}の{move:sutezerifu}から無傷で{sp:sakamaki}・{sp:gouriki}・{sp:bakugan}を降臨させ、1 ターンの猶予で試合を決める。',
    counters: '同型以上の対あまのじゃく性能を持つ{sp:kagegatana}入りあまのじゃくスナイパーや、オボロ×フユガネ軸（{sp:shimakujira}＋{sp:fuyugane}）。',
  },
  {
    teamId: 'sample_kumoei_big5',
    badge: '対ラダー上位 85% / 汎用完成系',
    strength: '新BIG5ハイブリッドの 6 枠目を{ab:magic_guard}{item:power_orb}{sp:kumoei}へ進化させた王道構築。Wave 1–3 独立追試で対上位ラダー勝率 85.0%・極端不利ほぼゼロの圧倒的安定感を証明。',
    howToPlay: '地面無効・定数ダメージ無効の{sp:kumoei}が{sp:kurageno}・{sp:bakugan}・{sp:aogane}・{sp:enzan}をまとめて見られるため、選出しやすくランク上げの軸として非常に優秀。',
    counters: '悪鋼{sp:kagegatana}、氷鋼{sp:fuyugane}、{ab:mold_breaker}{sp:oboromusha}、およびあまのじゃく×クモエイ融合。',
  },
  {
    teamId: 'sample_shinkaiou_fuyugane',
    badge: 'Wave 3 準優勝(28.5%) / 対メタ特化',
    strength: '{ab:strong_jaw}{move:ten_ni_noboru_mai}{sp:shinkaiou}・{ab:iron_core}{item:battle_vest}{sp:fuyugane}・{item:one_scarf}{sp:hoshiyomi}で、あまのじゃく二枚看板（88%）と悪戯心サソリオン（78%）を両撃破する対上位特化構築。',
    howToPlay: '悪 2 体（{sp:shinkaiou}・{sp:hoshiyomi}）で悪戯心をシャットアウトし、{sp:fuyugane}の{ab:iron_core}で急所と防御上昇を無視しながら、HB{sp:akemiko}と龍舞{sp:shinkaiou}で抜き切る。',
    counters: '{sp:kumoei}を擁するあまのじゃく×クモエイ軸や、格闘打点で{sp:fuyugane}＆{sp:shinkaiou}を貫く{sp:oboromusha}。',
  },
];

export const RANKED_SPECIES_GUIDES: readonly RankedSpeciesGuide[] = [
  {
    id: 'aogane',
    role: 'グラス展開・先制物理崩し',
    strength: '選出数 1 位・勝率 58% 超の環境基盤。{ab:grassy_surge}による自動回復＆地面半減と、先制一致{move:wakaba_slash}による縛り性能が唯一無二。',
    signatureSets: '{item:one_band}HA（{move:wakaba_slash}／{move:taiboku_otoshi}／{move:kanazuchi_uchi}／{move:hirahira_gaeri}）が鉄板。HB{ab:iron_barbs}{item:spike_helmet}型も存在。',
    counters: '炎技で 4 倍を突ける{sp:akemiko}・{sp:enzan}・{sp:bakugan}、草鋼両半減の{sp:gurenou}や{ab:psychic_surge}{sp:mahoroba}（先制封じ）。',
  },
  {
    id: 'shimakujira',
    role: '再生力特殊クッション・両受け',
    strength: '選出数 2 位・勝率 60.9% を誇る現環境屈指のサイクル要員。H135/B108/D108 の数値と{ab:regenerator}により、殴り合いながら何度でも受け出せる。',
    signatureSets: '{ab:regenerator}{item:battle_vest}HC（{move:oonami_zabun}／{move:kusabana_arashi}／{move:reiki_beam}／{move:daichi_unari}）が M* 主力。{item:moss}HD型や{move:kururin_turn}型も強力。',
    counters: '毒・虫・飛行で弱点を突ける{sp:kurageno}・{sp:kumoei}、および高火力草龍の{sp:sakamaki}。',
  },
  {
    id: 'himeikazuchi',
    role: '高速特殊サイクル・電気無効',
    strength: '選出数 3 位・選出率 62% 超の汎用高速枠。電妖の優秀な耐性と{ab:volt_absorb}で{sp:shidenka}や{move:inazuma_gaeri}を止めつつ対面操作できる。',
    signatureSets: '{item:one_scarf}CS や{item:battle_vest}HC（{move:ikazuchi_ya}／{move:tsukiakari_hou}／{move:reiki_beam}／{move:inazuma_gaeri}）。{ab:competitive}採用も脅威。',
    counters: '草鋼{sp:aogane}、高特防毒水{sp:kurageno}、および地面高火力（{sp:enzan}・{sp:sasorion}）。',
  },
  {
    id: 'sunahayate',
    role: 'マルスケ対面エース・先制神速',
    strength: '旧 BIG6 時代からの万能物理枠。{ab:multiscale}による行動保証と高火力{move:ooyure}・{move:hayabusa_otoshi}・{move:hayate_gotoku}で対面性能が高い。',
    signatureSets: '{ab:multiscale}{item:one_band}AS や{item:heavy_boots}龍舞型。砂パでは{ab:sand_rush}で高速エース化。',
    counters: '氷 4 倍を突ける{sp:fuyugane}・{sp:shidenka}・{sp:kurageno}（{move:reiki_beam}）、および{ab:iron_barbs}物理受け。',
  },
  {
    id: 'kagurabi',
    role: 'S122 超高速霊妖アタッカー',
    strength: 'S122 の素早さと霊妖の広範囲で{sp:sakamaki}・{sp:gouriki}・{sp:kumoei}・{sp:mukuroryu}の上から弱点を突ける高速枠。',
    signatureSets: '{ab:magic_guard}{item:power_orb}CS や{item:one_scarf}／{item:endure_sash}（{move:obake_dama}／{move:tsukiakari_hou}／{move:homura_ibuki}／{move:hisohiso_sakusen}）。',
    counters: '悪鋼{sp:kagegatana}、氷鋼{sp:fuyugane}、特殊耐久に優れる{sp:kurageno}・{sp:shimakujira}。',
  },
  {
    id: 'oboromusha',
    role: '型破り貫通エース（M* 王者の中核）',
    strength: 'M* 収束王者（W4-E5）の切り札。{ab:mold_breaker}で{sp:bakugan}の{ab:solid_rock}や{sp:kurageno}の{ab:levitate}・{sp:wadatsumi}の{ab:unaware}を無視し、霊闘の無効化されにくい範囲で全抜きを狙う。',
    signatureSets: '{ab:mold_breaker}{item:power_orb}AS（{move:zenryoku_randa}／{move:urameshi_konbou}／{move:shinobiyori}／{move:isami_mai}）が M* 主軸。{item:endure_sash}・{item:one_scarf}（{ab:justified}）型も多彩。',
    counters: 'HB{sp:akemiko}・{sp:enzan}などの高耐久物理受け、または上からフェアリー／飛行で縛れる{sp:akemiko}・{sp:kumoei}・{sp:nuegami}。',
  },
  {
    id: 'bakugan',
    role: '弱保剣舞エース・環境最大の大黒柱',
    strength: '選出率 66.5%・勝率 61.3%・M* 収束環境実効採用 81.4% の絶対的アンカー。{ab:solid_rock}で弱点を耐えて{item:weakness_policy}を発動させ、岩炎＋先制{move:ishitsubute_gatling}で試合をひっくり返す。',
    signatureSets: '{ab:solid_rock}{item:weakness_policy}HA（{move:isami_mai}／{move:gake_kuzushi}／{move:hidaruma_tackle}／{move:ishitsubute_gatling}）。地面無効の{ab:earth_eater}型も要注意。',
    counters: '弱保を起動せず一撃で落とせる{ab:mold_breaker}{sp:oboromusha}、水高火力（{sp:kurageno}・{sp:shimakujira}・{sp:shinkaiou}）、積み無視の{ab:unaware}{sp:wadatsumi}。',
  },
  {
    id: 'yabusame',
    role: '最速級スカーフ狙撃・対面操作',
    strength: 'M* 実効採用 75.0% のスピードコントロールの要。水龍の優秀な耐性と{ab:sniper}の 2.25 倍急所＋{move:inazuma_gaeri}・{move:shizuku_uchi}で試合テンポを握る。',
    signatureSets: '{ab:sniper}{item:one_scarf}CS（{move:hoshifuru_ryuu}／{move:itten_nerai}／{move:shizuku_uchi}／{move:inazuma_gaeri}、S 調整カスタム EV）や{item:crit_lens}型。',
    counters: '急所を完全無効化する{ab:iron_core}{sp:fuyugane}、電気吸収{sp:himeikazuchi}、草鋼{sp:aogane}、再生力{sp:shimakujira}。',
  },
  {
    id: 'kurageno',
    role: '浮遊チョッキ特殊要塞・先発適性',
    strength: '選出勝率 59.8%・先発率 50.9% の超安定特殊タンク。水毒＋{ab:levitate}で地面弱点が消え、C130 の{move:moudoku_shio}・{move:doku_dango}・{move:reiki_beam}＋先制{move:shizuku_uchi}で対面を制圧する。',
    signatureSets: '{ab:levitate}{item:battle_vest}HC（{move:moudoku_shio}／{move:doku_dango}／{move:reiki_beam}／{move:shizuku_uchi}）が王道。{item:spike_helmet}HD再生型も強力。',
    counters: 'エスパー打点で抜群を突く{sp:kumoei}・{sp:mahoroba}・{sp:hoshiyomi}、電気高火力の{sp:shidenka}・{sp:himeikazuchi}、{ab:mold_breaker}地面技。',
  },
  {
    id: 'akemiko',
    role: 'HB 瞑想月光エース ＆ 高速特殊崩し',
    strength: '上位勢の中でトップとなる選出勝率 61.5% を記録。従来の高速 CS 型に加え、チャレンジャー研究で発掘された「HB 瞑想月光型」が物理・特殊の双方を起点に全抜きする。',
    signatureSets: '新型 HB {ab:purifying_flame}{item:moss}（{move:fukai_kokyuu}／{move:homura_odori}／{move:tsukiakari_hou}／{move:tsukiyo_iyashi}）と、{ab:magic_guard}{item:power_orb}CS 型の二枚看板。',
    counters: '水毒{sp:kurageno}、再生力水草{sp:shimakujira}、高火力岩の{sp:bakugan}、積み無視の{ab:unaware}{sp:wadatsumi}。',
  },
  {
    id: 'fuyugane',
    role: '対クモエイ・対急所・対龍の要（M* 大躍進）',
    strength: 'Wave 3–4 で一躍トップメタへ躍り出た氷鋼ブレイカー。飛・超・草・龍・妖・毒の全てに耐性を持ち、{ab:iron_core}で{sp:yabusame}の急所や防御上昇も貫通する。',
    signatureSets: '{ab:iron_core}{item:heavy_boots}／{item:battle_vest}HA（{move:tetsukabuto_zutsuki}／{move:hyouga_otoshi}／{move:subayai_tsurara}／{move:ooyure}）。',
    counters: '炎・格闘の 4 倍弱点（{sp:oboromusha}・{sp:akemiko}・{sp:enzan}・{sp:bakugan}・{sp:gouriki}）。',
  },
  {
    id: 'sakamaki',
    role: 'あまのじゃく特殊破壊エース',
    strength: '選出率 67.9%・勝率 57.9%。{ab:contrary}により{move:hoshifuru_ryuu}・{move:kusabana_arashi}を撃つだけで特攻が 2 段階上昇し、並の特殊受けを吹き飛ばす。',
    signatureSets: '{ab:contrary}{item:wise_glasses}HC（耐久調整）または{item:endure_sash}／{item:one_scarf}CS（{move:hidamari_hou}／{move:homura_ibuki}／{move:hoshifuru_ryuu}／{move:kusabana_arashi}）。',
    counters: '氷 4 倍の先制・高速打点（{sp:fuyugane}・{sp:shidenka}・{sp:kurageno}）、{sp:mukuroryu}、および{ab:prankster}{sp:nuegami}の妨害。',
  },
  {
    id: 'gokousou',
    role: '日照り＋トリックルーム始動',
    strength: '驚異の選出率 88.3%・先発率 68.9%。1 体で晴れと{move:sakasama_heya}の 2 軸を起動でき、{sp:enzan}・{sp:bakugan}・{sp:sakamaki}を強力に支援する。',
    signatureSets: '{ab:drought}{item:heavy_boots}HB（{move:sakasama_heya}／{move:shakunetsu_hou}／{move:hidamari_hou}／{move:hibikiwataru_koe}）。',
    counters: '先発からの{move:mouichido}・{move:akkanbee}、天候上書き（雨・砂・雪）、および高火力特殊受けの{sp:kurageno}。',
  },
  {
    id: 'nuegami',
    role: '悪戯心起点 ＆ 適応力超火力の二面性',
    strength: '選出勝率 57.5%。従来の{ab:adaptability}超火力型に加え、研究で確立した「{ab:prankster}起点型」により、見せ合い段階で型を読み違えると即崩される最凶の 600 族。',
    signatureSets: '{ab:prankster}{item:heavy_boots}CS（{move:sutezerifu}／{move:mouichido}／{move:shibire_nami}／{move:yamiyo_mai}）と、{ab:adaptability}{item:one_glasses}／{item:power_orb}型。',
    counters: '悪戯心無効の悪タイプ（{sp:hoshiyomi}・{sp:shinkaiou}・{sp:kagegatana}）、変化技無効{ab:golden_guard}{sp:ougonki}、{ab:psychic_surge}{sp:mahoroba}。',
  },
  {
    id: 'enzan',
    role: '物理要塞 ＆ 日照り・型破り炎地',
    strength: '先発率 60.0%・選出率 75.6% の盤石な炎地タンク。HB{ab:mold_breaker}型は物理受けと高速再生を両立しつつ、{sp:kurageno}の{ab:levitate}や{sp:bakugan}の{ab:solid_rock}を貫通する。',
    signatureSets: 'HB{ab:mold_breaker}{item:moss}（{move:hidaruma_tackle}／{move:hitoyasumi}／{move:doshin_doshin}／{move:gacchiri_guard}）や{ab:drought}晴れ始動型。',
    counters: '水特殊高火力（{sp:shimakujira}・{sp:kurageno}・{sp:yabusame}）および地面無効の{sp:kumoei}。',
  },
  {
    id: 'mahoroba',
    role: 'サイコフィールド先制封じ・特殊要塞',
    strength: '選出率 60.3%・勝率 55.9%。{ab:psychic_surge}で{move:wakaba_slash}・{move:ishitsubute_gatling}・{move:subayai_tsurara}・{move:dashinuki_attack}・{ab:prankster}を一挙に封鎖する環境メタの要。',
    signatureSets: '{ab:psychic_surge}{item:battle_vest}HC（{move:yume_hadou}／{move:kogane_ame}／{move:tsukiakari_hou}／{move:giniro_beam}）や{item:endure_sash}瞑想型。',
    counters: '悪・炎・地面の高火力（{sp:bakugan}・{sp:enzan}・{sp:hoshiyomi}・{sp:sasorion}）と別フィールドによる上書き。',
  },
  {
    id: 'gurenou',
    role: 'マルスケ 600 族龍舞／眼鏡エース',
    strength: '選出率 74.8%。炎龍の優秀な耐性（草 4 倍半減・炎鋼電半減）と{ab:multiscale}で{sp:aogane}や{sp:fuyugane}を起点にできる。',
    signatureSets: '{ab:multiscale}{item:heavy_boots}AS龍舞（{move:ten_ni_noboru_mai}／{move:hidaruma_tackle}／{move:ryuu_tsumeato}／{move:hane_tatamu}）または{item:one_band}／{item:one_glasses}型。',
    counters: 'フェアリー打点（{sp:akemiko}・{sp:himeikazuchi}）、岩打点{sp:bakugan}、上から縛る{item:one_scarf}{sp:yabusame}。',
  },
  {
    id: 'ougonki',
    role: '変化技完全無効・対悪戯心＆受け崩し',
    strength: '勝率 52.8%。{ab:golden_guard}により{sp:nuegami}の補助技・状態異常・挑発系をすべてシャットアウトし、{move:hisohiso_sakusen}＋{move:kogane_ame}で受けループも粉砕する。',
    signatureSets: 'HB{ab:golden_guard}{item:covert_cloak}／{item:moss}（{move:hisohiso_sakusen}／{move:kogane_ame}／{move:obake_dama}／{move:hitoyasumi}）や{item:one_glasses}型。',
    counters: '炎・悪・地面の直接火力（{sp:bakugan}・{sp:akemiko}・{sp:enzan}・{sp:hoshiyomi}・{sp:shinkaiou}）。',
  },
  {
    id: 'gouriki',
    role: 'あまのじゃく物理エース・高耐久崩し',
    strength: '選出勝率 55.1%。{ab:contrary}の{move:zenryoku_randa}（BD 上昇！）と{move:gyakufuu_kairiki}（AB 上昇！）で殴りながら要塞化する唯一無二の物理アタッカー。',
    signatureSets: '{ab:contrary}{item:resist_fairy}AS（{move:zenryoku_randa}／{move:gyakufuu_kairiki}／{move:ukiishi_wana}／{move:dashinuki_attack}）や{item:one_scarf}型。',
    counters: 'フェアリー 4 倍（{sp:akemiko}・{sp:kagurabi}・{sp:himeikazuchi}）、飛行打点の{sp:kumoei}、霊闘{sp:oboromusha}。',
  },
  {
    id: 'hoshiyomi',
    role: '悪超 S112 天測スカーフ・対クモエイ',
    strength: 'Wave 3 準優勝軸の中核。エスパー・悪戯心無効の悪タイプと C136 の{ab:tensoku}補正、さらに{move:sutezerifu}によるサイクル適性を併せ持つ。',
    signatureSets: '{ab:tensoku}{item:one_scarf}CS（{move:yozora_no_shirube}／{move:fushigina_katamari}／{move:yakiharai}／{move:sutezerifu}）や{item:endure_sash}悪巧み型。',
    counters: '虫 4 倍（{move:hirahira_gaeri}）、フェアリー高火力（{sp:akemiko}・{sp:kagurabi}）、悪半減の{sp:gouriki}・{sp:shinkaiou}。',
  },
  {
    id: 'kumoei',
    role: 'マジガ珠メタ破壊エース（研究最大の覚醒枠）',
    strength: '旧環境 4/1200（勝率 40.2%）から、「{ab:magic_guard}＋{item:power_orb}」の発掘により採用 102/1200・勝率 53.1%（対上位ラダー勝率 85% 構築の核）へ大覚醒した飛超 580 族。',
    signatureSets: '{ab:magic_guard}{item:power_orb}CS（{move:fushigina_katamari}／{move:ookaze_uzu}／{move:oonami_zabun}／{move:hane_tatamu}）を筆頭に、{item:one_glasses}・{item:one_scarf}・HB{move:fukai_kokyuu}・{item:endure_sash}{move:hisohiso_sakusen}の 7 型へ多様化。',
    counters: '悪鋼{sp:kagegatana}、氷鋼{sp:fuyugane}、高速霊/電/氷の{sp:oboromusha}・{sp:shidenka}・{sp:kagurabi}・{sp:hoshiyomi}。',
  },
  {
    id: 'kagegatana',
    role: '悪鋼対クモエイ＆先制アサシン',
    strength: '悪鋼の固有耐性で{sp:kumoei}・{sp:hoshiyomi}・{sp:sakamaki}・{ab:prankster}{sp:nuegami}に強く、あまのじゃく二枚看板が対クモエイ軸に 90% 勝つ陰の立役者。',
    signatureSets: '{ab:technician}{item:charm_dark}／{item:super_belt}HA（{move:garigari_kajiri}／{move:kanazuchi_uchi}／{move:yumeiro_hikari}／{move:uraomote_giri}）や{item:endure_sash}型。',
    counters: '格闘 4 倍（{sp:oboromusha}・{sp:gouriki}）、炎・地面打点（{sp:bakugan}・{sp:enzan}・{sp:akemiko}）。',
  },
  {
    id: 'wadatsumi',
    role: '天然物理要塞・積みストッパー',
    strength: '{ab:unaware}と H115/B130 の飛水耐性で、{sp:bakugan}・{sp:sasorion}・{sp:gouriki}・{sp:shinkaiou}の物理積みを 1 体で受け止める要塞の要。',
    signatureSets: '{ab:unaware}{item:heavy_boots}HB（{move:yuge_bakuhatsu}／{move:dosshiri_press}／{move:hiebie_kiri}／{move:hane_tatamu}）。',
    counters: '電気 4 倍（{sp:shidenka}・{sp:himeikazuchi}・{move:inazuma_gaeri}）および天然貫通の{ab:mold_breaker}{sp:oboromusha}。',
  },
  {
    id: 'shinkaiou',
    role: '龍舞頑丈顎エース ＆ 威嚇クッション',
    strength: 'Wave 3 で M2 均衡を動かした水悪 600 族。エスパー・悪戯心無効＋水耐性を持ち、{ab:strong_jaw}補正の{move:garigari_kajiri}と先制{move:shibuki_dash}で抜き性能が高い。',
    signatureSets: '{ab:strong_jaw}{item:power_orb}AS（{move:ten_ni_noboru_mai}／{move:garigari_kajiri}／{move:sakamaku_taki}／{move:shibuki_dash}）または{ab:intimidate}{item:battle_vest}HA型。',
    counters: '草鋼{sp:aogane}の{move:wakaba_slash}、フェアリー（{sp:akemiko}・{sp:himeikazuchi}）、格闘{sp:oboromusha}・{sp:gouriki}。',
  },
  {
    id: 'sasorion',
    role: 'ポイヒ剣舞みがわり詰ませエース',
    strength: '選出勝率 54.0%・M* 3 位軸のフィニッシャー。{ab:poison_heal}の毎ターン 1/8 回復＋状態異常無効を盾に、{move:migawari_ningyou}と{move:isami_mai}で中低速を完全に詰ませる。',
    signatureSets: '{ab:poison_heal}{item:poison_orb}AS（{move:isami_mai}／{move:ooyure}／{move:mochimono_otoshi}／{move:migawari_ningyou}）または HB まもみが型。',
    counters: '氷・草・フェアリーの高火力（{sp:fuyugane}・{sp:shidenka}・{sp:akemiko}・{sp:aogane}）および身代わり貫通の音技・連続技。',
  },
  {
    id: 'shikkui',
    role: '再生力ノーマルゴースト物理受け',
    strength: '選出勝率 55.8%。無霊の優秀な 3 無効（無・霊・闘）と{ab:regenerator}により、{sp:oboromusha}などの霊闘打点を完封できる受け攻めの名脇役。',
    signatureSets: '{ab:regenerator}{item:spike_helmet}／{item:moss}HB（{move:urameshi_konbou}／{move:dosshiri_press}／{move:yurameku_hidama}／{move:hitoyasumi}）。',
    counters: '悪高火力（{sp:shinkaiou}・{sp:hoshiyomi}・{sp:kagegatana}・{sp:gouriki}）および特殊高火力（{sp:sakamaki}・{sp:akemiko}・{sp:kumoei}）。',
  },
];

export const RANKED_SPECIES_GUIDE_BY_ID: Readonly<Record<string, RankedSpeciesGuide>> = Object.fromEntries(
  RANKED_SPECIES_GUIDES.map((g) => [g.id, g]),
);
