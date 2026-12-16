/**
 * フィールドの 時計と 天気（docs/v2/FEATURES.md §2・§3）。FieldScene（field.ts）から 毎フレーム よぶ。
 *
 * - 時計が すすむ のは: フィールドが いちばん上の 画面で（メニュー・会話・戦闘の 画面が 上に あると
 *   FieldScene.update が よばれない）、イベントが うごいておらず（busy・runner.running）、暗転して いない とき。
 *   ゲームの とけいだけ（ほんものの とけいは 端末の 時刻を 読む）。
 * - 天気: イベントの setWeather → マップの weather（いつも おなじ）→ エリアの 日ごとの 天気（world/weather.ts）。
 * - 時間帯か 天気が かわったら いまの ようす（game/weather.ts の worldEnv）を 書きかえ、when の ある 人を 出し入れする
 *   （置き物・出入口は present・warpAt が 毎回 worldEnv を 見るので そのまま かわる）。
 *
 * 開発用（撮影など）: ブラウザの コンソールで
 *   __game.debug.setTime(21, 0)        ゲームの とけいを 21:00 に（ほんものの とけいなら ゲームの とけいに きりかえる）
 *   __game.debug.setDay(3)             日を かえる（エリアの 天気が かわる）
 *   __game.debug.setWeather('storm')   天気を きめる（マップを 出ても のこる。null で もとに もどす。'clear' は はれ）
 *   __game.debug.freeze(true)          時計を とめる
 *   __game.debug.info()                いまの 日・時刻・時間帯・天気・エリア
 * URL の ?time=21:00&weather=fog&freeze=1 でも おなじ ことが できる（ページを ひらいた とき 1 回）。
 */
import type { Game } from '../engine/scene';
import {
  clockMode, ensureClock, FRAMES_PER_MINUTE, MINUTES_PER_DAY, normalizeClock, realClock, tickClock, tideAt, timeOfDay, type ClockSave,
} from '../game/clock';
import { refreshForms, type FormEnv } from '../game/forms';
import { setWorldEnv, WEATHER_KINDS, worldEnv, type WeatherKind, type WorldEnv } from '../game/weather';
import { areaWeatherOn, TIDE_AREAS } from '../world/weather';
import type { FieldScene } from './field';
import { present } from './map';
import { newWeatherFx, type FieldWeather, type WeatherFx } from './fieldWeather';
import { syncTide } from './fieldTide';

/** フィールドの 時計と 天気の ようす（FieldScene.time） */
export interface FieldTime {
  /** 1 分に たりない 端数（フレーム） */
  carry: number;
  /** いまの 日と、その日の 分（小数。見た目の 色を なめらかに する） */
  day: number;
  minute: number;
  /** エリアの 天気（日ごとに きまる。きまった 日と エリア） */
  areaWeather: WeatherKind;
  areaKey: string;
  /** あらしの いなびかり */
  fx: WeatherFx;
}

export function newFieldTime(): FieldTime {
  return { carry: 0, day: 0, minute: 10 * 60, areaWeather: 'clear', areaKey: '', fx: newWeatherFx() };
}

// ------------------------------------------------------------ 開発用の 上書き（撮影）
/** 天気の 上書き（undefined: しない／'clear': はれ） */
let forcedWeather: WeatherKind | undefined;
let frozen = false;
let active: FieldScene | null = null;

/** 毎フレーム: 時計を すすめて、時刻・天気・条件を あわせる */
export function tickFieldTime(s: FieldScene): void {
  const save = s.game.save;
  const idle = !s.busy && !s.runner.running && s.fade === 0;
  if (idle && !frozen && clockMode(save.settings) === 'game') s.time.carry = tickClock(save, s.time.carry);
  syncFieldTime(s);
}

/** 時刻・エリアの 天気・いまの ようすを あわせる（マップを 読んだ とき・毎フレーム） */
export function syncFieldTime(s: FieldScene): void {
  active = s;
  const t = s.time;
  const save = s.game.save;
  if (clockMode(save.settings) === 'real') {
    const d = new Date();
    const c = realClock(d);
    t.day = c.day;
    t.minute = c.minute + d.getSeconds() / 60;
  } else {
    const c = ensureClock(save);
    t.day = c.day;
    t.minute = c.minute + t.carry / FRAMES_PER_MINUTE;
  }
  const area = s.map?.def.area;
  const key = area ? `${area}:${t.day}` : '';
  if (key !== t.areaKey) {
    t.areaKey = key;
    t.areaWeather = areaWeatherOn(area, t.day);
  }
  const env: WorldEnv = { time: timeOfDay(t.minute), weather: s.weather ?? 'clear', ...(area ? { area } : {}), map: s.map?.def.id, campaign: save.campaign };
  const cur = worldEnv();
  // マップ・地方だけ かわった ときは 書くだけ（進化の 条件 EvoCond.area・campaign で みる）
  if ((env.map !== cur.map || env.campaign !== cur.campaign) && env.time === cur.time && env.weather === cur.weather
    && (env.area ?? null) === (cur.area ?? null)) setWorldEnv(env);
  else if (env.time !== cur.time || env.weather !== cur.weather || (env.area ?? null) !== (cur.area ?? null)) {
    setWorldEnv(env);
    refreshWhen(s);
    // くもがわり: 手持ちは フィールドの 天気の 姿に（潮の 姿は 戦闘の はじめだけ）
    refreshForms(save.party, fieldFormEnv(s, false));
  }
  // 潮と 水位（潮の 層の ある マップ。マップを 読んで いる あいだは loadMap が よぶ）
  if (!s.loading) syncTide(s);
}

