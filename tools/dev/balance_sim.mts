/**
 * balance.mts の SIM=n: ボスごとに「その ころ ありそうな チーム」を つくって n 戦 させ、勝率を 出す（src/battle/engine/sim.ts）。
 * - チーム: 最初の 1 匹（ケイの _a に あわせて くさ）＋ それまでに 出あった 種族から 強めの ものを タイプが かぶらない ように。
 *   レベルは balance.mts の チーム 6 匹の 平均（最初の 1 匹は いちばん 上）。技は そのレベルで おぼえる もの。
 * - 努力値は 倒した 数 × 1.5 を でたらめに。持ち物は 第1幕の おわりから。回復の くすりを すこし。
 * - プレイヤーの 側の AI は AIA（省略 2 = ふつうに うまい 人）。相手は むずかしさの AI。
 * めやす: 序盤 50〜70%、中盤 45〜65%、終章 35〜55%。
 */
import { SPECIES } from '../../src/data/species';
import { movesAtLevel } from '../../src/data/learnsets';
import { createMonster, type Monster } from '../../src/game/monster';
import { simulateBattle } from '../../src/battle/engine/sim';
import { buildTrainerParty } from '../../src/battle/party';
import { trainerBattleOpts, type Difficulty } from '../../src/game/difficulty';
import { MH_STARTERS } from '../../src/world/mihate/story';
import { TRAINERS } from '../../src/world/trainers/index';
import type { SpeciesData, TypeId } from '../../src/data/schema';
import type { BossRow } from './balance.mts';

const DIFF = (process.env.DIFF ?? 'hard') as Difficulty;
const AIA = Number(process.env.AIA ?? 2) as 0 | 1 | 2 | 3;
/** チームの レベルを ずらす（LV=-3 なら 3 ひくい チーム） */
const LVSHIFT = Number(process.env.LV ?? 0);

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bst = (s: SpeciesData) => s.base.reduce((a, b) => a + b, 0);

/** そのレベルで なれる いちばん 先の 姿（石は 30 から、なつきなどは 22 から） */
export function evolveTo(id: string, lv: number): string {
  let cur = SPECIES[id];
  for (let guard = 0; guard < 4; guard++) {
    const ok = (cur.evo ?? []).filter((e) => ('level' in e && typeof e.level === 'number' ? lv >= e.level : 'item' in e ? lv >= 30 : lv >= 22));
    if (!ok.length) break;
    cur = SPECIES[ok[0].to];
  }
  return cur.id;
}

function randomEvs(total: number, rng: () => number): Monster['evs'] {
  const keys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
  const w = keys.map(() => rng() + 0.2);
  const sum = w.reduce((a, b) => a + b, 0);
  const evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  keys.forEach((k, i) => { evs[k] = Math.min(252, Math.floor((total * w[i]) / sum)); });
  return evs;
}

function heldFor(sp: string, badges: number, rng: () => number): string | undefined {
  if (badges < 2) return undefined;
  if (badges < 4) return 'bite_berry';
  const s = SPECIES[sp];
  const phys = s.base[1] >= s.base[3];
  const opts = ['full_berry', `charm_${s.types[0]}`, phys ? 'power_band' : 'wise_glasses', 'moss'];
  return opts[Math.floor(rng() * opts.length)];
}

function bagFor(lv: number): string[] {
  if (lv < 25) return ['drop_m', 'drop_m'];
  if (lv < 45) return ['drop_l', 'drop_l', 'drop_m'];
  if (lv < 65) return ['drop_max', 'drop_l', 'drop_l'];
  return ['drop_max', 'drop_max', 'drop_l'];
}

