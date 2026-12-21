/**
 * 6→3 見せ合いランク対戦（「ランクマッチ」）の純粋ロジック。
 * - 連勝縛りなし: 1 戦ごとに本気の 6 体見せ合い → 3 体選出（先発指定）で高レベル AI3 CPU と対戦。
 * - レート（Elo 初期 1500）と階級（ブロンズ／シルバー／ゴールド／プラチナ／マスター）を管理し、勝敗に応じて BP を付与。
 * - CPU はプレイヤーの 6 体を見せ合いで見たうえで、全 20 通りの 3 体組合せ × 3 通りの先発（60 候補）を
 *   攻撃範囲・受け相性・天候/トリル/ネット等のシナジー・先発適性でスコアリングし、最適な 3 体を選出する。
 */
import { evaluatePreviewMatrix } from '../battle/engine/aiTactical';
import { Battle } from '../battle/engine/battle';
import { resolveSetEvs } from '../data/facility';
import { MOVES } from '../data/moves';
import { RANKED_SPECIES_STATS } from '../data/rankedSimStats';
import {
  ALL_RANKED_TEAMS,
  RANKED_SAMPLE_PARTIES,
  type RankedMember,
  type RankedOpponentTeam,
} from '../data/rankedTeams';
import { SPECIES } from '../data/species';
import { effectiveness, type TypeId } from '../data/types';
import { BOX_SIZE, type SaveData } from '../save/save';
import type { TrainerDef } from '../world/types';
import {
  FACILITY_RULES,
  flatLevelCopy,
  getFacility,
  monsterFromSet,
  seededRng,
  validateTeam,
  type FacilityOpponent,
  type FacilityRules,
} from './facility';
import { createMonster, fullHeal, isEgg, speciesOf, type Monster } from './monster';
import {
  exportRankedLogsFile,
  RANKED_LOG_LIMIT,
  type RankedBattleLog,
  type RankedLogsExport,
} from './rankedLog';
import { awardRibbons } from './ribbons';

export type RankTierId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'master';

export interface RankTier {
  id: RankTierId;
  name: string;
  minRating: number;
  color: string;
  winBp: number;
}

export const RANK_TIERS: readonly RankTier[] = [
  { id: 'bronze', name: 'ブロンズ', minRating: 0, color: '#b87848', winBp: 5 },
  { id: 'silver', name: 'シルバー', minRating: 1450, color: '#98a8c0', winBp: 6 },
  { id: 'gold', name: 'ゴールド', minRating: 1550, color: '#e0b030', winBp: 7 },
  { id: 'platinum', name: 'プラチナ', minRating: 1650, color: '#58b8d8', winBp: 8 },
  { id: 'master', name: 'マスター', minRating: 1800, color: '#a860e8', winBp: 10 },
];

export const RANKED_INIT_RATING = 1500;
export const RANKED_MIN_RATING = 1000;
export const RANKED_MAX_RATING = 2500;
export const RANKED_MASTER_RATING = 1800;
export const RANKED_LOSE_BP = 2;

export interface RankedStanding {
  /** 1-indexed 仮想順位（1 位がトップ） */
  rank: number;
  /** 仮想ラダー総人数（全ラダー構築数 + プレイヤー 1 名） */
  total: number;
}

/** 現在のレートが全ラダー構築＋プレイヤーの中で何位に相当するかを求める */
export function rankedStandingOf(rating: number): RankedStanding {
  let higher = 0;
  for (const t of ALL_RANKED_TEAMS) {
    if (t.rating > rating) higher++;
  }
  return { rank: higher + 1, total: ALL_RANKED_TEAMS.length + 1 };
}

export interface RankedHistoryEntry {
  opponentId: string;
  opponentName: string;
  archetype: string;
  won: boolean;
  delta: number;
  ratingAfter: number;
  opponentRating?: number;
  cpuPickedSpecies?: string[];
  playerPickedSpecies?: string[];
  /** レート戦 1 戦ごとの詳細バトルログ（直近 30 戦分を保持） */
  log?: RankedBattleLog;
}

export interface RankedSave {
  rating: number;
  peakRating: number;
  wins: number;
  losses: number;
  lastOpponentId?: string;
  history: RankedHistoryEntry[];
}

/** レートから現在のランク帯を求める */
export function rankTierOf(rating: number): RankTier {
  let out = RANK_TIERS[0];
  for (const t of RANK_TIERS) {
    if (rating >= t.minRating) out = t;
  }
  return out;
}

/** セーブ内のランク対戦データを取得（未作成なら初期値で作成） */
export function getRanked(save: SaveData): RankedSave {
  const fac = getFacility(save) as ReturnType<typeof getFacility> & { ranked?: RankedSave };
  if (!fac.ranked || typeof fac.ranked.rating !== 'number') {
    fac.ranked = {
      rating: RANKED_INIT_RATING,
      peakRating: RANKED_INIT_RATING,
      wins: 0,
      losses: 0,
      history: [],
    };
  }
  if (!Array.isArray(fac.ranked.history)) fac.ranked.history = [];
  return fac.ranked;
}

/** ランク対戦の 3 匹選出ルール（標準シングル 3v3・Lv50・禁止伝説除外） */
export function rankedRules(): FacilityRules {
  return { ...FACILITY_RULES.single, label: 'ランクバトル・シングル' };
}

