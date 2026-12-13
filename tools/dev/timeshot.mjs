#!/usr/bin/env node
/**
 * 時間帯の 色・夜の 灯り・天気の 見た目を 撮る（開発用）。iPad Pro 11 の よこむきを まねた ブラウザで ゲームを ひらき、
 * __game.debug（src/overworld/fieldTime.ts）で 時刻と 天気を きめて、ゲームの 画面（canvas）を 撮る。
 * 画面の 明るさの 平均（0〜255）も 出す（夜が 暗すぎないかの めやす）。
 *
 * 使い方: node tools/dev/timeshot.mjs [--map kazami] [--x 19] [--y 20] [--times 7:00,12:00,17:30,21:00]
 *           [--weathers cloudy,rain,storm,snow,blizzard,sand,sun,fog,aurora] [--night-weathers storm,fog,snow]
 *           [--blend 4:45,9:45,16:45,18:45] [--out DIR] [--headed]
 *   -> DIR/time_HHMM.png（時刻ごと）、DIR/weather_<kind>.png（ひる。aurora は よる）、DIR/night_<kind>.png、
 *      DIR/blend_HHMM.png（境目の まざり）、DIR/banner.png（地名と 時計の 絵）、DIR/menu.png（メニューの 時計）、
 *      DIR/settings.png（せっていの「とけい」）
 *   既定の DIR は tmp/timeshot（git に 入れない）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const list = (k, d) => opt(k, d).split(',').map((s) => s.trim()).filter(Boolean);
const out = opt('--out', 'tmp/timeshot');
const map = opt('--map', 'kazami');
const px = Number(opt('--x', '19'));
const py = Number(opt('--y', '20'));
const times = list('--times', '7:00,12:00,17:30,21:00');
const weathers = list('--weathers', 'cloudy,rain,storm,snow,blizzard,sand,sun,fog,aurora');
const nightWeathers = list('--night-weathers', 'storm,fog,snow');
const blends = list('--blend', '4:45,9:45,16:45,18:45');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5800, strictPort: false, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: !argv.includes('--headed') });
const page = await (await browser.newContext({ ...devices['iPad Pro 11 landscape'] })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });

const frames = (k) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
const hm = (s) => s.split(':').map(Number);
const tag = (s) => s.replace(':', '').padStart(4, '0');

/** ゲームの 画面を 撮って 明るさの 平均を 出す */
async function shot(name) {
  const file = path.join(out, `${name}.png`);
  await page.locator('canvas#screen').screenshot({ path: file, scale: 'css' });
  const lum = await page.evaluate(() => {
    const c = document.getElementById('screen');
    const g = document.createElement('canvas');
    g.width = 160; g.height = 90;
    const x = g.getContext('2d');
    x.drawImage(c, 0, 0, 160, 90);
    const d = x.getImageData(0, 0, 160, 90).data;
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    return Math.round(s / (d.length / 4));
  });
  console.log(`  [shot] ${file}  明るさ ${lum}`);
}

/** フィールドを 動かせる ように なるまで */
async function idle() {
  for (let i = 0; i < 600; i++) {
    const ok = await page.evaluate(() => {
      const f = window.__game.scenes.top;
      return f.constructor.name === 'FieldScene' && !f.busy && !f.runner.running && f.fade === 0;
    });
    if (ok) return;
    await frames(2);
  }
  throw new Error('フィールドが うごかない');
}

const setTime = (t) => page.evaluate(([h, m]) => window.__game.debug.setTime(h, m), hm(t));
const setWeather = (w) => page.evaluate((w) => window.__game.debug.setWeather(w), w);

let failed = null;
try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(async ([map, x, y]) => {
    const base = new URL(document.baseURI).pathname;
    const { FieldScene } = await import(`${base}src/overworld/field.ts`);
    const { createMonster } = await import(`${base}src/game/monster.ts`);
    const g = window.__game;
    for (const fl of ['intro_done', 'got_starter', 'kai_left_lab']) g.save.flags[fl] = true;
    g.save.started = true;
    g.save.party = [createMonster('hokuchi', 12)];
    g.save.settings.touchControls = 'touch';
    g.save.clock = { day: 0, minute: 600 };
    Object.assign(g.save.player, { map, x, y, facing: 'down' });
    g.scenes.reset(new FieldScene(g));
  }, [map, px, py]);
  await idle();
  await page.evaluate(() => { window.__game.debug.freeze(true); window.__game.scenes.top.banner = null; });

  for (const t of times) {
    await setTime(t);
    await frames(20);
    await shot(`time_${tag(t)}`);
  }
  for (const t of blends) {
    await setTime(t);
    await frames(10);
    await shot(`blend_${tag(t)}`);
  }
  for (const w of weathers) {
    await setTime(w === 'aurora' ? '22:00' : '13:00');
    await setWeather(w);
    await frames(w === 'storm' ? 40 : 90);
    if (w === 'storm') {
      // いなびかりの 瞬間も 撮る
      await shot('weather_storm');
      await page.evaluate(() => { window.__game.scenes.top.time.fx.next = 1; });
      await frames(3);
      await shot('weather_storm_flash');
      continue;
    }
    await shot(`weather_${w}`);
  }
  for (const w of nightWeathers) {
    await setTime('21:30');
    await setWeather(w);
    await frames(90);
    await shot(`night_${w}`);
  }
  await setWeather(null);
  // 地名の 表示（時間帯の 絵）と メニューの 時計（はじめの お知らせは けしておく）
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    (await import(`${base}src/ui/toast.ts`)).showToast('', 0);
  });
  await setTime('21:00');
  await page.evaluate(() => { const f = window.__game.scenes.top; f.banner = { text: f.map.def.name, t: 40 }; });
  await frames(4);
  await shot('banner');
  await page.evaluate(() => { window.__game.scenes.top.banner = null; });
  await setTime('7:30');
  await page.keyboard.press('Enter');
  await frames(20);
  await shot('menu');
  // せっていの「とけい」
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { SettingsScene } = await import(`${base}src/ui/startMenu.ts`);
    const g = window.__game;
    const s = new SettingsScene(g, null);
    s.page = 2; // とけい・みち
    g.scenes.push(s);
  });
  await frames(10);
  await shot('settings');
} catch (e) {
  failed = e;
  console.error(`!! ${e.message}`);
} finally {
  if (errors.length) { console.log('page errors:'); for (const e of errors.slice(0, 20)) console.log('  ' + e); }
  console.log(failed || errors.length ? 'RESULT: FAIL' : 'RESULT: OK');
  await browser.close();
  await server.close();
}
process.exit(failed || errors.length ? 1 : 0);
