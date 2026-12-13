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
  // ボスは 4〜5 匹 そろえて くるので こちらも 5 匹（3 章の はじめの チームに つながる）
  party: [['hiitachi', 24], ['tsumujidori', 22], ['kiraseki', 22], ['numapyon', 22], ['chikari', 21]],
  items: { capsule: 10, good_capsule: 5, drop_s: 5, drop_m: 5, cure_par: 2 },
  money: 5000,
};

/** 水ぎわ (x,y) を しらべて うしおボードに のる */
async function surf(pt, x, y) {
  await pt.inspect(x, y, `surf ${x},${y}`);
  const p = await pt.pos();
  if (!p.surfing) throw new Error(`surf: のれなかった (${p.x},${p.y})`);
}

/**
 * うしおボードで 水の上だけを とおって target（となりのマップ名、または [x,y] の水のマス）へ。
 * route() は なみのり中に 陸も とおれる と みなすので、島を よこぎって 上陸 → なみのりが とけて 止まってしまう。
 */
async function sea(pt, target) {
  const isMap = typeof target === 'string';
  for (let i = 0; i < 25; i++) {
    await pt.settle();
    const start = await pt.pos();
    if (isMap && start.map === target) break;
    if (!start.surfing) throw new Error(`sea ${target}: なみのり していない (${start.map} ${start.x},${start.y})`);
    const r = await pt.page.evaluate(([t]) => {
      const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
      const m = f.map;
      const p = f.player;
      const goals = new Map();
      if (typeof t === 'string') for (const [x, y, last] of window.__pt.exitsTo(t)) goals.set(y * m.w + x, last ?? null);
      else goals.set(t[1] * m.w + t[0], null);
      const water = (x, y) => '~w'.includes(m.def.rows[y][x]);
      const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      const prev = new Map([[p.y * m.w + p.x, null]]);
      const q = [[p.x, p.y]];
      while (q.length) {
        const [x, y] = q.shift();
        const k = y * m.w + x;
        if (goals.has(k)) {
          const dirs = [];
          let c = k;
          while (prev.get(c)) { const [pk, d] = prev.get(c); dirs.unshift(d); c = pk; }
          return { dirs, last: goals.get(k) };
        }
        for (const [d, [dx, dy]] of Object.entries(D)) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
          const nk = ny * m.w + nx;
          if (prev.has(nk) || !water(nx, ny) || f.blocked(nx, ny, p)) continue;
          prev.set(nk, [k, d]);
          q.push([nx, ny]);
        }
      }
      return null;
    }, [target]);
    if (!r) throw new Error(`sea ${target}: 水の 道が ない (${start.map} ${start.x},${start.y})`);
    let interrupted = false;
    for (const d of r.dirs) {
      await pt.step(d);
      const t = await pt.top();
      const p = await pt.pos();
      if (t.name !== 'FieldScene' || !p || p.map !== start.map || p.busy) { interrupted = true; break; }
    }
    if (interrupted) continue;
    const p = await pt.pos();
    if (!isMap) { if (p.x === target[0] && p.y === target[1]) return; continue; }
    if (r.last && p.map === start.map) await pt.step(r.last);
  }
  await pt.settle();
  const p = await pt.pos();
  if (isMap ? p.map !== target : p.x !== target[0] || p.y !== target[1]) throw new Error(`sea ${target}: たどりつけない (${p.map} ${p.x},${p.y})`);
  pt.log(`→ ${target} (${p.x},${p.y}) [sea]`);
  await pt.sleep(400);
  await pt.shot(target);
}

/** 1 マス歩く。キーが とりこぼされたら やりなおす（重いときに step が 空ぶりすることがある） */
async function step1(pt, d) {
  const b = await pt.pos();
  for (let i = 0; i < 4; i++) {
    await pt.step(d);
    const p = await pt.pos();
    const t = await pt.top();
    if (!p || t.name !== 'FieldScene' || p.map !== b.map || p.x !== b.x || p.y !== b.y || p.busy) return;
  }
}

/** きまった向きに 1 マスずつ（うずしお・トリガーを ねらって ふむとき） */
async function steps(pt, dirs) {
  for (const d of dirs.split(' ')) { await step1(pt, d); await pt.settle(); }
}

/** route（goals / adjOf）の ゴールに つくまで 歩く。空ぶりや じゃまが あれば 道を ひきなおす */
async function reach(pt, goals, adjOf, label) {
  for (let i = 0; i < 20; i++) {
    await pt.settle();
    const start = await pt.pos();
    const r = await pt.page.evaluate(([g, a]) => window.__pt.route(g, a), [goals, adjOf]);
    if (!r) throw new Error(`${label}: 道が ない（${JSON.stringify(start)}）`);
    if (!r.dirs.length) return r.last;
    for (const d of r.dirs) {
      await pt.step(d);
      const t = await pt.top();
      const p = await pt.pos();
      if (t.name !== 'FieldScene' || !p || p.map !== start.map || p.busy) break;
    }
    if ((await pt.pos()).map !== start.map) return null;
  }
  throw new Error(`${label}: たどりつけない`);
}

