/**
 * ランクバトル（6→3・1,200 構築・60,000 戦ログ ＆ Wave 1〜4＋PSRO 収束研究 M* 28,708 戦）の
 * 検証結果と実戦ログに基づく、上位 12 構築・採用上位＆環境中核 30 モンスターの詳細攻略解説データ。
 *
 * - すべての {sp:id} / {move:id} / {ab:id} / {item:id} は Wiki ビルド時に検証されクリックリンクへ変換される。
 * - 実測 Elo・60,000 戦個別ログ集計・PSRO 12×12 行列は rankedLogMetrics.ts / collect.ts から自動結合する。
 */
export {
  PSRO_12_MATRIX,
  PSRO_MAX_EXPLOIT_PCT,
  BUILD_LOG_METRICS,
  SPECIES_LOG_METRICS,
  type PsroChampionRow,
  type BuildLogMetrics,
  type SpeciesSetLogStat,
  type SpeciesLogMetrics,
} from './rankedLogMetrics';

export interface RankedBuildGuide {
  /** ALL_RANKED_TEAMS 上の構築 ID（実測 Elo・勝敗・6 体レシピ・6万戦ログを自動参照） */
  teamId: string;
  /** 位置づけラベル（例: 6万戦 Elo 1位 / M* 復権） */
  badge: string;
  /** PSRO M* / Wave 1–4 での検証実績サマリー */
  mstarSummary: string;
  /** PSRO 12王者総当たり・Wave 3–4 直接対決での主な有利／不利（検証ログ準拠） */
  psroMatchups: {
    good: string[];
    bad: string[];
  };
  /** 強み・勝ち筋（詳細） */
  strength: string;
  /** 選出パターン・立ち回り・カスタム調整の指針（6万戦ログ準拠） */
  howToPlay: string;
  /** 主な対策・苦手相手・崩し方 */
  counters: string;
}

export interface RankedSpeciesGuide {
  /** 種族 ID */
  id: string;
  /** 主な役割 */
  role: string;
  /** M* 収束環境での実効採用・研究推移 */
  mstarTrajectory: string;
  /** 採用理由・環境での強み（種族値・6万戦ログから判明した実態） */
  strength: string;
  /** 選出・運用・調整目安（先発/後発勝率差・カスタムEV・相棒シナジー） */
  selectionGuide: string;
  /** 定番型・注目高勝率型の要約 */
  signatureSets: string;
  /** 対面時の対策ポイント（6万戦ログの実測不利データ準拠） */
  counters: string;
}

