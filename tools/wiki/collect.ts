/**
 * 攻略ページ（tools/wiki/index.html）の データを ゲームの データから つくる。
 * マップ・トレーナー・依頼・つぎの 目あて・道具・店・しかけ などは ぜんぶ ゲームの データ（と 台本を ためした 結果 probe.ts）から。
 * 手で 書いた 文（攻略の 流れ・しかけの とき方）は tools/wiki/content/ に あり、ゲームの id で さす（tests/wikiExport.test.ts が しらべる）。
 *  - ビルド: tools/wiki/plugin.ts が dist/wiki/ に 出す（GitHub Pages の /Samplegame/wiki/）
 *  - 手もと: node tools/wiki/build.mjs <出力先>（npm run wiki → tmp/wiki/）
 */
import { ABILITIES } from '../../src/data/abilities';
import { MIHATE_DEX } from '../../src/data/dexMihate';
import {
  EV_SPREADS, FACILITY_BANNED, FACILITY_EXCHANGE, FACILITY_MASTER, FACILITY_NAME, FACILITY_POINTS, MIHATE_RULE_BANNED,
} from '../../src/data/facility';
import { expForLevel } from '../../src/data/growth';
import { ITEMS } from '../../src/data/items';
import { MOVES } from '../../src/data/moves';
import { NATURES } from '../../src/data/natures';
import type { Growth, SpeciesData } from '../../src/data/schema';
import { ALL_SPECIES_LIST, SPECIES } from '../../src/data/species';
import { TYPES, TYPE_COLORS, TYPE_NAMES, typeMultiplier } from '../../src/data/types';
import { CHAIN_TIERS, SHINY_BASE, SHINY_CHARM, SHINY_CHARM_MULT } from '../../src/game/chain';
import { REST_TARGET, TIME_NAME, TIMES_OF_DAY } from '../../src/game/clock';
import * as daycare from '../../src/game/daycare';
import { DIFFICULTIES, DIFFICULTY_HELP, DIFFICULTY_NAME, EXTREME_SHARE_MIHATE, expShareRate, trainerLevelDelta } from '../../src/game/difficulty';
import {
  aiOf, evScaleOf, FACILITY_RULES, masterAt, masterTeam, pointsForWin, RULESET_NAME, rulesFor, tierOf, type FacilityRuleset,
} from '../../src/game/facility';
import { BOX_COUNT, BOX_SIZE } from '../../src/save/save';
import { EV_PRESETS } from '../../src/ui/trainingDesk';
import type { Cond, GoalDef, QuestDef } from '../../src/game/quests';
import { RESEARCH_LEVELS, RESEARCH_POINTS, RESEARCH_REVEAL, RESEARCH_REWARDS } from '../../src/game/research';
import { RELIEF_CAPSULES_BELOW, RELIEF_CAPSULES_TO, WHITEOUT_KEEP, WILD_PRIZE_PER_LEVEL } from '../../src/game/relief';
import { LOANER_MOUNT, RIDE_ENCOUNTER, SPEED } from '../../src/game/ride';
import { ROCK_DROP_CHANCE, ROCK_DROPS, TOOL_HINT } from '../../src/game/tools';
import { UKIIWA_FLOW } from '../../src/game/ukiiwa';
import * as ut from '../../src/game/utsuroi';
import { WEATHER_NAME } from '../../src/game/weather';
import { WILD_ITEM_CHANCE } from '../../src/game/wildItems';
import { ambienceIdsOf } from '../../src/world/ambience';
import { BUILDINGS } from '../../src/world/assets';
import { CAMPAIGNS, type CampaignDef } from '../../src/world/index';
import { MAPS as TRIAL_CH0 } from '../../src/world/maps/ch0';
import { MAPS as TRIAL_CH1 } from '../../src/world/maps/ch1';
import { MAPS as TRIAL_CH2 } from '../../src/world/maps/ch2';
import { MAPS as TRIAL_CH3 } from '../../src/world/maps/ch3';
import { MIHATE_AREAS } from '../../src/world/mihate/index';
import { OUTBREAK_MIN_BADGES, OUTBREAK_SHARE, TOKOHARU_RIFT_SHARE } from '../../src/world/outbreaks';
import { TOKOHARU_BOX_LEGEND_FLOOR, TOKOHARU_MYTHICAL_FLOOR, TOKOHARU_SUB_LEGEND_FLOOR } from '../../src/data/tokoharuObtain';
import { tokoharuInfo } from '../dex/tokoharu';
import { PARTNERS } from '../../src/world/trainers/partners';
import { AREA_WEATHER, NARROW_VIEW, TIDE_AREAS } from '../../src/world/weather';
import type { EncSlot, Encounters, MapDef, MapObj, TrainerDef, TrainerMon } from '../../src/world/types';
import { MIHATE_BADGES, BADGE_TYPES, badgeMotif } from '../../src/ui/trainerCard';
import { isBossTrainer, isTrialTrainer } from '../../src/game/difficulty';
import { probeAll, type ProbeEvent } from './probe';
import { CONTENT, type Content } from './content/index';
import { iceRoute, solvePuzzles, type AutoPuzzle } from './solve';
import { mapGfx } from './mapgfx';
import { wikiLayout, type WikiPlace } from './regions';
import { guideAuto, type AutoTable } from './guideAuto';
import { EV_MAX, EV_TOTAL, IV } from '../../src/game/monster';
import { MAX_LEVEL } from '../../src/data/growth';
import { ITEM_MAX, PARTY_MAX } from '../../src/game/state';
import { reliefFloor } from '../../src/game/relief';
import { CAST } from '../../src/world/mihate/cast';
import { HOSHIYOMI_LEVEL } from '../../src/world/mihate/postgame2/hoshiyomi';
import { collectMusic, type FsLike, type MusicData } from './music';
import {
  RANKED_PAIR_STATS,
  RANKED_SIM_META,
  RANKED_SPECIES_STATS,
  RANKED_TEAM_STATS,
  RANKED_TOP_PAIRS_BY_WR,
  type RankedSimMeta,
  type RankedSpeciesSimStat,
} from '../../src/data/rankedSimStats';
import { ALL_RANKED_TEAMS, type RankedRole } from '../../src/data/rankedTeams';
import {
  BUILD_LOG_METRICS,
  RANKED_SPECIES_GUIDES,
  RANKED_SPECIES_GUIDE_BY_ID,
  RANKED_TOP_BUILD_GUIDES,
  SPECIES_LOG_METRICS,
  type BuildLogMetrics,
  type RankedBuildGuide,
  type RankedSpeciesGuide,
  type SpeciesLogMetrics,
} from './content/rankedCommentary';

// ------------------------------------------------------------ 小さな 道具
const tn = (t: string) => TYPE_NAMES[t as keyof typeof TYPE_NAMES] ?? t;
const WEATHER_JA: Record<string, string> = { ...WEATHER_NAME } as Record<string, string>;
const TIME_JA: Record<string, string> = { ...TIME_NAME };
const METHOD: Record<keyof Encounters, string> = { grass: 'くさむら', water: 'みずの うえ', cave: 'どうくつ' };
const join = (a: readonly string[] | undefined, dict: Record<string, string>) => (a ?? []).map((x) => dict[x] ?? x).join('・');

/** 地方ごとの 区域（ミハテは MIHATE_AREAS、体験版は 章） */
const AREA_NAME: Record<string, string> = {
  ch0: '序章 さとやま', ch1: '第1章 カザミ〜カネヤマ', ch2: '第2章 ミナト〜ホムラ', ch3: '第3章 ツキミヤ〜てんくう',
  prologue: '序章 ニイハリ', motoi: 'モトイ', hatenashi: '第1幕 ハテナシ（ひがし）', ashinami: '第1幕 アシナミ（にし）', benigara: '第1幕 ベニガラ（みなみ）',
  midpoint: '中盤 ヒトスジの わたし', yotsutsuji: 'ヨツツジ', isago: '第2幕 イサゴ（にし）', neyuki: '第2幕 ネユキ（ひがし）', sokozora: '第2幕 ソコゾラ（みなみ）',
  noroshi: '第3幕 ノロシ', mishirazu: '第3幕 ミシラズ（にし）', amanofuchi: '第3幕 あまのふち（ひがし）', climax: '山場（ふうじ しょこ・きりの ね）',
  toomi: '終章 トオミじま', tensoku: '終章 てんそくの とう', postgame: 'クリア後 ソラツギへ', utsuroi: 'クリア後 うつろいの いせき', postgame2: 'クリア後 さいせん',
  irai: '依頼の ばしょ',
};

