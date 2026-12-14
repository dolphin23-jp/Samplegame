# 本編（v2）物語の設計 — ミハテ地方

> 物語・人物・町ごとの話・依頼の骨組み・伝承と、P2 縦切りの台本。地理とマップは `docs/v2/WORLD.md`、全体の決定は `docs/v2/VISION.md`。
> イベントを書く人は、§0 の書きかたの決まりと §6 の「順番自由の書きかた」を守る。§11 の台本はそのまま `s.say()` に写せる形で書いてある。
> モンスターの名前はここでは書かない（MONSTERS.md の担当）。役の名前（【霧の主】など）と、台本の `{sp:...}` の仮の id で書く（§9）。

---

## 0. この文書の使いかた

### 0.1 会話の書きかた（体験版と同じ。本編で守ること）
- ゲームの中の言葉は **かなだけ**（ひらがな ＋ 名前と外来語のカタカナ）。漢字は使わない。
- **ことばの切れ目に半角スペース**（「つよい オーラを まとっている！」の形）。「、」「！」「？」のあとにも 1 つ空ける。
- **1 回の会話は 2 行まで**（`\n` で改行）。1 行は **22 文字くらいまで**（スペースも数える）。長くなったら会話を分ける。
- `{player}` は主人公の名前。ライバル 2 人（ケイ・ハコベ）は **名前が決まっている**（体験版の `{rival}` は使わない）。
- モンスターの名前は `{sp:<id>}`（体験版と同じ書き方）。§9 の仮の id を使い、MONSTERS.md で決まったら置きかえる。
- 主人公は **しゃべらない**（体験版と同じ）。返事は「はい／いいえ」と選択肢だけ。
- 人柄が出るように、短く、すこしおどけて、あたたかく。説明が長くなるときは、人に「ちょっと ながく なるよ」と言わせて分ける。

### 0.2 物語の柱（ひとことで）
測図院の見習い {player} は、ミハテ地方の白い地図を歩いて埋めていく。場所を「消して」まわるヨハク団とぶつかるうちに、100 年前の「空が裂けた日」を起こしたのは、英雄とされてきた昔の測図隊だったと知る。
地図は奪うための線か、迷わないための線か。{player} は霧（隠すもの）と刻み（とどめるもの）のあいだに **よはく（余白）のある地図** を描き、ふたつの空をつなぐ「雲の通い路」をひらく。

---

## 1. 主題と世界の歴史

### 1.1 主題：「地図にない島々」×「ふたつの空」
- **地図にない島々**：ミハテの北の霧の海には、時間と霧で現れたり消えたりする島々がある。地図に描けば人が来る。人が来れば守れることも、壊れることもある。
- **ふたつの空**：ミハテの空と、雲のずっと向こうのソラツギの空。むかしは 1 本の道（雲の通い路）で行き来できた。地底の町ソコゾラの結晶の天井（「底の空」）と、霧の海が映す空が、この主題を小さく くり返す。
- **しるべ（標）**：場所を地図につなぎとめる印。しるべいしは【刻みの主】の力のかけらで、霧に負けない。
- **よはく（余白）**：地図にあえて描かないところ。ヨハク団は「余白を取りもどせ」と言い、主人公は最後に「余白にも意味を書く」地図を描く。

### 1.2 わらべうた（地方じゅうで歌われる。物語のあちこちで出す）
```
そらは ふたつ、 みちは ひとつ。
きりが かくし、 きざみが とめる。
とめすぎ たらば そらが さけ、
かくしすぎ たらば ひとが まよう。
```
（序章では 1〜2 行目だけが いしぶみ に残っている。3〜4 行目は旅のとちゅうで少しずつ見つかる伝承。§8）

### 1.3 年表

| とき | できごと | 知っている人 |
|---|---|---|
| 遠いむかし | ミハテとソラツギが雲の通い路でつながる。【霧の主】は動く島々を霧で包んで守り、【刻みの主】は大地を刻んでとどめる。ふたつの力はつりあっていた | 伝承だけ |
| 約 200 年前 | 「はじまりの ちずかき」がミハテのはじめての地図を描く。動く島々のところは描かず、余白に「まだ みぬ もの の ため」と書いた | 天測の塔の いちばん上の伝承（最後の切れはし） |
| 約 100 年前 | **旧測図隊**（隊長 **スミナワ ハジメ**）が空の向こうの富と名誉を求めて空路を探す。【刻みの主】を「刻み杭」で縛り、霧の島々を杭で打ちとめ、【霧の主】を追いはらう。天測の塔で天測儀を使い、空の継ぎ目をこじあけた → **空が裂けた日**。嵐、大河の逆流、島がちぎれ、塔の上が砕けた。【霧の主】がもどり、裂けた空を霧で包んでふさいだ（霧は包帯）。【刻みの主】は塔の下で眠りについた | ハジメ本人 |
| その後 | ハジメは「霧の魔物が空を裂いた」と記録を書きかえ、英雄として原点石を据える。測図院が今の形になり、教えは「霧は 地図の 敵」。本当の記録は 2 代目の院長が「院の名誉のため」と **封じ書庫** に封じた | 封じ書庫の番人だけ |
| 約 50 年前 | イト（主人公の祖母）と ウスズミ が測図院の見習いどうし。親友 | — |
| 約 30 年前 | ウスズミが封じ書庫の番人になり、真実を読む。イトは見習いをやめてニイハリの開拓へ | ウスズミ |
| 約 20 年前 | クガが院長になる。封じ書庫の封は「開けない」と決める（読めば院が崩れると恐れた） | — |
| 約 15 年前 | ウスズミが院を去り **ヨハク団** をつくる。「地図に載れば人が来る。人が来れば奪う」 | — |
| 約 10 年前 | カスレが団に入る。ヨハク団が **トオミじま**（天測の塔へ渡る島）を霧で消す。最終試験が止まり、四方守 4 人は塔に取り残される | — |
| 3 年前 | スミナワ家の蔵で、ハジメの「裏日誌」の 1 ページを見つけたツヅリ（ケイの姉、当時 16）が家を出て、ヨハク団の「ボカシ」になる | ツヅリ |
| いま | {player} が測図院の見習いになる | — |

### 1.4 世界の決まり（イベントを書く人が守ること）
- **しるべいし／しるべぐい** があるかぎり、その場所は霧に負けない。抜かれると、そこから **まよい霧** が広がり、道が入口へもどされるようになる（＝地図から消える）。立て直せば霧は晴れる。
- **はりばこ**（おばあちゃんの方位磁針）は、まよい霧の中で正しい道を指す。じつは ウスズミ が若いころイトに贈ったもので、針の先に【霧の主】のうろこが仕込まれている（終章で分かる）。だから霧の中で道が分かり、ときどき「トオミじまの ほう」を指す。
- 証は「しるべ守がその区域の地図を認めた」しるし。しるべ守は区域の **親いし（おやいし）** を守る。区域のしるべいし 3 つにさわって「あらまし図」を作ってから試練に挑む。
- 霧の中にしかすめない生き物がいる（ハコベが気づく）。霧は悪いだけのものではない。

---

## 2. あらすじ

### 2.1 序章「しおの ひく あさ」（ニイハリむら）
- 暗い画面で わらべうた の語り。ナガメ博士の声で名前とむずかしさを決める。
- 朝。{player} の机に「測図院 見習い 合格」の手紙。はじめの仕事は「ニイハリの干潟の地図」。
- 家の前で隣のハコベ（生き物好き。ナガメの助手になった）と会う。浜の集会所に、測図院の舟で来たナガメと、もう 1 人の見習い **スミナワ ケイ**。壁の {player} の村の地図をケイが「ざっくりしてる」と言いながら、しおだまりの数が合っていることに驚く。
- 最初の 1 匹を選ぶ。ケイは {player} の苦手なタイプを取る。集会所の前でケイと勝負 1（負けても進む）。ケイは「院長に報告がある」と先にモトイへ。
- ひきしおの干潟で しるべぐい 3 本にさわる仕事。2 本目までは順調。3 本目は **抜かれていて**、そばの岩に白いペンキで「なかが からっぽの まる」。潮が満ちはじめ、ハコベと とびいし を伝って浜へ戻る（潮の入門）。
- ナガメに報告。しるべいしが抜かれると場所が霧に消えることを知る。モトイの入院式へ。
- おばあちゃんが「むかし ある ひとから もらった」はりばこを渡す。「きりの なかで まよったら その はりを みなさい」。
- しおかぜみちを北へ。白く塗りつぶされた立て札。おかの上から大河と河口の町モトイが見える。

### 2.2 第1幕「みなみの しろちず」（証 0 → 3）
- **モトイ**：原点石（「すべての ちずは ここから はじまる ― そくずたいちょう スミナワ ハジメ」）。測図院の 2 階で **入院式**。院長 **クガ** から見習いの腕章と やぶきりナタ。「8 つの区域の しるべ守 に地図を認めてもらえ。8 つそろえば天測の塔で最終試験」。ケイが「塔への道は霧の中」と言い、院長は 10 年前にトオミじまが消えたことを認める。ナガメが白い丸の印を報告し、院長が **ヨハク団** の名を出す。
- 3 つの区域（西アシナミ・東ハテナシ・南ベニガラ）は **好きな順に**。ケイは「いちばん けわしい 南から」と言って去る。ハコベはナガメと湿原へ。
- 各区域の流れ（どこも同じ形。§6）
  1. 町の困りごと（しるべ守が困りごとに巻きこまれていて、試練がまだ開かない）
  2. 区域を歩いて しるべいし 3 つ（あらまし図）
  3. **ヨハク団の できごと**：ぬりて 2 人がしるべいしを抜き、霧のランタンで霧を広げている。はりばこで霧を抜けて勝負。**その幕で最初の できごと** ならハコベが駆けつけてタッグ戦。
  4. しるべいしを立て直す → 霧が晴れ、しるべ守が戻る → 試練 → 証
  5. 証の数で道具が届く（証 1：のりくら、証 2：うきぐ）
- **ケイ 2**：証 2 でモトイに入ると、おおはしの上でケイが待っている。ケイは「白い丸を家の蔵で見た気がする」と口をすべらせる。
- **第1幕の終わり**（証 3）：院長がモトイで報告会。公式の記録「空の大荒れ」と「霧は地図の敵」を話し、北の測量を許して しるべの すず を渡す。ハコベが「霧の中にしかいない子がいた」と言い、院長は黙る。

### 2.3 中盤「きえる わたし」（ヒトスジの わたし）
- 大河の渡し場の村。夕方、面をつけたヨハク団の幹部 **ボカシ** と、道化の幹部 **ニジミ** が向こう岸のしるべいしを抜く。向こう岸がまよい霧に消え、渡し舟も霧へ。村の古老が「むこうぎしの なまえが おもいだせない」と言い出す（場所が消えると記憶もうすれる、こわい場面）。
- 駆けつけたケイと **2 人で ボカシ・ニジミ とダブル**。勝つと 2 人は引く。去りぎわ、ボカシがケイを見て「…… おおきく なったね」とつぶやく。ケイは固まる。
- うきぐ と はりばこ で霧の川を渡り、向こう岸のしるべいしを立て直す。霧が晴れ、舟も戻る。ハコベは「霧の中で見た子が、晴れたら いなくなった」と気づく。
- ヨハク団が **人の住む場所** まで消しはじめたことに院は動揺する。北の高原へ。

### 2.4 第2幕「よつかどの いち」（証 3 → 6）
- **ヨツツジ**：四つ辻の市の町。測図院の分所。あずかりや。3 つの区域（西イサゴ・東ネユキ・南ソコゾラ）は好きな順に。各区域でヨハク団の **幹部** が動いている（第1幕より踏みこんだ目的）。
  - **イサゴの うみ**：ニジミが うもれた観測所で旧測図隊の **刻み杭** を掘り出している。「こんな もの が あるから、 また だれか が そら を ほしがる」と、砂の底へ捨てる気。刻み杭がなにかを、はじめて具体的に知る。
  - **ネユキの もり**：カスレが凍った湖で **きりぶえ**（霧の主を呼ぶ笛）を試す。夜のオーロラ（空路の方角を指すと言われる）が消える。カスレの過去：ふるさとの島が「見つかって」地図に載り、鉱山に掘りつくされて人が住めなくなった。
  - **ソコゾラ**：ボカシの一団が霧晶（きりしょう）を掘り、町の「底の空」が暗くなる。崩れに閉じこめられた子を、ボカシと主人公が 2 人で助ける。ボカシ「ひとを きずつけたい わけじゃ ない」。
  - 第2幕の 2 つめの できごとでハコベとタッグ戦（幹部 ＋ ぬりて）。
- **ケイ 3**（証 5、ヨツツジ）：ボカシが自分の名を知っていたことに揺れているケイ。勝負のあと「姉がいる。3 年前にいなくなった」と打ち明ける。
- 証 4 で いわわりづち と よじのぼりづな。証 6 で院長がヨツツジの分所に来て、北の峠を許す。ハコベが もぐりめん と かざうけの ほ を届ける。院長は「封じ書庫の封を、わたしは いちども 開けていない」とつぶやく。

### 2.5 第3幕「きりの むこう」（証 6 → 8）
- **ノロシ**：霧の海に面した崖の町。のろし台の火が霧の海に光の道をつくる。10 年前からトオミじまが消え、天測の塔は見えない。
- 2 つの区域（西ミシラズ・東あまのふち）は好きな順に。
  - **ミシラズの うみ／ミツケじま**：霧に隠れた島の村。ヨハク団が「見つからないように」守ってきた村で、村人は「見つけないで」と言う。けれど霧が濃くなりすぎて、子どもが家への道を忘れはじめている。ニジミの幻の迷路。しるべ守オトギと村の集まりで、ミツケを地図に **どう描くか** を選ぶ（§3.9 オトギ）。
  - **あまのふち／イタダキむら**：カスレが崖の上に **きりぶえの やぐら**（笛の音を霧の海じゅうに届ける塔）を建てている。うきいわ が流され、乗り手の子が取り残される。やぐら の半分をこわす。頂上から、霧の向こうに天測の塔の影が見える。
- **ツヅリの寝返り**（証 7、ノロシの夜）：のろし台でボカシと勝負。勝つと面を外す ― ケイの姉 **ツヅリ**。ハジメの **裏日誌の写し** を渡す：空が裂けた日を起こしたのは旧測図隊。ツヅリ「カスレは きりぶえ で 霧の主 を したがえる つもり。 そうしたら ミハテ じゅう が きりに きえる。 それは わたしたち の のぞみ じゃ ない」。駆けつけたケイが聞いてしまう。
- **ケイ 4**：「あたまを ひやしたい。 しょうぶ しろ」。勝負のあと、ケイはモトイへ院長を問いただしに行く。
- **封じ書庫**（証 8）：ハコベが「院長が呼んでる」と知らせに来る。モトイの地下で院長がケイ・ツヅリ・{player} の前で封を開ける。2 代目院長の封印記録と、旧測図隊の本当の報告。院長は頭を下げる。ナガメ「きりは きずを ふさぐ ほうたい だったんだ」。
- **霧の主の暴走**：そこへ知らせ。カスレが きりぶえ を吹き、怒った【霧の主】の霧がノロシを飲みこむ。のろし の火が消え、町の人が町の名前を思い出せなくなっていく。
- **きりの ね**：霧の海の真ん中。ハコベとタッグで **カスレ・ニジミ** と勝負。ニジミ「こんなの が みたかった わけじゃ ない」と笛から手を引く。ツヅリが きりぶえ をこわす。正気をなくした【霧の主】と戦う（つかまえられる）。静まった霧の主は、10 年包んでいたトオミじまの霧を自分からほどく。

### 2.6 終章「てんそくの とう」
- **トオミじま**：ノロシの北の岬から土手道が現れる。旧測図隊の遠見台がヨハク団の本拠。ぬりての中には道をあけてくれる者もいる（「ひとが まよう の は いやだった」）。追いつめられたカスレと最後の勝負。
- **ウスズミ**：本拠の上で団長と勝負。ウスズミはイトの親友だったこと、はりばこを贈ったのは自分だと明かす。「ちずに のれば ひとが くる。 ひとが くれば うばう。 わたし は それしか みて こなかった」。{player} のそくずちょう（ハコベの生き物の印、消えた島の「ときどき みえる」の書きこみ）を見て、ウスズミは杖を置く。天測儀がまだ空の継ぎ目を押さえていること、【刻みの主】が目を覚ませば空を永遠に閉じるか、また裂くかもしれないことを告げる。
- **天測の塔**：塔へ渡る土手道が出る。塔には 10 年取り残されていた **四方守** 4 人。院長も舟で着く。最終試験が 10 年ぶりにひらかれる。
  - 塔の入口で **ケイ 5**：「ぼくは うそ の ない ちず を かく。 スミナワ の なまえ で」。
  - 四方守（東・南・西・北）→ 院長クガ。{player} は正式な **そくずし（測図師）** になる。
- **刻みの主**：塔のいちばん上で天測儀が鳴り、塔の下から【刻みの主】が目を覚ます。100 年前に縛られた怒りと、空を閉じようとする力。戦う（つかまえられる）。
- 静まった空の継ぎ目に、{player} は最後のしるべいし ― 「よはくの しるべ」（動くものを動くまま印す石）を置く。霧と刻みがつりあい、空に淡い雲の道 **雲の通い路** が浮かぶ。

### 2.7 エンディング
- スタッフロールの絵：ニイハリの干潟でイトとウスズミが 50 年ぶりに並ぶ／モトイで院長が封じ書庫を開き、院の教えを「ちずは まよわない ための もの」に改める／ヨハク団は **霧守（きりもり）** として院に迎えられ、「描かない場所」を決める役になる／ケイとツヅリがスミナワ ちずてんで家の地図を描き直す／ハコベの「いきもの ちず」が院に貼られる／地図の上のミツケじまが点線で「ときどき みえる」。
- 最後はモトイの見習い寮の部屋。机の上の、余白のある地図。

### 2.8 クリア後「ふたつの そら」
- 院長から **くうろの ゆるしぶみ**。天測の塔の上から雲の通い路へ。【空路の門番】の試し（勝負とつかまえる）。
- **数年後のソラツギ地方**（体験版の地方。名前は体験版のものを使ってよい）
  - アマツシマに雲の通い路が降りる「そらの みなと」ができ、天の橋は人の行き来する道になっている。
  - ツクモ博士（体験版の博士）は、ナガメと何年も手紙をやりとりしていた「空の生き物」仲間。アマツシマに共同の研究所。ミハテから来た {player} を迎える。
  - 体験版の主人公は「そらの おうじゃ」。体験版のセーブがあれば、その名前と手持ちで現れる特別な勝負（なければ初期名と決めた手持ち）。
  - 体験版のおさななじみは しれんの ぬし の 1 人になっている（体験版のセーブがあれば名前を読む）。
  - ヨイヤミ団の首領だった人は、大遺跡の修復と案内の仕事をしている。
  - バトル施設には「ミハテの ルール」の部屋が増える。ミハテのモンスターがソラツギの一部の場所に渡ってきている。
- ミシラズの うつろいじま に **うつろいの いせき**（入るたびに形が変わる）。
- しるべ守の本気の再戦、四方守と院長の再戦、ケイとの毎週の勝負（スミナワ ちずてん）、霧守になったウスズミの依頼、ニジミのなぞなぞ。

---

## 3. 人物

### 3.1 主な人物

| 人物 | 役 | 年 | ひとこと |
|---|---|---|---|
| {player}（初期名 **ミチ**） | 主人公。測図院の見習い | 12 | ニイハリで育った、地図を描くのが好きな子 |
| ナガメ | 測図院 いきもの班の博士。最初の 1 匹をくれる | 40 | 鉛筆を髪にさした、いつも泥だらけの学者 |
| クガ | 測図院長。最後の試験官 | 66 | きびしく静か。封じ書庫を開けなかった後悔 |
| スミナワ ケイ | 競うライバル。名のある地図屋の子 | 13 | 正確で負けずぎらい。家の名に縛られている |
| ハコベ | 支えるライバル。ニイハリの生き物好き。ナガメの助手 | 12 | 元気で泥だらけ。タッグ戦の相方 |
| イト | 主人公の祖母 | 70 | もと測図院の見習い。はりばこをくれる |
| フセン | 測図院の受付。依頼板の係 | 24 | ていねいで、付箋をいつも持っている |
| しるべ守 8 人 | 試練の主 | — | §3.9 |
| 四方守 4 人 | 最終試験 | — | §3.10 |
| ウスズミ | ヨハク団の団長 | 69 | もと封じ書庫の番人。イトの親友 |
| カスレ | ヨハク団の幹部（強硬派） | 52 | ふるさとの島を地図に奪われた |
| ニジミ | ヨハク団の幹部（道化） | 22 | 楽しいことが好き。だれも知らない場所が好き |
| ボカシ（＝ツヅリ） | ヨハク団の幹部。寝返る | 19 | 面の幹部。ケイの姉 |

### 3.2 主人公 {player}（初期名 ミチ）
- ニイハリむらの子。両親は沖の漁場の仕事で留守がちで、祖母イトと暮らす。村じゅうの しおだまり に名前をつけた地図を描いている。
- しゃべらない。反応は選択肢と、まわりの人の言葉で描く（「{player}は うなずいた」）。
- **顔絵の表情（6）**：ふつう／にっこり／びっくり／きりっ（決意）／しんぱい／わらう
- **Art direction (EN)**: A 12-year-old apprentice surveyor, gender-neutral-leaning design. Short dark hair under a wide-brim canvas field hat with a small brass compass pin. Navy field jacket with many pockets over a cream shirt, rolled-up shorts, sturdy boots, a leather satchel with rolled maps sticking out, and an armband showing the institute crest (a compass rose with a dot at its center). Cute, round-eyed, readable silhouette.

### 3.3 ナガメ博士
- 測図院の「いきもの班」の長。地図に生き物の すみか を描きこむ研究をしている。体験版のツクモ博士と長く文通している（クリア後の伏線）。
- 明るくそそっかしい。話が脱線する。フィールドに出ると何日も帰らない。ハコベの才能を見ぬいて助手にした。
- 物語での役：最初の 1 匹・図鑑・そくずちょう。第3幕で「霧は包帯」と気づく。
- **表情（6）**：にっこり／わくわく（目がきらきら）／かんがえる（鉛筆をかむ）／しんぱい／まじめ／てれわらい
- **Art direction (EN)**: A woman around 40, field biologist. Messy chestnut hair in a loose bun with two pencils stuck in it, round glasses pushed up on her head, freckles, a long khaki field coat with mud on the hem, rubber boots, a thick sketchbook under one arm. Warm, energetic, slightly scatterbrained.

### 3.4 院長クガ
- 測図院の長。若いころは大地を歩きつくした名測図師。「ちずは あるいた ものに こたえる」。
- 封じ書庫の封を開けない、と 20 年前に決めた。「よめば いんが くずれる」と恐れた弱さを、第3幕で認めて謝る。
- 手持ちは大地とドラゴンが中心。最終試験の最後の相手。
- **表情（6）**：きびしい／すこし ほほえむ／くるしむ／おこる／くやむ（目をふせる）／みとめる（誇らしい）
- **Art direction (EN)**: A tall man in his mid-60s with a short white beard and deep-set stern eyes. Dark green long coat with brass instruments (a sextant, a chain measure) on a belt, carrying a tall wooden measuring staff with painted marks. Dignified, weathered, quietly powerful.

### 3.5 スミナワ ケイ（競うライバル）
- ミハテのはじめての地図を描いた（とされる）スミナワ家の子。モトイの「スミナワ ちずてん」の跡取り。正確さに誇りを持ち、早口で理屈っぽい。負けずぎらい。
- 3 年前に姉ツヅリがいなくなり、「家の名を守るのは ぼくだけ」と思いつめている。
- 最初の 1 匹は {player} の苦手なタイプ（くさ → ほのお、ほのお → みず、みず → くさ）。
- 弧：自慢の祖先 → 白い丸への既視感 → 姉の声 → 裏日誌の真実で崩れる → 「うそのない地図をスミナワの名で描く」と立ち直る。
- 勝負：序章（Lv 5）／証 2（モトイ）／証 5（ヨツツジ）／証 7（ノロシ、寝返りの直後）／天測の塔の入口／クリア後は毎週。
- **表情（6）**：すまし顔（得意）／むっ（いらだち）／きりっ（決意）／がくぜん／かなしい／ちいさく わらう
- **Art direction (EN)**: A 13-year-old boy with neat dark-blue hair parted to one side and sharp narrow eyes. High-collared white shirt under a short navy capelet bearing his family crest (a straight ink line with a plumb weight), dark trousers, polished boots, a brass ruler-stylus tucked in his belt. Anime-cool, proud posture, hands often on hips or crossed.

### 3.6 ハコベ（支えるライバル）
- ニイハリの {player} の隣の家の子。しおだまりで拾った小さな生き物（`{sp:hakobe_partner}`）が相棒。虫めがねを首にかけ、いつもひざが泥だらけ。
- ナガメの助手になり、各地の生き物を調べる。**道具を届ける役**（名前のとおり「はこべ」）と **タッグ戦の相方**。
- 弧：霧の中にしか いない子に気づく（第1幕）→ 消された場所で生き物が増えていると記録（第2幕）→ 霧の主を「こわい もの」ではなく「まもる もの」と言い切る（第3幕）→ 院の いきもの ちず の作り手に。
- 相棒は第2幕のタッグ戦のあとに進化する。
- **表情（6）**：にかっ（満面の笑み）／びっくり／ぷくー（すねる）／しんぱい／きらきら（夢中）／きりっ
- **Art direction (EN)**: A 12-year-old girl with freckles and messy short green-brown hair held by a leaf-shaped clip. Oversized magnifying glass on a cord around her neck, faded overalls with muddy knees, bright yellow rain boots, a little specimen jar clipped to her strap. Cute, sunny, always mid-motion.

### 3.7 おばあちゃん イト
- {player} の祖母。ニイハリの開拓の初めの 1 人で、村の最初の地図を描いた。若いころ測図院の見習いだった（壁の写真と灯り番の話で分かる）。
- ウスズミの親友。ウスズミがヨハク団をつくったことを、うすうす知っている。
- 回復役（体験版の おかあさんの役）。連続依頼「はりばこの なぞ」の依頼主。
- **表情（5）**：やさしく ほほえむ／わらう／まじめ／なつかしむ／しんぱい
- **Art direction (EN)**: A small woman around 70 with white hair in a neat bun, kind crinkled eyes, a faded indigo fisherman's apron over a simple kimono-style top. Old institute armband hanging on a nail behind her in some shots. Gentle and sharp at once.

### 3.8 そのほかの人
| 人 | 場所 | 役 |
|---|---|---|
| フセン | モトイ測図院 1 階 | 受付・依頼板。「つぎの めあて」の説明。いつも付箋だらけ |
| ケイの おかあさん | スミナワ ちずてん | ツヅリの部屋の鍵。連続依頼「ケイの わすれもの」 |
| タビ | ハテナシ | ワダチの若い乗り手（14）。かぜみちを教える |
| コマ | ワダチ | アブミの息子（8）。試練の案内係 |
| くらやの じいさん | ワダチ | 鞍屋。のりくらを作る |
| むらおさ | ニイハリ | 村の長 |
| ともしびもり | ニイハリ | 灯り番の老人。イトの昔を知る |
| みならいの せんぱい | しおかぜみち・モトイ | 見習い 2 年目、証 0。いつも先を越される |
| さがしもの ずき | 各ハブ | 隠し道具のなぞなぞ |

