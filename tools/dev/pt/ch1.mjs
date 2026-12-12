/**
 * 通しプレイ 第1章: カザミし（試練1）→ 2ばんどうろ → ささやきの もり（ヨイヤミ団）→ コモレビむら（試練2・にわし・おもいだし）
 * → 3ばんどうろ → カネヤマこうどう（シグレ・かせき）→ カネヤマちょう（かせきの ふっかつ・試練3）→ 4ばんどうろ
 * start は 序章の おわり（1ばんどうろで ライバル戦と ちずを もらったあと、カザミしに ついたところ）。
 */
export const start = {
  map: 'kazami', x: 19, y: 36, facing: 'up',
  flags: ['intro_done', 'got_starter', 'got_dex', 'kai_left_lab', 'rival1_done', 'got_town_map'],
  party: [['hokuchi', 9], ['chunpi', 6]],
  items: { capsule: 10, drop_s: 5, dex: 1, town_map: 1 },
  money: 3000,
};


const BASE = start.flags;
/** --from で 途中から はじめたとき（前の段階を とばしたとき）は、その段階の はじめの 状態を つくる */
async function ensure(pt, flag, st) {
  const fl = await pt.flags();
  if (fl[flag]) return;
  pt.log(`  [resume] ${flag} が ないので 状態を つくる`);
  await pt.setState({ ...st, flags: [...BASE, ...(st.flags ?? [])] });
}
const F1 = ['trial1_done'];
const F2 = [...F1, 'forest_grunts_gone', 'got_learn_ring'];
const F3 = [...F2, 'trial2_done'];
const F4 = [...F3, 'mine_event_done', 'got_rune_shard'];

