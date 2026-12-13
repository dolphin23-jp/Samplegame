/**
 * 技 → 演出のレシピ。技のデータ（タイプ・分類・威力・flags・special・天気やフィールド）から えらぶ。
 * 名前で えらぶのは「キック」など 見た目が はっきり わかる ものだけ。どうしても合わないものは OVERRIDE で決める。
 *
 * - レシピ（recipes.ts）は 30 ほどの 型。'$elem' などの素材は タイプごとの表（下）で 置きかわる。
 * - 強さ（tier）: 0 ふつう、1 強い技（威力 100 以上・じばく・ふんか）、2 決め技（SIGNATURE の種族が その技を使ったとき）。
 */
import type { MoveData } from '../../data/schema';
import type { TypeId } from '../../data/types';
import type { FxFamily } from './assets';
import { FX_COLORS } from './colors';
import type { FamToken, RecipeId } from './recipes';

export type Tier = 0 | 1 | 2;

/** 技ごとの素材（レシピの '$elem' などに入る） */
export type FxParams = Record<FamToken, FxFamily>;

export interface MoveFx {
  recipe: RecipeId;
  tier: Tier;
  /** 'type' の色 */
  color: string;
  params: FxParams;
}

/**
 * 決め技: 御三家の最後の姿が 最後に覚える技と、伝説・準伝説の いちばん強い技。
 * 覚える技は自動生成なので 専用の技は無い。「その種族が その技を使ったとき」だけ 大きな演出にする。
 */
export const SIGNATURE: Record<string, string> = {
  oobake: 'kusabana_arashi', hibanagiri: 'hidaruma_tackle', narukamo: 'uminari_ikari',
  shimakujira: 'uminari_ikari', enzan: 'hidaruma_tackle', ginsetsu: 'yuki_ooarashi', kagamimori: 'otenba_rush',
  kumoei: 'ookaze_uzu', amakakeru: 'hoshifuru_ryuu', tsuchinomiya: 'inochigake_zutsuki', kakehashi: 'kokoro_oonami',
};

// ------------------------------------------------------------ タイプごとの素材
/** 当たったところに出す タイプの素材 */
const ELEM: Record<TypeId, FxFamily> = {
  normal: 'sparkle', fire: 'flame', water: 'splash', grass: 'leaves', electric: 'sparks', ice: 'ice_shards',
  fighting: 'punch', poison: 'poison', ground: 'dust', flying: 'slash', psychic: 'psychic', bug: 'needles',
  rock: 'rocks', ghost: 'ghost', dragon: 'orb', dark: 'dark', steel: 'steel', fairy: 'fairy',
};
/** 空から ふらせる もの（rain は飛ばす、rockfall は その場で落ちる素材） */
const RAIN: Partial<Record<TypeId, FxFamily>> = {
  rock: 'rocks', ice: 'needles', bug: 'needles', steel: 'needles', normal: 'sparkle', fairy: 'sparkle', dragon: 'orb', grass: 'leaves', ghost: 'ghost',
};
/** いきの つぶ */
const STREAM: Partial<Record<TypeId, FxFamily>> = {
  fire: 'flame', water: 'bubbles', grass: 'leaves', electric: 'sparks',
};
/** 足元から ふきあげる もの */
const GROUND: Partial<Record<TypeId, FxFamily>> = {
  fire: 'fire_pillar', water: 'splash', ice: 'ice_shards', ground: 'quake', poison: 'poison', dark: 'dark', dragon: 'dragon',
  rock: 'rocks', grass: 'vine', electric: 'lightning', ghost: 'dark',
};
/** じぶんの オーラ（能力を あげる・突進の 出だし） */
const AURA: Record<TypeId, FxFamily> = {
  normal: 'orb', fire: 'fire_pillar', water: 'bubbles', grass: 'leaves', electric: 'sparks', ice: 'sparkle',
  fighting: 'orb', poison: 'smoke', ground: 'dust', flying: 'wind', psychic: 'psychic', bug: 'wind',
  rock: 'sparkle', ghost: 'ghost', dragon: 'dragon', dark: 'smoke', steel: 'barrier', fairy: 'fairy',
};
/** 大きな 当たり（強い技） */
const BIG: Partial<Record<TypeId, FxFamily>> = {
  fire: 'explosion', normal: 'explosion', fighting: 'explosion', rock: 'explosion', ground: 'explosion', steel: 'explosion', dragon: 'explosion',
};
/** あいてに むけた しぐさ（能力を さげる・場の技） */
const GESTURE: Partial<Record<TypeId, FxFamily>> = {
  ground: 'dust', rock: 'dust', steel: 'sound', dragon: 'dark', dark: 'dark', bug: 'vine', fairy: 'fairy', electric: 'sparks',
  psychic: 'psychic', flying: 'wind', ice: 'smoke', poison: 'smoke', ghost: 'ghost', water: 'bubbles', grass: 'leaves', fire: 'embers',
};
/** しかけ */
const HAZARD: Partial<Record<TypeId, FxFamily>> = { rock: 'rocks', ground: 'needles', poison: 'orb' };
/** 状態異常の 見た目 */
const STATUS_FAM: Record<string, FxFamily> = {
  psn: 'poison', tox: 'poison', brn: 'flame', par: 'sparks', slp: 'sparkle', frz: 'ice_shards', confuse: 'psychic',
};