export interface Ref { t: string; id: string }

// ------------------------------------------------------------ 種族（名前と 絵の ための 小さな 表）
function speciesMini() {
  const md = new Map(MIHATE_DEX.map((id, i) => [id, i + 1]));
  const tk = new Set(tokoharuInfo().ids);
  return Object.fromEntries(ALL_SPECIES_LIST.map((s) => [s.id, { n: s.name + (s.formName ? `（${s.formName}）` : ''), t: s.types.map(tn), num: s.num, md: md.get(s.id) ?? null, ...(tk.has(s.id) ? { tk: 1 } : {}) }]));
}

// ------------------------------------------------------------ 条件の 文
interface Ctx { campaign: CampaignDef; flagText: Map<string, string>; mapName: (id: string) => string }

function badgeName(id: string): string {
  const mb = MIHATE_BADGES.find((b) => b.id === id);
  if (mb) return mb.name;
  const m = /^b([1-8])$/.exec(id);
  if (m) return `${tn(BADGE_TYPES[Number(m[1]) - 1])}の あかし（${m[1]}つめ）`;
  return id;
}

export function condText(c: Cond | undefined, ctx: Ctx): string {
  if (!c) return '';
  const p: string[] = [];
  if (c.flag !== undefined) p.push(ctx.flagText.get(c.flag) ?? `（すすみぐあい ${c.flag}）`);
  if (c.notFlag !== undefined) p.push(`まだ ${ctx.flagText.get(c.notFlag) ?? c.notFlag} でない`);
  if (c.badges !== undefined) p.push(`あかし ${c.badges}こ いじょう`);
  if (c.badge !== undefined) p.push(`${badgeName(c.badge)}を もつ`);
  if (c.item) p.push(`${ITEMS[c.item[0]]?.name ?? c.item[0]}を ${c.item[1]}こ もつ`);
  if (c.caught !== undefined) p.push(`${SPECIES[c.caught]?.name ?? c.caught}を つかまえる`);
  if (c.dex !== undefined) p.push(`ずかんで ${c.dex}しゅるい つかまえる`);
  if (c.show) {
    const s = c.show;
    const what = [s.species ? SPECIES[s.species]?.name ?? s.species : '', s.type ? `${tn(s.type)}タイプの` : '', s.minLevel ? `レベル ${s.minLevel} いじょうの` : '', s.time ? `${TIME_JA[s.time]}に` : ''].filter(Boolean).join(' ');
    p.push(`${what || ''} モンスターを みせる`.trim());
  }
  if (c.visited !== undefined) p.push(`${ctx.mapName(c.visited)}に いく`);
  if (c.landmark !== undefined) p.push(`めじるし「${c.landmark}」を みつける`);
  if (c.time) p.push(`${join(c.time, TIME_JA)}の あいだ`);
  if (c.weather) p.push(`${join(c.weather, WEATHER_JA)}の ひ`);
  if (c.quest !== undefined) p.push(`依頼「${ctx.campaign.quests.find((q) => q.id === c.quest)?.title ?? c.quest}」を おえる`);
  if (c.all?.length) p.push(c.all.map((x) => condText(x, ctx)).join(' と '));
  if (c.any?.length) p.push(`（${c.any.map((x) => condText(x, ctx)).join(' か ')}）`);
  return p.join('、');
}

/** 条件の 中の マップ・道具・種族の id（ページで リンクに する） */
function condRefs(c: Cond | undefined, out: Ref[] = []): Ref[] {
  if (!c) return out;
  if (c.visited) out.push({ t: 'map', id: c.visited });
  if (c.item) out.push({ t: 'item', id: c.item[0] });
  if (c.caught) out.push({ t: 'sp', id: c.caught });
  if (c.show?.species) out.push({ t: 'sp', id: c.show.species });
  for (const x of [...(c.all ?? []), ...(c.any ?? [])]) condRefs(x, out);
  return out;
}

/** 目あての キー（until の はじめの フラグ・証・行き先）。手で 書いた 文は これで 目あてを さす */
export function goalKey(g: GoalDef): string {
  const walk = (c: Cond): string | null => {
    if (c.flag) return c.flag;
    if (c.badge) return `badge:${c.badge}`;
    if (c.visited) return `visited:${c.visited}`;
    if (c.badges !== undefined) return `badges:${c.badges}`;
    for (const x of [...(c.all ?? []), ...(c.any ?? [])]) { const k = walk(x); if (k) return k; }
    return null;
  };
  return walk(g.until) ?? g.text;
}

/** つぎの 目あての 名前（おなじ ものが あれば 2ばんめ いこうに #2…） */
export function goalKeys(goals: readonly GoalDef[]): string[] {
  const seen = new Map<string, number>();
  return goals.map((g) => {
    const k = goalKey(g);
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return n === 1 ? k : `${k}#${n}`;
  });
}

// ------------------------------------------------------------ 出現
interface SlotRow { sp: string; how: string; min: number; max: number; pct: number; when: string }
function slotsOf(enc: Encounters): SlotRow[] {
  const out: SlotRow[] = [];
  for (const how of Object.keys(METHOD) as (keyof Encounters)[]) {
    const list: EncSlot[] = enc[how] ?? [];
    const total = list.reduce((a, s) => a + s.weight, 0) || 1;
    for (const s of list) {
      const when = [join(s.time, TIME_JA), s.weather?.length ? `${join(s.weather, WEATHER_JA)}の とき` : ''].filter(Boolean).join(' ');
      out.push({ sp: s.species, how: METHOD[how], min: s.min, max: s.max, pct: Math.round((s.weight / total) * 100), when });
    }
  }
  return out;
}
function mapSlots(def: MapDef): SlotRow[] {
  const tables = [...(def.encounters ? [def.encounters] : []), ...(def.zones ?? []).map((z) => z.encounters)];
  const merged = new Map<string, SlotRow>();
  for (const t of tables) for (const s of slotsOf(t)) {
    const k = `${s.sp}|${s.how}|${s.when}`;
    const o = merged.get(k);
    if (!o) merged.set(k, { ...s });
    else { o.min = Math.min(o.min, s.min); o.max = Math.max(o.max, s.max); o.pct = Math.max(o.pct, s.pct); }
  }
  return [...merged.values()].filter((s) => SPECIES[s.sp]);
}

// ------------------------------------------------------------ トレーナー
const monRow = (m: TrainerMon) => ({
  sp: m.species, lv: m.level,
  ...(m.moves ? { mv: m.moves.map((id) => MOVES[id]?.name ?? id) } : {}),
  ...(m.item ? { it: m.item } : {}),
  ...(m.ability ? { ab: ABILITIES[m.ability]?.name ?? m.ability } : {}),
  ...(m.nature ? { na: m.nature } : {}),
  ...(m.evs ? { ev: m.evs } : {}),
});

function trainerRow(t: TrainerDef) {
  return {
    id: t.id, cls: t.cls, name: t.name, sprite: t.sprite, ai: t.ai ?? 1, prize: t.prize ?? null, double: t.format === 'double',
    boss: isBossTrainer(t), trial: isTrialTrainer(t), items: (t.items ?? []).map((i) => ITEMS[i]?.name ?? i),
    ...(t.bgm ? { bgm: t.bgm } : {}),
    ...(t.eyeBgm ? { eyeBgm: t.eyeBgm } : {}),
    party: t.party.map(monRow),
    tiers: t.tiers ? Object.entries(t.tiers).map(([b, p]) => ({ b: Number(b), party: p.map(monRow) })).sort((a, b) => a.b - b.b) : null,
    intro: t.intro.replace(/\n/g, ''),
    where: [] as { map: string; x?: number; y?: number; how: 'eye' | 'talk' | 'event'; partner?: string; note?: string }[],
  };
}
export type TrainerRow = ReturnType<typeof trainerRow>;

// ------------------------------------------------------------ マップ
interface ItemPlace { x: number; y: number; item: string; n: number; hidden: boolean; cond: string; flag: string }
interface NpcRow { x: number; y: number; id: string | null; kind: string; who: string | null; text: string | null; ev: ProbeEvent[]; shops: Record<number, string[]>; quest?: string[]; herd?: { sp: string; lv: [number, number]; lead: boolean } }

