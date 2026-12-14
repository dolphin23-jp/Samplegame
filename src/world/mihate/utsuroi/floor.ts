/**
 * うつろいの いせきの 階の マップ（docs/v2/FEATURES.md §15）。形は src/game/utsuroi.ts の generateFloor（シードと 階で きまる）、
 * ここでは それを MapDef（theme ruins）と しらべびとの TrainerDef に する。
 * マップの id は `utsuroi_<ルール><シード>_<階>`（floorMapId）。id だけから 作りなおせるので、セーブの player.map から 読みこめる
 * （maps/index.ts の getMapDef が 表に ない id で resolveFloor を よぶ。mihate/index.ts の DynamicMaps）。
 * 階の 中の フラグは みな `ut_` か `trainer_utsuroi_` で はじまり、階を おりる・探検が おわると けす（game/utsuroi.ts の clearRunFlags）。
 */
import { generateFloor, parseFloorId, type FloorPlan } from '../../../game/utsuroi';
import type { MapDef, MapObj, Script, TrainerDef } from '../../types';

/** 階の 曲（新曲が まだ ないので かわりの 曲。docs/v2/MUSIC.md §2） */
export const FLOOR_BGM = 'mh_mystery';
/** しらべびとの 曲・主の 曲 */
export const TRAINER_BGM = 'mh_trainer_battle';
export const MASTER_BGM = 'mh_legend_battle';

/** 階の 中だけの フラグ */
export const UT = {
  master: 'ut_master',
  fossil: 'ut_fossil',
  item: (k: number) => `ut_i${k}`,
  shard: (k: number) => `ut_s${k}`,
} as const;

/** しらべびとの トレーナーの id（勝つと trainer_<id> の フラグ） */
export const trainerId = (mapId: string, k: number): string => `${mapId}_t${k}`;

const flow = () => import('./flow');

/** 階の 名前 */
export const floorName = (floor: number): string => `うつろいの いせき ちか${floor}かい`;

function trainersOf(id: string, plan: FloorPlan): TrainerDef[] {
  return plan.trainers.map((t, k) => ({
    id: trainerId(id, k), cls: t.cls, name: t.name, sprite: t.sprite, ai: t.ai, prize: 0, bgm: TRAINER_BGM,
    intro: t.intro, lose: 'まけた…… この かいの きろくは\nきみに ゆずるよ。', after: t.after,
    party: t.party.map((p) => ({ species: p.species, level: p.level })),
  }));
}

/** 階の MapDef（plan は generateFloor の もの） */
export function floorMapDef(id: string, plan: FloorPlan): MapDef {
  const masterFloor = plan.kind === 'master';
  const shown = masterFloor ? { showIf: UT.master } : {};
  const objects: MapObj[] = [
    { kind: 'trigger', x: plan.stairs.x, y: plan.stairs.y, script: async (s) => (await flow()).stairsScript(s) },
    ...plan.items.map((it, k): MapObj => ({ kind: 'item', x: it.x, y: it.y, item: it.item, count: it.count, flag: UT.item(k) })),
    ...plan.shards.map((p, k): MapObj => ({
      kind: 'decor', x: p.x, y: p.y, sprite: 'glow_ore', solid: true, hideIf: UT.shard(k),
      script: async (s) => (await flow()).shardScript(s, UT.shard(k), p.n),
    })),
    ...plan.trainers.map((t, k): MapObj => ({
      kind: 'trainer', x: t.x, y: t.y, trainer: trainerId(id, k), sprite: t.sprite, facing: t.facing, sight: t.sight,
    })),
    ...plan.props.map((p): MapObj => ({ kind: 'decor', x: p.x, y: p.y, sprite: p.sprite, solid: true, text: 'くずれた いしの かざり。\nふしぎな もようが ほられている。' })),
  ];
  if (plan.fossil) {
    const f = plan.fossil;
    objects.push({ kind: 'decor', x: f.x, y: f.y, sprite: 'bone_rock', solid: true, hideIf: UT.fossil,
      script: async (s) => (await flow()).fossilScript(s, f.item) });
  }
  if (plan.master) {
    const m = plan.master;
    objects.push({ kind: 'npc', id: 'ut_master', x: m.x, y: m.y, sprite: `mon:${m.species}`, facing: 'down', move: 'still', hideIf: UT.master,
      script: async (s) => (await flow()).masterScript(s, m.species, m.level) });
  }
  if (plan.spring) objects.push({ kind: 'decor', x: plan.spring.x, y: plan.spring.y, sprite: 'light_spring', solid: true, ...shown, script: springScript });
  if (plan.exit) objects.push({ kind: 'decor', x: plan.exit.x, y: plan.exit.y, sprite: 'rune_stone', solid: true, ...shown, script: exitScript });
  if (plan.box) objects.push({ kind: 'decor', x: plan.box.x, y: plan.box.y, sprite: 'stone_tablet', solid: true, script: boxScript });
  return {
    id, name: floorName(plan.floor), theme: 'ruins', bgm: FLOOR_BGM, battleBg: 'ruins', noRide: true, roofed: true,
    groundTex: { floor: 'ruinfloor' },
    ambience: { id: 'cave_drips', volume: 0.35 },
    rows: plan.rows,
    objects,
    encounters: plan.kind === 'rest' ? undefined : { grass: plan.encounters },
    rate: 1 / 10,
    entries: { start: { x: plan.start.x, y: plan.start.y, facing: 'down' } },
    ...(plan.dark ? { darkness: { radius: 84, grow: 0, depth: 0.82, lamps: [{ x: plan.stairs.x, y: plan.stairs.y, r: 36, color: '#ffd890', small: true }] } } : {}),
    onEnter: floorEnter,
  };
}

const springScript: Script = async (s) => (await flow()).springScript(s);
const exitScript: Script = async (s) => (await flow()).exitScript(s);
const boxScript: Script = async (s) => (await flow()).boxScript(s);
const floorEnter: Script = async (s) => (await flow()).floorEnter(s);

/** つくった 階を すこし とっておく（おなじ 階を なんども 作らない） */
const cache = new Map<string, { map: MapDef; trainers: TrainerDef[]; plan: FloorPlan }>();

/** id から 階を 作る（うつろいの 階の id でなければ null） */
export function resolveFloor(id: string): { map: MapDef; trainers: TrainerDef[]; plan: FloorPlan } | null {
  const hit = cache.get(id);
  if (hit) return hit;
  const p = parseFloorId(id);
  if (!p) return null;
  const plan = generateFloor(p.seed, p.floor, p.rule);
  const r = { map: floorMapDef(id, plan), trainers: trainersOf(id, plan), plan };
  if (cache.size >= 4) cache.delete(cache.keys().next().value as string);
  cache.set(id, r);
  return r;
}
