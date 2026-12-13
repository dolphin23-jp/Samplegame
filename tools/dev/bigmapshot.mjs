#!/usr/bin/env node
/**
 * 開発用の 大きな マップ（src/dev/bigMap.ts、160×160 マス）を iPad に にせた ブラウザで 走りまわり、重さを はかる（開発用）。
 *  - 1 コマの 間かく（requestAnimationFrame）: 平均・95%・99%・最大、20ms・34ms を こえた コマの 数
 *  - 1 コマの 中身の 時間（scenes.update・scenes.render の CPU 時間）
 *  - JS の メモリ（performance.memory）・地面の キャンバスの メモリの 見つもり（画素 × 4 バイト）
 *  - 地面の かたまり: 焼いた 数・その場で 焼いた 数・捨てた 数・1 かたまりの 焼く 時間・1 回の 区切りの 最大
 * --legacy で 前の やりかた（マップ全体を 1 枚に 焼く。tools/dev/groundLegacyShim.ts）に さしかえて 同じ 道を 走る。
 *
 * 使い方: node tools/dev/bigmapshot.mjs [--legacy] [--out DIR] [--headed] [--quick]
 *   出力: DIR/NN_*.png（とちゅうの 画面）・DIR/result.json、標準出力に まとめ
 *   --quick: 道の 半分だけ（ためし用）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const legacy = argv.includes('--legacy');
const out = opt('--out', `tmp/bigmapshot/${legacy ? 'legacy' : 'chunks'}`);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

// 走る 道（道の 交わる ところを つなぐ。src/dev/bigMap.ts の 道: よこ y=35・80、たて x=24・88）。
// とちゅうの 止まる 所で 画面を 撮る（川の 橋・みずうみの きし・崖の 切り通し も 入るように）
let route = [
  [50, 80], [24, 80], [24, 35], [150, 35], [88, 35], [88, 62], [88, 100], [88, 150], [88, 80], [150, 80], [88, 80],
];
if (argv.includes('--quick')) route = route.slice(0, 5);

const alias = legacy
  ? [{ find: /^\.\/ground$/, replacement: path.resolve('tools/dev/groundLegacyShim.ts') }]
  : [];
const server = await createServer({
  logLevel: 'error', resolve: { alias },
  server: { port: legacy ? 5331 : 5330, strictPort: false, hmr: false, watch: null },
});
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: !argv.includes('--headed'), args: ['--enable-precise-memory-info'] });
const page = await (await browser.newContext({ ...devices['iPad Pro 11 landscape'] })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });
let shotNo = 0;
const shot = async (name) => {
  await page.evaluate(() => { window.__perf.rec = false; });
  const file = path.join(out, `${String(++shotNo).padStart(2, '0')}_${name}.png`);
  await page.locator('canvas#screen').screenshot({ path: file });
  await page.evaluate(() => { window.__perf.rec = true; window.__perf.last = performance.now(); });
  return file;
};

const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const f1 = (v) => Math.round(v * 10) / 10;
const f2 = (v) => Math.round(v * 100) / 100;
const MB = (px) => f1((px * 4) / 1048576);
const mb = (bytes) => f1(bytes / 1048576);

let result = null;
try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game && !!window.__devBigMap, null, { timeout: 60000 });
  // 1) 大きな マップに 入る（読みこみの あいだの いちばん 長い 止まりも はかる）
  const load = await page.evaluate(async () => {
    const raf = () => new Promise((r) => requestAnimationFrame(r));
    let last = performance.now();
    let worst = 0;
    let on = true;
    const tick = (now) => { if (!on) return; worst = Math.max(worst, now - last); last = now; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const t0 = performance.now();
    const f = await window.__devBigMap();
    for (let i = 0; i < 3000 && (f.loading || f.fade > 0 || !f.map); i++) await raf();
    const ms = performance.now() - t0;
    on = false;
    window.__field = f;
    return { ms, worst, heap: performance.memory?.usedJSHeapSize ?? 0, w: f.map.w, h: f.map.h, objects: (f.map.def.objects ?? []).length, actors: f.actors.length };
  });
  console.log(`マップ ${load.w}×${load.h}（物 ${load.objects}・人 ${load.actors}） 読みこみ ${Math.round(load.ms)}ms（いちばん 長い 止まり ${Math.round(load.worst)}ms）`);
  await page.evaluate(() => {
    const g = window.__game;
    const P = { rec: true, last: performance.now(), iv: [], update: [], render: [], heap: [], nudges: 0, cams: 0 };
    window.__perf = P;
    const tick = (now) => { if (P.rec) P.iv.push(now - P.last); P.last = now; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const u = g.scenes.update.bind(g.scenes);
    const r = g.scenes.render.bind(g.scenes);
    g.scenes.update = () => { const t = performance.now(); u(); if (P.rec) P.update.push(performance.now() - t); };
    // 遅い コマ（render が 10ms を こえた）の ようす: その コマで 焼きあがった かたまりの 数
    P.slow = [];
    g.scenes.render = (ctx) => {
      const gr = window.__field.ground;
      const b0 = gr.stats.baked;
      const t = performance.now();
      r(ctx);
      const dt = performance.now() - t;
      if (!P.rec) return;
      P.render.push(dt);
      if (dt > 10) P.slow.push({ ms: Math.round(dt * 10) / 10, done: gr.stats.baked - b0 });
    };
    setInterval(() => { if (performance.memory) P.heap.push(performance.memory.usedJSHeapSize); }, 250);
  });
  const shots = [await shot('start')];
  // 2) 道を 走る（X を おしながら 矢印。人に ふさがれたら 2 マス とびこえる）
  for (const [tx, ty] of route) {
    await page.evaluate(async ({ tx, ty }) => {
      const f = window.__field;
      const P = window.__perf;
      const raf = () => new Promise((r) => requestAnimationFrame(r));
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
      for (const ax of ['x', 'y']) {
        const target = ax === 'x' ? tx : ty;
        for (let guard = 0; f.player[ax] !== target && guard < 8; guard++) {
          const d = Math.sign(target - f.player[ax]);
          const code = ax === 'x' ? (d > 0 ? 'ArrowRight' : 'ArrowLeft') : (d > 0 ? 'ArrowDown' : 'ArrowUp');
          key('KeyX', true);
          key(code, true);
          let pos = `${f.player.x},${f.player.y}`;
          let still = 0;
          for (;;) {
            await raf();
            if (f.player[ax] === target || Math.sign(target - f.player[ax]) !== d) break;
            const now = `${f.player.x},${f.player.y}`;
            if (now !== pos) { pos = now; still = 0; continue; }
            if (++still > 120 && f.player.progress === 0) { f.player[ax] += d * 2; P.nudges++; still = 0; }
          }
          key(code, false);
          key('KeyX', false);
          for (let i = 0; i < 60 && f.player.progress > 0; i++) await raf();
        }
      }
    }, { tx, ty });
    shots.push(await shot(`at_${tx}_${ty}`));
  }
  // 3) まとめ
  const r = await page.evaluate(() => {
    const P = window.__perf;
    const gr = window.__field.ground;
    return {
      iv: P.iv, update: P.update, render: P.render, heap: P.heap, nudges: P.nudges, slow: P.slow,
      stats: { ...gr.stats }, chunks: gr.chunks.size, max: gr.max ?? null,
      screen: (() => { const c = document.getElementById('screen'); return { w: c.width, h: c.height }; })(),
    };
  });
  const iv = r.iv.slice(5);
  const st = r.stats;
  result = {
    mode: legacy ? 'legacy（1 枚絵）' : 'chunks（かたまり）',
    viewport: 'iPad Pro 11 landscape',
    map: { w: load.w, h: load.h, objects: load.objects, actors: load.actors },
    load: { ms: Math.round(load.ms), worstFrameMs: Math.round(load.worst) },
    frames: {
      count: iv.length, avg: f1(avg(iv)), p95: f1(pct(iv, 0.95)), p99: f1(pct(iv, 0.99)), max: f1(Math.max(...iv)),
      over20: iv.filter((v) => v > 20).length, over34: iv.filter((v) => v > 34).length,
    },
    cpu: {
      updateAvg: f2(avg(r.update)), updateMax: f1(Math.max(...r.update)),
      renderAvg: f2(avg(r.render)), renderP99: f1(pct(r.render, 0.99)), renderMax: f1(Math.max(...r.render)),
    },
    heapMB: { start: mb(load.heap), peak: mb(Math.max(load.heap, ...r.heap)) },
    ground: {
      baked: st.baked, sync: st.sync, evicted: st.evicted, chunksNow: r.chunks, peakChunks: st.peak, max: r.max,
      bakeAvgMs: f1(st.bakeMs / Math.max(1, st.baked)), bakeMaxMs: f1(st.maxBakeMs), sliceMaxMs: f1(st.maxSliceMs),
      canvasMB: MB(st.pixels), peakCanvasMB: MB(st.peakPixels),
    },
    slowRenders: r.slow, screenCanvas: r.screen, nudges: r.nudges, shots,
  };
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(result, null, 2));
  const fr = result.frames;
  const cpu = result.cpu;
  const gd = result.ground;
  console.log(`${result.mode}  ${result.viewport}`);
  console.log(`  コマ ${fr.count}: 平均 ${fr.avg}ms  95% ${fr.p95}ms  99% ${fr.p99}ms  最大 ${fr.max}ms  （20ms こえ ${fr.over20}・34ms こえ ${fr.over34}）`);
  console.log(`  CPU: update 平均 ${cpu.updateAvg}ms（最大 ${cpu.updateMax}） render 平均 ${cpu.renderAvg}ms（99% ${cpu.renderP99}・最大 ${cpu.renderMax}）`);
  console.log(`  JS メモリ: はじめ ${result.heapMB.start}MB  最大 ${result.heapMB.peak}MB`);
  console.log(`  地面: 焼いた ${gd.baked}（その場 ${gd.sync}）・捨てた ${gd.evicted}・最大 ${gd.peakChunks} 枚  1 枚 平均 ${gd.bakeAvgMs}ms・最大 ${gd.bakeMaxMs}ms  区切り 最大 ${gd.sliceMaxMs}ms`);
  console.log(`  地面の キャンバス: いま ${gd.canvasMB}MB  最大 ${gd.peakCanvasMB}MB`);
  console.log(`  render が 10ms を こえた コマ ${r.slow.length}（そのうち かたまりが 焼きあがった コマ ${r.slow.filter((x) => x.done).length}）: ${r.slow.slice(0, 12).map((x) => x.ms).join(' ')}`);
  if (r.nudges) console.log(`  （人に ふさがれて とびこえた ${r.nudges} 回）`);
  console.log(`  画面: ${shots.length} 枚 → ${out}`);
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + errors.slice(0, 20).join('\n'));
  await browser.close();
  await server.close();
}
console.log(result && !errors.length ? 'RESULT OK' : 'RESULT NG');
process.exit(result && !errors.length ? 0 : 1);
