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
import { NEW_ERA_FACILITY_DOUBLE_SETS, NEW_ERA_FACILITY_SETS } from '../../src/data/facilityNewEra';
import { FACILITY_EXCHANGE } from '../../src/data/facility';
import { MOVES_DOUBLES } from '../../src/data/movesDoubles';
import { TOURNAMENT_CUPS } from '../../src/data/tournament';
import { RIBBON_LIST } from '../../src/game/ribbons';
import { ALL_RANKED_TEAMS, RANKED_LADDER_POOL, RANKED_SAMPLE_PARTIES, RANKED_TEAMS, type RankedOpponentTeam, type RankedRole } from '../../src/data/rankedTeams';
import {
  RANKED_ABILITY_STATS,
  RANKED_ARCHETYPE_MATCHUPS,
  RANKED_ARCHETYPE_STATS,
  RANKED_ITEM_STATS,
  RANKED_MOVE_STATS,
  RANKED_PAIR_STATS,
  RANKED_SIM_META,
  RANKED_SPECIES_STATS,
  RANKED_TEAM_STATS,
  RANKED_TOP_BUILDS,
  RANKED_TOP_PAIRS_BY_WR,
  type RankedArchetypeBucketId,
} from '../../src/data/rankedSimStats';
import { RANK_TIERS, RANKED_LOSE_BP, rankedAiLevelOf } from '../../src/game/ranked';
import {
  BUILD_LOG_METRICS,
  PSRO_12_MATRIX,
  PSRO_MAX_EXPLOIT_PCT,
  RANKED_SPECIES_GUIDES,
  RANKED_TOP_BUILD_GUIDES,
  SPECIES_LOG_METRICS,
} from './content/rankedCommentary';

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
  // つわもの・新環境（#383〜#423）: いせきで でる かいと、バトル施設の いちばん つよい 型
  out.twList = {
    head: ['モンスター', 'げんちちょうたつ', 'もちこみ', '*ごうけい'],
    rows: tk.tsuwamono.map((sp) => [`{sp:${sp}}`, fl(sp, 'genchi'), fl(sp, 'motikomi'), String(SPECIES[sp].base.reduce((a, b) => a + b, 0))]),
    note: '40かいから 第1陣（5しゅの うち 1しゅ）、50かいから 第2陣（6しゅの うち 1しゅ）、60かいから 新環境 30傑（30しゅの うち 1しゅ）が べつの 枠で 1しゅ ずつ でる。',
  };
  out.twSets = {
    head: ['モンスター', 'とくせい', 'もちもの', 'わざ'],
    rows: [...TSUWAMONO_FACILITY_SETS, ...TSUWAMONO2_FACILITY_SETS, ...NEW_ERA_FACILITY_SETS].map((b) => [`{sp:${b.species}}`, `{ab:${b.ability}}`, `{item:${b.item}}`, b.moves.map((m) => `{move:${m}}`).join(' ')]),
    note: 'バトルしせつ（かざしるべの やかた）の トレーナーも つかう 型。 うえが こうげきの 型、 したが うけ・つみの 型。',
  };
  out.twDouble = {
    head: ['モンスター', 'とくせい', 'もちもの', 'わざ'],
    rows: [...TSUWAMONO_FACILITY_DOUBLE_SETS, ...TSUWAMONO2_FACILITY_DOUBLE_SETS, ...NEW_ERA_FACILITY_DOUBLE_SETS].map((b) => [`{sp:${b.species}}`, `{ab:${b.ability}}`, `{item:${b.item}}`, b.moves.map((m) => `{move:${m}}`).join(' ')]),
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
  // ランクバトル（6→3 みせあい の レート戦・大規模実測データベース）
  const meta = RANKED_SIM_META;
  const expansionCount = Math.max(0, ALL_RANKED_TEAMS.length - RANKED_TEAMS.length - RANKED_SAMPLE_PARTIES.length - RANKED_LADDER_POOL.length);
  const poolBreakdown = `代表 ${RANKED_TEAMS.length} ＋公式レンタル ${RANKED_SAMPLE_PARTIES.length} ＋多様化ラダー ${RANKED_LADDER_POOL.length}` + (expansionCount > 0 ? ` ＋階層増強＆カスタムEV ${expansionCount}` : '');
  out.rankOverview = {
    head: ['こうもく', '実測データ'],
    rows: [
      ['対戦プール規模', `全 ${meta.totalTeams.toLocaleString()} 構築（${poolBreakdown} ＝ 延べ ${(meta.totalTeams * 6).toLocaleString()} 体）`],
      ['AI4 実測リーグ規模', `全 ${meta.totalMatches.toLocaleString()} 試合（各構築 ${meta.matchesPerTeam} 戦・延べ ${meta.totalPicks.toLocaleString()} 体選出）`],
      ['登場モンスター種族数', `${meta.uniqueSpecies} 種`],
      ['平均試合ターン数', `${meta.avgTurns.toFixed(1)} ターン`],
      ['実測 Elo 5 階級分布', `ブロンズ ${meta.tierCounts.bronze} ／ シルバー ${meta.tierCounts.silver} ／ ゴールド ${meta.tierCounts.gold} ／ プラチナ ${meta.tierCounts.platinum} ／ マスター ${meta.tierCounts.master}`],
    ],
    note: `全 ${meta.totalTeams.toLocaleString()} 構築を AI4 同士で ${meta.matchesPerTeam} 戦ずつ対戦させた大規模リーグの実測値。レート・環境採用率・選出率・相性表のすべてがこの統計に基づく。`,
  };

  // PSRO 全世代 12 王者 直接対決マトリクス（2,640 戦・各組 40 戦）
  out.rankPsroMatrix = {
    head: ['王者構築（世代）', '*M*均衡', '*定着率', '*総当たり', ...PSRO_12_MATRIX.map((c) => `*${c.short}`)],
    rows: PSRO_12_MATRIX.map((r) => [
      `${r.short}（${r.era}）`,
      `${r.bootMean.toFixed(1)}%`,
      `${r.pGe5.toFixed(0)}%`,
      `${r.rrWr.toFixed(1)}%`,
      ...r.vs.map((v) => {
        if (v == null) return '—';
        const mark = v >= 60 ? '◎' : v <= 40 ? '▲' : '';
        return `${mark}${v.toFixed(0)}%`;
      }),
    ]),
    note: `全世代（M0〜M4）代表 12 王者を一様初期分布から各ペア 40 戦（先後 20 戦ずつ・計 2,640 戦）で総当たり＋1,000 回 Beta 事後ブートストラップ複製子動学で算出した最終均衡 M*（最大ナッシュ搾取度 +${PSRO_MAX_EXPLOIT_PCT.toFixed(2)}%）。◎ 60%以上有利 ／ ▲ 40%以下不利。`,
  };

  // 上位実績 12 構築の一覧サマリー（詳細レシピ・選出ログ・PSRO相性は直下の折りたたみカードに表示）
  const teamById = new Map<string, RankedOpponentTeam>(ALL_RANKED_TEAMS.map((t) => [t.id, t]));
  out.rankBuildGuides = {
    head: ['構築（位置づけ）', '*実測 Elo', `*${RANKED_SIM_META.matchesPerTeam.toLocaleString()}戦勝敗`, '*勝/敗T', '6 ひき', '最頻 3 体選出（6万戦ログ）'],
    rows: RANKED_TOP_BUILD_GUIDES.map((g) => {
      const t = teamById.get(g.teamId);
      const st = RANKED_TEAM_STATS[g.teamId];
      const lm = BUILD_LOG_METRICS[g.teamId];
      const title = t ? `${t.archetype}（${g.badge}）` : `${g.teamId}（${g.badge}）`;
      const elo = t ? `R${t.rating}` : '—';
      const rec = st ? `${st.w}勝${st.l}敗（${st.wr.toFixed(0)}%）` : '—';
      const turns = lm ? `${lm.winTurns}T / ${lm.loseTurns}T` : '—';
      const members = t ? t.team.map((m) => `{sp:${m.species}}`).join(' ') : '—';
      const trio = lm?.topTrios[0]
        ? `{sp:${lm.topTrios[0].lead}}→{sp:${lm.topTrios[0].back[0]}}＋{sp:${lm.topTrios[0].back[1]}}（${lm.topTrios[0].count}回・${lm.topTrios[0].wr}%）`
        : '—';
      return [title, elo, rec, turns, members, trio];
    }),
    note: '代表 12 構築の一覧。各構築の 6 体フルレシピ・個別選出率・上位 3 選出パターン・PSRO 直接相性・立ち回り解説は、この表のすぐ下の折りたたみカードを開いて確認できる。',
  };

  // 採用上位＆環境中核 30 モンスター一覧サマリー（型別勝率・実戦相性・調整指針は直下の折りたたみカード＆個別ページに表示）
  const spStatById = new Map(RANKED_SPECIES_STATS.map((s, idx) => [s.id, { ...s, rank: idx + 1 }]));
  const sortedSpGuides = [...RANKED_SPECIES_GUIDES].sort(
    (a, b) => (spStatById.get(a.id)?.rank ?? 999) - (spStatById.get(b.id)?.rank ?? 999),
  );
  out.rankSpeciesGuides = {
    head: ['*順位', 'モンスター', '役割', '*採用/勝率', '*先発/後発勝率', '6万戦最高勝率型（ログ集計）'],
    rows: sortedSpGuides.map((g) => {
      const st = spStatById.get(g.id);
      const lm = SPECIES_LOG_METRICS[g.id];
      const rankCell = st ? `#${st.rank}` : '—';
      const wrCell = st ? `${st.teams}構築 / ${st.wr.toFixed(1)}%` : '—';
      const splitCell = lm ? `${lm.leadWr}% / ${lm.backWr}%` : '—';
      const bestSet = lm?.sets.find((x) => x.isBestWr) ?? lm?.sets[0];
      const setCell = bestSet
        ? `{ab:${bestSet.ab}}・{item:${bestSet.it}}・${bestSet.ev}（${bestSet.n}戦・${bestSet.wr}%）`
        : g.signatureSets;
      return [rankCell, `{sp:${g.id}}`, g.role, wrCell, splitCell, setCell];
    }),
    note: '主要 30 モンスターの 60,000 戦ログ早見表。型別実戦勝率テーブル・有利／不利相手 Top 3・最強相棒・選出＆カスタム EV 解説は直下の詳細カードおよび各モンスター個別ページに掲載。',
  };
  const tierDist: Record<string, number> = {
    bronze: meta.tierCounts.bronze,
    silver: meta.tierCounts.silver,
    gold: meta.tierCounts.gold,
    platinum: meta.tierCounts.platinum,
    master: meta.tierCounts.master,
  };
  out.rankTiers = {
    head: ['ランク', '*レート', '*勝利 BP', 'CPU AI 強度', `*${meta.totalTeams.toLocaleString()} 構築の分布`],
    rows: RANK_TIERS.map((t) => {
      const sampleR = t.id === 'bronze' ? 1400 : t.id === 'silver' ? 1500 : t.minRating;
      const aiLabel = t.id === 'silver' ? 'AI2（〜1499）／ AI3（1500〜）' : `AI${rankedAiLevelOf(sampleR)}`;
      return [t.name, `${t.minRating}〜`, String(t.winBp), aiLabel, `${tierDist[t.id] ?? 0} 構築`];
    }),
    note: `まけても さんかしょうで ${RANKED_LOSE_BP}BP。 レートは 1000〜2500 の あいだ。 ランク帯が あがるほど 相手の 思考 AI も 段階的に 強くなる。`,
  };

  // 環境モンスター実戦ランキング（上位 40 種）
  out.rankMeta = {
    head: ['*順位', 'モンスター', `*採用(${meta.totalTeams.toLocaleString()}中)`, '*遭遇率', '*選出率', '*先発率', '*選出勝率', '*型数', '人気もちもの（上位2）', '人気わざ（上位3）'],
    rows: RANKED_SPECIES_STATS.slice(0, 40).map((s, idx) => [
      String(idx + 1),
      `{sp:${s.id}}`,
      String(s.teams),
      `${((s.teams / meta.totalTeams) * 100).toFixed(1)}%`,
      `${s.pickRate.toFixed(1)}%`,
      `${s.leadRate.toFixed(1)}%`,
      `${s.wr.toFixed(1)}%`,
      String(s.sets),
      s.topItems.slice(0, 2).map(([it, n]) => `{item:${it}}(${Math.round((n / Math.max(1, s.picked)) * 100)}%)`).join(' '),
      s.topMoves.slice(0, 3).map(([mv]) => `{move:${mv}}`).join(' '),
    ]),
    note: `全 ${meta.totalMatches.toLocaleString()} 試合（延べ ${meta.totalPicks.toLocaleString()} 体選出・登場 ${meta.uniqueSpecies} 種）の実測ランキング。選出率＝見せ合いに入った試合で 3 体に選ばれた割合、先発率＝選出されたうち 1 番手だった割合。`,
  };

  // アーキタイプ（戦術カテゴリ）別 メタシェア＆実測勝率
  out.rankArchetypes = {
    head: ['戦術アーキタイプ', '*構築数', '*環境シェア', '*平均 Elo', '*実測勝率', '*平均ターン'],
    rows: RANKED_ARCHETYPE_STATS.map((a) => [
      a.name,
      String(a.teams),
      `${a.share.toFixed(1)}%`,
      `R${a.avgRating}`,
      `${a.wr.toFixed(1)}%`,
      `${a.avgTurns.toFixed(1)}T`,
    ]),
    note: `全 ${meta.totalTeams.toLocaleString()} 構築を 12 の戦術系統に分類した ${meta.totalMatches.toLocaleString()} 戦の実測集計。`,
  };

  // 主要 8 アーキタイプ間の実測相性マトリクス（行が列に勝つ割合 %）
  const topArchs = [...RANKED_ARCHETYPE_STATS].sort((a, b) => b.teams - a.teams).slice(0, 8);
  const muLookup = new Map<string, { wr: number; n: number }>();
  for (const m of RANKED_ARCHETYPE_MATCHUPS) {
    muLookup.set(`${m.a}|${m.b}`, { wr: m.wrA, n: m.n });
    muLookup.set(`${m.b}|${m.a}`, { wr: Math.round((100 - m.wrA) * 10) / 10, n: m.n });
  }
  const archNameMap = new Map<RankedArchetypeBucketId, string>(RANKED_ARCHETYPE_STATS.map((a) => [a.id, a.short]));
  out.rankMatchups = {
    head: ['行 ＼ 列', ...topArchs.map((a) => `*${a.short}`)],
    rows: topArchs.map((rowA) => [
      rowA.short,
      ...topArchs.map((colB) => {
        if (rowA.id === colB.id) return '—';
        const cell = muLookup.get(`${rowA.id}|${colB.id}`);
        if (!cell) return '—';
        const mark = cell.wr >= 56 ? '◎' : cell.wr <= 44 ? '▲' : '';
        return `${mark}${cell.wr.toFixed(0)}%`;
      }),
    ]),
    note: '行の戦術が列の戦術に勝利した実測勝率（◎ 56%以上有利 ／ ▲ 44%以下不利）。上位 8 系統間の直接対決を集計。',
  };

  // 全構築の実測 Elo トップ 20（多様化ラダー含む）
  out.rankTopBuilds = {
    head: ['*順位', '構築名（トレーナー）', '系統', '*実測 Elo', `*${RANKED_SIM_META.matchesPerTeam.toLocaleString()}戦勝敗`, '*勝率', '6 ひき'],
    rows: RANKED_TOP_BUILDS.map((b, idx) => [
      String(idx + 1),
      `${b.archetype}（${b.name}）`,
      archNameMap.get(b.bucket) ?? b.bucket,
      String(b.rating),
      `${b.w}勝${b.l}敗`,
      `${b.wr.toFixed(1)}%`,
      b.species.map((sp) => `{sp:${sp}}`).join(' '),
    ]),
    note: `${poolBreakdown} の計 ${meta.totalTeams.toLocaleString()} 構築から、${meta.matchesPerTeam} 戦 Bradley-Terry Elo 上位 20 構築を抽出。`,
  };

  // 定番 2 体選出コンビ Top 20 ＆ 高勝率コンビ Top 15
  out.rankPairs = {
    head: ['*順位', '2 体選出コンビ', '*同時選出数', '*同時選出勝率'],
    rows: RANKED_PAIR_STATS.slice(0, 20).map((p, idx) => [
      String(idx + 1),
      `{sp:${p.a}} ＋ {sp:${p.b}}`,
      p.picked.toLocaleString(),
      `${p.wr.toFixed(1)}%`,
    ]),
    note: '同じ 3 体選出で同時にバトルへ送り出された 2 体コンビの使用回数トップ 20。',
  };
  out.rankTopPairsWr = {
    head: ['*順位', '高勝率 2 体コンビ（400戦以上）', '*同時選出数', '*同時選出勝率'],
    rows: RANKED_TOP_PAIRS_BY_WR.slice(0, 15).map((p, idx) => [
      String(idx + 1),
      `{sp:${p.a}} ＋ {sp:${p.b}}`,
      p.picked.toLocaleString(),
      `${p.wr.toFixed(1)}%`,
    ]),
    note: '同時選出 400 回以上の実戦データにおける勝率トップ 15 コンビ。',
  };

  // 人気もちもの・とくせい・わざランキング
  out.rankItems = {
    head: ['*順位', 'もちもの', '*構築採用数', '*実戦選出数', '*選出勝率'],
    rows: RANKED_ITEM_STATS.slice(0, 20).map((x, idx) => [
      String(idx + 1),
      `{item:${x.id}}`,
      String(x.teams),
      x.picked.toLocaleString(),
      `${x.wr.toFixed(1)}%`,
    ]),
    note: `実戦 ${meta.totalPicks.toLocaleString()} 体選出におけるもちもの使用数トップ 20 と勝率。`,
  };
  out.rankAbilities = {
    head: ['*順位', 'とくせい', '*構築採用数', '*実戦選出数', '*選出勝率'],
    rows: RANKED_ABILITY_STATS.slice(0, 20).map((x, idx) => [
      String(idx + 1),
      `{ab:${x.id}}`,
      String(x.teams),
      x.picked.toLocaleString(),
      `${x.wr.toFixed(1)}%`,
    ]),
    note: `実戦 ${meta.totalPicks.toLocaleString()} 体選出におけるとくせい使用数トップ 20 と勝率。`,
  };
  out.rankMoves = {
    head: ['*順位', 'わざ', '*構築採用数', '*実戦選出数', '*選出勝率'],
    rows: RANKED_MOVE_STATS.slice(0, 25).map((x, idx) => [
      String(idx + 1),
      `{move:${x.id}}`,
      String(x.teams),
      x.picked.toLocaleString(),
      `${x.wr.toFixed(1)}%`,
    ]),
    note: `実戦 ${meta.totalPicks.toLocaleString()} 体選出における採用わざ使用数トップ 25 と勝率。`,
  };

  const ROLE: Record<RankedRole, string> = { lead: 'せんぽう', sweeper: 'エース', wall: 'うけ', pivot: 'こうたい', weather: 'てんき', breaker: 'くずし' };
  const teamRows = (list: readonly RankedOpponentTeam[]) => [...list].sort((a, b) => b.rating - a.rating).map((t) => {
    const st = RANKED_TEAM_STATS[t.id];
    const rec = st ? `${st.w}勝${st.l}敗（${st.wr.toFixed(0)}%）` : '—';
    const lead = st ? `{sp:${st.topLead}}` : '—';
    return [
      `${t.archetype}（${t.name}）`,
      String(t.rating),
      rec,
      lead,
      t.team.map((m) => `{sp:${m.species}}（${ROLE[m.role]}）`).join(' '),
    ];
  });
  out.rankTeams = {
    head: ['あいて構築（トレーナー）', '*実測 Elo', `*${RANKED_SIM_META.matchesPerTeam.toLocaleString()}戦勝敗`, '最多先発', '6ひき（やくわり）'],
    rows: teamRows(RANKED_TEAMS),
    note: `${poolBreakdown}（計 ${ALL_RANKED_TEAMS.length.toLocaleString()} 構築）から、現在レートと実測 Elo に応じて抽選される。`,
  };
  out.rankRental = {
    head: ['レンタル構築（もちぬし）', '*実測 Elo', `*${RANKED_SIM_META.matchesPerTeam.toLocaleString()}戦勝敗`, '最多先発', '6ひき（やくわり）'],
    rows: teamRows(RANKED_SAMPLE_PARTIES),
    note: 'レンタルで そのまま つかえる 20構築。 ランクバトル受付や バトルチーム管理から 自分のチーム枠へ コピー保存して、技・もちもの・特性・性格・努力値・種族入替まで 自由に 改変できる。 レート戦では あいてとしても 登場する。',
  };
  return out;
}
