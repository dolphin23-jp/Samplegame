/**
 * ボックス（いこいのいえのパソコン）。左に いまのボックス（6×5）、まんなかに てもち、右に えらんでいる 1 匹。
 * モンスターをえらぶと「つれていく／あずける・いどう・つよさを みる・にがす・やめる」。
 * いどうは つかんで、おきたい マスを えらぶ（いる マスなら いれかえ）。ボックスに入ると元気になる（fullHeal）。
 * ボックスは中身を詰めて持つ（SaveData.boxes の配列）ので、空きマスに置くと そのボックスの さいごに入る。
 *
 * タッチ: タップで えらび、もう一度タップで メニュー。ダブルタップで つよさを みる。
 * モンスターを ドラッグして 別のマス・てもち・ボックスの ◁▷（しばらく重ねると ボックスが かわる）へ はこべる。
 *
 * スタートメニューからは どこでも開ける（view）。ただし てもちと ボックスの あいだで
 * あずける・ひきだすのは、いこいのいえ・パソコンの ある 場所だけ（full）。旅の とちゅうで
 * てもちを 入れかえられないように して、どこまで 進むかの 手ごたえを のこす。
 */
import { eggStageShort } from '../game/daycare';
import { Scene, type Game } from '../engine/scene';
import { inRect, type DragInfo } from '../engine/hits';
import { H, W } from '../engine/screen';
import { ITEMS } from '../data/items';
import { spriteOf } from '../data/forms';
import { BOX_COUNT, BOX_SIZE } from '../save/save';
import { addItem, PARTY_MAX } from '../game/state';
import { displayName, fullHeal, isFainted, maxHp, speciesOf, type Monster } from '../game/monster';
import { drawSpriteAt, fitScale, monsterSprite, type Img } from '../game/sprites';
import { ChoiceScene } from './choice';
import { MessageScene } from './message';
import { SummaryScene } from './summary';
import { drawTypeTag } from './dex';
import { drawWindow, UI } from './window';
import type { MapDef } from '../world/types';

/** full = あずける・ひきだすが できる（パソコン・いこいのいえ）。view = 見る・ボックスの中の いどう・にがす だけ */
export type BoxAccess = 'full' | 'view';

/** その場所で スタートメニューから開いたときの ボックスの使いかた（パソコンか いこいのいえの係の人が いれば full） */
export function boxAccessAt(def: MapDef | undefined): BoxAccess {
  const near = (def?.objects ?? []).some((o) => (o.kind === 'decor' && (o.sprite === 'pc' || o.sprite === 'pc_terminal'))
    || (o.kind === 'npc' && o.sprite === 'nurse'));
  return near ? 'full' : 'view';
}

const VIEW_ONLY = 'あずける・ひきだすは いこいのいえの\nパソコンで できるよ。';

type Loc = { kind: 'party'; index: number } | { kind: 'box'; box: number; index: number };
type Focus = 'grid' | 'party' | 'header' | 'back';

const COLS = 6;
const ROWS = 5;
const CELL = 46;
const BOX_WIN = { x: 4, y: 4, w: 300, h: 276 };
const GRID = { x: 16, y: 42 };
const ARROW_L = { x: 10, y: 8, w: 44, h: 30 };
const ARROW_R = { x: 254, y: 8, w: 44, h: 30 };
const PARTY_WIN = { x: 308, y: 4, w: 168, h: 276 };
const SLOT = { x: 314, y: 32, w: 156, h: 40 };
const INFO_WIN = { x: 480, y: 4, w: 156, h: 276 };
const BAR = { x: 4, y: 284, w: W - 8, h: 72 };
const BACK = { x: W - 120, y: 296, w: 104, h: 48 };
/** ボックスごとの かべがみの色 */
const WALL = ['#a8d8a8', '#a8c8f0', '#f0c8a8', '#d8b8e8', '#f0e4a0', '#a8e4dc', '#f0b0c0', '#c8d0dc'];

/** 前に開いていたボックス */
let lastBox = 0;