/**
 * (x,y) を しらべて 出る 選択肢で answer を えらぶ。
 * settle() は 選択肢で まず z を おす（文を出しきるため）が、文が もう出きっていると
 * その z で いちばん上が えらばれて しまうので、ここでは ready を まってから カーソルを うごかす。
 */
async function inspectChoose(pt, x, y, answer, label) {
  await pt.heal();
  const last = await reach(pt, [], [x, y], label);
  if (last) await pt.face(last);
  pt.log(`🔍 ${label}`);
  await pt.press('z', 200);
  for (let i = 0; i < 300; i++) {
    const t = await pt.top();
    if (t.name === 'ChoiceScene' && t.options) {
      await pt.page.waitForFunction(() => window.__game.scenes.top.ready === true, null, { timeout: 5000 });
      const want = t.options.indexOf(answer);
      if (want < 0) throw new Error(`${label}: 「${answer}」が ない（${t.options.join('/')}）`);
      for (let k = 0; k < 10; k++) {
        const c = (await pt.top()).cursor;
        if (c === want) break;
        await pt.press(c < want ? 'ArrowDown' : 'ArrowUp', 80);
      }
      pt.log(`  ? ${t.options.join('/')} → ${t.options[(await pt.top()).cursor]}`);
      await pt.press('z', 150);
      break;
    }
    if (t.name === 'MessageScene') await pt.press('z', 60); else await pt.sleep(50);
  }
  await pt.settle();
}

