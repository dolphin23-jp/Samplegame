/**
 * 天気（docs/v2/FEATURES.md §3）と、時間帯・天気で きまる 条件。ここは 画面に よらない 計算だけ。
 *
 * - 天気の 種類は WeatherKind。体験版の MapDef.weather（いつも おなじ 天気）は そのまま つかえ、エリアの 天気より 先。
 * - エリアの 天気は 日（ゲームの 時計の day か ほんものの 日付）と エリアの id から きまる（同じ 日は 同じ 天気）。
 *   表は world/weather.ts の AREA_WEATHER。
 * - 条件（出現表の 行・置き物と 人・出入口・進化）は { time?: TimeOfDay[]; weather?: WeatherKind[] }。省略は いつでも。
 * - いまの ようす（worldEnv）は フィールドが 毎フレーム 書く（overworld/fieldTime.ts）。present（置き物が いるか）と
 *   進化の 判定が 引数を 省略したとき これを 見る。
 */
import type { TimeOfDay } from './clock';
import type { Weather } from '../data/schema';

export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'blizzard' | 'sand' | 'sun' | 'fog' | 'aurora';
export const WEATHER_KINDS: readonly WeatherKind[] = ['clear', 'cloudy', 'rain', 'storm', 'snow', 'blizzard', 'sand', 'sun', 'fog', 'aurora'];

/** 天気の なまえ（画面に 出す。掲示板の「きょうの てんき」など） */
export const WEATHER_NAME: Record<WeatherKind, string> = {
  clear: 'はれ', cloudy: 'くもり', rain: 'あめ', storm: 'あらし', snow: 'ゆき', blizzard: 'ふぶき', sand: 'すなあらし',
  sun: 'ひざしが つよい', fog: 'きり', aurora: 'オーロラ',
};

/** エリアの 天気表の 1 行（weight の 重みで えらぶ） */
export interface WeatherRoll { w: WeatherKind; weight: number }

/** 戦闘の 天気（あめ・あらし → あめ、ゆき・ふぶき → ゆき、すなあらし、ひざし、きり。ほかは なし。体験版の マップに きりは ない） */
export function battleWeatherOf(w: WeatherKind | null | undefined): Weather | null {
  switch (w) {
    case 'rain': case 'storm': return 'rain';
    case 'snow': case 'blizzard': return 'snow';
    case 'sand': return 'sand';
    case 'sun': return 'sun';
    case 'fog': return 'fog';
    default: return null;
  }
}

/** 文字列の ハッシュ（FNV-1a 32bit） */
function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** 日と エリアから きまる 0〜1 の 数（同じ 日・同じ エリアなら いつも 同じ） */
export function dailyRandom(day: number, key: string): number {
  let x = (hashString(key) ^ Math.imul(Math.floor(day) + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  // mulberry32 の 1 回ぶん
  x = (x + 0x6d2b79f5) >>> 0;
  let t = Math.imul(x ^ (x >>> 15), 1 | x);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** その 日の エリアの 天気（表が 空なら はれ） */
export function rollWeather(table: readonly WeatherRoll[] | undefined, day: number, area: string): WeatherKind {
  if (!table || !table.length) return 'clear';
  const total = table.reduce((s, r) => s + Math.max(0, r.weight), 0);
  if (total <= 0) return 'clear';
  let roll = dailyRandom(day, `weather:${area}`) * total;
  for (const r of table) {
    roll -= Math.max(0, r.weight);
    if (roll < 0) return r.w;
  }
  return table[table.length - 1].w;
}

// ------------------------------------------------------------ 条件
/**
 * いまの ようす（時間帯と 天気）。area・map は いまの マップの エリアの id と マップの id、campaign は いまの 冒険の 地方
 * （進化の 条件 EvoCond で みる。フィールドに 出る まえは なし＝体験版と おなじ）
 */
export interface WorldEnv {
  time: TimeOfDay;
  weather: WeatherKind;
  /** いる エリアの id（MapDef.area。エリアの ない マップ・わからない ときは null か 省略） */
  area?: string | null;
  /** いる マップの id */
  map?: string;
  /** いまの 冒険の 地方（save.campaign） */
  campaign?: string;
}

/** 時間帯・天気・エリアの 条件（省略した ものは いつでも） */
export interface EnvCond { time?: readonly TimeOfDay[]; weather?: readonly WeatherKind[]; area?: readonly string[] }

/** 条件に あうか（cond が 無い・空の 配列なら あう） */
export function envMatches(cond: EnvCond | undefined, env: WorldEnv): boolean {
  if (!cond) return true;
  if (cond.time?.length && !cond.time.includes(env.time)) return false;
  if (cond.weather?.length && !cond.weather.includes(env.weather)) return false;
  // 地域は 地域の id（env.area）か マップの id（env.map）の どちらかで あう
  if (cond.area?.length && !cond.area.some((a) => a === env.area || a === env.map)) return false;
  return true;
}

/** 出現表から いまの 時間帯・天気に あう 行だけ（条件の ない 表は そのまま 同じ 配列を かえす） */
export function slotsNow<T extends EnvCond>(slots: readonly T[], env: WorldEnv): readonly T[] {
  if (!slots.some((s) => s.time?.length || s.weather?.length)) return slots;
  return slots.filter((s) => envMatches(s, env));
}

const DEFAULT_ENV: WorldEnv = { time: 'day', weather: 'clear' };
let current: WorldEnv = DEFAULT_ENV;

/** いまの ようす（フィールドが 書く。フィールドに 出る まえは ひる・はれ） */
export function worldEnv(): WorldEnv {
  return current;
}

/** いまの ようすを 書く（フィールドの 毎フレーム・テスト） */
export function setWorldEnv(env: WorldEnv | null): void {
  if (!env) { current = DEFAULT_ENV; return; }
  current = { time: env.time, weather: env.weather };
  if (env.area) current.area = env.area;
  if (env.map) current.map = env.map;
  if (env.campaign) current.campaign = env.campaign;
}
