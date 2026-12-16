/**
 * ボスの たたかいかた（トレーナーの id → 文）。こうりゃくの ながれの 章と トレーナーの ページに 出す。
 * てもちの レベルは {lv:id}、 モンスター・わざ・とくせい・もちものは {sp:}{move:}{ab:}{item:} で データから ひく。
 * ケイの _a/_b/_c は エースだけ ちがう（あなたの さいしょの 1ぴきに つよい タイプ）ので おなじ 文を つかう。
 */

const B: Record<string, string[]> = {
  // ------------------------------------------------------------ ミハテ
  mh_kei1_a: [
    'さいしょの しょうぶ（{lv:mh_kei1_a}）。 ケイは あなたの 1ぴきに つよい タイプを えらんで います。 まけても ものがたりは すすみ、 ケイに かった かずが のちの ことばに すこし でる だけです。',
    'たいあたり など タイプに かんけいない わざで おしきるのが いちばん。 HPが はんぶんを きったら キズぐすりで たてなおしても かまいません。',
  ],
  mh_kei2_a: [
    'だい1まくで あかしを 2こ そろえた あと、 モトイで まって います（あかし 2こで {lv:mh_kei2_a@2}、 3こで {lv:mh_kei2_a@3}）。 まけても さきへ すすめます。',
    '{sp:agehibari}（{tp:flying}）・{sp:mihariko}（{tp:normal}）・エース（あなたの さいしょの 1ぴきに つよい タイプ）の 3びき。 エースが {item:charm_fire} など タイプの おまもりを もつので、 エースに つよい 2ばんてを ひとり よういして おくと らく。 {tp:electric}・{tp:rock}が いると {sp:agehibari}を はやく おとせます。',
  ],
  mh_leader_abumi: [
    'ハテナシの しるべもり（{tp:normal}）。 いどむ ときの あかしの かずで てもちが かわる: 0こ {lv:mh_leader_abumi@0}・1こ {lv:mh_leader_abumi@1}・2こ {lv:mh_leader_abumi@2}。',
    '{tp:fighting}の わざが いちばん よく ききます。 アブミは {item:drop_m}を つかうので、 1ぴきを いっきに おとせる いりょくが ほしい。 2こめ・3こめで いどむと {sp:moushishi}（{tp:ground}）や {sp:hitsujigumo}（{tp:flying}）が まざるので、 {tp:fighting}だけでなく {tp:ice}・{tp:electric}も あると あんしん。',
    'さいごの {sp:ashinami}は {item:charm_normal}で ノーマルわざが つよい。 {tp:ghost}は ノーマルわざを うけないので、 てもちに いれば かべに なります。',
  ],
  mh_leader_hishi: [
    'タカユカの しるべもり（{tp:poison}）。 あかし 0こ {lv:mh_leader_hishi@0}・1こ {lv:mh_leader_hishi@1}・2こ {lv:mh_leader_hishi@2}。',
    '{tp:ground}と {tp:psychic}が よく ききます。 どくの わざは {tp:steel}に きかず、 {tp:poison}・{tp:ground}・{tp:rock}・{tp:ghost}には いまひとつ。 どく・もうどくで じわじわ けずられるので、 ながびく ときは {item:cure_all}など なおす くすりを。 しれんの まえに みずくさを あつめると ヒシが {item:fever_medicine}を くれる ことも わすれずに（こうりゃくの ながれ）。',
    '2こめ いこうの {sp:tonboryu_mihate}（{tp:poison}/{tp:dragon}）は {tp:ground}が ふつう いじょうに ききません。 {tp:psychic}・{tp:ice}で ねらいます。',
  ],
  mh_leader_hani: [
    'ベニガラの しるべもり（{tp:ground}・{tp:rock}）。 あかし 0こ {lv:mh_leader_hani@0}・1こ {lv:mh_leader_hani@1}・2こ {lv:mh_leader_hani@2}。',
    '{tp:water}と {tp:grass}が いちばん。 {sp:kiraseki}が {move:sunakaze_inori}で すなあらしに すると、 {tp:rock}・{tp:ground}・{tp:steel} いがいは まいターン けずられ、 {tp:rock}の とくぼうも あがります。 {move:ukiishi_wana}も まくので、 こうたいを くりかえすと そんを します。',
    '2こめ いこうの {sp:kazebukuro_mihate}は {tp:flying}なので じめんわざが きかない。 みずわざが うちやすく、 さいごの {sp:sougan}（{tp:dragon}/{tp:ground}）は {tp:ice}で 4ばい。',
  ],
  mh_grunt_tag_hatenashi: [
    'ハコベと くんで たたかう ダブルバトル（ハコベの てもちは {sp:yadomochi}と {sp:chunpi}）。 あいては {sp:kosodoro}・{sp:karasuke}（{tp:dark}）と {sp:mokumoku}（{tp:electric}）など。',
    '{tp:fighting}・{tp:fairy}で {tp:dark}を、 {tp:ground}で {sp:mokumoku}を ねらう。 ハコベの 2ひきが さきに たおれても あなたの モンスターが のこれば かちです。',
  ],
  mh_grunt_tag_ashinami: [
    'ハコベと くむ ダブルバトル。 {sp:komai}（{tp:poison}）が まざる ほかは ハテナシと ほぼ おなじ。 {tp:ground}の わざで {sp:komai}と {sp:mokumoku}を まとめて ねらえます。',
  ],
  mh_grunt_tag_benigara: [
    'ハコベと くむ ダブルバトル。 {sp:uwabami}（{tp:poison}/{tp:ground}）は でんきわざが きかないので、 {tp:water}・{tp:psychic}・{tp:ice}で。',
  ],
  mh_admin_bokashi_nijimi: [
    'ヒトスジの わたしで ケイと くむ ダブルバトル。 まけても やりなおせます（「また いどむ」と いって いこいのいえへ もどる）。',
    'ボカシは {sp:koumorigasa}（{tp:ghost}/{tp:flying}）・{sp:kageegitsune}（{tp:dark}/{tp:ghost}）、 ニジミは {sp:dokugasa_mihate}・{sp:kaitou}。 {tp:dark}と {tp:ghost}が おおいので {tp:fairy}・{tp:dark}の わざが はば ひろく ききます。 {sp:kageegitsune}（{lv:mh_admin_bokashi_nijimi}）が いちばん かたくて つよいので、 2ひきで あわせて ねらう。',
  ],
  mh_kei3_a: [
    'だい2まくの おわり（あかし 6こ）。 あかし 5こ {lv:mh_kei3_a@5}・6こ {lv:mh_kei3_a@6}。 まけても すすめます。',
    '{sp:sorautai}（{tp:flying}）・{sp:kagehakari}（{tp:steel}/{tp:normal}）・{sp:kanatokage}（{tp:ground}/{tp:steel}）と エース。 {tp:steel}が 2ひき いるので {tp:fire}・{tp:fighting}・{tp:ground}が いきます。 {sp:kanatokage}は {tp:fire}が ふつう、 {tp:water}・{tp:ground}・{tp:fighting}が ばつぐん。',
  ],
  mh_admin_nijimi_isago: [
    'イサゴの かんそくじょで まつ ニジミ。 いどむ ときの あかしで 3こ {lv:mh_admin_nijimi_isago@3}・4こ {lv:mh_admin_nijimi_isago@4}・5こ {lv:mh_admin_nijimi_isago@5}。',
    '{tp:dark}・{tp:ghost}・{tp:poison}が ならぶので {tp:fairy}と {tp:ground}が やくに たちます。 さいごの {sp:daikyou}（{tp:psychic}/{tp:dark}）は {tp:bug}で 4ばい。 {item:drop_m}で かいふくして くる ので 1ぴきずつ しっかり たおして。',
  ],
  mh_leader_yasuri: [
    'フイゴの しるべもり（{tp:steel}）。 あかし 3こ {lv:mh_leader_yasuri@3}・4こ {lv:mh_leader_yasuri@4}・5こ {lv:mh_leader_yasuri@5}。 {item:drop_l}を 2こ もって います。',
    '{tp:fire}・{tp:fighting}・{tp:ground}が いきます。 ただし {sp:fuusha}（{tp:electric}/{tp:steel}）は {tp:ground}で 4ばい、 {sp:torokkon}（{tp:steel}/{tp:rock}）も {tp:fighting}・{tp:ground}・{tp:water}で 4ばいか ばつぐん。 {sp:kanatokage}（{tp:ground}/{tp:steel}）は {tp:fire}が ふつうなので {tp:water}で。',
    'てもちの おおくが {move:gacchiri_guard}で まもる ので、 まもった つぎの ターンを ねらって つよい わざを。 すなあらしの ときは {sp:kanatokage}の わざが かならず あたる ように なる ので、 てんきを かえる わざが あると あんしん。',
  ],
  mh_admin_kasure_ne: [
    'ネユキで まつ カスレ。 あかし 3こ {lv:mh_admin_kasure_ne@3}・4こ {lv:mh_admin_kasure_ne@4}・5こ {lv:mh_admin_kasure_ne@5}。',
    '{tp:water}が 4ひき（{sp:samidare}・{sp:kitaboshi}・{sp:tsurugiuo}・{sp:shiokaze}）。 {tp:electric}と {tp:grass}が いちばん たよりに なります。 さいごの {sp:shiokaze}（{tp:water}/{tp:dragon}）は {tp:dragon}・{tp:fairy}で ねらう。 {sp:tsurugiuo}は {item:power_band}で ぶつりが つよいので かたい モンスターで うける。',
  ],
  mh_leader_zarame: [
    'シラカバの しるべもり（{tp:ice}）。 あかし 3こ {lv:mh_leader_zarame@3}・4こ {lv:mh_leader_zarame@4}・5こ {lv:mh_leader_zarame@5}。',
    '{sp:furappe}が {move:yukigumo_inori}で ゆきを ふらせると、 {tp:ice}の ぼうぎょが あがり、 {sp:matsuryu_mihate}の こおりの わざが さきに でる ように なります。 ゆきは 5ターン。 {tp:fire}・{tp:fighting}・{tp:steel}・{tp:rock}で せめ、 ゆきの あいだは むりに ぶつりで せめない。',
    '{sp:kyokkou}（{tp:ice}/{tp:electric}）は {tp:fighting}と {tp:ground}で、 {sp:matsuryu_mihate}（{tp:ice}/{tp:dragon}）は {tp:fighting}・{tp:rock}・{tp:steel}・{tp:fairy}で ばつぐん。 {sp:yomiakari_mihate}は {tp:ghost}なので かくとうわざが きかない ことに ちゅうい。',
  ],
  mh_admin_bokashi_so: [
    'ソコゾラの ふかみで まつ ボカシ。 3れんせんで あいだに かいふく できません（こうりゃくの ながれ）。 あかし 3こ {lv:mh_admin_bokashi_so@3}・4こ {lv:mh_admin_bokashi_so@4}・5こ {lv:mh_admin_bokashi_so@5}。',
    '{tp:ghost}・{tp:dark}が おおいので {tp:fairy}・{tp:dark}。 {sp:raiun}（{tp:electric}/{tp:flying}）は {tp:ice}・{tp:rock}で。 はいる まえに HPと わざの かいすうを まんたんに して、 なおす くすりを おおめに。',
  ],
  mh_leader_yumeji: [
    'ソコゾラの しるべもり（{tp:psychic}）。 あかし 3こ {lv:mh_leader_yumeji@3}・4こ {lv:mh_leader_yumeji@4}・5こ {lv:mh_leader_yumeji@5}。',
    '{move:yumeutsutsu_niwa}で エスパーわざを つよめ、 さきに だす わざを ふせぎます。 {move:sakasama_heya}で おそい じゅんに うごく へやも つくる ので、 すばやさに たよらない チームで。 {tp:dark}は エスパーわざを うけないので いちばんの かべ。 {tp:bug}・{tp:ghost}でも せめられます。',
    '{sp:chikaboshi}（{tp:psychic}/{tp:bug}）は {tp:fire}・{tp:flying}・{tp:rock}・{tp:ghost}・{tp:dark}で、 {sp:kiraboshi}（{tp:fairy}/{tp:psychic}）は {tp:ghost}・{tp:steel}・{tp:poison}で。',
  ],
  mh_admin_nijimi_mi: [
    'ミシラズで まつ ニジミ。 あかし 6こ {lv:mh_admin_nijimi_mi@6}・7こ {lv:mh_admin_nijimi_mi@7}。 {item:drop_max}を つかう。',
    'イサゴの ときに {sp:abekobe}（{tp:dark}/{tp:fairy}）が くわわった 6ひき。 {sp:abekobe}は {tp:poison}・{tp:steel}で。 {tp:fairy}は {sp:dokugasa_mihate}・{sp:uwabami}の どくに よわいので、 {tp:steel}を ひとり いれて おくと らく。',
  ],
  mh_leader_otogi: [
    'ミツケの しるべもり（{tp:fairy}）。 あかし 6こ {lv:mh_leader_otogi@6}・7こ {lv:mh_leader_otogi@7}。 {item:drop_max}を 2こ。',
    '{tp:poison}と {tp:steel}が ききます（{tp:fire}は {tp:fairy}に ふつう）。 {sp:kagamimori}（{tp:steel}/{tp:fairy}）は {tp:fire}・{tp:ground}で、 {sp:ichimatsu}（{tp:ghost}/{tp:fairy}）は {tp:ghost}・{tp:steel}で。 {move:yurikago_uta}で ねむらせて くる ので {item:cure_all}や めざめの くすりを もって いく。',
    'きりの ひは {sp:minawa}の フェアリーわざが 2ばいに なる（{move:asamoya_niwa}で ドラゴンわざも よわまる）。 ミシラズは きりの ひが おおいので、 はれた ひに いどむか、 {sp:minawa}を さいしょに おとす。',
  ],
  mh_admin_kasure_am: [
    'あまのふちで まつ カスレ。 あかし 6こ {lv:mh_admin_kasure_am@6}・7こ {lv:mh_admin_kasure_am@7}。 ネユキと おなじ ならびで レベルが あがった もの。 {tp:electric}・{tp:grass}が いちばん。',
  ],
  mh_leader_touge: [
    'イタダキの しるべもり（{tp:fighting}・{tp:flying}）。 あかし 6こ {lv:mh_leader_touge@6}・7こ {lv:mh_leader_touge@7}。',
    'まず {move:soyokaze_march}で みかたの すばやさを 2ばいに して くる。 {move:shunkan_jab}は かならず さきに あたる ので、 HPの すくない モンスターは まえに ださない。 {sp:zeppeki}の {move:inochigake_zutsuki}は いりょく 150。',
    '{tp:psychic}・{tp:flying}・{tp:fairy}が ほとんどに ききます。 {sp:mineoroshi}の {move:takane_otoshi}は {tp:flying}に 2ばいなので、 ひこうで うけない こと。 {sp:yukiwatari}（{tp:ice}/{tp:fighting}）は {tp:fighting}・{tp:fire}・{tp:steel}・{tp:fairy}・{tp:psychic}で。',
  ],
  mh_admin_bokashi_no: [
    'のろしだいで まつ ボカシ。 あかし 7こ {lv:mh_admin_bokashi_no@7}・8こ {lv:mh_admin_bokashi_no@8}。 {sp:nuritsubushi}（{tp:normal}/{tp:ghost}）が くわわる。 {sp:nuritsubushi}は {tp:normal}・{tp:fighting}・{tp:ghost}が きかない ので {tp:dark}で。',
  ],
  mh_kei4_a: [
    'のろしだいの ケイ。 あかし 7こ {lv:mh_kei4_a@7}・8こ {lv:mh_kei4_a@8}。 まけても すすみます。',
    '{sp:utsushimi}（{tp:ghost}/{tp:steel}）が くわわる。 {tp:fire}・{tp:ground}・{tp:ghost}・{tp:dark}で。 {tp:steel}・{tp:ground}が おおいので {tp:water}も よく ききます。',
  ],
  mh_admin_kasure_nijimi_kn: [
    'きりの ねで ハコベと くむ ダブルバトル（たたかう まえに かいふく。ハコベの てもちは 3びき）。 あかし 7こ {lv:mh_admin_kasure_nijimi_kn@7}・8こ {lv:mh_admin_kasure_nijimi_kn@8}。',
    'カスレの {tp:water}と ニジミの {tp:dark}が まざる 6ひき。 {tp:electric}と {tp:fairy}の 2ひきを ならべると たいていの あいてに ばつぐんが とれます。 {sp:daikyou}・{sp:abekobe}が さきに たおれると あとが らく。',
  ],
  mh_admin_kasure_to: [
    'トオミじまの きちで まつ カスレ（{lv:mh_admin_kasure_to}）。 ならびは これまでと おなじ。 {tp:electric}・{tp:grass}で。 この あと ウスズミまで かいふくの ばしょが すくないので、 くすりを のこして おく。',
  ],
  mh_boss_usuzumi: [
    'ヨハクだんの だんちょう（{lv:mh_boss_usuzumi}）。 {item:drop_l} 2こと {item:cure_all}を つかう。',
    '{tp:ghost}・{tp:dark}・{tp:fairy}が まざる 6ひき。 {tp:steel}は {sp:kiriga}・{sp:minawa}の フェアリーわざを うけながら {sp:yomiakari_mihate}（{tp:ghost}/{tp:ice}）に ふつうに うてる。 {tp:dark}の わざは {sp:kageegitsune}・{sp:nuritsubushi}・{sp:yomiakari_mihate}に ばつぐん。 {sp:daikyou}（{tp:psychic}/{tp:dark}）は {tp:bug}で 4ばい。',
  ],
  mh_kei5_a: [
    'てんそくの とうの ケイ（{lv:mh_kei5_a}）。 まけても すすめます。',
    '6ひき ぜんぶ ちがう タイプ。 {sp:meiseki}（{tp:rock}/{tp:psychic}）は {tp:water}・{tp:grass}・{tp:ground}・{tp:steel}・{tp:bug}・{tp:ghost}・{tp:dark}、 {sp:tsurugiuo}（{tp:water}/{tp:fighting}）は {tp:grass}・{tp:electric}・{tp:flying}・{tp:psychic}・{tp:fairy}で。 エースは あなたの さいしょの 1ぴきに つよいので、 さいしょの 1ぴきは エースに あてない。',
  ],
  mh_shiho_kochi: [
    'しほうもり ひとりめ（{tp:electric}・{lv:mh_shiho_kochi}）。 {tp:ground}が ほとんどに とどく けれど {sp:mizusashi}・{sp:raiun}は {tp:flying}で うけません。 {sp:fuusha}（{tp:electric}/{tp:steel}）は {tp:ground}で 4ばい、 {sp:kyokkou}（{tp:ice}/{tp:electric}）は {tp:fighting}・{tp:fire}・{tp:rock}・{tp:steel}・{tp:ground}で。 {tp:ice}・{tp:rock}が いれば ひこうも おとせます。',
  ],
  mh_shiho_hizakari: [
    'しほうもり ふたりめ（{tp:fire}・{lv:mh_shiho_hizakari}）。 {tp:water}・{tp:ground}・{tp:rock}が ききます。 {sp:kamakuran_mihate}（{tp:ground}/{tp:fire}）は {tp:water}で 4ばい。 {sp:hanasakainu}（{tp:ground}/{tp:fairy}）は {tp:water}・{tp:grass}・{tp:ice}・{tp:steel}・{tp:poison}で。 {sp:okibi}（{tp:fire}/{tp:rock}）も {tp:water}・{tp:ground}で 4ばい。',
  ],
  mh_shiho_irihi: [
    'しほうもり さんにんめ（{tp:ghost}・{lv:mh_shiho_irihi}）。 {tp:dark}が いちばん。 {tp:normal}・{tp:fighting}は ほとんどの あいてに きかない（{sp:nuritsubushi}は {tp:normal}/{tp:ghost}）。 {sp:utsushimi}（{tp:ghost}/{tp:steel}）は {tp:fire}・{tp:ground}、 {sp:ichimatsu}（{tp:ghost}/{tp:fairy}）は {tp:ghost}・{tp:steel}で。',
  ],
  mh_shiho_hokushin: [
    'しほうもり よにんめ（{tp:dark}・{lv:mh_shiho_hokushin}）。 {tp:fighting}・{tp:fairy}・{tp:bug}が ききます。 {sp:daikyou}（{tp:psychic}/{tp:dark}）は {tp:bug}で 4ばい、 {sp:nagakiba}（{tp:rock}/{tp:dark}）は {tp:fighting}で 4ばい。 {sp:taniwatari}（{tp:flying}/{tp:dark}）は {tp:fighting}が ふつうなので {tp:electric}・{tp:ice}・{tp:rock}・{tp:fairy}で。',
  ],
  mh_kuga_final: [
    'そくずいんの いんちょう クガ（{lv:mh_kuga_final}）。 とうの 1〜4かいで しほうもり 4にんに かった あと、 5かいで たたかいます。 かつと せいしきな そくずしに なり、 ハコベが なかまを かいふく して くれます。 {item:drop_l} 2こと {item:cure_all}を つかう。',
    '{tp:ground}・{tp:dragon}が ならぶ ので {tp:ice}が いちばん とどきます。 {sp:chisouryuu}（{tp:dragon}/{tp:ground}）と {sp:kagiwake}（{tp:ground}/{tp:psychic}）は {tp:ice}で 4ばいと ばつぐん。 {sp:shiokaze}（{tp:water}/{tp:dragon}）は {tp:ice}が ふつうなので {tp:dragon}・{tp:fairy}で。 {sp:kanatokage}（{tp:ground}/{tp:steel}）は {tp:water}・{tp:fighting}・{tp:ground}。',
    '{tp:ice}の モンスターは {sp:kanatokage}の はがねわざに よわいので、 2ひき めの うけてを よういして こうたいで まもる。',
  ],
  mh_pg_ouja: [
    'クリアの あとに ソラツギで まつ そらの おうじゃ（{lv:mh_pg_ouja}）。 とくせい・もちもの・わざが ととのった ほんきの チーム。',
    '{sp:kazamidori}は {ab:super_luck}と {item:crit_lens}で きゅうしょに あてやすい。 {sp:raiun}の {ab:drizzle}で あめに なると みずわざも とんで くる。 {sp:unryu}は {item:endure_sash}で いちげきでは たおれない。 {sp:amakakeru}は {ab:multiscale}（HPが まんたんの とき うける ダメージが へる）と {item:one_band}。 {sp:oobake}は {ab:prankster}で {move:nenne_kona}を さきに だす ので、 ねむり たいさく（{item:cure_all}・ねむらない とくせい）を。',
    '{tp:ice}・{tp:rock}・{tp:electric}が おおくの あいてに ききます。 {move:ten_ni_noboru_mai}で つよく なる まえに たおす。 すばやい モンスターで さきに {sp:amakakeru}の HPを すこし けずって おくと {ab:multiscale}が きえる。',
  ],
  mh_pg_friend_a: [
    'しれんの やかたで まつ カイ（{lv:mh_pg_friend_a}）。 ソラツギの たびの セーブが ある ときは てもちが かわります。',
    '{sp:kazamidori}・{sp:kuwamogu}・{sp:hikarimai}・{sp:kamakenpou}・{sp:sangohime}・{sp:hibanagiri}。 {item:endure_sash}の {sp:kamakenpou}は いちげきで たおれない ので 2かい こうげきするか、 さきに わざの かいすうで くずす。 {tp:fire}・{tp:flying}・{tp:water}・{tp:ground}を そろえると だいたいの あいてに ばつぐんが とれます。',
  ],

  // ------------------------------------------------------------ 体験版（ソラツギ）
  rival1_a: [
    'さいしょの しょうぶ（{lv:rival1_a}）。 あいては あなたの 1ぴきに つよい タイプ。 まけても ものがたりは すすみます。 タイプに かんけいない わざで おしきる。',
  ],
  leader_hayate: [
    'カザミの しれんの ぬし（{tp:flying}・{lv:leader_hayate}）。 {tp:electric}・{tp:rock}・{tp:ice}が ききます。 {item:wide_lens}で めいちゅうが あがって いる。 {sp:karasuke}の {move:soyokaze_march}で すばやさが 2ばいに なる まえに たおしたい。 {tp:grass}・{tp:bug}・{tp:fighting}は ひこうに いまひとつ。',
  ],
  leader_hotaru: [
    'コモレビの しれんの ぬし（{tp:bug}・{lv:leader_hotaru}）。 {tp:fire}・{tp:flying}・{tp:rock}が ききます。 {sp:chikari}（{tp:bug}/{tp:electric}）は {tp:fire}・{tp:rock}で。 {sp:korokara}は {item:future_shard}で かたく、 {move:habataki_mai}で つよく なる ので はやめに たたく。',
  ],
  leader_tetsuji: [
    'カネヤマの しれんの ぬし（{tp:rock}・{lv:leader_tetsuji}）。 {tp:water}・{tp:grass}・{tp:fighting}・{tp:ground}・{tp:steel}が ききます。 {sp:torokkon}（{tp:steel}/{tp:rock}）は {tp:fighting}・{tp:ground}で 4ばい。 {sp:kiraseki}は {ab:sturdy}で HPが まんたんなら いちげきで たおれない。 {sp:tsuruhashigi}は {item:endure_sash}。 2かい あてる つもりで。',
  ],
  rival2_a: [
    'ミナトの まえで まつ {rival}（{lv:rival2_a}）。 {sp:kazamidori}が {ab:super_luck}・{item:crit_lens}で きゅうしょに あてやすく、 {move:isami_mai}で こうげきを あげる。 {sp:hibanagiri}（{tp:fire}/{tp:steel}）は {tp:ground}で 4ばい、 {tp:water}・{tp:fighting}も ばつぐん。 {sp:kuwamogu}（{tp:ground}/{tp:steel}）は {tp:water}・{tp:fire}・{tp:fighting}・{tp:ground}で。',
  ],
  tsumuji1: [
    'ヨイヤミだんの かんぶ ツムジ（{tp:flying}・{lv:tsumuji1}）。 {tp:electric}・{tp:rock}・{tp:ice}。 {sp:yakkodako}（{tp:flying}/{tp:fighting}）は {tp:psychic}・{tp:flying}・{tp:electric}・{tp:fairy}・{tp:ice}で。',
  ],
  leader_raika: [
    'ミナトの しれんの ぬし（{tp:electric}・{lv:leader_raika}）。 {move:inazuma_niwa}で でんきわざが つよく なる 5ターン（{item:niwa_stake}で 8ターン）が いちばん あぶない。 {tp:ground}は でんきわざを うけず ほとんどに ばつぐん。 ただし {sp:birisuzume}（{tp:electric}/{tp:flying}）には {tp:ice}・{tp:rock}で。',
  ],
  leader_nagisa: [
    'シオサイの しれんの ぬし（{tp:water}・{lv:leader_nagisa}）。 {sp:ikariika}の {move:amagumo_inori}で あめに なると {sp:shiokaze}が {ab:swift_swim}で はやく なる。 {tp:electric}・{tp:grass}で せめる。 {sp:ikariika}（{tp:water}/{tp:steel}）は {tp:electric}・{tp:fighting}・{tp:ground}で、 {sp:shiokaze}（{tp:water}/{tp:dragon}）は {tp:dragon}・{tp:fairy}で。 {sp:sangohime}は {move:yurikago_uta}で ねむらせて くる。',
  ],
  shigure1: [
    'ヨイヤミだんの かんぶ シグレ（{lv:shigure1}）。 {move:amagumo_inori}で あめを よび、 {sp:yamianko}が {ab:swift_swim}で はやく なる。 {sp:koumorigasa}は {move:kagami_tobari}・{move:nijiiro_tobari}で かべを はる ので、 かべが ある あいだは むりを しない。 {tp:ground}は {sp:dengasa}・{sp:gangaze}に よく ききます。',
  ],
  leader_kagari: [
    'ホムラの しれんの ぬし（{tp:fire}・{lv:leader_kagari}）。 {sp:tamahanabi}が {move:ohisama_inori}で ひざしを つよく し（{item:kagerou_rock}で 6ターン）、 ほのおわざが 1.5ばいに なる。 {tp:water}・{tp:rock}・{tp:ground}で。 ひざしの あいだは みずわざが はんぶんに なるので、 {tp:rock}・{tp:ground}を よういして おく。 {sp:hikeri}は {ab:speed_boost}で まいターン はやく なる。',
  ],
  rival3_a: [
    'ツキミヤへの みちで まつ {rival}（{lv:rival3_a}）。 {sp:hikarimai}（{tp:bug}/{tp:electric}）が くわわり、 {move:habataki_mai}で つよく なる。 {tp:fire}・{tp:rock}・{tp:flying}で はやめに。 のこりは まえと おなじ ならび。',
  ],
  leader_miko: [
    'ツキミヤの しれんの ぬし（{tp:ghost}・{lv:leader_miko}）。 {tp:dark}・{tp:ghost}が ききます。 {sp:kageegitsune}は {ab:prankster}・{item:one_glasses}。 {sp:koumorigasa}の {move:madowashi_akari}で こんらんさせて くる。 {sp:tsukigane}（{tp:steel}/{tp:ghost}）は {tp:fire}・{tp:ground}・{tp:ghost}・{tp:dark}。 {sp:yomiakari}（{tp:ghost}/{tp:fire}）は {tp:water}・{tp:ground}・{tp:rock}・{tp:ghost}・{tp:dark}で。',
  ],
  ruins_shigure: [
    'だいいせきの シグレ（{lv:ruins_shigure}）。 あめパーティー。 {sp:shinkaiou}（{tp:water}/{tp:dark}）は {ab:intimidate}と {move:isami_mai}で つよく なる。 {tp:electric}・{tp:grass}で。 {sp:dengasa}は {ab:volt_absorb}で でんきわざを うけて かいふく する ので {tp:ground}で。',
  ],
  ruins_tsumuji: [
    'だいいせきの ツムジ（{lv:ruins_tsumuji}）。 {tp:flying}ばかりなので {tp:electric}・{tp:rock}・{tp:ice}。 {move:soyokaze_march}で すばやさが 2ばいに なるので、 さきに うごかれる つもりで かたい モンスターを。',
  ],
  ruins_yunagi: [
    'ヨイヤミだんの しゅりょう ユウナギ（だいいせき・{lv:ruins_yunagi}）。 {sp:abekobe}の {ab:prankster}で かべを さきに はる。 {sp:kanabou}・{sp:jaodori}は {ab:intimidate}で こうげきを さげて くる ので、 とくしゅわざの モンスターを まじえる。 {tp:fairy}・{tp:fighting}が おおくに ききます（{sp:abekobe}には {tp:poison}・{tp:steel}）。',
  ],
  leader_ryuzen: [
    'アマツシマの しれんの ぬし（{tp:dragon}・{lv:leader_ryuzen}）。 {tp:ice}・{tp:fairy}・{tp:dragon}。 {sp:matsuryu}（{tp:grass}/{tp:dragon}）は {tp:ice}で 4ばい。 {sp:kodairyu}（{tp:rock}/{tp:dragon}）は {tp:ice}が ふつう なので {tp:fairy}・{tp:fighting}・{tp:ground}・{tp:steel}で。 {sp:shiokaze}は {ab:multiscale}。 {move:ten_ni_noboru_mai}を つむ まえに たおす。',
  ],
  altar_yunagi: [
    'そらの さいだんの ユウナギ（{lv:altar_yunagi}）。 だいいせきの ならびに {sp:tenkuuki}（{tp:steel}/{tp:flying}）が くわわる。 {sp:tenkuuki}は {tp:electric}・{tp:fire}で。 のこりは だいいせきと おなじ たいさくで。',
  ],
  rival4_a: [
    'てんくうの とうの {rival}（{lv:rival4_a}）。 もちものが ほんきに なる: {sp:kuwamogu}の {item:one_band}、 {sp:hikarimai}の {item:one_glasses}、 {sp:kamakenpou}の {item:endure_sash}。 {item:one_band}・{item:one_glasses}は おなじ わざしか だせない ので、 その わざを うけられる モンスターに こうたいする。',
  ],
  elite_hyoka: [
    'してんのう ヒョウカ（{tp:ice}・{lv:elite_hyoka}）。 {sp:ginyoku}の {move:yukigumo_inori}で ゆき（{item:yukimuro_rock}で 6ターン）。 {ab:slush_rush}の {sp:tsuraragi}・{sp:fubukimashira}が はやく なる。 {tp:fire}・{tp:fighting}・{tp:steel}・{tp:rock}。 ゆきの あいだは こおりの ぼうぎょが あがる ので とくしゅわざで。',
  ],
  elite_gouki: [
    'してんのう ゴウキ（{tp:fighting}・{lv:elite_gouki}）。 {tp:psychic}・{tp:flying}・{tp:fairy}。 {sp:oboromusha}（{tp:ghost}/{tp:fighting}）には {tp:flying}・{tp:psychic}・{tp:ghost}・{tp:fairy}。 {sp:hikeri}は {item:endure_sash}・{ab:speed_boost}。 {sp:kanabou}は {item:one_band}。',
  ],
  elite_yami: [
    'してんのう ヤミ（{tp:dark}・{lv:elite_yami}）。 {tp:fighting}・{tp:fairy}・{tp:bug}。 {move:mochimono_otoshi}で もちものを おとされる。 {sp:shinkaiou}は {ab:intimidate}と {move:isami_mai}。 {sp:kageegitsune}（{tp:dark}/{tp:ghost}）は {tp:fairy}だけが ばつぐん。',
  ],
  elite_hime: [
    'してんのう ヒメ（{tp:fairy}・{lv:elite_hime}）。 {tp:poison}・{tp:steel}・{tp:fire}。 {move:kagami_tobari}・{move:nijiiro_tobari}を {item:long_clay}で 8ターン はる ので、 かべを はがせる わざか、 かべが きえるまで こうたいで しのぐ。 {sp:hanasakainu}（{tp:ground}/{tp:fairy}）は {tp:water}・{tp:grass}・{tp:ice}・{tp:steel}・{tp:poison}で。',
  ],
  champion_sorane: [
    'そらの おうじゃ ソラネ（{lv:champion_sorane}）。 {tp:flying}が 4ひき。 {sp:raiun}の {ab:drizzle}で あめに なる。 {tp:electric}・{tp:ice}・{tp:rock}が ききます。 {sp:tenkuuki}（{tp:steel}/{tp:flying}）は {tp:electric}・{tp:fire}で、 {sp:tamahanabi}（{tp:fire}/{tp:fairy}）は {tp:water}・{tp:ground}・{tp:rock}・{tp:poison}で。 {sp:senbazuru}は {move:fukai_kokyuu}で かいふくする ので いっきに。',
  ],
};

for (const base of ['mh_kei1', 'mh_kei2', 'mh_kei3', 'mh_kei4', 'mh_kei5', 'mh_pg_friend', 'rival1', 'rival2', 'rival3', 'rival4']) {
  const a = B[`${base}_a`];
  if (!a) continue;
  for (const v of ['b', 'c']) B[`${base}_${v}`] ??= a.map((t) => t.replace(new RegExp(`${base}_a`, 'g'), `${base}_${v}`));
}

export const BOSS_NOTES: Record<string, string[]> = B;
