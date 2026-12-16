/**
 * サウンドトラック（BGM・環境音・ジングル）の データを public/audio/ と マップ・トレーナーから あつめる。
 * ループ位置（loopStart / loopEnd）・ファイルサイズ・ながれる ばしょ／しょうぶ は ゲームの データから 自動。
 * 曲名・楽器や 聴きどころは docs/v2/MUSIC.md に もとづいて 書く。
 */
import { ambienceIdsOf } from '../../src/world/ambience';
import type { CampaignDef } from '../../src/world/index';

export interface FsLike {
  existsSync(p: string): boolean;
  readdirSync(p: string): string[];
  readFileSync(p: string, enc: string): string;
  statSync(p: string): { size: number };
}

export type TrackCat = 'title' | 'town' | 'field' | 'dungeon' | 'battle' | 'event' | 'night' | 'amb';

export interface TrackRow {
  id: string;
  kind: 'bgm' | 'amb';
  c: 'mihate' | 'trial' | 'common';
  cat: TrackCat;
  title: string;
  scene: string;
  desc: string;
  bpm?: string;
  /** 調査の モチーフ（1・2・5・6・高い1）が はいっている 曲 */
  motif?: boolean;
  /** 昼の 曲 ↔ 夜の アレンジの ペア */
  pair?: string;
  /** 曲全体を くりかえす（エンディング） */
  whole?: boolean;
  /** 物語の 後半の 曲（曲名や 場面に ネタバレを ふくむ ものは たたむ・印を つける） */
  spoiler?: boolean;
  loopStart: number;
  loopEnd: number;
  kb: number;
  /** ながれる マップの id */
  maps: string[];
  /** ながれる トレーナー戦の 代表 id（最大 8） */
  trainers: string[];
}

export interface JingleRow {
  id: string;
  title: string;
  when: string;
}

export interface MusicData {
  tracks: TrackRow[];
  jingles: JingleRow[];
  /** 曲ごとの 音作りコラム（調査のモチーフ・昼夜アレンジなど） */
  notes: { title: string; text: string[] }[];
}

interface TrackMeta {
  c: 'mihate' | 'trial' | 'common';
  cat: TrackCat;
  title: string;
  scene: string;
  desc: string;
  bpm?: string;
  motif?: boolean;
  pair?: string;
  whole?: boolean;
  spoiler?: boolean;
}