function present(o: { hideIf?: string; showIf?: string }, ctx: Ctx): string {
  const p: string[] = [];
  if (o.showIf) p.push(`${ctx.flagText.get(o.showIf) ?? o.showIf} の あと`);
  if (o.hideIf) p.push(`${ctx.flagText.get(o.hideIf) ?? o.hideIf} まで`);
  return p.join('・');
}

function linksOf(def: MapDef): { to: string; how: string }[] {
  const out = new Map<string, string>();
  const add = (to: string, how: string) => { if (to && to !== def.id && !out.has(to)) out.set(to, how); };
  for (const d of ['n', 's', 'e', 'w'] as const) { const e = def.edges?.[d]; if (e) add(e.to, { n: 'きた', s: 'みなみ', e: 'ひがし', w: 'にし' }[d]); }
  for (const w of def.warps ?? []) add(w.to, w.when ? `でいりぐち（${[join(w.when.time, TIME_JA), join(w.when.weather, WEATHER_JA)].filter(Boolean).join('・')}だけ）` : 'でいりぐち');
  for (const o of def.objects ?? []) if (o.kind === 'building' && o.to) add(o.to, 'たてもの');
  for (const d of def.dives ?? []) add(d.to, d.up ? 'うきあがる' : 'もぐる（もぐりめん）');
  return [...out.entries()].map(([to, how]) => ({ to, how }));
}

function features(def: MapDef): string[] {
  const f: string[] = [];
  if (def.fogs?.length) f.push('まよいぎり');
  if (def.winds?.length) f.push(def.winds.some((w) => w.water) ? 'はやせ' : 'かぜみち');
  if (def.tides) f.push('しおの みちひき');
  if (def.updrafts?.length) f.push('じょうしょうきりゅう');
  if (def.ukiiwa?.length) f.push('うきいわ');
  if (def.darkness || def.dark) f.push('くらやみ');
  if (def.darkness?.beams?.length) f.push('ひかりの すじ');
  if (def.dives?.length) f.push('もぐれる ふち');
  if (def.glides?.length) f.push('とびだしだい');
  if (def.gates?.length) f.push('うちがわの もん');
  if (def.pens?.length) f.push('むれおい');
  if (def.rows.some((r) => r.includes('i'))) f.push('こおりの ゆか');
  if (def.rows.some((r) => r.includes('B'))) f.push('とげの しげみ（やぶきりナタ）');
  if (def.rows.some((r) => r.includes('k'))) f.push('ひびの いわ（いわわりづち）');
  if (def.rows.some((r) => r.includes('Z'))) f.push('つたの かべ（よじのぼりづな）');
  if (def.rows.some((r) => /[dN]/.test(r))) f.push('やわらかい すな・ふかい ゆき（のりくら）');
  if (def.rows.some((r) => /[~w]/.test(r))) f.push('みず（うきぐ）');
  return f;
}

async function mapRow(def: MapDef, campaign: 'trial' | 'mihate', area: string, ctx: Ctx, trainers: Map<string, TrainerRow>) {
  const items: ItemPlace[] = [];
  const npcs: NpcRow[] = [];
  const signs: { x: number; y: number; text: string; landmark?: string; board?: string }[] = [];
  const symbols: { x: number; y: number; sp: string; lv: number; legend: boolean; cond: string; build?: unknown }[] = [];
  const trainerObjs: { x: number; y: number; id: string; sight: number; cond: string }[] = [];
  const buildings: { x: number; y: number; w: number; h: number; to?: string }[] = [];
  const landmarks = new Map<string, { id: string; x: number; y: number; what: string }>();
  const lm = (id: string, x: number, y: number, what: string | null | undefined) => { if (!landmarks.has(id)) landmarks.set(id, { id, x, y, what: (what ?? '').replace(/\n/g, ' ').slice(0, 60) }); };
  const texts: { k: string; t: string }[] = [];
  const probe = async (o: MapObj | null, script: Parameters<typeof probeAll>[0], kind: string, x: number, y: number, id: string | null, text: string | null, extra: Partial<NpcRow> = {}) => {
    const r = await probeAll(script, { map: def.id, x, y });
    for (const t of r.texts) texts.push({ k: `${x},${y}`, t });
    for (const e of r.events) {
      if (e.k === 'battle') {
        const tr = trainers.get(e.id);
        if (tr && !tr.where.some((w) => w.map === def.id && w.how !== 'eye')) tr.where.push({ map: def.id, x, y, how: o?.kind === 'npc' || o?.kind === 'trainer' ? 'talk' : 'event', ...(e.partner ? { partner: e.partner } : {}) });
      }
      if (e.k === 'landmark') lm(e.id, x, y, text ?? r.texts[0]);
    }
    const useful = r.events.filter((e) => e.k !== 'warp' || kind !== 'onEnter');
    if (o === null && !useful.length) return;
    npcs.push({ x, y, id, kind, who: r.speaker ?? null, text, ev: useful, shops: r.shops, ...extra });
  };
  if (def.onEnter) await probe(null, def.onEnter, 'onEnter', 0, 0, null, null);
  for (const o of def.objects ?? []) {
    const cond = present(o, ctx);
    switch (o.kind) {
      case 'item': items.push({ x: o.x, y: o.y, item: o.item, n: o.count ?? 1, hidden: !!o.hidden, cond, flag: o.flag }); break;
      case 'trainer': {
        trainerObjs.push({ x: o.x, y: o.y, id: o.trainer, sight: o.sight, cond });
        const tr = trainers.get(o.trainer);
        if (tr && !tr.where.some((w) => w.map === def.id && w.how === 'eye')) tr.where.push({ map: def.id, x: o.x, y: o.y, how: 'eye' });
        break;
      }
      case 'symbol': symbols.push({ x: o.x, y: o.y, sp: o.species, lv: o.level, legend: !!o.legend, cond, ...(o.build ? { build: o.build } : {}) }); break;
      case 'sign':
        signs.push({ x: o.x, y: o.y, text: o.text.replace(/\n/g, ' '), ...(o.landmark ? { landmark: o.landmark } : {}), ...(o.questBoard ? { board: o.questBoard } : {}) });
        if (o.landmark) lm(o.landmark, o.x, o.y, o.text);
        break;
      case 'building': {
        const b = BUILDINGS[o.sprite];
        buildings.push({ x: o.x, y: o.y, w: b?.w ?? 3, h: b?.h ?? 3, ...(o.to ? { to: o.to } : {}) });
        break;
      }
      case 'decor':
        if (o.landmark) lm(o.landmark, o.x, o.y, o.text);
        if (o.script) await probe(o, o.script, 'decor', o.x, o.y, null, o.text ?? null);
        else if (o.text && o.landmark) signs.push({ x: o.x, y: o.y, text: o.text.replace(/\n/g, ' '), landmark: o.landmark });
        break;
      case 'npc':
        if (o.script) await probe(o, o.script, 'npc', o.x, o.y, o.id ?? null, o.text ?? null, o.herd ? { herd: { sp: o.herd.species, lv: o.herd.level, lead: !!o.herd.lead } } : {});
        else if (o.herd) npcs.push({ x: o.x, y: o.y, id: o.id ?? null, kind: 'npc', who: null, text: o.text ?? null, ev: [], shops: {}, herd: { sp: o.herd.species, lv: o.herd.level, lead: !!o.herd.lead } });
        break;
      case 'trigger': await probe(o, o.script, 'trigger', o.x, o.y, null, null); break;
    }
  }
  for (const p of def.pens ?? []) if (p.script) await probe(null, p.script, 'pen', p.x, p.y, null, null);
  const slots = mapSlots(def);
  const lift = Object.entries(def.wildLift ?? {}).sort((a, b) => Number(a[0]) - Number(b[0])).map(([k, v]) => ({ b: Number(k), add: v }));
  return {
    id: def.id, name: def.name, c: campaign, area, theme: def.theme, indoor: !!def.indoor || def.theme === 'indoor',
    w: Math.max(...def.rows.map((r) => r.length)), h: def.rows.length, rows: def.rows,
    weather: def.weather ?? null, wArea: def.area ?? null, dark: !!(def.dark || def.darkness),
    bgm: def.bgm ?? null, bgmNight: def.bgmNight ?? null,
    amb: ambienceIdsOf(def),
    fly: !!def.fly, mapIf: def.mapIf ?? null, noRide: !!def.noRide,
    links: linksOf(def), warps: [...(def.warps ?? []).map((w) => ({ x: w.x, y: w.y, to: w.to, tx: w.tx, ty: w.ty, ...(w.when ? { when: [join(w.when.time, TIME_JA), join(w.when.weather, WEATHER_JA)].filter(Boolean).join('・') } : {}) })), ...(def.dives ?? []).map((d) => ({ x: d.x, y: d.y, to: d.to, dive: d.up ? 'up' : 'down' }))],
    buildings, items, trainers: trainerObjs, npcs, signs, symbols, landmarks: [...landmarks.values()],
    slots, lift, rate: def.rate ?? null,
    feat: features(def),
    texts,
    // ちずの 絵と しるし（tools/wiki/mapgfx.ts・ui/map.js）: 地面・建物・人・はしの 出口、出現の 範囲（zn）と マップ全体の 出現（bs）
    gx: mapGfx(def),
    zn: (def.zones ?? []).map((z) => ({ x: z.x, y: z.y, w: z.w, h: z.h, slots: slotsOf(z.encounters).filter((s) => SPECIES[s.sp]), cond: present(z, ctx) })),
    bs: def.encounters ? slotsOf(def.encounters).filter((s) => SPECIES[s.sp]) : [],
  };
}
export type MapRow = Awaited<ReturnType<typeof mapRow>>;

