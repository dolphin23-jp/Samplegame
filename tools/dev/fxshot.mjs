#!/usr/bin/env node
/**
 * 技の演出を 1 フレームずつ 撮る（開発用の目視確認。src/battle/fx/）。
 *
 * requestAnimationFrame を 手で進めるように かえて、場面ごとに「技を つかった」などの イベントを
 * バトル画面に そのまま 流しこみ（エンジンは 動かさない）、決まった フレームを 2 倍の大きさで 保存する。
 * 出力: DIR/<場面>/f###.png（コマ）、DIR/<場面>.gif（30fps）、DIR/<場面>_sheet.png（コマの一覧）
 *
 * 使い方: node tools/dev/fxshot.mjs [--out tmp/fx] [--only 名前,名前] [--step 2] [--no-gif]
 *   GIF と 一覧は python3 + Pillow で作る（無ければ コマだけ）。
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const out = arg('--out', 'tmp/fx');
const only = arg('--only', '') ? arg('--only', '').split(',') : null;
const STEP = Number(arg('--step', '2'));
const GIF = !args.includes('--no-gif');
/** --debug 60,70: そのフレームの 演出の 中身を 出す */
const DEBUG = arg('--debug', '') ? arg('--debug', '').split(',').map(Number) : [];
fs.mkdirSync(out, { recursive: true });