### 3.9 しるべ守 8 人

> 手持ちは「段階」ごとの **考え方** だけ書く（型は `b()` で別に書く）。段階＝挑んだときの証の数。第1幕の主は段階 0〜2、第2幕は 3〜5、第3幕は 6〜7 だけを書けばよい（VISION §3）。クリア後は全員「本気」（6 匹、Lv 75〜80）。

#### ヒシ（どく）— タカユカむら
| 項目 | 内容 |
|---|---|
| 年・見た目 | 31 歳の女性。村の薬師。黒い長い髪をひとつに編み、緑の前かけ、腰に薬びん。眠そうな目 |
| 人柄 | 落ちついていて、乾いた冗談を言う。「どくと くすりは つかいかた ひとつ」。もと測図院の見習いで、霧で相棒を見失った事故のあと院をやめた（相棒は戻った）。霧のこわさを知っている |
| 町の困りごと | ヨハク団が湿原の「しおみばしら」のしるべいしを抜き、潮見の目盛りが狂った。漁師が干潟に取り残され、よどんだ水路でどくの生き物が増えて熱を出す人が出ている |
| 寄り道の話「にがい くすり」（約 45 分） | 1. ヒシの頼みで 3 つの薬草（ひきしおの泥の草、みちしおの葦の花、夜に光るこけ）を集める ― 潮と時間を覚える。2. 霧の中州に取り残された漁師の子をはりばこで助ける。3. しおみばしらでヨハク団（できごと）。4. 熱の人に薬。水路にふえたどくの生き物を、ハコベの案で別の池へうつす。→ 試練が開く |
| 手持ちの段階 | 段階 0（2 匹・エース 14）：小さなどくと泥の生き物。どく状態でじわじわ。／段階 1（3 匹・22）：場に毒を撒く技と、自分を治すささえ役を足す。／段階 2（4 匹・29）：雨をよぶ役 ＋ どく と みず のエース（湿原の主のような大きな生き物） |
| 口ぐせ | 「あら、 にがかった？ よく きく しょうこ よ」 |
| 証・技 | ひしの あかし／どくの わざの まきもの |
| 表情（4） | ねむそう（ふつう）／うすく わらう／あきれ顔／しんけん |
| Art direction (EN) | A 31-year-old village apothecary. Long black hair in a single braid, sleepy half-lidded eyes, a green work apron with many small potion vials on the belt, rolled sleeves, a reed hat hanging on her back. Calm, dry, quietly cool. |

#### アブミ（ノーマル）— ワダチむら ★P2
| 項目 | 内容 |
|---|---|
| 年・見た目 | 42 歳の女性。隊商の長。日に焼けた肌、太い腕、赤いバンダナ、鞍の飾りのついたベスト |
| 人柄 | 声が大きく、よく笑う、面倒見のいい肝っ玉かあさん。子どもと群れを守るためなら夜の霧にも飛びこむ。書類は苦手。息子コマ |
| 町の困りごと | ひとつ岩から夜ごと霧が広がり、群れの子 3 匹がはぐれた。隊商が出られない。アブミは子をさがしに霧へ入ったきり |
| 寄り道の話「はぐれた むれ」（約 60 分。縦切りの本筋） | 1. くらやの じいさん の頼み。2. 風の門・いしの わ で はぐれた子を見つける（かぜみち）。3. ひとつ岩の霧（はりばこ）でヨハク団。4. しるべいしを立て直し、霧が晴れてアブミが 3 匹めの子と現れる。5. あらまし図 → 試練 |
| 手持ちの段階 | 段階 0（2 匹・14）：群れの子と、がっしりしたノーマル。最初のターンにひるませる技と体当たり。／段階 1（3 匹・22）：味方をはげます役を足す。能力を上げてから押す。／段階 2（4 匹・29）：エースは群れの長の姿。味方が倒れるほど強くなる（特性の案）。 |
| 口ぐせ | 「まいにちの ちからが いちばん つよいんだよ！」 |
| 証・技 | わだちの あかし／ノーマルの わざの まきもの（だれでも使える技） |
| 表情（5） | 大わらい／にかっ／おこる（大声）／しんぱい／みとめる（腕組み） |
| Art direction (EN) | A sturdy 42-year-old caravan chief with sun-tanned skin, strong arms and a hearty grin. Red bandana over wild auburn hair, a leather vest decorated with saddle studs and small brass bells, wide belt, riding boots, a coiled rope at her hip. Big, warm, motherly energy. |

#### ハニ（じめん）— ベニガラまち
| 項目 | 内容 |
|---|---|
| 年・見た目 | 16 歳の女の子。顔料の赤い粉がほおにつき、短いポニーテール、手袋なしの手、作業ズボン |
| 人柄 | 早口で負けずぎらい。崖を素手で登る。いつか空から谷を見たい。祖父べにじい（顔料の親方）とけんかばかり |
| 町の困りごと | 安全な道を示す赤い つみいし が倒され、がけくずれで坑道に鉱夫が閉じこめられた。べにじいは「よそものの たすけは いらん」 |
| 寄り道の話「べにの みちしるべ」（約 45 分） | 1. 谷じゅうの つみいし 5 つを立て直す（段差と内側の門）。2. 坑道の救助（ぬりて）。3. 坑道の奥で、ヨハク団が盗んだしるべいしと、旧測図隊の落書き「べにの インクで そらを かく」（伝承）。4. べにじいが {player} を認め、ハニの試練が開く |
| 手持ちの段階 | 段階 0（2 匹・14）：もぐらのような地面と、岩のよろいの子。／段階 1（3 匹・22）：まわり全体を打つ地面技と、浮いた相手への備え。／段階 2（4 匹・29）：砂の天気（砂あらし）で戦うチーム ＋ 地面のエース |
| 口ぐせ | 「てっぺんまで のぼった もん が かち！」 |
| 証・技 | べにの あかし／じめんの わざの まきもの |
| 表情（4） | にっ（強気）／むくれる／びっくり／てれる |
| Art direction (EN) | A wiry 16-year-old climber girl with a short high ponytail, red pigment dust smudged on her cheeks, bare chalky hands, cropped work jacket, rugged trousers with knee pads, climbing shoes. Energetic, competitive, always looks ready to scale something. |

#### ヤスリ（はがね）— フイゴ
| 項目 | 内容 |
|---|---|
| 年・見た目 | 24 歳の男性。羅針（コンパス）づくりの鍛冶。細いめがね、革の前かけ、ポケットに針がたくさん |
| 人柄 | ていねいで几帳面、声が小さい。正確さにこだわるあまり、とっさの判断が苦手。亡き師匠の言葉「はりは うそを つかない。 うそを つくのは よみかた だ」 |
| 町の困りごと | 砂漠を渡る隊商を導く町の「おおばり（大羅針）」が狂ってまわる。ニジミが観測所を掘り返したせいで砂鉄のあらしが起きている。夜はオアシスの水が砂に吸われる |
| 寄り道の話「まよいばり」（約 50 分） | 1. 夜の砂漠で すなてつの すじ をたどって砂鉄を集める。2. うもれた かんそくじょ（ニジミの できごと、刻み杭の話）。3. 観測所の奥の「ほんとうの きた」の磁石を持ち帰る。4. ヤスリと おおばり を合わせる（小さな謎） |
| 手持ちの段階 | 段階 3（4 匹・37）：かたい はがね の守り。／段階 4（4〜5 匹・44）：場に撒く技と、速さを入れかえる技。／段階 5（5 匹・51）：壁で守りながら、はがねのエースで押す |
| 口ぐせ | 「……すこし、 ずれて います ね」 |
| 証・技 | はりの あかし／はがねの わざの まきもの |
| 表情（4） | まじめ／こまる（汗）／ほっとする／めがねを光らせる |
| Art direction (EN) | A slim 24-year-old compass smith with neat ash-gray hair, thin round spectacles, a soot-marked leather apron over a desert-white shirt, many fine needles pinned to his chest pocket, a brass loupe on a chain. Soft-spoken, precise, slightly flustered. |

#### ザラメ（こおり）— シラカバむら
| 項目 | 内容 |
|---|---|
| 年・見た目 | 12 歳の女の子。白いもこもこの帽子、厚いミトン、氷つりの竿。無表情 |
| 人柄 | 口数が少なく、短い言葉で話す。祖父（先代のしるべ守）が病で倒れ、急に守を継いだ。自信がない。じつは甘いものが大好き |
| 町の困りごと | 夜のオーロラ（旅人に北を示す）が消えた。湖の氷が不自然に薄く、氷つりの人が落ちた |
| 寄り道の話「はじめての しるべもり」（約 45 分） | 1. ザラメと氷の厚さを調べる（滑る床の謎）。2. 湖でカスレの できごと（きりぶえの試し）。3. 晴れた夜、先代の小屋でオーロラの話（伝承）。4. ザラメが「やって みる」と試練を開く |
| 手持ちの段階 | 段階 3（4 匹・37）：ゆき の天気のチーム。／段階 4（5 匹・44）：ゆき ＋ 壁（オーロラの壁のような守り）。／段階 5（5 匹・51）：こおりの重いエース |
| 口ぐせ | 「……さむいの、 へいき」 |
| 証・技 | こおりあなの あかし／こおりの わざの まきもの |
| 表情（4） | むひょうじょう／ほんのり うれしい／ふあん／あまいもの を みた かお |
| Art direction (EN) | A small 12-year-old girl bundled in a fluffy white fur-trimmed hat and long mittens, cheeks pink from cold, expressionless big eyes, a short ice-fishing rod over her shoulder and a woven fish basket. Cute, solemn, quietly determined. |

#### ユメジ（エスパー）— ソコゾラ
| 項目 | 内容 |
|---|---|
| 年・見た目 | 35 歳の男性。地底の「星読み」。色つきのゴーグル、星図の模様の長い上着、ぼさぼさ頭 |
| 人柄 | ねむそうで、なぞなぞのような話し方。でも中身は実際的。結晶の天井の光で町の時間を読む |
| 町の困りごと | 天井の結晶（底の空）が暗くなり、町の人が昼と夜を分からなくなって眠れない。ボカシの一団が霧晶を掘っている |
| 寄り道の話「ほしの きえた まち」（約 50 分） | 1. 結晶の灯をともしてまわる（暗さの謎）。2. 夜、眠れない人たちの夢の話を聞く（夢の依頼）。3. ほしぞこの ほら でボカシの できごと（2 人で子を助ける）。4. 大結晶をよみがえらせる |
| 手持ちの段階 | 段階 3（4 匹・37）：眠らせる技とエスパー。／段階 4（5 匹・44）：遅いほうが先に動く場（部屋）を作る。／段階 5（5 匹・51）：エスパーのエース ＋ 先読みの守り |
| 口ぐせ | 「ほしは した にも ある。 みあげ かた しだい さ」 |
| 証・技 | ほしぞこの あかし／エスパーの わざの まきもの |
| 表情（4） | ねむそう／にやり／まじめ（ゴーグルを上げる）／おどろく |
| Art direction (EN) | A lanky 35-year-old underground star-reader with messy indigo hair, tinted brass goggles pushed up on his forehead, a long dark coat embroidered with constellation patterns that glow faintly, crystal pendants. Dreamy, mysterious, a little sleepy. |

#### オトギ（フェアリー）— ミツケじま
| 項目 | 内容 |
|---|---|
| 年・見た目 | 76 歳の女性。島の語り部。小さな体に大きな ショール、白い髪に貝の髪かざり、木の杖 |
| 人柄 | いたずら好きで、ほら話ばかり（でもだいたい本当）。霧の主の歌を守る。ウスズミの古い友で、ヨハク団の者をかくまうこともある |
| 町の困りごと | 村は「見つからない」ことで守られてきたが、霧が濃くなりすぎ、子どもが家への道を忘れはじめた。村人は地図に載るのもこわい |
| 寄り道の話「みつけて／みつけないで」（約 60 分） | 1. 霧の中で村を見つける（はりばこ）。2. 時の島をめぐり、なくした 3 つの歌（歌の石）を集める。3. ニジミの幻の迷路（できごと）。4. 村の集まりで、ミツケじまを地図に **どう描くか** を選ぶ：「ぜんぶ かく」「てんせんで『ときどき みえる』と かく」「かかない（よはく）」。選んだもので村の人の言葉とクリア後の依頼が少し変わる（物語の筋は変わらない） |
| 手持ちの段階 | 段階 6（5 匹・58）：フェアリーの壁と状態異常。／段階 7（6 匹・64）：霧の戦い方（命中を下げる・身をかわす）のフェアリー |
| 口ぐせ | 「むかし むかし…… と いっても、 きのうの はなし だけどね」 |
| 証・技 | おとぎの あかし／フェアリーの わざの まきもの |
| 表情（4） | にんまり／ないしょ話の顔／かなしむ／きっと見すえる |
| Art direction (EN) | A tiny 76-year-old island storyteller wrapped in a huge patterned shawl, white hair with seashell ornaments, twinkling eyes, a driftwood cane hung with small bells and ribbons. Mischievous grandmother with a fairytale aura. |

#### トウゲ（かくとう）— イタダキむら
| 項目 | 内容 |
|---|---|
| 年・見た目 | 33 歳の女性。山を走る人で、滑空の乗り手。短い髪、はちまき、ひざまでの脚絆、背中にたたんだ帆 |
| 人柄 | 明るく大声、うそがきらい、なんでも勝負にする。村の子どもに滑空を教える |
| 町の困りごと | うきいわ が流され、滑空の道が乱れる。カスレの やぐら が風を狂わせる。教え子が流れた うきいわ に取り残された |
| 寄り道の話「そらの はしり」（約 45 分） | 1. 滑空の練習コース。2. うきいわ を乗りついで教え子を助ける。3. きりぶえの やぐら（カスレの できごと）。4. 頂上で、霧の向こうの天測の塔を見る |
| 手持ちの段階 | 段階 6（5 匹・58）：先に動く技と、あとから強くなるかくとう。／段階 7（6 匹・64）：追い風をおこす仲間 ＋ かくとうの重いエース |
| 口ぐせ | 「はしって、 とんで、 なぐる！ それで ぜんぶ！」 |
| 証・技 | いただきの あかし／かくとうの わざの まきもの |
| 表情（4） | 大声で わらう／きあい／むすっ（うそを きいた）／なみだもろい |
| Art direction (EN) | An athletic 33-year-old mountain runner and glider pilot with short windswept hair, a red headband, wrapped forearms, knee-high leggings, a folded canvas glider wing strapped to her back. Bright, loud, heroic, anime-cool. |

### 3.10 四方守 と 院長（天測の塔）

10 年前にトオミじまが霧に消えてから、塔に取り残され、塔の灯を守ってきた 4 人。最終試験の試験官。手持ちは 5 匹・エース 72〜75（クリア後は 6 匹・82〜86）。

| 四方守 | タイプ | 年・人柄 | 部屋 | 戦い方 | 表情（4） | Art direction (EN) |
|---|---|---|---|---|---|---|
| **コチ**（東） | でんき | 20 歳の女性。朝の光の係。早口で元気、10 年ぶりの客に大はしゃぎ | 朝の光の床 | 雨とかみなりの組み合わせ、速さ | わらう／はしゃぐ／きあい／なみだ | A bright 20-year-old with short spiky golden hair, a high-collared sky-blue coat with lightning-shaped brass clasps, signal lantern at her hip. Sunrise energy. |
| **ヒザカリ**（南） | ほのお | 46 歳の男性。塔の料理番。あたたかい大男 | 日だまりの床 | ひざしの天気と炎 | にこにこ／ほこらしげ／きあい／しんみり | A burly 46-year-old with a big beard, rolled sleeves, a flame-orange sash, a giant ladle on his back like a weapon. Warm and jolly. |
| **イリヒ**（西） | ゴースト | 71 歳の女性。空が裂けた日の犠牲者の碑を守る。静か | 夕焼けのステンドグラス | だます技と身代わり | しずか／ほほえむ／かなしむ／するどい | A slender 71-year-old in a deep violet robe with sunset-colored embroidery, silver hair in a long low tail, holding a small memorial bell. Serene, eerie, kind. |
| **ホクシン**（北） | あく | 28 歳の男性。北の星で道を読む。真実にうすうす気づいていた | 星図の床と北の星 | 急所と相手の道具を落とす技、速さ | クール／にやり／まじめ／みとめる | A cool 28-year-old with long black hair tied back, a dark navy cloak lined with star charts, a polestar-shaped earring. Sharp, quiet, handsome. |
| **院長クガ** | じめん・ドラゴン中心 | §3.4 | いんちょうの ま | つりあいのとれた 6 匹。エースは大地を測る大きな生き物 | §3.4 | §3.4 |

- 実装（`src/world/mihate/tensoku/trainers.ts`）：コチ（エース `raiun` 72）・ヒザカリ（`okibi` 73）・イリヒ（`ichimatsu` 74）・ホクシン（`taniwatari` 75）。曲は `mh_leader_battle`（`mh_shiho_battle` は まだ）。院長 `mh_kuga_final`（エース `chisouryuu` 76、`mh_kuga_battle`）。顔・歩く絵・戦いの絵は `cast.ts` の `kochi` `hizakari` `irihi` `hokushin`。
- 4 人の しけん（しかけ）は WORLD.md §4.15。どれも 入った ところから とどき、まちがえても やりなおせる。

---

## 4. ヨハク団

### 4.1 団の考えと見た目
- **合言葉**：「ちずに よはくを」。
- **考え**：地図に載れば人が来る。人が来れば奪い、壊す（100 年前の旧測図隊も、カスレの島も）。だから描かれていない場所は描かれないままにしておくべきだ。
- **やり方**：しるべいしを抜き、**霧の ランタン**（霧晶を入れたランタン）で霧を広げて場所を消す。立て札を白く塗りつぶす。幹部カスレは **きりぶえ** で【霧の主】そのものを従えようとする。
- **灰色のところ**：消された場所では生き物が戻り（ハコベの記録）、ミツケじまは団に守られてきた。ぬりての多くは「だれも傷つけない」と信じて入った。けれど強硬派は人の住む場所まで消しはじめる。
- **内部の割れ目**：団長ウスズミ（隠すだけ）／カスレ（霧の主を従えて地方ごと霧に）／ニジミ（面白ければいい）／ボカシ（真実を知って入ったが、人を傷つけるのには反対）。
- **見た目**：白と灰の、絵の具の飛んだ作業着。背中に **なかが からっぽの しろい まる**（○）。刷毛とバケツ、霧のランタン。測図院の紋（真ん中に点のあるコンパス）と対になる。
- **肩書き**：ぬりて（下っぱ）、かんぶ（幹部）、だんちょう（団長）。

### 4.2 ウスズミ（団長）
- 69 歳の女性。もと封じ書庫の番人。イトの親友。若いころ、霧の主のうろこを針に仕込んだ はりばこ をイトに贈った。
- 静かで知的。悪人ではないが、「奪われる前に隠す」ことしか見えなくなっている。
- 終章で {player} の地図を見て負けを認め、霧守になる。
- 手持ち：霧と身を隠す戦い方。命中を下げ、身をかわし、天気（霧）を使う（戦闘の霧の天気を入れるかは仕組み担当と相談）。エース 70。
- **表情（6）**：しずか／かなしい／きびしい／かすかに ほほえむ／くるしむ／きめた かお
- **Art direction (EN)**: A tall 69-year-old woman with long silver-gray hair flowing loose, pale gray robes that fade at the hems like washed ink, a gauze veil over her shoulders, carrying a tall brush-staff with a white-tipped head. Elegant, sorrowful, imposing.

### 4.3 カスレ（幹部・強硬派）
- 52 歳の男性。もと船乗り。ふるさとの小島が「見つかって」地図に載り、鉱山に掘りつくされた。地図そのものを憎む。
- きりぶえで霧の主を従え、ミハテじゅうを霧で包むつもり。ネユキ（第2幕）、あまのふち（第3幕）、きりの ね、トオミの本拠で出る。
- 手持ち：霧の海の戦い方（みず・あく中心）。段階 3/4/5 で エース 36/43/50、段階 6/7 で 57/62、きりの ね 66、本拠 67。
- **表情（5）**：つめたい／いかり／あざける／なげき／がくぜん
- **Art direction (EN)**: A gaunt 52-year-old former sailor with a scarred jaw and hollow eyes, salt-and-pepper stubble, a long dark coat whose frayed hem looks like dry-brush strokes, a large curled foghorn instrument slung on his back. Bitter, dangerous, tragic.

### 4.4 ニジミ（幹部・道化）
- 22 歳の男性。にじんだ絵の具の模様を顔に描いた道化。楽しいことと、だれも知らない場所が好きなだけで、考えはうすい。
- 中盤、イサゴ（第2幕）、ミシラズ（第3幕）、きりの ね で出る。きりの ね で霧の主の苦しみを見て、団を抜ける。クリア後に なぞなぞ の依頼。
- 手持ち：幻とからめ手（どく・エスパー・あく）。
- **表情（5）**：にやにや／ウインク／ふくれる／びっくり／まじめ（めったにない）
- **Art direction (EN)**: A lanky 22-year-old showman with colorful bleeding-ink face paint, a battered top hat with a white hollow-circle emblem, a patchwork tailcoat splattered with paint, juggling little paint balls. Playful, theatrical, a bit unsettling.

### 4.5 ボカシ（幹部）＝ スミナワ ツヅリ
- 19 歳の女性。ケイの姉。3 年前に家の蔵で裏日誌の 1 ページを見つけ、祖先の罪を知って家を出た。ウスズミに拾われ、面をつけた幹部「ボカシ」になる。
- 人を傷つけることには反対で、ソコゾラでは子を助ける。中盤のダブル、ソコゾラ（第2幕）、ノロシの夜（第3幕、寝返り）で出る。寝返ったあとは主人公の側。
- 手持ち：スミナワ家の伝統の相棒（ケイのエースと同じ系統の別の姿の案）と、ぼかす戦い方。中盤 34、第2幕 段階 3/4/5 で 36/43/50、寝返りの勝負 63。
- **表情（面あり 2・面なし 4）**：面（ふつう）／面（たたかう）／素顔：さみしく ほほえむ／きめた かお／なみだ／ほっとする
- **Art direction (EN)**: A 19-year-old woman in a hooded ash-gray cloak, wearing a white paper half-mask painted with a blurred brush gradient. Unmasked: dark-blue hair like Kei's in a long ponytail, the same sharp eyes softened by sadness. Graceful, guarded.

### 4.6 ぬりて（下っぱ）
- 合言葉と刷毛のたとえで話す（「ぬりつぶせ！」「よはくに かえれ！」）。ちょっと間がぬけていて、根はまじめ。
- 第1幕は段階 0/1/2、第2幕は 3/4/5 で手持ちを変える。連れているのは絵の具やインクのような生き物と、霧の中の生き物（§9）。
- **Art direction (EN)**: Grunts in white-and-gray painter's smocks splattered with paint, white hollow circle on the back, cloth caps, buckets and wide brushes, small glowing fog-lanterns on their belts. Comical but earnest.

---

## 5. 出来事の流れとフラグ

> フラグはキャンペーン（ミハテ）のセーブに入る。コードでは `src/world/mihate/story.ts` の `MH_FLAGS` にまとめる。下の表の名前は snake_case の文字列。
> P2 の台本（§11）で足した細かいフラグと道具は §11.31 にまとめた。

### 5.1 序章
| # | できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|---|
| P1 | オープニング・名前・むずかしさ | `niihari_home_2f`（onEnter） | — | `mh_intro_done` |
| P2 | 合格の手紙を読む | `niihari_home_2f` の机 | — | `mh_letter_read` |
| P3 | ハコベと会う | `niihari`（家の前の trigger） | `mh_letter_read` | `mh_met_hakobe` |
| P4 | ナガメ・ケイ、最初の 1 匹 | `niihari_hall` | `mh_met_hakobe` | `mh_got_starter`、変数 `starter` |
| P5 | ケイと勝負 1（負けても進む） | `niihari`（集会所の前） | `mh_got_starter` | `mh_kei1_done` |
| P6 | 干潟のしるべぐい（西・東） | `niihari` の干潟 | `mh_kei1_done` | `mh_stake_w` `mh_stake_e` |
| P7 | 抜かれた杭と白い丸、潮が満ちる | 干潟の南 | 2 本 | `mh_stake_missing` |
| P8 | ナガメへの報告 | `niihari_hall` | `mh_stake_missing` | `mh_prologue_survey` |
| P9 | はりばこ | `niihari_home_1f` | `mh_prologue_survey` | `mh_got_compass` |
| P10 | 旅立ち（ハコベ） | `niihari` 北の出口 | `mh_got_compass` | `mh_left_village` |

### 5.2 第1幕
| # | できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|---|
| A1 | モトイに着く | `motoi`（南の入口） | — | `mh_arrived_motoi` |
| A2 | 入院式 | `motoi_institute_2f` | `mh_arrived_motoi` | `mh_initiated`（ナタ・腕章） |
| A3 | 依頼板の練習 | `motoi_institute_1f` | `mh_initiated` | `mh_quest_tutorial` |
| A4 | （区域ごと）困りごとを聞く | タカユカ／ワダチ／ベニガラ | `mh_initiated` | `mh_takayuka_asked` `mh_wadachi_asked` `mh_benigara_asked` |
| A5 | （区域ごと）しるべいし 3 つ | 各区域 | — | `mh_st_<区域>_1`〜`3` |
| A6 | （区域ごと）ヨハク団の できごと | しおみばしら／ひとつ岩／上のふち・坑道 | 区域の困りごと | `mh_inc_ashinami` `mh_inc_hatenashi` `mh_inc_benigara`、変数 `mh_yohaku_inc` +1 |
| A7 | 第1幕のタッグ戦 | A6 のうち最初のもの | `mh_yohaku_inc == 0` | `mh_tag1_done` |
| A8 | （区域ごと）しるべ守がもどる | 各区域 | A6 | `mh_hishi_back` `mh_abumi_back` `mh_hani_back` |
| A9 | （区域ごと）試練・証 | 試練の場 | A5 ＋ A8 | 証 `mb_hishi` `mb_wadachi` `mb_beni` |
| A10 | 道具の届け（証 1：のりくら、証 2：うきぐ） | 証をもらった町 | 証の数 | `mh_tool_norikura` `mh_tool_ukigu` |
| A11 | ケイ 2 | `motoi` おおはし | 証 2 で モトイに入る | `mh_kei2_done` |
| A12 | 第1幕の報告会（しるべの すず、北の許し） | `motoi_institute_2f` | 証 3 | `mh_act1_report`、`mh_tool_bell` |
| A-西1 | （アシナミ）霧の 中州の 子を つれもどす | `ashinami` 霧の 中州 | — （はりばこ） | `mh_as_child` |
| A-西2 | （アシナミ）水門を 内側から あける（ちかみち） | `ashinami` すいもん | — | `mh_as_suimon` |
| A-西3 | （アシナミ）試練の あと・道具の届け | `trial_takayuka` → `takayuka` 北の さく | 証 `mb_hishi` | `mh_trial_takayuka_done` → `mh_ty_delivered` |
| A-西4 | （アシナミ）ひがたみちを ぬけて ニイハリへ（よりみち。目あては とどけで おわり） | `sokusen3` 東の はし | — | `mh_as_south` |

