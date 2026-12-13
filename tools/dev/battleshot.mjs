#!/usr/bin/env node
/**
 * 戦闘画面を本物の描画で動かして、場面ごとに撮る（開発用の目視確認）。
 * 野生戦（たたかう・バッグ・モンスター・技を選んで攻撃・勝って経験値）と、トレーナー戦（くりだし・勝って賞金）。
 *
 * 使い方: node tools/dev/battleshot.mjs [--out DIR] [--party id:lv,id:lv] [--wild id:lv] [--trainer id:lv,id:lv]
 *   （--party は 手持ち、--wild は 野生戦の 相手、--trainer は トレーナー戦の 相手。省くと いつもの 組み合わせ）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'tmp/battleshots';
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
/** 'id:lv,id:lv' → [{ species, level }] */
const mons = (t) => t.split(',').map((x) => { const [species, lv] = x.split(':'); return { species, level: Number(lv) || 10 }; });
const PARTY = mons(opt('--party', 'hokuchi:15,chunpi:12'));
const WILD = mons(opt('--wild', 'watabo:7'))[0];
const TRAINER = mons(opt('--trainer', 'pachahashi:6,kororin:5'));
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5400, strictPort: false } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
const sleep = (ms) => page.waitForTimeout(ms);
let n = 0;
const shot = async (name) => {
  const file = path.join(out, `${String(++n).padStart(2, '0')}_${name}.png`);
  await page.locator('canvas#screen').screenshot({ path: file });
  console.log(file);
};
const top = () => page.evaluate(() => { const t = window.__game.scenes.top; return { name: t.constructor.name, mode: t.mode ?? null }; });
const press = async (key, ms = 250) => { await page.keyboard.press(key); await sleep(ms); };
/** 戦闘のコマンド待ちになるまで A で進める */
async function untilCommand(limit = 60) {
  for (let i = 0; i < limit; i++) {
    const t = await top();
    if (t.name === 'BattleScene' && (t.mode === 'command' || t.mode === 'moves')) return true;
    if (t.name !== 'BattleScene' && t.name !== 'MessageScene' && t.name !== 'LearnMoveScene' && t.name !== 'ChoiceScene') return false;
    await press('z', 400);
  }
  return false;
}
async function untilField(limit = 80) {
  for (let i = 0; i < limit; i++) {
    const t = await top();
    if (t.name === 'FieldScene') return true;
    if (t.name === 'ChoiceScene') await press('x', 300);
    else await press('z', 400);
  }
  return false;
}

try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(async (PARTY) => {
    const base = new URL(document.baseURI).pathname;
    const { FieldScene } = await import(`${base}src/overworld/field.ts`);
    const { createMonster } = await import(`${base}src/game/monster.ts`);
    const { addItem } = await import(`${base}src/game/state.ts`);
    const g = window.__game;
    Object.assign(g.save.flags, { intro_done: true, got_starter: true, got_dex: true });
    g.save.name = 'ハル';
    g.save.party = PARTY.map((p) => createMonster(p.species, p.level, { shinyChance: 0 }));
    addItem(g.save, 'capsule', 5); addItem(g.save, 'drop_s', 3); addItem(g.save, 'dex', 1);
    Object.assign(g.save.player, { map: 'satoyama', x: 15, y: 10, facing: 'down' });
    const f = new FieldScene(g);
    g.scenes.reset(f);
    for (let i = 0; i < 400 && (f.loading || f.fade > 0); i++) await new Promise((r) => setTimeout(r, 16));
    window.__f = f;
  }, PARTY);
  await sleep(500);
  await shot('field');
  // ---------------- 野生戦
  await page.evaluate(async (WILD) => {
    const base = new URL(document.baseURI).pathname;
    const { startWildBattle } = await import(`${base}src/battle/launch.ts`);
    window.__res = null;
    startWildBattle(window.__game, window.__f, WILD.species, WILD.level).then((r) => { window.__res = r; });
  }, WILD);
  await sleep(900); await shot('wild_intro_a');
  await sleep(900); await shot('wild_intro_b');
  await untilCommand(); await sleep(300); await shot('wild_command');
  const home = async () => { await press('ArrowUp', 120); await press('ArrowLeft', 120); };
  await home(); await press('ArrowRight'); await press('z', 500); await shot('bag');
  await press('x', 500);
  await untilCommand();
  await home(); await press('ArrowDown'); await press('z', 500); await shot('party');
  await press('x', 500);
  await untilCommand();
  await home(); await press('z', 500); await shot('moves');
  await press('z', 700); await shot('attack_1');
  await sleep(700); await shot('attack_2');
  for (let i = 0; i < 6; i++) {
    const ok = await untilCommand(30);
    if (!ok) break;
    const t = await top();
    if (t.mode === 'command') { await home(); await press('z', 400); }
    await press('z', 900);
    await shot(`turn_${i}`);
  }
  await untilField(); await sleep(600); await shot('after_wild');
  console.log('野生戦の結果:', await page.evaluate(() => window.__res));
  // ---------------- トレーナー戦
  await page.evaluate(async (TRAINER) => {
    const base = new URL(document.baseURI).pathname;
    const { startTrainerBattle } = await import(`${base}src/battle/launch.ts`);
    const tr = {
      id: 'test_kai', cls: 'おさななじみ', name: 'カイ', sprite: 'kai', ai: 2, prize: 32,
      party: TRAINER,
      intro: 'しょうぶだ！', lose: 'くっそー！ つぎは まけないからな！', after: 'またな！',
    };
    window.__res = null;
    startTrainerBattle(window.__game, window.__f, tr).then((r) => { window.__res = r; });
  }, TRAINER);
  await sleep(1000); await shot('trainer_intro_a');
  await sleep(1200); await shot('trainer_intro_b');
  await untilCommand(); await sleep(300); await shot('trainer_command');
  for (let i = 0; i < 10; i++) {
    const ok = await untilCommand(30);
    if (!ok) break;
    const t = await top();
    if (t.mode === 'command') await press('z', 400);
    await press('z', 900);
    if (i < 4) await shot(`trainer_turn_${i}`);
  }
  for (let i = 0; i < 30; i++) {
    const t = await top();
    if (t.name === 'FieldScene') break;
    await press('z', 500);
    if (i % 3 === 0) await shot(`trainer_end_${i}`);
  }
  console.log('トレーナー戦の結果:', await page.evaluate(() => window.__res));
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + [...new Set(errors)].slice(0, 30).join('\n'));
  await browser.close();
  await server.close();
}