// ---------------------------------------------------------------- 場面
// ev: ページの中で イベントの列を作る 関数の 本文（引数 E = 部品、A = 味方の名前、F = 相手の名前、d = 表示の状態）
const SCENES = [
  { name: 'contact', ally: 'hiitachi', enemy: 'kanoko', moves: ['kaen_kobushi'], frames: 70,
    ev: `return [...E.use(0, 'kaen_kobushi'), ...E.hit(1, 1, false, 0.3)]` },
  { name: 'projectile', ally: 'namihashi', enemy: 'kanoko', moves: ['uzumaki_hadou'], frames: 80,
    ev: `return [...E.use(0, 'uzumaki_hadou'), ...E.hit(1, 0.5, false, 0.12), E.msg('あまり きいていない ようだ……')]` },
  { name: 'beam', ally: 'kumotatsu', enemy: 'hikeri', moves: ['reiki_beam'], frames: 90,
    ev: `return [...E.use(0, 'reiki_beam'), ...E.hit(1, 1, false, 0.35)]` },
  { name: 'beam_big', ally: 'urinbo', enemy: 'kanoko', moves: ['zenshin_beam'], frames: 100, allyLv: 40,
    ev: `return [...E.use(0, 'zenshin_beam'), ...E.hit(1, 1, false, 0.6)]` },
  { name: 'rain_down', ally: 'jariko', enemy: 'hikeri', moves: ['gake_kuzushi'], frames: 80,
    ev: `return [...E.use(0, 'gake_kuzushi'), ...E.hit(1, 2, false, 0.45), E.msg('ばつぐんに きいた！')]` },
  { name: 'meteor_sig', ally: 'amakakeru', enemy: 'kanoko', moves: ['hoshifuru_ryuu'], frames: 140, allyLv: 60,
    ev: `return [...E.use(0, 'hoshifuru_ryuu'), ...E.hit(1, 1, false, 0.8)]` },
  { name: 'quake', ally: 'moushishi', enemy: 'dontsuku', moves: ['ooyure'], frames: 100, allyLv: 40,
    ev: `return [...E.use(0, 'ooyure'), ...E.hit(1, 2, false, 0.7), E.msg('ばつぐんに きいた！')]` },
  { name: 'field_wide', ally: 'kujiko', enemy: 'kanoko', moves: ['sakasama_heya'], frames: 70,
    ev: `return [...E.use(0, 'sakasama_heya'), E.msg('じくうが ねじれた！')]` },
  { name: 'buff', ally: 'kineusa', enemy: 'kanoko', moves: ['kitae_naoshi'], frames: 80,
    ev: `return [...E.use(0, 'kitae_naoshi'), E.boost(0, 'atk', 1), E.msg(A + 'の こうげきが あがった！'), E.boost(0, 'def', 1), E.msg(A + 'の ぼうぎょが あがった！')]` },
  { name: 'debuff', ally: 'kosodoro', enemy: 'kanoko', moves: ['akkanbee'], frames: 70,
    ev: `return [...E.use(0, 'akkanbee'), E.boost(1, 'spd', -2), E.msg(F + 'の とくぼうが がくっと さがった！')]` },
  { name: 'heal', ally: 'watahime', enemy: 'kanoko', moves: ['tsukiyo_iyashi'], frames: 80, allyHp: 0.3,
    ev: `return [...E.use(0, 'tsukiyo_iyashi'), E.hp(0, 0.8), E.msg(A + 'の たいりょくが かいふくした！')]` },
  { name: 'drain', ally: 'dokugasa', enemy: 'sansho', moves: ['nekko_suiage'], frames: 90, allyHp: 0.4,
    ev: `return [...E.use(0, 'nekko_suiage'), ...E.hit(1, 2, false, 0.4), E.msg('ばつぐんに きいた！'), E.hp(0, 0.6), E.msg(F + 'から たいりょくを すいとった！')]` },
  { name: 'status_inflict', ally: 'birikura', enemy: 'kanoko', moves: ['shibire_nami'], frames: 80,
    ev: `return [...E.use(0, 'shibire_nami'), E.status(1, 'par'), E.msg(F + 'は まひして わざが でにくくなった！')]` },
  { name: 'weather_rain', ally: 'namihashi', enemy: 'kanoko', moves: ['amagumo_inori'], frames: 110,
    ev: `return [...E.use(0, 'amagumo_inori'), E.weather('rain'), E.msg('あめが ふりはじめた！')]` },
  { name: 'weather_sand', ally: 'jariko', enemy: 'kanoko', moves: ['sunakaze_inori'], frames: 100,
    ev: `return [...E.use(0, 'sunakaze_inori'), E.weather('sand'), E.msg('すなあらしが ふきはじめた！')]` },
  { name: 'weather_snow', ally: 'shimozaru', enemy: 'kanoko', moves: ['yukigumo_inori'], frames: 100,
    ev: `return [...E.use(0, 'yukigumo_inori'), E.weather('snow'), E.msg('ゆきが ふりはじめた！')]` },
  { name: 'weather_sun', ally: 'hiitachi', enemy: 'kanoko', moves: ['ohisama_inori'], frames: 100,
    ev: `return [...E.use(0, 'ohisama_inori'), E.weather('sun'), E.msg('ひざしが つよくなった！')]` },
  { name: 'terrain', ally: 'dontsuku', enemy: 'kanoko', moves: ['inazuma_niwa'], frames: 100,
    ev: `return [...E.use(0, 'inazuma_niwa'), E.terrain('electric'), E.msg('あしもとに でんきが かけめぐる！')]` },
  { name: 'terrain_grass', ally: 'kanoko', enemy: 'hiitachi', moves: ['wakaba_niwa'], frames: 100,
    ev: `return [...E.use(0, 'wakaba_niwa'), E.terrain('grassy'), E.msg('あしもとに くさが おいしげった！')]` },
  { name: 'multi_hit', ally: 'yagori', enemy: 'kanoko', moves: ['hari_ame'], frames: 110,
    ev: `return [...E.use(0, 'hari_ame'), ...E.hit(1, 1, false, 0.1), ...E.hit(1, 1, false, 0.1), ...E.hit(1, 1, true, 0.15), E.msg('きゅうしょを とらえた！'), ...E.hit(1, 1, false, 0.1), E.msg('4かい あたった！')]` },
  { name: 'crit_super', ally: 'kineusa', enemy: 'kosodoro', moves: ['ikitsugi_punch'], frames: 80,
    ev: `return [...E.use(0, 'ikitsugi_punch'), ...E.hit(1, 2, true, 0.55), E.msg('きゅうしょを とらえた！'), E.msg('ばつぐんに きいた！')]` },
  { name: 'ohko', ally: 'hibanagiri', enemy: 'kanoko', moves: ['hidaruma_tackle'], frames: 230, allyLv: 50,
    ev: `return [...E.use(0, 'hidaruma_tackle'), ...E.hit(1, 2, false, 1), E.msg('ばつぐんに きいた！'), E.faint(1), E.msg(F + 'は たおれた！')]` },
  { name: 'enemy_bite', ally: 'hokuchi', enemy: 'kosodoro', moves: ['hinotama_shot'], frames: 70,
    ev: `return [...E.use(1, 'garigari_kajiri'), ...E.hit(0, 1, false, 0.3)]` },
  { name: 'fly', ally: 'tsumujidori', enemy: 'kanoko', moves: ['kumoiri_dive'], frames: 110,
    ev: `return [...E.use(0, 'kumoiri_dive'), E.msg(A + 'は そらたかく とびあがった！'), ...E.use(0, 'kumoiri_dive'), ...E.hit(1, 1, false, 0.3)]` },
  { name: 'explosion', ally: 'urinbo', enemy: 'kanoko', moves: ['saigo_hanabi'], frames: 120,
    ev: `return [...E.use(0, 'saigo_hanabi'), ...E.hit(1, 1, false, 0.7), E.hp(0, 0), E.faint(0)]` },
  { name: 'protect_block', ally: 'hokuchi', enemy: 'kosodoro', moves: ['moeru_kakeashi'], frames: 90,
    ev: `return [...E.use(1, 'gacchiri_guard'), E.msg(F + 'は まもりの たいせいに はいった！'), ...E.use(0, 'moeru_kakeashi'), E.msg(F + 'は まもりを かためている！')]` },
  // ---- 状態異常の ループ（コマンドを えらぶ 画面）
  { name: 'loop_psn', ally: 'hokuchi', enemy: 'kanoko', frames: 90, idle: true, ev: `return [E.status(1, 'tox'), E.status(0, 'psn')]` },
  { name: 'loop_brn', ally: 'hokuchi', enemy: 'kanoko', frames: 90, idle: true, ev: `return [E.status(1, 'brn')]` },
  { name: 'loop_par', ally: 'hokuchi', enemy: 'kanoko', frames: 100, idle: true, ev: `return [E.status(1, 'par')]` },
  { name: 'loop_slp', ally: 'hokuchi', enemy: 'kanoko', frames: 100, idle: true, ev: `return [E.status(1, 'slp')]` },
  { name: 'loop_frz', ally: 'hokuchi', enemy: 'kanoko', frames: 90, idle: true, ev: `return [E.status(1, 'frz'), E.status(0, 'frz')]` },
  { name: 'loop_confuse', ally: 'hokuchi', enemy: 'kanoko', frames: 90, idle: true, ev: `return [E.msg(F + 'は こんらんした！')]` },
  // ---- 休みの動き（体つき）
  { name: 'idle_float', ally: 'bonbori', enemy: 'dengasa', frames: 100, idle: true, ev: `return []` },
  { name: 'idle_fly', ally: 'kazamidori', enemy: 'karasuke', frames: 100, idle: true, ev: `return []` },
  { name: 'idle_heavy', ally: 'raiseki', enemy: 'moushishi', frames: 100, idle: true, ev: `return []` },
  { name: 'cave_beam', ally: 'kumotatsu', enemy: 'hikeri', moves: ['reiki_beam'], frames: 80, bg: 'cave',
    ev: `return [...E.use(0, 'reiki_beam'), ...E.hit(1, 2, false, 0.35)]` },
  { name: 'night_shadow', ally: 'karamusha', enemy: 'kanoko', moves: ['obake_dama'], frames: 80, bg: 'night',
    ev: `return [...E.use(0, 'obake_dama'), ...E.hit(1, 1, false, 0.35)]` },
];