/** 曲ごとの 名前と 聴きどころ（順番は 旅の ながれ順） */
const BGM_META: Record<string, TrackMeta> = {
  // ── ミハテ地方（本編） ──
  mh_title: {
    c: 'mihate', cat: 'title', title: 'ふたつの そらの したで（タイトル）',
    scene: 'ミハテ編 タイトル画面', bpm: '108', motif: true,
    desc: '見習い測量士が 白い地図を 描きに出る 冒険の 幕開け。木の笛が「調査の モチーフ」を 吹き、弦と ホルンが 広い 主旋律を 奏でる。',
  },
  mh_home: {
    c: 'mihate', cat: 'town', title: 'おばあちゃんの いえ・みならいりょう',
    scene: 'ニイハリの じぶんの いえ・ハコベの いえ・モトイのみならいりょう・スミナワ ちずてん', bpm: '85', motif: true,
    desc: '村の 最初の 地図を 描いた おばあちゃんの 海辺の 家。リコーダーが 調査の モチーフを ゆっくり 吹き、ナイロン弦ギターと オルゴールが 寄り添う。',
  },
  mh_niihari: {
    c: 'mihate', cat: 'town', title: 'しおの ひく はまべ（ニイハリむら）',
    scene: 'ニイハリむら（昼）', bpm: '6/8', pair: 'mh_niihari_night',
    desc: 'ひきしおで 小島まで 歩ける 干潟の 開拓漁村。6/8 拍子の 波の ゆれに、カリンバ・マリンバと 木の笛が かけあう。',
  },
  mh_niihari_night: {
    c: 'mihate', cat: 'night', title: 'しおの ひく はまべ 〜よる〜',
    scene: 'ニイハリむら（夜）', bpm: '6/8', pair: 'mh_niihari',
    desc: '昼の 旋律と テンポは そのままに、高域を やわらかく 落として 夜の 残響を 広げた アレンジ。',
  },
  mh_route_a: {
    c: 'mihate', cat: 'field', title: 'しろい ちずを あるく（だい1まくの みち）',
    scene: 'しおかぜみち・あぜみち・すすきみち など 第1幕の 測線', bpm: '136',
    desc: '白い 地図を 一歩ずつ 埋める よろこび。木の笛と フィドルの ユニゾンに、ギターと フレームドラムが 弾む。',
  },
  mh_motoi: {
    c: 'mihate', cat: 'town', title: 'かこうの まち モトイ',
    scene: 'モトイ（昼）', bpm: '120', pair: 'mh_motoi_night',
    desc: '運河と 石橋と 灯台、測図院が 建つ 河口の 町。クラリネットと フルートに マンドリンと トランペットが 答える。',
  },
  mh_motoi_night: {
    c: 'mihate', cat: 'night', title: 'かこうの まち モトイ 〜よる〜',
    scene: 'モトイ（夜）', bpm: '120', pair: 'mh_motoi',
    desc: '運河に 灯りが 映る 夜の モトイ。昼の 曲の 楽器バランスを 静かに 混ぜ直した 夜アレンジ。',
  },
  mh_institute: {
    c: 'mihate', cat: 'town', title: 'ミハテ そくずいん',
    scene: 'モトイ そくずいん・はまの しゅうかいじょ・ノロシ ぜんせんじょ', bpm: '96', motif: true,
    desc: '地図帳の 棚と 真鍮の 測量器械が 並ぶ 本部。オーボエが 調査の モチーフを 問いかけ、ホルンと チェレスタが 応える。',
  },
  mh_plains: {
    c: 'mihate', cat: 'field', title: 'かぜの ふく ハテナシの はら',
    scene: 'ハテナシの はら（昼）', bpm: '104', pair: 'mh_plains_night',
    desc: '背の 高い 草が 風で 波打つ 果てない 草原。木の笛と フィドル、止まらない ギターの 分散和音、小節の 頭の 和太鼓。',
  },
  mh_plains_night: {
    c: 'mihate', cat: 'night', title: 'ほしぞらの ハテナシの はら 〜よる〜',
    scene: 'ハテナシの はら（夜）', bpm: '103', pair: 'mh_plains',
    desc: '昼と 同じ テンポ・同じ D major で 編まれた 夜の 草原。低い 木の笛と ギターの ハーモニクス、遠い チェレスタが 静かに ひびく。',
  },
  mh_wadachi: {
    c: 'mihate', cat: 'town', title: 'たいしょうの むら ワダチ',
    scene: 'ワダチむら（昼）', bpm: '110', pair: 'mh_wadachi_night',
    desc: '古い 井戸を 囲んで 馬車が 輪に 並ぶ 隊商の 村。アコーディオンと フィドル、手拍子と ひづめのような ウッドブロック。',
  },
  mh_wadachi_night: {
    c: 'mihate', cat: 'night', title: 'たいしょうの むら ワダチ 〜よる〜',
    scene: 'ワダチむら（夜）', bpm: '110', pair: 'mh_wadachi',
    desc: 'たき火を 囲む 夜の ワダチむら。昼の 舞曲を やわらかく 沈めた 夜の 響き。',
  },
  mh_marsh: {
    c: 'mihate', cat: 'field', title: 'しおみちる アシナミしつげん',
    scene: 'アシナミしつげん', bpm: '104',
    desc: '潮が 満ち引きする 葦の 三角州。止まらない マリンバと カリンバの しずく、パンパイプと 葦笛に クラリネットが 答える。',
  },
  mh_takayuka: {
    c: 'mihate', cat: 'town', title: 'くすりしの むら タカユカ',
    scene: 'タカユカむら', bpm: '77',
    desc: '葦の 上の 高床の 家を 板の 道が つなぐ 静かな 村。クラリネットと 葦笛、スチールタングドラムの やさしい 響き。',
  },
  mh_canyon: {
    c: 'mihate', cat: 'field', title: 'あかい がけの ベニガラだに',
    scene: 'ベニガラだに', bpm: '110',
    desc: '乾いた 川床と 暑い 空の 赤い 峡谷。バンジョーのような リュートと スライドギター、手拍子と 足踏み。',
  },
  mh_benigara: {
    c: 'mihate', cat: 'town', title: 'えのぐの まち ベニガラ',
    scene: 'ベニガラまち', bpm: '108',
    desc: '崖の 段に 建つ 顔料掘りの 町。ハンマーダルシマーと パンフルートに、鉱夫の つちのような 金属の 刻みが 弾む。',
  },
  mh_cavern: {
    c: 'mihate', cat: 'dungeon', title: 'こだまする こうどう・どうくつ',
    scene: 'べにの こうどう ほか 各地の 洞窟', bpm: '92',
    desc: 'したたる 水と 光る 鉱脈の 暗がり。ピッツィカートの 8 分刻み、マリンバの 水滴、低い 木の笛と ビブラフォン。',
  },
  mh_trial: {
    c: 'mihate', cat: 'dungeon', title: 'しるべもりの しれん',
    scene: '各地の しるべもりの 試練の 場', bpm: '124',
    desc: 'しるべ守の しかけに 挑む ときの 曲。クラリネットと スタッカートの 弦、駆け足の スネアと アコーディオンが 軽快。',
  },
  mh_dojo: {
    c: 'mihate', cat: 'town', title: 'てあわせじょ',
    scene: 'モトイ・ヨツツジ・ノロシの てあわせじょ', bpm: '136',
    desc: '週替わりの 相手と 腕を 競う 道場。竹の 笛と 琴のような 撥弦、和太鼓と 締まった スネア。',
  },
  mh_watashi: {
    c: 'mihate', cat: 'town', title: 'ゆうぐれの ヒトスジの わたし',
    scene: 'ヒトスジの わたし', bpm: '6/8',
    desc: '大河の 岸の 小さな 渡しの 村。6/8 の ゆったりした 拍に アルトフルートと ハーモニカ、アコーディオンが 夕日を 描く。',
  },
  mh_river: {
    c: 'mihate', cat: 'field', title: 'おおかわを わたる（ヒトスジがわ）',
    scene: 'ヒトスジがわ', bpm: '108',
    desc: 'うきぐで 大河の 流れに 乗る 冒険。止まらない ハープと ギターの 分散和音に、木の笛と フィドルが 開ける。',
  },
  mh_route_b: {
    c: 'mihate', cat: 'field', title: 'こうげんの おねへ（だい2まくの みち）',
    scene: 'だんだんざか・かれのみち・きたのねみち など 第2幕の 測線', bpm: '131',
    desc: '地図を 埋めてきた 土地を 見晴らす 高原の 道。フィドルと ティンホイッスル、ホルンが 第1幕より 力強く 響く。',
  },
  mh_yotsutsuji: {
    c: 'mihate', cat: 'town', title: 'よつかどの いち ヨツツジ',
    scene: 'ヨツツジ（昼）', bpm: '124', pair: 'mh_yotsutsuji_night',
    desc: '四つの 大きな 道が 交わる 高原の 市の 町。トランペットと リコーダー、マンドリンと ウード、手太鼓が にぎやか。',
  },
  mh_yotsutsuji_night: {
    c: 'mihate', cat: 'night', title: 'よつかどの いち ヨツツジ 〜よる〜',
    scene: 'ヨツツジ（夜）', bpm: '124', pair: 'mh_yotsutsuji',
    desc: '市の 提灯が ゆれる 夜の ヨツツジ。にぎやかな 昼の 旋律を しっとり 響かせた 夜アレンジ。',
  },
  mh_desert: {
    c: 'mihate', cat: 'field', title: 'かげろうの イサゴの うみ',
    scene: 'イサゴの うみ（昼）', bpm: '100', pair: 'mh_desert_night',
    desc: '陽炎と 蜃気楼が ゆらぐ 砂丘の 海。ウードの 8 分、低い 葦笛と フィドル、遠くの 金床と 指シンバル。',
  },
  mh_desert_night: {
    c: 'mihate', cat: 'night', title: 'ほしづきの イサゴの うみ 〜よる〜',
    scene: 'イサゴの うみ（夜）', bpm: '100', pair: 'mh_desert',
    desc: '砂鉄の すじが 光る 冷えた 夜の 砂漠。昼の 旋律を 静かな 残響で 包んだ 夜アレンジ。',
  },
  mh_fuigo: {
    c: 'mihate', cat: 'town', title: 'らしん かじの まち フイゴ',
    scene: 'フイゴ', bpm: '112',
    desc: '光る 炉と 広場の大羅針が まわる オアシスの 町。調律した 金床の「とん、とんとん、とん」と 葦笛・ミュートトランペット。',
  },
  mh_taiga: {
    c: 'mihate', cat: 'field', title: 'しずかな ネユキの もり',
    scene: 'ネユキの もり・こおりの みずうみ（昼）', bpm: '92', pair: 'mh_taiga_night',
    desc: '冷たく 澄んだ 空気と 降る 雪の 森。チェレスタと グロッケンの 8 分に フィドルと 低い 木の笛、オーロラのような ガラスパッド。',
  },
  mh_taiga_night: {
    c: 'mihate', cat: 'night', title: 'オーロラの ネユキの もり 〜よる〜',
    scene: 'ネユキの もり・こおりの みずうみ（夜）', bpm: '92', pair: 'mh_taiga',
    desc: '凍った 湖の 上に オーロラが ゆれる 夜の 森。高域を 抑えて 透明な 静けさを 深めた 夜アレンジ。',
  },
  mh_shirakaba: {
    c: 'mihate', cat: 'town', title: 'ろばたの むら シラカバ',
    scene: 'シラカバむら', bpm: '104',
    desc: '煙突の 煙と あたたかい 窓の 丸太小屋の 村。指弾きギターと アコーディオン、フィドルと チェレスタの ほっとする 旋律。',
  },
  mh_sokozora: {
    c: 'mihate', cat: 'town', title: 'もうひとつの そら ソコゾラ',
    scene: 'ソコゾラの まち・ほしぞこの ほら', bpm: '88',
    desc: '天井の 光る 結晶が「底の 空」になった 地底の 町。グラスハーモニカと ビブラフォン、ハープと 結晶の 鐘が 夢のよう。',
  },
  mh_noroshi: {
    c: 'mihate', cat: 'town', title: 'きりうみの がけの まち ノロシ',
    scene: 'ノロシ（昼）', bpm: '108', pair: 'mh_noroshi_night',
    desc: '霧の 海へ 光の 道を 敷く のろし台の 港町。フリューゲルホルンと 低い ホイッスル、マンドーラと 遠い 港の 鐘。',
  },
  mh_noroshi_night: {
    c: 'mihate', cat: 'night', title: 'のろしびの ノロシ 〜よる〜',
    scene: 'ノロシ（夜）', bpm: '108', pair: 'mh_noroshi',
    desc: '夜の 定期船を 待つ のろし火の 港町。昼の フリューゲルホルンを 静かな 夜の 残響へ。',
  },
  mh_fogsea: {
    c: 'mihate', cat: 'field', title: 'ミシラズの きりの うみ',
    scene: 'ミシラズの うみ・ときの しまじま（昼）', bpm: '96', pair: 'mh_fogsea_night',
    desc: '時刻で 現れては 消える 隠れた 島の 海。波のような ハープの 分散和音に アルトフルートと 声のない 合唱パッド、ブイの 鐘。',
  },
  mh_fogsea_night: {
    c: 'mihate', cat: 'night', title: 'ミシラズの きりの うみ 〜よる〜',
    scene: 'ミシラズの うみ（夜）・ミツケじま', bpm: '96', pair: 'mh_fogsea',
    desc: '夜の 島が 浮かぶ 深い 霧の 海。霧の 村 ミツケじまの 静けさにも 流れる 夜アレンジ。',
  },
  mh_highland: {
    c: 'mihate', cat: 'field', title: 'くもの うえの あまのふち',
    scene: 'あまのふち・イタダキむら・きりの とうげ', bpm: '118',
    desc: '雲と 霧の 上の 風の 高原。12 弦ギターの 刻みに 竹の 笛と 独奏バイオリン、ダルシマーと 風の うねり。',
  },
  mh_tower: {
    c: 'mihate', cat: 'dungeon', title: 'てんそくの とう',
    scene: 'てんそくの とう（1F〜てっぺん）', bpm: '100', motif: true, spoiler: true,
    desc: '旅の 終わりに 登る 真鍮の 天測儀の 塔。チェンバロと ピッツィカートの 時計じかけの 刻みに、独奏ホルンが 調査の モチーフを 鳴らす。',
  },
  mh_kayoiji: {
    c: 'mihate', cat: 'field', title: 'くもの かよいじ',
    scene: 'くもの かよいじ・くうろの もん（クリア後）', bpm: '112', spoiler: true,
    desc: 'ふたつの 空を つなぐ 淡い 雲の 道。ハープと チェレスタの 8 分に 木の笛と 独奏バイオリン、ウィンドチャイムが きらめく。',
  },
  mh_yohaku: {
    c: 'mihate', cat: 'event', title: 'ちずに よはくを（ヨハクだんの テーマ）',
    scene: 'ヨハク団 登場・きりぶえの やぐら・トオミじま 本拠', bpm: '105',
    desc: 'しるべいしを 抜き 場所を 地図から 消す 一団。ミュートした ピッツィカート、低い フルート、全音音階の ビブラフォンに 底の かなしさ。',
  },
  mh_mystery: {
    c: 'mihate', cat: 'event', title: 'うしなわれた きろく（でんしょう・いせき）',
    scene: 'しずみ みはりとう・ふうじ しょこ・トオミじま・うつろいの いせき', bpm: '84', motif: true,
    desc: '古い 石碑と 遺跡、消えた 測量隊の 謎。チェレスタと オルゴールの 刻みに、オーボエが 調査の モチーフを 静かに 問いかける。',
  },
  mh_sad: {
    c: 'mihate', cat: 'event', title: 'わすれられた ばしょ（かなしい ばめん）',
    scene: '別れ・真実を 知る 静かな 場面', bpm: '68',
    desc: '打楽器を 置かず、ピアノ独奏と チェロ、ナイロン弦ギター、かすかな オルゴールだけで 綴る 心の こもった 旋律。',
  },
  mh_wild_battle: {
    c: 'mihate', cat: 'battle', title: 'たたかい！ やせいの モンスター（ミハテ）',
    scene: 'ミハテ地方 野生の モンスターとの 戦闘', bpm: '150',
    desc: '金管と フィドルの 速い 旋律に、和太鼓と ロックドラム、駆ける 弦が 重なる ミハテの 野生戦。',
  },
  mh_trainer_battle: {
    c: 'mihate', cat: 'battle', title: 'たたかい！ そくせんの トレーナー',
    scene: 'ミハテ地方 トレーナー戦・てあわせじょ', bpm: '150',
    desc: 'トランペットと 木の笛が かけあい、エレキギターと 和太鼓が 背中を 押す トレーナー戦。',
  },
  mh_rival_battle: {
    c: 'mihate', cat: 'battle', title: 'たたかい！ スミナワ ケイ',
    scene: 'ライバル ケイとの 勝負', bpm: '160',
    desc: '時計じかけのような シンコペーションの リフに、バイオリンと トランペットが すこし 切なく 誇り高い 旋律を 乗せる。',
  },
  mh_tag_battle: {
    c: 'mihate', cat: 'battle', title: 'ふたりなら だいじょうぶ！（タッグバトル）',
    scene: 'ハコベ・ケイと 組む タッグ戦', bpm: '160',
    desc: '木の笛と エレキギターが 旋律を かけあい ハモる、明るく 英雄的な タッグ戦。82.5 秒の 長尺ループ。',
  },
  mh_leader_battle: {
    c: 'mihate', cat: 'battle', title: 'たたかい！ しるべもり・しほうもり',
    scene: 'しるべもり 8 人・しほうもり 4 人との 勝負', bpm: '169', motif: true,
    desc: 'ホルンと トランペットが 調査の モチーフを 呼び声に 鳴らし、駆ける 和太鼓と フィドルが 試練の 熱気を 盛り上げる。',
  },
  mh_yohaku_battle: {
    c: 'mihate', cat: 'battle', title: 'たたかい！ ヨハクだん ぬりて',
    scene: 'ヨハク団 ぬりてとの 戦闘', bpm: '150',
    desc: 'にじむ シンセベースと ゆがんだ ギター、霧が 広がるような 不協和の 弦グリッサンド。ずるくて 少し ユーモラス。',
  },
  mh_admin_battle: {
    c: 'mihate', cat: 'battle', title: 'たたかい！ ヨハクだん かんぶ',
    scene: 'ボカシ・ニジミ・カスレとの 戦闘', bpm: '171',
    desc: '171 BPM の 休みのない 重い ビート。低い 金管と 鋭い バイオリン、オルガンと 全音音階ビブラフォンが 迫る 幹部戦。',
  },
  mh_usuzumi_battle: {
    c: 'mihate', cat: 'battle', title: 'たたかい！ だんちょう ウスズミ',
    scene: 'トオミじま 本拠 団長ウスズミ戦', bpm: '164', spoiler: true,
    desc: '独奏チェロと バイオリンの 嘆きの 旋律に 低い 金管と チェンバロの 刻みが 重なる、気品と 悲劇の 団長戦。',
  },
  mh_legend_battle: {
    c: 'mihate', cat: 'battle', title: 'たたかい！ いにしえの ぬし',
    scene: '霧の主 ヒトヨジマ・刻みの主 イシブミ・空路の門番 アマノセキ・ホシヨミ・遺跡の主', bpm: '156', spoiler: true,
    desc: '大きな 和太鼓の 合奏と 英雄的な 金管、オルガンと 声のない 合唱パッド、鋭い 竹の笛が 畏れを 描く 伝説戦。',
  },
  mh_kuga_battle: {
    c: 'mihate', cat: 'battle', title: 'さいしゅう しけん！ いんちょう クガ',
    scene: 'てんそくの とう 院長クガ戦', bpm: '162', motif: true, spoiler: true,
    desc: 'トランペットと ホルンが 調査の モチーフを 誇らしく 鳴らし、和太鼓と 弦が 旅の 集大成を 飾る 最終試験。',
  },
  mh_ending: {
    c: 'mihate', cat: 'event', title: 'よはくの ある ちず（ミハテ エンディング）',
    scene: 'ミハテ編 スタッフロール', bpm: '84', motif: true, whole: true, spoiler: true,
    desc: '木の笛の 調査の モチーフから 始まり、チェロと ハープ、全合奏の 大主題を 経て、再び 木の笛と D major の 和音へ 静かに 還る。',
  },

  // ── ソラツギ地方（体験版） ──
  title: {
    c: 'trial', cat: 'title', title: 'ソラツギ モンスターズ（タイトル）',
    scene: 'ソラツギ編 タイトル画面',
    desc: 'チップチューンと オーケストラが 混ざり合う、空へ つながる 冒険の テーマ。',
  },
  home: {
    c: 'trial', cat: 'town', title: 'さとやまの いえ',
    scene: 'さとやまの 村の 家',
    desc: '旅立ちの 朝を 迎える あたたかい 家の 曲。',
  },
  lab: {
    c: 'trial', cat: 'town', title: 'ツクモ けんきゅうじょ',
    scene: 'ツクモ博士の 研究所・アマツシマ 共同研究所',
    desc: 'モンスターと 遺跡の 研究が 進む、知的好奇心あふれる 研究所の テーマ。',
  },
  town: {
    c: 'trial', cat: 'town', title: 'さとやま・のどかな むら',
    scene: 'さとやまの 村・コモレビ村・カネヤマ町',
    desc: '里山と 森と 鉱山の 町に 流れる、親しみやすい 町の テーマ。',
  },
  city: {
    c: 'trial', cat: 'town', title: 'かぜの まち カザミ',
    scene: 'カザミ市',
    desc: '最初の 大きな 町 カザミ市に 流れる、さわやかで 活気ある 曲。',
  },
  port: {
    c: 'trial', cat: 'town', title: 'うみの みなと ミナト市',
    scene: 'ミナト市',
    desc: '海への 旅立ちを 予感させる 港町の テーマ。',
  },
  heal: {
    c: 'trial', cat: 'town', title: 'いこいの いえ',
    scene: 'ソラツギ各地の いこいのいえ',
    desc: '傷ついた モンスターを 休ませる、ほっと 一息つける 曲。',
  },
  shop: {
    c: 'trial', cat: 'town', title: 'よろずや',
    scene: 'ソラツギ各地の よろずや',
    desc: '旅の 道具を そろえる ときの 軽快な お店の 曲。',
  },
  route1: {
    c: 'trial', cat: 'field', title: 'たびだちの みち（1〜3ばんどうろ）',
    scene: '1ばん〜3ばんどうろ',
    desc: '最初の 1 匹と 歩き出す 明るい 街道の テーマ。',
  },
  route1_lyria: {
    c: 'trial', cat: 'field', title: 'たびだちの みち（べつアレンジ）',
    scene: 'サウンドトラック 収録（別バージョン）',
    desc: '1ばんどうろの 別テイク・アレンジ版。',
  },
  route2: {
    c: 'trial', cat: 'field', title: 'とおくの みちへ（4ばんどうろ）',
    scene: '4ばんどうろ',
    desc: '川を 越えて 港へ 向かう 中盤の 道の テーマ。',
  },
  forest: {
    c: 'trial', cat: 'field', title: 'ささやきの もり',
    scene: 'ささやきの もり',
    desc: '木漏れ日と 少し 不思議な 気配が 漂う 森の 曲。',
  },
  cave: {
    c: 'trial', cat: 'dungeon', title: 'カネヤマ こうどう',
    scene: 'カネヤマ こうどう',
    desc: '暗い 坑道と 遺跡の 石が 眠る 洞窟の 曲。',
  },
  sea: {
    c: 'trial', cat: 'field', title: 'あおいうみ（すいどう）',
    scene: '5ばん〜7ばんすいどう',
    desc: 'うしおボードで 島々を 巡る 広い 海原の テーマ。',
  },
  island: {
    c: 'trial', cat: 'town', title: 'しまの まち（シオサイ・ホムラ）',
    scene: 'シオサイ島・ホムラ島',
    desc: '潮風と 活気が 流れる 島々の 町の テーマ。',
  },
  volcano: {
    c: 'trial', cat: 'dungeon', title: 'ホムラ かざん',
    scene: 'ホムラ火山',
    desc: '溶岩と 熱気が うねる 火山地帯の 力強い 曲。',
  },
  snow: {
    c: 'trial', cat: 'field', title: 'ユキミ じま',
    scene: 'ユキミ島',
    desc: '白銀の 島に 静かに 降り積もる 雪の 曲。',
  },
  shrine: {
    c: 'trial', cat: 'town', title: 'こと ツキミヤ',
    scene: '古都ツキミヤ',
    desc: '古い 伝承と 社の 空気が 息づく 古都の テーマ。',
  },
  ruins: {
    c: 'trial', cat: 'dungeon', title: 'だいいせき',
    scene: '大遺跡',
    desc: '天の橋の 秘密が 眠る 荘厳な 古代遺跡の 曲。',
  },
  sky: {
    c: 'trial', cat: 'field', title: 'てんの はし・アマツシマ',
    scene: '天の橋・アマツシマ',
    desc: '雲の 上に 浮かぶ 島と 空の 橋に 響く、澄みわたる 曲。',
  },
  trial: {
    c: 'trial', cat: 'dungeon', title: 'しれんの やかた',
    scene: 'ソラツギ各地の 試練の 館',
    desc: '試練の ぬしへ 挑む 緊張感と 高揚感の ある 曲。',
  },
  tower: {
    c: 'trial', cat: 'dungeon', title: 'てんくうの とう',
    scene: '天空の 塔', spoiler: true,
    desc: '四天と 空の 王者が 待つ 頂への 塔の テーマ。',
  },
  facility: {
    c: 'trial', cat: 'dungeon', title: 'かざしるべの やかた',
    scene: 'かざしるべの やかた（バトル施設）',
    desc: '強敵との 連戦や ランク戦を 楽しむ バトル施設の テーマ。',
  },
  hq: {
    c: 'trial', cat: 'event', title: 'ヨイヤミだんの テーマ',
    scene: 'ヨイヤミ団 アジト・基地・目撃時',
    desc: '天の橋の 力を 狙う ヨイヤミ団の 暗躍を 描く 曲。',
  },
  rival: {
    c: 'trial', cat: 'event', title: 'おさななじみとの さいかい',
    scene: 'ライバル（カイ）登場時',
    desc: 'いつも 少し 先を 走る 幼なじみの 軽快な テーマ。',
  },
  wild_battle: {
    c: 'trial', cat: 'battle', title: 'たたかい！ やせいの モンスター（ソラツギ）',
    scene: 'ソラツギ地方 野生戦',
    desc: 'チップチューンと オーケストラが 駆ける ソラツギの 野生戦。',
  },
  trainer_battle: {
    c: 'trial', cat: 'battle', title: 'たたかい！ トレーナー（ソラツギ）',
    scene: 'ソラツギ地方 トレーナー戦',
    desc: '道中の トレーナーたちとの 熱い 勝負を 彩る 曲。',
  },
  rival_battle: {
    c: 'trial', cat: 'battle', title: 'たたかい！ おさななじみ',
    scene: 'ライバル（カイ）との 勝負',
    desc: 'ライバルとの 真剣勝負に 流れる 疾走感あふれる 戦闘曲。',
  },
  leader_battle: {
    c: 'trial', cat: 'battle', title: 'たたかい！ しれんの ぬし・してん',
    scene: '試練の ぬし 8 人・四天 4 人・施設あるじ ミカゼ戦',
    desc: '証を かけた 試練の ぬしや 四天との 堂々たる 戦闘曲。',
  },
  villain_battle: {
    c: 'trial', cat: 'battle', title: 'たたかい！ ヨイヤミだん',
    scene: 'ヨイヤミ団 したっぱ・幹部・首領ユウナギ戦',
    desc: 'ヨイヤミ団との 緊迫した 戦いを 盛り上げる 戦闘曲。',
  },
  legend_battle: {
    c: 'trial', cat: 'battle', title: 'たたかい！ でんせつの モンスター',
    scene: 'アマカケル・ツチノミヤ・カケハシ戦', spoiler: true,
    desc: '空と 大地と 橋を 司る 伝説との 壮大な 戦闘曲。',
  },
  champion_battle: {
    c: 'trial', cat: 'battle', title: 'たたかい！ そらの おうじゃ',
    scene: '空の王者 ソラネ戦・クリア後 そらの おうじゃ戦・ランク戦', spoiler: true,
    desc: '天空の 塔の 頂で 響く、すべてを 出し切る 決戦の テーマ。',
  },
  ending: {
    c: 'trial', cat: 'event', title: 'ソラツギの むこうへ（ソラツギ エンディング）',
    scene: 'ソラツギ編 スタッフロール', whole: true, spoiler: true,
    desc: '旅の 思い出を 振り返る ソラツギ編の エンディング。',
  },
};

