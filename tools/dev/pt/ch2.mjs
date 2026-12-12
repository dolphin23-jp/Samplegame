/**
 * 通しプレイ 2 章: 4ばんどうろ（ライバル戦 2）→ ミナト市（そうこ・試練4・うしおボード）
 * → 5ばんすいどう → シオサイ島（試練5・かぜのはね）→ 6ばんすいどう → ホムラ島（火山の基地・シグレ・試練6）
 * → ユキミ島（ひょうけつの ほらあな）→ ホムラ島の北西の水道から 7ばんすいどう（3 章）へ。
 * start は 1 章（カネヤマ町）を終えたところ。相棒は ホクチ（ほのお）の系統。
 */
export const start = {
  map: 'route4', x: 1, y: 6, facing: 'right',
  flags: [
    'intro_done', 'got_starter', 'got_dex', 'rival1_done', 'got_town_map', 'gift_route1_drops',
    'trial1_done', 'trial2_done', 'trial3_done', 'forest_grunts_gone', 'got_learn_ring', 'mine_event_done', 'got_rune_shard',
    'visited_kazami', 'visited_komorebi', 'visited_kaneyama',
  ],
  badges: ['b1', 'b2', 'b3'],
  party: [['hiitachi', 24], ['tsumujidori', 22], ['kiraseki', 22]],
  items: { capsule: 10, good_capsule: 5, drop_s: 5, drop_m: 5, cure_par: 2 },
  money: 5000,
};

/** 水ぎわ (x,y) を しらべて うしおボードに のる */
async function surf(pt, x, y) {
  await pt.inspect(x, y, `surf ${x},${y}`);
  const p = await pt.pos();
  if (!p.surfing) throw new Error(`surf: のれなかった (${p.x},${p.y})`);
}

