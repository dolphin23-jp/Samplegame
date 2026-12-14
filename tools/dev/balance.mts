/**
 * ミハテの つりあい しらべ（docs/v2/BALANCE.md の 表を つくる）。
 *
 * 物語の 順（プロローグ → 第1幕の 3 区域（順番 自由）→ 中盤 → 第2幕の 3 区域（順番 自由）→ 第2幕の おわり・ノロシ
 * → 第3幕の 2 区域（順番 自由。あいだに ボカシ 2・ケイ 4）→ きりの ね → トオミじま → 天測の塔 → クリア後）に
 * 野生と トレーナーを 倒していき、ボスの まえで「ふつうに あそぶ 人」の レベルを 見つもる。
 *
 * - 経験値: src/data/growth.ts の expGain（レベル差補正。トレーナー戦の 1.5 倍は ない）。成長は medium_slow。
 * - チーム: 最初の 1 匹から はじめ、区域ごとに 1 匹ずつ ふえる（上限 TEAM。4 と 6 の 2 とおりを 出す）。
 *   あたらしい 仲間は その 区域の 野生の 平均レベルで 入る。倒す 役は 順番に まわす（どの 子も 戦う）。
 * - がくしゅうのわ（たたかって いない 子に 半分）: 第1幕の 最初の 区域から オン（モトイの 依頼 Q06。10 しゅるいで もらえる）。
 * - あそびかた（PROFILES）: すくなめ（物語の 相手だけ・野生 3＋1／マップ）、ふつう（道の トレーナーの 3/4・野生 4＋1）、
 *   たくさん（ぜんぶ・野生 6＋1）。ひろい マップは ゾーン 1 つごとに 野生を 足す。区域の 野生は トレーナーの あいだに
 *   ならして 入れる（ボスの まえには ぜんぶ すんでいる）。トレーナーの 段（tiers）は その ときの 証の 数。
 * - お金: 賞金（prize × さいごの 1 匹の レベル）＋ 野生（レベル × 5）。くらべる のは その 区域で そろえる 道具の ねだん
 *   （いちばん よい 回復 ×6 ＋ めざめのはね ×2 ＋ いちばん よい カプセル ×5）。
 *
 *   npx tsx tools/dev/balance.mts                 （まとめの 表を 出す）
 *   MD=1 npx tsx tools/dev/balance.mts            （BALANCE.md に はる マークダウン）
 *   DIFF=normal npx tsx tools/dev/balance.mts     （むずかしさ ふつう: トレーナー −3）
 *   SIM=40 npx tsx tools/dev/balance.mts          （ボスごとに ありそうな チームで 40 戦 して 勝率も 出す。おそい）
 *
 * めやす（むずかしい＝きほん）: 道の トレーナー ≈ チームの 平均 ±2、しるべ守・幹部・ケイ ≈ +2〜+4、終章 ≈ +3〜+5、
 * どの 戦いも +6 まで。第1幕・第2幕・第3幕の どの 順でも おなじ くらい（下の「順番 自由」の 表）。
 */
import { TRAINERS } from '../../src/world/trainers/index';
import { MIHATE_AREAS, MIHATE_MAPS } from '../../src/world/mihate/index';
import { SPECIES } from '../../src/data/species';
import { ITEMS } from '../../src/data/items';
import { expGain, expForLevel, levelForExp } from '../../src/data/growth';
import { trainerPartyFor } from '../../src/battle/party';
import { adjustTrainerMon, expShareRate, type Difficulty } from '../../src/game/difficulty';
import { WILD_PRIZE_PER_LEVEL } from '../../src/game/relief';
import { liftWild, wildLiftAt } from '../../src/world/encounters';
import type { EncounterSlot, MapDef, TrainerDef } from '../../src/world/types';

