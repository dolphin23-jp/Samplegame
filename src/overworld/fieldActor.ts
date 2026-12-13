/**
 * フィールドの 人（Actor。主人公・町の人・トレーナー）の 形と 向き（DIRS・OPPOSITE）。
 * うごかし方は fieldMove.ts、描き方は fieldRender.ts。
 */
import type { Facing } from '../save/save';
import type { MapObj } from '../world/types';
import { TILE } from './tiles';

export const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const OPPOSITE: Record<Facing, Facing> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export interface Actor {
  id: string;
  obj: MapObj | null;
  x: number;
  y: number;
  facing: Facing;
  /** 移動中の残り（ドット）。0 なら停止中 */
  progress: number;
  step: 0 | 1;
  /** 1 フレームに進むドット */
  speed: number;
  sprite: string;
  visible: boolean;
  /** 段差を飛び降りている（残りフレーム） */
  jump: number;
  path: Facing[];
  onDone: (() => void) | null;
  timer: number;
  home: { x: number; y: number };
  exclaim: number;
}

export function makeActor(id: string, obj: MapObj | null, x: number, y: number, facing: Facing, sprite: string): Actor {
  return {
    id, obj, x, y, facing, progress: 0, step: 0, speed: 2, sprite, visible: true, jump: 0, path: [], onDone: null,
    timer: Math.floor(Math.random() * 120), home: { x, y }, exclaim: 0,
  };
}

/** 現在の移動を考慮した、キャラクターの描画位置（ドット） */
export function actorPos(a: Actor): [number, number] {
  const [dx, dy] = DIRS[a.facing];
  let y = a.y * TILE - dy * a.progress;
  if (a.jump > 0) y -= Math.round(Math.sin((a.jump / 16) * Math.PI) * 10);
  return [a.x * TILE - dx * a.progress, y];
}
