/**
 * 会話・メッセージウィンドウ。1 文字ずつ表示し、A（または画面のどこかをタップ）で次へ進む。
 * 画面を押しつづけると早送り（文字を すぐに出し、ページも どんどん進める）。
 * 単独のシーンとしても、バトル画面などに埋め込む部品としても使える。
 */
import { H, W } from '../engine/screen';
import { Scene, type Game } from '../engine/scene';
import { drawNextArrow, drawWindow, UI } from './window';
import { FACE_SIZE, FACE_WAIT_FRAMES, faceNow, loadFace } from './faces';

export const MSG_BOX = { x: 4, y: H - 76, w: W - 8, h: 72 };

/** 顔絵の 枠（窓の 左。下を 会話の 窓に そろえ、上へ はみだす）。顔絵は 枠の 内側（PAD 6）に 96×96 */
export const FACE_FRAME = { x: MSG_BOX.x, y: MSG_BOX.y + MSG_BOX.h - FACE_SIZE - 12, w: FACE_SIZE + 12, h: FACE_SIZE + 12 };

/**
 * 会話の 窓の 置きかた（顔絵の ある とき: 左に 顔絵の 枠、窓と 文字は 右へ）。
 * box は 窓、textX は 文字の 左、wrap は 1 行の 幅、speakerX は 名前の 札の 左
 */
export function messageLayout(face: boolean): { box: typeof MSG_BOX; textX: number; wrap: number; speakerX: number; portrait: typeof FACE_FRAME | null } {
  const box = face ? { ...MSG_BOX, x: FACE_FRAME.x + FACE_FRAME.w + 2, w: MSG_BOX.w - FACE_FRAME.w - 2 } : MSG_BOX;
  return { box, textX: box.x + 20, wrap: box.w - 40, speakerX: box.x + 8, portrait: face ? FACE_FRAME : null };
}

/** 顔絵の 枠と 顔絵 */
export function drawPortrait(ctx: CanvasRenderingContext2D, img: CanvasImageSource, r = FACE_FRAME): void {
  drawWindow(ctx, r.x, r.y, r.w, r.h);
  // 地は 少し 青みの ある 色（顔の 白い 所が 窓の 地に とけないように）
  ctx.fillStyle = '#dbe4f4';
  ctx.fillRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12);
  ctx.fillStyle = '#c8d4ec';
  ctx.fillRect(r.x + 6, r.y + r.h - 6 - 30, r.w - 12, 30);
  ctx.drawImage(img, r.x + 6, r.y + 6, FACE_SIZE, FACE_SIZE);
}
/** メッセージの行送り（ドット） */
const MSG_LINE = 24;
/** 押しつづけて早送りになるまで（ミリ秒） */
const HOLD_MS = 300;
/** 早送りのとき 1 ページを見せる フレーム数 */
const HOLD_PAGE = 7;

/**
 * 早送りに使う「押しかた」の番号。メッセージが出ているあいだに押した指だけで早送りする
 * （フィールドで歩くために押していた指で、急に会話が とばされないように）。会話が続けば次の窓にも引きつぐ。
 */
let holdPress = -1;

export class MessageBox {
  private pages: string[][] = [];
  private page = 0;
  private shown = 0;
  private waitFrames = 0;
  done = true;
  /** true なら最後のページで入力を待たずに完了扱いにする（選択肢の前置きなど） */
  autoClose = false;

  /** 顔絵（show で わたす。ある ときは 窓を 右に ずらす） */
  private face: CanvasImageSource | null = null;

  private box: typeof MSG_BOX;

  constructor(private game: Game, private base = MSG_BOX) {
    this.box = base;
  }

  show(text: string, autoClose = false, face: CanvasImageSource | null = null): void {
    this.face = face;
    this.box = face ? messageLayout(true).box : this.base;
    const lines = this.game.font.wrap(text, this.box.w - 40);
    this.pages = [];
    for (let i = 0; i < lines.length; i += 2) this.pages.push(lines.slice(i, i + 2));
    this.page = 0;
    this.shown = 0;
    this.done = false;
    this.autoClose = autoClose;
  }

  private get pageText(): string {
    return (this.pages[this.page] ?? []).join('\n');
  }

  private get speed(): number {
    return [1, 2, 4, 999][this.game.save.settings.textSpeed] ?? 2;
  }

