/**
 * 攻略ページの「ふかい じょうほう」の データ（ページが あとから よむ JSON。wiki/strat/*.json）。
 *   mons.json  … モンスターごと: やくわり・相性・技の はんい・おすすめの 型（ものがたり／しせつ）・手に はいる 時期・
 *                ステージごとの 点・しせつの ティア・いいところ／にがてなところ・あいぼう・すばやさ・種族値の 順位
 *   story.json … ステージごとの おすすめ モンスターと パーティー・ボスごとの たいさく（シミュの かちわり つき）
 *   meta.json  … ランキング（全種族の 表）・しせつの ルールごとの ティアと おすすめ チーム
 *   calc.json  … ダメージ けいさんき・タイプ相性・チームの くみたての データ
 *
 * ビルドの たびに ゲームの データから 計算する（数秒）。おもい シミュの 結果だけは simcache.json（npm run wiki:sim）から よみ、
 * いまの データと ずれていたら fresh: false を つける（ページに「ふるい」と でる・テストが おちる）。
 * ことばや 点の つけかたは きまり（ヒューリスティック）。シミュの 数字は サンプル数と 95% の はばを いっしょに だす。
 */
import { ABILITIES } from '../../../src/data/abilities';
import { ITEMS } from '../../../src/data/items';
import { MOVES } from '../../../src/data/moves';
import type { SpeciesData } from '../../../src/data/schema';
import { ALL_SPECIES_LIST, SPECIES } from '../../../src/data/species';
import { TYPES, TYPE_NAMES } from '../../../src/data/types';
import { FACILITY_SETS } from '../../../src/data/facility';
import { RULESET_NAME } from '../../../src/game/facility';
import type { WikiData } from '../collect';
import { bst, calcData, eff } from './data';
import { learnMap } from './moves';
import { eligible, inputHash, teamSets, readCache, RULESETS, SETTINGS, synergy, type SimCache } from './sim';
import { analyzeStory, STAGES, startersOf, type Camp } from './stages';
import { buildScore, defChart, FINALS, isFinal, KIND_NAME, offense, ranks, roleOf, ruleBuilds, speedLine, type Build } from './species';

const STAT_JA = ['HP', 'こうげき', 'ぼうぎょ', 'とくこう', 'とくぼう', 'すばやさ'];

