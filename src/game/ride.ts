/**
 * ライド（のりくら）の きまり（docs/v2/FEATURES.md §4）。画面を もたない 純粋な 処理（テストで 確かめる）。
 * フィールドとの つなぎ（乗りおり・絵）は overworld/fieldRide.ts。
 *
 *  - 乗る・おりる: タッチは フィールドの「のる」ボタン、キーは c。のりくら（だいじなもの）が いる。
 *  - 乗れない 所: 屋内・洞窟（theme cave）・暗い 所・水の底・MapDef.noRide。水の上（うきぐ）でも 乗れない。
 *    やわらかい すな・ふかい ゆきの 上では おりられない（歩きでは 立てないので）。
 *  - 乗る モンスター: 手持ちの 先頭（たおれていない 1 匹め）が SpeciesData.ride を もてば それ。
 *    なければ 測図院の かしだしの モンスター（LOANER_MOUNT。物語で もらう ミハテの 種族が できたら おきかえる）。
 *  - 速さ: 歩き 2・走り 4・ライド 8（ドット／フレーム。1 マス 4 フレーム）。草むらの 出会いは 0.7 倍。
 *  - 乗っている 間は つれあるきを 出さない。屋内・乗れない マップに 入る・うきぐで 水に 出る・
 *    イベントで 主人公を 歩かせる（ScriptCtx.move('player')・dismount()）ときは 自動で おりる。
 */
import { SIZE_CLASS } from '../data/sizes';
import { SPECIES } from '../data/species';
import type { MapDef } from '../world/types';
import { RIDE_ONLY } from '../overworld/tiles';

/** かしだしの モンスター（仮。がっしりした 四つ足。ミハテの 種族が できたら おきかえる） */
export const LOANER_MOUNT = 'moushishi';

/** 1 フレームに すすむ ドット */
export const SPEED = { walk: 2, run: 4, ride: 8 } as const;

/** 乗っている ときの 草むらの 出会いの 倍率 */
export const RIDE_ENCOUNTER = 0.7;

export type RideRefusal = 'indoor' | 'narrow' | 'water';

/** 乗れない わけの ことば */
export const RIDE_REFUSAL_TEXT: Record<RideRefusal | 'rideOnly', string> = {
  indoor: 'ここでは のれない。',
  narrow: 'ここは せまくて のれない。',
  water: 'みずの うえでは のれない。',
  rideOnly: 'ここで おりると すすめなく なって しまう。',
};

/** その マップで 乗れるか */
export function canRideOn(def: Pick<MapDef, 'indoor' | 'noRide' | 'theme' | 'dark' | 'underwater'>): boolean {
  return !rideRefusalOn(def);
}

function rideRefusalOn(def: Pick<MapDef, 'indoor' | 'noRide' | 'theme' | 'dark' | 'underwater'>): RideRefusal | null {
  if (def.indoor || def.theme === 'indoor') return 'indoor';
  if (def.noRide || def.theme === 'cave' || def.dark || def.underwater) return 'narrow';
  return null;
}

/** 乗ろうと した ときに 乗れない わけ（乗れるなら null） */
export function rideRefusal(o: { def: Pick<MapDef, 'indoor' | 'noRide' | 'theme' | 'dark' | 'underwater'>; surfing: boolean }): RideRefusal | null {
  return rideRefusalOn(o.def) ?? (o.surfing ? 'water' : null);
}

/** その マス（足もとの タイル）で おりられるか */
export function canDismountOn(tile: number): boolean {
  return !RIDE_ONLY.has(tile);
}

/** 乗る モンスター（手持ちの 先頭が 乗れる 種族なら それ、ちがえば かしだし） */
export function mountFor(party: readonly { species: string; hp: number; egg?: unknown }[]): { species: string; loaner: boolean } {
  const lead = party.find((m) => m.hp > 0 && !m.egg);
  if (lead && SPECIES[lead.species]?.ride) return { species: lead.species, loaner: false };
  return { species: LOANER_MOUNT, loaner: true };
}

/** 乗る モンスターの 絵の 倍率（M より 小さい 種族は 1.25 倍。大きい 種族は そのまま） */
export function mountScale(species: string): number {
  const c = SIZE_CLASS[species];
  return c === 'XS' || c === 'S' || c === 'M' ? 1.25 : 1;
}

/** 主人公の 1 フレームの 速さ */
export function moveSpeed(o: { riding: boolean; surfing: boolean; run: boolean }): number {
  if (o.riding) return SPEED.ride;
  return o.run && !o.surfing ? SPEED.run : SPEED.walk;
}

/** 出会いの 確率に かける 倍率（乗って 草むらに いる ときだけ 0.7） */
export function encounterScale(o: { riding: boolean; place: 'grass' | 'cave' | 'water' }): number {
  return o.riding && o.place === 'grass' ? RIDE_ENCOUNTER : 1;
}
