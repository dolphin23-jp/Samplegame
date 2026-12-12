/**
 * 名前の入力（全画面）。ひらがな・カタカナ・えいすうの 3 ページ。
 * 濁音・半濁音・小さい字も 1 マスずつ並べてあるので、1 回のタップで 1 文字入る。
 * B（または「けす」）で 1 文字けす。START でカーソルが「けってい」へ。SELECT で もじしゅを かえる。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { drawWindow, UI } from './window';

/** 1 ページは 6 行 × 15 列（5 列ずつ 3 つのまとまり）。'　' は空きマス */
const PAGES: { name: string; rows: string[] }[] = [
  {
    name: 'ひらがな',
    rows: [
      'あいうえお' + 'まみむめも' + 'がぎぐげご',
      'かきくけこ' + 'やゆよわを' + 'ざじずぜぞ',
      'さしすせそ' + 'らりるれろ' + 'だぢづでど',
      'たちつてと' + 'んっゃゅょ' + 'ばびぶべぼ',
      'なにぬねの' + 'ぁぃぅぇぉ' + 'ぱぴぷぺぽ',
      'はひふへほ' + 'ー・！？〜' + '♪☆ゎ　　',
    ],
  },
  {
    name: 'カタカナ',
    rows: [
      'アイウエオ' + 'マミムメモ' + 'ガギグゲゴ',
      'カキクケコ' + 'ヤユヨワヲ' + 'ザジズゼゾ',
      'サシスセソ' + 'ラリルレロ' + 'ダヂヅデド',
      'タチツテト' + 'ンッャュョ' + 'バビブベボ',
      'ナニヌネノ' + 'ァィゥェォ' + 'パピプペポ',
      'ハヒフヘホ' + 'ー・！？〜' + 'ヴ♪☆ヵヶ',
    ],
  },
  {
    name: 'えいすう',
    rows: [
      'ＡＢＣＤＥ' + 'ａｂｃｄｅ' + '０１２３４',
      'ＦＧＨＩＪ' + 'ｆｇｈｉｊ' + '５６７８９',
      'ＫＬＭＮＯ' + 'ｋｌｍｎｏ' + '！？＆・ー',
      'ＰＱＲＳＴ' + 'ｐｑｒｓｔ' + '♪☆＋－＝',
      'ＵＶＷＸＹ' + 'ｕｖｗｘｙ' + '（）／＃＠',
      'Ｚ．，’　' + 'ｚ　　　　' + '　　　　　',
    ],
  },
];

const COLS = 15;
const ROWS = 6;
const CELL_W = 36;
const CELL_H = 28;
const GROUP_GAP = 16;
const GRID_X = Math.round((W - (COLS * CELL_W + 2 * GROUP_GAP)) / 2);
const GRID_Y = 136;
const TAB = { x: 16, y: 98, w: 104, h: 28 };
/** 下の段のボタン（もじしゅ・けす・けってい） */
const BUTTONS = [
  { id: 'page', label: 'もじしゅ', x: 236, w: 120 },
  { id: 'del', label: 'けす', x: 364, w: 120 },
  { id: 'ok', label: 'けってい', x: 492, w: 132 },
] as const;
const BTN_Y = H - 42;
const BTN_H = 36;

type ButtonId = (typeof BUTTONS)[number]['id'];

function cellX(col: number): number {
  return GRID_X + col * CELL_W + Math.floor(col / 5) * GROUP_GAP;
}

function cellY(row: number): number {
  return GRID_Y + row * CELL_H;
}

export class NameInputScene extends Scene {
  private chars: string[] = [];
  private page = 0;
  /** カーソル: row 0〜5 は文字のマス、row 6 は下の段のボタン（col はボタンの番号） */
  private row = 0;
  private col = 0;
  /** ページ → 行 → 列 の 1 文字ずつ */
  private grid: string[][][];

  constructor(game: Game, private title: string, private initial: string, private maxLen: number,
    private onDone: (name: string) => void) {
    super(game);
    this.grid = PAGES.map((p) => p.rows.map((r) => [...r]));
  }

  private get onButtons(): boolean {
    return this.row === ROWS;
  }