export function makeTeam(row: BossRow, rng: () => number, size = row.size6): Monster[] {
  const top = Math.max(2, row.top6 + LVSHIFT);
  const avg = Math.max(2, Math.round(row.team6) + LVSHIFT);
  const evTotal = Math.min(510, Math.round(row.kos * 1.5));
  const mk = (sp: string, lv: number) => {
    const m = createMonster(sp, lv, { rng, shinyChance: 0, moves: movesAtLevel(SPECIES[sp], lv), item: heldFor(sp, row.badges, rng) });
    m.evs = randomEvs(evTotal, rng);
    return m;
  };
  const team = [mk(evolveTo(MH_STARTERS[0], top), top)];
  const used = new Set<TypeId>(SPECIES[team[0].species].types);
  const cands = [...new Set(row.pool.map((p) => evolveTo(p, avg)))]
    .filter((p) => SPECIES[p] && SPECIES[p].rarity !== 'special')
    .sort((a, b) => bst(SPECIES[b]) - bst(SPECIES[a]));
  const pick12 = cands.slice(0, 12);
  while (team.length < size && pick12.length) {
    const fresh = pick12.filter((p) => !SPECIES[p].types.some((t) => used.has(t)));
    const from = fresh.length ? fresh : pick12;
    const pick = from[Math.floor(rng() * from.length)];
    pick12.splice(pick12.indexOf(pick), 1);
    team.push(mk(pick, avg));
    for (const t of SPECIES[pick].types) used.add(t);
  }
  return team;
}

export function winRate(row: BossRow, n: number, seed = 1): { win: number; left: number } {
  const tr = TRAINERS[row.id];
  const rng = mulberry(seed * 7919 + row.id.length * 131 + row.id.charCodeAt(4));
  const enemy = buildTrainerParty(tr, DIFF, row.badges);
  // ためし: TRY_ITEMS=1 で 持ち物の ない 相手に 持たせる（エースは タイプの おまもり、ほかは たっぷりのみ）、TRY_EVS=n で 努力値を 各 n
  if (process.env.TRY_ITEMS) enemy.forEach((m, i) => { if (!m.item) m.item = i === enemy.length - 1 ? `charm_${SPECIES[m.species].types[0]}` : 'full_berry'; });
  if (process.env.TRY_EVS) for (const m of enemy) if (!Object.values(m.evs).some((v) => v > 0)) m.evs = { hp: +process.env.TRY_EVS, atk: +process.env.TRY_EVS, def: +process.env.TRY_EVS, spa: +process.env.TRY_EVS, spd: +process.env.TRY_EVS, spe: +process.env.TRY_EVS };
  const opts = trainerBattleOpts(tr, DIFF, { battleStyle: 'set' }, 'mihate');
  let win = 0, left = 0, team: Monster[] = [];
  for (let i = 0; i < n; i++) {
    if (i % 4 === 0) team = makeTeam(row, rng);
    const r = simulateBattle(team, enemy, {
      levelA: AIA, levelB: opts.aiLevel, rng, itemsA: opts.noItems ? [] : bagFor(row.team6), itemsB: tr.items,
      battle: { expShare: false, format: tr.format },
    });
    if (r.winner === 0) { win++; left += r.left[0]; }
  }
  return { win: win / n, left: win ? left / win : 0 };
}

export function simTable(rows: BossRow[], n: number, md: boolean) {
  console.log('');
  console.log(md ? `| ボス | 証 | エース | チーム | 勝率（${n} 戦） | のこり |\n|---|---|---|---|---|---|` : `勝率（${n} 戦・プレイヤーの AI ${AIA}・チームの レベル ずれ ${LVSHIFT}）`);
  for (const row of rows) {
    const { win, left } = winRate(row, n);
    if (md) console.log(`| ${row.name} | ${row.badges} | ${row.ace} | ${(row.team6 + LVSHIFT).toFixed(1)} | ${(win * 100).toFixed(0)}% | ${left.toFixed(1)} |`);
    else console.log(`  ${row.id.padEnd(28)} 証${row.badges} エース ${row.ace}  チーム ${(row.team6 + LVSHIFT).toFixed(1)}  勝率 ${(win * 100).toFixed(0).padStart(3)}%  のこり ${left.toFixed(1)}`);
  }
}
