// こうりゃくの「ふかい ぶぶん」: しょうごとの みちじゅん・つかまえたい モンスター・みのがしやすい もの・よりみち・レベルの めやす。
// なまえや かずは トークン（{sp:id} {item:id} {map:id} {tr:id} {lv:id@b} {num:x}）で データから よみます。
// モンスターの でる ばしょ・じかん・てんきは「ずかん」の ちいきべつ ひょうと おなじ データから たしかめて かいて います。

type Extra = { title: string; text: string[] }[];

export const CHAPTER_EXTRA: Record<string, Extra> = {
  // ============================================================ ミハテ
  'mihate:prologue': [
    { title: 'すすみかた', text: [
      '1. じぶんの へやの つくえで てがみを よむ → 2. {map:niihari_hall}で さいしょの 1ぴきと {item:dex}・{item:sokuzucho} → 3. そとに でると ケイとの しょうぶ（{tr:mh_kei1_a}・{lv:mh_kei1_a}）。 まけても ものがたりは すすみます → 4. ひがたの しるべぐいを しらべ、 ナガメはかせに はなす → 5. いえの おばあちゃんから {item:harikobako} → 6. きたの {map:sokusen1}を ぬけて {map:motoi}へ。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'さいしょの くさむらでは {sp:piichiku}（あさ〜ゆうがた）・{sp:hashiriko}・{sp:kayane}・{sp:horewan}・{sp:oriko}。 みずべでは {sp:umimou}・{sp:tobiko}・{sp:yadomochi}。 ゆうがたから よるは {sp:birikura}・{sp:karasuke}、 よるだけ {sp:kosodoro}。',
      'だい1まくの さいしょの しるべもりは {tr:mh_leader_abumi}（ノーマル）・{tr:mh_leader_hishi}（どく）・{tr:mh_leader_hani}（いわ・じめん）の 3にん。 ここで {sp:horewan}（じめん）を つかまえておくと、 どくの ヒシに つよく でられます。 {sp:umimou}・{sp:tobiko}（みず）は ハニに よく ききます。',
    ] },
    { title: 'みのがしやすい もの', text: [
      'むらの なかには かくれた どうぐ（{item:capsule}・{item:drop_s} など）が いくつも あります。 きらっと ひかる ばしょより、 いきどまりや はしっこを しらべて みて ください。',
      '{map:sokusen1}の {item:nao_ruler}は、 いんちょうしつに よばれた あとで ひろえる かくし どうぐです（いらい「{q:mh_q05}」の ものさし）。',
    ] },
  ],
  'mihate:motoi': [
    { title: 'まちで やること', text: [
      '{map:motoi_institute_2f}で いんちょうに あうと みならいに なり、 {item:yabukiri}（ほそい きを きる）を もらえます。 くさむらに ふさがれた わきみちは これで ひらけます。',
      '{map:motoi_institute_1f}で いらいの うけかたを おそわります（{q:mh_q04}）。 いらいは ほうしゅうが よく、 だい1まくの うちに ずかん いらい（{q:mh_q06}・{q:mh_q07}）を すすめると {item:learn_ring}や {item:good_capsule}が はいります。',
      '{map:motoi_dojo}（あかし 1こから）は しゅうがわりの 5にん ぬき。 かちぬくと {item:good_capsule}。 はじめて かちぬくと いらい「{q:mh_q12}」が おわり {item:grow_candy}。',
    ] },
    { title: 'だい1まくの まわる じゅんばん', text: [
      'ハテナシ・アシナミ・ベニガラは どの じゅんばんでも かまいません。 しるべもりは「いどんだ ときの あかしの かず」で てもちが かわります: 1にんめ {lv:mh_leader_abumi@0}・2にんめ {lv:mh_leader_abumi@1}・3にんめ {lv:mh_leader_abumi@2}（どの しるべもりも おなじ はば）。',
      'まよったら、 ① ハテナシ（ノーマル。 かくとうが あれば らく）→ ② アシナミ（どく。 じめん・エスパーで）→ ③ ベニガラ（いわ・じめん。 みず・くさで）の じゅんが おすすめ。 アシナミで みず・くさを ふやしてから ベニガラへ いけます。',
      'ふつうの むずかしさでは あいての レベルが {num:deltaNormal} されます。 あいてが つよく かんじたら {g:difficulty}も みて ください。',
    ] },
  ],
  'mihate:hatenashi': [
    { title: 'すすみかた', text: [
      '{map:sokusen4}から {map:hatenashi}へ。 ワダチむらの はなしを きくと、 はぐれた 2ひきの こを さがす いらい（{q:mh_q19}）が はじまります。',
      'きたの こは かぜの もんの いばらの なか。 {item:yabukiri}で きりひらいて はなしかけます。 みなみにしの こは いしの わの なかに います（よるで なくても だいじょうぶ）。 くわしくは {pz:mh_hatenashi_wind}。',
      'その あと ひとつ いわの きりの なか（{pz:mh_hatenashi_fog}）を {item:harikobako}の はりで ぬけ、 ワダチむらで アブミの しれん「おいこみ」（{pz:mh_trial_wadachi}）へ。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'かくとうの {sp:yakkodako}（あさ・ひる）は、 ノーマルの アブミに よく ききます。 ひこう・かくとうなので どくの ヒシにも まけにくい 1ぴき。',
      'でんきの {sp:kazaguru}（あさ・ひる）と {sp:mokumoku}（あめ・あらしの とき）は、 みずの おおい アシナミで かつやく。 ひるだけ でる {sp:fuusha}（でんき・はがね）は めずらしく、 あとあとまで つかえます。',
      'よるは {sp:mizugomori}・{sp:urinbo}・{sp:kosodoro}、 ゆうがたは {sp:watabo}・{sp:yuukage}。 じかんで でる かおぶれが かなり かわるので、 ずかんを うめるなら {g:weather}の じかん ひょうを みながら まわって ください。',
    ] },
    { title: 'みのがしやすい もの', text: [
      'はらの あちこちに かくれた {item:herd_fluff}（6こ）。 5こ あつめると いらい「{q:mh_q22}」が おわります。',
      'かくし どうぐの {item:thunder_stone}と、 おちている {item:water_stone}。 しんかの いしは そうそう てに はいらないので ひろって おきましょう。',
      'かみなりの よる（あらし）に ひとつ木を みに いく いらい「{q:mh_q23}」。 てんきが あらしの ときしか すすみません。',
    ] },
    { title: 'ボスと レベル', text: [
      '{tr:mh_leader_abumi}: あかし 0こで いどむと {lv:mh_leader_abumi@0}、 2こで {lv:mh_leader_abumi@2}。 かったら {item:tm_normal}。',
      'ぬりての ダブルバトル {tr:mh_grunt_tag_hatenashi}は ハコベと くんで たたかいます。',
    ] },
  ],
  'mihate:ashinami': [
    { title: 'すすみかた', text: [
      'しおの みちひきで あしばが かわります。 みちしおの じかん（0:00〜5:59・12:00〜17:59）と ひきしおの じかんで とおれる みちが ちがうので、 いきどまったら じかんを かえて みて ください（{pz:mh_ashinami_tide}）。',
      'タカユカむらで くすりしの ヒシに あい、 にがい くすりの ざいりょう あつめ（{q:mh_q16}）を てつだいます: ひきしおの どろの くさ・みちしおの {item:reed_flower}・よるの {item:glow_moss}。 そのあと ヒシの しれん「ぬまぞの」（{pz:mh_trial_takayuka}）。',
      'しずみ みはりとう（{map:ashinami_tower}）は よりみち。 2かいの {item:tower_journal}（{q:mh_q18}）と、 ちかの {item:dive_capsule}・{item:water_stone}。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'みず・かくとうの {sp:shiomachi}（あさ・ひる）と {sp:sumougaeru}。 アブミにも ハニにも つよい 1ぴき。',
      'くさの {sp:zazenbo}と みずの {sp:numapyon}・{sp:tobiko}は ハニ（いわ・じめん）に ばつぐん。',
      'ゆうがた〜よるの どく たちは {sp:komai}・{sp:yagori_mihate}・{sp:dokumi}・{sp:sansho_mihate}。 よるだけ {sp:dokumidori}・{sp:birikura}。 あめ・あらしの ときは {sp:umimou}・{sp:samidare}が でます。',
    ] },
    { title: 'みのがしやすい もの', text: [
      'かくし どうぐの {item:bitter_grass}（3こ）で いらい「{q:mh_q15}」。 おちている {item:stay_stone}は しんかを とめたい ときに つかう いし。',
      'よるの ひきしおに ひがたの おくの はこを しらべる「{q:mh_q28}」、 よるの あおびを 3か しょ みる「{q:mh_as_q_aobi}」は じかん しばり。 ねむって じかんを すすめると らくです（{g:weather}）。',
      'あしかりの 3にんに かつ「{q:mh_q17}」の ほうしゅうは {item:tm06}。',
    ] },
    { title: 'ボスと レベル', text: [
      '{tr:mh_leader_hishi}: {lv:mh_leader_hishi@0}〜{lv:mh_leader_hishi@2}。 じめん・エスパーの わざで せめ、 どくけしは おおめに。 かったら {item:tm_poison}。',
    ] },
  ],
  'mihate:benigara': [
    { title: 'すすみかた', text: [
      '{map:benigara_dani}は だんさと うちがわの もんで つながる ふかい たに。 あかい つみいし 5つを たてなおし（{q:mh_q25}）、 {map:benigara_mine_1f}の おくで ぬかれた しるべいし（{item:beni_shirube}）を とりもどして うえの ふちに もどします（{pz:mh_benigara_cairns}）。',
      'そのあと ハニの しれん「がけのぼり」。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'かくとうの {sp:gakeko}（あさ・ひる）と {sp:zeppeki}（かくとう・いわ、 あさ・ひる）。 ノーマルの アブミに よく ききます。',
      'じめんの {sp:moguta}は どくの ヒシに。 ドラゴン・じめんの {sp:akatsuchi}と、 じめん・はがねの {sp:kuwamogu}（たにの ふかい ところ）は そだてると つよい 2ひき。',
      'はれ・ひざしの つよい ひるだけ {sp:taniwatari}、 すなあらしか ひざしの つよい ときだけ {sp:kazebukuro_mihate}。 てんきが あわない ときは いちど ほかの ちいきへ いって もどって きます。',
    ] },
    { title: 'みのがしやすい もの', text: [
      'あかい いしの かけら {item:beni_kakera}（たにで 5こ・こうどうで 1こ）。 5こで いらい「{q:mh_q26}」。',
      'かくし どうぐの {item:charm_ground}・{item:charm_rock}（ちから だけ あがる もちもの）と {item:moon_stone}・{item:water_stone}。',
      'がけの うえの すを みる「{q:mh_q27}」は {item:good_capsule}が もらえます。',
    ] },
    { title: 'ボスと レベル', text: [
      '{tr:mh_leader_hani}: {lv:mh_leader_hani@0}〜{lv:mh_leader_hani@2}。 みず・くさで せめます。 かったら {item:tm_ground}。',
    ] },
  ],
  'mihate:midpoint': [
    { title: 'すすみかた', text: [
      'あかし 3こで {map:motoi_institute_2f}の ほうこくかい。 {item:shirube_bell}（いった まちへ とぶ）を もらいます。 きたの {map:sokusen6}から {map:watashi}へ。',
      'きりに きえた わたしを {item:ukigu}と {item:harikobako}で わたり、 しるべいしを たてなおします。 さいごに ボカシと ニジミの ダブルバトル（{tr:mh_admin_bokashi_nijimi}・{lv:mh_admin_bokashi_nijimi}）。 ケイが みかたに つきます。 まけても やりなおせます。',
      '{map:sokusen7}の だんだんざかを くだると だい2まくの まち {map:yotsutsuji}。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'ここから やせいの レベルが ぐっと あがります。 だい2まくの しるべもりは {lv:mh_leader_yasuri@3}〜{lv:mh_leader_yasuri@5}。 ここで なかまを ふやして おくと らくです。',
      'よるの {sp:koumorigasa}（ゴースト・ひこう）と ゆうがた〜よるの {sp:taniwatari}（ひこう・あく）は、 エスパーの ユメジに つよい。 {sp:kujiko}（ひる・ゆうがた）は いらい「{q:mh_q31}」の おれいの タマゴからも うまれる エスパー。',
      'かくとうの {sp:takaneko}・{sp:gakeko}、 いわの {sp:kiraseki}は はがねの ヤスリ・こおりの ザラメに つよい。 はれの ときだけ {sp:kobuko}（じめん）が でます。',
    ] },
    { title: 'みのがしやすい もの', text: [
      'ヒトスジがわの {item:fune_ita}（3まい）は しるべいしを たてなおした あとに ひろえます。 {map:watashi_kura}の {item:fune_kaji}は {item:iwawari}（あかし 4こ）、 {map:watashi_kawazoko}の {item:fune_nafuda}は {item:mogurimen}（あかし 6こ）が いるので、 いらい「{q:mh_q29}」は あとで もどって きて しあげます。',
      '{map:watashi_kura}・{map:hitosuji}・{map:sokusen7}に かくれた {item:high_capsule}。',
    ] },
  ],
  'mihate:yotsutsuji': [
    { title: 'まちで やること', text: [
      '{map:yotsutsuji_daycare}: はじめて はなすと {item:kawarazu_omamori}。 タマゴは ぼくじょうの おんなの ひとが わたして くれます。 くわしくは {g:breed}。',
      '{map:yotsutsuji_market}: ひがわりの しなを 3にんに とどける「{q:mh_q30}」。 {map:yotsutsuji_dojo}: しゅうがわりの 5にん ぬき（{q:mh_q36}）。 4つの もんの いしぶみを よむ「{q:mh_q33}」は ふるい もんの うらに {item:iwawari}が いります。',
      'あかし 4こで {item:iwawari}・{item:yojinobori}、 6こで {item:mogurimen}・{item:kazauke}が {map:yotsutsuji_branch}に とどきます。',
    ] },
    { title: 'だい2まくの まわる じゅんばん', text: [
      'にしの イサゴ（ヤスリ・はがね）・ひがしの ネユキ（ザラメ・こおり）・みなみの ソコゾラ（ユメジ・エスパー）は どの じゅんでも かまいません。 しるべもりは あかし 3こで {lv:mh_leader_zarame@3}・4こで {lv:mh_leader_zarame@4}・5こで {lv:mh_leader_zarame@5}。',
      'おすすめは ① ネユキ（ほのおか かくとうが あれば らく）→ ② ソコゾラ → ③ イサゴ。 ネユキで {sp:gokousou}（くさ・ほのお）や {sp:yukiwatari}（こおり・かくとう）を つかまえると、 はがねの ヤスリに つよく なります。',
      'あかし 6こに なったら、 きたの もんで ケイが まって います（{tr:mh_kei3_a}・{lv:mh_kei3_a@6}）。',
    ] },
    { title: 'レベルあげの めやす', text: [
      'だい1まくの おわりと だい2まくの しるべもりの あいだには レベルの さが あります。 どこで あげると よいかは {g:train}の「ちいきごとの レベルと けいけんち」の ひょうを みて ください。 {item:learn_ring}（がくしゅうそうち）を もたせると、 たたかわない なかまにも けいけんちが はいります。',
    ] },
  ],
  'mihate:isago': [
    { title: 'すすみかた', text: [
      '{map:sokusen8}から すなの うみ {map:isago}へ。 ながれずなは すじと かげを たどって わたります（{pz:mh_isago_sand}）。 オアシスの まち {map:fuigo}で ヤスリに あい、 いらい「{q:mh_q40}」へ。',
      '{map:isago_obs_1f}（うもれた かんそくじょ）で ほりかえしを とめ、 ニジミと たたかい（{tr:mh_admin_nijimi_isago}）、 おくの {item:kita_jishaku}を もちかえります。 そのあと しるべいしの ことばで おおばりの わを あわせ（{pz:mh_fuigo_compass}）、 はりの とけいだいの しれん（{pz:mh_trial_fuigo}）。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'ほのお・じめんの {sp:kamakuran_mihate}（ひざしが つよい ひるだけ）と ほのおの {sp:sumikoro}（ゆうがた・よる）、 ほのお・いわの {sp:okibi}（よる）は ヤスリにも ザラメにも つよい。',
      'じめん・はがねの {sp:kanatokage}（あさ・ひる）・はがね・いわの {sp:torokkon}・いわ・エスパーの {sp:meiseki}は、 だい3まくの オトギ（フェアリー）に つよく なる こうほ。',
      'すなあらしの ときだけ {sp:sunagumo}（でんき・じめん）、 よるだけ {sp:shinkirou}（じめん・ゴースト）。 ドラゴン・じめんの {sp:sougan}も ここ。',
    ] },
    { title: 'みのがしやすい もの', text: [
      'よるに すなてつの すじで ひろう {item:satetsu}（5こで「{q:mh_q38}」→ {item:charm_steel}）。 ひるの ほんものの いずみを さがす「{q:mh_q39}」、 すなあらしの あとに でる うもれた とびら「{q:mh_q41}」は じかんと てんきの しばり。',
      '{map:isago_buried}（うもれた くら）の {item:sun_stone}と {item:high_capsule}。 かくし どうぐの {item:charm_steel}・{item:water_stone}も すなの うみに あります。',
    ] },
    { title: 'ボスと レベル', text: [
      '{tr:mh_leader_yasuri}: {lv:mh_leader_yasuri@3}〜{lv:mh_leader_yasuri@5}。 ほのお・じめん・かくとうで。 かったら {item:tm_steel}。',
    ] },
  ],
  'mihate:neyuki': [
    { title: 'すすみかた', text: [
      '{map:sokusen10}から {map:neyuki}へ。 うすい こおりは よると あさだけ こおり、 ひるは {item:ukigu}で わたります（{pz:mh_neyuki_creek}・{pz:mh_neyuki_pond}・{pz:mh_neyuki_lake}）。 こおりの ゆかは ぶつかるまで すべります。',
      'シラカバむらで ザラメの はなしを きき、 きえた オーロラの いらい（{q:mh_q42}）: こおった おがわ → {map:neyuki_lake}の いへん → カスレとの しょうぶ（{tr:mh_admin_kasure_ne}） → しるべいしを もどす → のこり 2つの しるべいしに さわる。 そのあと しれん「こおりあな」（{pz:mh_trial_shirakaba}）。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'くさ・ほのおの {sp:gokousou}（あさ、 または ゆき・ふぶきの とき）と こおり・かくとうの {sp:yukiwatari}（あさ・ひる）・{sp:fubukimashira}は、 はがねの ヤスリに つよい。 こおり・はがねの {sp:tsuraragi}は フェアリーの オトギに。',
      'ふぶきの ときだけ こおり・ドラゴンの {sp:matsuryu_mihate}。 よる（とくに オーロラの よる）は {sp:yomiakari_mihate}。 ゆき・ふぶきの ときは {sp:furappe}・{sp:mizoreko}。',
    ] },
    { title: 'みのがしやすい もの', text: [
      'ゆきの したの {item:yuki_kinomi}（4こ）で「{q:mh_q43}」。 {item:ice_stone}と かくし どうぐの {item:charm_ice}・{item:moon_stone}。',
      'もりの おくの {map:neyuki_hut}を みつける「{q:mh_q45}」、 オーロラの よるに みずうみの しまに たつ「{q:mh_q44}」。 オーロラは ネユキの よるの てんき。 でる まで なんども よるを まって ください。',
    ] },
    { title: 'ボスと レベル', text: [
      '{tr:mh_leader_zarame}: {lv:mh_leader_zarame@3}〜{lv:mh_leader_zarame@5}。 ほのお・かくとう・いわ・はがねで。 かったら {item:tm_ice}。',
    ] },
  ],
  'mihate:sokozora': [
    { title: 'すすみかた', text: [
      '{map:sokusen7}の ほらあなから {map:sokozora_gate}を ぬけて ちかの まち {map:sokozora}へ。 いらい「{q:mh_q47}」が ものがたりの すじ: まちの けっしょうの ひを 5つ ともす → ねむれない ひとの ゆめの はなしを 3つ きく → {map:sokozora_deep}の ふかい ところを しらべる → ユメジと だいけっしょうを よみがえらせる（{pz:mh_sokozora_lamps}・{pz:mh_sokozora_beam}）。',
      'とちゅうで ボカシと たたかいます（{tr:mh_admin_bokashi_so}）。 しれんは ほしよみの まど（{pz:mh_trial_sokozora}）。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'でんき・あくの {sp:higeakari}（ゆうがた・よる）と ゴースト・ひこうの {sp:koumorigasa}（よる）は、 エスパーの ユメジに ばつぐん。',
      'よるの {sp:itoboshi}を つかまえて ねむれない こに みせると「{q:mh_q46}」（{item:charm_psychic}・{item:moon_stone}）。 {sp:chikaboshi}も よるだけ。',
    ] },
    { title: 'みのがしやすい もの', text: [
      '{map:sokozora_deep}の {item:moon_stone}・{item:dusk_capsule}・{item:high_capsule}と、 {map:sokozora_lake}の {item:water_stone}・{item:dive_capsule}。',
      'ほりばの 3にんに かつ「{q:mh_q48}」は {item:dusk_stone}と {item:thunder_stone}が もらえる、 しんかの いしの だいじな いりぐち。 ちていこの そこに もぐる「{q:mh_q49}」は {item:mogurimen}（あかし 6こ）が いります。',
    ] },
    { title: 'ボスと レベル', text: [
      '{tr:mh_leader_yumeji}: {lv:mh_leader_yumeji@3}〜{lv:mh_leader_yumeji@5}。 あく・ゴースト・むしで。 かったら {item:tm_psychic}。',
    ] },
  ],
  'mihate:noroshi': [
    { title: 'すすみかた', text: [
      'あかし 6こで ヨツツジの きたもんが ひらきます。 {map:sokusen12}（きりの とうげ）を こえて {map:noroshi}へ。 {map:noroshi_outpost}で はなしを きくと だい3まくの はじまり。',
      'にしの ミシラズの うみ（オトギ・フェアリー）と ひがしの あまのふち（トウゲ・かくとう）は どちらからでも。 しるべもりは あかし 6こで {lv:mh_leader_touge@6}、 7こで {lv:mh_leader_touge@7}。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'きりの ときだけ ゴースト・フェアリーの {sp:ichimatsu}と フェアリー・みずの {sp:minawa}。 {sp:sorautai}（あさ・ひる）と {sp:hakuunseki}は トウゲ（かくとう）に つよい。',
    ] },
    { title: 'よりみち', text: [
      'ゆうがたか よるに のろしだいの ぬりてを おいはらう「{q:mh_q50}」、 よるの ていきせんで よるの しまへ わたる「{q:mh_q51}」。 {map:noroshi_dojo}は 3つめの てあわせじょ。',
      '{map:sokusen12}の {item:kiri_lantern}は クリアの あとに ひろえる かくし どうぐです。',
    ] },
  ],
  'mihate:mishirazu': [
    { title: 'すすみかた', text: [
      'きりの うみで ミツケじまを さがす いらい「{q:mh_q55}」が すじ。 あさの ブイの みち → あさの しまと よるの しまで うたの いしを きく → かがみじまの まぼろしの めいろで ニジミ（{tr:mh_admin_nijimi_mi}）から うたを とりもどす → よりあいじょで きめる（{pz:mh_mishirazu_buoy}）。',
      'しれんは オトギの「きりの にわ」3つ（{pz:mh_trial_mitsuke}）。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'フェアリーの オトギには どく・はがねが つよい。 イサゴの {sp:kanatokage}・{sp:torokkon}、 アシナミの {sp:dokumidori}を つれて いくと らく。',
      'ここで あえるのは {sp:kokeshin}（ゴースト・フェアリー）・{sp:kageegitsune}（あく・ゴースト）・{sp:fuuriri}（エスパー・ひこう）。 ゆうがたの {sp:tekage}は いらい「{q:mh_q54}」でも みせます。',
    ] },
    { title: 'みのがしやすい もの', text: [
      '{map:mishirazu_asa}の {item:sun_stone}、 {map:mishirazu_yoru}の {item:moon_stone}、 うみの {item:dusk_stone}・{item:dawn_stone}（かくし）。 しんかの いしが いちどに そろう ばしょです。',
      '{map:utsuroi_isle}は クリアの あとの うつろいの いせきの いりぐち。 かせきの よみがえりも ここ（{g:utsuroi}）。',
    ] },
    { title: 'ボスと レベル', text: [
      '{tr:mh_leader_otogi}: {lv:mh_leader_otogi@6}〜{lv:mh_leader_otogi@7}。 かったら {item:tm_fairy}。',
    ] },
  ],
  'mihate:amanofuchi': [
    { title: 'すすみかた', text: [
      'イタダキむらで トウゲに あい「{q:mh_q57}」。 れんしゅうの コースで まとの はたまで とび（{pz:mh_amanofuchi_glide}）、 ながされた うきいわの こを たすけ、 {map:kiribue_tower_1f}（きりぶえの やぐら）で カスレを とめます（{tr:mh_admin_kasure_am}）。',
      'うきいわは あさ ひがし・ゆう にしへ ながれます。 とどかない ときは じかんを かえて みて ください。 しれんは かぜのぼりの どうじょう（{pz:mh_trial_itadaki}）。',
    ] },
    { title: 'つかまえたい モンスター', text: [
      'かくとうの トウゲには ひこう・エスパー・フェアリー。 {sp:sorautai}（ひる）・{sp:agehibari}（あさ・ひる）・{sp:konpei}（よる）・{sp:kiraboshi}（よる）。',
      'あさだけの {sp:onikko_mihate}・{sp:kanabou_mihate}（かくとう・エスパー）、 あらし・くもりの ときだけの {sp:ayatori_mihate}。',
    ] },
    { title: 'みのがしやすい もの', text: [
      '{item:tm21}・{item:dawn_stone}と、 かくし どうぐの {item:charm_fighting}・{item:moon_stone}・{item:thunder_stone}・{item:full_berry}。 {map:amanofuchi_peak}の かくし {item:dusk_stone}。 {map:itadaki}で {item:charm_flying}が もらえます。',
    ] },
    { title: 'ボスと レベル', text: [
      '{tr:mh_leader_touge}: {lv:mh_leader_touge@6}〜{lv:mh_leader_touge@7}。 かったら {item:tm_fighting}。',
    ] },
  ],
  'mihate:climax': [
    { title: 'すすみかた', text: [
      'あかし 7こで、 よるの のろしだいへ。 ボカシ（{tr:mh_admin_bokashi_no}）との しょうぶの あと、 ケイと たたかいます（{tr:mh_kei4_a}・{lv:mh_kei4_a@8}）。',
      'あかし 8こで {map:motoi_archive}（ふうじ しょこ）が ひらきます。 そのあと ミシラズの きたの はての {map:kiri_no_ne}へ。 カスレと ニジミの ダブルバトル（{tr:mh_admin_kasure_nijimi_kn}）は ハコベが みかた。 かつと ハコベが かいふく して くれます。',
    ] },
    { title: 'じゅんびの めやす', text: [
      'ここから さいごまで、 あいての レベルは {lv:mh_admin_kasure_nijimi_kn@8} → {lv:mh_boss_usuzumi} → {lv:mh_kuga_final}と あがって いきます。 てもち 6ぴきを そろえ、 {item:drop_max}・{item:revive}を かって おきましょう。',
      'きりの ねの おくの たたかい（{sp:hitoyojima}）は、 つかまえるまで なんども やりなおせます。 さいしょの 1かいめは あいての とくこう・とくぼうが 1だん あがった じょうたいで はじまります。',
    ] },
  ],
  'mihate:final': [
    { title: 'すすみかた', text: [
      '{map:toomi}の ほんきょを 1かい → 2かい（カスレ {tr:mh_admin_kasure_to}）→ 3かい（だんちょう {tr:mh_boss_usuzumi}）と のぼります。 {map:toomi_base_2f}に {item:full_berry}。',
      'てんそくの とうは 1〜4かいに しほうもりが ひとりずつ。 1かいで ケイ（{tr:mh_kei5_a}）とも たたかいます。 5かいが いんちょう クガ（{tr:mh_kuga_final}）。 たたかいの あとは ハコベが かいふく して くれます。',
    ] },
    { title: 'てもちの くみかた', text: [
      'しほうもりは でんき（{tr:mh_shiho_kochi}）・ほのおと じめん（{tr:mh_shiho_hizakari}）・ゴースト（{tr:mh_shiho_irihi}）・あく（{tr:mh_shiho_hokushin}）と タイプが かたよって います。 でんきには じめん、 ほのお・じめんには みず、 ゴーストには あく、 あくには かくとう・フェアリーを あてると とおしやすい。',
      'クガの てもちは じめん・ドラゴン・こおりが おおく、 みず・こおり・フェアリーの わざが ささります。 つよい チームの たてかたは「おすすめ パーティー」の ページも みて ください。',
    ] },
  ],
  'mihate:postgame': [
    { title: 'クリアの あとに ひらく もの', text: [
      'そらの みち（{map:kumo_kayoiji}）→ {map:kayoiji_gate} → {map:sora_no_minato}。 たいけんばんの ちほうの なんねんも あとの すがたへ わたれます。 {map:kumo_kayoiji}・{map:sora_no_minato}・{map:sg_ruins_3f}に {item:rune_capsule}（かならず つかまる）。',
      'しるべもり 8にんの ほんき（{lv:mh_pg2_leader_abumi} ぜんご）と しほうもりの さいせん（{lv:mh_pg2_rematch_hokushin} ぜんご）、 いんちょうの さいせん（{tr:mh_pg2_rematch_kuga}）。',
      'ホシヨミ（{sp:hoshiyomi}・Lv{num:hoshiLevel}）は よるの はれ・オーロラの そらで 10か しょの どこかに あらわれます。 さいしょの ターンで にげるので、 ねむり・こおりに して から つかまえます（{g:catch}）。',
      'うつろいの いせき（{g:utsuroi}）と バトルしせつ（{g:facility}）は やりこみの ちゅうしん。 ぜんぶ あつめる なら {g:complete}。',
    ] },
  ],

  // ============================================================ 体験版
  'trial:t0': [
    { title: 'すすみかた', text: [
      'いえを でて {map:lab_in}で ツクモはかせから さいしょの 1ぴきと {item:dex}。 1ばんどうろで おさななじみ（{tr:rival1_a}・{lv:rival1_a}）と しょうぶ して、 {item:town_map}を もらい カザミしへ。',
    ] },
  ],
  'trial:t1': [
    { title: 'すすみかた', text: [
      'カザミしの しれん 1（{tr:leader_hayate}・{lv:leader_hayate}、 ひこう）→ 2ばんどうろ・ささやきの もりの ヨイヤミだん → コモレビむらの しれん 2（{tr:leader_hotaru}・{lv:leader_hotaru}、 むし）→ 3ばんどうろ → カネヤマこうどう → しれん 3（{tr:leader_tetsuji}・{lv:leader_tetsuji}、 いわ・はがね）。',
      'しれん 3は いしを わる どうぐで みちを ひらく しかけ（{pz:t_trial3}）。',
    ] },
    { title: 'つかまえたい・ひろいたい もの', text: [
      'ひこうの しれん 1には でんき・いわ・こおり。 むしの しれん 2には ほのお・ひこう・いわ。 いわ・はがねの しれん 3には みず・じめん・かくとう。 カネヤマの まわりの {sp:moguta}・{sp:urokoro}（じめん）、 1・2ばんどうろの {sp:numapyon}・{sp:sansho}（みず）が つかいやすい。',
      '{map:kazami_house2}で {item:quick_capsule}、 {map:sasayaki_forest}で {item:learn_ring}（がくしゅうそうち）。 カネヤマこうどう B1に {item:endure_sash}・{item:old_amber}・{item:tm30}。 {item:rune_shard}も ここで もらえます。',
    ] },
  ],
  'trial:t2': [
    { title: 'すすみかた', text: [
      'しれん 4（{tr:leader_raika}・{lv:leader_raika}、 でんき）は スイッチの しかけ。 かつと {item:tide_board}で うみを わたれます。 しれん 5（{tr:leader_nagisa}・{lv:leader_nagisa}、 みず）は うずしお。 しれん 6（{tr:leader_kagari}・{lv:leader_kagari}、 ほのお）は ひばちを ともす じゅんばん（{pz:t_trial6}）。',
      'ホムラやまの ひみつきちには あいことばの パネルが あります（{pz:t_volcano_pass}）。',
    ] },
    { title: 'ひろいたい もの', text: [
      '{map:minato_office}の {item:luck_coin}（おかねが ふえる）、 {map:homura_smithy}の {item:spike_helmet}、 {map:shiosai}の {item:wind_feather}。 ユキミじまは よりみちですが {item:ice_stone}・{item:charm_ice}・{item:tm12}・{item:tm13}が あります。',
    ] },
  ],
  'trial:t3': [
    { title: 'すすみかた', text: [
      'しれん 7（{tr:leader_miko}・{lv:leader_miko}、 ゴースト）は とおりみちの しかけ（{pz:t_trial7}）。 だいいせきの ルーンの しかけ（{pz:t_ruins}）を とき、 {map:ruins_3f}で {item:sky_key}。 しれん 8（{tr:leader_ryuzen}・{lv:leader_ryuzen}、 ドラゴン）は かぜの とおりみち（{pz:t_trial8}）。',
      'てんくうの とうの してん 4にんは {lv:elite_hyoka}〜{lv:elite_hime}、 さいごが {tr:champion_sorane}（{lv:champion_sorane}）。',
    ] },
    { title: 'ひろいたい もの', text: [
      '{map:tsukimiya_house4}の {item:one_scarf}、 {map:trial8}の {item:super_belt}、 {map:sky_bridge}の {item:rune_capsule}。 だいいせきに {item:old_bone}・{item:shiny_stone}・{item:rune_stone}。',
    ] },
  ],
};

