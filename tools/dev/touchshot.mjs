#!/usr/bin/env node
/**
 * iPad（iPad Pro 11 の よこむき・タッチ）を まねた ブラウザで、指の操作だけで あそんでみる（開発用の目視確認）。
 * タイトル → はじめの会話（タップで送る・なまえを キーで入れる）→ フィールドを タップで歩く → 人を タップで話す
 * → 野生の たたかいを タップだけで（わざの長押し・あいてを タップ）→ スタートメニュー → てもちを ドラッグで ならびかえ
 * → バッグを ドラッグで スクロール → ボックス（見るだけ）→ せってい。
 * 指は CDP の Input.dispatchTouchEvent で うごかす（本物の タッチの イベントが 出る）。
 * 場所は 画面が 毎フレーム 登録する タップ領域（window.__game.hits）から さがす。
 *
 * 使い方: node tools/dev/touchshot.mjs [--out DIR] [--headed]
 *   DIR/NN_*.png は 画面の大きさ（CSS px）、DIR/hd/ は 2 倍（iPad の 本当の 画素）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'tmp/touch';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'hd'), { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5600, strictPort: false, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: !argv.includes('--headed') });
const context = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });
const sleep = (ms) => page.waitForTimeout(ms);
const log = (s) => console.log(s);
const checks = [];
const check = (name, ok, extra = '') => { checks.push({ name, ok }); log(`${ok ? 'OK  ' : 'NG  '} ${name}${extra ? ` (${extra})` : ''}`); };

let n = 0;
async function shot(name, hd = false) {
  const file = path.join(out, `${String(++n).padStart(2, '0')}_${name}.png`);
  await page.screenshot({ path: file, scale: 'css' });
  if (hd) await page.screenshot({ path: path.join(out, 'hd', `${String(n).padStart(2, '0')}_${name}.png`), scale: 'device' });
  log(`  [shot] ${file}`);
}

// ------------------------------------------------------------ 指
/** ゲーム座標（640×360）→ ページの座標 */
async function client(x, y) {
  const r = await page.evaluate(() => {
    const b = document.querySelector('canvas#screen').getBoundingClientRect();
    return { left: b.left, top: b.top, width: b.width, height: b.height };
  });
  return { x: r.left + (x / 640) * r.width, y: r.top + (y / 360) * r.height };
}
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p.x, y: p.y, id: 1 })) });
async function tap(x, y, hold = 60) {
  const p = await client(x, y);
  await touch('touchStart', [p]);
  await sleep(hold);
  await touch('touchEnd', []);
  await sleep(120);
}
async function press(x, y) {
  await touch('touchStart', [await client(x, y)]);
}
async function release() {
  await touch('touchEnd', []);
  await sleep(120);
}
async function drag(from, to, { steps = 14, stepMs = 16, holdEnd = 0, before } = {}) {
  const a = await client(from.x, from.y);
  const b = await client(to.x, to.y);
  await touch('touchStart', [a]);
  await sleep(40);
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    await touch('touchMove', [{ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }]);
    await sleep(stepMs);
  }
  if (holdEnd) await sleep(holdEnd);
  if (before) await before();
  await touch('touchEnd', []);
  await sleep(150);
}

// ------------------------------------------------------------ ゲームの ようす
const top = () => page.evaluate(() => {
  const g = window.__game;
  const t = g.scenes.top;
  return {
    name: t.constructor.name, mode: t.mode ?? t.phase ?? null, busy: !!t.busy, running: !!t.runner?.running,
    loading: !!t.loading, fade: t.fade ?? 0,
  };
});
/** タップ領域（id が prefix で はじまる もの）の まんなか */
const region = (prefix) => page.evaluate((p) => {
  const list = window.__game.hits.regions;
  const r = list.filter((h) => h.id === p).at(-1) ?? list.filter((h) => h.id.startsWith(p)).at(-1);
  return r ? { id: r.id, x: r.rect.x + r.rect.w / 2, y: r.rect.y + r.rect.h / 2, rect: r.rect } : null;
}, prefix);
async function tapRegion(prefix, tries = 20) {
  for (let i = 0; i < tries; i++) {
    const r = await region(prefix);
    if (r) { await tap(r.x, r.y); return r; }
    await sleep(100);
  }
  throw new Error(`タップ領域が ない: ${prefix}`);
}
async function waitTop(name, ms = 8000) {
  for (let t = 0; t < ms; t += 100) {
    const s = await top();
    if (s.name === name) return s;
    await sleep(100);
  }
  return null;
}
/** フィールドで 自由に うごけるか */
const fieldFree = () => page.evaluate(() => {
  const g = window.__game;
  const f = g.scenes.top;
  return f.constructor.name === 'FieldScene' && !f.busy && !f.runner.running && !f.loading && !(f.fade > 0);
});

