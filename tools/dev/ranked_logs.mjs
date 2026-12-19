#!/usr/bin/env node
/**
 * レート戦の 個別対戦ログを 再生成し、コミット済みの 集計と 一致するかを 確かめる。
 *   - ranked: 1,200 構築 × 100 戦 ＝ 60,000 戦（tools/dev/sim_ranked_500.mts）
 *             → src/data/rankedRatings.ts の レートと rankedSimStats.ts の 構築別勝敗で 検証
 *   - psro  : PSRO 全世代 12 王者 総当たり 2,640 戦（tools/dev/psro_master_meta.mts）
 *             → tools/wiki/content/rankedLogMetrics.ts の PSRO_12_MATRIX（勝率行列）で 検証
 *
 * なぜ ラッパーが いるか:
 *   AI4 は 前回の シミュレーション結果（src/data/rankedSimStats.ts の 採用率）を 事前分布として 読み、
 *   構築の レートは src/data/rankedRatings.ts から 来る。つまり シミュレーションは 自分の 前回の 出力を 入力に する。
 *   今の リポジトリの まま 回すと「次の 世代」の 結果に なり、コミット済みの 数字とは 一致しない。
 *   コミット済みの 数字を 生んだ 試合を 再現するには、その 2 ファイルを「その データが 書かれる 直前」の 版に
 *   差し替えて 回せば よい（コードは 今の 作業ツリーの まま）。
 *
 * 使い方:
 *   npm run ranked:logs                       # 両方を 再生成 → tmp/ranked-logs/<コミット>/（psro/ も）＋ 一致検証
 *   npm run ranked:logs -- --target ranked    # 60,000 戦だけ（--target psro で PSRO だけ）
 *   npm run ranked:logs -- --inputs current   # 今の データを 入力に した「次の 世代」の ログ（検証なし）
 *   npm run ranked:logs -- --data-rev <rev>   # 指定コミットの データに 対応する ログ
 *   追加オプション: --out DIR / --log-level summary|text|full（60,000 戦の ほうだけ）
 *   終了コード: 0 = 再現できた / 2 = 一致しなかった
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { rolldown } from 'rolldown';

const root = process.cwd();
const args = process.argv.slice(2);
const val = (name) => {
  const k = args.indexOf(name);
  return k !== -1 && args[k + 1] && !args[k + 1].startsWith('--') ? args[k + 1] : null;
};
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();

const STATS = 'src/data/rankedSimStats.ts';
const RATINGS = 'src/data/rankedRatings.ts';
const mode = val('--inputs') ?? 'committed';
if (mode !== 'committed' && mode !== 'current') throw new Error(`--inputs は committed か current: ${mode}`);
const logLevel = val('--log-level') ?? 'text';
const target = val('--target') ?? 'all';
if (!['all', 'ranked', 'psro'].includes(target)) throw new Error(`--target は all|ranked|psro: ${target}`);

let dataRev = null; // この データ（集計）を 書いた コミット
let inputRev = null; // そのとき 入力だった データの コミット
if (mode === 'committed') {
  dataRev = git('rev-parse', val('--data-rev') ?? git('log', '-1', '--format=%H', '--', STATS));
  inputRev = git('rev-parse', `${dataRev}^`);
  for (const f of [STATS, RATINGS]) {
    const changed = git('diff', '--name-only', dataRev, '--', f);
    if (changed) console.warn(`注意: ${f} は ${dataRev.slice(0, 7)} の あとにも 変わっている（作業ツリーの 版と 比べる）。`);
  }
}
const outDir = path.resolve(val('--out') ?? path.join('tmp/ranked-logs', mode === 'committed' ? dataRev.slice(0, 7) : 'next-generation'));

// 入力の 差し替え（committed のときだけ）
const overrides = new Map();
if (inputRev) {
  for (const f of [STATS, RATINGS]) overrides.set(path.join(root, f), git('show', `${inputRev}:${f}`));
  console.log(`データ ${dataRev.slice(0, 7)} を 再現: 入力の ${STATS} と ${RATINGS} は ${inputRev.slice(0, 7)} の 版を 使う`);
}

fs.mkdirSync(path.join(root, 'tmp'), { recursive: true });

async function bundleTo(entry, file) {
  const bundle = await rolldown({
    input: path.join(root, entry),
    platform: 'node',
    logLevel: 'silent',
    plugins: [{
      name: 'ranked-input-override',
      load(id) {
        const p = id.split('?')[0];
        return overrides.has(p) ? { code: overrides.get(p), moduleType: 'ts' } : null;
      },
    }],
  });
  await bundle.write({ file, format: 'esm' });
  await bundle.close();
}

function runNode(file, nodeArgs) {
  const r = spawnSync(process.execPath, [file, ...nodeArgs], { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function updateManifest(dir, extra) {
  const p = path.join(dir, 'manifest.json');
  const m = JSON.parse(fs.readFileSync(p, 'utf8'));
  Object.assign(m, { reproduction: { mode, dataRev, inputRev } }, extra);
  fs.writeFileSync(p, JSON.stringify(m, null, 2), 'utf8');
}

const summary = [];

// ---- 60,000 戦 ----
if (target !== 'psro') {
  const file = path.join(root, 'tmp', 'ranked_logs_sim.mjs');
  await bundleTo('tools/dev/sim_ranked_500.mts', file);
  runNode(file, ['--log-dir', outDir, '--log-level', logLevel, '--no-write-src']);
  if (mode === 'committed') {
    const committedRatings = Object.fromEntries(
      [...git('show', `${dataRev}:${RATINGS}`).matchAll(/'([^']+)': (\d+)/g)].map((m) => [m[1], Number(m[2])]),
    );
    const statsLine = git('show', `${dataRev}:${STATS}`).split('\n').find((l) => l.startsWith('export const RANKED_TEAM_STATS'));
    const committedTeamStats = JSON.parse(statsLine.slice(statsLine.indexOf('= ') + 2).replace(/;\s*$/, ''));
    const rows = fs.readFileSync(path.join(outDir, 'ratings.csv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split(','));
    let ratingMismatch = 0;
    let recordMismatch = 0;
    const examples = [];
    for (const r of rows) {
      // 列: rank,idx,id,name,…,wins,losses,draws,win_rate_pct,avg_turns,calibrated_rating,listed_rating
      // name に カンマが あると 引用されて 列が ずれるので、後ろから 数える
      const n = r.length;
      const id = r[2];
      const wins = Number(r[n - 7]);
      const losses = Number(r[n - 6]);
      const rating = Number(r[n - 2]);
      if (committedRatings[id] !== rating) {
        ratingMismatch++;
        if (examples.length < 5) examples.push(`${id}: レート ${committedRatings[id]} → ${rating}`);
      }
      const ts = committedTeamStats[id];
      if (!ts || ts.w !== wins || ts.l !== losses) {
        recordMismatch++;
        if (examples.length < 5) examples.push(`${id}: 勝敗 ${ts?.w}-${ts?.l} → ${wins}-${losses}`);
      }
    }
    const ok = ratingMismatch === 0 && recordMismatch === 0;
    updateManifest(outDir, { verification: { teams: rows.length, ratingMismatch, recordMismatch, reproducesCommittedData: ok } });
    summary.push({ name: '60,000 戦', ok, detail: `${rows.length} 構築 / レート不一致 ${ratingMismatch} / 勝敗不一致 ${recordMismatch}`, examples, dir: outDir });
  } else {
    updateManifest(outDir, {});
    summary.push({ name: '60,000 戦', ok: null, detail: '次の 世代（検証なし）', examples: [], dir: outDir });
  }
}

// ---- PSRO 12 王者 2,640 戦 ----
if (target !== 'ranked') {
  const dir = path.join(outDir, 'psro');
  const file = path.join(root, 'tmp', 'ranked_logs_psro.mjs');
  await bundleTo('tools/dev/psro_master_meta.mts', file);
  runNode(file, ['--out', path.join(dir, 'psro_master_meta_results.json'), '--log-dir', dir]);
  if (mode === 'committed') {
    const metricsSrc = fs.readFileSync(path.join(root, 'tools/wiki/content/rankedLogMetrics.ts'), 'utf8');
    const head = 'export const PSRO_12_MATRIX: readonly PsroChampionRow[] = ';
    const from = metricsSrc.indexOf(head) + head.length;
    const committed = JSON.parse(metricsSrc.slice(from, metricsSrc.indexOf('\n];', from) + 2));
    const res = JSON.parse(fs.readFileSync(path.join(dir, 'psro_master_meta_results.json'), 'utf8'));
    const champIds = res.champs.map((c) => c.id);
    const order = committed.map((r) => r.id); // vs の 列は 行と 同じ 並び
    let cells = 0;
    let cellMismatch = 0;
    const examples = [];
    for (const row of committed) {
      const i = champIds.indexOf(row.id);
      row.vs.forEach((v, c) => {
        if (v == null) return;
        cells++;
        const mine = Math.round(res.W[i][champIds.indexOf(order[c])] * 1000) / 10;
        if (Math.abs(mine - v) > 0.05) {
          cellMismatch++;
          if (examples.length < 5) examples.push(`${row.id} vs ${order[c]}: ${v}% → ${mine}%`);
        }
      });
    }
    const ok = cellMismatch === 0;
    updateManifest(dir, { verification: { matrixCells: cells, cellMismatch, reproducesCommittedData: ok } });
    summary.push({ name: 'PSRO 2,640 戦', ok, detail: `勝率行列 ${cells} マス / 不一致 ${cellMismatch}`, examples, dir });
  } else {
    updateManifest(dir, {});
    summary.push({ name: 'PSRO 2,640 戦', ok: null, detail: '次の 世代（検証なし）', examples: [], dir });
  }
}

console.log(mode === 'committed' ? `\n=== 検証（${dataRev.slice(0, 7)} の コミット済みデータ と 比較） ===` : '\n=== 次の 世代の ログ ===');
for (const s of summary) {
  const mark = s.ok === null ? '-' : s.ok ? '✓ 完全に 再現' : '✗ 不一致';
  console.log(`  ${s.name}: ${s.detail}  ${mark}  → ${path.relative(root, s.dir)}/`);
  for (const e of s.examples) console.log(`      ${e}`);
}
if (summary.some((s) => s.ok === false)) {
  console.log('  （その コミットの あとで エンジン・AI・構築データが 変わった 可能性）');
  process.exit(2);
}
