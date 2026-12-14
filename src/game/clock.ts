/**
 * 時計（docs/v2/FEATURES.md §2）。ここは 画面に よらない 計算だけ（テストで たしかめる）。
 * フィールドで 時計を すすめる・色を かえるのは overworld/fieldTime.ts と fieldLight.ts。
 *
 * - ゲームの 時計（標準）: 実時間 1.5 秒で 1 分（1 日 ＝ 36 分）。フィールドが いちばん上で、イベント・会話・
 *   メニュー・戦闘・暗転の ない ときだけ すすむ（fieldTime.ts の tickFieldClock）。セーブの clock に のこる。
 * - ほんものの 時計: 端末の 時刻。day は 1970-01-01 からの 日数（その 土地の 日付）。
 * - あたらしく はじめた セーブは 8:00（あさ）。clock の ない 古い セーブは 10:00（ひる）から。
 */
import type { Settings } from '../save/save';

/** 時間帯（あさ 5:00〜9:59・ひる 10:00〜16:59・ゆうがた 17:00〜18:59・よる 19:00〜4:59） */
export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';
export const TIMES_OF_DAY: readonly TimeOfDay[] = ['morning', 'day', 'evening', 'night'];

/** 時間帯の なまえ（画面に 出す） */
export const TIME_NAME: Record<TimeOfDay, string> = { morning: 'あさ', day: 'ひる', evening: 'ゆうがた', night: 'よる' };

/** せってい「とけい」: ゲームの とけい（標準）／ほんものの とけい（端末の 時刻） */
export type ClockMode = 'game' | 'real';

/** セーブの clock（ゲームの とけいの とき）。day は 0 から、minute は その日の 0〜1439 */
export interface ClockSave {
  day: number;
  minute: number;
}

export const MINUTES_PER_DAY = 24 * 60;
/** ゲームの 1 分 ＝ 実時間 1.5 秒 ＝ 90 フレーム（60fps） */
export const FRAMES_PER_MINUTE = 90;
/** あたらしい セーブの 時刻（1 日目の 8:00） */
export const NEW_GAME_CLOCK: Readonly<ClockSave> = { day: 0, minute: 8 * 60 };
/** clock の ない 古い セーブの 時刻（1 日目の 10:00） */
export const OLD_SAVE_CLOCK: Readonly<ClockSave> = { day: 0, minute: 10 * 60 };

/** 時間帯の はじまり（分） */
const STARTS: [TimeOfDay, number][] = [['morning', 5 * 60], ['day', 10 * 60], ['evening', 17 * 60], ['night', 19 * 60]];

/** その日の 分（0〜1439 に まるめる。小数も よい）の 時間帯 */
export function timeOfDay(minute: number): TimeOfDay {
  const m = wrapMinute(minute);
  if (m < 5 * 60 || m >= 19 * 60) return 'night';
  if (m < 10 * 60) return 'morning';
  if (m < 17 * 60) return 'day';
  return 'evening';
}

/**
 * その 時刻が 入る「ばん（ひとばん）」の 番号。ゆうがた・よる（17:00〜つぎの 日の 4:59）を ひとつに かぞえる:
 * 0:00〜4:59 は まえの 日の ばん（日付が かわっても おなじ よる）。あさ・ひるは その 日の ばん（つぎに くる よる）
 */
export function nightOf(c: { day: number; minute: number }): number {
  return wrapMinute(c.minute) < 5 * 60 ? c.day - 1 : c.day;
}

/**
 * 潮（みちしお high・ひきしお low）。1 日に 2 回ずつ（docs/v2/FEATURES.md §2）:
 * みちしお 0:00〜5:59 と 12:00〜17:59、ひきしお 6:00〜11:59 と 18:00〜23:59。
 * 潮の ある エリア（world/weather.ts の TIDE_AREAS）で シオマチの 姿を きめる。
 */
export type Tide = 'high' | 'low';
export const TIDE_NAME: Record<Tide, string> = { high: 'みちしお', low: 'ひきしお' };

/** その 時刻（ClockSave か その日の 分）の 潮 */
export function tideAt(c: Pick<ClockSave, 'minute'> | number): Tide {
  const m = wrapMinute(typeof c === 'number' ? c : c.minute);
  return Math.floor(m / (6 * 60)) % 2 === 0 ? 'high' : 'low';
}

