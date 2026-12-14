/**
 * 通しプレイ ミハテ 第2幕 南 ソコゾラ（src/world/mihate/sokozora/）:
 * だんだんざか（sokusen7）の ほらあな → いりぐちどう（まっくら・結晶の灯 4 つ・しるべいし 1・すなで うまった にし）
 * → ソコゾラ（そこの そらが くもる・ユメジ）→ まちの 灯 5 つ（ひる と よる）→ ねむれない 人の 夢 3 つ
 * → ほしぞこの ほら（光の すじ と かがみの 結晶・とびら）→ ボカシの 霧晶ほり（3 れんせん）→ くずれ（めんの した）
 * → しるべいし 2・ふるい 地図 → 大結晶が よみがえる → ちていこ（しるべいし 3・あらまし図）
 * → ほしよみの まど（星の いし 3 間・まちがえると きえる）→ ユメジ → ほしぞこの あかし → 道具の 届け（証 4）
 * → いわわりづち で いりぐちどうの おく → もぐりめんで 湖の そこの 壁画 → しるべわたり。
 * start は 書かない（window.__devMihate({ area: 'sokozora', badges: 3 }) で 中盤 あとの セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, pos, settle } = pt;
  const TEAM = { extra: [['hanekoma', 38], ['piichiku', 38], ['kayane', 38], ['ichimatsu', 38], ['raiun', 38]], level: 39 };

  /** しるべの すず: バッグから つかって、to の まちを えらぶ（mh4 と おなじ） */
  const bell = async (to) => {
    const ok = await page.evaluate(async ([base, dest]) => {
      const g = window.__game;
      const field = g.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
      const { BagScene } = await import(/* @vite-ignore */ `${base}src/ui/bag.ts`);
      const bag = new BagScene(g, { mode: 'field', field });
      g.scenes.push(bag);
      void bag.useKey('shirube_bell');
      for (let i = 0; i < 100 && g.scenes.top?.constructor.name !== 'FlyScene'; i++) await new Promise((r) => setTimeout(r, 30));
      const fly = g.scenes.top;
      if (fly?.constructor.name !== 'FlyScene') return 'no fly';
      const i = fly.dests.findIndex((d) => d.id === dest);
      if (i < 0) return `no dest (${fly.dests.map((d) => d.id).join(',')})`;
      fly.cursor = i;
      return 'ok';
    }, [new URL(page.url()).pathname, to]);
    if (ok !== 'ok') throw new Error(`しるべの すず: ${ok}`);
    await shot(`bell_${to}`);
    await page.evaluate(() => window.__game.scenes.top.fly());
    await settle();
    await pt.expectMap(to);
    log(`🔔 しるべわたり → ${to}`);
  };
  const flagOf = async (f) => !!(await pt.flags())[f];
  const has = async (id) => page.evaluate((i) => window.__game.save.bag[i] ?? 0, id);

  await pt.stage('だんだんざかの ほらあな → いりぐちどう', async () => {
    await pt.devMihate({ ...TEAM, area: 'sokozora', badges: 3 });
    await pt.time(13);
    await pt.boost(42);
    await shot('sokusen7_cave_mouth');
    await pt.go('sokozora_gate');
    await pt.walk(33, 30);
    await settle();
    await pt.expectFlag('mh_so_arrive');
    await shot('gate_dark');
  });

  await pt.stage('いりぐちどう: 結晶の灯・しるべいし・すなの みち', async () => {
    await pt.inspect(32, 27, '結晶の灯 1');
    await shot('gate_lamp1');
    await pt.inspect(14, 16, '結晶の灯 2');
    await pt.inspect(2, 33, 'どうぐ');
    await pt.inspect(4, 34, 'しるべいし 1');
    await pt.expectFlag('mh_st_sokozora_1');
    await pt.inspect(9, 31, '結晶の灯 3');
    await pt.walk(3, 20);
    await pt.inspect(1, 21, 'すなの ながれこんだ にし');
    await pt.expectFlag('mh_so_sand_seen');
    await shot('gate_west_sand');
    await pt.inspect(23, 5, '結晶の灯 4');
    await pt.expectFlag('mh_so_lamp_g4');
    await pt.walk(21, 10);
    await shot('gate_north_lit');
  });

  await pt.stage('ソコゾラ: そこの そらが くもる', async () => {
    await pt.go('sokozora');
    await pt.walk(29, 48);
    await settle();
    await pt.expectFlag('mh_so_town_arrive');
    await pt.expectFlag('mh_so_asked');
    await shot('town_arrive_day');
    await pt.walk(29, 34);
    await shot('town_plaza_day_clouded');
  });

  await pt.stage('まちの 結晶の灯（ひる と よる）', async () => {
    for (const [x, y] of [[24, 46], [15, 33], [22, 21], [38, 21], [45, 33]]) await pt.inspect(x, y, `まちの 灯 ${x},${y}`);
    await pt.expectFlag('mh_so_lamps_done');
    await pt.walk(29, 33);
    await shot('town_lamps_day');
    await pt.time(22);
    await shot('town_lamps_night');
    // よるだけ: ねむれない こ（依頼 Q46）
    await pt.talk('so_yume_kid');
    await pt.time(13);
    await pt.talk('yumeji_town');
  });

  await pt.stage('ねむれない 人の 夢', async () => {
    for (const [house, who] of [['sokozora_house1', 'so_dreamer1'], ['sokozora_house2', 'so_dreamer2'], ['sokozora_house3', 'so_dreamer3']]) {
      await pt.go(house);
      await pt.talk(who);
      await pt.go('sokozora');
    }
    await pt.expectFlag('mh_so_dreams_done');
    await pt.talk('yumeji_town');
    await pt.expectFlag('mh_so_deep_open');
  });

  await pt.stage('ほしぞこの ほら: 光の すじ と かがみ', async () => {
    await pt.go('sokozora_deep');
    await pt.inspect(11, 40, 'ほらの 灯 1');
    await pt.walk(20, 38);
    await pt.walk(12, 31);
    await pt.inspect(10, 31, 'ひかりの いずみ');
    await shot('deep_beam_start');
    // まちがった かがみを まわしてから もどしいし（はじめの むきに もどる）
    await pt.inspect(16, 31, 'かがみ 1');
    if (!(await flagOf('mh_so_mirror1'))) throw new Error('かがみが まわらない');
    await shot('deep_beam_wrong');
    await pt.inspect(12, 27, 'もどしいし');
    if (await flagOf('mh_so_mirror1')) throw new Error('もどしいしで もどらない');
    await pt.inspect(26, 26, 'かがみ 3');
    await pt.expectFlag('mh_so_door_open', false);
    await pt.inspect(26, 34, 'かがみ 4');
    await pt.expectFlag('mh_so_door_open');
    await pt.walk(28, 33);
    await shot('deep_beam_door');
  });

  await pt.stage('ボカシの 霧晶ほり → くずれ', async () => {
    await pt.heal();
    // ぬりて 2 人 と ボカシの 3 れんせん（いのちの かいふく なし）。39 だと 運しだいで まける
    await pt.boost(44);
    await pt.walk(31, 34);
    await settle();
    await pt.expectFlag('mh_so_bokashi_beaten');
    await pt.expectFlag('mh_so_child_saved');
    if (!(await has('hoshidane'))) throw new Error('ほしの たねが ない');
    await shot('deep_after_rescue');
    await pt.heal();
    await pt.inspect(38, 33, 'しるべいしの だい');
    await pt.expectFlag('mh_st_sokozora_2');
    await pt.inspect(34, 38, 'ほらの 灯 2');
    await pt.inspect(37, 16, 'ふるい 地図');
    await pt.expectFlag('mh_so_old_map');
    await shot('deep_old_map');
  });

  await pt.stage('大結晶が よみがえる', async () => {
    await pt.go('sokozora');
    await pt.talk('yumeji_town');
    await pt.expectFlag('mh_so_crystal_revived');
    await pt.expectFlag('mh_so_trial_open');
    await pt.walk(29, 33);
    await shot('town_revived_day');
    await pt.time(21);
    await shot('town_revived_night');
    await pt.time(13);
  });

  await pt.stage('ちていこ: しるべいし 3', async () => {
    await pt.go('sokozora_lake');
    await shot('lake_dark');
    await pt.inspect(5, 10, '湖の 灯 1');
    await pt.talk('mizukumi');
    await pt.inspect(9, 26, 'しるべいし 3');
    await pt.expectFlag('mh_st_sokozora_3');
    await pt.expectFlag('mh_so_survey');
    await pt.inspect(27, 24, '湖の 灯 2');
    await shot('lake_lit');
    await pt.go('sokozora');
  });

  await pt.stage('ほしよみの まど', async () => {
    await pt.heal();
    await pt.go('trial_sokozora');
    await pt.walk(14, 25);
    await settle();
    await pt.expectFlag('mh_so_trial_guide');
    await shot('trial_entry');
    // 1: まちがえると ぜんぶ きえる → みなみから きたへ
    await pt.inspect(16, 25, 'まど 1');
    await pt.inspect(5, 24, '星 1-1');
    await pt.inspect(9, 21, '星 1-? まちがい');
    if (await flagOf('mh_so_star1_0')) throw new Error('まちがえても きえない');
    for (const [x, y] of [[5, 24], [19, 23], [9, 21], [23, 20]]) await pt.inspect(x, y, `星 1 ${x},${y}`);
    await pt.expectFlag('mh_so_room1');
    await shot('trial_room1_done');
    // 2: まどは かがみ → ひがしから にしへ
    await pt.heal();
    await pt.inspect(16, 18, 'まど 2');
    for (const [x, y] of [[22, 16], [18, 13], [11, 17], [5, 14]]) await pt.inspect(x, y, `星 2 ${x},${y}`);
    await pt.expectFlag('mh_so_room2');
    // 3: ひる（13 じ）は ほしの おおい いしから
    await pt.heal();
    await pt.inspect(16, 10, 'まど 3');
    for (const [x, y] of [[10, 9], [22, 8], [5, 7], [18, 6]]) await pt.inspect(x, y, `星 3 ${x},${y}`);
    await pt.expectFlag('mh_so_room3');
    await shot('trial_room3_done');
    await pt.heal();
    await pt.boost(47);
    await pt.winWithRetry('ユメジ', 'mh_trial_sokozora_done', () => pt.talk('yumeji_tr'));
    await pt.expectFlag('mh_trial_sokozora_done');
    const badges = await page.evaluate(() => window.__game.save.badges);
    if (!badges.includes('mb_hoshizoko')) throw new Error(`あかしが ない（${badges}）`);
    await shot('trial_badge');
  });

  await pt.stage('道具の 届け（証 4）', async () => {
    await pt.go('sokozora');
    await pt.walk(30, 14);
    await settle();
    await pt.expectFlag('mh_so_delivered');
    await pt.expectFlag('mh_tool_iwawari');
    await shot('town_delivery_after');
    await pt.talk('yumeji_after');
  });

  await pt.stage('いわわりづちで いりぐちどうの おく', async () => {
    await pt.go('sokozora_gate');
    await pt.walk(29, 16);
    await pt.face('right');
    await pt.inspect(30, 16, 'ひびの いわ');
    await pt.walk(33, 16);
    await pt.inspect(33, 15, 'おくの どうぐ');
    const n = await has('ex_spa');
    if (!n) throw new Error('ひびの いわの おくの どうぐが とれない');
    await shot('gate_cracked_nook');
  });

  await pt.stage('もぐりめんで 湖の そこの 壁画（証 6 の あとの つもり）', async () => {
    await page.evaluate(() => { window.__game.save.bag.mogurimen = 1; window.__game.save.flags.mh_tool_mogurimen = true; });
    await pt.go('sokozora');
    await pt.go('sokozora_lake');
    await pt.walk(7, 15);
    await pt.face('right');
    await pt.inspect(8, 15, 'うきぐ');
    if (!(await pos()).surfing) throw new Error('うきぐで のれない');
    await pt.walk(16, 15);
    await pt.face('right');
    await pt.inspect(17, 15, 'ふかい ふち');
    await pt.expectMap('sokozora_lake_bottom');
    await shot('lake_bottom');
    await pt.inspect(6, 2, '壁画');
    await pt.expectFlag('mh_so_mural');
    await shot('lake_mural');
    await pt.walk(8, 8);
    log('🔍 うかびあがる');
    await pt.press('z', 300);
    await settle();
    await pt.expectMap('sokozora_lake');
  });

  await pt.stage('しるべわたり', async () => {
    await pt.go('sokozora');
    await bell('yotsutsuji');
    await bell('sokozora');
    await shot('sokozora_by_bell');
    await pt.summary();
  });
  log('  ソコゾラ おわり');
}