ベニガラ（第1幕 南）の くわしい フラグ（`src/world/mihate/benigara/flags.ts`）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| すすきみちの がけくずれが ひらく | `sokusen5` 南の はし（作業員） | — | `mh_be_slide_open` |
| 崖を素手で登るハニ | `benigara_dani` 上のふち／西の入口 | はじめて | `mh_be_hani_seen` |
| べにじいの頼み（依頼 Q25） | `benigara`（ほしば） | — | `mh_benigara_asked` |
| 赤い つみいし 5 つ | 谷の 段 | — | `mh_be_cairn1`〜`5` → `mh_be_cairns_done`（めじるし） |
| 坑道の声 | `benigara_mine_1f` | — | `mh_be_mine_heard` |
| ぬりて（B1。ヨハク団 0 件目ならハコベとタッグ） | `benigara_mine_b1` | — | `mh_be_grunts_beaten` `mh_inc_benigara`（`mh_be_hakobe_mine` `mh_tag1_done`）、しるべいしを取り返す |
| がけくずれ（ハニと鉱夫を助ける） | `benigara_mine_b1` | `mh_be_grunts_beaten` | `mh_be_miners_saved` `mh_hani_back` |
| しるべいし 3 つ | 上のふち／谷底／いわだな | 1 は取り返した石 | `mh_st_benigara_1`〜`3` → `mh_be_survey` |
| 試練が ひらく | `benigara`（べにじい） | つみいし ＋ `mh_hani_back` ＋ `mh_st_benigara_1` | `mh_be_trial_open` |
| 試練 | `trial_benigara` | `mh_be_trial_open` ＋ `mh_be_survey` | `mh_be_trial_guide`、証 `mb_beni`、`mh_trial_benigara_done` |
| 道具の届け | `benigara` 試練の前の かいだん | `mh_trial_benigara_done` | `mh_be_delivered`（証の数で `mh_tool_norikura`／`mh_tool_ukigu`／`mh_act1_called`） |
| 雨の日の川床 | `benigara_dani`（入ったとき） | 雨・あらし | `mh_be_flood`（晴れて入りなおすと消える） |
| よじのぼりの す（依頼 Q27） | `benigara_dani` | Q27 受けている | `mh_be_nest_seen` |

### 5.3 中盤
| # | できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|---|
| M1 | 渡し場に着く。夕方、向こう岸が消える | `watashi` | `mh_act1_report` | `mh_watashi_vanish` |
| M2 | ケイと組んで ボカシ・ニジミ | `watashi` 船着き場 | M1 | `mh_vs_bokashi1` |
| M3 | 霧の川を渡り、しるべいしを立て直す | `hitosuji` 北岸 | M2 ＋ うきぐ | `mh_midpoint_done` |
| M4 | 高原のふちで院の伝令（北の区域の説明） | `sokusen7` | M3 | `mh_md_courier` |

中盤・ヨツツジの くわしい フラグ（`src/world/mihate/chuuban/flags.ts`。中盤は `mh_md_`、ヨツツジは `mh_yo_`）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| ケイ 2（おおはしの 両はしで はじまる） | `motoi` | 証 2 | `mh_kei2_done` |
| 報告会（しるべの すず）・ハコベの 霧の 子の 話 | `motoi_institute_2f`（入ったとき） | `mh_act1_called`（または 証 3）＋ `mh_kei2_done` | `mh_act1_report` `mh_tool_bell` `mh_md_hakobe_fog` |
| かわぞいみちで ハコベが みおくる | `sokusen6` 南の 入口 | `mh_act1_report` | `mh_md_sendoff` |
| わたしに 着く（夕方に する） | `watashi` 南の 入口 | — | `mh_md_arrive` → `mh_watashi_vanish` |
| ダブル（負けても また いどめる） | `watashi` 船着き場 | `mh_watashi_vanish` | `mh_vs_bokashi1` |
| 霧で はじめて もどされる／はやせに はじめて 流される | `hitosuji` | — | `mh_md_fog_lost` `mh_md_current` |
| しるべいしを 立てなおす・わたしぶねが もどる | `hitosuji` 北岸 | `mh_vs_bokashi1` | `mh_midpoint_done` `mh_md_crossed` `mh_md_ferry_back` |
| ほらあなを のぞく（ソコゾラは まだ） | `sokusen7` 東の 段 | — | `mh_md_cave_seen` |
| ヨツツジに 着く（ハコベ） | `yotsutsuji` 南門 | — | `mh_hub2_arrived` `mh_yo_welcome` |
| もんの いしぶみ 4 つ（依頼 Q33） | 北・西・東の もん、ふるい もんの 裏（つち） | — | `mh_yo_tablet1`〜`4` |
| いちばの ちょうめん（伝承 #13） | `yotsutsuji_market` | — | `mh_yo_ledger` |
| あずかりやを はじめて たずねる（かわらずのおまもり。あずける・タマゴ。FEATURES.md §7） | `yotsutsuji_daycare` | — | `mh_yo_daycare` |

### 5.4 第2幕
| # | できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|---|
| B1 | ヨツツジに着く | `yotsutsuji` | M3 | `mh_hub2_arrived` |
| B2 | （区域ごと）困りごと・しるべいし・幹部の できごと | イサゴ（ニジミ）／ネユキ（カスレ）／ソコゾラ（ボカシ） | B1 | `mh_inc_isago` `mh_inc_neyuki` `mh_inc_sokozora`、`mh_yohaku_inc` +1 |
| B3 | 第2幕のタッグ戦 | B2 のうち 2 つめ | `mh_yohaku_inc == 4` | `mh_tag2_done`（ハコベの相棒が進化） |
| B4 | （区域ごと）試練・証 | 試練の場 | B2 ＋ あらまし図 | `mb_hari` `mb_kooriana` `mb_hoshizoko` |
| B5 | 道具の届け（証 4：つち・つな） | 証をもらった町 | 証 4 | `mh_tool_tsuchi` |
| B6 | ケイ 3（姉のことを話す） | `yotsutsuji` ひろば | 証 5 の 届け（`mh_kei3_called`）のあと ひろばに入る | `mh_kei3_done`（`chuuban/act2end.ts`） |
| B7 | 第2幕の報告（北の峠の許し）、道具の届け（証 6：もぐりめん・かざうけの ほ。届けで もらって いれば わたさない） | `yotsutsuji_branch` | 証 6 の 届け（`mh_act2_called`）のあと ぶんしょに入る | `mh_act2_report` `mh_tool_dive_glide`（北の もん・きたのねみちの みはりが とおす） |

イサゴ（第2幕 西）の くわしい フラグ（`src/world/mihate/isago/flags.ts`。頭は `mh_is_`）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| かれのみちの すなわたり（ながれずなの はなし） | `sokusen8` | — | `mh_is_route_talk` |
| すなの うみに 着く／ながれずなで はじめて のまれる | `isago` 東の 入口／ながれずな | — | `mh_is_arrive`／`mh_is_sank` |
| しんきろうに さわる（入りなおすと もどる） | `isago`（あさ・ひる） | — | `mh_is_mirage1`〜`6` |
| フイゴに 着く・ヤスリの たのみ（依頼 Q40） | `fuigo` | — | `mh_is_fuigo_arrive` `mh_is_asked` |
| ニジミ（できごとの 数 4 なら ハコベと タッグ） | `isago_obs_b1` ほりば | — | `mh_is_nijimi_beaten` `mh_inc_isago`、`mh_yohaku_inc` +1（`mh_tag2_done`） |
| きたさしいし／ふるい にっし（伝承 #14） | `isago_obs_b1` おくの へや | `mh_is_nijimi_beaten` | `mh_is_lodestone`／`mh_is_journal` |
| しるべいし 3 つ | `isago` 東・南西・北 | — | `mh_st_isago_1`〜`3` → `mh_is_survey` |
| おおばりの わ を そろえる | `fuigo` ひろば | `mh_is_lodestone` | `mh_is_ring{1-3}_{n,e,s,w}`（わの 向き）→ `mh_is_compass_fixed` |
| とけいだいの はり・おひさま | `trial_fuigo_1f`／`_2f` | `mh_is_compass_fixed` ＋ `mh_is_survey` | `mh_is_trial_guide`、`mh_is_hour_*` `mh_is_min_*` `mh_is_sun_*`（しかけの 向き） |
| 試練 | `trial_fuigo_2f` ヤスリ | — | 証 `mb_hari`、`tm_steel`、`mh_trial_isago_done` |
| 道具の届け | `fuigo` 試練の 前の かいだん | `mh_trial_isago_done` | `mh_is_delivered`（証の数で つち・つな／ケイ 3 の よびだし／もぐりめん） |
| さてつ（依頼 Q38。よるだけ） | `isago` ながれずなの そば | — | `mh_is_satetsu1`〜`5` |
| ほんものの いずみ（依頼 Q39） | `isago` 南東 | ひる | `mh_is_spring_found` |
| すなあらしの 中を あるく → うもれた くら（依頼 Q41） | `isago` → `isago_buried` | 天気 砂 → 晴れ | `mh_is_storm_seen` → `mh_is_buried_visited` |

ネユキの くわしい フラグ（`src/world/mihate/neyuki/flags.ts`。区域の 中だけの ものは `mh_ne_`）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| シラカバむらで ザラメに あう | `shirakaba` 西の 入口 | — | `mh_ne_zarame_met` |
| おじいさんの たのみ（依頼 Q42） | `shirakaba_zarame` | — | `mh_ne_asked` |
| うすい こおりを はじめて みる | `neyuki` かわの 両岸 | — | `mh_ne_thin_seen` |
| こおった おがわの めもり 3 つ → ザラメ「みずうみが へん」 | `neyuki` 東 | `mh_ne_asked` | `mh_ne_gauge1`〜`3` → `mh_ne_ice_checked` |
| カスレの きりぶえ（オーロラが きえる）・たたかい | `neyuki_lake` 北の きし | `mh_ne_ice_checked` | `mh_ne_kasure_beaten`（inc 4 なら `mh_tag2_done` も） |
| みずうみの しるべいしを もどす | `neyuki_lake` | `mh_ne_kasure_beaten` | `mh_st_neyuki_1` `mh_inc_neyuki`、`mh_yohaku_inc` +1 |
| 先代の こや（よるまで まつ・オーロラの はなし） | `neyuki_cabin` | `mh_st_neyuki_1` | `mh_ne_aurora_talk` |
| しるべいし 2・3（もりの まんなか・きたの みち）→ あらまし図 | `neyuki` | — | `mh_st_neyuki_2` `mh_st_neyuki_3` → `mh_ne_survey` |
| ザラメが 試練を ひらく | `shirakaba` 試練の 前 | `mh_ne_aurora_talk` ＋ `mh_ne_survey` | `mh_ne_trial_open` |
| 試練・証・まきもの（れいきビーム） | `trial_shirakaba` | `mh_ne_trial_open` | `mh_trial_shirakaba_done` `mb_kooriana` `mh_ne_trial_guide` |
| 道具の 届け | `shirakaba` 試練の 前の みち | 試練の あと | `mh_ne_delivered` |
| オーロラの よるに みずうみの しま（依頼 Q44） | `neyuki_lake` | — | `mh_ne_aurora_island` |
| りょうしの こや（依頼 Q45） | `neyuki_hut` | よじのぼり | `mh_ne_hut_seen` |
| きたのねみちの みはり（院長の ゆるしの あとは とおす） | `sokusen11` 北の はし | — | `mh_ne_north_guard` |

