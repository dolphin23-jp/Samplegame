/**
 * 顔絵（docs/v2/FEATURES.md §19）。public/sprites/faces/<id>.png（96×96、透明の 背景）を はじめて 使う ときに 読む。
 * 会話の 窓（ui/message.ts）と トレーナーの カットイン（ui/cutIn.ts）が 使う。
 * 絵が 無い・読めない ときは null（顔絵なしで つづける。エラーに しない）。
 */
import { isOfflineError, loadImage } from '../engine/assets';

/** 顔絵の 大きさ（ドット） */
export const FACE_SIZE = 96;

export function facePath(id: string): string {
  return `sprites/faces/${id}.png`;
}

/** 読みおわった 顔絵（null は 無い）。まだ 読んでいる ものは 入っていない */
const ready = new Map<string, HTMLImageElement | null>();
const loading = new Map<string, Promise<HTMLImageElement | null>>();

/** 顔絵を 読む（同じ id は 同じ Promise。無ければ null） */
export function loadFace(id: string): Promise<HTMLImageElement | null> {
  const done = ready.get(id);
  if (done !== undefined) return Promise.resolve(done);
  let p = loading.get(id);
  if (!p) {
    p = loadImage(facePath(id)).then(
      (img) => { ready.set(id, img); return img; },
      (e: unknown) => {
        // オフラインで 読めなかった ものは 覚えない（つながったら また ためす）
        if (!isOfflineError(e)) ready.set(id, null);
        return null;
      },
    ).finally(() => loading.delete(id));
    loading.set(id, p);
  }
  return p;
}

/** いま 使える 顔絵（undefined: まだ 読んでいる・null: 無い） */
export function faceNow(id: string): HTMLImageElement | null | undefined {
  return ready.get(id);
}

/** 顔絵を 待つ いちばん 長い フレーム（これを すぎたら 顔絵なしで 会話を はじめる） */
export const FACE_WAIT_FRAMES = 20;
