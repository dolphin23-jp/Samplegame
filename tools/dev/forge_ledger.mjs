// 型発掘の 世代ごとの 記録（docs/ranked-sim/forge/gen-N/manifest.json, league_manifest.json）から 累計表を 作る。
//   node tools/dev/forge_ledger.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('docs/ranked-sim/forge');
const gens = fs.existsSync(root)
  ? fs.readdirSync(root).filter((d) => /^gen-\d+$/.test(d)).sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)))
  : [];
const read = (p) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null);
const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString('en-US'));
let cum = 0;
const rows = [];
for (const g of gens) {
  const m = read(path.join(root, g, 'manifest.json'));
  if (!m) continue;
  const l = read(path.join(root, g, 'league_manifest.json'));
  const league = l?.counts?.matches ?? null;
  const total = m.totalBattles + (league ?? 0);
  cum += total;
  rows.push(`| ${m.gen} | ${fmt(m.teamsAtStart)} | ${fmt(m.counts.candidates)} | ${fmt(m.counts.holdout)} | ${fmt(m.counts.validated)} | ${fmt(m.counts.variants)} | **${fmt(m.admitted)}** | ${fmt(m.totalBattles)} | ${fmt(league)} | ${fmt(cum)} |`);
}
const out = `# 超大規模 型発掘（メタ鍛造）の 記録

世代ごとに「型の 候補を つくる → 段階的に ふるい落とす → 新しい シードで 再検証 → 確定型を 構築に 組みこむ → 親構築より 強いと 確かめられた 派生構築を ゲームに 自動追加 → 全構築の 完全総当たりで 再レーティング」を くりかえす。
道具: tools/dev/meta_forge.mts（1 世代）、tools/dev/forge_loop.sh（世代の くりかえし・テスト・コミット）。
出発点は 1,200 構築・完全総当たり 1,438,800 試合のリーグ（docs/ranked-sim/2026-12-19-rr2）。

| 世代 | 開始時の 構築数 | 型の 候補 | 再検証 | 確定型 | 新構築の 候補 | 採用 | 発掘の 試合数 | 総当たりの 試合数 | 累計試合数 |
|---|---|---|---|---|---|---|---|---|---|
${rows.join('\n')}

各世代の 詳細は gen-N/README.md（方法・確定型・採用構築）、sets.csv（全候補の 判定）、species.csv、variants.csv、ratings_after.csv（再レーティング後の 全構築の レート）。
`;
fs.mkdirSync(root, { recursive: true });
fs.writeFileSync(path.join(root, 'README.md'), out);
console.log(`forge ledger: ${rows.length} 世代・累計 ${fmt(cum)} 試合`);
