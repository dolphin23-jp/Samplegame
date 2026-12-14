/**
 * 通しプレイ クリア後: うつろいの いせき（src/world/mihate/utsuroi/・src/game/utsuroi.ts）。
 * うつろいじまの ふなつき → いせきもり・こうかんや・きろくの いた → うけつけ（せつめい）
 * → もちこみ（きょうの いせき・4 匹を えらぶ）: ちか1〜4 → レポートを かいて タイトル → つづきから（おなじ 階・おなじ 形）
 *   → ちか5（休みの 部屋: いずみ）→ ちか6〜9 → ちか10 の 主を しずめて いずみ → そとへ でる いし → きろく（10・称号）
 * → げんちちょうたつ（うつろう いせき・かりた 1 匹）: ちか1 で つかまえる → ちか5（休みの 部屋）→ ちか7 で まける
 *   → うつろいじまへ（ほんものの 手持ちが もどる・かけらは 半分）→ きろくの いた → こうかんや で かえる。
 * start は 書かない（window.__devMihate({ area: 'utsuroi' }) で クリアした あとの セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, pos, sleep, press, settle } = pt;

  /** いまの 階の 形（src/world/mihate/utsuroi/floor.ts の resolveFloor） */
  const floor = () => page.evaluate(async () => {
    const { resolveFloor } = await import(/* @vite-ignore */ `${location.pathname}src/world/mihate/utsuroi/floor.ts`);
    const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
    const r = resolveFloor(f.map.def.id);
    if (!r) return null;
    const p = r.plan;
    return { id: f.map.def.id, floor: p.floor, kind: p.kind, w: p.w, h: p.h, start: p.start, stairs: p.stairs, master: p.master, spring: p.spring, exit: p.exit, box: p.box, trainers: p.trainers.length, dark: p.dark };
  });
  const ut = () => page.evaluate(() => {
    const s = window.__game.save;
    const u = s.utsuroi;
    return {
      shards: u?.shards ?? 0, records: u?.records ?? null, daily: u?.daily ?? null, titles: u?.titles ?? [], title: s.title ?? null,
      run: u?.run ? { rule: u.run.rule, mode: u.run.mode, floor: u.run.floor, shards: u.run.shards, finds: u.run.finds } : null,
      party: s.party.map((m) => `${m.species}:${m.level}`), boxes: s.boxes.reduce((n, b) => n + b.length, 0), bag: Object.keys(s.bag).length,
    };
  });
  /** かいだんを おりる（主の 階は 主を しずめてから） */
  const down = async (shotName) => {
    const f = await floor();
    if (!f) throw new Error('いせきの 階に いない');
    if (f.master && !(await pt.flags()).ut_master) {
      await pt.talk('ut_master');
      await pt.expectFlag('ut_master');
      await shot(`master_beaten_${f.floor}`);
    }
    await pt.walk(f.stairs.x, f.stairs.y);
    const g = await floor();
    if (!g || g.floor !== f.floor + 1) throw new Error(`おりられなかった（${JSON.stringify(g)}）`);
    const p = await pos();
    if (p.x !== g.start.x || p.y !== g.start.y) throw new Error(`着く 場所が ちがう ${p.x},${p.y} / ${JSON.stringify(g.start)}`);
    log(`  [floor] ちか${g.floor} ${g.kind} ${g.w}x${g.h} trainers ${g.trainers}${g.dark ? ' dark' : ''}`);
    if (shotName) { await sleep(400); await shot(shotName); }
    return g;
  };

  // はいる ときの たしかめ（レポートを かく）は はい
  pt.choose(/はいりますか/, 'はい');
  pt.choose(/どちらの いせきに/, () => (mode === 'daily' ? 'きょうの いせき（ひがわり）' : 'うつろう いせき（まいかい かわる）'));
  pt.choose(/ルールは どうする/, () => (rule === 'motikomi' ? 'もちこみ（3〜6ひき）' : 'げんちちょうたつ（かりた 1ぴき）'));
  pt.choose(/なんびき つれて/, '4ひき');
  pt.shotChoice(/ルールは どうする/, 'rule_choice');
  pt.shotChoice(/どの こを かりる/, 'rental_choice');
  let mode = 'daily';
  let rule = 'motikomi';
  let desk = 'enter';
  pt.choose(/^どうする？/, () => {
    if (desk === 'explain') { desk = 'quit'; return 'せつめいを きく'; }
    return desk === 'quit' ? 'やめる' : 'いせきに はいる';
  });
  pt.choose(/いせきを でますか/, 'はい');
  // こうかんや: さいしょは いちばん やすい もの、つぎは やめる
  let bought = 0;
  pt.choose(/どれと こうかん/, (_q, options) => {
    if (bought++ > 0) return options[options.length - 1];
    const price = (o) => Number(/(\d+)こ$/.exec(o)?.[1] ?? 1e9);
    return [...options].sort((a, b) => price(a) - price(b))[0];
  });
  pt.shotChoice(/どれと こうかん/, 'exchange_list');

  // 4 匹を えらぶ（バトル施設と おなじ 画面）
  let teamShot = false;
  pt.handle('TeamSelectScene', async () => {
    const st = await page.evaluate(() => {
      const t = window.__game.scenes.top;
      return { cursor: t.cursor, size: t.rules.teamSize, picked: [...t.picked], issues: t.party.map((_, i) => t.issue(i)) };
    });
    if (!teamShot) { teamShot = true; await sleep(300); await shot('team_select'); }
    if (st.picked.length >= st.size) { log(`  [team] ${st.picked.join(',')}`); await press('z', 300); return; }
    const want = st.issues.findIndex((x, i) => x === null && !st.picked.includes(i));
    if (want < 0) throw new Error(`えらべる 枠が ない（${JSON.stringify(st)}）`);
    const c = st.cursor;
    if (c === want) { await press('z', 150); return; }
    const [cr, cc, wr, wc] = [Math.floor(c / 2), c % 2, Math.floor(want / 2), want % 2];
    if (c >= 6) await press('ArrowUp', 80);
    else if (cr < wr) await press('ArrowDown', 80);
    else if (cr > wr) await press('ArrowUp', 80);
    else await press(cc < wc ? 'ArrowRight' : 'ArrowLeft', 80);
  });

  let real = null;

  await pt.stage('うつろいじま', async () => {
    await pt.devMihate({ area: 'utsuroi' });
    await page.evaluate(() => window.__game.debug.freeze(true));
    await pt.time(10);
    await pt.weather('clear');
    await sleep(500);
    await shot('isle_dock');
    real = await ut();
    log(`  [real] ${real.party.join(', ')} / box ${real.boxes} / bag ${real.bag}`);
    await pt.talk('ut_guide');
    await pt.talk('ut_trader');
    await pt.inspect(15, 10, 'きろくの いた');
    await pt.walk(12, 12);
    await shot('isle_gate');
    desk = 'explain';
    await pt.talk('ut_desk');
  });

  await pt.stage('もちこみ: ちか1〜4', async () => {
    mode = 'daily';
    rule = 'motikomi';
    desk = 'enter';
    await pt.talk('ut_desk');
    const u = await ut();
    if (!u.run || u.run.rule !== 'motikomi' || u.run.floor !== 1) throw new Error(`はいれなかった ${JSON.stringify(u.run)}`);
    if (!u.party.every((x) => x.endsWith(':50')) || u.party.length !== 4) throw new Error(`レベル 50 の 4 匹 でない ${u.party}`);
    if (u.boxes !== 0) throw new Error('ボックスが からでない');
    const f = await floor();
    log(`  [floor] ちか1 ${f.kind} ${f.w}x${f.h} trainers ${f.trainers}`);
    await sleep(400);
    await shot('floor1');
    // 流れを みるので きたえて おく（しらべびとも 主も たおせるように）。野生は ちか1 だけ
    await pt.boost(70);
    await down('floor2');
    await page.evaluate(() => { window.__game.save.repel = 99999; });
    await down();
    await down('floor4');
  });

  let before = null;
  await pt.stage('レポート → つづきから', async () => {
    before = { f: await floor(), p: await pos(), u: await ut() };
    // 階に ついた ときに レポートは かいて ある。いちど タイトルへ もどって つづきから
    await page.evaluate(async () => {
      const g = window.__game;
      const { TitleScene } = await import(/* @vite-ignore */ `${location.pathname}src/scenes/title.ts`);
      g.audio.stopBgm(0.2);
      g.scenes.reset(new TitleScene(g));
    });
    await sleep(800);
    await pt.titleContinue();
    await settle();
    const f = await floor();
    const p = await pos();
    const u = await ut();
    if (!f || f.id !== before.f.id || p.x !== before.f.start.x || p.y !== before.f.start.y) throw new Error(`つづきが ちがう ${JSON.stringify({ f, p })}`);
    if (!u.run || u.run.floor !== 4 || u.run.shards !== before.u.run.shards) throw new Error(`探検が つづかない ${JSON.stringify(u.run)}`);
    log(`  [resume] ${f.id} (${p.x},${p.y}) かけら ${u.run.shards}`);
    await sleep(400);
    await shot('resume_floor4');
    await page.evaluate(() => { window.__game.save.repel = 99999; });
  });

  await pt.stage('もちこみ: ちか5（休みの 部屋）', async () => {
    const f = await down('rest_floor5');
    if (f.kind !== 'rest') throw new Error('ちか5 が 休みの 部屋で ない');
    await page.evaluate(() => { for (const m of window.__game.save.party) m.hp = 1; });
    await pt.inspect(f.spring.x, f.spring.y, 'いずみ');
    const hp = await page.evaluate(() => window.__game.save.party.every((m) => m.hp > 1));
    if (!hp) throw new Error('いずみで 回復しない');
    await shot('rest_spring');
  });

  await pt.stage('もちこみ: ちか6〜10（主）', async () => {
    await down('floor6');
    await down();
    await down();
    await down();
    const f = await down('master_floor10');
    if (f.kind !== 'master' || !f.master) throw new Error('ちか10 に 主が いない');
    await pt.approach('ut_master');
    await shot('master_before');
    await pt.talk('ut_master');
    await pt.expectFlag('ut_master');
    await sleep(400);
    await shot('master_beaten');
    await pt.inspect(f.spring.x, f.spring.y, 'いずみ');
    const u = await ut();
    log(`  [run] ちか${u.run.floor} かけら ${u.run.shards}`);
    await pt.inspect(f.exit.x, f.exit.y, 'そとへ でる いし');
    await pt.expectMap('utsuroi_isle');
    await sleep(400);
    await shot('exit_isle');
    const after = await ut();
    log(`  [after] かけら ${after.shards} / きろく ${JSON.stringify(after.records)} / きょう ${JSON.stringify(after.daily)} / 称号 ${after.titles}`);
    if (after.run) throw new Error('探検が おわって いない');
    if (after.records.motikomi.best !== 10) throw new Error(`きろくが 10 で ない ${after.records.motikomi.best}`);
    if (!after.titles.length) throw new Error('称号が ない');
    if (after.party.join() !== real.party.join() || after.boxes !== real.boxes) throw new Error(`手持ちが もどらない ${after.party}`);
    if (after.shards <= 0) throw new Error('かけらが ない');
  });

  await pt.stage('げんちちょうたつ: ちか1〜5', async () => {
    mode = 'free';
    rule = 'genchi';
    await pt.talk('ut_desk');
    const u = await ut();
    if (!u.run || u.run.rule !== 'genchi' || u.party.length !== 1 || !u.party[0].endsWith(':10')) throw new Error(`かりられない ${JSON.stringify(u)}`);
    await sleep(400);
    await shot('genchi_floor1');
    // つかまえた ことに する（ちか1 の 野生を 1 匹 手持ちに）
    await page.evaluate(async () => {
      const { createMonster } = await import(/* @vite-ignore */ `${location.pathname}src/game/monster.ts`);
      const g = window.__game;
      const f = g.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
      const e = f.map.def.encounters.grass[0];
      g.save.party.push(createMonster(e.species, e.min));
    });
    await pt.boost(40);
    await page.evaluate(() => { window.__game.save.repel = 99999; });
    await down();
    await down();
    await down();
    const f = await down('genchi_rest5');
    if (!f.box) throw new Error('げんちの 休みの 部屋に あずけいしが ない');
  });

  await pt.stage('げんちちょうたつ: ちか7 で まける', async () => {
    await down();
    await down('genchi_floor7');
    const shardsBefore = (await ut()).run.shards;
    const kept0 = (await ut()).shards;
    // つよい 野生で まける（手持ちを ひんし すんぜんに して）
    await page.evaluate(() => { for (const m of window.__game.save.party) { m.hp = 1; m.level = Math.min(m.level, 40); } });
    await page.evaluate(() => {
      const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
      void f.runner.run((s) => s.wild('oboromusha', 90, { noRun: true }));
    });
    await sleep(500);
    await settle();
    await pt.expectMap('utsuroi_isle');
    await sleep(300);
    await shot('lose_isle');
    const after = await ut();
    log(`  [after] かけら ${after.shards}（${kept0} + ${shardsBefore} の 半分）/ きろく ${JSON.stringify(after.records)}`);
    if (after.run) throw new Error('探検が おわって いない');
    if (after.records.genchi.best !== 7) throw new Error(`げんちの きろくが 7 で ない ${after.records.genchi.best}`);
    if (after.shards !== kept0 + Math.ceil(shardsBefore / 2)) throw new Error(`かけらの 半分が ちがう ${after.shards}`);
    if (after.party.join() !== real.party.join() || after.boxes !== real.boxes) throw new Error(`手持ちが もどらない ${after.party}`);
    const p = await pos();
    log(`  [isle] (${p.x},${p.y})`);
  });

  await pt.stage('きろくの いた・こうかん', async () => {
    await pt.inspect(15, 10, 'きろくの いた');
    await shot('board_after');
    bought = 0;
    await pt.talk('ut_trader');
    const u = await ut();
    log(`  [shards] ${u.shards}`);
    desk = 'quit';
    await pt.talk('ut_desk');
  });
}
