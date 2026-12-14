#!/usr/bin/env node
/**
 * 顔絵・カットイン・せっていの ページ の 目視確認（開発用）。iPad Pro 11 の よこむきを まねた ブラウザで
 * フィールドの 上に 会話の 窓を 出して 撮る。
 *   ミハテの 登場人物 ぜんいんの 会話（顔絵つき）→ 顔絵の ない 会話 → ボス・ライバルの カットイン → せってい（3 ページ）
 *
 * 使い方: node tools/dev/faceshot.mjs [--out DIR] [--headed]
 *   DIR/NN_*.png は ゲームの 画面（canvas）
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'tmp/faceshot';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5900, strictPort: false, hmr: false, watch: null } });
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
const frames = (k) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
const top = () => page.evaluate(() => window.__game.scenes.top.constructor.name);
const press = async (key, wait = 6) => { await page.keyboard.press(key); await frames(wait); };

/** 1 人ずつの せりふ（顔の 表情は CAST の 名前で） */
const LINES = [
  ['player', null, '……ここが ミハテ地方か。'],
  ['nagame', 'にっこり', 'ようこそ ミハテへ！ 地図の 白い ところを いっしょに うめていこうね。'],
  ['kei', null, 'ふん、地図なんて 走れば 勝手に 描ける。'],
  ['hakobe', null, 'とどけもの です！ ハンコ くださいっ！'],
  ['ito', null, 'この 糸は ね、むかしの 道を おぼえて いるのよ。'],
  ['abumi', null, 'にかっ！ 港の 船は ぜんぶ おれが 見てるぜ。'],
  ['kuga', null, '……白い ところは 白い ままで いい。'],
  ['fusen', null, 'しおりの 番号は ここに 書いて おきますね。'],
  ['nijimi', null, 'ほらほら、目を はなすと ボールが ふえるよ？'],
  ['tabi', 'わらう', 'かぜみちに のれば あっと いうまさ！'],
  ['koma', 'なきそう', '…… かあちゃん……。'],
  ['hishi', null, 'あら、 にがかった？ よく きく しょうこ よ'],
  ['hani', 'にっ', 'てっぺんまで のぼった もん が かち！'],
  ['yasuri', 'めがね', '……すこし、 ずれて います ね'],
  ['zarame', 'あまいもの', '……さむいの、 へいき'],
  ['yumeji', null, 'ほしは した にも ある。'],
  ['otogi', 'ないしょ', 'むかし むかし…… と いっても、 きのうの はなし だけどね'],
  ['touge', 'きあい', 'はしって、 とんで、 なぐる！ それで ぜんぶ！'],
  ['bokashi', null, '…… ここから さきへは いかせない。'],
  ['tsuzuri', null, '…… おおきく なったね、 ケイ。'],
  ['kasure', 'つめたい', 'ちずなど、 ぜんぶ きりに しずめて やる。'],
  ['usuzumi', null, 'うばわれる まえに、 かくすの。'],
];

