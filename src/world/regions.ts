/**
 * 地方ごとの 素材（docs/v2/FEATURES.md §13）。地方の データ（マップ・トレーナー・種族）から、その地方で 使う
 * 曲と 絵の パスを 拾う。ビルド（tools/regions/plugin.ts）が これを 読んで regions/<id>.json を 作る。
 * ゲームの 実行中は 使わない（ゲームは できあがった JSON を 読む）。
 *
 * ミハテ（本編）は いまは 曲と 環境音だけの 仮の 地方（マップは まだ 無い）。マップが できたら:
 *  1. 下の ミハテの maps・trainers・extraSpecies に 本編の データを 書く（catchAll は 使わない）
 *  2. マップの bgm から 拾える 曲は MIHATE_BGM から のぞいてよい（イベントで 鳴らす 曲だけ 残す）
 *  3. ミハテだけの 絵や 曲は、ソラツギの データに 出てこなければ ソラツギの 保険（catchAll）には 入らない
 */
import { bgmFallback } from '../audio/bgmFallback';
import { FACILITY_CLASSES, FACILITY_DOUBLE_SETS, FACILITY_MASTER, FACILITY_SETS } from '../data/facility';
import { BIG_FRONT } from '../data/sizes';
import { SPECIES } from '../data/species';
import { allEncounters } from './encounters';
import { MIHATE_SPECIES_LIST } from '../data/speciesMihate';
import { TOKOHARU_SPECIES_LIST } from '../data/speciesTokoharu';
import { MIHATE_MAPS, MIHATE_TRAINERS } from './mihate';
import { CAST, castFaceIds } from './mihate/cast';
import { AMBIENCE_IDS, ambienceIdsOf } from './ambience';
import { ALL_MAPS } from './maps/index';
import { buildRegionManifests, type AssetFile, type RegionBuildInput, type RegionBuildResult, type RegionId } from './regionManifest';
import { STARTERS } from './story';
import { ALL_TRAINERS } from './trainers/index';
import type { MapDef, TrainerDef } from './types';

export interface RegionDef {
  id: RegionId;
  /** 画面に 出す 名前 */
  name: string;
  maps: readonly MapDef[];
  trainers: readonly TrainerDef[];
  /** マップの bgm・トレーナーの 曲 いがいに 鳴らす 曲（イベントの s.bgm・タイトル・エンディング） */
  extraBgm: readonly string[];
  /** 出現・シンボル・トレーナー いがいで 出会う 種族（最初の 3 匹・もらう モンスター・イベントの 戦い・施設） */
  extraSpecies: readonly string[];
  /** 戦闘の 絵（トレーナー）・歩く 絵で、マップや トレーナーに 書いていない もの */
  extraTrainerSprites?: readonly string[];
  extraChars?: readonly string[];
  /** 顔絵（public/sprites/faces/<id>.png）で、トレーナーの face に 書いていない もの（会話の 顔絵） */
  extraFaces?: readonly string[];
  /** データから 拾えない ファイル（public/ からの パス。鳴らす しくみが まだ 無い 環境音など） */
  extraFiles?: readonly string[];
  /** 保険（体験版だけ）。regionManifest.ts の RegionBuildInput.catchAll */
  catchAll?: readonly string[];
}

/** 戦闘背景（battle/launch.ts の battleBgFor と同じ 決まり。ボスは 'trial'、水の上は 'sea'） */
function battleBgsOf(m: MapDef): string[] {
  const out = [m.battleBg ?? (m.theme === 'village' || m.theme === 'field' ? 'field' : m.theme)];
  if (allEncounters(m).some((e) => e.water?.length)) out.push('sea');
  return out;
}

/** 進化の 前後を ぜんぶ たどる（つかまえた モンスターは 進化するので） */
function withFamilies(ids: Iterable<string>): Set<string> {
  const out = new Set<string>();
  const stack = [...ids];
  while (stack.length) {
    const id = stack.pop()!;
    const s = SPECIES[id];
    if (!s || out.has(id)) continue;
    out.add(id);
    for (const e of s.evo ?? []) stack.push(e.to);
    if (s.prevo) stack.push(s.prevo);
  }
  return out;
}

/** 曲の id（ファイルが 無ければ 代わりに 鳴る 曲を たどる。exists が 無ければ ぜんぶ） */
function bgmChain(id: string, exists?: (path: string) => boolean): string[] {
  const out: string[] = [];
  for (let cur: string | null = id; cur && !out.includes(cur); cur = bgmFallback(cur)) {
    out.push(cur);
    if (exists?.(`audio/bgm/${cur}.m4a`)) break;
  }
  return out;
}

/** 地方の データに 出てくる 名前（曲・種族・絵）。テストでも 見る */
export interface RegionRefs {
  bgm: Set<string>;
  species: Set<string>;
  trainerSprites: Set<string>;
  chars: Set<string>;
  buildings: Set<string>;
  decor: Set<string>;
  battleBgs: Set<string>;
  /** 顔絵（会話・カットイン） */
  faces: Set<string>;
  /** 環境音（マップの ambience） */
  ambience: Set<string>;
}