function wrapMinute(m: number): number {
  return ((m % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/** 時刻を ととのえる（minute を 0〜1439 に、あふれた 分は day に くりこす。1 日目の 0:00 より 前には もどらない） */
export function normalizeClock(c: ClockSave): ClockSave {
  const total = Math.max(0, Math.floor(c.day) * MINUTES_PER_DAY + Math.floor(c.minute));
  const day = Math.floor(total / MINUTES_PER_DAY);
  return { day, minute: total - day * MINUTES_PER_DAY };
}

/** n 分 すすめた 時刻 */
export function addMinutes(c: ClockSave, n: number): ClockSave {
  return normalizeClock({ day: c.day, minute: c.minute + n });
}

/** やすむ: つぎの あさ（6:00）・よる（20:00）まで。ちょうど その 時刻なら まる 1 日 あと */
export const REST_TARGET = { morning: 6 * 60, night: 20 * 60 } as const;
export function restUntil(c: ClockSave, until: keyof typeof REST_TARGET): ClockSave {
  const target = REST_TARGET[until];
  let wait = target - c.minute;
  if (wait <= 0) wait += MINUTES_PER_DAY;
  return addMinutes(c, wait);
}

/** 端末の 時刻（day は その 土地の 日付の 1970-01-01 からの 日数） */
export function realClock(d: Date): ClockSave {
  return { day: localDayNumber(d), minute: d.getHours() * 60 + d.getMinutes() };
}

/** その 土地の 日付の 通し番号（同じ 日付なら 同じ 数） */
export function localDayNumber(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

/** せっていの 時計の 種類（省略は ゲームの とけい） */
export function clockMode(s: Pick<Settings, 'clockMode'>): ClockMode {
  return s.clockMode === 'real' ? 'real' : 'game';
}

/** セーブの 時計（無ければ 古い セーブとして 10:00 を 書きこむ） */
export function ensureClock(save: { clock?: ClockSave }): ClockSave {
  if (!save.clock || !Number.isFinite(save.clock.day) || !Number.isFinite(save.clock.minute)) save.clock = { ...OLD_SAVE_CLOCK };
  return save.clock;
}

/** いまの 時刻（ゲームの とけいなら セーブの clock、ほんものなら 端末の 時刻） */
export function currentClock(save: { clock?: ClockSave; settings: Pick<Settings, 'clockMode'> }, now: Date = new Date()): ClockSave {
  return clockMode(save.settings) === 'real' ? realClock(now) : { ...ensureClock(save) };
}

/**
 * ゲームの とけいを frames フレーム すすめる。carry は 1 分に たりない 端数（フレーム）。
 * もどりは あたらしい 端数（呼んだ 側が とっておく）。分が かわると save.clock を 書きかえる
 */
export function tickClock(save: { clock?: ClockSave }, carry: number, frames = 1): number {
  let f = carry + frames;
  if (f < FRAMES_PER_MINUTE) return f;
  const n = Math.floor(f / FRAMES_PER_MINUTE);
  f -= n * FRAMES_PER_MINUTE;
  save.clock = addMinutes(ensureClock(save), n);
  return f;
}

/** 7:05 の ような 表示 */
export function formatClock(minute: number): string {
  const m = Math.floor(wrapMinute(minute));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

/**
 * 時間帯の まざりぐあい（見た目用）。境目の まえ 30 分〜あと 30 分の 1 時間で となりの 時間帯へ なめらかに うつる
 * （4:30〜5:30 よる→あさ、9:30〜10:30 あさ→ひる、16:30〜17:30 ひる→ゆうがた、18:30〜19:30 ゆうがた→よる）。
 * minute は 小数でも よい。もどりの 重みは 足すと 1
 */
export function timeBlend(minute: number): Record<TimeOfDay, number> {
  const m = wrapMinute(minute);
  const w: Record<TimeOfDay, number> = { morning: 0, day: 0, evening: 0, night: 0 };
  for (let i = 0; i < STARTS.length; i++) {
    const [next, at] = STARTS[i];
    const prev = STARTS[(i + STARTS.length - 1) % STARTS.length][0];
    const d = m - at;
    if (d > -30 && d < 30) {
      const t = smooth((d + 30) / 60);
      w[prev] = 1 - t;
      w[next] = t;
      return w;
    }
  }
  w[timeOfDay(m)] = 1;
  return w;
}

function smooth(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}
