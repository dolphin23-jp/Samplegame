#!/usr/bin/env node
/**
 * のりくら（ライド）と 調査道具の 地形の 目視確認（開発用）。iPad Pro 11 の よこむきを まねた ブラウザで、
 * 試しの マップ dev_tools（src/world/maps/dev.ts。__game.debug.toolTest() で 道具を ぜんぶ もらって 行く）を うごかして 撮る。
 *   はじめ（「のる」ボタン）→ 道具なしの ヒント → しげみを 切る → いわを くだく → 門（そとがわ・うちがわ）
 *   → 歩きで すなに ぶつかる → 乗る（4 方向・すな・ゆき・草むら）→ かしだし・大きい 種族 → 屋内では 乗れない
 *   → つたを のぼる → とびだし台から 滑空 → のぼり場 → もぐる → 水の底 → うきあがる
 *
 * 使い方: node tools/dev/rideshot.mjs [--out DIR] [--headed]
 *   DIR/NN_*.png は 画面（CSS px）、DIR/zoom/ は 主人公の まわり（ゲームの 160×120 を iPad の 本当の 画素で）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'tmp/rideshot';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'zoom'), { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5710, strictPort: false, hmr: false, watch: null } });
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
/** 画面と、主人公の まわりを 撮る */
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

const frames = (k) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
const top = () => page.evaluate(() => window.__game.scenes.top.constructor.name);
async function idle(limit = 900) {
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
/** メッセージ・はい／いいえ が 出ていれば z で すすめる（はい を えらぶ） */
async function answer(limit = 40) {
  for (let i = 0; i < limit; i++) {
    const t = await top();
    if (t === 'FieldScene') {
      const busy = await page.evaluate(() => { const f = window.__game.scenes.top; return f.runner.running || f.busy > 0; });
      if (!busy) return;
      await frames(4);
      continue;
    }
    await page.evaluate(() => { const t = window.__game.scenes.top; if (t.skip) t.skip(); });
    await page.keyboard.press('z');
    await frames(10);
  }
}
/** はい／いいえ で はい を えらんで フィールドに もどるまで（イベントは つづけた まま） */
async function yes(limit = 30) {
  for (let i = 0; i < limit && (await top()) !== 'FieldScene'; i++) {
    await page.evaluate(() => { const t = window.__game.scenes.top; if (t.skip) t.skip(); });
    await page.keyboard.press('z');
    await frames(6);
  }
}
/** メッセージが 出るまで 待つ */
async function waitTop(name, limit = 200) {
  for (let i = 0; i < limit; i++) { if ((await top()) === name) return true; await frames(2); }
  return false;
}
const go = (d, run = false) => page.evaluate(([d, run]) => {
  const f = window.__game.scenes.top;
  f.player.speed = f.riding ? 8 : run ? 4 : 2;
  f.tryMove(d);
}, [d, run]);
async function walk(dirs) {
  for (const d of dirs) { await idle(); await go(d); await frames(2); }
  await idle();
}
const face = (d) => page.evaluate((d) => { window.__game.scenes.top.player.facing = d; }, d);
const state = () => page.evaluate(() => {
  const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
  const p = f.player;
  return { map: f.map.id, x: p.x, y: p.y, facing: p.facing, riding: f.riding, surfing: f.surfing, hidden: f.follow.hidden, top: window.__game.scenes.top.constructor.name };
});
const load = (map, x, y, facing) => page.evaluate(async ([map, x, y, facing]) => {
  const f = window.__game.scenes.top;
  await f.loadMap(map, x, y, facing);
  f.banner = null;
}, [map, x, y, facing]);
/** 置きなおす（地形の 状態は そのまま） */
const place = (x, y, facing) => page.evaluate(([x, y, facing]) => {
  const f = window.__game.scenes.top;
  Object.assign(f.player, { x, y, facing, progress: 0 });
  f.follow = { ...f.follow, x, y: y + 1, fromX: x, fromY: y + 1 };
}, [x, y, facing]);
const setParty = (list) => page.evaluate(async (list) => {
  const base = new URL(document.baseURI).pathname;
  const { createMonster } = await import(`${base}src/game/monster.ts`);
  window.__game.save.party = list.map(([sp, lv]) => createMonster(sp, lv));
}, list);
const pressA = async () => { await page.keyboard.press('z'); await frames(2); };
const pressC = async () => { await page.keyboard.press('c'); await frames(4); };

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
    g.save.party = [createMonster('hiitachi', 20), createMonster('watabo', 8)];
    g.save.settings.touchControls = 'touch';
    Object.assign(g.save.player, { map: 'satoyama', x: 12, y: 10, facing: 'down' });
    g.scenes.reset(new FieldScene(g));
  });
  await idle();

  // ---------------- 道具なし: ヒント
  await load('dev_tools', 13, 20, 'left');
  await idle();
  await shot('start_no_tools');
  await pressA();
  check('道具なしで しげみを 調べると ヒント', await waitTop('MessageScene'));
  await frames(30);
  await shot('thorn_hint');
  await answer();
  await idle();

  // ---------------- 道具を ぜんぶ もらって 試しの マップへ
  await page.evaluate(async () => { await window.__game.debug.toolTest(); window.__game.scenes.top.banner = null; });
  await idle();
  let s = await state();
  check('toolTest で dev_tools へ', s.map === 'dev_tools' && s.x === 4 && s.y === 20, JSON.stringify(s));
  await shot('start_ride_button');

  // ---------------- しげみを 切る
  await place(13, 20, 'left');
  await frames(4);
  await pressA();
  await frames(5);
  await shot('thorn_cut_slash');
  await frames(8);
  await shot('thorn_cut_leaves');
  await answer();
  await idle();
  await walk(['left', 'left']);
  s = await state();
  check('切った しげみを 通れる', s.x === 11 && s.y === 20, JSON.stringify(s));
  await face('left');
  await pressA();
  await answer();
  await idle();

  // ---------------- いわを くだく
  await place(16, 20, 'right');
  await frames(4);
  await shot('rock_before');
  await pressA();
  await frames(8);
  await shot('rock_wobble');
  await frames(14);
  await shot('rock_rubble');
  await frames(14);
  await shot('rock_dust');
  await answer();
  await idle();
  await walk(['right']);
  s = await state();
  check('くだいた いわを 通れる', s.x === 17, JSON.stringify(s));

  // ---------------- 門
  await place(23, 18, 'up');
  await frames(4);
  await pressA();
  await waitTop('MessageScene');
  await frames(30);
  await shot('gate_locked_outside');
  await answer();
  await idle();
  await place(4, 18, 'up');
  await frames(4);
  await shot('gate_inside_closed');
  await pressA();
  await frames(9);
  await shot('gate_opening');
  await answer();
  await idle();
  await shot('gate_open');
  s = await state();
  const gateFlag = await page.evaluate(() => !!window.__game.save.flags.gate_dev_tools_4_17);
  check('門を ひらくと フラグ', gateFlag);
  await walk(['up', 'up']);
  s = await state();
  check('ひらいた 門を 通れる', s.y === 16, JSON.stringify(s));
  // 読みなおしても ひらいた まま・しげみは もどる
  await load('dev_tools', 4, 16, 'down');
  await idle();
  s = await state();
  const after = await page.evaluate(() => { const f = window.__game.scenes.top; return { cleared: f.terrain.cleared.size }; });
  check('読みなおすと しげみ・いわは もどる', after.cleared === 0);
  await walk(['down', 'down']);
  s = await state();
  check('読みなおしても 門は ひらいた まま', s.y === 18, JSON.stringify(s));

  // ---------------- 歩きで すなに ぶつかる → 乗る
  await place(12, 11, 'right');
  await frames(4);
  await go('right');
  await frames(2);
  await go('right');
  await waitTop('MessageScene');
  await frames(30);
  await shot('sand_bump_hint');
  await answer();
  await idle();
  s = await state();
  check('歩きでは やわらかい すなに 入れない', s.x === 13, JSON.stringify(s));
  await pressC();
  await frames(6);
  await shot('mount_hop');
  await frames(20);
  s = await state();
  check('c で 乗る', s.riding && s.hidden, JSON.stringify(s));
  await shot('ride_right');
  for (const d of ['down', 'left', 'up']) { await face(d); await frames(3); await shot(`ride_${d}`); }
  await walk(['right']);
  await go('right');
  await frames(2);
  await shot('ride_sand_moving');
  await idle();
  s = await state();
  check('乗ると すなを 通れる', s.x === 15, JSON.stringify(s));
  await pressC();
  await answer();
  await idle();
  s = await state();
  check('すなの 上では おりられない', s.riding, JSON.stringify(s));
  // ゆきへ（すなを ぬけて 右へ）
  await walk(['up', 'right', 'right', 'right', 'right', 'right', 'right', 'right']);
  s = await state();
  check('乗ると ふかい ゆきを 通れる', s.x === 22 && s.y === 10, JSON.stringify(s));
  await shot('ride_snow');
  await go('down');
  await frames(1);
  await shot('ride_snow_moving');
  await idle();
  // 草むら・はしる
  await load('dev_tools', 5, 3, 'right');
  await idle();
  s = await state();
  check('マップを 読みなおしても 乗った まま（乗れる マップ）', s.riding, JSON.stringify(s));
  await shot('ride_tall_grass');
  // ほかの 乗る モンスター（大きい・かしだし）
  for (const [sp, name] of [['kodairyu', 'big'], ['nagakubi', 'longneck'], ['hokuchi', 'loaner'], ['torokkon', 'torokkon']]) {
    await setParty([[sp, 30]]);
    await page.evaluate(async () => {
      const base = new URL(document.baseURI).pathname;
      const { followSprite } = await import(`${base}src/overworld/followArt.ts`);
      const { currentMount } = await import(`${base}src/overworld/fieldRide.ts`);
      await followSprite.load(currentMount(window.__game.scenes.top));
    });
    await place(12, 3, 'left');
    await frames(4);
    await shot(`mount_${name}_left`);
    await face('down');
    await frames(3);
    await shot(`mount_${name}_down`);
  }
  await setParty([['hiitachi', 20], ['watabo', 8]]);
  await pressC();
  await idle();
  s = await state();
  check('c で おりる', !s.riding, JSON.stringify(s));

  // ---------------- 屋内では 乗れない
  await load('home_1f', 4, 5, 'down');
  await idle();
  const rideBtn = await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { rideButtonShown } = await import(`${base}src/overworld/fieldRide.ts`);
    return rideButtonShown(window.__game.scenes.top);
  });
  check('屋内では 「のる」ボタンを 出さない', !rideBtn);
  await pressC();
  s = await state();
  check('屋内では c でも 乗れない', !s.riding, JSON.stringify(s));
  await frames(20);
  await shot('indoor_refusal');
  await answer();
  await idle();
  await load('dev_tools', 12, 14, 'up');
  await idle();
  await pressC();
  await idle();
  await load('home_1f', 4, 5, 'down');
  await idle();
  s = await state();
  check('乗ったまま 屋内に 入ると おりる', !s.riding, JSON.stringify(s));

  // ---------------- つたを のぼる
  await load('dev_tools', 5, 9, 'up');
  await idle();
  await walk(['up']);
  await shot('vine_below');
  await go('up');
  await frames(20);
  await shot('vine_climb_1');
  await frames(24);
  await shot('vine_climb_2');
  await answer();
  await idle();
  s = await state();
  check('つたを のぼると 崖の 上', s.x === 5 && s.y === 5, JSON.stringify(s));

  // ---------------- とびだし台から 滑空
  await place(11, 5, 'down');
  await frames(4);
  await shot('glide_deck');
  await pressA();
  await waitTop('ChoiceScene');
  await yes();
  await frames(10);
  await shot('glide_unfurl');
  await frames(14);
  await shot('glide_air_1');
  await frames(10);
  await shot('glide_air_2');
  await frames(10);
  await shot('glide_air_3');
  await answer();
  await idle();
  await shot('glide_landed');
  s = await state();
  check('滑空して 着地点へ', s.x === 11 && s.y === 10, JSON.stringify(s));

  // ---------------- のぼり場
  await place(17, 8, 'up');
  await frames(4);
  await shot('climb_spot');
  await go('up');
  await frames(6);
  await shot('climb_spot_hop');
  await idle();
  s = await state();
  check('のぼり場で 段差の 上へ', s.x === 17 && s.y === 6, JSON.stringify(s));
  await go('down');
  await idle();
  s = await state();
  check('のぼり場から とびおりる', s.y === 8, JSON.stringify(s));

  // ---------------- もぐる → 水の底 → うきあがる
  await place(5, 14, 'up');
  await frames(4);
  await shot('dive_spot');
  await pressA();
  await waitTop('ChoiceScene');
  await yes();
  for (let i = 0; i < 100; i++) { if (await page.evaluate(() => !!window.__game.scenes.stack.find((x) => x.constructor.name === 'FieldScene').terrain.sink)) break; await frames(1); }
  await frames(6);
  await shot('dive_sinking_1');
  await frames(14);
  await shot('dive_sinking_2');
  for (let i = 0; i < 200; i++) { if ((await state()).map === 'dev_tools_under') break; await frames(2); }
  await frames(14);
  await shot('underwater_arrive');
  await answer();
  await idle();
  s = await state();
  check('もぐると 水の底へ', s.map === 'dev_tools_under' && s.x === 9 && s.y === 6, JSON.stringify(s));
  await pressC();
  await answer();
  await idle();
  s = await state();
  check('水の底では 乗れない', !s.riding, JSON.stringify(s));
  await walk(['down', 'right', 'right']);
  await shot('underwater_walk');
  await walk(['left', 'left', 'up']);
  await pressA();
  await waitTop('ChoiceScene');
  await yes();
  for (let i = 0; i < 200; i++) { if ((await state()).map === 'dev_tools') break; await frames(2); }
  await frames(8);
  await shot('surface_1');
  await frames(12);
  await shot('surface_2');
  await answer();
  await idle();
  s = await state();
  check('うきあがると ふちの 上（水の上）', s.map === 'dev_tools' && s.x === 5 && s.y === 13 && s.surfing, JSON.stringify(s));
  await walk(['down']);
  s = await state();
  check('岸へ あがれる', !s.surfing && s.y === 14, JSON.stringify(s));
  await shot('end');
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
