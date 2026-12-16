/**
 * キャラクターいちらん（ミハテ本編・ソラツギ体験版・バトルしせつ）。
 * 顔絵・表情・戦闘の絵・歩く絵は castId から src/world/mihate/cast.ts を自動で参照（体験版は sprite id を指定）。
 * {map:}{tr:}{sp:}{item:}{badge:}{tp:} は collect.ts の tokenLabels で すべて存在チェックされる。
 */
import type { CastId } from '../../../src/world/mihate/cast';
import type { TypeId } from '../../../src/data/types';

export interface CharacterRelation {
  /** つながる 相手の キャラクター id */
  to: string;
  label: string;
  spoiler?: boolean;
}

export interface CharacterDef {
  id: string;
  c: 'mihate' | 'trial';
  group: string;
  name: string;
  role: string;
  age?: string;
  type?: TypeId;
  badge?: string;
  /** src/world/mihate/cast.ts の キー（顔絵・全表情・歩く絵・戦闘絵を 自動で ひく） */
  castId?: CastId;
  /** 素顔など ネタバレ枠に 分ける 別 castId（ボカシ → ツヅリ） */
  spoilerCastId?: CastId;
  /** castId が ない キャラの 戦闘の絵（public/sprites/trainers/<id>.png） */
  trainerSprite?: string;
  /** castId が ない キャラの 歩く絵（public/sprites/field/chars/<id>.png） */
  charSprite?: string;
  quote?: string;
  summary: string;
  bio: string[];
  /** ものがたりの 軌跡・ひみつ・結末（ネタバレ折りたたみ） */
  spoiler?: { title: string; text: string[] };
  /** 後半登場キャラに 小さな 印を つける */
  late?: boolean;
  maps?: string[];
  trainers?: string[];
  partners?: string[];
  signature?: string[];
  bgm?: string[];
  relations?: CharacterRelation[];
}