// ============================================================ ばしょごとの ひとこと
export const MAP_NOTES: Record<string, string[]> = {
  ashinami: ['みちしお（0:00〜5:59・12:00〜17:59）と ひきしおで とおれる みちが かわります。'],
  watashi_kura: ['おくの {item:fune_kaji}は {item:iwawari}で いわを わってから。'],
  watashi_kawazoko: ['{item:mogurimen}で もぐった さきに {item:fune_nafuda}。'],
  neyuki: ['うすい こおりは よると あさだけ こおります。 ひるは {item:ukigu}で。'],
  sokusen12: ['クリアの あとに {item:kiri_lantern}が ひろえます。'],
  yotsutsuji_daycare: ['はじめて はなすと {item:kawarazu_omamori}。 くわしくは {g:breed}。'],
  utsuroi_isle: ['いせきもりが かせきを よみがえらせます（{sp:kokiba}・{sp:hiratsuno}）。 うつろいの いせきの いりぐちも ここ（{g:utsuroi}）。'],
};

// ============================================================ いらいの ひとこと
export const QUEST_NOTES: Record<string, string[]> = {
  mh_q29: ['かじは {item:iwawari}（あかし 4こ）、 なふだは {item:mogurimen}（あかし 6こ）が いるので、 だい2まくの なかばに もどって しあげます。'],
  mh_q33: ['ふるい もんの うらの いしぶみは {item:iwawari}で いわを わってから。'],
  mh_q23: ['ハテナシの てんきが あらしの ときだけ すすみます。'],
  mh_q44: ['オーロラは ネユキの よるの てんき。 でるまで よるを まちます。'],
  mh_q49: ['{item:mogurimen}（あかし 6こ）で ちていこに もぐります。'],
};