/** あそびかた: 道の トレーナーを どれだけ（経験値の 割合）・マップごとの 野生（＋つかまえる）・ゾーン 1 つごとの 野生 */
export interface Profile { name: string; route: number; wild: number; caps: number; zone: number }
export const PROFILES: Record<'light' | 'typical' | 'thorough', Profile> = {
  light: { name: 'すくなめ', route: 0, wild: 3, caps: 1, zone: 1 },
  typical: { name: 'ふつう', route: 0.75, wild: 4, caps: 1, zone: 1 },
  thorough: { name: 'たくさん', route: 1, wild: 6, caps: 1, zone: 2 },
};
const DIFF = (process.env.DIFF ?? 'hard') as Difficulty;
const MD = !!process.env.MD;
const SIM = Number(process.env.SIM ?? 0);
const G = 'medium_slow' as const;
/** がくしゅうのわ で 戦って いない 子が もらう 割合（ミハテの しんげき は 0.4。SHARE=0.25 などで ためせる） */
const SHARE = process.env.SHARE ? Number(process.env.SHARE) : expShareRate(DIFF, 'mihate');

const MAP = Object.fromEntries(MIHATE_MAPS.map((m) => [m.id, m])) as Record<string, MapDef>;
const AREA = Object.fromEntries(MIHATE_AREAS.map((a) => [a.id, a]));

// ------------------------------------------------------------ 物語の 順
/** ボス（表に 出す）: しるべ守・幹部・団長・ケイ 2〜・四方守・院長・タッグ・クリア後の 本気 */
export const BOSS = /^mh_(leader_|admin_|boss_|kei[2-9]_a$|shiho_|kuga_|tag_|grunt_tag_|pg_ouja|pg_friend_a|pg2_leader_hishi|pg2_rematch_|pg2_kei_0_a)/;
/** 物語で さけられない 相手（すくなめ の あそびかたは これだけ） */
const STORY = /^mh_(leader_|admin_|boss_|kei\d_a$|shiho_|kuga_|tag_|grunt_|tr_|pg_friend|pg_ouja|pg2_)/;
/** 表に 入れない（再戦・手合わせ所・ケイの ほかの 2 とおり） */
const SKIP = /(_pg$|dojo|^mh_kei\d_[bc]$|^mh_pg2_(?!leader_hishi$|rematch_|kei_0_a$))/;

interface Seg {
  id: string;
  label: string;
  maps: string[];
  trainers: string[];
  /** この 区画の さいごに 証が 1 つ ふえる */
  badge?: boolean;
  /** チームが ふえる（区域の はじめ） */
  join?: boolean;
}

const areaTrainers = (id: string, drop: RegExp | null = null) => (AREA[id].trainers ?? []).map((t) => t.id).filter((t) => !SKIP.test(t) && !(drop && drop.test(t)));
const encMaps = (id: string, drop: string[] = []) => AREA[id].maps.filter((m) => (m.encounters || m.zones) && !drop.includes(m.id)).map((m) => m.id);
/** しるべ守を さいごに（道の トレーナーが うしろに ある 区域でも ボスの まえに ぜんぶ たおす） */
const leaderLast = (ids: string[]) => [...ids.filter((t) => !/leader_/.test(t)), ...ids.filter((t) => /leader_/.test(t))];

export const ACT1: Record<string, Seg> = {
  hatenashi: { id: 'hatenashi', label: 'ハテナシ（アブミ）', maps: encMaps('hatenashi'), trainers: leaderLast(areaTrainers('hatenashi')), badge: true, join: true },
  ashinami: { id: 'ashinami', label: 'アシナミ（ヒシ）', maps: encMaps('ashinami'), trainers: leaderLast(areaTrainers('ashinami')), badge: true, join: true },
  benigara: { id: 'benigara', label: 'ベニガラ（ハニ）', maps: encMaps('benigara'), trainers: leaderLast(areaTrainers('benigara')), badge: true, join: true },
};
export const ACT2: Record<string, Seg> = {
  isago: { id: 'isago', label: 'イサゴ（ヤスリ）', maps: encMaps('isago'), trainers: leaderLast(areaTrainers('isago')), badge: true, join: true },
  neyuki: { id: 'neyuki', label: 'ネユキ（ザラメ）', maps: encMaps('neyuki', ['sokusen11']), trainers: leaderLast(areaTrainers('neyuki', /^mh_ne_t_(hokuto|nadare)$/)), badge: true, join: true },
  sokozora: { id: 'sokozora', label: 'ソコゾラ（ユメジ）', maps: encMaps('sokozora'), trainers: leaderLast(areaTrainers('sokozora')), badge: true, join: true },
};
export const ACT3: Record<string, Seg> = {
  mishirazu: { id: 'mishirazu', label: 'ミシラズ（オトギ）', maps: encMaps('mishirazu', ['kiri_no_ne']), trainers: leaderLast(areaTrainers('mishirazu')), badge: true },
  amanofuchi: { id: 'amanofuchi', label: 'あまのふち（トウゲ）', maps: encMaps('amanofuchi'), trainers: leaderLast(areaTrainers('amanofuchi')), badge: true },
};

