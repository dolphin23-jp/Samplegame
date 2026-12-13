#!/usr/bin/env node
/**
 * 地面の かたまり描き（src/overworld/ground.ts）が、マップを 1 枚で 焼いていた ころ（tools/dev/groundLegacy.ts）と
 * 1 ドットも 変わらないかを、本物の ブラウザで 確かめる（開発用）。
 *
 *  - 地面の 層: 前の 1 枚絵と、かたまりを つなぎあわせた 絵を くらべる（水・溶岩の 下の 地面も ふくむ）
 *  - 画面: 前の 描きかた（1 枚絵 → drawLiquids → 橋）と 今の drawGroundLayers を、マップの あちこちの カメラ・
 *    いくつかの フレーム（水の ゆれ・泡の 2 コマ・きらめき）・ゆれ（shake で はしを こえる カメラ）で くらべる
 *
 * 使い方:
 *   node tools/dev/groundcheck.mjs [MAP_ID ...] [--all] [--big] [--out DIR]
 *   MAP_ID を 省くと テーマの ちがう 代表の マップ。--all で 体験版の 全マップ。
 *   --big で 開発用の 大きな マップ（src/dev/bigMap.ts の dev_bigmap、160×160）も（かたまりの つぎめの 点検）。
 *   ちがいが あれば DIR/<MAP_ID>_*.png（前・今・ちがい）を 書き、終わりの コードは 1。
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const DEFAULT = [
  'satoyama', 'sasayaki_forest', 'route2', 'sea_route5', 'sea_route7', 'shiosai', 'homura', 'volcano_base_1f', 'yukimi',
  'yukimi_cave', 'kaneyama', 'kazami', 'ruins', 'amatsushima', 'sky_bridge', 'trial8', 'trial5', 'home_1f', 'minato_warehouse',
];
const args = process.argv.slice(2);
let out = 'tmp/groundcheck';
let ids = [];
let all = false;
let big = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out') out = args[++i];
  else if (args[i] === '--all') all = true;
  else if (args[i] === '--big') big = true;
  else ids.push(args[i]);
}
if (!ids.length && !all && !big) ids = DEFAULT;
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5310, strictPort: false, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
let bad = 0;
try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  if (all) {
    ids = await page.evaluate(async () => {
      const base = new URL(document.baseURI).pathname;
      const { MAP_IDS } = await import(`${base}src/world/maps/index.ts`);
      return MAP_IDS;
    });
  }
  if (big) ids.push('dev_bigmap');
  for (const id of ids) {
    const r = await page.evaluate(async ({ id }) => {
      const base = new URL(document.baseURI).pathname;
      const imp = (p) => import(/* @vite-ignore */ `${base}${p}`);
      const { addDevMap, getMapDef } = await imp('src/world/maps/index.ts');
      if (id === 'dev_bigmap') addDevMap((await imp('src/dev/bigMap.ts')).makeBigMap());
      const { parseMap } = await imp('src/overworld/map.ts');
      const { loadFieldArt, propImage } = await imp('src/overworld/art.ts');
      const legacy = await imp('tools/dev/groundLegacy.ts');
      const ground = await imp('src/overworld/ground.ts');
      const def = getMapDef(id);
      if (def.id !== id) return { error: `マップ ${id} が ありません` };
      const m = parseMap(def);
      const art = await loadFieldArt();
      // 置き物の 絵（影の 幅に 使う）は 読み終えてから 焼く（読みこみ中は 仮の 絵の 幅に なるので）
      for (const o of def.objects ?? []) if (o.kind === 'decor') propImage(art, o.sprite);
      await new Promise((res) => setTimeout(res, 400));
      const t0 = performance.now();
      const old = await legacy.buildGround(m, art);
      const tOld = performance.now() - t0;
      const t1 = performance.now();
      const gr = await ground.buildGround(m, art);
      const W = 640, H = 360, T = 32;
      const mw = m.w * T, mh = m.h * T;
      const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
      // 1) 地面の 層: かたまりを つなぎあわせる
      const [stitch, sg] = mk(mw, mh);
      ground.prepareGround(gr, { x: 0, y: 0, w: mw, h: mh });
      const tNew = performance.now() - t1;
      for (const c of gr.chunks.values()) sg.drawImage(c.base, c.rect.x, c.rect.y);
      const [oc, og] = mk(mw, mh);
      og.drawImage(old.base, 0, 0);
      const a = og.getImageData(0, 0, mw, mh).data;
      const b = sg.getImageData(0, 0, mw, mh).data;
      let baseDiff = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) baseDiff++;
      // 2) 画面: いろいろな カメラと フレーム
      const offX = mw < W ? Math.floor((W - mw) / 2) : 0;
      const offY = mh < H ? Math.floor((H - mh) / 2) : 0;
      const stops = (size, view) => {
        if (size <= view) return [0];
        const r = [];
        for (let c = 0; ; c += view - 37) { const t = Math.min(c, size - view); r.push(t); if (t >= size - view) break; }
        return r;
      };
      const cams = [];
      for (const cy of stops(mh, H)) for (const cx of stops(mw, W)) cams.push([cx, cy]);
      // ゆれ: はしを こえた カメラ（前は 地面だけ 止まって 水は ずれた。その ずれも 同じに なるか）
      const mxX = Math.max(0, mw - W), mxY = Math.max(0, mh - H);
      cams.push([-2, -1], [mxX + 2, mxY + 1], [-2, mxY + 1], [mxX + 2, -1], [Math.floor(mxX / 2) + 1, Math.floor(mxY / 2) - 1]);
      const [sa, ga] = mk(W, H);
      const [sb, gb] = mk(W, H);
      const scratchA = mk(W, H)[0];
      const scratchB = mk(W, H)[0];
      let screenDiff = 0;
      let worst = null;
      const frames = [0, 40, 117, 333];
      for (const [cx, cy] of cams) {
        for (const frame of frames) {
          ga.fillStyle = '#08080c'; ga.fillRect(0, 0, W, H);
          ga.save(); ga.translate(offX, offY);
          ga.drawImage(old.base, Math.max(0, cx), Math.max(0, cy), Math.min(W, mw), Math.min(H, mh), 0, 0, Math.min(W, mw), Math.min(H, mh));
          ga.restore();
          legacy.drawLiquids(ga, old, scratchA, cx, cy, frame, m.w, offX, offY);
          if (old.over) ga.drawImage(old.over, -cx + offX, -cy + offY);
          gb.fillStyle = '#08080c'; gb.fillRect(0, 0, W, H);
          ground.drawGroundLayers(gb, gr, scratchB, offX, offY, cx, cy, frame);
          const da = ga.getImageData(0, 0, W, H).data;
          const db = gb.getImageData(0, 0, W, H).data;
          let n = 0;
          for (let i = 0; i < da.length; i++) if (da[i] !== db[i]) n++;
          screenDiff += n;
          if (n && (!worst || n > worst.n)) {
            const [dc, dg] = mk(W, H);
            const d = dg.createImageData(W, H);
            for (let i = 0; i < da.length; i += 4) {
              const diff = da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2] || da[i + 3] !== db[i + 3];
              d.data[i] = diff ? 255 : da[i] >> 2; d.data[i + 1] = diff ? 0 : da[i + 1] >> 2; d.data[i + 2] = diff ? 0 : da[i + 2] >> 2; d.data[i + 3] = 255;
            }
            dg.putImageData(d, 0, 0);
            worst = { n, cx, cy, frame, a: sa.toDataURL().split(',')[1], b: sb.toDataURL().split(',')[1], d: dc.toDataURL().split(',')[1] };
          }
        }
      }
      return {
        w: m.w, h: m.h, theme: def.theme, baseDiff, screenDiff, shots: cams.length * frames.length, chunks: gr.chunks.size,
        tOld: Math.round(tOld), tNew: Math.round(tNew), worst,
      };
    }, { id });
    if (r.error) { console.log(r.error); bad++; continue; }
    const ok = r.baseDiff === 0 && r.screenDiff === 0;
    console.log(`${ok ? 'OK  ' : 'DIFF'} ${id.padEnd(22)} ${r.theme.padEnd(8)} ${r.w}×${r.h} かたまり ${r.chunks}  地面の層 ${r.baseDiff}  画面 ${r.screenDiff}（${r.shots} 枚）  焼く時間 前 ${r.tOld}ms / 今 ${r.tNew}ms`);
    if (!ok) {
      bad++;
      if (r.worst) {
        const w = r.worst;
        for (const k of ['a', 'b', 'd']) fs.writeFileSync(path.join(out, `${id}_${k === 'a' ? 'old' : k === 'b' ? 'new' : 'diff'}.png`), Buffer.from(w[k], 'base64'));
        console.log(`     いちばん ちがう 画面: カメラ (${w.cx}, ${w.cy}) フレーム ${w.frame}: ${w.n} → ${out}/${id}_*.png`);
      }
    }
  }
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + errors.slice(0, 20).join('\n'));
  await browser.close();
  await server.close();
}
console.log(bad ? `RESULT DIFF (${bad})` : 'RESULT OK');
process.exit(bad ? 1 : 0);