// ------------------------------------------------------------ 依頼・目あて
function questRow(q: QuestDef, ctx: Ctx) {
  return {
    id: q.id, title: q.title, kind: q.kind, story: !!q.story, repeat: q.repeat ?? null, summary: q.summary.replace(/\n/g, ''),
    giver: { map: q.giver.map, npc: q.giver.npc ?? null, board: q.giver.board ?? null, name: q.giver.name },
    unlock: condText(q.unlock, ctx), unlockRefs: condRefs(q.unlock),
    steps: q.steps.map((st) => ({
      text: st.text, done: condText(st.done, ctx), refs: condRefs(st.done),
      where: st.where ?? st.talk?.map ?? st.done?.visited ?? null,
      talk: st.talk ? { map: st.talk.map, name: st.talk.name ?? null, take: st.talk.take ?? null } : null,
    })),
    reward: { items: q.reward.items ?? [], money: q.reward.money ?? 0, flag: q.reward.flag ?? null, research: q.reward.research ?? 0 },
    gives: q.gives ?? [], takes: q.takes ?? [],
  };
}

function goalRow(g: GoalDef, i: number, ctx: Ctx) {
  return {
    i, key: goalKey(g), text: g.text, target: g.target ?? null, group: g.group ?? null,
    until: condText(g.until, ctx), when: condText(g.when, ctx), refs: condRefs(g.until),
  };
}

// ------------------------------------------------------------ しくみ
function mechanics() {
  const growths: Growth[] = ['fast', 'medium_fast', 'medium_slow', 'slow', 'erratic', 'fluctuating'];
  const levels = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  return {
    types: TYPES.map((t) => ({ id: t, n: TYPE_NAMES[t], c: TYPE_COLORS[t] })),
    chart: TYPES.map((a) => TYPES.map((d) => typeMultiplier(a, d))),
    natures: NATURES.map((n) => ({ n: n.name, up: n.up, down: n.down })),
    growth: growths.map((g) => ({ g, exp: levels.map((l) => expForLevel(g, l)) })), growthLevels: levels,
    difficulty: DIFFICULTIES.map((d) => ({
      id: d, n: DIFFICULTY_NAME[d], help: DIFFICULTY_HELP[d],
      delta: trainerLevelDelta(d), deltaMihate: trainerLevelDelta(d, { id: 'mh_x' }),
      share: expShareRate(d, 'soratsugi'), shareMihate: expShareRate(d, 'mihate'),
    })),
    extremeShareMihate: EXTREME_SHARE_MIHATE,
    chain: { base: SHINY_BASE, tiers: CHAIN_TIERS, charm: SHINY_CHARM, charmMult: SHINY_CHARM_MULT },
    daycare: {
      max: daycare.DAYCARE_MAX, check: daycare.EGG_CHECK_STEPS, same: daycare.EGG_CHANCE_SAME, other: daycare.EGG_CHANCE_OTHER,
      hidden: daycare.HIDDEN_INHERIT, charm: daycare.NATURE_CHARM, warm: daycare.WARM_ABILITIES.map((a) => ABILITIES[a]?.name ?? a),
      fee: [daycare.FEE_BASE, daycare.FEE_PER_LEVEL], groups: daycare.EGG_GROUP_NAME,
    },
    research: { points: RESEARCH_POINTS, levels: RESEARCH_LEVELS, reveal: RESEARCH_REVEAL, rewards: RESEARCH_REWARDS },
    relief: { prize: WILD_PRIZE_PER_LEVEL, keep: WHITEOUT_KEEP, capsBelow: RELIEF_CAPSULES_BELOW, capsTo: RELIEF_CAPSULES_TO },
    ride: { loaner: LOANER_MOUNT, speed: SPEED, enc: RIDE_ENCOUNTER, mounts: ALL_SPECIES_LIST.filter((s) => s.ride).map((s) => s.id) },
    tools: { hint: TOOL_HINT, rockDrops: ROCK_DROPS, rockChance: ROCK_DROP_CHANCE },
    times: TIMES_OF_DAY.map((t) => ({ id: t, n: TIME_JA[t] })), rest: REST_TARGET,
    weather: WEATHER_JA, areaWeather: AREA_WEATHER, tideAreas: TIDE_AREAS, narrow: NARROW_VIEW,
    outbreak: { share: OUTBREAK_SHARE, minBadges: OUTBREAK_MIN_BADGES },
    wildItem: WILD_ITEM_CHANCE, ukiiwa: UKIIWA_FLOW,
  };
}

function facility() {
  const rules = FACILITY_RULES;
  const pts = [1, 7, 8, 14, 21, 28, 35, 49].map((n) => ({ n, ...pointsForWin(n, rules.single), master: masterAt(n) }));
  const set = (s: { species: string; ability: string; item: string; nature: string; ev: keyof typeof EV_SPREADS; moves: readonly string[] }) => ({
    sp: s.species, ab: ABILITIES[s.ability]?.name ?? s.ability, it: s.item, na: s.nature, ev: s.ev, mv: s.moves.map((m) => MOVES[m]?.name ?? m),
  });
  return {
    name: FACILITY_NAME, banned: FACILITY_BANNED, bannedMihate: MIHATE_RULE_BANNED,
    rules: Object.values(rules).map((r) => ({ format: r.format, team: r.teamSize, level: r.level, round: r.roundLength })),
    points: FACILITY_POINTS, pts,
    rounds: [0, 1, 2, 3, 4, 5].map((r) => ({ r: r + 1, tier: tierOf(r), ai: aiOf(r), aiD: aiOf(r, 'double'), ev: evScaleOf(r), evD: evScaleOf(r, 'double') })),
    master: { name: FACILITY_MASTER.name, cls: FACILITY_MASTER.cls },
    /** ルールの 組ごと（かざしるべ・ミハテ・いっぱんせん・レンタルバトル・てんかいせん） */
    modes: (['open', 'mihate', 'standard', 'factory', 'ubers'] as FacilityRuleset[]).map((rs) => {
      const r = rulesFor('single', rs);
      return {
        id: rs, name: RULESET_NAME[rs], banned: [...r.banned], maxBst: r.maxBst ?? null, rental: !!r.rental, ubers: !!r.allowUbers,
        mihateOnly: !!r.allowed,
        teams: {
          silver: masterTeam('silver', 'single', rs).map(set), gold: masterTeam('gold', 'single', rs).map(set),
          dsilver: masterTeam('silver', 'double', rs).map(set), dgold: masterTeam('gold', 'double', rs).map(set),
        },
      };
    }),
    exchange: FACILITY_EXCHANGE,
    evSpreads: EV_SPREADS,
    evPresets: EV_PRESETS.map((p) => ({ label: p.label, evs: p.evs })),
    boxes: { count: BOX_COUNT, size: BOX_SIZE },
  };
}

