/**
 * 覚える技の自動生成。種族データに learnset が無いときに、タイプ・能力・戦い方から作る。
 * 乱数は種族 id から決まるので、毎回同じ結果になる。わざのまきもので覚えられるかもここで判定する。
 */
import { MOVE_LIST, MOVES } from './moves';
import type { MoveData, SpeciesData } from './schema';
import { SPECIES } from './species';
import type { TypeId } from './types';

function seeded(id: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 4294967296;
  };
}

const BANNED = new Set(['struggle']);

function usable(m: MoveData): boolean {
  // フィールドの技は 自動生成に 入れない（あとから 足した技で ほかの種族の 覚える技が ずれないように）
  // ダブルバトル向けの技も 同じ（EXTRA で 足す）
  return !BANNED.has(m.id) && m.special !== 'ohko' && m.special !== 'struggle' && !m.terrain && m.special !== 'terrain_pulse' && !m.doubles;
}

/** 自動生成のあとに 足す技（フィールドの技）。フィールドを よぶ 特性の 系統と、にあう 種族だけ */
const EXTRA: Record<string, [number, string][]> = {
  dontsuku: [[26, 'inazuma_niwa']], naridaiko: [[26, 'inazuma_niwa'], [40, 'niwa_kodama']], toudaimori: [[34, 'inazuma_niwa']],
  kanoko: [[25, 'wakaba_niwa']], nishikimori: [[25, 'wakaba_niwa']], matsuryu: [[40, 'wakaba_niwa']],
  kujiko: [[22, 'niwa_kodama'], [28, 'yumeutsutsu_niwa']], daikichi: [[22, 'niwa_kodama'], [28, 'yumeutsutsu_niwa']], kintsugi: [[38, 'yumeutsutsu_niwa']],
  watabo: [[20, 'niwa_kodama']], watagumo: [[20, 'niwa_kodama'], [28, 'asamoya_niwa']], watahime: [[20, 'niwa_kodama'], [28, 'asamoya_niwa']],
  konpei: [[30, 'asamoya_niwa']], kiraboshi: [[30, 'asamoya_niwa']],
  // ダブルバトル向けの技（おうえん・ひきつけ・まとめてまもる）。にあう 種族だけ
  komaneki: [[27, 'ouen_yell']], fukumaneki: [[27, 'ouen_yell']], oriko: [[29, 'ouen_yell']], senbazuru: [[29, 'ouen_yell']],
  tsukimidango: [[33, 'ouen_yell']],
  kororin: [[30, 'kocchi_kocchi']], nebukuro: [[30, 'kocchi_kocchi']], horafuki: [[28, 'kocchi_kocchi']], jaodori: [[32, 'kocchi_kocchi']],
  urokoro: [[32, 'matomete_guard']], maruuroko: [[32, 'matomete_guard']], runemask: [[30, 'matomete_guard']],
  nagakubi: [[36, 'matomete_guard']], kodairyu: [[36, 'matomete_guard']],
};

/** 進化の段階（1 = たね、2、3） */
export function stageOf(s: SpeciesData): number {
  let n = 1;
  let cur = s;
  while (cur.prevo && SPECIES[cur.prevo]) { n++; cur = SPECIES[cur.prevo]; }
  return n;
}

function leanOf(s: SpeciesData): 'phys' | 'spec' | 'mixed' {
  if (s.style === 'physical') return 'phys';
  if (s.style === 'special') return 'spec';
  const [, atk, , spa] = s.base;
  if (atk >= spa + 12) return 'phys';
  if (spa >= atk + 12) return 'spec';
  return 'mixed';
}

/** 連続技は 1 回ぶんの威力では弱く見えるので、平均の回数をかけた「実質の威力」で並べる（2〜5 回 ≒ 3.1 回） */
export function effPower(m: MoveData): number {
  if (!m.hits) return m.power;
  const [lo, hi] = m.hits;
  return Math.round(m.power * (lo === hi ? lo : lo === 2 && hi === 5 ? 3.1 : (lo + hi) / 2));
}

function damaging(types: TypeId[], lean: 'phys' | 'spec' | 'mixed', min: number, max: number): MoveData[] {
  return MOVE_LIST.filter((m) => usable(m) && m.cat !== 'status' && types.includes(m.type) && effPower(m) >= min && effPower(m) <= max
    && (lean === 'mixed' || m.cat === lean) && !m.special?.match(/explosion|recharge|charge_turn|solar_beam|fixed_level|half_hp|super_fang|counter|mirror_coat|dream_eater/));
}

function statusMoves(types: TypeId[]): MoveData[] {
  return MOVE_LIST.filter((m) => usable(m) && m.cat === 'status' && (types.includes(m.type) || m.type === 'normal'));
}

