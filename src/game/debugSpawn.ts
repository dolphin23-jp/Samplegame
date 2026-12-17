/**
 * デバッグ検証用モンスター生成ロジック（ストーリー中での全種族・姿の強さ検証向け）。
 * - デバッグモードの有効判定（URL `?debug=1` / `localStorage` / 開発サーバー。テスト環境では既定 OFF）
 * - 全 410 種＋姿の検索・絞り込み・ソート（ひらがな／カタカナ同一視）
 * - ストーリー実戦準拠（現在レベルまでの習得技・努力値 0・手持ち平均レベル）〜 対戦育成済み（努力値振り・夢特性・自由技・持ち物）の生成
 * - 手持ち追加・入れ替え（元のモンスターは安全にボックスへ退避）・レベル調整・回復・図鑑登録オン／オフ
 */
import { ABILITIES } from '../data/abilities';
import { formOf, withForm } from '../data/forms';
import { expForLevel, MAX_LEVEL } from '../data/growth';
import { ITEM_LIST, ITEMS } from '../data/items';
import { canLearnTm, eggMovesOf, learnsetOf, movesAtLevel } from '../data/learnsets';
import { MOVE_LIST, MOVES } from '../data/moves';
import { NATURES, NATURE_BY_ID } from '../data/natures';
import type { ItemData, MoveData, SpeciesData, StatKeyHp, Stats } from '../data/schema';
import { ALL_SPECIES_LIST, SPECIES, SPECIES_LIST } from '../data/species';
import { MIHATE_SPECIES_LIST } from '../data/speciesMihate';
import { TOKOHARU_SPECIES_LIST } from '../data/speciesTokoharu';
import { TSUWAMONO_SPECIES_LIST } from '../data/speciesTsuwamono';
import { TSUWAMONO2_SPECIES_LIST } from '../data/speciesTsuwamono2';
import { NEW_ERA_SPECIES_LIST } from '../data/speciesNewEra';
import type { TypeId } from '../data/types';
import { BOX_SIZE, type SaveData } from '../save/save';
import { EV_PRESETS, type EvPresetKey } from '../ui/trainingDesk';
import {
  calcStats,
  createMonster,
  fullHeal,
  isEgg,
  isFainted,
  maxHp,
  setEvs,
  slotFor,
  speciesOf,
  type Monster,
} from './monster';
import { healParty, markCaught, PARTY_MAX } from './state';

const STORAGE_KEY = 'samplegame_debug';

export type SpeciesRegion = 'soratsugi' | 'mihate' | 'tokoharu' | 'tsuwamono';
export type SpeciesSortKey = 'num' | 'bst_desc' | 'bst_asc' | 'atk_desc' | 'spa_desc' | 'spe_desc' | 'name';
export type MovePresetKey = 'level' | 'strongest' | 'custom';
export type SpawnDestination = 'party' | 'box' | { replaceSlot: number };

export const REGION_LABELS: Record<'all' | SpeciesRegion, string> = {
  all: '全地方',
  soratsugi: 'ソラツギ',
  mihate: 'ミハテ',
  tokoharu: 'トコハル',
  tsuwamono: 'つわもの',
};

const REGION_BY_ID = new Map<string, SpeciesRegion>();
for (const s of SPECIES_LIST) REGION_BY_ID.set(s.id, 'soratsugi');
for (const s of MIHATE_SPECIES_LIST) REGION_BY_ID.set(s.id, 'mihate');
for (const s of TOKOHARU_SPECIES_LIST) REGION_BY_ID.set(s.id, 'tokoharu');
for (const s of TSUWAMONO_SPECIES_LIST) REGION_BY_ID.set(s.id, 'tsuwamono');
for (const s of TSUWAMONO2_SPECIES_LIST) REGION_BY_ID.set(s.id, 'tsuwamono');
for (const s of NEW_ERA_SPECIES_LIST) REGION_BY_ID.set(s.id, 'tsuwamono');

/** 種族が属する地方区分 */
export function regionOfSpecies(s: SpeciesData): SpeciesRegion {
  return REGION_BY_ID.get(s.id) ?? 'soratsugi';
}

