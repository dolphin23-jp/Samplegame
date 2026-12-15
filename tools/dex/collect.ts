/**
 * 図鑑ページ（tools/dex/index.html）の データを ゲームの データから つくる。
 * 種族・技・特性・持ち物・出現表を そのまま 読むので、バランス調整の あとは ビルドしなおす だけで ページも かわる。
 *  - ビルド: tools/dex/plugin.ts が dist/dex/ に 出す（GitHub Pages の /Samplegame/dex/）
 *  - 手もと: node tools/dex/build.mjs <出力先>（アーティファクト用。絵を 1 枚に まとめるときは --atlas）
 */
import { ABILITIES } from '../../src/data/abilities';
import { MIHATE_DEX } from '../../src/data/dexMihate';
import { ITEMS } from '../../src/data/items';
import { canLearnTm, learnsetOf } from '../../src/data/learnsets';
import { MOVES } from '../../src/data/moves';
import type { EvoMethod, SpeciesData } from '../../src/data/schema';
import { ALL_SPECIES_LIST, SPECIES } from '../../src/data/species';
import { TYPE_NAMES } from '../../src/data/types';
import { MIHATE_MAPS } from '../../src/world/mihate';
import { ALL_MAPS } from '../../src/world/maps/index';
import type { EncSlot, Encounters, MapDef } from '../../src/world/types';

const AREA: Record<string, string> = { hatenashi: 'ハテナシの はら', undercity: 'ソコゾラ', snowforest: 'こおりの みずうみ', isles: 'ミシラズの うみ' };
const TIME: Record<string, string> = { morning: 'あさ', day: 'ひる', evening: 'ゆうがた', night: 'よる' };
const WEATHER: Record<string, string> = { rain: 'あめ', storm: 'あらし', fog: 'きり', snow: 'ゆき', sand: 'すなあらし', sun: 'はれ', clear: 'はれ', cloudy: 'くもり' };
const METHOD: Record<keyof Encounters, string> = { grass: 'くさむら', water: 'みずの うえ', cave: 'どうくつ' };

const join = (a: readonly string[] | undefined, dict: Record<string, string>) => (a ?? []).map((x) => dict[x] ?? x).join('・');

function evoHow(e: EvoMethod): string {
  const c: string[] = [];
  const r = e as EvoMethod & Record<string, unknown>;
  if (typeof r.level === 'number') c.push(`Lv${r.level}`);
  if (typeof r.item === 'string') c.push(`${ITEMS[r.item]?.name ?? r.item}を つかう`);
  if (typeof r.heldItem === 'string') c.push(`${ITEMS[r.heldItem]?.name ?? r.heldItem}を もたせて レベルアップ`);
  else if (r.levelUp && typeof r.level !== 'number') c.push('レベルアップ');
  if (r.friendship) c.push('なつき');
  if (Array.isArray(r.area)) c.push(`${join(r.area as string[], AREA)}で`);
  if (Array.isArray(r.time)) c.push(join(r.time as string[], TIME));
  if (Array.isArray(r.weather)) c.push(`${join(r.weather as string[], WEATHER)}の とき`);
  if (r.campaign) c.push('ミハテのみ');
  return c.join(' ');
}

export interface DexData {
  built: string;
  species: ReturnType<typeof speciesRow>[];
  moves: ReturnType<typeof moveRow>[];
  places: PlaceRow[];
}

const TM_MOVES = Object.values(MOVES).filter((m) => m.tm).sort((a, b) => (a.tm ?? 0) - (b.tm ?? 0));
const mdex = new Map(MIHATE_DEX.map((id, i) => [id, i + 1]));
const ab = (id?: string) => (id ? { n: ABILITIES[id]?.name ?? id, d: ABILITIES[id]?.desc ?? '' } : null);