ソコゾラ（第2幕 南）の くわしい フラグ（`src/world/mihate/sokozora/flags.ts`。頭は `mh_so_`）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| ほらあなが ひらく | `sokusen7` 東の 段 | B1 | （`mh_hub2_arrived` で 入口が かわる） |
| いりぐちどうに 入る（暗やみの 説明） | `sokozora_gate` | — | `mh_so_arrive` |
| 結晶の灯を ともす | いりぐちどう 4・町 5・ほら 2・湖 2 | — | `mh_so_lamp_g1`〜`g4` `mh_so_lamp_t1`〜`t5` `mh_so_lamp_d1` `d2` `mh_so_lamp_l1` `l2` |
| 西口の すなの やま（すなぞこみちへ） | `sokozora_gate` 西 | — | `mh_so_sand_seen` |
| 町に 着く: そこの そらが くもる・ユメジ（依頼 Q47） | `sokozora` 南 | — | `mh_so_town_arrive` `mh_so_asked` |
| 町の 灯 5 つ | `sokozora` | — | `mh_so_lamps_done` |
| ねむれない 人の 夢 3 つ | `sokozora_house1`〜`3` | — | `mh_so_dream1`〜`3` `mh_so_dreams_done` |
| ユメジが ほしぞこの ほらを ゆるす | `sokozora` ひろば | 夢 3 つ | `mh_so_deep_open` |
| かがみの 結晶（6） | `sokozora_deep` ひかりの 間 | — | `mh_so_mirror1`〜`6`（`\` の とき） |
| 光が とびらに とどく | `sokozora_deep` | — | `mh_so_door_open` |
| ボカシの 霧晶ほり（B2。inc 4 なら ハコベと タッグ） | `sokozora_deep` ほりの 広間 | とびら | `mh_so_bokashi_beaten` `mh_inc_sokozora`（`mh_tag2_done`）、`mh_yohaku_inc` +1、道具 `so_shirube` |
| くずれ: ボカシと 2 人で ルリを たすける（めんが はずれる） | `sokozora_deep` | 同上 | `mh_so_child_saved`、道具 `hoshidane` |
| ふるい 地図（伝承 #19） | `sokozora_deep` きたの へや | とびら | `mh_so_old_map` |
| 大結晶が よみがえる・試練を ひらく | `sokozora` ひろば | `hoshidane` | `mh_so_crystal_revived` `mh_so_trial_open` |
| しるべいし 3（いりぐちどう・ほら・湖）→ あらまし図 | | — | `mh_st_sokozora_1`〜`3` `mh_so_survey` |
| 試練の 案内・星の いし・3 つの 間 | `trial_sokozora` | — | `mh_so_trial_guide` `mh_so_star{1〜3}_{0〜3}` `mh_so_room1`〜`3` |
| ユメジに 勝つ（B4） | `trial_sokozora` | あらまし図 | `mh_trial_sokozora_done`、証 `mb_hoshizoko`、`tm_psychic` |
| 道具の 届け | 試練の 前の みち（下へ） | B4 | `mh_so_delivered`（証の 数で toolDelivery） |
| うわさ（めんの むすめ）・湖の そこの 壁画（伝承 #18） | 町・`sokozora_lake_bottom` | 壁画は もぐりめん | `mh_so_rumor` `mh_so_mural` |

### 5.5 第3幕
| # | できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|---|
| C1 | ノロシに着く | `noroshi` | B7 | `mh_hub3_arrived` |
| C2 | （区域ごと）困りごと・しるべいし・幹部 | ミシラズ（ニジミ）／あまのふち（カスレ） | C1 | `mh_inc_mishirazu` `mh_inc_amanofuchi`、`mh_yohaku_inc` +1 |
| C2a | 第3幕のタッグ戦 | C2 のうち 2 つめ | `mh_yohaku_inc == 7`（`ACT3_TAG_INC`） | ミシラズなら `mh_mi_tag_done`（味方 `hakobe_tag3`）、あまのふちなら `mh_am_tag_done`（味方 `hakobe_tag3_am`） |
| C3 | ミツケじまの描きかたを選ぶ | `mitsuke` | オトギの話 | 変数 `mh_mitsuke_choice`（0 ぜんぶ／1 てんせん／2 よはく） |
| C4 | （区域ごと）試練・証 | 試練の場 | — | `mb_otogi` `mb_itadaki` |
| C5 | ツヅリの寝返り（ボカシ 2） | `noroshi_beacon`（夜） | 証 7 で ノロシに入る（夜でなければ のろし台の人が「よるに また」） | `mh_tsuzuri_defect`（裏日誌の写し） |
| C6 | ケイ 4 | `noroshi` | C5 | `mh_kei4_done` |
| C7 | 院長の呼び出し → 封じ書庫 | `motoi_archive` | 証 8 ＋ C6 | `mh_archive_open` |
| C8 | 霧の主の暴走、ノロシが霧に | `noroshi` | C7 のあとノロシへ | `mh_noroshi_fog` |
| C9 | きりの ね：タッグ（カスレ・ニジミ）、霧の主 | `kiri_no_ne` | C8 | `mh_tag3_done` `mh_kiri_calmed`（つかまえたら `mh_kiri_caught`） |
| C10 | トオミじまが現れる | `noroshi` 北の岬 | C9 | `mh_toomi_revealed` |

第3幕の できごとの 数（`mh_yohaku_inc`）の きまり：数は できごとの まえに よみ、おわってから +1 する。第1幕の 3 つは 0・1・2（タッグは 0）、
第2幕の 3 つは 3・4・5（タッグは 4）。第3幕の 区域の できごと（C2）は 2 つで 6・7。**さきに すませた ほう（`inc == 6`）は 幹部 ひとり、
あとの ほう（`inc == 7`、`amanofuchi/flags.ts` の `ACT3_TAG_INC`。ミシラズも これを つかう）で ハコベと タッグ**。どちらも すんだら 8。
タッグを した 区域の フラグは ミシラズ `mh_mi_tag_done`／あまのふち `mh_am_tag_done`（どちらか 1 つだけ 立つ）。
C9 の きりの ね の タッグ（カスレ・ニジミ）は `mh_tag3_done`（べつの フラグ。いまは まだ ない）。
証 7 の 道具の 届け（`toolDelivery`）は もう 道具が ないので、ハコベが「のろしだいの ひとが よるに きて」と つたえる（`mh_act3_beacon_called`。C5 の まえぶれ）。

ミシラズ（第3幕 西）の くわしい フラグ（`src/world/mihate/mishirazu/flags.ts`。頭は `mh_mi_`）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| ふなつきに 着く（せんどうが ふたつの みちを はなす） | `mishirazu` ひがし | — | `mh_mi_arrive` |
| ブイの みちで はじめて まよう | `mishirazu` きりの おび | — | `mh_mi_fog_lost` |
| みちあかりの みちを はじめて とおる | `mishirazu` まんなか | ゆうがた・よる | `mh_mi_lane` |
| まいごの こ（ふえで かえりみちを わすれた こ） | `mishirazu` きりの こじま | — | `mh_mi_kid_found` → `mitsuke` で `mh_mi_kid_home` |
| ミツケじまの 「みつけないで」・オトギ（依頼 Q55） | `mitsuke` ひがしの 入口 | — | `mh_mi_found` `mh_mi_asked` |
| ながろうの うた（伝承 #22） | `mitsuke` | — | `mh_mi_song` |
| うたの いし（あさの しま・よるの しま・かがみじま） | ときの しま | 時間の 窓 | `mh_mi_song_asa` `mh_mi_song_yoru` `mh_mi_song_kagami` → `mh_mi_songs_done` |
| ふるい てちょう（伝承 #21） | `mishirazu_yoru` | ゆうがた・よる | `mh_mi_journal` |
| まぼろしの かがみ 2 つ → ニジミ（C2。inc 6 ひとり・7 ハコベと タッグ） | `kagami_isle` | ひる・ゆうがた・あめ | `mh_mi_fake1` `mh_mi_fake2` → `mh_mi_nijimi_beaten` `mh_inc_mishirazu`、`mh_yohaku_inc` +1（inc 7 なら `mh_mi_tag_done`） |
| しるべいし 3 つ（ブイの こじま・ミツケ・みなみの くろいわ） | | — | `mh_st_mishirazu_1`〜`3` → `mh_mi_survey` |
| よりあい：ミツケじまを どう かくか（C3） | `mitsuke_yoriai` | `mh_mi_songs_done` | 変数 `mh_mitsuke_choice`、`mh_mi_meeting` `mh_mi_trial_open` |
| おとぎの にわ（3 つの にわ） | `trial_mitsuke` | `mh_mi_trial_open` ＋ `mh_mi_survey` | `mh_mi_trial_guide` `mh_mi_garden1`〜`3` |
| オトギ（C4） | `trial_mitsuke` | — | 証 `mb_otogi`、`tm_fairy`、`mh_trial_mitsuke_done` |
| 道具の 届け | `mitsuke` 試練の まえ（下へ） | C4 | `mh_mi_delivered`（証 7 なら `mh_act3_beacon_called`） |
| しずんだ ふね（もぐりめん） | `mishirazu_umizoko` | — | `mh_mi_wreck` |
| きたの きりの かべ | `mishirazu` きたの はて | C8 まで とおれない | `mh_mi_kiri_seen` |

ノロシ・きりの とうげ の くわしい フラグ（`src/world/mihate/noroshi/flags.ts`。頭は `mh_no_`。C5・C6・C10 は まだ フックと TODO だけで、`mh_tsuzuri_defect` `mh_kei4_done` `mh_toomi_revealed` は どこでも 立たない）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| きりの とうげの まよい霧で はじめて もどされる | `sokusen12` うえの くさはら | — | `mh_no_pass_fog` |
| とうげの みはらしで 霧の うみを みる | `sokusen12` いただき | — | `mh_no_pass_view` |
| ノロシに 着く（のろしもり: 10 年 霧が こく なった・トオミじまが きえた） | `noroshi` | B7 | `mh_hub3_arrived` |
| ぜんせんじょで ナガメ・ハコベ（第3幕の 2 区域） | `noroshi_outpost` | C1 | `mh_no_outpost_talk` |
| のろしだいの 土台の いしぶみ（伝承 #20） | `noroshi` のろし台の まえ | — | `mh_no_beacon_stone` |
| のろしの 火を はじめて みる | `noroshi_beacon_3f` | ゆうがた〜よる | `mh_no_beacon_lit` |
| みなとの まよい霧で はじめて もどされる | `noroshi` したの だん | 天気 霧 | `mh_no_harbor_fog` |
| きたの みさきの 霧に もどされる | `noroshi` きたの みさき | `mh_toomi_revealed` の まえ | `mh_no_cape_fog` |
| のろしの ばん（依頼 Q50）: ぬりて 2 人 | `noroshi_beacon_2f`・`_3f` | ゆうがた〜よる | `trainer_mh_grunt_no_a` `trainer_mh_grunt_no_b` |

あまのふち（第3幕 東）の くわしい フラグ（`src/world/mihate/amanofuchi/flags.ts`。頭は `mh_am_`）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| あまのふちに 着く（くもの うみ）／はじめて とびだし台に のる | `amanofuchi` 西の 入口／かぜみの おかの 台 | — | `mh_am_arrive`／`mh_am_pad_seen` |
| うきいわの 乗り場の くい | `amanofuchi` | — | `mh_am_rock_talk` |
| むらで トウゲに あう・たのみ（依頼 Q57） | `itadaki` 西の 入口 | — | `mh_am_touge_met` `mh_am_asked` |
| れんしゅうの コース（まとの はた） | `amanofuchi` まとの 島 | `mh_am_asked` | `mh_am_course_done` |
| ながされた うきいわの ソヨ → トウゲが たすけに くる（そのあと 霧） | `amanofuchi` 雲の 上の 島 | 見つける／`mh_am_asked` | `mh_am_child_found` → `mh_am_child_saved` |
| やぐら 3F の カスレ（inc 6 ひとり・7 ハコベと タッグ）→ トウゲが やぐらを こわす | `kiribue_tower_3f` | `mh_am_child_saved` | `mh_am_kasure_beaten` `mh_am_tower_broken` |
| やぐらの したの しるべいし 1 を もどす（霧が はれる） | `amanofuchi` | `mh_am_kasure_beaten` | `mh_st_amanofuchi_1` `mh_inc_amanofuchi`、`mh_yohaku_inc` +1（inc 7 なら `mh_am_tag_done`） |
| しるべいし 2・3 → あらまし図 | かぜみの おか・`amanofuchi_peak` | — | `mh_st_amanofuchi_2` `mh_st_amanofuchi_3` → `mh_am_survey` |
| いただきの はしで 塔の 影を みる | `amanofuchi_peak` | `mh_am_kasure_beaten` | `mh_am_peak_view` |
| ふるい 地図（伝承 #24）／のりての にっし（伝承 #25） | `amanofuchi_peak`／`itadaki_elder` | — | `mh_am_old_map`／`mh_am_rider_journal` |
| トウゲが どうじょうを ひらく | `itadaki` どうじょうの 前 | `mh_am_survey` ＋ `mh_am_peak_view` | `mh_am_trial_open` |
| 試練（弟子に かつと のぼりかぜ）・証・まきもの（いきつぎパンチ） | `trial_itadaki` | `mh_am_trial_open` | `mh_am_trial_guide`、`mh_trial_itadaki_done`、証 `mb_itadaki`、`tm_fighting` |
| 道具の 届け | `itadaki` どうじょうの 前の みち（下へ） | 試練の あと | `mh_am_delivered` |
| かっくう きょうそう（依頼 Q56）: あおい はた 3 つ・のりて 3 人 | `amanofuchi` 雲の 上の 島 | Q56 | `mh_am_race_flag1`〜`3`、ほうびで `mh_am_sail_blue`（ほの しまが あおい） |
| ソヨの おれい | `itadaki` | `mh_am_child_saved` | `mh_am_soyo_thanks` |

### 5.6 終章
| # | できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|---|
| F1 | 本拠：ぬりて、カスレ最後 | `toomi_base_1f`〜`2f` | C10 | `mh_kasure_last` |
| F2 | ウスズミ | `toomi_base_3f` | F1 | `mh_usuzumi_defeated` |
| F3 | 塔への土手道 | `toomi` 北 | F2 | `mh_tensoku_open` |
| F4 | ケイ 5 | `tensoku_1f` 入口 | F3 | `mh_kei5_done` |
| F5 | 四方守 東・南・西・北 | `tensoku_1f`〜`4f` | 順に | `mh_shiho_e` `mh_shiho_s` `mh_shiho_w` `mh_shiho_n` |
| F6 | 院長クガ | `tensoku_5f` | F5 | `mh_kuga_defeated` |
| F7 | 刻みの主、よはくの しるべ | `tensoku_top` | F6 | `mh_kizami_done`（つかまえたら `mh_kizami_caught`） |
| F8 | エンディング | — | F7 | `mh_game_clear` |

トオミじま・本拠の くわしい フラグ（`src/world/mihate/toomi/flags.ts`。頭は `mh_to_`）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| トオミじまに 着く（南の 土手道） | `toomi` 南 | C10 | `mh_to_arrive` |
| 院の 野営で ナガメ（回復）・ハコベ | `toomi` 南の 野営 | — | `mh_to_camp_talk` |
| 南の 門の ぬりて 2 人が「ひとが まよう の は いやだった」と よける | `toomi` 石垣の 門 | — | `mh_to_grunt_pass` |
| 遠見台の したの ウスズミの メモ（伝承 #26）／旧測図隊の 野営の あと | `toomi` | — | `mh_to_lore26`／`mh_to_camp_ruin` |
| 北の はなの 霧（しろい まるの ランタン） | `toomi` 北の はな | F3 の まえ | `mh_to_north_fog` |
| 本拠に 入る（しろい まるの かべ） | `toomi_base_1f` | `mh_to_grunt_pass` | `mh_to_base_enter` |
| F1 カスレ最後（2F の かべの すきま。負けたら また 列で） | `toomi_base_2f` | — | `mh_kasure_last` |
| ウスズミの うら にっし（伝承 #27） | `toomi_base_3f` | — | `mh_to_lore27` |
| F2 ウスズミ（§2.6。そくずばりが ひかる → 勝負 → 「よい ちずは まだ みぬ ものの ため」）→ F3 北の 霧を とく | `toomi_base_3f` | — | `mh_to_needle_glow` → `mh_usuzumi_defeated` → `mh_tensoku_open` |

天測の塔の くわしい フラグ（`src/world/mihate/tensoku/flags.ts`。頭は `mh_te_`。四方守は 立つ 位置で 上り階段を ふさぎ、勝つと よける）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| F4 ケイ 5（入口の 列。負けても すすむ）→ 院長が くる | `tensoku_1f` | F3 | `mh_kei5_done` `mh_te_kuga_arrive` |
| のろしの あかり 3 つ（どの じゅんでも）→ てつの しゃったー | `tensoku_1f` | — | `mh_te_lamp1`〜`3` → `mh_te_shutter_e` |
| F5 東 コチ | `tensoku_1f` | `mh_te_shutter_e` | `mh_shiho_e` |
| ほしかご 3 つの ほしくさ → ヒザカリの なべ | `tensoku_2f` | — | `mh_te_herb1`〜`3` → `mh_te_pot` |
| F5 南 ヒザカリ（なべの あと） | `tensoku_2f` | `mh_te_pot` | `mh_shiho_s` |
| 碑の かね（きいろ → だいだい → むらさき。まちがえると 変数 `mh_te_bell` が 0 に） | `tensoku_3f` | — | `mh_te_bells` |
| F5 西 イリヒ | `tensoku_3f` | `mh_te_bells` | `mh_shiho_w` |
| 星の いし 4 つ（どの じゅんでも）→ 北の 星／ほしよみの ノート（伝承 #28） | `tensoku_4f` | — | `mh_te_star1`〜`4` → `mh_te_stars`／`mh_te_lore28` |
| F5 北 ホクシン | `tensoku_4f` | `mh_te_stars` | `mh_shiho_n` |
| F6 院長クガ（主人公は そくずし に。ハコベが 回復） | `tensoku_5f` | — | `mh_kuga_defeated` |
| 天測儀（伝承 #30） | `tensoku_top` | — | `mh_te_lore30` |
| F7 刻みの主 イシブミ（にげた・まけた ときは なにも 立たず、また 列で）→ よはくの しるべ・雲の 道 | `tensoku_top` | — | （`mh_kizami_caught`）`mh_kizami_done` |
| F8 エンディング（§2.7）→ 見習い寮の 机 → セーブ | `motoi_dorm` | F7 | `mh_game_clear` |
| クリアの あと、たおした イシブミに もう 1 ど いどむ | `tensoku_top` | `mh_game_clear`、つかまえて いない | `mh_kizami_caught` |

### 5.7 クリア後
| # | できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|---|
| Z1 | くうろの ゆるしぶみ | `motoi_institute_2f` | `mh_game_clear` | `mh_kuuro_pass` |
| Z2 | 雲の通い路・空路の門番 | `kumo_kayoiji` `kayoiji_gate` | Z1 | `mh_gatekeeper_done`（つかまえたら `mh_amanoseki_caught`） |
| Z3 | 数年後のソラツギ | `sora_no_minato`（アマツシマの 東の 新しい みなと） | Z2 | `mh_soratsugi_arrived` |
| Z4 | うつろいの いせき | `utsuroi_isle` | `mh_game_clear` | — |

クリア後 Z1〜Z3 の くわしい フラグ（`src/world/mihate/postgame/flags.ts`。頭は `mh_pg_`。大きな 区切りは 上の 4 つ）：

| できごと | 場所 | 条件 | 立つフラグ |
|---|---|---|---|
| Z1 院長クガが「くうろの ゆるしぶみ」（だいじな もの `kuuro_pass`）を くれる。そのあと クガは 雲の 道の ヒント | `motoi_institute_2f` | `mh_game_clear` | `mh_kuuro_pass` |
| 天測の塔の うえの 雲の まく（ゆるしぶみ が ないと「くもが あつくて すすめない」）が きえる | `tensoku_top` 北 | `mh_kuuro_pass` | — |
| 雲の通い路に 着く（ひとこと） | `kumo_kayoiji` 南の はし | — | `mh_pg_road_arrive` |
| 道の なかほどの たてふだ（目じるし） | `kumo_kayoiji` | — | （目じるし `mh_lm_pg_kayoiji`） |
| Z2 試しの 勝負：アマノセキ Lv80（カプセルは はじかれる・にげられない。負けたら また 列で） | `kayoiji_gate` | — | `mh_pg_gate_trial` |
| Z2 つかまえる 勝負（にげたら 1 歩 さがって また 列で。負けても なにも 立たない） | `kayoiji_gate` | `mh_pg_gate_trial` | `mh_gatekeeper_done`（`mh_amanoseki_caught`） |
| たおした ときは もんの そばで やすむ アマノセキに もう 1 ど いどめる | `kayoiji_gate` | `mh_gatekeeper_done`、つかまえて いない | `mh_amanoseki_caught` |
| Z3 そらの みなとに 着く（にもつ はこびが おどろく） | `sora_no_minato` | — | `mh_soratsugi_arrived`（目じるし `mh_lm_pg_minato`） |
| 飛空船（みなとの 船／`tensoku_top` の 船乗り）で モトイ・天測の塔へ いつでも 行き来 | `sora_no_minato` `tensoku_top` | `mh_soratsugi_arrived` | — |
| ツクモ博士に あう（きょうどう けんきゅうじょ）→ 体験版の 最初の 3 びきから 1 ぴき（Lv30。あとでも よい） | `sg_amatsushima_lab` | — | `mh_pg_tsukumo_met` → `mh_pg_tsukumo_gift` |
| しれんの ぬし（幼なじみ。体験版の ライバルの 名前・手持ち ＋3 レベル） | `sg_trial_hall` | — | `mh_pg_friend_won` |
| そらの おうじゃ（体験版の セーブを よむ。ない ときは 用意の 手持ち）。勝つまで 何度でも | `sg_sky_tower_top` | — | `mh_pg_ouja_won` |
| ユウナギが 案内（ミハテの 話・ほかの 場所の ヒント） | `sg_ruins_3f` | — | `mh_pg_yunagi_guide` |

つかう ところ と 書きかたの メモ：
- **つぎの 目あて**：ゆるしぶみ → 門番 → みなと → ツクモ博士 → おうじゃ の じゅん（`POSTGAME_GOALS`）。
- **ソラツギ側の マップ**は 体験版の マップを うつして `sg_` を 頭に つける（もとの マップの スクリプト・フラグは 持ちこまない）。曲は 体験版の 曲を そのまま。ミハテ側から ソラツギ側へは `kayoiji_gate` の 北だけ で つながる。
- **そらの おうじゃ**（`src/world/mihate/postgame/trialSave.ts`）：体験版（`soratsugi`）の セーブ枠を よむだけ（書かない）。えらぶ じゅんは クリア済み → 証の 数 → セーブした 日時。手持ちの 種・レベル（＋12、82〜90）・持ち物・技を うつす（タマゴ・知らない 種は とばす）。名前は セーブの 主人公の 名前、ない ときは「ソラ」。しれんの ぬしは セーブの ライバルの 名前（ない ときは「カイ」）と 最初の 3 びきから きまる。
- **「ミハテの ルール」の 部屋**：まだ 作って いない（TODO）。アマツシマの 西の 番人が「じゅんびちゅう」と いう だけ。
- **やらない もの（クリア後 A の 外）**：`utsuroi_isle`（Z4）、再戦、ほしよみの うろつき、週ごとの 手合わせ。

### 5.8 変数
| 変数 | 中身 |
|---|---|
| `starter` | 0 くさ／1 ほのお／2 みず（体験版と同じ） |
| `mh_yohaku_inc` | ヨハク団の できごとを片づけた数（0〜8）。会話の分かれ目 |
| `mh_mitsuke_choice` | ミツケじまの描きかた |
| `mh_kei_wins` | ケイに勝った回数（ケイの言葉が少し変わる） |

---

## 6. 順番自由の幕の書きかた

1. **証の数で分ける**：`s.badges()` で言葉を分ける。しるべ守の最初のあいさつは「その幕で何番目か」の 3 通り（第1幕なら 0・1・2）。§11.24 の アブミ が見本。
2. **できごとの数で分ける**：ヨハク団の言葉は `mh_yohaku_inc` で分ける。第1幕の 3 つの できごとは、どの区域でも「0：はじめて会う（名のる・タッグ）」「1：うわさの見習い」「2：ボカシの名を出す」の 3 通りを書く。§11.22 が見本。
3. **道具の届けは 1 つの関数**：証をもらって試練の場を出たときに `toolDelivery(s, town)` を呼ぶ。言葉は「証の数」で中身を、「町」でひとこと（その町らしい言葉）を変える。§11.25。
4. **ライバルの出番は「しきい」で**：ケイは「証 N で ハブに入ったとき」、ハコベのタッグは「その幕の M 番目の できごと」。場所に結びつけない。
5. **順番を言う言葉を避ける**：「はじめての しれん」「さいごの くいき」は、証の数で分けたときだけ使う。ふつうは「この くいき」「ここの しれん」。
6. **ほかの区域の話はフラグで**：しるべ守どうしの話（「ハニは げんき だった？」）は、その証を持っているときだけ。持っていなければ「みなみの ハニって こ、 しってる？」のように「まだ行っていない」前提で話す。
7. **町の人の言葉は 3 段**：「まだ（困りごとの前）」「困りごとの最中」「片づいたあと」。ハブの人は「まだ行っていない区域」のうわさを話す（行き先の案内になる）。
8. **ケイの進み具合**：ケイは「いつも主人公と同じくらい」。ケイの台詞の証の数は主人公の証の数から言う（「ぼくも ○こめ だ」）。どの区域を回ったかは言わない（言うときは、主人公がまだ行っていない区域の名を選ぶ）。

---

## 7. 依頼（クエスト）の骨組み 60

> 依頼は表（データ）で書き、会話はイベントの関数で書く（VISION §7）。種類：とどけ（届け物）／さがし（拾い物）／みせて（つかまえて見せる）／たたかい／たんけん／じかん・てんき（時間や天気で決まる）／つづき（何段もある話）。
> 「条件」の 入院 は `mh_initiated`。ほうびの道具は体験版の id（`drop_s` など）か、新しく作るもの。

| id | 町・場所 | 依頼主 | 種類 | あらすじ | 条件 | ほうび |
|---|---|---|---|---|---|---|
| Q01 | ニイハリ | あみごやの トビ（子ども） | じかん | **しおだまりの ひかり**：夜のひきしおで光る しおだまり の子をつかまえて見せる | 入院・夜 | よるカプセル ×3 |
| Q02 | ニイハリ | りょうしの タツゾウ | たんけん | **しおあなの おく**：ひきしおに こじまの しおあな の奥を調べる（うきぐで外側から入ると近い） | うきぐ | わざの まきもの |
| Q03 | ニイハリ | おばあちゃん | つづき | **はりばこの なぞ**（4 段）：①霧の中で針が指した方を書く（第1幕の霧）②中盤の霧で針が北を指しつづけたと話す ③ノロシで針がトオミの方を指す ④ウスズミに はりばこ を見せる（終章のあと） | 最初のヨハク団の できごと | ①〜③ 伝承の話、④ はりばこ が光る（霧の中で隠し道具が見える） |
| Q04 | モトイ | フセン | とどけ | **はじめての いらい**：港の事務所へ 測りの竿 を届ける（依頼の練習） | 入院 | カプセル ×3 |
| Q05 | モトイ | みならいの せんぱい | さがし | **なくした ものさし**：しおかぜみちで落とした ものさし（隠し） | 入院 | くすりのしずく ×3 |
| Q06 | モトイ | ナガメ | みせて | **ずかんの はじまり**：10 種つかまえる | 入院 | がくしゅうのわ |
| Q07 | モトイ | ナガメ | みせて | **ずかん 40**：40 種 | 40 種 | グッドカプセル ×5、ナガメのスケッチ（図鑑の生息地の地図が細かくなる） |
| Q08 | モトイ | いんちょうの ひしょ | とどけ | **いんちょうの おつかい**：ワダチの くらや へ院長の手紙（のりくらの注文書） | 入院 | 1000 円、ワダチの人の好感 |
| Q09 | モトイ | ゆうびんや | つづき | **まいごの てがみ**（5 段）：あて名の消えた古い手紙。①タカユカ ②ヨツツジ ③ノロシ と差出人をたどる ④トオミじま（ウスズミの手紙だと分かる）⑤クリア後、ソラツギのツクモ博士へ（ナガメ→ツクモの最初の手紙だった） | 入院 | 段ごとに道具、最後に 体験版の博士の記念品 |
| Q10 | モトイ | うんがの こ | てんき | **あめの ひの うたごえ**：雨の日、運河で歌う生き物を見つける | 雨 | あめのいし（体験版の あまおと の役） |
| Q11 | モトイ | とうだいもり | じかん | **よるの ひかりの さき**：夜、灯台の光が照らす小島へ（うきぐ）。伝承「古地図の切れはし」 | うきぐ・夜 | 伝承、ハイカプセル |
| Q12 | モトイ | てあわせじょの しはん | たたかい | **てあわせ いっしゅう**：手合わせ所の 5 人に勝つ | 証 1 | てあわせの しるし |
| Q13 | モトイ | ケイの おかあさん | つづき | **ケイの わすれもの**（3 段）：①ケイに弁当を届ける（ケイ 2 の場所）②ヨツツジでケイの手紙を受け取る ③クリア後、ツヅリの部屋の鍵を開ける | 証 1 | ③ スミナワ家の古い羅針（持ち物） |
| Q14 | モトイ | よいちの おやじ | じかん | **よいちの まぼろしの しな**：夜市でだけ売る品を 3 晩で 3 つ買う | 夜 | 珍しい持ち物 |
| Q15 | タカユカ | くすりやの こ | さがし | **にがい くさ**：ひきしおの泥にだけ生える草を 3 つ | 入院 | どくけしそう ×5 |
| Q16 | タカユカ | ヒシ | つづき | **にがい くすり**（4 段）：§3.9 ヒシの寄り道の話 | 困りごとを聞く | 試練が開く、くすりの しずく ×3 |
| Q17 | タカユカ | ふねだいく | たたかい | **あしかり くらべ**：浮き葦の上の あしかり 3 人に勝つ（みちしお） | 証 1 | わざの まきもの |
| Q18 | タカユカ | りょうしの おかみ | たんけん | **しずみ みはりとう**：見張り塔の 2 階の日誌を取ってくる（つなで外壁から近い） | 入院 | 伝承「隊員の日誌 1」 |
| Q19 | ワダチ | くらやの じいさん | つづき | **はぐれた むれ**（4 段）：§3.9 アブミの寄り道の話 ★P2 | 入院 | 試練が開く |
| Q20 | ワダチ | コマ | みせて | **コマの ともだち**：かぜみちに乗る生き物をつかまえて見せる ★P2 | `mh_abumi_back` | わたぼうしの たね（持ち物の案）、くすりのしずく ×2 |
| Q21 | ワダチ | きゃらばんの トチ | じかん | **よるの かぜみち**：夜の かぜみち で南の野営地へランタンを届ける ★P2 | `mh_abumi_back`・夜 | よるカプセル ×3 |
| Q22 | ワダチ | くらやの じいさん | さがし | **ふわふわの け**：群れの子が落とす毛を 5 つ（草むらの隠し・群れのあと） ★P2 | 証 1 | のりくら の色がえ |
| Q23 | ワダチ | たびの えかき | てんき | **かみなりの よる**：雷雨の夜、ひとり木の下に集まる群れと ぬし を見る | 証 1・雷雨・夜 | 絵（寮の部屋に飾れる） |
| Q24 | ワダチ | アブミ | たたかい | **むれの ぬし**：北の おかの ぬし に挑む（危ないの知らせつき） | 証 2 | ぬしの たてがみ（持ち物） |
| Q25 | ベニガラ | べにじい | つづき | **べにの みちしるべ**（4 段）：§3.9 ハニの寄り道の話 | 入院 | 試練が開く |
| Q26 | ベニガラ | えのぐや | さがし | **あかい いしの かけら**：谷の段の行き止まりの赤い石 5 つ | 入院 | 1500 円、ハニの絵の具（持ち物の色が変わる見た目） |
| Q27 | ベニガラ | がけのぼりの こ | たんけん | **がけの うえの す**：よじのぼりづなで崖の上の巣の卵を見るだけ（取らない） | つな | タマゴ（あずかりや開放後の 1 つめ） |
| Q28 | ひがたみち | しおひがりの ふたご | じかん | **おおしおの よる**：夜のひきしおで干潟の奥の古い箱 | 入院・夜 | 伝承「古地図の切れはし」 |
| Q29 | ヒトスジの わたし | せんどう | つづき | **わたしの ふね**（3 段）：①霧に消えた舟の板を集める ②川の古い倉（つち）③川底（もぐりめん）で舟の名札 | 中盤 | 舟が新しくなり、川の近道 |
| Q30 | ヨツツジ | いちばの おばさん | とどけ | **ひがわりの しな**：日替わりの市で 3 つの品を集め、3 人に届ける | 到着 | 市の割引 |
| Q31 | ヨツツジ | あずかりやの じいさん | みせて | **はじめての タマゴ**：タマゴからかえった子を見せる | 到着 | タマゴ |
| Q32 | ヨツツジ | ナガメ | みせて | **ずかん 80** | 80 種 | ハイカプセル ×5 |
| Q33 | ヨツツジ | ぶんしょの しょいん | たんけん | **よつかどの いしぶみ**：4 つの門の石碑を読む（1 つは つち） | 到着 | 伝承、しるべの すず の新しい行き先 |
| Q34 | ヨツツジ | アブミ（隊商で来ている） | つづき | **きゃらばんの たび**（3 段）：ワダチ → ヨツツジ → ノロシ と荷を運ぶ隊商を手伝う（それぞれの町で 1 戦） | 証 1 ＋ 到着 | 隊商の店がノロシに出る |
| Q35 | ヨツツジ | ハコベ | つづき | **いきものの ちず**（3 段）：①第1幕の霧の子 ②消された場所で増えた子を 3 種見せる ③霧の主を見たあとの まとめ | 到着 | 段ごとに道具、③ ハコベの いきもの ちず（図鑑の機能） |
| Q36 | ヨツツジ | つじの しはん | たたかい | **つじの 5にん ぬき** | 到着 | てあわせの しるし |
| Q37 | ヨツツジ | さがしもの ずき | たんけん | **よっつの ふしぎ**：町の 4 つの区の なぞなぞ | 到着 | ちょっといい持ち物 |
| Q38 | フイゴ | かじやの でし | さがし | **さてつ あつめ**：夜の すなてつの すじ で砂鉄 5 | 到着・夜 | 鉄の持ち物 |
| Q39 | フイゴ | いどもり | じかん | **ひるの まぼろし**：昼のしんきろうの中の本物の泉 | 昼 | 珍しい出現の場所が開く |
| Q40 | フイゴ | ヤスリ | つづき | **まよいばり**（4 段）：§3.9 | 困りごと | 試練が開く |
| Q41 | フイゴ | すなわたり | てんき | **すなあらしの あと**：砂あらしのあとに出る埋もれた入口 | 砂あらし | 伝承 |
| Q42 | シラカバ | ザラメの おじいさん | つづき | **はじめての しるべもり**（4 段）：§3.9 | 困りごと | 試練が開く |
| Q43 | シラカバ | きこり | さがし | **ゆきの したの きのみ**：深い雪（のりくら）の下の木の実 4 | 到着 | 木の実 |
| Q44 | シラカバ | むらの こ | じかん | **オーロラの よる**：晴れた夜、湖の島でオーロラを見る（できごとのあと） | 晴れ・夜 | オーロラの壁の持ち物（案） |
| Q45 | シラカバ | もりびと | たんけん | **ふかゆきの こや**：森の奥の猟師小屋（つな） | つな | 伝承 |
| Q46 | ソコゾラ | ねむれない こ | じかん | **ゆめの なかの ともだち**：夜、夢に出る生き物をつかまえる | 夜 | ゆめの持ち物（案） |
| Q47 | ソコゾラ | ユメジ | つづき | **ほしの きえた まち**（4 段）：§3.9 | 困りごと | 試練が開く |
| Q48 | ソコゾラ | ほりびとの かしら | たたかい | **ほりびと 3れんせん** | 到着 | 進化の石 |
| Q49 | ソコゾラ | みずくみ | たんけん | **ちていこの そこ**：もぐりめんで地底湖の底の壁画 | もぐりめん | 伝承（ふたつの空の壁画） |
| Q50 | ノロシ | のろしもり | じかん | **のろしの ばん**：夕〜夜、のろし台の火を守る手伝い（霧のぬりてを追いはらう） | 到着・夕か夜 | のろしの火（持ち物） |
| Q51 | ノロシ | ふなのり | たんけん | **ときの しま**：夜の定期船で夜の島へ | 到着 | 珍しい出現 |
| Q52 | ノロシ | ツヅリ | とどけ | **ツヅリの てがみ**：ツヅリの手紙をモトイの母へ | `mh_tsuzuri_defect` | スミナワ家の家紋の札（トレーナーカード） |
| Q53 | ノロシ | ナガメ | みせて | **ずかん 120** | 120 種 | ひかる おまもり（色ちがいの出やすさ、案） |
| Q54 | ミツケ | しまの こ | みせて | **みつけた いきもの**：時の島ごとの子を 1 匹ずつ（4 種） | 到着 | 時のカプセル（案） |
| Q55 | ミツケ | オトギ | つづき | **みつけて／みつけないで**（4 段）：§3.9 | 困りごと | 試練が開く |
| Q56 | イタダキ | かざうけの こ | たたかい | **かっくう きょうそう**：滑空のコースのタイムと 3 戦 | 到着 | 帆の色がえ |
| Q57 | イタダキ | トウゲ | つづき | **そらの はしり**（4 段）：§3.9 | 困りごと | 試練が開く |
| Q58 | モトイ | いんちょうクガ | つづき | **ふうじ しょこの そのあと**（クリア後 3 段）：封じ書庫の記録を各ハブの分所に届け、町の人の反応を聞く | `mh_game_clear` | 院長の測りの竿（持ち物） |
| Q59 | ノロシ | ウスズミ（霧守） | つづき | **きりもりの しごと**（クリア後 3 段）：描かないと決める場所を 3 つ選び、そこに「よはくの しるべ」を置く | `mh_game_clear` | 霧の持ち物、霧守の称号 |
| Q60 | どこでも | ニジミ | つづき | **ニジミの なぞなぞ**（クリア後 3 段）：各ハブの立て札に残された なぞなぞ を解く | `mh_game_clear` | ニジミの帽子（見た目） |

- 第1幕で受けられる依頼：Q01〜Q28 のうち条件の合うもの。縦切り（P2）には ★ と Q04・Q05・Q06・Q08 を入れる（台本 §11.28）。
- 連続の話（つづき）：Q03（はりばこ）、Q09（まいごの手紙・地方をまたぐ）、Q13（ケイの家）、Q16/Q19/Q25/Q40/Q42/Q47/Q55/Q57（しるべ守ごとの寄り道の話）、Q29（渡し舟）、Q34（隊商）、Q35（いきものの ちず）、Q58〜Q60（クリア後）。

---

## 8. 伝承（集めもの）31

> 石碑（いしぶみ）・古地図の切れはし・日誌のページ。読むと そくずちょう の「うしなわれた ちず」が少しずつ埋まり、最後に「はじまりの ちずかき」の地図が完成する。はじめは公式の英雄の話、途中から疑い、最後に真実。

| # | 種類 | 場所 | ひとことの中身 |
|---|---|---|---|
| 1 | いしぶみ | ニイハリ（村の広場） | 「そらは ふたつ、 みちは ひとつ。 きりが かくし、 きざみが とめる」 |
| 2 | 古地図① | しおかぜみち（入り江の小島・うきぐ） | 今より島の多い海岸線。北の海に島の点がたくさん |
| 3 | いしぶみ | モトイ 原点石 | 「すべての ちずは ここから はじまる ― そくずたいちょう スミナワ ハジメ」 |
| 4 | 記録 | モトイ 測図院 1 階の展示 | 公式の記録「そらの おおあれ」：「きりの まもの が そらを さき、 たいちょう が ちほうを すくった」 |
| 5 | いしぶみ | アシナミ しおみばしら | 「しおは うそを つかない。 うそを つくのは ひとの め」 |
| 6 | 日誌（隊員 1） | しずみ みはりとう 2 階 | 「しまが うごく。 くいで とめよ と たいちょうは いう」 |
| 7 | 古地図② | タカユカ（ヒシの くすりごや） | 三角州の先に「きりの もん」の印。今の地図にはない |
| 8 | いしぶみ | ハテナシ いしの わ | 「かぜの とおりみち。 ひとは ふまず、 そらへ かえす」 |
| 9 | うた | ワダチ（夜の焚き火の歌） | 「ひゃくねん まえ、 そらから いしが ふった。 かわが さかさに ながれた」 |
| 10 | 落書き | べにの こうどう B1（つち） | 「べにの インクで そらを かく。 たいちょうは そらが ほしい」 |
| 11 | 古地図③ | ベニガラだに（ひがしの メサ・かざうけの ほ） | 島々に 7 つの「×」と「きざみぐい」の文字 |
| 12 | いしぶみ | ヒトスジの わたし | 洪水の印「そらの さけた ひ、 かわは うみから やまへ ながれた」 |
| 13 | 帳面 | ヨツツジ（市の古い帳場） | 商人の記録「そくずたい と しまの いしを うる やくそく」 |
| 14 | 日誌（隊員 2） | うもれた かんそくじょ B1 | 「きざみぐい を うつ たびに ぬし が なく。 わたしは もう うちたくない」 |
| 15 | 古地図④ | フイゴ（ヤスリの工房） | 方位の図に「ふたつの きた」。ひとつは北の星、もうひとつは空の継ぎ目 |
| 16 | いしぶみ | ネユキ（湖のほとりのオーロラの石） | 「ひかりの おびは そらの みちを さす」 |
| 17 | 日誌（薬師） | シラカバ（先代の小屋） | 「きりは きずを ふさぐ ほうたい。 はがせば ちが でる」 |
| 18 | 壁画 | ソコゾラ ちていこの底（もぐりめん） | 上の空と下の空。霧の主と刻みの主が向かいあい、あいだに 1 本の道 |
| 19 | 古地図⑤ | ほしぞこの ほら | 地の底から見た島々の「根」。島は海の底でつながっていない |
| 20 | いしぶみ | ノロシ のろし台の土台 | 「きりに まよう ひとの ために ひを ともす。 ただし きりを うらむな」 |
| 21 | 日誌（隊員 3） | ミシラズ（夜の島） | 「たいちょうは きりの ぬし を おいはらえ と めいじた。 わたしたちは ぬしを いしで おった」 |
| 22 | うた | ミツケじま | 「みつけないで、 わたしたちを。 みつけて、 まいごの こ を」 |
| 23 | いしぶみ | きりの ね | 「やぶれた そらを つつむ もの、 ここに ねむる」 |
| 24 | 古地図⑥ | てんの いただき | 天測の塔から空へのびる 1 本の線。その先に「ソラツギ」の文字 |
| 25 | 日誌（乗り手） | イタダキ（村の古老の家） | 空が裂けた日を見た人の記録「とうの うえで ひかりが はじけ、 そらに ひびが はしった」 |
| 26 | メモ | トオミじま（遠見台の下） | ウスズミの字「わたしは しょこで それを よんだ。 だれにも いえなかった」 |
| 27 | 裏日誌① | ヨハク団 本拠 3 階 | ハジメの字「わたしは そらが ほしかった。 だれより さきに、 だれより たかく」 |
| 28 | 裏日誌② | 天測の塔 北の階 | 「きりの ぬし の せいに した。 ゆるせ。 ゆるされなくて いい」 |
| 29 | 封印記録 | モトイ ふうじ しょこ | 2 代目院長「この きろくは いんの めいよの ため ふうずる」 |
| 30 | 古地図⑦（最後） | 天測の塔 いちばん上 | はじまりの ちずかき の地図。島々のところが余白で、「よはくは まだ みぬ もの の ため」 |
| 31 | いしぶみ | 雲の通い路（クリア後） | 「ふたつの そらの あいだに みち あり。 あるく もの が いる かぎり」 |

- わらべうたの 3〜4 行目は #17（とめすぎ たらば そらが さけ）と #20（かくしすぎ たらば ひとが まよう）の近くの石に分けて刻む（読むと 1.2 のうたが完成する）。
- 裏日誌の写し（ツヅリが渡す）は #27 と同じ文（本物を本拠で読む）。

---

## 9. 物語が求めるモンスターの役（MONSTERS.md への申し送り）

台本の `{sp:...}` は下の仮の id。MONSTERS.md で種族が決まったら置きかえる。

| 仮の id | 役 | 出る所 | 物語からの望み |
|---|---|---|---|
| `starter_g` `starter_f` `starter_w` | 【くさの最初の1匹】【ほのおの最初の1匹】【みずの最初の1匹】（3 段進化） | ニイハリの集会所 | 測図や海辺の村に合う見た目だとうれしい（例：地図・羅針・潮の気配）。ナタやのりくらの動きができる大きさ |
| `hakobe_partner` | ハコベの相棒（しおだまり育ち） | ハコベ | 小さな水辺の生き物。第2幕のタッグのあと進化 |
| `herd_young` `herd_adult` `herd_leader` | ハテナシの群れ（ノーマル、3 段） | ハテナシ・アブミ | 群れで歩く草食。子は押されると前へ歩く（試練の謎） |
| `windseed` | かぜみちに乗る生き物 | ハテナシ | 綿毛や種のような、風に乗る子（Q20） |
| `fogling` | 霧の中にしかいない子 | 霧のできごとの間だけ | ハコベが気づく。霧が晴れると いなくなる |
| `tidelight` | 夜の しおだまり で光る子 | ニイハリ | Q01 |
| `painter_pet` | ぬりての連れ | ヨハク団 | 絵の具・インク・刷毛の気配のある子（ぬりての手持ちの定番） |
| `fog_lantern` | 霧のランタンに宿る子 | ヨハク団・幹部 | 霧晶とつながる |
| `abumi_ace` ほか | しるべ守 8 人のエース | 試練 | §3.9 の戦い方に合う |
| `kuga_ace` | 院長の相棒 | 天測の塔 | 大地を測るような大きな じめん／ドラゴン |
| `kiri_lord` | 【霧の主】 | きりの ね | 霧・包帯・やわらかさ。うすい布のような翼。タイプは MONSTERS で（案：みず／フェアリー） |
| `kizami_lord` | 【刻みの主】 | 天測の塔 | 刻み・杭・測りの線。重く幾何学的。のみ のような尾（案：じめん／はがね） |
| `gatekeeper` | 【空路の門番】（幻） | 雲の通い路 | 雲の渡し守。旅人を試す。体験版の「橋の守り手」と役が重ならない見た目（案：ひこう／ゴースト） |
| `nushi_hatenashi` | ハテナシの ぬし | 北の おか | 群れの長の大きな個体でもよい（Lv 24） |

### 9.1 決まった種族（MONSTERS.md との対応）

台本の `{sp:仮id}` は、書き起こすときに下の id に置きかえる。名前は MONSTERS.md が正。

| 仮の id | 決まった種族（id／名前） | メモ |
|---|---|---|
| `starter_g` `starter_f` `starter_w` | `mebaku` メバク／`hikoro` ヒコロ／`hariko` ハリコ | 進化：シダバク→コケヤマ、ススロウ→ノロシガミ、ナミバリ→キタボシ |
| `hakobe_partner` | `yadomochi` ヤドモチ | しおだまり育ち。かいがらの姿。第2幕のタッグのあと進化 |
| `herd_young` `herd_adult` | `hanekoma` ハネコマ → `ashinami` アシナミ | 群れは 2 段。試練の「押すと前へ歩く子」は ハネコマ |
| `herd_leader`・`nushi_hatenashi` | `ashinami` アシナミ（ぬし Lv24） | |
| `windseed` | `itomaki_mihate` イトマキ（ミハテの姿） | 風の強い朝に多い。Q20 |
| `fogling` | `hanegai` ハネガイ | 本来は霧の群島の種族。霧のできごとの間だけ現れる（第3幕の伏線） |
| `tidelight` | `hanegai` ハネガイ（夜の しおだまりに 迷いこんだ 1 匹） | Q01。つかまえられない見せるだけの出会いにしてもよい |
| `painter_pet` `fog_lantern` | P3 で決める（縦切りの ぬりては 体験版の種族と 大草原の 種族で 組む） | |
| `abumi_ace` | `ashinami` アシナミ（段階 0〜1 は ハネコマ） | ノーマルの しるべ守 |
| `kiri_lord` | `hitoyojima` ヒトヨジマ（みず／ゴースト） | 【霧の主】 |
| `kizami_lord` | `ishibumi` イシブミ（いわ／はがね） | 【刻みの主】 |
| `gatekeeper` | `amanoseki` アマノセキ（でんき／ドラゴン、幻） | 【空路の門番】 |
| （MONSTERS で足した） | `hoshiyomi` ホシヨミ（あく／エスパー） | クリア後に ミハテを うろつく 準伝説（夜・晴れ）。物語での 前ぶれは P3 で決める |

---

## 10. 会話の量の目安

| | 体験版 | 本編の目安（3〜4 倍） |
|---|---|---|
| マップの会話（`s.say`） | 約 800 | **2,800〜3,200** |
| トレーナーの言葉（intro/lose/after） | 約 450 | 1,400〜1,600 |
| 町の人 1 人あたり | 1〜2 | 2〜4（物語の 3 段で変わる） |
| しるべ守 1 人あたり | 10〜15 | 60〜100（寄り道の話を入れて） |
| P2 縦切り（§11） | — | 約 750 |

- ふやし方：町の人を「まだ／最中／あと」の 3 段にする、寄り道の話を入れる、夜だけの人を置く、つれあるきの子に話しかける（反応の言葉）、依頼の会話。
- へらす所：説明だけの立て札。立て札は 2 行で済ませ、説明は人に言わせる。

---

## 11. P2 縦切りの台本（序章 → ハテナシの試練 と そのあと）

> そのまま `s.say()` に写せる形。順番は遊ぶ順。分かれ目は【 】、命令は ▶。
> 縦切りの範囲は WORLD.md §10。縦切りでしか使わない会話には ［たいけんばん］ と書いた（本編では消す）。

### 11.0 台本の書式
- 1 行が 1 回の会話（`s.say(text, name)`）。`話し手: ことば`。話し手のない語り・できごとは `—: ことば`。
- `\n` は改行（1 回 2 行まで）。
- `▶` はイベントの命令：`give <id> [数]`、`giveMon`、`battle <trainer> [canLose]`、`set <flag>`、`heal`、`move`、`hide`、`bgm`、`cry` など（`src/world/types.ts` の ScriptCtx の名前）。
- `?` は はい／いいえ（`s.yesno`）。`#` は選択肢（`s.choose`）。
- `{player}` 主人公の名前。`{sp:<仮id>}` モンスターの名前（§9）。`{sp:lead}` は手持ちの先頭。`{sp:kei_pick}` はケイの取った 1 匹。
- 話し手の表示名：ナガメはかせ／クガいんちょう／ケイ／ハコベ／おばあちゃん／フセン／アブミ／コマ／タビ／くらやの じいさん。