/** 種族値合計 */
export function bstOf(s: SpeciesData): number {
  return s.base[0] + s.base[1] + s.base[2] + s.base[3] + s.base[4] + s.base[5];
}

/** ひらがな・カタカナ・大文字小文字をそろえて検索しやすくする */
export function normalizeQuery(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

// ------------------------------------------------------------ デバッグモード判定
/**
 * デバッグモードが有効かどうか。
 * 優先順:
 *  1. URL クエリ `?debug=0` / `?debug=false` → OFF、`?debug` / `?debug=1` / `?debug=true` → ON
 *  2. `localStorage['samplegame_debug']` が `'1'` → ON、`'0'` → OFF
 *  3. Vite 開発サーバー（`DEV && MODE !== 'test'`）→ ON（通常本番・テストでは OFF）
 */
export function isDebugMode(): boolean {
  try {
    if (typeof location !== 'undefined' && location.search) {
      const q = new URLSearchParams(location.search);
      if (q.has('debug')) {
        const v = (q.get('debug') ?? '').toLowerCase();
        if (v === '0' || v === 'false' || v === 'off') return false;
        return true;
      }
    }
  } catch { /* ignore */ }
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === '1') return true;
      if (saved === '0') return false;
    }
  } catch { /* ignore */ }
  const env = (import.meta as ImportMeta & { env?: { DEV?: boolean; MODE?: string } }).env;
  return !!(env?.DEV && env?.MODE !== 'test');
}

/** デバッグモードの永続フラグを切り替える（localStorage に保存） */
export function setDebugMode(on: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
    }
  } catch { /* ignore */ }
}

/** 永続フラグを消して既定判定に戻す */
export function resetDebugMode(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch { /* ignore */ }
}

// ------------------------------------------------------------ 種族検索・絞り込み
export interface SpeciesFilter {
  query?: string;
  region?: 'all' | SpeciesRegion;
  type?: 'all' | TypeId;
  stage?: 'all' | 'final' | 'unevolved';
  sort?: SpeciesSortKey;
}

/** すべての種族を条件で絞り込み・並び替えする */
export function filterSpecies(filter: SpeciesFilter = {}): SpeciesData[] {
  const q = normalizeQuery(filter.query ?? '');
  const region = filter.region ?? 'all';
  const type = filter.type ?? 'all';
  const stage = filter.stage ?? 'all';
  const sort = filter.sort ?? 'num';

  let list = ALL_SPECIES_LIST.filter((s) => {
    if (region !== 'all' && regionOfSpecies(s) !== region) return false;
    if (type !== 'all' && !s.types.includes(type)) return false;
    const isFinal = !s.evo?.length;
    if (stage === 'final' && !isFinal) return false;
    if (stage === 'unevolved' && isFinal) return false;
    if (q) {
      const nameHit = normalizeQuery(s.name).includes(q);
      const idHit = s.id.toLowerCase().includes(q);
      const numHit = String(s.num) === q || String(s.num).padStart(3, '0').includes(q);
      const abilityHit = [...s.abilities, ...(s.hidden ? [s.hidden] : [])].some(
        (ab) => ab.toLowerCase().includes(q) || normalizeQuery(ABILITIES[ab]?.name ?? '').includes(q),
      );
      if (!nameHit && !idHit && !numHit && !abilityHit) return false;
    }
    return true;
  });

  if (sort !== 'num') {
    list = [...list].sort((a, b) => {
      switch (sort) {
        case 'bst_desc': return bstOf(b) - bstOf(a) || a.num - b.num;
        case 'bst_asc': return bstOf(a) - bstOf(b) || a.num - b.num;
        case 'atk_desc': return b.base[1] - a.base[1] || bstOf(b) - bstOf(a);
        case 'spa_desc': return b.base[3] - a.base[3] || bstOf(b) - bstOf(a);
        case 'spe_desc': return b.base[5] - a.base[5] || bstOf(b) - bstOf(a);
        case 'name': return a.name.localeCompare(b.name, 'ja');
      }
    });
  }
  return list;
}

