/**
 * ストーリー詳細・世界観アーカイブ（ミハテ本編・ソラツギ体験版）。
 * {map:}{tr:}{sp:}{item:}{badge:}{char:}{g:} は collect.ts で 存在チェックされ、ページで 自動リンクになる。
 */

export interface StoryTimelineRow {
  when: string;
  title: string;
  text: string;
  spoiler?: boolean;
}

export interface StoryFaction {
  name: string;
  motto?: string;
  summary: string;
  details: string[];
  members: string[];
  spoiler?: boolean;
}

export interface StoryEvent {
  title: string;
  where?: string;
  text: string[];
  quote?: { who: string; text: string };
  choices?: string[];
  chars?: string[];
  bgm?: string;
}

export interface StoryAct {
  id: string;
  title: string;
  badges?: string;
  summary: string;
  events: StoryEvent[];
  legends?: string[];
}

export interface StoryLegend {
  sp: string;
  epithet: string;
  where: string;
  summary: string;
  detail: string[];
  spoiler?: boolean;
}

export interface StoryArtifact {
  name: string;
  item?: string;
  summary: string;
  detail: string;
  spoiler?: boolean;
}

export interface StoryArchive {
  lead: string[];
  themes: { title: string; text: string }[];
  song?: { intro: string; publicLines: string[]; hiddenLines: string[] };
  timeline: StoryTimelineRow[];
  factions: StoryFaction[];
  acts: StoryAct[];
  legends: StoryLegend[];
  artifacts: StoryArtifact[];
  branches: { title: string; text: string[]; spoiler?: boolean }[];
  loreGroups?: { title: string; nums: number[]; note: string; spoiler?: boolean }[];
}

