/**
 * ライド（のりくら）の きまり（game/ride.ts・docs/v2/FEATURES.md §4）。
 * 乗れる 所・乗る モンスター・速さ・出会いの 倍率、フィールドの タッチの ボタンの 置き場所。
 */
import { describe, expect, it } from 'vitest';
import { SPECIES } from '../src/data/species';
import { SIZE_CLASS } from '../src/data/sizes';
import { ITEMS } from '../src/data/items';
import {
  canDismountOn, canRideOn, encounterScale, LOANER_MOUNT, mountFor, mountScale, moveSpeed, RIDE_ENCOUNTER, RIDE_REFUSAL_TEXT,
  rideRefusal, SPEED,
} from '../src/game/ride';
import { T } from '../src/overworld/tiles';
import { FIELD_BUTTONS } from '../src/overworld/fieldButtons';
import { expandRect, MIN_TARGET } from '../src/engine/hits';
import { H, W } from '../src/engine/screen';
import { ALL_MAPS } from '../src/world/maps';
import type { MapDef } from '../src/world/types';

const def = (o: Partial<MapDef>): MapDef => ({ id: 'x', name: 'x', theme: 'field', bgm: 'route1', rows: ['.'], ...o });

describe('乗れる 所', () => {
  it('外は 乗れる', () => {
    expect(rideRefusal({ def: def({}), surfing: false })).toBeNull();
    expect(canRideOn(def({ theme: 'snow' }))).toBe(true);
  });

  it('屋内・洞窟・暗い 所・水の底・noRide は 乗れない', () => {
    expect(rideRefusal({ def: def({ indoor: true }), surfing: false })).toBe('indoor');
    expect(rideRefusal({ def: def({ theme: 'indoor' }), surfing: false })).toBe('indoor');
    expect(rideRefusal({ def: def({ theme: 'cave' }), surfing: false })).toBe('narrow');
    expect(rideRefusal({ def: def({ dark: true }), surfing: false })).toBe('narrow');
    expect(rideRefusal({ def: def({ underwater: true }), surfing: false })).toBe('narrow');
    expect(rideRefusal({ def: def({ noRide: true }), surfing: false })).toBe('narrow');
    for (const k of ['indoor', 'narrow', 'water', 'rideOnly'] as const) expect(RIDE_REFUSAL_TEXT[k]).toBeTruthy();
  });

  it('水の上（うきぐ・うしおボード）では 乗れない', () => {
    expect(rideRefusal({ def: def({}), surfing: true })).toBe('water');
  });

  it('やわらかい すな・ふかい ゆきの 上では おりられない', () => {
    expect(canDismountOn(T.SOFTSAND)).toBe(false);
    expect(canDismountOn(T.DEEPSNOW)).toBe(false);
    expect(canDismountOn(T.SAND)).toBe(true);
    expect(canDismountOn(T.SNOW)).toBe(true);
    expect(canDismountOn(T.GRASS)).toBe(true);
  });

  it('体験版の 屋内・洞窟の マップは どれも 乗れない', () => {
    for (const m of ALL_MAPS) if (m.indoor || m.theme === 'cave') expect(canRideOn(m), m.id).toBe(false);
  });
});