// ------------------------------------------------------------ 覚える技・持ち物カタログ
let cachedTmMoveIds: string[] | null = null;
function allTmMoveIds(): string[] {
  if (!cachedTmMoveIds) {
    const set = new Set<string>();
    for (const it of ITEM_LIST) {
      if (it.tmMove && MOVES[it.tmMove]) set.add(it.tmMove);
    }
    cachedTmMoveIds = [...set];
  }
  return cachedTmMoveIds;
}

export interface LearnableMoveGroups {
  levelNow: { lv: number; id: string }[];
  levelLater: { lv: number; id: string }[];
  egg: string[];
  tm: string[];
}

/** 種族が覚えられる技を区分ごとに整理して返す */
export function learnableMovesFor(species: SpeciesData, level = MAX_LEVEL): LearnableMoveGroups {
  const seen = new Set<string>();
  const levelNow: { lv: number; id: string }[] = [];
  const levelLater: { lv: number; id: string }[] = [];

  for (const [lv, id] of learnsetOf(species)) {
    if (!MOVES[id] || seen.has(id)) continue;
    seen.add(id);
    if (lv <= level) levelNow.push({ lv, id });
    else levelLater.push({ lv, id });
  }

  const egg: string[] = [];
  for (const id of eggMovesOf(species)) {
    if (!MOVES[id] || seen.has(id)) continue;
    seen.add(id);
    egg.push(id);
  }

  const tm: string[] = [];
  for (const id of allTmMoveIds()) {
    if (!MOVES[id] || seen.has(id)) continue;
    if (canLearnTm(species, id)) {
      seen.add(id);
      tm.push(id);
    }
  }

  return { levelNow, levelLater, egg, tm };
}

/** 全技一覧（わるあがき除外） */
export function allSelectableMoves(): MoveData[] {
  return MOVE_LIST.filter((m) => m.id !== 'struggle');
}

/** 持たせられる道具の一覧（もちもの＋きのみ） */
export function holdableItems(): ItemData[] {
  return ITEM_LIST.filter((it) => !!it.held);
}

/** 種族の特性候補（姿適用後の通常特性＋夢特性） */
export function abilitiesForSpecies(species: SpeciesData): { id: string; name: string; desc: string; hidden: boolean }[] {
  const out: { id: string; name: string; desc: string; hidden: boolean }[] = [];
  for (const id of species.abilities) {
    const ab = ABILITIES[id];
    if (ab && !out.some((x) => x.id === id)) out.push({ id, name: ab.name, desc: ab.desc, hidden: false });
  }
  if (species.hidden && ABILITIES[species.hidden] && !out.some((x) => x.id === species.hidden)) {
    const ab = ABILITIES[species.hidden];
    out.push({ id: species.hidden, name: ab.name, desc: ab.desc, hidden: true });
  }
  return out;
}

