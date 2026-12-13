/**
 * 通しプレイ 第1章: カザミし（試練1）→ 2ばんどうろ → ささやきの もり（ヨイヤミ団）→ コモレビむら（試練2・にわし・おもいだし）
 * → 3ばんどうろ → カネヤマこうどう（シグレ・かせき）→ カネヤマちょう（かせきの ふっかつ・試練3）→ 4ばんどうろ
 * start は 序章の おわり（1ばんどうろで ライバル戦と ちずを もらったあと、カザミしに ついたところ）。
 */
export const start = {
  map: 'kazami', x: 19, y: 36, facing: 'up',
  flags: ['intro_done', 'got_starter', 'got_dex', 'kai_left_lab', 'rival1_done', 'got_town_map'],
  // 1ばんどうろで つかまえた 2 ひき（このハーネスは 野生から にげるので、つかまえた ことに しておく）
  party: [['hokuchi', 9], ['chunpi', 6], ['moguta', 6]],
  items: { capsule: 10, drop_s: 5, dex: 1, town_map: 1 },
  money: 3000,
};


/**
 * うろつく 人に ぶつかって 一歩 ずれると、follow() は 気づかずに 残りの 道を すすみ、
 * 目的地に つかないことが ある。ここで 位置を たしかめて やりなおす。
 */
async function go(pt, target) {
  for (let i = 0; ; i++) {
    try { await pt.go(target); return; } catch (e) {
      const p = await pt.pos();
      if (i >= 3 || p.map === target || !/いまは/.test(e.message)) throw e;
      pt.log(`  [retry] ${e.message}`);
    }
  }
}
/** 風に のって とぶ（足もとの 風の マスへ 一歩）。着いた マスを たしかめる */
async function wind(pt, dir, x, y) {
  await pt.step(dir);
  await pt.settle();
  for (let i = 0; i < 40; i++) {
    const p = await pt.pos();
    if (!p.busy && !p.moving && p.x === x && p.y === y) { pt.log(`  [wind] ${dir} → (${x},${y})`); return; }
    await pt.sleep(100);
  }
  const p = await pt.pos();
  throw new Error(`風: (${x},${y}) の はずが (${p.x},${p.y})`);
}
/**
 * わざの おもいだし。pt.inspect の settle() は RelearnScene を しらず、z を おしつづけて
 * おわらないので、ここで じぶんで 操作する（先頭の 1 匹に 一覧の 先頭の わざを、4 つめと いれかえて おぼえさせる）。
 */
