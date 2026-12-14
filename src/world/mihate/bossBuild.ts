/**
 * ミハテの ボス（しるべ守・幹部・団長・ケイ 2〜・四方守・院長）の 手持ちに 型を つける（docs/v2/BALANCE.md）。
 * 体験版の ボスは 1 匹ずつ 型（性格・努力値・持ち物・技）を 書いて いるが、ミハテは 技だけ 書いて ある ものが 多いので、
 * 書いて いない ところを ここで うめる。書いて ある もの（item・evs）は そのまま。
 * - 努力値: 6 つ ぜんぶ 84（ぜんぶで 504）。むずかしさ ふつう では はんぶん（game/difficulty.ts の adjustTrainerMon）
 * - 持ち物: エース（さいごの 1 匹）は その タイプの おまもり、その まえは こうげきか とくこうの 高い ほうの バンドか めがね、
 *   ほかは たっぷりのみ（berries: false で なし。ねむり・かくれる 技で ねばる オトギは これ）
 * - 技: 2〜3 個しか 書いて いない ときは、その レベルまでに 覚える 技の あたらしい ものから 4 つめまで たす
 */
import { SPECIES } from '../../data/species';
import { movesAtLevel } from '../../data/learnsets';
import type { TrainerMon } from '../types';

const FLAT_EVS = { hp: 84, atk: 84, def: 84, spa: 84, spd: 84, spe: 84 } as const;

function itemFor(m: TrainerMon, i: number, n: number, berries: boolean): string | undefined {
  const s = SPECIES[m.species];
  if (!s) return 'full_berry';
  if (i === n - 1) return `charm_${s.types[0]}`;
  if (i === n - 2) return s.base[1] >= s.base[3] ? 'power_band' : 'wise_glasses';
  return berries ? 'full_berry' : undefined;
}

function fillMoves(m: TrainerMon): string[] | undefined {
  const s = SPECIES[m.species];
  if (!m.moves || m.moves.length >= 4 || !s) return m.moves;
  const out = [...m.moves];
  for (const id of [...movesAtLevel(s, m.level)].reverse()) {
    if (out.length >= 4) break;
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

/** ボスの 手持ち（1 つの 段）に 型を つける */
export function bossParty(party: TrainerMon[], opts: { berries?: boolean } = {}): TrainerMon[] {
  const berries = opts.berries ?? true;
  return party.map((m, i) => {
    const item = m.item ?? itemFor(m, i, party.length, berries);
    return { ...m, ...(m.moves ? { moves: fillMoves(m) } : {}), ...(item ? { item } : {}), evs: m.evs ?? { ...FLAT_EVS } };
  });
}
