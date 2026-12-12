/**
 * 通しプレイ 第3章: 7ばんすいどう → ツキミヤ（ユウナギ・ライバル3・試練7）→ 大遺跡（ルーンの しかけ・幹部2人・ユウナギ）
 * → 天の橋 → アマツシマ（試練8 かぜの みち）→ 空の祭壇（ユウナギ・アマカケル）→ 天空の塔（ライバル・四天・ソラネ）
 * → エンディング → クリア後（カケハシ・アマカケルの再戦・カイ）。
 * start は 第2章の おわり（ホムラ島から うしおボードで 7ばんすいどうへ 出たところ。水の上）。
 */
export const start = {
  map: 'sea_route7', x: 38, y: 27, facing: 'left',
  flags: [
    'intro_done', 'got_starter', 'got_dex', 'rival1_done', 'got_tide_board', 'got_wind_feather', 'volcano_base_cleared',
    'rival2_done', 'trial4_done', 'trial5_done', 'trial6_done', 'visited_satoyama',
  ],
  badges: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'],
  party: [['hibanagiri', 40], ['sumougaeru', 38], ['hikarimai', 38], ['kuwamogu', 37], ['ginyoku', 37], ['koumorigasa', 36]],
  items: { dex: 1, tide_board: 1, wind_feather: 1, rune_shard: 1, town_map: 1, high_capsule: 10, drop_l: 10, revive: 5, cure_all: 5 },
  money: 10000,
};

