/**
 * こおりの 床（フィールドの がわ。きまりは game/ice.ts）: 主人公が 1 マス 歩き おえた とき、こおりの 上なら
 * 向いて いる 向きへ もう 1 マス すべらせる（fieldEvents.ts の onPlayerStep から。踏むと 動く できごとの あと）。
 * すべって いる あいだは 草むら・トレーナーの 視線を 見ない（とまった マスで 見る）。足は うごかさない（fieldRender.ts）。
 */
import { slideNext } from '../game/ice';
import type { FieldScene } from './field';
import { blocked, stepActor } from './fieldMove';
import { tileAt } from './map';

/** すべる 速さ（ドット／フレーム。歩き 2・走り 4・ライド 8） */
export const ICE_SPEED = 5;

/** 主人公が 1 マス 歩き おえた: すべり つづける なら true（このあとの できごとは 見ない） */
export function playerIceStep(s: FieldScene): boolean {
  const p = s.player;
  if (s.surfing) { s.iceRide = false; return false; }
  const next = slideNext({ tile: (x, y) => tileAt(s.map, x, y), blocked: (x, y) => blocked(s, x, y, p) }, p.x, p.y, p.facing);
  if (!next) { s.iceRide = false; return false; }
  const foot = p.step;
  if (!stepActor(s, p, p.facing)) { s.iceRide = false; return false; }
  // すべって いる あいだは 足を そろえた まま
  p.step = foot;
  p.speed = Math.max(ICE_SPEED, p.speed);
  if (!s.iceRide) s.game.audio.sfx('whoosh');
  s.iceRide = true;
  return true;
}
