#!/usr/bin/env node
/**
 * つれあるき（手持ちの先頭が うしろを ついて歩く）の 目視確認（開発用）。iPad Pro 11 の よこむきを まねた ブラウザで、
 * さとやまの むら・1ばんどうろ を 歩かせて 画面を 撮り、つれあるきの 場所も 確かめる。
 *   村を歩く → 家に入る（ワープ直後は かくれる → 1 歩で出る）→ 家を出る → 段差を とびおりる（つれあるきも とぶ）
 *   → なみのり（かくれる）→ 陸に上がる（1 歩で出る）→ 話しかける（A・タップ）→ 草むら → 大きさの ちがう 種族
 *   → せっていで OFF
 *
 * 使い方: node tools/dev/followshot.mjs [--out DIR] [--headed]
 *   DIR/NN_*.png は 画面（CSS px）、DIR/zoom/ は 主人公のまわり（ゲームの 160×120 を iPad の 本当の 画素で。重なり・ドットの確認）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'tmp/followshot';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'zoom'), { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5700, strictPort: false, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: !argv.includes('--headed') });
const context = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });
const checks = [];
const check = (name, ok, extra = '') => { checks.push({ name, ok }); console.log(`${ok ? 'OK  ' : 'NG  '} ${name}${extra ? ` (${extra})` : ''}`); };

let n = 0;
/** 画面と、主人公のまわりを撮る */
async function shot(name) {
  const file = path.join(out, `${String(++n).padStart(2, '0')}_${name}.png`);
  await page.screenshot({ path: file, scale: 'css' });
  const clip = await page.evaluate(() => {
    const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
    const b = document.querySelector('canvas#screen').getBoundingClientRect();
    const p = f.player;
    const { ox, oy } = f.touch.origin();
    const cx = Math.max(80, Math.min(560, p.x * 32 + ox + 16));
    const cy = Math.max(60, Math.min(300, p.y * 32 + oy));
    const k = b.width / 640;
    return { x: b.left + (cx - 80) * k, y: b.top + (cy - 60) * k, width: 160 * k, height: 120 * k };
  });
  await page.screenshot({ path: path.join(out, 'zoom', `${String(n).padStart(2, '0')}_${name}.png`), clip, scale: 'device' });
  console.log(`  [shot] ${file}`);
}

/**
 * 歩きの コマ送り: ゲームを 止めて 1 フレームずつ すすめ、主人公のまわり（ゲームの 96×80）を 3 倍で 横に ならべる。
 * dirs を 順に 歩かせ、every フレームごとに 撮る（dirs が 空なら 止まったまま 64 フレーム）。
 */
async function strip(name, dirs, every = 2, run = false) {
  const png = await page.evaluate(async ([dirs, every, run]) => {
    const f = window.__game.scenes.top;
    const update = f.update;
    f.update = () => undefined; // ふだんの ループでは 進めない
    const cells = [];
    const z = 3;
    const cw = 96, ch = 80;
    const c = document.createElement('canvas');
    c.width = 640; c.height = 360;
    const g = c.getContext('2d');
    try {
      for (const d of dirs.length ? dirs : [null]) {
        f.player.speed = run ? 4 : 2;
        if (d) f.tryMove(d);
        const more = (i) => (d ? i === 0 || f.player.progress > 0 || f.follow.fromX !== f.follow.x || f.follow.fromY !== f.follow.y : i < 64);
        for (let i = 0; i < 64 && more(i); i++) {
          if (i % every === 0) {
            f.render(g);
            const { ox, oy } = f.touch.origin();
            const p = f.player;
            const cx = Math.max(cw / 2, Math.min(640 - cw / 2, p.x * 32 + ox + 16));
            const cy = Math.max(ch / 2, Math.min(360 - ch / 2, p.y * 32 + oy + 8));
            const cell = document.createElement('canvas');
            cell.width = cw * z; cell.height = ch * z;
            const cg = cell.getContext('2d');
            cg.imageSmoothingEnabled = false;
            cg.drawImage(c, cx - cw / 2, cy - ch / 2, cw, ch, 0, 0, cw * z, ch * z);
            cells.push(cell);
          }
          update.call(f);
          window.__game.frame++;
        }
      }
    } finally {
      f.update = update;
    }
    const out = document.createElement('canvas');
    const cols = Math.min(8, cells.length);
    out.width = cols * cells[0].width;
    out.height = Math.ceil(cells.length / cols) * cells[0].height;
    const og = out.getContext('2d');
    cells.forEach((cell, i) => og.drawImage(cell, (i % cols) * cell.width, Math.floor(i / cols) * cell.height));
    return out.toDataURL('image/png').split(',')[1];
  }, [dirs, every, run]);
  const file = path.join(out, `${String(++n).padStart(2, '0')}_${name}.png`);
  fs.writeFileSync(file, Buffer.from(png, 'base64'));
  console.log(`  [strip] ${file}`);
}