// ------------------------------------------------------------ 小さなアイコン
/** 絵の中で色のある範囲（余白を除いて大きく見せるため） */
const boundsCache = new WeakMap<Img, [number, number, number, number]>();
function opaqueBounds(img: Img): [number, number, number, number] {
  let b = boundsCache.get(img);
  if (b) return b;
  b = [0, 0, img.width, img.height];
  try {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        if (d[(y * c.width + x) * 4 + 3] < 32) continue;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    if (x1 >= x0) b = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  } catch { /* 読めない絵はそのまま */ }
  boundsCache.set(img, b);
  return b;
}

/** モンスターの正面の絵を、余白を除いて size×size の枠に収めて描く（足元をそろえる） */
export function drawMonIcon(ctx: CanvasRenderingContext2D, m: Monster, cx: number, cy: number, size: number, alpha = 1): void {
  const img = monsterSprite(spriteOf(m), 'front', m.shiny);
  const [bx, by, bw, bh] = opaqueBounds(img);
  const k = Math.min(size / bw, size / bh, 1);
  const dw = Math.max(1, Math.round(bw * k));
  const dh = Math.max(1, Math.round(bh * k));
  ctx.imageSmoothingEnabled = false;
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.drawImage(img, bx, by, bw, bh, Math.round(cx - dw / 2), Math.round(cy + size / 2 - dh), dw, dh);
  ctx.globalAlpha = 1;
}

/** HP のバー */
export function drawHpBar(ctx: CanvasRenderingContext2D, m: Monster, x: number, y: number, w: number): void {
  const r = Math.max(0, Math.min(1, m.hp / Math.max(1, maxHp(m))));
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x, y, w, 6);
  ctx.fillStyle = '#585868';
  ctx.fillRect(x + 1, y + 1, w - 2, 4);
  ctx.fillStyle = r > 0.5 ? '#48c058' : r > 0.2 ? '#e8b828' : '#e04838';
  ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * r), 4);
}

function tri(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 'l' | 'r', color: string): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    if (dir === 'r') ctx.fillRect(x + i, y + i, 1, 11 - i * 2);
    else ctx.fillRect(x + 5 - i, y + i, 1, 11 - i * 2);
  }
}

function sameLoc(a: Loc, b: Loc): boolean {
  return a.kind === b.kind && a.index === b.index && (a.kind === 'party' || a.box === (b as { box: number }).box);
}

// ------------------------------------------------------------ 画面
export class BoxScene extends Scene {
  private box = lastBox;
  private focus: Focus = 'grid';
  private gi = 0;
  private pi = 0;
  /** いどうで つかんでいる モンスターの もとの場所 */
  private held: Loc | null = null;
  /** 下の欄に しばらく出す お知らせ */
  private note: { text: string; t: number } | null = null;
  /** ドラッグで はこんでいる モンスター（指の位置） */
  private dragging: { from: Loc; x: number; y: number; hover: number } | null = null;

  constructor(game: Game, private onClose?: () => void, private access: BoxAccess = 'full') {
    super(game);
  }

  enter(): void {
    this.game.audio.sfx('pc');
  }

  private get save() {
    return this.game.save;
  }

  private listOf(loc: Loc): Monster[] {
    return loc.kind === 'party' ? this.save.party : this.save.boxes[loc.box];
  }

  private monAt(loc: Loc): Monster | undefined {
    return this.listOf(loc)[loc.index];
  }

  private cursorLoc(): Loc | null {
    if (this.focus === 'grid') return { kind: 'box', box: this.box, index: this.gi };
    if (this.focus === 'party') return { kind: 'party', index: this.pi };
    return null;
  }

  private say(text: string, onDone?: () => void): void {
    this.game.scenes.push(new MessageScene(this.game, text, onDone));
  }

  private notify(text: string): void {
    this.note = { text, t: 150 };
  }

  private changeBox(d: number): void {
    this.box = (this.box + d + BOX_COUNT) % BOX_COUNT;
    lastBox = this.box;
    this.game.audio.sfx('cursor');
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.onClose?.();
  }

  /** てもちの i 番目が抜けても、たたかえる モンスターが のこるか */
  private leaveError(i: number): string | null {
    const p = this.save.party;
    if (p.length <= 1) return 'てもちが いなく なって しまいます！';
    if (!p.some((m, k) => k !== i && !isFainted(m))) return 'たたかえる モンスターが いなく なって しまいます！';
    return null;
  }