/** プレイヤーの 6 体（3〜6 匹）が見せ合い登録ルールを満たすか検証し、Lv50 の写しを返す */
export function preparePlayerRoster(
  party: readonly Monster[],
  rules: FacilityRules = rankedRules(),
): { ok: boolean; roster: Monster[]; reason?: string } {
  const alive = party.filter((m) => !isEgg(m));
  if (alive.length < 3) {
    return { ok: false, roster: [], reason: 'てもちに たたかえる モンスターが 3ひき いじょう ひつようです。' };
  }
  const copies = alive.slice(0, 6).map((m) => flatLevelCopy(m, rules.level));
  // 登録時の禁止種族・重複チェック（サイズチェックは 3〜6 匹許可のため除外して個別判定）
  const seenSp = new Set<string>();
  const seenIt = new Set<string>();
  for (const m of copies) {
    if (rules.banned.includes(m.species)) {
      return { ok: false, roster: copies, reason: `${speciesOf(m).name}は ランクバトルには でられません。` };
    }
    if (seenSp.has(m.species)) {
      return { ok: false, roster: copies, reason: 'おなじ しゅるいの モンスターは 1ぴき までです。' };
    }
    seenSp.add(m.species);
    if (m.item) {
      if (seenIt.has(m.item)) {
        return { ok: false, roster: copies, reason: 'おなじ もちものを もった モンスターは 1ぴき までです。' };
      }
      seenIt.add(m.item);
    }
  }
  return { ok: true, roster: copies };
}

/** 選出した 3 匹を検証する */
export function validateRankedSelection(selected: Monster[], rules: FacilityRules = rankedRules()): boolean {
  return validateTeam(selected, rules).ok;
}

// ------------------------------------------------------------ サンプル 6 体構築セット
/** 全 24 構築（16 構築＋公式サンプル 8 構築）から id またはトレーナー名で検索 */
export function findRankedTeam(idOrName: string): RankedOpponentTeam | undefined {
  return ALL_RANKED_TEAMS.find((t) => t.id === idOrName || t.name === idOrName || t.archetype === idOrName);
}

/** 公式サンプル 8 構築から id・トレーナー名・構築名で検索 */
export function findSampleParty(idOrName: string): RankedOpponentTeam | undefined {
  return RANKED_SAMPLE_PARTIES.find((t) => t.id === idOrName || t.name === idOrName || t.archetype === idOrName);
}

/** 6 体構築データから Lv50 フル育成の Monster[6] 実体を作成する（手持ち非破壊のレンタル／即戦用） */
export function buildSampleRoster(team: RankedOpponentTeam, seed = 1): Monster[] {
  return team.team.map((m, idx) => monsterFromSet(m, 50, 1, ((seed + idx * 97) >>> 0) || 1));
}

export interface LoadSamplePartyResult {
  ok: boolean;
  monsters?: Monster[];
  stashedCount?: number;
  error?: string;
}

/**
 * サンプル 6 体構築を現在の手持ちへ安全にロードする。
 * 元の手持ちモンスターはすべて全回復してボックスの空き枠へ退避する（空き不足なら何も変更せずエラーを返す）。
 */
export function loadSamplePartyIntoSave(save: SaveData, team: RankedOpponentTeam): LoadSamplePartyResult {
  const freeSlots = save.boxes.reduce((sum, b) => sum + Math.max(0, BOX_SIZE - b.length), 0);
  if (save.party.length > freeSlots) {
    return {
      ok: false,
      error: `元の手持ち ${save.party.length}匹を退避するボックス空きが足りません（空き ${freeSlots}枠）`,
    };
  }
  const stashed = [...save.party];
  for (const prev of stashed) {
    fullHeal(prev);
    const box = save.boxes.find((b) => b.length < BOX_SIZE);
    box?.push(prev);
  }
  const monsters = buildSampleRoster(team, Date.now() >>> 0);
  save.party = monsters;
  return { ok: true, monsters, stashedCount: stashed.length };
}

// ------------------------------------------------------------ マッチング
/** 現在レートに応じて対戦相手を 1 チーム抽選する（直近対戦した相手を避ける） */
export function pickRankedOpponent(
  playerRating: number,
  seed: number,
  lastOpponentId?: string,
  recentOpponentIds?: readonly string[],
): RankedOpponentTeam {
  const rng = seededRng((seed >>> 0) || 1);
  const avoid = new Set<string>(recentOpponentIds ?? []);
  if (lastOpponentId) avoid.add(lastOpponentId);
  let candidates = ALL_RANKED_TEAMS.filter((t) => !avoid.has(t.id));
  if (!candidates.length && lastOpponentId) {
    candidates = ALL_RANKED_TEAMS.filter((t) => t.id !== lastOpponentId);
  }
  const pool = candidates.length ? candidates : [...ALL_RANKED_TEAMS];

  // プレイヤーレートに近い構築ほど当たりやすく、かつ少し格上にも挑戦できる重みづけ
  const target = Math.max(1360, Math.min(2100, playerRating + 35));
  const weighted = pool.map((t) => {
    const diff = Math.abs(t.rating - target);
    const w = 1 / (1 + (diff / 130) ** 2);
    return { t, w };
  });
  const total = weighted.reduce((a, x) => a + x.w, 0);
  let r = rng() * total;
  for (const x of weighted) {
    r -= x.w;
    if (r <= 0) return x.t;
  }
  return weighted[weighted.length - 1].t;
}