/** フレームを待つ */
const frames = (k) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
/** フィールドが 自由に うごけるまで */
async function idle(limit = 600) {
  for (let i = 0; i < limit; i++) {
    const ok = await page.evaluate(() => {
      const f = window.__game.scenes.top;
      return f.constructor.name === 'FieldScene' && !f.busy && !f.runner.running && !f.loading && f.fade === 0 && f.player.progress === 0;
    });
    if (ok) return true;
    await frames(2);
  }
  return false;
}
/** 主人公を 1 歩（run なら 走る）。動き出した直後に 戻る */
const go = (d, run = false) => page.evaluate(([d, run]) => {
  const f = window.__game.scenes.top;
  f.player.speed = run ? 4 : 2;
  f.tryMove(d);
}, [d, run]);
async function walk(dirs, run = false) {
  for (const d of dirs) { await idle(); await go(d, run); await frames(2); }
  await idle();
}
const state = () => page.evaluate(() => {
  const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
  const p = f.player;
  const fo = f.follow;
  return { map: f.map.id, p: { x: p.x, y: p.y, facing: p.facing }, f: { x: fo.x, y: fo.y, hidden: fo.hidden, jump: fo.jump, fromX: fo.fromX, fromY: fo.fromY }, surfing: f.surfing, top: window.__game.scenes.top.constructor.name };
});
/** マップを 読みこんで 主人公を 置く */
const load = (map, x, y, facing) => page.evaluate(async ([map, x, y, facing]) => {
  const f = window.__game.scenes.top;
  await f.loadMap(map, x, y, facing);
  f.banner = null;
}, [map, x, y, facing]);
const setLead = (species, level = 20, extra = {}) => page.evaluate(async ([species, level, extra]) => {
  const base = new URL(document.baseURI).pathname;
  const { createMonster } = await import(`${base}src/game/monster.ts`);
  const g = window.__game;
  const m = Object.assign(createMonster(species, level), extra);
  g.save.party.unshift(m);
  if (g.save.party.length > 6) g.save.party.pop();
}, [species, level, extra]);

