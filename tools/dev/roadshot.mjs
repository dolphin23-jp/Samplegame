#!/usr/bin/env node
/**
 * ミハテの 道の トレーナーの 絵（歩く 絵と 戦闘の 絵）と、ミハテの 証の 絵の 目視確認（開発用）。
 * iPad Pro 11 の よこむきを まねた ブラウザで:
 *  1. 道の トレーナーの いる 場所を フィールドで 撮る（目が あわない 所に 立って、まわりを 2 倍）
 *  2. 道の トレーナーと たたかう はじまり（戦闘の 絵）
 *  3. 証を もらった ときの 絵（「○○の あかしを もらった！」の あいだ）
 *  4. トレーナーカード（ミハテの 証 3 こ・8 こ、体験版の 証 8 こ）
 *
 * 2 かいめの 肩書き（がけのぼり・すなわたり・むれかい など 11）も 撮る。--wave2 で 2 かいめ だけ（証・カードは とばす）。
 *
 * 使い方: node tools/dev/roadshot.mjs [--out DIR] [--headed] [--wave2]
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'tmp/roadshot';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 6110, strictPort: false, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: !argv.includes('--headed') });
const checks = [];
const check = (name, ok, extra = '') => { checks.push({ name, ok }); console.log(`${ok ? 'OK  ' : 'NG  '} ${name}${extra ? ` (${extra})` : ''}`); };

const WAVE2 = argv.includes('--wave2');
/** フィールドで 撮る 場所（マップ・主人公の 位置・まわりに いる トレーナー。want: 歩く 絵の 名前。なければ mh_ で はじまる こと） */
const FIELD1 = [
  { name: 'azemichi', map: 'sokusen4', x: 15, y: 28, facing: 'right', near: ['mh_s4_mameta'] },
  { name: 'hatenashi_pair', map: 'hatenashi', x: 60, y: 28, facing: 'right', near: ['mh_ha_pair'] },
  { name: 'benigara_bros', map: 'benigara_dani', x: 44, y: 50, facing: 'right', near: ['mh_be_t_bros'] },
];
/** 2 かいめの 肩書き（目が あわない 横に 立つ） */
const FIELD2 = [
  { name: 'herder', map: 'hatenashi', x: 36, y: 32, facing: 'left', near: ['mh_ha_nobu'], want: 'mh_herder' },
  { name: 'flowergirl', map: 'hatenashi', x: 46, y: 61, facing: 'left', near: ['mh_ha_yuri'], want: 'mh_flowergirl' },
  { name: 'climber', map: 'benigara_dani', x: 48, y: 21, facing: 'left', near: ['mh_be_t_iwana'], want: 'mh_climber' },
  { name: 'nomad_pair', map: 'isago', x: 77, y: 67, facing: 'left', near: ['mh_is_f_pair'], want: 'mh_nomad', area: 'isago' },
  { name: 'runner', map: 'amanofuchi', x: 24, y: 27, facing: 'left', near: ['mh_am_t_oroshi'], want: 'mh_runner', area: 'amanofuchi' },
  { name: 'glider_m', map: 'amanofuchi', x: 11, y: 72, facing: 'left', near: ['mh_am_t_hayase'], want: 'mh_glider_m', area: 'amanofuchi' },
  { name: 'race_kid', map: 'amanofuchi', x: 61, y: 68, facing: 'up', near: ['mh_am_race_3'], want: 'girl', area: 'amanofuchi' },
  { name: 'boatman', map: 'hitosuji', x: 32, y: 46, facing: 'left', near: ['mh_hs_sendou'], want: 'mh_boatman' },
  { name: 'band', map: 'sokusen7', x: 17, y: 21, facing: 'left', near: ['mh_s7_pair'], want: 'mh_musician' },
  { name: 'islander', map: 'mishirazu', x: 50, y: 18, facing: 'left', near: ['mh_mi_t_shima1'], want: 'mh_islander', area: 'mishirazu' },
  { name: 'trial_smith', map: 'trial_fuigo_1f', x: 21, y: 20, facing: 'left', near: ['mh_tr_isago_1'], want: 'mh_smith', area: 'isago', flags: ['mh_is_trial_guide'] },
  { name: 'trial_apothecary', map: 'trial_takayuka', x: 18, y: 19, facing: 'left', near: ['mh_tr_takayuka_1'], want: 'mh_apothecary' },
  { name: 'trial_herder', map: 'trial_wadachi', x: 14, y: 16, facing: 'left', near: ['mh_tr_wadachi_1'], want: 'mh_herder' },
  { name: 'trial_climber', map: 'trial_benigara', x: 10, y: 27, facing: 'left', near: ['mh_tr_benigara_1'], want: 'mh_climber' },
];
const FIELD = WAVE2 ? FIELD2 : [...FIELD1, ...FIELD2];
/** 戦闘の はじまりを 撮る トレーナー */
const BATTLES1 = ['mh_s4_pair', 'mh_ha_soyo', 'mh_s1_tomo', 'mh_be_t_kanta', 'mh_as_ashikari_1', 'mh_s3_twins', 'mh_so_d_futago', 'mh_s12_kazane'];
const BATTLES2 = ['mh_be_t_sora', 'mh_is_r9_jin', 'mh_is_f_pair', 'mh_ha_nobu', 'mh_mi_t_shima1', 'mh_tr_takayuka_1', 'mh_tr_isago_3',
  'mh_ha_yuri', 'mh_am_t_oroshi', 'mh_ydojo_6', 'mh_s7_pair', 'mh_am_t_hayase', 'mh_hs_sendou'];