// ------------------------------------------------------------ 高レベル CPU 6→3 見せ合い選出 AI v2
/** 実測環境データから種族ごとの選出率・先発率（0..1）を引く事前知識テーブル */
const SPECIES_PICK_PRIOR = new Map<string, { pickRate: number; leadRate: number }>(
  RANKED_SPECIES_STATS.map((s) => [s.id, { pickRate: s.pickRate / 100, leadRate: s.leadRate / 100 }]),
);

function abilityTypeImmunity(ability: string, moveType: TypeId): number {
  if (moveType === 'ground' && ability === 'levitate') return 0;
  if (moveType === 'fire' && ability === 'flash_fire') return 0;
  if (moveType === 'water' && (ability === 'water_absorb' || ability === 'dry_skin' || ability === 'storm_drain' || ability === 'steam_veil')) return 0;
  if (moveType === 'electric' && (ability === 'volt_absorb' || ability === 'lightning_rod')) return 0;
  if (moveType === 'grass' && ability === 'sap_sipper') return 0;
  if (moveType === 'ground' && ability === 'earth_eater') return 0;
  if (moveType === 'ice' && ability === 'hatsunetsu') return 0;
  if (moveType === 'poison' && ability === 'dokumi') return 0;
  if (moveType === 'ghost' && ability === 'purifying_flame') return 0.5;
  if ((moveType === 'fire' || moveType === 'ice') && ability === 'thick_fat') return 0.5;
  return 1;
}

function defensiveMult(member: RankedMember, atkType: TypeId): number {
  const sp = SPECIES[member.species];
  if (!sp) return 1;
  return effectiveness(atkType, sp.types) * abilityTypeImmunity(member.ability, atkType);
}

/** 図鑑の公開特性一覧（フェアに見せ合い情報のみ参照） */
function publicAbilitiesOf(speciesId: string): string[] {
  const sp = SPECIES[speciesId];
  if (!sp) return [];
  const out = [...sp.abilities];
  if (sp.hidden && !out.includes(sp.hidden)) out.push(sp.hidden);
  return out;
}

/** CPU の 1 体が相手種族 1 体へ与える最大攻撃圧力（特性補正・積み/連続技・公開無効特性リスクを考慮） */
function offensivePressure(cpu: RankedMember, targetSpeciesId: string): number {
  const targetSp = SPECIES[targetSpeciesId];
  if (!targetSp) return 0.6;
  const targetTypes = targetSp.types;
  const targetAbs = publicAbilitiesOf(targetSpeciesId);
  let best = 0.6;
  const sp = SPECIES[cpu.species];
  const ab = cpu.ability;
  for (const id of cpu.moves) {
    const mv = MOVES[id];
    if (!mv || mv.cat === 'status' || !mv.power) continue;
    let eff = effectiveness(mv.type, targetTypes);
    if (eff <= 0) continue;
    if (ab !== 'mold_breaker' && targetAbs.length > 0) {
      const immHits = targetAbs.filter((a) => abilityTypeImmunity(a, mv.type) === 0).length;
      if (immHits > 0) eff *= 1 - (immHits / targetAbs.length) * 0.7;
    }
    const stab = sp?.types.includes(mv.type) || ab === 'protean' ? (ab === 'adaptability' ? 1.55 : 1.35) : 1.0;
    let effPower = mv.hits ? mv.power * (ab === 'skill_link' ? mv.hits[1] : (mv.hits[0] + mv.hits[1]) / 2) : mv.power;
    if (ab === 'technician' && mv.power <= 60) effPower *= 1.45;
    if (ab === 'huge_power' && mv.cat === 'phys') effPower *= 1.75;
    if (ab === 'sniper' && (mv.crit ?? 0) >= 2) effPower *= 1.4;
    if (ab === 'contrary' && mv.boostSelf && mv.boosts && Object.values(mv.boosts).some((v) => (v ?? 0) < 0)) effPower *= 1.25;
    if (ab === 'tinted_lens' && eff < 1) eff *= 1.85;
    const score = eff * stab * Math.min(1.65, effPower / 80);
    if (score > best) best = score;
  }
  if (isSetupMember(cpu) && (ab === 'disguise' || cpu.item === 'endure_sash' || cpu.item === 'white_herb' || cpu.moves.some((id) => MOVES[id]?.special === 'belly_drum'))) {
    best *= 1.12;
  }
  return best;
}

interface PreviewMeta {
  speciesIds: string[];
  weights: number[];
  stabTypes: TypeId[];
  rainThreat: boolean;
  sunThreat: boolean;
  sandThreat: boolean;
  snowThreat: boolean;
  stallThreat: boolean;
  fastGrounded: number;
  fastCount: number;
  physBias: number;
  specBias: number;
}