export function regionRefs(def: RegionDef): RegionRefs {
  const r: RegionRefs = {
    bgm: new Set(['wild_battle', 'trainer_battle', ...def.extraBgm]),
    species: new Set(def.extraSpecies),
    trainerSprites: new Set(['player_back', ...(def.extraTrainerSprites ?? [])]),
    chars: new Set(['player', ...(def.extraChars ?? [])]),
    buildings: new Set(),
    decor: new Set(),
    battleBgs: new Set(['trial']),
    faces: new Set(def.extraFaces ?? []),
    ambience: new Set(),
  };
  const usedTrainers = new Set<string>();
  for (const m of def.maps) {
    r.bgm.add(m.bgm);
    if (m.bgmNight) r.bgm.add(m.bgmNight);
    for (const a of ambienceIdsOf(m)) r.ambience.add(a);
    for (const bg of battleBgsOf(m)) r.battleBgs.add(bg);
    for (const enc of allEncounters(m)) for (const list of Object.values(enc)) for (const e of list ?? []) r.species.add(e.species);
    for (const o of m.objects ?? []) {
      // モンスターの 人（'mon:<種族>'。群れ・押して 運ぶ 子）は つれあるきの 絵
      if (o.kind === 'npc') { if (o.sprite.startsWith('mon:')) r.species.add(o.sprite.slice(4)); else r.chars.add(o.sprite); if (o.herd) r.species.add(o.herd.species); }
      else if (o.kind === 'trainer') { r.chars.add(o.sprite); usedTrainers.add(o.trainer); }
      else if (o.kind === 'building') r.buildings.add(o.sprite);
      else if (o.kind === 'decor') r.decor.add(o.sprite);
      else if (o.kind === 'symbol') r.species.add(o.species);
    }
  }
  // マップに 置いていない トレーナー（イベントの s.battle）も、その地方の トレーナーなら 使う
  for (const t of def.trainers) {
    r.bgm.add(t.bgm ?? 'trainer_battle');
    if (t.eyeBgm) r.bgm.add(t.eyeBgm);
    r.trainerSprites.add(t.sprite);
    if (t.sprite2) r.trainerSprites.add(t.sprite2);
    if (t.face) r.faces.add(t.face);
    for (const p of [...t.party, ...Object.values(t.tiers ?? {}).flat()]) r.species.add(p.species);
  }
  r.species = withFamilies(r.species);
  return r;
}

/**
 * 名前から public/ の パス（無い ファイルも まざる）。曲は ファイルが 無ければ 代わりに 鳴る 曲まで
 * （exists で ファイルの 有る無しを 見る。見ないときは 代わりの 曲を ぜんぶ）
 */
export function refPaths(r: RegionRefs, exists?: (path: string) => boolean): string[] {
  const out: string[] = [];
  for (const id of r.bgm) for (const b of bgmChain(id, exists)) out.push(`audio/bgm/${b}.m4a`, `audio/bgm/${b}.json`);
  for (const id of r.species) {
    out.push(`sprites/monsters/${id}_front.png`, `sprites/monsters/${id}_back.png`, `sprites/follow/${id}.png`);
    if (BIG_FRONT.includes(id)) out.push(`sprites/monsters/${id}_front_big.png`);
    // 姿ちがいの 絵（ヒツジグモ・シオマチ。data/forms.ts の spriteOf）
    for (const f of SPECIES[id]?.forms ?? []) {
      if (f.sprite) out.push(`sprites/monsters/${f.sprite}_front.png`, `sprites/monsters/${f.sprite}_back.png`, `sprites/follow/${f.sprite}.png`);
    }
  }
  for (const n of r.trainerSprites) out.push(`sprites/trainers/${n}.png`);
  for (const n of r.chars) out.push(n === 'player' ? 'sprites/field/player.png' : `sprites/field/chars/${n}.png`);
  for (const n of r.buildings) out.push(n.startsWith('house_') ? `sprites/field/${n}.png` : `sprites/field/buildings/${n}.png`);
  for (const n of r.decor) out.push(`sprites/field/props/${n}.png`);
  for (const n of r.battleBgs) out.push(`sprites/battle/${n}.png`);
  for (const n of r.faces) out.push(`sprites/faces/${n}.png`);
  for (const n of r.ambience) out.push(`audio/amb/${n}.m4a`, `audio/amb/${n}.json`);
  return out;
}

/** バトル施設の 相手（マップに 書かない） */
const FACILITY_SPECIES = [
  ...FACILITY_SETS, ...FACILITY_DOUBLE_SETS, ...FACILITY_MASTER.silver, ...FACILITY_MASTER.gold,
  ...FACILITY_MASTER.double.silver, ...FACILITY_MASTER.double.gold,
].map((s) => s.species);