/**
 * 姿を きめる ための いまの ようす（game/forms.ts）。天気は 天気の ある マップ（エリア・マップの 天気・上書き）だけ、
 * 潮は 潮の ある エリア（TIDE_AREAS）だけ、時間帯は 出会い・戦闘の はじめ（withTide）だけ。ない ものは null（前の 姿の まま）
 */
export function fieldFormEnv(s: FieldScene, withTide = true): FormEnv {
  const area = s.map?.def.area;
  return {
    weather: s.weather ?? (area ? 'clear' : null),
    tide: withTide && area && TIDE_AREAS.includes(area) ? tideAt(s.time.minute) : null,
    // よいまち（ヨイマチ）: 出会った とき・戦闘の はじめの 時間帯（フィールドを 歩いている あいだは かえない）
    time: withTide ? timeOfDay(s.time.minute) : null,
  };
}

/** いまの 天気（イベントの 上書き override → マップの weather → エリアの 天気。開発用の 上書きが いちばん 先） */
export function fieldWeatherNow(s: FieldScene, override: FieldWeather | null | undefined): FieldWeather | null {
  if (forcedWeather !== undefined) return forcedWeather === 'clear' ? null : forcedWeather;
  if (override !== undefined) return override;
  if (!s.map) return null;
  if (s.map.def.weather) return s.map.def.weather;
  const w = s.time.areaWeather;
  return w === 'clear' ? null : w;
}

/** when の ある 人を いまの ようすで 出し入れする（イベントの show・hide より あと勝ち） */
function refreshWhen(s: FieldScene): void {
  if (!s.map) return;
  const flags = s.game.save.flags;
  for (const a of s.actors) if (a.obj?.when) a.visible = present(a.obj, flags);
}

/** ゲームの とけいを かえる（イベントの setClock・開発用） */
export function setGameClock(s: FieldScene, c: ClockSave): void {
  s.game.save.clock = normalizeClock(c);
  s.time.carry = 0;
  syncFieldTime(s);
}

/** 開発用の 上書きを __game.debug に つける（URL の ?time= ?weather= ?freeze= も ここで 読む。1 回だけ） */
let installed = false;
export function installTimeDebug(game: Game): void {
  if (installed) return;
  installed = true;
  const field = () => active;
  const debug = {
    setTime(h: number, m = 0): void {
      game.save.settings.clockMode = 'game';
      const day = ensureClock(game.save).day;
      const f = field();
      const c = { day, minute: ((Math.floor(h * 60 + m) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY };
      if (f) setGameClock(f, c); else game.save.clock = c;
    },
    setDay(d: number): void {
      const c = { day: Math.max(0, Math.floor(d)), minute: ensureClock(game.save).minute };
      const f = field();
      if (f) setGameClock(f, c); else game.save.clock = c;
    },
    setWeather(w: WeatherKind | null): void {
      forcedWeather = w && WEATHER_KINDS.includes(w) ? w : undefined;
      const f = field();
      if (f) syncFieldTime(f);
    },
    freeze(on = true): void {
      frozen = on;
    },
    info() {
      const f = field();
      return f ? { day: f.time.day, minute: f.time.minute, ...worldEnv(), area: f.map?.def.area ?? null } : null;
    },
  };
  const g = game as Game & { debug?: Record<string, unknown> };
  g.debug = { ...(g.debug ?? {}), ...debug };
  try {
    const q = new URLSearchParams(location.search);
    const time = q.get('time')?.match(/^(\d{1,2}):?(\d{2})?$/);
    if (time) debug.setTime(Number(time[1]), Number(time[2] ?? 0));
    const w = q.get('weather');
    if (w) debug.setWeather(w as WeatherKind);
    if (q.get('freeze')) debug.freeze(true);
  } catch { /* location が 無い（テスト）ときは なにも しない */ }
}