export default async function (pt) {
  // 流れを見るので、移動の まえには かならず 全回復（とちゅうの トレーナー戦で ぜんめつ しないように）。
  // walk / inspect / talk は さきに reach で きちんと となりまで 行ってから（空ぶり対策）
  const orig = { go: pt.go, walk: pt.walk, inspect: pt.inspect, talk: pt.talk };
  // 戦闘の「いれかえる/そのまま」は そのまま（pickChoice は 'いいえ' を さがすので 0 = いれかえる に なってしまう）
  pt.choose(/(?:)/, 'そのまま');
  pt.go = async (t, o) => {
    await pt.heal();
    const m = (await pt.pos()).map;
    try { return await orig.go(t, o); } catch (e) {
      if ((await pt.pos()).map !== m) throw e;
      pt.log(`  (retry go ${t})`);
      return orig.go(t, o);
    }
  };
  pt.walk = async (x, y) => {
    await pt.heal();
    await reach(pt, [[x, y]], undefined, `walk ${x},${y}`);
    const p = await pt.pos();
    if (p.x !== x || p.y !== y) await orig.walk(x, y);
  };
  pt.inspect = async (x, y, label) => {
    await pt.heal();
    await reach(pt, [], [x, y], `inspect ${label ?? `${x},${y}`}`);
    return orig.inspect(x, y, label);
  };
  pt.talk = async (id) => {
    await pt.heal();
    const a = await pt.page.evaluate((i) => window.__pt.actor(i), id);
    if (a) await reach(pt, [], [a.x, a.y], `talk ${id}`);
    return orig.talk(id);
  };

  await pt.stage('setup', async () => {
    // 1 章で えらんだ相棒の番号（ホクチ = 1）。ライバルは みずの ナミハシ（rival2_b）を使うはず
    await pt.page.evaluate(() => { window.__game.save.vars.starter = 1; });
    await pt.summary();
  });

  await pt.stage('route4', async () => {
    await pt.boost(48);
    await pt.walk(28, 10); // はしを わたりきると カイが まっている
    await pt.expectFlag('rival2_done');
    await pt.expectFlag('trainer_rival2_b');
    await pt.shot('route4_after_rival');
    await pt.heal(); // ライバルの あと くすりで 回復する かわり（この先 3 人と 続けて 戦う）
    await pt.go('minato');
  });

  await pt.stage('minato_raika', async () => {
    await pt.talk('raika');
    await pt.expectFlag('minato_met_raika');
  });

  await pt.stage('warehouse', async () => {
    await pt.boost(52);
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
    await pt.go('trial4');
    await pt.walk(17, 13); // スイッチ 1
    await pt.expectFlag('t4_sw');
    await pt.walk(4, 10);
    await pt.walk(17, 9); // スイッチ 2
    await pt.expectFlag('t4_sw', false);
    await pt.boost(56);
    await pt.inspect(9, 3, 'raika');
    await pt.expectFlag('trial4_done');
    await pt.expectFlag('got_tide_board');
    await pt.go('minato');
  });

  await pt.stage('sea_route5', async () => {
    await pt.walk(9, 31);
    await surf(pt, 9, 32);
    await sea(pt, 'sea_route5');
    await pt.boost(56);
    await sea(pt, 'shiosai');
  });

  await pt.stage('shimakujira', async () => {
    await pt.walk(9, 15);
    await surf(pt, 8, 15);
    await sea(pt, 'sea_route5');
    await sea(pt, [33, 35]);
    await pt.boost(60);
    await pt.inspect(34, 35, 'shimakujira');
    await pt.expectFlag('sym_shimakujira');
    await sea(pt, 'shiosai');
  });

  await pt.stage('shiosai', async () => {
    await pt.inspect(19, 5, 'oldman (rough waves)');
    await pt.walk(20, 5);
    await surf(pt, 20, 4);
    await steps(pt, 'up up'); // あらなみ（もどされる）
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
    await steps(pt, 'up'); // うずしお A2 → C
    let p = await pt.pos();
    if (p.x !== 19 || p.y !== 9) throw new Error(`うずしお A2 の いきさきが ちがう (${p.x},${p.y})`);
    await steps(pt, 'down left left left left left'); // うずしお C1 → D
    p = await pt.pos();
    if (p.x !== 13 || p.y !== 6) throw new Error(`うずしお C1 の いきさきが ちがう (${p.x},${p.y})`);
    await pt.boost(62);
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
    await sea(pt, 'sea_route6');
    await pt.boost(62);
    await sea(pt, 'homura');
  });

  await pt.stage('homura', async () => {
    await pt.talk('kagari');
    await pt.expectFlag('homura_met_kagari');
    const boat = await pt.page.evaluate(() => window.__pt.actor('boatman'));
    if (!boat?.visible) throw new Error('ふなのりが いない（試練6の まえは みずみちを ふさぐはず）');
  });

  await pt.stage('volcano_base', async () => {
    await pt.go('volcano_base_1f');
    await pt.inspect(12, 9, 'memo');
    await inspectChoose(pt, 23, 8, 'あおい うみ', 'password panel (wrong)');
    await pt.expectFlag('base_gate_open', false);
    await inspectChoose(pt, 23, 8, 'あかい つき', 'password panel');
    await pt.expectFlag('base_gate_open');
    await pt.go('volcano_base_2f');
    await pt.boost(70);
    await pt.walk(15, 8);
    await steps(pt, 'down'); // シグレ（イベント）
    await pt.expectFlag('trainer_shigure1');
    await pt.expectFlag('volcano_base_cleared');
    await pt.shot('base_cleared');
    await pt.boost(68);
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
    await pt.boost(74);
    await pt.inspect(11, 2, 'kagari');
    await pt.expectFlag('trial6_done');
    await pt.go('homura');
    await pt.go('homura_smithy');
    await pt.inspect(3, 3, 'apprentice');
    await pt.expectFlag('gift_homura_smithy');
    await pt.go('homura');
  });

  await pt.stage('yukimi', async () => {
    await pt.walk(7, 20);
    await surf(pt, 6, 20);
    await sea(pt, 'sea_route6');
    await sea(pt, 'yukimi');
    await pt.boost(74);
    await pt.go('yukimi_cave');
    await pt.inspect(2, 5, 'ice_stone');
    await pt.inspect(27, 19, 'old_wing');
    await pt.expectFlag('item_yukimi_cave_1');
    await pt.expectFlag('item_yukimi_cave_2');
    await pt.boost(74);
    await pt.inspect(26, 16, 'fubukimashira');
    await pt.expectFlag('sym_fubukimashira');
    await pt.walk(25, 1);
    await steps(pt, 'up'); // がけの うえへ
    await pt.expectMap('yukimi');
    await pt.shot('yukimi_plateau');
    await pt.boost(76);
    await pt.inspect(30, 5, 'ginsetsu');
    await pt.expectFlag('sym_ginsetsu');
    await pt.walk(28, 10); // だんさを とびおりて むらへ
  });

  await pt.stage('to_sea_route7', async () => {
    await pt.walk(20, 28);
    await surf(pt, 20, 29);
    await sea(pt, 'sea_route6');
    await sea(pt, 'homura');
    const boat = await pt.page.evaluate(() => window.__pt.actor('boatman'));
    if (boat?.visible) throw new Error('ふなのりが まだ みずみちを ふさいでいる');
    await sea(pt, 'sea_route7');
    await pt.expectMap('sea_route7');
  });
}
