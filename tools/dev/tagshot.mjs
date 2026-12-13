#!/usr/bin/env node
/**
 * タッグバトル（味方トレーナーと 2 対 2）の 画面を 本物の 描画で 動かして 撮る（開発用の 目視確認。iPad Pro 11 の よこむきを まねる）。
 * はじまり（プレイヤーと 味方トレーナーが すべりこむ）・コマンド（プレイヤーの 1 体だけ）・味方の こうげき・
 * 味方の モンスターが たおれて 入れかわる・勝ったところ を 撮る。
 *
 * 使い方: node tools/dev/tagshot.mjs [--out DIR] [--trainer ID] [--double] [--big]
 * --trainer: 相手（ダブルの トレーナー。省略は 3ばんどうろの やまびこ きょうだい route3_pair）
 * --double:  タッグでは なく ふつうの ダブル（こちらの 手持ちに 味方の 2 体を まぜる。こちら側の 配置の くらべ用）
 * --big:     こちらの 2 体を 大きい 種族に する（背中の 絵の 重なりの 確認用）
 * 手持ちと 味方は パイロットの 3 種（ワタボウシ・シオカゼ・ルーンマスク）。味方の 1 体めは HP を へらして はじめ、
 * 入れかわりが はやく 見えるように する。
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const out = opt('--out', 'tmp/tagshots');
const trainerId = opt('--trainer', 'route3_pair');
const plainDouble = args.includes('--double');
const big = args.includes('--big');
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5420, strictPort: false } });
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
/** 戦闘画面の ようす（msg は いま 出ている ことば） */
const st = () => page.evaluate(() => {
  const t = window.__game.scenes.top;
  if (t.constructor.name !== 'BattleScene') return { scene: t.constructor.name };
  const m = t.msg;
  return {
    scene: 'BattleScene', mode: t.mode, chooser: t.chooser, foes: t.b.fielded(1).length, mine: t.b.fielded(0).length,
    phase: t.b.phase, result: t.b.result, msg: (m.pages[m.page] ?? []).join(''),
    user: t.fx?.cur ? t.fx.cur.ctx.user : -1, enemyShown: t.showTrainer.enemy,
  };
});
/** 入力まち（コマンド）まで。レベルアップの 窓などは A で すすめる */
async function untilCommand(limit = 160) {
  for (let i = 0; i < limit; i++) {
    const s = await st();
    if (s.scene === 'BattleScene' && s.mode === 'command') return s;
    if (s.scene !== 'BattleScene' && s.scene !== 'LearnMoveScene' && s.scene !== 'MessageScene' && s.scene !== 'PartyScene') return s;
    if (s.scene === 'PartyScene') { await press('z', 400); continue; }
    if (s.scene === 'LearnMoveScene') { await press('x', 300); continue; }
    await sleep(200);
  }
  return st();
}
/** 1 ターぶんの コマンド（たたかう → 1 ばんめの 技 → ねらいは そのまま。ダブルは 2 体ぶん） */
async function commandTurn() {
  for (let k = 0; k < 2; k++) {
    const s = await st();
    if (s.mode !== 'command') return;
    await press('z', 250); await press('ArrowUp', 100); await press('ArrowLeft', 100); await press('z', 350);
    const s2 = await st();
    if (s2.mode === 'target') await press('z', 350);
  }
}

