/**
 * 図鑑ページを 手もとに 出す（アーティファクトに のせる とき など）。
 *   node tools/dex/build.mjs <出力先> [--atlas]
 * --atlas: モンスターの 絵を 1 枚（mons.png）に まとめる（python3 と Pillow が いる。tools/dex/atlas.py）。
 * なしなら 絵は ../sprites/monsters/ を みる（ゲームの dist/ の なかに おく とき）。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.resolve(process.argv[2] ?? path.join(root, 'tmp/dex'));
const atlas = process.argv.includes('--atlas');
fs.mkdirSync(out, { recursive: true });

// plugin.ts も TypeScript なので vite で 読む
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, watch: null } });
try {
  const { buildDexData } = await server.ssrLoadModule('/tools/dex/plugin.ts');
  let sprites = { dir: '../sprites/monsters/' };
  const data = await buildDexData(root, sprites);
  if (atlas) {
    const ids = data.species.map((s) => s.id);
    const res = execFileSync('python3', [path.join(root, 'tools/dex/atlas.py'), path.join(root, 'public/sprites/monsters'), path.join(out, 'mons.png'), ...ids], { encoding: 'utf8' });
    const cols = Number(res.trim());
    data.sprites = { atlas: 'mons.png', cols, index: Object.fromEntries(ids.map((id, i) => [id, i])) };
  }
  fs.writeFileSync(path.join(out, 'data.json'), JSON.stringify(data));
  fs.copyFileSync(path.join(root, 'tools/dex/index.html'), path.join(out, 'index.html'));
  console.log(`図鑑ページ → ${out}（種族 ${data.species.length}・技 ${data.moves.length}・出現 ${data.places.length} か所${atlas ? '・絵 mons.png' : ''}）`);
} finally {
  await server.close();
}
