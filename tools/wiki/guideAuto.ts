/**
 * ガイドの ページに データから つくる 表（content/types.ts の Section.auto）。
 * セルは {種類:id} を つかう 文字（index.html の rich() が リンクに する。collect.ts が id を しらべる）。
 * ゲームの データが かわれば 表も かわる（手で 数を 書かない）。
 */
import { ITEMS } from '../../src/data/items';
import { MIHATE_DEX } from '../../src/data/dexMihate';
import { SPECIES } from '../../src/data/species';
import type { EvoMethod } from '../../src/data/schema';
import { eggGroupsOf, EGG_GROUP_NAME, LEGENDS } from '../../src/game/daycare';
import { TIME_NAME } from '../../src/game/clock';
import { WEATHER_NAME } from '../../src/game/weather';
import { HOSHI_SPOTS } from '../../src/world/mihate/postgame2/hoshiyomi';
import type { EncSlot, MapDef } from '../../src/world/types';
import { tokoharuInfo } from '../dex/tokoharu';
import { TOKOHARU_OBTAIN } from '../../src/data/tokoharuObtain';
import { TSUWAMONO_FACILITY_DOUBLE_SETS, TSUWAMONO_FACILITY_SETS } from '../../src/data/facilityTsuwamono';
import { TSUWAMONO2_FACILITY_DOUBLE_SETS, TSUWAMONO2_FACILITY_SETS } from '../../src/data/facilityTsuwamono2';
import { FACILITY_EXCHANGE } from '../../src/data/facility';
import { MOVES_DOUBLES } from '../../src/data/movesDoubles';
import { TOURNAMENT_CUPS } from '../../src/data/tournament';
import { RIBBON_LIST } from '../../src/game/ribbons';
import { ALL_RANKED_TEAMS, RANKED_LADDER_POOL, RANKED_SAMPLE_PARTIES, RANKED_TEAMS, type RankedOpponentTeam, type RankedRole } from '../../src/data/rankedTeams';
import { RANK_TIERS, RANKED_LOSE_BP } from '../../src/game/ranked';

export interface AutoTable { head: string[]; rows: string[][]; note?: string }

const STAT_NAME = ['HP', 'こうげき', 'ぼうぎょ', 'とくこう', 'とくぼう', 'すばやさ'] as const;
const STAT_KEY = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;

interface Seen { maps: Set<string>; min: number; max: number; times: Set<string> | null; weathers: Set<string> | null; anyFree: boolean }

/** ミハテの やせいの 出現を 種族ごとに まとめる */
function wildIndex(maps: MapDef[]): Map<string, Seen> {
  const out = new Map<string, Seen>();
  for (const def of maps) {
    const tables = [...(def.encounters ? [def.encounters] : []), ...(def.zones ?? []).map((z) => z.encounters)];
    for (const t of tables) for (const list of Object.values(t) as EncSlot[][]) for (const s of list ?? []) {
      if (!SPECIES[s.species]) continue;
      const o = out.get(s.species) ?? { maps: new Set(), min: 999, max: 0, times: new Set(), weathers: new Set(), anyFree: false };
      o.maps.add(def.id);
      o.min = Math.min(o.min, s.min); o.max = Math.max(o.max, s.max);
      if (!s.time?.length && !s.weather?.length) o.anyFree = true;
      if (s.time?.length) s.time.forEach((x) => o.times?.add(x)); else o.times = null;
      if (s.weather?.length) s.weather.forEach((x) => o.weathers?.add(x)); else o.weathers = null;
      out.set(s.species, o);
    }
  }
  return out;
}

const mapsCell = (m: Set<string>, n = 4) => [...m].slice(0, n).map((id) => `{map:${id}}`).join('・') + (m.size > n ? ` ほか${m.size - n}` : '');

/** 進化の じょうけんの 文 */
function evoText(e: EvoMethod, areaName: (a: string) => string): string {
  const p: string[] = [];
  if ('level' in e) p.push(`Lv${e.level}`);
  if ('item' in e) p.push(`{item:${e.item}}を つかう`);
  if ('friendship' in e) p.push(`なつき ${e.friendship} いじょうで レベルアップ`);
  if ('levelMove' in e) p.push(`{move:${e.levelMove}}を おぼえて レベルアップ`);
  if ('levelUp' in e) p.push('レベルアップ');
  if (e.heldItem) p.push(`{item:${e.heldItem}}を もたせて`);
  if (e.time?.length) p.push(`${e.time.map((t) => TIME_NAME[t]).join('・')}に`);
  if (e.weather?.length) p.push(`${e.weather.map((w) => WEATHER_NAME[w] ?? w).join('・')}の とき`);
  if (e.area?.length) p.push(`${e.area.map(areaName).join('・')}で`);
  if (e.campaign) p.push('（ミハテの たびだけ）');
  return p.join(' ');
}

