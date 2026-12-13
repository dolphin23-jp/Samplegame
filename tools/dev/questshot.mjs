#!/usr/bin/env node
/**
 * 依頼・ちず・つぎの 目あて・みちしるべ の 目視確認（開発用）。iPad Pro 11 の よこむきを まねた ブラウザで
 * 体験版の とちゅう（カザミし・証 1 こ）の セーブを つくり、本物の キー入力で 画面を めぐって 撮る。
 *   フィールド（依頼板と 人の「！」・みちしるべの 矢印）→ 依頼板 → 受ける → 段が すすんだ ときの お知らせ
 *   → メニュー（左上に つぎの もくてき）→ いらい（うけている・おわった）→ ちず（踏破率）→ 出口が 見える ときの 矢印
 *   → 頼む 人に 話す（見せる 依頼）→ せってい
 *
 * 使い方: node tools/dev/questshot.mjs [--out DIR] [--headed]
 *   DIR/NN_*.png は ゲームの 画面（canvas）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'tmp/questshot';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5800, strictPort: false, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: !argv.includes('--headed') });
const context = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });
const checks = [];
const check = (name, ok, extra = '') => { checks.push({ name, ok }); console.log(`${ok ? 'OK  ' : 'NG  '} ${name}${extra ? ` (${extra})` : ''}`); };

let n = 0;
async function shot(name) {
  const file = path.join(out, `${String(++n).padStart(2, '0')}_${name}.png`);
  await page.locator('canvas#screen').screenshot({ path: file, scale: 'css' });
  console.log(`  [shot] ${file}`);
}
/** フレームを待つ */
const frames = (k) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
const top = () => page.evaluate(() => window.__game.scenes.top.constructor.name);
const press = async (key, wait = 6) => { await page.keyboard.press(key); await frames(wait); };
/** フィールドが 自由に うごけるまで（会話は A で おくる。えらぶ ときは さいしょ＝はい） */
async function idle(limit = 400) {
  for (let i = 0; i < limit; i++) {
    const s = await page.evaluate(() => {
      const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
      const t = window.__game.scenes.top;
      return { top: t.constructor.name, free: t === f && !f.busy && !f.runner.running && !f.loading && f.fade === 0 && f.player.progress === 0 };
    });
    if (s.free) return true;
    if (s.top === 'MessageScene' || s.top === 'ChoiceScene') await press('z', 4);
    else if (s.top === 'PartyScene') await press('x', 8);
    else await frames(3);
  }
  return false;
}
/** その 画面に なるまで A で おくる */
async function until(name, limit = 200) {
  for (let i = 0; i < limit; i++) {
    const t = await top();
    if (t === name) return true;
    if (t === 'MessageScene' || t === 'ChoiceScene') await press('z', 4);
    else await frames(3);
  }
  return false;
}
const load = (map, x, y, facing) => page.evaluate(async ([map, x, y, facing]) => {
  const f = window.__game.scenes.stack.find((s) => s.constructor.name === 'FieldScene');
  await f.loadMap(map, x, y, facing);
  f.banner = null;
}, [map, x, y, facing]);
/** メニューの 項目を えらぶ（ラベルで） */
async function menuPick(label) {
  const idx = await page.evaluate((label) => window.__game.scenes.top.entries.findIndex((e) => e.label === label), label);
  if (idx < 0) return false;
  const cur = await page.evaluate(() => window.__game.scenes.top.cursor);
  for (let i = 0; i < (idx - cur + 20) % 20 && i < 20; i++) {
    if ((await page.evaluate(() => window.__game.scenes.top.cursor)) === idx) break;
    await press('ArrowDown', 3);
  }
  await press('z', 10);
  return true;
}

