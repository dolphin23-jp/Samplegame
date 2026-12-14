/**
 * 通しプレイ ミハテ 第2幕の おわり → ハブ3 ノロシ（src/world/mihate/chuuban/act2end.ts・src/world/mihate/noroshi/）:
 * 証 6 の ヨツツジ → ひろばの ケイ 3 → ぶんしょの 院長（北の ゆるし・もぐりめん と かざうけの ほ は ふたつ もらわない）
 * → きたの もん → きりの とうげ（トレーナー・まよい霧・いしぶみ・みはらし）→ ノロシに 着く（C1）→ ぜんせんじょ
 * → よるの のろし台（ひかりの みち・依頼 Q50 の ぬりて 2 人）→ みなと（はれ と 霧の 日）・さんばし（ミシラズの うみ と いききする）と ひがしの みち（あまのふち）
 * → きたの みさきの 霧 → きたのねみちへ ぬける。
 * start は 書かない（window.__devMihate({ area: 'noroshi' }) で 第2幕を おえた セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, pos, settle, step } = pt;
  const TEAM = { extra: [['sorautai', 54], ['kanatokage', 54], ['mineoroshi', 54]], level: 54 };
  const has = async (id) => page.evaluate((i) => window.__game.save.bag[i] ?? 0, id);

  await pt.stage('ヨツツジ（証 6）: ひろばの ケイ 3', async () => {
    await pt.devMihate({ ...TEAM, area: 'noroshi' });
    await pt.time(13);
    await pt.weather('clear');
    await pt.boost(54);
    await shot('yotsutsuji_start');
    await pt.walk(30, 27);
    await settle();
    await pt.expectFlag('mh_kei3_done');
    await shot('yotsutsuji_after_kei3');
  });

  await pt.stage('ぶんしょ: 院長の 北の ゆるし', async () => {
    await pt.heal();
    await pt.go('yotsutsuji_branch');
    await settle();
    await pt.expectFlag('mh_act2_report');
    await pt.expectFlag('mh_tool_dive_glide');
    if ((await has('mogurimen')) !== 1 || (await has('kazauke')) !== 1) throw new Error('もぐりめん・かざうけの ほ が ふたつ ある か ない');
    await shot('branch_after_report');
    await pt.talk('branch_chief');
    await pt.go('yotsutsuji');
  });

  await pt.stage('きたの もん → きりの とうげ', async () => {
    await pt.walk(30, 3);
    await shot('yotsutsuji_north_gate_open');
    await pt.go('sokusen12');
    await pt.walk(20, 50);
    await shot('sokusen12_lower');
    await pt.walk(28, 30);
    await shot('sokusen12_upper');
    await pt.walk(19, 22);
    await shot('sokusen12_fog_base');
    // まよい霧: いちど 道を はずれて もどされる（はりばこの はなし）
    await pt.walk(19, 20);
    await step('right');
    await step('right');
    await settle();
    await pt.expectFlag('mh_no_pass_fog');
    const p = await pos();
    if (p.y < 21) throw new Error(`霧で もどされて いない (${p.x},${p.y})`);
    await shot('sokusen12_fog_lost');
    await pt.walk(24, 13);
    await shot('sokusen12_fog_inside');
    await pt.walk(19, 5);
    await pt.inspect(23, 3, 'とうげの いしぶみ');
    await pt.inspect(14, 3, 'とうげの みはらし');
    await pt.expectFlag('mh_no_pass_view');
    await shot('sokusen12_summit');
  });

  await pt.stage('ノロシに 着く（C1）', async () => {
    await pt.go('noroshi');
    await settle();
    await pt.expectFlag('mh_hub3_arrived');
    await shot('noroshi_arrive_day');
    await pt.walk(28, 26);
    await shot('noroshi_cross');
    await pt.inspect(23, 13, 'のろしだいの いしぶみ');
    await pt.expectFlag('mh_no_beacon_stone');
    await shot('noroshi_beacon_plaza_day');
  });

  await pt.stage('ぜんせんじょ', async () => {
    await pt.go('noroshi_outpost');
    await settle();
    await pt.expectFlag('mh_no_outpost_talk');
    await shot('outpost_inside');
    await pt.talk('nagame_no');
    await pt.go('noroshi');
  });

  await pt.stage('よるの のろし台（ひかりの みち・Q50）', async () => {
    await pt.time(21);
    await pt.walk(24, 11);
    await shot('noroshi_night_light_road');
    await pt.inspect(25, 10, 'ひかりの みち');
    await pt.go('noroshi_beacon');
    await pt.talk('noroshimori');
    await pt.heal();
    await pt.go('noroshi_beacon_2f');
    await pt.walk(2, 2);
    await settle();
    await pt.expectFlag('trainer_mh_grunt_no_a');
    await pt.go('noroshi_beacon_3f');
    await settle();
    await pt.expectFlag('mh_no_beacon_lit');
    await pt.walk(5, 5);
    await settle();
    await pt.expectFlag('trainer_mh_grunt_no_b');
    await shot('beacon_top_night');
    await pt.inspect(5, 2, 'のろしの まど');
    await pt.go('noroshi_beacon_2f');
    await pt.go('noroshi_beacon');
    await pt.talk('noroshimori');
    if ((await has('ember_orb')) < 1) throw new Error('Q50 の ごほうびが ない');
    await pt.go('noroshi');
    await shot('noroshi_night_town');
  });

  await pt.stage('みなと（はれ）・さんばしの はし', async () => {
    await pt.time(13);
    await pt.weather('clear');
    await pt.walk(19, 31);
    await pt.walk(12, 30);
    await shot('harbor_day');
    await pt.inspect(11, 24, 'きりがね');
    await pt.walk(2, 30);
    await shot('harbor_pier');
    // さんばしの はしから ミシラズの うみへ（ふなつき from_noroshi）、もどると さんばしの ねもと（from_mishirazu）
    await pt.go('mishirazu');
    const p = await pos();
    if (p.x !== 109 || p.y !== 47) throw new Error(`ミシラズの ふなつきに 着かない (${p.map} ${p.x},${p.y})`);
    await pt.go('noroshi');
    const q = await pos();
    if (q.x !== 2 || q.y !== 30) throw new Error(`さんばしに もどらない (${q.map} ${q.x},${q.y})`);
    log(`  さんばし ⇄ ミシラズ: ${JSON.stringify(q)}`);
  });

  await pt.stage('みなと（霧の 日）', async () => {
    await pt.weather('fog');
    await pt.walk(6, 30);
    await shot('harbor_fog_pier_root');
    // 道から はずれると もどされる
    await pt.walk(13, 31);
    await step('left');
    await step('left');
    await settle();
    await pt.expectFlag('mh_no_harbor_fog');
    await shot('harbor_fog_lost');
    await pt.walk(19, 30);
    await shot('harbor_fog_stairs');
    await pt.weather('clear');
  });

  await pt.stage('ひがしの みち（あまのふちへ 行って もどる）・きたの みさき', async () => {
    await pt.go('amanofuchi');
    const a = await pos();
    if (a.x !== 1 || a.y !== 64) throw new Error(`あまのふちの 入口が ちがう (${a.x},${a.y})`);
    await pt.go('noroshi');
    const p = await pos();
    if (p.x !== 45 || p.y !== 24) throw new Error(`ノロシの ひがしの 入口が ちがう (${p.x},${p.y})`);
    await shot('noroshi_east_end');
    await pt.inspect(31, 5, 'きたの みさき');
    await pt.walk(29, 4);
    await step('up');
    await step('up');
    await settle();
    await pt.expectFlag('mh_no_cape_fog');
    const q = await pos();
    if (q.y < 4) throw new Error(`みさきの 霧で もどされて いない (${q.x},${q.y})`);
    await shot('noroshi_cape_fog');
  });

  await pt.stage('きたのねみち へ ぬける', async () => {
    await pt.go('sokusen11');
    await shot('sokusen11_from_noroshi');
    await pt.walk(19, 8);
    await shot('sokusen11_gate_open');
    await pt.go('noroshi');
    await pt.summary();
  });
  log('  ノロシ おわり');
}