const PROLOGUE: Seg = { id: 'prologue', label: 'プロローグ（ケイ 1）', maps: encMaps('prologue'), trainers: areaTrainers('prologue') };
const KEI2: Seg = { id: 'kei2', label: 'ケイ 2（証 2 で モトイ）', maps: [], trainers: ['mh_kei2_a'] };
const MIDPOINT: Seg = {
  id: 'midpoint', label: '中盤（わたし・ヒトスジ・だんだんざか）', maps: encMaps('midpoint'),
  trainers: ['mh_s6_mio', 'mh_s6_kosuke', 'mh_s6_nono', 'mh_s6_jin', 'mh_admin_bokashi_nijimi', 'mh_hs_sendou', 'mh_s7_gan', 'mh_s7_hibari', 'mh_s7_tsuji', 'mh_s7_pair'],
};
const KEI3: Seg = { id: 'kei3', label: 'ケイ 3（証 5 で ヨツツジ）', maps: [], trainers: ['mh_kei3_a'] };
const ACT2END: Seg = {
  id: 'act2end', label: '第2幕の おわり（きたのねみち・きりの とうげ・ノロシ）', maps: ['sokusen11', ...encMaps('noroshi')],
  trainers: ['mh_ne_t_hokuto', 'mh_ne_t_nadare', ...areaTrainers('noroshi')],
};
const C56: Seg = { id: 'c56', label: 'ボカシ 2・ケイ 4（証 7）', maps: [], trainers: ['mh_admin_bokashi_no', 'mh_kei4_a'] };
const KIRI: Seg = { id: 'kiri', label: 'きりの ね（証 8）', maps: ['kiri_no_ne'], trainers: ['mh_grunt_kn_a', 'mh_grunt_kn_b', 'mh_admin_kasure_nijimi_kn'] };
const TOOMI: Seg = { id: 'toomi', label: 'トオミじま・本拠', maps: encMaps('toomi'), trainers: areaTrainers('toomi') };
const TENSOKU: Seg = { id: 'tensoku', label: '天測の塔', maps: [], trainers: areaTrainers('tensoku') };
const POST_A: Seg = {
  id: 'post_a', label: 'クリア後 A（雲の通い路・アマツシマ）', maps: ['kumo_kayoiji', 'sora_no_minato'],
  trainers: ['mh_pg_t_kazato', 'mh_pg_t_kumoi', 'mh_pg_t_iwakaze', 'mh_pg_t_hibiki', 'mh_pg_t_soyoka', 'mh_pg_t_toki', 'mh_pg_friend_a', 'mh_pg_ouja'],
};
const POST_B: Seg = {
  id: 'post_b', label: 'クリア後 B（本気・再戦・毎週）', maps: [],
  trainers: ['mh_pg2_holdout', 'mh_pg2_leader_hishi', 'mh_pg2_kei_0_a', 'mh_pg2_rematch_kochi', 'mh_pg2_rematch_hizakari', 'mh_pg2_rematch_irihi', 'mh_pg2_rematch_hokushin', 'mh_pg2_rematch_kuga'],
};

