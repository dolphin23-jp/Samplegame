#!/usr/bin/env node
/**
 * モンスターの大きさ（サイズクラス）の見え方を、本物の描画で撮る（開発用の目視確認）。
 * 小さい味方と大きい敵・大きい味方と小さい敵などの組み合わせで戦闘を始め、コマンド待ちの画面を撮る。
 * --ui を付けると、図鑑・ようす・ボックス・進化・タイトルなど、絵を使う画面も撮る。
 *
 * 使い方: node tools/dev/sizeshot.mjs [--out tmp/sizes] [--scale 2] [--ui] [--only 名前の一部]
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const out = opt('--out', 'tmp/sizes');
const scale = Number(opt('--scale', '2'));
const only = opt('--only', '');
fs.mkdirSync(out, { recursive: true });

/** [名前, 味方, 敵, 戦闘の種類] */
const PAIRS = [
  ['xs_vs_xxl_legend', 'kororin', 'tsuchinomiya', { legend: true, symbol: true, bg: 'cave' }],
  ['xs_vs_whale_symbol', 'chunpi', 'shimakujira', { symbol: true, bg: 'sea' }],
  ['xs_vs_amakakeru', 'pachahashi', 'amakakeru', { legend: true, symbol: true, bg: 'sky' }],
  ['xl_vs_xs', 'unryu', 'kororin', { bg: 'field' }],
  ['xxl_vs_xs', 'shimakujira', 'konpei', { bg: 'sky' }],
  ['l_vs_s', 'kanabou', 'pachibi', { bg: 'volcano' }],
  ['m_vs_m', 'hanasakainu', 'kineusa', { bg: 'field' }],
  ['s_vs_l', 'shimozaru', 'fubukimashira', { symbol: true, bg: 'snow' }],
  ['xs_vs_l', 'hokuchi', 'raiseki', { bg: 'cave' }],
  ['xl_vs_xl', 'kodairyu', 'shinkaiou', { bg: 'sea' }],
  ['m_vs_xs', 'oobake', 'watabo', { bg: 'field' }],
  ['xs_vs_tall_l', 'kujiko', 'toudaimori', { bg: 'beach' }],
  ['l_vs_wide_xl', 'oboromusha', 'kumoei', { symbol: true, legend: true, bg: 'sky' }],
];