async function relearnFirst(pt, x, y) {
  // となりの マスへ（pt.inspect と おなじ 道さがし。ただし settle() は よばない）
  const r = await pt.page.evaluate(([tx, ty]) => window.__pt.route([], [tx, ty]), [x, y]);
  if (!r) throw new Error(`おもいだし: (${x},${y}) への 道が ない`);
  for (const d of r.dirs) await pt.step(d);
  await pt.face(r.last);
  const moves = () => pt.page.evaluate(() => window.__game.save.party[0].moves.map((m) => m.id).join(','));
  const before = await moves();
  await pt.press('z', 200);
  let picked = false;
  for (let i = 0; i < 120; i++) {
    const t = await pt.top();
    if (t.name === 'FieldScene') {
      const p = await pt.pos();
      if (picked && !p.busy) break;
      await pt.sleep(100);
    } else if (t.name === 'RelearnScene') {
      if (!picked) {
        await pt.sleep(600);
        await pt.press('z', 300); // 1 匹め
        await pt.press('z', 300); // 一覧の 先頭
        picked = true;
      } else await pt.press('x', 300); // 一覧 → えらびなおし → おわり
    } else if (t.name === 'LearnMoveScene' && t.mode === 'list') {
      await pt.press('ArrowUp', 80); await pt.press('ArrowUp', 80); // 4 つめ
      await pt.press('z', 200);
    } else await pt.press('z', 120); // 文・「はい」
  }
  const after = await moves();
  pt.log(`  [relearn] ${before} → ${after}`);
  if (before === after) throw new Error('おもいだし: わざが かわっていない');
}
/** まだ 通れない はずの 出口（道さがしで たどりつけない ことを たしかめる） */
async function closed(pt, target) {
  const r = await pt.page.evaluate((t) => window.__pt.route(window.__pt.exitsTo(t)), target);
  if (r) throw new Error(`${target} へ まだ 行けない はずが 道が ある`);
  pt.log(`  ✓ ${target} へは まだ 行けない`);
}
async function arrive(pt, x, y) {
  for (let i = 0; i < 4; i++) {
    await pt.walk(x, y);
    const p = await pt.pos();
    if (p.x === x && p.y === y) return;
    pt.log(`  [retry] walk ${x},${y}（いま ${p.x},${p.y}）`);
  }
  throw new Error(`walk ${x},${y}: たどりつけない`);
}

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
    await pt.boost(21); // 2ばんどうろの トレーナー 2 人に 回復なしで 勝てるように（流れを 見るため）
    // 試練の前は 2ばんどうろの もりの いりぐちが とじている
    await go(pt, 'route2');
    await arrive(pt, 32, 6);
    await pt.inspect(32, 4, 'もりばん（とおせんぼ）');
    await closed(pt, 'sasayaki_forest');
    await go(pt, 'kazami');
  });

  await pt.stage('trial1', async () => {
    await pt.boost(18);
    await go(pt, 'trial1');
    // 入口の島 → 右の小島（道具）→ 入口へ もどる
    await arrive(pt, 14, 18);
    await wind(pt, 'right', 19, 18); // (15,18) の風
    await pt.inspect(21, 19, '小島の どうぐ');
    await arrive(pt, 20, 20);
    await wind(pt, 'left', 15, 20); // (19,20) の風
    await pt.expectMap('trial1');
    // 入口 → 左の島（トレーナー A）→ 右の島（B）→ ぬしの島（C）
    // 風の マス (15,18) を ふまないように 遠まわり（道さがしは 風の マスを よけない）
    await arrive(pt, 15, 19);
    await arrive(pt, 10, 19);
    await arrive(pt, 9, 18);
    await wind(pt, 'left', 7, 14); // (8,18) の風
    await pt.heal(); // 流れを 見るため、島ごとに 回復
    await pt.inspect(3, 14, '左の島の どうぐ');
    await arrive(pt, 3, 12);
    await arrive(pt, 3, 9);
    await wind(pt, 'left', 16, 9); // (2,9) の風
    await pt.heal();
    await arrive(pt, 21, 13);
    await wind(pt, 'down', 15, 6); // (21,14) の風
    await pt.heal();
    await pt.shot('trial1_top');
    await pt.boost(21);
    await pt.talk('hayate');
    await pt.expectFlag('trial1_done');
    await pt.shot('trial1_after');
    // かえりみちの風 (8,2) → 入口
    await arrive(pt, 8, 3);
    await wind(pt, 'up', 8, 17); // (8,2) の風
    await arrive(pt, 10, 17); // (8,18) の風を よける
    await go(pt, 'kazami');
    await pt.summary();
  });

  await pt.stage('route2_forest', async () => {
    await ensure(pt, 'trial1_done', { map: 'kazami', x: 36, y: 19, flags: F1, badges: ['b1'] });
    await pt.boost(26);
    await go(pt, 'route2');
    await go(pt, 'sasayaki_forest');
    // もりの したっぱ 2 人と つづけて たたかった あと（ボットは 1 匹だけ。ひとは もどって やすめる）
    await pt.heal();
    await pt.talk('grunt_boss');
    await pt.expectFlag('forest_grunts_gone');
    await pt.expectFlag('got_learn_ring');
    await pt.shot('forest_after');
    await go(pt, 'komorebi');
    await closed(pt, 'route3'); // きたの いわは 試練2 の あと
    await pt.summary();
  });

  await pt.stage('trial2', async () => {
    await ensure(pt, 'got_learn_ring', { map: 'komorebi', x: 30, y: 10, flags: F2, badges: ['b1'], items: { learn_ring: 1 } });
    await pt.boost(34);
    await go(pt, 'trial2');
    await pt.talk('hotaru');
    await pt.expectFlag('trial2_done');
    await go(pt, 'komorebi');
  });

  await pt.stage('komorebi_houses', async () => {
    await ensure(pt, 'trial2_done', { map: 'komorebi', x: 30, y: 10, flags: F3, badges: ['b1', 'b2'] });
    await pt.boost(20); // おもいだせる わざが あるように
    await pt.inspect(19, 17, 'ごしんぼく');
    // にわしの まきもの（試練2 の あと）
    await go(pt, 'komorebi_house1');
    await pt.inspect(6, 3, 'にわし');
    await pt.expectFlag('gift_komorebi_tm08');
    await go(pt, 'komorebi');
    // わざの おもいだし
    await go(pt, 'komorebi_house2');
    await relearnFirst(pt, 5, 3);
    await go(pt, 'komorebi');
  });

  await pt.stage('route3_mine', async () => {
    await ensure(pt, 'trial2_done', { map: 'komorebi', x: 20, y: 4, flags: F3, badges: ['b1', 'b2'] });
    await pt.boost(32);
    await go(pt, 'route3');
    await pt.heal(); // とちゅうの こや（route3_hut）で やすむ かわり
    // ダブル（2 人組）。たたかえる モンスターが 1 体だけだと ことわられる（目が あっても 声を かけてこない）。
    // とちゅうの トレーナーに つかまらないよう 2 人の となりへ とんで たしかめ、もとの 場所へ もどる
    const back = await pt.pos();
    await pt.page.evaluate(() => window.__game.save.party.forEach((m, i) => { if (i > 0) m.hp = 0; }));
    await pt.setState({ map: 'route3', x: 21, y: 14, facing: 'left' });
    await pt.talk('trainer_route3_pair_2');
    await pt.expectFlag('trainer_route3_pair', false);
    await pt.heal();
    await pt.setState({ map: back.map, x: back.x, y: back.y, facing: back.facing });
    // 2 体 いれば しょうぶ（見つかって いなければ こちらから 話しかける）
    await pt.talk('trainer_route3_pair');
    await pt.expectFlag('trainer_route3_pair');
    await pt.heal();
    await go(pt, 'kaneyama_mine');
    await pt.heal();
    await go(pt, 'kaneyama_mine_b1');
    await pt.heal();
    await pt.inspect(24, 3, 'こはくのかせき');
    await pt.inspect(17, 8, 'つきあかりいし');
    await pt.boost(35);
    await pt.talk('mine_boss');
    await pt.expectFlag('mine_event_done');
    await pt.expectFlag('got_rune_shard');
    await pt.shot('mine_after');
    await pt.boost(37); // でぐちの まえの マサル（トロッコン）に そなえる
    await arrive(pt, 36, 4);
    await go(pt, 'kaneyama_mine');
    await go(pt, 'kaneyama');
    await pt.summary();
  });

  await pt.stage('fossils', async () => {
    await ensure(pt, 'mine_event_done', { map: 'kaneyama', x: 30, y: 9, flags: [...F4, 'item_kaneyama_mine_b1_1'], badges: ['b1', 'b2'], items: { rune_shard: 1, old_amber: 1 } });
    await go(pt, 'kaneyama_lab');
    await pt.inspect(4, 3, 'かせきはかせ（こはく）');
    await go(pt, 'kaneyama');
    await go(pt, 'kaneyama_house2');
    await pt.inspect(5, 3, 'こうふ（うずまきのかせき）');
    await pt.expectFlag('gift_kaneyama_shell');
    await go(pt, 'kaneyama');
    await go(pt, 'kaneyama_lab');
    await pt.inspect(4, 3, 'かせきはかせ（うずまき）');
    await go(pt, 'kaneyama');
    const s = await pt.summary();
    for (const sp of ['kohakubane', 'gaikouo']) {
      if (!s.party.some((p) => p.startsWith(sp))) throw new Error(`${sp} が 手持ちに いない`);
    }
    await closed(pt, 'route4'); // ひがしの らくばんは 試練3 の あと
  });

  await pt.stage('trial3', async () => {
    await ensure(pt, 'mine_event_done', {
      map: 'kaneyama', x: 19, y: 10, flags: F4, badges: ['b1', 'b2'],
      party: [['hiitachi', 26], ['tsumujidori', 26], ['moguta', 26], ['gaikouo', 26], ['kohakubane', 26]],
    });
    await pt.boost(38);
    await go(pt, 'trial3');
    await pt.inspect(9, 17, 'いしきり（つるはし）');
    await pt.expectFlag('trial3_pickaxe');
    await pt.inspect(4, 14, 'ひびの いわ 1');
    await pt.expectFlag('trial3_rock_1');
    await pt.heal();
    await pt.inspect(19, 8, 'ひびの いわ 2');
    await pt.expectFlag('trial3_rock_2');
    await pt.heal();
    await pt.inspect(11, 4, 'ひびの いわ 3');
    await pt.expectFlag('trial3_rock_3');
    await pt.boost(44);
    await pt.shot('trial3_top');
    await pt.talk('tetsuji');
    await pt.expectFlag('trial3_done');
    await go(pt, 'kaneyama');
  });

  await pt.stage('to_route4', async () => {
    await ensure(pt, 'trial3_done', { map: 'kaneyama', x: 30, y: 16, flags: [...F4, 'trial3_done'], badges: ['b1', 'b2', 'b3'] });
    await arrive(pt, 34, 15);
    await pt.shot('kaneyama_east_open');
    await go(pt, 'route4');
    await pt.expectMap('route4');
  });
}
