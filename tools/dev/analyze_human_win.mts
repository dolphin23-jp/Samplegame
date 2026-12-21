/**
 * 人間が AI4 攻略チャレンジ（またはランク戦）で勝利した詳細ログ JSON（RankedBattleLog）を解析し、
 * 選出・ターン別の行動・交代・ダメージ・急所・撃破を要約表示する CLI ツール。
 *
 * 使い方:
 *   npx tsx tools/dev/analyze_human_win.mts <path/to/samplegame-ranked-match-*.json>
 */
import fs from 'node:fs';
import type { RankedBattleLog, RankedMonSnapshot } from '../../src/game/rankedLog';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npx tsx tools/dev/analyze_human_win.mts <ranked-log.json>');
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as
  | { match?: RankedBattleLog; matches?: RankedBattleLog[] }
  | RankedBattleLog;

const logs: RankedBattleLog[] = 'turnLogs' in raw
  ? [raw]
  : raw.match
    ? [raw.match]
    : raw.matches ?? [];

if (!logs.length) {
  console.error('No RankedBattleLog entries found in JSON.');
  process.exit(1);
}

const pickedNames = (roster: RankedMonSnapshot[]) =>
  roster
    .filter((m) => m.pickedOrder >= 0)
    .sort((a, b) => a.pickedOrder - b.pickedOrder)
    .map((m) => `${m.name}(${m.itemName ?? 'なし'})`)
    .join(' → ');

for (const log of logs) {
  console.log('================================================================');
  console.log(
    `${log.playedAt} | ${log.won ? 'WIN (HUMAN)' : 'LOSS'} | turns=${log.turns} | AI${log.aiLevel} | remain ${log.playerRemaining}-${log.opponentRemaining} | vs ${log.opponent.name} (${log.opponent.archetype} R${log.opponent.rating})`,
  );
  console.log(`Player 6: ${log.playerRoster.map((m) => m.name).join('・')}`);
  console.log(`Player 3: ${pickedNames(log.playerRoster)}`);
  console.log(`CPU    6: ${log.opponentRoster.map((m) => m.name).join('・')}`);
  console.log(`CPU    3: ${pickedNames(log.opponentRoster)}`);
  console.log('----------------------------------------------------------------');

  let playerCrits = 0;
  let cpuCrits = 0;
  let playerSwitches = 0;
  let cpuSwitches = 0;

  for (const t of log.turnLogs) {
    const parts: string[] = [];
    for (const e of t.events) {
      if (e.t === 'use') {
        parts.push(`${e.side}:${e.name}「${e.moveName}」`);
      } else if (e.t === 'send') {
        if (t.turn > 0) {
          if (e.side === 'P') playerSwitches++;
          else cpuSwitches++;
        }
        parts.push(`${e.side}登場:${e.name}(${e.hp}/${e.maxHp})`);
      } else if (e.t === 'hit') {
        if (e.crit) {
          if (e.side === 'E') playerCrits++;
          else cpuCrits++;
        }
        const tags: string[] = [];
        if (e.eff !== 1) tags.push(`x${e.eff}`);
        if (e.crit) tags.push('急所!');
        if (tags.length) parts.push(`[${e.side}被弾:${tags.join(',')}]`);
      } else if (e.t === 'hp') {
        const sign = e.delta >= 0 ? `+${e.delta}` : `${e.delta}`;
        parts.push(`${e.side}:${e.species}(${sign}→${e.pct}%)`);
      } else if (e.t === 'faint') {
        parts.push(`★${e.side}:${e.name}ひんし`);
      } else if (e.t === 'status' && e.status) {
        parts.push(`${e.side}:${e.species}[${e.status}]`);
      } else if (e.t === 'boost') {
        const d = e.delta > 0 ? `+${e.delta}` : `${e.delta}`;
        parts.push(`${e.side}:${e.species}(${e.stat}${d})`);
      } else if (e.t === 'weather' && e.weather) {
        parts.push(`天候:${e.weather}`);
      } else if (e.t === 'terrain' && e.terrain) {
        parts.push(`フィールド:${e.terrain}`);
      }
    }
    if (parts.length) console.log(`T${String(t.turn).padStart(2, '0')} | ${parts.join(' / ')}`);
  }
  console.log('----------------------------------------------------------------');
  console.log(
    `Summary: Player sends(after T0)=${playerSwitches}, CPU sends(after T0)=${cpuSwitches}, Player crits=${playerCrits}, CPU crits=${cpuCrits}`,
  );
}