  /** 画面を押しつづけて早送りしている */
  get holding(): boolean {
    const p = this.game.input.pointer;
    return p.down && p.press === holdPress && p.ms >= HOLD_MS;
  }

  update(): void {
    if (this.done) return;
    const total = [...this.pageText].length;
    const g = this.game;
    const p = g.input.pointer;
    if (g.input.gestures.some((e) => e.kind === 'down')) holdPress = p.press;
    const hold = this.holding;
    // 早送りした指は はなしても タップにしない（次の画面を押してしまわないように）
    if (hold) g.input.claimLong();
    const advance = g.input.pressed('a') || g.input.pressed('b') || !!g.input.tap;
    if (this.shown < total) {
      if (this.waitFrames > 0 && !hold) { this.waitFrames--; return; }
      this.shown = Math.min(total, this.shown + this.speed);
      if (advance || hold || g.input.down('b')) { this.shown = total; if (hold) this.waitFrames = HOLD_PAGE; }
      return;
    }
    const last = this.page >= this.pages.length - 1;
    if (last && this.autoClose) { this.done = true; return; }
    if (hold && this.waitFrames > 0) { this.waitFrames--; return; }
    if (advance || hold) {
      if (!hold) g.audio.sfx('cursor');
      if (last) this.done = true;
      else { this.page++; this.shown = 0; }
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.done && !this.autoClose) return;
    const { x, y, w, h } = this.box;
    if (this.face) drawPortrait(ctx, this.face);
    drawWindow(ctx, x, y, w, h);
    const text = [...this.pageText].slice(0, this.shown).join('');
    text.split('\n').forEach((line, i) => {
      this.game.font.draw(ctx, line, x + 20, y + 15 + i * MSG_LINE, UI.text, UI.shadow);
    });
    const total = [...this.pageText].length;
    if (this.shown >= total && !this.autoClose) drawNextArrow(ctx, x + w - 26, y + h - 20, this.game.frame);
  }

  get waitingLast(): boolean {
    return this.shown >= [...this.pageText].length && this.page >= this.pages.length - 1;
  }
}

/**
 * メッセージを表示して、読み終わったら閉じるシーン。face（顔絵の id。public/sprites/faces/<id>.png）が あれば
 * 窓の 左に 顔絵を 出す。まだ 読んでいない 顔絵は すこし（FACE_WAIT_FRAMES）待ち、無ければ 顔絵なしで 出す
 */
export class MessageScene extends Scene {
  private box: MessageBox;
  /** 顔絵を 待っている フレーム（-1: 待っていない） */
  private waitFace = -1;
  /** 出している 顔絵（テストと 撮影で 見る） */
  shownFace: string | null = null;
  constructor(game: Game, private text: string, private onDone?: () => void, private speaker?: string, readonly face?: string) {
    super(game);
    this.overlay = true;
    this.box = new MessageBox(game);
    if (face && faceNow(face) === undefined) {
      this.waitFace = 0;
      void loadFace(face);
    } else this.start();
  }
  private start(): void {
    const img = this.face ? faceNow(this.face) ?? null : null;
    this.shownFace = img ? this.face! : null;
    this.box.show(this.text, false, img);
    this.waitFace = -1;
  }
  update(): void {
    if (this.waitFace >= 0) {
      if (faceNow(this.face!) === undefined && ++this.waitFace < FACE_WAIT_FRAMES) return;
      this.start();
    }
    this.box.update();
    if (this.box.done) {
      this.game.scenes.pop();
      this.onDone?.();
    }
  }
  render(ctx: CanvasRenderingContext2D): void {
    if (this.waitFace >= 0) return;
    if (this.speaker) drawSpeaker(ctx, this.game, this.speaker, this.shownFace ? messageLayout(true).speakerX : undefined);
    this.box.render(ctx);
  }
}

/** 話している人の名前（メッセージ欄の左上に小さな札。x は 札の 左。顔絵の ある ときは 窓に あわせて 右へ） */
export function drawSpeaker(ctx: CanvasRenderingContext2D, game: Game, name: string, x = MSG_BOX.x + 8): void {
  const w = game.font.measure(name) + 28;
  drawWindow(ctx, x, MSG_BOX.y - 30, w, 34);
  game.font.draw(ctx, name, x + 14, MSG_BOX.y - 21, UI.accent, UI.shadow);
}