/** 順番 自由の 区域の ならびから 物語の 順を つくる */
export function storyPlan(o1: string[] = ['hatenashi', 'ashinami', 'benigara'], o2: string[] = ['isago', 'neyuki', 'sokozora'], o3: string[] = ['mishirazu', 'amanofuchi']): Seg[] {
  return [
    PROLOGUE,
    ACT1[o1[0]], ACT1[o1[1]], KEI2, ACT1[o1[2]],
    MIDPOINT,
    ACT2[o2[0]], ACT2[o2[1]], KEI3, ACT2[o2[2]],
    ACT2END,
    ACT3[o3[0]], C56, ACT3[o3[1]],
    KIRI, TOOMI, TENSOKU, POST_A, POST_B,
  ];
}

// ------------------------------------------------------------ 野生
/** マップの 出現表（陸 → 洞窟 → 水 の 順に ある もの。ゾーンも 1 つずつ） */
function tablesOf(m: MapDef): EncounterSlot[][] {
  const pick = (e: MapDef['encounters']) => (e ? e.grass ?? e.cave ?? e.water ?? null : null);
  const out: EncounterSlot[][] = [];
  const base = pick(m.encounters);
  if (base) out.push(base);
  for (const z of m.zones ?? []) { const t = pick(z.encounters); if (t) out.push(t); }
  return out;
}
const meanLv = (t: EncounterSlot[]) => {
  const w = t.reduce((a, x) => a + x.weight, 0);
  return t.reduce((a, x) => a + (x.weight * (x.min + x.max)) / 2, 0) / w;
};
/** 区画の 野生の レベルの はば（証の 数で あがる ぶん（MapDef.wildLift）も たす） */
function wildRange(maps: string[], badges: number): string {
  let lo = Infinity, hi = -Infinity;
  for (const id of maps) {
    const up = wildLiftAt(MAP[id], badges);
    for (const t of tablesOf(MAP[id])) for (const x of t) { lo = Math.min(lo, x.min + up); hi = Math.max(hi, x.max + up); }
  }
  return lo === Infinity ? '—' : `${lo}〜${hi}`;
}

// ------------------------------------------------------------ チーム
class Team {
  exp: number[] = [];
  turn = 0;
  share = false;
  constructor(readonly cap: number) {}
  lv(i: number) { return levelForExp(G, this.exp[i]); }
  levels() { return this.exp.map((_, i) => this.lv(i)); }
  avg() { const l = this.levels(); return l.reduce((a, b) => a + b, 0) / l.length; }
  max() { return Math.max(...this.levels()); }
  add(lv: number) { if (this.exp.length < this.cap) this.exp.push(expForLevel(G, Math.max(2, Math.round(lv)))); }
  /** 1 匹 たおす（倒す 役は 順番に。ほかは がくしゅうのわ で 半分） */
  ko(base: number, foeLv: number, k = 1) {
    const f = this.turn++ % this.exp.length;
    const gains = this.exp.map((_, i) => (i === f ? expGain(base, foeLv, this.lv(i)) : this.share ? expGain(base, foeLv, this.lv(i), { share: SHARE }) : 0));
    gains.forEach((g, i) => { this.exp[i] += g * k; });
  }
}

// ------------------------------------------------------------ はしらせる
export interface BossRow {
  seg: string; id: string; name: string; badges: number; tier: number | null; ace: number; avg: number; size: number;
  team4: number; team6: number; top6: number; wild: string; money: number; kit: number;
  /** それまでに 出あった 種族（SIM の チームの 候補）と 倒した 数 */
  pool: string[]; kos: number; size6: number;
}

function partyAt(tr: TrainerDef, badges: number) {
  return trainerPartyFor(tr, badges).map((p) => adjustTrainerMon(p, tr, DIFF));
}

/** 回復と カプセルの いちばん よい もの（証の 数で 店に ならぶ。motoi_rooms.ts・各町の mhShop） */
function kitCost(badges: number): number {
  const heal = badges >= 5 ? 'drop_max' : badges >= 3 ? 'drop_l' : badges >= 1 ? 'drop_m' : 'drop_s';
  const ball = badges >= 3 ? 'high_capsule' : badges >= 1 ? 'good_capsule' : 'capsule';
  return ITEMS[heal].price * 6 + (badges >= 3 ? ITEMS.revive.price * 2 : 0) + ITEMS[ball].price * 5;
}