function utsuroi() {
  return {
    rules: ut.RULE_NAME, modes: ut.MODE_NAME, motikomi: { ...ut.MOTIKOMI }, rental: ut.RENTAL, restEvery: ut.REST_EVERY, masterEvery: ut.MASTER_EVERY,
    lossKeep: ut.LOSS_KEEP, startBag: ut.START_BAG,
    shards: [1, 5, 10, 20, 30, 50].map((f) => ({ f, floor: ut.SHARDS.floor(f), master: ut.isMasterFloor(f) ? ut.SHARDS.master(f) : null })), shardTrainer: ut.SHARDS.trainer,
    titles: ut.TITLES, ruinsOnly: ut.RUINS_ONLY, utsushimiFloor: ut.UTSUSHIMI_FLOOR, fossils: ut.FOSSIL_SPECIES, fossilLevel: ut.FOSSIL_LEVEL,
    levels: [1, 5, 10, 20, 30, 50].map((f) => ({ f, m: ut.wildLevels('motikomi', f), g: ut.wildLevels('genchi', f) })),
    exchange: ut.EXCHANGE,
  };
}

function tokoharuData(): WikiData['tokoharu'] {
  const t = tokoharuInfo();
  return { rift: t.rift.species, riftLv: t.rift.minLv, ruins: Object.fromEntries(Object.entries(t.ruins).map(([k, v]) => [k, v.map((r) => ({ rule: r.rule, floor: r.floor, min: r.min }))])) };
}

// ------------------------------------------------------------ 道具
function itemRows() {
  return Object.values(ITEMS).map((it) => ({
    id: it.id, name: it.name, pocket: it.pocket, price: it.price, desc: it.desc,
    ...(it.tmMove ? { tm: it.tmMove, tmName: MOVES[it.tmMove]?.name ?? it.tmMove, tmNo: MOVES[it.tmMove]?.tm ?? null } : {}),
    ...(it.heldType ? { ht: tn(it.heldType) } : {}),
  }));
}

export interface CharMedia {
  face?: string;
  faces: { label: string; file: string }[];
  spoilerFaces?: { label: string; file: string }[];
  trainer?: string;
  char?: string;
}

// ------------------------------------------------------------ まとめ
export interface WikiData {
  built: string;
  dexHref: string;
  /** 音声・顔絵・トレーナー絵の 置き場所（dist/wiki/ からは '../'） */
  assetBase: string;
  sprites: { dir: string } | { atlas: string; cols: number; index: Record<string, number> };
  species: ReturnType<typeof speciesMini>;
  items: ReturnType<typeof itemRows>;
  abilities: { id: string; n: string; d: string }[];
  mech: ReturnType<typeof mechanics>;
  facility: ReturnType<typeof facility>;
  utsuroi: ReturnType<typeof utsuroi>;
  /** トコハルの 種族の 手に いれかた（tools/dex/tokoharu.ts） */
  tokoharu: { rift: string[]; riftLv: number; ruins: Record<string, { rule: string; floor: number; min: number }[]> };
  badges: { id: string; c: 'trial' | 'mihate'; name: string; type: string; color: string; motif: string[] }[];
  areaName: Record<string, string>;
  camps: {
    id: 'trial' | 'mihate'; name: string; areas: { id: string; name: string; maps: string[] }[]; maps: MapRow[]; trainers: TrainerRow[];
    quests: ReturnType<typeof questRow>[]; goals: ReturnType<typeof goalRow>[]; landmarks: string[]; fly: string[]; dex: number;
    /** 全体図の 場所（tools/wiki/regions.ts） */
    layout: WikiPlace[];
  }[];
  /** ちずの 絵（ゲームの public/sprites/field/。手もとの 版は 1 枚に まとめた 絵） */
  fieldArt: { dir: string } | { atlas: string; w: number; h: number; index: Record<string, [number, number, number, number, number]> };
  partners: { id: string; name: string; party: ReturnType<typeof monRow>[] }[];
  auto: AutoPuzzle[];
  content: Content;
  lore: { n: number; title: string; where: string; phrase: string; map: string | null }[];
  /** 手がきの {種類:id} の ことば（lv・price・num・move・ab・char） */
  labels: Record<string, string>;
  /** 手がきの {種類:id} で 見つからなかった もの（tests/wikiExport.test.ts で 0 か しらべる） */
  missing: string[];
  puzzleIce: Record<string, { label: string; text: string; path: [number, number][] }[]>;
  /** ガイドの データの 表（content/types.ts の Section.auto。guideAuto.ts） */
  guideAuto: Record<string, AutoTable>;
  /** サウンドトラック（BGM・環境音・ジングル） */
  music: MusicData;
  /** キャラクターごとの 顔絵・表情・戦闘絵・歩く絵 */
  charMedia: Record<string, CharMedia>;
  /** トレーナー id → キャラクター id の 逆引き */
  trainerToChar: Record<string, string>;
  /** ランクバトル 1,200 構築・60,000 戦実測データ（個別ページ＆6→3 ティア表＆詳細解説カード用） */
  rankedSim: {
    meta: RankedSimMeta;
    species: Record<string, RankedSpeciesSimStat & {
      rank: number;
      tier: 'S' | 'A' | 'B' | 'C' | 'D';
      partners: { sp: string; picked: number; wr: number }[];
      guide?: Omit<RankedSpeciesGuide, 'id'> & { log?: SpeciesLogMetrics };
    }>;
    tierRows: { sp: string; tier: 'S' | 'A' | 'B' | 'C' | 'D'; wr: number; picked: number; pickRate: number; leadRate: number; teams: number; sets: number; topItem?: string; topMove?: string }[];
    buildGuides: (RankedBuildGuide & {
      archetype: string;
      trainer: string;
      rating: number;
      w: number;
      l: number;
      wr: number;
      members: { sp: string; role: RankedRole; ab: string; it: string; na: string; ev: string; mv: string[] }[];
      log?: BuildLogMetrics;
    })[];
    names: {
      mv: Record<string, [string, string]>;
      ab: Record<string, string>;
      it: Record<string, string>;
    };
  };
}

/** 手がきの 文を ぜんぶ たどる */
export function contentStrings(c: Content): string[] {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(c);
  return out;
}