export default async function (pt) {
  await pt.stage('kazami', async () => {
    await pt.expectMap('kazami');
    await pt.shot('kazami_arrive');
    // 試練の前は 2ばんどうろの もりの いりぐちが とじている
    await pt.goPath('route2');
    await pt.walk(32, 6);
    await pt.inspect(32, 4, 'もりばん（とおせんぼ）');
    await pt.go('kazami');
  });

  await pt.stage('trial1', async () => {
    await pt.boost(14);
    await pt.go('trial1');
    // 入口の島 → 右の小島（道具）→ 入口へ もどる
    await pt.walk(14, 18);
    await pt.step('right'); // (15,18) の風 → (19,18)
    await pt.settle();
    await pt.inspect(21, 19, '小島の どうぐ');
    await pt.walk(20, 20);
    await pt.step('left'); // (19,20) の風 → (15,20)
    await pt.settle();
    await pt.expectMap('trial1');
    // 入口 → 左の島（トレーナー A）→ 右の島（B）→ ぬしの島（C）
    await pt.walk(9, 18);
    await pt.step('left'); // (8,18) → (7,14)
    await pt.settle();
    await pt.inspect(3, 14, '左の島の どうぐ');
    await pt.walk(3, 9);
    await pt.step('left'); // (2,9) → (16,9)
    await pt.settle();
    await pt.walk(21, 13);
    await pt.step('down'); // (21,14) → (15,6)
    await pt.settle();
    await pt.shot('trial1_top');
    await pt.talk('hayate');
    await pt.expectFlag('trial1_done');
    await pt.shot('trial1_after');
    // かえりみちの風 (8,2) → 入口
    await pt.walk(8, 3);
    await pt.step('up');
    await pt.settle();
    await pt.go('kazami');
    await pt.summary();
  });

  await pt.stage('route2_forest', async () => {
    await ensure(pt, 'trial1_done', { map: 'kazami', x: 36, y: 19, flags: F1, badges: ['b1'] });
    await pt.boost(15);
    await pt.go('route2');
    await pt.go('sasayaki_forest');
    await pt.talk('grunt_boss');
    await pt.expectFlag('forest_grunts_gone');
    await pt.expectFlag('got_learn_ring');
    await pt.shot('forest_after');
    await pt.go('komorebi');
    await pt.summary();
  });

  await pt.stage('trial2', async () => {
    await ensure(pt, 'got_learn_ring', { map: 'komorebi', x: 30, y: 10, flags: F2, badges: ['b1'], items: { learn_ring: 1 } });
    await pt.boost(20);
    await pt.go('trial2');
    await pt.talk('hotaru');
    await pt.expectFlag('trial2_done');
    await pt.go('komorebi');
  });

  await pt.stage('komorebi_houses', async () => {
    await ensure(pt, 'trial2_done', { map: 'komorebi', x: 30, y: 10, flags: F3, badges: ['b1', 'b2'] });
    // にわしの まきもの（試練2 の あと）
    await pt.go('komorebi_house1');
    await pt.inspect(6, 3, 'にわし');
    await pt.expectFlag('gift_komorebi_tm08');
    await pt.go('komorebi');
    // わざの おもいだし
    await pt.go('komorebi_house2');
    await pt.inspect(5, 3, 'おもいだし や');
    await pt.go('komorebi');
  });

  await pt.stage('route3_mine', async () => {
    await ensure(pt, 'trial2_done', { map: 'komorebi', x: 20, y: 4, flags: F3, badges: ['b1', 'b2'] });
    await pt.boost(20);
    await pt.go('route3');
    await pt.go('kaneyama_mine');
    await pt.go('kaneyama_mine_b1');
    await pt.inspect(24, 3, 'こはくのかせき');
    await pt.inspect(17, 8, 'つきあかりいし');
    await pt.talk('mine_boss');
    await pt.expectFlag('mine_event_done');
    await pt.expectFlag('got_rune_shard');
    await pt.shot('mine_after');
    await pt.walk(36, 4);
    await pt.go('kaneyama_mine');
    await pt.go('kaneyama');
    await pt.summary();
  });

  await pt.stage('fossils', async () => {
    await ensure(pt, 'mine_event_done', { map: 'kaneyama', x: 30, y: 9, flags: [...F4, 'item_kaneyama_mine_b1_1'], badges: ['b1', 'b2'], items: { rune_shard: 1, old_amber: 1 } });
    await pt.go('kaneyama_lab');
    await pt.inspect(4, 3, 'かせきはかせ（こはく）');
    await pt.go('kaneyama');
    await pt.go('kaneyama_house2');
    await pt.inspect(5, 3, 'こうふ（うずまきのかせき）');
    await pt.expectFlag('gift_kaneyama_shell');
    await pt.go('kaneyama');
    await pt.go('kaneyama_lab');
    await pt.inspect(4, 3, 'かせきはかせ（うずまき）');
    await pt.go('kaneyama');
    const s = await pt.summary();
    for (const sp of ['kohakubane', 'gaikouo']) {
      if (!s.party.some((p) => p.startsWith(sp))) throw new Error(`${sp} が 手持ちに いない`);
    }
  });

  await pt.stage('trial3', async () => {
    await ensure(pt, 'mine_event_done', { map: 'kaneyama', x: 19, y: 10, flags: F4, badges: ['b1', 'b2'] });
    await pt.boost(26);
    await pt.go('trial3');
    await pt.inspect(9, 17, 'いしきり（つるはし）');
    await pt.expectFlag('trial3_pickaxe');
    await pt.inspect(4, 14, 'ひびの いわ 1');
    await pt.expectFlag('trial3_rock_1');
    await pt.inspect(19, 8, 'ひびの いわ 2');
    await pt.expectFlag('trial3_rock_2');
    await pt.inspect(11, 4, 'ひびの いわ 3');
    await pt.expectFlag('trial3_rock_3');
    await pt.talk('tetsuji');
    await pt.expectFlag('trial3_done');
    await pt.go('kaneyama');
  });

  await pt.stage('to_route4', async () => {
    await ensure(pt, 'trial3_done', { map: 'kaneyama', x: 30, y: 16, flags: [...F4, 'trial3_done'], badges: ['b1', 'b2', 'b3'] });
    await pt.shot('kaneyama_east_open');
    await pt.go('route4');
    await pt.expectMap('route4');
  });
}