/** コマ → GIF（1 倍）と 一覧（12 コマ） */
const PY = `
import sys, os
from PIL import Image
src, gif, sheet, step = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
files = sorted(f for f in os.listdir(src) if f.endswith('.png'))
frames = [Image.open(os.path.join(src, f)).convert('RGB') for f in files]
small = [f.resize((f.width // 2, f.height // 2), Image.NEAREST) for f in frames]
pal = [f.quantize(colors=255, method=Image.Quantize.MEDIANCUT) for f in small]
pal[0].save(gif, save_all=True, append_images=pal[1:], duration=int(1000 * step / 60), loop=0, optimize=False)
n = min(12, len(frames))
pick = [frames[round(i * (len(frames) - 1) / max(1, n - 1))] for i in range(n)]
tw, th = 640, 360
cols = 3
rows = (n + cols - 1) // cols
im = Image.new('RGB', (tw * cols, th * rows), (16, 16, 24))
for i, f in enumerate(pick):
    im.paste(f.resize((tw, th), Image.NEAREST), ((i % cols) * tw, (i // cols) * th))
im.save(sheet)
`;

// ---------------------------------------------------------------- 実行
const server = await createServer({ logLevel: 'error', server: { port: 5410, strictPort: false } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
// requestAnimationFrame を 手で進める（__manual のあいだ）
await context.addInitScript(() => {
  const orig = window.requestAnimationFrame.bind(window);
  const q = [];
  let now = 0;
  window.__manual = false;
  window.requestAnimationFrame = (cb) => {
    if (!window.__manual) return orig(cb);
    q.push(cb);
    return q.length;
  };
  window.__pump = (n = 1) => {
    if (!now) now = performance.now();
    for (let i = 0; i < n; i++) {
      now += 1000 / 60 + 0.0001;
      const cbs = q.splice(0);
      for (const cb of cbs) cb(now);
    }
  };
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });

async function grab(file) {
  const data = await page.evaluate(() => document.querySelector('canvas#screen').toDataURL('image/png'));
  fs.writeFileSync(file, Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
}

try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(() => { window.__manual = true; });
  // 1 回まわして 手で進める側に のせる
  await page.waitForTimeout(100);
  await page.evaluate(() => window.__pump(2));

  for (const sc of SCENES) {
    if (only && !only.includes(sc.name)) continue;
    const dir = path.join(out, sc.name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    // バトルを はじめて コマンドまで 進める
    await page.evaluate(async (o) => {
      const base = new URL(document.baseURI).pathname;
      const { BattleScene } = await import(`${base}src/battle/battleScene.ts`);
      const { createMonster } = await import(`${base}src/game/monster.ts`);
      const { preloadFx } = await import(`${base}src/battle/fx/assets.ts`);
      const { MOVES } = await import(`${base}src/data/moves.ts`);
      window.__moveName = (id) => MOVES[id].name;
      const g = window.__game;
      Object.assign(g.save.flags, { intro_done: true, got_starter: true, got_dex: true });
      const ally = createMonster(o.ally, o.allyLv ?? 30, { shinyChance: 0 });
      if (o.moves) ally.moves = o.moves.map((id) => ({ id, pp: 10, ppUp: 0 }));
      if (o.allyHp) ally.hp = Math.max(1, Math.round(ally.hp * o.allyHp));
      const enemy = createMonster(o.enemy, o.enemyLv ?? 30, { shinyChance: 0 });
      g.save.party = [ally];
      g.save.settings.battleAnim = true;
      g.save.settings.battleSpeed = 1;
      g.save.settings.textSpeed = 3;
      await preloadFx();
      const setup = { kind: 'wild', enemy: [enemy], bg: o.bg ?? 'field', bgm: 'battle_wild', place: 'grass', weather: null };
      window.__sc = new BattleScene(g, setup, () => {});
      g.scenes.reset(window.__sc);
    }, sc);
    for (let i = 0; i < 600; i++) {
      await page.evaluate(() => window.__pump(10));
      const mode = await page.evaluate(() => window.__sc.mode);
      if (mode === 'command') break;
    }
    // 背景の絵を 読みこむ時間
    await page.waitForTimeout(150);
    await page.evaluate(() => window.__pump(4));
    // イベントを 流す
    await page.evaluate((src) => {
      const s = window.__sc;
      const d = s.disp;
      const A = d[0].name;
      const F = `やせいの ${d[1].name}`;
      const nameOf = (side) => (side === 0 ? A : F);
      const E = {
        msg: (text) => ({ t: 'msg', text }),
        use: (side, move) => [{ t: 'use', side, move }, { t: 'msg', text: `${nameOf(side)}の ${window.__moveName(move)}！` }],
        /** frac: 最大HPに たいする ダメージ（1 で 満タンから 0） */
        hit: (side, eff, crit, frac) => {
          const cur = d[side].__hp ?? d[side].hp;
          const hp = Math.max(0, Math.round(cur - d[side].maxHp * frac));
          d[side].__hp = hp;
          return [{ t: 'hit', side, eff, crit }, { t: 'hp', side, hp }];
        },
        hp: (side, ratio) => ({ t: 'hp', side, hp: Math.round(d[side].maxHp * ratio) }),
        status: (side, status) => ({ t: 'status', side, status }),
        boost: (side, stat, delta) => ({ t: 'boost', side, stat, delta }),
        weather: (weather) => ({ t: 'weather', weather }),
        terrain: (terrain) => ({ t: 'terrain', terrain }),
        faint: (side) => ({ t: 'faint', side }),
      };
      const evs = new Function('E', 'A', 'F', 'd', src)(E, A, F, d);
      for (const x of d) delete x.__hp;
      s.play(evs);
    }, sc.ev);
    for (let f = 0; f < sc.frames; f++) {
      await page.evaluate(() => window.__pump(1));
      if (f % STEP === 0) await grab(path.join(dir, `f${String(f).padStart(3, '0')}.png`));
      if (DEBUG.includes(f)) {
        console.log(f, await page.evaluate(() => {
          const p = window.__sc.fx.player;
          const gr = window.__sc.fx.ground;
          return JSON.stringify({
            ground: { cur: gr.cur, shown: gr.shown, k: gr.k, fade: gr.fade, ox: gr.ox, oy: gr.oy },
            stop: p.stop,
            insts: p.insts.filter((i) => i.on).map((i) => ({ fam: i.def.frame, t: i.t, d: i.delay, life: i.life, x0: Math.round(i.x0), y0: Math.round(i.y0), x1: Math.round(i.x1), y1: Math.round(i.y1), tr: i.travel })),
            runs: p.runs.filter((r) => r.on).map((r) => ({ t: r.t, i: r.i, n: r.list.length, end: r.end })),
          });
        }));
      }
    }
    console.log(`${sc.name}: ${Math.ceil(sc.frames / STEP)} コマ`);
    if (GIF) {
      try {
        execFileSync('python3', ['-I', '-c', PY, dir, path.join(out, `${sc.name}.gif`), path.join(out, `${sc.name}_sheet.png`), String(STEP)], { stdio: 'inherit' });
      } catch (e) { console.log('GIF を 作れなかった:', e.message); }
    }
  }
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + [...new Set(errors)].slice(0, 30).join('\n'));
  await browser.close();
  await server.close();
}