  // ------------------------------------------------------------ 操作
  private openMenu(loc: Loc): void {
    const g = this.game;
    const m = this.monAt(loc);
    if (!m) return;
    const first = loc.kind === 'party' ? 'あずける' : 'つれていく';
    const opts = this.access === 'full' ? [first, 'いどう', 'つよさを みる', 'にがす', 'やめる'] : ['いどう', 'つよさを みる', 'にがす', 'やめる'];
    g.scenes.push(new ChoiceScene(g, `${displayName(m)}を どうする？`, opts, (i) => {
      const what = opts[i];
      if (what === first) {
        if (loc.kind === 'party') this.deposit(loc.index);
        else this.withdraw(loc.box, loc.index);
      } else if (what === 'いどう') {
        this.held = loc;
      } else if (what === 'つよさを みる') {
        g.scenes.push(new SummaryScene(g, this.listOf(loc), loc.index));
      } else if (what === 'にがす') {
        this.release(loc);
      }
    }));
  }

  private withdraw(box: number, i: number): void {
    const s = this.save;
    if (s.party.length >= PARTY_MAX) { this.say('てもちが いっぱいです！\nさきに だれかを あずけてね。'); return; }
    const [m] = s.boxes[box].splice(i, 1);
    s.party.push(m);
    this.game.audio.sfx('pc');
    this.notify(`${displayName(m)}を てもちに くわえた！`);
  }

  private deposit(i: number): void {
    const s = this.save;
    const err = this.leaveError(i);
    if (err) { this.say(err); return; }
    // いまのボックスが いっぱいなら、空いている ボックスへ
    let b = this.box;
    if (s.boxes[b].length >= BOX_SIZE) b = s.boxes.findIndex((x) => x.length < BOX_SIZE);
    if (b < 0) { this.say('ボックスが ぜんぶ いっぱいです！'); return; }
    const [m] = s.party.splice(i, 1);
    fullHeal(m);
    s.boxes[b].push(m);
    this.game.audio.sfx('pc');
    this.notify(`${displayName(m)}を ボックス ${b + 1}に あずけた！`);
  }

  private release(loc: Loc): void {
    const g = this.game;
    const s = this.save;
    const m = this.monAt(loc);
    if (!m) return;
    const name = displayName(m);
    if (m.egg) { this.say('タマゴは にがせない！'); return; }
    if (loc.kind === 'party') {
      const err = this.leaveError(loc.index);
      if (err) { this.say(err); return; }
    }
    g.scenes.push(new ChoiceScene(g, `ほんとうに ${name}を にがしますか？`, ['はい', 'いいえ'], (a) => {
      if (a !== 0) return;
      g.scenes.push(new ChoiceScene(g, `${name}とは もう あえなく なります。\nそれでも にがしますか？`, ['はい', 'いいえ'], (b) => {
        if (b !== 0) return;
        const list = this.listOf(loc);
        const at = list.indexOf(m);
        if (at < 0) return;
        list.splice(at, 1);
        const item = m.item && ITEMS[m.item] ? ITEMS[m.item] : null;
        if (item) addItem(s, item.id);
        this.say(`${name}を そとに にがして あげた。\nバイバイ ${name}！`, () => {
          if (item) this.say(`${name}に もたせていた ${item.name}は\nバッグに しまった。`);
        });
      }));
    }));
  }

  /** つかんでいる モンスターを to に置く（いれば いれかえ） */
  private drop(to: Loc): void {
    const g = this.game;
    const s = this.save;
    const from = this.held;
    if (!from) return;
    if (sameLoc(from, to)) { this.held = null; g.audio.sfx('cancel'); return; }
    const a = this.monAt(from);
    if (!a) { this.held = null; return; }
    if (this.access === 'view' && from.kind !== to.kind) { this.say(VIEW_ONLY); return; }
    const b = this.monAt(to);
    const fromList = this.listOf(from);
    const toList = this.listOf(to);
    if (b) {
      fromList[from.index] = b;
      toList[to.index] = a;
      if (!s.party.some((m) => !isFainted(m))) {
        // たたかえる モンスターが いなくなるなら もとに もどす
        fromList[from.index] = a;
        toList[to.index] = b;
        this.say('たたかえる モンスターが いなく なって しまいます！');
        return;
      }
      if (to.kind === 'box') fullHeal(a);
      if (from.kind === 'box') fullHeal(b);
    } else {
      if (from.kind === 'party' && to.kind === 'box') {
        const err = this.leaveError(from.index);
        if (err) { this.say(err); return; }
      }
      if (to.kind === 'party' && from.kind === 'box' && s.party.length >= PARTY_MAX) { this.say('てもちが いっぱいです！'); return; }
      fromList.splice(from.index, 1);
      if (to.kind === 'box') fullHeal(a);
      toList.push(a);
    }
    this.held = null;
    g.audio.sfx('pc');
  }

