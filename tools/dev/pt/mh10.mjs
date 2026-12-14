/**
 * 通しプレイ ミハテ 第3幕 東: あまのふち（src/world/mihate/amanofuchi/）:
 * ノロシの ひがしから あまのふち → すそのの はら → とびだし台（のぼりかぜ）で たかだいへ → くもの うみの ながめ
 * → イタダキむら（トウゲ・たのみ）→ れんしゅうの コース（まと）→ ながされた うきいわの ソヨ（トウゲが たすけに くる・霧）
 * → うきいわから おかへ・しるべいし 2 → きりぶえの やぐら（ぬりて 2・カスレ・トウゲが やぐらを こわす）→ しるべいし 1
 * → うきいわ（あさ: くもの いけの こじま・ゆう: 南の 線で にしへ）→ つた → てんの いただき（しるべいし 3・塔の 影・ふるい 地図）
 * → トウゲが どうじょうを ひらく → かぜのぼりの どうじょう（弟子 → のぼりかぜ → トウゲ）→ あかし → 道具の 届け。
 * start は 書かない（window.__devMihate({ area: 'amanofuchi' }) で 第2幕を おえた セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, pos, settle, step } = pt;
  const TEAM = { extra: [['hanekoma', 52], ['piichiku', 52], ['kayane', 52], ['ichimatsu', 52], ['raiun', 52]], level: 54 };

  const at = async (x, y, label = '') => {
    const p = await pos();
    if (p.x !== x || p.y !== y) throw new Error(`${label} (${x},${y}) の はずが (${p.x},${p.y}) ${p.map}`);
  };
  /** とびだし台 (x,y) で dir を むいて しらべる → (tx,ty) に おりる */
  const glide = async (x, y, dir, tx, ty) => {
    await pt.walk(x, y);
    await settle();
    await pt.face(dir);
    log(`🪂 ${x},${y} ${dir}`);
    await pt.press('z', 200);
    await settle();
    await at(tx, ty, `滑空 ${x},${y}`);
  };
  /** うきいわ: 乗り場 (x,y) から dir へ 1 歩 → (tx,ty) */
  const ride = async (x, y, dir, tx, ty) => {
    await pt.walk(x, y);
    await settle();
    log(`🪨 ${x},${y} ${dir}`);
    await step(dir);
    await settle();
    await at(tx, ty, `うきいわ ${x},${y}`);
  };

  await pt.stage('ノロシの ひがしから あまのふちへ', async () => {
    await pt.devMihate({ ...TEAM, area: 'amanofuchi' });
    await pt.time(10);
    await pt.weather('clear');
    await pt.boost(58);
    await shot('amanofuchi_enter');
    await pt.walk(4, 64);
    await settle();
    await pt.expectFlag('mh_am_arrive');
    await pt.walk(14, 60);
    await shot('amanofuchi_susono');
  });

  await pt.stage('かぜみの おか と とびだし台', async () => {
    await pt.inspect(14, 15, 'しるべいし 2');
    await settle();
    await pt.expectFlag('mh_st_amanofuchi_2');
    await shot('amanofuchi_kazami_stone');
    await pt.walk(29, 30);
    await shot('amanofuchi_pad_wh');
    await glide(31, 30, 'right', 54, 30);
    await pt.expectFlag('mh_am_pad_seen');
    await shot('amanofuchi_landed_east');
  });

  await pt.stage('くもの うみの ながめ', async () => {
    await pt.walk(54, 45);
    await settle();
    await shot('amanofuchi_view');
    await pt.walk(66, 28);
    await shot('amanofuchi_neck');
  });

  await pt.stage('イタダキむら と トウゲ', async () => {
    await pt.go('itadaki');
    await pt.walk(4, 20);
    await settle();
    await pt.expectFlag('mh_am_touge_met');
    await pt.walk(19, 18);
    await shot('itadaki_plaza');
    await pt.talk('touge_gate');
    await shot('itadaki_touge_gate');
  });

  await pt.stage('れんしゅうの コース', async () => {
    await pt.go('amanofuchi');
    await pt.walk(85, 21);
    await shot('amanofuchi_course_pad');
    await glide(85, 23, 'down', 85, 31);
    await shot('amanofuchi_target');
    await pt.inspect(86, 32, 'まとの はた');
    await settle();
    await pt.expectFlag('mh_am_course_done');
    await glide(85, 34, 'down', 85, 41);
  });

  await pt.stage('ながされた うきいわの ソヨ', async () => {
    await pt.walk(55, 13);
    await shot('amanofuchi_pad_ne');
    await glide(53, 13, 'left', 43, 13);
    await shot('amanofuchi_driftrock');
    // ここからは イベントの 霧を みる（開発用の 天気の 上書きを はずす）
    await pt.weather(null);
    await pt.talk('soyo');
    await settle();
    await pt.expectFlag('mh_am_child_saved');
    await shot('amanofuchi_fog');
  });

  await pt.stage('うきいわから おかへ・霧の やぐら', async () => {
    await glide(40, 12, 'left', 30, 12);
    await shot('amanofuchi_back_west');
    await glide(31, 30, 'right', 54, 30);
    await pt.walk(83, 80);
    await shot('amanofuchi_tower_fog');
  });

  await pt.stage('きりぶえの やぐら: カスレ', async () => {
    await pt.heal();
    await pt.go('kiribue_tower_1f');
    await pt.go('kiribue_tower_2f');
    await pt.heal();
    await pt.go('kiribue_tower_3f');
    await pt.heal();
    // カスレ（段 6。6 ひき・エース 65）の まえに ふつうの チームの レベルへ（docs/v2/BALANCE.md §9）
    await pt.boost(66);
    // 乱数で まける ことが ある → 回復して 3 かいまで やりなおす（まけると やぐらの そとへ もどされる）
    for (let tries = 1; ; tries++) {
      await pt.heal();
      if (tries > 1) await pt.setState({ map: 'kiribue_tower_3f', x: 10, y: 12, facing: 'up' });
      else { await pt.walk(10, 12); await shot('tower_3f_before'); }
      await step('up');
      await settle();
      if ((await pt.flags()).mh_am_kasure_beaten || tries >= 3) break;
      log(`  [retry] カスレ（${tries} かいめ まけ）`);
    }
    await pt.expectFlag('mh_am_kasure_beaten');
    await pt.expectFlag('mh_am_tower_broken');
    await shot('tower_3f_broken');
  });

  await pt.stage('しるべいし 1 と きりが はれる', async () => {
    await pt.heal();
    await pt.go('kiribue_tower_2f');
    await pt.go('kiribue_tower_1f');
    await pt.go('amanofuchi');
    await shot('amanofuchi_tower_broken');
    await pt.inspect(78, 80, 'しるべいし 1');
    await settle();
    await pt.expectFlag('mh_st_amanofuchi_1');
    await shot('amanofuchi_clear');
    await pt.weather('clear');
  });

  await pt.stage('うきいわ: あさ（くもの いけ）・ゆう（南の 線）', async () => {
    await pt.time(7);
    await pt.walk(62, 64);
    await shot('amanofuchi_pond_morning');
    await ride(63, 65, 'right', 69, 65);
    await shot('amanofuchi_islet');
    await glide(70, 66, 'down', 70, 71);
    await pt.time(18);
    await pt.walk(53, 75);
    await shot('amanofuchi_lane_evening');
    await ride(53, 76, 'left', 33, 76);
    await shot('amanofuchi_lane_west');
    await pt.time(22);
    await pt.walk(30, 76);
    await shot('amanofuchi_lane_night');
    await pt.time(10);
    await glide(31, 30, 'right', 54, 30);
  });

  await pt.stage('つた と てんの いただき', async () => {
    await pt.walk(72, 10);
    await step('up');
    await settle();
    await at(72, 8, 'つた');
    await shot('amanofuchi_summit');
    await pt.go('amanofuchi_peak');
    await pt.inspect(10, 25, 'しるべいし 3');
    await settle();
    await pt.expectFlag('mh_st_amanofuchi_3');
    await pt.expectFlag('mh_am_survey');
    await pt.walk(16, 10);
    await step('up');
    await settle();
    await pt.expectFlag('mh_am_peak_view');
    await shot('peak_tensoku');
    await pt.inspect(19, 10, 'ふるい ちず');
    await settle();
    await pt.expectFlag('mh_am_old_map');
    await glide(21, 12, 'down', 21, 22);
    await pt.go('amanofuchi');
  });

  await pt.stage('トウゲが どうじょうを ひらく', async () => {
    await pt.go('itadaki');
    await pt.talk('touge_gate');
    await settle();
    await pt.expectFlag('mh_am_trial_open');
    await shot('itadaki_trial_open');
  });

  await pt.stage('かぜのぼりの どうじょう', async () => {
    await pt.heal();
    await pt.boost(67);
    await pt.go('trial_itadaki');
    await settle();
    await shot('trial_entry');
    await glide(10, 26, 'left', 6, 26);
    await pt.inspect(2, 27, 'でし 1');
    await settle();
    await pt.expectFlag('trainer_mh_tr_itadaki_1');
    await shot('trial_draft_on');
    await glide(3, 24, 'up', 3, 17);
    await glide(6, 15, 'right', 10, 15);
    await pt.heal();
    await pt.inspect(15, 14, 'でし 3');
    await settle();
    await pt.expectFlag('trainer_mh_tr_itadaki_3');
    await pt.heal();
    await glide(13, 13, 'up', 13, 6);
    await shot('trial_top');
    await pt.talk('touge_tr');
    await settle();
    await pt.expectFlag('mh_trial_itadaki_done');
    const b = await page.evaluate(() => window.__game.save.badges.includes('mb_itadaki'));
    if (!b) throw new Error('いただきの あかしが ない');
    await shot('trial_badge');
  });

  await pt.stage('道具の 届け', async () => {
    await pt.expectMap('itadaki');
    await step('down');
    await settle();
    await pt.expectFlag('mh_am_delivered');
    await shot('itadaki_delivery');
  });
}