/** プレイヤーの見せ合い 6 体（公開図鑑情報のみ）から相手の構築傾向と予想選出重みを算出 */
function analyzePreviewMeta(
  playerRoster: readonly Monster[],
  cpuMembers: readonly RankedMember[],
): PreviewMeta {
  const speciesIds = playerRoster.map((m) => m.species);
  const absList = speciesIds.map((id) => publicAbilitiesOf(id));
  const hasAnyAb = (ab: string) => absList.some((a) => a.includes(ab));

  const rainThreat = hasAnyAb('drizzle') && (hasAnyAb('swift_swim') || speciesIds.filter((id) => SPECIES[id]?.types.includes('water')).length >= 2);
  const sunThreat = hasAnyAb('drought');
  const sandThreat = hasAnyAb('sand_stream') && hasAnyAb('sand_rush');
  const snowThreat = hasAnyAb('snow_warning') && (hasAnyAb('slush_rush') || hasAnyAb('yukidourou'));

  let bulkyCount = 0;
  let fastGrounded = 0;
  let fastCount = 0;
  let physBias = 0;
  let specBias = 0;
  const stabSet = new Set<TypeId>();

  // 相手 6 体それぞれが「こちら 6 体に対してどれだけ出しやすいか」を予想選出スコア化
  const pickScores = speciesIds.map((id, idx) => {
    const sp = SPECIES[id];
    if (!sp) return { idx, sc: 0 };
    const [hp, atk, def, spa, spd, spe] = sp.base;
    const abs = absList[idx];
    for (const t of sp.types) stabSet.add(t);
    if (hp + Math.max(def, spd) >= 195) bulkyCount++;
    if (spe >= 95) fastCount++;
    if (spe >= 82 && !sp.types.includes('flying') && !abs.includes('levitate')) fastGrounded++;
    if (atk >= spa + 8) physBias++;
    else if (spa >= atk + 8) specBias++;
    else { physBias += 0.5; specBias += 0.5; }

    let sc = sp.base.reduce((a, b) => a + b, 0) / 100;
    // 環境統計上の選出率・先発率を事前知識として加味
    const prior = SPECIES_PICK_PRIOR.get(id);
    if (prior) sc += prior.pickRate * 1.6 + prior.leadRate * 0.5;
    // こちらの 6 体にタイプ一致抜群をいくつ突けるか
    for (const cm of cpuMembers) {
      const hit = Math.max(...sp.types.map((t) => defensiveMult(cm, t)));
      if (hit >= 2) sc += 0.7;
      else if (hit <= 0.5) sc -= 0.25;
    }
    if (rainThreat && (abs.includes('drizzle') || abs.includes('swift_swim'))) sc += 2.2;
    if (sandThreat && (abs.includes('sand_stream') || abs.includes('sand_rush'))) sc += 2.0;
    if (snowThreat && (abs.includes('snow_warning') || abs.includes('slush_rush'))) sc += 2.0;
    if (sunThreat && (abs.includes('drought') || abs.includes('chlorophyll'))) sc += 1.8;
    return { idx, sc };
  });

  // 上位 3 体（予想本命選出）を重み 1.35、4 番手を 1.0、残り 2 体を 0.6 で重み付け
  const sorted = [...pickScores].sort((a, b) => b.sc - a.sc);
  const weights = new Array<number>(speciesIds.length).fill(1.0);
  sorted.forEach((entry, rank) => {
    weights[entry.idx] = rank < 3 ? 1.35 : rank === 3 ? 1.0 : 0.6;
  });

  return {
    speciesIds,
    weights,
    stabTypes: [...stabSet],
    rainThreat,
    sunThreat,
    sandThreat,
    snowThreat,
    stallThreat: bulkyCount >= 3,
    fastGrounded,
    fastCount,
    physBias,
    specBias,
  };
}

const isSetupMember = (m: RankedMember): boolean =>
  m.moves.some((id) => {
    const mv = MOVES[id];
    if (!mv || mv.cat !== 'status') return false;
    if (mv.special === 'belly_drum') return true;
    return !!(mv.boostSelf || mv.target === 'self') && !!mv.boosts;
  });

const isScreenMember = (m: RankedMember): boolean =>
  m.moves.includes('kagami_tobari') || m.moves.includes('nijiiro_tobari');

const isWallbreakerOrAntiStall = (m: RankedMember): boolean =>
  isSetupMember(m)
  || m.ability === 'frost_venom'
  || m.moves.includes('moudoku_shizuku')
  || m.moves.includes('mochimono_otoshi')
  || m.item === 'one_band'
  || m.item === 'one_glasses';

const isStallAnchor = (m: RankedMember): boolean => {
  const hasRec = m.moves.some((id) => {
    const mv = MOVES[id];
    return !!mv && (!!mv.heal || mv.special === 'roost' || mv.special === 'weather_heal' || mv.special === 'moss_heal');
  });
  return hasRec || m.ability === 'regenerator' || m.ability === 'poison_heal' || m.ability === 'unaware';
};

const CPU_PREVIEW_MONS_CACHE = new WeakMap<RankedOpponentTeam, Monster[]>();
const FAIR_FOE_MON_CACHE = new Map<string, Monster>();

function cachedCpuPreviewMons(cpuTeam: RankedOpponentTeam): Monster[] {
  let cached = CPU_PREVIEW_MONS_CACHE.get(cpuTeam);
  if (!cached) {
    cached = cpuTeam.team.map((m) => monsterFromSet(m, 50));
    CPU_PREVIEW_MONS_CACHE.set(cpuTeam, cached);
  }
  return cached;
}

function cachedFairFoeMon(speciesId: string): Monster {
  let cached = FAIR_FOE_MON_CACHE.get(speciesId);
  if (!cached) {
    cached = createMonster(speciesId, 50);
    FAIR_FOE_MON_CACHE.set(speciesId, cached);
  }
  return cached;
}

