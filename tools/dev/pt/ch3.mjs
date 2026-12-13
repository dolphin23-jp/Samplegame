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
  // 主人公の 1 匹目は ほのお（hibanagiri）→ ライバルは みず（rival*_b）
  vars: { starter: 1 },
};

export default async function (pt) {
  // --from で とちゅうから はじめるときは、それまでの 段階で 立つはずの フラグを 入れてから すすめる
  const fromArg = (() => { const i = process.argv.indexOf('--from'); return i >= 0 ? process.argv[i + 1] : null; })();
  const ALL8 = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'];
  const BEFORE_ALTAR = ['ch3_yunagi_met', 'ch3_rival3_done', 'ch3_b7', 'ch3_rune_door', 'bridge_open', 'ch3_b8'];
  const RESUME = {
    sky_altar: { map: 'sky_altar', x: 9, y: 24, facing: 'up', flags: BEFORE_ALTAR, badges: ALL8, items: { sky_key: 1 } },
    tower_gate: { map: 'amatsushima', x: 20, y: 38, facing: 'up', flags: [...BEFORE_ALTAR, 'yunagi_defeated', 'sym_amakakeru', 'ch3_amaka_judged'], badges: ALL8, items: { sky_key: 1 } },
  };
  RESUME.postgame_kakehashi = {
    map: 'amatsushima', x: 20, y: 38, facing: 'up', badges: ALL8, items: { sky_key: 1 },
    flags: [...RESUME.tower_gate.flags, 'ch3_tower_gate', 'ch3_rival4_done', 'game_clear', 'ch3_amaka_retry'],
  };
  const resume = async (name) => {
    if (fromArg !== name || !RESUME[name]) return;
    await pt.setState(RESUME[name]);
    await pt.boost(90); // 通しで 来たときと ちがい とちゅうの 経験が ないので 少し 高めに
  };
  // イベントの とちゅうを 撮る。settle が すすめている うらで 画面を みはり、rules に あった ときに 1 まいずつ
  const watchShots = (rules) => {
    let on = true;
    const taken = new Set();
    const state = { creditsAt: 0 };
    const loop = (async () => {
      while (on) {
        try {
          const t = await pt.top();
          if (t.name === 'CreditsScene' && !state.creditsAt) state.creditsAt = Date.now();
          for (const [name, test] of rules) if (!taken.has(name) && test(t, state)) { taken.add(name); await pt.shot(name); }
        } catch { /* 画面の きりかえ中 */ }
        await pt.sleep(120);
      }
    })();
    return async () => { on = false; await loop; };
  };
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
    await pt.boost(66);
    // なみのり中の 道さがしは 水の上だけなので、まず きたの すなはまに あがる
    await pt.walk(17, 8);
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
    await pt.boost(74);
    await pt.walk(21, 15); // けいだいの でぐちで ライバル
    await pt.expectFlag('ch3_rival3_done');
  });

  await pt.stage('trial7', async () => {
    await pt.boost(74);
    await pt.go('trial7');
    await lane(16, 16, 'up'); // ともしびの まえの じん → 2 ばんめの へや
    await pt.expectMap('trial7');
    let p = await pt.pos();
    if (p.y !== 13) throw new Error(`trial7: 2 ばんめの へやに いない (${p.x},${p.y})`);
    await lane(10, 9, 'left');
    p = await pt.pos();
    if (p.y !== 6) throw new Error(`trial7: ミコの へやに いない (${p.x},${p.y})`);
    await pt.boost(72);
    await pt.inspect(10, 3, 'miko');
    await pt.expectFlag('ch3_b7');
    await pt.summary();
    await lane(2, 5, 'left'); // かえりの じん
    await pt.go('tsukimiya');
  });

  await pt.stage('ruins_outside', async () => {
    await pt.boost(72);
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
    await pt.boost(80);
    await pt.walk(13, 6); // シグレ
    await pt.expectFlag('trainer_ruins_shigure');
    await pt.go('ruins_2f');
  });

  await pt.stage('ruins_2f', async () => {
    await pt.inspect(3, 4, 'rune_west');
    await pt.expectFlag('ch3_r2_west');
    await pt.inspect(13, 4, 'rune_north');
    await pt.expectFlag('ch3_r2_north');
    await pt.boost(78);
    await pt.talk('tsumuji');
    await pt.expectFlag('trainer_ruins_tsumuji');
    await pt.go('ruins_3f');
  });

  await pt.stage('ruins_3f', async () => {
    await pt.boost(80);
    await pt.walk(12, 9); // ルーンの さいだん
    await pt.expectFlag('bridge_open');
    const has = await pt.page.evaluate(() => window.__game.save.bag.sky_key ?? 0);
    if (!has) throw new Error('sky_key が ない');
    pt.log('  ✓ sky_key');
    await pt.shot('altar_after');
    await pt.go('sky_bridge');
  });

  await pt.stage('sky_bridge', async () => {
    await pt.boost(80);
    // かんぶ 2 人の ダブル（寄り道）。たたかえる モンスターが 1 体だけだと ことわられる
    await pt.approach('d_shigure');
    await pt.page.evaluate(() => window.__game.save.party.forEach((m, i) => { if (i > 0) m.hp = 0; }));
    await pt.talk('d_shigure');
    await pt.expectFlag('trainer_d_admins', false);
    if (!(await pt.page.evaluate(() => window.__pt.actor('d_shigure')))?.visible) throw new Error('ことわったのに シグレが いない');
    await pt.heal();
    // 2 体 いれば しょうぶ。勝つと 2 人は いなくなる
    await pt.talk('d_shigure');
    await pt.expectFlag('trainer_d_admins');
    if ((await pt.page.evaluate(() => window.__pt.actor('d_tsumuji')))?.visible) throw new Error('ツムジが のこっている');
    await pt.heal();
    await pt.inspect(4, 7, 'bridge_statue');
    await pt.go('amatsushima');
  });

  await pt.stage('trial8', async () => {
    await pt.boost(80);
    await pt.go('trial8');
    await lane(8, 17, 'up'); // にしの かぜ → A
    await lane(8, 9, 'up'); // A → しの いる ところ
    let p = await pt.pos();
    if (p.y > 6) throw new Error(`trial8: リュウゼンの ゆかに いない (${p.x},${p.y})`);
    await pt.boost(84);
    await pt.inspect(11, 3, 'ryuzen');
    await pt.expectFlag('ch3_b8');
    await lane(13, 6, 'down'); // かえりの かぜ
    p = await pt.pos();
    if (p.y < 17) throw new Error(`trial8: いりぐちに もどれない (${p.x},${p.y})`);
    await pt.go('amatsushima');
  });

  await pt.stage('sky_altar', async () => {
    await resume('sky_altar');
    await pt.go('sky_altar');
    // したっぱ 2 人の あと 回復なしで ユウナギ（アベコベの つきよのいやし＋まんたんしずく 2 つ）。84 では たまに ねばりまけする
    await pt.boost(88);
    // walk(9,10) だと イベントで 2 歩 すすんだあと 歩きなおして もどってしまうので、となりから 1 歩で のる
    const stopA = watchShots([['altar_wake_mid', (t) => (t.text ?? '').includes('まばゆい ひかり')]]);
    await pt.walk(9, 11);
    await pt.step('up');
    await pt.settle();
    await stopA();
    await pt.expectFlag('yunagi_defeated');
    await pt.shot('amakakeru_awake');
    await pt.boost(88);
    await pt.inspect(9, 5, 'amakakeru');
    await pt.expectFlag('sym_amakakeru');
    await pt.go('amatsushima'); // かえりみちで つかまえたか しらべる
    await pt.expectFlag('ch3_amaka_judged');
    await pt.expectFlag('ch3_amaka_caught', false);
  });

  await pt.stage('tower_gate', async () => {
    await resume('tower_gate');
    await pt.go('sky_tower');
    await pt.talk('guard');
    await pt.expectFlag('ch3_tower_gate');
    await pt.boost(90); // ライバル4（Lv67〜71・型つき・かいふく 2こ）。この固定パーティは わざが レベルで おぼえる ものだけなので 高めに
    await pt.go('sky_tower_2');
    await pt.go('sky_tower_3'); // とちゅうで ライバル
    await pt.expectFlag('ch3_rival4_done');
  });

  await pt.stage('elite4', async () => {
    const rooms = [['sky_tower_3', 'sky_tower_4', 'ch3_e4_hyoka'], ['sky_tower_4', 'sky_tower_5', 'ch3_e4_gouki'], ['sky_tower_5', 'sky_tower_6', 'ch3_e4_yami'], ['sky_tower_6', 'sky_tower_top', 'ch3_e4_hime']];
    for (const [here, next, flag] of rooms) {
      await pt.expectMap(here);
      await pt.boost(96);
      await pt.inspect(6, 4, here);
      await pt.expectFlag(flag);
      await pt.go(next);
    }
  });

  await pt.stage('champion', async () => {
    await pt.boost(96);
    // エンディングの とちゅう（おくじょうの 場面・スタッフロール）も 撮る
    const stop = watchShots([
      ['ending_rooftop', (t) => (t.text ?? '').includes('ずっと みまもって')],
      ['credits_start', (t) => t.name === 'CreditsScene'],
      ['credits_mid', (t, st) => t.name === 'CreditsScene' && st.creditsAt && Date.now() - st.creditsAt > 3000],
    ]);
    await pt.inspect(8, 4, 'sorane');
    await stop();
    await pt.expectMap('home_2f');
    await pt.expectFlag('game_clear');
    await pt.shot('ending_home');
    await pt.expectFlag('ch3_amaka_retry');
    await pt.summary();
  });

  await pt.stage('postgame_kakehashi', async () => {
    await resume('postgame_kakehashi');
    await pt.setState({ map: 'sky_bridge', x: 8, y: 11, facing: 'left' });
    await pt.boost(98);
    await pt.shot('kakehashi');
    await pt.inspect(4, 7, 'kakehashi');
    await pt.expectFlag('sym_kakehashi');
  });

  await pt.stage('postgame_amakakeru', async () => {
    await pt.setState({ map: 'sky_altar', x: 9, y: 24, facing: 'up' });
    await pt.boost(98);
    await pt.shot('amakakeru_retry');
    await pt.inspect(9, 5, 'amakakeru_retry');
    await pt.expectFlag('sym_amakakeru_2');
    await pt.go('amatsushima');
    await pt.expectFlag('sym_amakakeru_2', false); // にげられたら また もどってくる
  });

  await pt.stage('postgame_rival', async () => {
    await pt.boost(100); // カイの さいごの チームは Lv77〜83（型つき）。この固定パーティは あたりにくい技が おおいので 上限まで
    await pt.talk('kai');
    await pt.expectFlag('ch3_rival5_done');
  });

  await pt.stage('postgame_rematch', async () => {
    await pt.go('sky_tower');
    await pt.go('sky_tower_2');
    await pt.go('sky_tower_3');
    await pt.boost(100);
    await pt.inspect(6, 4, 'hyoka_rematch');
    await pt.expectFlag('trainer_elite_hyoka_2');
    await pt.go('sky_tower_2'); // クリア後は もどれる
  });
}