function speciesRow(s: SpeciesData) {
  return {
    id: s.id, num: s.num, md: mdex.get(s.id) ?? null, name: s.name, form: s.formName ?? null,
    types: s.types.map((t) => TYPE_NAMES[t]), base: s.base,
    abil: s.abilities.map(ab), hidden: ab(s.hidden),
    cat: s.dex.category, h: s.dex.height, w: s.dex.weight, text: s.dex.text,
    growth: s.growth, catchRate: s.catchRate, rarity: s.rarity, habitat: s.habitat, ride: !!s.ride,
    prevo: s.prevo ?? null,
    evo: (s.evo ?? []).map((e) => ({ to: e.to, how: evoHow(e) })),
    forms: (s.forms ?? []).map((f) => f.name ?? f.key),
    /** レベルで 覚える 技 [レベル, 技 id] */
    ls: learnsetOf(s),
    /** わざマシンで 覚える 技 id */
    tm: TM_MOVES.filter((m) => canLearnTm(s, m.id)).map((m) => m.id),
    egg: s.eggMoves ?? [],
  };
}

const CAT: Record<string, string> = { phys: 'ぶつり', spec: 'とくしゅ', status: 'へんか' };
function moveRow(m: (typeof MOVES)[string]) {
  return {
    id: m.id, name: m.name, type: TYPE_NAMES[m.type], cat: CAT[m.cat] ?? m.cat,
    power: m.power || null, acc: m.acc || null, pp: m.pp, prio: m.prio ?? 0, tm: m.tm ?? null,
    doubles: !!m.doubles, desc: m.desc,
  };
}

interface SlotRow { sp: string; how: string; min: number; max: number; pct: number; when: string }
interface PlaceRow { map: string; name: string; game: 'trial' | 'mihate'; lift: string; slots: SlotRow[] }

function slotsOf(enc: Encounters): SlotRow[] {
  const out: SlotRow[] = [];
  for (const how of Object.keys(METHOD) as (keyof Encounters)[]) {
    const list: EncSlot[] = enc[how] ?? [];
    const total = list.reduce((a, s) => a + s.weight, 0) || 1;
    for (const s of list) {
      const when = [join(s.time, TIME), s.weather?.length ? `${join(s.weather, WEATHER)}の とき` : ''].filter(Boolean).join(' ');
      out.push({ sp: s.species, how: METHOD[how], min: s.min, max: s.max, pct: Math.round((s.weight / total) * 100), when });
    }
  }
  return out;
}

function placeRow(def: MapDef, game: PlaceRow['game']): PlaceRow | null {
  const tables = [...(def.encounters ? [def.encounters] : []), ...(def.zones ?? []).map((z) => z.encounters)];
  if (!tables.length) return null;
  // おなじ 種族・方法・時間は まとめる（広い マップの 範囲ごとの 表）
  const merged = new Map<string, SlotRow>();
  for (const t of tables) for (const s of slotsOf(t)) {
    const k = `${s.sp}|${s.how}|${s.when}`;
    const o = merged.get(k);
    if (!o) merged.set(k, { ...s });
    else { o.min = Math.min(o.min, s.min); o.max = Math.max(o.max, s.max); o.pct = Math.max(o.pct, s.pct); }
  }
  const lift = Object.entries(def.wildLift ?? {}).sort((a, b) => Number(a[0]) - Number(b[0])).map(([k, v]) => `あかし ${k} こ で +${v}`).join('、');
  return { map: def.id, name: def.name, game, lift, slots: [...merged.values()].filter((s) => SPECIES[s.sp]) };
}

export function collectDex(): DexData {
  const places = [
    ...ALL_MAPS.map((m) => placeRow(m, 'trial')),
    ...MIHATE_MAPS.map((m) => placeRow(m, 'mihate')),
  ].filter((p): p is PlaceRow => !!p && p.slots.length > 0);
  const used = new Set(ALL_SPECIES_LIST.flatMap((s) => [...learnsetOf(s).map(([, id]) => id), ...(s.eggMoves ?? [])]));
  for (const m of TM_MOVES) used.add(m.id);
  return {
    built: new Date().toISOString(),
    species: ALL_SPECIES_LIST.map(speciesRow),
    moves: Object.values(MOVES).filter((m) => used.has(m.id)).map(moveRow),
    places,
  };
}