/** 3 体の組み合わせ（＋先発インデックス）を相手 6 体のメタ解析＆実 Lv50 6×6 対面有利度行列に対して採点する */
function scoreCpuTrio(
  trio: readonly [RankedMember, RankedMember, RankedMember],
  trioIdx: readonly [number, number, number],
  muMatrix: readonly (readonly number[])[],
  offMatrix: readonly (readonly number[])[],
  meta: PreviewMeta,
  teamHasTrCore: boolean,
): number {
  let score = 0;

  // 1. 実 Lv50 6×6 対面有利度カバレッジ＋全抜き防止ペナルティ＋補助的な攻撃圧力
  for (let i = 0; i < meta.speciesIds.length; i++) {
    const w = meta.weights[i];
    let bestMu = -1;
    let secondMu = -1;
    let bestP = 0;
    for (let k = 0; k < 3; k++) {
      const idx = trioIdx[k];
      const m = muMatrix[idx]?.[i] ?? 0;
      if (m > bestMu) { secondMu = bestMu; bestMu = m; }
      else if (m > secondMu) secondMu = m;
      const p = offMatrix[idx]?.[i] ?? 0;
      if (p > bestP) bestP = p;
    }
    score += ((bestMu + 1) * 10.0 + (secondMu + 1) * 4.2 + bestP * 2.5) * w;
    // 相手の主力に対して 3 体全員が不利（受けも切り返しも無い）な選出を強く避ける
    if (bestMu < -0.15) {
      score += (bestMu + 0.15) * 18 * w;
    }
  }

  // 2. 防御・タイプ補完: 相手一致タイプへの受け出しと弱点一貫回避
  for (const t of meta.stabTypes) {
    const mults = trio.map((c) => defensiveMult(c, t));
    const resists = mults.filter((m) => m <= 0.5).length;
    const weak = mults.filter((m) => m >= 2).length;
    if (resists > 0) score += 4.5;
    if (weak >= 2) score -= (weak - 1) * 7.5;
    if (weak === 3) score -= 14;
  }

  // 3. 自軍戦術パッケージ整合性（天候・トリル・重力・フィールド・壁積み・受けサイクル・ネット・毒菱）
  const abilities = trio.map((c) => c.ability);
  const movesAll = trio.flatMap((c) => c.moves);
  const lead = trio[0];

  // 天候シナジー & 天候依存エースの単独選出防止
  const hasDrizzle = abilities.includes('drizzle');
  const hasDrought = abilities.includes('drought');
  const hasSand = abilities.includes('sand_stream');
  const hasSnow = abilities.includes('snow_warning');
  if (hasDrizzle && abilities.includes('swift_swim')) score += 20;
  else if (!hasDrizzle && abilities.includes('swift_swim')) score -= 12;
  if (hasDrought && (abilities.includes('chlorophyll') || trio.some((c) => SPECIES[c.species]?.types.includes('fire') && c.ability !== 'drought'))) score += 17;
  else if (!hasDrought && abilities.includes('chlorophyll')) score -= 12;
  if (hasSand && abilities.includes('sand_rush')) score += 20;
  else if (!hasSand && abilities.includes('sand_rush')) score -= 14;
  if (hasSnow && (abilities.includes('slush_rush') || abilities.includes('yukidourou'))) score += 20;
  else if (!hasSnow && abilities.includes('slush_rush')) score -= 14;

  // トリル構築整合性（始動役先発＋鈍足 2 枚を強く優遇、始動役なし鈍足選出を回避）
  const hasTrSetter = movesAll.includes('sakasama_heya');
  const slowCount = trio.filter((c) => (SPECIES[c.species]?.base[5] ?? 80) <= 65 && !c.moves.includes('sakasama_heya')).length;
  if (hasTrSetter) {
    if (slowCount >= 2) score += lead.moves.includes('sakasama_heya') ? 28 : 16;
    else if (slowCount === 1) score += 7;
    else score -= 8;
  } else if (teamHasTrCore && slowCount >= 2) {
    score -= 18;
  }

  // 重力構築整合性（おもりのば／じゅうりょく＋低命中高火力アタッカー）
  const hasGravSetter = abilities.includes('gravity_field') || movesAll.includes('omori_juuryoku');
  const gravSweepers = trio.filter((c) =>
    c.moves.some((id) => {
      const m = MOVES[id];
      return !!m && m.cat !== 'status' && m.acc > 0 && m.acc <= 85 && m.power >= 80;
    }),
  ).length;
  if (hasGravSetter && gravSweepers >= 1) {
    score += (lead.ability === 'gravity_field' || lead.moves.includes('omori_juuryoku') ? 18 : 10) + Math.min(10, gravSweepers * 5);
  }

  // フィールドシナジー（いなずま＋らいひょう／わかば＋わかばスラッシュ／ゆめうつつ＋ゆめのはどう）
  if (abilities.includes('electric_surge') && movesAll.includes('raihyou_yaiba')) score += 10;
  if (abilities.includes('grassy_surge') && movesAll.includes('wakaba_slash')) score += 10;
  if (abilities.includes('psychic_surge') && movesAll.includes('yume_hadou')) score += 10;

  // 壁＋かぜよみ／積みリレー整合性
  if (isScreenMember(lead)) {
    const hasWindKeeper = trio.slice(1).some((c) => c.ability === 'wind_keeper');
    const setupCount = trio.slice(1).filter(isSetupMember).length;
    if (hasWindKeeper) score += 22;
    else if (setupCount >= 1) score += 14 + Math.min(8, (setupCount - 1) * 6);
    if (lead.moves.includes('nijiiro_tobari') && meta.specBias >= 3) score += 10;
    if (lead.moves.includes('kagami_tobari') && meta.physBias >= 3) score += 10;
  }

  // 受けループ・高耐久サイクル整合性（回復/再生/ポイヒ受け 2 体以上＋状態異常/設置）
  const stallAnchors = trio.filter(isStallAnchor).length;
  const hasStatusControl = movesAll.some((id) => {
    const m = MOVES[id];
    return !!m && (m.status === 'tox' || m.status === 'brn' || m.special === 'leech_seed' || m.special === 'toxic_spikes');
  });
  if (stallAnchors >= 2 && hasStatusControl) score += 12;

  // ねばねばネット先発適性
  if (lead.moves.includes('nebaneba_ami')) {
    score += meta.fastGrounded >= 2 ? 18 : meta.fastGrounded >= 1 ? 8 : -4;
  }

  // 毒菱／設置罠×ひかりごけ／しもやけシナジー
  const hasHazardSetter = movesAll.includes('doku_togemaki') || movesAll.includes('ukiishi_wana') || abilities.includes('doku_no_hanabira');
  const hasHazardBeneficiary = abilities.includes('hazard_bloom') || abilities.includes('frost_venom');
  if (hasHazardSetter && hasHazardBeneficiary) score += 16;

  // 4. 対メタ選出（相手の雨・天候・受け・高速対面に対するカウンター優遇）
  if (meta.rainThreat) {
    if (hasDrought || hasSand || hasSnow) score += 24;
    if (trio.some((c) => abilityTypeImmunity(c.ability, 'water') === 0)) score += 16;
    if (trio.some((c) => abilityTypeImmunity(c.ability, 'electric') === 0 || SPECIES[c.species]?.types.includes('ground'))) score += 10;
    if (trio.some((c) => c.moves.includes('nijiiro_tobari') || c.ev === 'HD' || c.item === 'battle_vest')) score += 10;
  }
  if (meta.sunThreat && (hasDrizzle || hasSand || hasSnow)) score += 18;
  if (meta.sandThreat && (hasDrizzle || hasDrought || hasSnow)) score += 18;
  if (meta.snowThreat && (hasDrizzle || hasDrought || hasSand)) score += 18;
  if (meta.stallThreat) {
    const breakers = trio.filter(isWallbreakerOrAntiStall).length;
    score += Math.min(20, breakers * 8);
  }
  if (meta.fastCount >= 3) {
    if (trio.some((c) => c.item === 'one_scarf' || c.item === 'endure_sash')) score += 8;
  }

  // 物理・特殊が極端に偏らない加点（customEvs 対応）
  const physCount = trio.filter((c) => {
    const ev = resolveSetEvs(c);
    return (ev.atk ?? 0) >= 120;
  }).length;
  const specCount = trio.filter((c) => {
    const ev = resolveSetEvs(c);
    return (ev.spa ?? 0) >= 120;
  }).length;
  if (physCount >= 1 && specCount >= 1) score += 5;

  // 5. 先発（trio[0]）適性: 相手の先発候補群に対する実対面有利度＋先発ロール/設置技
  let leadMuSum = 0;
  let leadW = 0;
  for (let i = 0; i < meta.speciesIds.length; i++) {
    const lp = SPECIES_PICK_PRIOR.get(meta.speciesIds[i])?.leadRate ?? 0.15;
    const lw = 0.45 + lp * 2.5;
    leadMuSum += (muMatrix[trioIdx[0]]?.[i] ?? 0) * lw;
    leadW += lw;
  }
  if (leadW > 0) score += (leadMuSum / leadW) * 14;
  if (lead.role === 'lead' || lead.role === 'weather') score += 8;
  else if (lead.role === 'pivot') score += 5;
  const leadWeakTypes = meta.stabTypes.filter((t) => defensiveMult(lead, t) >= 2).length;
  score -= leadWeakTypes * 1.8;
  if (lead.moves.includes('ukiishi_wana') || lead.moves.includes('nebaneba_ami') || lead.moves.includes('doku_togemaki')) score += 6;

  return score;
}

