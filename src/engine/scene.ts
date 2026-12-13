/**
 * シーン管理。シーンはスタックに積み、いちばん上だけが入力を受ける。
 * 描画は下から順に行うので、メニューや会話をフィールドの上に重ねられる。
 */
import type { AudioManager } from '../audio/audio';
import type { BitmapFont } from './font';
import type { Hits } from './hits';
import type { Input } from './input';
import type { SaveData, SlotId } from '../save/save';

export interface Game {
  input: Input;
  /** タップできる場所（いちばん上のシーンが update の中で登録する） */
  hits: Hits;
  font: BitmapFont;
  audio: AudioManager;
  scenes: SceneStack;
  save: SaveData;
  /** いま あそんでいる セーブの スロット（レポートを かく 場所。タイトルで えらぶ） */
  slot: SlotId;
  frame: number;
  /** 設定が変わったとき（タッチ操作の表示など）に呼ぶ */
  onSettingsChanged(): void;
  /** n フレーム待つ（イベント用） */
  wait(frames: number): Promise<void>;
  /** 画面の上に みじかい お知らせを出す（オートセーブなど） */
  toast(text: string): void;
}

export abstract class Scene {
  /** true なら、このシーンの下のシーンも描画する（重ね表示） */
  overlay = false;
  constructor(protected game: Game) {}
  enter(): void {}
  exit(): void {}
  /** 上に積まれたシーンが外れて、再びいちばん上になったとき */
  resume(): void {}
  abstract update(): void;
  abstract render(ctx: CanvasRenderingContext2D): void;
}

export class SceneStack {
  private stack: Scene[] = [];

  get top(): Scene | undefined {
    return this.stack[this.stack.length - 1];
  }

  /** いちばん 下（タイトルか フィールドか） */
  get bottom(): Scene | undefined {
    return this.stack[0];
  }

  push(s: Scene): void {
    this.stack.push(s);
    s.enter();
  }

  pop(): Scene | undefined {
    const s = this.stack.pop();
    s?.exit();
    this.top?.resume();
    return s;
  }

  replace(s: Scene): void {
    const old = this.stack.pop();
    old?.exit();
    this.push(s);
  }

  /** スタックをすべて入れ替える */
  reset(s: Scene): void {
    while (this.stack.length) this.stack.pop()!.exit();
    this.push(s);
  }

  update(): void {
    this.top?.update();
  }

  render(ctx: CanvasRenderingContext2D): void {
    let from = this.stack.length - 1;
    while (from > 0 && this.stack[from].overlay) from--;
    for (let i = Math.max(0, from); i < this.stack.length; i++) this.stack[i].render(ctx);
  }
}

/** 一定時間で終わる処理を順番に並べる簡易タイムライン */
export class Tween {
  t = 0;
  constructor(public duration: number) {}
  step(): number {
    this.t = Math.min(this.duration, this.t + 1);
    return this.t / this.duration;
  }
  get done(): boolean {
    return this.t >= this.duration;
  }
}