---

### 11.1 オープニング（`niihari_home_2f` の onEnter。`mh_intro_done` が ないとき）

```
▶ がめんは くらい まま。bgm mh_title（しずかに）
—: むかし むかし、 そらは\nふたつ あった と いう。
—: ひとつは わたしたちの\nあたまの うえに。
—: もう ひとつは くもの\nずっと ずっと むこうに。
—: ふたつの そらの あいだには\nいっぽんの みちが かよって いた。
—: けれど いまでは その みちを\nおぼえて いる ものは いない。
▶ sfx page（ほんを とじる おと）
ナガメはかせ: …… あっ、 ごめん ごめん！\nむかしばなしを よみあげてた ところ。
ナガメはかせ: やあ！ はじめまして！\nわたしは ナガメ。
ナガメはかせ: ミハテちほうの そくずいんで\nいきものの しらべものを してるの。
ナガメはかせ: そくずいん って いうのは\nちほうの ちずを つくる ところ。
ナガメはかせ: ミハテの ちずは ね、\nまだ はんぶんも まっしろ なんだ。
ナガメはかせ: しかも ときどき しまや みちが\nちずから きえて しまうの。
ナガメはかせ: ふしぎ でしょ？ だから いつも\nあたらしい なかまを さがしてる。
ナガメはかせ: …… そう、 きみ みたいな こをね！
ナガメはかせ: まずは きみの なまえを\nおしえて くれる？
▶ nameInput player（しょきの なまえ ミチ）
ナガメはかせ: {player}！ いい なまえ。\nちずの すみっこに かいて おくね。
ナガメはかせ: それと…… たびの きびしさは\nひとそれぞれ。 どのくらいが いい？
▶ むずかしさを えらぶ（体験版の chooseDifficulty と おなじ ながれ。話し手だけ ナガメはかせ）
ナガメはかせ: よし、 きまり！
ナガメはかせ: さあ、 めを さまして！\nニイハリの はまで まってるよ！
ナガメはかせ: しろい ところを いっしょに\nうめに いこう！
▶ set mh_intro_done → fadeIn（あさ）
```

### 11.2 じぶんの へや（`niihari_home_2f`）

```
【つくえ：mh_letter_read が ないとき】
—: つくえの うえに てがみが ある。\nそくずいんの しるしが おしてある。
—: 『そくずいん みならい\nごうかくの おしらせ』
—: 『{player} どの。 あなたを そくずいんの\nみならいと して むかえます』
—: 『はじめの しごとは\nニイハリの ひがたの ちずづくり』
—: 『はまの しゅうかいじょで\nナガメはかせが まって います』
—: 『そくずいんちょう クガ』
—: …… なんど よんでも\nむねが どきどき する。
▶ set mh_letter_read
【つくえ：そのあと】
—: ごうかくの てがみ。\nだいじに しまって おこう。

【かべの ちず】
—: {player}が かいた むらの ちず。\nしおだまりに ぜんぶ なまえが ある。
—: 『おおガニの ねどこ』『ひとでの ひろば』\n『まんげつ だまり』……。

【ほんだな】
—: 『ミハテの いきもの』\n『しおの よみかた』
—: 『ちずの かきかた はじめの いっぽ』\n…… ページが ぼろぼろだ。

【まど：ひきしお（ひる・よる）】
—: まどの そとに うみが みえる。\nしおが ひいて、 ひがたが ひかってる。
【まど：みちしお（あさ・ゆう）】
—: まどの そとに うみが みえる。\nしおが みちて、 なみが ちかい。
【まど：よる（つけたし）】
—: とおくで ともしびごやの\nあかりが ゆれている。

【ベッド】
—: ゆうべは ちずの ゆめを みた。\nしろい ところが うまっていく ゆめ。

【パソコン】
—: {player}は パソコンの スイッチを いれた！
▶ pc
```

### 11.3 いえの 1かい（`niihari_home_1f`）

```
【おばあちゃん：mh_letter_read が ないとき】
おばあちゃん: おはよう {player}。\nはやおき だね。
おばあちゃん: つくえの うえの てがみ、\nもう よんだかい？

【おばあちゃん：てがみ あり・mh_got_starter なし】
おばあちゃん: …… よんだんだね。\nおめでとう、 みならいさん。
おばあちゃん: ナガメせんせいが はまの\nしゅうかいじょで まってるよ。
おばあちゃん: となりの ハコベちゃんも\nけさから そわそわ してたねえ。

【おばあちゃん：mh_got_starter あり・mh_prologue_survey なし】
おばあちゃん: おや、 あいぼうが できたのかい。\nいい めを した こ だね。
おばあちゃん: ひがたは しおが かわると\nあっと いうまだよ。 きを おつけ。

【おばあちゃん：mh_prologue_survey あり・mh_got_compass なし】→ 11.9

【おばあちゃん：mh_got_compass あり（かいふく）】
おばあちゃん: おかえり。 すこし\nやすんで おいき。
▶ heal
おばあちゃん: うん、 みんな いい かおだ。\nいって らっしゃい。
【かいふく：mh_initiated あり なら つけたす】
おばあちゃん: その わんしょう…… なつかしいねえ。\nにあってるよ。

【ラジオ】
—: ラジオから しおの よほうが\nながれている。
—: 『きょうの ひきしおは ひると よる。\nみちしおは あさと ゆうがた です』

【しゃしん】
—: わかい ころの おばあちゃんの\nしゃしん。
—: うでに なにかの わんしょうを\nつけている。
【しゃしん：mh_initiated あり】
—: …… そくずいんの わんしょう だ！\nおばあちゃんも みならい だったんだ。

【なべ】
—: かいの スープが ことこと いってる。\nいい におい……。
```

### 11.4 ニイハリむら（`niihari`）

#### ハコベとの であい（家の前の trigger。mh_letter_read あり・mh_met_hakobe なし）
```
▶ exclaim hakobe → ハコベが かけよって くる
ハコベ: {player}ーっ！ おはよう！
ハコベ: きいた？ きいた！？ きょう\nそくずいんの ふねが きてるんだよ！
ハコベ: ナガメせんせいって ほら、\nいきもの はかせの ひと！
ハコベ: わたしね、 ナガメせんせいの\nじょしゅに なれたんだ！
ハコベ: {player}は みならい でしょ？\nえへへ、 いっしょに いけるね！
ハコベ: この こも あいさつ したいって。\nね、 {sp:hakobe_partner}！
▶ cry hakobe_partner
ハコベ: しおだまりで ひろった ときは\nこんなに ちいさかったのにね。
ハコベ: さ、 しゅうかいじょへ いこ！\nはまの ほうの おおきい たてもの！
▶ move hakobe（したへ はしって きえる）／set mh_met_hakobe
```

#### きたの でぐち（とめる trigger）
```
【mh_got_starter なし】
ハコベ: {player}ー！ そっちじゃ ないよー！\nしゅうかいじょは はまの ほう！
▶ move player d
【mh_got_starter あり・mh_got_compass なし】
ハコベ: まって まって！\nおばあちゃんが よんでたよ！
▶ move player d
```

#### むらの ひと
```
【りょうしの タツゾウ：mh_prologue_survey なし】
りょうしの タツゾウ: しおが ひくと ひがたに\nみちが できる。 みちると うみの そこさ。
りょうしの タツゾウ: しおの じかんは ラジオで いってるぞ。\nひるまと よるが ひきしおだ。
【りょうしの タツゾウ：そのあと】
りょうしの タツゾウ: みならいに なったって？ やるなあ！\nこんど おきの こじまも かいてくれよ。

【あみを つくろう おばさん】
おばさん: ニイハリは まだ 20ねんの むら。\nみんな よそから きた ひとばかりさ。
おばさん: だから この あたりには まだ\nなまえの ない ばしょが たくさん あるの。

【こども トビ（おとこのこ）：mh_initiated なし】
トビ: ひがたの むこうの こじまに\nおばけ ガニが いるんだって！
トビ: …… ほんとは ただの\nおおきい カニ だけどね。
【こども トビ：mh_initiated あり】→ 依頼 Q01（11.28）

【こども（おんなのこ）】
おんなのこ: ハコベちゃんね、 きのうの よる\nずっと うみを みてたよ。
おんなのこ: きりの むこうに しまが みえたって。\nちずには ない しまだって！

【むらおさ：mh_got_starter なし】
むらおさ: けさ そくずいんの ふねが ついたよ。\nナガメせんせいと、 もう ひとり。
むらおさ: スミナワけの ぼっちゃん らしい。\nあの ゆうめいな ちずやの……。
【むらおさ：そのあと】
むらおさ: {player}が そくずいんの みならいか。\nむらの ほこりだよ。 がんばりなさい。

【ともしびもり（はとばの さき）】
ともしびもり: この むらの はじめの ちずは\nきみの おばあさんが かいたんじゃ。
ともしびもり: きれいな ちずでな。 わからない\nところは わからないと かいて あった。
ともしびもり: ちずに うそを かかん ひと\nじゃった。 いまも そうじゃろ。
【ともしびもり：よる】
ともしびもり: よるに なると ひがたの しおだまりが\nひかるんじゃ。 ふしぎな もんじゃろ。
```

#### たてふだ・しらべるもの
```
【むらの たてふだ】
—: ニイハリむら\nしおと ともに いきる ひらきの むら
【ひがたの たてふだ】
—: この さき ひがた\nしおの じかんに きを つけよう
【いしぶみ（伝承 1・めじるし）】
—: ふるい いしぶみ。 こどもの うたが\nほって ある。
—: 『そらは ふたつ、 みちは ひとつ。\nきりが かくし、 きざみが とめる』
—: …… その さきは けずれて\nよめない。
▶ （そくずちょうを もっていれば）めじるし
【そくずいんの ふね】
—: そくずいんの ふね。\nほに コンパスの もようが ある。
【ゆうびんうけ】
—: {player}の いえの ゆうびんうけ。
—: ハコベの いえの ゆうびんうけ。\nかいがらで かざって ある。
【めじるしを かいたとき（どこでも おなじ）】
—: めじるしを そくずちょうに\nかきこんだ！
```

#### むらの いえの なか
```
【ハコベの おかあさん：mh_got_starter なし】
ハコベの おかあさん: ハコベなら あさ はやく とびだして\nいったわ。 どろんこに ならないと いいけど。
【ハコベの おかあさん：そのあと】
ハコベの おかあさん: あの こ、 じょしゅに なれたって\nおおはしゃぎ。 よろしくね、 {player}ちゃん。
【ハコベの へやの すいそう】
—: すいそうの なかで ちいさな\nいきものが すいすい およいでいる。
—: 『かんさつ にっき 214にちめ』と\nかいた ノートが ある。

【むらおさの いえ：かべの ちず】
—: むらの ちず。 すみに ちいさく\n『イト』と サインが ある。
【むらおさの おくさん】
おくさん: むらおさは しゅうかいじょで\nおきゃくさまの おもてなし よ。

【ともしびごや：ランプ（めじるし）】
—: おおきな ランプ。 まいばん\nうみに あかりを とどける。
```

### 11.5 はまの しゅうかいじょ：最初の 1 匹（`niihari_hall`。mh_got_starter なし）

```
▶ 入ると trigger。ナガメ・ケイ・ハコベ。ケイは かべの ちずを みている
ナガメはかせ: あっ きた きた！\n{player}、 ようこそ！
ナガメはかせ: あらためて。 そくずいんの\nいきもの はんの ナガメです！
ナガメはかせ: こっちの こは {player}と\nおなじ きょうからの みならいさん。
▶ face kei（こちらを むく）
ケイ: …… スミナワ ケイ。
ケイ: スミナワけの なまえくらい\nきいた ことが あるだろ。
ケイ: ミハテの はじめての ちずを\nかいた いえだ。
ケイ: この かべの ちず、 みてたんだけど\nずいぶん ざっくり してるな。
ハコベ: あーっ！ それ {player}が\nかいた ちずだよ！
ケイ: …… しおだまりの かず。\nこれ、 ぜんぶ かぞえたのか？
ケイ: 27こ……。 ふねから みてきた\nかずと、 あってる。
ケイ: …… ふん。 しろうとに しては\nわるく ない。
ナガメはかせ: はいはい、 なかよく ね！
ナガメはかせ: さて！ みならいの はじめての\nしごとは ニイハリの ひがたの ちず。
ナガメはかせ: でも ひとりで ひがたに でるのは\nあぶない。 あいぼうが いるの。
ナガメはかせ: この つくえの 3つの カプセルに\nモンスターが はいってるよ。
ナガメはかせ: くさの {sp:starter_g}、\nほのおの {sp:starter_f}、
ナガメはかせ: みずの {sp:starter_w}。\nさあ、 すきな こを えらんで！
▶ starter [starter_g, starter_f, starter_w] → setVar starter
▶ giveMon（えらんだ こ、Lv 5）
ナガメはかせ: その こに きめたのね。\nきっと いい あいぼうに なるよ。
▶ move kei（つくえへ）
ケイ: じゃあ ぼくは こいつだ。
—: ケイは {sp:kei_pick}を\nうけとった！
ケイ: {player}の えらんだ こには\nこいつが いちばん つよい。
ケイ: ぼくは いちばんで そくずしに なる。\n…… まあ、 よろしく。
ハコベ: もー！ ケイくん いじわる！
ハコベ: …… でも、 ちょっと わかる。\nわたしも まけたく ないもん。
ナガメはかせ: それから これ。 みならいの\nだいじな どうぐ だよ。
▶ give dex
ナガメはかせ: モンスターずかん。 であった こが\nじどうで のって いく ノートよ。
▶ give sokuzucho
ナガメはかせ: こっちは そくずちょう。\nあるいた ところが ちずに なるの。
ナガメはかせ: めじるしを しらべたり、\nしるべいしに さわっても かきこまれる。
▶ give capsule 5
ナガメはかせ: カプセルも 5つ。 よわらせてから\nなげるのが コツね。
ナガメはかせ: ひがたには しるべぐいが 3ぼん。\nぜんぶ さわって きて ほしいの。
ナガメはかせ: しおが ひいてる いまの うちに。\nみちて きたら すぐ もどること！
ケイ: …… まった。
ケイ: ひがたに でる まえに\nたしかめたい ことが ある。
ケイ: おまえの {sp:lead}と ぼくの {sp:kei_pick}、\nどっちが つよいか。
ケイ: おもてに でろ。 しょうぶだ。
▶ move kei（そとへ）／hide kei／set mh_got_starter
ハコベ: …… もう！ ほんとに いっちゃった。
ハコベ: {player}、 だいじょうぶ？\nわたし おうえん してるからね！

【あとで ナガメに はなしかけたとき（mh_prologue_survey なし）】
ナガメはかせ: ひがたの しるべぐいは 3ぼん。\nしおが みちる まえに ね！
```

### 11.6 ケイとの しょうぶ 1（集会所の前の trigger）

```
ケイ: きたな。
ケイ: スミナワけの なまえに かけて、\nまける わけには いかない。
▶ battle mh_kei1_<abc> canLose（bgm mh_rival_battle）
【かったとき】
ケイ: …… ふん。 いまのは こいつの\nちょうしを みた だけだ。
【まけたとき】
ケイ: これが じつりょくの さだ。\n…… でも、 わるく なかった。
（つづき）
ケイ: ひがたの くい、 どっちが はやく\nさわれるか…… と いいたい けど。
ケイ: ぼくは さきに モトイへ もどる。\nいんちょうに ほうこくが あるんだ。
ケイ: …… また あおう。 つぎは\nもっと はっきり させてやる。
▶ move kei（きたへ）／hide kei／set mh_kei1_done
▶ ナガメが しゅうかいじょから でてくる
ナガメはかせ: ふたりとも おつかれさま！\nちょっと げんきに して あげる。
▶ heal
ナガメはかせ: ケイくんは まじめ すぎるのよね。\nわるい こじゃ ないから。
ナガメはかせ: さ、 ひがたへ どうぞ！\nハコベも いっしょに いって あげて。
ハコベ: まかせて！ ひがたは わたしの\nにわ みたいな もの だもん！
```

### 11.7 ひがたの そくりょう（`niihari` の干潟）

```
【ひがたに はいった とき（1かい）】
▶ しおを ひきしおに きめる（ものがたりの あいだ）
ハコベ: ここが ひがた！ いまは ひきしお\nだから ずっと とおくまで いけるよ。
ハコベ: しるべぐいは あそこと、 あそこと……\nあれ？ 3ぼんめが みえない。
ハコベ: とりあえず いって みよ！\nもぞもぞ してる すなに きを つけてね。
ハコベ: いきものが かくれてるの。\nでてきたら つかまえる チャンス だよ！

【しるべぐい（にし）】
—: しるべぐいだ。 てっぺんに\nそくずいんの しるしが ある。
—: {player}は しるべぐいに\nてを あてた。
—: そくずちょうに ひがたの\nにしがわが かきこまれた！
▶ set mh_stake_w
【1ぽんめ だったとき】
ハコベ: わあ！ ちずが ひとりでに\nかかれていく！ すごい すごい！

【しるべぐい（ひがし）】
—: しるべぐいだ。 てっぺんに\nそくずいんの しるしが ある。
—: {player}は しるべぐいに\nてを あてた。
—: そくずちょうに ひがたの\nひがしがわが かきこまれた！
▶ set mh_stake_e
【2ほんめ だったとき】
ハコベ: あと 1ぽん！\nこじまの ちかく かな？

【ぬかれた くい（2ほん さわった あと、 みなみの あな）】
—: …… くいが ぬかれた あなが ある。
—: そばの いわに しろい ペンキで\nまるが かいてある。
—: なかが からっぽの まる だ。
ハコベ: しるべぐいが ぬかれてる……！
ハコベ: だれが こんな こと するの？\nみんなの めじるし なのに。
ハコベ: この しろい まる、 なんだろう。\nいたずら…… じゃ ない よね。
▶ sfx なみ／shake（すこし）
—: ザザーン……
ハコベ: あっ！ しおが みちて きた！
▶ しおを みちしおへ（みずが ひろがる えんしゅつ）
ハコベ: {player}、 こっち！\nとびいしの うえは しずまないよ！
▶ set mh_stake_missing（ここから はまへの とびいしだけ あるける）

【はまに もどった とき（trigger）】
ハコベ: …… はあ、 はあ。\nあぶなかったー！
ハコベ: しおって ほんとに あっと いうまに\nみちて くるんだね。
ハコベ: でも くいの こと、\nせんせいに しらせなきゃ！
```