  /** A やタップで、その場所を えらんだとき */
  private activate(loc: Loc): void {
    const g = this.game;
    if (this.held) { this.drop(loc); return; }
    if (this.monAt(loc)) { g.audio.sfx('confirm'); this.openMenu(loc); }
    else g.audio.sfx('bump');
  }

  private navigate(dx: number, dy: number): void {
    switch (this.focus) {
      case 'grid': {
        const c = this.gi % COLS;
        const r = Math.floor(this.gi / COLS);
        if (dx > 0) { if (c < COLS - 1) this.gi++; else { this.focus = 'party'; this.pi = Math.min(PARTY_MAX - 1, r); } }
        if (dx < 0 && c > 0) this.gi--;
        if (dy < 0) { if (r > 0) this.gi -= COLS; else this.focus = 'header'; }
        if (dy > 0) { if (r < ROWS - 1) this.gi += COLS; else this.focus = 'back'; }
        break;
      }
      case 'header':
        if (dx) this.changeBox(dx);
        if (dy > 0) this.focus = 'grid';
        break;
      case 'party':
        if (dy < 0) { if (this.pi > 0) this.pi--; else this.focus = 'header'; }
        if (dy > 0) { if (this.pi < PARTY_MAX - 1) this.pi++; else this.focus = 'back'; }
        if (dx < 0) { this.focus = 'grid'; this.gi = Math.min(ROWS - 1, this.pi) * COLS + COLS - 1; }
        break;
      case 'back':
        if (dy < 0) { this.focus = 'party'; this.pi = PARTY_MAX - 1; }
        if (dx < 0) { this.focus = 'grid'; this.gi = (ROWS - 1) * COLS + COLS - 1; }
        break;
    }
  }

  private cancelOrClose(): void {
    if (this.held) { this.held = null; this.game.audio.sfx('cancel'); return; }
    this.close();
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (this.note && --this.note.t <= 0) this.note = null;
    const before = `${this.focus}${this.gi},${this.pi}`;
    if (inp.repeat('up')) this.navigate(0, -1);
    if (inp.repeat('down')) this.navigate(0, 1);
    if (inp.repeat('left')) this.navigate(-1, 0);
    if (inp.repeat('right')) this.navigate(1, 0);
    if (before !== `${this.focus}${this.gi},${this.pi}`) g.audio.sfx('cursor');
    if (inp.pressed('b') || inp.pressed('start')) { this.cancelOrClose(); return; }
    if (inp.pressed('a')) {
      const loc = this.cursorLoc();
      if (loc) this.activate(loc);
      else if (this.focus === 'header') this.changeBox(1);
      else this.cancelOrClose();
      return;
    }
    this.touch();
  }

  // ------------------------------------------------------------ タッチ
  private cellRect(i: number) {
    return { x: GRID.x + (i % COLS) * CELL, y: GRID.y + Math.floor(i / COLS) * CELL, w: CELL, h: CELL };
  }

  private slotRect(i: number) {
    return { x: SLOT.x, y: SLOT.y + i * SLOT.h, w: SLOT.w, h: SLOT.h };
  }

  /** その点の場所（グリッドのマス・てもち） */
  private locAt(x: number, y: number): Loc | null {
    const p = { x, y };
    for (let i = 0; i < COLS * ROWS; i++) if (inRect(p, this.cellRect(i))) return { kind: 'box', box: this.box, index: i };
    for (let i = 0; i < PARTY_MAX; i++) if (inRect(p, this.slotRect(i))) return { kind: 'party', index: i };
    return null;
  }