/** {種類:id} を しらべて ことばに する */
function tokenLabels(
  camps: WikiData['camps'],
  badges: WikiData['badges'],
  nums: Record<string, number | string>,
  extra: string[] = [],
  autoKeys: Record<string, unknown> = {},
  musicIds: Set<string> = new Set(),
) {
  const labels: Record<string, string> = {};
  const missing: string[] = [];
  const maps = new Set(camps.flatMap((c) => c.maps.map((m) => m.id)));
  const trainers = new Map(camps.flatMap((c) => c.trainers.map((t) => [t.id, t] as const)));
  const quests = new Set(camps.flatMap((c) => c.quests.map((q) => q.id)));
  const goals = new Set(camps.flatMap((c) => c.goals.map((g) => `${c.id}:${g.key}`)));
  const puzzles = new Set(CONTENT.puzzles.map((p) => p.id));
  const badgeIds = new Set(badges.map((b) => b.id));
  const guides = new Set(CONTENT.guides.map((g) => g.id));
  const chars = new Map(CONTENT.characters.map((ch) => [ch.id, ch] as const));
  for (const str of [...contentStrings(CONTENT), ...extra]) {
    for (const [, kind, id] of str.matchAll(/\{(\w+):([^}]+)\}/g)) {
      const key = `${kind}:${id}`;
      let ok = true;
      switch (kind) {
        case 'map': ok = maps.has(id); break;
        case 'tr': ok = trainers.has(id); break;
        case 'item': ok = !!ITEMS[id]; break;
        case 'sp': ok = !!SPECIES[id]; break;
        case 'q': ok = quests.has(id); break;
        case 'badge': ok = badgeIds.has(id); break;
        case 'goal': ok = goals.has(id); break;
        case 'pz': ok = puzzles.has(id); break;
        case 'char': ok = chars.has(id); if (ok) labels[key] = chars.get(id)!.name; break;
        case 'move': ok = !!MOVES[id]; if (ok) labels[key] = MOVES[id].name; break;
        case 'ab': ok = !!ABILITIES[id]; if (ok) labels[key] = ABILITIES[id].name; break;
        case 'price': ok = !!ITEMS[id]?.price; if (ok) labels[key] = `${ITEMS[id].price.toLocaleString()}リン`; break;
        case 'num': ok = id in nums; if (ok) labels[key] = typeof nums[id] === 'number' ? nums[id].toLocaleString() : String(nums[id]); break;
        case 'g': ok = guides.has(id); if (ok) labels[key] = CONTENT.guides.find((g) => g.id === id)!.title; break;
        case 'tp': ok = id in TYPE_NAMES; if (ok) labels[key] = tn(id); break;
        case 'lv': {
          const [tid, b] = id.split('@');
          const t = trainers.get(tid);
          const party = b !== undefined ? t?.tiers?.find((x) => x.b === Number(b))?.party : t?.party;
          ok = !!party?.length;
          if (ok) labels[key] = `Lv${Math.max(...party!.map((m) => m.lv))}`;
          break;
        }
        default: ok = false;
      }
      if (!ok) missing.push(key);
    }
  }
  // 手がきの 章・しれん・ばしょの id
  for (const c of ['mihate', 'trial'] as const) {
    const camp = camps.find((x) => x.id === c)!;
    const areaIds = new Set(camp.areas.map((a) => a.id));
    for (const ch of CONTENT.walk[c]) {
      for (const a of ch.areas) if (!areaIds.has(a)) missing.push(`area:${c}:${a}`);
      for (const g of ch.goals) if (!goals.has(`${c}:${g}`)) missing.push(`goal:${c}:${g}`);
      for (const b of ch.bosses ?? []) if (!trainers.has(b)) missing.push(`tr:${b}`);
    }
  }
  for (const k of Object.keys(CONTENT.goalNotes)) if (!goals.has(k)) missing.push(`goalNote:${k}`);
  for (const p of CONTENT.puzzles) if (!maps.has(p.map)) missing.push(`pzmap:${p.map}`);
  for (const [b, t] of Object.entries(CONTENT.trials)) {
    if (!badgeIds.has(b)) missing.push(`badge:${b}`);
    if (t.leader && !trainers.has(t.leader)) missing.push(`tr:${t.leader}`);
  }
  for (const [id, list] of Object.entries(CONTENT.trainerWhere)) {
    if (!trainers.has(id)) missing.push(`tr:${id}`);
    for (const w of list) if (!maps.has(w.map)) missing.push(`map:${w.map}`);
  }
  for (const l of CONTENT.lore) if (l.map && !maps.has(l.map)) missing.push(`map:${l.map}`);
  for (const id of Object.keys(CONTENT.bossNotes)) if (!trainers.has(id)) missing.push(`bossNote:${id}`);
  for (const id of Object.keys(CONTENT.mapNotes)) if (!maps.has(id)) missing.push(`mapNote:${id}`);
  for (const id of Object.keys(CONTENT.questNotes)) if (!quests.has(id)) missing.push(`questNote:${id}`);
  for (const g of CONTENT.guides) for (const sec of g.sections) if (sec.auto && !(sec.auto in autoKeys)) missing.push(`auto:${sec.auto}`);
  for (const k of Object.keys(CONTENT.areaNotes)) {
    const [c, a] = k.split(':');
    if (!camps.find((x) => x.id === c)?.areas.some((x) => x.id === a)) missing.push(`areaNote:${k}`);
  }
  // キャラクター・ストーリー詳細の id 検証
  for (const ch of CONTENT.characters) {
    if (ch.badge && !badgeIds.has(ch.badge)) missing.push(`charBadge:${ch.id}:${ch.badge}`);
    for (const m of ch.maps ?? []) if (!maps.has(m)) missing.push(`charMap:${ch.id}:${m}`);
    for (const t of ch.trainers ?? []) if (!trainers.has(t)) missing.push(`charTr:${ch.id}:${t}`);
    for (const s of ch.signature ?? []) if (!SPECIES[s]) missing.push(`charSp:${ch.id}:${s}`);
    for (const b of ch.bgm ?? []) if (musicIds.size && !musicIds.has(b)) missing.push(`charBgm:${ch.id}:${b}`);
    for (const r of ch.relations ?? []) if (!chars.has(r.to)) missing.push(`charRel:${ch.id}:${r.to}`);
  }
  for (const st of Object.values(CONTENT.storyArchive)) {
    for (const f of st.factions) for (const m of f.members) if (!chars.has(m)) missing.push(`storyMember:${m}`);
    for (const a of st.acts) {
      for (const sp of a.legends ?? []) if (!SPECIES[sp]) missing.push(`storyLegend:${sp}`);
      for (const ev of a.events) {
        if (ev.where && !maps.has(ev.where)) missing.push(`storyMap:${ev.where}`);
        for (const c of ev.chars ?? []) if (!chars.has(c)) missing.push(`storyChar:${c}`);
        if (ev.bgm && musicIds.size && !musicIds.has(ev.bgm)) missing.push(`storyBgm:${ev.bgm}`);
      }
    }
    for (const lg of st.legends) {
      if (!SPECIES[lg.sp]) missing.push(`storyLegend:${lg.sp}`);
      if (!maps.has(lg.where)) missing.push(`storyLegendMap:${lg.where}`);
    }
    for (const ar of st.artifacts) if (ar.item && !ITEMS[ar.item]) missing.push(`storyItem:${ar.item}`);
  }
  return { labels, missing: [...new Set(missing)] };
}

function buildCharMedia(root: string, fs: FsLike): { charMedia: Record<string, CharMedia>; trainerToChar: Record<string, string> } {
  const base = root.replace(/\/$/, '');
  const faceDir = `${base}/public/sprites/faces`;
  const trDir = `${base}/public/sprites/trainers`;
  const chDir = `${base}/public/sprites/field/chars`;
  const hasFile = (dir: string, id: string | undefined) => !!id && fs.existsSync(`${dir}/${id}.png`);
  const collectExprs = (castId: keyof typeof CAST | undefined) => {
    if (!castId) return [] as { label: string; file: string }[];
    const cm = CAST[castId];
    if (!cm || !('face' in cm) || !cm.face || !('expr' in cm) || !cm.expr) return [];
    const seen = new Set<string>();
    const out: { label: string; file: string }[] = [];
    for (const [label, suffix] of Object.entries(cm.expr)) {
      const file = `${cm.face}_${suffix}`;
      if (seen.has(file) || !hasFile(faceDir, file)) continue;
      seen.add(file);
      out.push({ label, file });
    }
    return out;
  };
  const charMedia: Record<string, CharMedia> = {};
  const trainerToChar: Record<string, string> = {};
  for (const ch of CONTENT.characters) {
    const cm = ch.castId ? CAST[ch.castId] : undefined;
    const spoilerFaces = ch.spoilerCastId ? collectExprs(ch.spoilerCastId) : undefined;
    const spoilerSet = new Set((spoilerFaces ?? []).map((x) => x.file));
    const faces = collectExprs(ch.castId).filter((x) => !spoilerSet.has(x.file));
    const trId = ch.trainerSprite ?? cm?.trainer;
    const chId = ch.charSprite ?? cm?.char;
    charMedia[ch.id] = {
      ...(faces[0] ? { face: faces[0].file } : {}),
      faces,
      ...(spoilerFaces?.length ? { spoilerFaces } : {}),
      ...(hasFile(trDir, trId) ? { trainer: trId } : {}),
      ...(hasFile(chDir, chId) ? { char: chId } : {}),
    };
    for (const tid of ch.trainers ?? []) {
      trainerToChar[tid] = ch.id;
      if (tid.endsWith('_a')) {
        trainerToChar[tid.slice(0, -2) + '_b'] = ch.id;
        trainerToChar[tid.slice(0, -2) + '_c'] = ch.id;
      }
    }
  }
  return { charMedia, trainerToChar };
}