  private moveCursor(dr: number, dc: number): void {
    if (this.onButtons) {
      if (dc) this.col = (this.col + dc + BUTTONS.length) % BUTTONS.length;
      if (dr) {
        // ボタンの真上（または真下）の文字のマスへ
        const bx = BUTTONS[this.col].x + BUTTONS[this.col].w / 2;
        let best = 0;
        for (let c = 0; c < COLS; c++) if (Math.abs(cellX(c) + CELL_W / 2 - bx) < Math.abs(cellX(best) + CELL_W / 2 - bx)) best = c;
        this.col = best;
        this.row = dr < 0 ? ROWS - 1 : 0;
      }
      return;
    }
    if (dc) this.col = (this.col + dc + COLS) % COLS;
    if (dr) {
      const r = this.row + dr;
      if (r >= ROWS || r < 0) {
        // 文字のマスの上下の端から、下の段のボタンへ
        const cx = cellX(this.col) + CELL_W / 2;
        let best = 0;
        BUTTONS.forEach((b, i) => { if (Math.abs(b.x + b.w / 2 - cx) < Math.abs(BUTTONS[best].x + BUTTONS[best].w / 2 - cx)) best = i; });
        this.row = ROWS;
        this.col = best;
      } else this.row = r;
    }
  }

  private type(ch: string): void {
    const g = this.game;
    if (ch === '　') return;
    if (this.chars.length >= this.maxLen) { g.audio.sfx('bump'); return; }
    this.chars.push(ch);
    g.audio.sfx('cursor');
    // いっぱいになったら「けってい」へ
    if (this.chars.length >= this.maxLen) { this.row = ROWS; this.col = 2; }
  }

