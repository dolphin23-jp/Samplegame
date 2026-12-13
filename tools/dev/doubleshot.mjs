#!/usr/bin/env node
/**
 * ダブルバトルの 画面を 本物の 描画で 動かして 撮る（開発用の 目視確認。iPad Pro 11 の よこむきを まねる）。
 * コマンド（1 体目・2 体目）・ねらいを えらぶ（キー と タップ）・まとめて あたる技・たおれて 入れかわる・
 * 相手が 1 体だけに なった 終盤（1 対 2）を 撮る。
 *
 * 使い方: node tools/dev/doubleshot.mjs [--out DIR] [--trainer ID]
 * --trainer: world/trainers の ダブルの トレーナーと 戦う（はじまり・コマンド・さいごまで を 撮る。手持ちは Lv60）。
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const args = process.argv.slice(2);
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'tmp/doubleshots';
const trainerId = args.includes('--trainer') ? args[args.indexOf('--trainer') + 1] : null;
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5410, strictPort: false } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const page = await (await browser.newContext({ ...devices['iPad Pro 11 landscape'] })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${m.type()}] ${m.text()}`); });
const sleep = (ms) => page.waitForTimeout(ms);
let n = 0;
const shot = async (name) => {
  const file = path.join(out, `${String(++n).padStart(2, '0')}_${name}.png`);
  await page.screenshot({ path: file, scale: 'css' });
  console.log(file);
};
const press = async (key, ms = 220) => { await page.keyboard.press(key); await sleep(ms); };
/** 戦闘画面の ようす */
const st = () => page.evaluate(() => {
  const t = window.__game.scenes.top;
  if (t.constructor.name !== 'BattleScene') return { scene: t.constructor.name };
  return {
    scene: 'BattleScene', mode: t.mode, chooser: t.chooser, foes: t.b.fielded(1).length, mine: t.b.fielded(0).length,
    phase: t.b.phase, result: t.b.result, aim: t.aim ? t.aim.targets.length : 0,
  };
});
const waitFor = (fn, timeout = 30000) => page.waitForFunction(fn, null, { timeout, polling: 50 });
/** 入力まち（コマンド）まで。レベルアップの 窓などは A で すすめる */
async function untilCommand(limit = 120) {
  for (let i = 0; i < limit; i++) {
    const s = await st();
    if (s.scene === 'BattleScene' && s.mode === 'command') return s;
    if (s.scene !== 'BattleScene' && s.scene !== 'LearnMoveScene' && s.scene !== 'MessageScene' && s.scene !== 'PartyScene') return s;
    if (s.scene === 'PartyScene') { await press('z', 400); continue; }
    if (s.scene === 'LearnMoveScene') { await press('x', 300); continue; }
    await sleep(250);
  }
  return st();
}
/** キャンバスの 座標（640×360）を タップ */
async function tapAt(x, y) {
  const box = await page.locator('canvas#screen').boundingBox();
  await page.touchscreen.tap(box.x + (x * box.width) / 640, box.y + (y * box.height) / 360);
  await sleep(250);
}