try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { FieldScene } = await import(`${base}src/overworld/field.ts`);
    const { createMonster } = await import(`${base}src/game/monster.ts`);
    const g = window.__game;
    for (const fl of ['intro_done', 'got_starter', 'kai_left_lab']) g.save.flags[fl] = true;
    g.save.started = true;
    g.save.party = [createMonster('hokuchi', 12)];
    g.save.settings.touchControls = 'touch';
    Object.assign(g.save.player, { map: 'satoyama', x: 12, y: 10, facing: 'down' });
    g.scenes.reset(new FieldScene(g));
  });
  await frames(60);
  await page.evaluate(() => { window.__game.scenes.top.banner = null; });

  // ---------------- 会話（顔絵つき）
  for (const [who, expr, text] of LINES) {
    const face = await page.evaluate(async ([who, expr, text]) => {
      const base = new URL(document.baseURI).pathname;
      const { MessageScene } = await import(`${base}src/ui/message.ts`);
      const { CAST, castFace } = await import(`${base}src/world/mihate/cast.ts`);
      const g = window.__game;
      const face = castFace(who, expr);
      window.__msgDone = false;
      g.scenes.push(new MessageScene(g, text, () => { window.__msgDone = true; }, who === 'player' ? undefined : CAST[who].name, face));
      return face;
    }, [who, expr, text]);
    await frames(90); // 顔絵の 読みこみ・文字送り
    const shown = await page.evaluate(async () => {
      const base = new URL(document.baseURI).pathname;
      const { faceNow } = await import(`${base}src/ui/faces.ts`);
      const id = window.__game.scenes.top.shownFace;
      return id ? { id, w: faceNow(id)?.naturalWidth ?? 0 } : null;
    });
    check(`${who} の 顔絵が 出る`, shown?.id === face && shown.w === 96, face);
    await shot(`say_${who}`);
    for (let i = 0; i < 6 && (await top()) === 'MessageScene'; i++) await press('z', 8);
  }

  // ---------------- 顔絵の ない 会話・ない 顔絵
  for (const [name, face] of [['なし', undefined], ['ない顔', 'mh_nobody_none']]) {
    await page.evaluate(async ([name, face]) => {
      const base = new URL(document.baseURI).pathname;
      const { MessageScene } = await import(`${base}src/ui/message.ts`);
      const g = window.__game;
      g.scenes.push(new MessageScene(g, '顔絵が ない ときは いつもの 窓。', undefined, name, face));
    }, [name, face]);
    await frames(60);
    const shown = await page.evaluate(() => window.__game.scenes.top.shownFace ?? null);
    check(`顔絵 ${face ?? 'なし'} → 窓だけ`, shown === null);
    await shot(`say_noface_${face ? 'missing' : 'none'}`);
    for (let i = 0; i < 6 && (await top()) === 'MessageScene'; i++) await press('z', 8);
  }

  // ---------------- カットイン
  const CUTS = [['ライバル', 'ケイ', 'mh_kei_determined'], ['とうだいもり', 'アブミ', 'mh_abumi_serious'], ['？？？', 'クガ', 'mh_kuga_stern'],
    ['しるべもり', 'ヒシ', 'mh_hishi_serious'], ['しるべもり', 'ハニ', 'mh_hani_fierce'], ['ヨハクだん かんぶ', 'ボカシ', 'mh_bokashi_mask_fight']];
  for (const [cls, name, face] of CUTS) {
    await page.evaluate(async ([cls, name, face]) => {
      const base = new URL(document.baseURI).pathname;
      const { trainerCutIn } = await import(`${base}src/ui/cutIn.ts`);
      window.__cutDone = false;
      trainerCutIn(window.__game, { id: 'shot', cls, name, face, party: [], reward: 0 }).then(() => { window.__cutDone = true; });
    }, [cls, name, face]);
    await frames(40);
    check(`カットイン ${name}`, (await top()) === 'CutInScene');
    await shot(`cutin_${face}`);
    await page.locator('canvas#screen').click();
    await frames(30);
    check(`カットイン ${name} は タップで とばせる`, await page.evaluate(() => window.__cutDone));
  }

  // ---------------- せってい（3 ページ）
  for (const k of [0, 1, 2]) {
    await page.evaluate(async (k) => {
      const base = new URL(document.baseURI).pathname;
      const { SettingsScene } = await import(`${base}src/ui/startMenu.ts`);
      const g = window.__game;
      const s = new SettingsScene(g, g.scenes.top);
      s.page = k;
      g.scenes.push(s);
    }, k);
    await frames(10);
    await shot(`settings_page${k}`);
    await press('x', 8);
  }
  check('エラーなし', errors.length === 0, errors.slice(0, 3).join(' / '));
} finally {
  await browser.close();
  await server.close();
}
const bad = checks.filter((c) => !c.ok);
console.log(bad.length ? `NG: ${bad.length}` : 'ALL OK');
process.exit(bad.length ? 1 : 0);