export const STORY_ARCHIVE: Record<'mihate' | 'trial', StoryArchive> = {
  mihate: {
    lead: [
      'ミハテ地方の 物語・世界の 歴史・組織・各幕の 詳しい あらすじ・伝説と 重要アイテム・分岐を まとめた アーカイブです。',
      '物語の 核心に ふれる 部分は たたんで あります（上の ボタンで まとめて 開閉できます）。手順の 攻略は こうりゃくの ながれ を 見てください。',
    ],
    themes: [
      {
        title: '「地図にない 島々」',
        text: 'ミハテの 北の 霧の 海には、時間と 霧で 現れたり 消えたりする 島々が ある。地図に 描けば 人が 来る。人が 来れば 守れることも、壊れることも ある。',
      },
      {
        title: '「ふたつの 空」',
        text: 'ミハテの 空と、雲の ずっと 向こうの ソラツギの 空。むかしは 1 本の 道（雲の 通い路）で 行き来できた。地底の 町 {map:sokozora}の 結晶の 天井（「底の 空」）や 霧の 海が 映す 空が、この 主題を 小さく くり返す。',
      },
      {
        title: '「しるべ」と「よはく」',
        text: 'しるべいしは 場所を 地図に つなぎとめる 印。抜かれると 霧に 消える。ヨハク団は「余白を 取りもどせ」と 言い、主人公は 最後に「余白にも 意味を 書く」地図を 描く。',
      },
    ],
    song: {
      intro: 'ミハテじゅうで 歌われる わらべうた。序章の {map:niihari}の 石碑には はじめの 2 行だけ 残っており、残りは 旅の 途中の 伝承で 見つかります。',
      publicLines: [
        'そらは ふたつ、 みちは ひとつ。',
        'きりが かくし、 きざみが とめる。',
      ],
      hiddenLines: [
        'とめすぎ たらば そらが さけ、',
        'かくしすぎ たらば ひとが まよう。',
      ],
    },
    timeline: [
      {
        when: '遠い むかし',
        title: 'ふたつの 空と ふたつの 主',
        text: 'ミハテと ソラツギが 雲の 通い路で つながっていた 時代。霧の主 {sp:hitoyojima}は 動く 島々を 霧で 包んで 守り、刻みの主 {sp:ishibumi}は 大地を 刻んで とどめて いた。ふたつの 力は つりあっていた。',
        spoiler: true,
      },
      {
        when: '約 200 年前',
        title: '「はじまりの ちずかき」',
        text: 'ミハテ最初の 地図が 描かれる。動く 島々の ところは あえて 描かず、余白に「まだ みぬ もの の ため」と 記した（伝承 #30）。',
        spoiler: true,
      },
      {
        when: '約 100 年前',
        title: '旧測図隊と「空が 裂けた 日」',
        text: '隊長 スミナワ ハジメ率いる 旧測図隊が、空の 向こうの 富と 名誉を 求めて 空路を 探す。刻みの主を「刻み杭」で 縛り、動く 島々を 杭で 打ちとめ、霧の主を 追いはらった 結果、天測儀で 空の 継ぎ目を こじ開けて しまい「空が 裂けた 日」が 起きる。霧の主が 戻って 裂けた 空を 霧（包帯）で ふさぎ、刻みの主は 塔の 下で 眠りに ついた。',
        spoiler: true,
      },
      {
        when: 'その後',
        title: '書きかえられた 歴史と 封じ書庫',
        text: 'ハジメは「霧の 魔物が 空を 裂いた」と 記録を 書きかえ、英雄として {map:motoi}に 原点石を 据える。測図院の 教えは「霧は 地図の 敵」となり、本当の 記録は 2 代目院長が {map:motoi_archive}に 封じた。',
        spoiler: true,
      },
      {
        when: '約 50 年前',
        title: 'イトと ウスズミの 見習い時代',
        text: '{char:ito}と {char:usuzumi}は 測図院の 見習いどうしの 親友。ウスズミは のちに 霧の主の うろこを 仕込んだ {item:harikobako}を イトへ 贈る。',
        spoiler: true,
      },
      {
        when: '約 30 年前',
        title: '封じ書庫の 番人',
        text: '{char:usuzumi}が 封じ書庫の 番人に なり、100 年前の 真実を 読む。{char:ito}は 見習いを 辞めて {map:niihari}の 開拓へ。',
        spoiler: true,
      },
      {
        when: '約 20 年前',
        title: 'クガ、院長に 就任',
        text: '{char:kuga}が 測図院の 院長に 就く。「読めば 院が 崩れる」と 恐れ、封じ書庫の 封を 開けない ことを 決める。',
        spoiler: true,
      },
      {
        when: '約 15 年前',
        title: 'ヨハク団 結成',
        text: '{char:usuzumi}が 院を 去り、ヨハク団を 立ち上げる。「地図に 載れば 人が 来る。人が 来れば 奪う」。',
        spoiler: true,
      },
      {
        when: '約 10 年前',
        title: 'トオミじま 消失・最終試験 停止',
        text: '{char:kasure}が 入団。ヨハク団が {map:toomi}を 霧で 消し、{map:tensoku_1f}へ 渡る 道が 途絶える。四方守 4 人は 塔に 取り残された まま 10 年間 灯を 守りつづける。',
        spoiler: true,
      },
      {
        when: '3 年前',
        title: 'ツヅリの 家出',
        text: 'スミナワ家の 蔵で 祖先ハジメの「裏日誌」を 見つけた {char:bokashi}（当時 16 歳）が 家を 出、ウスズミに 拾われて 面の 幹部「ボカシ」となる。',
        spoiler: true,
      },
      {
        when: '現在（本編）',
        title: 'ミチの 旅立ち',
        text: '{char:michi}が 測図院の 見習いに 合格。{char:hakobe}・{char:kei}と ともに、白い 地図を 埋める 旅が 始まる。',
      },
      {
        when: 'クリア後',
        title: 'ふたつの 空が 再び つながる',
        text: '{map:kumo_kayoiji}が ひらき、数年後の ソラツギ地方 {map:sg_amatsushima}と ミハテ地方が 再び 結ばれる。',
        spoiler: true,
      },
    ],
    factions: [
      {
        name: 'ミハテ そくずいん',
        motto: '「ちずは あるいた ものに こたえる」→「ちずは まよわない ための もの」',
        summary: '{map:motoi}に 本部を 置く 測量と 地図づくりの 機関。8 つの 区域の しるべ守と 天測の 塔の 四方守を 統べる。',
        details: [
          '紋章は「真ん中に 点のある コンパス」。見習いは 8 人の しるべ守から 証を 受け、天測の 塔の 最終試験に 合格して 正式な そくずしに なる。',
          '100 年前の 書きかえられた 歴史の せいで「霧は 地図の 敵」と 教えてきたが、エンディング後は 封じ書庫を 公開し、ヨハク団を「霧守」として 迎え入れる。',
        ],
        members: ['kuga', 'nagame', 'fusen', 'michi', 'kei', 'hakobe'],
      },
      {
        name: 'ヨハクだん',
        motto: '「ちずに よはくを」',
        summary: 'しるべいしを 抜き、霧の ランタンで 霧を 広げて 場所を 地図から 消してまわる 一団。',
        details: [
          '背中の 印は「なかが からっぽの 白い まる（○）」。測図院の 紋章と 対に なっている。',
          '消された 場所では 生き物が 戻り、{map:mitsuke}を 外部から 守ってきた 側面も あるが、内部では「隠すだけの {char:usuzumi}」「地方ごと 霧に 沈めたい {char:kasure}」「楽しさ優先の {char:nijimi}」「人を 傷つける ことに 反対の {char:bokashi}」で 考えが 割れている。',
        ],
        members: ['usuzumi', 'kasure', 'nijimi', 'bokashi', 'yohaku_grunt'],
        spoiler: true,
      },
      {
        name: 'しるべもり 8 人 ＆ 四方守 4 人',
        summary: '各区域の 親いしを 守り 地図を 認める 8 人の しるべ守と、天測の 塔の 最終試験官 4 人。',
        details: [
          'しるべ守は それぞれ 町の 暮らし（隊商・薬師・顔料掘り・羅針鍛冶・氷つり・星読み・語り部・滑空）を 担う 地域の 守り手。',
          '四方守（東 {char:kochi}・南 {char:hizakari}・西 {char:irihi}・北 {char:hokushin}）は 10 年間 塔に 取り残されながらも 最終試験の 灯を 絶やさずに 守りつづけた。',
        ],
        members: ['abumi', 'hishi', 'hani', 'yasuri', 'zarame', 'yumeji', 'otogi', 'touge', 'kochi', 'hizakari', 'irihi', 'hokushin'],
      },
    ],
    acts: [
      {
        id: 'prologue',
        title: 'じょしょう「しおの ひく あさ」',
        badges: 'あかし 0',
        summary: 'ニイハリむらの 干潟から 始まる、見習い測量士の 最初の一歩。抜かれた 3 本目の しるべぐいと 白い まるの 謎。',
        events: [
          {
            title: '合格の手紙と 最初の 1 匹',
            where: 'niihari_hall',
            text: [
              '朝、机に 届いた 測図院 見習い合格の 手紙。隣の {char:hakobe}と {map:niihari_hall}へ 向かうと、{char:nagame}と もう 1 人の 見習い {char:kei}が 待っていた。',
              '壁に 貼られた 主人公の 村地図を 見た ケイは「ざっくりしてる」と 評しつつ、しおだまりの 数が 正確な ことに 驚く。{sp:mebaku}・{sp:hikoro}・{sp:hariko} から 最初の 1 匹を 選び、ケイと 初勝負（{tr:mh_kei1_a}）。',
            ],
            chars: ['michi', 'hakobe', 'nagame', 'kei'],
            bgm: 'mh_niihari',
          },
          {
            title: '干潟の 抜かれた 杭と 白い まる',
            where: 'niihari',
            text: [
              '最初の 仕事「ニイハリの 干潟の 地図」で しるべぐいを 調べるが、3 本目が 抜かれ、そばの 岩に 白い ペンキで「なかが からっぽの まる」。潮が 満ちはじめ、ハコベと 飛び石を 伝って 戻る。',
              '旅立ちの 前、祖母 {char:ito}が「むかし ある ひとから もらった」という {item:harikobako}を 託す。',
            ],
            quote: { who: 'おばあちゃん イト', text: '「きりの なかで まよったら、 その はりを みなさい」' },
            chars: ['ito', 'hakobe'],
            bgm: 'mh_home',
          },
        ],
      },
      {
        id: 'act1',
        title: 'だい1まく「みなみの しろちず」',
        badges: 'あかし 0 → 3（3区域 順番自由）',
        summary: 'モトイ測図院での 入院式。ハテナシ・アシナミ・ベニガラの 3 つの 区域を 好きな 順で めぐり、ヨハク団の 企みに ふれる。',
        events: [
          {
            title: 'モトイの 原点石と 入院式',
            where: 'motoi_institute_2f',
            text: [
              '{map:motoi}広場の 原点石には「すべての ちずは ここから はじまる ― そくずたいちょう スミナワ ハジメ」。測図院 2 階で 院長 {char:kuga}から {item:wansho}と {item:yabukiri}を 授かり、10 年前に {map:toomi}が 霧に 消えた こと、白い まるの 一団が「ヨハク団」で ある ことを 知る。',
            ],
            chars: ['kuga', 'nagame', 'kei', 'fusen'],
            bgm: 'mh_institute',
          },
          {
            title: 'ハテナシ「はぐれた むれ」（東）',
            where: 'wadachi',
            text: [
              'ひとつ岩から 夜ごと 霧が 広がり、隊商の 群れの 子 3 匹が はぐれ、しるべ守 {char:abumi}も 霧へ 入ったきり。かぜみちを 越えて 子を 探し、ひとつ岩の 霧を はりばこで 抜けて ぬりてを 撃退。霧が 晴れて アブミと 子が 戻り、{map:trial_wadachi}が 開く。',
            ],
            chars: ['abumi', 'tabi', 'koma'],
            bgm: 'mh_wadachi',
          },
          {
            title: 'アシナミ「にがい くすり」（西）',
            where: 'takayuka',
            text: [
              'しおみばしらの しるべいしが 抜かれて 潮見の 目盛りが 狂い、水路の どく生き物で 熱を 出す 人が 続出。{char:hishi}の 頼みで 潮と 時間の 薬草 3 種を 集め、中州の 子どもを 救出。しおみばしらで ヨハク団を 追い払い、{map:trial_takayuka}へ。',
            ],
            chars: ['hishi', 'hakobe'],
            bgm: 'mh_takayuka',
          },
          {
            title: 'ベニガラ「べにの みちしるべ」（南）',
            where: 'benigara',
            text: [
              '谷の 赤い つみいしが 倒され、坑道で 落盤。{char:hani}と ともに 5 つの つみいしを 立て直し、{map:benigara_mine_b1}で ぬりてを 撃退して 鉱夫を 救出。坑道の 奥には 旧測図隊の 落書き「べにの インクで そらを かく」が 残されていた。',
            ],
            chars: ['hani'],
            bgm: 'mh_benigara',
          },
          {
            title: 'おおはしの ケイ 2 と 第 1 幕 報告会',
            where: 'motoi',
            text: [
              '証 2 個で {map:motoi}の おおはしで {char:kei}と 再戦（{tr:mh_kei2_a}）。ケイは「白い まるを 家の 蔵で 見た 気がする」と 口を すべらせる。',
              '証 3 個の 報告会で 院長から {item:shirube_bell}を 授かるが、{char:hakobe}が「霧の 中にしか いない 子が いた」と 言うと、院長は 黙りこむ。',
            ],
            chars: ['kei', 'kuga', 'hakobe'],
            bgm: 'mh_rival_battle',
          },
        ],
      },
      {
        id: 'mid',
        title: 'ちゅうばん「きえる わたし」',
        badges: 'あかし 3',
        summary: '夕暮れの ヒトスジの わたしで 向こう岸が 霧に 消える。場所だけでなく 人の 記憶まで 薄れる 霧の 恐ろしさと、面の 幹部ボカシの 意味深な 一言。',
        events: [
          {
            title: '消える 向こう岸と ケイとの ダブル戦',
            where: 'watashi',
            text: [
              '夕方、面の 幹部 {char:bokashi}と 道化の 幹部 {char:nijimi}が 向こう岸の しるべいしを 抜く。対岸は 霧に 消え、村の 古老は「むこうぎしの なまえが おもいだせない」と つぶやく。',
              '駆けつけた {char:kei}と 2 人で ダブル戦（{tr:mh_admin_bokashi_nijimi}）。去りぎわ、ボカシが ケイを 見て「…… おおきく なったね」と つぶやき、ケイは 固まる。{item:ukigu}と {item:harikobako}で {map:hitosuji}を 渡り、しるべいしを 立て直して 北の 高原へ。',
            ],
            quote: { who: 'ボカシ', text: '「…… おおきく なったね」' },
            chars: ['kei', 'bokashi', 'nijimi', 'hakobe'],
            bgm: 'mh_watashi',
          },
        ],
      },
      {
        id: 'act2',
        title: 'だい2まく「よつかどの いち」',
        badges: 'あかし 3 → 6（3区域 順番自由）',
        summary: '高原の 町 ヨツツジから イサゴ・ネユキ・ソコゾラへ。ヨハク団の 3 幹部が それぞれ「刻み杭」「きりぶえ」「霧晶」を 巡って 動き出す。',
        events: [
          {
            title: 'イサゴ「まよいばり」（西・ニジミ）',
            where: 'fuigo',
            text: [
              '砂漠の 隊商を 導く {map:fuigo}の 大羅針が 狂う。{map:isago_obs_b1}では {char:nijimi}が 旧測図隊の「刻み杭」を 掘り出して 捨てようと していた。奥の {item:kita_jishaku}を 持ち帰り、{char:yasuri}と 大羅針を 合わせる。',
            ],
            chars: ['yasuri', 'nijimi'],
            bgm: 'mh_fuigo',
          },
          {
            title: 'ネユキ「はじめての しるべもり」（東・カスレ）',
            where: 'shirakaba',
            text: [
              '夜の オーロラが 消え、湖の 氷が 薄くなる。{map:neyuki_lake}で {char:kasure}が 霧の主を 呼ぶ「きりぶえ」を 試していた。カスレは 地図に 載って 鉱山に 掘りつくされた ふるさとへの 憎しみを 語る。先代の 小屋で オーロラの 伝承を 聞き、{char:zarame}が 試練を 開く。',
            ],
            chars: ['zarame', 'kasure'],
            bgm: 'mh_taiga',
          },
          {
            title: 'ソコゾラ「ほしの きえた まち」（南・ボカシ）',
            where: 'sokozora',
            text: [
              '地底の 町 {map:sokozora}の「底の 空」が 暗くなり、人々が 眠れなくなる。{map:sokozora_deep}で 霧晶を 掘っていた {char:bokashi}と 戦った 直後、落盤で 子どもが 閉じこめられる。ボカシは 主人公と 2 人で 子どもを 助け出し、「ひとを きずつけたい わけじゃ ない」と 去る。',
            ],
            quote: { who: 'ボカシ', text: '「ひとを きずつけたい わけじゃ ない」' },
            chars: ['yumeji', 'bokashi'],
            bgm: 'mh_sokozora',
          },
          {
            title: 'ケイ 3 の 告白と 院長の つぶやき',
            where: 'yotsutsuji',
            text: [
              '証 5 個の {map:yotsutsuji}で ケイと 勝負（{tr:mh_kei3_a}）。ケイは 初めて「3 年前に いなくなった 姉が いる」と 打ち明ける。',
              '証 6 個で {map:yotsutsuji_branch}に 来た 院長 {char:kuga}は 北の 峠を 許し、「封じ書庫の 封を、わたしは いちども 開けていない」と つぶやく。',
            ],
            chars: ['kei', 'kuga', 'hakobe'],
            bgm: 'mh_yotsutsuji',
          },
        ],
      },
      {
        id: 'act3',
        title: 'だい3まく「きりの むこう」',
        badges: 'あかし 6 → 8（2区域 順番自由 → 山場）',
        summary: '霧の 海に 面した ノロシから ミシラズと あまのふちへ。ツヅリの 寝返り、封じ書庫の 真実、そして 霧の主の 暴走へ 物語は 大きく 動く。',
        events: [
          {
            title: 'ミシラズ「みつけて／みつけないで」（西・オトギと 選択）',
            where: 'mitsuke',
            text: [
              '霧に 隠された {map:mitsuke}の 人々は「見つけないで」と 言う。けれど 霧が 濃くなりすぎて 子どもが 家への 道を 忘れはじめて いた。時の 島々で 歌の 石を 集め、{map:kagami_isle}で {char:nijimi}を 退けた あと、{map:mitsuke_yoriai}で ミツケじまを 地図に どう 描くかを 選ぶ。',
            ],
            choices: ['「ぜんぶ かく」', '「てんせんで『ときどき みえる』と かく」', '「かかない（よはく）」'],
            chars: ['otogi', 'nijimi'],
            bgm: 'mh_fogsea',
          },
          {
            title: 'あまのふち「そらの はしり」（東・トウゲと カスレ）',
            where: 'itadaki',
            text: [
              '雲の 上の 高原で {char:kasure}が「きりぶえの やぐら」を 建て、風が 乱れて うきいわが 流される。{char:touge}の 教え子を 助け、やぐらを 止めて 頂上から 霧の 向こうの 天測の 塔の 影を 望む。',
            ],
            chars: ['touge', 'kasure'],
            bgm: 'mh_highland',
          },
          {
            title: '夜の のろし台：ツヅリの 寝返りと ケイ 4',
            where: 'noroshi_beacon_3f',
            text: [
              '証 7 個の 夜、{map:noroshi_beacon_3f}で {char:bokashi}と 勝負（{tr:mh_admin_bokashi_no}）。面を 外した 素顔は ケイの 姉 ツヅリ。彼女は {item:ura_nisshi}を 託し、100 年前に 空を 裂いたのは 旧測図隊だった こと、カスレが 霧の主を 従えようと している ことを 告げる。',
              '階段で 聞いてしまった {char:kei}は「あたまを ひやしたい。 しょうぶ しろ」と 勝負を 挑み（{tr:mh_kei4_a}）、院長を 問いただしに {map:motoi}へ 走る。',
            ],
            chars: ['bokashi', 'kei'],
            bgm: 'mh_sad',
          },
          {
            title: '封じ書庫の 開封と 霧の主の 暴走',
            where: 'motoi_archive',
            text: [
              '証 8 個で {map:motoi_archive}の 封を 院長 {char:kuga}みずから 開ける。2 代目院長の 封印記録と 本当の 報告を 前に、院長は 頭を 下げ、{char:nagame}は「きりは きずを ふさぐ ほうたい だったんだ」と 悟る。',
              'その とき {char:fusen}の 急報。カスレが きりぶえを 吹き、怒った 霧の主の 霧が {map:noroshi}を 飲みこみ、のろしの 火が 消えて 人々が 町の 名前を 忘れはじめる。',
            ],
            quote: { who: 'ナガメはかせ', text: '「きりは きずを ふさぐ ほうたい だったんだ」' },
            chars: ['kuga', 'nagame', 'kei', 'bokashi', 'fusen'],
            bgm: 'mh_mystery',
          },
          {
            title: 'きりの ね 決戦と 霧の主 ヒトヨジマ',
            where: 'kiri_no_ne',
            text: [
              '{map:kiri_no_ne}で {char:hakobe}と タッグを 組み、{char:kasure}・{char:nijimi}と 激突（{tr:mh_admin_kasure_nijimi_kn}）。苦しむ 霧の主を 見た ニジミが 手を 引き、ツヅリが きりぶえを 破壊。',
              '正気を 失った 霧の主 {sp:hitoyojima}を 勝負で しずめると、ヒトヨジマは 10 年間 包んでいた {map:toomi}の 霧を みずから ほどく。',
            ],
            chars: ['hakobe', 'bokashi', 'kasure', 'nijimi'],
            bgm: 'mh_legend_battle',
          },
        ],
        legends: ['hitoyojima'],
      },
      {
        id: 'final',
        title: 'しゅうしょう「てんそくの とう」と エンディング',
        badges: 'あかし 8',
        summary: '10 年ぶりに 現れた トオミじまで 団長ウスズミと 向き合い、天測の 塔の 最終試験、そして 刻みの主 イシブミとの 決戦へ。',
        events: [
          {
            title: 'トオミじま・団長 ウスズミとの 対話',
            where: 'toomi_base_3f',
            text: [
              '{map:toomi}の ヨハク団本拠で 追いつめられた {char:kasure}と 最後の 勝負（{tr:mh_admin_kasure_to}）。最上階で 待つ 団長 {char:usuzumi}との 激闘（{tr:mh_boss_usuzumi}）。',
              'ウスズミは {char:ito}の 親友であり {item:harikobako}を 贈った 本人だと 明かす。主人公の そくずちょうに 記された 生き物の 印や 点線の 島を 見て 杖を 置き、天測儀の 下の 刻みの主の 目覚めを 告げる。',
            ],
            quote: { who: 'ウスズミ', text: '「ちずに のれば ひとが くる。 ひとが くれば うばう。 わたし は それしか みて こなかった」' },
            chars: ['usuzumi', 'kasure', 'ito'],
            bgm: 'mh_usuzumi_battle',
          },
          {
            title: '10 年ぶりの 最終試験（ケイ 5・四方守・院長クガ）',
            where: 'tensoku_1f',
            text: [
              '塔の 入口で 立ち直った {char:kei}と 勝負（{tr:mh_kei5_a}）。10 年間 塔を 守りつづけた 四方守 {char:kochi}・{char:hizakari}・{char:irihi}・{char:hokushin}、そして 院長 {char:kuga}（{tr:mh_kuga_final}）を 越え、主人公は 正式な「そくずし」に なる。',
            ],
            quote: { who: 'スミナワ ケイ', text: '「ぼくは うそ の ない ちず を かく。 スミナワ の なまえ で」' },
            chars: ['kei', 'kochi', 'hizakari', 'irihi', 'hokushin', 'kuga'],
            bgm: 'mh_kuga_battle',
          },
          {
            title: '刻みの主 イシブミと「よはくの しるべ」',
            where: 'tensoku_top',
            text: [
              '{map:tensoku_top}で 天測儀が 鳴り、100 年前に 縛られた 怒りを 抱えた 刻みの主 {sp:ishibumi}が 目覚める。勝負で しずめた あと、主人公は 空の 継ぎ目に 最後の しるべいし――動く ものを 動くまま 印す「よはくの しるべ」を 置く。',
              '霧と 刻みが つりあい、空に 淡い 雲の 道 {map:kumo_kayoiji}が 浮かぶ。',
            ],
            chars: ['michi'],
            bgm: 'mh_legend_battle',
          },
          {
            title: 'エンディング（スタッフロール）',
            where: 'motoi_dorm',
            text: [
              'ニイハリの 干潟に 50 年ぶりに 並ぶ イトと ウスズミ。封じ書庫を 開き 教えを 改める 測図院と、「霧守」として 迎えられた ヨハク団。スミナワ ちずてんで 地図を 描き直す ケイと ツヅリ。院に 貼られる ハコベの「いきもの ちず」。そして 机の 上の、余白の ある 地図。',
            ],
            chars: ['ito', 'usuzumi', 'kuga', 'kei', 'bokashi', 'hakobe'],
            bgm: 'mh_ending',
          },
        ],
        legends: ['ishibumi'],
      },
      {
        id: 'postgame',
        title: 'クリアの あと「ふたつの そら」',
        badges: '殿堂入り後',
        summary: '雲の 通い路を 渡って 数年後の ソラツギ地方へ。空路の 門番、ツクモ博士、そらの おうじゃ、そして うつろいの いせきと ホシヨミ。',
        events: [
          {
            title: '雲の 通い路と 空路の 門番 アマノセキ',
            where: 'kumo_kayoiji',
            text: [
              '院長から {item:kuuro_pass}を 受け取り、{map:tensoku_top}から {map:kumo_kayoiji}へ。道の 先の 門で 空路の 門番 {sp:amanoseki}の 試しを 乗りこえる。',
            ],
            bgm: 'mh_kayoiji',
          },
          {
            title: '数年後の ソラツギ地方（そらの みなと）',
            where: 'sg_amatsushima',
            text: [
              '雲の 通い路が 降りた {map:sg_amatsushima}で、ナガメ博士の 文通仲間 {char:tsukumo}の 共同研究所（{map:sg_amatsushima_lab}）、大遺跡の 修復を 担う {char:yunagi}（{map:sg_ruins_3f}）、しれんの ぬしに なった {char:kai}（{map:sg_trial_hall}）、そして {map:sg_sky_tower_top}の「そらの おうじゃ」（{char:sora}）と 出会う。',
            ],
            chars: ['tsukumo', 'yunagi', 'kai', 'sora', 'mikaze'],
            bgm: 'sky',
          },
          {
            title: 'うつろいの いせき・ホシヨミ・本気の 再戦',
            where: 'utsuroi_isle',
            text: [
              '{map:utsuroi_isle}の ローグライク遺跡、晴れた 夜に 各地を 巡る {sp:hoshiyomi}、しるべ守 8 人・四方守・院長・ケイとの 週替わり本気再戦、霧守ウスズミの 依頼や ニジミの なぞなぞが 旅を さらに 広げる。',
            ],
            chars: ['usuzumi', 'nijimi', 'kei'],
            bgm: 'mh_mystery',
          },
        ],
        legends: ['amanoseki', 'hoshiyomi'],
      },
    ],
    legends: [
      {
        sp: 'hitoyojima', epithet: 'きりの ぬし（一夜島）', where: 'kiri_no_ne', spoiler: true,
        summary: '動く 島々を 霧で 包んで 守る 古い 主。100 年前、裂けた 空を 霧で ふさいだ。',
        detail: [
          'わらべうたの「きりが かくし」を 司る 存在。旧測図隊に 追われた あとも、空が 裂けた 際に 戻って 霧で 傷口を ふさいだ（ナガメの 言う「包帯」）。',
          '第 3 幕で カスレの きりぶえに 苦しみ 暴走するが、主人公たちに しずめられると トオミじまの 霧を みずから ほどく。',
        ],
      },
      {
        sp: 'ishibumi', epithet: 'きざみの ぬし（石碑）', where: 'tensoku_top', spoiler: true,
        summary: '大地を 刻み とどめる 古い 主。100 年前、旧測図隊の「刻み杭」に 縛られ 塔の 下で 眠っていた。',
        detail: [
          'わらべうたの「きざみが とめる」を 司る 存在。旧測図隊に 力を 利用されて 空を 裂いた 怒りから、目覚めた ときに 空を 閉じようと する。',
          '主人公の「よはくの しるべ」によって 霧の主と つりあいを取り戻す。',
        ],
      },
      {
        sp: 'amanoseki', epithet: 'くうろの もんばん（天の関）', where: 'kumo_kayoiji', spoiler: true,
        summary: 'ミハテと ソラツギを つなぐ 雲の 通い路の 関所を 守る 伝説。',
        detail: [
          'クリア後の {map:kumo_kayoiji}で 行く手を 試し、力を 認めさせた あとに 仲間として 迎えられる。',
        ],
      },
      {
        sp: 'hoshiyomi', epithet: 'よぞらを うろつく でんせつ', where: 'niihari', spoiler: true,
        summary: 'クリア後の 晴れた 夜、ミハテ各地の 空の 下を めぐる 幻の 存在。',
        detail: [
          '街の 掲示板の「よぞらの うわさ」で その日の 出現場所が わかる。出会うと 最初の ターンに 逃げるため、ねむり・こおり などで 足止めする 工夫が 鍵。',
        ],
      },
    ],
    artifacts: [
      {
        name: 'おばあちゃんの はりばこ', item: 'harikobako',
        summary: 'まよい霧の 中で 正しい 道を 指す 方位磁針。祖母イトから 託される。',
        detail: 'じつは 50 年前に ウスズミが イトへ 贈った もので、針先に 霧の主の うろこが 仕込まれて いる。そのため 霧の中でも 迷わず、ときに トオミじまの 方角を 指す。',
        spoiler: true,
      },
      {
        name: 'げんてんせき（原点石）',
        summary: '{map:motoi}の 広場に 立つ 石碑。「すべての ちずは ここから はじまる ― スミナワ ハジメ」。',
        detail: '英雄として 語り継がれてきた ハジメが 歴史を 書きかえた あとに 据えた 石。測図院の 誇りであると 同時に、隠された 過去への 入口でもある。',
        spoiler: true,
      },
      {
        name: 'きざみぐい（刻み杭）＆ きりぶえ（霧笛）', item: 'kiribue_kakera',
        summary: '旧測図隊が 刻みの主を 縛った 杭と、カスレが 霧の主を 呼ぶために 作った 笛。',
        detail: 'イサゴの うもれた 観測所で ニジミが 刻み杭を 掘り出し、ネユキと あまのふちで カスレが きりぶえを 試した ことで 物語の 危機が 現実のものとなる。',
        spoiler: true,
      },
      {
        name: 'うらにっしの うつし ＆ 封じ書庫の 記録', item: 'ura_nisshi',
        summary: 'スミナワ ハジメが 残した 本当の 記録と、2 代目院長が 地下に 封じた 文書。',
        detail: '「わたしは そらが ほしかった」「ゆるされなくて いい」と 記された 裏日誌が、100 年前の「空が 裂けた 日」の 真実を 暴く。',
        spoiler: true,
      },
    ],
    branches: [
      {
        title: 'ミツケじまの 描きかた 3 択（第 3 幕）',
        spoiler: true,
        text: [
          '{map:mitsuke_yoriai}で、ミツケじまを 地図に「ぜんぶ かく」「てんせんで『ときどき みえる』と かく」「かかない（よはく）」の 3 つから 選べます。',
          '本筋の 結末は 変わりませんが、村人の セリフや クリア後の 反応、地図上の 表現に それぞれの 余韻が 残ります。',
        ],
      },
      {
        title: 'ケイとの 勝負の 勝ち数による セリフ変化',
        text: [
          '{char:kei}との 勝負は 負けても 物語が 進みます。勝った 回数は 記録されており、のちの 場面で ケイの 言葉が すこし 変化します。',
        ],
      },
      {
        title: 'ソラツギ（体験版）セーブデータ連動',
        spoiler: true,
        text: [
          'クリア後の {map:sg_amatsushima}では、体験版の セーブデータが あると {map:sg_sky_tower_top}の「そらの おうじゃ」が 体験版の 主人公の 名前＆クリア時の 手持ちで 現れ、{map:sg_trial_hall}の ぬしも 体験版の おさななじみの 名前で 登場します。',
        ],
      },
    ],
    loreGroups: [
      {
        title: '1. わらべうたと「ふたつの 空」の 原初',
        nums: [1, 5, 8, 12, 16, 18, 20, 23, 30, 31],
        note: 'ミハテじゅうの 石碑や 壁画に 刻まれた 古代の 教え。霧と 刻みの つりあい、余白の 意味を 語る。',
      },
      {
        title: '2. 旧測図隊と「空が 裂けた 日」',
        nums: [2, 3, 4, 6, 7, 9, 10, 11, 13, 14, 15, 19, 21, 24, 25],
        note: '隊員の 日誌・古い 地図 ①〜⑥・落書き・帳面から、100 年前に 何が 起きたかが 少しずつ 浮かび上がる。',
        spoiler: true,
      },
      {
        title: '3. 霧の 村・裏日誌・封印の 真実',
        nums: [17, 22, 26, 27, 28, 29],
        note: '「きりは きずを ふさぐ ほうたい」「みつけないで」、そして ウスズミの メモ・ハジメの 裏日誌・2 代目院長の 封印記録。',
        spoiler: true,
      },
    ],
  },

  // ================================================================ ソラツギ（体験版）
  trial: {
    lead: [
      'ソラツギ地方（体験版）の 物語の 流れ、勢力、伝説の モンスター、そして ミハテ編との つながりを まとめた アーカイブです。',
    ],
    themes: [
      {
        title: '里山から 空の 島 アマツシマへ',
        text: '南西の {map:satoyama}から 街・森・鉱山・海・島々・古都を めぐり、空に 浮かぶ {map:amatsushima}と {map:sky_tower}の 頂を 目指す 王道の 冒険。',
      },
      {
        title: '天の橋と ルーンの 遺跡',
        text: 'かつて 空へ 渡る ために 築かれた「天の橋」と ルーンのかけら。その 力を 狙う ヨイヤミ団との 対立を 通して、人と 伝説の 関わりが 描かれる。',
      },
    ],
    timeline: [
      { when: '遠い むかし', title: '天の橋と 3 体の 伝説', text: '空を 駆ける {sp:amakakeru}、大地を 支える {sp:tsuchinomiya}、橋を 結ぶ {sp:kakehashi}の 伝承が 遺跡に 刻まれる。', spoiler: true },
      { when: '現在（体験版）', title: 'さとやまからの 旅立ち', text: '{char:tsukumo}から 最初の 1 匹を もらった 主人公と {char:kai}が、8 つの 試練と ヨイヤミ団の 陰謀に 挑む。' },
      { when: '数年後（ミハテ編 クリア後）', title: 'そらの みなと 開港', text: 'ミハテから 雲の 通い路が 開き、アマツシマに「そらの みなと」と 共同研究所が 誕生。主人公は そらの おうじゃ、カイは しれんの ぬし、ユウナギは 遺跡修復の 案内人になっている。', spoiler: true },
    ],
    factions: [
      {
        name: 'ツクモ研究所 ＆ 試練の ぬし・四天',
        summary: 'ソラツギの 遺跡を 調べる {char:tsukumo}と、旅人の 力を 試す 8 人の 試練の ぬし・四天・空の王者。',
        details: [
          '試練の ぬしは 風・虫・岩・電気・水・炎・ゴースト・ドラゴンの 8 人。それぞれ 天気や フィールドなど 明確な 戦術テーマを 持つ。',
        ],
        members: ['tsukumo', 'hayate', 'hotaru', 'tetsuji', 'raika', 'nagisa', 'kagari', 'miko', 'ryuzen', 'hyoka', 'gouki', 'yami', 'hime', 'sorane'],
      },
      {
        name: 'ヨイヤミだん',
        summary: 'ルーンのかけらを 集めて 天の橋を 起動し、伝説 {sp:amakakeru}の 力を 狙う 組織。',
        details: [
          '首領 {char:yunagi}のもと、冷静な {char:shigure}と 強気な {char:tsumuji}の 2 幹部が 各地の 遺跡や 倉庫・火山基地で 暗躍する。',
        ],
        members: ['yunagi', 'shigure', 'tsumuji'],
      },
    ],
    acts: [
      {
        id: 't_ch0', title: '序章「さとやまの たびだち」', badges: 'あかし 0',
        summary: 'さとやまの 村の ツクモ研究所で 最初の 1 匹を もらい、幼なじみ カイと 旅立つ。',
        events: [
          {
            title: '最初の 1 匹と 1ばんどうろの 初勝負',
            where: 'lab_in',
            text: [
              '{map:lab_in}で {char:tsukumo}から {sp:ponha}・{sp:hokuchi}・{sp:pachahashi} の どれか 1 匹と ずかんを 受け取る。{map:route1}の 北で おさななじみ {char:kai}と 最初の 勝負（{tr:rival1_a}）。',
            ],
            chars: ['sora', 'tsukumo', 'kai'],
            bgm: 'lab',
          },
        ],
      },
      {
        id: 't_ch1', title: '第 1 章「かぜと もり と こうざん」', badges: 'あかし 1 → 3',
        summary: 'カザミ・コモレビ・カネヤマの 3 試練。ささやきの 森と 坑道で ヨイヤミ団と 初接触。',
        events: [
          {
            title: 'ヨイヤミ団 初登場と ルーンのかけら',
            where: 'sasayaki_forest',
            text: [
              '{map:kazami}で {char:hayate}に 勝利した あと、{map:sasayaki_forest}で「ルーンのかけら」を 狙う ヨイヤミ団を 追い払う。{map:komorebi}の {char:hotaru}を 越え、{map:kaneyama_mine}で 幹部 {char:shigure}と 対面し {item:rune_shard}を 入手。{map:kaneyama}で {char:tetsuji}から 3 つ目の 証。',
            ],
            chars: ['hayate', 'hotaru', 'shigure', 'tetsuji'],
            bgm: 'forest',
          },
        ],
      },
      {
        id: 't_ch2', title: '第 2 章「うみと しまじまと かざんきち」', badges: 'あかし 4 → 6',
        summary: 'ミナト市から 海へ。うしおボードと かぜのはねを 手にし、ヨイヤミ団の 倉庫と 火山基地を 打ち破る。',
        events: [
          {
            title: 'ミナト倉庫の ツムジ ＆ ホムラ火山基地の シグレ',
            where: 'volcano_base_2f',
            text: [
              '{map:minato_warehouse}で 幹部 {char:tsumuji}（{tr:tsumuji1}）を 退け、{char:raika}から 証と {item:tide_board}への 道。{map:shiosai}の {char:nagisa}から {item:wind_feather}。',
              '{map:homura}では {map:volcano_base_2f}で 幹部 {char:shigure}（{tr:shigure1}）を 破り、閉ざされていた {map:trial6}で {char:kagari}に 挑む。北の {map:yukimi}では 氷の 強敵たちが 待つ。',
            ],
            chars: ['tsumuji', 'raika', 'nagisa', 'shigure', 'kagari'],
            bgm: 'volcano',
          },
        ],
      },
      {
        id: 't_ch3', title: '第 3 章「だいいせき と てんくうの とう」', badges: 'あかし 7 → 8 → 王者',
        summary: '古都ツキミヤから 大遺跡、天の橋、そして 浮かぶ 島 アマツシマへ。首領ユウナギと 伝説アマカケル、天空の 塔の 頂上決戦。',
        events: [
          {
            title: '古都ツキミヤと 大遺跡の アジト',
            where: 'ruins_3f',
            text: [
              '{map:tsukimiya}で 首領 {char:yunagi}が 天の橋の 伝説を 語る。{char:miko}から 7 つ目の 証を 得て {map:ruins_3f}の アジトへ 突入。{char:shigure}・{char:tsumuji}・{char:yunagi}（{tr:ruins_yunagi}）を 連破するも、ユウナギは 天の橋を 起動して 空へ 上がる。',
            ],
            chars: ['miko', 'shigure', 'tsumuji', 'yunagi'],
            bgm: 'ruins',
          },
          {
            title: 'アマツシマ・空の 祭壇と アマカケル',
            where: 'sky_altar',
            text: [
              '{map:sky_bridge}を 渡って {map:amatsushima}へ。{char:ryuzen}から 8 つ目の 証を 得、{map:sky_altar}で 首領 {char:yunagi}との 最終決戦（{tr:altar_yunagi}）。目覚めた 伝説 {sp:amakakeru}と 対峙する。',
            ],
            chars: ['ryuzen', 'yunagi'],
            bgm: 'legend_battle',
          },
          {
            title: '天空の 塔：四天と 空の 王者 ソラネ',
            where: 'sky_tower_top',
            text: [
              '{map:sky_tower}の 入口で {char:kai}との 決着（{tr:rival4_a}）。四天 {char:hyoka}・{char:gouki}・{char:yami}・{char:hime}を 破り、頂上で 空の 王者 {char:sorane}（{tr:champion_sorane}）を 下して 殿堂入りへ。',
            ],
            chars: ['kai', 'hyoka', 'gouki', 'yami', 'hime', 'sorane'],
            bgm: 'champion_battle',
          },
        ],
        legends: ['amakakeru'],
      },
      {
        id: 't_pg', title: 'クリア後「のこされた でんせつと やかた」', badges: '殿堂入り後',
        summary: 'カネヤマ坑道奥の ツチノミヤ、天の橋の カケハシ、そして かざしるべの やかたの あるじ ミカゼ。',
        events: [
          {
            title: 'ツチノミヤ・カケハシ・かざしるべの やかた',
            where: 'kazashirube_lobby',
            text: [
              '殿堂入り後、{map:kaneyama_mine_b2}の 奥に {sp:tsuchinomiya}、{map:sky_bridge}に {sp:kakehashi}が 現れる。アマツシマ西の 小島 {map:kazashirube}では あるじ {char:mikaze}や ランクバトルが 待っている。',
            ],
            chars: ['mikaze'],
            bgm: 'facility',
          },
        ],
        legends: ['tsuchinomiya', 'kakehashi'],
      },
    ],
    legends: [
      {
        sp: 'amakakeru', epithet: 'そらを かける でんせつ', where: 'sky_altar', spoiler: true,
        summary: 'アマツシマの 空の 祭壇で 眠る 空の 伝説。ヨイヤミ団が 目覚めさせようと した。',
        detail: ['{map:sky_altar}で 首領 ユウナギを 破った あと、シンボルとして 戦って つかまえられる。'],
      },
      {
        sp: 'tsuchinomiya', epithet: 'だいちの でんせつ', where: 'kaneyama_mine_b2', spoiler: true,
        summary: 'クリア後に カネヤマ坑道の 最奥で 現れる 大地の 伝説。',
        detail: ['殿堂入り後に 開く {map:kaneyama_mine_b2}の 奥で 待ち受ける Lv 85 の 強敵。'],
      },
      {
        sp: 'kakehashi', epithet: 'はしを むすぶ まぼろし', where: 'sky_bridge', spoiler: true,
        summary: 'クリア後に 天の橋へ 姿を見せる 幻の モンスター。',
        detail: ['空と 地を 結ぶ {map:sky_bridge}に 現れる Lv 85 の 幻。'],
      },
    ],
    artifacts: [
      {
        name: 'ルーンのかけら ＆ てんのかぎ', item: 'rune_shard',
        summary: '大遺跡の 天の橋を 動かす 古代の 鍵。',
        detail: 'ささやきの 森や カネヤマ坑道から 始まる ヨイヤミ団の 計画の 中心に ある 古代遺物。',
      },
      {
        name: 'うしおボード ＆ かぜのはね', item: 'tide_board',
        summary: '海を 渡り、行った 町へ 空を 飛ぶ 旅の 道具。',
        detail: 'ミナト市と シオサイ島の 試練を 越える ことで 冒険の 舞台が 大海原と 空へ 広がる。',
      },
    ],
    branches: [
      {
        title: 'ミハテ編（本編）への 引き継ぎ',
        spoiler: true,
        text: [
          'ソラツギ編を クリアした セーブデータが 同じ ブラウザに あると、ミハテ編の クリア後に 訪れる 数年後の {map:sg_amatsushima}で、体験版の 主人公（名前＆手持ち）と おさななじみの 名前が そのまま 登場します。',
        ],
      },
    ],
  },
};
