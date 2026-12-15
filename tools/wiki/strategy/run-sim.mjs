#!/usr/bin/env node
/**
 * 攻略ページの シミュレーションを まわして tools/wiki/strategy/simcache.json に 書く（npm run wiki:sim）。
 * バランス調整の あとに まわす（tests/wikiSimCache.test.ts が「ふるい」と おしえる）。CPU の かずだけ ワーカーで わける。
 *   node tools/wiki/strategy/run-sim.mjs [--workers 4]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { rolldown } from 'rolldown';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const args = process.argv.slice(2);
const nWorkers = Number(args[args.indexOf('--workers') + 1]) || Math.max(1, Math.min(8, os.cpus().length));
const t0 = Date.now();
const say = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${s}`);

// ワーカーの ための ひとまとめ（エンジンと しごとの コード）
const outDir = path.join(root, 'tmp/wiki-sim');
fs.mkdirSync(outDir, { recursive: true });
const bundle = await rolldown({ input: path.join(root, 'tools/wiki/strategy/simwork.ts'), logLevel: 'silent', platform: 'node' });
const { output } = await bundle.write({ dir: outDir, format: 'esm', entryFileNames: 'work.mjs' });
await bundle.close();
const workFile = pathToFileURL(path.join(outDir, output[0].fileName)).href;

const server = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, watch: null } });
const quiet = console.warn;
try {
  const { collectWiki } = await server.ssrLoadModule('/tools/wiki/collect.ts');
  const st = await server.ssrLoadModule('/tools/wiki/strategy/stages.ts');
  const sim = await server.ssrLoadModule('/tools/wiki/strategy/sim.ts');
  console.warn = () => {};
  const wiki = await collectWiki();
  const story = st.analyzeStory(wiki);
  console.warn = quiet;
  const hash = sim.inputHash(root, story);
  say(`入力の ハッシュ ${hash}`);

  const workers = Array.from({ length: nWorkers }, () => new Worker(new URL('./simworker.mjs', import.meta.url), { workerData: { work: workFile } }));
  /** しごとを ワーカーに くばって 結果を あつめる */
  async function runAll(jobs, label) {
    const res = new Map();
    let next = 0, done = 0;
    const cost = (j) => (j.k === 'duel' ? j.opps.length * j.seeds : j.k === 'boss' ? j.n * 6 : j.n * 2);
    // おもい しごとから
    const order = [...jobs].sort((a, b) => cost(b) - cost(a));
    await Promise.all(workers.map((w) => new Promise((resolve, reject) => {
      const feed = () => {
        if (next >= order.length) { w.removeAllListeners('message'); resolve(); return; }
        const chunk = order.slice(next, next + 4);
        next += chunk.length;
        w.postMessage(chunk);
      };
      w.on('message', (rs) => {
        for (const r of rs) res.set(r.id, r);
        done += rs.length;
        if (done % 50 < rs.length) process.stdout.write(`\r  ${label}: ${done}/${jobs.length}`);
        feed();
      });
      w.once('error', reject);
      feed();
    })));
    process.stdout.write('\n');
    return res;
  }
  const p1 = sim.phase1(story);
  say(`1. 型の くらべ・ものがたりの ボス（しごと ${p1.length}）`);
  const r1 = await runAll(p1, '1');
  const best = sim.bestBuilds(r1);
  const p2 = sim.phase2(best);
  say(`2. ルールごとの つよさ（しごと ${p2.length}）`);
  const r2 = await runAll(p2, '2');
  const meta = sim.metaOf(r2, best);
  const p3 = sim.phase3(best, meta);
  say(`3. おすすめ チーム（しごと ${p3.length}）`);
  const r3 = await runAll(p3, '3');
  await Promise.all(workers.map((w) => w.terminate()));
  const cache = sim.assemble(hash, new Map([...r1, ...r2, ...r3]), best, meta);
  fs.writeFileSync(path.join(root, sim.CACHE_PATH), JSON.stringify(cache));
  say(`→ ${sim.CACHE_PATH}（${(fs.statSync(path.join(root, sim.CACHE_PATH)).size / 1024).toFixed(0)} KB）`);
} finally {
  console.warn = quiet;
  await server.close();
}