const AMB_META: Record<string, { title: string; scene: string; desc: string }> = {
  waves_shore: { title: 'はまべの なみおと', scene: 'ニイハリむら・しおかぜみち・モトイの みなと', desc: 'ひきしお・みちしおの 浜辺に 打ち寄せる 波の 音。' },
  wind_plains: { title: 'そうげんの かぜ', scene: 'ハテナシの はら・ワダチむら・あまのふち', desc: '高い 草を 揺らす 草原の 風と 突風の 息づき。強風の 日は 大きくなる。' },
  night_insects: { title: 'よるの むしの こえ', scene: '夜の 屋外（ハテナシ・ニイハリ・測線）', desc: '草むらに 響く こおろぎたちの 夜の 合唱。' },
  campfire: { title: 'たきびの おと', scene: 'ワダチむらの 夜の たき火', desc: '薪が ぱちぱちと はぜる あたたかい 炎の 音。' },
  rain_light: { title: 'こさめの おと', scene: '雨の 日の 屋外', desc: '葉や 地面に 落ちる 細かい 雨と 水たまりの しずく。' },
  cave_drips: { title: 'どうくつの しずく', scene: 'ソコゾラの ほら・ほしぞこの ほら・ちていこ', desc: '広い 空洞に こだまする 水滴と かすかな 結晶の 響き。' },
};

