/**
 * 攻略ページを 手もとに 出す（ひとつの フォルダで うごく。図鑑も dex/ に いっしょに 入れる）。
 *   node tools/wiki/build.mjs <出力先>      （npm run wiki → tmp/wiki/）
 * モンスターの 絵は 1 枚（mons.png）に まとめて、攻略ページと 図鑑で つかう（python3 と Pillow が いる。tools/dex/atlas.py）。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.resolve(process.argv[2] ?? path.join(root, 'tmp/wiki'));
fs.mkdirSync(path.join(out, 'dex'), { recursive: true });

const server = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, watch: null } });
try {
  const { buildWikiData, buildStrategyData, wikiUiFiles, wikiHtml } = await server.ssrLoadModule('/tools/wiki/plugin.ts');
  const { buildDexData } = await server.ssrLoadModule('/tools/dex/plugin.ts');
  const assetBase = path.relative(out, path.join(root, 'public')).replace(/\\/g, '/') + '/';
  const wiki = await buildWikiData(root, { dexHref: 'dex/', assetBase });
  const dex = await buildDexData(root, { dir: '../sprites/monsters/' });
  // 絵: 図鑑の 種族 ぜんぶを 1 枚に
  const ids = dex.species.map((s) => s.id);
  const cols = Number(execFileSync('python3', [path.join(root, 'tools/dex/atlas.py'), path.join(root, 'public/sprites/monsters'), path.join(out, 'mons.png'), ...ids], { encoding: 'utf8' }).trim());
  const index = Object.fromEntries(ids.map((id, i) => [id, i]));
  wiki.sprites = { atlas: 'mons.png', cols, index };
  dex.sprites = { atlas: '../mons.png', cols, index };
  dex.wikiHref = '../';
  // ちずの 絵: マップで つかう フィールドの 絵を 1 枚に（tools/wiki/fieldatlas.py）
  const names = new Set(['tree_round', 'tree_oak', 'tree_pine', 'tree_sakura', 'prop_rock', 'props/boulder', 'prop_sign', 'ruin_pillar', 'prop_bush', 'npc1', 'player']);
  for (let i = 0; i < 9; i++) names.add('tall_' + i);
  for (const c of wiki.camps) for (const m of c.maps) {
    for (const t of Object.values(m.gx.tex)) if (t) names.add(t);
    for (const b of m.gx.bld) if (b.s) names.add(b.s);
    for (const d of m.gx.dec) if (d[2]) names.add(d[2]);
    for (const ch of m.gx.chr) if (!ch[2].startsWith('mon:')) names.add(ch[2]);
  }
  const fa = JSON.parse(execFileSync('python3', [path.join(root, 'tools/wiki/fieldatlas.py'), path.join(root, 'public/sprites/field'), path.join(out, 'field.webp'), ...names], { encoding: 'utf8', maxBuffer: 1 << 24 }));
  wiki.fieldArt = { atlas: 'field.webp', w: fa.size[0], h: fa.size[1], index: fa.pos };
  fs.writeFileSync(path.join(out, 'data.json'), JSON.stringify(wiki));
  fs.writeFileSync(path.join(out, 'index.html'), wikiHtml(root));
  // ふかい じょうほう（strat/*.json）と ページの 部品（ui/）
  for (const [f, v] of Object.entries(await buildStrategyData(root, wiki))) {
    fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true });
    fs.writeFileSync(path.join(out, f), JSON.stringify(v));
  }
  fs.mkdirSync(path.join(out, 'ui'), { recursive: true });
  for (const f of wikiUiFiles(root)) fs.copyFileSync(path.join(root, 'tools/wiki/ui', f), path.join(out, 'ui', f));
  fs.writeFileSync(path.join(out, 'dex/data.json'), JSON.stringify(dex));
  fs.copyFileSync(path.join(root, 'tools/dex/index.html'), path.join(out, 'dex/index.html'));
  const files = fs.readdirSync(out, { recursive: true }).filter((f) => fs.statSync(path.join(out, f)).isFile());
  console.log(`攻略ページ → ${out}（ファイル ${files.length}・マップ ${wiki.camps.map((c) => c.maps.length).join('/')}・トレーナー ${wiki.camps.map((c) => c.trainers.length).join('/')}）`);
} finally {
  await server.close();
}