export function guideAuto(mihateMaps: MapDef[], storyArea: { id: string; name: string; maps: string[] }[], trainers: { id: string; prize: number | null; party: { lv: number }[]; tiers: { party: { lv: number }[] }[] | null; boss: boolean }[]): Record<string, AutoTable> {
  const wild = wildIndex(mihateMaps);
  const dex = new Set(MIHATE_DEX);
  const out: Record<string, AutoTable> = {};
  const areaName = (a: string) => mihateMaps.find((m) => m.id === a)?.name ?? mihateMaps.find((m) => m.area === a && !m.indoor)?.name ?? a;

  // じかんだけ・てんきだけ
  const timeRows: string[][] = [];
  const weatherRows: string[][] = [];
  for (const [sp, o] of wild) {
    if (o.anyFree) continue;
    if (o.times?.size) timeRows.push([`{sp:${sp}}`, [...o.times].map((t) => TIME_NAME[t as keyof typeof TIME_NAME] ?? t).join('・'), mapsCell(o.maps)]);
    else if (o.weathers?.size) weatherRows.push([`{sp:${sp}}`, [...o.weathers].map((w) => WEATHER_NAME[w as keyof typeof WEATHER_NAME] ?? w).join('・'), mapsCell(o.maps)]);
  }
  out.timeOnly = { head: ['モンスター', 'でる じかん', 'ばしょ'], rows: timeRows, note: 'どの ばしょでも この じかんたいに しか でない しゅるい。' };
  out.weatherOnly = { head: ['モンスター', 'でる てんき', 'ばしょ'], rows: weatherRows, note: 'どの ばしょでも この てんきの ひに しか でない しゅるい（じかんの しばりが ある ものを ふくむ）。' };

  // つかまえにくい
  const hard = [...wild.keys()].filter((sp) => dex.has(sp)).sort((a, b) => SPECIES[a].catchRate - SPECIES[b].catchRate).slice(0, 24);
  out.hardCatch = { head: ['モンスター', '*つかまえやすさ', '*でる Lv', 'ばしょ'], rows: hard.map((sp) => { const o = wild.get(sp)!; return [`{sp:${sp}}`, String(SPECIES[sp].catchRate), `${o.min}〜${o.max}`, mapsCell(o.maps, 3)]; }), note: 'つかまえやすさ（3〜255）が ひくい じゅん。 ひくいほど カプセルが きかない。 レベルは あかしで あがる まえの もの。' };

  // けいけんちの おおい やせい（エリアごと）
  const grind: string[][] = [];
  for (const sa of storyArea) {
    const maps = mihateMaps.filter((m) => sa.maps.includes(m.id));
    const w = wildIndex(maps);
    if (!w.size) continue;
    let min = 999, max = 0;
    for (const o of w.values()) { min = Math.min(min, o.min); max = Math.max(max, o.max); }
    const best = [...w.keys()].sort((x, y) => SPECIES[y].expYield - SPECIES[x].expYield).slice(0, 3);
    grind.push([sa.name, `${min}〜${max}`, best.map((sp) => `{sp:${sp}}（${SPECIES[sp].expYield}）`).join(' '), mapsCell(new Set(best.flatMap((sp) => [...w.get(sp)!.maps])), 3)]);
  }
  grind.sort((a, b) => Number(a[1].split('〜')[0]) - Number(b[1].split('〜')[0]));
  out.grind = { head: ['ちいき', '*やせいの Lv', 'けいけんちの おおい モンスター（きそけいけんち）', 'おもな ばしょ'], rows: grind, note: 'やせいの レベルは あかしの かずで あがる ばしょが ある（ばしょの ページの「あかしの かずで レベルが あがる」）。 きそけいけんちが おおきい あいてほど 1かいで たくさん もらえる。' };

  // どりょくち
  const ev: string[][] = [];
  STAT_KEY.forEach((k, i) => {
    const list = [...wild.keys()].filter((sp) => (SPECIES[sp].evYield[k] ?? 0) > 0)
      .sort((a, b) => (SPECIES[b].evYield[k] ?? 0) - (SPECIES[a].evYield[k] ?? 0) || wild.get(a)!.min - wild.get(b)!.min).slice(0, 5);
    ev.push([STAT_NAME[i], list.map((sp) => `{sp:${sp}}（+${SPECIES[sp].evYield[k]}・Lv${wild.get(sp)!.min}〜）`).join(' ')]);
  });
  out.evSpots = { head: ['のうりょく', 'たおすと その どりょくちが もらえる やせい（おおい じゅん・はやく あえる じゅん）'], rows: ev };

  // もちもの
  const held = Object.values(ITEMS).filter((it) => it.pocket === 'held').sort((a, b) => a.name.localeCompare(b.name, 'ja'));
  out.held = { head: ['もちもの', 'こうか', '*ねだん'], rows: held.map((it) => [`{item:${it.id}}`, it.desc, it.price ? `{price:${it.id}}` : '—']) };

  // とくべつな しんか
  const evo: string[][] = [];
  for (const sp of MIHATE_DEX) {
    const s = SPECIES[sp];
    for (const e of s?.evo ?? []) {
      if ('trade' in e || !SPECIES[e.to]) continue;
      const plain = 'level' in e && !e.time && !e.weather && !e.area && !e.heldItem && !e.campaign;
      if (plain) continue;
      evo.push([`{sp:${sp}}`, `{sp:${e.to}}`, evoText(e, areaName)]);
    }
  }
  out.evoSpecial = { head: ['しんかまえ', 'しんかご', 'じょうけん'], rows: evo, note: 'レベルだけで しんかする ものは のぞいて あります（ずかんの それぞれの ページに あります）。 なつきは つかまえた とき 70、 タマゴから かえると 120 から はじまる。' };

  // タマゴの グループ
  const groups = new Map<string, string[]>();
  for (const sp of MIHATE_DEX) {
    const s = SPECIES[sp];
    if (!s || LEGENDS.has(sp)) continue;
    for (const g of eggGroupsOf(s)) (groups.get(g) ?? groups.set(g, []).get(g)!).push(sp);
  }
  out.eggGroups = { head: ['グループ', '*かず', 'たとえば'], rows: [...groups].filter(([g]) => g !== 'none').sort((a, b) => b[1].length - a[1].length).map(([g, l]) => [EGG_GROUP_NAME[g] ?? g, String(l.length), l.filter((x) => !SPECIES[x].prevo).slice(0, 6).map((x) => `{sp:${x}}`).join(' ')]), note: 'ミハテずかんの しゅるいを かぞえた もの（でんせつは タマゴが できない）。 ひとつの しゅるいが ふたつの グループに はいる ことも ある。' };

  // しょうきんの おおい トレーナー
  const prize = trainers.map((t) => {
    const party = t.tiers?.length ? t.tiers.at(-1)!.party : t.party;
    return { id: t.id, money: (t.prize ?? 40) * (party.at(-1)?.lv ?? 5), boss: t.boss };
  }).sort((a, b) => b.money - a.money).slice(0, 15);
  out.prize = { head: ['トレーナー', '*しょうきん（めやす）'], rows: prize.map((p) => [`{tr:${p.id}}`, `${p.money.toLocaleString()}リン`]), note: 'しょうきん ＝ トレーナーの ねだんの もと（ふだんは 40）× さいごに だした モンスターの レベル。 むずかしさ「ふつう」では レベルが さがるぶん すこし へる。 きんうんのこばんを もたせると 2ばい。' };

  // ホシヨミの ばしょ
  out.hoshi = { head: ['おりて くる ばしょ', 'ざひょう'], rows: HOSHI_SPOTS.map((p) => [`{map:${p.map}}`, `${p.x},${p.y}`]) };
  // トコハル（第 3 地方）の モンスターの あつめかた
  const tk = tokoharuInfo();
  const kids = (sp: string): string[] => (SPECIES[sp]?.evo ?? []).flatMap((e) => [e.to, ...kids(e.to)]);
  out.tkRift = {
    head: ['さけめに でる モンスター', 'しんかで てに はいる'],
    rows: tk.rift.species.map((sp) => [`{sp:${sp}}`, [...new Set(kids(sp))].map((x) => `{sp:${x}}`).join(' ') || '—']),
    note: `${tk.rift.species.length}しゅ。 まいにち この なかから 1しゅが ミハテの どこか 1か所に でる（Lv${tk.rift.minLv}〜）。`,
  };
  const fl = (sp: string, rule: string) => { const r = (tk.ruins[sp] ?? []).find((x) => x.rule === rule); return r ? `${r.floor}かい〜（Lv${r.min}〜）` : '—'; };
  const ruinsRows = tk.ids.filter((sp) => TOKOHARU_OBTAIN[sp]?.method !== 'ruins_deep')
    .sort((a, b) => ((tk.ruins[a]?.find((x) => x.rule === 'genchi')?.floor ?? 999) - (tk.ruins[b]?.find((x) => x.rule === 'genchi')?.floor ?? 999)) || SPECIES[a].num - SPECIES[b].num);
  out.tkRuins = {
    head: ['モンスター', 'げんちちょうたつ', 'もちこみ'],
    rows: ruinsRows.map((sp) => [`{sp:${sp}}`, fl(sp, 'genchi'), fl(sp, 'motikomi')]),
    note: '「この かいから でる ことが ある」目安（いせきの かたちを たくさん しらべた けっか）。 かいごとに 2しゅ だけ まざるので、 でない かいも ある。',
  };
  out.tkLegend = {
    head: ['でんせつ・まぼろし', 'げんちちょうたつ', 'もちこみ'],
    rows: tk.ids.filter((sp) => TOKOHARU_OBTAIN[sp]?.method === 'ruins_deep').sort((a, b) => TOKOHARU_OBTAIN[a].minFloor - TOKOHARU_OBTAIN[b].minFloor || SPECIES[a].num - SPECIES[b].num)
      .map((sp) => [`{sp:${sp}}`, fl(sp, 'genchi'), fl(sp, 'motikomi')]),
    note: 'ふかい かいの くさむらに まれに でる（でる わりあいは ひくい）。 てんくうの ちからを もつ ものは バトルしせつに だせない。',
  };
  out.tkEvo = {
    head: ['しんかまえ（ミハテに いる）', 'トコハルの すがた', 'じょうけん'],
    rows: tk.ids.flatMap((sp) => {
      const o = TOKOHARU_OBTAIN[sp];
      if (o?.method !== 'evo_existing' || !o.from) return [];
      const e = SPECIES[o.from]?.evo?.find((x) => x.to === sp);
      return e ? [[`{sp:${o.from}}`, `{sp:${sp}}`, evoText(e, areaName)]] : [];
    }),
  };
  // つわもの（#383〜#393）: いせきで でる かいと、バトル施設の いちばん つよい 型
  out.twList = {
    head: ['モンスター', 'げんちちょうたつ', 'もちこみ', '*ごうけい'],
    rows: tk.tsuwamono.map((sp) => [`{sp:${sp}}`, fl(sp, 'genchi'), fl(sp, 'motikomi'), String(SPECIES[sp].base.reduce((a, b) => a + b, 0))]),
    note: '40かいから 第1陣（5しゅの うち 1しゅ）、50かいから 第2陣（6しゅの うち 1しゅ）が べつの 枠で 1しゅ ずつ でる。 でる わりあいは ひくい。',
  };
  out.twSets = {
    head: ['モンスター', 'とくせい', 'もちもの', 'わざ'],
    rows: [...TSUWAMONO_FACILITY_SETS, ...TSUWAMONO2_FACILITY_SETS].map((b) => [`{sp:${b.species}}`, `{ab:${b.ability}}`, `{item:${b.item}}`, b.moves.map((m) => `{move:${m}}`).join(' ')]),
    note: 'バトルしせつ（かざしるべの やかた）の トレーナーも つかう 型。 うえが こうげきの 型、 したが うけ・つみの 型。',
  };
  out.twDouble = {
    head: ['モンスター', 'とくせい', 'もちもの', 'わざ'],
    rows: [...TSUWAMONO_FACILITY_DOUBLE_SETS, ...TSUWAMONO2_FACILITY_DOUBLE_SETS].map((b) => [`{sp:${b.species}}`, `{ab:${b.ability}}`, `{item:${b.item}}`, b.moves.map((m) => `{move:${m}}`).join(' ')]),
    note: 'ダブルの トレーナーが つかう 型。 あいて ふたりに あたる わざと {move:gacchiri_guard}が きほん。',
  };
  // オールスターとうぎじょう（3 つの カップ）
  out.cups = {
    head: ['カップ', 'でる ひと', '*ゆうしょうの BP', 'リボン'],
    rows: TOURNAMENT_CUPS.map((c) => [c.name, c.subtitle, String(c.bpReward), RIBBON_LIST.find((r) => r.id === c.ribbon)?.name ?? '']),
  };
  out.cupEntrants = {
    head: ['カップ', 'あいて', 'とくちょう', 'シングルの 3びき', 'ダブルの 4ひき'],
    rows: TOURNAMENT_CUPS.flatMap((c) => c.entrants.map((e) => [c.name, `${e.cls} ${e.name}`, e.hint, e.single.map((b) => `{sp:${b.species}}`).join(' '), e.double.map((b) => `{sp:${b.species}}`).join(' ')])),
    note: 'カップごとに 8にんから 3にんと じゅんばんに たたかう（トーナメント）。 たたかう まえに あいての とくちょうが みられる。',
  };
  out.ribbons = {
    head: ['リボン', 'もらえる とき'],
    rows: RIBBON_LIST.map((r) => [r.name, r.desc]),
    note: 'しゅぞくごとに きろくされる。 つよさの がめん・ずかんで みられる。',
  };
  // BP で こうかん できる もちもの（せんじゅつの もちもの）
  const ex = FACILITY_EXCHANGE.flatMap((t) => t.items);
  const NEW_HELD = ['eject_button', 'eject_pack', 'red_card', 'white_herb', 'power_herb', 'throat_spray', 'room_service', 'iron_ball', 'metronome_item', 'punch_glove', 'shell_bell', 'resist_fire', 'resist_water', 'resist_ice', 'resist_ground', 'resist_fighting', 'resist_fairy'];
  out.tacticItems = {
    head: ['もちもの', '*BP', 'こうか'],
    rows: NEW_HELD.filter((id) => ITEMS[id]).map((id) => [`{item:${id}}`, String(ex.find((x) => x.id === id)?.cost ?? '—'), ITEMS[id].desc]),
  };
  out.dblMoves = {
    head: ['わざ', 'タイプ', 'こうか'],
    rows: MOVES_DOUBLES.map((m) => [`{move:${m.id}}`, `{tp:${m.type}}`, m.desc]),
    note: 'しぜんには おぼえない。 まきもの・きたえやで おぼえさせる。',
  };
  // ランクバトル（6→3 みせあい の レート戦）
  out.rankTiers = {
    head: ['ランク', '*レート', '*かった ときの BP'],
    rows: RANK_TIERS.map((t) => [t.name, `${t.minRating}〜`, String(t.winBp)]),
    note: `まけても さんかしょうで ${RANKED_LOSE_BP}BP。 レートは 1000〜2500 の あいだ。`,
  };
  const ROLE: Record<RankedRole, string> = { lead: 'せんぽう', sweeper: 'エース', wall: 'うけ', pivot: 'こうたい', weather: 'てんき', breaker: 'くずし' };
  const teamRows = (list: readonly RankedOpponentTeam[]) => [...list].sort((a, b) => b.rating - a.rating).map((t) => [
    `${t.cls} ${t.name}`, String(t.rating),
    t.team.map((m) => `{sp:${m.species}}（${ROLE[m.role]}）`).join(' '),
  ]);
  out.rankTeams = {
    head: ['あいて', '*めやすの レート', '6ひき（やくわり）'],
    rows: teamRows(RANKED_TEAMS),
    note: `代表 ${RANKED_TEAMS.length}こうちく の ほか、おなじ モンスターの 型ちがい を ふくむ 多様化ラダー ${RANKED_LADDER_POOL.length}こうちく（計 ${ALL_RANKED_TEAMS.length}こうちく）から レートに 応じて 抽選される。`,
  };
  out.rankRental = {
    head: ['こうちく（もちぬし）', '*めやすの レート', '6ひき（やくわり）'],
    rows: teamRows(RANKED_SAMPLE_PARTIES),
    note: 'レンタルで そのまま つかえる 6ひき。 レート戦では あいてとしても でて くる。',
  };
  const spUse = new Map<string, { n: number; sets: Set<string>; items: Set<string> }>();
  for (const t of ALL_RANKED_TEAMS) {
    for (const m of t.team) {
      if (!spUse.has(m.species)) spUse.set(m.species, { n: 0, sets: new Set(), items: new Set() });
      const u = spUse.get(m.species)!;
      u.n++;
      u.sets.add(`${m.ability}|${m.item}|${m.ev}|${[...m.moves].sort().join(',')}`);
      u.items.add(m.item);
    }
  }
  const topUse = [...spUse.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 20);
  out.rankMeta = {
    head: ['モンスター', '*さいようすう', '*そうぐうりつ', '*型の かず', '*もちもの種'],
    rows: topUse.map(([sp, u]) => [
      `{sp:${sp}}`,
      String(u.n),
      `${((u.n / ALL_RANKED_TEAMS.length) * 100).toFixed(1)}%`,
      String(u.sets.size),
      String(u.items.size),
    ]),
    note: `全 ${ALL_RANKED_TEAMS.length}こうちく（登場 ${spUse.size}しゅぞく）の 集計。 つよい 定番ほど 遭遇率が たかく、 パーティごとに 型も かわる。`,
  };
  return out;
}