export const RANKED_TOP_BUILD_GUIDES: readonly RankedBuildGuide[] = [
  {
    teamId: 'sample_big5_hybrid',
    badge: '6万戦 Elo 1位 / M* 5位復権(7.5%)',
    mstarSummary: 'M0 基準王者 → Wave 1 で一時脱落するも、PSRO 全世代統合リーグで最新王者オボロ×フユガネ軸へ 68% で勝ち越し M* 7.5% へ劇的復権（100戦 82勝18敗・R2100）。',
    psroMatchups: {
      good: [
        '対 [W2] 超高速ムクロ×シデンカ 93%',
        '対 [W1] HB瞑想アケミコ×オウゴンキ 83%',
        '対 [W2] 再生力要塞改 75%',
        '対 [W4-E5] オボロ×フユガネ軸 68%',
        '対 [W1] 悪戯心ヌエガミ×サソリオン 65%',
      ],
      bad: [
        '対 [M0/M1] あまのじゃくスナイパー 8%',
        '対 [W2] あまのじゃく×クモエイ融合 13%',
        '対 [M0] エレキ×グラス二重展開 24%',
        '対 [W1] クモエイ新BIG5改 40%',
      ],
    },
    strength: '環境最高クラスの対面数値を持つ新BIG5（{sp:yabusame}・{sp:aogane}・{sp:bakugan}・{sp:kurageno}・{sp:enzan}）に{ab:magic_guard}{item:power_orb}{sp:akemiko}を添えた隙のない万能スタン。60,000 戦ログでは{sp:aogane}（選出 86%・勝率 86%）と{sp:yabusame}（選出 69%・勝率 83%）が驚異的な安定感を叩き出し、汎用ラダー相手には圧倒的な勝率 82.0% を誇る。',
    howToPlay: '勝利時は平均 9.6 ターン決着、敗戦時は 12.9 ターンと明確な差が出ており、短期〜中期のテンポ勝負が理想。最頻選出は「{sp:aogane}先発 → {sp:bakugan}＋{sp:yabusame}」（15 回・勝率 93%）と「{sp:aogane}先発 → {sp:akemiko}＋{sp:yabusame}」（9 回・勝率 100%）。グラスフィールドで{sp:bakugan}や{sp:enzan}の地面弱点を和らげつつ、先制{move:wakaba_slash}と{item:one_scarf}{sp:yabusame}で縛り切る。上位カスタム帯では{sp:yabusame}（H4 C252 D32 S220）や{sp:aogane}（H212 A236 B28 D28 S4）の耐久調整が効く。',
    counters: 'PSRO ログが示す最大の天敵は能力反転で受けを吹き飛ばすあまのじゃく系統（対スナイパー 8%・対クモエイ融合 13%）。また 6 万戦ログ上でも{sp:oboromusha}（対選出 40%）・{sp:mahoroba}（63%）など先制封じや特性貫通に注意が必要。',
  },
  {
    teamId: 'sample_contrary_sniper',
    badge: '6万戦 Elo 2位 / M* 2位(14.0%)',
    mstarSummary: 'M1 首位（49.3%）→ M2 首位（31.0%）→ PSRO M* でも堂々 2 位（14.0%・定着確率 87.4%・総当たり 53.4%）。6万戦ラダーでも 81勝19敗（R2080）の超火力対面王者。',
    psroMatchups: {
      good: [
        '対 [M0] 新BIG5ハイブリッド 93%',
        '対 [W4-E3] あまのじゃく×悪戯心ヌエガミ 88%',
        '対 [W1] クモエイ新BIG5改 75%',
        '対 [W2] 再生力要塞改 70%',
        '対 [W2] あまのじゃく×クモエイ融合 68%',
      ],
      bad: [
        '対 [W3] 龍舞シンカイオウ×フユガネ 10%',
        '対 [W2] 超高速ムクロ×シデンカ 10%',
        '対 [W4-E5] オボロ×フユガネ軸 33%',
        '対 [M0] エレキ×グラス二重展開 35%',
      ],
    },
    strength: '{ab:contrary}の{sp:sakamaki}＆{sp:gouriki}が攻撃しながら能力を積み上げるため、受けサイクルや新BIG5系統（対93%・対要塞70%）を根底から破壊する。さらに悪鋼{sp:kagegatana}が{sp:kumoei}・エスパー系への強力な牽制となり、同系統ミラー（対 W4-E3 88%・対 W2-6 68%）でも最上位の強さを誇る。',
    howToPlay: '勝利平均 7.9 ターンという上位勢最速クラスの決着スピードが持ち味。6 万戦ログ上での最大の特徴は「{sp:gouriki}先発 51%（勝率 72%）」対「{sp:sakamaki}先発 0%（全 29 回すべて後発スイーパー選出・勝率 72%）」という明確な役割分担。主力 3 体選出は「{sp:gouriki}先発 → {sp:aogane}＋{sp:kurageno}」（15 回・87%）と「{sp:kurageno}先発 → {sp:aogane}＋{sp:yabusame}」（10 回・100%）。序盤は{sp:gouriki}の{move:gyakufuu_kairiki}や{sp:kurageno}で削り、中盤以降に無傷の{sp:sakamaki}を通す。',
    counters: 'PSRO ログでは氷・高速龍で上から縛る{sp:shinkaiou}×{sp:fuyugane}（勝率 10%）および超高速{sp:mukuroryu}×{sp:shidenka}（10%）、型破り{sp:oboromusha}×{sp:fuyugane}（33%）に明確な不利を取る。氷 4 倍の{sp:sakamaki}と妖 4 倍の{sp:gouriki}の弱点補完を{sp:kurageno}と{sp:aogane}で丁寧に守る必要がある。',
  },
  {
    teamId: 'sample_prankster_sasorion',
    badge: '6万戦 Elo 3位 / M* 3位(13.0%)',
    mstarSummary: 'Wave 1 独立追試 72.0%（S1→S2 回帰わずか -0.5%）で昇格。M1 12.5% → M2 20.9% → M3 23.0% → PSRO M* 3位（13.0%・定着確率 86.2%）。全世代を通じて生き残った稀代の対王者キラー。',
    psroMatchups: {
      good: [
        '対 [W2] あまのじゃく×クモエイ融合 93%',
        '対 [W2] 超高速ムクロ×シデンカ 78%',
        '対 [W4-E5] オボロ×フユガネ軸 57%（Wave 4 50戦では 68%）',
        '対 [W1] HB瞑想アケミコ×オウゴンキ 55%',
      ],
      bad: [
        '対 [W4-E3] あまのじゃく×悪戯心ヌエガミ 8%',
        '対 [W2] 再生力要塞改 10%',
        '対 [W3] 龍舞シンカイオウ×フユガネ 18%',
        '対 [W1] クモエイ新BIG5改 25%',
      ],
    },
    strength: '新BIG5 骨格（{sp:bakugan}・{sp:aogane}・{sp:kurageno}・{sp:yabusame}）の対面力を土台に、{ab:prankster}{sp:nuegami}（{move:sutezerifu}／{move:mouichido}／{move:shibire_nami}）と{ab:poison_heal}{sp:sasorion}（{move:isami_mai}＋{move:migawari_ningyou}）の 2 枚ギミックを組み込んだ構造。総当たり勝率（41.8%）以上に「上位 1 位（オボロ冬 57–68%）と 4 位（天邪クモ 93%）の両方に強い」メタ構造が M* 3 位定着の理由。',
    howToPlay: '6 万戦ラダーの汎用戦では{sp:aogane}（選出 87%）＋{sp:bakugan}（77%）＋{sp:yabusame}（66%）または{sp:kurageno}（40%・勝率 93%！）の強力スタン軸を軸に戦う（最頻選出「{sp:aogane}→{sp:bakugan}＋{sp:yabusame}」23 回・74%、「{sp:kurageno}→{sp:aogane}＋{sp:bakugan}」8 回・100%）。一方、対上位の積み・あまのじゃく・サイクル相手には{sp:nuegami}の{move:mouichido}→{move:sutezerifu}から{sp:sasorion}を無傷着地させて詰ませる二段構えが強力。',
    counters: '悪戯心を無効化する悪 2 枚入りの龍舞{sp:shinkaiou}×{sp:hoshiyomi}（18%）、変化技完全無効の{ab:golden_guard}{sp:ougonki}を擁する再生力要塞（10%）、同じ{sp:nuegami}を抱えつつあまのじゃく火力で上回る W4-E3（8%）が天敵。',
  },
  {
    teamId: 'sample_mstar_oboro_fuyugane',
    badge: 'PSRO M* 首位(40.5%) / 脱クモエイ完成形',
    mstarSummary: 'Wave 4 の 3 世代進化的探索（2,160 戦）で自動発掘された G2 エリート [W4-E5]。Wave 4 50戦総当たり 68.9%（M4 45.2%）→ 全世代 12 王者 PSRO でも首位 40.5% [28.0–54.3%]・定着確率 99.6%・総当たり 60.2%。',
    psroMatchups: {
      good: [
        '対 [W1] クモエイ新BIG5改 90%',
        '対 [W3] 龍舞シンカイオウ×フユガネ 80%',
        '対 [W4-E3] あまのじゃく×悪戯心ヌエガミ 70%',
        '対 [M0/M1] あまのじゃくスナイパー 68%',
        '対 [W1] HB瞑想アケミコ×オウゴンキ 65%',
        '対 [M0] エレキ×グラス / [W2] 超高速ムクロ 各 60%',
      ],
      bad: [
        '対 [M0] 新BIG5ハイブリッド 33%',
        '対 [W2] あまのじゃく×クモエイ融合 40%',
        '対 [W1] 悪戯心ヌエガミ×サソリオン 43%',
      ],
    },
    strength: 'M2〜M3 で一世を風靡した{sp:kumoei}も{sp:aogane}も{sp:kurageno}も不採用のまま、環境全体へ圧倒的勝率を叩き出した新世代王者。{ab:mold_breaker}{item:power_orb}{sp:oboromusha}が{sp:bakugan}の{ab:solid_rock}・{sp:kurageno}の{ab:levitate}・{sp:wadatsumi}の{ab:unaware}を全て貫通し、{ab:iron_core}{sp:fuyugane}が急所と飛超草龍を受け止める。さらに{ab:regenerator}{item:battle_vest}{sp:shimakujira}＋HB{move:fukai_kokyuu}{sp:akemiko}がサイクル戦を制圧する。',
    howToPlay: '6 万戦ログでは 6 体全員の選出勝率が 72〜80%（ヤブサメ 80%・アケミコ 78%・フユガネ 76%・シマクジラ 75%・オボロ 73%・バクガン 72%）と異常に均等なのが強み。基本選出は「{sp:akemiko}先発 → {sp:bakugan}＋{sp:yabusame}」（11 回・82%）や「{sp:shimakujira}先発 → {sp:akemiko}＋{sp:bakugan}」（9 回・67%）。{sp:oboromusha}（選出 22%・先発 4%）と{sp:fuyugane}（選出 29%）は刺さる構築（受け・クモエイ・あまのじゃく・龍舞軸）へピンポイント後発で確実に仕事をする。PSRO レシピのカスタム EV（{sp:akemiko} H244 B188 C28 D20 S28 / {sp:fuyugane} H220 A252 B4 D28 S4 / {sp:yabusame} H4 C252 D32 S220）が最適解。',
    counters: 'PSRO ログが明示した明確な 3 大包囲網が「新BIG5ハイブリッド（33%）」「あまのじゃく×クモエイ融合（40%）」「悪戯心ヌエガミ×サソリオン（43%）」。6 万戦ログ上でもミラー側の{sp:bakugan}（38%）や晴れ始動{sp:gokousou}（43%）には弱保起動ケアと天候対策が必須。',
  },
  {
    teamId: 'sample_electric_grass_surge',
    badge: '6万戦 Top5(R2020) / M* 6位(4.6%)',
    mstarSummary: 'M0 時代からのフィールド王者。Wave 1 独立追試 74.3%（対 Apex 62.9%）、PSRO M* 4.6%（定着確率 30.5%）。6 万戦ラダー 77勝23敗（R2020）。',
    psroMatchups: {
      good: [
        '対 [W3] 龍舞シンカイオウ×フユガネ 80%',
        '対 [M0] 新BIG5ハイブリッド 76%',
        '対 [M0/M1] あまのじゃくスナイパー 65%',
        '対 [W1] 悪戯心ヌエガミ×サソリオン 55%',
      ],
      bad: [
        '対 [W4-E3] あまのじゃく×悪戯心ヌエガミ 8%',
        '対 [W2] 超高速ムクロ×シデンカ 18%',
        '対 [W2] 再生力要塞改 35%',
        '対 [W4-E5] オボロ×フユガネ軸 40%',
      ],
    },
    strength: '{ab:electric_surge}{sp:shidenka}と{ab:grassy_surge}{sp:aogane}の二重フィールド制御で相手のサイコ／グラス展開を上書きしつつ、{ab:volt_absorb}{item:battle_vest}{sp:himeikazuchi}・HD{item:spike_helmet}{sp:kurageno}・HB{sp:enzan}で固めた高速対面操作サイクル。特に新BIG5（76%）と龍舞シンカイ軸（80%）への強さは M* 屈指。',
    howToPlay: '勝利平均 12.1 ターンの中長期サイクル戦が持ち味。6 万戦ログでは{sp:aogane}（選出 81%・勝率 78%）・{sp:akemiko}（57%）・{sp:enzan}（55%・78%）・{sp:kurageno}（48%・勝率 83%）が中核。主力選出は「{sp:himeikazuchi}先発 → {sp:akemiko}＋{sp:aogane}」（13 回・77%）と「{sp:kurageno}先発 → {sp:aogane}＋{sp:enzan}」（11 回・91%！）。{move:inazuma_gaeri}と{move:hirahira_gaeri}で有利対面を維持し、HDゴツメ{sp:kurageno}の{move:hitoyasumi}で相手エースを消耗させる。',
    counters: '超高速の{sp:mukuroryu}×{sp:shidenka}ミラー（18%）、悪戯心＋あまのじゃくの W4-E3（8%）、および 6 万戦ログ上で不利な高速フェアリー/霊勢（{sp:akemiko} 43%・{sp:kagurabi} 54%）。',
  },
  {
    teamId: 'sample_modern_stall',
    badge: '6万戦 Top6(R1970) / M* 7位(4.4%) 脱BIG5要塞',
    mstarSummary: 'Wave 2 発掘 [W2-7]（M2 6.8%・総当たり 53.8%）→ PSRO M* 4.4%（総当たり 51.6%）。ヤブサメ・アオガネ・クラゲノ・エンザンを 1 体も採用せずに 6 万戦 74勝26敗（R1970）を達成。',
    psroMatchups: {
      good: [
        '対 [W2] 超高速ムクロ×シデンカ 93%',
        '対 [W1] 悪戯心ヌエガミ×サソリオン 90%',
        '対 [W1] HB瞑想アケミコ×オウゴンキ 75%',
        '対 [M0] エレキ×グラス二重展開 65%',
      ],
      bad: [
        '対 [M0] 新BIG5ハイブリッド 25%',
        '対 [M0/M1] あまのじゃくスナイパー 30%',
        '対 [W2] あまのじゃく×クモエイ融合 33%',
        '対 [W1] クモエイ新BIG5改 35%',
      ],
    },
    strength: '{ab:regenerator}{item:battle_vest}{sp:shimakujira}・{ab:regenerator}{sp:shikkui}・{ab:unaware}{sp:wadatsumi}・{ab:golden_guard}{sp:ougonki}の 4 枚要塞コアに、反動ゼロの{ab:magic_guard}{item:power_orb}{sp:kumoei}と{item:weakness_policy}{sp:bakugan}という 2 枚の明確なフィニッシャーを融合。悪戯心サソリオン（90%）や超高速ムクロ軸（93%）を完全に受け潰す。',
    howToPlay: '6 万戦ログが示す実戦の真髄は「純受けではなく攻め要塞」であること。{sp:bakugan}選出 99%・{sp:shimakujira}選出 93%（先発 48%・勝率 77%）が不動の 2 枚軸で、最頻選出は「{sp:shimakujira}先発 → {sp:bakugan}＋{sp:ougonki}」（27 回・勝率 85%！）と「{sp:kumoei}⇔{sp:shimakujira}先発 → {sp:bakugan}」（計 36 回・78%）。{sp:shikkui}（選出 4%・勝率 100%）は{sp:oboromusha}等の霊闘特化メタ、{sp:wadatsumi}（5%）は物理積み特化メタとしてピンポイント投入する。',
    counters: '天然でも止めにくい能力反転あまのじゃく二枚看板（対スナイパー 30%・対クモエイ融合 33%）と、高火力でサイクルを強引に割る新BIG5（25%）。6 万戦ログ上でも{sp:hoshiyomi}（17%・6戦）の悪超範囲は要注意。',
  },
  {
    teamId: 'sample_contrary_kumoei',
    badge: 'PSRO 総当たり 2位(61.6%) / M* 4位(9.8%)',
    mstarSummary: 'Wave 2 発掘 [W2-6]（M2 6.3%）→ Wave 3 50戦追試で首位大躍進（M3 31.8%・定着 100%）→ PSRO 全世代統合でも 4 位復権（9.8%・総当たり 61.6% は全体 2 位！）。',
    psroMatchups: {
      good: [
        '対 [W2] 超高速ムクロ×シデンカ 98%',
        '対 [M0] 新BIG5ハイブリッド 88%',
        '対 [W1] クモエイ新BIG5改 83%（Wave 3 では 90%）',
        '対 [W1] HB瞑想アケミコ×オウゴンキ 70%',
        '対 [W3] 龍舞シンカイオウ×フユガネ 68%（Wave 3 では 74%）',
        '対 [W2] 再生力要塞改 68% / 対 [W4-E5] オボロ×フユガネ 60%',
      ],
      bad: [
        '対 [W1] 悪戯心ヌエガミ×サソリオン 8%（Wave 3 でも 16%）',
        '対 [M0/M1] あまのじゃくスナイパー 33%',
        '対 [W4-E3] あまのじゃく×悪戯心ヌエガミ 45%',
      ],
    },
    strength: 'あまのじゃく二枚看板（{sp:sakamaki}・{sp:gouriki}）の破壊力に、Wave 1 最大の発掘である{ab:magic_guard}{item:power_orb}{sp:kumoei}と{item:weakness_policy}{sp:bakugan}を合流させた超攻撃的ハイブリッド。全 12 王者中 9 構築へ 60% 以上で勝ち越し、M* 首位オボロ×フユガネ軸へも 60% で勝ち越す屈指の対応力を持つ。',
    howToPlay: '勝利平均 8.6 ターンの高速制圧型。6 万戦ログでの主力選出は「{sp:aogane}先発 → {sp:bakugan}＋{sp:sakamaki}」（15 回・勝率 93%！）と「{sp:gouriki}先発 → {sp:aogane}＋{sp:bakugan}」（13 回・77%）。{sp:bakugan}（選出 79%・75%）と{sp:aogane}（64%・78%）が盤面を制圧し、受け系や龍舞軸には{sp:kumoei}（選出 21%・71%）を刺して受け出しを許さない。',
    counters: 'PSRO ログ上もっとも極端な天敵が「悪戯心{sp:nuegami}×剣舞{sp:sasorion}」（8〜16%）。{sp:nuegami}の先制{move:mouichido}・{move:shibire_nami}を止められる悪枠や変化技無効枠を持たないため、悪戯心ミラーでは立ち回りがシビア。同型対決の{sp:kagegatana}入りあまのじゃくスナイパー（33%）も苦手。',
  },
  {
    teamId: 'sample_contrary_prankster',
    badge: 'PSRO 総当たり 1位(66.6%) / 進化G3',
    mstarSummary: 'Wave 4 の 3 世代進化的交叉が生んだ [W4-E3]。対 M3 加重 68.4%（M4 14.8%）→ 全世代 12 王者 PSRO で全構築トップの総当たり勝率 66.6% [62.1–70.8%] を記録（M* 3.7%・100戦 73勝27敗・R1960）。',
    psroMatchups: {
      good: [
        '対 [W1] クモエイ新BIG5改 93%',
        '対 [W1] 悪戯心ヌエガミ×サソリオン 93%',
        '対 [M0] エレキ×グラス二重展開 93%',
        '対 [W2] 超高速ムクロ×シデンカ 85%',
        '対 [W1] HB瞑想アケミコ×オウゴンキ 83%',
        '対 [W3] 龍舞シンカイオウ×フユガネ 78%',
      ],
      bad: [
        '対 [M0/M1] あまのじゃくスナイパー 13%',
        '対 [W4-E5] オボロ×フユガネ軸 30%',
      ],
    },
    strength: 'あまのじゃく二枚看板（{sp:sakamaki}・{sp:gouriki}）＋{sp:bakugan}＋{sp:aogane}に、HB{ab:mold_breaker}{sp:enzan}と{ab:prankster}{sp:nuegami}を組み込んだ異色ハイブリッド。PSRO 12 王者総当たりで 11 相手中 9 相手に勝ち越し、全体 1 位の勝率 66.6% を記録した「総合力モンスター」。',
    howToPlay: '勝利平均 8.6 ターン。6 万戦ログでは{sp:aogane}（選出 87%・先発 49%・勝率 75%）と{sp:sakamaki}（選出 77%・勝率 73%）が圧倒的主軸。最頻選出「{sp:aogane}先発 → {sp:bakugan}＋{sp:sakamaki}」（31 回・81%）、「{sp:gouriki}先発 → {sp:aogane}＋{sp:bakugan}」（11 回・勝率 100%！）と、序盤から超高火力を押し付けられる。対悪戯心サソリオン（93%）や対クモエイ軸（93%）では{sp:nuegami}や{sp:enzan}の切り返しが光る。',
    counters: '12 王者中、明確に苦手とするのは 2 構築のみ。ただしその 2 つが M* 上位 2 強の「オボロ×フユガネ軸（30%）」と「あまのじゃくスナイパー（13%）」であるため、PSRO 均衡シェアは 3.7% に抑えられている。6 万戦ログでも{sp:ougonki}（33%）と{sp:oboromusha}（50%）が壁になりやすい。',
  },
  {
    teamId: 'sample_kumoei_big5',
    badge: '対ラダー上位 85% / Wave 1 革命構築',
    mstarSummary: 'Wave 1 独立追試 75.5%・対 Apex 75.8%・不利 Apex 0/20（Wave 3 追試では対 Apex 85.0%！）。M1 14.0% → M2 20.1%（総当たり 1位 67.1%）→ M3 8.7% と環境を激変させた伝説の革命構築。',
    psroMatchups: {
      good: [
        '対 [W2] 超高速ムクロ×シデンカ 90%',
        '対 [W1] 悪戯心ヌエガミ×サソリオン 75%',
        '対 [W1] HB瞑想アケミコ×オウゴンキ 75%',
        '対 [W2] 再生力要塞改 65%',
        '対 [M0] エレキ×グラス 63% / 対 [M0] 新BIG5 60%',
      ],
      bad: [
        '対 [W4-E3] あまのじゃく×悪戯心ヌエガミ 8%',
        '対 [W4-E5] オボロ×フユガネ軸 10%',
        '対 [W2] あまのじゃく×クモエイ融合 18%',
        '対 [M0/M1] あまのじゃくスナイパー 25%',
      ],
    },
    strength: '新BIG5ハイブリッドの{sp:akemiko}枠を{ab:magic_guard}{item:power_orb}{sp:kumoei}へ差し替えただけで、対 Apex 勝率が 60.8% → 75.8%（+15.0%・不利 Apex 0/20！）へ跳ね上がった研究史上の象徴構築。Wave 3 の比較検証で同枠をマジガ珠{sp:kagurabi}に替えると 47.3%（-17.7%）へ急落し、{sp:kumoei}の「地面無効＋超飛水範囲＋92/82/108耐久」の唯一無二性を証明した。',
    howToPlay: '6 万戦ログでも 70勝30敗（R1920）と盤石。主力選出は「{sp:aogane}先発 → {sp:bakugan}＋{sp:yabusame}」（15 回・87%）、「{sp:aogane}先発 → {sp:enzan}＋{sp:kumoei}」（11 回・73%）、「{sp:yabusame}先発 → {sp:aogane}＋{sp:bakugan}」（9 回・100%）。{sp:kumoei}（選出 37%・先発 1%）は後発から出して相手の{sp:kurageno}・{sp:bakugan}・{sp:aogane}・{sp:enzan}を一掃するのが黄金パターン。',
    counters: 'Wave 4 で誕生した「オボロ×フユガネ軸（10%）」と「あまのじゃく系統（8〜25%）」に徹底包囲されたことで PSRO 均衡では姿を消した。ただし汎用ラダー（R1500〜1900 帯）に対する制圧力は依然トップクラスで、ランク上げの相棒として非常に優秀。',
  },
  {
    teamId: 'sample_shinkaiou_fuyugane',
    badge: 'Wave 3 準優勝(28.5%) / 対メタ特化',
    mstarSummary: 'Wave 3 50戦高精度追試で 2 位大躍進（M3 28.5%・定着確率 96%・7強総当たり 60.0%）→ PSRO M* 9 位（2.2%・総当たり 48.0%）。6万戦ラダー 68勝32敗（R1890）。',
    psroMatchups: {
      good: [
        '対 [M0/M1] あまのじゃくスナイパー 90%（Wave 3 でも 88%）',
        '対 [W1] 悪戯心ヌエガミ×サソリオン 83%（Wave 3 でも 78%）',
        '対 [W2] 再生力要塞改 63%',
        '対 [M0] 新BIG5ハイブリッド 60% / 対 [W1] アケミコ×オウゴンキ 60%',
      ],
      bad: [
        '対 [M0] エレキ×グラス二重展開 20%',
        '対 [W4-E5] オボロ×フユガネ軸 20%',
        '対 [W4-E3] あまのじゃく×悪戯心 23%',
        '対 [W2] あまのじゃく×クモエイ融合 33%',
      ],
    },
    strength: 'M2 の二大巨頭だったあまのじゃくスナイパー（90%）と悪戯心サソリオン（83%）の両方を正面から粉砕した Wave 3 の星。悪 2 枚（{sp:shinkaiou}・{sp:hoshiyomi}）で悪戯心と超打点を完封し、{ab:iron_core}{item:battle_vest}{sp:fuyugane}で急所と飛龍草を止めつつ、HB{move:fukai_kokyuu}{sp:akemiko}と{ab:strong_jaw}{move:ten_ni_noboru_mai}{sp:shinkaiou}で抜き切る。',
    howToPlay: '6 万戦ログでは{sp:aogane}（選出 81%・先発 40%・勝率 70%）＋{sp:bakugan}（65%）＋{sp:akemiko}（57%）の盤石コアに加え、{sp:shinkaiou}（34%・勝率 68%）・{sp:fuyugane}（31%・勝率 71%）・{sp:hoshiyomi}（32%・59%）の 3 枚が状況に応じて先発・エースを担う。最頻選出は「{sp:shinkaiou}先発 → {sp:aogane}＋{sp:bakugan}」（8 回・75%）、「{sp:aogane}先発 → {sp:akemiko}＋{sp:bakugan}」（7 回・71%）。',
    counters: '格闘打点で{sp:fuyugane}（4倍）と{sp:shinkaiou}（2倍）をまとめて貫く{sp:oboromusha}軸（20%）や、電気＋草で水悪・氷鋼へ圧をかけるエレキグラス軸（20%）が明確な弱点。6 万戦ログ上でも{sp:gouriki}（33%）・{sp:gokousou}（33%）に注意。',
  },
  {
    teamId: 'sample_psychic_mahoroba',
    badge: 'Wave 4 対先制メタ / サイコフィールド軸',
    mstarSummary: 'Wave 4 で対先制・対悪戯心の切り札として設計された [W4-A3] 系統の公式レンタル版。6 万戦ラダー 58勝42敗（R1750・勝率 58.0%）。',
    psroMatchups: {
      good: [
        '先制技主軸（{sp:aogane}・{sp:bakugan}・{sp:oboromusha}の影打ち・{sp:shinkaiou}の先制）を盤面単位で封鎖',
        '悪戯心{sp:nuegami}の補助技をサイコフィールドで完全無効化',
      ],
      bad: [
        '別フィールド上書き（特に鉢巻{sp:aogane}：6万戦ログ対選出 14%/7戦）',
        '再生力{sp:shimakujira}（40%）＋弱保{sp:bakugan}（38%）の高耐久サイクル',
      ],
    },
    strength: '{ab:psychic_surge}{item:battle_vest}{sp:mahoroba}が展開するサイコフィールドで、現環境を支配する先制技（{move:wakaba_slash}・{move:ishitsubute_gatling}・{move:subayai_tsurara}・{move:dashinuki_attack}）と{ab:prankster}を一挙に無効化。フィールド下では{item:one_band}{sp:oboromusha}や{move:ten_ni_noboru_mai}{sp:gurenou}・{item:weakness_policy}{sp:bakugan}が先制技に怯えず全抜きを狙える。',
    howToPlay: '6 万戦ログの勝率差が極めて象徴的：選出「{sp:gurenou}先発 → {sp:akemiko}＋{sp:mahoroba}」（10 回・40%）は苦戦する一方、「{sp:mahoroba}先発 → {sp:bakugan}＋{sp:oboromusha}」（9 回・勝率 78%）と「{sp:bakugan}先発 → {sp:mahoroba}＋{sp:oboromusha}」（8 回・勝率 88%！）は圧倒的高勝率。{sp:mahoroba}（選出 77%・61%）＋{sp:bakugan}（42%・勝率 74%）＋{sp:oboromusha}（55%・58%）の 3 体セットが本来の黄金選出。',
    counters: '相手{sp:aogane}（グラスフィールド上書き）に後出しされると先制封じが切れるため、{sp:akemiko}や{sp:gurenou}で先に{sp:aogane}を処理する展開管理が必須。また{sp:mahoroba}自身は炎・地面・悪打点に弱いためサイクル管理に注意。',
  },
  {
    teamId: 'sample_skilllink_smash',
    badge: '6万戦 R1820(61%) / 連撃×殻破×腹太鼓',
    mstarSummary: 'タスキ・化けの皮・身代わりを連続技で貫通する高速ハイパーオフェンス。6 万戦ラダーで 61勝39敗（R1820・平均決着 7.4 ターンは全公式レンタル中最速クラス）。',
    psroMatchups: {
      good: [
        'タスキ起点・{move:migawari_ningyou}（{sp:sasorion}等）・{ab:multiscale}（{sp:sunahayate}・{sp:gurenou}）を連続技で一撃貫通',
        '受け・サイクル構築の低速枠を{move:ichikabachika}・{move:kara_yaburi}で強引に突破',
      ],
      bad: [
        '先制封じ{sp:mahoroba}（6万戦ログ対選出 17%・6戦）',
        '同速以上・高火力{sp:sakamaki}（25%・12戦）や{sp:renbuki}ミラー（14%）',
      ],
    },
    strength: 'S118・{ab:skill_link}の{sp:renbuki}（{move:tsurara_renda}・{move:gorengeki}・{move:iwadama_rensha}）に加え、からやぶ{sp:sazaeki}・力持ち腹太鼓{sp:nobusuma}・起点{sp:hozumi}の 3 大超展開エースを搭載。勝利平均 7.4 ターン・敗戦平均 7.1 ターンという「勝っても負けても 7 ターンで決着する」純度 100% の破壊力特化構築。',
    howToPlay: '6 万戦ログでは{sp:hozumi}先発 41%（選出 42%・勝率 67%）から裏のエースへ繋ぐのが王道。最頻選出は「{sp:hozumi}先発 → {sp:renbuki}＋{sp:sazaeki}」（13 回・69%）、「{sp:yabusame}先発 → {sp:renbuki}＋{sp:sazaeki}」（11 回・73%）、「{sp:hozumi}先発 → {sp:nobusuma}＋{sp:renbuki}」（9 回・67%）。注目点として{sp:renbuki}は先発 1% の完全後発スイーパーであり、{sp:sazaeki}（選出 79%・61%）と組んでタスキ・マルスケを確実に打ち抜く。',
    counters: '悪戯心{sp:nuegami}の先制{move:mouichido}・{move:shibire_nami}や、{sp:mahoroba}のサイコフィールド（{sp:nobusuma}の先制封じ）、高耐久水毒{sp:kurageno}（{sp:renbuki}の 6 万戦ログ対クラゲノ 41.6%）に止められやすい。',
  },
];

