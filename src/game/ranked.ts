/**
 * 6→3 見せ合いランク対戦（「ランクマッチ」）の純粋ロジック。
 * - 連勝縛りなし: 1 戦ごとに本気の 6 体見せ合い → 3 体選出（先発指定）で高レベル AI3 CPU と対戦。
 * - レート（Elo 初期 1500）と階級（ブロンズ／シルバー／ゴールド／プラチナ／マスター）を管理し、勝敗に応じて BP を付与。
 * - CPU はプレイヤーの 6 体を見せ合いで見たうえで、全 20 通りの 3 体組合せ × 3 通りの先発（60 候補）を
 *   攻撃範囲・受け相性・天候/トリル/ネット等のシナジー・先発適性でスコアリングし、最適な 3 体を選出する。
 */
import { EV_SPREADS } from '../data/facility';
import { MOVES } from '../data/moves';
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
import { fullHeal, isEgg, speciesOf, type Monster } from './monster';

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
export const RANKED_LOSE_BP = 2;

export interface RankedHistoryEntry {
  opponentId: string;
  opponentName: string;
  archetype: string;
  won: boolean;
  delta: number;
  ratingAfter: number;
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
/** 現在レートに応じて対戦相手を 1 チーム抽選する（前回と同じ相手を避ける） */
export function pickRankedOpponent(
  playerRating: number,
  seed: number,
  lastOpponentId?: string,
): RankedOpponentTeam {
  const rng = seededRng((seed >>> 0) || 1);
  const candidates = ALL_RANKED_TEAMS.filter((t) => t.id !== lastOpponentId);
  const pool = candidates.length ? candidates : [...ALL_RANKED_TEAMS];

  // プレイヤーレートに近い構築ほど当たりやすく、かつ上位帯にも挑戦できる重みづけ
  const target = Math.max(1550, Math.min(1920, playerRating + 40));
  const weighted = pool.map((t) => {
    const diff = Math.abs(t.rating - target);
    const w = 1 / (1 + (diff / 140) ** 2);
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

// ------------------------------------------------------------ 高レベル CPU 6→3 見せ合い選出 AI
function abilityTypeImmunity(ability: string, moveType: TypeId): number {
  if (moveType === 'ground' && ability === 'levitate') return 0;
  if (moveType === 'fire' && ability === 'flash_fire') return 0;
  if (moveType === 'water' && (ability === 'water_absorb' || ability === 'dry_skin' || ability === 'storm_drain' || ability === 'steam_veil')) return 0;
  if (moveType === 'electric' && (ability === 'volt_absorb' || ability === 'lightning_rod')) return 0;
  if (moveType === 'grass' && ability === 'sap_sipper') return 0;
  if (moveType === 'ice' && ability === 'hatsunetsu') return 0;
  if (moveType === 'poison' && ability === 'dokumi') return 0;
  if ((moveType === 'fire' || moveType === 'ice') && ability === 'thick_fat') return 0.5;
  return 1;
}

function defensiveMult(member: RankedMember, atkType: TypeId): number {
  const sp = SPECIES[member.species];
  if (!sp) return 1;
  return effectiveness(atkType, sp.types) * abilityTypeImmunity(member.ability, atkType);
}

/** CPU の 1 体がプレイヤーの 1 体へ与える最大攻撃圧力 */
function offensivePressure(cpu: RankedMember, targetTypes: readonly TypeId[]): number {
  let best = 0.6;
  const sp = SPECIES[cpu.species];
  for (const id of cpu.moves) {
    const mv = MOVES[id];
    if (!mv || mv.cat === 'status' || !mv.power) continue;
    const eff = effectiveness(mv.type, targetTypes);
    if (eff <= 0) continue;
    const stab = sp?.types.includes(mv.type) ? 1.35 : 1.0;
    const score = eff * stab * Math.min(1.4, mv.power / 80);
    if (score > best) best = score;
  }
  return best;
}

/** 3 体の組み合わせ（＋先発インデックス）をプレイヤーの 6 体に対して採点する */
function scoreCpuTrio(
  trio: readonly [RankedMember, RankedMember, RankedMember],
  playerTypesList: readonly (readonly TypeId[])[],
  playerSpeeds: readonly number[],
): number {
  let score = 0;

  // 1. 攻撃カバレッジ: プレイヤー 6 体それぞれに対し「最良の突破役」の圧力を集計（偏りを防ぐ）
  for (const pTypes of playerTypesList) {
    let best = 0;
    let second = 0;
    for (const c of trio) {
      const p = offensivePressure(c, pTypes);
      if (p > best) { second = best; best = p; }
      else if (p > second) second = p;
    }
    score += best * 10 + second * 3.5;
  }

  // 2. 防御・タイプ補完: プレイヤーの一致タイプごとに「受け出せる駒」の有無と弱点一貫をチェック
  const playerStabTypes = [...new Set(playerTypesList.flat())];
  for (const t of playerStabTypes) {
    const mults = trio.map((c) => defensiveMult(c, t));
    const resists = mults.filter((m) => m <= 0.5).length;
    const weak = mults.filter((m) => m >= 2).length;
    if (resists > 0) score += 4.5;
    if (weak >= 2) score -= (weak - 1) * 7.5;
    if (weak === 3) score -= 12; // 一貫しすぎを強く回避
  }

  // 3. シナジー評価（天候・トリル・ネット・物理特殊バランス）
  const abilities = trio.map((c) => c.ability);
  const movesAll = trio.flatMap((c) => c.moves);
  if (abilities.includes('drizzle') && abilities.includes('swift_swim')) score += 16;
  if (abilities.includes('drought') && (abilities.includes('chlorophyll') || trio.some((c) => SPECIES[c.species]?.types.includes('fire') && c.ability !== 'drought'))) score += 14;
  if (abilities.includes('sand_stream') && abilities.includes('sand_rush')) score += 16;
  if (abilities.includes('snow_warning') && abilities.includes('slush_rush')) score += 16;
  if (movesAll.includes('sakasama_heya')) {
    const slowCount = trio.filter((c) => (SPECIES[c.species]?.base[5] ?? 80) <= 65).length;
    score += slowCount >= 2 ? 14 : -4;
  }
  if (trio[0].moves.includes('nebaneba_ami')) {
    const fastOpps = playerSpeeds.filter((s) => s >= 95).length;
    score += fastOpps >= 2 ? 12 : 4;
  }
  // 物理・特殊が極端に偏らない加点
  const physCount = trio.filter((c) => c.ev === 'AS' || c.ev === 'HA').length;
  const specCount = trio.filter((c) => c.ev === 'CS' || c.ev === 'HC').length;
  if (physCount >= 1 && specCount >= 1) score += 5;

  // 4. 先発（trio[0]）適性
  const lead = trio[0];
  if (lead.role === 'lead' || lead.role === 'weather') score += 9;
  else if (lead.role === 'pivot') score += 5;
  // 先発が相手全体から弱点を突かれすぎる場合は減点
  const leadWeakTypes = playerStabTypes.filter((t) => defensiveMult(lead, t) >= 2).length;
  score -= leadWeakTypes * 2.5;
  // ステロ・天候・ねばねばネット先発ボーナス
  if (lead.moves.includes('ukiishi_wana') || lead.moves.includes('nebaneba_ami')) score += 6;

  return score;
}

/**
 * 見せ合い 6→3 選出 AI: CPU の 6 体からプレイヤーの 6 体に対する最適な 3 体（先発含む）を選ぶ。
 * 上位候補からレートに応じた鋭さで選出するため、毎回同じ選出になりすぎず実戦的な読み合いになる。
 */
export function selectCpuThree(
  cpuTeam: RankedOpponentTeam,
  playerRoster: readonly Monster[],
  seed: number,
  playerRating = RANKED_INIT_RATING,
): [RankedMember, RankedMember, RankedMember] {
  const playerTypesList = playerRoster.map((m) => speciesOf(m).types);
  const playerSpeeds = playerRoster.map((m) => speciesOf(m).base[5]);
  const members = cpuTeam.team;

  const candidates: { trio: [RankedMember, RankedMember, RankedMember]; score: number }[] = [];
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      for (let k = j + 1; k < members.length; k++) {
        const subset = [members[i], members[j], members[k]] as const;
        // 3 通りの先発をすべて評価
        for (let lead = 0; lead < 3; lead++) {
          const rest = subset.filter((_, idx) => idx !== lead);
          const trio: [RankedMember, RankedMember, RankedMember] = [subset[lead], rest[0], rest[1]];
          candidates.push({
            trio,
            score: scoreCpuTrio(trio, playerTypesList, playerSpeeds),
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
  const temp = playerRating >= 1750 ? 4 : 7;
  const weights = top.map((c) => Math.exp((c.score - bestScore) / temp));
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = rng() * sum;
  for (let i = 0; i < top.length; i++) {
    r -= weights[i];
    if (r <= 0) return top[i].trio;
  }
  return top[0].trio;
}

/** 選出した CPU の 3 体から startFacilityBattle に渡せる FacilityOpponent を構築する（常に AI レベル 3） */
export function buildRankedOpponent(
  team: RankedOpponentTeam,
  selectedThree: readonly [RankedMember, RankedMember, RankedMember],
): FacilityOpponent {
  const trainer: TrainerDef = {
    id: `ranked_${team.id}`,
    cls: `${team.cls} (R${team.rating})`,
    name: team.name,
    sprite: team.sprite,
    bgm: team.bgm,
    ai: 3,
    prize: 0,
    intro: team.intro,
    lose: team.lose,
    after: team.lose,
    party: selectedThree.map((s) => ({
      species: s.species,
      level: 50,
      moves: [...s.moves],
      item: s.item,
      ability: s.ability,
      nature: s.nature,
      evs: { ...EV_SPREADS[s.ev] },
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
}

/** ランク対戦の 1 戦結果を反映し、レート・階級・BP・直近履歴を更新する */
export function recordRankedResult(
  save: SaveData,
  opponent: RankedOpponentTeam,
  won: boolean,
): RankedMatchResult {
  const fac = getFacility(save);
  const rk = getRanked(save);
  const ratingBefore = rk.rating;
  const tierBefore = rankTierOf(ratingBefore);

  const expected = 1 / (1 + 10 ** ((opponent.rating - ratingBefore) / 400));
  const rawDelta = Math.round(32 * ((won ? 1 : 0) - expected));
  const delta = won ? Math.max(8, rawDelta) : Math.min(-6, Math.max(-24, rawDelta));
  const ratingAfter = Math.max(RANKED_MIN_RATING, Math.min(RANKED_MAX_RATING, ratingBefore + delta));

  rk.rating = ratingAfter;
  const newPeak = ratingAfter > rk.peakRating;
  if (newPeak) rk.peakRating = ratingAfter;
  if (won) rk.wins++;
  else rk.losses++;
  rk.lastOpponentId = opponent.id;
  rk.history.unshift({
    opponentId: opponent.id,
    opponentName: opponent.name,
    archetype: opponent.archetype,
    won,
    delta: ratingAfter - ratingBefore,
    ratingAfter,
  });
  if (rk.history.length > 10) rk.history.length = 10;

  const tierAfter = rankTierOf(ratingAfter);
  const bp = won ? tierAfter.winBp : RANKED_LOSE_BP;
  fac.points += bp;
  fac.earned += bp;

  return {
    won,
    ratingBefore,
    ratingAfter,
    delta: ratingAfter - ratingBefore,
    tierBefore,
    tierAfter,
    promoted: tierAfter.minRating > tierBefore.minRating,
    newPeak,
    bp,
  };
}