try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(async ({ trainerId, plainDouble, big }) => {
    const base = new URL(document.baseURI).pathname;
    const { FieldScene } = await import(`${base}src/overworld/field.ts`);
    const { createMonster, maxHp } = await import(`${base}src/game/monster.ts`);
    const { addItem } = await import(`${base}src/game/state.ts`);
    const { startBattle, battleBgFor } = await import(`${base}src/battle/launch.ts`);
    const { buildTrainerParty } = await import(`${base}src/battle/party.ts`);
    const { TRAINERS } = await import(`${base}src/world/trainers/index.ts`);
    const g = window.__game;
    Object.assign(g.save.flags, { intro_done: true, got_starter: true, got_dex: true });
    g.save.name = 'ハル';
    const mk = (sp, lv, moves) => createMonster(sp, lv, { shinyChance: 0, moves });
    g.save.party = big
      ? [mk('shimakujira', 30), mk('kodairyu', 30)]
      : [mk('shiokaze', 25, ['wata_atari', 'hibikiwataru_koe', 'ooyure', 'soyokaze_march']), mk('watabo', 25)];
    // 味方トレーナー（ためしの ハコベ。パイロットの 2 種）
    const partnerDef = {
      id: 'tagshot', cls: 'ナガメの じょしゅ', name: 'ハコベ', sprite: 'girl', ai: 2,
      party: big ? [{ species: 'tsuchinomiya', level: 28 }, { species: 'runemask', level: 28 }]
        : [{ species: 'runemask', level: 28 }, { species: 'watabo', level: 28 }],
    };
    const partnerParty = partnerDef.party.map((p) => createMonster(p.species, p.level, { shinyChance: 0 }));
    // 入れかわりを はやく 見る: 味方の 1 体めは HP を へらして はじめる
    partnerParty[0].hp = Math.max(1, Math.floor(maxHp(partnerParty[0]) * 0.18));
    for (const sp of ['jariko', 'moguta', 'urokoro', 'kiraseki']) if (!g.save.seen.includes(sp)) g.save.seen.push(sp);
    addItem(g.save, 'drop_s', 3); addItem(g.save, 'dex', 1);
    Object.assign(g.save.player, { map: 'satoyama', x: 15, y: 10, facing: 'down' });
    const f = new FieldScene(g);
    g.scenes.reset(f);
    for (let i = 0; i < 400 && (f.loading || f.fade > 0); i++) await new Promise((r) => setTimeout(r, 16));
    const tr = TRAINERS[trainerId];
    if (plainDouble) g.save.party.push(...partnerParty);
    window.__res = null;
    startBattle(g, {
      kind: 'trainer', enemy: buildTrainerParty(tr), trainer: tr, bg: battleBgFor(f.map.def), bgm: 'trainer_battle',
      place: 'other', weather: null, format: 'double', opts: { aiLevel: tr.ai ?? 2, prizeBase: tr.prize ?? 40 },
      ...(plainDouble ? {} : { partner: { def: partnerDef, party: partnerParty } }),
    }).then((r) => { window.__res = r; });
  }, { trainerId, plainDouble, big });
  await sleep(700); await shot('intro_slide');
  await sleep(700); await shot('intro_pair');
  // くりだす ところ（味方トレーナーの「○○を くりだした！」）
  await page.waitForFunction(() => { const t = window.__game.scenes.top; const m = t.msg; return !m.done && (m.pages[m.page] ?? []).join('').includes('くりだした') && t.disp[2]?.visible; }, null, { timeout: 15000 }).catch(() => {});
  await sleep(500); await shot('intro_send');
  let s = await untilCommand(); await sleep(300); await shot('command');
  // わざ・ねらい（1 体ぶん）
  await press('z', 300); await shot('moves');
  await press('z', 400);
  if ((await st()).mode === 'target') { await shot('target'); await press('z', 350); }
  if ((await st()).mode === 'command') await commandTurn(); // ふつうの ダブルの 2 体め
  // 味方の こうげき・たおれて 入れかわる・勝つ
  const want = { attack: false, faint: false, switch: false, victory: false };
  let lastMsg = '';
  for (let i = 0; i < 900; i++) {
    s = await st();
    if (s.scene === 'FieldScene') break;
    if (s.scene === 'BattleScene' && s.mode === 'command') { await commandTurn(); continue; }
    if (s.scene === 'BattleScene' && s.mode === 'target') { await press('z', 300); continue; }
    if (s.scene !== 'BattleScene') { await press('z', 300); continue; }
    if (process.env.TAGSHOT_LOG && s.msg && s.msg !== lastMsg) console.log('  ', s.msg, s.user);
    lastMsg = s.msg;
    // 味方の 技の 演出（表示の 番号 2 = こちらの 右）
    if (!want.attack && s.user === 2) { want.attack = true; await sleep(200); await shot('partner_attack'); }
    if (!want.faint && /^ハコベ: .+もどって/.test(s.msg)) { want.faint = true; await shot('partner_faint'); }
    if (!want.switch && want.faint && /^ハコベは .+くりだした/.test(s.msg)) {
      want.switch = true;
      await page.waitForFunction(() => { const d = window.__game.scenes.top.disp?.[2]; return d && d.visible && d.scale >= 1 && d.info; }, null, { timeout: 8000 }).catch(() => {});
      await shot('partner_switch');
    }
    if (!want.victory && s.result === 'win' && s.enemyShown) { want.victory = true; await sleep(600); await shot('victory'); }
    await sleep(60);
  }
  await shot('after');
  console.log('結果:', await page.evaluate(() => window.__res), '撮れたもの:', JSON.stringify(want));
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + [...new Set(errors)].slice(0, 30).join('\n'));
  await browser.close();
  await server.close();
}
