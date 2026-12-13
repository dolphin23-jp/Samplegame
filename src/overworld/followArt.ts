/**
 * つれあるきの絵（public/sprites/follow/<id>.png）。tools/pixelize/build_follow.sh が 戦闘の絵と同じ元画像から作る。
 * 1 種族 1 枚、横に 6 コマ: 下・下の一歩・上・上の一歩・左・左の一歩（右は 左を 画面で 左右反転）。
 * コマの 幅 = 画像の幅 / 6（偶数）、高さ = 画像の高さ。足元は コマの いちばん下、左右は 真ん中。
 * 1 ドット = 画面 1 px で そのまま描く（拡大・縮小しない）。
 */
import { isOfflineError, loadImage, retryWhenOnline } from '../engine/assets';

export const FOLLOW_FRAMES = 6;

const cache = new Map<string, HTMLImageElement | null>();
const pending = new Map<string, Promise<void>>();

export const followSprite = {
  /** 読み込み済みの絵（まだなら 読み込みを始めて null） */
  get(id: string): HTMLImageElement | null {
    const hit = cache.get(id);
    if (hit !== undefined) return hit;
    void this.load(id);
    return null;
  },
  /** 読み込む（絵が無くても 失敗にしない。オフラインで 読めなければ つながりなおしたときに もう 1 回） */
  load(id: string): Promise<void> {
    let p = pending.get(id);
    if (!p) {
      p = loadImage(`sprites/follow/${id}.png`).then((img) => { cache.set(id, img); }, (e: unknown) => {
        cache.set(id, null);
        if (isOfflineError(e)) retryWhenOnline(() => { cache.delete(id); pending.delete(id); });
      });
      pending.set(id, p);
    }
    return p;
  },
};
