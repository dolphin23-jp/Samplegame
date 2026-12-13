// 更新が とどくかを たしかめる（src/engine/update.ts）。
// 古い 版 A と あたらしい 版 B を ビルドし、GitHub Pages と 同じく max-age=600 で 出す 小さな サーバーで、
//  1. A を 開く（SW が 入る）→ サーバーを B に 入れかえる → 「もどってきた」（visibilitychange）
//     → タイトルなので じどうで 読みなおして B に なるか
//  2. あそんでいる とき（タイトル以外）は 読みなおさず お知らせだけか
//  3. hardReload（キャッシュを けして よみなおす）で 最新に なるか、レポートは のこるか
// つかいかた: node tools/dev/updatecheck.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(import.meta.dirname, '../..');
const out = (v) => path.join(root, `.updatecheck-${v}`);
const builds = { A: '20260101000000-aaaaaaa', B: '20260102000000-bbbbbbb', C: '20260103000000-ccccccc' };
for (const [v, id] of Object.entries(builds)) {
  execSync(`npx vite build --outDir ${out(v)} --emptyOutDir --logLevel error`, {
    cwd: root, stdio: 'inherit', env: { ...process.env, APP_VERSION_ID: id, APP_VERSION_LABEL: `ver-${v}` },
  });
}

let serving = 'A';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (!u.pathname.startsWith('/Samplegame/')) { res.writeHead(404).end(); return; }
  let rel = decodeURIComponent(u.pathname.slice('/Samplegame/'.length)) || 'index.html';
  const file = path.join(out(serving), rel);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}/Samplegame/`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
const page = await ctx.newPage();
const fails = [];
const ok = (cond, msg) => { console.log(`${cond ? 'OK ' : 'NG '} ${msg}`); if (!cond) fails.push(msg); };
const build = () => page.evaluate(() => window.__update?.build?.id);
const resume = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const waitFor = async (fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn().catch(() => false)) return true; await page.waitForTimeout(250); } return false; };

// 1. A を 開いて SW が うけもつまで
await page.goto(base);
await waitFor(() => page.evaluate(() => !!navigator.serviceWorker.controller));
ok(await build() === builds.A, `はじめは A（${await build()}）`);
// SW が ちゃんと 入ったあと、もう いちど 開いても A
await page.reload();
await waitFor(() => page.evaluate(() => !!window.__update));
ok(await build() === builds.A, '開きなおしても A（SW の 先読みから）');

// タイトルで B に 入れかえ → もどってきた
serving = 'B';
await resume();
const toB = await waitFor(async () => (await build()) === builds.B, 30000);
ok(toB, `タイトルでは じどうで B に なる（${await build()}）`);

// 2. あそんでいる とき: レポートを つくって フィールドへ（タイトルを ぬける）
await waitFor(() => page.evaluate(() => !!window.__game));
// タイトルを べつの 場面に おきかえる（FieldScene を 直接は よべないので、ただの 場面で 代用）
await page.evaluate(() => {
  const g = window.__game;
  const dummy = { game: g, overlay: false, enter() {}, exit() {}, resume() {}, update() {}, render() {} };
  g.scenes.reset(dummy);
});
serving = 'C';
await page.evaluate(() => window.__update.check({ force: true }));
const gotC = await waitFor(() => page.evaluate(() => window.__update.check({}).then((r) => r.kind === 'newer' && r.ready)), 30000);
ok(gotC, 'あそんでいる ときも C は とどく（ready）');
await page.waitForTimeout(1500);
ok(await build() === builds.B, 'でも かってには 読みなおさない（B の まま）');

// 3. hardReload: キャッシュを けして よみなおす
await page.evaluate(() => { localStorage.setItem('updatecheck.keep', '1'); });
await page.evaluate(() => { void window.__update.hardReload(); });
const toC = await waitFor(async () => (await build()) === builds.C, 30000);
ok(toC, `キャッシュを けして よみなおすと C（${await build()}）`);
ok(await page.evaluate(() => localStorage.getItem('updatecheck.keep')) === '1', 'ローカルの データは のこる');
ok(!(await page.evaluate(() => location.search.includes('reload='))), 'アドレスの しるしは きえる');
await waitFor(() => page.evaluate(() => !!navigator.serviceWorker.controller));
ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'SW は また 入る');

await browser.close();
server.close();
for (const v of Object.keys(builds)) fs.rmSync(out(v), { recursive: true, force: true });
console.log(fails.length ? `RESULT: NG (${fails.length})` : 'RESULT: OK');
process.exit(fails.length ? 1 : 0);
