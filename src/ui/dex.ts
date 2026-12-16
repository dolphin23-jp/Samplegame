/**
 * モンスターずかん。No.1〜150 の一覧（見た種族は名前、つかまえた種族はカプセルの印）と、
 * 見たことのある種族のくわしいページ（絵・分類・タイプ・たかさ・おもさ・すみか・説明）。
 * 説明はつかまえた種族だけ。見ただけの種族の絵は暗い影で出す。
 */
import { Scroller } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { playCry } from '../audio/cry';
import { ITEMS } from '../data/items';
import { MIHATE_DEX } from '../data/dexMihate';
import { SPECIES, SPECIES_LIST } from '../data/species';
import { TIME_NAME } from '../game/clock';
import {
  pointsToNext, RESEARCH_MAX, RESEARCH_REVEAL, researchLevel, researchOf, type ResearchKey,
} from '../game/research';
import { RIBBONS, ribbonsOf } from '../game/ribbons';
import { hasItem } from '../game/state';
import { WEATHER_NAME } from '../game/weather';
import { wildItemOf } from '../game/wildItems';
import { CAMPAIGNS } from '../world';
import { habitatOf, habitatSummary } from '../world/habitat';
import { getMapDef, hasMap } from '../world/maps';
import { MapScene } from './regionMap';
import type { Habitat, SpeciesData } from '../data/schema';
import { TYPE_COLORS, TYPE_NAMES } from '../data/types';
import { drawSpriteAt, fitScale, monsterSprite, type Img } from '../game/sprites';
import { drawCursor, drawWindow, MENU_ROW, selectOrConfirm, UI } from './window';

export const HABITAT_NAMES: Record<Habitat, string> = {
  village: 'さと', field: 'そうげん', forest: 'もり', cave: 'どうくつ', mountain: 'やま', river: 'かわ',
  city: 'まち', beach: 'はまべ', sea: 'うみ', deepsea: 'ふかい うみ', volcano: 'かざん', snow: 'ゆきやま',
  ruins: 'いせき', sky: 'そら', special: 'ふめい',
};

/** 一覧（1 行 MENU_ROW: iPad で 44pt 以上。ドラッグで スクロール） */
const LIST = { x: 244, y: 48, w: 364, h: 264, rows: 8, rowH: MENU_ROW, top: 12 };
const BAR = { x: 612, y: 48, w: 24, h: 264, btn: 34 };
const BACK = { x: W - 128, y: H - 42, w: 120, h: 36 };
/** くわしいページのボタン */
const DETAIL_BTNS = [
  { id: 'cry', label: 'なきごえ', x: 264, w: 112 },
  { id: 'prev', label: '▲まえ', x: 384, w: 76 },
  { id: 'next', label: '▼つぎ', x: 468, w: 76 },
  { id: 'study', label: 'しらべ', x: 552, w: 76 },
] as const;
/** しらべの ページの 数の 名前（docs/v2/FEATURES.md §9） */
const STUDY_ROWS: [ResearchKey, string][] = [
  ['seen', 'みた'], ['caught', 'つかまえた'], ['defeated', 'たおした'], ['evolved', 'しんか'],
  ['seenNight', 'よるに みた'], ['seenWeather', 'てんきの ひ'], ['hatched', 'うまれた'],
];
const DETAIL_BTN_Y = 222;
/** しらべの ページの「ちずで みる」 */
const MAP_BTN = { x: 264, y: DETAIL_BTN_Y, w: 112, h: 36 };

/** ナガメの スケッチ（依頼 Q07 の ほうび）: しらべの 段階 0 でも すみかが わかり、ちずに 時間帯・天気も 出る */
const NAGAME_SKETCH = 'nagame_sketch';

/** 前に見ていた位置（次に開いたとき、そこから） */
let lastIndex = 0;

/** 見ただけの種族の影（絵ごとに 1 度だけ作る） */
const shadows = new WeakMap<Img, HTMLCanvasElement>();
function silhouette(img: Img): HTMLCanvasElement {
  let c = shadows.get(img);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(28,32,56,0.9)';
    g.fillRect(0, 0, c.width, c.height);
    shadows.set(img, c);
  }
  return c;
}