const BATTLES = WAVE2 ? BATTLES2 : [...BATTLES1, ...BATTLES2];

try {
  const context = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.stack || e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });
  let n = 0;
  const shot = async (name) => {
    const file = path.join(out, `${String(++n).padStart(2, '0')}_${name}.png`);
    await page.locator('canvas#screen').screenshot({ path: file, scale: 'css' });
    console.log(`  [shot] ${file}`);
  };
  const frames = (k) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
  const top = () => page.evaluate(() => window.__game.scenes.top.constructor.name);
  /** 主人公の まわりを 2 倍で（フィールドの 320×180） */
  const zoom = async (name) => {
    const png = await page.evaluate(() => {
      const f = window.__f;
      const c = document.createElement('canvas');
      c.width = 640; c.height = 360;
      f.render(c.getContext('2d'));
      const { ox, oy } = f.touch.origin();
      const cx = Math.max(160, Math.min(480, f.player.x * 32 + ox + 64));
      const cy = Math.max(90, Math.min(270, f.player.y * 32 + oy));
      const z = document.createElement('canvas');
      z.width = 640; z.height = 360;
      const g = z.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(c, cx - 160, cy - 90, 320, 180, 0, 0, 640, 360);
      return z.toDataURL('image/png');
    });
    const file = path.join(out, `${String(++n).padStart(2, '0')}_${name}.png`);
    fs.writeFileSync(file, Buffer.from(png.split(',')[1], 'base64'));
    console.log(`  [shot] ${file}`);
  };
  const endBattle = async () => {
    await page.evaluate(() => {
      const g = window.__game;
      while (g.scenes.stack.length > 1 && g.scenes.top.constructor.name !== 'FieldScene') g.scenes.pop();
    });
    await frames(10);
  };

  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  const enter = (at) => page.evaluate(async (at) => {
    const base = new URL(document.baseURI).pathname;
    const { enterMihate } = await import(`${base}src/dev/mihateStart.ts`);
    const g = window.__game;
    g.save.name = 'ミチ';
    g.save.settings.touchControls = 'touch';
    const f = await enterMihate(g, { map: at.map, x: at.x, y: at.y, facing: at.facing, badges: at.badges ?? 0, level: 30, ...(at.area ? { area: at.area } : {}), ...(at.flags ? { flags: at.flags } : {}) });
    for (let i = 0; i < 400 && (f.loading || f.fade > 0); i++) await new Promise((r) => setTimeout(r, 16));
    f.banner = null;
    window.__f = f;
  }, at);

  // ---------------- 1. フィールド
  for (const at of FIELD) {
    await enter(at);
    await frames(30);
    const seen = await page.evaluate((near) => {
      const f = window.__f;
      return near.map((id) => f.actors.filter((a) => a.obj?.kind === 'trainer' && a.obj.trainer === id).map((a) => a.sprite));
    }, at.near);
    console.log(`  [${at.name}] ${JSON.stringify(seen)}`);
    check(`[${at.name}] ${at.near.join(',')} の 歩く 絵は ${at.want ?? 'ミハテの 絵'}`,
      seen.every((l) => l.length > 0 && l.some((sp) => (at.want ? sp === at.want : sp.startsWith('mh_')))));
    check(`[${at.name}] フィールドに 出た（会話・戦闘が はじまって いない）`, (await top()) === 'FieldScene');
    await zoom(`field_${at.name}`);
  }

  // ---------------- 2. 戦闘の はじまり
  await enter({ map: 'sokusen4', x: 2, y: 46, facing: 'right' });
  for (const id of BATTLES) {
    const sprite = await page.evaluate(async (id) => {
      const base = new URL(document.baseURI).pathname;
      const { startTrainerBattle } = await import(`${base}src/battle/launch.ts`);
      const { TRAINERS } = await import(`${base}src/world/trainers/index.ts`);
      const tr = TRAINERS[id];
      void startTrainerBattle(window.__game, window.__f, tr, {});
      return `${tr.sprite}${tr.sprite2 ? `+${tr.sprite2}` : ''}`;
    }, id);
    for (let i = 0; i < 60 && (await top()) !== 'BattleScene'; i++) await frames(5);
    await frames(70);
    check(`[${id}] 戦闘（${sprite}）`, (await top()) === 'BattleScene');
    await shot(`battle_${id}`);
    await endBattle();
  }

  // ---------------- 3. 証を もらった ときの 絵
  for (const id of WAVE2 ? [] : ['mb_wadachi', 'mb_hoshizoko']) {
    await page.evaluate(async (id) => {
      const base = new URL(document.baseURI).pathname;
      const { MessageScene } = await import(`${base}src/ui/message.ts`);
      const f = window.__f;
      f.badgeShow = { id, t: 0 };
      window.__game.scenes.push(new MessageScene(window.__game, 'ミチは しるべもりから\nあかしを もらった！', () => undefined));
    }, id);
    await frames(50);
    await shot(`badge_get_${id}`);
    await endBattle();
    await page.evaluate(() => { window.__f.badgeShow = null; });
  }

  // ---------------- 4. トレーナーカード
  const card = async (name, badges, campaign = 'mihate') => {
    await page.evaluate(async ({ badges, campaign }) => {
      const base = new URL(document.baseURI).pathname;
      const { TrainerCardScene } = await import(`${base}src/ui/trainerCard.ts`);
      const g = window.__game;
      g.save.campaign = campaign;
      g.save.badges = badges;
      g.scenes.push(new TrainerCardScene(g));
    }, { badges, campaign });
    await frames(40);
    await shot(name);
    await endBattle();
  };
  if (!WAVE2) {
    await card('card_mihate_3', ['mb_wadachi', 'mb_hishi', 'mb_beni']);
    await card('card_mihate_8', ['mb_hishi', 'mb_wadachi', 'mb_beni', 'mb_hari', 'mb_kooriana', 'mb_hoshizoko', 'mb_otogi', 'mb_itadaki']);
    await card('card_soratsugi_8', ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'], 'soratsugi');
  }

  check('エラーなし', errors.length === 0, errors.slice(0, 3).join(' / '));
  await context.close();
} finally {
  await browser.close();
  await server.close();
}
const bad = checks.filter((c) => !c.ok);
console.log(bad.length ? `NG: ${bad.length}` : 'ALL OK');
process.exit(bad.length ? 1 : 0);