### 11.8 ナガメへの ほうこく（`niihari_hall`。mh_stake_missing あり）

```
ナガメはかせ: おかえり！ あらら、\nふたりとも ずぶぬれ！
ハコベ: せんせい たいへん！\nしるべぐいが 1ぽん ぬかれてたの！
ハコベ: そばに しろい まるが\nかいて あって……。
ナガメはかせ: …… しろい まる。\nなかが からっぽの？
ナガメはかせ: うーん。 さいきん あちこちで\nきく はなし だね。
ナガメはかせ: いい？ しるべぐいや しるべいしは\nただの めじるし じゃ ないの。
ナガメはかせ: ちずに かいた ばしょを この\nだいちに 「とめて」おく ものなの。
ナガメはかせ: ミハテでは しるべいしが なくなると、\nそこから きりが わいて くる。
ナガメはかせ: きりの なかでは みちが ねじれて、\nあるいても あるいても もとの ばしょ。
ナガメはかせ: やがて だれも そこへ\nたどりつけなく なる。
ナガメはかせ: …… それを ミハテでは\n「ちずから きえる」って いうの。
ハコベ: ひがたが きえちゃうの！？
ナガメはかせ: 1ぽん くらいなら だいじょうぶ。\nあたらしい くいを すぐ おくるね。
ナガメはかせ: それより {player}！\nひがたの ちず、 みせて。
—: {player}は そくずちょうを ひらいた。
ナガメはかせ: …… うん、 りっぱ！\nみならいの しごと、 ごうかく です！
▶ jingle item
ナガメはかせ: つぎは モトイの そくずいんで\nにゅういんしき！
ナガメはかせ: むらの きたから 1ばん そくせんを\nいけば モトイ だよ。
ハコベ: そくせん？
ナガメはかせ: そくずいんでは みちの ことを\n「そくせん」って よぶの。
ナガメはかせ: はかって ひいた せん。\nだから そくせん。
ナガメはかせ: わたしは さきに ふねで もどるね。\nほうこく しなくちゃ。
ナガメはかせ: ハコベは {player}と いっしょに\nあるいて おいで。
ナガメはかせ: とちゅうの いきもの、\nしっかり しらべて くるのよ！
ハコベ: はーい！
ナガメはかせ: {player}、 でかける まえに\nおばあさんに あいさつ してね。
▶ set mh_prologue_survey／hide nagame（ふねへ）
```

### 11.9 おばあちゃんの はりばこ（`niihari_home_1f`。mh_prologue_survey あり・mh_got_compass なし）

```
おばあちゃん: おかえり。 …… おや、\nなにか あったって かおだね。
—: {player}は ひがたの ことを\nはなした。
おばあちゃん: …… そうかい。\nしるべぐいがね。
おばあちゃん: しろい まる……。\n…… まさか ね。
おばあちゃん: {player}。\nこれを もって おいき。
▶ give harikobako
—: {player}は おばあちゃんの\nはりばこを てにいれた！
おばあちゃん: むかし ある ひとから もらった\nほうい じしゃく さ。
おばあちゃん: きりの なかで まよったら、\nその はりを みなさい。
おばあちゃん: …… ときどき おかしな ほうを\nさすけど ね。 ふふ。
おばあちゃん: それから……\nこれは ないしょの はなし。
おばあちゃん: ばあちゃんも むかし、 ほんの すこし\nそくずいんに いたんだよ。
おばあちゃん: その はなしは また こんど。\nすこし やすんで いきなさい。
▶ heal
おばあちゃん: いって おいで、 みならいさん。\nつかれたら いつでも かえって おいで。
▶ set mh_got_compass
```
- だいじなもの の説明：「はりばこ」＝『ふるい ほうい じしゃく。 きりの なかで ただしい みちを さす。 ときどき へんな ほうを むく』

### 11.10 たびだち（`niihari` 北の出口。mh_got_compass あり・mh_left_village なし）

```
ハコベ: {player}！ じゅんび できた？
ハコベ: おかあさんに 「どろだらけで\nかえって こないでね」って いわれちゃった。
ハコベ: …… むりだよね、 そんなの！\nえへへ。
ハコベ: そくせんの くさむらにも いきものが\nいっぱい。 しらべながら いくね！
ハコベ: {player}は さきに いってて！\nモトイで あおう！
▶ move hakobe（くさむらへ）／hide hakobe／set mh_left_village
```

### 11.11 しおかぜみち（`sokusen1`）

```
【みなみの たてふだ】
—: 1ばん そくせん しおかぜみち\nきた モトイ ・ みなみ ニイハリむら
【きたの たてふだ】
—: この さき モトイ\nちずの はじまる かわぐちの まち
【しろく ぬられた たてふだ（めじるし）】
—: たてふだが しろく\nぬりつぶされている。
—: …… かろうじて 『ベニガラ』と よめる。\nすみに しろい まるの しるし。
【ベニガラの もんの たてふだ】
—: ベニガラだに ゆき\nみならいの わんしょうを みせること

【くすりを くれる むすめ（1かいだけ）】
たびの むすめ: あっ、 はじめて たびに でる ひと？\nかおに かいて あるよ！
たびの むすめ: これ おすそわけ！ モトイまで\nけっこう あるからね。
▶ give drop_s 2
たびの むすめ: くさむらで けがを したら\nつかって。 むりは しないでね！
【そのあと】
たびの むすめ: モトイの いこいのいえでは\nただで げんきに なれるよ！

【みならいの せんぱい ナオ（さがしもの ちゅう）】
ナオ: やあ、 しんいり？ ぼくも みならい。\n2ねんめ だけど あかしは まだ 0こ。
ナオ: しるべもりに ちずを みせても\n「あるきかたが たりない」って いわれて。
ナオ: …… ところで きみは、 あしで かせぐ\nタイプ？ あたまで かせぐ タイプ？
# あし／あたま
 あし: ナオ: いいね！ ちずは あるいた ぶんだけ\nこたえて くれるって いうし。
 あたま: ナオ: いいね！ でも あるかないと\nあたまも はたらかないんだよなあ。
ナオ: …… あれ、 ぼくの ものさし\nどこ いった……？
【mh_initiated あり なら、ナオは モトイへ うつる（依頼 Q05）】

【がけの うえの りょうし】
りょうし: この がけの したの いりえには\nふねか うきぐが ないと いけん。
りょうし: むかしの ちずの きれはしが\nながれついとる と きいたがのう。

【ベニガラの もんばん：mh_initiated なし】
もんばん: この さきは ベニガラだに。\nわんしょうの ない ひとは とおせないよ。
【ベニガラの もんばん：mh_initiated あり（本編）】
もんばん: わんしょう、 たしかに！\nがけの だんさには きを つけてね。
【ベニガラの もんばん：mh_initiated あり［たいけんばん］】
もんばん: ごめんね、 いま がけくずれの\nしらべちゅう なんだ。 とおれないよ。

【おかの うえ（trigger・1かいだけ。めじるし）】
▶ がめんが ゆっくり きたへ うごく
—: おかの うえから おおきな まちが\nみえる。
—: ヒトスジがわの かわぐちの まち、\nモトイ だ。
—: かわは きたへ、 きたへ……\nちずの しろい ところまで つづいている。
▶ がめんが もどる／set mh_saw_motoi
```

### 11.12 モトイ（`motoi`）

```
【みなみの もん（trigger・1かいだけ）】
もんばん: ようこそ モトイへ！\nミハテの ちずが はじまる まち だよ。
もんばん: その かお…… みならいさん だね？\nそくずいんは まちの まんなか。
もんばん: やねに おおきな コンパスが ある\nたてものさ。 まよったら みあげてごらん。
▶ set mh_arrived_motoi
【みなみの もんばん：そのあと】
もんばん: まちの そとは そくせん。\nくさむらには きを つけてね。

【げんてんせきの たてふだ】
—: げんてんせき\nミハテの すべての ちずは ここから はかる
【げんてんせき（伝承 3・めじるし）】
—: おおきな いしに もじが ほってある。
—: 『すべての ちずは ここから はじまる。\nそくずたいちょう スミナワ ハジメ』

【げんてんせきの そばの ろうがくしゃ】
ろうがくしゃ: この げんてんせきから はかって\nミハテの ちずは かかれて おる。
ろうがくしゃ: 100ねんまえ、 「そらの おおあれ」\nと よばれる おおあらしが あった。
ろうがくしゃ: その あと スミナワ ハジメが\nすえた いし じゃ。 えらい ひとよ。

【ふんすいの そばの こども】
おんなのこ: ヨハクだん って しってる？\nしろい まるの マントの ひとたち！
おんなのこ: わるい こと してない って いう ひとも\nいるよ。 ふしぎ だよね。

【みなとの ふなのり】
ふなのり: さいきん うみの きりが こくてな。\nきのうまで みえた こじまが ない。
ふなのり: …… きりの なかに きえちまった\nって うわさだ。 こわい ねえ。

【いちばの さかなや】
さかなや: ヒトスジがわの みずと うみの みずが\nまじる ところは さかなが うまいよ！

【うんがの こ（はれ）】
うんがの こ: まちの すいろは ふねで\nどこへでも いけるんだって。
うんがの こ: うきぐが あれば じぶんで\nわたれるのになあ。
【うんがの こ（あめ）】→ 依頼 Q10（本編。縦切りでは ことばだけ）
うんがの こ: あめの ひは すいろで だれかが\nうたってるの。 きこえる？

【おおはしの おねえさん（ひる）】
おねえさん: この おおはしは よるに なると\nランタンが ともって きれい なの。
【おおはしの おねえさん（よる）】
おねえさん: ほら、 きれい でしょ？ かわに\nひかりが うつって みちが ふたつ。

【てあわせじょの まえの おとこ】
おとこ: てあわせじょ では まいしゅう\nちがう あいてと たたかえるぞ！
おとこ: あかしを 1つ もってる ひとから\nうけつけ だってさ。

【ひがしの もんの たびの しょうにん：mh_abumi_back なし】
しょうにん: ワダチの きゃらばんが こないんだ。\nもう 5にちも。
しょうにん: ハテナシの はらで なにか あったのかな。\nひがしの あぜみちの さき だよ。
【ひがしの もんの たびの しょうにん：mh_abumi_back あり】
しょうにん: きゃらばんが きた！ ワダチの\nにくまんじゅう、 たべた？ うまいぞ！

【とうだいもり】
とうだいもり: かわぐちの とうだいは むかし\nきたの うみへ ひかりを おくってた。
とうだいもり: てんそくの とうへの あいず だった\nらしい。 いまは きりで とどかんがね。

【さがしもの ずき】
さがしもの ずき: さがしもの ずきの わたし。\nヒントを ひとつ あげよう。
さがしもの ずき: 『しろい たてふだの みなみ、\nいわと いわの あいだ』…… ふふ。

【きたの もんばん】
もんばん: きたの そくせんは ヒトスジの わたしへ\nつづく。 けど いまは とおせない。
もんばん: みならいは みなみの 3くいきが\nおわってから。 いんの きまり なんだ。

【にしの もんばん：mh_initiated なし】
もんばん: わんしょうが ないと そとの\nくいきには いけないよ。
【にしの もんばん：［たいけんばん］】
もんばん: つつみが こわれて なおしてる\nところ。 しつげんへは まだ むりだよ。

【ひがしの もんばん：mh_initiated なし】
もんばん: わんしょうが ないと そとの\nくいきには いけないよ。
【ひがしの もんばん：mh_initiated あり】
もんばん: ひがしは ハテナシの はら。\nかぜが つよいから きを つけて！
```

#### スミナワ ちずてん（`motoi_suminawa`）
```
【ケイの おかあさん】
ケイの おかあさん: いらっしゃい。 ケイの ともだち？\nあの こ、 しっかり やってるかしら。
ケイの おかあさん: …… ケイには あねが いるの。\n3ねんまえに いえを でた きり。
ケイの おかあさん: あの こ、 それから ずっと\nひとりで せおいこんで いるのよ。
【かぎの かかった とびら】
—: 『ツヅリの へや』と かいた ふだ。\nかぎが かかっている。
【みせの ちず】
—: スミナワけの ちず。\nせんが まっすぐで うつくしい。
—: ちずの すみに\n『ハジメ』の いんが ある。
【かんばん（めじるし・そとから しらべる）】
—: スミナワ ちずてん\nミハテ いちばんの ちずを あなたに
```

#### いちば・みなとの じむしょ・てあわせじょ
```
【いちば（ひる）】
—: みなとの いちば。 あさどれの\nさかなが ならんでいる。
【いちば（よる）よいちの おやじ】
よいちの おやじ: よるだけの しなが あるよ！\nみて いって！
▶ shop（よる だけの しなもの）

【みなとの じむしょの ひと：Q04 の まえ】
じむしょの ひと: ふねの ちずを なおしたいのに\nはかりざおが とどかなくて……。

【てあわせじょの しはん：あかし 0】
しはん: あかしを ひとつ もって から\nおいで。 まって いるぞ。
【てあわせじょの しはん：あかし 1 から】
しはん: ここは てあわせじょ。 まいしゅう\nちがう 5にんが まっている。
しはん: 5にん ぬいたら しるしを あげよう。\nさあ、 てあわせ ねがおう！
```

### 11.13 そくずいん 1かい（`motoi_institute_1f`）

```
【フセン：mh_initiated なし】
フセン: そくずいんへ ようこそ！\nうけつけの フセンです。
フセン: あっ、 {player}さん！\nニイハリの みならいさん ですね。
フセン: にゅういんしきは 2かいの\nいんちょうしつ です。 どうぞ！

【おおきな ちず】
—: ミハテちほうの おおきな ちず。\nきたの ほうは ほとんど まっしろだ。
—: みなみの はしに ちいさく\nニイハリむらも かいてある。

【てんじ（伝承 4）】
—: 『そらの おおあれ』の きろく。
—: 『100ねんまえ、 きりの まものが\nそらを さき、 ちほうを あらした』
—: 『そくずたいちょう スミナワ ハジメ、\nこれを しずめ、 ちずを まもる』
—: かべに 「きりは ちずの てき」と\nおおきく かいて ある。

【いらいばん：mh_initiated なし】
—: いらいばん。 わんしょうが ないと\nうけられない みたいだ。

【せいずがかり】
せいずがかり: ちずは せんの あつまり。\nうその せんは いっぽんも だめ。

【どうぐがかり】
どうぐがかり: しらべどうぐは あかしの かずで\nつかう ゆるしが でるんだ。
どうぐがかり: どこの あかしでも かず さえ\nそろえば おなじ。 べんりだろ？

【みならい（1かい）】
みならい: ケイくん、 さっき ものすごい\nかおで 2かいへ いったよ。

【いきもの はんの へや：ナガメ（mh_initiated あり）】→ 依頼 Q06（11.28）
```

### 11.14 にゅういんしき（`motoi_institute_2f` に入ると trigger。mh_initiated なし）

```
▶ おくの つくえに クガ。そばに ナガメと ケイ
クガいんちょう: …… きたか。
クガいんちょう: わたしが そくずいんちょう クガだ。\nながい みちのり、 ごくろう。
クガいんちょう: スミナワ ケイ。\nニイハリの {player}。
クガいんちょう: これより ふたりを\nそくずいんの みならいと する。
▶ give wansho
—: {player}は みならいの わんしょうを\nてにいれた！
クガいんちょう: その わんしょうが あれば\nミハテの どこでも はかる ことが できる。
クガいんちょう: よく ききなさい。
クガいんちょう: ミハテの ちずは いまも\nはんぶんが しろい。
クガいんちょう: きみたちの しごとは その しろい ところを\nあるき、 はかり、 かきこむ ことだ。
クガいんちょう: ちほうには 8つの くいきが あり、\nそれぞれに 「しるべもり」が いる。
クガいんちょう: しるべもりは くいきの しるべいしを\nまもり、 その とちを よく しる もの。
クガいんちょう: しるべもりに くいきの ちずを\nみとめて もらえれば 「あかし」が でる。
クガいんちょう: あかしが 8つ そろったら、\nてんそくの とうで さいごの しけんだ。
クガいんちょう: しけんに うかれば、 きみたちは\nいちにんまえの そくずしと なる。
ケイ: …… いんちょう。 ひとつ いいですか。
ケイ: てんそくの とうへの みちは いま\nきりの なかだと きいて います。
クガいんちょう: …… そうだ。
クガいんちょう: 10ねん まえ、 とうへ わたる しま、\nトオミじまが きりに きえた。
クガいんちょう: いらい さいごの しけんは\nひらかれて いない。
クガいんちょう: だが きみたちが 8つ あつめる ころには\nなにかが かわって いるかも しれん。
ナガメはかせ: いんちょう、 けさ ニイハリでも\nしるべぐいが ぬかれて いました。
ナガメはかせ: そばの いわには\nなかが からっぽの しろい まる。
クガいんちょう: …… ヨハクだん か。
ケイ: ヨハクだん……？
クガいんちょう: 「ちずに よはくを」と いって、\nしるべいしを ぬいて まわる れんちゅうだ。
クガいんちょう: ばしょを きりに しずめ、\nちずから けして しまう。
クガいんちょう: みならいが あいてに する ものでは ない。\nみかけたら すぐ ほうこく せよ。
▶ sfx door（バン！）／ハコベが はしって くる
ハコベ: す、 すみませーん！\nおくれましたー！
ナガメはかせ: ハコベ……\nどろだらけ じゃない。
ハコベ: とちゅうで ぬまの いきものを\nみつけて、 つい……！
クガいんちょう: …… ふむ。 いきもの はんの\nじょしゅ だな。 げんきで よろしい。
クガいんちょう: さて。 はじめの くいきは 3つ。\nモトイの にし・ひがし・みなみ だ。
クガいんちょう: にしは アシナミしつげん。\nしおで みちが かわる ぬまの くに。
クガいんちょう: ひがしは ハテナシの はら。\nかぜの みちが はしる くさの うみ。
クガいんちょう: みなみは ベニガラだに。\nあかい がけと だんさの たに。
クガいんちょう: どこから いっても よい。\nじぶんの あしで きめなさい。
クガいんちょう: それから これを。\nみならいの はじめの しらべどうぐだ。
▶ give yabukiri
—: {player}は やぶきりナタを\nてにいれた！
クガいんちょう: とげの ある しげみを\nはらえる どうぐだ。
クガいんちょう: しらべどうぐは あかしが ふえる たびに\nつかう ことを ゆるす。
クガいんちょう: …… いじょうだ。 いきなさい。
クガいんちょう: ちずは あるいた ものに こたえる。
▶ set mh_initiated
ケイ: …… ぼくは みなみの ベニガラから いく。\nいちばん けわしい ところからだ。
ケイ: {player}。 さきに 8つ そろえるのは\nぼくだ。 おぼえて おけ。
▶ move kei（かいだんへ）／hide kei
ナガメはかせ: …… ケイくん、\nなんだか あせってるね。
ナガメはかせ: スミナワけは ゆうめいな いえ だから。\nいろいろ あるのかも しれない。
ハコベ: わたしは せんせいと しつげんの\nいきものを しらべに いくの。
ハコベ: {player}は どこから いく？
# にし アシナミしつげん／ひがし ハテナシの はら／みなみ ベニガラだに／まだ きめてない
 にし: ハコベ: しつげん！ じゃあ むこうで\nあえるかもね！
 ひがし: ハコベ: ハテナシの はら！ むれで くらす\nいきものが いるって ほんと かなあ。
 みなみ: ハコベ: ケイくんと おなじ！？\nけんか しないでね……。
 まだ: ハコベ: だよね！ フセンさんの いらいばんを\nみてから きめても いいかも！
ナガメはかせ: そうそう {player}。 そくずいんの\nとなりに みならい りょうが あるの。
ナガメはかせ: {player}の へやも あるよ。\nベッドも パソコンも ある。
ナガメはかせ: わたしは 1かいの いきもの はんに\nいるからね。 ずかん、 みせに きて！
▶ hide nagame／hide hakobe（1かいへ）／つぎの めあて

【クガ：そのあと】
クガいんちょう: …… まだ いたのか。\nちずは へやの なかでは かけんぞ。
【いんちょうの ひしょ：mh_initiated あり】→ 依頼 Q08（11.28）
```

### 11.15 依頼板の つかいかた（`motoi_institute_1f` フセン。mh_initiated あり・mh_quest_tutorial なし）

```
フセン: わあ、 わんしょう\nにあって ますよ！
フセン: こちらが いらいばん。 まちの\nこまりごとが はって あります。
フセン: いらいを うけると そくずちょうの\n「いらいの きろく」に のります。
フセン: おわったら いらいぬしに はなして\nくださいね。 おれいが もらえます！
フセン: さっそく ひとつ どうですか？\nみなとの じむしょへ とどけもの です。
? うけますか？
 はい: フセン: たすかります！ この はかりざおを\nみなとの じむしょへ おねがいします。
       ▶ give hakarizao（だいじなもの）／依頼 Q04 を うける
 いいえ: フセン: いつでも どうぞ。\nいらいばんは にげませんから！
フセン: それと、 まよったら そくずちょうの\n「つぎの めあて」を みてください。
フセン: いま なにを すると いいか\nメモが かいて あります。
▶ set mh_quest_tutorial

【フセン：そのあと】
フセン: いらいばんを みますか？
▶ 依頼板の がめん
```

### 11.16 みならい りょう（`motoi_dorm`）

```
【りょうの おばさん】
りょうの おばさん: ここは みならい りょう。\n{player}さんの へやは おくよ。
りょうの おばさん: つかれたら いつでも ねて いきなさい。\nごはんは でないけど ね！
【ベッド】
—: ふかふかの ベッド。\nやすみますか？
# つぎの じかんまで／あさまで／やめる
 （やすむ）—: {player}は ぐっすり ねむった……。
 ▶ heal／じかんを すすめる（仕組み担当と相談）
【つくえ】
—: しろい かみが ひろげてある。\nここに じぶんの ちずを かいていこう。
【まど】
—: まどから ヒトスジがわが みえる。\nきたへ ずっと つづいている。
【パソコン】
—: {player}は パソコンの スイッチを いれた！
▶ pc
```

### 11.17 モトイの そのほかの へや

```
【いこいのいえ（motoi_heal）の うけつけ】
うけつけ: いこいのいえへ ようこそ。\nモンスターを やすませますか？
? はい: ▶ heal → うけつけ: はい、 みんな げんきに\nなりましたよ。 いって らっしゃい！
  いいえ: うけつけ: また いつでも どうぞ。
【いこいのいえの すみの みならい】
みならい: きりの なかで まよったら\nいりぐちに もどされる だけ。
みならい: とじこめられる ことは ないから\nおちついて ね。

【よろずや（motoi_shop）】
てんいん: いらっしゃいませ！\nたびの そなえは よろずやで！
▶ shop
【よろずやの きゃく】
きゃく: カプセルは よわらせてから\nなげると いいって。 しってた？

【いえ 1（motoi_house1）：おかあさん】
おかあさん: ナガメせんせいは まいつき\nとおくの ひとに てがみを だすの。
おかあさん: くもの むこうの ひと だって。\nロマンチック よねえ。
【いえ 1：こども】
こども: おおきく なったら そくずしに なる！\nちずの まっしろな ところ ぜんぶ うめる！
【いえ 1：おじいさん】
おじいさん: わしが わかい ころは きたの うみに\nもっと しまが みえたもんじゃ。
```

### 11.18 あぜみち（`sokusen4`）

```
【にしの たてふだ】
—: 4ばん そくせん あぜみち\nにし モトイ ・ きたひがし ハテナシの はら
【すいしゃごや（めじるし）】
—: ことこと まわる すいしゃ。\nやねの うえに なにか ひかってる。
【とげの しげみ（やぶきりナタ なし。本編では ここに こない）】
—: とげの ある しげみだ。\nなにか きる どうぐが あれば……。
【とげの しげみ（はじめて きるとき）】
—: とげの ある しげみが\nみちを ふさいでいる。
? やぶきりナタで きりひらきますか？
 はい: —: {player}と {sp:lead}は\nしげみを きりひらいた！
 ▶ しげみが きえる（マップを でると もどる かは 仕組み担当）
【とげの しげみ（2かいめ から）】
? とげの しげみだ。 きりひらきますか？
 はい: —: {player}と {sp:lead}は\nしげみを きりひらいた！

【はたけの おじいさん（かぜの ヒント）】
おじいさん: この あたりの かぜは な、\nひるは うみから やまへ ふく。
おじいさん: よるは やまから うみへ。\nハテナシの くさも それで ながれる。
おじいさん: ひるは きたへ、 よるは みなみへ。\nおぼえて おくと とくを するぞ。

【かかしの そばの おばさん】
おばさん: ワダチの きゃらばんが こなくて\nやさいが うれのこってるの。
おばさん: なにか あったのかしら……。
【かかしの そばの おばさん：mh_abumi_back あり】
おばさん: きゃらばんが きたわ！\nこれで やさいも はこべる！

【あぜの こども】
こども: あぜの くさむらには むしが いっぱい！\nよるは ちがう むしが でるよ！

【ハテナシの いりぐちの たてふだ】
—: この さき ハテナシの はら\nかぜみち に ちゅうい
```

### 11.19 ハテナシの はら（`hatenashi`）

#### はじめて はいる とき（西の入口の trigger。mh_met_tabi なし）
```
▶ bgm mh_plains。 がめんが ゆっくり ひがしへ うごき、 はらの ひろさを みせて もどる
—: ……！\nどこまでも くさの うみが つづいている。
▶ ひがしから タビが のって はしって くる
タビ: おーい！ そこの きみ！\nその わんしょう、 そくずいんの ひと？
タビ: ぼくは タビ。 ワダチむらの のりて。\n…… まだ みならい だけどね。
タビ: ハテナシは はじめて？\nなら「かぜみち」を おしえて あげる。
タビ: ほら、 くさが ひとつの むきに\nながれてる ところ が あるでしょ。
タビ: あれが かぜみち。 のると かぜに\nはこばれて いっきに すすめるんだ。
タビ: ひるは うみかぜで きたへ。\nよるは やまかぜで みなみへ。
タビ: とちゅうの はなの わの ところで\nおりられるよ。 ためして みて！
タビ: …… それより きいて。\nワダチは いま たいへん なんだ。
タビ: ひとつ いわの ほうから まいばん\nきりが ひろがって きて……
タビ: むれの こどもが 3びき\nはぐれちゃった。
タビ: ぼくらの おかしらの アブミさんも\nさがしに いった きり もどらない。
タビ: ワダチむらは この はらの ひがし。\nみんなに はなしを きいて あげて！
タビ: あ、 それと きたの おかには\nまだ ちかづかない ほうが いいよ。
タビ: でっかい ぬしが いるんだ。\nぼく まえに ふっとばされた。
▶ タビは ひがしへ はしりさる／set mh_met_tabi
```

