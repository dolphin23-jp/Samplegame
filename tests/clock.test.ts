/**
 * 時計（docs/v2/FEATURES.md §2）: 時間帯の 境目・時刻の 計算・やすむ・ゲームの とけいの すすみかた・見た目の まざり・セーブ。
 */
import { describe, expect, it } from 'vitest';
import {
  addMinutes, clockMode, nightOf, currentClock, ensureClock, formatClock, FRAMES_PER_MINUTE, localDayNumber, MINUTES_PER_DAY,
  NEW_GAME_CLOCK, normalizeClock, OLD_SAVE_CLOCK, realClock, restUntil, tickClock, timeBlend, timeOfDay, TIMES_OF_DAY,
} from '../src/game/clock';
import { migrate, newSave } from '../src/save/save';
import { restScript } from '../src/world/maps/common';
import type { ScriptCtx } from '../src/world/types';

const at = (h: number, m = 0) => h * 60 + m;

describe('時間帯', () => {
  it('あさ 5:00〜9:59・ひる 10:00〜16:59・ゆうがた 17:00〜18:59・よる 19:00〜4:59', () => {
    expect(timeOfDay(at(0))).toBe('night');
    expect(timeOfDay(at(4, 59))).toBe('night');
    expect(timeOfDay(at(5))).toBe('morning');
    expect(timeOfDay(at(9, 59))).toBe('morning');
    expect(timeOfDay(at(10))).toBe('day');
    expect(timeOfDay(at(16, 59))).toBe('day');
    expect(timeOfDay(at(17))).toBe('evening');
    expect(timeOfDay(at(18, 59))).toBe('evening');
    expect(timeOfDay(at(19))).toBe('night');
    expect(timeOfDay(at(23, 59))).toBe('night');
  });

  it('小数の 分・1 日を こえた 分・マイナスも まるめて よむ', () => {
    expect(timeOfDay(at(4, 59) + 0.99)).toBe('night');
    expect(timeOfDay(MINUTES_PER_DAY + at(12))).toBe('day');
    expect(timeOfDay(-30)).toBe('night');
  });
});

describe('時刻の 計算', () => {
  it('分が あふれたら 日に くりこす', () => {
    expect(normalizeClock({ day: 0, minute: 1500 })).toEqual({ day: 1, minute: 60 });
    expect(addMinutes({ day: 2, minute: at(23, 50) }, 20)).toEqual({ day: 3, minute: 10 });
    expect(addMinutes({ day: 1, minute: 5 }, -10)).toEqual({ day: 0, minute: at(23, 55) });
    expect(normalizeClock({ day: 0, minute: -5 })).toEqual({ day: 0, minute: 0 });
  });

  it('やすむ: つぎの 6:00（あさ）・20:00（よる）まで。ちょうどなら まる 1 日', () => {
    expect(restUntil({ day: 0, minute: at(3) }, 'morning')).toEqual({ day: 0, minute: at(6) });
    expect(restUntil({ day: 0, minute: at(8) }, 'morning')).toEqual({ day: 1, minute: at(6) });
    expect(restUntil({ day: 4, minute: at(6) }, 'morning')).toEqual({ day: 5, minute: at(6) });
    expect(restUntil({ day: 0, minute: at(10) }, 'night')).toEqual({ day: 0, minute: at(20) });
    expect(restUntil({ day: 0, minute: at(21) }, 'night')).toEqual({ day: 1, minute: at(20) });
    expect(timeOfDay(restUntil({ day: 0, minute: at(15) }, 'morning').minute)).toBe('morning');
    expect(timeOfDay(restUntil({ day: 0, minute: at(15) }, 'night').minute)).toBe('night');
  });

  it('7:05 の ような 表示', () => {
    expect(formatClock(at(7, 5))).toBe('7:05');
    expect(formatClock(at(23, 59) + 0.7)).toBe('23:59');
    expect(formatClock(0)).toBe('0:00');
  });
});