const JINGLES: JingleRow[] = [
  { id: 'victory', title: 'やせいに かった！', when: '野生の モンスターとの 勝負に 勝ったとき' },
  { id: 'trainerVictory', title: 'トレーナーに かった！', when: 'トレーナーや ボスとの 勝負に 勝ったとき' },
  { id: 'catch', title: 'つかまえた！', when: 'モンスターを カプセルで つかまえたとき' },
  { id: 'levelup', title: 'レベルアップ', when: 'モンスターの レベルが 上がったとき' },
  { id: 'evolve', title: 'しんか おめでとう！', when: 'モンスターが 進化したとき' },
  { id: 'badge', title: 'あかしを てにいれた！', when: 'しるべもり・しれんの ぬしから 証を もらったとき' },
  { id: 'item', title: 'どうぐを ひろった！', when: '道具や わざの まきものを 手に入れたとき' },
  { id: 'heal', title: 'げんきに なった！', when: 'いこいのいえや 家で 休んで 回復したとき' },
  { id: 'save', title: 'レポートを かいた', when: 'レポート（セーブ）を 書き終えたとき' },
];

const MUSIC_NOTES: { title: string; text: string[] }[] = [
  {
    title: 'ミハテの あいことば「ちょうさの モチーフ」',
    text: [
      'ミハテ地方の 大事な 曲には、「ド・レ・ソ・ラ・高いド」（1・2・5・6・高い1）と 問いかけるように 上がる 5 音の モチーフが 織りこまれて います。',
      'タイトル画面（木の笛）・おばあちゃんの 家（リコーダー）・測図院（オーボエ → ホルン）・伝承や 遺跡（オーボエ）・しるべ守戦（金管）・天測の 塔（ホルン）・院長クガ戦（トランペットと ホルン）、そして エンディングで 旅の 終わりを 締めくくります。',
    ],
  },
  {
    title: 'ソラツギと ミハテの 音色の ちがい',
    text: [
      'ソラツギ地方（体験版）は「チップチューンと オーケストラの 混ざり合い」が 軸。ミハテ地方（本編）は 木の笛・アコースティックギター・フィドル・和太鼓・グラスハーモニカなど「生楽器の 手ざわり」を 前に 出し、チップチューンは かすかな きらめきだけに 抑えています。',
    ],
  },
  {
    title: 'ひると よるの アレンジ・シームレス ループ',
    text: [
      'ニイハリ・モトイ・ワダチ・ヨツツジ・イサゴ・ネユキ・ノロシ・ミシラズの 8 曲は、昼の 曲と 同じ 旋律・同じ テンポ・同じ ループ長で 楽器バランスを 静かに 混ぜ直した 夜アレンジを 用意。ハテナシの はらは 昼と 同じ 調と テンポで 編成から 変えた 夜の 曲です。',
      'この サウンドトラックの プレイヤーも、ゲーム本編と 同じ Web Audio の loopStart / loopEnd を 使って、イントロから ループ区間へ 継ぎ目なく くり返し 再生します。',
    ],
  },
];