/** メッセージ・選択肢・なまえ入力を タップで すすめる（フィールドで うごけるようになるまで） */
async function settle(limit = 200, onScene) {
  for (let i = 0; i < limit; i++) {
    if (await fieldFree()) return true;
    const t = await top();
    if (onScene) await onScene(t);
    if (t.name === 'NameInputScene') {
      await tapRegion('name:0:1');
      await tapRegion('name:0:0');
      await tapRegion('name:ok');
    } else if (t.name === 'ChoiceScene') {
      await tapRegion('choice:0');
    } else if (t.name === 'StarterScene') {
      await tap(320, 150);
    } else if (t.name === 'FieldScene') {
      await sleep(120);
    } else {
      await tap(320, 320);
    }
  }
  return false;
}

/** フィールドの マスの まんなか（ゲーム座標） */
const tileScreen = (tx, ty) => page.evaluate(([x, y]) => {
  const f = window.__game.scenes.top;
  const { ox, oy } = f.touch.origin();
  return { x: x * 32 + ox + 16, y: y * 32 + oy + 16 };
}, [tx, ty]);

try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await sleep(1500);
  const settings = await page.evaluate(() => ({ ...window.__game.save.settings, dpr: devicePixelRatio, w: innerWidth, h: innerHeight }));
  check('はじめての iPad では そうさボタンが「タッチだけ」', settings.touchControls === 'touch', `${settings.w}×${settings.h} dpr${settings.dpr}`);

  // ---------------- タイトル
  await shot('title', true);
  await tap(320, 200);
  await sleep(300);
  await shot('title_menu');
  await tapRegion('title:0'); // はじめから
  // スロット（からっぽの 1 を えらんでいるので 1 回の タップで けってい）→ 地方
  await waitTop('SlotScene');
  await sleep(300);
  await shot('title_slots');
  await tapRegion('slot:0');
  await waitTop('CampaignScene');
  await sleep(300);
  await shot('title_campaign');
  // ミハテは じゅんびちゅう（えらんでも はじまらない）
  await tapRegion('campaign:0');
  await tapRegion('campaign:0');
  await sleep(200);
  check('じゅんびちゅうの 地方は えらべない', (await top()).name === 'CampaignScene');
  await shot('title_campaign_notready');
  await tapRegion('campaign:1');
  await tapRegion('campaign:1');
  let reached = false;
  for (let i = 0; i < 100 && !reached; i++) {
    reached = await page.evaluate(() => window.__game.scenes.stack?.some?.((s) => s.constructor.name === 'FieldScene') ?? window.__game.scenes.top.constructor.name !== 'TitleScene');
    if (!reached) await sleep(100);
  }
  check('タイトルから フィールドへ', reached);

  // ---------------- はじめの会話（タップで送る）
  let firstMsg = false;
  let nameShot = false;
  await settle(300, async (t) => {
    if (!firstMsg && t.name === 'MessageScene') { firstMsg = true; await sleep(600); await shot('intro_message', true); }
    if (!nameShot && t.name === 'NameInputScene') { nameShot = true; await sleep(300); await shot('name_input', true); }
  });
  check('はじめの会話を タップで すすめた', await fieldFree());
  const intro = await page.evaluate(() => ({ name: window.__game.save.name, intro: !!window.__game.save.flags.intro_done }));
  check('なまえを タッチの キーで 入れた', intro.name.length > 0, intro.name);
  await shot('field_start');

  // ---------------- タップで 歩く
  const pos = () => page.evaluate(() => { const p = window.__game.scenes.top.player; return { x: p.x, y: p.y }; });
  const start = await pos();
  const target = await page.evaluate(() => {
    const f = window.__game.scenes.top;
    const p = f.player;
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2], [2, 0], [-2, 0], [0, 2]]) {
      const x = p.x + dx;
      const y = p.y + dy;
      if (x >= 0 && y >= 0 && x < f.map.w && y < f.map.h && !f.blocked(x, y) && !f.warpAt?.(x, y)) return { x, y };
    }
    return null;
  });
  if (target) {
    const s = await tileScreen(target.x, target.y);
    await tap(s.x, s.y);
    await sleep(150);
    await shot('walk_marker', true);
    for (let i = 0; i < 40; i++) { const p = await pos(); if (p.x === target.x && p.y === target.y) break; await sleep(100); }
    const p = await pos();
    check('タップした マスまで 歩いた', p.x === target.x && p.y === target.y, `${start.x},${start.y} → ${p.x},${p.y}`);
  } else check('タップで 歩く（行ける マスが ない）', false);

  // ---------------- 長押しで スティック（押した所から 指を ずらした 向きへ 歩きつづける）
  {
    const p0 = await pos();
    const free = await page.evaluate(() => {
      const f = window.__game.scenes.top;
      const p = f.player;
      for (const d of [-1, 1]) if (!f.blocked(p.x + d, p.y) && !f.blocked(p.x + d * 2, p.y)) return d;
      return 0;
    });
    if (free) {
      const c = await tileScreen(p0.x, p0.y + 2);
      const a = await client(c.x, c.y);
      await touch('touchStart', [a]);
      await sleep(500);
      const b = await client(c.x + free * 30, c.y);
      await touch('touchMove', [b]);
      await sleep(250);
      await shot('field_stick');
      await sleep(300);
      await touch('touchEnd', []);
      await sleep(400);
      const p1 = await pos();
      check('長押しの スティックで 歩いた', Math.sign(p1.x - p0.x) === free, `${p0.x},${p0.y} → ${p1.x},${p1.y}`);
    }
  }

  // ---------------- 出入口（かいだん）を タップして となりの マップへ
  const warp = await page.evaluate(() => {
    const f = window.__game.scenes.top;
    for (let y = 0; y < f.map.h; y++) for (let x = 0; x < f.map.w; x++) if (f.warpAt(x, y)) return { x, y, map: f.map.id };
    return null;
  });
  if (warp) {
    const s = await tileScreen(warp.x, warp.y);
    await tap(s.x, s.y);
    let moved = false;
    for (let i = 0; i < 80 && !moved; i++) {
      moved = await page.evaluate((m) => { const f = window.__game.scenes.top; return f.constructor.name === 'FieldScene' && f.map?.id !== m && !f.loading; }, warp.map);
      if (!moved) await sleep(100);
    }
    await settle(60);
    const now = await page.evaluate(() => window.__game.scenes.top.map?.id);
    check('出入口を タップして となりの マップへ', moved, `${warp.map} → ${now}`);
    await sleep(300);
    await shot('field_next_map');
  }

  // ---------------- 人を タップで 話す
  const npc = await page.evaluate(() => {
    const f = window.__game.scenes.top;
    const a = f.actors.find((x) => x.visible && x !== f.player && (x.obj?.script || x.obj?.text));
    return a ? { x: a.x, y: a.y, id: a.id } : null;
  });
  if (npc) {
    const s = await tileScreen(npc.x, npc.y);
    await tap(s.x, s.y);
    let talked = false;
    for (let i = 0; i < 60 && !talked; i++) {
      const t = await top();
      talked = t.name === 'MessageScene' || t.name === 'ChoiceScene';
      if (!talked) await sleep(100);
    }
    if (talked) { await sleep(500); await shot('npc_talk', true); }
    check('人を タップして 話しかけた', talked, npc.id);
    await settle(80);
  } else log('  （話しかける人が いない マップ）');

  // ---------------- 野生の たたかい（タップだけ）
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { createMonster } = await import(`${base}src/game/monster.ts`);
    const { addItem } = await import(`${base}src/game/state.ts`);
    const g = window.__game;
    const s = g.save;
    if (s.party.length < 2) {
      s.party.push(createMonster('hokuchi', 14, { shinyChance: 0 }), createMonster('chunpi', 9, { shinyChance: 0 }), createMonster('watabo', 8, { shinyChance: 0 }));
    }
    // 前に 見たことがある あいて（わざの こうかの札が 出る）
    if (!s.seen.includes('watabo')) s.seen.push('watabo');
    for (const id of ['drop_s', 'capsule', 'good_capsule', 'drop_m', 'drop_l', 'revive', 'pp_drop', 'cure_all', 'x_atk', 'x_def', 'switch_bell', 'hidden_drop', 'nature_mint']) addItem(s, id, 3);
    s.flags.got_starter = true;
  });
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { startWildBattle } = await import(`${base}src/battle/launch.ts`);
    window.__res = null;
    startWildBattle(window.__game, window.__game.scenes.top, 'watabo', 5).then((r) => { window.__res = r; });
  });
  const battleTop = () => page.evaluate(() => {
    const t = window.__game.scenes.top;
    return { name: t.constructor.name, mode: t.mode ?? null };
  });
  let shownCommand = false;
  let shownMoves = false;
  let usedTaps = 0;
  for (let i = 0; i < 400; i++) {
    const res = await page.evaluate(() => window.__res);
    if (res) break;
    const t = await battleTop();
    if (t.name === 'BattleScene' && t.mode === 'command') {
      if (!shownCommand) {
        shownCommand = true;
        await shot('battle_command', true);
        // あいてを タップ → ようすの窓
        await tap(470, 120);
        await sleep(200);
        const info = await page.evaluate(() => window.__game.scenes.top.hud.info);
        check('あいてを タップで ようすの窓', info === 1);
        await shot('battle_foe_info', true);
        await tap(320, 180);
        await sleep(150);
      }
      await tapRegion('bt:cmd:0');
      usedTaps++;
      continue;
    }
    if (t.name === 'BattleScene' && t.mode === 'moves') {
      if (!shownMoves) {
        shownMoves = true;
        await sleep(200);
        await shot('battle_moves', true);
        const r = await region('bt:move:0');
        await press(r.x, r.y);
        await sleep(700);
        const detail = await page.evaluate(() => window.__game.scenes.top.hud.detail);
        check('わざを 長押しで せつめい', detail === 0);
        await shot('battle_move_detail', true);
        await release();
        const after = await page.evaluate(() => ({ d: window.__game.scenes.top.hud.detail, m: window.__game.scenes.top.mode }));
        check('はなすと せつめいが 閉じて わざは 出ない', after.d === null && after.m === 'moves');
      }
      // いちばん 威力の ある わざ
      const best = await page.evaluate(async () => {
        const base = new URL(document.baseURI).pathname;
        const { MOVES } = await import(`${base}src/data/moves.ts`);
        const b = window.__game.scenes.top.b;
        let k = 0;
        b.player.mon.moves.forEach((s, i) => { if ((MOVES[s.id]?.power ?? 0) > (MOVES[b.player.mon.moves[k].id]?.power ?? 0) && s.pp > 0) k = i; });
        return k;
      });
      await tapRegion(`bt:move:${best}`);
      usedTaps++;
      continue;
    }
    await tap(320, 320);
  }
  const res = await page.evaluate(() => window.__res);
  check('野生の たたかいを タップだけで おえた', !!res, `${res} / ${usedTaps} かい えらんだ`);
  await settle(100);

  // ---------------- スタートメニュー → てもちを ドラッグで ならびかえ
  await tapRegion('field:menu');
  await waitTop('StartMenu', 3000);
  await sleep(200);
  await shot('start_menu', true);
  const openEntry = async (id, scene) => {
    for (let i = 0; i < 3; i++) {
      await tapRegion(`menu:${id}`);
      await sleep(250);
      if ((await top()).name === scene) return true;
    }
    return false;
  };
  check('メニューの「モンスター」を タップで ひらく', await openEntry('party', 'PartyScene'));
  await sleep(300);
  const before = await page.evaluate(() => window.__game.save.party.map((m) => m.species));
  const a = await region('party:0');
  const b = await region('party:1');
  await drag(a, b, { holdEnd: 150, before: () => shot('party_drag', true) });
  await sleep(200);
  const after = await page.evaluate(() => window.__game.save.party.map((m) => m.species));
  check('てもちを ドラッグで ならびかえた', after[0] === before[1] && after[1] === before[0], `${before.join(',')} → ${after.join(',')}`);
  // 長押しで つよさ
  const c = await region('party:2');
  await press(c.x, c.y);
  await sleep(650);
  await release();
  const sum = await top();
  check('長押しで つよさを みる', sum.name === 'SummaryScene');
  if (sum.name === 'SummaryScene') {
    await tapRegion('sum:tab:2');
    await sleep(200);
    await shot('summary_moves');
    await tapRegion('sum:back');
  }
  await tapRegion('party:back');
  await sleep(300);

  // ---------------- バッグ（タブと ドラッグの スクロール）
  check('メニューの「バッグ」を ひらく', await openEntry('bag', 'BagScene'));
  await sleep(200);
  await tapRegion('bag:tab:0');
  await sleep(150);
  const r0 = await region('bag:row:0');
  const r5 = await region('bag:row:5');
  if (r0 && r5) {
    await drag(r5, r0, { steps: 6, stepMs: 12 });
    for (let i = 0; i < 30; i++) { const m = await page.evaluate(() => window.__game.scenes.top.scroller.moving); if (!m) break; await sleep(60); }
    const topRow = await page.evaluate(() => window.__game.scenes.top.top);
    check('バッグの 一覧を ドラッグで スクロール', topRow > 0, `top=${topRow}`);
  }
  await shot('bag', true);
  await tapRegion('bag:back');
  await sleep(300);

  // ---------------- ボックス（メニューからは 見るだけ）
  check('メニューの「ボックス」を ひらく', await openEntry('box', 'BoxScene'));
  await sleep(300);
  const access = await page.evaluate(() => ({ a: window.__game.scenes.top.access, map: window.__game.scenes.stack?.[0]?.map?.id }));
  log(`  [box] ${JSON.stringify(access)}`);
  // てもちから ボックスへ ドラッグ → パソコンの ない所では ことわられる
  const from = await region('box:party:0');
  const to = await region('box:cell:7');
  const partyBefore = await page.evaluate(() => window.__game.save.party.length);
  await drag(from, to, { holdEnd: 100 });
  await sleep(300);
  const partyAfter = await page.evaluate(() => window.__game.save.party.length);
  check('パソコンの ない所では てもちを あずけられない（見るだけ）', access.a !== 'view' || partyAfter === partyBefore, `access=${access.a}`);
  await shot('box_view', true);
  for (let i = 0; i < 5 && (await top()).name !== 'BoxScene'; i++) await tap(320, 320);
  await tapRegion('box:back');
  await sleep(300);

  // ---------------- せってい
  check('メニューの「せってい」を ひらく', await openEntry('settings', 'SettingsScene'));
  await sleep(300);
  await shot('settings', true);
  const speed0 = await page.evaluate(() => window.__game.save.settings.textSpeed);
  await tapRegion(`set:textSpeed:${speed0 === 2 ? 1 : 2}`);
  check('せっていの 札を タップで かえる', (await page.evaluate(() => window.__game.save.settings.textSpeed)) !== speed0);
  await tapRegion('set:back');
  await sleep(200);
  check('せっていを「もどる」で とじる', (await top()).name !== 'SettingsScene');
} catch (e) {
  errors.push(String(e.stack || e));
  await shot('error').catch(() => {});
} finally {
  await browser.close();
  await server.close();
}
const ng = checks.filter((c) => !c.ok);
if (errors.length) { log('--- errors'); for (const e of errors) log(e); }
log(`RESULT: ${ng.length || errors.length ? 'NG' : 'OK'} (${checks.length - ng.length}/${checks.length})`);
process.exit(ng.length || errors.length ? 1 : 0);
