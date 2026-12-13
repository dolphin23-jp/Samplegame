#!/usr/bin/env node
/**
 * タイトルの スロットの 画面を 撮る（開発用の 目視確認。セーブ v3・3 つの スロット）。
 * iPad Pro 11 の よこむき（タッチ）を まねた ブラウザで、IndexedDB に スロットを 3 つ
 * （ソラツギの すすんだ セーブ・からっぽ・読めない データ）入れてから 読みなおし、
 * タイトル → メニュー → つづきから → はじめから（地方を えらぶ・ミハテは じゅんびちゅう）→ データ（どうしますか）
 * → うわがきの たしかめ を 撮る。さいごに からっぽの スロットで あたらしく はじめて、フィールドに 出るのを たしかめる。
 *
 * 使い方: node tools/dev/titleshot.mjs [--out DIR] [--headed]
 *   DIR/NN_*.png は ページ全体（iPad の CSS px）、DIR/game/NN_*.png は ゲーム画面だけ（640×360 の 2 倍）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'tmp/title';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'game'), { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5700, strictPort: false, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: !argv.includes('--headed') });
const context = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });
const sleep = (ms) => page.waitForTimeout(ms);
const checks = [];
const check = (name, ok, extra = '') => { checks.push({ name, ok }); console.log(`${ok ? 'OK  ' : 'NG  '} ${name}${extra ? ` (${extra})` : ''}`); };

let n = 0;
async function shot(name) {
  const tag = `${String(++n).padStart(2, '0')}_${name}.png`;
  await page.screenshot({ path: path.join(out, tag), scale: 'css' });
  await page.locator('canvas#screen').screenshot({ path: path.join(out, 'game', tag) });
  console.log(`  [shot] ${path.join(out, tag)}`);
}
const top = () => page.evaluate(() => {
  const t = window.__game.scenes.top;
  return { name: t.constructor.name, cursor: t.cursor, mode: t.mode ?? t.phase ?? null, ready: t.ready, options: t.options };
});
async function waitTop(name, ms = 8000) {
  for (let t = 0; t < ms; t += 100) {
    if ((await top()).name === name) return true;
    await sleep(100);
  }
  return false;
}
/** タップ（ゲーム座標の まんなか → ページの 座標） */
async function tapRegion(id) {
  for (let i = 0; i < 30; i++) {
    const r = await page.evaluate((p) => {
      const h = window.__game.hits.regions.filter((x) => x.id === p).at(-1);
      if (!h) return null;
      const b = document.querySelector('canvas#screen').getBoundingClientRect();
      return { x: b.left + ((h.rect.x + h.rect.w / 2) / 640) * b.width, y: b.top + ((h.rect.y + h.rect.h / 2) / 360) * b.height };
    }, id);
    if (r) { await page.touchscreen.tap(r.x, r.y); await sleep(200); return; }
    await sleep(100);
  }
  throw new Error(`タップ領域が ない: ${id}`);
}