#### かぜみち（はじめて のった とき・1かいだけ）
```
—: ビュウウウ……！\n{player}は かぜに はこばれた！
【はなの わ で おりた とき（1かいだけ）】
—: はなの わの ところで\nかぜが ゆるんだ。
```

#### ひとの はなし
```
【むれを みる おじさん（ひる）】
おじさん: むれは ゆっくり あるいてる\nように みえて、 けっこう はやいぞ。
おじさん: ぶつかると むれの 1ぴきが\nむかって くる。 きを つけな。
【むれを みる おじさん：のりくら あり】
おじさん: のりくらが あるなら むれと\nならんで はしって ごらん。
おじさん: むれの さきがしらが\nおくの くさむらへ つれて いって くれる。

【ゆうがたの はなの おか の むすめ（ゆう）】
むすめ: ゆうがたに なると はなが ひらいて\nはなの いきものが あつまるの。

【たきびの たびびと（よる）】
たびびと: よるの ハテナシは ほしが すごいぞ。\nそらに おちて いきそうだ。
たびびと: …… ただ、 ひとつ いわの ほうは\nきりで ほしが みえないがね。

【きりの いりぐちの みはり：mh_wadachi_asked なし】
ワダチの みはり: この きりの なかは まよう ばかりだ。\nはいると いりぐちに もどされる。
ワダチの みはり: まずは ワダチむらで\nわけを きいて きて くれないか。
▶ みはりは きりの いりぐちに たって いる（`mh_wadachi_asked` で よこへ よける）
【きりの いりぐちの みはり：mh_wadachi_asked あり・mh_inc_hatenashi なし】
—: {player}は はりばこを みせた。
ワダチの みはり: はりばこ？ ほうい じしゃく か。\nそれが あれば きりの なかでも……。
ワダチの みはり: たのむ、 みならいさん。\nアブミさんを さがして くれ！
【きりの いりぐちの みはり：mh_inc_hatenashi あり】
ワダチの みはり: きりが はれた！ ひとつ いわが\nこんなに おおきかったとは！
```

#### たてふだ・めじるし
```
【にしの たてふだ】
—: ハテナシの はら\nかぜの みちが はしる くさの うみ
【きたの おかの たてふだ】
—: この さき きたの おか\nぬしの すみか。 ちかよるべからず
【ぬしの まえ（はじめて ちかづいた とき）】
—: …… おおきな けものの けはい。\nいまは まだ はやい かも しれない。
【ひとつ いわ（めじるし。きりが はれてから）】
—: くさの うみに ひとつだけ\nそびえる おおきな いわ。
【かぜの もん（めじるし）】
—: ふたつの たていしの あいだを\nかぜが ごうごうと ぬけていく。
【おおきな ひとり木（めじるし）】
—: はらの まんなかに たつ ひとり木。\nかみなりの あとが のこっている。
【ハテナシの おがわ（めじるし）】
—: きたひがしから ながれて くる\nすきとおった おがわ。
【きたの おか（めじるし。おかの うえ）】
—: おかの うえから はらが みわたせる。\nかぜみちが きらきら ひかって いる。
【すなおか（めじるし。のりくら）】
—: やわらかい すなの おか。\nのりくらで やっと のぼれた。
```

### 11.20 ワダチむら に つく（`wadachi`。はじめて 入る trigger）

```
▶ むらの まんなか（ほしの いど）に ひとが あつまっている
むらびと: アブミさんが もどらない！\nもう 2にちだよ！
むらびと: きりが こすぎて だれも\nさがしに いけない……。
コマ: …… かあちゃん……。
▶ タビが こちらに きづく
タビ: あ、 さっきの みならいさん！\nきて くれたんだ！
タビ: この こは コマ。\nアブミさんの むすこ だよ。
コマ: …… そくずいんの ひと？\nかあちゃんを さがして くれるの？
くらやの じいさん: これ コマ、\nむりを いうでない。
くらやの じいさん: …… じゃが、 みならいどの。\nわしからも たのみたい。
くらやの じいさん: わしは くらやの じじい。\nむれの こらの くらも わしが つくった。
くらやの じいさん: きりの よるに むれの こが\n3びき はぐれて しもうて な。
くらやの じいさん: アブミは その こらを さがしに\nきりへ はいった きりなんじゃ。
くらやの じいさん: かぜの もんと いしの わ でも\nこどもの なきごえを きいた もんが おる。
くらやの じいさん: ひとつ いわの まわりは まいばん\nきりが こく なる いっぽうじゃ。
くらやの じいさん: アブミは この はらの しるべもり。\nしるべいしの ことも しんぱい でな。
くらやの じいさん: むれの こらを、 それに アブミを\nさがして くれんか。
コマ: …… おねがい します！
▶ set mh_wadachi_asked／依頼 Q19 を うける
タビ: かぜの もんは はらの きた。\nひるの かぜみちに のれば すぐだよ。
タビ: いしの わは みなみにし。\nよるの かぜみちなら ひとっとび！
タビ: もちろん あるいて いっても\nいけるからね。 くさは ふかいけど！
コマ: ぼく、 ほしの いどで まってる。\nかあちゃんと みんなを まってる。
```
- はぐれた子（風の門・いしの わ）は `mh_wadachi_asked` から置く。どちらも しるべいし の前にいて、子のできごとが終わるまで しるべいし にさわれない（子が前にいる）。だから しるべいし 3 つ ＝ 子 2 匹 も見つかっている。

### 11.21 はぐれた むれの こ

#### かぜの もん（北。しるべいし 2）
```
▶ たていしの まえで {sp:herd_young}が とげの しげみに かこまれている
—: むれの こどもだ！\nとげの しげみに かこまれて うごけない。
—: {sp:herd_young}は こわがって\nふるえている……。
? やぶきりナタで しげみを きりますか？
 はい: —: {player}と {sp:lead}は\nそっと しげみを きりひらいた！
 いいえ: —: …… このまま には\nして おけない。 ▶ もういちど しらべると また きく
▶ cry herd_young
—: {sp:herd_young}は {player}の\nにおいを くんくん かいだ。
—: …… そして かぜみちの ほうへ\nかけだして いった！
—: きっと ワダチへ かえったのだろう。
▶ set mh_young_n
【しるべいし】
—: しるべいしだ。 てっぺんに\nそくずいんの しるしが ある。
—: {player}は しるべいしに\nてを あてた。
—: そくずちょうに ハテナシの\nきたがわが かきこまれた！
▶ set mh_st_hatenashi_2
```

#### いしの わ（南西。しるべいし 3・伝承 8）
```
▶ いしの わの まんなかで {sp:herd_young}が まるく なっている
—: むれの こどもだ！\nいしの わの なかで まるく なってる。
—: {player}が ちかづくと……
▶ herd_young が とびのき、 いしの わの まわりを ぐるぐる にげる（1しゅう）
—: {sp:herd_young}は おびえて\nにげまわっている！
▶ {sp:lead}が つれあるきから でて、 そっと よりそう
—: {sp:lead}が そっと\nよりそった……。
—: {sp:herd_young}は すこし\nおちついた みたいだ。
▶ cry herd_young
—: {sp:herd_young}は ひがしの ほうへ\nかけだして いった！
—: きっと ワダチへ かえったのだろう。
▶ set mh_young_sw
【しるべいし】
—: そくずちょうに ハテナシの\nみなみがわが かきこまれた！
▶ set mh_st_hatenashi_3
【いしぶみ（伝承 8）】
—: いしの わの まんなかの いしぶみ。
—: 『かぜの とおりみち。\nひとは ふまず、 そらへ かえす』
【いしの わ（よる）】
—: いしの すきまで なにかが\nほのかに ひかって いる。 ▶ 夜だけの 隠し道具
```

#### ワダチに かえった こを みた とき（ワダチの むらびと）
```
【子が 1ぴき もどった あと】
むらびと: こどもが ひとりで かえって きた！\nみならいさんの おかげ だね！
【子が 2ひき もどった あと・mh_abumi_back なし】
むらびと: 2ひきめも もどった！\nあとは 1ぴきと アブミさん だけ……。
```

### 11.22 ひとつ岩の きり（ヨハク団の できごと）

#### きりに はいる（mh_wadachi_asked あり）
```
【はじめて きりに はいった とき】
▶ がめんが しろく かすむ。 bgm を ほそく
—: きりが こくて まわりが\nほとんど みえない……。
—: {player}は おばあちゃんの\nはりばこを とりだした。
—: はりが ふるえて……\nある ほうを さしている！
▶ はりばこの はりが がめんの すみに でる（仕組み担当）
【まちがった ほうへ すすんだ とき】
—: …… きが つくと きりの\nいりぐちに もどっていた。
【はじめて もどされた とき（1かいだけ）】
—: はりの さす ほうへ\nすすんで みよう。
```

#### ひとつ岩の まえ：`mh_yohaku_inc == 0`（はじめての ヨハク団。ハコベと タッグ）
```
▶ いわの ねもとで ぬりて 2人が しるべいしを ころがし、 ランタンを かかげている
ぬりてA: よーし、 ぬけた ぬけた！\nこれで ひとつ いわも まっしろだ。
ぬりてB: ランタンの きり、\nもうすこし こく しとこうか。
▶ exclaim ぬりて 2人／bgm mh_yohaku
ぬりてA: うわっ、 だれだ！？\nこの きりを どうやって ぬけて きた！
ぬりてB: その わんしょう……\nそくずいんの みならい だな！
ぬりてA: いいか、 よく きけ！\nわたしたちは ヨハクだん！
ぬりてB: ちずに よはくを\nとりもどす もの！
ぬりてA: ちずに のれば ひとが くる。\nひとが くれば とちが あらされる。
ぬりてB: だから かかれる まえに\nまっしろに もどして やるのさ！
ぬりてA: じゃまを するなら\nおまえも ぬりつぶす！
ハコベ: まったーーっ！！
▶ きりの なかから ハコベが はしって くる（どろだらけ）
ハコベ: はあ、 はあ……！ {player}の\nあしあと、 おいかけて きたの！
ハコベ: その しろい まる！ ひがたの\nしるべぐいを ぬいたのも あなたたち？
ぬりてB: …… ひがた？\nああ、 あれは うちの はん じゃない。
ぬりてA: よけいな こと いうな！\nどっちに しても ヨハクだん だ！
ハコベ: {player}、 いっしょに たたかお！\nわたしと {sp:hakobe_partner}も いく！
▶ battle mh_grunt_tag_hatenashi（タッグ：{player} ＋ ハコベ 対 ぬりて 2人）bgm mh_tag_battle
【まけた とき】さいごに やすんだ ところへ。 もういちど くると ハコベは いる まま、 「もう いちど！」から
（かったあと）
ぬりてA: うう…… ふたりがかりは\nずるいぞ……！
ぬりてB: …… なあ。 きりの なかで ないてた\nむれの こ、 だいじょうぶ かな。
ぬりてA: しっ！\nいまは それどころじゃ ない！
ぬりてA: …… わたしたちは だれも\nきずつけない。 けすのは ちずだけだ。
ぬりてB: ちずが ふえれば ひとが くる……\nって だんちょうも いってたし。
ぬりてA: おぼえて おけ！\nよはくは かならず とりもどす！
▶ ぬりて 2人 にげる／hide
```

#### ひとつ岩の まえ：`mh_yohaku_inc == 1`（ほかの くいきで 1かい あった）
```
ぬりてA: …… その わんしょう。\nおまえが うわさの みならい だな？
ぬりてB: よその くいきで なかまが\nやられたって きいたぞ。
ぬりてA: ここでは そうは いかない！\nよはくに かえれ！
▶ battle mh_grunt_hatenashi_a → battle mh_grunt_hatenashi_b（ひとりずつ）
（かったあと）
ぬりてB: …… つよい。 これが\nそくずいんの みならい……。
ぬりてA: ひけ、 ひけー！\nランタンだけは わすれるな！
▶ ぬりて 2人 にげる／hide
```

#### ひとつ岩の まえ：`mh_yohaku_inc == 2`（3つめ）
```
ぬりてA: また おまえか！\nボカシさまの いった とおりだ……。
ぬりてB: 「わんしょうの こには きを つけろ」\nって ほんとだった！
ぬりてA: …… ボカシさまは「ひとを\nきずつけるな」とも いってたけど。
ぬりてB: とにかく じゃまは させない！\nぬりつぶせー！
▶ battle mh_grunt_hatenashi_a → battle mh_grunt_hatenashi_b
（かったあと）
ぬりてA: おぼえてろー！\nボカシさまに いいつけてやる！
▶ ぬりて 2人 にげる／hide
```

#### しるべいしを たてなおす（どの 場合も）
```
—: ぬかれた しるべいしが\nころがっている。
【ハコベが いる とき】
ハコベ: {player}、 もとの あなに\nもどして あげよう！
（つづき）
—: {player}は しるべいしを\nもとの あなに たてなおした。
▶ sfx きらり／きりが はれる えんしゅつ／bgm mh_plains
—: きりが すうっと\nはれていく……！
—: そくずちょうに ひとつ いわの\nまわりが かきこまれた！
▶ set mh_st_hatenashi_1・mh_inc_hatenashi／mh_yohaku_inc +1／（inc が 0 だった なら）set mh_tag1_done
【ハコベが いる とき（霧の子に きづく）】
ハコベ: …… あれ？ さっきまで ここに\nいた こが いない。
ハコベ: きりの なかで しか みた こと\nない いきもの だったのに……。
ハコベ: きりが はれたら\nいなく なっちゃった。
ハコベ: …… きりの なかでしか\nくらせない こも いるのかな。 メモ しとこ。
```

#### アブミ が もどる
```
▶ ひがしから あしおと。 アブミが {sp:herd_young}を だいて くる
アブミ: おーい！ だれか いるのかい！
アブミ: きりが はれたと おもったら……\nこどもが いるじゃ ないか！
【ハコベが いる とき】
ハコベ: こ、 こどもって いわないで ください！\nわたしは ナガメせんせいの じょしゅ です！
アブミ: あっはっは！ そりゃ しつれい！
（つづき）
アブミ: きりを はらって くれたのは\nあんた かい？
アブミ: たすかったよ！ ほんとに\nたすかった！
アブミ: あたしは アブミ。 ワダチむらの\nきゃらばんの おかしら さ。
アブミ: この こは 3びきめの はぐれっこ。\nきりの なかで やっと みつけたんだ。
アブミ: …… けど そこから まる 2にち、\nでぐちが わからなくてね！
アブミ: いやー、 まいった まいった！\nあっはっは！
【mh_young_n と mh_young_sw が ある とき】
アブミ: …… え？ ほかの ふたりも\nあんたが みつけて くれたって？
アブミ: なんて こった。 あたまが\nあがらないよ！
【どちらかが まだ の とき】
アブミ: のこりの こたちも\nどこかで ないてる はず……。
アブミ: かぜの もんと いしの わ。\nあたしも これから さがすよ。
（つづき）
アブミ: …… その わんしょう。 そうか、\nあんた そくずいんの みならい だね。
アブミ: むらへ かえったら\nおれいを させとくれ。
アブミ: さきに いってるよ！\nコマが まちくたびれてる だろうからね！
▶ アブミ ひがしへ／hide／set mh_abumi_back
【ハコベが いる とき】
ハコベ: わたしは ここで もうすこし\nしらべていく！
ハコベ: きりの なかの あの こ、\nまた あえる かも しれないもん。
ハコベ: またね、 {player}！\nアブミさんに よろしく！
▶ hide hakobe
```

### 11.23 ワダチむら（`wadachi`）の ひとと へや

#### アブミ が もどった とき（mh_abumi_back を たてた あと、 はじめて ワダチに 入る trigger）
```
▶ ほしの いどの まえ。 アブミが コマを だきあげている
コマ: かあちゃーん！\nどこ いってたんだよー！
アブミ: ごめん ごめん！\nきりの なかで ちょっと さんぽ をね！
アブミ: …… しんぱい かけたね、 コマ。\nよく まってた。
▶ アブミが こちらを むく
アブミ: みんな！ この みならいさんが\nきりを はらって くれたんだよ！
むらびと: ありがとう、 みならいさん！\nこれで きゃらばんが だせる！
アブミ: さて、 そくずいんの みならいが\nワダチに きた わけは ひとつ だね。
アブミ: あたしは ハテナシの しるべもり。\nこの はらの しるべいしを まもってる。
【mh_st_hatenashi_1〜3 が そろって いない とき】
アブミ: しれんを うけたいなら\nまずは あらまし図だ。
アブミ: ひとつ いわ、 かぜの もん、\nいしの わ。 3つの しるべいしだよ。
アブミ: ぜんぶ さわったら きたの\nまきばへ おいで！
【そろって いる とき】
アブミ: その そくずちょう、\nちょっと みせて ごらん。
アブミ: …… うん！ ハテナシの かたちが\nちゃんと とれてる。
（どちらも つづき）
アブミ: きたの さくの むこうが\nまきばの しれんだ。 まってるよ！
コマ: ぼく、 しれんの あんないがかり\nなんだ！ さきに いってるね！
▶ アブミ・コマ きたへ／hide
```

#### むらの ひと（まだ ＝ mh_abumi_back なし／あと ＝ あり）
```
【タビ：まだ】
タビ: かぜの もんは ひるの かぜみち、\nいしの わは よるの かぜみち！
【タビ：あと】
タビ: アブミさんが もどって よかった……！\nあの ひと、 ほんと がんじょう だよね。
【タビ：あかし あり】
タビ: のりくら、 どう？ むれと\nならんで はしると きもち いいよ！

【きゃらばんの おとこ：まだ】
おとこ: きゃらばんが だせないと\nモトイへ にもつが とどかない。
【きゃらばんの おとこ：あと】
おとこ: あしたの あさ いちばんに\nモトイへ でるぞ！ にもつ つみだ！

【にもつを つむ おばさん：まだ】
おばさん: むれの こは みんな\nアブミさんに なついてるのよ。
【にもつを つむ おばさん：あと】
おばさん: こどもらも かえったし、\nこんやは ごちそう よ！

【ワダチの こども】
こども: ワダチは うごく むら なんだ。\nきせつで ばしょを かえるんだよ。
こども: でも ほしの いどの ところには\nかならず もどって くるの。

【ほしよみの おばあさん（よる だけ）】
おばあさん: そらを ごらん。 ほしが\nやけに ちかい よる じゃ。
おばあさん: きたの そらの はしに むかし\nもう ひとつ そらが あった という。
おばあさん: …… わらべうたの はなしさ。\nとしよりの たわごと じゃよ。

【たきびの うた（よる・mh_abumi_back あり。伝承 9）】
—: たきびを かこんで むらびとが\nうたっている。
—: 『ひゃくねん まえ、\nそらから いしが ふった』
—: 『かわが さかさに\nながれた』
—: …… ふしぎな うただ。
```

#### しらべるもの・めじるし
```
【むらの たてふだ】
—: ワダチむら\nかぜと ともに たびする わぐるまの むら
【わぐるまの わ（めじるし）】
—: にばしゃを わの かたちに ならべて\nかぜよけに している。
【おおテント（めじるし）】
—: アブミの おおテント。\nあかい ぬのが かぜに はためく。
【ほしの いど（めじるし・ひる）】
—: ふかい いど。 のぞきこむと\nつめたい かぜが あがって くる。
【ほしの いど（よる）】
—: いどの そこに ほしが\nうつって ひかっている。
【まきばの さく（しれん まえ）】
—: きたの さくの むこうは\nまきばの しれん。
```

#### へやの なか
```
【いこいの テント（wadachi_heal）】
うけつけ: いこいの テントへ ようこそ。\nモンスターを やすませますか？
? はい: ▶ heal → うけつけ: はい、 げんきいっぱい！\nかぜに きを つけてね。
【いこいの テントの ベッド（やすむ）】
—: ふかふかの わらの ベッド。\nやすみますか？

【きゃらばんの みせ（wadachi_shop）】
てんいん: いらっしゃい！\nきゃらばんの しなもの だよ！
▶ shop
【mh_abumi_back なし】
てんいん: きゃらばんが でられなくて\nしいれも できないの。 ごめんね。

【くらや（wadachi_kuraya）：くらやの じいさん（mh_abumi_back なし）】
くらやの じいさん: …… アブミは まだか。\nたのんだぞ、 みならいどの。
【くらやの じいさん：mh_abumi_back あり・あかし なし】
くらやの じいさん: ありがとう よ。 アブミの しれん、\nがんばって きなされ。
くらやの じいさん: わしは いま たいせつな くらを\nこしらえて おる。 ふぉっふぉっ。
【くらやの かべ】
—: いろいろな おおきさの くらが\nならんでいる。 ちいさい そりも ある。

【アブミの おおテント（wadachi_abumi）：mh_abumi_back なし】
—: アブミの おおテント。\nだれも いない。
【アブミの おおテント：つくえ】
—: かきかけの しょるいが やまもり。\n…… あまり すすんで いない ようだ。
【アブミの おおテント：コマの え】
—: クレヨンで かいた え。\n『かあちゃんと むれ』

【テント 1（wadachi_tent1）：おじいさん】
おじいさん: ワダチの ものは みんな\nうまれた ときから のりてじゃ。
おじいさん: こどもらは あるく より さきに\nむれの せなかを おぼえる。
【テント 1：おねえさん】
おねえさん: むれの けは あったかいのよ。\nおちてる けを あつめて ふくに するの。
```

### 11.24 まきばの しれん（`trial_wadachi`）

#### いりぐち（ワダチの きたの さく）
```
【さくの でし：mh_abumi_back なし】
しるべの でし: しるべもりの アブミさんが\nいないと しれんは できないんだ。
【さくの でし：mh_abumi_back あり・しるべいし が たりない】
しるべの でし: あらまし図が まだ みたいだね。\nしるべいしは 3つ だよ。
【さくの でし：そろった】
しるべの でし: どうぞ！\nコマが なかで まってるよ。
```

#### コマの あんない（はじめて 入った とき）
```
コマ: ようこそ、 まきばの しれんへ！\nあんないがかりの コマ です！
コマ: …… えへへ。\nいちど いって みたかったんだ。
コマ: しれんの おだいは「むれおい」！\nやんちゃな こを さくに いれるんだ。
コマ: こどもの まうしろから あるくと、\nこどもは 1マス まえに すすむよ。
コマ: まえが さくや いわだと\nうごかないから きを つけて。
コマ: うまく いかなく なったら、\nいりぐちの かねを ならしてね。
コマ: こどもたちが はじめの ばしょに\nもどるから。
コマ: …… この 3びき、 {player}が\nみつけて くれた こたち だよ。
コマ: もう すっかり げんき。\n…… げんき すぎる くらい！
【コマ：2かいめ から】
コマ: こどもの まうしろから あるく！\nこまったら かね！
```

#### しかけ
```
【やりなおしの かね】
? やりなおしの かねだ。 ならしますか？
 はい: —: カラーン、 カラーン！
       —: こどもたちが はじめの\nばしょへ もどった！
【こどもが さくに はいった とき】
—: {sp:herd_young}が\nさくに はいった！
—: カチャン！\nつぎの くかくの とびらが ひらいた！
【こどもに はなしかけた とき】
—: {sp:herd_young}は しっぽを ふって\nあそんで ほしそうに している。
【3くかくめ の まえの ひだりの でし（かぜの ゆかの ヒント）】
しるべの でし: まきばの かぜの ゆかは\nひると よるで むきが かわる。
しるべの でし: でも どっちの じかんでも\nちゃんと とける ように なってるよ。
【おくの にばしゃの ぶたい（アブミ の まえ の たてふだ）】
—: しるべもり アブミ\n「まいにちの ちからが いちばん つよい」
```
- 弟子 3 人（しるべの でし クツワ・オケ・ワラ）は各区画の出口の横。言葉は §11.27。

#### アブミ（にばしゃの ぶたい）— 証の数で 3 通り（§6 の見本）
```
【あかし 0】
アブミ: きたね、 {player}！\nむれおい、 ぜんぶ みてたよ。
アブミ: こどもらの せなかを そっと おす\nあの あるきかた。 わるく ないね！
アブミ: …… ほかの あかしは\nまだ ひとつも ない のかい。
アブミ: いいねえ！ ワダチを はじめに\nえらんで くれて うれしいよ。
【あかし 1】
アブミ: きたね、 {player}！\nむれおい、 ぜんぶ みてたよ。
アブミ: おや、 あかしを ひとつ\nもってるじゃ ないか。
【あかし 1・mb_hishi】
アブミ: ヒシの とこ かい？ あの こ、\nにがい くすりを のませた だろ！
【あかし 1・mb_beni】
アブミ: ハニの とこ かい？ あの がんこな\nじいさん、 ちゃんと わらってた？
【あかし 1（つづき）】
アブミ: なら こっちも てかげんは しないよ。\nこどもらも みてるからね！
【あかし 2】
アブミ: きたね、 {player}！\nうわさは きいてるよ。
アブミ: しつげんも たにも かけぬけた\nみならい が いるって ね。
アブミ: ヒシと ハニの あかしまで\nそろえて くるとは……！
アブミ: さいごに ワダチを えらんだ こと、\nこうかい させないよ！
【どの ばあいも つづき】
アブミ: あたしの ちからは\nとくべつな もんじゃ ない。
アブミ: まいにち はらを あるいて、\nまいにち むれの せわを して……
アブミ: その つみかさねが\nいちばん つよいんだよ！
アブミ: ハテナシの しるべもり アブミ！\nいざ、 しょうぶ！
▶ battle leader_abumi_t<あかしの かず>（bgm mh_leader_battle）
```

#### かった あと
```
アブミ: …… まいった！\nまいった まいった！
アブミ: あんたたちの まいにちが、\nあたしの まいにちに かったんだ。
アブミ: さあ、 ハテナシの ちずを\nみせて ごらん。
—: {player}は そくずちょうを\nアブミに みせた。
アブミ: …… かぜみちの むき、 はなの わ、\nむれの とおりみち。
アブミ: ひとつ いわの まわりの\nきりが はれた あとまで。
アブミ: うん。 これは この はらを\nほんとに あるいた ものの ちずだ。
アブミ: ハテナシの しるべもりと して、\nこの ちずを みとめる！
▶ badge mb_wadachi（jingle）
—: {player}は アブミから\nわだちの あかしを もらった！
アブミ: それと これも もって おいき。\nノーマルの わざの まきものさ。
▶ give tm_normal（わざの まきもの。中身は MONSTERS 担当）
アブミ: だれでも おぼえられる、\nまいにちの ための わざ だよ。
【あかし が これで 1つ】
アブミ: …… それから、 そとで\nくらやの じいさんが まってる。
アブミ: ずいぶん まえから なにか\nこしらえてた みたい だからね！
【あかし が これで 2つ】
アブミ: そとで あんたの ともだちが\nまってたよ。 にもつを かかえてね。
【あかし が これで 3つ】
アブミ: みなみの 3くいき、 ぜんぶ\nまわったんだね。 たいした もんだ！
アブミ: そとで あんたの ともだちが\nまってたよ。 いそいでた みたい。
【どの ばあいも】
アブミ: また いつでも おいで。\nワダチは いつでも あんたの むらだよ！
▶ set mh_trial_wadachi_done（試練の場を でると 道具の届け §11.25）
【しれんの あと アブミ に はなしかける】
アブミ: こんどは むれの ぬしに\nあいさつ して おいで。
アブミ: …… なんてね。\nまだ はやいか！ あっはっは！
```