const server = await createServer({ logLevel: 'error', server: { port: 5420, strictPort: false } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: scale })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${m.type()}] ${m.text()}`); });
const sleep = (ms) => page.waitForTimeout(ms);
const shot = async (name) => {
  const file = path.join(out, `${name}.png`);
  await page.locator('canvas#screen').screenshot({ path: file });
  console.log(file);
};
const top = () => page.evaluate(() => { const t = window.__game.scenes.top; return { name: t.constructor.name, mode: t.mode ?? null }; });

try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(async () => {
    const base = new URL(document.baseURI).pathname;
    const { FieldScene } = await import(`${base}src/overworld/field.ts`);
    const { createMonster } = await import(`${base}src/game/monster.ts`);
    const { loadMonster } = await import(`${base}src/game/sprites.ts`);
    const { SPECIES_LIST } = await import(`${base}src/data/species.ts`);
    const g = window.__game;
    Object.assign(g.save.flags, { intro_done: true, got_starter: true, got_dex: true });
    g.save.name = 'ハル';
    g.save.party = [createMonster('kororin', 50, { shinyChance: 0 })];
    Object.assign(g.save.player, { map: 'satoyama', x: 15, y: 10, facing: 'down' });
    const f = new FieldScene(g);
    g.scenes.reset(f);
    for (let i = 0; i < 400 && (f.loading || f.fade > 0); i++) await new Promise((r) => setTimeout(r, 16));
    window.__f = f;
    window.__mk = createMonster;
    // 絵は先に読んでおく（仮の絵で撮らないように）
    await Promise.all(SPECIES_LIST.flatMap((s) => [loadMonster(s.id, 'front'), loadMonster(s.id, 'back'), loadMonster(s.id, 'front_big')]));
  });
  for (const [name, ally, enemy, o] of PAIRS) {
    if (only && !name.includes(only)) continue;
    await page.evaluate(async ([ally, enemy, o]) => {
      const base = new URL(document.baseURI).pathname;
      const { startWildBattle } = await import(`${base}src/battle/launch.ts`);
      const g = window.__game;
      g.scenes.reset(window.__f);
      g.save.party = [window.__mk(ally, 50, { shinyChance: 0 })];
      void startWildBattle(g, window.__f, enemy, 50, { symbol: o.symbol, legend: o.legend, bg: o.bg, noRun: o.legend });
    }, [ally, enemy, o]);
    for (let i = 0; i < 40; i++) {
      const t = await top();
      if (t.name === 'BattleScene' && t.mode === 'command') break;
      await page.keyboard.press('z');
      await sleep(350);
    }
    await sleep(400);
    await shot(name);
    const rects = await page.evaluate(() => { const s = window.__game.scenes.top; return [s.monRect(0), s.monRect(1)]; });
    console.log(`  味方 ${JSON.stringify(rects[0])}  敵 ${JSON.stringify(rects[1])}`);
  }
  if (args.includes('--ui')) {
    await page.evaluate(() => window.__game.scenes.reset(window.__f));
    const ui = async (name, code, wait = 700, arg = undefined) => {
      if (only && !name.includes(only)) return;
      await page.evaluate(code, arg);
      await sleep(wait);
      await shot(name);
    };
    const setParty = (ids) => page.evaluate((ids) => {
      const g = window.__game;
      g.scenes.reset(window.__f);
      g.save.party = ids.map((id) => window.__mk(id, 50, { shinyChance: 0 }));
      for (const id of ids) if (!g.save.caught.includes(id)) g.save.caught.push(id);
      for (const id of ids) if (!g.save.seen.includes(id)) g.save.seen.push(id);
    }, ids);
    await setParty(['kororin', 'shimakujira', 'amakakeru', 'oobake', 'pachibi', 'unryu']);
    await ui('ui_party', async () => {
      const base = new URL(document.baseURI).pathname;
      const { PartyScene } = await import(`${base}src/ui/party.ts`);
      const g = window.__game;
      g.scenes.push(new PartyScene(g, { mode: 'menu' }));
    });
    for (const [k, id] of [['xs', 'kororin'], ['xxl', 'amakakeru'], ['wide', 'shimakujira']]) {
      await ui(`ui_summary_${k}`, async (id) => {
        const base = new URL(document.baseURI).pathname;
        const { SummaryScene } = await import(`${base}src/ui/summary.ts`);
        const g = window.__game;
        g.scenes.reset(window.__f);
        const i = g.save.party.findIndex((m) => m.species === id);
        g.scenes.push(new SummaryScene(g, g.save.party, Math.max(0, i)));
      }, 700, id);
    }
    for (const id of ['kororin', 'kanabou', 'shimakujira', 'tsuchinomiya']) {
      for (const detail of [false, true]) {
        await ui(`ui_dex_${detail ? 'detail' : 'list'}_${id}`, `(async () => {
          const base = new URL(document.baseURI).pathname;
          const { DexScene } = await import(base + 'src/ui/dex.ts');
          const { SPECIES } = await import(base + 'src/data/species.ts');
          const g = window.__game;
          g.scenes.reset(window.__f);
          if (!g.save.caught.includes('${id}')) g.save.caught.push('${id}');
          if (!g.save.seen.includes('${id}')) g.save.seen.push('${id}');
          const d = new DexScene(g);
          g.scenes.push(d);
          d.cursor = SPECIES['${id}'].num - 1;
          d.scrollTo?.(d.cursor);
          d.detail = ${detail};
        })()`);
      }
    }
    await ui('ui_box', async () => {
      const base = new URL(document.baseURI).pathname;
      const { BoxScene } = await import(`${base}src/ui/box.ts`);
      const g = window.__game;
      g.scenes.reset(window.__f);
      g.scenes.push(new BoxScene(g));
    });
    for (const [from, to] of [['kororin', 'nebukuro'], ['yamianko', 'shinkaiou']]) {
      await ui(`ui_evolution_${to}`, `(async () => {
        const base = new URL(document.baseURI).pathname;
        const { EvolutionScene } = await import(base + 'src/scenes/evolution.ts');
        const g = window.__game;
        g.scenes.reset(window.__f);
        const m = window.__mk('${from}', 50, { shinyChance: 0 });
        g.save.party = [m];
        g.scenes.push(new EvolutionScene(g, m, '${to}', () => {}));
      })()`, 900);
    }
    await ui('ui_starter', async () => {
      const base = new URL(document.baseURI).pathname;
      const { StarterScene } = await import(`${base}src/scenes/starter.ts`);
      const g = window.__game;
      g.scenes.reset(window.__f);
      g.scenes.push(new StarterScene(g, ['ponha', 'hokuchi', 'pachahashi'], () => {}));
    }, 1200);
    for (const [map, x, y] of [['route2', 5, 28], ['volcano_base_2f', 24, 6], ['amatsushima', 39, 11]]) {
      await ui(`ui_field_symbol_${map}`, async ([map, x, y]) => {
        const base = new URL(document.baseURI).pathname;
        const { FieldScene } = await import(`${base}src/overworld/field.ts`);
        const g = window.__game;
        Object.assign(g.save.player, { map, x, y, facing: 'up' });
        const f = new FieldScene(g);
        g.scenes.reset(f);
        for (let i = 0; i < 400 && (f.loading || f.fade > 0); i++) await new Promise((r) => setTimeout(r, 16));
      }, 1500, [map, x, y]);
    }
    await ui('ui_title', async () => {
      const base = new URL(document.baseURI).pathname;
      const { TitleScene } = await import(`${base}src/scenes/title.ts`);
      const g = window.__game;
      const t = new TitleScene(g, false);
      g.scenes.reset(t);
    }, 1500);
  }
} finally {
  if (errors.length) console.log('ブラウザのエラー:\n' + [...new Set(errors)].slice(0, 30).join('\n'));
  await browser.close();
  await server.close();
}