/** 強さ検証用の「おすすめ育成 4 技」を覚える技プールから自動構成する */
export function recommendedMovesFor(species: SpeciesData, level = MAX_LEVEL): string[] {
  const groups = learnableMovesFor(species, level);
  const poolIds = [
    ...groups.levelNow.map((x) => x.id),
    ...groups.levelLater.map((x) => x.id),
    ...groups.egg,
    ...groups.tm,
  ];
  const pool = poolIds
    .map((id) => MOVES[id])
    .filter((m): m is MoveData => !!m && !m.doubles && m.special !== 'ohko' && m.special !== 'explosion' && m.special !== 'recharge');

  const [, atk, , spa] = species.base;
  const preferPhys = species.style === 'physical' || (species.style !== 'special' && atk >= spa);
  const preferSpec = species.style === 'special' || (species.style !== 'physical' && spa > atk);

  const scoreMove = (m: MoveData): number => {
    if (m.cat === 'status') {
      if (m.heal || m.special === 'roost' || m.special === 'weather_heal' || m.special === 'moss_heal') return 75;
      if (m.target === 'self' && m.boosts) return 80;
      if (m.special === 'stealth_rock' || m.special === 'spikes' || m.special === 'sticky_web') return 65;
      if (m.special === 'protect') return 55;
      return 35;
    }
    const power = m.power ?? 60;
    const acc = (m.acc ?? 100) / 100;
    const stab = species.types.includes(m.type) ? 1.45 : 1.0;
    const catMatch = (m.cat === 'phys' && preferPhys) || (m.cat === 'spec' && preferSpec) ? 1.25 : 0.72;
    const prioBonus = (m.prio ?? 0) > 0 ? 12 : 0;
    const pivotBonus = m.special === 'pivot' ? 14 : 0;
    return power * Math.min(1, acc) * stab * catMatch + prioBonus + pivotBonus;
  };

  const chosen: MoveData[] = [];
  const pickBest = (candidates: MoveData[]) => {
    const sorted = candidates
      .filter((m) => !chosen.some((c) => c.id === m.id))
      .sort((a, b) => scoreMove(b) - scoreMove(a));
    if (sorted[0]) chosen.push(sorted[0]);
  };

  // 各タイプの主力一致技を優先
  for (const t of species.types) {
    pickBest(pool.filter((m) => m.cat !== 'status' && m.type === t));
  }
  // 補完攻撃技を 1 つ
  pickBest(pool.filter((m) => m.cat !== 'status' && !species.types.includes(m.type)));
  // 積み技・回復技があれば 1 枠
  pickBest(pool.filter((m) => m.cat === 'status' && ((m.target === 'self' && m.boosts) || m.heal || m.special === 'roost' || m.special === 'weather_heal' || m.special === 'moss_heal')));
  // 残り枠をスコア順で埋める（タイプ被りを避けつつ）
  while (chosen.length < 4) {
    const usedTypes = new Set(chosen.filter((c) => c.cat !== 'status').map((c) => c.type));
    const before = chosen.length;
    pickBest(pool.filter((m) => m.cat !== 'status' && !usedTypes.has(m.type)));
    if (chosen.length === before) pickBest(pool);
    if (chosen.length === before) break;
  }

  if (chosen.length) return chosen.slice(0, 4).map((m) => m.id);
  const fallback = movesAtLevel(species, level);
  return fallback.length ? fallback : [MOVE_LIST[0].id];
}

// ------------------------------------------------------------ 手持ち基準レベル & 生成
/** 現在の手持ち（タマゴ除く）から基準レベルを算出する */
export function partyReferenceLevel(save: SaveData, mode: 'avg' | 'max' | 'min' = 'avg'): number {
  const levels = save.party.filter((m) => !isEgg(m)).map((m) => m.level);
  if (!levels.length) return 5;
  if (mode === 'max') return Math.max(...levels);
  if (mode === 'min') return Math.min(...levels);
  return Math.max(1, Math.min(MAX_LEVEL, Math.round(levels.reduce((a, b) => a + b, 0) / levels.length)));
}

export interface DebugSpawnOptions {
  speciesId: string;
  formKey?: string;
  level?: number;
  ability?: string;
  hidden?: boolean;
  /** 性格 id（'random' でランダム、省略で無補正「まじめ」） */
  nature?: string;
  evPreset?: EvPresetKey;
  evs?: Partial<Stats>;
  ivZero?: Partial<Record<StatKeyHp, boolean>>;
  movePreset?: MovePresetKey;
  /** 明示的に技を指定する場合（movePreset より優先） */
  moves?: string[];
  item?: string | null;
  shiny?: boolean;
  metMap?: string;
  /** true にすると図鑑（seen/caught）にも登録する（既定 false：ストーリー検証で図鑑を汚さない） */
  registerDex?: boolean;
  destination?: SpawnDestination;
}