/** 本編（ミハテ）の 曲（docs/v2/MUSIC.md）。マップが まだ 無いので ぜんぶ ここに 書く */
const MIHATE_BGM = [
  'mh_title', 'mh_home', 'mh_niihari', 'mh_route_a', 'mh_motoi', 'mh_institute', 'mh_plains', 'mh_plains_night', 'mh_wadachi',
  'mh_trial', 'mh_yohaku', 'mh_wild_battle', 'mh_trainer_battle', 'mh_rival_battle', 'mh_leader_battle', 'mh_yohaku_battle',
  'mh_tag_battle',
  // 2 回目の 15 曲（docs/v2/MUSIC.md §2。マップが まだ 無い 場所の 曲も 先に 入れておく）
  'mh_marsh', 'mh_takayuka', 'mh_canyon', 'mh_benigara', 'mh_cavern', 'mh_mystery', 'mh_dojo', 'mh_watashi', 'mh_river',
  'mh_route_b', 'mh_yotsutsuji', 'mh_admin_battle', 'mh_sad', 'mh_niihari_night', 'mh_motoi_night',
  // 第2幕の 5 曲と 夜 4 曲（docs/v2/MUSIC.md §2。砂漠・雪の森・ソコゾラの マップは まだ 無い）
  'mh_desert', 'mh_fuigo', 'mh_taiga', 'mh_shirakaba', 'mh_sokozora', 'mh_desert_night', 'mh_taiga_night',
  'mh_yotsutsuji_night', 'mh_wadachi_night',
  // 第3幕・終章・クリア後の 9 曲と 夜 2 曲（docs/v2/MUSIC.md §2。ノロシ・霧の海・あまのふち・塔などの マップは まだ 無い）
  'mh_noroshi', 'mh_fogsea', 'mh_highland', 'mh_tower', 'mh_kayoiji', 'mh_usuzumi_battle', 'mh_legend_battle',
  'mh_kuga_battle', 'mh_ending', 'mh_noroshi_night', 'mh_fogsea_night',
];
/** 環境音（public/audio/amb。docs/v2/MUSIC.md §6）。マップの ambience からも 拾うが、マップが そろうまでは ぜんぶ 入れる */
const MIHATE_AMB = AMBIENCE_IDS;

export const REGIONS: readonly RegionDef[] = [
  {
    id: 'soratsugi',
    name: 'ソラツギ',
    maps: ALL_MAPS,
    trainers: ALL_TRAINERS,
    // イベントで 鳴らす 曲（s.bgm）・タイトル・エンディング・伝説・施設
    extraBgm: ['title', 'ending', 'rival', 'hq', 'villain', 'legend_battle', 'champion_battle', 'facility'],
    extraSpecies: [...STARTERS, 'amakakeru', ...FACILITY_SPECIES],
    extraTrainerSprites: [FACILITY_MASTER.sprite, ...FACILITY_CLASSES.map((c) => c.sprite)],
    extraChars: [FACILITY_MASTER.sprite],
    // 体験版は 全部の 素材を つかうので、データから 拾いきれない ものも ぜんぶ 入れる
    catchAll: ['audio', 'sprites'],
  },
  {
    id: 'mihate',
    name: 'ミハテ',
    maps: MIHATE_MAPS,
    trainers: MIHATE_TRAINERS,
    // バトル施設の 写し（「ミハテの ルール」）の あるじの 曲は 体験版と おなじ
    extraBgm: [...MIHATE_BGM, 'leader_battle', 'champion_battle'],
    // マップが まだ 無いので 本編の 種族（姿ちがいも）と 裂け目・遺跡で 出現する トコハル種族は ぜんぶ ここに 書く
    extraSpecies: [...MIHATE_SPECIES_LIST.map((s) => s.id), ...TOKOHARU_SPECIES_LIST.map((s) => s.id)],
    // 主な 人物の 絵（マップが まだ 少ないので CAST から。world/mihate/cast.ts）と 会話の 顔絵
    // バトル施設の 写し（クリア後の アマツシマ。「ミハテの ルール」）の あるじ・あいての 絵も
    extraChars: [...Object.values(CAST).map((c) => c.char), FACILITY_MASTER.sprite, ...FACILITY_CLASSES.map((c) => c.sprite)],
    extraTrainerSprites: [...Object.values(CAST).map((c) => c.trainer), FACILITY_MASTER.sprite, ...FACILITY_CLASSES.map((c) => c.sprite)],
    extraFaces: castFaceIds(),
    extraFiles: MIHATE_AMB.flatMap((id) => [`audio/amb/${id}.m4a`, `audio/amb/${id}.json`]),
  },
];

/** ビルド用: public/ の ファイルから すべての 地方の 一覧を 作る */
export function buildAllRegionManifests(files: readonly AssetFile[]): RegionBuildResult[] {
  const have = new Set(files.map((f) => f.path));
  const exists = (p: string) => have.has(p);
  const inputs: RegionBuildInput[] = REGIONS.map((d) => ({
    id: d.id, name: d.name, refs: [...refPaths(regionRefs(d), exists), ...(d.extraFiles ?? [])], catchAll: d.catchAll,
  }));
  return buildRegionManifests(files, inputs);
}