const cache: Record<string, [number, string][]> = {};

export function learnsetOf(s: SpeciesData): [number, string][] {
  if (s.learnset?.length) return s.learnset;
  if (cache[s.id]) return cache[s.id];
  const r = seeded(s.id);
  const pick = <T>(a: T[]): T | undefined => (a.length ? a[Math.floor(r() * a.length)] : undefined);
  const lean = leanOf(s);
  const own = [...s.types];
  const cov = s.coverage ?? [];
  const stage = stageOf(s);
  const out: [number, string][] = [];
  const used = new Set<string>();
  const add = (lv: number, m: MoveData | undefined) => {
    if (!m || used.has(m.id)) return;
    used.add(m.id);
    out.push([lv, m.id]);
  };
  const strongest = (a: MoveData[]) => [...a].sort((x, y) => effPower(y) - effPower(x));
  const weakest = (a: MoveData[]) => [...a].sort((x, y) => effPower(x) - effPower(y));

  // Lv1: 体当たり系の基本技と、相手の能力を下げる技
  add(1, MOVES['wata_atari'] && lean !== 'spec' ? MOVES['wata_atari'] : pick(damaging(['normal'], lean, 35, 50)) ?? MOVES['wata_atari']);
  add(1, pick(statusMoves(['normal']).filter((m) => m.boosts && !m.boostSelf && Object.values(m.boosts).every((v) => (v ?? 0) < 0))));
  // 序盤: いちばん弱いタイプ一致技
  const ownWeak = weakest(damaging(own, lean, 20, 55));
  add(stage >= 3 ? 1 : 4, ownWeak[0] ?? weakest(damaging(own, 'mixed', 20, 60))[0]);
  add(9, ownWeak[1] ?? pick(damaging(['normal'], lean, 50, 70)));
  // 補助技（タイプのもの優先）
  const st = statusMoves(own).filter((m) => m.type !== 'normal');
  add(12, pick(st) ?? pick(statusMoves(['normal'])));
  // 中盤
  const mid = damaging(own, lean, 56, 82);
  add(15, weakest(mid)[0]);
  add(20, pick(damaging(cov.length ? cov : ['normal'], lean, 50, 80)));
  add(24, pick(st.filter((m) => !used.has(m.id))) ?? pick(statusMoves(['normal']).filter((m) => m.target === 'self')));
  add(28, strongest(mid)[0]);
  const second = s.types[1];
  if (second) add(31, pick(damaging([second], lean, 55, 85)));
  // 終盤
  const big = damaging(own, lean, 83, 120);
  add(34, pick(statusMoves(own).filter((m) => m.target === 'self' && m.boosts && !used.has(m.id))));
  add(38, weakest(big)[0]);
  add(42, pick(damaging(cov.length ? cov : own, lean, 80, 100)));
  add(47, pick(statusMoves(['normal', ...own]).filter((m) => (m.heal || m.special === 'weather_heal' || m.special === 'roost' || m.special === 'protect') && !used.has(m.id))));
  add(52, strongest(big)[0]);
  if (second) add(56, strongest(damaging([second], lean, 80, 130))[0]);
  add(60, strongest(damaging(own, lean, 100, 150))[0]);
  for (const [lv, id] of EXTRA[s.id] ?? []) add(lv, MOVES[id]);
  out.sort((a, b) => a[0] - b[0]);
  cache[s.id] = out;
  return out;
}

/** そのレベルまでに覚える技のうち、新しいもの 4 つ（野生や トレーナーの モンスター用。ダブルバトル向けの技は 入れない） */
export function movesAtLevel(s: SpeciesData, level: number): string[] {
  const ls = learnsetOf(s).filter(([lv, id]) => lv <= level && !MOVES[id]?.doubles).map(([, id]) => id);
  const uniq = [...new Set(ls)];
  return uniq.slice(-4);
}

/** ちょうどそのレベルで覚える技 */
export function movesLearnedAt(s: SpeciesData, level: number): string[] {
  return learnsetOf(s).filter(([lv]) => lv === level).map(([, id]) => id);
}

const UNIVERSAL = new Set(['protect', 'endure', 'rest', 'sleep_talk', 'facade']);

/** わざのまきもの（tm がある技）を覚えられるか */
export function canLearnTm(s: SpeciesData, moveId: string): boolean {
  const m = MOVES[moveId];
  if (!m) return false;
  if (m.special && UNIVERSAL.has(m.special)) return true;
  if (m.special === 'recharge') return !s.evo?.length;
  if (s.types.includes(m.type)) return true;
  if (s.coverage?.includes(m.type)) return true;
  // ノーマルの攻撃技は、攻撃寄り・特攻寄りが合えば覚えられる
  if (m.type === 'normal' && m.cat !== 'status') return true;
  return false;
}