/** 設定値からモンスター実体を作る（プレビュー計算にも使える純粋生成） */
export function buildDebugMonster(opts: DebugSpawnOptions, save?: SaveData): Monster {
  const base = SPECIES[opts.speciesId];
  if (!base) throw new Error(`unknown species: ${opts.speciesId}`);

  const validForm = opts.formKey && formOf(base, opts.formKey) ? opts.formKey : undefined;
  const eff = validForm ? withForm(base, validForm) : base;
  const level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(opts.level ?? (save ? partyReferenceLevel(save, 'avg') : 5))));

  let nature = 'まじめ';
  if (opts.nature === 'random') {
    nature = NATURES[Math.floor(Math.random() * NATURES.length)].id;
  } else if (opts.nature && NATURE_BY_ID[opts.nature]) {
    nature = opts.nature;
  }

  let moves: string[];
  if (opts.moves?.length) {
    moves = [...new Set(opts.moves.filter((id) => !!MOVES[id]))].slice(0, 4);
  } else if (opts.movePreset === 'strongest') {
    moves = recommendedMovesFor(eff, level);
  } else {
    moves = movesAtLevel(eff, level);
  }
  if (!moves.length) {
    const first = learnsetOf(eff)[0]?.[1];
    moves = [first && MOVES[first] ? first : MOVE_LIST[0].id];
  }

  const preset = opts.evPreset ? EV_PRESETS.find((p) => p.key === opts.evPreset) : undefined;
  const item = opts.item && ITEMS[opts.item] ? opts.item : null;

  const m = createMonster(base.id, level, {
    nature,
    moves,
    item,
    metMap: opts.metMap ?? 'debug',
    shinyChance: opts.shiny ? 1 : 0,
  });

  if (validForm) m.formKey = validForm;

  // 姿適用後の特性候補に合わせて設定
  const abilities = abilitiesForSpecies(eff);
  if (opts.ability) {
    const hit = abilities.find((a) => a.id === opts.ability);
    if (hit) {
      m.ability = hit.id;
      m.hiddenAbility = hit.hidden;
    } else if (ABILITIES[opts.ability]) {
      m.ability = opts.ability;
      m.hiddenAbility = eff.hidden === opts.ability;
    }
  } else if (opts.hidden && eff.hidden && ABILITIES[eff.hidden]) {
    m.ability = eff.hidden;
    m.hiddenAbility = true;
  } else if (abilities[0]) {
    m.ability = abilities[0].id;
    m.hiddenAbility = abilities[0].hidden;
  }

  if (preset) setEvs(m, preset.evs);
  if (opts.evs) setEvs(m, { ...m.evs, ...opts.evs });

  if (opts.ivZero) {
    const cleaned: Partial<Record<StatKeyHp, boolean>> = {};
    for (const [k, v] of Object.entries(opts.ivZero)) {
      if (v) cleaned[k as StatKeyHp] = true;
    }
    if (Object.keys(cleaned).length) m.ivZero = cleaned;
  }

  m.hp = maxHp(m);
  return m;
}

export interface SpawnResult {
  ok: boolean;
  monster: Monster;
  where?: 'party' | 'box';
  slot?: number;
  box?: number;
  displaced?: Monster;
  displacedToBox?: number;
  error?: string;
}

function firstFreeBoxIndex(save: SaveData): number {
  for (let b = 0; b < save.boxes.length; b++) {
    if (save.boxes[b].length < BOX_SIZE) return b;
  }
  return -1;
}

/** モンスターを生成してセーブデータの手持ちまたはボックスへ格納する */
export function spawnDebugMonster(save: SaveData, opts: DebugSpawnOptions): SpawnResult {
  const m = buildDebugMonster(opts, save);
  const dest = opts.destination ?? 'party';

  const maybeRegister = () => {
    if (opts.registerDex) markCaught(save, m.species);
  };

  if (dest === 'box') {
    const b = firstFreeBoxIndex(save);
    if (b < 0) return { ok: false, monster: m, error: 'ボックスがいっぱいです' };
    fullHeal(m);
    save.boxes[b].push(m);
    maybeRegister();
    return { ok: true, monster: m, where: 'box', box: b };
  }

  if (typeof dest === 'object' && 'replaceSlot' in dest) {
    const slot = dest.replaceSlot;
    if (slot >= 0 && slot < save.party.length) {
      const b = firstFreeBoxIndex(save);
      if (b < 0) return { ok: false, monster: m, error: '元のモンスターを退避するボックスがいっぱいです' };
      const prev = save.party[slot];
      fullHeal(prev);
      save.boxes[b].push(prev);
      save.party[slot] = m;
      maybeRegister();
      return { ok: true, monster: m, where: 'party', slot, displaced: prev, displacedToBox: b };
    }
    // 指定スロットが存在しなければ通常追加にフォールバック
  }

  if (save.party.length < PARTY_MAX) {
    save.party.push(m);
    maybeRegister();
    return { ok: true, monster: m, where: 'party', slot: save.party.length - 1 };
  }

  const b = firstFreeBoxIndex(save);
  if (b < 0) return { ok: false, monster: m, error: '手持ちもボックスもいっぱいです' };
  fullHeal(m);
  save.boxes[b].push(m);
  maybeRegister();
  return { ok: true, monster: m, where: 'box', box: b };
}