describe('ゲームの とけい', () => {
  it('1.5 秒（90 フレーム）で 1 分。1 日は 36 分', () => {
    expect(FRAMES_PER_MINUTE).toBe(90);
    expect((FRAMES_PER_MINUTE * MINUTES_PER_DAY) / 60 / 60).toBe(36);
    const save: { clock?: { day: number; minute: number } } = { clock: { day: 0, minute: at(8) } };
    let carry = 0;
    for (let i = 0; i < 89; i++) carry = tickClock(save, carry);
    expect(save.clock).toEqual({ day: 0, minute: at(8) });
    carry = tickClock(save, carry);
    expect(save.clock).toEqual({ day: 0, minute: at(8, 1) });
    expect(carry).toBe(0);
    // 36 分（実時間）で ちょうど 1 日
    for (let i = 0; i < 36 * 60 * 60 - 90; i++) carry = tickClock(save, carry);
    expect(save.clock).toEqual({ day: 1, minute: at(8) });
  });

  it('まとめて すすめても おなじ（端数は のこる）', () => {
    const save = { clock: { day: 0, minute: at(23, 59) } };
    const carry = tickClock(save, 30, 100);
    expect(save.clock).toEqual({ day: 1, minute: 0 });
    expect(carry).toBe(40);
  });

  it('あたらしい セーブは 8:00、clock の ない 古い セーブは 10:00', () => {
    expect(NEW_GAME_CLOCK).toEqual({ day: 0, minute: at(8) });
    expect(timeOfDay(NEW_GAME_CLOCK.minute)).toBe('morning');
    const old = migrate({ version: 2, flags: { a: true } });
    expect(old.clock).toBeUndefined();
    expect(ensureClock(old)).toEqual(OLD_SAVE_CLOCK);
    expect(old.clock).toEqual({ day: 0, minute: at(10) });
    expect(timeOfDay(OLD_SAVE_CLOCK.minute)).toBe('day');
  });

  it('時計と せっていは レポートに のこる（読みもどせる）', () => {
    const a = newSave();
    a.clock = { day: 12, minute: at(21, 30) };
    a.settings.clockMode = 'real';
    const b = migrate(JSON.parse(JSON.stringify(a)));
    expect(b.clock).toEqual({ day: 12, minute: at(21, 30) });
    expect(clockMode(b.settings)).toBe('real');
    // せっていが 無い 古い セーブは ゲームの とけい
    expect(clockMode(migrate({ version: 2 }).settings)).toBe('game');
  });
});

describe('ほんものの とけい', () => {
  it('端末の 時刻と 日付（同じ 日付は 同じ day、つぎの 日は +1）', () => {
    const d = new Date(2026, 11, 13, 21, 7, 30);
    expect(realClock(d)).toEqual({ day: localDayNumber(d), minute: at(21, 7) });
    expect(localDayNumber(new Date(2026, 11, 13, 0, 0))).toBe(localDayNumber(new Date(2026, 11, 13, 23, 59)));
    expect(localDayNumber(new Date(2026, 11, 14, 0, 1)) - localDayNumber(new Date(2026, 11, 13, 23, 59))).toBe(1);
  });

  it('せっていで きりかえる（ほんものの ときは セーブの clock を つかわない）', () => {
    const save = newSave();
    save.clock = { day: 3, minute: at(6) };
    const now = new Date(2026, 0, 2, 19, 45);
    expect(currentClock(save, now)).toEqual({ day: 3, minute: at(6) });
    save.settings.clockMode = 'real';
    expect(currentClock(save, now)).toEqual({ day: localDayNumber(now), minute: at(19, 45) });
    expect(save.clock).toEqual({ day: 3, minute: at(6) });
  });
});