export async function collectWiki(opts: { dexHref?: string; assetBase?: string; root?: string; fs?: FsLike } = {}): Promise<WikiData> {
  const camps: WikiData['camps'] = [];
  /** フラグ → ことば（目あて・依頼・トレーナー）。しかけの 文や 条件に つかう */
  const allFlagText = new Map<string, string>();
  const allMaps = new Map<string, MapDef>();
  for (const c of Object.values(CAMPAIGNS)) for (const m of c.maps) allMaps.set(m.id, m);
  const mapName = (id: string) => allMaps.get(id)?.name.replace('{player}', 'じぶん') ?? id;

  for (const cid of ['mihate', 'soratsugi'] as const) {
    const c = CAMPAIGNS[cid];
    const key = cid === 'soratsugi' ? 'trial' : 'mihate';
    // 区域
    const areas: { id: string; name: string; maps: string[] }[] = key === 'trial'
      ? [['ch0', TRIAL_CH0], ['ch1', TRIAL_CH1], ['ch2', TRIAL_CH2], ['ch3', TRIAL_CH3]].map(([id, maps]) => ({ id: id as string, name: AREA_NAME[id as string], maps: (maps as MapDef[]).map((m) => m.id) }))
      : MIHATE_AREAS.filter((a) => a.maps.length).map((a) => ({ id: a.id, name: AREA_NAME[a.id] ?? a.id, maps: a.maps.map((m) => m.id) }));
    const areaOf = new Map<string, string>();
    for (const a of areas) for (const m of a.maps) areaOf.set(m, a.id);
    // フラグの 文（目あて・トレーナー・依頼の ほうび）
    const flagText = allFlagText;
    for (const g of c.goals) { const k = goalKey(g); if (!k.includes(':')) flagText.set(k, `「${g.text.replace('{rival}', 'ライバル')}」の あと`); }
    const trainerIds = new Set<string>();
    for (const m of c.maps) for (const o of m.objects ?? []) if (o.kind === 'trainer') trainerIds.add(o.trainer);
    const ctx: Ctx = { campaign: c, flagText, mapName };
    for (const q of c.quests) if (q.reward.flag) flagText.set(q.reward.flag, `依頼「${q.title}」の あと`);
    // トレーナー（その 地方の もの: ミハテは mh_ ではじまる、体験版は それ いがい）
    const list = Object.values(c.trainers).filter((t) => (key === 'mihate') === t.id.startsWith('mh_'));
    const trainers = new Map(list.map((t) => [t.id, trainerRow(t)]));
    for (const t of trainers.values()) flagText.set(`trainer_${t.id}`, `${t.cls} ${t.name}に かつ`);
    const maps: MapRow[] = [];
    // 台本を ためす あいだは ゲームの ログ（セーブできない など）を だまらせる
    const quiet = { error: console.error, warn: console.warn, log: console.log };
    console.error = console.warn = console.log = () => {};
    try {
      for (const m of c.maps) maps.push(await mapRow(m, key, areaOf.get(m.id) ?? 'other', ctx, trainers));
    } finally {
      Object.assign(console, quiet);
    }
    // 台本で 場所が わからなかった トレーナーは、なかまの id（_a〜_c・_pg・番号ちがい）の 場所を つかう
    const base = (id: string) => id.replace(/_pg$/, '').replace(/_[abc]$/, '').replace(/_\d+$/, '');
    for (const t of trainers.values()) {
      if (t.where.length) continue;
      const sib = [...trainers.values()].find((o) => o !== t && o.where.length && base(o.id) === base(t.id));
      if (sib) t.where = sib.where.map((w) => ({ ...w, how: 'event' as const }));
    }
    // 手で 書いた ばしょ（イベントの しょうぶ）
    for (const [id, list] of Object.entries(CONTENT.trainerWhere)) {
      const t = trainers.get(id);
      if (!t) continue;
      for (const w of list) if (!t.where.some((x) => x.map === w.map)) t.where.push({ map: w.map, how: 'event', note: w.note });
      for (const o of trainers.values()) if (o !== t && !o.where.length && base(o.id) === base(id)) o.where = t.where.map((w) => ({ ...w }));
    }
    camps.push({
      id: key, name: key === 'trial' ? 'ソラツギの たび（体験版）' : 'ミハテの たび',
      areas, maps, trainers: [...trainers.values()],
      quests: c.quests.map((q) => questRow(q, ctx)),
      goals: goalKeys(c.goals).map((k, i) => ({ ...goalRow(c.goals[i], i, ctx), key: k })),
      landmarks: c.landmarks, fly: c.flyTowns, dex: c.dexOrder.length,
      layout: wikiLayout(c.maps),
    });
  }
  // 伝承: 台本の ことばから さがす
  const lore = CONTENT.lore.map((l) => {
    const norm = (t: string) => t.replace(/\n/g, '').replace(/[\s　]/g, '');
    const hit = camps.find((c) => c.id === 'mihate')!.maps.find((m) => m.texts.some((x) => norm(x.t).includes(norm(l.phrase))));
    return { ...l, map: hit?.id ?? l.map ?? null };
  });
  for (const c of camps) for (const m of c.maps) m.texts = [];
  // しかけの こたえの 文の フラグ id を ことばに
  const auto = solvePuzzles([...allMaps.values()]);
  const flagWords = (t: string) => t.replace(/フラグ ([\w]+) が たつと/g, (_, f: string) => `${allFlagText.get(f) ?? 'しかけを うごかす'}と`)
    .replace(/（?フラグ ([\w]+) の あとだけ ふく）?/g, (_, f: string) => `（${allFlagText.get(f) ?? 'すすむ'}と ふく）`)
    .replace(/（([a-z][\w]+) (の あと|まで)）/g, (_, f: string, w: string) => `（${(allFlagText.get(f) ?? 'ものがたりの すすみぐあい').replace(/の あと$/, '')} ${w}）`)
    .replace(/フラグ ([\w]+) の あと/g, (_, f: string) => allFlagText.get(f) ?? 'すすむと')
    .replace(/(^|[ （])([a-z][a-z0-9]*_[\w]+) の あと/g, (_, p: string, f: string) => `${p}${allFlagText.get(f) ?? 'ものがたりが すすんだ'} あと`);
  for (const a of auto) { a.text = flagWords(a.text); if (a.cond) a.cond = flagWords(a.cond); }
  const badges = [
    ...BADGE_TYPES.map((t, i) => ({ id: `b${i + 1}`, c: 'trial' as const, name: badgeName(`b${i + 1}`), type: tn(t), color: TYPE_COLORS[t], motif: badgeMotif(t) ?? [] })),
    ...MIHATE_BADGES.map((b) => ({ id: b.id, c: 'mihate' as const, name: b.name, type: tn(b.type), color: TYPE_COLORS[b.type], motif: badgeMotif(b.id) ?? [] })),
  ];
  // こおりの すべりかた（しかけの ページ）
  const puzzleIce: Record<string, { label: string; text: string; path: [number, number][] }[]> = {};
  for (const p of CONTENT.puzzles) {
    if (!p.ice) continue;
    const def = allMaps.get(p.map);
    puzzleIce[p.id] = (p.ice ?? []).map((spec) => {
      const r = def ? iceRoute(def, spec) : null;
      return { label: spec.label, text: r ? r.text : 'みちが みつからない', path: r?.path ?? [] };
    });
  }
  const pc = (x: number) => `${Math.round(x * 1000) / 10}%`;
  const nums: Record<string, number | string> = {
    boxCount: BOX_COUNT, boxSize: BOX_SIZE, partyMax: PARTY_MAX, itemMax: ITEM_MAX, maxLevel: MAX_LEVEL,
    iv: IV, evMax: EV_MAX, evTotal: EV_TOTAL,
    daycareMax: daycare.DAYCARE_MAX, eggCheck: daycare.EGG_CHECK_STEPS, eggSame: pc(daycare.EGG_CHANCE_SAME), eggOther: pc(daycare.EGG_CHANCE_OTHER),
    hiddenInherit: pc(daycare.HIDDEN_INHERIT), feeBase: `${daycare.FEE_BASE}リン`, feePer: `${daycare.FEE_PER_LEVEL}リン`,
    hatch4: daycare.EGG_CHECK_STEPS * 4, hatch6: daycare.EGG_CHECK_STEPS * 6, hatch8: daycare.EGG_CHECK_STEPS * 8,
    shinyBase: `1/${Math.round(1 / SHINY_BASE)}`, charmMult: `${SHINY_CHARM_MULT}ばい`,
    chain: CHAIN_TIERS.slice().reverse().map(([n, m]) => `${n}かい→${m}ばい`).join('・'),
    wildPrize: WILD_PRIZE_PER_LEVEL, whiteoutKeep: `${WHITEOUT_KEEP}リン`, capsBelow: RELIEF_CAPSULES_BELOW, capsTo: RELIEF_CAPSULES_TO,
    reliefBase: `${reliefFloor(0).toLocaleString()}リン`, reliefPer: `${(reliefFloor(1) - reliefFloor(0)).toLocaleString()}リン`,
    rideEnc: pc(RIDE_ENCOUNTER), rockChance: pc(ROCK_DROP_CHANCE), outbreakShare: pc(OUTBREAK_SHARE), wildItem: pc(WILD_ITEM_CHANCE),
    utRest: ut.REST_EVERY, utMaster: ut.MASTER_EVERY, utLossKeep: pc(ut.LOSS_KEEP), utLevel: ut.MOTIKOMI.level, utRentalLevel: ut.RENTAL.level,
    utsushimiFloor: ut.UTSUSHIMI_FLOOR, fossilLevel: ut.FOSSIL_LEVEL,
    tkRiftShare: pc(TOKOHARU_RIFT_SHARE), tkRiftBadges: tokoharuInfo().rift.minBadges, tkSubFloor: TOKOHARU_SUB_LEGEND_FLOOR, tkMythFloor: TOKOHARU_MYTHICAL_FLOOR, tkBoxFloor: TOKOHARU_BOX_LEGEND_FLOOR,
    twFloor: ut.TSUWAMONO_FLOOR, tw2Floor: ut.TSUWAMONO2_FLOOR, neFloor: ut.NEW_ERA_FLOOR,
    hoshiLevel: HOSHIYOMI_LEVEL, extremeShareMihate: pc(EXTREME_SHARE_MIHATE),
    shareHard: pc(expShareRate('hard', 'mihate')), shareExtremeTrial: pc(expShareRate('extreme', 'soratsugi')),
    deltaNormal: trainerLevelDelta('normal', { id: 'mh_x' }), deltaExtremeTrial: `+${trainerLevelDelta('extreme')}`,
  };
  const root = opts.root ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1').replace(/\/$/, '');
  const loadNode = (m: string) => import(/* @vite-ignore */ m);
  const fs: FsLike = opts.fs ?? await loadNode('node:fs').then((m) => (m.default ?? m) as FsLike);
  const music = collectMusic(root, CAMPAIGNS, fs);
  const { charMedia, trainerToChar } = buildCharMedia(root, fs);
  const musicIds = new Set(music.tracks.map((t) => t.id));
  const mihateTrainers = camps.find((c) => c.id === 'mihate')!.trainers;
  const gAuto = guideAuto(CAMPAIGNS.mihate.maps, camps.find((c) => c.id === 'mihate')!.areas, mihateTrainers);
  const rankedGuideExtra = [
    ...RANKED_TOP_BUILD_GUIDES.flatMap((b) => [b.badge, b.mstarSummary, ...b.psroMatchups.good, ...b.psroMatchups.bad, b.strength, b.howToPlay, b.counters]),
    ...RANKED_SPECIES_GUIDES.flatMap((g) => [g.role, g.mstarTrajectory, g.strength, g.selectionGuide, g.signatureSets, g.counters]),
  ];
  const labels = tokenLabels(camps, badges, nums, [...Object.values(gAuto).flatMap((t) => [...t.rows.flat(), t.note ?? '']), ...rankedGuideExtra], gAuto, musicIds);
  const rankedTierOf = (wr: number): 'S' | 'A' | 'B' | 'C' | 'D' =>
    wr >= 56 ? 'S' : wr >= 52 ? 'A' : wr >= 48 ? 'B' : wr >= 44 ? 'C' : 'D';
  const partnerBySp = new Map<string, Map<string, { sp: string; picked: number; wr: number }>>();
  for (const p of [...RANKED_PAIR_STATS, ...RANKED_TOP_PAIRS_BY_WR]) {
    const add = (me: string, other: string) => {
      if (!partnerBySp.has(me)) partnerBySp.set(me, new Map());
      partnerBySp.get(me)!.set(other, { sp: other, picked: p.picked, wr: p.wr });
    };
    add(p.a, p.b);
    add(p.b, p.a);
  }
  const mvNames: Record<string, [string, string]> = {};
  const abNames: Record<string, string> = {};
  const itNames: Record<string, string> = {};
  const regMv = (id: string) => { const m = MOVES[id]; if (m) mvNames[id] = [m.name, tn(m.type)]; };
  const regAb = (id: string) => { const a = ABILITIES[id]; if (a) abNames[id] = a.name; };
  const regIt = (id: string) => { const it = ITEMS[id]; if (it) itNames[id] = it.name; };

  const rankedSpeciesMap: WikiData['rankedSim']['species'] = {};
  RANKED_SPECIES_STATS.forEach((s, idx) => {
    const partners = [...(partnerBySp.get(s.id)?.values() ?? [])]
      .sort((a, b) => b.picked - a.picked || b.wr - a.wr)
      .slice(0, 4);
    const g = RANKED_SPECIES_GUIDE_BY_ID[s.id];
    const log = SPECIES_LOG_METRICS[s.id];
    if (log) {
      for (const se of log.sets) {
        regAb(se.ab);
        regIt(se.it);
        se.mv.forEach(regMv);
      }
    }
    const guide = g
      ? {
          role: g.role,
          mstarTrajectory: g.mstarTrajectory,
          strength: g.strength,
          selectionGuide: g.selectionGuide,
          signatureSets: g.signatureSets,
          counters: g.counters,
          ...(log ? { log } : {}),
        }
      : undefined;
    rankedSpeciesMap[s.id] = { ...s, rank: idx + 1, tier: rankedTierOf(s.wr), partners, ...(guide ? { guide } : {}) };
  });

  const teamById = new Map(ALL_RANKED_TEAMS.map((t) => [t.id, t]));
  const rankedBuildGuides: WikiData['rankedSim']['buildGuides'] = RANKED_TOP_BUILD_GUIDES.map((g) => {
    const t = teamById.get(g.teamId);
    const st = RANKED_TEAM_STATS[g.teamId];
    const members = (t?.team ?? []).map((m) => {
      regAb(m.ability);
      regIt(m.item);
      m.moves.forEach(regMv);
      return { sp: m.species, role: m.role, ab: m.ability, it: m.item, na: m.nature, ev: m.ev, mv: [...m.moves] };
    });
    const log = BUILD_LOG_METRICS[g.teamId];
    return {
      ...g,
      archetype: t?.archetype ?? g.teamId,
      trainer: t?.name ?? '',
      rating: t?.rating ?? 1500,
      w: st?.w ?? 0,
      l: st?.l ?? 0,
      wr: st?.wr ?? 0,
      members,
      ...(log ? { log } : {}),
    };
  });

  const rankedTierRows: WikiData['rankedSim']['tierRows'] = RANKED_SPECIES_STATS
    .filter((s) => s.picked >= 300)
    .map((s) => ({
      sp: s.id,
      tier: rankedTierOf(s.wr),
      wr: s.wr,
      picked: s.picked,
      pickRate: s.pickRate,
      leadRate: s.leadRate,
      teams: s.teams,
      sets: s.sets,
      topItem: s.topItems[0]?.[0],
      topMove: s.topMoves[0]?.[0],
    }))
    .sort((a, b) => b.wr - a.wr || b.picked - a.picked);

  return {
    built: new Date().toISOString(),
    dexHref: opts.dexHref ?? '../dex/',
    assetBase: opts.assetBase ?? '../',
    sprites: { dir: '../sprites/monsters/' },
    fieldArt: { dir: '../sprites/field/' },
    species: speciesMini(),
    items: itemRows(),
    abilities: Object.values(ABILITIES).map((a) => ({ id: a.id, n: a.name, d: a.desc })),
    mech: mechanics(), facility: facility(), utsuroi: utsuroi(), tokoharu: tokoharuData(), badges, areaName: AREA_NAME,
    camps,
    partners: Object.values(PARTNERS).map((p) => ({ id: p.id, name: p.name, party: p.party.map(monRow) })),
    auto,
    content: CONTENT,
    lore,
    labels: labels.labels,
    missing: labels.missing,
    puzzleIce,
    guideAuto: gAuto,
    music,
    charMedia,
    trainerToChar,
    rankedSim: {
      meta: RANKED_SIM_META,
      species: rankedSpeciesMap,
      tierRows: rankedTierRows,
      buildGuides: rankedBuildGuides,
      names: { mv: mvNames, ab: abNames, it: itNames },
    },
  };
}

export type { SpeciesData };