  private press(id: ButtonId): void {
    const g = this.game;
    if (id === 'page') { this.page = (this.page + 1) % PAGES.length; g.audio.sfx('cursor'); return; }
    if (id === 'del') {
      if (this.chars.length) { this.chars.pop(); g.audio.sfx('cancel'); } else g.audio.sfx('bump');
      return;
    }
    g.audio.sfx('confirm');
    const name = this.chars.join('') || this.initial;
    g.scenes.pop();
    this.onDone(name);
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    const prev = `${this.row},${this.col}`;
    if (inp.repeat('up')) this.moveCursor(-1, 0);
    if (inp.repeat('down')) this.moveCursor(1, 0);
    if (inp.repeat('left')) this.moveCursor(0, -1);
    if (inp.repeat('right')) this.moveCursor(0, 1);
    if (inp.pressed('start')) { this.row = ROWS; this.col = 2; }
    if (prev !== `${this.row},${this.col}`) g.audio.sfx('cursor');
    if (inp.pressed('select')) this.press('page');
    if (inp.repeat('b')) this.press('del');
    if (inp.pressed('a')) {
      if (this.onButtons) { this.press(BUTTONS[this.col].id); return; }
      this.type(this.grid[this.page][this.row][this.col]);
    }
    // タッチ: キーは はなしたときに 1 文字（押している キーは 光る）。けすを 長押しで ぜんぶ けす
    const hits = g.hits;
    PAGES.forEach((_, i) => {
      hits.add(`name:tab:${i}`, { x: TAB.x + i * (TAB.w + 4), y: TAB.y, w: TAB.w, h: TAB.h }, {
        tap: () => { if (this.page !== i) { this.page = i; g.audio.sfx('cursor'); } },
      });
    });
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.grid[this.page][r][c] === '　') continue;
        hits.add(`name:${r}:${c}`, { x: cellX(c), y: cellY(r), w: CELL_W, h: CELL_H }, {
          tap: () => { this.row = r; this.col = c; this.type(this.grid[this.page][r][c]); },
        });
      }
    }
    BUTTONS.forEach((b, i) => {
      hits.add(`name:${b.id}`, { x: b.x, y: BTN_Y, w: b.w, h: BTN_H }, {
        tap: () => { this.row = ROWS; this.col = i; this.press(b.id); },
        long: b.id === 'del' ? () => {
          this.row = ROWS;
          this.col = i;
          if (this.chars.length) { this.chars = []; g.audio.sfx('cancel'); } else g.audio.sfx('bump');
        } : undefined,
      });
    });
    hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    // 背景（やわらかい空色の格子）
    ctx.fillStyle = '#cfe4f4';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c0d8ec';
    for (let y = 0; y < H; y += 16) ctx.fillRect(0, y, W, 1);
    for (let x = 0; x < W; x += 16) ctx.fillRect(x, 0, 1, H);

    // 題と、いまの名前
    drawWindow(ctx, 4, 4, W - 8, 88);
    f.draw(ctx, this.title, 22, 16, UI.text, UI.shadow);
    this.drawName(ctx);

    // 文字のマス（窓を先に描き、もじしゅの札をその上の縁に重ねる）
    drawWindow(ctx, 4, GRID_Y - 14, W - 8, ROWS * CELL_H + 22);
    PAGES.forEach((p, i) => {
      const x = TAB.x + i * (TAB.w + 4);
      const on = i === this.page;
      ctx.fillStyle = UI.frameOuter;
      if (on) ctx.fillRect(x, TAB.y, TAB.w, TAB.h + 2);
      else ctx.fillRect(x, TAB.y + 4, TAB.w, TAB.h - 4);
      ctx.fillStyle = on ? UI.fill : '#b8c4dc';
      if (on) ctx.fillRect(x + 2, TAB.y + 2, TAB.w - 4, TAB.h + 2);
      else ctx.fillRect(x + 2, TAB.y + 6, TAB.w - 4, TAB.h - 8);
      f.drawCenter(ctx, p.name, x + TAB.w / 2, TAB.y + (on ? 6 : 7), on ? UI.text : '#586078', on ? UI.shadow : undefined);
    });
    const page = this.grid[this.page];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = cellX(c);
        const y = cellY(r);
        const sel = !this.onButtons && r === this.row && c === this.col;
        if (sel) {
          const blink = Math.floor(g.frame / 20) % 2 === 0;
          ctx.fillStyle = UI.accent;
          ctx.fillRect(x + 1, y, CELL_W - 2, CELL_H);
          ctx.fillStyle = blink ? '#ffe8d8' : '#fff4ec';
          ctx.fillRect(x + 3, y + 2, CELL_W - 6, CELL_H - 4);
        }
        f.drawCenter(ctx, page[r][c], x + CELL_W / 2, y + 6, UI.text, sel ? undefined : UI.shadow);
      }
    }

    // 下の段
    const left = Math.max(0, this.maxLen - this.chars.length);
    f.draw(ctx, left ? `あと ${left}もじ` : 'いっぱい です', 20, BTN_Y + 11, '#405070');
    BUTTONS.forEach((b, i) => {
      const on = this.onButtons && this.col === i;
      ctx.fillStyle = UI.frameOuter;
      ctx.fillRect(b.x + 1, BTN_Y, b.w - 2, BTN_H);
      ctx.fillRect(b.x, BTN_Y + 1, b.w, BTN_H - 2);
      ctx.fillStyle = on ? '#ffd8c8' : b.id === 'ok' ? '#d8ecff' : UI.fill;
      ctx.fillRect(b.x + 2, BTN_Y + 2, b.w - 4, BTN_H - 4);
      ctx.fillStyle = on ? UI.accent : UI.fillShade;
      ctx.fillRect(b.x + 2, BTN_Y + BTN_H - 5, b.w - 4, 3);
      f.drawCenter(ctx, b.label, b.x + b.w / 2, BTN_Y + 10, UI.text, UI.shadow);
    });
  }

  /** 名前のマス（入っていない所は下線だけ。空のときは もとの名前を うすく出す） */
  private drawName(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const slot = 26;
    const x0 = Math.round(W / 2 - (this.maxLen * slot) / 2);
    const y = 48;
    const blink = Math.floor(this.game.frame / 24) % 2 === 0;
    if (!this.chars.length && this.initial) {
      [...this.initial].slice(0, this.maxLen).forEach((ch, i) => f.drawCenter(ctx, ch, x0 + i * slot + slot / 2, y, '#b8b8c8'));
    }
    for (let i = 0; i < this.maxLen; i++) {
      const x = x0 + i * slot;
      const ch = this.chars[i];
      if (ch) f.drawCenter(ctx, ch, x + slot / 2, y, UI.text, UI.shadow);
      const next = i === this.chars.length;
      ctx.fillStyle = next ? (blink ? UI.accent : UI.fill) : UI.frameInner;
      ctx.fillRect(x + 3, y + 22, slot - 6, 3);
    }
  }
}