/**
 * 見せ合い 6→3 選出 AI v3: CPU の 6 体からプレイヤーの 6 体に対する最適な 3 体（先発含む）を選ぶ。
 * 相手の公開 6 種族に対する実 Lv50 6×6 対面有利度行列と構築シナジー・先発適性を統合して選出する。
 */
export function selectCpuThree(
  cpuTeam: RankedOpponentTeam,
  playerRoster: readonly Monster[],
  seed: number,
  playerRating = RANKED_INIT_RATING,
  /** 検証用: この 番号（cpuTeam.team の 添字）の メンバーを 必ず 選出に 入れる（先発か 控えかは ふだんどおり 評価で きめる） */
  mustInclude?: number,
): [RankedMember, RankedMember, RankedMember] {
  const members = cpuTeam.team;
  const meta = analyzePreviewMeta(playerRoster, members);
  const teamHasTrCore = members.some((m) => m.moves.includes('sakasama_heya'))
    && members.filter((m) => (SPECIES[m.species]?.base[5] ?? 80) <= 60).length >= 2;

  const previewBattle = new Battle({
    player: cachedCpuPreviewMons(cpuTeam),
    enemy: meta.speciesIds.map(cachedFairFoeMon),
    kind: 'trainer',
    playerName: '',
    trainerName: '',
    aiLevel: 4,
  });
  const muMatrix = evaluatePreviewMatrix(previewBattle);
  const offMatrix = members.map((m) => meta.speciesIds.map((spId) => offensivePressure(m, spId)));

  const candidates: { trio: [RankedMember, RankedMember, RankedMember]; score: number }[] = [];
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      for (let k = j + 1; k < members.length; k++) {
        if (mustInclude !== undefined && i !== mustInclude && j !== mustInclude && k !== mustInclude) continue;
        const idxs = [i, j, k] as const;
        const subset = [members[i], members[j], members[k]] as const;
        // 3 通りの先発をすべて評価
        for (let lead = 0; lead < 3; lead++) {
          const restIdx = idxs.filter((_, pos) => pos !== lead);
          const rest = subset.filter((_, pos) => pos !== lead);
          const trio: [RankedMember, RankedMember, RankedMember] = [subset[lead], rest[0], rest[1]];
          const trioIdx: [number, number, number] = [idxs[lead], restIdx[0], restIdx[1]];
          candidates.push({
            trio,
            score: scoreCpuTrio(trio, trioIdx, muMatrix, offMatrix, meta, teamHasTrCore),
          });
        }
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const rng = seededRng(((seed ^ 0x6c3e) >>> 0) || 1);
  // マスター帯ほど最善手（上位 1〜2 候補）を高確率で選択、低レート帯は上位 4 候補からやや広く選択
  const topK = playerRating >= 1750 ? 2 : playerRating >= 1550 ? 3 : 4;
  const top = candidates.slice(0, Math.min(topK, candidates.length));
  const bestScore = top[0].score;
  const temp = playerRating >= 1750 ? 2.5 : 6;
  const weights = top.map((c) => Math.exp((c.score - bestScore) / temp));
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = rng() * sum;
  for (let i = 0; i < top.length; i++) {
    r -= weights[i];
    if (r <= 0) return top[i].trio;
  }
  return top[0].trio;
}

/** レート帯に応じた CPU の AI 強度（ブロンズ〜シルバー下位: AI2 / シルバー〜ゴールド: AI3 / プラチナ〜マスター: AI4） */
export function rankedAiLevelOf(rating: number): 2 | 3 | 4 {
  if (rating >= 1650) return 4;
  if (rating >= 1500) return 3;
  return 2;
}

/** 試合前に構築戦術をネタバレしない階級ベースの汎用肩書を返す */
export function rankedNeutralTitle(rating: number): string {
  if (rating >= 1920) return 'グランドマスター';
  const tier = rankTierOf(rating);
  switch (tier.id) {
    case 'master': return 'マスターランカー';
    case 'platinum': return 'プラチナランカー';
    case 'gold': return 'ゴールドランカー';
    case 'silver': return 'シルバーランカー';
    default: return 'ブロンズチャレンジャー';
  }
}

const NEUTRAL_RANKED_INTROS: readonly string[] = [
  '6ひきの みせあい から しょうぶは はじまっている。\nさいぜんの 3ひきで いどむぜ！',
  'よろしく おねがいします！\nじしんの 3ひきで ぜんりょく を だすわ！',
  'どんな せんしゅつ で くるか たのしみだ。\nいい しょうぶ に しようぜ！',
  'ここまで の けいけん を すべて ぶつける！\nいざ、 ランクバトル かいし だ！',
  'おたがい の 6ひき、 みぬきあい ね。\n油断 せずに いくわよ！',
  'きょう の ちょうし は ばっちり だ。\n1ターンめ から ほんき で いくぞ！',
  'れんしゅう の せいか を みせる とき だね。\nよろしく たのむよ！',
  'この 3ひき に すべて を たくした。\nさあ、 しょうぶ だ！',
];

/** チーム ID から決定論的にネタバレのない汎用開戦台詞を返す */
export function rankedNeutralIntro(teamId: string): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < teamId.length; i++) {
    h ^= teamId.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return NEUTRAL_RANKED_INTROS[h % NEUTRAL_RANKED_INTROS.length];
}

