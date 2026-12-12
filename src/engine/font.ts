/**
 * ビットマップフォント（DotGothic16 を 16 ドットで 1 ビット化したもの）。
 * 全角 16 ドット幅・半角 8 ドット幅。文字画像（アトラス）は白一色で、色ごとに
 * 「使った文字だけ」を着色して小さなキャッシュ画像に貯める（アトラス全体を色数分コピーしない）。
 */
import { loadImage, loadJson } from './assets';

interface FontMeta {
  cellW: number;
  cellH: number;
  cols: number;
  narrowAdvance: number;
  chars: string;
  narrow: string;
}

/** 1 行の高さ（ドット）。文字は上から 1〜15 ドット目あたりに描かれる */
export const LINE_H = 20;
/** 文字の高さ（セルの高さ） */
export const GLYPH_H = 18;

/** 行頭に来てはいけない文字（禁則処理） */
const NO_LINE_START = '、。，．！？!?）」』ー…ぁぃぅぇぉっゃゅょァィゥェォッャュョ';

/** 1 色ぶんの着色済み文字キャッシュ（足りなくなったらページを増やす） */
class TintCache {
  private pages: HTMLCanvasElement[] = [];
  private slots = new Map<number, [number, number, number]>();
  private next = 0;
  private static readonly PAGE_COLS = 32;
  private static readonly PAGE_ROWS = 24;
  private scratch: HTMLCanvasElement;

  constructor(private atlas: HTMLImageElement, private meta: FontMeta, private color: string) {
    this.scratch = document.createElement('canvas');
    this.scratch.width = meta.cellW;
    this.scratch.height = meta.cellH;
  }

  /** 文字番号 i の着色済み画像の位置 [ページ, x, y] */
  get(i: number): [HTMLCanvasElement, number, number] {
    let s = this.slots.get(i);
    if (!s) {
      const { cellW, cellH, cols } = this.meta;
      const per = TintCache.PAGE_COLS * TintCache.PAGE_ROWS;
      const page = Math.floor(this.next / per);
      if (!this.pages[page]) {
        const c = document.createElement('canvas');
        c.width = TintCache.PAGE_COLS * cellW;
        c.height = TintCache.PAGE_ROWS * cellH;
        this.pages[page] = c;
      }
      const k = this.next % per;
      const x = (k % TintCache.PAGE_COLS) * cellW;
      const y = Math.floor(k / TintCache.PAGE_COLS) * cellH;
      const sg = this.scratch.getContext('2d')!;
      sg.globalCompositeOperation = 'copy';
      sg.drawImage(this.atlas, (i % cols) * cellW, Math.floor(i / cols) * cellH, cellW, cellH, 0, 0, cellW, cellH);
      sg.globalCompositeOperation = 'source-in';
      sg.fillStyle = this.color;
      sg.fillRect(0, 0, cellW, cellH);
      this.pages[page].getContext('2d')!.drawImage(this.scratch, x, y);
      s = [page, x, y];
      this.slots.set(i, s);
      this.next++;
    }
    return [this.pages[s[0]], s[1], s[2]];
  }
}

export class BitmapFont {
  private index = new Map<string, number>();
  private narrow = new Set<string>();
  private tinted = new Map<string, TintCache>();
  private constructor(private atlas: HTMLImageElement, private meta: FontMeta) {
    [...meta.chars].forEach((c, i) => this.index.set(c, i));
    for (const c of meta.narrow) this.narrow.add(c);
  }

  static async load(): Promise<BitmapFont> {
    const [img, meta] = await Promise.all([
      loadImage('fonts/dotgothic16.png'), loadJson<FontMeta>('fonts/dotgothic16.json'),
    ]);
    return new BitmapFont(img, meta);
  }

  advance(ch: string): number {
    return this.narrow.has(ch) ? this.meta.narrowAdvance : this.meta.cellW;
  }

  measure(text: string): number {
    let w = 0;
    for (const ch of text) w += this.advance(ch);
    return w;
  }

  private cacheFor(color: string): TintCache {
    let c = this.tinted.get(color);
    if (!c) {
      c = new TintCache(this.atlas, this.meta, color);
      this.tinted.set(color, c);
    }
    return c;
  }

  /** 1 行を描く。shadow を指定すると右下に影を付ける。 */
  draw(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = '#303040', shadow?: string): void {
    if (shadow) this.drawRaw(ctx, text, x + 1, y + 1, shadow);
    this.drawRaw(ctx, text, x, y, color);
  }

  /** 右端をそろえて描く */
  drawRight(ctx: CanvasRenderingContext2D, text: string, right: number, y: number, color?: string, shadow?: string): void {
    this.draw(ctx, text, right - this.measure(text), y, color, shadow);
  }

  /** 中央をそろえて描く */
  drawCenter(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, color?: string, shadow?: string): void {
    this.draw(ctx, text, Math.round(cx - this.measure(text) / 2), y, color, shadow);
  }

  /** 整数倍に拡大して描く（タイトル用。ドットはにじまない） */
  drawScaled(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, k: number, color: string, shadow?: string): void {
    const { cellW, cellH } = this.meta;
    const pass = (dx: number, dy: number, c: string) => {
      const cache = this.cacheFor(c);
      let cx = Math.round(x) + dx;
      for (const ch of text) {
        if (ch !== ' ' && ch !== '　') {
          const [page, sx, sy] = cache.get(this.index.get(ch) ?? 0);
          ctx.drawImage(page, sx, sy, cellW, cellH, cx, Math.round(y) + dy, cellW * k, cellH * k);
        }
        cx += this.advance(ch) * k;
      }
    };
    if (shadow) {
      for (const [dx, dy] of [[-k, 0], [k, 0], [0, -k], [0, k], [k, k], [k * 2, k * 2]]) pass(dx, dy, shadow);
    }
    pass(0, 0, color);
  }

  /** 縁取り（上下左右に 1 ドット）付きで描く。タイトルなど背景の上に置く文字用 */
  drawOutlined(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, edge: string): void {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) this.drawRaw(ctx, text, x + dx, y + dy, edge);
    this.drawRaw(ctx, text, x, y, color);
  }

  private drawRaw(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string): void {
    const cache = this.cacheFor(color);
    const { cellW, cellH } = this.meta;
    let cx = Math.round(x);
    const cy = Math.round(y);
    for (const ch of text) {
      if (ch !== ' ' && ch !== '　') {
        const i = this.index.get(ch) ?? this.index.get('？') ?? 0;
        const [page, sx, sy] = cache.get(i);
        ctx.drawImage(page, sx, sy, cellW, cellH, cx, cy, cellW, cellH);
      }
      cx += this.advance(ch);
    }
  }

  /** 幅に収まるように折り返す（明示的な改行 \n も尊重） */
  wrap(text: string, width: number): string[] {
    const out: string[] = [];
    for (const para of text.split('\n')) {
      let line = '';
      let w = 0;
      for (const ch of para) {
        const a = this.advance(ch);
        if (w + a > width && line) {
          if (NO_LINE_START.includes(ch)) {
            // 禁則: 前の文字ごと次の行へ送る
            const last = [...line].pop()!;
            out.push(line.slice(0, line.length - last.length));
            line = last + ch;
            w = this.measure(line);
            continue;
          }
          out.push(line);
          line = '';
          w = 0;
        }
        line += ch;
        w += a;
      }
      out.push(line);
    }
    return out;
  }
}
