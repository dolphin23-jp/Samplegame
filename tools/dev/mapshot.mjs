#!/usr/bin/env node
/**
 * マップ全体を、ゲームの本当の描画で 1 枚の絵に撮る（開発用）。
 * 開発サーバーを自分で立て、ブラウザでゲームを開き、カメラを動かしながら画面をつなぎ合わせる。
 *
 * 使い方:
 *   node tools/dev/mapshot.mjs MAP_ID [MAP_ID ...] [--out DIR] [--flags a,b,c] [--scale 0.5]
 *   -> DIR/MAP_ID.png（既定の DIR はスクラッチ用の tmp/mapshots）
 *
 * --flags で立てておくフラグ（onEnter のイベントの分岐を見たいとき）。intro_done は いつも立てる。
 * 主人公は消して撮る。人・看板・建物・道具は描かれる。
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const ids = [];
let out = 'tmp/mapshots';
let flags = ['intro_done'];
let scale = 1;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out') out = args[++i];
  else if (args[i] === '--flags') flags = flags.concat(args[++i].split(',').filter(Boolean));
  else if (args[i] === '--scale') scale = Number(args[++i]);
  else ids.push(args[i]);
}
if (!ids.length) {
  console.error('使い方: node tools/dev/mapshot.mjs MAP_ID [...] [--out DIR] [--flags a,b] [--scale 0.5]');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5300, strictPort: false } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  for (const id of ids) {
    const data = await page.evaluate(async ({ id, flags, scale }) => {
      const base = new URL(document.baseURI).pathname;
      const { FieldScene } = await import(`${base}src/overworld/field.ts`);
      const { getMapDef } = await import(`${base}src/world/maps/index.ts`);
      const g = window.__game;
      for (const f of flags) g.save.flags[f] = true;
      const def = getMapDef(id);
      if (def.id !== id) return { error: `マップ ${id} がありません` };
      const w = def.rows[0].length;
      const h = def.rows.length;
      Object.assign(g.save.player, { map: id, x: Math.min(5, w - 1), y: Math.min(5, h - 1), facing: 'down' });
      const f = new FieldScene(g);
      g.scenes.reset(f);
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (let i = 0; i < 600 && (f.loading || f.fade > 0 || !f.map); i++) await frame();
      f.banner = null;
      f.player.visible = false;
      const W = 640, H = 360, T = 32;
      const mw = w * T, mh = h * T;
      const big = document.createElement('canvas');
      big.width = mw; big.height = mh;
      const bg = big.getContext('2d');
      const screen = document.getElementById('screen');
      const k = screen.width / W;
      const stops = (size, view) => {
        if (size <= view) return [0];
        const r = [];
        for (let c = 0; ; c += view - 64) { const t = Math.min(c, size - view); r.push(t); if (t >= size - view) break; }
        return r;
      };
      const offX = mw < W ? Math.floor((W - mw) / 2) : 0;
      const offY = mh < H ? Math.floor((H - mh) / 2) : 0;
      for (const ty of stops(mh, H)) {
        for (const tx of stops(mw, W)) {
          const px = Math.round((tx + 304) / T);
          const py = Math.round((ty + 164) / T);
          f.player.x = px; f.player.y = py; f.player.progress = 0;
          f.banner = null;
          await frame(); await frame();
          const cx = mw < W ? 0 : Math.max(0, Math.min(mw - W, px * T + T / 2 - W / 2));
          const cy = mh < H ? 0 : Math.max(0, Math.min(mh - H, py * T + T / 2 - H / 2));
          const vw = Math.min(W, mw), vh = Math.min(H, mh);
          bg.drawImage(screen, offX * k, offY * k, vw * k, vh * k, cx, cy, vw, vh);
        }
      }
      let outC = big;
      if (scale !== 1) {
        outC = document.createElement('canvas');
        outC.width = Math.round(mw * scale); outC.height = Math.round(mh * scale);
        const o = outC.getContext('2d');
        o.imageSmoothingEnabled = scale < 1;
        o.drawImage(big, 0, 0, outC.width, outC.height);
      }
      return { png: outC.toDataURL('image/png').split(',')[1], w, h };
    }, { id, flags, scale });
    if (data.error) { console.error(data.error); continue; }
    const file = path.join(out, `${id}.png`);
    fs.writeFileSync(file, Buffer.from(data.png, 'base64'));
    console.log(`${file} (${data.w}×${data.h} マス)`);
  }
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + errors.slice(0, 20).join('\n'));
  await browser.close();
  await server.close();
}