export interface BuildRankedOpponentOpts {
  /** プレイヤーの現在レート（指定時はレート帯に応じて AI2〜AI4 を自動調整。省略時はチーム自身のレート基準） */
  playerRating?: number;
  /** true（既定）で戦術ネタバレとなる肩書・開戦台詞を隠し、試合後の答え合わせまで純粋な情報戦にする */
  hideSpoiler?: boolean;
}

/** 選出した CPU の 3 体から startFacilityBattle に渡せる FacilityOpponent を構築する */
export function buildRankedOpponent(
  team: RankedOpponentTeam,
  selectedThree: readonly [RankedMember, RankedMember, RankedMember],
  opts: BuildRankedOpponentOpts = {},
): FacilityOpponent {
  const ai = rankedAiLevelOf(opts.playerRating ?? team.rating);
  const hideSpoiler = opts.hideSpoiler !== false;
  const displayCls = hideSpoiler ? rankedNeutralTitle(team.rating) : team.cls;
  const displayIntro = hideSpoiler ? rankedNeutralIntro(team.id) : team.intro;

  const trainer: TrainerDef = {
    id: `ranked_${team.id}`,
    cls: `${displayCls} (R${team.rating})`,
    name: team.name,
    sprite: team.sprite,
    bgm: team.bgm,
    ai,
    prize: 0,
    intro: displayIntro,
    lose: team.lose,
    after: team.lose,
    party: selectedThree.map((s) => ({
      species: s.species,
      level: 50,
      moves: [...s.moves],
      item: s.item,
      ability: s.ability,
      nature: s.nature,
      evs: resolveSetEvs(s),
    })),
  };
  return { battleNo: 50, master: null, sets: [...selectedThree], trainer };
}