export function run(plan: Seg[], pf: Profile = PROFILES.typical, opts: { log?: boolean } = {}) {
  const teams = [new Team(4), new Team(6)];
  let badges = 0, money = 3000, segMoney = 0;
  let joined = 0, kos = 0;
  const pool = new Set<string>();
  const rows: BossRow[] = [];
  const segEnd: { seg: string; label: string; badges: number; team4: number; team6: number; top6: number; wild: string; earned: number; kit: number; start6: number; wildMean: number | null }[] = [];
  // はじめの 1 匹（Lv5）と ニイハリで つかまえる 1 匹
  for (const t of teams) { t.add(5); }
  for (const seg of plan) {
    const start6 = teams[1].avg();
    // 証の 数で あがる 区域（MapDef.wildLift）は その ときの 証で レベルを たし、進化の レベルを こえた 種族は 進化した すがたに する
    const tables = seg.maps.flatMap((id) => {
      const up = wildLiftAt(MAP[id], badges);
      return tablesOf(MAP[id]).map((raw, k) => ({
        t: raw.map((x) => {
          const mid = liftWild(x.species, Math.round((x.min + x.max) / 2), up);
          return { ...x, species: mid.species, min: x.min + up, max: x.max + up };
        }),
        n: k === 0 ? pf.wild + pf.caps : pf.zone,
      }));
    });
    if (seg.id === 'prologue') for (const t of teams) t.add(4);
    if (seg.join && tables.length) {
      const lv = tables.reduce((a, x) => a + meanLv(x.t), 0) / tables.length;
      joined++;
      for (const t of teams) { t.add(lv); if (joined === 1) t.share = true; }
    }
    for (const x of tables) for (const e of x.t) pool.add(e.species);
    // 野生の 戦い（期待値。1 戦ずつ）
    const wildQueue: EncounterSlot[][] = [];
    for (const x of tables) for (let i = 0; i < x.n; i++) wildQueue.push(x.t);
    const trs = seg.trainers.filter((id) => pf.route > 0 || STORY.test(id));
    let wi = 0;
    const doWild = (upto: number) => {
      for (; wi < upto; wi++) {
        const t = wildQueue[wi];
        const W = t.reduce((a, x) => a + x.weight, 0);
        for (const team of teams) {
          // 重みつきの 期待値（倒す 役を 1 人 すすめる）
          const f = team.turn++ % team.exp.length;
          const gains = team.exp.map((_, i) => t.reduce((a, x) => {
            const lv = Math.round((x.min + x.max) / 2);
            const g = i === f ? expGain(SPECIES[x.species].expYield, lv, team.lv(i)) : team.share ? expGain(SPECIES[x.species].expYield, lv, team.lv(i), { share: SHARE }) : 0;
            return a + (x.weight / W) * g;
          }, 0));
          gains.forEach((g, i) => { team.exp[i] += g; });
        }
        kos++;
        const prize = Math.round(meanLv(t)) * WILD_PRIZE_PER_LEVEL;
        money += prize; segMoney += prize;
      }
    };
    trs.forEach((id, n) => {
      doWild(Math.round((wildQueue.length * (n + 1)) / trs.length));
      const tr = TRAINERS[id];
      if (!tr) throw new Error(`トレーナーが ない: ${id}`);
      const party = partyAt(tr, badges);
      if (BOSS.test(id)) {
        const lvls = party.map((p) => p.level);
        rows.push({
          seg: seg.label, id, name: `${tr.cls} ${tr.name}`.replace('{rival}', 'ケイ'), badges,
          tier: tr.tiers ? Number(Object.keys(tr.tiers).filter((x) => Number(x) <= badges).sort((a, b) => Number(b) - Number(a))[0] ?? NaN) : null,
          ace: Math.max(...lvls), avg: lvls.reduce((a, b) => a + b, 0) / lvls.length, size: lvls.length,
          team4: teams[0].avg(), team6: teams[1].avg(), top6: teams[1].max(), wild: wildRange(seg.maps, badges), money, kit: kitCost(badges),
          pool: [...pool], kos, size6: teams[1].exp.length,
        });
      }
      // 道の トレーナーは route の 割合だけ（さけて とおる 人も いる）
      const k = STORY.test(id) ? 1 : pf.route;
      kos += party.length * k;
      for (const p of party) for (const team of teams) team.ko(SPECIES[p.species].expYield, p.level, k);
      const prize = Math.round((tr.prize ?? 40) * party[party.length - 1].level * k);
      money += prize; segMoney += prize;
    });
    doWild(wildQueue.length);
    const wild = wildRange(seg.maps, badges);
    const wildMean = tables.length ? tables.reduce((a, x) => a + meanLv(x.t) * x.n, 0) / tables.reduce((a, x) => a + x.n, 0) : null;
    if (seg.badge) badges++;
    segEnd.push({ seg: seg.id, label: seg.label, badges, team4: teams[0].avg(), team6: teams[1].avg(), top6: teams[1].max(), wild, earned: segMoney, kit: kitCost(badges), start6, wildMean });
    segMoney = 0;
    if (opts.log) console.log(`${seg.label}: 4 匹 ${teams[0].levels().join('/')}  6 匹 ${teams[1].levels().join('/')}`);
  }
  return { rows, segEnd, money };
}

