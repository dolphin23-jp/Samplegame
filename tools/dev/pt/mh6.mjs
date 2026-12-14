/**
 * 通しプレイ ミハテ 第2幕 東: ネユキの もり（src/world/mihate/neyuki/）:
 * ヨツツジの ひがしの もん → しらかばみち（こおった いけ）→ ネユキの もり（ひる: うすい こおりの かわを うきぐで）
 * → シラカバむら（ザラメ・おじいさん）→ こおった おがわ（めもり 3 つ）→ こおりの みずうみ（カスレ と ハコベの タッグ）
 * → しるべいし → 先代の こや（よるまで まつ・オーロラ）→ みずうみの しま（ひかる ゆきだまり）
 * → もり（よる: こおった かわを すべって わたる）→ しるべいし 2・3 → ザラメが しれんを ひらく
 * → こおりあなの しれん（つりあなに おちて やりなおし → すべって おくへ）→ 証 → 道具の 届け
 * → きたのねみち（つたの がけ → とうげの みはり。院長の ゆるしまで とめる）。
 * start は 書かない（window.__devMihate({ area: 'neyuki', badges: 4 }) で 第2幕の 区域を 1 つ おえた セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, pos, settle, step } = pt;
  const TEAM = { extra: [['hanekoma', 38], ['piichiku', 38], ['kayane', 38], ['ichimatsu', 38], ['raiun', 38]], level: 40 };
  pt.choose(/よるまで まちますか/, 'はい');

  /** うきぐで のる（水ぎわの (x,y) を しらべる） */
  const surf = async (x, y) => {
    await pt.inspect(x, y, `うきぐ ${x},${y}`);
    const p = await pos();
    if (!p.surfing) throw new Error(`うきぐ: のれなかった (${p.x},${p.y})`);
  };
  const at = async (x, y) => {
    const p = await pos();
    if (p.x !== x || p.y !== y) throw new Error(`(${x},${y}) の はずが (${p.x},${p.y}) ${p.map}`);
  };

  await pt.stage('ヨツツジの ひがしの もん', async () => {
    await pt.devMihate({ ...TEAM, area: 'neyuki', badges: 4 });
    await pt.time(10);
    await pt.weather('snow');
    await pt.boost(44);
    await pt.walk(56, 30);
    await shot('yotsutsuji_east_gate');
    await pt.go('sokusen10');
  });

  await pt.stage('しらかばみち', async () => {
    await pt.walk(9, 37);
    await shot('sokusen10_pond');
    await pt.walk(29, 32);
    await shot('sokusen10_oka');
    await pt.go('neyuki');
  });

  await pt.stage('もり（ひる）: うすい こおりの かわを うきぐで', async () => {
    await pt.walk(37, 44);
    await step('right');
    await settle();
    await pt.expectFlag('mh_ne_thin_seen');
    await pt.walk(41, 44);
    await shot('neyuki_river_day');
    await pt.face('right');
    await surf(42, 44);
    await pt.walk(47, 44);
    await shot('neyuki_river_crossed_day');
    await pt.go('shirakaba');
  });

  await pt.stage('シラカバむら', async () => {
    await pt.walk(4, 20);
    await settle();
    await pt.expectFlag('mh_ne_zarame_met');
    await shot('shirakaba_arrive');
    await pt.weather(null);
    await pt.go('shirakaba_zarame');
    await pt.talk('zarame_jii');
    await pt.expectFlag('mh_ne_asked');
    await shot('shirakaba_jii');
    await pt.go('shirakaba');
    await pt.weather('snow');
    await pt.walk(20, 22);
    await shot('shirakaba_plaza');
  });

  await pt.stage('こおった おがわ', async () => {
    await pt.go('neyuki');
    await pt.talk('zarame_creek');
    await shot('creek_zarame');
    await pt.inspect(70, 30, 'めもり 1');
    await shot('creek_gauge1');
    await pt.inspect(77, 34, 'めもり 2');
    await pt.inspect(82, 31, 'めもり 3');
    await settle();
    await pt.expectFlag('mh_ne_ice_checked');
    await shot('creek_done');
  });

  await pt.stage('みずうみ: カスレ', async () => {
    await pt.go('neyuki_lake');
    await pt.heal();
    await pt.boost(50);
    await pt.walk(14, 11);
    await shot('lake_before_kasure');
    await pt.winWithRetry('カスレ', 'mh_ne_kasure_beaten', async () => { await step('up'); await settle(); });
    await shot('lake_after_kasure');
    await pt.heal();
    await pt.inspect(17, 11, 'しるべいし 1');
    await settle();
    await pt.expectFlag('mh_st_neyuki_1');
    await pt.expectFlag('mh_inc_neyuki');
    await shot('lake_stone');
  });

  await pt.stage('先代の こや と オーロラ', async () => {
    await pt.weather(null);
    await pt.go('neyuki_cabin');
    await pt.talk('zarame_cabin');
    await settle();
    await pt.expectFlag('mh_ne_aurora_talk');
    await pt.inspect(5, 2, 'せんだいの にっし');
    await pt.go('neyuki_lake');
    await pt.weather('aurora');
    await shot('lake_aurora');
  });

  await pt.stage('みずうみの しま（オーロラの よる）', async () => {
    await pt.walk(20, 14);
    await shot('lake_glow');
    await pt.walk(26, 26);
    await settle();
    await pt.expectFlag('mh_ne_aurora_island');
    await shot('lake_island_night');
    await pt.inspect(36, 18, 'オーロラの いし');
    await pt.go('neyuki');
  });

  await pt.stage('もり（よる）: こおった かわを すべる', async () => {
    await pt.time(22);
    await pt.weather('aurora');
    await pt.inspect(56, 39, 'しるべいし 2');
    await pt.inspect(57, 7, 'しるべいし 3');
    await settle();
    await pt.expectFlag('mh_ne_survey');
    await shot('neyuki_survey');
    await pt.walk(46, 44);
    await shot('neyuki_river_night');
    await pt.walk(41, 44);
    await at(41, 44);
    await shot('neyuki_river_slid_west');
    await pt.walk(46, 44);
    await at(46, 44);
    await pt.walk(63, 61);
    await shot('neyuki_pond_night');
    await pt.inspect(63, 71, 'しまの いし');
    await shot('neyuki_pond_island');
  });

  await pt.stage('ザラメが しれんを ひらく', async () => {
    await pt.time(10);
    await pt.weather(null);
    await pt.go('shirakaba');
    await pt.talk('zarame_gate');
    await settle();
    await pt.expectFlag('mh_ne_trial_open');
    await shot('shirakaba_trial_open');
  });

  await pt.stage('こおりあなの しれん', async () => {
    await pt.heal();
    await pt.boost(53);
    await pt.go('trial_shirakaba');
    await shot('trial_entry');
    // つりあなに おちて 入口へ もどる（(13,20) は 1だんめの あな）
    await pt.walk(13, 24);
    await step('up');
    await settle();
    await at(13, 26);
    await shot('trial_fell');
    await pt.heal();
    await pt.walk(12, 1);
    await shot('trial_top');
    await pt.heal();
    await pt.winWithRetry('ザラメ', 'mh_trial_shirakaba_done', () => pt.talk('zarame_tr'));
    await settle();
    await pt.expectFlag('mh_trial_shirakaba_done');
    const b = await page.evaluate(() => window.__game.save.badges.includes('mb_kooriana'));
    if (!b) throw new Error('こおりあなの あかしが ない');
    await shot('trial_badge');
  });

  await pt.stage('道具の 届け', async () => {
    await pt.go('shirakaba');
    await step('down');
    await settle();
    await pt.expectFlag('mh_ne_delivered');
    await shot('shirakaba_delivery');
  });

  await pt.stage('きたのねみち（院長の ゆるしまで みはりが とめる）', async () => {
    await pt.go('neyuki');
    await pt.go('sokusen11');
    await pt.walk(19, 32);
    await shot('sokusen11_cliff');
    await step('up');
    await settle();
    const p = await pos();
    if (p.y > 29) throw new Error(`つたを のぼれない (${p.x},${p.y})`);
    await pt.walk(19, 7);
    await step('up');
    await settle();
    await pt.expectFlag('mh_ne_north_guard');
    const q = await pos();
    if (q.y < 7) throw new Error(`みはりに もどされて いない (${q.x},${q.y})`);
    await shot('sokusen11_north_guard');
    await pt.summary();
  });
  log('  ネユキ おわり');
}
