/**
 * 通しプレイ ミハテ 第1幕 南（ベニガラだに）: すすきみちの 南（がけくずれの あと）→ 上の ふち（ハニ・つみいし・東の 門）
 * → 段を おりる（つみいし・しるべいし 3）→ ベニガラまち（べにじい）→ 西の 門（近道）→ 谷底（しるべいし 2）
 * → べにの こうどう（ぬりて 2 人・がけくずれ と ハニ）→ 上の ふちへ のぼって しるべいし 1 を もどす
 * → べにじい（しれん ひらく）→ がけのぼりの しれん（弟子 3・ハニ）→ 道具の 届け（うきぐ）
 * → 夜の ひかる いし → 雨の 谷（川床に 水・あかい たき・いかだで 川くだり）→ 西の 出口から しおかぜみち。
 * start は 書かない（window.__devMihate で 証 1 つ（ワダチ）の セーブを つくり、すすきみちの 南から。src/dev/mihateStart.ts）。
 */
export default async function (pt) {
  const { page, log, shot, step, pos, settle } = pt;
  const D = 'benigara_dani';
  // ほのおの 相棒に いわ・じめんの ハニは きびしいので、 アシナミで つかまえる みずの ヌマピョンも つれていく
  const TEAM = { extra: [['hanekoma', 18], ['piichiku', 18], ['kayane', 18], ['numapyon', 18]] };
  // 谷の 「はい / いいえ」は ぜんぶ はい（しるべいしの「とりかえした」で いいえに ならないように）
  pt.choose(/つみなおし|しるべいしを|かわを くだり/, 'はい');

  /** 内側の 門を 上の 段（gx, gy - 1）から ひらく */
  const openGate = async (gx, gy) => {
    await pt.walk(gx, gy - 1);
    await pt.face('down');
    await pt.press('z', 200);
    await settle();
    await pt.expectFlag(`gate_${D}_${gx}_${gy}`);
  };
  /** 置き物（つみいし・しるべいし）を しらべる */
  const look = async (x, y, label) => { await pt.inspect(x, y, label); await settle(); };

  await pt.stage('すすきみちの 南', async () => {
    await pt.devMihate({ ...TEAM, badges: 1, map: 'sokusen5', x: 20, y: 47 });
    await pt.time(10);
    await pt.boost(24);
    await pt.talk('landslide_worker');
    await pt.expectFlag('mh_be_slide_open');
    await pt.walk(20, 53);
    await shot('sokusen5_south');
    await pt.go(D);
  });

  await pt.stage('上の ふち', async () => {
    await pt.walk(31, 4);
    await pt.expectFlag('mh_be_hani_seen');
    await shot('rim_hani');
    await look(16, 8, 'つみいし 1');
    await pt.expectFlag('mh_be_cairn1');
    await shot('rim_cairn');
    await look(45, 4, 'しるべいしの だい');
    await openGate(60, 13);
    await shot('rim_gate_open');
  });

  await pt.stage('段を おりる', async () => {
    await look(4, 24, 'つみいし 2');
    await look(54, 17, 'しるべいし 3');
    await pt.expectFlag('mh_st_benigara_3');
    await shot('l3_shirube');
    await look(29, 39, 'つみいし 3');
    await pt.go('benigara');
  });

  await pt.stage('ベニガラまち', async () => {
    await pt.talk('benijii');
    await pt.expectFlag('mh_benigara_asked');
    await shot('town_benijii');
    await pt.go(D);
  });

  await pt.stage('西の 門と 谷底', async () => {
    await openGate(4, 45);
    await look(3, 53, 'つみいし 4');
    await shot('west_slot');
    await look(19, 65, 'しるべいし 2');
    await pt.expectFlag('mh_st_benigara_2');
    await shot('floor_shirube');
    await look(57, 49, 'つみいし 5');
    await pt.expectFlag('mh_be_cairns_done');
    await shot('cairns_done');
  });

  await pt.stage('べにの こうどう', async () => {
    await pt.go('benigara_mine_1f');
    await pt.go('benigara_mine_b1');
    await pt.walk(20, 15);
    await settle();
    await pt.expectFlag('mh_be_grunts_beaten');
    await pt.expectFlag('mh_st_benigara_1', false);
    await shot('mine_grunts');
    await look(20, 25, 'がけくずれ');
    await pt.expectFlag('mh_be_miners_saved');
    await pt.expectFlag('mh_hani_back');
    await shot('mine_rescued');
    await pt.go('benigara_mine_1f');
    await pt.go(D);
  });

  await pt.stage('しるべいしを もどす', async () => {
    await look(45, 4, 'しるべいしの だい');
    await pt.expectFlag('mh_st_benigara_1');
    await pt.expectFlag('mh_be_survey');
    await shot('rim_stone_back');
    await pt.go('benigara');
    await pt.talk('benijii');
    await pt.expectFlag('mh_be_trial_open');
    await shot('town_trial_open');
  });

  await pt.stage('がけのぼりの しれん', async () => {
    // ハニ（段 1。エース 27）に あわせて きたえ、弟子の あと 回復してから ハニへ
    await pt.boost(27);
    await pt.go('trial_benigara');
    await pt.heal();
    await pt.winWithRetry('ハニ', 'mh_trial_benigara_done', () => pt.talk('hani_tr'));
    await pt.expectFlag('mh_trial_benigara_done');
    const s = await pt.summary();
    if (!s.badges.includes('mb_beni')) throw new Error('べにの あかし が ない');
    await shot('trial_badge');
    await pt.go('benigara');
    // 試練の 前の かいだんを 下りると 道具の 届け（証 2 つめ → うきぐ）
    await step('down');
    await settle();
    await pt.expectFlag('mh_be_delivered');
    await pt.expectFlag('mh_tool_ukigu');
    await shot('tool_delivery');
  });

  await pt.stage('夜の 谷', async () => {
    await pt.time(21);
    await pt.go(D);
    await pt.walk(56, 49);
    await shot('night_glow_ore');
  });

  await pt.stage('雨の 谷底と 川くだり', async () => {
    await pt.time(11);
    await pt.weather('rain');
    await pt.go('benigara');
    await pt.go(D);
    await pt.expectFlag('mh_be_flood');
    await pt.walk(52, 64);
    await shot('rain_falls');
    await look(50, 73, 'いかだ');
    const p = await pos();
    if (!(p.map === D && p.x === 4 && p.y === 72)) throw new Error(`川くだり できない（${JSON.stringify(p)}）`);
    await shot('raft_end');
    await pt.go('sokusen1');
    await shot('sokusen1_from_canyon');
    await pt.weather(null);
    await pt.summary();
  });
  await page.evaluate(() => 0);
  log('  ベニガラ おわり');
}