// ------------------------------------------------------------ 勝敗記録・レート更新
export interface RankedMatchResult {
  won: boolean;
  ratingBefore: number;
  ratingAfter: number;
  delta: number;
  tierBefore: RankTier;
  tierAfter: RankTier;
  promoted: boolean;
  newPeak: boolean;
  bp: number;
  rankBefore: number;
  rankAfter: number;
  totalPlayers: number;
  /** 今回新しく「マスターランク しょうめい証」が刻印された種族 ID */
  newRibbons: string[];
}

export interface RecordRankedResultExtra {
  cpuPickedSpecies?: readonly string[];
  playerPickedSpecies?: readonly string[];
  /** 自前ロスターの種族 ID 一覧（レンタル時は省略しリボン対象外にする） */
  ribbonSpecies?: readonly string[];
  /** 1 戦ぶんの詳細バトルログ（直接渡す場合） */
  battleLog?: RankedBattleLog;
  /** レート計算結果を受け取って詳細バトルログを確定するビルダー */
  buildLog?: (result: { ratingBefore: number; ratingAfter: number; delta: number }) => RankedBattleLog;
}

/** ランク対戦の 1 戦結果を反映し、レート・階級・仮想順位・BP・リボン・直近履歴（最大 30 戦）を更新する */
export function recordRankedResult(
  save: SaveData,
  opponent: RankedOpponentTeam,
  won: boolean,
  extra: RecordRankedResultExtra = {},
): RankedMatchResult {
  const fac = getFacility(save);
  const rk = getRanked(save);
  const ratingBefore = rk.rating;
  const tierBefore = rankTierOf(ratingBefore);
  const standingBefore = rankedStandingOf(ratingBefore);

  const expected = 1 / (1 + 10 ** ((opponent.rating - ratingBefore) / 400));
  const rawDelta = Math.round(32 * ((won ? 1 : 0) - expected));
  const delta = won ? Math.max(8, rawDelta) : Math.min(-6, Math.max(-24, rawDelta));
  const ratingAfter = Math.max(RANKED_MIN_RATING, Math.min(RANKED_MAX_RATING, ratingBefore + delta));
  const actualDelta = ratingAfter - ratingBefore;

  rk.rating = ratingAfter;
  const newPeak = ratingAfter > rk.peakRating;
  if (newPeak) rk.peakRating = ratingAfter;
  if (won) rk.wins++;
  else rk.losses++;
  rk.lastOpponentId = opponent.id;
  const battleLog = extra.battleLog ?? extra.buildLog?.({ ratingBefore, ratingAfter, delta: actualDelta });
  rk.history.unshift({
    opponentId: opponent.id,
    opponentName: opponent.name,
    archetype: opponent.archetype,
    won,
    delta: actualDelta,
    ratingAfter,
    opponentRating: opponent.rating,
    ...(extra.cpuPickedSpecies?.length ? { cpuPickedSpecies: [...extra.cpuPickedSpecies] } : {}),
    ...(extra.playerPickedSpecies?.length ? { playerPickedSpecies: [...extra.playerPickedSpecies] } : {}),
    ...(battleLog ? { log: battleLog } : {}),
  });
  if (rk.history.length > RANKED_LOG_LIMIT) rk.history.length = RANKED_LOG_LIMIT;

  const tierAfter = rankTierOf(ratingAfter);
  const standingAfter = rankedStandingOf(ratingAfter);
  const bp = won ? tierAfter.winBp : RANKED_LOSE_BP;
  fac.points += bp;
  fac.earned += bp;

  const newRibbons = won && ratingAfter >= RANKED_MASTER_RATING && extra.ribbonSpecies?.length
    ? awardRibbons(save, extra.ribbonSpecies, 'ranked_master')
    : [];

  return {
    won,
    ratingBefore,
    ratingAfter,
    delta: actualDelta,
    tierBefore,
    tierAfter,
    promoted: tierAfter.minRating > tierBefore.minRating,
    newPeak,
    bp,
    rankBefore: standingBefore.rank,
    rankAfter: standingAfter.rank,
    totalPlayers: standingAfter.total,
    newRibbons,
  };
}

/** セーブ内の直近最大 30 戦から詳細バトルログ付きのエントリを新しい順に取得する */
export function getRankedBattleLogs(save: SaveData): RankedBattleLog[] {
  return getRanked(save).history
    .map((h) => h.log)
    .filter((log): log is RankedBattleLog => !!log)
    .slice(0, RANKED_LOG_LIMIT);
}

/** セーブ内の直近最大 30 戦の詳細ログを自動集計サマリー付き JSON ファイルとして書き出す */
export function exportRankedLogs(save: SaveData, now = new Date()): RankedLogsExport {
  const rk = getRanked(save);
  const tier = rankTierOf(rk.rating);
  const standing = rankedStandingOf(rk.rating);
  const logs = getRankedBattleLogs(save);
  return exportRankedLogsFile(
    save,
    {
      rating: rk.rating,
      peakRating: rk.peakRating,
      tierName: tier.name,
      standing,
      wins: rk.wins,
      losses: rk.losses,
    },
    logs,
    now,
  );
}