export default async function (pt) {
  // ほかの章の人が ファイルを書きかえると vite が ページを読みなおして 状態が消える。
  // 通しプレイのあいだは 読みなおしを ことわる（beforeunload → ダイアログは自動で「とどまる」）
  pt.page.on('dialog', (d) => { d.dismiss().catch(() => {}); });
  await pt.page.evaluate(() => {
    window.addEventListener('beforeunload', (e) => { e.preventDefault(); e.returnValue = ''; });
  });
  // 主人公の 1 匹目は ほのお（hibanagiri）→ ライバルは みず（rival*_b）
  await pt.page.evaluate(() => { window.__game.save.vars.starter = 1; });
  const lane = async (x, y, dir) => {
    // かぜの みち・ひとだまの じん（踏むと うごかされる）は、となりから 1 歩で のる
    const [dx, dy] = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[dir];
    await pt.walk(x + dx, y + dy);
    await pt.step(dir);
    await pt.settle();
    const p = await pt.pos();
    pt.log(`  [lane] (${x},${y}) ${dir} → (${p.x},${p.y})`);
  };

  await pt.stage('sea_route7', async () => {
    await pt.shot('start_on_water');
    await pt.boost(42);
    await pt.go('tsukimiya');
  });

  await pt.stage('tsukimiya_shrine', async () => {
    await pt.go('tsukimiya_shrine');
    await pt.walk(6, 7); // おおやしろの いりぐちで ユウナギと ミコ
    await pt.expectFlag('ch3_yunagi_met');
    await pt.shot('shrine_after');
  });

  await pt.stage('rival3', async () => {
    await pt.go('tsukimiya');
    await pt.boost(46);
    await pt.walk(21, 15); // けいだいの でぐちで ライバル
    await pt.expectFlag('ch3_rival3_done');
  });

  await pt.stage('trial7', async () => {
    await pt.boost(48);
    await pt.go('trial7');
    await lane(16, 16, 'up'); // ともしびの まえの じん → 2 ばんめの へや
    await pt.expectMap('trial7');
    let p = await pt.pos();
    if (p.y !== 13) throw new Error(`trial7: 2 ばんめの へやに いない (${p.x},${p.y})`);
    await lane(10, 9, 'left');
    p = await pt.pos();
    if (p.y !== 6) throw new Error(`trial7: ミコの へやに いない (${p.x},${p.y})`);
    await pt.boost(50);
    await pt.inspect(10, 3, 'miko');
    await pt.expectFlag('ch3_b7');
    await pt.summary();
    await lane(2, 5, 'left'); // かえりの じん
    await pt.go('tsukimiya');
  });

  await pt.stage('ruins_outside', async () => {
    await pt.boost(50);
    await pt.go('ruins');
    await pt.inspect(22, 35, 'prof_camp');
    await pt.expectFlag('ch3_prof_ruins');
    await pt.go('ruins_1f');
  });

  await pt.stage('ruins_1f', async () => {
    await pt.inspect(4, 3, 'rune_sun');
    await pt.inspect(23, 3, 'rune_moon');
    await pt.inspect(4, 19, 'rune_star');
    await pt.expectFlag('ch3_rune_door');
    await pt.boost(52);
    await pt.walk(13, 6); // シグレ
    await pt.expectFlag('trainer_ruins_shigure');
    await pt.go('ruins_2f');
  });

  await pt.stage('ruins_2f', async () => {
    await pt.inspect(3, 4, 'rune_west');
    await pt.expectFlag('ch3_r2_west');
    await pt.inspect(13, 4, 'rune_north');
    await pt.expectFlag('ch3_r2_north');
    await pt.boost(53);
    await pt.talk('tsumuji');
    await pt.expectFlag('trainer_ruins_tsumuji');
    await pt.go('ruins_3f');
  });

  await pt.stage('ruins_3f', async () => {
    await pt.boost(55);
    await pt.walk(12, 9); // ルーンの さいだん
    await pt.expectFlag('bridge_open');
    const has = await pt.page.evaluate(() => window.__game.save.bag.sky_key ?? 0);
    if (!has) throw new Error('sky_key が ない');
    pt.log('  ✓ sky_key');
    await pt.shot('altar_after');
    await pt.go('sky_bridge');
  });

  await pt.stage('sky_bridge', async () => {
    await pt.boost(56);
    await pt.inspect(4, 7, 'bridge_statue');
    await pt.go('amatsushima');
  });

  await pt.stage('trial8', async () => {
    await pt.boost(56);
    await pt.go('trial8');
    await lane(8, 17, 'up'); // にしの かぜ → A
    await lane(8, 9, 'up'); // A → しの いる ところ
    let p = await pt.pos();
    if (p.y > 6) throw new Error(`trial8: リュウゼンの ゆかに いない (${p.x},${p.y})`);
    await pt.boost(58);
    await pt.inspect(11, 3, 'ryuzen');
    await pt.expectFlag('ch3_b8');
    await lane(13, 6, 'down'); // かえりの かぜ
    p = await pt.pos();
    if (p.y < 17) throw new Error(`trial8: いりぐちに もどれない (${p.x},${p.y})`);
    await pt.go('amatsushima');
  });

  await pt.stage('sky_altar', async () => {
    await pt.go('sky_altar');
    await pt.boost(60);
    await pt.walk(9, 10);
    await pt.expectFlag('yunagi_defeated');
    await pt.shot('amakakeru_awake');
    await pt.boost(62);
    await pt.inspect(9, 5, 'amakakeru');
    await pt.expectFlag('sym_amakakeru');
    await pt.go('amatsushima'); // かえりみちで つかまえたか しらべる
    await pt.expectFlag('ch3_amaka_judged');
    await pt.expectFlag('ch3_amaka_caught', false);
  });

  await pt.stage('tower_gate', async () => {
    await pt.go('sky_tower');
    await pt.talk('guard');
    await pt.expectFlag('ch3_tower_gate');
    await pt.boost(64);
    await pt.go('sky_tower_2');
    await pt.go('sky_tower_3'); // とちゅうで ライバル
    await pt.expectFlag('ch3_rival4_done');
  });

  await pt.stage('elite4', async () => {
    const rooms = [['sky_tower_3', 'sky_tower_4', 'ch3_e4_hyoka'], ['sky_tower_4', 'sky_tower_5', 'ch3_e4_gouki'], ['sky_tower_5', 'sky_tower_6', 'ch3_e4_yami'], ['sky_tower_6', 'sky_tower_top', 'ch3_e4_hime']];
    for (const [here, next, flag] of rooms) {
      await pt.expectMap(here);
      await pt.boost(66);
      await pt.inspect(6, 4, here);
      await pt.expectFlag(flag);
      await pt.go(next);
    }
  });

  await pt.stage('champion', async () => {
    await pt.boost(70);
    await pt.inspect(8, 4, 'sorane');
    await pt.expectMap('home_2f');
    await pt.expectFlag('game_clear');
    await pt.shot('ending_home');
    await pt.expectFlag('ch3_amaka_retry');
    await pt.summary();
  });

  await pt.stage('postgame_kakehashi', async () => {
    await pt.setState({ map: 'sky_bridge', x: 8, y: 11, facing: 'left' });
    await pt.boost(75);
    await pt.shot('kakehashi');
    await pt.inspect(4, 7, 'kakehashi');
    await pt.expectFlag('sym_kakehashi');
  });

  await pt.stage('postgame_amakakeru', async () => {
    await pt.setState({ map: 'sky_altar', x: 9, y: 24, facing: 'up' });
    await pt.boost(75);
    await pt.shot('amakakeru_retry');
    await pt.inspect(9, 5, 'amakakeru_retry');
    await pt.expectFlag('sym_amakakeru_2');
    await pt.go('amatsushima');
    await pt.expectFlag('sym_amakakeru_2', false); // にげられたら また もどってくる
  });

  await pt.stage('postgame_rival', async () => {
    await pt.boost(75);
    await pt.talk('kai');
    await pt.expectFlag('ch3_rival5_done');
  });

  await pt.stage('postgame_rematch', async () => {
    await pt.go('sky_tower');
    await pt.go('sky_tower_2');
    await pt.go('sky_tower_3');
    await pt.boost(80);
    await pt.inspect(6, 4, 'hyoka_rematch');
    await pt.expectFlag('trainer_elite_hyoka_2');
    await pt.go('sky_tower_2'); // クリア後は もどれる
  });
}