// ------------------------------------------------------------ 手持ちベンチ操作（ストーリー検証補助）
/** 手持ちの指定モンスターのレベルを任意変更する（上げ下げ両対応。refreshMoves=true で習得技もそのレベル標準に更新） */
export function setMonsterLevel(m: Monster, targetLevel: number, refreshMoves = false): void {
  const sp = speciesOf(m);
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(targetLevel)));
  const oldMax = maxHp(m);
  m.level = lv;
  m.exp = expForLevel(sp.growth, lv);
  const newMax = maxHp(m);
  if (m.hp > 0) {
    m.hp = Math.max(1, Math.min(newMax, Math.round((m.hp / Math.max(1, oldMax)) * newMax)));
  }
  if (refreshMoves && !isEgg(m)) {
    const next = movesAtLevel(sp, lv);
    if (next.length) m.moves = next.map(slotFor);
  }
}

/** 手持ちの指定枠を先頭（0番目）へ入れ替える */
export function makePartyLead(save: SaveData, slot: number): boolean {
  if (slot <= 0 || slot >= save.party.length) return false;
  const tmp = save.party[0];
  save.party[0] = save.party[slot];
  save.party[slot] = tmp;
  return true;
}

/** 手持ちの指定枠をボックスへ送る（戦えるモンスターが 0 匹にならないよう保護） */
export function sendPartySlotToBox(save: SaveData, slot: number): { ok: boolean; box?: number; error?: string } {
  if (slot < 0 || slot >= save.party.length) return { ok: false, error: '指定枠がありません' };
  const remainingAlive = save.party.filter((m, i) => i !== slot && !isFainted(m)).length;
  if (save.party.length <= 1 || remainingAlive === 0) {
    return { ok: false, error: '戦えるモンスターを最低 1 匹は手持ちに残す必要があります' };
  }
  const b = firstFreeBoxIndex(save);
  if (b < 0) return { ok: false, error: 'ボックスがいっぱいです' };
  const [removed] = save.party.splice(slot, 1);
  fullHeal(removed);
  save.boxes[b].push(removed);
  return { ok: true, box: b };
}

/** 手持ち全員の現在実数値サマリーを返す（コンソール確認用） */
export function partySummary(save: SaveData) {
  return save.party.map((m, i) => ({
    slot: i,
    species: m.species,
    name: speciesOf(m).name,
    form: m.formKey ?? null,
    level: m.level,
    nature: m.nature,
    ability: m.ability,
    item: m.item,
    moves: m.moves.map((x) => x.id),
    stats: calcStats(m),
  }));
}

/** ストーリー中の検証用コンソール API を __game.debug に生やす */
export function attachDebugApi(
  game: { save: SaveData; debug?: Record<string, unknown> },
  openSpawner: () => void,
): void {
  const api = {
    enable(): boolean {
      setDebugMode(true);
      return isDebugMode();
    },
    disable(): boolean {
      setDebugMode(false);
      return isDebugMode();
    },
    isDebug(): boolean {
      return isDebugMode();
    },
    openSpawner(): void {
      openSpawner();
    },
    spawn(speciesId: string, opts: Omit<DebugSpawnOptions, 'speciesId'> = {}): SpawnResult {
      return spawnDebugMonster(game.save, { ...opts, speciesId });
    },
    heal(): void {
      healParty(game.save);
    },
    setLevel(slot: number, level: number, refreshMoves = false): Monster | null {
      const m = game.save.party[slot];
      if (!m) return null;
      setMonsterLevel(m, level, refreshMoves);
      return m;
    },
    party() {
      return partySummary(game.save);
    },
    listSpecies(query = '') {
      return filterSpecies({ query }).map((s) => ({
        num: s.num,
        id: s.id,
        name: s.name,
        region: regionOfSpecies(s),
        types: s.types,
        bst: bstOf(s),
      }));
    },
  };
  game.debug = { ...(game.debug ?? {}), ...api };
}
