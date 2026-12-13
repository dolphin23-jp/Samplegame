/**
 * マップの 環境音を えらぶ（MapDef.ambience。docs/v2/MUSIC.md §6）。フィールド（overworld/field.ts）が 毎フレーム よび、
 * かわったら AudioManager.setAmbience で クロスフェードする。
 */
import { envMatches, type WorldEnv } from '../game/weather';
import type { AmbienceDef, MapDef } from './types';

/** 環境音の id（public/audio/amb/<id>.m4a） */
export const AMBIENCE_IDS = ['wind_plains', 'waves_shore', 'night_insects', 'campfire', 'rain_light', 'cave_drips'] as const;

/** いまの 時間帯・天気で 鳴らす 環境音（無ければ null）。上から 見て はじめに あう 行 */
export function ambienceFor(def: Pick<MapDef, 'ambience'>, env: WorldEnv): { id: string; volume: number } | null {
  const a = def.ambience;
  if (!a) return null;
  const list: readonly AmbienceDef[] = typeof a === 'string' ? [{ id: a }] : Array.isArray(a) ? a : [a as AmbienceDef];
  const hit = list.find((e) => envMatches(e, env));
  return hit ? { id: hit.id, volume: Math.max(0, Math.min(1, hit.volume ?? 1)) } : null;
}

/** マップに 書いて ある 環境音の id（ぜんぶ。地方の 素材の 一覧と テストが 使う） */
export function ambienceIdsOf(def: Pick<MapDef, 'ambience'>): string[] {
  const a = def.ambience;
  if (!a) return [];
  if (typeof a === 'string') return [a];
  return (Array.isArray(a) ? a : [a as AmbienceDef]).map((e) => e.id);
}
