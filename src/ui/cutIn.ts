/**
 * トレーナーの カットイン（docs/v2/FEATURES.md §19）。顔絵（TrainerDef.face）の ある トレーナー（ライバル・試練の主・幹部）と
 * 勝負する 前に、画面の まんなかに 名前の 帯と 顔絵を すべりこませる。1 秒ちょっと。タップ・A・B で とばせる。
 * 顔絵の 絵が 無い・読めない ときは 出さない（すぐ 閉じる）。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { FACE_SIZE, FACE_WAIT_FRAMES, faceNow, loadFace } from './faces';
import { UI } from './window';
import type { TrainerDef } from '../world/types';

/** 入る・止まる・出る の フレーム */
export const CUTIN_FRAMES = { in: 10, hold: 48, out: 10 } as const;
const TOTAL = CUTIN_FRAMES.in + CUTIN_FRAMES.hold + CUTIN_FRAMES.out;
/** 帯（y・高さ）と、顔絵の 大きさ（2 倍） */
const BAND = { y: 96, h: 150 };
const ZOOM = 2;

/** カットインを 出す トレーナーか（顔絵の id が ある） */
export function hasCutIn(tr: Pick<TrainerDef, 'face'>): tr is { face: string } {
  return !!tr.face;
}

export class CutInScene extends Scene {
  private t = 0;
  /** 顔絵を 待っている フレーム（-1: 待っていない） */
  private wait = 0;
  private img: HTMLImageElement | null = null;
  /** とばした・おわった */
  done = false;

  constructor(game: Game, readonly face: string, private title: string, private name: string, private onDone: () => void) {
    super(game);
    this.overlay = true;
    void loadFace(face);
  }

  private finish(): void {
    if (this.done) return;
    this.done = true;
    this.game.scenes.pop();
    this.onDone();
  }

  update(): void {
    const inp = this.game.input;
    if (this.wait >= 0) {
      const f = faceNow(this.face);
      if (f === undefined && ++this.wait < FACE_WAIT_FRAMES) return;
      this.wait = -1;
      // 絵が 無ければ カットインは 出さない
      if (!f) { this.finish(); return; }
      this.img = f;
      this.game.audio.sfx('whoosh');
    }
    if (inp.pressed('a') || inp.pressed('b') || inp.tap) { inp.clear(); this.finish(); return; }
    if (++this.t >= TOTAL) this.finish();
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (!this.img) return;
    const { in: tin, out: tout } = CUTIN_FRAMES;
    // 0 → 1（入る）、1（止まる）、1 → 0（出る）
    const k = this.t < tin ? this.t / tin : this.t > TOTAL - tout ? (TOTAL - this.t) / tout : 1;
    const ease = 1 - (1 - k) * (1 - k);
    ctx.save();
    ctx.fillStyle = `rgba(8, 10, 24, ${0.45 * ease})`;
    ctx.fillRect(0, 0, W, H);
    // 帯（左から のびる）
    const bw = Math.round(W * ease);
    ctx.fillStyle = '#182040';
    ctx.fillRect(0, BAND.y, bw, BAND.h);
    ctx.fillStyle = UI.accent;
    ctx.fillRect(0, BAND.y + 6, bw, 3);
    ctx.fillRect(0, BAND.y + BAND.h - 9, bw, 3);
    ctx.fillStyle = '#2c3868';
    for (let x = -BAND.h; x < bw; x += 28) {
      // ななめの 縞（速さの 感じ）
      const sx = x + ((this.t * 6) % 28);
      ctx.beginPath();
      ctx.moveTo(sx, BAND.y + 12);
      ctx.lineTo(sx + 12, BAND.y + 12);
      ctx.lineTo(sx + 12 - (BAND.h - 24) / 3, BAND.y + BAND.h - 12);
      ctx.lineTo(sx - (BAND.h - 24) / 3, BAND.y + BAND.h - 12);
      ctx.closePath();
      ctx.fill();
    }
    // 顔絵（右から すべりこむ。2 倍。帯の 下に そろえて 上へ はみだす）
    const size = FACE_SIZE * ZOOM;
    const fx = Math.round(W - 24 - size + (1 - ease) * (size + 40));
    const fy = BAND.y + BAND.h - size;
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy - 8, W, BAND.y + BAND.h - fy + 8);
    ctx.clip();
    ctx.drawImage(this.img, fx, fy, size, size);
    ctx.restore();
    // 名前（左から）
    const nx = Math.round(40 - (1 - ease) * 300);
    const f = this.game.font;
    f.draw(ctx, this.title, nx, BAND.y + 36, '#a8b8f0');
    f.drawScaled(ctx, this.name, nx, BAND.y + 62, 2, UI.textLight, '#080a18');
    ctx.restore();
  }
}

/** 顔絵の ある トレーナーなら カットインを 出して、おわるまで 待つ（無ければ すぐ） */
export function trainerCutIn(game: Game, tr: TrainerDef): Promise<void> {
  if (!hasCutIn(tr)) return Promise.resolve();
  return new Promise((r) => game.scenes.push(new CutInScene(game, tr.face, tr.cls, tr.name, r)));
}