let failed = null;
try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  // スロットを 入れる（1: ソラツギの すすんだ セーブ・2: からっぽ・3: 読めない データ）
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { newSave, writeSave, writeSettings } = await import(`${base}src/save/save.ts`);
    const { createMonster } = await import(`${base}src/game/monster.ts`);
    const s = newSave('soratsugi');
    Object.assign(s, {
      started: true, name: 'ミナミ', playSeconds: 12 * 3600 + 34 * 60, badges: ['b1', 'b2', 'b3', 'b4'],
      party: [createMonster('hibanagiri', 38)], bag: { dex: 1 }, caught: Array.from({ length: 57 }, (_, i) => `x${i}`),
      flags: { intro_done: true }, player: { map: 'kazami', x: 12, y: 7, facing: 'down' },
    });
    s.settings.touchControls = 'touch';
    await writeSave(s, 1);
    await writeSettings(s.settings);
    // 読めない データ（あたらしすぎる 版）
    await new Promise((res, rej) => {
      const req = indexedDB.open('samplegame', 1);
      req.onsuccess = () => {
        const t = req.result.transaction('saves', 'readwrite');
        t.objectStore('saves').put({ version: 99 }, 'slot3');
        t.oncomplete = () => { req.result.close(); res(); };
        t.onerror = () => rej(t.error);
      };
      req.onerror = () => rej(req.error);
    });
  });
  await page.reload();
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await sleep(1500);
  await shot('title');
  await page.touchscreen.tap(400, 300);
  await sleep(400);
  await shot('title_menu');
  const items = await page.evaluate(() => window.__game.scenes.top.items);
  check('メニュー: つづきから・はじめから・データ・せってい', JSON.stringify(items) === JSON.stringify(['continue', 'new', 'data', 'settings']), items.join(','));

  // つづきから: 3 つの スロット
  await tapRegion('title:0');
  await waitTop('SlotScene');
  await sleep(300);
  await shot('slots_continue');
  // からっぽ（2）は えらべない
  await tapRegion('slot:1');
  await tapRegion('slot:1');
  check('からっぽの スロットは つづきから えらべない', (await top()).name === 'SlotScene');
  await tapRegion('slot:back');
  await waitTop('TitleScene');

  // はじめから: スロット → 地方
  await tapRegion('title:1');
  await tapRegion('title:1');
  await waitTop('SlotScene');
  await sleep(300);
  const cur = (await top()).cursor;
  check('はじめから: からっぽの スロット 2 に カーソル', cur === 1, String(cur));
  await shot('slots_new');
  // レポートの ある スロット 1 を えらぶと 2 回 たずねる
  await tapRegion('slot:0');
  await tapRegion('slot:0');
  await waitTop('ChoiceScene');
  await sleep(600);
  await shot('overwrite_confirm1');
  await page.keyboard.press('x');
  await sleep(300);
  check('うわがきを やめると スロットの 画面に もどる', (await top()).name === 'SlotScene');
  await tapRegion('slot:1');
  await tapRegion('slot:1');
  await waitTop('CampaignScene');
  await sleep(300);
  await shot('campaign');
  await tapRegion('campaign:0');
  await tapRegion('campaign:0');
  await sleep(200);
  check('ミハテは じゅんびちゅう（えらべない）', (await top()).name === 'CampaignScene');
  await shot('campaign_mihate_notready');
  await page.keyboard.press('x');
  await sleep(200);
  await page.keyboard.press('x');
  await sleep(200);

  // データ: スロット 1 → どうしますか
  await tapRegion('title:2');
  await tapRegion('title:2');
  await waitTop('SlotScene');
  await sleep(300);
  await shot('slots_data');
  await tapRegion('slot:0');
  await waitTop('ChoiceScene');
  await sleep(700);
  await shot('data_menu');
  await page.keyboard.press('x');
  await sleep(300);
  await tapRegion('slot:2');
  await tapRegion('slot:2');
  await waitTop('ChoiceScene');
  await sleep(700);
  await shot('data_menu_broken');
  await page.keyboard.press('x');
  await sleep(300);
  await page.keyboard.press('x');
  await sleep(300);

  // せってい（スロットに 共通）: タップで もじの はやさを かえて もどる
  await tapRegion('title:3');
  await tapRegion('title:3');
  await waitTop('SettingsScene');
  await sleep(300);
  const speed0 = await page.evaluate(() => window.__game.save.settings.textSpeed);
  const want = speed0 === 2 ? 1 : 2;
  await tapRegion(`set:textSpeed:${want}`);
  const speed1 = await page.evaluate(() => window.__game.save.settings.textSpeed);
  check('タイトルの せってい: タップで かわる', speed1 === want, `${speed0} → ${speed1}`);
  await tapRegion('set:back');
  await sleep(300);
  check('タイトルの せってい: もどる', (await top()).name === 'TitleScene');
  const meta = await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { loadMeta } = await import(`${base}src/save/save.ts`);
    return (await loadMeta()).meta.settings.textSpeed;
  });
  check('タイトルの せってい: meta に 書く', meta === want, String(meta));

  // キーで はじめから: スロット 2（からっぽ）→ ソラツギ → フィールド
  for (let i = 0; i < 6 && (await top()).cursor !== 1; i++) { await page.keyboard.press('ArrowUp'); await sleep(100); }
  await page.keyboard.press('z');
  await waitTop('SlotScene');
  await sleep(200);
  await page.keyboard.press('z');
  await waitTop('CampaignScene');
  await sleep(200);
  await page.keyboard.press('Enter');
  let reached = false;
  for (let i = 0; i < 100 && !reached; i++) {
    reached = await page.evaluate(() => window.__game.scenes.stack.some((s) => s.constructor.name === 'FieldScene'));
    if (!reached) await sleep(100);
  }
  const st = await page.evaluate(() => ({ slot: window.__game.slot, campaign: window.__game.save.campaign, map: window.__game.save.player.map, touch: window.__game.save.settings.touchControls }));
  check('キーで はじめから → スロット 2・ソラツギ・いつもの 場所', reached && st.slot === 2 && st.campaign === 'soratsugi' && st.map === 'home_2f', JSON.stringify(st));
  check('せっていは スロットに 共通（タッチだけ）', st.touch === 'touch');
  await sleep(1500);
  await shot('field_after_new');
} catch (e) {
  failed = e;
  console.log(`!! ${e.message}`);
  try { console.log(`   top=${JSON.stringify(await top())}`); await shot('failed'); } catch { /* */ }
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + [...new Set(errors)].slice(0, 20).join('\n'));
  const ng = checks.filter((c) => !c.ok);
  console.log(failed || ng.length || errors.length ? `RESULT: NG（${[failed?.message, ...ng.map((c) => c.name)].filter(Boolean).join(' / ')}）` : 'RESULT: OK');
  await browser.close();
  await server.close();
}
process.exitCode = failed ? 1 : 0;
