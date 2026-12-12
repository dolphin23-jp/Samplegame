/**
 * ビットマップフォント（k8x12L）。色ごとに着色済みのアトラスを作って描画する。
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

export const LINE_H = 14;

/** 行頭に来てはいけない文字（禁則処理） */
const NO_LINE_START = '、。，．！？!?）」』ー…ぁぃぅぇぉっゃゅょァィゥェォッャュョ';

export class BitmapFont {
  private index = new Map<string, number>();
  private narrow = new Set<string>();
  private tinted = new Map<string, HTMLCanvasElement>();
  private constructor(private atlas: HTMLImageElement, private meta: FontMeta) {
    [...meta.chars].forEach((c, i) => this.index.set(c, i));
    for (const c of meta.narrow) this.narrow.add(c);
  }

  static async load(): Promise<BitmapFont> {
    const [img, meta] = await Promise.all([loadImage('fonts/k8x12.png'), loadJson<FontMeta>('fonts/k8x12.json')]);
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

  private atlasFor(color: string): HTMLCanvasElement {
    let c = this.tinted.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = this.atlas.width;
    c.height = this.atlas.height;
    const g = c.getContext('2d')!;
    g.drawImage(this.atlas, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    this.tinted.set(color, c);
    return c;
  }

  /** 1 行を描く。shadow を指定すると右下に影を付ける。 */
  draw(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = '#303040', shadow?: string): void {
    if (shadow) this.drawRaw(ctx, text, x + 1, y + 1, shadow);
    this.drawRaw(ctx, text, x, y, color);
  }

  private drawRaw(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string): void {
    const atlas = this.atlasFor(color);
    const { cellW, cellH, cols } = this.meta;
    let cx = Math.round(x);
    const cy = Math.round(y);
    for (const ch of text) {
      const i = this.index.get(ch) ?? this.index.get('？') ?? 0;
      if (ch !== ' ' && ch !== '　') {
        ctx.drawImage(atlas, (i % cols) * cellW, Math.floor(i / cols) * cellH, cellW, cellH, cx, cy, cellW, cellH);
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
