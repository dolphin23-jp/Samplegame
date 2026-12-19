#!/usr/bin/env bash
# 型発掘（meta_forge.mts）→ 完全総当たりで 再レーティング → テスト → コミット・プッシュ を 世代ごとに くりかえす。
# 途中で 止まっても 同じ コマンドで 再開できる（各段階の 完了印を tmp/forge/gen-N/*.done に 置く）。
#
#   nohup setsid bash tools/dev/forge_loop.sh [開始世代=1] [終了世代=99] > tmp/forge/loop.log 2>&1 &
#   止める: touch tmp/forge/STOP（いまの 段階が 終わったら 止まる）
#
# 環境変数: FORGE_ARGS（meta_forge への 追加引数）、FORGE_PUSH=0 で プッシュしない、FORGE_BRANCH（既定: いまの ブランチ）
set -uo pipefail
cd "$(dirname "$0")/../.."
START=${1:-1}
END=${2:-99}
ROOT=tmp/forge
BRANCH=${FORGE_BRANCH:-$(git rev-parse --abbrev-ref HEAD)}
mkdir -p "$ROOT"
log() { echo "[$(date -u +%FT%TZ) loop] $*"; }
stop_requested() { [ -f "$ROOT/STOP" ]; }

push() {
  [ "${FORGE_PUSH:-1}" = "0" ] && return 0
  for d in 2 4 8 16 32; do
    if git push -u origin "$BRANCH"; then return 0; fi
    log "push 失敗。${d} 秒後に 再試行"; sleep "$d"
  done
  return 1
}

for ((g = START; g <= END; g++)); do
  G="$ROOT/gen-$g"
  mkdir -p "$G"
  if stop_requested; then log "STOP が あるので 終了"; exit 0; fi

  if [ ! -f "$G/forge.done" ]; then
    log "第${g}世代: 型発掘"
    npx rolldown tools/dev/meta_forge.mts --platform=node --format=esm -o tmp/meta_forge.mjs --log-level=warn >/dev/null || exit 1
    node --max-old-space-size=8192 tmp/meta_forge.mjs --gen "$g" --dir "$ROOT" ${FORGE_ARGS:-} || { log "meta_forge 失敗"; exit 1; }
    touch "$G/forge.done"
  fi
  if stop_requested; then log "STOP が あるので 終了"; exit 0; fi

  if [ ! -f "$G/league.done" ]; then
    log "第${g}世代: 完全総当たりで 再レーティング"
    npx rolldown tools/dev/sim_ranked_500.mts --platform=node --format=esm -o tmp/sim_ranked_500.mjs --log-level=warn >/dev/null || exit 1
    node --max-old-space-size=12288 tmp/sim_ranked_500.mjs --pairing rr --reps 2 --log-dir "$G/league" --log-level summary || { log "総当たり 失敗"; exit 1; }
    touch "$G/league.done"
  fi

  if [ ! -f "$G/commit.done" ]; then
    log "第${g}世代: テスト"
    if ! npx tsc --noEmit -p . || ! npx vitest run > "$G/vitest.log" 2>&1; then
      log "テスト 失敗（$G/vitest.log）。ここで 止める"; tail -30 "$G/vitest.log"; exit 1
    fi
    cp "$G/league/ratings.csv" "docs/ranked-sim/forge/gen-$g/ratings_after.csv" 2>/dev/null || true
    cp "$G/league/manifest.json" "docs/ranked-sim/forge/gen-$g/league_manifest.json" 2>/dev/null || true
    node tools/dev/forge_ledger.mjs || true
    git add src/data/rankedDiscovered.ts src/data/rankedRatings.ts src/data/rankedSimStats.ts docs/ranked-sim/forge
    ADM=$(node -e "console.log(require('./docs/ranked-sim/forge/gen-$g/manifest.json').admitted)")
    TOT=$(node -e "const m=require('./docs/ranked-sim/forge/gen-$g/manifest.json');const l=require('./$G/league/manifest.json');console.log((m.totalBattles+(l.counts?.matches??l.totalMatches??0)).toLocaleString())" 2>/dev/null || echo "?")
    git commit -q -m "feat(ranked): 型発掘 第${g}世代 — 派生構築 ${ADM} を 追加し 完全総当たりで 再レーティング（${TOT} 試合）

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01FyK1Wefb5jjD4WFNbvZg8q" || log "コミットする 変更なし"
    touch "$G/commit.done"
  fi
  push || log "push できなかった（次の 世代で 再試行）"
  log "第${g}世代 完了"
done