describe('乗る モンスター', () => {
  const mon = (species: string, hp = 10) => ({ species, hp });

  it('先頭が 乗れる 種族なら その 子', () => {
    expect(mountFor([mon('hiitachi')])).toEqual({ species: 'hiitachi', loaner: false });
  });

  it('乗れない 種族・手持ちが いない ときは かしだしの モンスター', () => {
    const notRide = Object.keys(SPECIES).find((id) => !SPECIES[id].ride)!;
    expect(mountFor([mon(notRide), mon('hiitachi')])).toEqual({ species: LOANER_MOUNT, loaner: true });
    expect(mountFor([])).toEqual({ species: LOANER_MOUNT, loaner: true });
  });

  it('たおれている 子は とばして 次の 子', () => {
    expect(mountFor([mon('hikeri', 0), mon('hiitachi')]).species).toBe('hiitachi');
  });

  it('かしだしの モンスターも 乗れる 種族', () => {
    expect(SPECIES[LOANER_MOUNT]?.ride).toBe(true);
  });

  it('乗れる 種族は 20 前後・陸の 大きめの モンスター', () => {
    const ride = Object.keys(SPECIES).filter((id) => SPECIES[id].ride);
    expect(ride.length).toBeGreaterThanOrEqual(15);
    expect(ride.length).toBeLessThanOrEqual(25);
    for (const id of ride) expect(SIZE_CLASS[id], id).not.toBe('XS');
  });

  it('小さい 種族は 1.25 倍・大きい 種族は そのまま', () => {
    const small = Object.keys(SIZE_CLASS).find((id) => SIZE_CLASS[id] === 'S' || SIZE_CLASS[id] === 'M');
    const big = Object.keys(SIZE_CLASS).find((id) => SIZE_CLASS[id] === 'L' || SIZE_CLASS[id] === 'XL');
    if (small) expect(mountScale(small)).toBe(1.25);
    if (big) expect(mountScale(big)).toBe(1);
  });
});

describe('速さと 出会い', () => {
  it('歩き 2・走り 4・ライド 8', () => {
    expect(SPEED).toEqual({ walk: 2, run: 4, ride: 8 });
    expect(moveSpeed({ riding: false, surfing: false, run: false })).toBe(2);
    expect(moveSpeed({ riding: false, surfing: false, run: true })).toBe(4);
    expect(moveSpeed({ riding: true, surfing: false, run: false })).toBe(8);
    expect(moveSpeed({ riding: true, surfing: false, run: true })).toBe(8);
    expect(moveSpeed({ riding: false, surfing: true, run: true })).toBe(2);
    // 1 マス（32 ドット）を わりきれる（マスの とちゅうで 止まらない）
    for (const v of Object.values(SPEED)) expect(32 % v).toBe(0);
  });

  it('乗って 草むらに いる ときだけ 出会いが 0.7 倍', () => {
    expect(RIDE_ENCOUNTER).toBe(0.7);
    expect(encounterScale({ riding: true, place: 'grass' })).toBe(0.7);
    expect(encounterScale({ riding: false, place: 'grass' })).toBe(1);
    expect(encounterScale({ riding: true, place: 'cave' })).toBe(1);
    expect(encounterScale({ riding: true, place: 'water' })).toBe(1);
  });

  it('のりくらは だいじなもの', () => {
    expect(ITEMS.norikura?.pocket).toBe('key');
  });
});

describe('フィールドの タッチの ボタン', () => {
  const list = Object.entries(FIELD_BUTTONS);

  it('画面に おさまる・押しやすい 大きさ', () => {
    for (const [k, r] of list) {
      expect(r.x, k).toBeGreaterThanOrEqual(0);
      expect(r.y, k).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w, k).toBeLessThanOrEqual(W);
      expect(r.y + r.h, k).toBeLessThanOrEqual(H);
      expect(Math.min(r.w, r.h), k).toBeGreaterThanOrEqual(MIN_TARGET);
    }
  });

  it('あたりの 広さ（MIN_TARGET まで ひろげた 四角）が 重ならない', () => {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = expandRect(list[i][1], MIN_TARGET);
        const b = expandRect(list[j][1], MIN_TARGET);
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        expect(overlap, `${list[i][0]} と ${list[j][0]}`).toBe(false);
      }
    }
  });

  it('「のる」は メニューの すぐ 下', () => {
    expect(FIELD_BUTTONS.ride.x).toBe(FIELD_BUTTONS.menu.x);
    expect(FIELD_BUTTONS.ride.y).toBeGreaterThan(FIELD_BUTTONS.menu.y + FIELD_BUTTONS.menu.h);
  });
});
