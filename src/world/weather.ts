/**
 * エリアの 天気表（docs/v2/FEATURES.md §3）。MapDef.area に エリアの id を 書くと、その マップは 日ごとに
 * この 表から 天気が きまる（game/weather.ts の rollWeather。同じ 日・同じ エリアは 同じ 天気）。
 * MapDef.weather（いつも おなじ 天気）が ある マップは そちらが 先。体験版の マップには area を 書かない。
 *
 * エリアの id は 本編（ミハテ）の 仮の なまえ（docs/v2/VISION.md の 地図）。物語の 文書で きまったら 置きかえる。
 */
import { rollWeather, type WeatherKind, type WeatherRoll } from '../game/weather';

export const AREA_WEATHER: Record<string, WeatherRoll[]> = {
  /** ふるさと（海辺の 開拓村） */
  furusato: [{ w: 'clear', weight: 6 }, { w: 'cloudy', weight: 3 }, { w: 'rain', weight: 2 }, { w: 'fog', weight: 1 }],
  /** ハブ1（河口の 町） */
  hub1: [{ w: 'clear', weight: 6 }, { w: 'cloudy', weight: 3 }, { w: 'rain', weight: 2 }],
  /** 湿原・三角州 */
  marsh: [{ w: 'clear', weight: 3 }, { w: 'cloudy', weight: 3 }, { w: 'rain', weight: 3 }, { w: 'storm', weight: 1 }, { w: 'fog', weight: 2 }],
  /** 大草原 */
  prairie: [{ w: 'clear', weight: 6 }, { w: 'sun', weight: 2 }, { w: 'cloudy', weight: 2 }, { w: 'rain', weight: 1 }, { w: 'storm', weight: 1 }],
  /** 赤い 峡谷 */
  canyon: [{ w: 'clear', weight: 5 }, { w: 'sun', weight: 3 }, { w: 'cloudy', weight: 1 }, { w: 'sand', weight: 1 }, { w: 'rain', weight: 1 }],
  /** ハブ2（高原の 交易都市） */
  hub2: [{ w: 'clear', weight: 6 }, { w: 'cloudy', weight: 2 }, { w: 'rain', weight: 1 }, { w: 'snow', weight: 1 }],
  /** 砂の 海 */
  desert: [{ w: 'sun', weight: 5 }, { w: 'sand', weight: 4 }, { w: 'clear', weight: 2 }, { w: 'rain', weight: 1 }],
  /** 雪の 森（よるは オーロラ） */
  snowforest: [{ w: 'snow', weight: 5 }, { w: 'blizzard', weight: 2 }, { w: 'cloudy', weight: 2 }, { w: 'clear', weight: 1 }, { w: 'aurora', weight: 2 }],
  /** ハブ3（霧の うみに めんした がけの 町。霧の 日は したの だんが まよい霧） */
  hub3: [{ w: 'clear', weight: 3 }, { w: 'cloudy', weight: 2 }, { w: 'fog', weight: 4 }, { w: 'rain', weight: 2 }],
  /** 霧の 群島 */
  isles: [{ w: 'fog', weight: 5 }, { w: 'cloudy', weight: 2 }, { w: 'rain', weight: 2 }, { w: 'clear', weight: 2 }, { w: 'storm', weight: 1 }],
  /** 天のふち 高地 */
  highland: [{ w: 'clear', weight: 4 }, { w: 'cloudy', weight: 3 }, { w: 'storm', weight: 1 }, { w: 'fog', weight: 1 }],
};

/** その 日の エリアの 天気（知らない エリアは はれ） */
export function areaWeatherOn(area: string | undefined, day: number): WeatherKind {
  if (!area) return 'clear';
  return rollWeather(AREA_WEATHER[area], day, area);
}

/**
 * 潮の ある エリア（海辺・河口・湿原）。ここでは 潮で 姿の かわる 種族（シオマチ）が その 潮の 姿に なる
 * （game/clock.ts の tideAt、game/forms.ts）。ほかの ところでは 前の 姿の まま。
 */
export const TIDE_AREAS: readonly string[] = ['furusato', 'hub1', 'marsh'];

/**
 * 視界の せまく なる 天気（エリア → 天気）。この エリアで この 天気の ときは 主人公の まわり しか 見えない
 * （overworld/fieldLight.ts の drawSky）。砂の うみの すなあらし。
 */
export const NARROW_VIEW: Record<string, readonly WeatherKind[]> = {
  desert: ['sand'],
};

/** いまの エリアと 天気で 視界が せまいか */
export function narrowView(area: string | undefined, w: WeatherKind | null | undefined): boolean {
  return !!area && !!w && (NARROW_VIEW[area]?.includes(w) ?? false);
}