  private focusOn(loc: Loc): void {
    if (loc.kind === 'box') { this.focus = 'grid'; this.gi = loc.index; } else { this.focus = 'party'; this.pi = loc.index; }
  }

  /** タップ: つかんでいれば おく。えらんでいる所なら メニュー、ちがえば えらぶ */
  private tapLoc(loc: Loc): void {
    if (this.held) { this.focusOn(loc); this.drop(loc); return; }
    const cur = this.cursorLoc();
    if (cur && sameLoc(cur, loc)) { this.activate(loc); return; }
    this.focusOn(loc);
    this.game.audio.sfx('cursor');
  }

  private dragMon(loc: Loc, d: DragInfo): void {
    if (d.phase === 'start') {
      if (!this.monAt(loc) || this.held) return;
      this.focusOn(loc);
      this.dragging = { from: loc, x: d.x, y: d.y, hover: 0 };
      this.game.audio.sfx('cursor');
      return;
    }
    const dr = this.dragging;
    if (!dr) return;
    dr.x = d.x;
    dr.y = d.y;
    if (d.phase === 'move') return;
    // はなした場所に おく（マスでなければ やめる）
    this.dragging = null;
    const to = this.locAt(d.x, d.y);
    if (!to) { this.game.audio.sfx('cancel'); return; }
    this.held = dr.from;
    this.focusOn(to);
    this.drop(to);
    this.held = null;
  }

  private touch(): void {
    const g = this.game;
    const hits = g.hits;
    // ドラッグ中に ◁▷ の上で しばらく止めると ボックスが かわる
    const dr = this.dragging;
    if (dr) {
      const over = inRect(dr, ARROW_L) ? -1 : inRect(dr, ARROW_R) ? 1 : 0;
      if (over) { if (++dr.hover === 30) { this.changeBox(over); dr.hover = 0; } } else dr.hover = 0;
    }
    hits.add('box:back', BACK, { tap: () => this.cancelOrClose() });
    hits.add('box:left', ARROW_L, { tap: () => this.changeBox(-1) });
    hits.add('box:right', ARROW_R, { tap: () => this.changeBox(1) });
    for (let i = 0; i < COLS * ROWS; i++) {
      const loc: Loc = { kind: 'box', box: this.box, index: i };
      hits.add(`box:cell:${i}`, this.cellRect(i), {
        tap: () => this.tapLoc(loc),
        double: () => this.doubleTap(loc),
        drag: (d) => this.dragMon(loc, d),
      });
    }
    for (let i = 0; i < PARTY_MAX; i++) {
      const loc: Loc = { kind: 'party', index: i };
      hits.add(`box:party:${i}`, this.slotRect(i), {
        tap: () => this.tapLoc(loc),
        double: () => this.doubleTap(loc),
        drag: (d) => this.dragMon(loc, d),
      });
    }
    hits.dispatch(g.input);
  }

  /** ダブルタップ: つよさを みる */
  private doubleTap(loc: Loc): void {
    if (this.held) { this.tapLoc(loc); return; }
    if (!this.monAt(loc)) return;
    this.focusOn(loc);
    this.game.audio.sfx('confirm');
    this.game.scenes.push(new SummaryScene(this.game, this.listOf(loc), loc.index));
  }

  // ------------------------------------------------------------ 描画
  render(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#56648c';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#5e6c96';
    for (let y = 0; y < H; y += 12) ctx.fillRect(0, y, W, 6);
    this.renderBox(ctx);
    this.renderParty(ctx);
    this.renderInfo(ctx);
    this.renderBar(ctx);
    this.renderHeld(ctx);
  }