describe('見た目の まざり（境目の 1 時間）', () => {
  it('まんなかは 1 つの 時間帯、境目で となりと 半分ずつ', () => {
    expect(timeBlend(at(12)).day).toBe(1);
    expect(timeBlend(at(0)).night).toBe(1);
    expect(timeBlend(at(7, 30)).morning).toBe(1);
    expect(timeBlend(at(18)).evening).toBe(1);
    for (const [h, prev, next] of [[5, 'night', 'morning'], [10, 'morning', 'day'], [17, 'day', 'evening'], [19, 'evening', 'night']] as const) {
      const w = timeBlend(at(h));
      expect(w[prev]).toBeCloseTo(0.5);
      expect(w[next]).toBeCloseTo(0.5);
      expect(timeBlend(at(h) - 30)[prev]).toBeCloseTo(1);
      expect(timeBlend(at(h) + 30)[next]).toBeCloseTo(1);
    }
  });

  it('どの 時刻でも 足すと 1 で、境目では なめらかに うつる', () => {
    let last = timeBlend(0);
    for (let m = 0; m < MINUTES_PER_DAY; m += 0.5) {
      const w = timeBlend(m);
      expect(TIMES_OF_DAY.reduce((s, t) => s + w[t], 0)).toBeCloseTo(1);
      // 30 びょう（0.5 分）で 大きくは とばない
      for (const t of TIMES_OF_DAY) expect(Math.abs(w[t] - last[t])).toBeLessThan(0.05);
      last = w;
    }
  });
});

describe('いこいのいえで やすむ', () => {
  /** ためしの ScriptCtx（restScript が つかう 命令だけ） */
  function fakeCtx(clock: { day: number; minute: number; real: boolean }, answer: number) {
    const log: string[] = [];
    const ctx = {
      clock: () => ({ ...clock }),
      choose: async (_t: string, options: string[], _cancel?: boolean, start?: number) => { log.push(`choose:${options.join('/')}:${start}`); return answer; },
      setClock: (day: number, minute: number) => { clock.day = day; clock.minute = minute; log.push(`set:${day}:${minute}`); },
      fadeOut: async () => { log.push('fadeOut'); },
      fadeIn: async () => { log.push('fadeIn'); },
      wait: async () => undefined,
      say: async (text: string) => { log.push(`say:${text}`); },
    } as unknown as ScriptCtx;
    return { ctx, log, clock };
  }

  it('あさまで: つぎの 日の 6:00。はじめの カーソルは「このまま」', async () => {
    const { ctx, log, clock } = fakeCtx({ day: 2, minute: at(14), real: false }, 0);
    await restScript(ctx);
    expect(log[0]).toBe('choose:あさまで やすむ/よるまで やすむ/このまま:2');
    expect(clock).toMatchObject({ day: 3, minute: at(6) });
    expect(log).toContain('fadeOut');
    expect(log).toContain('fadeIn');
  });

  it('よるまで: その 日の 20:00', async () => {
    const { ctx, clock } = fakeCtx({ day: 0, minute: at(8), real: false }, 1);
    await restScript(ctx);
    expect(clock).toMatchObject({ day: 0, minute: at(20) });
  });

  it('このまま・B（-1）・ほんものの とけいでは 時計を かえない', async () => {
    for (const [real, answer] of [[false, 2], [false, -1], [true, 0]] as const) {
      const { ctx, log, clock } = fakeCtx({ day: 1, minute: at(9), real }, answer);
      await restScript(ctx);
      expect(clock).toMatchObject({ day: 1, minute: at(9) });
      expect(log.some((l) => l.startsWith('set:'))).toBe(false);
      if (real) expect(log).toEqual([]);
    }
  });
});

describe('ひとばん（nightOf）', () => {
  it('ゆうがた・よるは その 日、0:00〜4:59 は まえの 日の ばん', () => {
    const at = (h: number, m = 0) => h * 60 + m;
    expect(nightOf({ day: 3, minute: at(17) })).toBe(3);
    expect(nightOf({ day: 3, minute: at(23, 59) })).toBe(3);
    expect(nightOf({ day: 4, minute: at(0) })).toBe(3);
    expect(nightOf({ day: 4, minute: at(4, 59) })).toBe(3);
    expect(nightOf({ day: 4, minute: at(5) })).toBe(4);
    expect(nightOf({ day: 4, minute: at(12) })).toBe(4);
    expect(nightOf({ day: 4, minute: at(19, 30) })).toBe(4);
  });
});
