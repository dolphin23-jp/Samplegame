#!/usr/bin/env node
/**
 * 主人公の 見た目（地方ごと。src/game/playerLook.ts）の 目視確認（開発用）。iPad Pro 11 の よこむきを まねた ブラウザで
 * セーブの campaign を かえて、フィールド（4 方向の 歩き）→ のりもの → トレーナー戦の はじまり（背中）→ タッグバトルの はじまり
 * → トレーナーカード を 撮る。ミハテの マップは まだ 無いので、どちらも さとやまの むらで 撮る。
 *
 * 使い方: node tools/dev/playershot.mjs [--out DIR] [--headed] [--campaign mihate|soratsugi|both]
 *   DIR/<campaign>/NN_*.png は ゲームの 画面（canvas）、DIR/<campaign>/zoom_*.png は 主人公の まわり（4 倍）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'tmp/playershot';
const which = argv.includes('--campaign') ? argv[argv.indexOf('--campaign') + 1] : 'both';
const campaigns = which === 'both' ? ['mihate', 'soratsugi'] : [which];
fs.rmSync(out, { recursive: true, force: true });

const server = await createServer({ logLevel: 'error', server: { port: 6100, strictPort: false, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: !argv.includes('--headed') });
const checks = [];
const check = (name, ok, extra = '') => { checks.push({ name, ok }); console.log(`${ok ? 'OK  ' : 'NG  '} ${name}${extra ? ` (${extra})` : ''}`); };

try {
  for (const campaign of campaigns) {
    const dir = path.join(out, campaign);
    fs.mkdirSync(dir, { recursive: true });
    const context = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.stack || e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });
    let n = 0;
    const shot = async (name) => {
      const file = path.join(dir, `${String(++n).padStart(2, '0')}_${name}.png`);
      await page.locator('canvas#screen').screenshot({ path: file, scale: 'css' });
      console.log(`  [shot] ${file}`);
    };
    const frames = (k) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
    const top = () => page.evaluate(() => window.__game.scenes.top.constructor.name);
    /** 主人公の まわり（ゲームの 160×100）を 4 倍で */
    const zoom = async (name) => {
      const png = await page.evaluate(() => {
        const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
        const c = document.createElement('canvas');
        c.width = 640; c.height = 360;
        f.render(c.getContext('2d'));
        const { ox, oy } = f.touch.origin();
        const cx = Math.max(80, Math.min(560, f.player.x * 32 + ox + 16));
        const cy = Math.max(50, Math.min(310, f.player.y * 32 + oy));
        const z = document.createElement('canvas');
        z.width = 640; z.height = 400;
        const g = z.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.drawImage(c, cx - 80, cy - 50, 160, 100, 0, 0, 640, 400);
        return z.toDataURL('image/png');
      });
      const file = path.join(dir, `zoom_${name}.png`);
      fs.writeFileSync(file, Buffer.from(png.split(',')[1], 'base64'));
      console.log(`  [zoom] ${file}`);
    };
    /** 戦闘を すてて フィールドに もどる（はじまりを 撮る だけ。結果は つかわない） */
    const endBattle = async () => {
      await page.evaluate(() => {
        const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
        window.__game.scenes.reset(f);
      });
      await frames(10);
    };

    await page.goto(url);
    await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
    await page.evaluate(async (campaign) => {
      const base = new URL(document.baseURI).pathname;
      const { FieldScene } = await import(`${base}src/overworld/field.ts`);
      const { createMonster } = await import(`${base}src/game/monster.ts`);
      const { addItem } = await import(`${base}src/game/state.ts`);
      const g = window.__game;
      for (const fl of ['intro_done', 'got_starter', 'kai_left_lab', 'got_dex']) g.save.flags[fl] = true;
      g.save.started = true;
      g.save.campaign = campaign;
      g.save.name = 'ミチ';
      g.save.party = [createMonster('hiitachi', 20, { shinyChance: 0 }), createMonster('watabo', 12, { shinyChance: 0 })];
      addItem(g.save, 'norikura', 1);
      g.save.settings.touchControls = 'touch';
      Object.assign(g.save.player, { map: 'satoyama', x: 12, y: 10, facing: 'down' });
      const f = new FieldScene(g);
      g.scenes.reset(f);
      for (let i = 0; i < 400 && (f.loading || f.fade > 0); i++) await new Promise((r) => setTimeout(r, 16));
      f.banner = null;
      window.__f = f;
    }, campaign);
    await frames(60);

    // ---------------- フィールド（4 方向）
    const look = await page.evaluate(async () => {
      const base = new URL(document.baseURI).pathname;
      const { playerLook } = await import(`${base}src/game/playerLook.ts`);
      return playerLook(window.__game.save.campaign);
    });
    console.log(`[${campaign}] ${JSON.stringify(look)}`);
    await shot('field');
    for (const facing of ['down', 'left', 'right', 'up']) {
      await page.evaluate((facing) => { window.__f.player.facing = facing; }, facing);
      await frames(2);
      await zoom(`walk_${facing}`);
    }
    const sheetOk = await page.evaluate(async () => {
      const base = new URL(document.baseURI).pathname;
      const { loadFieldArt, playerSheet } = await import(`${base}src/overworld/art.ts`);
      const art = await loadFieldArt();
      const img = playerSheet(art, window.__game.save.campaign);
      return { src: img.src ?? '', w: img.width, h: img.height };
    });
    check(`[${campaign}] フィールドの 絵は ${look.fieldPath}`, sheetOk.src.endsWith(look.fieldPath) && sheetOk.w === 384 && sheetOk.h === 48, JSON.stringify(sheetOk));

    // ---------------- のりもの
    await page.evaluate(async () => {
      const base = new URL(document.baseURI).pathname;
      const { mount } = await import(`${base}src/overworld/fieldRide.ts`);
      mount(window.__f, true);
      window.__f.player.facing = 'right';
    });
    await frames(40);
    check(`[${campaign}] 乗った`, await page.evaluate(() => window.__f.riding));
    await shot('ride');
    for (const facing of ['right', 'down', 'up']) {
      await page.evaluate((facing) => { window.__f.player.facing = facing; }, facing);
      await frames(2);
      await zoom(`ride_${facing}`);
    }
    await page.evaluate(async () => {
      const base = new URL(document.baseURI).pathname;
      const { dismount } = await import(`${base}src/overworld/fieldRide.ts`);
      dismount(window.__f);
    });

    // ---------------- トレーナー戦の はじまり（主人公の 背中）
    const startTrainer = (partner) => page.evaluate(async (partner) => {
      const base = new URL(document.baseURI).pathname;
      const { startTrainerBattle } = await import(`${base}src/battle/launch.ts`);
      const tr = { id: 'shot_kei', cls: 'ライバル', name: 'ケイ', sprite: 'mh_kei', ai: 1, prize: 10, party: [{ species: 'watabo', level: 10 }, { species: 'hokuchi', level: 10 }],
        intro: 'しょうぶだ', lose: 'まけた', after: 'またな' };
      const p = partner ? { id: 'shot_hakobe', cls: 'みならい', name: 'ハコベ', sprite: 'mh_hakobe', party: [{ species: 'watabo', level: 10 }], ai: 1 } : undefined;
      void startTrainerBattle(window.__game, window.__f, tr, p ? { partner: p } : {});
    }, partner);
    await startTrainer(false);
    for (let i = 0; i < 60 && (await top()) !== 'BattleScene'; i++) await frames(5);
    await frames(70);
    const backOk = await page.evaluate(async () => {
      const base = new URL(document.baseURI).pathname;
      const { playerLook } = await import(`${base}src/game/playerLook.ts`);
      const { trainerSprite } = await import(`${base}src/game/trainerSprites.ts`);
      const img = trainerSprite(playerLook(window.__game.save.campaign).back);
      return { src: img.src ?? '(placeholder)', h: img.height };
    });
    check(`[${campaign}] 戦闘の 背中は ${look.back}`, backOk.src.endsWith(`${look.back}.png`) && backOk.h === 156, JSON.stringify(backOk));
    await shot('battle_intro');
    await endBattle();

    // ---------------- タッグバトルの はじまり
    await startTrainer(true);
    for (let i = 0; i < 60 && (await top()) !== 'BattleScene'; i++) await frames(5);
    await frames(70);
    await shot('tag_battle_intro');
    await endBattle();

    // ---------------- トレーナーカード
    await page.evaluate(async () => {
      const base = new URL(document.baseURI).pathname;
      const { TrainerCardScene } = await import(`${base}src/ui/trainerCard.ts`);
      window.__game.scenes.push(new TrainerCardScene(window.__game));
    });
    await frames(40);
    await shot('trainer_card');
    check(`[${campaign}] エラーなし`, errors.length === 0, errors.slice(0, 3).join(' / '));
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
const bad = checks.filter((c) => !c.ok);
console.log(bad.length ? `NG: ${bad.length}` : 'ALL OK');
process.exit(bad.length ? 1 : 0);