### 11.25 しれんの あと：道具の届け（`toolDelivery(s, 'wadachi')`）

> 試練の場を出たとき、ワダチの北の さくの前で。証の数で中身を変える（§6）。

#### 証が 1 つ（のりくら）— ワダチだけ、くらやの じいさんが自分で渡す
```
▶ ハコベが はしって くる。 うしろに くらやの じいさんと コマ
ハコベ: {player}ー！ あかし、\nおめでとうー！
ハコベ: そくずいんから ゆるしの てがみを\nとどけに きたの！
—: そくずいんの ゆるしぶみ。\n『のりくらの しよう を ゆるす』
くらやの じいさん: ふぉっふぉっ。\nでは わしの でばん じゃな。
【依頼 Q08 を おえて いる とき】
くらやの じいさん: いんちょうどのの ちゅうもんどおり、\nとびきりの くらを こしらえた。
【依頼 Q08 を おえて いない とき】
くらやの じいさん: アブミの ぶんまで おれいを こめて\nとびきりの くらを こしらえた。
（つづき）
▶ give norikura
—: {player}は のりくらを\nてにいれた！
くらやの じいさん: のりくらを つければ {sp:lead}の\nせなかに のって はしれる。
くらやの じいさん: ちいさい こなら そりを ひかせる\nかたちに なる。 しんぱい いらん。
くらやの じいさん: やわらかい すなも へっちゃら。\nむれと ならんで はしる ことも できる。
コマ: むれの さきがしらに ついて いくと\nひみつの ばしょに つれて いって くれるよ！
▶ （のりくらの つかいかたの せつめい。ボタンの いいかたは 仕組み担当）
ハコベ: いいなあ、 のりくら！\nわたしも こんど のせてね！
ハコベ: わたしは せんせいに\nほうこくに もどるね。
ハコベ: …… そうだ。 きりの なかの こ、\nせんせいも しらない こ だったの。
ハコベ: ヨハクだんの こと と いっしょに\nちゃんと しらべて みる！
▶ hide hakobe／set mh_tool_norikura
▶ （つづけて ケイの でばん。下）
```

#### ケイの でばん（証が 1 つ のとき・どの町でも 1 回。`mh_kei_cameo1`）
```
▶ ケイが みなみから あるいて くる
ケイ: …… {player}か。
ケイ: ひとつめ か。\nぼくも さっき ひとつめを とった。
ケイ: これで ならんだ だけだ。\nいい きに なるなよ。
ケイ: …… ひとつ きく。
ケイ: ヨハクだんの しろい まる。\nおまえ、 ちかくで みたか？
ケイ: …… あの もよう、 どこかで\nみた きが するんだ。
ケイ: …… いや、\nなんでも ない。
ケイ: わすれろ。\nぼくは つぎの くいきへ いく。
▶ hide kei／set mh_kei_cameo1
```

#### 証が 2 つ（うきぐ）
```
▶ ハコベが にもつを かかえて はしって くる
ハコベ: {player}ー！ ふたつめ、\nおめでとうー！
ハコベ: はい これ！ そくずいんから\nあたらしい しらべどうぐ！
▶ give ukigu
—: {player}は かわわたりの\nうきぐを てにいれた！
ハコベ: これが あれば みずの うえを\nわたれるんだって！
ハコベ: {sp:lead}が およいで ひいたり、\nうきぐに のって こいだり するの。
コマ: ハテナシの おがわの うえの ほうにも\nいけるよ！ いずみが あるんだ！
【ワダチ だけの ひとこと】
ハコベ: …… アブミさん、 わたしにまで\nごちそう くれたの。 おなか いっぱい！
▶ set mh_tool_ukigu
```

#### 証が 3 つ（院長の呼び出し）
```
▶ ハコベが はしって くる
ハコベ: {player}ー！\nみっつめ、 おめでとう！
ハコベ: …… あのね、 いんちょうが\nよんでるの。 モトイに すぐ もどれって。
ハコベ: みなみの 3くいきの ちずが\nそろったら、 ほうこくかい なんだって。
ハコベ: わたしも せんせいと いくから、\nむこうで あおうね！
▶ set mh_act1_called（つぎの めあて：モトイの そくずいんへ）
```
- ほかの町（タカユカ・ベニガラ）では最初の 2 行と「その町のひとこと」だけを差しかえる。のりくらを渡す人は、ワダチ以外ではハコベ（「くらやの じいさんから あずかって きたの！」）。

### 11.26 すすきみち（`sokusen5` 北半分）

```
【きたの たてふだ】
—: 5ばん そくせん すすきみち\nきた ハテナシの はら ・ みなみ ベニガラだに
【やすみごや の ベンチ】
—: ふるい ベンチ。 すすきの\nなみが さわさわ ゆれている。
? すこし やすみますか？
 はい: —: {player}は ベンチで\nひとやすみ した……。 ▶ じかんを すすめる
【かれた かわどこ（めじるし）】
—: むかしの かわの あと。\nいしが まるく けずれている。
【すすきの なかの おばあさん】
おばあさん: すすきが ぎんいろに なる ゆうがたが\nいちばん きれい なのよ。
【がけくずれ の まえの はたらく ひと［たいけんばん］】
はたらく ひと: がけくずれ だ。\nベニガラへは まだ いけないよ。
はたらく ひと: いま いしを どけてる ところ。\nしばらく まってて くれ。
【がけくずれ の まえ（本編・南が ひらいた あと の かわり）】
はたらく ひと: この さきは ベニガラだにの\nうえの ふち。 だんさに きを つけな！
```

### 11.27 トレーナーの ことば（縦切りの ぶん）

> `TrainerDef` の `intro`（目が合ったとき）／`lose`（負けたとき）／`after`（そのあと話しかけたとき）。手持ちは WORLD.md §5 のレベル帯で、型は別に書く。id の頭の `mh_` は本編のしるし。

| id | 肩書き・名前 | 場所 | intro | lose | after |
|---|---|---|---|---|---|
| `mh_kei1_a`〜`c` | みならい ケイ | ニイハリ | スミナワけの なまえに かけて、\nまける わけには いかない。 | …… ふん。 いまのは こいつの\nちょうしを みた だけだ。 | （ケイが勝ったとき）これが じつりょくの さだ。\n…… でも、 わるく なかった。 |
| `mh_s1_hama` | しおひがり ハマ | しおかぜみち | しおが ひいてる うちに かいを\nとるの！ じゃまするなら しょうぶ！ | あらら…… かいより さきに\nわたしが ほられちゃった。 | しおが みちると ここも うみ。\nかえりみちに きを つけてね。 |
| `mh_s1_riki` | げんきっこ リキ | しおかぜみち | おれ、 モトイまで はしってく\nとちゅう！ しょうぶ だ！ | はやすぎ！\nおまえの モンスター はやすぎ！ | がけの だんさは とびおりると\nちかみち なんだぜ！ |
| `mh_s1_tomo` | みならい そくずし トモ | しおかぜみち | きみも みならい？ どっちの ちずが\nただしいか しょうぶで きめよう！ | ぼくの ちず…… ここの\nまがりかど まちがえてた。 | ちずは あるかないと かけない。\nあたりまえ だけど むずかしいね。 |
| `mh_s4_mameta` | のうふ マメタ | あぜみち | はたけを あらす やつは\nおいはらう！ …… あれ、 ちがった？ | あいや。 はたけあらし じゃ\nなかったか。 すまん すまん。 | ハテナシの かぜは はたけにも\nくる。 たねが よく とぶんだ。 |
| `mh_s4_kichi` | むしあつめ キチ | あぜみち | あぜの むしは ぜんぶ ぼくの\nともだち！ みせて あげる！ | むしたちが\nめを まわしてる……。 | よるに なると ひかる むしが\nでるんだ。 さがして みて！ |
| `mh_s4_rui` | おしゃまさん ルイ | あぜみち | その わんしょう、 すてきね。\nでも わたしの ほうが すてき！ | …… わんしょう ごと\nすてき だったわ。 | わたしも おおきく なったら\nわんしょう つけるの。 |
| `mh_s4_saya` | みならい そくずし サヤ | あぜみち | あぜの かどを ぜんぶ はかってるの！\nじゃまするなら しょうぶ！ | あーあ、 なんかい はかったか\nわすれちゃった……。 | しげみは ナタで きりひらけるよ。\nもらった でしょ？ |
| `mh_s4_pair`（ダブル） | はたけの ふうふ イネと ムギ | あぜみち | ふうふで そだてた こたち です！\nふたり いっしょに どうぞ！ | まいった まいった。\nことしは ふさく だなあ。 | ふたりで ちからを あわせるのが\nいちばん。 はたけも しょうぶも。 |
| `mh_ha_soyo` | のりて ソヨ | ハテナシ | かぜみちの よこで まちぶせ！\nのりての しょうぶ、 うけてみな！ | かぜが……\nやんだ……。 | かぜみちの うえでは しょうぶ\nしないの。 はこばれちゃうから。 |
| `mh_ha_nobu` | むれかい ノブ | ハテナシ | むれを まもるのが おれの しごと！\nちかづく やつは しょうぶだ！ | むれより さきに\nおれが まいっちまった。 | むれに ぶつかると\nむれの 1ぴきが おこって くるぞ。 |
| `mh_ha_take` | げんきっこ タケ | ハテナシ | くさの なかに かくれてたんだ！\nみつかったら しょうぶ だ！ | かくれんぼも しょうぶも\nまけた……。 | たかい くさの おくに なにか\nおちてたよ。 ひろって みな。 |
| `mh_ha_yuri` | くさばなずき ユリ | ハテナシ | はなの わの はな、 ふんでない？\n…… なら しょうぶ しましょ！ | はなの ように\nちって しまったわ。 | ゆうがたに なると はなの\nいきものが あつまるのよ。 |
| `mh_ha_kurumi` | みならい そくずし クルミ | ハテナシ | ハテナシ ひろすぎ！ ちずが\nかみに おさまらない！ しょうぶ！ | …… かみを つぎたして\nがんばる……。 | めじるしを しらべると そくずちょうに\nえが はいるの。 たのしいよね！ |
| `mh_ha_kanematsu` | たびの しょうにん カネマツ | ハテナシ | きゃらばんを まちくたびれた！\nひまつぶしに あいて しておくれ！ | はっはっは！ いい しょうぶ\nだった。 これは だいきんだ。 | きゃらばんが うごけば\nわしの しょうばいも はじまる。 |
| `mh_ha_asa` | のりて アサ | ハテナシ | あさの かぜに のって\nどこまでも！ さあ しょうぶ！ | おちた…… かぜから\nおちちゃった……。 | のりくらが あれば むれと\nならんで はしれるのに。 |
| `mh_ha_pair`（ダブル） | のりての なかま マキと サキ | ハテナシ | マキと サキ、 ふたりで\nかけて きたよ！ しょうぶ！ | ふたり そろって\nまけちゃった……。 | ふたりの いきが あうと\nかぜみちも ながく かんじるの。 |
| `mh_grunt_tag_hatenashi`（タッグの相手） | ヨハクだん ぬりて ×2 | ひとつ岩 | ぬりつぶせー！\nよはくに かえれー！ | うう…… ふたりがかりは\nずるいぞ……！ | — |
| `mh_grunt_hatenashi_a` | ヨハクだん ぬりて | ひとつ岩 | よはくに かえれ！\nまっしろに ぬりつぶして やる！ | ぬりのこし…… た……。 | — |
| `mh_grunt_hatenashi_b` | ヨハクだん ぬりて | ひとつ岩 | つぎは わたしだ！\nはけさばきを みせて やる！ | インクが…… かすれた……。 | — |
| `mh_tr_wadachi_1` | しるべの でし クツワ | まきば 1 | 1くかくめの クツワ！\nむれおいの まえに しょうぶだ！ | おしかたが うまい ひとは\nしょうぶも うまいのか……。 | こどもは まうしろから。\nななめからは おせないよ。 |
| `mh_tr_wadachi_2` | しるべの でし オケ | まきば 2 | 2くかくめの オケ！ いわを よける\nみちすじ、 みえてるか？ | みえてた みたい だな……。 | まわりこむ ときは こどもを\nおいこさない ように ね。 |
| `mh_tr_wadachi_3` | しるべの でし ワラ | まきば 3 | 3くかくめの ワラ！\nかぜの ゆかは てごわいぞー！ | かぜより はやい\nしょうぶ だった……。 | この さきが アブミさんの\nぶたい。 がんばって！ |
| `leader_abumi_t0`〜`t2` | しるべもり アブミ | まきば おく | （§11.24 の 会話の あとに しょうぶ） | …… まいった！\nまいった まいった！ | （§11.24） |
| `mh_s5_otane` | たびの しょうにん オタネ | すすきみち | すすきの なかで しょうばいは\nひまでね！ しょうぶ しよ！ | まけた まけた！\nこれは おだちん だよ。 | ベニガラの あかい いしは\nえのぐに なるの。 たかく うれるよ。 |
| `mh_s5_iwao` | やまあるき イワオ | すすきみち | がけくずれで とおれん！\nいらいらを ぶつけさせて くれ！ | …… すっきり した。\nありがとう よ。 | がけくずれが なおるまで\nここで まつ しか ないな。 |

- ダブルの 2 組は、手持ちが 1 匹のときは ことわる（体験版の `DOUBLE_DECLINE` の言葉のまま）。
- アブミに負けたとき（`canLose` ではない ふつうの負け）：体験版と同じく最後に休んだ所へ。アブミの言葉は「まだまだ！ ごはんを たべて\nまた おいで！」（負けたときの一言として、戦闘のあとに出す）。
- 試練の弟子と ぬりて の手持ちは 段階（証の数）で変える（WORLD.md §5）。道のトレーナーは固定。

### 11.28 縦切りの 依頼の ことば

#### Q01 しおだまりの ひかり（ニイハリ・あみごやの トビ。入院・夜）
```
【うける（mh_initiated あり）】
トビ: ねえ、 みならいの {player}！\nよるの しおだまりって みた？
トビ: ひきしおの よるに ひかる こが\nいるんだ。 つかまえて みせてよ！
▶ 依頼 Q01 を うける
【さいちゅう】
トビ: よるで、 しおが ひいてる とき\nだよ！ ひがたの しおだまり！
【{sp:tidelight}を もっている】
トビ: うわあ…… ほんとに ひかってる！\nすごい すごい！
トビ: これ あげる！ よるに\nつかまえやすい カプセル だって。
▶ give dusk_capsule 3／依頼 おわり
【おわった あと】
トビ: こんど こじまの おばけ ガニも\nつかまえて きてよ！
```

#### Q04 はじめての いらい（モトイ・フセン → みなとの じむしょ）
```
【みなとの じむしょ（hakarizao を もっている）】
じむしょの ひと: それは…… はかりざお！\nフセンさんから？ たすかった！
じむしょの ひと: これで ふなつきばの ふかさが\nはかれる。 おれいに これを！
▶ hakarizao を わたす／give capsule 3／依頼 おわり
じむしょの ひと: フセンさんに よろしく。\nあの ひと ふせんだらけ でしょ？
【フセン（おわった あと）】
フセン: とどけて くれたんですね！\nいらいの きろくも「おわり」です。
フセン: この ちょうしで どんどん\nいらいばんを みて くださいね！
```

#### Q05 なくした ものさし（モトイ・みならいの せんぱい ナオ。入院）
```
【うける（モトイの げんてんせきの そば）】
ナオ: やあ、 また あったね。\nぼく、 ものさしを なくしちゃって。
ナオ: しおかぜみちの どこか だと\nおもうんだ。 みつけたら おしえて！
▶ 依頼 Q05 を うける
【さいちゅう】
ナオ: めもりが かすれてる ものさし。\nがけの したの ほうかなあ……。
【しおかぜみちの がけの した（隠し）】
—: めもりの かすれた ものさしを\nみつけた！ ナオの ものだ。
【わたす】
ナオ: それ！ ぼくの ものさし！\nありがとう、 ありがとう！
ナオ: おれいに これ。 …… ぼくも\nそろそろ あかし ほしいなあ。
▶ give drop_s 3／依頼 おわり
【おわった あと】
ナオ: きみ、 あるくの はやいね。\nぼくも みならって みるよ。
```

#### Q06 ずかんの はじまり（モトイ・ナガメ。入院）
```
【うける（いきもの はんの へや）】
ナガメはかせ: {player}、 いらっしゃい！\nここが いきもの はんの へや。
ナガメはかせ: ずかん、 どのくらい うまった？\nまずは 10しゅるい めざそう！
ナガメはかせ: 10しゅるい つかまえたら\nみせに きてね。 いい もの あげる。
▶ 依頼 Q06 を うける
【さいちゅう】
ナガメはかせ: つかまえた かずが 10に なったら\nおいで。 くさむらを くまなく ね！
【10しゅるい いじょう】
ナガメはかせ: わあ、 もう 10しゅるい！\nいい ちょうしね！
ナガメはかせ: はい、 がくしゅうのわ。\nたたかって いない こも つよく なれるの。
▶ give learn_ring／依頼 おわり
【おわった あと（mh_inc_hatenashi あり）】
ナガメはかせ: ハコベから きいたよ。 きりの\nなかでしか みない こが いたって。
ナガメはかせ: …… きりは ちずの てき。\nそう おそわって きたけど……。
ナガメはかせ: いきもの には、 そうとも\nかぎらない のかもね。
```

#### Q08 いんちょうの おつかい（モトイ・いんちょうの ひしょ → ワダチの くらや。入院）
```
【うける（2かい）】
ひしょ: みならいさん、 ひがしへ いくなら\nひとつ おねがいが あります。
ひしょ: いんちょうの てがみを ワダチの\nくらやさんへ とどけて ください。
▶ give in_letter（だいじなもの）／依頼 Q08 を うける
ひしょ: なかみは ないしょ です。\nでも いい ものの ちゅうもんしょ よ。
【くらやの じいさんに わたす（いつでも）】
くらやの じいさん: ほう、 クガどのからか。\n…… ふむふむ。
くらやの じいさん: よかろう。 みならいの ための\nとびきりの くら、 こしらえて おこう。
くらやの じいさん: これは はこびちん じゃ。\nとっときなされ。
▶ give money 1000／依頼 おわり
```

#### Q19 はぐれた むれ（ワダチ・くらやの じいさん）
- 会話は §11.20〜11.24。「いらいの きろく」の 1 行：①ワダチで はなしを きく ②かぜの もんの こ ③いしの わの こ ④ひとつ いわの きり ⑤アブミの しれん。⑤で「おわり」。

#### Q20 コマの ともだち（ワダチ・コマ。mh_abumi_back）
```
【うける】
コマ: ねえ {player}。 かぜみちに のって\nとんでる ふわふわの こ、 しってる？
コマ: ぼく、 あの こと ともだちに\nなりたいんだ。 みせて くれない？
▶ 依頼 Q20 を うける
【さいちゅう】
コマ: かぜが つよい ひは\nたくさん とんでるよ！
【{sp:windseed}を もっている】
コマ: わあ、 ふわふわ！\n…… くすぐったい！ あはは！
コマ: ありがとう！ これ、 かぜみちで\nひろった たね。 あげる！
▶ give watabou_seed（わたぼうしの たね。持ち物の案）／give drop_s 2／依頼 おわり
```

#### Q21 よるの かぜみち（ワダチ・きゃらばんの トチ。mh_abumi_back・夜）
```
【うける（よる、 わぐるまの わの そと）】
トチ: よう、 みならい！\nよるの かぜみち、 のった ことある？
トチ: みなみの のえいちに いる なかまに\nランタンを とどけて ほしいんだ。
トチ: よるの かぜは みなみへ ふく。\nにしの かぜみちに のれば いっぱつさ。
▶ give caravan_lantern（だいじなもの）／依頼 Q21 を うける
【さいちゅう（ひる）】
トチ: ひるの かぜは きたむき だぜ。\nよるまで まつか、 あるいて いきな。
【のえいち の なかま に わたす】
なかま: おお、 ランタン！\nこれで よみちも あんしんだ。
なかま: とどけて くれた おれいだ。\nよるに つよい カプセル だよ。
▶ give dusk_capsule 3／依頼 おわり
```

#### Q22 ふわふわの け（ワダチ・くらやの じいさん。証 1）
```
【うける】
くらやの じいさん: のりくらの ぐあいは どうじゃ？\nもっと よく したく ないかの。
くらやの じいさん: むれの こが おとす ふわふわの けを\n5つ あつめて きて くれんか。
くらやの じいさん: くらの ぬのを はりかえて\nやろう。 いろも えらべるぞ。
▶ 依頼 Q22 を うける
【さいちゅう】
くらやの じいさん: むれが とおった あとの\nくさむらに おちとる はずじゃ。
【5つ そろった】
くらやの じいさん: おお、 いい けじゃ！\nどれ、 すこし まっとれ……。
▶ fadeOut／fadeIn
くらやの じいさん: できたぞ！\nすきな いろを えらびなされ。
▶ choose（のりくらの いろ。中身は 仕組み担当）／依頼 おわり
```

#### Q23 かみなりの よる（ワダチ・たびの えかき。証 1・雷雨・夜）
```
【うける（ワダチの テント 1 の そと）】
えかき: かみなりの よるに ひとり木の したへ\nむれが あつまるって ほんとかな。
えかき: みて きて くれたら\nわたしの え を あげるよ。
▶ 依頼 Q23 を うける
【ひとり木（雷雨の よる）】
—: ひとり木の したに むれが\nよりそって いる……。
—: その まんなかに ひときわ\nおおきな かげが みえた。
—: ゴロゴロ…… ピカッ！\nかげは きたの おかへ きえた。
【えかき に ほうこく】
えかき: ほんとうに いたんだ……！\nはらの ぬし だね、 きっと。
えかき: はい、 やくそくの え。\nりょうの へやに かざって おくれ。
▶ give painting_herd（りょうの へやの かざり）／依頼 おわり
```

### 11.29 「つぎの めあて」の メモ（そくずちょう）

> 体験版の「つぎの めあて」と同じ仕組み。上から順に、条件に合う最初の 1 つを出す。縦切りのぶん。

| 条件（上ほど先に見る） | メモ |
|---|---|
| `mh_letter_read` なし | つくえの うえの てがみを よもう |
| `mh_got_starter` なし | はまの しゅうかいじょへ いこう |
| `mh_kei1_done` なし | しゅうかいじょの まえで ケイが まっている |
| `mh_stake_missing` なし | ひがたの しるべぐいに さわろう |
| `mh_prologue_survey` なし | しゅうかいじょの ナガメはかせに ほうこく しよう |
| `mh_got_compass` なし | いえの おばあちゃんに あいさつ しよう |
| `mh_arrived_motoi` なし | きたの しおかぜみちを とおって モトイへ |
| `mh_initiated` なし | モトイの そくずいん 2かいの いんちょうしつへ |
| `mh_quest_tutorial` なし | そくずいん 1かいの フセンに はなしかけよう |
| `mh_met_tabi` なし | ひがしの あぜみちを ぬけて ハテナシの はらへ |
| `mh_wadachi_asked` なし | ハテナシの ひがしの ワダチむらへ いこう |
| `mh_young_n` か `mh_young_sw` なし | はぐれた むれの こを さがそう（かぜの もん・いしの わ） |
| `mh_abumi_back` なし | ひとつ いわの きりの なかへ。 はりばこの はりを たよりに |
| しるべいし 3 つ が そろって いない | ハテナシの しるべいし 3つに さわろう |
| `mb_wadachi` なし | ワダチの きたの まきばで アブミの しれん |
| 証 1・`mh_tool_norikura` なし | まきばを でて ワダチの さくの まえへ |
| 縦切りの おわり［たいけんばん］ | のりくらで ハテナシを はしろう。 いらいばんも みてね |
| 本編 | のこりの くいきへ いこう（にし アシナミ ・ みなみ ベニガラ） |

### 11.30 縦切りの おわり［たいけんばん］

```
【フセン（mb_wadachi あり の あいだ）】
フセン: {player}さん、 あかし\nおめでとう ございます！
フセン: …… でも ごめんなさい。 にしと みなみの\nくいきは いま じゅんびちゅう なんです。
フセン: つつみの しゅうりと がけくずれが\nおわったら、 すぐ おしらせ しますね。
フセン: それまでは いらいばんや てあわせじょ、\nハテナシの よりみちを どうぞ！
【クガ（mb_wadachi あり）】
クガいんちょう: …… ひとつめの あかし か。\nよく あるいた。
クガいんちょう: だが ちずは まだ しろい。\nいそぐ ことは ない。 あるき つづけなさい。
【ナガメ（mb_wadachi あり）】
ナガメはかせ: あかし、 おめでとう！\nずかんも どんどん うめてね。
ナガメはかせ: ハテナシには まだ みつけて ない\nこが いるはず。 よるも ゆうがたも ね！
```

### 11.31 台本で足した フラグ・道具（§5 の表に 足すもの）

| 名前 | 種類 | 立つ所・使う所 |
|---|---|---|
| `mh_saw_motoi` | フラグ | しおかぜみちの おか（モトイを見る演出を 1 回だけ） |
| `mh_met_tabi` | フラグ | ハテナシ西の入口（タビ） |
| `mh_young_n` `mh_young_sw` | フラグ | はぐれた子（風の門・いしの わ）。子が前にいるあいだ しるべいし にさわれない |
| `mh_trial_wadachi_done` | フラグ | 試練の場を出たとき 道具の届けを呼ぶ |
| `mh_kei_cameo1` | フラグ | 証 1 の道具の届けのあとの ケイ（どの町でも 1 回） |
| `mh_act1_called` | フラグ | 証 3 で院長に呼ばれる（つぎの めあて） |
| `mh_trial_takayuka_done` `mh_ty_delivered` | フラグ | アシナミの 試練の あと（池が 干上がる）・タカユカの 北の さくで 道具の届け |
| `mh_as_*` `mh_tt_*` | フラグ | アシナミの 区域の 中だけ（`src/world/mihate/ashinami/flags.ts`。試練の 池は `mh_tt_pond1`〜`3`） |
| `bitter_grass` `herb_mud` `reed_flower` `glow_moss` `fever_medicine` `tower_journal` | だいじなもの | Q15・Q16・Q18 の 集め物・届け物 |
| `tm_poison` | わざの まきもの | ヒシの証のほうび（どくの ぬめり） |
| `wansho` | だいじなもの | みならいの わんしょう（入院式） |
| `hakarizao` | だいじなもの | Q04 の届け物 |
| `in_letter` | だいじなもの | Q08 いんちょうの てがみ |
| `caravan_lantern` | だいじなもの | Q21 の届け物 |
| `tm_normal` | わざの まきもの | アブミの証のほうび（中身は MONSTERS 担当） |
| `watabou_seed` | 持ち物（案） | Q20 のほうび |
| `painting_herd` | かざり | Q23 のほうび（寮の部屋） |