export const RANKED_SPECIES_GUIDES: readonly RankedSpeciesGuide[] = [
  {
    id: 'aogane',
    role: 'グラス展開・先制物理崩し',
    mstarTrajectory: '6万戦選出 1 位（248/1,200・15,181 選出・勝率 58.2%）／ M* 実効採用 55.1%（4 位）',
    strength: 'H102/A104/B122/D104（BST 540）の優秀な草鋼数値と{ab:grassy_surge}（毎ターン回復＋地震半減＋草火力 1.3 倍）により、1 体でパーティー全体の対地面耐性と先制縛りを底上げする環境基盤。6 万戦ログでは全型平均 58.2%、特に{item:super_belt}HA（1,656 戦・勝率 61.2%）と{item:one_band}HA（4,866 戦・勝率 59.6%）が突出した実績を残す。',
    selectionGuide: '先発時勝率 59.5%（7,750 戦）＞後発時勝率 56.9%（7,431 戦）と初手性能が抜群。初手からグラスフィールドを敷き、有利なら{move:wakaba_slash}／{move:taiboku_otoshi}、炎や鋼を呼んだら{move:hirahira_gaeri}で{sp:bakugan}（同時選出 1,832 戦・勝率 70.0%！）や{sp:kurageno}（1,134 戦・68.5%）へ繋ぐのが黄金ムーブ。上位カスタム EV は H212 A236 B28 D28 S4 が標準。',
    signatureSets: '{ab:grassy_surge}{item:one_band}HA（59.6%）・{item:super_belt}HA（61.2%・最高勝率）・{item:battle_vest}HA（58.4%）・{item:heavy_boots}HA（58.3%）。技は{move:wakaba_slash}（96%）・{move:kanazuchi_uchi}（88%）・{move:taiboku_otoshi}（65%）・{move:hirahira_gaeri}（57%）。',
    counters: '6 万戦ログ上の明確な 3 大天敵は 4 倍炎打点の{sp:akemiko}（対選出勝率 41.7%・1,135 戦）、草鋼両半減の{sp:sakamaki}（43.1%）、および弱保を起動されやすい{sp:bakugan}（43.2%・1,308 戦）。{ab:psychic_surge}{sp:mahoroba}による{move:wakaba_slash}封じも有効。',
  },
  {
    id: 'shimakujira',
    role: '再生力特殊クッション・両受け要塞',
    mstarTrajectory: '6万戦選出 2 位（230/1,200・14,033 選出・勝率 60.9%）／ M* 実効採用 44.9%（6 位・首位軸の中核）',
    strength: 'H135/B108/C112/D108（BST 580）の水草という恵まれた耐久数値に{ab:regenerator}（94%採用）を併せ持つ現環境最強クッション。6 万戦ログで全上位勢中トップクラスの勝率 60.9% を誇り、同時選出勝率トップ 15 のうち実に 8 組に名を連ねる（特に{sp:bakugan}＋{sp:shimakujira}は 1,520 戦・70.0% で全コンビ首位）。',
    selectionGuide: '先発勝率 63.8%（3,718 戦）と先発クッション性能が驚異的で、平均試合長は 13.4 ターン。相手の攻めを受け止めながら{move:kururin_turn}（87%）で再生力回復しつつエースを着地させる。6 万戦ログでは{item:moss}HB（{move:nenne_kona}入り・627 戦・勝率 65.6%！）・{item:spike_helmet}HB（2,291 戦・63.1%）・{item:battle_vest}HC（3,638 戦・62.4%）のいずれも 60% 超。カスタム EV は HC（H228 B60 C188 D28 S4）や HB（H244 B188 C4 D68 S4）。',
    signatureSets: '{ab:regenerator}{item:battle_vest}HC（M* 首位軸主力・62.4%）・{item:moss}HD（60.0%）・{item:spike_helmet}HB（63.1%）・{item:moss}HB 催眠型（65.6%・最高勝率）。',
    counters: '6 万戦ログ上で唯一 5 割を下回る苦手帯が、草龍で水草を 4 倍半減する{sp:sakamaki}（45.8%・613 戦）、氷電で弱点と高火力を押し付ける{sp:shidenka}（46.2%）、および毒・飛行高火力の{sp:kurageno}・{sp:kumoei}。',
  },
  {
    id: 'himeikazuchi',
    role: '高速特殊サイクル・電気無効ピボット',
    mstarTrajectory: '6万戦選出 3 位（210/1,200・13,049 選出・型 20 種）／ 全体勝率 49.0% だがチョッキ型は 58.0%',
    strength: 'C118/D100/S110 の電妖高速枠。{ab:volt_absorb}（79%）で{sp:shidenka}や{move:inazuma_gaeri}の一貫を切り、{move:tsukiakari_hou}（99%）＋{move:reiki_beam}（92%）＋{move:ikazuchi_ya}（81%）の広範囲で多くの龍・水・飛行へ抜群を取る。6 万戦ログの最大の注目点は型による勝率差で、CS 珠（46.8%）やスカーフ（48.8%）に対し、{item:battle_vest}HC 型が 993 戦・勝率 58.0%（+11.2%！）と別格の強さを示した。',
    selectionGuide: '先発勝率 50.1%（4,635 戦）＞後発 48.4%。耐久振りの{item:battle_vest}HC（カスタム EV: H172 B20 C252 D20 S44）で特殊アタッカーとの打ち合いを制しつつ{move:inazuma_gaeri}で{sp:kurageno}（同時選出 832 戦・59.4%）や{sp:shimakujira}（1,602 戦・59.1%）へ繋ぐ運用が最も安定する。',
    signatureSets: '{ab:volt_absorb}{item:battle_vest}HC（58.0%・最高勝率）・{item:one_scarf}CS（48.8%）・{item:power_orb}CS（46.8%）。{ab:competitive}（21%）は威嚇牽制に有効。',
    counters: '6 万戦ログ上では草鋼{sp:aogane}（35.0%・1,423 戦）・再生力水草{sp:shimakujira}（34.1%・1,262 戦）・弱保{sp:bakugan}（37.2%・885 戦）の 3 強に明確な不利を取るため、裏に炎・毒の補完が必須。',
  },
  {
    id: 'sunahayate',
    role: 'マルスケ対面エース・先制神速',
    mstarTrajectory: '6万戦選出 4 位（198/1,200・11,013 選出・最多級 23 型）／ 氷半減実 HA 龍舞型が 60.7% の隠し玉',
    strength: '旧 BIG6 時代からの地飛物理枠（A108/S100・BST 523）。{ab:multiscale}（78%）の行動保証＋{move:ooyure}（100%）＋{move:hayate_gotoku}（84%）＋{move:hayabusa_otoshi}（74%）の安定感が魅力。6 万戦ログでは 23 種の型が混在し平均勝率は 50.9% だが、{ab:multiscale}{item:resist_ice}HA 龍舞型は 802 戦・勝率 60.7% と環境上位級の成績を叩き出している。',
    selectionGuide: '先発勝率 52.4%（3,300 戦）＞後発 50.3%。氷 4 倍を逆手に取って{item:resist_ice}で耐えながら{move:ten_ni_noboru_mai}を積む展開や、{item:one_band}AS（1,485 戦・54.4%）の初手崩しが強い。カスタム EV は AS（H132 A252 B12 D4 S108）や HA（H164 A252 B4 D4 S84）。相棒は{sp:akemiko}（65.3%）・{sp:gurenou}（62.6%）。',
    signatureSets: '{ab:multiscale}{item:resist_ice}HA 龍舞型（60.7%・最高勝率）・{item:one_band}AS（54.4%）・{ab:sand_rush}砂エース型（12%）。',
    counters: '6 万戦ログ上の 3 大天敵は浮遊＋冷凍ビームの{sp:kurageno}（34.0%・965 戦）、岩炎でマルスケを割りながら弱保圏内に入る{sp:bakugan}（35.2%・969 戦）、および地面無効の{sp:kumoei}（38.4%）。',
  },
  {
    id: 'kagurabi',
    role: 'S122 超高速霊妖アタッカー',
    mstarTrajectory: '6万戦選出 5 位（198/1,200・10,830 選出・型 19 種・勝率 51.8%）／ チョッキ HC 型が 60.1% の掘り出し物',
    strength: 'S122/C126（BST 546）というトップクラスの素早さと霊妖の広い一貫性により、{sp:ryuuken}（対 64.4%・539 戦）・{sp:sakamaki}・{sp:gouriki}・{sp:oboromusha}の上から抜群を取れる高速枠。6 万戦ログではタスキ（1,847 戦・53.2%）と珠（1,105 戦・52.6%）が定番の一方、耐久に厚い{ab:magic_guard}{item:battle_vest}HC 型が 557 戦・勝率 60.1% の最高勝率を記録した。',
    selectionGuide: '先発 52.6%・後発 51.6% と前後どちらもこなす。なお Wave 3 の比較検証でクモエイ枠の代用にした結果 -17.7% と明確に劣ったため、「受け崩し」より「高速ストッパー・対面撃ち合い」の役割で採用するのが正解。カスタム EV は CS（H36 B4 C252 D4 S212）または HC（H188 B28 C252 D12 S28）。',
    signatureSets: '{ab:magic_guard}{item:battle_vest}HC（60.1%・最高勝率）・{item:endure_sash}CS（53.2%）・{item:power_orb}CS（52.6%）・{ab:competitive}{item:one_scarf}CS（48.0%）。',
    counters: '6 万戦ログ上の 3 大苦手相手は{sp:bakugan}（35.4%・765 戦）・{sp:shimakujira}（36.3%・1,183 戦）・{sp:akemiko}（36.5%・712 戦）。さらに悪鋼{sp:kagegatana}・氷鋼{sp:fuyugane}にも一致技を止められやすい。',
  },
  {
    id: 'oboromusha',
    role: '型破り貫通エース（M* 王者の中核）',
    mstarTrajectory: '6万戦選出 6 位（208/1,200・10,778 選出・勝率 52.4%）／ PSRO M* 首位軸 [W4-E5] の切り札（M* 採用 40.5%）',
    strength: 'A132/S112/H88/B98/D98（BST 600）の霊闘 600 族。最大の特徴は{ab:mold_breaker}（79%）による特性貫通で、環境の 3 大防御特性である{sp:bakugan}の{ab:solid_rock}、{sp:kurageno}の{ab:levitate}、{sp:wadatsumi}の{ab:unaware}をすべて無効化する。霊闘の攻撃範囲はほぼ全タイプ等倍以上で、{sp:fuyugane} 4 倍・{sp:kumoei}／{sp:shinkaiou}／{sp:gouriki} 2 倍を突けるため Wave 4 で王者 [W4-E5] の核として大ブレイクした。',
    selectionGuide: '選出の 90.6% が後発スイーパー（先発 1,018 戦・後発 9,760 戦）。6 万戦ログでは{ab:mold_breaker}{item:power_orb}AS（560 戦・56.5%）と{item:endure_sash}AS（2,750 戦・55.1%）が二大高勝率型で、{ab:justified}{item:one_scarf}（47.9%）を大きく上回る。相棒は{sp:shimakujira}（1,272 戦・64.2%）・{sp:akemiko}（1,141 戦・62.8%）が M* 黄金トリオ。カスタム EV は AS（H60 A252 B4 D4 S188）。',
    signatureSets: '{ab:mold_breaker}{item:power_orb}AS（M* 王者型・56.5%・{move:zenryoku_randa}／{move:urameshi_konbou}／{move:shinobiyori}／{move:isami_mai}）・{item:endure_sash}AS（55.1%）・{item:one_band}AS（52.5%）。',
    counters: '6 万戦ログ上の 1 位天敵は霊闘を両方無効化するノーマルゴースト{sp:shikkui}（対選出 36.0%・171 戦！）。次いで上から叩ける{sp:shidenka}（36.3%）、高耐久再生力{sp:shimakujira}（37.5%・1,089 戦）、および HB{sp:akemiko}。',
  },
  {
    id: 'bakugan',
    role: '弱保剣舞エース・環境最大の大黒柱',
    mstarTrajectory: '6万戦選出 7 位（160/1,200・選出率 66.5%・勝率 61.3%）／ PSRO M* 実効採用 81.4%（ぶっちぎり 1 位）',
    strength: 'H105/A128/B112（BST 550）の岩炎エース。M* 収束環境の 8 割超の構築に採用される絶対的アンカー。6 万戦ログでは全上位勢 2 位の勝率 61.3% を誇り、なかでも{ab:solid_rock}{item:weakness_policy}HA 型は 3,118 戦・勝率 66.4% という圧巻の数値を記録（{ab:earth_eater}{item:resist_fighting}HA 型も 2,576 戦・58.1% で強力だが、弱保型が +8.3% 上回る）。',
    selectionGuide: '先発勝率 63.7%（1,686 戦）・後発 60.8%（8,946 戦）とどこから出しても圧倒的。基本は後発に控えて{sp:aogane}（同時選出 1,832 戦・70.0%）のグラスフィールド（地面半減！）や{sp:shimakujira}（1,520 戦・70.0%）のクッションから着地し、弱点を{ab:solid_rock}で耐えて{item:weakness_policy}起動→{move:ishitsubute_gatling}（採用 100%）で一掃する。カスタム EV は H228 A252 B12 D12 S4。',
    signatureSets: '{ab:solid_rock}{item:weakness_policy}HA（66.4%・環境最強格・{move:isami_mai}／{move:gake_kuzushi}／{move:hidaruma_tackle}／{move:ishitsubute_gatling}）・{ab:solid_rock}{item:power_orb}HA（59.9%）・{ab:earth_eater}{item:resist_fighting}HA（58.1%）。',
    counters: '弱保を起動させてしまうと試合が終わるため、一撃で吹き飛ばせる{ab:mold_breaker}{sp:oboromusha}、あるいは 6 万戦ログ上もっとも勝率を落とす{sp:gouriki}（44.0%・402 戦）・{sp:shimakujira}（48.1%・1,638 戦）・{sp:kurageno}（49.3%・1,166 戦）の高火力水／格闘、天然{sp:wadatsumi}で対処する。',
  },
  {
    id: 'yabusame',
    role: '最速級スカーフ狙撃・対面操作',
    mstarTrajectory: '6万戦選出 8 位（188/1,200・10,058 選出・勝率 54.4%）／ PSRO M* 実効採用 75.0%（2 位）',
    strength: 'H85/B92/C118/D95/S100（BST 560）の水龍狙撃手。{ab:sniper}（94%）の急所 2.25 倍と確定急所{move:itten_nerai}（100%）により壁や防御上昇を貫通する。6 万戦ログで判明した最大の発見は「{item:one_scarf}CS（2,177 戦・勝率 63.6%！） vs {item:crit_lens}CS（2,882 戦・49.1%）」の +14.5% もの巨大な勝率差。S100 にスカーフを巻いて環境高速勢の上を取る型こそが M* 75% 採用の真の姿。',
    selectionGuide: '先発勝率 58.6%（2,885 戦）＞後発 52.7%（7,173 戦）と初手偵察＆スイープ双方に優秀。初手から{move:inazuma_gaeri}／{move:kururin_turn}で対面操作し、終盤は{move:hoshifuru_ryuu}・{move:itten_nerai}・先制{move:shizuku_uchi}で締め切る。PSRO 実証カスタム EV は H4 C252 D32 S220（最速スカーフ帯を意識しつつ特殊耐久を底上げ）。相棒は{sp:kurageno}（67.1%）・{sp:shimakujira}（66.8%）。',
    signatureSets: '{ab:sniper}{item:one_scarf}CS（63.6%・圧倒的主力・{move:hoshifuru_ryuu}／{move:itten_nerai}／{move:shizuku_uchi}／{move:inazuma_gaeri}）・{item:one_glasses}CS（52.4%）・{item:crit_lens}CS（49.1%）。',
    counters: '6 万戦ログ上の 3 大ストッパーは水龍半減＆再生力の{sp:shimakujira}（35.9%・1,038 戦）、草龍で水半減＆反転の{sp:sakamaki}（38.9%・870 戦）、草鋼先制の{sp:aogane}（39.6%・1,126 戦）。さらに急所完全無効の{ab:iron_core}{sp:fuyugane}と電気吸収{sp:himeikazuchi}も刺さる。',
  },
  {
    id: 'kurageno',
    role: '浮遊チョッキ／HDゴツメ特殊要塞',
    mstarTrajectory: '6万戦選出 9 位（166/1,200・9,360 選出・勝率 59.8%）／ M* 実効採用 48.9%（5 位）・HDゴツメ型 72.3% は全種族中最高級',
    strength: 'H125/B95/C130/D90/S40（BST 545）の水毒＋{ab:levitate}（100%）により地面弱点が消滅し、弱点は電・超の 2 つのみ。C130 から放つ{move:moudoku_shio}・{move:doku_dango}・{move:reiki_beam}＋先制{move:shizuku_uchi}の殴り合い性能は屈指。6 万戦ログ最大の衝撃データが「{ab:levitate}{item:spike_helmet}HD 再生型（{move:hitoyasumi}入り）：1,053 戦・勝率 72.3%！」という全環境最強クラスの単体型勝率。',
    selectionGuide: '先発率 50.9%（先発勝率 59.2%・後発 60.3%・平均 11.8 ターン）と前後どちらでも 6 割前後の超高勝率を維持。初手対面で物理にはゴツメ削り＋{move:hitoyasumi}、特殊には{item:battle_vest}HC（カスタム EV: H212 B36 C236 D20 S4）で撃ち勝つ。相棒は{sp:nuegami}（681 戦・68.6%）・{sp:aogane}（1,134 戦・68.5%）・{sp:yabusame}（644 戦・67.1%）。',
    signatureSets: '{ab:levitate}{item:spike_helmet}HD 再生型（72.3%・全環境最高級！）・{item:battle_vest}HC（M* 定番）・{item:weakness_policy}HC（57.1%）・{item:one_glasses}HC（56.8%）。',
    counters: '6 万戦ログ上の明確な苦手 3 体はグラス先制の{sp:aogane}（39.0%・1,070 戦）、高火力電気の{sp:shidenka}（43.7%）、サイコフィールド超火力の{sp:mahoroba}（46.8%・628 戦）。また{ab:mold_breaker}地面技（{sp:enzan}）は浮遊を貫通する。',
  },
  {
    id: 'akemiko',
    role: 'HB 瞑想月光エース ＆ 高速特殊崩し',
    mstarTrajectory: '6万戦選出 10 位（147/1,200・勝率 61.5% は上位勢 1 位！）／ M* 実効採用 55.2%（3 位・HB 新型が環境を変革）',
    strength: 'H88/B82/C128/D95/S114（BST 575）の炎妖。6 万戦ログ全体勝率 61.5%（上位勢トップ）を誇る最強特殊エース。従来の高速 CS 型（{ab:magic_guard}{item:endure_sash} 64.3%・{item:power_orb} 62.9%、{ab:purifying_flame}{item:clear_berry} 63.4%）が軒並み 63% 前後を叩き出す上に、チャレンジャー研究で発掘された「HB 瞑想月光型」が物理・特殊の双方を起点にして M* 首位軸 [W4-E5] の主柱となった。',
    selectionGuide: '後発勝率 61.8%（7,550 戦）＞先発 60.0%（1,480 戦）。CS 型なら相手の{sp:aogane}・{sp:fuyugane}・{sp:sakamaki}・{sp:gouriki}を上から一掃し、HB 瞑想型（PSRO 実証 EV: H244 B188 C28 D20 S28・{ab:purifying_flame}{item:moss}）なら状態異常を弾きながら{move:fukai_kokyuu}＋{move:tsukiyo_iyashi}で要塞化する。相棒は{sp:shimakujira}（1,203 戦・67.7%）・{sp:bakugan}（614 戦・67.1%）・{sp:aogane}（2,175 戦・66.7%）。',
    signatureSets: 'HB {ab:purifying_flame}{item:moss}瞑想月光型（M* 王者型）・{ab:magic_guard}{item:endure_sash}CS（64.3%・最高勝率）・{ab:purifying_flame}{item:clear_berry}CS（63.4%）・{ab:magic_guard}{item:power_orb}CS（62.9%）。',
    counters: '6 万戦ログ上の 3 大天敵は岩炎弱保の{sp:bakugan}（39.4%・767 戦）、毒の{sp:torikabu}（43.7%）、および水高耐久の{sp:shimakujira}（46.9%・1,204 戦）と{sp:kurageno}。瞑想積みには天然{sp:wadatsumi}も有効。',
  },
  {
    id: 'fuyugane',
    role: '対クモエイ・対急所・対龍の要（M* 大躍進）',
    mstarTrajectory: '6万戦選出 11 位（198/1,200・8,009 選出・型 14 種）／ PSRO M* 実効採用 42.7%（7 位・Wave 3–4 最大の出世枠）',
    strength: 'H96/A108/B118/D86/S80（BST 580）の氷鋼。飛・超・草・龍・妖・毒・氷のすべてに耐性を持ち、{ab:iron_core}（98%）が{sp:yabusame}の確定急所や相手の防御上昇を無効化する。ラダー全体勝率は 49.2% と控えめだが、これは 4 倍弱点（炎・格闘）へのケアが薄い構築が平均を下げているためで、{sp:shimakujira}や{sp:akemiko}と組む M* 構築では勝率 71〜76% を支える不可欠のメタパーツとなる。',
    selectionGuide: '先発 51.3%・後発 48.8%。6 万戦ログの最高勝率型は{ab:iron_core}{item:spike_helmet}HA 再生型（173 戦・59.0%・{move:hitoyasumi}入り）、次いで{item:resist_fire}HA（821 戦・52.0%）。PSRO 首位 [W4-E5] では{item:heavy_boots}HA（H220 A252 B4 D28 S4）でステロを拒否しつつ{move:subayai_tsurara}で{sp:sakamaki}・{sp:sunahayate}・{sp:kumoei}を縛る。相棒は炎闘を受けられる{sp:shimakujira}（983 戦・62.2%）と{sp:kurageno}（446 戦・60.5%）が鉄板。',
    signatureSets: '{ab:iron_core}{item:battle_vest}HA（最多 2,325 戦）・{item:heavy_boots}HA（M* 首位型）・{item:resist_fire}HA（52.0%）・{item:spike_helmet}HA 再生型（59.0%・最高勝率）。',
    counters: '6 万戦ログ上の 3 大天敵は炎 4 倍の{sp:akemiko}（30.2%・559 戦）、水草耐久の{sp:shimakujira}（31.6%・659 戦）、水毒{sp:kurageno}（33.8%・389 戦）。格闘 4 倍の{sp:oboromusha}・{sp:gouriki}にも注意。',
  },
  {
    id: 'sakamaki',
    role: 'あまのじゃく特殊破壊エース',
    mstarTrajectory: '6万戦選出 12 位（110/1,200・選出率 67.9%・勝率 57.9%）／ M* 実効採用 27.5%（9 位）',
    strength: 'C104/S115（BST 550）の草龍＋{ab:contrary}（100%）。{move:hoshifuru_ryuu}（100%）と{move:kusabana_arashi}（100%）を撃つだけで特攻が 2 段階上昇し、さらに{move:homura_ibuki}（85%）・{move:daichi_unari}（60%）で鋼も焼き払うため受け出しが成立しない。6 万戦ログでは{item:endure_sash}CS 型が 1,668 戦・勝率 63.8% と圧倒的 1 位（行動保証で 1 回撃てば C+2 確定の再現性が強すぎる）。',
    selectionGuide: '選出の 92.2% が後発スイーパー（後発 6,890 戦 vs 先発 583 戦、平均 9.1 ターン決着）。特に先発 0% のあまのじゃくスナイパー構築のように、序盤は{sp:gouriki}や{sp:aogane}で氷・鋼を削り、中盤以降に無傷着地させるのが定石。相棒は{sp:bakugan}（1,184 戦・65.3%）・{sp:aogane}（1,279 戦・64.9%）・{sp:yabusame}（63.4%）。',
    signatureSets: '{ab:contrary}{item:endure_sash}CS（63.8%・最高勝率＆最多）・{item:wise_glasses}HC（54.0%・耐久振り）・{item:one_scarf}CS（52.8%）。',
    counters: '6 万戦ログ上の 3 大天敵は氷 4 倍を上から突く{sp:shidenka}（38.8%・201 戦）、連続氷技でタスキごと貫く{sp:renbuki}（43.6%・241 戦）、同族撃ち合いの{sp:gouriki}（44.6%）。さらに{sp:fuyugane}の{move:subayai_tsurara}や{sp:mukuroryu}も脅威。',
  },
  {
    id: 'gokousou',
    role: '日照り＋トリックルーム始動＆晴れ重砲',
    mstarTrajectory: '6万戦選出 13 位（84/1,200・驚異の選出率 88.3%・先発率 68.9%・勝率 53.5%）',
    strength: 'H108/B95/C122/D108/S30（BST 515）の草炎＋{ab:drought}（100%）。晴れ始動と{move:sakasama_heya}始動を 1 体で兼ねつつ、C122 晴れ補正の{move:shakunetsu_hou}（96%）・{move:kusabana_arashi}（69%）・{move:hidamari_hou}（56%）で自らも高火力を叩き出す。6 万戦ログでは雨パ（対{sp:raiun} 72.0%・対{sp:narukamo} 70.8%）を完封し、{item:battle_vest}HC 型（700 戦・57.4%）と{item:kagerou_rock}HB 型（962 戦・55.8%）が特に優秀。',
    selectionGuide: '先発率 68.9%（先発勝率 54.1%・5,110 戦）の明確な先発役。雨・雪の天候を奪いつつ、裏の{sp:kurageno}（63.5%）・{sp:nuegami}（63.0%）・{sp:bakugan}（60.9%）や晴れアタッカーへ繋ぐ。カスタム EV は HC（H180 B28 C252 D28 S20）または HB（H244 B172 C44 D36 S12）。',
    signatureSets: '{ab:drought}{item:battle_vest}HC（57.4%・最高勝率）・{item:kagerou_rock}HB（55.8%）・{item:one_glasses}HC（53.7%）・{item:heavy_boots}HB トリル型。',
    counters: '6 万戦ログ上の 3 大天敵は晴れを逆利用される岩炎{sp:bakugan}（31.0%・514 戦）＆炎妖{sp:akemiko}（32.8%・404 戦）、および草炎半減の水毒{sp:kurageno}（33.9%・633 戦）。',
  },
  {
    id: 'nuegami',
    role: '適応力超火力 ＆ 悪戯心起点の二面性',
    mstarTrajectory: '6万戦選出 14 位（193/1,200・勝率 57.5%）／ M* 実効採用 16.7%（11 位・悪戯心新型がメタを激変）',
    strength: 'H92/A112/B86/C112/D86/S112（BST 600）の悪妖両刀 600 族。最大の怖さは「見せ合い段階で{ab:adaptability}超火力型（85%）か{ab:prankster}起点型（15%）か判別できない」二面性。6 万戦ログでは{ab:adaptability}の 3 型すべてが驚異的高勝率（{item:one_glasses}CS 63.0%・{item:one_scarf}CS 61.0%・{item:endure_sash}CS 59.0%）を記録し、対{sp:hoshiyomi} 69.0%・対{sp:mukuroryu} 66.0% と同速帯の超・霊を圧倒。',
    selectionGuide: '6 万戦ログで際立つのが「後発勝率 60.0%（5,634 戦） vs 先発勝率 49.0%（1,674 戦）」の +11.0% 差！適応力型は初手より後発スイーパー／崩しとして出す方が圧倒的に勝てる。一方、PSRO M* の{ab:prankster}{item:heavy_boots}型は対積み・対あまのじゃく専用に初手{move:mouichido}→{move:sutezerifu}で起点を作る。相棒は{sp:kurageno}（681 戦・68.6%）・{sp:shimakujira}（762 戦・64.9%）。',
    signatureSets: '{ab:adaptability}{item:one_glasses}CS（63.0%・最高勝率）・{item:one_scarf}CS（61.0%）・{item:endure_sash}CS（59.0%）・{ab:prankster}{item:heavy_boots}CS（M* 起点型）。',
    counters: '6 万戦ログ上の 3 大苦手は妖等倍かつ上から殴る{sp:akemiko}（42.9%・630 戦）、弱保{sp:bakugan}（43.7%・691 戦）、高耐久{sp:shimakujira}（44.9%・731 戦）。悪戯心型には悪タイプ（{sp:shinkaiou}・{sp:hoshiyomi}）・{ab:golden_guard}{sp:ougonki}・{ab:psychic_surge}{sp:mahoroba}が直撃する。',
  },
  {
    id: 'enzan',
    role: '型破り HB 物理要塞 ＆ 日照り炎地',
    mstarTrajectory: '6万戦選出 15 位（96/1,200・選出率 75.6%・先発率 60.0%・勝率 52.9%）／ M* 15.8%（HB 型破りが 61.8%！）',
    strength: 'H105/A134/B112（BST 580）の炎地タンク。6 万戦ログでは{ab:drought}（61%）と{ab:mold_breaker}（39%）の 2 軸に分かれるが、勝率では HB{ab:mold_breaker}{item:moss}（498 戦・勝率 61.8%！）が{ab:drought}{item:kagerou_rock}HB（50.0%）を +11.8% も上回る。物理受けと{move:hitoyasumi}を両立しながら、{sp:kurageno}の{ab:levitate}と{sp:bakugan}の{ab:solid_rock}を貫通する点が強い。',
    selectionGuide: '後発勝率 53.8%＞先発 52.3%。晴れ始動型なら初手{item:kagerou_rock}HA（1,823 戦・56.8%）で圧力をかけ、スタン／あまのじゃく軸のクッションなら HB{ab:mold_breaker}（カスタム EV: H252 A16 B236 D4）で物理を受け切る。相棒は{sp:gouriki}（65.3%）・{sp:sakamaki}（63.0%）・{sp:nuegami}（63.0%）。',
    signatureSets: 'HB {ab:mold_breaker}{item:moss}（61.8%・最高勝率・{move:hidaruma_tackle}／{move:hitoyasumi}／{move:doshin_doshin}／{move:gacchiri_guard}）・{ab:drought}{item:kagerou_rock}HA（56.8%）。',
    counters: '6 万戦ログ上の 3 大苦手はサイコ特殊の{sp:mahoroba}（37.0%・311 戦）、特殊炎妖の{sp:akemiko}（39.8%・554 戦）、岩炎{sp:bakugan}（40.3%・652 戦）。さらに水特殊（{sp:shimakujira}・{sp:yabusame}）と地面無効{sp:kumoei}にも注意。',
  },
  {
    id: 'mahoroba',
    role: 'サイコフィールド先制封じ・特殊要塞',
    mstarTrajectory: '6万戦選出 16 位（109/1,200・選出率 60.3%・勝率 55.9%）／ スカーフトリック型が 63.0% の超穴場',
    strength: 'H96/B102/C125/D108/S64（BST 560）の鋼超＋{ab:psychic_surge}（100%）。場に出るだけで環境の先制技（{move:wakaba_slash}・{move:ishitsubute_gatling}・{move:subayai_tsurara}・{move:dashinuki_attack}）と{ab:prankster}を完全封鎖しつつ、フィールド補正の{move:yume_hadou}（100%）＋{move:giniro_beam}（83%）で殴り合える。6 万戦ログでは眼鏡（1,669 戦・56.6%）・チョッキ（1,100 戦・55.4%）に加え、{item:one_scarf}CS（{move:torikaekko}入り・604 戦・勝率 63.0%！）が突出した高勝率。',
    selectionGuide: '先発勝率 59.0%（1,508 戦）＞後発 55.0%（5,063 戦）。初手からサイコフィールドを敷いて相手の先制起点・悪戯心を腐らせ、耐久型へはスカーフ{move:torikaekko}で機能停止を狙える。相棒は先制技が痛い高速エース{sp:renbuki}（318 戦・65.1%！）や再生力{sp:shimakujira}（917 戦・64.7%）。',
    signatureSets: '{ab:psychic_surge}{item:one_scarf}CS（63.0%・最高勝率・{move:torikaekko}入り）・{item:one_glasses}HC（56.6%）・{item:battle_vest}HC（55.4%）・{item:endure_sash}HC（52.5%）。',
    counters: '6 万戦ログ上の 3 大天敵は悪高火力の{sp:nuegami}（40.8%・593 戦）、鋼霊で超半減の{sp:ougonki}（43.0%・279 戦）、毒の{sp:torikabu}（36.7%）。炎・地面打点（{sp:bakugan}・{sp:enzan}）とフィールド上書きにも注意。',
  },
  {
    id: 'gurenou',
    role: 'マルスケ／浮遊 600 族龍舞・両刀エース',
    mstarTrajectory: '6万戦選出 17 位（84/1,200・選出率 74.8%・勝率 50.2%）／ 浮遊チョッキ HC 型が 56.1% の安定枠',
    strength: 'H96/A116/B92/C116/D90/S90（BST 600）の龍炎 600 族。草 4 倍半減・炎鋼電半減の耐性と{ab:multiscale}（63%）／{ab:levitate}（37%）の 2 特性で{sp:aogane}・{sp:fuyugane}（対 58.2%）・{sp:gokousou}（対 58.6%）に強い。6 万戦ログでは龍舞型（49.8%）より{ab:levitate}{item:battle_vest}HC 両刀（{move:hoshifuru_ryuu}／{move:shakunetsu_hou}／{move:ooyure}／{move:hayate_gotoku}・831 戦・56.1%）が高勝率。',
    selectionGuide: '先発勝率 56.0%（1,528 戦） vs 後発 48.3%（4,751 戦）と初手性能が明確に高い（+7.7%）。ステロを踏む前に初手から{ab:multiscale}または{ab:levitate}チョッキで荒らし、{sp:sunahayate}（62.6%）や{sp:sakamaki}（62.4%）の役割集中へ繋ぐのが有効。',
    signatureSets: '{ab:levitate}{item:battle_vest}HC 両刀（56.1%・最高勝率）・{ab:levitate}{item:one_glasses}CS（50.7%）・{ab:multiscale}{item:heavy_boots}AS 龍舞（49.8%）。',
    counters: '6 万戦ログ上の 3 大天敵は岩炎の{sp:bakugan}（31.0%・562 戦）、水草高耐久の{sp:shimakujira}（34.8%・686 戦）、上から一致龍で縛る{sp:yabusame}（37.5%・694 戦）。フェアリー打点も痛い。',
  },
  {
    id: 'tsuchihime',
    role: '地妖物理エース ＆ 再生力チョッキ中堅核',
    mstarTrajectory: '6万戦選出 18 位（111/1,200・6,186 選出・型 17 種）／ 全体 45.8% だが再生力チョッキ HA 型は 58.7%！',
    strength: 'H95/A115/B95/D85/S95（BST 550）の地妖という攻防優秀な複合タイプ。6 万戦ログの全体勝率 45.8% は砂パ特化{ab:sand_force}型（621 戦・36.6%）に大きく引っ張られた数字であり、真価は{ab:regenerator}{item:battle_vest}HA 型（312 戦・勝率 58.7%・+22.1% 差！）にある。地面＋フェアリーの広範囲を再生力でサイクル運用できる点が強力。',
    selectionGuide: '先発 47.4%・後発 45.4%。採用するなら砂依存を避け、{ab:regenerator}{item:battle_vest}HA（{move:ooyure}／{move:otenba_rush}／{move:mochimono_otoshi}／{move:hyouga_otoshi}）でカスタム EV（H188 A252 B12 D12 S44）を振り、{sp:shimakujira}（539 戦・56.9%）や{sp:kurageno}（364 戦・52.1%）と再生力・浮遊サイクルを組むのが最適解。',
    signatureSets: '{ab:regenerator}{item:battle_vest}HA（58.7%・圧倒的最高勝率）・{ab:tough_claws}{item:clear_amulet}AS（45.7%）・{ab:regenerator}{item:moss}HA（44.2%）。',
    counters: '6 万戦ログ上の 3 大天敵は水草{sp:shimakujira}（30.4%・894 戦）、水毒浮遊{sp:kurageno}（31.3%・483 戦）、地面無効の{sp:kumoei}（35.9%）。草・水・氷・鋼の高耐久勢に止められやすい。',
  },
  {
    id: 'ougonki',
    role: '変化技完全無効・対悪戯心＆受け崩し',
    mstarTrajectory: '6万戦選出 19 位（104/1,200・5,778 選出・勝率 52.8%）／ HB たべのこし悪巧み型 59.9%・M* 要塞の中核',
    strength: 'H92/B105/C126/D92/S85（BST 555）の鋼霊＋{ab:golden_guard}（100%）。すべての変化技を完全無効化するため、{sp:nuegami}の{move:sutezerifu}・{move:mouichido}・{move:shibire_nami}や眠り・毒・宿り木・挑発系を 1 体でシャットアウトする。6 万戦ログでは HB{item:moss}悪巧み型（856 戦・勝率 59.9%！）と{item:one_glasses}HC（1,118 戦・56.0%）の 2 型が環境トップ級。',
    selectionGuide: '先発勝率 56.3%（747 戦）＞後発 52.3%（5,031 戦）。基本は後発に置いて相手の補助技・受け・悪戯心へ後出しし、{move:hisohiso_sakusen}（47%）＋{move:kogane_ame}（95%）＋{move:hitoyasumi}（57%）で詰ませる。PSRO 実証カスタム EV は H244 B188 C28 D36 S12。相棒は{sp:shimakujira}（687 戦・66.3%）・{sp:bakugan}（764 戦・63.7%）。',
    signatureSets: 'HB {ab:golden_guard}{item:moss}（59.9%・最高勝率・{move:hisohiso_sakusen}／{move:kogane_ame}／{move:obake_dama}／{move:hitoyasumi}）・{item:one_glasses}HC（56.0%）・{item:covert_cloak}HB（51.5%）。',
    counters: '6 万戦ログ上の 3 大天敵は炎打点の{sp:akemiko}（37.4%・322 戦）、スカーフ高火力の{sp:yabusame}（37.8%・390 戦）、悪打点の{sp:shinkaiou}（39.7%）。炎・悪・地面の直接攻撃で押し切るのが定石。',
  },
  {
    id: 'gouriki',
    role: 'あまのじゃく物理エース・高耐久崩し',
    mstarTrajectory: '6万戦選出 24 位（82/1,200・勝率 55.1%）／ M* 実効採用 27.5%（9 位・あまのじゃく二枚看板の物理軸）',
    strength: 'H92/A110/B95/D88/S85（BST 515）の闘悪＋{ab:contrary}（98%）。{move:gyakufuu_kairiki}（98%・攻撃＆防御↑！）と{move:zenryoku_randa}（76%・防御＆特防↑！）で殴りながら要塞化し、{move:dashinuki_attack}（55%）の先制縛りも備える。6 万戦ログでは対{sp:hoshiyomi}（64.5%）・対{sp:kokuyou}（64.4%）に強く、隠れた根性{ab:guts}{item:ember_orb}HA 型も 88 戦・62.5% と高勝率。',
    selectionGuide: '先発勝率 56.6%（1,209 戦）＞後発 54.4%（2,973 戦）・平均 9.2 ターン。あまのじゃくスナイパー構築では先発 51% を担い、初手から{item:resist_fairy}を盾にフェアリー技を耐えて反撃、裏の{sp:sakamaki}の圏内へ押し込む。相棒は{sp:bakugan}（187 戦・72.2%！）・{sp:shimakujira}（348 戦・68.0%）・{sp:enzan}（225 戦・65.3%）。',
    signatureSets: '{ab:contrary}{item:resist_fairy}AS（53.5%・最多 1,159 戦）・{item:one_scarf}AS（53.3%）・{item:power_orb}AS（50.4%）・{ab:guts}{item:ember_orb}HA（62.5%・奇襲枠）。',
    counters: '6 万戦ログ上の 3 大天敵はフェアリー 4 倍の{sp:akemiko}（37.4%・440 戦）、格闘等倍以上＋高速の{sp:oboromusha}（40.9%・403 戦）、連続格闘氷の{sp:renbuki}（42.3%）。飛行打点の{sp:kumoei}にも弱い。',
  },
  {
    id: 'hoshiyomi',
    role: '悪超 S112 天測スカーフ・対クモエイ／悪戯心',
    mstarTrajectory: '6万戦選出 27 位（170/1,200・先発率 45.7%・勝率 50.2%）／ Wave 3 準優勝軸 [W3-A2] の中核',
    strength: 'C136/D116/S112（BST 580）の悪超＋{ab:tensoku}（100%）。悪タイプでエスパー技と悪戯心を無効化しつつ、C136 の専用技{move:yozora_no_shirube}（100%）＋{move:fushigina_katamari}（98%）＋{move:yakiharai}（73%）を撃ち込める。6 万戦ログではスカーフ（1,237 戦・46.8%）より、行動保証のある{item:endure_sash}CS（801 戦・53.8%）・{item:resist_fairy}CS（317 戦・53.6%）・HB 瞑想アシストパワー型（83 戦・57.8%）が高勝率。',
    selectionGuide: '先発勝率 51.0%（1,692 戦）・後発 49.6%（2,007 戦）。Wave 3 準優勝軸ではスカーフ{move:sutezerifu}で{sp:kumoei}・{sp:nuegami}・{sp:fuyugane}（対 57.0%）・{sp:mahoroba}（対 55.1%）へ圧力をかけつつ龍舞{sp:shinkaiou}の起点を作る。相棒は{sp:aogane}（62.3%）・{sp:bakugan}（59.6%）・{sp:kurageno}（58.6%）。',
    signatureSets: '{ab:tensoku}{item:endure_sash}CS（53.8%）・{item:resist_fairy}CS（53.6%）・{item:one_scarf}CS（最多 1,237 戦・M* 起点兼高速枠）・HB{item:moss}瞑想型（57.8%）。',
    counters: '6 万戦ログ上の 3 大天敵は虫 4 倍{move:hirahira_gaeri}＋妖打点の{sp:nuegami}（31.0%・216 戦）、悪闘の{sp:gouriki}（35.5%・152 戦）、高速フェアリーの{sp:akemiko}（36.0%・299 戦）。',
  },
  {
    id: 'renbuki',
    role: 'S118 スキルリンク連撃タスキ貫通スイーパー',
    mstarTrajectory: '6万戦選出 28 位（44/1,200・驚異の選出率 82.7%・勝率 55.1%）／ タスキ AS 型が 1,330 戦・59.1%！',
    strength: 'A116/S118（BST 510）の氷闘＋{ab:skill_link}（100%）。5 回確定の{move:tsurara_renda}（100%）・{move:gorengeki}（100%）・{move:iwadama_rensha}（76%）により、環境の生命線である{item:endure_sash}・{ab:multiscale}・{move:migawari_ningyou}をすべて一撃で粉砕する。6 万戦ログでは{item:endure_sash}AS 型（1,330 戦・勝率 59.1%！）が鉢巻（53.3%）や珠（52.1%）を大きくリード。',
    selectionGuide: '選出の 98.2% が後発スイーパー（後発 3,570 戦 vs 先発わずか 67 戦・平均 8.9 ターン）という極めて明快な運用。序盤の削り後に後発から出し、{sp:sakamaki}（対 56.4%）・{sp:gouriki}（57.7%）・{sp:sasorion}（64.3%）を一掃する。相棒は{sp:shimakujira}（67.7%）・{sp:akemiko}（67.0%）・{sp:kurageno}（66.7%）。',
    signatureSets: '{ab:skill_link}{item:endure_sash}AS（59.1%・最高勝率・{move:tsurara_renda}／{move:gorengeki}／{move:iwadama_rensha}／{move:shunkan_jab}）・{item:one_band}AS（53.3%）・{item:power_orb}AS（52.1%）。',
    counters: '6 万戦ログ上の 3 大ストッパーは氷闘両半減の水毒{sp:kurageno}（41.6%・220 戦）、炎妖{sp:akemiko}（41.6%・274 戦）、サイコフィールド{sp:mahoroba}（44.3%・201 戦）。ゴツメ接触削りも致命傷になりやすい。',
  },
  {
    id: 'kumoei',
    role: 'マジガ珠メタ破壊エース（研究最大の覚醒枠）',
    mstarTrajectory: '旧環境 4/1200（勝率 40.2%）→ Wave 1–2 覚醒（M2 48% 関与）→ 現 102/1,200（勝率 53.1%・M* 14.5%・HB 瞑想型 62.9%！）',
    strength: 'H92/B82/C128/D108/S112（BST 580）の飛超 580 族。旧環境では壁役で埋もれていたが、Wave 1 で{ab:magic_guard}＋{item:power_orb}が発掘されたことで「反動・ステロ・毒・地面を完全無効にしつつ超/飛/水範囲で環境上位を破壊する怪物」へ大覚醒。さらに 6 万戦ログで 7 型展開した中から、HB{item:moss}瞑想羽休め型（233 戦・勝率 62.9%！）という新たな最強型まで判明した。',
    selectionGuide: '先発勝率 56.3%（549 戦）＞後発 52.6%（3,041 戦）。{item:power_orb}CS（1,144 戦・55.0%）で{sp:tsuchihime}（64.1%）・{sp:sunahayate}（61.6%）・{sp:gurenou}（60.2%）・{sp:kurageno}・{sp:bakugan}を崩すのが王道だが、受けサイクル相手には HB{move:fukai_kokyuu}型が詰ませ性能を発揮。相棒は{sp:akemiko}（62.0%）・{sp:shimakujira}（550 戦・61.8%）・{sp:kurageno}（406 戦・60.3%）。',
    signatureSets: '{ab:magic_guard}{item:power_orb}CS（55.0%・最多 1,144 戦・{move:fushigina_katamari}／{move:ookaze_uzu}／{move:oonami_zabun}／{move:hane_tatamu}）・HB{item:moss}瞑想型（62.9%・最高勝率）・{item:endure_sash}（50.5%）・{item:one_scarf}（50.6%）。',
    counters: '6 万戦ログ上の 3 大天敵は草龍で水超半減以上の{sp:sakamaki}（35.5%・124 戦）、悪妖{sp:nuegami}（39.9%・267 戦）、高速炎妖{sp:akemiko}（41.5%・354 戦）。また PSRO 検証で確定した対クモエイ専用メタが{sp:kagegatana}・{sp:fuyugane}・{sp:oboromusha}・{sp:shidenka}。',
  },
  {
    id: 'kagegatana',
    role: '悪鋼対クモエイ＆先制テクニシャンアサシン',
    mstarTrajectory: '6万戦選出 31 位（133/1,200・3,411 選出・型 15 種・勝率 51.1%）／ M* 14.0%（あまのじゃく軸の要）',
    strength: 'A114/B90/S100（BST 518）の悪鋼。悪鋼という固有耐性により{sp:kumoei}・{sp:hoshiyomi}・{sp:sakamaki}・{ab:prankster}{sp:nuegami}のすべてに強く、あまのじゃくスナイパーが対クモエイ軸へ 75〜90% 勝つ陰の立役者。6 万戦ログでは炎半減実{ab:technician}AS（318 戦・54.7%）に加え、隠れた HB{ab:rust_coat}{item:moss}捨て台詞型（91 戦・58.2%）も高勝率。',
    selectionGuide: '先発 50.8%・後発 51.3%。対{sp:ruribana}（64.1%）・対{sp:tsuchihime}（58.0%）・対{sp:fuyugane}（56.8%・296 戦）へ強く出られる。基本はタスキまたは{item:charm_dark}／{item:resist_fire}で行動保証を確保し、{move:hagane_dekopin}（83%）・{move:mochimono_otoshi}（73%）・{move:uraomote_giri}で縛る。相棒は{sp:kurageno}（374 戦・57.5%）・{sp:sakamaki}（430 戦・56.0%）。',
    signatureSets: '{ab:technician}{item:resist_fire}AS（54.7%）・{item:endure_sash}AS（最多 1,071 戦・50.6%）・{item:charm_dark}HA（M* 採用型）・{ab:rust_coat}{item:moss}HB（58.2%・最高勝率）。',
    counters: '6 万戦ログ上の 3 大天敵は炎弱点の{sp:akemiko}（31.1%・193 戦）、高耐久水草の{sp:shimakujira}（32.8%・267 戦）、炎地持ちの{sp:sakamaki}（36.5%）。格闘 4 倍（{sp:oboromusha}・{sp:gouriki}）も一撃致命傷。',
  },
  {
    id: 'mukuroryu',
    role: 'S134 最速級すりぬけ特殊／物理龍霊 600 族',
    mstarTrajectory: '6万戦選出 35 位（89/1,200・2,877 選出・勝率 48.2%）／ Wave 2 超高速軸 [W2-5]（対あまのじゃく 100%！）の筆頭',
    strength: 'A118/C104/S134（BST 600）の龍霊。環境トップクラスの素早さ S134 と{ab:infiltrator}（68%）により、壁・身代わり（{sp:sasorion}）を無視して上から縛る。Wave 2 検証では{sp:shidenka}と組んで M1 首位だったあまのじゃく二枚看板を 20 戦 20 勝（100%）で完封し、環境の一極化を防いだ立役者。',
    selectionGuide: '後発勝率 48.4%（2,353 戦）＞先発 46.9%（524 戦）。{ab:infiltrator}{item:one_glasses}CS（991 戦・49.6%・PSRO カスタム EV: H20 B4 C236 D4 S244）の{move:obake_dama}／{move:hoshifuru_ryuu}／{move:homura_ibuki}／{move:hirahira_gaeri}で対面操作しながら高速龍・草龍を狩るのが基本。相棒は{sp:kurageno}（62.1%）・{sp:akemiko}（60.6%）。',
    signatureSets: '{ab:infiltrator}{item:one_glasses}CS（49.6%・最多 991 戦）・{ab:clear_body}{item:one_band}AS（49.4%）・{ab:infiltrator}{item:one_scarf}CS（46.3%）。',
    counters: '6 万戦ログ上の明確な天敵は無霊で霊無効の{sp:shikkui}（32.6%）、悪妖で両一致に強い{sp:nuegami}（34.0%・200 戦）、およびフェアリー高耐久（{sp:akemiko}）・氷鋼{sp:fuyugane}。',
  },
  {
    id: 'wadatsumi',
    role: '天然／威嚇 HB 物理要塞・積みストッパー',
    mstarTrajectory: '6万戦選出 39 位（127/1,200・平均 13.6 ターン・勝率 48.8%）／ M* 再生力要塞改の物理積みストッパー',
    strength: 'H115/B130（BST 535）の飛水物理要塞。{ab:unaware}（61%）で{sp:bakugan}の剣舞・{sp:sasorion}の剣舞・{sp:shinkaiou}の龍舞を無効化し、{move:yuge_bakuhatsu}（87%）の火傷と{move:dosshiri_press}（64%）＋{move:hane_tatamu}（100%）で物理アタッカーを完全に封殺する。6 万戦ログでは{ab:intimidate}{item:spike_helmet}HB 型（251 戦・51.8%）と{ab:unaware}{item:spike_helmet}HB 型（420 戦・50.6%）が安定。',
    selectionGuide: '先発率 53.8%・先発/後発ともに 48.8%。純受け一辺倒ではなく、{move:kururin_turn}（66%）で対面操作しつつ{sp:shidenka}（136 戦・64.3%）や{sp:sunahayate}（153 戦・58.2%）・{sp:shimakujira}（57.3%）の地面／再生力クッションと並べることで電気 4 倍の穴を消せる。',
    signatureSets: '{ab:intimidate}{item:spike_helmet}HB（51.8%・最高勝率）・{ab:unaware}{item:spike_helmet}HB（50.6%）・{ab:unaware}{item:heavy_boots}HB（M* 要塞型）。',
    counters: '6 万戦ログ上の 3 大天敵は岩弱点の{sp:bakugan}（31.3%・283 戦、弱点岩打点で天然でも押し切られる）、反転格闘{sp:gouriki}（35.1%）、特殊飛超{sp:kumoei}（35.5%）。電気 4 倍（{sp:shidenka}・{sp:himeikazuchi}）と{ab:mold_breaker}{sp:oboromusha}も即死級。',
  },
  {
    id: 'shinkaiou',
    role: '龍舞頑丈顎エース ＆ スカーフ／威嚇水悪 600 族',
    mstarTrajectory: '6万戦選出 40 位（89/1,200・勝率 50.7%）／ Wave 3 準優勝軸 [W3-A2] のエース・頑丈顎スカーフ型は 57.3%！',
    strength: 'H104/A134/B96/D92/S90（BST 600）の水悪 600 族。エスパー＆悪戯心無効＋水炎鋼半減の優秀な耐性から、{ab:strong_jaw}（41%）補正の{move:garigari_kajiri}や{move:uzushio_kiba}で高火力を押し付ける。6 万戦ログでは{ab:strong_jaw}{item:one_scarf}AS 型が 293 戦・勝率 57.3% でトップ、Wave 3 では{item:power_orb}龍舞型が M2 二大巨頭（あまのじゃく 88%・悪戯心サソリ 78%）を粉砕した。',
    selectionGuide: '先発勝率 52.9%（596 戦）＞後発 50.1%（2,087 戦）。対{sp:tsundora}（69.0%）・対{sp:raiun}（68.4%）・対{sp:hoshiyomi}（64.8%）に非常に強い。スカーフ型なら{move:kururin_turn}で対面操作しながら奇襲でき、龍舞型なら{sp:kurageno}（66.7%）や{sp:sakamaki}（64.2%）・{sp:bakugan}（61.8%）と組んで草妖の隙を埋める。',
    signatureSets: '{ab:strong_jaw}{item:one_scarf}AS（57.3%・最高勝率）・{ab:strong_jaw}{item:power_orb}AS 龍舞（Wave 3 準優勝型）・{ab:intimidate}{item:one_scarf}AS（51.4%）・{ab:strong_jaw}{item:endure_sash}AS（50.5%）。',
    counters: '6 万戦ログ上の 3 大天敵は格闘悪の{sp:gouriki}（38.2%・89 戦）、毒の{sp:torikabu}（38.2%）、悪妖の{sp:nuegami}（38.5%・174 戦）。さらに{sp:aogane}の{move:wakaba_slash}や{sp:oboromusha}の格闘打点も厳しい。',
  },
  {
    id: 'shidenka',
    role: 'エレキフィールド S116 氷電アタッカー',
    mstarTrajectory: '6万戦選出 45 位（44/1,200・選出率 57.4%・勝率 57.4%！）／ チョッキ CS 型が 460 戦・62.6% の超優秀枠',
    strength: 'C124/S116（BST 560）の電氷＋{ab:electric_surge}（88%）。電気と氷という「ほぼ全タイプへ等倍以上」の最強攻撃範囲を高速で押し付け、雨パ（対{sp:narukamo} 80.0%・対{sp:raiun} 73.0%）や{sp:sakamaki}（対 61.2%）・{sp:oboromusha}（対 63.7%）を狩り取る。6 万戦ログでは全型高勝率ながら、特に{ab:electric_surge}{item:battle_vest}CS 型が 460 戦・勝率 62.6% の傑出した強さを記録。',
    selectionGuide: '先発勝率 58.5%（749 戦）＞後発 56.9%（1,778 戦）・平均 9.3 ターン。初手からエレキフィールド＋{move:raihyou_yaiba}（88%）／{move:inazuma_gaeri}（75%）で相手サイクルに負荷をかけ、水毒{sp:kurageno}（112 戦・71.4%！）や{sp:sakamaki}（69.0%）・{sp:yabusame}（67.5%）へ繋ぐ展開が極悪。',
    signatureSets: '{ab:electric_surge}{item:battle_vest}CS（62.6%・最高勝率）・{item:endure_sash}CS（56.5%）・{item:one_glasses}CS（55.2%）・{item:power_orb}CS（エレキグラス軸主力）。',
    counters: '6 万戦ログ上の苦手相手は高耐久特殊受けやサイコフィールドの{sp:mahoroba}（40.8%・120 戦）、および電気無効＋フェアリーの{sp:himeikazuchi}、炎高火力（{sp:akemiko}・{sp:bakugan}・{sp:enzan}）。',
  },
  {
    id: 'sasorion',
    role: 'ポイヒまもみが／剣舞みがわり詰ませエース',
    mstarTrajectory: '6万戦選出 51 位（53/1,200・勝率 54.0%・平均 16.1 ターンは全種族最長級）／ M* 3 位軸のフィニッシャー',
    strength: 'H98/A108/B122/S95（BST 550）の地悪＋{ab:poison_heal}（100%）＆{item:poison_orb}（100%）。毎ターン 1/8 回復＋状態異常完全無効を盾に、{move:gacchiri_guard}（74%）＋{move:migawari_ningyou}（69%）で中低速を完封する。6 万戦ログでは HB まもみが型が 939 戦・勝率 59.9% と別格の成績（HD 型 53.2%、AS 剣舞型は単体 44.6% だが{sp:nuegami}起点と組む M* 3 位軸では王者キラーへ化ける）。',
    selectionGuide: '後発勝率 54.9%（1,546 戦）＞先発 51.5%（633 戦）。毒々玉を起動する 1 ターン目さえ凌げば無類の粘りを見せるため、初手は{move:gacchiri_guard}か{sp:nuegami}の{move:sutezerifu}から無傷着地させるのが鉄則。相棒は{sp:tsukumobina}（63.8%）・{sp:shimakujira}（348 戦・62.6%）・{sp:bakugan}（223 戦・61.4%）。',
    signatureSets: '{ab:poison_heal}{item:poison_orb}HB まもみが型（59.9%・最高勝率＆最多 939 戦）・HD まもみが型（53.2%）・AS 剣舞みがわり型（M* 3 位軸専用）。',
    counters: '6 万戦ログ上の 3 大天敵は連続氷闘で身代わりを貫通する{sp:renbuki}（35.7%）、スカーフ水龍の{sp:yabusame}（36.5%・152 戦）、高速フェアリーの{sp:akemiko}（40.2%・168 戦）。すりぬけ{sp:mukuroryu}も身代わりを無視する。',
  },
  {
    id: 'shikkui',
    role: '再生力／厚い脂肪 ノーマルゴースト物理要塞',
    mstarTrajectory: '6万戦選出 67 位（98/1,200・勝率 55.8%・平均 14.0 ターン）／ 対オボロムシャ 64.0% の最強キラー',
    strength: 'H112/A102/B118/D88（BST 530）の無霊という破格の 3 無効（無・霊・闘）＋弱点は悪のみという唯一無二の耐性。M* 首位軸の切り札{sp:oboromusha}の霊闘打点を完全無効化でき（6 万戦ログで対オボロムシャ 64.0%・対ムクロリュ 67.4%・対フユガネ 66.7%！）、{ab:regenerator}{item:eject_button}HB（249 戦・60.4%）と{ab:thick_fat}{item:one_band}HA（235 戦・62.1%！）の 2 型がいずれも 6 割超を記録。',
    selectionGuide: '先発勝率 56.7%（844 戦）＞後発 54.4%（599 戦）。物理受けなら{ab:regenerator}{item:eject_button}で相手エースを止めながら無傷で味方エースへ繋ぐ戦術が強烈。奇襲するなら{ab:thick_fat}{item:one_band}HA（{move:masshigura}／{move:urameshi_konbou}／{move:mochimono_otoshi}／{move:shinobiyori}）が受け出しを許さない。相棒は{sp:irodori}（72.3%）・{sp:aogane}（67.0%）・{sp:akemiko}（199 戦・66.8%）。',
    signatureSets: '{ab:thick_fat}{item:one_band}HA（62.1%・最高勝率）・{ab:regenerator}{item:eject_button}HB（60.4%）・{ab:regenerator}{item:spike_helmet}HB（M* 要塞型）・{ab:thick_fat}{item:moss}HB（50.5%）。',
    counters: '6 万戦ログ上の 3 大天敵は高火力特殊の{sp:sakamaki}（35.3%）、弱保岩炎{sp:bakugan}（36.9%）、再生力水草{sp:shimakujira}（37.5%・164 戦）。唯一の弱点である悪打点（{sp:shinkaiou}・{sp:gouriki}・{sp:hoshiyomi}・{sp:kagegatana}）でも崩せる。',
  },
];

export const RANKED_SPECIES_GUIDE_BY_ID: Readonly<Record<string, RankedSpeciesGuide>> = Object.fromEntries(
  RANKED_SPECIES_GUIDES.map((g) => [g.id, g]),
);