try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { FieldScene } = await import(`${base}src/overworld/field.ts`);
    const { createMonster } = await import(`${base}src/game/monster.ts`);
    const { SPECIES_LIST } = await import(`${base}src/data/species.ts`);
    const g = window.__game;
    const s = g.save;
    window.__spare = SPECIES_LIST.filter((x) => !['hokuchi', 'watabo'].includes(x.id)).map((x) => x.id);
    for (const fl of ['intro_done', 'got_starter', 'got_dex', 'kai_left_lab', 'got_town_map', 'rival1_done']) s.flags[fl] = true;
    s.started = true;
    s.badges = ['b1'];
    s.caught = ['hokuchi', 'watabo', window.__spare[0]];
    s.party = [createMonster('hokuchi', 16), createMonster('watabo', 9)];
    s.bag = { town_map: 1, dex: 1, capsule: 10, drop_m: 2 };
    s.settings.touchControls = 'touch';
    s.settings.navArrow = true;
    s.settings.questMarks = true;
    s.visited = ['home_2f', 'home_1f', 'satoyama', 'lab_in', 'route1', 'kazami', 'kazami_heal', 'trial1', 'kazami_house3'];
    // ずかんの おてつだい（受けている）・たこや（おわった。ほうこく まち）
    s.quests = { q_dex_study: { state: 'active', step: 0, day: 1 } };
    Object.assign(s.player, { map: 'kazami', x: 14, y: 18, facing: 'up' });
    g.scenes.reset(new FieldScene(g));
  });
  await idle();
  await page.evaluate(() => { window.__game.scenes.top.banner = null; });
  await frames(20);

  // ---------------- フィールド: 依頼板の「！」と 矢印（目あては 2 つめの しれん → ひがしの 2ばんどうろ）
  const nav = await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { navTarget } = await import(`${base}src/overworld/fieldNav.ts`);
    return navTarget(window.__game.scenes.top);
  });
  check('みちしるべ: カザミしの 東の 端（2ばんどうろへ）', !!nav && nav.x === 39 && nav.dir === 0, JSON.stringify(nav));
  await shot('field_board_mark_and_arrow');

  // ---------------- 依頼板
  await press('z', 12);
  check('依頼板を しらべると 一覧', (await top()) === 'QuestBoardScene', await top());
  await shot('board_list');
  await press('ArrowDown', 6);
  await shot('board_second');
  await press('ArrowUp', 6);
  // うける（カネヤマの ようす）
  await press('z', 10);
  await until('QuestBoardScene');
  await frames(8);
  await shot('board_after_accept');
  await press('x', 10);
  await idle();
  const st = await page.evaluate(() => window.__game.save.quests.b_kaneyama_news?.state);
  check('依頼板から 受けた', st === 'active', st);

  // ---------------- 段が すすんだ ときの お知らせ
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { checkQuests } = await import(`${base}src/script/quests.ts`);
    const g = window.__game;
    g.save.caught.push(...window.__spare.slice(1, 6));
    checkQuests(g);
  });
  await frames(30);
  await shot('toast_quest_done');
  check('つかまえた かずで ずかんの おてつだいが おわる', (await page.evaluate(() => window.__game.save.quests.q_dex_study.state)) === 'done');
  await frames(220);

  // ---------------- メニュー（つぎの もくてき）
  await press('Enter', 12);
  check('メニュー', (await top()) === 'StartMenu');
  await shot('menu_goal');

  // ---------------- いらい
  check('メニューに いらい', await menuPick('いらい'));
  check('いらいの きろく', (await top()) === 'QuestLogScene', await top());
  await frames(10);
  await shot('quest_log_report');
  await press('ArrowDown', 8);
  await shot('quest_log_active');
  await press('ArrowRight', 8);
  await shot('quest_log_closed_empty');
  await press('ArrowLeft', 6);
  await press('x', 8);

  // ---------------- ちず
  check('メニューに ちず', await menuPick('ちず'));
  check('ちず の 画面', (await top()) === 'MapScene', await top());
  await frames(20);
  await shot('region_map');
  await press('ArrowRight', 6);
  await press('ArrowRight', 6);
  await shot('region_map_select');
  // A で みちしるべを 切りかえる
  await press('z', 6);
  check('ちず の A で みちしるべ OFF', (await page.evaluate(() => window.__game.save.settings.navArrow)) === false);
  await press('z', 6);
  await press('x', 8);
  await press('x', 8);
  await idle();

  // ---------------- 出口が 画面に 見える ときの 矢印
  await load('kazami', 35, 20, 'right');
  await idle();
  await frames(10);
  await shot('field_arrow_on_exit');
  // 研究所の 中 → 出入口の 上に 矢印
  await load('kazami_house1', 4, 3, 'down');
  await idle();
  await frames(12);
  await shot('house_girl_mark_and_arrow');

  // ---------------- 頼む 人に 話す（見せる 依頼）
  await page.evaluate(() => {
    const f = window.__game.scenes.top;
    const girl = f.actors.find((a) => a.id === 'kazami_girl');
    // 歩きまわらない ように して となりに 立たせる（タイミングで ずれない ように）
    girl.obj = { ...girl.obj, move: 'still' };
    girl.x = 5; girl.y = 3; girl.path = []; girl.progress = 0; girl.facing = 'left';
    Object.assign(f.player, { x: 4, y: 3, facing: 'right' });
  });
  await frames(4);
  await press('z', 30);
  await shot('girl_offer');
  // 受ける → 手持ちに ひこうタイプが いないので「その こじゃ ない」
  for (let i = 0; i < 6 && (await top()) !== 'ChoiceScene'; i++) await press('z', 20);
  await shot('girl_accept_choice');
  await idle();
  check('見せる 依頼を 受けた', (await page.evaluate(() => window.__game.save.quests.q_sky_friend?.state)) === 'active');

  // ---------------- せってい
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { SettingsScene } = await import(`${base}src/ui/startMenu.ts`);
    const g = window.__game;
    const s = new SettingsScene(g, g.scenes.top);
    s.page = 2; // とけい・みち（みちしるべ）
    g.scenes.push(s);
  });
  for (let i = 0; i < 3; i++) await press('ArrowUp', 4);
  await frames(6);
  await shot('settings_rows');
  await press('x', 8);
  await idle();

  // ---------------- 旅の おわりごろの ちず（ほとんど 行った・目あては そらの さいだん）
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { MapScene } = await import(`${base}src/ui/regionMap.ts`);
    const { ALL_MAPS } = await import(`${base}src/world/maps/index.ts`);
    const { GOALS } = await import(`${base}src/world/goals.ts`);
    const g = window.__game;
    const s = g.save;
    const stop = GOALS.findIndex((x) => x.target === 'sky_altar');
    for (const x of GOALS.slice(0, stop)) {
      if (x.until.flag) s.flags[x.until.flag] = true;
      if (x.until.badge && !s.badges.includes(x.until.badge)) s.badges.push(x.until.badge);
    }
    s.visited = ALL_MAPS.filter((m) => !/sky_|kazashirube/.test(m.id)).map((m) => m.id);
    Object.assign(s.player, { map: 'amatsushima' });
    g.scenes.push(new MapScene(g));
  });
  await frames(20);
  await shot('region_map_late');
} catch (e) {
  console.error(e);
  check('最後まで うごいた', false, String(e));
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + errors.slice(0, 20).join('\n'));
  const ng = checks.filter((c) => !c.ok).length;
  console.log(`\n${checks.length - ng}/${checks.length} OK → ${out}`);
  await browser.close();
  await server.close();
  process.exit(ng || errors.length ? 1 : 0);
}