export default async function (pt) {
  await pt.stage('setup', async () => {
    // 1 章で えらんだ相棒の番号（ホクチ = 1）。ライバルは みずの ナミハシ（rival2_b）を使うはず
    await pt.page.evaluate(() => { window.__game.save.vars.starter = 1; });
    await pt.summary();
  });

  await pt.stage('route4', async () => {
    await pt.boost(26);
    await pt.walk(28, 10); // はしを わたりきると カイが まっている
    await pt.expectFlag('rival2_done');
    await pt.expectFlag('trainer_rival2_b');
    await pt.shot('route4_after_rival');
    await pt.go('minato');
  });

  await pt.stage('minato_raika', async () => {
    await pt.talk('raika');
    await pt.expectFlag('minato_met_raika');
    await pt.inspect(39, 9, 'trial door (blocked)');
    await pt.expectMap('minato');
  });

  await pt.stage('warehouse', async () => {
    await pt.boost(28);
    await pt.go('minato_warehouse');
    await pt.walk(9, 5); // ツムジの まえ（イベント）
    await pt.expectFlag('trainer_tsumuji1');
    await pt.expectFlag('minato_wh_cleared');
    await pt.shot('warehouse_cleared');
    await pt.inspect(16, 2, 'hostage');
    await pt.expectFlag('gift_minato_wh');
    await pt.go('minato');
  });

  await pt.stage('trial4', async () => {
    await pt.inspect(31, 18, 'office captain');
    await pt.go('minato');
    await pt.go('trial4');
    await pt.walk(17, 13); // スイッチ 1
    await pt.expectFlag('t4_sw');
    await pt.walk(4, 10);
    await pt.walk(17, 9); // スイッチ 2
    await pt.expectFlag('t4_sw', false);
    await pt.boost(31);
    await pt.inspect(9, 3, 'raika');
    await pt.expectFlag('trial4_done');
    await pt.expectFlag('got_tide_board');
    await pt.go('minato');
  });

  await pt.stage('sea_route5', async () => {
    await pt.walk(9, 31);
    await surf(pt, 9, 32);
    await pt.go('sea_route5');
    await pt.boost(33);
    await pt.go('shiosai');
  });

  await pt.stage('shimakujira', async () => {
    await pt.go('sea_route5');
    await pt.boost(52);
    await pt.inspect(34, 35, 'shimakujira');
    await pt.expectFlag('sym_shimakujira');
    await pt.go('shiosai');
  });

  await pt.stage('shiosai', async () => {
    await pt.inspect(19, 5, 'oldman (rough waves)');
    await pt.walk(20, 5);
    await surf(pt, 20, 4);
    await pt.step('up'); // あらなみ（もどされる）
    await pt.settle();
    const p = await pt.pos();
    if (p.y < 3) throw new Error(`あらなみで もどされなかった (${p.x},${p.y})`);
    await pt.walk(20, 5);
    await pt.go('shiosai_lighthouse');
    await pt.inspect(6, 3, 'keeper (before)');
    await pt.go('shiosai');
  });

  await pt.stage('trial5', async () => {
    await pt.go('trial5');
    await surf(pt, 17, 15);
    await pt.step('up'); // うずしお A2 → C
    await pt.settle();
    let p = await pt.pos();
    if (p.x !== 19 || p.y !== 9) throw new Error(`うずしお A2 の いきさきが ちがう (${p.x},${p.y})`);
    await pt.walk(15, 10);
    p = await pt.pos();
    if (p.y === 10 && p.x === 15) await pt.step('left'); // うずしお C1 → D
    else { await pt.walk(15, 10); await pt.step('left'); }
    await pt.settle();
    p = await pt.pos();
    if (p.y > 7) throw new Error(`うずしお C1 で おくへ いけない (${p.x},${p.y})`);
    await pt.boost(37);
    await pt.walk(10, 3);
    await pt.inspect(10, 2, 'nagisa');
    await pt.expectFlag('trial5_done');
    await pt.go('shiosai');
  });

  await pt.stage('wind_feather', async () => {
    await pt.talk('keeper');
    await pt.expectFlag('got_wind_feather');
    await pt.go('shiosai_lighthouse');
    await pt.inspect(6, 3, 'keeper (after)');
    await pt.go('shiosai');
  });

  await pt.stage('sea_route6', async () => {
    await pt.walk(20, 5);
    await surf(pt, 20, 4);
    await pt.go('sea_route6');
    await pt.boost(38);
    await pt.go('homura');
  });

  await pt.stage('homura', async () => {
    await pt.talk('kagari');
    await pt.expectFlag('homura_met_kagari');
    await pt.inspect(32, 20, 'trial door (blocked)');
    await pt.expectMap('homura');
    await pt.inspect(4, 7, 'boatman (blocked)');
    await pt.expectMap('homura');
  });

  await pt.stage('volcano_base', async () => {
    await pt.go('volcano_base_1f');
    await pt.inspect(12, 9, 'memo');
    pt.choose(/あいことば/, 'あかい つき');
    await pt.inspect(23, 8, 'password panel');
    await pt.expectFlag('base_gate_open');
    await pt.go('volcano_base_2f');
    await pt.boost(42);
    await pt.walk(15, 8);
    await pt.step('down'); // シグレ（イベント）
    await pt.settle();
    await pt.expectFlag('trainer_shigure1');
    await pt.expectFlag('volcano_base_cleared');
    await pt.shot('base_cleared');
    await pt.boost(52);
    await pt.inspect(24, 3, 'enzan');
    await pt.expectFlag('sym_enzan');
    await pt.goPath('volcano_base_1f', 'homura');
  });

  await pt.stage('trial6', async () => {
    await pt.go('trial6');
    await pt.inspect(4, 7, 'brazier west (wrong order)');
    await pt.expectFlag('t6_w', false);
    await pt.inspect(17, 7, 'brazier east');
    await pt.inspect(4, 7, 'brazier west');
    await pt.inspect(11, 8, 'brazier center');
    await pt.expectFlag('t6_open');
    await pt.boost(44);
    await pt.inspect(11, 2, 'kagari');
    await pt.expectFlag('trial6_done');
    await pt.go('homura');
    await pt.go('homura_smithy');
    await pt.inspect(3, 3, 'apprentice');
    await pt.expectFlag('gift_homura_smithy');
    await pt.go('homura');
  });

  await pt.stage('yukimi', async () => {
    await pt.walk(8, 20);
    await surf(pt, 6, 20);
    await pt.go('sea_route6');
    await pt.go('yukimi');
    await pt.boost(45);
    await pt.go('yukimi_cave');
    await pt.inspect(2, 5, 'ice_stone');
    await pt.inspect(27, 19, 'old_wing');
    await pt.expectFlag('item_yukimi_cave_1');
    await pt.expectFlag('item_yukimi_cave_2');
    await pt.boost(50);
    await pt.inspect(26, 16, 'fubukimashira');
    await pt.expectFlag('sym_fubukimashira');
    await pt.walk(25, 1);
    await pt.step('up'); // がけの うえへ
    await pt.settle();
    await pt.expectMap('yukimi');
    await pt.shot('yukimi_plateau');
    await pt.boost(52);
    await pt.inspect(30, 5, 'ginsetsu');
    await pt.expectFlag('sym_ginsetsu');
    await pt.walk(28, 10); // だんさを とびおりて むらへ
  });

  await pt.stage('to_sea_route7', async () => {
    await pt.walk(20, 28);
    await surf(pt, 20, 29);
    await pt.goPath('sea_route6', 'homura');
    await pt.go('sea_route7');
    await pt.expectMap('sea_route7');
  });
}