function readAudioJson(fs: FsLike, file: string): { loopStart: number; loopEnd: number; loopMode?: string } | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

export function collectMusic(root: string, campaigns: { mihate: CampaignDef; soratsugi: CampaignDef }, fs: FsLike): MusicData {
  // 1) マップ・トレーナーから どの 曲が どこで 鳴るかを 集める
  const mapUse = new Map<string, Set<string>>();
  const trUse = new Map<string, Set<string>>();
  const ambUse = new Map<string, Set<string>>();
  const addMap = (bgm: string | undefined, mapId: string) => {
    if (!bgm) return;
    if (!mapUse.has(bgm)) mapUse.set(bgm, new Set());
    mapUse.get(bgm)!.add(mapId);
  };
  const addTr = (bgm: string | undefined, trId: string) => {
    if (!bgm) return;
    if (!trUse.has(bgm)) trUse.set(bgm, new Set());
    trUse.get(bgm)!.add(trId);
  };
  for (const camp of [campaigns.mihate, campaigns.soratsugi]) {
    for (const m of camp.maps) {
      addMap(m.bgm, m.id);
      addMap(m.bgmNight, m.id);
      for (const a of ambienceIdsOf(m)) {
        if (!ambUse.has(a)) ambUse.set(a, new Set());
        ambUse.get(a)!.add(m.id);
      }
    }
    for (const t of Object.values(camp.trainers)) {
      // 重複する _b / _c バリアントは _a だけ代表にして見やすくする
      if (/_[bc]$/.test(t.id)) continue;
      addTr(t.bgm, t.id);
      addTr(t.eyeBgm, t.id);
    }
  }

  const base = root.replace(/\/$/, '');
  const bgmDir = `${base}/public/audio/bgm`;
  const ambDir = `${base}/public/audio/amb`;
  const tracks: TrackRow[] = [];

  const pushBgm = (id: string) => {
    const m4a = `${bgmDir}/${id}.m4a`;
    const js = `${bgmDir}/${id}.json`;
    if (!fs.existsSync(m4a)) return;
    const meta = BGM_META[id];
    const info = readAudioJson(fs, js);
    const kb = Math.round(fs.statSync(m4a).size / 1024);
    const loopStart = Math.round((info?.loopStart ?? 0) * 100) / 100;
    const loopEnd = Math.round((info?.loopEnd ?? 0) * 100) / 100;
    const whole = meta?.whole || info?.loopMode === 'whole';
    const isMh = id.startsWith('mh_');
    tracks.push({
      id,
      kind: 'bgm',
      c: meta?.c ?? (isMh ? 'mihate' : 'trial'),
      cat: meta?.cat ?? (id.includes('battle') ? 'battle' : id.endsWith('_night') ? 'night' : 'field'),
      title: meta?.title ?? id,
      scene: meta?.scene ?? '',
      desc: meta?.desc ?? '',
      ...(meta?.bpm ? { bpm: meta.bpm } : {}),
      ...(meta?.motif ? { motif: true } : {}),
      ...(meta?.pair ? { pair: meta.pair } : {}),
      ...(whole ? { whole: true } : {}),
      ...(meta?.spoiler ? { spoiler: true } : {}),
      loopStart,
      loopEnd,
      kb,
      maps: [...(mapUse.get(id) ?? [])],
      trainers: [...(trUse.get(id) ?? [])].slice(0, 10),
    });
  };

  // BGM_META の 順に 並べて、もし メタ未登録の ファイルが 増えていたら 末尾へ
  const seen = new Set<string>();
  for (const id of Object.keys(BGM_META)) {
    seen.add(id);
    pushBgm(id);
  }
  if (fs.existsSync(bgmDir)) {
    for (const f of fs.readdirSync(bgmDir).sort()) {
      if (!f.endsWith('.m4a')) continue;
      const id = f.slice(0, -4);
      if (!seen.has(id)) pushBgm(id);
    }
  }

  // 環境音
  const ambOrder = [...Object.keys(AMB_META)];
  if (fs.existsSync(ambDir)) {
    for (const f of fs.readdirSync(ambDir).sort()) {
      if (!f.endsWith('.m4a')) continue;
      const id = f.slice(0, -4);
      if (!ambOrder.includes(id)) ambOrder.push(id);
    }
  }
  for (const id of ambOrder) {
    const m4a = `${ambDir}/${id}.m4a`;
    const js = `${ambDir}/${id}.json`;
    if (!fs.existsSync(m4a)) continue;
    const meta = AMB_META[id];
    const info = readAudioJson(fs, js);
    const kb = Math.round(fs.statSync(m4a).size / 1024);
    tracks.push({
      id,
      kind: 'amb',
      c: 'common',
      cat: 'amb',
      title: meta?.title ?? id,
      scene: meta?.scene ?? '',
      desc: meta?.desc ?? '',
      loopStart: Math.round((info?.loopStart ?? 0) * 100) / 100,
      loopEnd: Math.round((info?.loopEnd ?? 0) * 100) / 100,
      kb,
      maps: [...(ambUse.get(id) ?? [])],
      trainers: [],
    });
  }

  return { tracks, jingles: JINGLES, notes: MUSIC_NOTES };
}