/** 名前と特別な効果だけでは えらびにくい技 */
const OVERRIDE: Record<string, RecipeId> = {
  // 見た目が タイプの決まりと ちがう もの
  hoshikuzu_shower: 'rain', hoshifuru_ryuu: 'meteor', hyouga_otoshi: 'rain', subayai_tsurara: 'volley',
  oonami_zabun: 'wave', shiokara_nami: 'wave', dorohane: 'orb', ishi_manazashi: 'orb', hibana_tsubute: 'orb',
  fushigina_katamari: 'orb', doku_oonadare: 'eruption', urameshi_konbou: 'darkness', obake_dama: 'shadow',
  yamiiro_wave: 'darkness', ryuu_tameiki: 'breath', moyamoya_gas: 'breath', shakunetsu_hou: 'breath', hohoemi_kaze: 'sparkle',
  // 2 ターン技・かえし技
  mogutte_attack: 'dig', kumoiri_dive: 'dive', ukete_kaeshi: 'counter', kagami_gaeshi: 'counter',
};

/** 変化技の special → レシピ */
const STATUS_SPECIAL: Record<string, RecipeId> = {
  protect: 'protect', endure: 'endure', reflect: 'screen', light_screen: 'screen', stealth_rock: 'hazard', spikes: 'hazard',
  toxic_spikes: 'hazard', rest: 'heal', weather_heal: 'heal', roost: 'heal', heal_bell: 'heal', leech_seed: 'seed',
  trick: 'swap', pain_split: 'swap', haze: 'haze', defog: 'haze', trick_room: 'field', tailwind: 'gust', roar: 'sound',
  focus_energy: 'buff', belly_drum: 'buff', taunt: 'debuff', yawn: 'powder', sleep_talk: 'glow',
  ally_cheer: 'buff', draw_fire: 'glow', spread_guard: 'screen',
};

const KICK = /キック|げり|けり/;
const PIERCE = /ドリル|くちばし|づき|はり$/;
const BEAM = /ビーム|こうせん|ほう$/;

/** 技 → レシピの名前（データだけで決まる。テストで 全部の技を 確かめる） */
export function recipeOf(mv: MoveData): RecipeId {
  const o = OVERRIDE[mv.id];
  if (o) return o;
  const f = mv.flags ?? [];
  if (mv.cat === 'status') {
    if (mv.weather) return 'weather';
    if (mv.terrain) return 'terrain';
    const sp = mv.special ? STATUS_SPECIAL[mv.special] : undefined;
    if (sp) return sp;
    if (mv.heal) return 'heal';
    if (mv.target === 'self' || (mv.boosts && mv.boostSelf)) return 'buff';
    if (f.includes('powder')) return 'powder';
    if (f.includes('sound')) return 'soundStatus';
    if (mv.status || mv.confuse) return 'inflict';
    if (mv.boosts) return 'debuff';
    return 'glow';
  }
  if (mv.special === 'explosion') return 'explosion';
  if (mv.drain) return f.includes('punch') ? 'punch' : 'drain';
  if (f.includes('quake')) return 'quake';
  if (mv.special === 'eruption') return mv.type === 'water' ? 'wave' : 'eruption';
  if (f.includes('wind')) return mv.type === 'ice' ? 'blizzard' : 'gust';
  if (f.includes('sound')) return 'sound';
  if (f.includes('punch')) return 'punch';
  if (f.includes('bite')) return 'bite';
  if (f.includes('slice')) return /つめ/.test(mv.name) ? 'claw' : f.includes('contact') ? 'slash' : 'gust';
  if (f.includes('contact')) {
    if (KICK.test(mv.name)) return 'kick';
    if (PIERCE.test(mv.name)) return 'drill';
    if (mv.power >= 100 || mv.recoil) return 'rush';
    return 'tackle';
  }
  if (mv.hits) return 'volley';
  if (f.includes('bullet') || f.includes('pulse')) return 'orb';
  if (BEAM.test(mv.name)) return 'beam';
  switch (mv.type) {
    case 'electric': return mv.power >= 90 ? 'lightning' : 'zap';
    case 'fire': return mv.power >= 100 ? 'eruption' : 'breath';
    case 'water': return 'breath';
    case 'grass': return 'leafstorm';
    case 'ice': return 'eruption';
    case 'rock': return 'rockfall';
    case 'ground': return 'eruption';
    case 'psychic': return 'psywave';
    case 'ghost': return 'shadow';
    case 'dark': return 'darkness';
    case 'dragon': return 'dragon';
    case 'fairy': return 'sparkle';
    case 'flying': return 'gust';
    case 'bug': return 'volley';
    case 'poison': return 'orb';
    default: return 'orb';
  }
}

/** 強さ（0 ふつう・1 強い・2 決め技） */
export function tierOf(mv: MoveData, species?: string): Tier {
  if (species && SIGNATURE[species] === mv.id) return 2;
  if (mv.power >= 100 || mv.special === 'explosion' || mv.special === 'eruption') return 1;
  return 0;
}

/** 技の素材の表（タイプと状態異常から） */
export function paramsOf(mv: MoveData, type: TypeId = mv.type): FxParams {
  const statusKey = mv.status ?? (mv.confuse ? 'confuse' : mv.special === 'yawn' ? 'slp' : '');
  return {
    $elem: ELEM[type],
    $proj: mv.hits ? 'needles' : 'orb',
    $rain: RAIN[type] ?? 'orb',
    $stream: STREAM[type] ?? 'smoke',
    $ground: GROUND[type] ?? 'dust',
    $aura: AURA[type],
    $status: STATUS_FAM[statusKey] ?? ELEM[type],
    $big: BIG[type] ?? 'punch',
    $hazard: HAZARD[type] ?? 'rocks',
    $gesture: GESTURE[type] ?? 'sparkle',
  };
}

/** 技の演出（type は そのとき 実際に出たタイプ。そらもようボールなどで かわる） */
export function moveFx(mv: MoveData, species?: string, type: TypeId = mv.type): MoveFx {
  return { recipe: recipeOf(mv), tier: tierOf(mv, species), color: FX_COLORS[type] ?? '#ffffff', params: paramsOf(mv, type) };
}