try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { FieldScene } = await import(`${base}src/overworld/field.ts`);
    const { createMonster } = await import(`${base}src/game/monster.ts`);
    const g = window.__game;
    for (const fl of ['intro_done', 'got_starter', 'kai_left_lab']) g.save.flags[fl] = true;
    g.save.started = true;
    g.save.party = [createMonster('hokuchi', 12), createMonster('watabo', 8)];
    g.save.party[0].friendship = 160;
    g.save.bag.tide_board = 1;
    g.save.settings.touchControls = 'touch';
    Object.assign(g.save.player, { map: 'satoyama', x: 12, y: 10, facing: 'right' });
    const f = new FieldScene(g);
    g.scenes.reset(f);
  });
  await idle();
  await page.evaluate(() => { window.__game.scenes.top.banner = null; });

  // ---------------- 村を 歩く
  let s = await state();
  check('マップに入ると 主人公の うしろに 立つ', !s.f.hidden && s.f.x === s.p.x - 1 && s.f.y === s.p.y, JSON.stringify(s.f));
  await shot('town_start');
  await walk(['right', 'right', 'right']);
  s = await state();
  check('歩くと 1 マス うしろを ついてくる', !s.f.hidden && s.f.x === s.p.x - 1 && s.f.y === s.p.y, `${JSON.stringify(s.p)} ${JSON.stringify(s.f)}`);
  await shot('town_walk_right');
  await walk(['down', 'down']);
  await shot('town_walk_down');
  // 歩いている 途中
  await go('left', true);
  await frames(4);
  await shot('town_run_midstep');
  await idle();
  s = await state();
  check('走っても 同時に 着く', !s.f.hidden && Math.abs(s.f.x - s.p.x) + Math.abs(s.f.y - s.p.y) === 1, `${JSON.stringify(s.p)} ${JSON.stringify(s.f)}`);
  // 入れかわり: うしろへ 歩く
  const before = await state();
  await walk(['right']);
  s = await state();
  check('つれあるきの マスへ 歩くと 入れかわる', s.p.x === before.f.x && s.p.y === before.f.y && s.f.x === before.p.x && s.f.y === before.p.y, `${JSON.stringify(s.p)} ${JSON.stringify(s.f)}`);
  await walk(['up']);
  await shot('town_face_up');
  await strip('walk_frames', ['left', 'left'], 2);
  await idle();
  await strip('run_frames', ['down', 'right'], 1, true);
  await idle();
  await strip('idle_frames', [], 8);
  await idle();
  await walk(['right', 'up']);

  // ---------------- 話しかける（A）
  await idle();
  s = await state();
  await page.evaluate(([fx, fy]) => {
    const f = window.__game.scenes.top;
    const p = f.player;
    p.facing = fx < p.x ? 'left' : fx > p.x ? 'right' : fy < p.y ? 'up' : 'down';
  }, [s.f.x, s.f.y]);
  await page.keyboard.press('z');
  await frames(14);
  await shot('talk_emote');
  await frames(40);
  await page.evaluate(() => { const t = window.__game.scenes.top; if (t.constructor.name === 'MessageScene' && t.skip) t.skip(); });
  await frames(30);
  s = await state();
  check('A で 話しかけると メッセージが出る', s.top === 'MessageScene', s.top);
  await shot('talk_message');
  for (let i = 0; i < 6 && (await state()).top !== 'FieldScene'; i++) { await page.keyboard.press('z'); await frames(20); }
  await idle();

  // ---------------- タップで 話しかける
  const tapPt = await page.evaluate(() => {
    const f = window.__game.scenes.top;
    const fo = f.follow;
    const { ox, oy } = f.touch.origin();
    return { x: fo.x * 32 + ox + 16, y: fo.y * 32 + oy + 30 - 8 };
  });
  const client = await page.evaluate(([x, y]) => {
    const b = document.querySelector('canvas#screen').getBoundingClientRect();
    return { x: b.left + (x / 640) * b.width, y: b.top + (y / 360) * b.height };
  }, [tapPt.x, tapPt.y]);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: client.x, y: client.y, id: 1 }] });
  await page.waitForTimeout(60);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await frames(50);
  s = await state();
  check('タップで 話しかけられる', s.top === 'MessageScene', s.top);
  for (let i = 0; i < 6 && (await state()).top !== 'FieldScene'; i++) { await page.keyboard.press('z'); await frames(20); }
  await idle();

  // ---------------- 家に入る（ワープ）
  await load('satoyama', 7, 9, 'up');
  await idle();
  // 赤い家（x5,y4・扉は 下の段の まんなか）へ: 扉の 1 つ下まで 来て 上へ
  const door = await page.evaluate(() => {
    const f = window.__game.scenes.top;
    for (let y = 0; y < f.map.h; y++) for (let x = 0; x < f.map.w; x++) { const w = f.warpAt(x, y); if (w && w.to === 'home_1f') return { x, y }; }
    return null;
  });
  await load('satoyama', door.x, door.y + 2, 'up');
  await idle();
  await walk(['up']);
  await go('up');
  for (let i = 0; i < 200 && (await state()).map !== 'home_1f'; i++) await frames(2);
  await idle();
  s = await state();
  check('ワープの 直後は 足もとに かくれる（うしろは 外）', s.map === 'home_1f' && s.f.hidden, JSON.stringify(s.f));
  await shot('warp_inside_hidden');
  await walk(['up']);
  s = await state();
  check('1 歩で 出てくる', !s.f.hidden && s.f.x === s.p.x && s.f.y === s.p.y + 1, `${JSON.stringify(s.p)} ${JSON.stringify(s.f)}`);
  await frames(16);
  await shot('warp_inside_after_step');
  await walk(['left', 'left']);
  await shot('indoor_walk');
  // 家を出る
  await walk(['right', 'right']);
  await go('down'); // 出口の マットへ 下りると 外へ
  for (let i = 0; i < 200 && (await state()).map !== 'satoyama'; i++) await frames(2);
  await idle();
  s = await state();
  check('家を出た 直後も かくれる（うしろは 家）', s.map === 'satoyama' && s.f.hidden, JSON.stringify(s.f));
  await walk(['down']);
  await frames(16);
  await shot('warp_outside_after_step');

  // ---------------- 段差
  await load('satoyama', 12, 19, 'down');
  await idle();
  await walk(['down']);
  await go('down'); // (12,20) → 段差を とびおりて (12,22)
  await frames(10);
  await shot('ledge_player_jump');
  await idle();
  await go('down');
  await frames(5);
  s = await state();
  check('段差の あとは つれあるきも とぶ', s.f.jump && s.f.fromY === 20 && s.f.y === 22, JSON.stringify(s.f));
  await shot('ledge_follower_jump');
  await idle();

  // ---------------- なみのり
  await load('satoyama', 9, 20, 'left');
  await idle();
  await walk(['left']);
  await shot('shore');
  await page.evaluate(() => {
    const f = window.__game.scenes.top;
    void f.runner.run(async () => { f.surfing = true; await f.moveActor('player', 'l'); });
  });
  await frames(30);
  await idle();
  s = await state();
  check('なみのり中は かくれる', s.surfing && s.f.hidden, JSON.stringify(s.f));
  await walk(['left', 'down']);
  await shot('surfing_hidden');
  await walk(['right', 'up', 'right']);
  s = await state();
  check('陸に 上がった 1 歩目は まだ かくれている', !s.surfing && s.f.hidden, `${JSON.stringify(s.p)} ${JSON.stringify(s.f)}`);
  await walk(['right']);
  s = await state();
  check('次の 1 歩で 陸に 出てくる', !s.f.hidden && s.f.x === s.p.x - 1, `${JSON.stringify(s.p)} ${JSON.stringify(s.f)}`);
  await frames(16);
  await shot('landed_reappear');

  // ---------------- 草むら（1ばんどうろ）
  await load('route1', 22, 13, 'down');
  await idle();
  await page.evaluate(() => { window.__game.scenes.top.banner = null; window.__game.save.repel = 999; });
  await walk(['down', 'down', 'left']);
  await frames(20);
  await shot('route_tall_grass');

  // ---------------- 大きさの ちがう 種族
  for (const sp of ['ponha', 'bakedanu', 'oobake', 'enzan', 'shimakujira', 'amakakeru', 'hiitachi']) {
    await setLead(sp);
    await load('route1', 16, 30, 'right');
    await idle();
    await page.evaluate(() => { window.__game.scenes.top.banner = null; });
    await walk(['right', 'down']);
    await frames(12);
    await shot(`size_${sp}`);
  }

  // ---------------- 先頭が たおれたら 次の 1 匹
  await page.evaluate(() => { window.__game.save.party[0].hp = 0; });
  await frames(20);
  s = await page.evaluate(() => window.__game.scenes.top.followerLead()?.species);
  check('先頭が たおれたら 次の 1 匹が つれあるき', s === 'hiitachi' ? false : !!s, s);
  await shot('lead_fainted');

  // ---------------- せってい OFF
  await page.evaluate(() => { window.__game.save.settings.follower = false; });
  await frames(20);
  await shot('setting_off');
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { SettingsScene } = await import(`${base}src/ui/startMenu.ts`);
    const g = window.__game;
    const s = new SettingsScene(g, g.scenes.top);
    s.page = 1; // あそび（つれあるき）
    g.scenes.push(s);
  });
  for (let i = 0; i < 2; i++) { await frames(6); await page.keyboard.press('ArrowUp'); }
  await frames(6);
  await shot('settings_menu');
} catch (e) {
  console.error(e);
  check('最後まで うごいた', false, String(e));
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + errors.slice(0, 20).join('\n'));
  const ng = checks.filter((c) => !c.ok).length;
  console.log(`\n${checks.length - ng}/${checks.length} OK → ${out}`);
  await browser.close();
  await server.close();
  process.exit(ng || errors.length ? 1 : 0);
}
