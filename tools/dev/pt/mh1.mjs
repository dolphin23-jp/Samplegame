/**
 * 通しプレイ ミハテ 第1幕（ハテナシ）: あぜみち → ハテナシの はら（タビ・かぜみち）→ ワダチむら（たのみ）
 * → はぐれた 子 2 ひき（風の門・いしの わ）と しるべいし → ひとつ岩の 霧（はりばこ・ヨハク団・ハコベと タッグ）
 * → アブミと さいかい → まきばの しれん（むれおい 3 つ）→ アブミ（わだちの あかし）→ のりくら
 * → のって ハテナシを はしる（むれの 先がしら・すなの おか）→ すすきみち（がけくずれ まで）。
 * start は 書かない（タイトルの まま window.__devMihate で プロローグ あとの セーブを つくる。src/dev/mihateStart.ts）。
 */
export default async function (pt) {
  const { page, log, shot, sleep, step, pos, settle } = pt;
  const flag = async (f) => !!(await pt.flags())[f];
  /** dir へ 1 マスずつ（風に 運ばれる ときは まつ）。pred が true に なるまで */
  const stepUntil = async (dir, pred, max = 80) => {
    for (let i = 0; i < max; i++) {
      const p = await pos();
      if (await pred(p)) return p;
      await step(dir);
      await settle();
    }
    throw new Error(`stepUntil ${dir}: とどかない（${JSON.stringify(await pos())}）`);
  };
  const riding = () => page.evaluate(() => window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene').riding);
  const ride = async (on) => {
    for (let i = 0; i < 4 && (await riding()) !== on; i++) { await pt.press('c', 500); await settle(); }
    if ((await riding()) !== on) throw new Error(`のりくら: ${on ? 'のれない' : 'おりられない'}`);
    log(`  [ride] ${on}`);
  };
  /** 霧の 道（'u' 'l' など）を 1 マスずつ */
  const walkSeq = async (seq) => {
    const D = { u: 'up', d: 'down', l: 'left', r: 'right' };
    const V = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
    for (const c of seq) {
      const a = await pos();
      await step(D[c]);
      await settle();
      const b = await pos();
      // 野生と であっても その マスには 着いている。着いて いなければ もう いちど
      if (b.x !== a.x + V[c][0] || b.y !== a.y + V[c][1]) {
        if (b.x === a.x && b.y === a.y) { await step(D[c]); await settle(); continue; }
        return b;
      }
    }
    return pos();
  };

  // --from で とちゅうから: プロローグ あとの セーブに、その 段階までの フラグを 足して はじめる
  const TEAM = { extra: [['hanekoma', 14], ['piichiku', 14], ['kayane', 14]] };
  const fromArg = (() => { const i = process.argv.indexOf('--from'); return i >= 0 ? process.argv[i + 1] : null; })();
  const F1 = ['mh_met_tabi', 'mh_wd_arrive', 'mh_wadachi_asked'];
  const F2 = [...F1, 'mh_young_n', 'mh_young_sw', 'mh_st_hatenashi_2', 'mh_st_hatenashi_3'];
  const F3 = [...F2, 'mh_ha_fog_seen', 'mh_ha_grunts_beaten', 'mh_ha_hakobe_fog', 'mh_st_hatenashi_1', 'mh_inc_hatenashi', 'mh_tag1_done', 'mh_abumi_back', 'mh_ha_survey'];
  const F4 = [...F3, 'mh_wd_reunion', 'mh_tw_koma', 'mh_tw_pen1', 'mh_tw_pen2', 'mh_tw_pen3', 'mh_trial_wadachi_done'];
  const RESUME = {
    'ひとつ岩の 霧': { map: 'hatenashi', x: 48, y: 44, flags: F2 },
    'ワダチ: さいかい': { map: 'hatenashi', x: 90, y: 28, flags: F3 },
    'のりくら': { map: 'trial_wadachi', x: 14, y: 22, flags: F4, badges: ['mb_wadachi'] },
  };
  if (fromArg && RESUME[fromArg]) {
    await pt.devMihate(TEAM);
    await pt.boost(23);
    await pt.setState({ facing: 'up', ...RESUME[fromArg] });
  }

  // mh0（序章〜モトイ）の つづきなら モトイの 東の もんから。ひとりで はしらせる ときは プロローグ あとの セーブを つくる
  const chained = !fromArg && await page.evaluate(() => window.__game.save.campaign === 'mihate' && !!window.__game.save.flags.mh_initiated);

  await pt.stage('あぜみち', async () => {
    if (chained) {
      const sp = await page.evaluate(() => window.__game.save.party[0].species);
      await pt.setState({ map: 'motoi', x: 53, y: 20, facing: 'right', party: [[sp, 14], ...TEAM.extra] });
      await pt.go('sokusen4');
    } else await pt.devMihate(TEAM);
    await pt.time(10);
    await pt.boost(23);
    await sleep(400);
    await shot('sokusen4_start');
    await pt.walk(20, 37);
    await shot('sokusen4_paddies');
    await pt.go('hatenashi');
  });

  await pt.stage('ハテナシ: タビ', async () => {
    await step('right');
    await settle();
    await pt.expectFlag('mh_met_tabi');
    await shot('plain_west_day');
    await pt.walk(30, 47);
    await shot('plain_center_day');
  });

  await pt.stage('ワダチ: たのみ', async () => {
    await pt.go('wadachi');
    await step('right');
    await settle();
    await pt.expectFlag('mh_wadachi_asked');
    await sleep(300);
    await shot('wadachi_asked');
    await pt.walk(22, 24);
    await shot('wadachi_well');
  });

  await pt.stage('風の門（ひるの かぜみち）', async () => {
    await pt.go('hatenashi');
    await pt.time(12);
    // 西の かぜみち（x14〜15）の みなみの はしから のる
    await pt.walk(16, 62);
    await shot('wind_road_day');
    await stepUntil('left', (p) => p.x <= 15, 3);
    await sleep(200);
    await shot('wind_ride');
    await stepUntil('up', (p) => p.y <= 8);
    await shot('wind_north_end');
    await pt.walk(30, 8);
    await shot('kazenomon');
    await pt.face('up');
    await pt.press('z', 200);
    await settle();
    await pt.expectFlag('mh_young_n');
    await pt.inspect(30, 6, 'しるべいし（きた）');
    await pt.expectFlag('mh_st_hatenashi_2');
  });

  await pt.stage('いしの わ（よる）', async () => {
    await pt.time(21);
    await sleep(500);
    await shot('plain_north_night');
    await pt.walk(9, 64);
    await shot('ishinowa_night');
    await pt.talk('young_sw');
    await pt.expectFlag('mh_young_sw');
    await pt.inspect(6, 64, 'しるべいし（みなみにし）');
    await pt.expectFlag('mh_st_hatenashi_3');
    await pt.walk(20, 73);
    await shot('camp_night');
  });

  await pt.stage('ひとつ岩の 霧', async () => {
    await pt.time(8);
    await pt.walk(48, 41);
    await shot('fog_entrance');
    await step('up');
    await settle();
    await shot('fog_inside');
    // わざと まよう（道から はずれる）→ 入口へ もどされる
    await walkSeq('ul');
    await step('left');
    await sleep(1600);
    await shot('fog_lost');
    await settle();
    const p = await pos();
    log(`  まよった: (${p.x},${p.y})`);
    await pt.walk(48, 41);
    await step('up');
    await settle();
    await walkSeq('uuu' + 'lllllll' + 'uuuu');
    await shot('fog_needle');
    await walkSeq('rrrrrrrrrrrrr' + 'uu');
    await step('up');
    await settle();
    await pt.expectFlag('mh_ha_grunts_beaten');
    await pt.inspect(51, 26, 'ころがった しるべいし');
    await pt.expectFlag('mh_st_hatenashi_1');
    await pt.expectFlag('mh_abumi_back');
    await sleep(400);
    await shot('rock_cleared');
  });

  await pt.stage('ワダチ: さいかい', async () => {
    await pt.go('wadachi');
    await step('right');
    await settle();
    await pt.expectFlag('mh_wd_reunion');
    await pt.go('trial_wadachi');
  });

  await pt.stage('まきばの しれん', async () => {
    await pt.weather('cloudy');
    await step('up');
    await settle();
    await shot('trial_start');
    // 1: まっすぐ 上へ 3
    await pt.walk(14, 20);
    for (let i = 0; i < 3; i++) await step('up');
    await settle();
    await pt.expectFlag('mh_tw_pen1');
    await shot('trial_pen1');
    // 2: 右へ 2（岩で とまる）→ まわりこんで 下へ 2
    await pt.walk(7, 9);
    await pt.face('right');
    await step('right'); await step('right');
    await settle();
    await pt.walk(10, 8);
    await step('down'); await step('down');
    await settle();
    await pt.expectFlag('mh_tw_pen2');
    await shot('trial_pen2');
    // 3: 風の 床（ひるは 右へ 運ばれる）
    await pt.walk(14, 8);
    await step('up');
    await settle();
    await pt.walk(14, 4);
    await shot('trial_wind');
    await step('down');
    await settle();
    await sleep(600);
    await shot('trial_wind_carry');
    // 子が 風で はしまで 運ばれるのを まつ
    let y3 = null;
    for (let i = 0; i < 40; i++) {
      const a = await page.evaluate(() => window.__pt.actor('tw_young3'));
      if (y3 && a.x === y3.x && a.y === y3.y) break;
      y3 = a;
      await sleep(250);
    }
    log(`  こ3: ${JSON.stringify(y3)}`);
    await pt.walk(y3.x, y3.y - 1);
    await step('down');
    await settle();
    await pt.expectFlag('mh_tw_pen3');
    await pt.winWithRetry('アブミ', 'mh_trial_wadachi_done', () => pt.talk('abumi_tr'));
    await shot('trial_badge');
    await pt.weather(null);
  });

  await pt.stage('のりくら', async () => {
    await pt.go('wadachi');
    await step('down');
    await settle();
    await pt.expectFlag('mh_tool_norikura');
    await shot('norikura_given');
  });

  await pt.stage('のって ハテナシを はしる', async () => {
    await pt.go('hatenashi');
    await ride(true);
    await shot('ride_plain');
    await pt.time(13);
    const lead = await page.evaluate(() => window.__pt.actor('herd_lead'));
    log(`  さきがしら: ${JSON.stringify(lead)}`);
    // 群れは うろうろ するので、となりに ついて 話しかけるまで くりかえす
    for (let i = 0; i < 8; i++) {
      await pt.approach('herd_lead');
      if (!(await riding())) await ride(true);
      await pt.press('z', 200);
      await settle();
      const q = await pos();
      if (q.x >= 86 && q.y <= 9) break;
    }
    const p = await pos();
    if (!(p.x >= 86 && p.y <= 9)) throw new Error(`むれと はしれない（${p.x},${p.y}）`);
    log(`  むれと はしった: (${p.x},${p.y})`);
    await shot('herd_run_end');
    // すなの おか（やわらかい すな）
    await pt.walk(78, 64);
    await shot('ride_dune');
    await pt.time(18);
    await pt.walk(60, 70);
    await shot('plain_south_evening');
  });

  await pt.stage('すすきみち', async () => {
    await pt.go('sokusen5');
    await pt.walk(20, 47);
    await shot('sokusen5_landslide');
    await pt.talk('landslide_worker');
    await pt.expectFlag('mh_be_slide_open');
    await shot('slide_open');
    await pt.summary();
  });
}
