/**
 * 通しプレイ ミハテ 第3幕 西 ミシラズの うみ（src/world/mihate/mishirazu/）:
 * ふなつき（せんどう）→ あさの もん → ブイの みち（あさ。霧の 道を はりと ブイで）→ ブイの こじまの しるべいし 1
 * → きりの こじまの まいごの こ → ミツケじま（「みつけないで」・しるべいし 2・ながろう・まいごの こ の いえ）
 * → あさの しま（うたの いし）→ みなみの くろいわ（はりの 道・しるべいし 3）
 * → ひる: かがみじま（まぼろしの かがみ 2 つ → ニジミ（できごと 6 なので ひとり）→ うたの いし）
 * → ゆうがた: よるの しま（うたの いし・ふるい てちょう）→ よりあい（えらび）→ おとぎの にわ（3 つの 霧の にわ・弟子 3 人）
 * → オトギ → 証 → 道具の 届け（証 7: のろしだいの ことづけ）
 * → よる: みちあかりの みちで ひがしへ → もぐりめんで うみの そこ（しずんだ ふね）→ にしの ふちへ うきあがる
 * → 証 7（あまのふちを さきに おえた）の セーブで かがみじまの ニジミと ぬりて × ハコベの タッグ（できごと 7）。
 * start は 書かない（window.__devMihate({ area: 'mishirazu', badges: 6 }) で 第3幕の さいしょの セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, pos, settle } = pt;
  const TEAM = { extra: [['hanekoma', 55], ['piichiku', 55], ['kayane', 55], ['ichimatsu', 55], ['raiun', 55]], level: 56 };
  pt.choose(/ミツケじまを どう かく/, 'てんせんで かく');
  pt.shotChoice(/ミツケじまを どう かく/, 'meeting_choice');

  /** うきぐで のる（いまの 陸から、goal に いちばん ちかい 水ぎわの 水を しらべる） */
  const surf = async (gx, gy) => {
    if ((await pos()).surfing) return;
    const w = await page.evaluate(([tx, ty]) => {
      const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
      const m = f.map;
      const p = f.player;
      const WATER = new Set([5, 21]);
      const objAt = new Set((m.def.objects ?? []).map((o) => o.y * m.w + o.x));
      const seen = new Set([p.y * m.w + p.x]);
      const q = [[p.x, p.y]];
      let best = null;
      for (let i = 0; i < q.length; i++) {
        const [x, y] = q[i];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
          const k = ny * m.w + nx;
          if (WATER.has(m.tiles[k])) {
            if (objAt.has(k)) continue;
            const d = Math.abs(nx - tx) + Math.abs(ny - ty) + i * 0.001;
            if (!best || d < best.d) best = { x: nx, y: ny, d };
            continue;
          }
          if (seen.has(k) || f.blocked(nx, ny, p)) continue;
          seen.add(k);
          q.push([nx, ny]);
        }
      }
      return best;
    }, [gx, gy]);
    if (!w) throw new Error('うきぐ: 水ぎわが ない');
    await pt.inspect(w.x, w.y, `うきぐ ${w.x},${w.y}`);
    const p = await pos();
    if (!p.surfing) throw new Error(`うきぐ: のれなかった (${p.x},${p.y})`);
  };
  const has = async (id) => page.evaluate((i) => window.__game.save.bag[i] ?? 0, id);
  const v = async (k) => page.evaluate((i) => window.__game.save.vars[i], k);

  await pt.stage('ふなつき（あさ）', async () => {
    await pt.devMihate({ ...TEAM, area: 'mishirazu', badges: 6 });
    await page.evaluate(() => window.__game.debug.freeze(true));
    await pt.time(7);
    await pt.weather('clear');
    await pt.boost(60);
    await shot('pier');
    await pt.walk(100, 47);
    await pt.expectFlag('mh_mi_arrive');
    await shot('pier_ferry');
    log(`  [inc] ${await v('mh_yohaku_inc')} / badges ${(await pt.summary()).badges.length}`);
  });

  await pt.stage('あさの もん の いりえ', async () => {
    await pt.walk(92, 47);
    await surf(93, 16);
    await pt.walk(93, 17);
    await shot('gate_morning_open');
    await pt.walk(93, 11);
    await shot('cove_morning');
    await pt.walk(93, 15);
  });

  await pt.stage('ブイの みち → しるべいし 1', async () => {
    await surf(80, 22);
    await pt.walk(81, 22);
    await shot('buoy_road_mouth');
    await pt.walk(70, 19);
    await shot('buoy_road_fog');
    await pt.inspect(50, 16, 'しるべいし 1');
    await pt.expectFlag('mh_st_mishirazu_1');
    await shot('stone1');
  });

  await pt.stage('まいごの こ', async () => {
    // 野生は ブイの みちまでで みた。あとは むしよけで 流れを みる
    await page.evaluate(() => { window.__game.save.repel = 99999; });
    await surf(40, 30);
    await pt.talk('mi_kid');
    await pt.expectFlag('mh_mi_kid_found');
  });

  await pt.stage('ミツケじま: みつけないで', async () => {
    await surf(36, 47);
    await pt.go('mitsuke');
    await pt.walk(35, 20);
    await pt.expectFlag('mh_mi_found');
    await shot('mitsuke_found');
    await pt.inspect(22, 18, 'しるべいし 2');
    await pt.expectFlag('mh_st_mishirazu_2');
    await pt.talk('mt_elder');
    await pt.expectFlag('mh_mi_song');
    await pt.talk('mt_mother');
    await pt.expectFlag('mh_mi_kid_home');
    await shot('mitsuke_village');
    await pt.go('mishirazu');
  });

  await pt.stage('あさの しま', async () => {
    await surf(14, 14);
    await pt.go('mishirazu_asa');
    await pt.inspect(12, 3, 'うたの いし（あさ）');
    await pt.expectFlag('mh_mi_song_asa');
    await shot('asa_isle');
    await pt.go('mishirazu');
  });

  await pt.stage('みなみの くろいわ（はりの 道）', async () => {
    await surf(24, 64);
    await pt.walk(24, 65);
    await shot('south_ring_mouth');
    await pt.inspect(24, 78, 'しるべいし 3');
    await pt.expectFlag('mh_st_mishirazu_3');
    await pt.expectFlag('mh_mi_survey');
    await shot('stone3');
  });

  await pt.stage('ひる: かがみじま', async () => {
    await pt.time(13);
    // ニジミ（段 6。エース 64）に あわせて きたえる
    await pt.boost(65);
    await surf(36, 10);
    await pt.go('kagami_isle');
    await shot('kagami_maze');
    await pt.inspect(23, 10, 'まぼろしの かがみ 1');
    await pt.expectFlag('mh_mi_fake2');
    await pt.inspect(15, 13, 'まぼろしの かがみ 2');
    await pt.expectFlag('mh_mi_fake1');
    await shot('kagami_inner');
    // ニジミ（段 6・型つき）は 乱数で まける ことが ある → 回復して 3 かいまで やりなおす（まけると 島の そとへ もどされる）
    const before = await pt.pos();
    for (let tries = 1; ; tries++) {
      await pt.heal();
      if (tries > 1) await pt.setState({ map: before.map, x: before.x, y: before.y, facing: before.facing });
      await pt.walk(16, 12);
      await settle();
      if ((await pt.flags()).mh_mi_nijimi_beaten || tries >= 3) break;
      log(`  [retry] ニジミ（${tries} かいめ まけ）`);
    }
    await pt.expectFlag('mh_mi_nijimi_beaten');
    // できごと 6（第3幕の 1 つめ）なので ニジミ ひとり。タッグは 2 つめ（7）の とき（さいごの だんで みる）
    await pt.expectFlag('mh_mi_tag_done', false);
    log(`  [inc] ${await v('mh_yohaku_inc')}`);
    await pt.inspect(16, 9, 'うたの いし（かがみ）');
    await pt.expectFlag('mh_mi_song_kagami');
    await shot('kagami_song');
    await pt.go('mishirazu');
  });

  await pt.stage('ゆうがた: よるの しま', async () => {
    await pt.time(18);
    await surf(8, 86);
    await pt.go('mishirazu_yoru');
    await shot('yoru_isle');
    await pt.inspect(12, 3, 'うたの いし（よる）');
    await pt.expectFlag('mh_mi_song_yoru');
    await pt.expectFlag('mh_mi_songs_done');
    await pt.inspect(18, 6, 'ふるい てちょう');
    await pt.expectFlag('mh_mi_journal');
    await pt.go('mishirazu');
  });

  await pt.stage('よりあい', async () => {
    await surf(22, 47);
    await pt.go('mitsuke');
    await pt.go('mitsuke_yoriai');
    await pt.talk('otogi_yoriai');
    await pt.expectFlag('mh_mi_meeting');
    await pt.expectFlag('mh_mi_trial_open');
    log(`  [choice] ${await v('mh_mitsuke_choice')}`);
    await pt.go('mitsuke');
    await pt.talk('mt_elder');
    await shot('mitsuke_after_meeting');
  });

  await pt.stage('おとぎの にわ → オトギ', async () => {
    await pt.heal();
    await pt.go('trial_mitsuke');
    await shot('trial_entry');
    await pt.walk(13, 19);
    await shot('trial_garden1');
    await pt.walk(13, 10);
    await pt.expectFlag('mh_mi_garden1');
    await pt.expectFlag('mh_mi_garden2');
    await pt.expectFlag('trainer_mh_tr_mitsuke_1');
    await pt.expectFlag('trainer_mh_tr_mitsuke_2');
    await shot('trial_garden3');
    await pt.heal();
    await pt.walk(13, 3);
    await pt.expectFlag('mh_mi_garden3');
    await pt.expectFlag('trainer_mh_tr_mitsuke_3');
    // オトギ（段 6。エース 65・ねむりと きり）に あわせて きたえ、まけたら 3 かいまで やりなおす（流れを みる ため）
    await pt.boost(66);
    const atOtogi = await pt.pos();
    for (let tries = 1; ; tries++) {
      await pt.heal();
      if (tries > 1) await pt.setState({ map: atOtogi.map, x: atOtogi.x, y: atOtogi.y, facing: atOtogi.facing });
      await pt.talk('otogi_tr');
      if ((await pt.flags()).mh_trial_mitsuke_done || tries >= 3) break;
      log(`  [retry] オトギ（${tries} かいめ まけ）`);
    }
    await pt.expectFlag('mh_trial_mitsuke_done');
    const s = await pt.summary();
    if (!s.badges.includes('mb_otogi')) throw new Error('証が ない');
    if (!(await has('tm_fairy'))) throw new Error('わざの まきもの が ない');
    await shot('otogi_badge');
  });

  await pt.stage('道具の 届け（証 7）', async () => {
    await pt.heal();
    await pt.go('mitsuke');
    await pt.walk(19, 12);
    await settle();
    await pt.expectFlag('mh_mi_delivered');
    await pt.expectFlag('mh_act3_beacon_called');
    await shot('delivery');
  });

  await pt.stage('よる: みちあかりの みち', async () => {
    await pt.time(22);
    await pt.go('mishirazu');
    await surf(54, 47);
    await pt.walk(55, 47);
    await shot('lane_night_west');
    await pt.walk(68, 47);
    await shot('lane_night_mid');
    // ボットは 踏むと うごく マスを よけて きたの ブイの みちへ まわりこむので、ひがしの はしは 1 マスずつ
    await pt.walk(77, 47);
    for (let i = 0; i < 5; i++) { await pt.step('right'); await settle(); }
    await pt.expectFlag('mh_mi_lane');
  });

  await pt.stage('もぐりめん: うみの そこ', async () => {
    await pt.inspect(84, 70, 'ふかい ふち');
    await pt.expectMap('mishirazu_umizoko');
    await shot('floor');
    await pt.inspect(19, 7, 'しずんだ ふね');
    await pt.expectFlag('mh_mi_wreck');
    await pt.walk(3, 7);
    log('🔍 うきあがる');
    await pt.press('z', 300);
    await settle();
    await pt.expectMap('mishirazu');
    const p = await pos();
    log(`  [surface] ${p.x},${p.y} surfing=${p.surfing}`);
    await shot('surfaced_west');
    await pt.summary();
  });

  await pt.stage('できごと 7: かがみじまで ハコベと タッグ（証 7 の セーブ）', async () => {
    await pt.devMihate({ ...TEAM, area: 'mishirazu', badges: 7 });
    await page.evaluate(() => window.__game.debug.freeze(true));
    await pt.time(13);
    await pt.boost(68);
    log(`  [inc] ${await v('mh_yohaku_inc')} / badges ${(await pt.summary()).badges.length}`);
    // 乱数で まける ことが ある → 回復して 3 かいまで やりなおす
    for (let tries = 1; ; tries++) {
      await pt.heal();
      await page.evaluate(async () => {
        const g = window.__game;
        Object.assign(g.save.flags, { mh_mi_fake1: true, mh_mi_fake2: true, mh_mi_arrive: true });
        const f = g.scenes.stack.find((x) => x.constructor.name === 'FieldScene');
        await f.loadMap('kagami_isle', 16, 25, 'up');
      });
      await settle();
      await pt.walk(16, 12);
      await settle();
      if ((await pt.flags()).mh_mi_nijimi_beaten || tries >= 3) break;
      log(`  [retry] ニジミと ぬりて（${tries} かいめ まけ）`);
    }
    await pt.expectFlag('mh_mi_nijimi_beaten');
    await pt.expectFlag('mh_mi_tag_done');
    if ((await v('mh_yohaku_inc')) !== 8) throw new Error(`できごとの 数が 8 に ならない (${await v('mh_yohaku_inc')})`);
    await shot('kagami_tag_after');
  });
  log('  ミシラズ おわり');
}