export const CHARACTERS: CharacterDef[] = [
  // ================================================================ ミハテ：たびの なかま・そくずいん
  {
    id: 'michi', c: 'mihate', group: 'たびの なかま・そくずいん',
    name: 'しゅじんこう（初期名：ミチ）', role: '測図院 みならい → そくずし', age: '12さい',
    castId: 'player',
    summary: 'ニイハリで そだった、ちずを かくのが すきな こ。しろい ちずを あるいて うめていく。',
    bio: [
      '{map:niihari}で 祖母 {char:ito}と くらす 12 歳。村じゅうの しおだまりに 名前を つけた 地図を 描いて いた。測図院の 見習いに 合格し、{sp:mebaku}・{sp:hikoro}・{sp:hariko} の どれか 1 匹を パートナーに 旅立つ。',
      '言葉は 発さず、うなずきや 選択肢で 応える。各地の しるべいしを めぐり、8 人の しるべ守に 地図を 認めて もらう 旅の なかで、地図と 霧の ほんとうの 意味を 見つけて いく。',
    ],
    spoiler: {
      title: 'たびの さいごと「よはくの ある ちず」',
      text: [
        '{map:tensoku_top}で 院長 {char:kuga}の 最終試験を こえて 正式な そくずしに なり、目覚めた 刻みの主 {sp:ishibumi}を しずめた あと、空の 継ぎ目に「よはくの しるべ」を 置く。',
        '霧と 刻みが つりあい、{map:kumo_kayoiji}が ひらいて 数年後の ソラツギ地方へ 渡る ことに なる。',
      ],
    },
    maps: ['niihari', 'motoi_dorm', 'tensoku_top'],
    signature: ['mebaku', 'hikoro', 'hariko'],
    bgm: ['mh_title', 'mh_home', 'mh_ending'],
    relations: [
      { to: 'ito', label: 'おばあちゃん（育ての親）' },
      { to: 'hakobe', label: 'となりの 家の 親友・タッグの 相棒' },
      { to: 'kei', label: '同期の 見習い・競い合う ライバル' },
      { to: 'nagame', label: '最初の 1 匹を くれた 博士' },
      { to: 'kuga', label: '測図院の 院長' },
    ],
  },
  {
    id: 'nagame', c: 'mihate', group: 'たびの なかま・そくずいん',
    name: 'ナガメはかせ', role: '測図院 いきもの班 班長', age: '40さい',
    castId: 'nagame',
    quote: '「きりは きずを ふさぐ ほうたい だったんだ！」',
    summary: '鉛筆を 髪に さした フィールド生物学者。最初の 1 匹と ずかん・そくずちょうを くれる。',
    bio: [
      '{map:motoi_institute_1f}の「いきもの班」を 率いる 博士。地図に 生き物の すみかを 描きこむ 研究を しており、調査に 出ると 何日も 帰らない ことも。明るく そそっかしいが、観察眼は 鋭い。',
      '{map:niihari_hall}で 主人公に 最初の 1 匹・モンスターずかん・{item:sokuzucho}を 託す。隣の家の {char:hakobe}の 才能を 見抜いて 助手に 迎えた。',
    ],
    spoiler: {
      title: '霧の 真実と ツクモ博士との 文通',
      text: [
        '第 3 幕の {map:motoi_archive}で 封印記録を 読み、「霧は 裂けた 空の 傷を ふさぐ 包帯だった」と いちはやく 気づく。',
        '実は ソラツギ地方の {char:tsukumo}と 長年 手紙を やりとりしていた「空の 生き物」仲間。クリア後は {map:sg_amatsushima_lab}で 共同研究が 始まる。',
      ],
    },
    maps: ['niihari_hall', 'motoi_institute_1f', 'noroshi_outpost'],
    bgm: ['mh_institute'],
    relations: [
      { to: 'hakobe', label: '見込んだ 助手' },
      { to: 'kuga', label: '測図院の 上司' },
      { to: 'tsukumo', label: '長年 文通していた 研究仲間', spoiler: true },
    ],
  },
  {
    id: 'hakobe', c: 'mihate', group: 'たびの なかま・そくずいん',
    name: 'ハコベ', role: 'ナガメの 助手・支える ライバル', age: '12さい',
    castId: 'hakobe',
    quote: '「きりの なかにしか いない こ が いたんだ！」',
    summary: 'ニイハリの となりの 家の 生き物好き。道具を 届け、タッグ戦で 背中を 預け合う 相棒。',
    bio: [
      '{map:niihari}で 主人公の 隣に 住む 12 歳。虫めがねを 首に かけ、いつも ひざが 泥だらけ。しおだまりで 拾った {sp:yadomochi}が 相棒。',
      'ナガメ博士の 助手として 各地の 生き物を 調べながら、証が 増えるたびに 主人公のもとへ 調査道具を 届けてくれる（名前のとおり「はこべ」）。ヨハク団との 騒動では タッグパートナーとして 並んで 戦う。',
    ],
    spoiler: {
      title: '霧の 生き物への 気づきと いきものちず',
      text: [
        '第 1 幕で「霧の 中にしか いない 生き物」に 気づき、第 2 幕では 消された 場所で 生き物が 増えている ことを 記録。第 3 幕では 暴走した 霧の主 {sp:hitoyojima}を「こわい もの」ではなく「まもる もの」と 言い切る。',
        '{map:kiri_no_ne}の 決戦では 霧の中で 見つけた {sp:minawa}も 連れて タッグ参戦。エンディングでは ハコベの「いきもの ちず」が 測図院に 貼られる。',
      ],
    },
    maps: ['niihari', 'niihari_hakobe', 'motoi_institute_1f', 'yotsutsuji', 'noroshi_outpost', 'kiri_no_ne'],
    partners: ['hakobe_tag1', 'hakobe_tag2', 'hakobe_tag3', 'hakobe_tag3_am', 'hakobe_tag4'],
    signature: ['yadomochi', 'kazamidori', 'minawa'],
    bgm: ['mh_tag_battle'],
    relations: [
      { to: 'michi', label: '幼なじみ・タッグの 相棒' },
      { to: 'nagame', label: '師匠（助手として 支える）' },
      { to: 'kei', label: '同じ年に 旅立った 仲間' },
    ],
  },
  {
    id: 'kei', c: 'mihate', group: 'たびの なかま・そくずいん',
    name: 'スミナワ ケイ', role: '測図院 みならい → そくずし（ライバル）', age: '13さい',
    castId: 'kei',
    quote: '「ぼくは うそ の ない ちず を かく。 スミナワ の なまえ で」',
    summary: '名門地図屋「スミナワ ちずてん」の 跡取り。正確さに 誇りを 持つ 負けずぎらいな ライバル。',
    bio: [
      'ミハテ最初の 地図を 描いた（とされる）名門 スミナワ家の 跡取り。{map:motoi_suminawa}の 出身。早口で 理屈っぽく、正確さを 何より 重んじる。',
      '主人公が 選んだ 1 匹に 対して 苦手な タイプを 選び、序章から 終章まで 5 回（＋中盤の タッグ戦）に わたって 競い合う。',
    ],
    spoiler: {
      title: '姉ツヅリとの 再会と スミナワ家の 真実',
      text: [
        '3 年前に 姉 {char:bokashi}（ツヅリ）が 家を 出てから、「家の 名を 守るのは ぼくだけ」と 思いつめて いた。中盤 {map:watashi}の ダブル戦で ボカシの 声に 揺れ、証 5 個の {map:yotsutsuji}で 姉の ことを 打ち明ける。',
        '証 7 個の {map:noroshi_beacon_3f}で ボカシの 正体と 祖先 スミナワ ハジメの「裏日誌」を 知り、一度は 崩れるが、{map:tensoku_1f}で「うその ない 地図を スミナワの 名で 描く」と 立ち直る。クリア後は 毎週 {map:motoi_suminawa}で 3 通りの 手持ちで 再戦できる。',
      ],
    },
    maps: ['niihari_hall', 'motoi', 'motoi_suminawa', 'watashi', 'yotsutsuji', 'noroshi', 'tensoku_1f'],
    trainers: ['mh_kei1_a', 'mh_kei2_a', 'mh_kei3_a', 'mh_kei4_a', 'mh_kei5_a', 'mh_pg2_kei_0_a', 'mh_pg2_kei_1_a', 'mh_pg2_kei_2_a'],
    partners: ['kei_tag_mid_a'],
    signature: ['noroshigami', 'kitaboshi', 'kokeyama', 'sorautai', 'kagehakari'],
    bgm: ['mh_rival_battle'],
    relations: [
      { to: 'michi', label: '競い合う 同期の ライバル' },
      { to: 'bokashi', label: '3 年前に いなくなった 姉（ツヅリ）', spoiler: true },
      { to: 'kuga', label: '憧れ、そして 問いただす 院長', spoiler: true },
    ],
  },
  {
    id: 'ito', c: 'mihate', group: 'たびの なかま・そくずいん',
    name: 'おばあちゃん イト', role: '主人公の 祖母・もと 測図院 みならい', age: '70さい',
    castId: 'ito',
    quote: '「きりの なかで まよったら、 その はりを みなさい」',
    summary: 'ニイハリの 最初の 地図を 描いた やさしく 鋭い おばあちゃん。不思議な はりばこを 託す。',
    bio: [
      '{map:niihari_home_1f}で 主人公と 暮らす 祖母。ニイハリ開拓の 初期メンバーで、村の 最初の 地図を 描いた。若いころは 測図院の 見習いだった。',
      '旅立ちの 前に、まよい霧の 中でも 正しい 道を 指す {item:harikobako}を 主人公に 託す。家へ 帰れば いつでも 休ませて 回復して くれる。',
    ],
    spoiler: {
      title: 'ウスズミとの 50 年の 友情と はりばこの 秘密',
      text: [
        '実は {char:usuzumi}と 50 年前の 測図院 見習いどうしの 親友。{item:harikobako}は 若いころ ウスズミから 贈られた もので、針先に 霧の主の うろこが 仕込まれて いる。',
        'ウスズミが ヨハク団を つくった ことも うすうす 気づいており、エンディングでは ニイハリの 干潟で 50 年ぶりに 2 人 並んで 立つ。',
      ],
    },
    maps: ['niihari_home_1f', 'niihari'],
    bgm: ['mh_home'],
    relations: [
      { to: 'michi', label: '孫' },
      { to: 'usuzumi', label: '50 年前の 見習い仲間・親友', spoiler: true },
    ],
  },
  {
    id: 'kuga', c: 'mihate', group: 'たびの なかま・そくずいん',
    name: 'いんちょう クガ', role: '測図院 院長・最終試験官', age: '66さい',
    castId: 'kuga',
    quote: '「ちずは あるいた ものに こたえる」',
    summary: '測図院を 率いる 厳格で 静かな 院長。若いころ 大地を 歩きつくした 名測図師。',
    bio: [
      '{map:motoi_institute_2f}で 見習いたちを 迎える 測図院の 長。入院式で 主人公に {item:wansho}と {item:yabukiri}を 授け、8 つの 区域の 測量を 命じる。',
      '「霧は 地図の 敵」という 院の 教えを 守ってきたが、物語が 進むにつれ その 胸の 内にある 迷いが 見えてくる。',
    ],
    spoiler: {
      title: '封じ書庫の 後悔と 最終試験',
      text: [
        '20 年前に 院長に なった際、「読めば 院が 崩れる」と 恐れて {map:motoi_archive}の 封を 一度も 開けずに いた。第 3 幕で その 弱さを 認め、主人公・ケイ・ツヅリの 前で 封を 開いて 頭を 下げる。',
        '{map:tensoku_5f}では 最終試験の 最後の 相手として 立ちはだかり（エース {sp:chisouryuu}）、クリア後は 院の 教えを「ちずは まよわない ための もの」へ 改め、{item:kuuro_pass}を 授ける。',
      ],
    },
    maps: ['motoi_institute_2f', 'yotsutsuji_branch', 'motoi_archive', 'tensoku_5f'],
    trainers: ['mh_kuga_final', 'mh_pg2_rematch_kuga'],
    signature: ['chisouryuu', 'kagiwake', 'kanatokage'],
    bgm: ['mh_institute', 'mh_kuga_battle'],
    relations: [
      { to: 'nagame', label: '測図院の 信頼する 博士' },
      { to: 'usuzumi', label: 'かつて 院を 去った 番人', spoiler: true },
      { to: 'hokushin', label: '10 年ぶりに 再会する 四方守', spoiler: true },
    ],
  },
  {
    id: 'fusen', c: 'mihate', group: 'たびの なかま・そくずいん',
    name: 'フセン', role: '測図院 受付・依頼板の 係', age: '24さい',
    castId: 'fusen',
    summary: 'いつも 付箋を たくさん 持っている ていねいな 受付。依頼板や 調査の 相談役。',
    bio: [
      '{map:motoi_institute_1f}の カウンターを 守る 受付担当。見習いになった 主人公に 依頼板の 使いかたや「つぎの もくてき」を ていねいに 教えて くれる。',
      '第 3 幕の 危機では {map:motoi_archive}へ カスレの きりぶえの 異変を 急報するなど、裏方として 院を 支え続ける。',
    ],
    maps: ['motoi_institute_1f'],
    bgm: ['mh_institute'],
    relations: [
      { to: 'kuga', label: '測図院の 院長' },
      { to: 'nagame', label: 'よく 書類を 追いかける 相手' },
    ],
  },

  // ================================================================ ミハテ：しるべもり 8にん
  {
    id: 'abumi', c: 'mihate', group: 'しるべもり 8にん',
    name: 'アブミ', role: 'ワダチむら しるべ守・隊商の 長', age: '42さい', type: 'normal', badge: 'mb_wadachi',
    castId: 'abumi',
    quote: '「まいにちの ちからが いちばん つよいんだよ！」',
    summary: '声が 大きく よく 笑う 肝っ玉かあさん。ハテナシの 隊商を 率いる ノーマルの しるべ守。',
    bio: [
      '{map:wadachi}の 隊商を 率いる 長で、{badge:mb_wadachi}を 守る {tp:normal}タイプの しるべ守。息子 {char:koma}の 母親。書類仕事は 苦手だが、子どもと 群れを 守るためなら 夜の 霧にも 飛びこむ。',
      'はぐれた 群れの 子 3 匹を 探して 霧へ 入ったまま 戻らず、主人公が ひとつ岩の ヨハク団を 追い払った ことで 帰還。屋外の「まきばの しれん」（{map:trial_wadachi}）を 開く。',
    ],
    maps: ['wadachi', 'wadachi_abumi', 'trial_wadachi'],
    trainers: ['mh_leader_abumi', 'mh_pg2_leader_abumi'],
    signature: ['ashinami', 'moushishi', 'hitsujigumo'],
    bgm: ['mh_wadachi', 'mh_leader_battle'],
    relations: [
      { to: 'koma', label: '息子（試練の 案内係）' },
      { to: 'tabi', label: '隊商の 若い 乗り手' },
    ],
  },
  {
    id: 'hishi', c: 'mihate', group: 'しるべもり 8にん',
    name: 'ヒシ', role: 'タカユカむら しるべ守・薬師', age: '31さい', type: 'poison', badge: 'mb_hishi',
    castId: 'hishi',
    quote: '「あら、 にがかった？ よく きく しょうこ よ」',
    summary: '「どくと くすりは つかいかた ひとつ」。眠そうな 目の 落ち着いた 薬師。どくの しるべ守。',
    bio: [
      '{map:takayuka}の 薬師で、{badge:mb_hishi}を 守る {tp:poison}タイプの しるべ守。乾いた 冗談を 言う 落ち着いた 人物。',
      'じつは もと 測図院の 見習いで、霧の中で 相棒を 見失った 事故の あと 院を 辞めた（相棒は 無事に 戻った）。だからこそ 霧の こわさを 誰より 知っている。',
    ],
    maps: ['takayuka', 'takayuka_kusuri', 'trial_takayuka'],
    trainers: ['mh_leader_hishi', 'mh_pg2_leader_hishi'],
    signature: ['hanzaki_mihate', 'bugakuhime', 'samidare'],
    bgm: ['mh_takayuka', 'mh_leader_battle'],
  },
  {
    id: 'hani', c: 'mihate', group: 'しるべもり 8にん',
    name: 'ハニ', role: 'ベニガラまち しるべ守', age: '16さい', type: 'ground', badge: 'mb_beni',
    castId: 'hani',
    quote: '「てっぺんまで のぼった もん が かち！」',
    summary: '赤い 顔料を ほおに つけて 崖を 素手で 登る 負けずぎらい。じめんの しるべ守。',
    bio: [
      '{map:benigara}の 若き {tp:ground}タイプ しるべ守（{badge:mb_beni}）。顔料親方の 祖父 べにじいと けんかばかり しているが、町の 人々を 思う 気持ちは まっすぐ。',
      'いつか 空から 谷を 見下ろすのが 夢。{map:benigara_mine_b1}の がけくずれでは 主人公と 力を 合わせて 鉱夫たちを 救い出す。',
    ],
    maps: ['benigara', 'benigara_dani', 'benigara_hani', 'trial_benigara'],
    trainers: ['mh_leader_hani', 'mh_pg2_leader_hani'],
    signature: ['sougan', 'uwabami', 'kazebukuro_mihate'],
    bgm: ['mh_benigara', 'mh_leader_battle'],
  },
  {
    id: 'yasuri', c: 'mihate', group: 'しるべもり 8にん',
    name: 'ヤスリ', role: 'フイゴ しるべ守・羅針鍛冶', age: '24さい', type: 'steel', badge: 'mb_hari',
    castId: 'yasuri',
    quote: '「……すこし、 ずれて います ね」',
    summary: 'コンパスづくりの 几帳面な 鍛冶。亡き 師匠の 教えを 守る はがねの しるべ守。',
    bio: [
      '砂漠の オアシス {map:fuigo}で 羅針（コンパス）を 鍛える 職人。{badge:mb_hari}を 守る {tp:steel}タイプの しるべ守。',
      '亡き 師匠の「はりは うそを つかない。 うそを つくのは よみかた だ」という 言葉を 胸に、狂ってしまった 広場の 大羅針を 主人公と 直す。',
    ],
    maps: ['fuigo', 'fuigo_kobo', 'trial_fuigo_2f'],
    trainers: ['mh_leader_yasuri', 'mh_pg2_leader_yasuri'],
    signature: ['kanatokage', 'kagehakari', 'fuusha'],
    bgm: ['mh_fuigo', 'mh_leader_battle'],
  },
  {
    id: 'zarame', c: 'mihate', group: 'しるべもり 8にん',
    name: 'ザラメ', role: 'シラカバむら しるべ守', age: '12さい', type: 'ice', badge: 'mb_kooriana',
    castId: 'zarame',
    quote: '「……さむいの、 へいき」',
    summary: '白い もこもこ帽子の 12 歳。病の 祖父から 急きょ 役を 継いだ こおりの しるべ守。',
    bio: [
      '{map:shirakaba}の 先代しるべ守（祖父）が 病で 倒れ、12 歳で {badge:mb_kooriana}を 継いだ {tp:ice}タイプの しるべ守。口数が 少なく 無表情だが、じつは 甘いものが 大好き。',
      '自信を 持てずに いたが、{map:neyuki_lake}での 異変を 主人公と 乗りこえ、「やって みる」と 自分の 試練を 開く。',
    ],
    maps: ['shirakaba', 'shirakaba_zarame', 'trial_shirakaba'],
    trainers: ['mh_leader_zarame', 'mh_pg2_leader_zarame'],
    signature: ['matsuryu_mihate', 'kyokkou', 'furappe'],
    bgm: ['mh_shirakaba', 'mh_leader_battle'],
  },
  {
    id: 'yumeji', c: 'mihate', group: 'しるべもり 8にん',
    name: 'ユメジ', role: 'ソコゾラ しるべ守・星読み', age: '35さい', type: 'psychic', badge: 'mb_hoshizoko',
    castId: 'yumeji',
    quote: '「ほしは した にも ある。 みあげ かた しだい さ」',
    summary: '地底の 結晶の 天井で 時間を 読む「星読み」。眠そうで 実際的な エスパーの しるべ守。',
    bio: [
      '地底の 町 {map:sokozora}で、天井の 結晶（「底の 空」）の 光から 町の 時間を 読む {tp:psychic}タイプの しるべ守（{badge:mb_hoshizoko}）。',
      'なぞなぞのような 話し方を するが、暗くなった 町で 眠れなくなった 人々の 夢を 気にかける 優しい 現実家。',
    ],
    maps: ['sokozora', 'sokozora_yumeji', 'trial_sokozora'],
    trainers: ['mh_leader_yumeji', 'mh_pg2_leader_yumeji'],
    signature: ['kiraboshi', 'chikaboshi', 'meiseki'],
    bgm: ['mh_sokozora', 'mh_leader_battle'],
  },
  {
    id: 'otogi', c: 'mihate', group: 'しるべもり 8にん',
    name: 'オトギ', role: 'ミツケじま しるべ守・島の 語り部', age: '76さい', type: 'fairy', badge: 'mb_otogi',
    castId: 'otogi',
    quote: '「むかし むかし…… と いっても、 きのうの はなし だけどね」',
    summary: 'ほら話の 多い いたずら好きな 語り部。霧の主の 歌を 守る フェアリーの しるべ守。',
    bio: [
      '霧の 海の 奥 {map:mitsuke}の 語り部。{badge:mb_otogi}を 守る {tp:fairy}タイプの しるべ守。ほら話ばかり だが、たいてい 本当の ことが 混ざっている。',
      '村の 寄り合い（{map:mitsuke_yoriai}）で、ミツケじまを 地図に どう 描くかの 大切な 選択を 主人公に 委ねる。',
    ],
    spoiler: {
      title: 'ウスズミとの 古い つながり',
      text: [
        '{char:usuzumi}の 古い 友人で、ヨハク団が ミツケじまを 霧で 守ってきた 経緯を 知っている。霧が 濃くなりすぎて 子どもが 家への 道を 忘れはじめた ことから、新しい 地図の ありかたを 模索して いた。',
      ],
    },
    maps: ['mitsuke', 'mitsuke_otogi', 'mitsuke_yoriai', 'trial_mitsuke'],
    trainers: ['mh_leader_otogi', 'mh_pg2_leader_otogi'],
    signature: ['ichimatsu', 'kiraboshi', 'minawa'],
    bgm: ['mh_fogsea_night', 'mh_leader_battle'],
    relations: [
      { to: 'usuzumi', label: '古い 友人', spoiler: true },
    ],
  },
  {
    id: 'touge', c: 'mihate', group: 'しるべもり 8にん',
    name: 'トウゲ', role: 'イタダキむら しるべ守・滑空の 乗り手', age: '33さい', type: 'fighting', badge: 'mb_itadaki',
    castId: 'touge',
    quote: '「はしって、 とんで、 なぐる！ それで ぜんぶ！」',
    summary: '山を 走り 風に 乗る 豪快な 滑空の 乗り手。うそがきらいな かくとうの しるべ守。',
    bio: [
      '雲の上の {map:itadaki}で 子どもたちに 滑空を 教える {tp:fighting}タイプの しるべ守（{badge:mb_itadaki}）。明るく 大声で、なんでも 勝負に する 気さくな 性格。',
      'うきいわに 取り残された 教え子の 救出や、{char:kasure}の きりぶえの やぐら 破壊を 経て、霧の 向こうの 天測の 塔を 見せる。',
    ],
    maps: ['itadaki', 'itadaki_touge', 'trial_itadaki'],
    trainers: ['mh_leader_touge', 'mh_pg2_leader_touge'],
    signature: ['mineoroshi', 'yukiwatari', 'kanabou_mihate'],
    bgm: ['mh_highland', 'mh_leader_battle'],
  },

  // ================================================================ ミハテ：しほうもり 4にん
  {
    id: 'kochi', c: 'mihate', group: 'しほうもり 4にん', late: true,
    name: 'コチ（ひがし）', role: '四方守 東・朝の 光の 係', age: '20さい', type: 'electric',
    castId: 'kochi',
    summary: '早口で 元気いっぱいな 東の 四方守。10 年ぶりの 挑戦者に 大はしゃぎ。',
    bio: [
      '{map:tensoku_1f}（朝の 光の 床）を 守る {tp:electric}タイプの 四方守。雨と かみなりの 速攻コンビネーションが 得意。',
    ],
    spoiler: {
      title: '10 年間 塔の 灯を 守りつづけた',
      text: [
        '10 年前に {map:toomi}が 霧に 消えて 以来、他の 四方守 3 人と ともに 天測の 塔に 取り残されながら 塔の 灯を 絶やさずに 守りつづけた。',
      ],
    },
    maps: ['tensoku_1f'],
    trainers: ['mh_shiho_kochi', 'mh_pg2_rematch_kochi'],
    signature: ['raiun', 'kyokkou', 'fuusha'],
    bgm: ['mh_tower', 'mh_leader_battle'],
  },
  {
    id: 'hizakari', c: 'mihate', group: 'しほうもり 4にん', late: true,
    name: 'ヒザカリ（みなみ）', role: '四方守 南・塔の 料理番', age: '46さい', type: 'fire',
    castId: 'hizakari',
    summary: '大きな おたまを 背負う あたたかい 大男。ひざしと 炎で 試す 南の 四方守。',
    bio: [
      '{map:tensoku_2f}（日だまりの 床）を 守る {tp:fire}タイプの 四方守。塔の 料理番として 仲間を 支え、バトルでは ひざしの 天気と 重厚な 炎技で 押す。',
    ],
    maps: ['tensoku_2f'],
    trainers: ['mh_shiho_hizakari', 'mh_pg2_rematch_hizakari'],
    signature: ['okibi', 'gokousou', 'kamakuran_mihate'],
    bgm: ['mh_tower', 'mh_leader_battle'],
  },
  {
    id: 'irihi', c: 'mihate', group: 'しほうもり 4にん', late: true,
    name: 'イリヒ（にし）', role: '四方守 西・碑守', age: '71さい', type: 'ghost',
    castId: 'irihi',
    summary: '夕焼けの ステンドグラスの 下で 碑を 守る 静かな 四方守。',
    bio: [
      '{map:tensoku_3f}（夕焼けの ステンドグラス）を 守る {tp:ghost}タイプの 四方守。静かで 穏やかだが、バトルでは からめ手と ゴーストの 連携で 揺さぶる。',
    ],
    spoiler: {
      title: '空が 裂けた 日の 碑',
      text: [
        '100 年前の「空が 裂けた 日」の 犠牲者を 悼む 碑を ずっと 守りつづけている。歴史の 痛みを 忘れない ための 番人。',
      ],
    },
    maps: ['tensoku_3f'],
    trainers: ['mh_shiho_irihi', 'mh_pg2_rematch_irihi'],
    signature: ['ichimatsu', 'utsushimi', 'yomiakari_mihate'],
    bgm: ['mh_tower', 'mh_leader_battle'],
  },
  {
    id: 'hokushin', c: 'mihate', group: 'しほうもり 4にん', late: true,
    name: 'ホクシン（きた）', role: '四方守 北・北の 星の 観測者', age: '28さい', type: 'dark',
    castId: 'hokushin',
    summary: '星図の 床で 北の 星を 読む クールな 四方守。急所と 道具落としの 使い手。',
    bio: [
      '{map:tensoku_4f}（星図の 床）を 守る {tp:dark}タイプの 四方守。鋭い 観察眼で 相手の 持ち物や 隙を 突く 速攻戦術を 操る。',
    ],
    spoiler: {
      title: '真実に 気づいていた 観測者',
      text: [
        '塔に 残された 記録と 星の 動きから、100 年前の 真実に うすうす 気づいて いた。主人公の 地図を 認め、院長 {char:kuga}の もとへ 送り出す。',
      ],
    },
    maps: ['tensoku_4f'],
    trainers: ['mh_shiho_hokushin', 'mh_pg2_rematch_hokushin'],
    signature: ['taniwatari', 'daikyou', 'nagakiba'],
    bgm: ['mh_tower', 'mh_leader_battle'],
  },

  // ================================================================ ミハテ：ヨハクだん
  {
    id: 'usuzumi', c: 'mihate', group: 'ヨハクだん', late: true,
    name: 'ウスズミ', role: 'ヨハク団 団長 → 霧守', age: '69さい',
    castId: 'usuzumi',
    quote: '「ちずに のれば ひとが くる。 ひとが くれば うばう」',
    summary: '「ちずに よはくを」を 掲げる ヨハク団の 団長。静かで 知的、どこか 悲しみを 帯びた 女性。',
    bio: [
      'しるべいしを 抜き、場所を 地図から 消してまわる ヨハク団を 15 年前に つくった 団長。{map:toomi_base_3f}で 主人公を 待つ。',
    ],
    spoiler: {
      title: 'もと 封じ書庫の 番人・イトの 親友',
      text: [
        '50 年前、主人公の 祖母 {char:ito}と 測図院の 見習い仲間だった 親友。30 年前に {map:motoi_archive}の 番人と なり、旧測図隊が 空を 裂いた 真実を 読んで しまう。',
        '「奪われる 前に 隠す」ことしか 見えなくなって いたが、{map:toomi_base_3f}の 勝負の あと 主人公の そくずちょう（生き物の 印や 点線の 島）を 見て 杖を 置く。クリア後は 測図院に「霧守（きりもり）」として 迎えられ、描かない 場所を 守る 役目を 担う。',
      ],
    },
    maps: ['toomi_base_3f', 'niihari'],
    trainers: ['mh_boss_usuzumi'],
    signature: ['yomiakari_mihate', 'daikyou', 'kiriga', 'nuritsubushi'],
    bgm: ['mh_yohaku', 'mh_usuzumi_battle'],
    relations: [
      { to: 'ito', label: '50 年来の 親友（はりばこを 贈った）', spoiler: true },
      { to: 'kasure', label: '強硬派の 幹部' },
      { to: 'bokashi', label: '3 年前に 拾った 幹部', spoiler: true },
      { to: 'otogi', label: 'ミツケじまの 古い 友人', spoiler: true },
    ],
  },
  {
    id: 'kasure', c: 'mihate', group: 'ヨハクだん',
    name: 'カスレ', role: 'ヨハク団 幹部（強硬派）', age: '52さい',
    castId: 'kasure',
    summary: 'もと 船乗りの 強硬派 幹部。大きな 霧笛を 背負い、地図そのものを 強く 憎んでいる。',
    bio: [
      'ヨハク団の 幹部の ひとり。冷たく 激しい 気性で、{map:neyuki_lake}や {map:amanofuchi}の きりぶえの やぐら で「きりぶえ」の 計画を 進める。',
    ],
    spoiler: {
      title: '奪われた ふるさとの 島と 霧の主の 暴走',
      text: [
        'ふるさとの 小島が「見つかって」地図に 載った 結果、鉱山として 掘りつくされ 人が 住めなくなった 過去を 持つ。',
        '霧の主 {sp:hitoyojima}を きりぶえで 従えて ミハテじゅうを 霧に 沈めようと するが、暴走を 招いて しまい、{map:kiri_no_ne}と {map:toomi_base_2f}での 戦いを 経て 止まる。',
      ],
    },
    maps: ['neyuki_lake', 'kiri_no_ne', 'toomi_base_2f'],
    trainers: ['mh_admin_kasure_ne', 'mh_admin_kasure_am', 'mh_admin_kasure_nijimi_kn', 'mh_admin_kasure_to'],
    signature: ['shiokaze', 'tsurugiuo', 'kitaboshi'],
    bgm: ['mh_yohaku', 'mh_admin_battle'],
    relations: [
      { to: 'usuzumi', label: 'ヨハク団 団長（方針で 食い違う）' },
      { to: 'nijimi', label: '同僚の 幹部' },
      { to: 'bokashi', label: '強硬策に 反対する 同僚', spoiler: true },
    ],
  },
  {
    id: 'nijimi', c: 'mihate', group: 'ヨハクだん',
    name: 'ニジミ', role: 'ヨハク団 幹部（道化）', age: '22さい',
    castId: 'nijimi',
    quote: '「こんなの が みたかった わけじゃ ない」',
    summary: '顔に 絵の具模様を 描いた 道化の 幹部。楽しい ことと だれも 知らない 場所が 好き。',
    bio: [
      'ヨハク団の 幹部の ひとり。芝居がかった 軽口を たたき、{map:watashi}・{map:isago_obs_b1}・{map:kagami_isle}で 幻や からめ手を 使って 主人公の 前に 現れる。',
    ],
    spoiler: {
      title: '団を 抜けた あと（クリア後の なぞなぞ）',
      text: [
        '思想よりも「誰も 知らない 場所の わくわく」で 動いて いたため、{map:kiri_no_ne}で 苦しむ 霧の主を 見て「こんなのが 見たかった わけじゃない」と 団を 抜ける。',
        'クリア後は {map:yotsutsuji_market}で 日替わりの なぞなぞを 出して くれる。',
      ],
    },
    maps: ['watashi', 'isago_obs_b1', 'kagami_isle', 'kiri_no_ne', 'yotsutsuji_market'],
    trainers: ['mh_admin_bokashi_nijimi', 'mh_admin_nijimi_isago', 'mh_admin_nijimi_mi', 'mh_admin_kasure_nijimi_kn'],
    signature: ['daikyou', 'abekobe', 'dokugasa_mihate'],
    bgm: ['mh_yohaku', 'mh_admin_battle'],
  },
  {
    id: 'bokashi', c: 'mihate', group: 'ヨハクだん',
    name: 'ボカシ', role: 'ヨハク団 幹部（面の 幹部）', age: '19さい',
    castId: 'bokashi',
    spoilerCastId: 'tsuzuri',
    quote: '「ひとを きずつけたい わけじゃ ない」',
    summary: 'にじんだ 筆の 紙面を つけた ヨハク団の 幹部。人の 命を 傷つける ことは 決して 許さない。',
    bio: [
      '灰色の フードと 白い 半面を つけた ヨハク団の 幹部。{map:watashi}で {char:nijimi}と ともに 初めて 姿を 現す。',
      '{map:sokozora_deep}の 落盤では 閉じこめられた 子どもを 主人公と 2 人で 助けるなど、ヨハク団の 中でも 異質な やさしさを 見せる。',
    ],
    spoiler: {
      title: '正体：スミナワ ツヅリ（ケイの 姉）',
      text: [
        '面の下の 素顔は、3 年前に 行方不明になった {char:kei}の 姉 **スミナワ ツヅリ**。家の 蔵で 祖先 ハジメの「裏日誌」の 1 ページを 見つけ、祖先の 罪を 知って 家を 出たのち {char:usuzumi}に 拾われた。',
        '証 7 個の 夜の {map:noroshi_beacon_3f}で 面を 外し、主人公に {item:ura_nisshi}を 託して 寝返る。{map:kiri_no_ne}では カスレの きりぶえを 壊し、エンディングでは ケイと 2 人で スミナワ ちずてんの 地図を 描き直す。',
      ],
    },
    maps: ['watashi', 'sokozora_deep', 'noroshi_beacon_3f', 'noroshi_inn', 'kiri_no_ne', 'motoi_suminawa'],
    trainers: ['mh_admin_bokashi_nijimi', 'mh_admin_bokashi_so', 'mh_admin_bokashi_no'],
    signature: ['kageegitsune', 'nuritsubushi', 'koumorigasa'],
    bgm: ['mh_yohaku', 'mh_admin_battle', 'mh_sad'],
    relations: [
      { to: 'kei', label: '弟（3 年ぶりに 再会する）', spoiler: true },
      { to: 'usuzumi', label: '家出の のち 拾ってくれた 団長', spoiler: true },
      { to: 'kasure', label: '暴走を 止めようとする 相手', spoiler: true },
    ],
  },
  {
    id: 'yohaku_grunt', c: 'mihate', group: 'ヨハクだん',
    name: 'ヨハクだん ぬりて', role: 'ヨハク団の 下っぱ',
    castId: 'yohaku_m',
    quote: '「ぬりつぶせ！ よはくに かえれ！」',
    summary: '背中に 白い まる（○）を 描いた 作業着の 一団。刷毛と 霧のランタンを 持ち歩く。',
    bio: [
      'しるべいしを 抜き、立て札を 白く 塗りつぶして 場所を 地図から 消してまわる ヨハク団の 下っぱたち。',
      'すこし 間が 抜けていて 根は まじめ。「だれも 傷つけずに 場所を 守る」と 信じて 入った 者が 多く、終章では 道を あけてくれる ぬりても いる。',
    ],
    maps: ['hatenashi', 'ashinami', 'benigara_mine_b1', 'toomi'],
    trainers: ['mh_grunt_hatenashi_a', 'mh_grunt_tag_hatenashi'],
    bgm: ['mh_yohaku', 'mh_yohaku_battle'],
  },

  // ================================================================ ミハテ：まちの ひとびと
  {
    id: 'tabi', c: 'mihate', group: 'まちの ひとびと',
    name: 'タビ', role: 'ワダチの 若い 乗り手', age: '14さい',
    castId: 'tabi',
    summary: 'ハテナシの はらで かぜみちの 乗りかたを 教えてくれる 隊商の 少年。',
    bio: [
      '{map:wadachi}の 隊商に 所属する 14 歳の 若い 乗り手。{map:hatenashi}で かぜみちの 仕組みや 草原の 歩きかたを 主人公に 教えて くれる。',
    ],
    maps: ['hatenashi', 'wadachi'],
    relations: [{ to: 'abumi', label: '隊商の 長' }],
  },
  {
    id: 'koma', c: 'mihate', group: 'まちの ひとびと',
    name: 'コマ', role: 'アブミの 息子・試練の 案内係', age: '8さい',
    castId: 'koma',
    summary: 'アブミの 8 歳の 息子。まきばの しれんの 案内係を 務める 元気な 男の子。',
    bio: [
      '{char:abumi}の 息子で、{map:wadachi}・{map:trial_wadachi}で 試練の ルールを 案内して くれる。母が 霧へ 入って 戻らない ときは 心配しながら 村を 守っていた。',
    ],
    maps: ['wadachi', 'trial_wadachi'],
    relations: [{ to: 'abumi', label: '母（しるべ守）' }],
  },

  // ================================================================ ソラツギ（体験版）：なかま
  {
    id: 'sora', c: 'trial', group: 'ソラツギの なかま',
    name: 'ソラツギの しゅじんこう（そらの おうじゃ）', role: 'ソラツギの 旅人 → そらの おうじゃ',
    trainerSprite: 'sora_ouja', charSprite: 'champion',
    summary: 'さとやまの 村から 旅立ち、天空の 塔を 制した 冒険者。ミハテ編の クリア後にも 登場。',
    bio: [
      '{map:satoyama}から {char:tsukumo}に 最初の 1 匹（{sp:ponha}・{sp:hokuchi}・{sp:pachahashi}）を 託されて 旅立った ソラツギ編の 主人公。',
      '8 つの 試練と ヨイヤミ団の 騒動を 乗りこえ、天空の 塔で 空の 王者 {char:sorane}を 破る。',
    ],
    spoiler: {
      title: '数年後の ミハテ編 クリア後（セーブ連動）',
      text: [
        'ミハテ編の クリア後に {map:sg_sky_tower_top}へ 訪れると、「そらの おうじゃ」として 待ち受けている（{tr:mh_pg_ouja}）。体験版の クリアセーブが あれば、そのときの 名前と 手持ちの まま 勝負できる！',
      ],
    },
    maps: ['satoyama', 'sky_tower_top', 'sg_sky_tower_top'],
    trainers: ['mh_pg_ouja'],
    signature: ['ponha', 'hokuchi', 'pachahashi'],
    bgm: ['title', 'champion_battle'],
    relations: [
      { to: 'kai', label: 'さとやまの 幼なじみ' },
      { to: 'tsukumo', label: '最初の 1 匹を くれた 博士' },
      { to: 'sorane', label: '先代の 空の 王者' },
    ],
  },
  {
    id: 'tsukumo', c: 'trial', group: 'ソラツギの なかま',
    name: 'ツクモはかせ', role: 'モンスター・遺跡の 研究者',
    trainerSprite: 'scientist', charSprite: 'tsukumo',
    quote: '「わたしは ツクモ。 この ちほうで モンスターと いせきの けんきゅうを している」',
    summary: 'さとやまの 研究所で モンスターと ルーン遺跡を 研究する 博士。ミハテの ナガメ博士の 文通仲間。',
    bio: [
      '{map:lab_in}で 最初の 1 匹と モンスターずかんを 託してくれる 博士。ソラツギの 遺跡と 天の橋の 謎を 追い続けている。',
    ],
    spoiler: {
      title: '数年後の 共同研究所',
      text: [
        'ミハテ編の クリア後、{map:sg_amatsushima_lab}で ミハテの {char:nagame}と 共同の 研究所を 開いている。訪ねてきた ミハテの 主人公に ソラツギの 最初の 3 匹から 1 匹を 贈ってくれる。',
      ],
    },
    maps: ['lab_in', 'sg_amatsushima_lab'],
    bgm: ['lab'],
    relations: [
      { to: 'nagame', label: '長年 文通してきた 共同研究者', spoiler: true },
    ],
  },
  {
    id: 'kai', c: 'trial', group: 'ソラツギの なかま',
    name: 'おさななじみ（初期名：カイ）', role: '幼なじみの ライバル → しれんの ぬし',
    trainerSprite: 'kai', charSprite: 'kai',
    summary: 'さとやまの 村の 幼なじみ。旅の 節目ごとに 立ちはだかり、数年後は しれんの ぬしに。',
    bio: [
      '{map:satoyama}で 育った 幼なじみ。主人公の 苦手な タイプの 1 匹を 選び、{map:route1}・{map:route4}・{map:tsukimiya}・{map:sky_tower}で 何度も 腕を 競い合う。',
    ],
    spoiler: {
      title: '数年後の 姿（ミハテ編 クリア後）',
      text: [
        'ミハテ編の クリア後、{map:sg_trial_hall}の「しれんの ぬし」として 成長した 姿で 登場（{tr:mh_pg_friend_a}）。体験版の セーブが あれば 付けた 名前が 引き継がれる。',
      ],
    },
    maps: ['satoyama', 'route1', 'route4', 'tsukimiya', 'sky_tower', 'sg_trial_hall'],
    trainers: ['rival1_a', 'rival2_a', 'rival3_a', 'rival4_a', 'rival5_a', 'mh_pg_friend_a'],
    signature: ['hibanagiri', 'kazamidori', 'sangohime'],
    bgm: ['rival', 'rival_battle'],
    relations: [
      { to: 'sora', label: 'さとやまの 幼なじみ' },
    ],
  },

  // ================================================================ ソラツギ：しれんの ぬし 8にん
  {
    id: 'hayate', c: 'trial', group: 'しれんの ぬし 8にん',
    name: 'ハヤテ', role: 'カザミ市 試練の ぬし', type: 'flying', badge: 'b1',
    trainerSprite: 'hayate', charSprite: 'hayate',
    summary: '風を 操る 最初の 試練の ぬし。{move:soyokaze_march}の 速攻が 持ち味。',
    bio: ['{map:kazami}の {map:trial1}を 守る {tp:flying}タイプの 試練の ぬし。追い風を 起こして 先手を 奪う 戦法を 教える。'],
    maps: ['kazami', 'trial1'], trainers: ['leader_hayate'], signature: ['karasuke', 'chunpi'], bgm: ['city', 'leader_battle'],
  },
  {
    id: 'hotaru', c: 'trial', group: 'しれんの ぬし 8にん',
    name: 'ホタル', role: 'コモレビ村 試練の ぬし', type: 'bug', badge: 'b2',
    trainerSprite: 'hotaru', charSprite: 'hotaru',
    summary: 'ささやきの 森の ほとりで むしモンスターと 暮らす 2 番目の 試練の ぬし。',
    bio: ['{map:komorebi}の {map:trial2}を 守る {tp:bug}タイプの 試練の ぬし。交代技や 素早さ下げを 絡めた 巧みな 立ち回りが 特徴。'],
    maps: ['komorebi', 'trial2'], trainers: ['leader_hotaru'], signature: ['korokara', 'kamakko'], bgm: ['town', 'leader_battle'],
  },
  {
    id: 'tetsuji', c: 'trial', group: 'しれんの ぬし 8にん',
    name: 'テツジ', role: 'カネヤマ町 試練の ぬし', type: 'rock', badge: 'b3',
    trainerSprite: 'tetsuji', charSprite: 'tetsuji',
    summary: '鉱山の 町を 守る 3 番目の 試練の ぬし。砂嵐と 堅い 岩の 使い手。',
    bio: ['{map:kaneyama}の {map:trial3}を 守る {tp:rock}タイプの 試練の ぬし。うきいしのわなと 砂嵐で じわじわ 追い詰める。'],
    maps: ['kaneyama', 'trial3'], trainers: ['leader_tetsuji'], signature: ['tsuruhashigi', 'torokkon'], bgm: ['town', 'leader_battle'],
  },
  {
    id: 'raika', c: 'trial', group: 'しれんの ぬし 8にん',
    name: 'ライカ', role: 'ミナト市 試練の ぬし', type: 'electric', badge: 'b4',
    trainerSprite: 'raika', charSprite: 'raika',
    summary: 'エレキフィールドで 圧倒する 港町の 4 番目の 試練の ぬし。',
    bio: ['{map:minato}の {map:trial4}を 守る {tp:electric}タイプの 試練の ぬし。試練を 越えると 海を 渡る {item:tide_board}への 道が ひらく。'],
    maps: ['minato', 'trial4'], trainers: ['leader_raika'], signature: ['toudaimori', 'naridaiko'], bgm: ['port', 'leader_battle'],
  },
  {
    id: 'nagisa', c: 'trial', group: 'しれんの ぬし 8にん',
    name: 'ナギサ', role: 'シオサイ島 試練の ぬし', type: 'water', badge: 'b5',
    trainerSprite: 'nagisa', charSprite: 'nagisa',
    summary: '雨と すいすいで 波状攻撃を 仕掛ける 5 番目の 試練の ぬし。',
    bio: ['{map:shiosai}の {map:trial5}を 守る {tp:water}タイプの 試練の ぬし。雨パの 強さを 体感させて くれる。'],
    maps: ['shiosai', 'trial5'], trainers: ['leader_nagisa'], signature: ['shiokaze', 'sangohime'], bgm: ['island', 'leader_battle'],
  },
  {
    id: 'kagari', c: 'trial', group: 'しれんの ぬし 8にん',
    name: 'カガリ', role: 'ホムラ島 試練の ぬし', type: 'fire', badge: 'b6',
    trainerSprite: 'kagari', charSprite: 'kagari',
    summary: 'ひざしの 天気と 灼熱の 炎を 操る 6 番目の 試練の ぬし。',
    bio: ['{map:homura}の {map:trial6}を 守る {tp:fire}タイプの 試練の ぬし。火山の ヨイヤミ団基地を 止めてから 挑戦できる。'],
    maps: ['homura', 'trial6'], trainers: ['leader_kagari'], signature: ['yuagari', 'okibi', 'hikeri'], bgm: ['island', 'leader_battle'],
  },
  {
    id: 'miko', c: 'trial', group: 'しれんの ぬし 8にん',
    name: 'ミコ', role: '古都ツキミヤ 試練の ぬし', type: 'ghost', badge: 'b7',
    trainerSprite: 'miko', charSprite: 'miko',
    summary: '古都の 社に 仕える 7 番目の 試練の ぬし。サイコフィールドと ゴーストの 使い手。',
    bio: ['{map:tsukimiya}の {map:trial7}を 守る {tp:ghost}タイプの 試練の ぬし。ゆめうつつの にわで 先制技を 封じつつ 高火力特殊で 迫る。'],
    maps: ['tsukimiya', 'trial7'], trainers: ['leader_miko'], signature: ['yomiakari', 'tsukigane', 'kokeshin'], bgm: ['shrine', 'leader_battle'],
  },
  {
    id: 'ryuzen', c: 'trial', group: 'しれんの ぬし 8にん',
    name: 'リュウゼン', role: 'アマツシマ 試練の ぬし', type: 'dragon', badge: 'b8',
    trainerSprite: 'ryuzen', charSprite: 'ryuzen',
    summary: '空の 島で 最後の 証を 守る 8 番目の 試練の ぬし。積み技と ドラゴンの 達人。',
    bio: ['{map:amatsushima}の {map:trial8}を 守る {tp:dragon}タイプの 試練の ぬし。8 つ目の 証を 手にすると 天空の 塔へ 挑める。'],
    maps: ['amatsushima', 'trial8'], trainers: ['leader_ryuzen'], signature: ['jaodori', 'kodairyu', 'matsuryu'], bgm: ['sky', 'leader_battle'],
  },

  // ================================================================ ソラツギ：してん・そらの おうじゃ
  {
    id: 'hyoka', c: 'trial', group: 'してん・そらの おうじゃ', late: true,
    name: 'ヒョウカ', role: '四天 1 人目（こおり）', type: 'ice',
    trainerSprite: 'e_hyoka', charSprite: 'e_hyoka',
    summary: '雪の 天気と 凍てつく 連携を 操る 四天の 一角。',
    bio: ['{map:sky_tower_2}で 待ち受ける {tp:ice}タイプの 四天。雪展開からの 速攻と 耐久を 兼ね備える。'],
    maps: ['sky_tower_2'], trainers: ['elite_hyoka', 'elite_hyoka_2'], signature: ['fubukimashira', 'tsuraragi'], bgm: ['tower', 'leader_battle'],
  },
  {
    id: 'gouki', c: 'trial', group: 'してん・そらの おうじゃ', late: true,
    name: 'ゴウキ', role: '四天 2 人目（かくとう）', type: 'fighting',
    trainerSprite: 'e_gouki', charSprite: 'e_gouki',
    summary: '真っ向からの 豪腕で 押し切る 四天の 一角。',
    bio: ['{map:sky_tower_3}で 待ち受ける {tp:fighting}タイプの 四天。エース {sp:oboromusha}を 筆頭に 圧倒的な 物理火力で 攻め立てる。'],
    maps: ['sky_tower_3'], trainers: ['elite_gouki', 'elite_gouki_2'], signature: ['oboromusha', 'kanabou'], bgm: ['tower', 'leader_battle'],
  },
  {
    id: 'yami', c: 'trial', group: 'してん・そらの おうじゃ', late: true,
    name: 'ヤミ', role: '四天 3 人目（あく）', type: 'dark',
    trainerSprite: 'e_yami', charSprite: 'e_yami',
    summary: '急所と 持ち物落としで 戦術を 崩す 四天の 一角。',
    bio: ['{map:sky_tower_4}で 待ち受ける {tp:dark}タイプの 四天。深海の {sp:shinkaiou}や 素早い あくタイプで 翻弄する。'],
    maps: ['sky_tower_4'], trainers: ['elite_yami', 'elite_yami_2'], signature: ['shinkaiou', 'kageegitsune'], bgm: ['tower', 'leader_battle'],
  },
  {
    id: 'hime', c: 'trial', group: 'してん・そらの おうじゃ', late: true,
    name: 'ヒメ', role: '四天 4 人目（フェアリー）', type: 'fairy',
    trainerSprite: 'e_hime', charSprite: 'e_hime',
    summary: '両壁と サイコフィールドで 盤面を 支配する 四天の 最後の 門番。',
    bio: ['{map:sky_tower_5}で 待ち受ける {tp:fairy}タイプの 四天。守りと 特殊火力を 高次元で 両立する。'],
    maps: ['sky_tower_5'], trainers: ['elite_hime', 'elite_hime_2'], signature: ['kiraboshi', 'watahime'], bgm: ['tower', 'leader_battle'],
  },
  {
    id: 'sorane', c: 'trial', group: 'してん・そらの おうじゃ', late: true,
    name: 'ソラネ', role: '空の 王者（チャンピオン）',
    trainerSprite: 'champion', charSprite: 'champion',
    summary: '天空の 塔の 頂に 立つ ソラツギの 王者。雨と 空の 6 匹で 挑みかかる。',
    bio: ['{map:sky_tower_top}で 待ち受ける 空の 王者。{sp:raiun}の 雨展開から {sp:unryu}・{sp:tenkuuki}ら 空を 舞う 6 匹で 頂点に 君臨する。'],
    maps: ['sky_tower_top'], trainers: ['champion_sorane', 'champion_sorane_2'], signature: ['unryu', 'raiun', 'tenkuuki'], bgm: ['tower', 'champion_battle'],
  },

  // ================================================================ ソラツギ：ヨイヤミだん
  {
    id: 'yunagi', c: 'trial', group: 'ヨイヤミだん',
    name: 'ユウナギ', role: 'ヨイヤミ団 首領',
    trainerSprite: 'yunagi', charSprite: 'yunagi',
    summary: '天の橋の 鍵と 伝説 アマカケルの 力を 求める ヨイヤミ団の 首領。',
    bio: [
      'ルーンのかけらを 集めて {map:ruins_3f}の 天の橋を 起動し、{map:sky_altar}で 伝説 {sp:amakakeru}を 目覚めさせようと する 首領。',
    ],
    spoiler: {
      title: '数年後の ユウナギ（ミハテ編 クリア後）',
      text: [
        'ミハテ編の クリア後、数年後の {map:sg_ruins_3f}では 過去を 悔いて 大遺跡の 修復と 案内の 仕事に 携わっている。',
      ],
    },
    maps: ['tsukimiya', 'ruins_3f', 'sky_altar', 'sg_ruins_3f'],
    trainers: ['ruins_yunagi', 'altar_yunagi'],
    signature: ['jaodori', 'abekobe', 'tenkuuki'],
    bgm: ['hq', 'villain_battle'],
    relations: [
      { to: 'shigure', label: 'ヨイヤミ団 幹部' },
      { to: 'tsumuji', label: 'ヨイヤミ団 幹部' },
    ],
  },
  {
    id: 'shigure', c: 'trial', group: 'ヨイヤミだん',
    name: 'シグレ', role: 'ヨイヤミ団 幹部',
    trainerSprite: 'shigure', charSprite: 'shigure',
    summary: '冷静に 計画を 進める ヨイヤミ団の 幹部。ホムラ火山基地と 大遺跡で 立ちはだかる。',
    bio: ['{map:kaneyama_mine}で 姿を 見せ、{map:volcano_base_2f}・{map:ruins_2f}で 勝負する 幹部。雨や 壁を 駆使する 頭脳派。'],
    maps: ['kaneyama_mine', 'volcano_base_2f', 'ruins_2f'],
    trainers: ['shigure1', 'ruins_shigure', 'd_admins'],
    signature: ['yamianko', 'koumorigasa'],
    bgm: ['hq', 'villain_battle'],
  },
  {
    id: 'tsumuji', c: 'trial', group: 'ヨイヤミだん',
    name: 'ツムジ', role: 'ヨイヤミ団 幹部',
    trainerSprite: 'tsumuji', charSprite: 'tsumuji',
    summary: 'ミナト市の 倉庫を 占拠する 強気な ヨイヤミ団 幹部。追い風からの 速攻が 武器。',
    bio: ['{map:minato_warehouse}や {map:ruins_2f}で 立ちはだかる 幹部。{sp:kazamidori}の 追い風から 勢いで 押し切る 戦いかたを 好む。'],
    maps: ['minato_warehouse', 'ruins_2f'],
    trainers: ['tsumuji1', 'ruins_tsumuji', 'd_admins'],
    signature: ['yakkodako', 'kazamidori', 'hauchiwa'],
    bgm: ['hq', 'villain_battle'],
  },

  // ================================================================ バトルしせつ
  {
    id: 'mikaze', c: 'trial', group: 'バトルしせつ',
    name: 'ミカゼ', role: 'かざしるべの やかた あるじ',
    trainerSprite: 'mikaze', charSprite: 'mikaze',
    quote: '「かぜを よむ ちから、 みせて もらおう！」',
    summary: 'かざしるべの やかたの 21 戦目（銀）・49 戦目（金）に 現れる 施設の あるじ。',
    bio: [
      '{map:kazashirube}（ミハテ編では {map:sg_kazashirube}）を 統べる あるじ。全ルール（かざしるべ・ミハテ・いっぱんせん・レンタルバトル・てんかいせん）の 連勝の 節目に 立ちはだかる。',
    ],
    maps: ['kazashirube_lobby', 'sg_kazashirube_lobby'],
    bgm: ['facility', 'leader_battle'],
  },
];