/** タイプの札。幅を返す */
export function drawTypeTag(ctx: CanvasRenderingContext2D, game: Game, type: keyof typeof TYPE_NAMES, x: number, y: number): number {
  const name = TYPE_NAMES[type];
  const w = Math.max(64, game.font.measure(name) + 16);
  ctx.fillStyle = '#283048';
  ctx.fillRect(x + 1, y, w - 2, 20);
  ctx.fillRect(x, y + 1, w, 18);
  ctx.fillStyle = TYPE_COLORS[type];
  ctx.fillRect(x + 1, y + 1, w - 2, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(x + 2, y + 2, w - 4, 2);
  game.font.drawCenter(ctx, name, x + w / 2, y + 2, '#ffffff', 'rgba(24,24,40,0.6)');
  return w;
}

/** 小さなカプセルの印（つかまえた） */
function capsuleMark(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#283048';
  ctx.fillRect(x + 2, y, 10, 9);
  ctx.fillRect(x, y + 2, 14, 5);
  ctx.fillRect(x + 1, y + 1, 12, 7);
  ctx.fillStyle = '#4888e0';
  ctx.fillRect(x + 2, y + 2, 5, 5);
  ctx.fillRect(x + 3, y + 1, 4, 7);
  ctx.fillStyle = '#f8f8f0';
  ctx.fillRect(x + 7, y + 2, 5, 5);
  ctx.fillRect(x + 7, y + 1, 4, 7);
  ctx.fillStyle = '#a8d0ff';
  ctx.fillRect(x + 3, y + 2, 2, 1);
}

function button(ctx: CanvasRenderingContext2D, game: Game, label: string, x: number, y: number, w: number, h: number, enabled = true): void {
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = enabled ? UI.fill : '#c8c8d0';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = UI.fillShade;
  ctx.fillRect(x + 2, y + h - 5, w - 4, 3);
  game.font.drawCenter(ctx, label, x + w / 2, y + Math.round((h - 18) / 2), enabled ? UI.text : UI.dim, enabled ? UI.shadow : undefined);
}

export class DexScene extends Scene {
  /** 番号順の 150 マス（まだ作っていない番号は undefined） */
  private entries: (SpeciesData | undefined)[];
  private seen: Set<string>;
  private caught: Set<string>;
  private cursor: number;
  private scroller = new Scroller(LIST.rowH);
  private detail = false;
  /** くわしい ページで「しらべ」（調査の 段階）を 出している */
  private study = false;

  constructor(game: Game, private onClose?: () => void) {
    super(game);
    let max: number;
    if (game.save.campaign === 'mihate') {
      // ミハテ図鑑（data/dexMihate.ts の ならび。まだ データの ない 番号は ――――）
      this.entries = MIHATE_DEX.map((id) => SPECIES[id]);
      max = this.entries.length;
    } else {
      // ソラツギ図鑑（体験版の 150 種）
      const list: SpeciesData[] = SPECIES_LIST;
      const byNum = new Map(list.map((s) => [s.num, s]));
      max = Math.max(150, ...list.map((s) => s.num));
      this.entries = Array.from({ length: max }, (_, i) => byNum.get(i + 1));
    }
    this.seen = new Set(game.save.seen);
    this.caught = new Set(game.save.caught);
    this.cursor = Math.min(lastIndex, max - 1);
    this.scroller.setRows(max, LIST.rows);
    this.scrollTo(this.cursor);
  }

  /** いちばん上に見えている行 */
  private get top(): number {
    return this.scroller.index;
  }

  private set top(v: number) {
    this.scroller.index = v;
  }

  private isSeen(i: number): boolean {
    const s = this.entries[i];
    return !!s && (this.seen.has(s.id) || this.caught.has(s.id));
  }

  private isCaught(i: number): boolean {
    const s = this.entries[i];
    return !!s && this.caught.has(s.id);
  }

  private count(set: Set<string>): number {
    return this.entries.filter((s) => s && set.has(s.id)).length;
  }

  private scrollTo(i: number): void {
    const n = this.entries.length;
    this.cursor = Math.max(0, Math.min(n - 1, i));
    let top = this.top;
    if (this.cursor < top) top = this.cursor;
    if (this.cursor >= top + LIST.rows) top = this.cursor - LIST.rows + 1;
    top = Math.max(0, Math.min(n - LIST.rows, top));
    if (top !== this.top || this.scroller.moving) this.top = top;
    lastIndex = this.cursor;
  }

  private rowRect(k: number): { x: number; y: number; w: number; h: number } {
    return { x: LIST.x + 4, y: LIST.y + LIST.top + k * LIST.rowH, w: LIST.w - 8, h: LIST.rowH };
  }

  /** スクロールの棒の 溝の位置から 番号へ */
  private barIndex(y: number): number {
    const f = (y - BAR.y - BAR.btn) / (BAR.h - BAR.btn * 2);
    return Math.max(0, Math.min(this.entries.length - 1, Math.round(f * (this.entries.length - 1))));
  }

  private openDetail(): void {
    const s = this.entries[this.cursor];
    if (!s || !this.isSeen(this.cursor)) { this.game.audio.sfx('bump'); return; }
    this.game.audio.sfx('confirm');
    this.detail = true;
    void playCry(this.game, s.id);
  }

  /** くわしいページで、となりの「見た」種族へ */
  private step(d: 1 | -1): void {
    const n = this.entries.length;
    for (let k = 1; k < n; k++) {
      const i = this.cursor + d * k;
      if (i < 0 || i >= n) break;
      if (this.isSeen(i)) {
        this.scrollTo(i);
        this.game.audio.sfx('cursor');
        void playCry(this.game, this.entries[i]!.id);
        return;
      }
    }
    this.game.audio.sfx('bump');
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.onClose?.();
  }

  update(): void {
    if (this.detail) this.updateDetail();
    else this.updateList();
  }

  private updateList(): void {
    const g = this.game;
    const inp = g.input;
    const n = this.entries.length;
    const prev = this.cursor;
    if (inp.repeat('down')) this.scrollTo((this.cursor + 1) % n);
    if (inp.repeat('up')) this.scrollTo((this.cursor + n - 1) % n);
    if (inp.repeat('right')) { this.top = Math.min(n - LIST.rows, this.top + LIST.rows); this.scrollTo(this.cursor + LIST.rows); }
    if (inp.repeat('left')) { this.top = Math.max(0, this.top - LIST.rows); this.scrollTo(this.cursor - LIST.rows); }
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('b') || inp.pressed('start')) { this.close(); return; }
    if (inp.pressed('a')) { this.openDetail(); return; }
    this.scroller.update();
    // タッチ: 行は 1 回目で えらび 2 回目で くわしく。一覧は ドラッグで スクロール
    const hits = g.hits;
    const drag = (d: Parameters<Scroller['drag']>[0]) => this.scroller.drag(d);
    hits.add('dex:back', BACK, { tap: () => this.close() });
    hits.add('dex:list', LIST, { drag });
    for (let k = 0; k < LIST.rows; k++) {
      const i = this.top + k;
      if (i >= n) break;
      hits.add(`dex:row:${k}`, this.rowRect(k), {
        tap: () => selectOrConfirm(g, i, this.cursor, (j) => { this.cursor = j; lastIndex = j; }, () => this.openDetail()),
        drag,
      });
    }
    // ▲▼ は 1 ページずつ、そのあいだの溝は その位置へ（溝は ドラッグでも）
    hits.add('dex:up', { x: BAR.x, y: BAR.y, w: BAR.w, h: BAR.btn }, {
      tap: () => { this.top = Math.max(0, this.top - LIST.rows); this.scrollTo(Math.max(0, this.cursor - LIST.rows)); g.audio.sfx('cursor'); },
    });
    hits.add('dex:down', { x: BAR.x, y: BAR.y + BAR.h - BAR.btn, w: BAR.w, h: BAR.btn }, {
      tap: () => { this.top = Math.min(n - LIST.rows, this.top + LIST.rows); this.scrollTo(Math.min(n - 1, this.cursor + LIST.rows)); g.audio.sfx('cursor'); },
    });
    const jump = (y: number) => {
      const i = this.barIndex(y);
      this.top = Math.max(0, Math.min(n - LIST.rows, i - Math.floor(LIST.rows / 2)));
      this.scrollTo(i);
    };
    hits.add('dex:bar', { x: BAR.x - 4, y: BAR.y + BAR.btn, w: BAR.w + 8, h: BAR.h - BAR.btn * 2 }, {
      tap: (p) => { jump(p.y); g.audio.sfx('cursor'); },
      drag: (d) => jump(d.y),
      highlight: false,
    });
    hits.dispatch(inp);
    if (this.scroller.moving) {
      // スクロール中は カーソルを 見えている行に つれていく
      const top = this.top;
      this.cursor = Math.max(top, Math.min(top + LIST.rows - 1, this.cursor));
      lastIndex = this.cursor;
    }
  }

  private updateDetail(): void {
    const g = this.game;
    const inp = g.input;
    if (inp.pressed('b') || inp.pressed('start')) { g.audio.sfx('cancel'); this.detail = false; return; }
    if (inp.repeat('up') || inp.repeat('left')) this.step(-1);
    else if (inp.repeat('down') || inp.repeat('right')) this.step(1);
    else if (inp.pressed('a')) void playCry(g, this.entries[this.cursor]!.id);
    const hits = g.hits;
    hits.add('dex:back', BACK, { tap: () => { g.audio.sfx('cancel'); this.detail = false; } });
    for (const b of DETAIL_BTNS) {
      if (this.study && b.id === 'cry') continue;
      hits.add(`dex:${b.id}`, { x: b.x, y: DETAIL_BTN_Y, w: b.w, h: 36 }, {
        tap: () => {
          if (b.id === 'cry') void playCry(g, this.entries[this.cursor]!.id);
          else if (b.id === 'study') { this.study = !this.study; g.audio.sfx('cursor'); }
          else this.step(b.id === 'prev' ? -1 : 1);
        },
      });
    }
    if (this.study) hits.add('dex:map', MAP_BTN, { tap: () => this.openHabitatMap() });
    hits.dispatch(inp);
  }

  /** この 種族の 出る マップ（その 旅の 出現表から） */
  private habitat(sp: SpeciesData) {
    return habitatOf(sp.id, CAMPAIGNS[this.game.save.campaign].maps);
  }

  /** しらべの 段階が 1 から: 地図に すみかの 点を 出す */
  private openHabitatMap(): void {
    const g = this.game;
    const sp = this.entries[this.cursor]!;
    const lv = researchLevel(researchOf(g.save, sp.id));
    const entries = this.habitat(sp);
    const sketch = hasItem(g.save, NAGAME_SKETCH);
    if ((lv < RESEARCH_REVEAL.habitat && !sketch) || !entries.length) { g.audio.sfx('bump'); return; }
    g.audio.sfx('confirm');
    g.scenes.push(new MapScene(g, undefined, { name: sp.name, entries, detail: sketch }));
  }

  render(ctx: CanvasRenderingContext2D): void {
    // 背景（ふかい みどりの 本の いろ）
    ctx.fillStyle = '#2e6a6c';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#347476';
    for (let y = 0; y < H; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < W; x += 8) ctx.fillRect(x, y, 2, 2);
    if (this.detail) this.renderDetail(ctx);
    else this.renderList(ctx);
  }

  private renderList(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    drawWindow(ctx, 4, 4, W - 8, 40);
    f.draw(ctx, 'モンスターずかん', 20, 15, UI.text, UI.shadow);
    const counts = `みつけた ${this.count(this.seen)}　つかまえた ${this.count(this.caught)}`;
    f.drawRight(ctx, counts, W - 20, 15, UI.text, UI.shadow);

    // 左: えらんでいる種族の絵
    drawWindow(ctx, 4, 48, 236, 264);
    const sp = this.entries[this.cursor];
    const seen = this.isSeen(this.cursor);
    if (sp && seen) {
      this.drawSprite(ctx, sp, 42, 56, this.isCaught(this.cursor));
      f.drawCenter(ctx, sp.name, 122, 238, UI.text, UI.shadow);
    } else {
      ctx.fillStyle = UI.fillShade;
      ctx.fillRect(62, 76, 120, 120);
      f.drawScaled(ctx, '？', 106, 118, 2, UI.dim);
      f.drawCenter(ctx, '――――', 122, 238, UI.dim);
    }
    f.drawCenter(ctx, `No.${String(this.cursor + 1).padStart(3, '0')}`, 122, 216, UI.dim);
    if (sp && seen) {
      const tw = sp.types.reduce((a, t) => a + Math.max(64, f.measure(TYPE_NAMES[t]) + 16) + 6, -6);
      let tx = Math.round(122 - tw / 2);
      for (const t of sp.types) tx += drawTypeTag(ctx, g, t, tx, 266) + 6;
    }

    // 右: 一覧
    drawWindow(ctx, LIST.x, LIST.y, LIST.w, LIST.h);
    // ドラッグ中は ドット単位で ずらして描く（窓の中だけ）
    const first = Math.floor(this.scroller.pos / LIST.rowH);
    const off = Math.round(this.scroller.pos - first * LIST.rowH);
    ctx.save();
    ctx.beginPath();
    ctx.rect(LIST.x + 4, LIST.y + 6, LIST.w - 8, LIST.h - 12);
    ctx.clip();
    for (let k = 0; k <= LIST.rows; k++) {
      const i = first + k;
      if (i >= this.entries.length) break;
      const y = LIST.y + LIST.top + k * LIST.rowH + 6 - off;
      const s = this.entries[i];
      const known = this.isSeen(i);
      if (i === this.cursor) {
        ctx.fillStyle = '#dce8f8';
        ctx.fillRect(LIST.x + 8, y - 5, LIST.w - 16, LIST.rowH - 2);
        drawCursor(ctx, LIST.x + 12, y);
      }
      f.draw(ctx, `No.${String(i + 1).padStart(3, '0')}`, LIST.x + 28, y, known ? UI.text : UI.dim, known ? UI.shadow : undefined);
      if (this.isCaught(i)) capsuleMark(ctx, LIST.x + 92, y + 4);
      f.draw(ctx, known && s ? s.name : '――――', LIST.x + 116, y, known ? UI.text : UI.dim, known ? UI.shadow : undefined);
    }
    ctx.restore();

    // スクロールの棒
    const n = this.entries.length;
    button(ctx, g, '▲', BAR.x, BAR.y, BAR.w, BAR.btn, this.top > 0);
    button(ctx, g, '▼', BAR.x, BAR.y + BAR.h - BAR.btn, BAR.w, BAR.btn, this.top < n - LIST.rows);
    const ty = BAR.y + BAR.btn + 2;
    const th = BAR.h - BAR.btn * 2 - 4;
    ctx.fillStyle = '#1e4c4e';
    ctx.fillRect(BAR.x + 8, ty, 8, th);
    const kh = Math.max(12, Math.round((th * LIST.rows) / n));
    const ky = ty + Math.round(((th - kh) * this.scroller.pos) / Math.max(1, (n - LIST.rows) * LIST.rowH));
    ctx.fillStyle = '#f0e8c8';
    ctx.fillRect(BAR.x + 7, ky, 10, kh);

    // 下の段
    f.draw(ctx, '2かい タップ・A: くわしく　◁▷: 8ずつ', 12, BACK.y + 10, '#d8f0e8', '#183838');
    button(ctx, g, 'もどる', BACK.x, BACK.y, BACK.w, BACK.h);
  }

  private drawSprite(ctx: CanvasRenderingContext2D, sp: SpeciesData, x: number, y: number, caught: boolean): void {
    const img = monsterSprite(sp.id, 'front');
    const pic = caught ? img : silhouette(img);
    // 戦闘と同じ大きさ（1 ドット = 2px）で、種族どうしの大きさの差が分かるように。枠（幅 216・高さ 160）に入らない大物だけ縮める
    drawSpriteAt(ctx, pic, x + 80, y + 158, fitScale(pic, 216, 160));
  }

  private renderDetail(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    const sp = this.entries[this.cursor]!;
    const caught = this.isCaught(this.cursor);
    // 左: 絵と名前
    drawWindow(ctx, 4, 4, 240, 268);
    ctx.fillStyle = '#e4eee0';
    ctx.fillRect(14, 30, 220, 172);
    ctx.fillStyle = '#d0e0cc';
    ctx.fillRect(14, 170, 220, 32);
    this.drawSprite(ctx, sp, 44, 36, caught);
    f.draw(ctx, `No.${String(sp.num).padStart(3, '0')}`, 18, 12, UI.dim);
    if (caught) capsuleMark(ctx, 216, 15);
    const nw = f.measure(sp.name) * 2;
    if (nw <= 220) f.drawScaled(ctx, sp.name, Math.round(124 - nw / 2), 210, 2, UI.text, UI.shadow);
    else f.drawCenter(ctx, sp.name, 124, 222, UI.text, UI.shadow);

    // 右: 分類・タイプ・たかさ・おもさ・すみか
    drawWindow(ctx, 248, 4, W - 252, 268);
    const x = 268;
    f.draw(ctx, sp.dex.category, x, 18, UI.text, UI.shadow);
    let tx = x;
    for (const t of sp.types) tx += drawTypeTag(ctx, g, t, tx, 46) + 6;
    f.draw(ctx, 'たかさ', x, 80, UI.dim);
    f.drawRight(ctx, `${sp.dex.height.toFixed(1)}m`, x + 196, 80, UI.text, UI.shadow);
    f.draw(ctx, 'おもさ', x, 104, UI.dim);
    f.drawRight(ctx, `${sp.dex.weight.toFixed(1)}kg`, x + 196, 104, UI.text, UI.shadow);
    if (this.study) {
      drawWindow(ctx, 248, 4, W - 252, 268);
      this.renderStudy(ctx, sp);
    } else {
      f.draw(ctx, 'すみか', x, 136, UI.dim);
      const places = sp.habitat.map((h) => HABITAT_NAMES[h] ?? h).join('・') || 'ふめい';
      f.wrap(places, W - 252 - 40).slice(0, 2).forEach((line, i) => f.draw(ctx, line, x, 158 + i * 20, UI.text, UI.shadow));
      const ribs = ribbonsOf(g.save, sp.id);
      if (ribs.length) {
        f.draw(ctx, 'あかし', x, 200, UI.dim);
        let rx = x + 56;
        for (const id of ribs.slice(0, 6)) {
          const def = RIBBONS[id];
          ctx.fillStyle = def.color;
          ctx.fillRect(rx, 198, 42, 18);
          f.drawCenter(ctx, def.short, rx + 21, 199, '#ffffff');
          rx += 46;
        }
      }
    }
    for (const b of DETAIL_BTNS) {
      if (this.study && b.id === 'cry') continue;
      button(ctx, g, b.id === 'study' && this.study ? 'ずかん' : b.label, b.x, DETAIL_BTN_Y, b.w, 36);
    }

    // 下: 説明（つかまえた種族だけ）
    drawWindow(ctx, 4, 276, BACK.x - 8, 80);
    if (caught) {
      f.wrap(sp.dex.text, BACK.x - 48).slice(0, 3).forEach((line, i) => f.draw(ctx, line, 20, 286 + i * 22, UI.text, UI.shadow));
    } else {
      f.draw(ctx, 'つかまえると くわしい ことが わかる。', 20, 297, UI.dim);
    }
    button(ctx, g, 'もどる', BACK.x, BACK.y, BACK.w, BACK.h);
  }

  /**
   * しらべの ページ（docs/v2/FEATURES.md §9）: 段階（★）と 数。段階が すすむと
   * 1: 出る ばしょ（と 地図の 点）・2: 時間帯・3: 天気・4: もっている 道具 が わかる。
   */
  private renderStudy(ctx: CanvasRenderingContext2D, sp: SpeciesData): void {
    const g = this.game;
    const f = g.font;
    const r = researchOf(g.save, sp.id);
    const lv = researchLevel(r);
    const x = 268;
    f.draw(ctx, 'しらべ', x, 16, UI.dim);
    for (let i = 0; i < RESEARCH_MAX; i++) star(ctx, x + 60 + i * 20, 17, i < lv);
    const next = pointsToNext(r);
    f.drawRight(ctx, lv >= RESEARCH_MAX ? 'かんぺき！' : `つぎまで ${next}`, W - 24, 16, lv >= RESEARCH_MAX ? UI.accent : UI.dim);
    // 数（3 列）
    STUDY_ROWS.forEach(([k, label], i) => {
      const cx = x + (i % 3) * 122;
      const cy = 42 + Math.floor(i / 3) * 20;
      f.draw(ctx, label, cx, cy, UI.dim);
      f.drawRight(ctx, String(Math.min(999, r[k] ?? 0)), cx + 114, cy, UI.text, UI.shadow);
    });
    // 段階で わかる こと
    const entries = this.habitat(sp);
    const sum = habitatSummary(entries);
    const hidden = '？？？';
    let y = 110;
    const line = (label: string, text: string, open: boolean) => {
      f.draw(ctx, label, x, y, UI.dim);
      const t = open ? text : hidden;
      const ws = f.wrap(t, W - 252 - 40 - 88);
      ws.slice(0, 2).forEach((l, i) => f.draw(ctx, l, x + 88, y + i * 20, open ? UI.text : UI.dim, open ? UI.shadow : undefined));
      y += Math.min(2, Math.max(1, ws.length)) * 20 + 4;
    };
    const mapNames = [...new Set(entries.map((e) => (hasMap(e.map) ? getMapDef(e.map).name : e.map)))];
    const placeText = mapNames.length ? mapNames.slice(0, 3).join('・') + (mapNames.length > 3 ? ` ほか${mapNames.length - 3}` : '') : 'のやまでは みかけない';
    // ナガメの スケッチ（依頼 Q07）が あれば しらべの 段階 0 でも ばしょと ちずが わかる
    const sketch = hasItem(g.save, NAGAME_SKETCH);
    line('ばしょ', placeText, lv >= RESEARCH_REVEAL.habitat || sketch);
    const timeText = !entries.length ? 'ー' : sum.times === null || sum.times.length === 4 ? 'いつでも' : sum.times.map((t) => TIME_NAME[t]).join('・');
    line('じかん', timeText, lv >= RESEARCH_REVEAL.time);
    const weatherText = !entries.length ? 'ー' : sum.weathers.length ? `${sum.weathers.map((w) => WEATHER_NAME[w]).join('・')}に よく でる` : 'てんきに かかわらず';
    line('てんき', weatherText, lv >= RESEARCH_REVEAL.weather);
    const item = ITEMS[wildItemOf(sp)]?.name ?? 'ー';
    line('もちもの', `${item}を もつ ことが ある`, lv >= RESEARCH_REVEAL.items);
    // ちずで みる（段階 1 から）
    const can = (lv >= RESEARCH_REVEAL.habitat || sketch) && entries.length > 0;
    button(ctx, g, 'ちずで みる', MAP_BTN.x, MAP_BTN.y, MAP_BTN.w, MAP_BTN.h, can);
  }
}

/** しらべの ★（10×10） */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, on: boolean): void {
  const rows = ['....##....', '....##....', '...####...', '##########', '.########.', '..######..', '..######..', '.###..###.', '.##....##.', '##......##'];
  ctx.fillStyle = on ? '#f8c830' : '#a8b0b8';
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(x + i, y + j, 1, 1);
  });
}
