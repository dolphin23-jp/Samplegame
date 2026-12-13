/**
 * ボスの 型を 1 行で かく ための 道具（試練の主・幹部・首領・ライバル・四天・王者・うでききトレーナーの エース）。
 *
 *   b('kazebukuro', 13, 'ひかえめ', 'c85 s85', ['hoshikuzu_shower', 'tsumujikaze', 'hane_tatamu', 'kawaii_nakimane'], 'bite_berry', 'keen_eye')
 *
 * 努力値は h（HP）a（こうげき）b（ぼうぎょ）c（とくこう）d（とくぼう）s（すばやさ）に 数を つなげて かく。
 * めやす: 序盤は 大事な 能力に 85 ずつ、中盤から 252・252・4。
 * 技は その レベルまでに おぼえる 技か わざのまきもの の 技（tests/builds.test.ts が しらべる）。
 */
import type { TrainerMon } from '../types';

const EV_KEY = { h: 'hp', a: 'atk', b: 'def', c: 'spa', d: 'spd', s: 'spe' } as const;

/** 'h252 a252 s4' → { hp: 252, atk: 252, spe: 4 } */
export function ev(spec: string): NonNullable<TrainerMon['evs']> {
  const out: NonNullable<TrainerMon['evs']> = {};
  for (const part of spec.trim().split(/\s+/)) {
    const k = EV_KEY[part[0] as keyof typeof EV_KEY];
    if (!k) throw new Error(`努力値の かきかたが ちがう: ${spec}`);
    out[k] = Number(part.slice(1));
  }
  return out;
}

/** ボスの 1 匹（性格・努力値・技 4 つ・持ち物・特性） */
export function b(species: string, level: number, nature: string, evs: string, moves: string[], item: string, ability?: string): TrainerMon {
  return { species, level, nature, evs: ev(evs), moves, item, ...(ability ? { ability } : {}) };
}