// ------------------------------------------------------------ 表
const f1 = (n: number) => n.toFixed(1);
const sg = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}`;

function perms<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}

/** 順番 自由の 区域: 何番めに 来たか ごとに、しるべ守の エースと チーム（6 匹・ふつう）の 平均 */
function orderTable(act: 1 | 2 | 3) {
  const areas = Object.keys(act === 1 ? ACT1 : act === 2 ? ACT2 : ACT3);
  const out: { area: string; pos: number; leader: string; ace: number; team: number; gap: number; wild: number; wteam: number }[] = [];
  for (const o of perms(areas)) {
    const r = run(storyPlan(act === 1 ? o : undefined, act === 2 ? o : undefined, act === 3 ? o : undefined));
    o.forEach((a, pos) => {
      const seg = (act === 1 ? ACT1 : act === 2 ? ACT2 : ACT3)[a];
      const lid = seg.trainers.find((t) => /leader_/.test(t))!;
      const row = r.rows.find((x) => x.id === lid)!;
      const se = r.segEnd.find((x) => x.seg === seg.id)!;
      const wild = se.wildMean ?? NaN, wteam = (se.start6 + se.team6) / 2;
      const cur = out.find((x) => x.area === seg.label && x.pos === pos);
      // おなじ 位置に くる ならびは いくつか ある: いちばん きびしい（差が 大きい）ものを のこす
      if (!cur) out.push({ area: seg.label, pos, leader: lid, ace: row.ace, team: row.team6, gap: row.ace - row.team6, wild, wteam });
      else if (row.ace - row.team6 > cur.gap) Object.assign(cur, { team: row.team6, gap: row.ace - row.team6, wild, wteam });
    });
  }
  return out.sort((a, b) => a.pos - b.pos || a.area.localeCompare(b.area));
}

if (process.argv[1]?.endsWith('balance.mts')) {
  const plan = storyPlan();
  const L = run(plan, PROFILES.light), r = run(plan, PROFILES.typical), T = run(plan, PROFILES.thorough);
  const p = PROFILES;
  console.log(`むずかしさ ${DIFF}。あそびかた: ${Object.values(p).map((x) => `${x.name}（道の トレーナー ${x.route * 100}%・野生 ${x.wild}＋${x.caps}／マップ・ゾーン ${x.zone}）`).join('、')}\n`);
  console.log(MD
    ? '| 区画 | 証 | ボス | 匹 | エース | 平均 | すくなめ | ふつう 4 匹 | ふつう 6 匹（上） | たくさん | エース − ふつう |\n|---|---|---|---|---|---|---|---|---|---|---|'
    : `${'ボス'.padEnd(28)} 証 匹 エース 平均  少   普4   普6(上)  多    差`);
  r.rows.forEach((x, i) => {
    const l = L.rows[i].team6, t = T.rows[i].team6;
    if (MD) console.log(`| ${x.seg} | ${x.badges} | ${x.name} | ${x.size} | ${x.ace} | ${f1(x.avg)} | ${f1(l)} | ${f1(x.team4)} | ${f1(x.team6)}（${x.top6}） | ${f1(t)} | ${sg(x.ace - x.team6)} |`);
    else console.log(`${x.id.padEnd(28)} ${String(x.badges).padStart(2)} ${x.size}  ${String(x.ace).padStart(4)} ${f1(x.avg).padStart(5)} ${f1(l).padStart(5)} ${f1(x.team4).padStart(5)} ${f1(x.team6).padStart(5)}(${x.top6}) ${f1(t).padStart(5)} ${sg(x.ace - x.team6).padStart(5)}`);
  });
  console.log('');
  // 野生の 差: 区画の 野生の 平均（たたかう 回数で おもみ）− その 区画の チーム（はじめと おわりの まんなか）
  const wgap = (s: { wildMean: number | null; start6: number; team6: number }) => (s.wildMean == null ? '—' : sg(s.wildMean - (s.start6 + s.team6) / 2));
  console.log(MD
    ? '| 区画 | 証（あと） | 野生 | 野生の 平均 | ふつう 6 匹（はじめ → おわり） | 野生 − チーム | すくなめ | たくさん | かせいだ お金（ふつう） | そろえる 道具 |\n|---|---|---|---|---|---|---|---|---|---|'
    : '区画の おわり（お金は ふつう。差は 野生の 平均 − チーム（はじめと おわりの まんなか））');
  r.segEnd.forEach((s, i) => {
    const l = L.segEnd[i].team6, t = T.segEnd[i].team6;
    const wm = s.wildMean == null ? '—' : f1(s.wildMean);
    if (MD) console.log(`| ${s.label} | ${s.badges} | ${s.wild} | ${wm} | ${f1(s.start6)} → ${f1(s.team6)} | ${wgap(s)} | ${f1(l)} | ${f1(t)} | ${s.earned} | ${s.kit} |`);
    else console.log(`  ${s.label.padEnd(30)} 証${s.badges}  野生 ${s.wild.padEnd(8)} 平均 ${wm.padStart(4)}  普 ${f1(s.start6)}→${f1(s.team6)}  差 ${wgap(s).padStart(5)}  少 ${f1(l)}  多 ${f1(t)}  かせぎ ${String(s.earned).padStart(6)}  道具 ${s.kit}`);
  });
  for (const act of [1, 2, 3] as const) {
    console.log('');
    console.log(MD ? `| 第${act}幕 何番め | 区域 | しるべ守の エース | ふつう 6 匹 | 差 | 野生の 平均 | 区域の チーム | 野生 − チーム |\n|---|---|---|---|---|---|---|---|` : `第${act}幕（順番 自由。おなじ 位置の ならびで いちばん きびしい もの）`);
    for (const x of orderTable(act)) {
      if (MD) console.log(`| ${x.pos + 1} | ${x.area} | ${x.ace} | ${f1(x.team)} | ${sg(x.gap)} | ${f1(x.wild)} | ${f1(x.wteam)} | ${sg(x.wild - x.wteam)} |`);
      else console.log(`  ${x.pos + 1} ばんめ ${x.area.padEnd(14)} エース ${x.ace}  チーム ${f1(x.team)}  差 ${sg(x.gap)}  野生 ${f1(x.wild)}  区域の チーム ${f1(x.wteam)}  差 ${sg(x.wild - x.wteam)}`);
    }
  }
  if (SIM) {
    const { simTable } = await import('./balance_sim.mts');
    simTable(r.rows, SIM, MD);
  }
}