  private renderBox(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const list = this.save.boxes[this.box];
    drawWindow(ctx, BOX_WIN.x, BOX_WIN.y, BOX_WIN.w, BOX_WIN.h);
    const headOn = this.focus === 'header';
    if (headOn) {
      ctx.fillStyle = '#ffe0d0';
      ctx.fillRect(ARROW_L.x + ARROW_L.w, ARROW_L.y + 2, ARROW_R.x - ARROW_L.x - ARROW_L.w, ARROW_L.h - 4);
    }
    tri(ctx, ARROW_L.x + 18, ARROW_L.y + 9, 'l', UI.accent);
    tri(ctx, ARROW_R.x + 20, ARROW_R.y + 9, 'r', UI.accent);
    f.draw(ctx, `ボックス ${this.box + 1}`, 64, 15, UI.text, UI.shadow);
    f.drawRight(ctx, `${list.length}/${BOX_SIZE}`, ARROW_R.x - 6, 15, UI.dim);
    // かべがみ
    ctx.fillStyle = WALL[this.box % WALL.length];
    ctx.fillRect(GRID.x - 2, GRID.y - 2, COLS * CELL + 4, ROWS * CELL + 4);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let y = GRID.y; y < GRID.y + ROWS * CELL; y += 8) {
      for (let x = GRID.x + ((y - GRID.y) % 16 ? 4 : 0); x < GRID.x + COLS * CELL; x += 8) ctx.fillRect(x, y, 2, 2);
    }
    for (let i = 0; i < COLS * ROWS; i++) {
      const x = GRID.x + (i % COLS) * CELL;
      const y = GRID.y + Math.floor(i / COLS) * CELL;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
      const m = list[i];
      const here: Loc = { kind: 'box', box: this.box, index: i };
      const isHeld = (!!this.held && sameLoc(this.held, here)) || (!!this.dragging && sameLoc(this.dragging.from, here));
      if (m) drawMonIcon(ctx, m, x + CELL / 2, y + CELL / 2, 40, isHeld ? 0.3 : 1);
      if (this.focus === 'grid' && this.gi === i) this.drawFrame(ctx, x, y, CELL, CELL);
    }
  }

  private renderParty(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const party = this.save.party;
    drawWindow(ctx, PARTY_WIN.x, PARTY_WIN.y, PARTY_WIN.w, PARTY_WIN.h);
    f.draw(ctx, 'てもち', SLOT.x + 8, 12, UI.text, UI.shadow);
    f.drawRight(ctx, `${party.length}/${PARTY_MAX}`, SLOT.x + SLOT.w - 6, 12, UI.dim);
    for (let i = 0; i < PARTY_MAX; i++) {
      const x = SLOT.x;
      const y = SLOT.y + i * SLOT.h;
      ctx.fillStyle = i % 2 ? '#eef0f4' : '#f4f4ee';
      ctx.fillRect(x, y + 1, SLOT.w, SLOT.h - 2);
      const m = party[i];
      if (m) {
        const here: Loc = { kind: 'party', index: i };
        const isHeld = (!!this.held && sameLoc(this.held, here)) || (!!this.dragging && sameLoc(this.dragging.from, here));
        drawMonIcon(ctx, m, x + 19, y + 20, 32, isHeld ? 0.3 : isFainted(m) && !m.egg ? 0.55 : 1);
        f.draw(ctx, displayName(m), x + 38, y + 3, UI.text, UI.shadow);
        f.draw(ctx, `Lv${m.level}`, x + 38, y + 21, UI.text);
        drawHpBar(ctx, m, x + 80, y + 27, 70);
      }
      if (this.focus === 'party' && this.pi === i) this.drawFrame(ctx, x - 2, y, SLOT.w + 4, SLOT.h);
    }
  }

  private renderInfo(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    drawWindow(ctx, INFO_WIN.x, INFO_WIN.y, INFO_WIN.w, INFO_WIN.h);
    const loc = this.cursorLoc();
    const m = (loc && this.monAt(loc)) || (this.held && this.monAt(this.held));
    const cx = INFO_WIN.x + INFO_WIN.w / 2;
    ctx.fillStyle = '#e8eef4';
    ctx.fillRect(INFO_WIN.x + 8, 12, INFO_WIN.w - 16, 120);
    if (!m) {
      f.drawCenter(ctx, '――', cx, 64, UI.dim);
      return;
    }
    const img = monsterSprite(spriteOf(m), 'front', m.shiny);
    drawSpriteAt(ctx, img, cx, 12 + 118, fitScale(img, INFO_WIN.w - 20, 114));
    f.drawCenter(ctx, displayName(m), cx, 138, UI.text, UI.shadow);
    // タマゴは なまえ だけ（なにが うまれるかは ひみつ）
    if (m.egg) { f.drawCenter(ctx, eggStageShort(m), cx, 158, UI.dim); return; }
    f.drawCenter(ctx, isFainted(m) ? `Lv${m.level}　ひんし` : `Lv${m.level}`, cx, 158, isFainted(m) ? UI.accent : UI.text, UI.shadow);
    speciesOf(m).types.forEach((t, i) => drawTypeTag(ctx, g, t, INFO_WIN.x + 14, 182 + i * 24));
    if (m.item && ITEMS[m.item]) {
      f.draw(ctx, 'もちもの', INFO_WIN.x + 14, 232, UI.dim);
      f.draw(ctx, ITEMS[m.item].name, INFO_WIN.x + 14, 252, UI.text, UI.shadow);
    }
  }

  private renderBar(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawWindow(ctx, BAR.x, BAR.y, BAR.w, BAR.h);
    let lines: string[];
    if (this.held) {
      const m = this.monAt(this.held);
      lines = [`${m ? displayName(m) : ''}を どこへ いどうする？`, 'いる ところに おくと いれかえ'];
    } else if (this.dragging) {
      lines = ['おきたい ところで はなしてね。', '◁ ▷ に かさねると ボックスが かわる'];
    } else if (this.note) {
      lines = [this.note.text];
    } else if (this.access === 'view') {
      lines = ['みるだけ（ボックスの なかの いどうは できる）', 'あずける・ひきだすは いこいのいえで'];
    } else {
      lines = ['モンスターを えらんでね。', 'ドラッグで いどう　◁ ▷ で ボックスを かえる'];
    }
    lines.forEach((l, i) => f.draw(ctx, l, BAR.x + 18, BAR.y + 14 + i * 24, i ? UI.dim : UI.text, i ? undefined : UI.shadow));
    const on = this.focus === 'back';
    ctx.fillStyle = UI.frameOuter;
    ctx.fillRect(BACK.x + 1, BACK.y, BACK.w - 2, BACK.h);
    ctx.fillRect(BACK.x, BACK.y + 1, BACK.w, BACK.h - 2);
    ctx.fillStyle = on ? '#ffd8c8' : UI.fill;
    ctx.fillRect(BACK.x + 2, BACK.y + 2, BACK.w - 4, BACK.h - 4);
    ctx.fillStyle = on ? UI.accent : UI.fillShade;
    ctx.fillRect(BACK.x + 2, BACK.y + BACK.h - 5, BACK.w - 4, 3);
    f.drawCenter(ctx, this.held ? 'やめる' : 'もどる', BACK.x + BACK.w / 2, BACK.y + 15, UI.text, UI.shadow);
  }

  /** つかんでいる モンスターを カーソルの上に */
  private renderHeld(ctx: CanvasRenderingContext2D): void {
    const dr = this.dragging;
    if (dr) {
      const m = this.monAt(dr.from);
      if (!m) return;
      const to = this.locAt(dr.x, dr.y);
      if (to) {
        const r = to.kind === 'box' ? this.cellRect(to.index) : this.slotRect(to.index);
        this.drawFrame(ctx, r.x, r.y, r.w, r.h);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(Math.round(dr.x) - 12, Math.round(dr.y) + 14, 24, 4);
      drawMonIcon(ctx, m, dr.x, dr.y - 8, 44);
      return;
    }
    if (!this.held) return;
    const m = this.monAt(this.held);
    if (!m) return;
    let cx: number;
    let cy: number;
    if (this.focus === 'grid') { cx = GRID.x + (this.gi % COLS) * CELL + CELL / 2; cy = GRID.y + Math.floor(this.gi / COLS) * CELL; }
    else if (this.focus === 'party') { cx = SLOT.x + 19; cy = SLOT.y + this.pi * SLOT.h; }
    else if (this.focus === 'header') { cx = 150; cy = 30; }
    else { cx = BACK.x + BACK.w / 2; cy = BACK.y; }
    const bob = Math.round(Math.sin(this.game.frame / 8) * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(cx - 12, cy + 4, 24, 4);
    drawMonIcon(ctx, m, cx, cy - 14 + bob, 40);
  }

  private drawFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    const c = Math.floor(this.game.frame / 16) % 2 ? UI.accent : '#f89070';
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, 3);
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.fillRect(x, y, 3, h);
    ctx.fillRect(x + w - 3, y, 3, h);
  }
}