/** かちわりの 95% の はば（ウィルソン） */
export function wilson(w: number, n: number): [number, number] {
  if (!n) return [0, 1];
  const z = 1.96, p = w / n, d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
/** しせつの ティア（シミュの かちわり） */
export const tierOf = (wr: number) => (wr >= 0.6 ? 'S' : wr >= 0.55 ? 'A' : wr >= 0.5 ? 'B' : wr >= 0.45 ? 'C' : 'D');
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const tn = (t: string) => TYPE_NAMES[t as keyof typeof TYPE_NAMES] ?? t;
const stageName = (id: string) => STAGES.find((s) => s.id === id)?.name ?? id;

/** 型の 小さな かたち（ページ むけ） */
const mini = (b: Build) => ({ kind: b.kind, ab: b.ability, it: b.item || null, na: b.nature, ev: b.ev, mv: [...b.moves] });

/** つかった id の 名前（技は [名前, タイプ, ぶんるい, 威力]） */
function namer() {
  const mv = new Set<string>(), ab = new Set<string>(), it = new Set<string>();
  const add = { mv: (id?: string | null) => { if (id) mv.add(id); }, ab: (id?: string | null) => { if (id) ab.add(id); }, it: (id?: string | null) => { if (id) it.add(id); } };
  const set = (s: { ab?: string; it?: string | null; mv?: string[] }) => { add.ab(s.ab); add.it(s.it); for (const m of s.mv ?? []) add.mv(m); };
  const out = () => ({
    mv: Object.fromEntries([...mv].sort().map((id) => { const m = MOVES[id]; return [id, m ? [m.name, m.type, m.cat, m.power ?? 0] : [id, 'normal', 'status', 0]]; })),
    ab: Object.fromEntries([...ab].sort().map((id) => [id, ABILITIES[id]?.name ?? id])),
    it: Object.fromEntries([...it].sort().map((id) => [id, ITEMS[id]?.name ?? id])),
  });
  return { add, set, out };
}

export function collectStrategy(wiki: WikiData, root: string) {
  const story = analyzeStory(wiki);
  const cache: SimCache | null = readCache(root);
  const hash = inputHash(root, story);
  const sim = { fresh: !!cache && cache.hash === hash, have: !!cache, built: cache?.built ?? null, settings: cache?.settings ?? SETTINGS };
  const TN = Object.fromEntries(TYPES.map((t) => [t, TYPE_NAMES[t]]));
  const RS = [...RULESETS, 'factory' as const];
  const rsName = Object.fromEntries(RS.map((r) => [r, RULESET_NAME[r]]));

  // ---------------------------------------------------------------- しせつの ティア
  type TierRow = { sp: string; w: number; g: number; wr: number; lo: number; hi: number; tier: string; set?: number };
  const tiers: Record<string, TierRow[]> = {};
  for (const rs of RS) {
    const m = cache?.meta[rs];
    if (!m) { tiers[rs] = []; continue; }
    tiers[rs] = Object.entries(m.mons).map(([id, [w, g]]) => {
      const [sp, set] = id.split('#');
      const wr = g ? w / g : 0;
      const [lo, hi] = wilson(w, g);
      return { sp, w: r3(w), g, wr: r3(wr), lo: r3(lo), hi: r3(hi), tier: tierOf(wr), ...(set !== undefined ? { set: Number(set) } : {}) };
    }).sort((a, b) => b.wr - a.wr);
  }
  const tierBy: Record<string, Record<string, TierRow>> = {};
  for (const rs of RULESETS) for (const r of tiers[rs]) (tierBy[r.sp] ??= {})[rs] = r;

  // ---------------------------------------------------------------- モンスターごと
  const NM = namer();
  const fastAll = FINALS.map((s) => speedLine(s).fast);
  const bulkP = (s: SpeciesData) => s.base[0] * s.base[2], bulkS = (s: SpeciesData) => s.base[0] * s.base[4];
  const pctBelow = (arr: number[], v: number) => Math.round((100 * arr.filter((x) => x < v).length) / arr.length);
  const finBulkP = FINALS.map(bulkP), finBulkS = FINALS.map(bulkS);
  const openTop = tiers.open.slice(0, 60).map((r) => r.sp).filter((id) => SPECIES[id]);
  const openWr = Object.fromEntries(tiers.open.map((r) => [r.sp, r.wr]));

  const mons: Record<string, unknown> = {};
  const rows: unknown[] = [];
  for (const s of ALL_SPECIES_LIST) {
    const fin = isFinal(s);
    const role = roleOf(s);
    const rk = ranks(s);
    const sl = speedLine(s);
    const dc = defChart(s);
    const off = offense(s);
    const outspeed = pctBelow(fastAll, sl.fast);
    // 型（しせつ）
    const fb = cache?.builds[s.id];
    let facility: { set: ReturnType<typeof mini>; w: number; n: number }[] = [];
    if (fin) {
      if (fb) facility = [fb, ...fb.alt].slice(0, 4).map((x) => ({ set: mini(x.set), w: r3(x.w), n: x.n }));
      else facility = ruleBuilds(s).sort((a, b) => buildScore(b) - buildScore(a)).slice(0, 3).map((b) => ({ set: mini(b), w: 0, n: 0 }));
      for (const f of facility) NM.set(f.set);
    }
    const st = (story.perMon[s.id] ?? []).map((p) => ({ ...p, set: p.set }));
    for (const p of st) NM.set(p.set);
    for (const x of off.stab) NM.add.mv(x.best);
    for (const a of [...s.abilities, ...(s.hidden ? [s.hidden] : [])]) NM.add.ab(a);
    const first = story.first[s.id] ?? { mihate: null, trial: null };
    const tr = tierBy[s.id] ?? {};

    // いいところ・にがてなところ（きまりで つくる 文）
    const pros: string[] = [], cons: string[] = [];
    const nRank = fin ? rk.fin : rk.all, nN = fin ? rk.nFin : rk.nAll, lab = fin ? '最終進化' : 'ぜんぶの 種族';
    for (let k = 0; k < 6; k++) if (k !== 5 && nRank[k] <= Math.max(3, Math.round(nN * 0.1))) pros.push(`${STAT_JA[k]}が たかい（${lab} ${nN} の うち ${nRank[k]}い）`);
    if (outspeed >= 75) pros.push(`すばやい（Lv50 で 最終進化の ${outspeed}% より はやい）`);
    else if (outspeed <= 25) cons.push(`おそい（Lv50 で 最終進化の ${100 - outspeed}% に ぬかれる）`);
    const immune = TYPES.filter((t) => dc.base[t] === 0);
    const abImmune = dc.abil.flatMap((a) => a.ch.filter((c) => c.to === 0 && c.from !== 0).map((c) => ({ t: c.t, ab: a.ab })));
    if (immune.length) pros.push(`${immune.map(tn).join('・')}の わざが きかない`);
    for (const x of abImmune) pros.push(`とくせい「${ABILITIES[x.ab]?.name ?? x.ab}」なら ${tn(x.t)}も きかない`);
    const resist = TYPES.filter((t) => dc.base[t] > 0 && dc.base[t] < 1);
    const weak = TYPES.filter((t) => dc.base[t] > 1);
    const x4 = TYPES.filter((t) => dc.base[t] >= 4);
    if (resist.length >= 7) pros.push(`いまひとつで うけられる タイプが おおい（${resist.length}）`);
    if (off.se.length >= 15) pros.push(`わざの はんいが ひろい（18 タイプの うち ${off.se.length} に ばつぐん）`);
    if (role.tags.includes('かいふく')) pros.push('かいふくわざで ながく たたかえる');
    if (role.tags.includes('つみわざ')) pros.push('つみわざで いっきに つよく なれる');
    if (role.tags.includes('せんせいわざ')) pros.push('タイプ いっちの せんせいわざが ある');
    const goodRs = RULESETS.filter((r) => tr[r] && (tr[r].tier === 'S' || tr[r].tier === 'A'));
    if (goodRs.length) pros.push(`しせつ（${goodRs.map((r) => rsName[r]).join('・')}）で かちやすい（シミュ）`);
    const bestStory = [...st].sort((a, b) => a.rank - b.rank)[0];
    if (bestStory && bestStory.rank <= 3 && bestStory.score >= 0.55) pros.push(`ものがたりの「${stageName(bestStory.stage)}」で とくに たよれる（${bestStory.n} の うち ${bestStory.rank}い）`);
    if (first.mihate && ['m0', 'm1'].includes(first.mihate.stage)) pros.push('ミハテの はやい うちに 手に はいる');
    if (x4.length) cons.push(`${x4.map(tn).join('・')}が 4ばいの じゃくてん`);
    if (weak.length >= 5) cons.push(`じゃくてんが おおい（${weak.length} タイプ）`);
    if (pctBelow(finBulkP, bulkP(s)) <= 20 && pctBelow(finBulkS, bulkS(s)) <= 20) cons.push('うたれよわい（HP と ぼうぎょ・とくぼうが ひくい）');
    if (off.resisted.length >= 2) cons.push(`${off.resisted.map(tn).join('・')}には いまひとつ しか とれない`);
    if (fin && rk.fin[6] > rk.nFin * 0.8) cons.push('しゅぞくちの ごうけいが ひくい');
    if (!first.mihate) cons.push('ミハテの ものがたりの なかでは 手に はいらない');
    else if (['m6', 'm7'].includes(first.mihate.stage)) cons.push('手に はいるのが おそい（ミハテの おわりごろ）');
    const badRs = (['open', 'mihate', 'standard'] as const).filter((r) => tr[r] && tr[r].tier === 'D');
    if (badRs.length) cons.push(`しせつ（${badRs.map((r) => rsName[r]).join('・')}）では かちにくい（シミュ）`);

    // あいぼう（しせつ むけ: あいしょう ＋ つよさ）
    let partners: { sp: string; why: string[] }[] = [];
    if (fin) {
      partners = openTop.filter((id) => id !== s.id).map((id) => ({ id, v: synergy(s.id, id) + (openWr[id] ?? 0.5) * 6 }))
        .sort((a, b) => b.v - a.v).slice(0, 4).map(({ id }) => {
          const o = SPECIES[id].types;
          const cover = weak.filter((t) => defMult(t, o) < 1).map(tn);
          const back = TYPES.filter((t) => defMult(t, o) > 1 && dc.base[t] < 1).map(tn);
          const why: string[] = [];
          if (cover.length) why.push(`${cover.join('・')}を うけて くれる`);
          if (back.length) why.push(`あいての にがてな ${back.join('・')}を うけられる`);
          return { sp: id, why };
        });
    }
    const finalsOf = fin ? [] : lineFinals(s.id);
    mons[s.id] = {
      fin, finals: finalsOf, base: s.base, role, ranks: rk, speed: { ...sl, outspeed }, def: dc, off,
      builds: { facility, story: st },
      first, tiers: Object.fromEntries(RULESETS.filter((r) => tr[r]).map((r) => [r, { wr: tr[r].wr, lo: tr[r].lo, hi: tr[r].hi, g: tr[r].g, tier: tr[r].tier }])),
      pros, cons, partners,
    };
    rows.push({
      id: s.id, fin, bst: bst(s), base: s.base, types: s.types, role: role.main, lean: role.lean,
      tiers: Object.fromEntries(RULESETS.filter((r) => tr[r]).map((r) => [r, [tr[r].tier, tr[r].wr]])),
      duel: fb && fb.n ? r3(fb.w / fb.n) : null,
      story: Object.fromEntries((['mihate', 'trial'] as Camp[]).map((c) => {
        const ps = st.filter((p) => STAGES.find((x) => x.id === p.stage)?.c === c);
        const b = [...ps].sort((a, z) => a.rank / a.n - z.rank / z.n)[0];
        return [c, b ? [b.stage, b.rank, b.n, b.score] : null];
      })),
      first: { mihate: first.mihate?.stage ?? null, trial: first.trial?.stage ?? null },
    });
  }

  // ---------------------------------------------------------------- ステージ・ボス
  const SN = namer();
  const simOf = (key: string | null, boss: string) => (key && sim.have ? cache!.story[key]?.[boss] ?? null : null);
  const stages = story.stages.map((st) => ({
    id: st.id, c: st.c, name: st.name, level: st.level, free: st.free, bosses: st.bosses, avail: st.avail,
    top: st.top.map((m) => { SN.set({ ab: m.f.ability, it: m.f.item, mv: m.f.moves }); return { sp: m.sp, score: r3(m.score), wins: m.wins, how: m.avail.how, set: { ab: m.f.ability, it: m.f.item, na: m.f.nature, mv: m.f.moves, lv: m.f.level }, best: m.best }; }),
    parties: st.parties.map((p) => {
      for (const x of p.sets) SN.set(x);
      const per: Record<string, [number, number, number]> = {};
      let w = 0, n = 0;
      for (const b of st.bosses) { const r = simOf(p.key, b); if (r) { per[b] = r; w += r[0]; n += r[1]; } }
      return { starter: p.starter, starterSp: startersOf(st.c)[p.starter], members: p.members, sets: p.sets, level: p.level, why: p.why, weak: p.weak, cover: p.cover, sim: n ? { w, n, per } : null };
    }),
  }));
  const bosses = story.bosses.map((b) => {
    for (const m of b.team) SN.set({ ab: m.ability, it: m.item, mv: m.moves });
    for (const c of b.counters) for (const v of c.vs) SN.add.mv(v.move);
    for (const pm of b.perMon) for (const x of pm.best) SN.add.mv(x.move);
    for (const n of b.threat.notes) for (const id of n.split(':')[2].split(',')) SN.add.mv(id);
    const sims = b.partyKey.map((k, si) => {
      const r = simOf(k, b.id);
      const p = k ? stages.find((s) => s.id === b.stage)?.parties.find((x) => x.starter === si) : null;
      return r && p ? { starter: si, starterSp: p.starterSp, members: p.members, w: r[0], n: r[1], left: r[2] } : null;
    }).filter(Boolean);
    return { ...b, sims };
  });

  // ---------------------------------------------------------------- しせつの チーム
  const MN = namer();
  const teams: Record<string, unknown[]> = {};
  for (const rs of RULESETS) {
    teams[rs] = (cache?.teams[rs] ?? []).slice(0, 8).map((t) => {
      const [lo, hi] = wilson(t.w, t.n);
      const sets = t.sets ?? teamSets(t.members, cache!.builds);
      for (const x of sets) MN.set(mini(x));
      return { members: t.members, sets: sets.map(mini), w: t.w, n: t.n, wr: r3(t.w / t.n), lo: r3(lo), hi: r3(hi) };
    });
  }
  const factorySets = FACILITY_SETS.filter((s) => s.tier >= 2).map((s) => ({ sp: s.species, ab: s.ability, it: s.item || null, na: s.nature, ev: s.ev, mv: [...s.moves], tier: s.tier }));
  for (const f of factorySets) MN.set(f);
  for (const rs of RULESETS) for (const r of tiers[rs]) { const b = cache?.builds[r.sp]?.set; if (b) MN.set(mini(b)); }
  const metaBuilds = Object.fromEntries(FINALS.filter((s) => cache?.builds[s.id]).map((s) => [s.id, mini(cache!.builds[s.id].set)]));

  const ruleInfo = RULESETS.map((r) => ({ id: r, n: eligible(r).length }));
  return {
    'strat/mons.json': { TN, N: NM.out(), kinds: KIND_NAME, mons },
    'strat/story.json': { TN, N: SN.out(), sim, stages, bosses, starters: { mihate: startersOf('mihate'), trial: startersOf('trial') } },
    'strat/meta.json': {
      TN, N: MN.out(), sim, rsName, rules: ruleInfo, kinds: KIND_NAME, rows,
      tiers: Object.fromEntries(RS.map((r) => [r, { n: cache?.meta[r]?.n ?? 0, rows: tiers[r] }])),
      teams, builds: metaBuilds, factory: factorySets,
    },
    'strat/calc.json': calcData(learnMap()),
  };
}

const defMult = (t: string, types: readonly string[]) => eff(t, types);

/** 進化の さきの 最終進化 */
function lineFinals(id: string): string[] {
  const out: string[] = [];
  const walk = (x: string) => { const ev = SPECIES[x]?.evo ?? []; if (!ev.length) { if (x !== id) out.push(x); return; } for (const e of ev) if (!out.includes(e.to)) walk(e.to); };
  walk(id);
  return [...new Set(out)];
}