try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(async (trainerId) => {
    const base = new URL(document.baseURI).pathname;
    const { FieldScene } = await import(`${base}src/overworld/field.ts`);
    const { createMonster } = await import(`${base}src/game/monster.ts`);
    const { addItem } = await import(`${base}src/game/state.ts`);
    const g = window.__game;
    Object.assign(g.save.flags, { intro_done: true, got_starter: true, got_dex: true });
    g.save.name = 'ハル';
    const mk = (sp, lv, moves) => createMonster(sp, trainerId ? 60 : lv, { shinyChance: 0, moves });
    g.save.party = [
      mk('hokuchi', 30, ['hinotama_shot', 'hibikiwataru_koe', 'ooyure', 'ouen_yell']),
      mk('chunpi', 30, ['kirimomi_kuchibashi', 'hayate_gotoku', 'kocchi_kocchi', 'matomete_guard']),
      mk('kororin', 28, ['yasegaman']),
    ];
    // あいての 種類は ずかんで 見たことが ある（こうかの札を 出す）
    for (const sp of ['watabo', 'pachahashi', 'donmushi']) if (!g.save.seen.includes(sp)) g.save.seen.push(sp);
    addItem(g.save, 'drop_s', 3); addItem(g.save, 'dex', 1);
    Object.assign(g.save.player, { map: 'satoyama', x: 15, y: 10, facing: 'down' });
    const f = new FieldScene(g);
    g.scenes.reset(f);
    for (let i = 0; i < 400 && (f.loading || f.fade > 0); i++) await new Promise((r) => setTimeout(r, 16));
    window.__f = f;
    const { startTrainerBattle } = await import(`${base}src/battle/launch.ts`);
    const { TRAINERS } = await import(`${base}src/world/trainers/index.ts`);
    const tr = trainerId ? TRAINERS[trainerId] : {
      id: 'test_pair', cls: 'なかよし', name: 'ユイと ミオ', sprite: 'girl', sprite2: 'lass', ai: 2, prize: 30, format: 'double',
      party: [{ species: 'watabo', level: 22 }, { species: 'pachahashi', level: 23 }, { species: 'donmushi', level: 22 }],
      intro: 'ふたりで いくよ！', lose: 'まけちゃった！', after: 'つよいね！',
    };
    window.__res = null;
    startTrainerBattle(g, f, tr).then((r) => { window.__res = r; });
  }, trainerId);
  await sleep(1300); await shot('intro_pair');
  await sleep(1500); await shot('intro_send');
  await untilCommand(); await sleep(300); await shot('command_slot1');
  if (trainerId) {
    // さいごまで（たたかう → 1 ばんめの 技 → ねらいは そのまま）。入れかわりは 撮る
    let k = 0;
    for (let i = 0; i < 400; i++) {
      const s = await st();
      if (s.scene === 'FieldScene') break;
      if (s.scene === 'BattleScene' && s.mode === 'command') { await press('z', 200); await press('z', 300); continue; }
      if (s.scene === 'BattleScene' && s.mode === 'target') { await press('z', 300); continue; }
      if (s.scene === 'BattleScene' && k < 6 && await page.evaluate(() => window.__game.scenes.top.disp?.some((d) => d.sink > 0.4))) { await shot(`faint_${k++}`); await sleep(400); }
      await press('z', 250);
    }
    await shot('after');
    console.log('結果:', await page.evaluate(() => window.__res));
  } else {
    // 1 体目: たたかう → ひのたまショット（相手 1 体）→ ねらいを えらぶ
    await press('z', 300); await shot('moves_slot1');
    await press('z', 400); await shot('target_select');
    await press('ArrowRight', 250); await shot('target_select_right');
    await press('ArrowDown', 250); await shot('target_select_ally');
    await press('ArrowUp', 250);
    await press('z', 400); await shot('command_slot2');
    // 2 体目で B → 1 体目に もどる
    await press('x', 300); await shot('back_to_slot1');
    // 1 体目: おおゆれ（味方にも あたる）を 見てから もどり、ひびきわたるこえ（あいて 2 体に まとめて）
    await press('z', 300); await press('ArrowDown', 150); await press('z', 400); await shot('spread_all_confirm');
    await press('x', 300); await press('ArrowUp', 150); await press('ArrowRight', 150); await press('z', 400); await shot('spread_confirm');
    await press('z', 400);
    // 2 体目: はやてのごとく → 右の 相手を タップで えらぶ
    await press('z', 300); await press('ArrowRight', 150); await press('z', 400);
    const r = await page.evaluate(() => { const t = window.__game.scenes.top; return t.monRect(1, 1); });
    await shot('slot2_target');
    await tapAt(r.x + r.w / 2, r.y + r.h / 2);
    // まとめて あたる 技の 演出
    // まとめて あたる 技: 1 体目・2 体目に 当たった ところ
    await waitFor(() => { const t = window.__game.scenes.top; const c = t.fx?.cur; return t.mode === 'steps' && c && c.hits.size >= 1 && c.ctx.user === 0; }, 20000).catch(() => {});
    await sleep(120); await shot('spread_hit_first');
    await waitFor(() => { const t = window.__game.scenes.top; const c = t.fx?.cur; return c && c.hits.size >= 2 && c.ctx.user === 0; }, 8000).catch(() => {});
    await sleep(120); await shot('spread_hit_second');
    // たおれる → 入れかわり
    for (let turn = 0; turn < 8; turn++) {
      const fainted = await waitFor(() => { const t = window.__game.scenes.top; return t.disp?.some((d) => d.sink > 0.4); }, 12000).then(() => true).catch(() => false);
      if (fainted) {
        await shot(`faint_${turn}`);
        const sent = await waitFor(() => { const t = window.__game.scenes.top; return t.disp?.some((d, p) => (p & 1) === 1 && d.visible && d.scale > 0.3 && d.scale < 0.95); }, 12000).then(() => true).catch(() => false);
        if (sent) { await shot(`replace_${turn}`); break; }
      }
      const s = await untilCommand();
      if (s.scene !== 'BattleScene') break;
      // つぎの ターン: どちらも 1 番目の 技・左の 相手
      for (let k = 0; k < 2; k++) {
        const s2 = await st();
        if (s2.mode !== 'command') break;
        await press('z', 250); await press('ArrowUp', 100); await press('ArrowLeft', 100); await press('z', 350);
        const s3 = await st();
        if (s3.mode === 'target') await press('z', 350);
      }
    }
    // 相手が 1 体だけの 終盤（1 対 2）
    for (let turn = 0; turn < 12; turn++) {
      const s = await untilCommand();
      if (s.scene !== 'BattleScene') break;
      if (s.foes === 1) { await sleep(300); await shot('endgame_1v2_command'); await press('z', 300); await press('z', 400); await shot('endgame_1v2_target'); break; }
      for (let k = 0; k < 2; k++) {
        const s2 = await st();
        if (s2.mode !== 'command') break;
        await press('z', 250); await press('ArrowUp', 100); await press('ArrowLeft', 100); await press('z', 350);
        const s3 = await st();
        if (s3.mode === 'target') await press('z', 350);
      }
    }
    // さいごまで
    for (let i = 0; i < 80; i++) {
      const s = await st();
      if (s.scene === 'FieldScene') break;
      if (s.scene === 'BattleScene' && s.mode === 'command') { await press('z', 200); await press('z', 300); const s3 = await st(); if (s3.mode === 'target') await press('z', 300); continue; }
      if (s.scene === 'BattleScene' && s.mode === 'target') { await press('z', 300); continue; }
      await press('z', 300);
    }
    await shot('after');
    console.log('結果:', await page.evaluate(() => window.__res));
  }
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + [...new Set(errors)].slice(0, 30).join('\n'));
  await browser.close();
  await server.close();
}
