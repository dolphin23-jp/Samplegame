/**
 * つよさを みる（モンスターの くわしい情報）。3 ページ: すがた / のうりょく / わざ。
 * 左右（またはタブ）でページ、上下（または ▲▼）で手持ちの切りかえ、B（もどる）で閉じる。
 * 手持ち・バッグ・技を覚える画面で使う共通の部品（タイプの札・HP バーなど）もここに置く。
 */
import { eggStageText } from '../game/daycare';
import { Scene, type Game } from '../engine/scene';
import type { BitmapFont } from '../engine/font';
import { H, W } from '../engine/screen';
import { playCry } from '../audio/cry';
import { ABILITIES } from '../data/abilities';
import { spriteOf } from '../data/forms';
import { ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import { NATURE_BY_ID } from '../data/natures';
import type { MoveCategory, SpeciesData } from '../data/schema';
import { TYPE_COLORS, TYPE_NAMES, type TypeId } from '../data/types';
import {
  calcStats, displayName, EV_MAX, EV_TOTAL, expProgress, expToNext, isFainted, maxHp, maxPp, speciesOf, STAT_KEYS,
  type Monster,
} from '../game/monster';
import { drawSpriteAt, fitScale, monsterSprite } from '../game/sprites';
import { RIBBONS, ribbonsOf } from '../game/ribbons';
import { STAT_NAMES, STATUS_NAMES } from '../game/useItem';
import { drawCursor, drawWindow, hit, UI } from './window';

// ============================================================ 共通の部品

export interface Rect { x: number; y: number; w: number; h: number }

export function hitRect(tap: { x: number; y: number } | null, r: Rect): boolean {
  return hit(tap, r.x, r.y, r.w, r.h);
}

/** 角を落とした四角（ドット絵ふう）。r は角の段数（1 か 2） */
export function fillRound(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, r = 2): void {
  ctx.fillStyle = color;
  if (r >= 2) {
    ctx.fillRect(x + 2, y, w - 4, h);
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillRect(x, y + 2, w, h - 4);
  } else {
    ctx.fillRect(x + 1, y, w - 2, h);
    ctx.fillRect(x, y + 1, w, h - 2);
  }
}

/** 札の高さ */
export const BADGE_H = 20;
/** タイプの札の幅（いちばん長い「フェアリー」が入る） */
export const TYPE_BADGE_W = 88;

/** 色つきの札（タイプ・状態異常・分類など） */
export function drawBadge(ctx: CanvasRenderingContext2D, font: BitmapFont, text: string, x: number, y: number, w: number, color: string): void {
  fillRound(ctx, x, y, w, BADGE_H, '#303040', 2);
  fillRound(ctx, x + 1, y + 1, w - 2, BADGE_H - 2, color, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fillRect(x + 3, y + 2, w - 6, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(x + 3, y + BADGE_H - 4, w - 6, 2);
  font.drawCenter(ctx, text, x + w / 2, y + 2, '#f8f8f8', 'rgba(24,24,40,0.6)');
}

export function drawTypeBadge(ctx: CanvasRenderingContext2D, font: BitmapFont, type: TypeId, x: number, y: number, w = TYPE_BADGE_W): void {
  drawBadge(ctx, font, TYPE_NAMES[type] ?? '？？？', x, y, w, TYPE_COLORS[type] ?? '#888888');
}

export const STATUS_COLORS: Record<string, string> = {
  psn: '#a050b8', tox: '#7838a0', brn: '#e06030', par: '#c8a018', slp: '#8088a0', frz: '#48a8d0', fnt: '#c03838',
};

/** 状態異常の札（ひんしも）。何も無ければ描かずに 0 を返す。描いた幅を返す */
export function drawStatusBadge(ctx: CanvasRenderingContext2D, font: BitmapFont, m: Monster, x: number, y: number): number {
  const key = isFainted(m) ? 'fnt' : m.status;
  if (!key) return 0;
  const text = key === 'fnt' ? 'ひんし' : STATUS_NAMES[key];
  const w = font.measure(text) + 12;
  drawBadge(ctx, font, text, x, y, w, STATUS_COLORS[key]);
  return w;
}

export const CAT_NAMES: Record<MoveCategory, string> = { phys: 'ぶつり', spec: 'とくしゅ', status: 'へんか' };
export const CAT_COLORS: Record<MoveCategory, string> = { phys: '#d86838', spec: '#5078d8', status: '#9090a0' };

/** HP の割合ごとの色（緑 > 50%、黄 > 20%、赤） */
export function hpColor(ratio: number): string {
  return ratio > 0.5 ? '#40c060' : ratio > 0.2 ? '#f0c030' : '#f05038';
}

/** ふちどり付きの横バー（中身の色と割合） */
export function drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ratio: number, color: string): void {
  ctx.fillStyle = '#383848';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#f0f0e8';
  ctx.fillRect(x, y, w, h);
  const fw = Math.round(w * Math.max(0, Math.min(1, ratio)));
  if (fw <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(x, y, fw, Math.max(1, Math.floor(h / 3)));
}

/** 「HP」の文字＋HP バー。y はバーの上端（バーの高さ 8） */
export function drawHpBar(ctx: CanvasRenderingContext2D, font: BitmapFont, x: number, y: number, w: number, hp: number, max: number): void {
  font.draw(ctx, 'HP', x, y - 5, '#d86020', UI.shadow);
  const r = max > 0 ? hp / max : 0;
  drawBar(ctx, x + 24, y, w - 24, 8, r, hpColor(r));
}

/** 押せるボタン（タップ用。高さ 24 以上で使う） */
export function drawButton(ctx: CanvasRenderingContext2D, font: BitmapFont, label: string, r: Rect, hot = false): void {
  fillRound(ctx, r.x, r.y, r.w, r.h, UI.frameOuter, 2);
  fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, hot ? '#f8d878' : UI.frameLight, 1);
  ctx.fillStyle = hot ? '#fff4c8' : UI.fill;
  ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, r.h - 7);
  font.drawCenter(ctx, label, r.x + r.w / 2, r.y + Math.round((r.h - 18) / 2), UI.text, UI.shadow);
}

/** 種族 id から種族データ（無ければ null） */
export function speciesById(id: string): SpeciesData | null {
  try {
    return speciesOf({ species: id } as Monster);
  } catch {
    return null;
  }
}

/** モンスターの絵（正面）を、size ドットの四角に収まるように描く。cx は中央、bottom は下端。
 * 原寸より大きくはしない（小さい種族は小さいまま。枠に入らない大きい種族だけ縮める） */
export function drawMonSprite(ctx: CanvasRenderingContext2D, species: string, shiny: boolean, cx: number, bottom: number,
  size: number, alpha = 1): void {
  const img = monsterSprite(species, 'front', shiny);
  const prevA = ctx.globalAlpha;
  ctx.globalAlpha = prevA * alpha;
  drawSpriteAt(ctx, img, cx, bottom, fitScale(img, size, size));
  ctx.globalAlpha = prevA;
}

/** 性格の効果（「とくこう↑ こうげき↓」）。補正なしは null */
export function natureEffect(natureId: string): { up: string; down: string } | null {
  const n = NATURE_BY_ID[natureId];
  if (!n || !n.up || !n.down) return null;
  return { up: `${STAT_NAMES[n.up]}↑`, down: `${STAT_NAMES[n.down]}↓` };
}

export const UP_COLOR = '#d84838';
export const DOWN_COLOR = '#3868d0';

/** メニュー画面の背景（ななめの しま模様が ゆっくり流れる） */
export function drawMenuBg(ctx: CanvasRenderingContext2D, frame: number, top = '#90b0e0', bottom = '#d0ddf4'): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  const off = Math.floor(frame / 3) % 32;
  for (let x = -H - 32 + off; x < W; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.lineTo(x + 14, H);
    ctx.lineTo(x + 14 + H, 0);
    ctx.lineTo(x + H, 0);
    ctx.closePath();
    ctx.fill();
  }
}

/** 文節（スペース）の きれめで 折り返す。1つの 文節が 長すぎるときだけ 文字で 折る */
export function wrapText(font: BitmapFont, text: string, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      if (!word) continue;
      const next = line ? `${line} ${word}` : word;
      if (font.measure(next) <= width) {
        line = next;
        continue;
      }
      if (line) out.push(line);
      if (font.measure(word) <= width) {
        line = word;
        continue;
      }
      const parts = font.wrap(word, width);
      line = parts.pop() ?? '';
      out.push(...parts);
    }
    out.push(line);
  }
  return out;
}

/**
 * 技の くわしい情報（タイプ・分類・いりょく・めいちゅう・PP・説明）を描く。
 * lines は説明の最大行数。描いた高さを返す。
 */
export function drawMoveDetail(ctx: CanvasRenderingContext2D, font: BitmapFont, moveId: string, x: number, y: number, w: number,
  lines = 3, pp?: { cur: number; max: number }): number {
  const mv = MOVES[moveId];
  if (!mv) return 0;
  drawTypeBadge(ctx, font, mv.type, x, y);
  drawBadge(ctx, font, CAT_NAMES[mv.cat], x + TYPE_BADGE_W + 6, y, 72, CAT_COLORS[mv.cat]);
  const ppText = pp ? `${pp.cur}/${pp.max}` : `${mv.pp}`;
  font.draw(ctx, 'PP', x + TYPE_BADGE_W + 90, y + 2, '#5868a8', UI.shadow);
  font.draw(ctx, ppText, x + TYPE_BADGE_W + 112, y + 2, UI.text, UI.shadow);
  const y2 = y + 26;
  font.draw(ctx, 'いりょく', x, y2, '#5868a8', UI.shadow);
  font.draw(ctx, mv.power > 0 ? String(mv.power) : '---', x + 70, y2, UI.text, UI.shadow);
  font.draw(ctx, 'めいちゅう', x + 120, y2, '#5868a8', UI.shadow);
  font.draw(ctx, mv.acc > 0 ? String(mv.acc) : '---', x + 206, y2, UI.text, UI.shadow);
  const desc = wrapText(font, mv.desc, w).slice(0, lines);
  desc.forEach((line, i) => font.draw(ctx, line, x, y2 + 26 + i * 22, UI.text, UI.shadow));
  return 26 + 26 + desc.length * 22;
}

// ============================================================ つよさを みる

const TABS = ['すがた', 'のうりょく', 'わざ'];
const LEFT: Rect = { x: 6, y: 6, w: 224, h: 348 };
const PAGE: Rect = { x: 236, y: 42, w: 398, h: 312 };
const BTN_UP: Rect = { x: 16, y: 306, w: 56, h: 38 };
const BTN_DOWN: Rect = { x: 78, y: 306, w: 56, h: 38 };
const BTN_BACK: Rect = { x: 140, y: 306, w: 80, h: 38 };
const SPRITE_AREA: Rect = { x: 38, y: 40, w: 160, h: 160 };
/** わざのページの「わざを おもいだす」（手持ちの画面から 開いたとき） */
const BTN_RELEARN: Rect = { x: PAGE.x + PAGE.w - 16 - 190, y: PAGE.y + PAGE.h - 50, w: 190, h: 38 };
const LABEL = '#5868a8';
/** ページの中の文字の左端と、値の左端 */
const X0 = PAGE.x + 16;
const X1 = PAGE.x + 112;
const XR = PAGE.x + PAGE.w - 16;

function tabRect(i: number): Rect {
  return { x: PAGE.x + i * 134, y: 6, w: 130, h: 32 };
}

function moveRow(k: number): Rect {
  return { x: PAGE.x + 8, y: PAGE.y + 10 + k * 40, w: PAGE.w - 16, h: 36 };
}

/** つよさの画面から わざを おもいださせる（手持ちの画面が わたす。たたかいの中では わたさない） */
export interface SummaryRelearn {
  count: (m: Monster) => number;
  open: (index: number) => void;
}

export class SummaryScene extends Scene {
  private page = 0;
  /** わざのページで選んでいる技（-1 = 選んでいない） */
  private moveSel = -1;
  private t = 0;

  constructor(game: Game, private party: Monster[], private index: number, private onClose?: () => void,
    private relearn?: SummaryRelearn) {
    super(game);
    this.index = Math.max(0, Math.min(party.length - 1, index));
  }

  private get mon(): Monster | undefined {
    return this.party[this.index];
  }

  enter(): void {
    this.cry();
  }

  private cry(): void {
    const m = this.mon;
    if (m && !m.egg) void playCry(this.game, m.species, isFainted(m) ? 0.75 : 1);
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.onClose?.();
  }

  private setPage(p: number): void {
    if (p === this.page) return;
    this.page = p;
    this.moveSel = -1;
    this.game.audio.sfx('cursor');
  }

  private switchMon(d: number): void {
    const n = this.party.length;
    if (n < 2) return;
    this.index = (this.index + d + n) % n;
    this.moveSel = -1;
    this.game.audio.sfx('cursor');
    this.cry();
  }

  /** わざのページで「わざを おもいだす」を出すか */
  private canRelearn(m: Monster): boolean {
    return this.page === 2 && this.moveSel < 0 && !!this.relearn && this.relearn.count(m) > 0;
  }

  update(): void {
    this.t++;
    const inp = this.game.input;
    const m = this.mon;
    if (!m) { this.close(); return; }
    if (inp.pressed('b')) {
      if (this.moveSel >= 0) { this.moveSel = -1; this.game.audio.sfx('cancel'); } else this.close();
      return;
    }
    if (this.touch(m)) return;
    // タマゴは ページを かえない（ようすの ページ だけ）
    if (m.egg) {
      if (inp.repeat('up')) this.switchMon(-1);
      else if (inp.repeat('down')) this.switchMon(1);
      return;
    }
    if (inp.repeat('left')) { this.setPage((this.page + TABS.length - 1) % TABS.length); return; }
    if (inp.repeat('right')) { this.setPage((this.page + 1) % TABS.length); return; }
    if (this.page === 2) {
      const n = m.moves.length;
      if (inp.pressed('select') && this.canRelearn(m)) { this.game.audio.sfx('confirm'); this.relearn!.open(this.index); return; }
      if (this.moveSel >= 0 && n > 0) {
        const prev = this.moveSel;
        if (inp.repeat('up')) this.moveSel = (this.moveSel + n - 1) % n;
        if (inp.repeat('down')) this.moveSel = (this.moveSel + 1) % n;
        if (prev !== this.moveSel) this.game.audio.sfx('cursor');
        return;
      }
      if (inp.pressed('a') && n > 0) { this.moveSel = 0; this.game.audio.sfx('confirm'); return; }
    }
    if (inp.repeat('up')) this.switchMon(-1);
    else if (inp.repeat('down')) this.switchMon(1);
  }

  /** タップ（タブ・▲▼・もどる・絵・わざの行・おもいだす）。何かしたら true */
  private touch(m: Monster): boolean {
    const hits = this.game.hits;
    let used = false;
    const act = (fn: () => void) => () => { fn(); used = true; };
    hits.add('sum:back', BTN_BACK, { tap: act(() => this.close()) });
    hits.add('sum:up', BTN_UP, { tap: act(() => this.switchMon(-1)) });
    hits.add('sum:down', BTN_DOWN, { tap: act(() => this.switchMon(1)) });
    hits.add('sum:sprite', SPRITE_AREA, { tap: act(() => this.cry()), highlight: false });
    if (!m.egg) for (let i = 0; i < TABS.length; i++) hits.add(`sum:tab:${i}`, tabRect(i), { tap: act(() => this.setPage(i)) });
    if (this.page === 2 && !m.egg) {
      for (let k = 0; k < m.moves.length; k++) {
        hits.add(`sum:move:${k}`, moveRow(k), {
          tap: act(() => { this.moveSel = this.moveSel === k ? -1 : k; this.game.audio.sfx('cursor'); }),
        });
      }
      if (this.canRelearn(m)) {
        hits.add('sum:relearn', BTN_RELEARN, { tap: act(() => { this.game.audio.sfx('confirm'); this.relearn!.open(this.index); }) });
      }
    }
    hits.dispatch(this.game.input);
    return used;
  }

  // ------------------------------------------------------------ 描画
  render(ctx: CanvasRenderingContext2D): void {
    drawMenuBg(ctx, this.game.frame, '#88b8d8', '#d4e8f0');
    const m = this.mon;
    if (!m) return;
    if (m.egg) { this.drawEgg(ctx, m); return; }
    this.drawLeft(ctx, m);
    this.drawTabs(ctx);
    drawWindow(ctx, PAGE.x, PAGE.y, PAGE.w, PAGE.h);
    if (this.page === 0) this.drawInfo(ctx, m);
    else if (this.page === 1) this.drawStats(ctx, m);
    else this.drawMoves(ctx, m);
  }

  private drawLeft(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    const { x, y, w } = LEFT;
    drawWindow(ctx, x, y, w, LEFT.h);
    const name = displayName(m);
    f.draw(ctx, name, x + 16, y + 12, UI.text, UI.shadow);
    if (m.shiny) f.draw(ctx, '★', x + 20 + f.measure(name), y + 12, '#e0a020', UI.shadow);
    f.drawRight(ctx, `Lv${m.level}`, x + w - 16, y + 12, UI.text, UI.shadow);
    // 絵（ひんしは うすく）
    const bob = this.t % 60 < 30 ? 0 : 1;
    drawMonSprite(ctx, spriteOf(m), m.shiny, SPRITE_AREA.x + SPRITE_AREA.w / 2, SPRITE_AREA.y + SPRITE_AREA.h + bob, 160, isFainted(m) ? 0.5 : 1);
    // 手持ちの何番目か
    const n = this.party.length;
    if (n > 1) {
      const dx = 16;
      const sx = Math.round(x + w / 2 - ((n - 1) * dx) / 2);
      for (let i = 0; i < n; i++) {
        fillRound(ctx, sx + i * dx - 4, y + 200, 9, 9, i === this.index ? UI.accent : UI.dim, 1);
      }
    }
    // タイプ
    const types = speciesOf(m).types;
    const tw = TYPE_BADGE_W;
    const tx = types.length === 2 ? x + w / 2 - tw - 3 : x + w / 2 - tw / 2;
    types.forEach((t, i) => drawTypeBadge(ctx, f, t, Math.round(tx + i * (tw + 6)), y + 214));
    // HP
    const max = maxHp(m);
    drawHpBar(ctx, f, x + 16, y + 248, w - 32, m.hp, max);
    drawStatusBadge(ctx, f, m, x + 16, y + 262);
    f.drawRight(ctx, `${m.hp}/${max}`, x + w - 16, y + 264, UI.text, UI.shadow);
    // ボタン
    const many = n > 1;
    drawButton(ctx, f, '▲', BTN_UP, false);
    drawButton(ctx, f, '▼', BTN_DOWN, false);
    if (!many) {
      ctx.fillStyle = 'rgba(248,248,240,0.6)';
      ctx.fillRect(BTN_UP.x, BTN_UP.y, BTN_DOWN.x + BTN_DOWN.w - BTN_UP.x, BTN_UP.h);
    }
    drawButton(ctx, f, 'もどる', BTN_BACK, false);
  }

  /** タマゴ: 絵と、かえるまでの ようす（能力・わざは 見せない。docs/v2/FEATURES.md §7） */
  private drawEgg(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    const { x, y, w } = LEFT;
    drawWindow(ctx, x, y, w, LEFT.h);
    f.draw(ctx, 'タマゴ', x + 16, y + 12, UI.text, UI.shadow);
    const bob = this.t % 60 < 30 ? 0 : 1;
    drawMonSprite(ctx, spriteOf(m), false, SPRITE_AREA.x + SPRITE_AREA.w / 2, SPRITE_AREA.y + SPRITE_AREA.h + bob, 160);
    drawButton(ctx, f, '▲', BTN_UP, false);
    drawButton(ctx, f, '▼', BTN_DOWN, false);
    drawButton(ctx, f, 'もどる', BTN_BACK, false);
    drawWindow(ctx, PAGE.x, PAGE.y, PAGE.w, PAGE.h);
    f.draw(ctx, 'タマゴの ようす', X0, PAGE.y + 12, LABEL, UI.shadow);
    wrapText(f, eggStageText(m), XR - X0).forEach((line, i) => f.draw(ctx, line, X0, PAGE.y + 44 + i * 24, UI.text, UI.shadow));
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(X0, PAGE.y + 160, XR - X0, 1);
    wrapText(f, 'てもちに いれて あるくと そのうち うまれる。 あたたかい からだの なかまが いると はやく うまれるよ。', XR - X0)
      .forEach((line, i) => f.draw(ctx, line, X0, PAGE.y + 172 + i * 24, UI.dim));
  }

  private drawTabs(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    TABS.forEach((label, i) => {
      const r = tabRect(i);
      const on = i === this.page;
      fillRound(ctx, r.x, r.y, r.w, r.h + (on ? 6 : 0), UI.frameOuter, 2);
      fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4 + (on ? 6 : 0), on ? UI.fill : UI.frameInner, 1);
      f.drawCenter(ctx, label, r.x + r.w / 2, r.y + 7, on ? UI.text : UI.textLight, on ? UI.shadow : UI.frameOuter);
    });
  }

  /** 1 ページ目: すがた（図鑑番号・おや・持ち物・性格・特性・経験値・であい） */
  private drawInfo(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    const s = speciesOf(m);
    const label = (text: string, y: number) => f.draw(ctx, text, X0, y, LABEL, UI.shadow);
    label(`No.${String(s.num).padStart(3, '0')}`, PAGE.y + 12);
    f.draw(ctx, s.name, X1, PAGE.y + 12, UI.text, UI.shadow);
    label('おや', PAGE.y + 38);
    f.draw(ctx, this.game.save.name, X1, PAGE.y + 38, UI.text, UI.shadow);
    label('もちもの', PAGE.y + 64);
    f.draw(ctx, m.item ? ITEMS[m.item]?.name ?? '？？？' : 'なし', X1, PAGE.y + 64, m.item ? UI.text : UI.dim, UI.shadow);
    // 性格（上がる能力は赤、下がる能力は青）
    label('せいかく', PAGE.y + 90);
    const nat = NATURE_BY_ID[m.nature];
    const natName = nat?.name ?? m.nature;
    f.draw(ctx, natName, X1, PAGE.y + 90, UI.text, UI.shadow);
    const eff = natureEffect(m.nature);
    let nx = X1 + f.measure(natName) + 12;
    if (eff) {
      f.draw(ctx, eff.up, nx, PAGE.y + 90, UP_COLOR, UI.shadow);
      nx += f.measure(eff.up) + 8;
      f.draw(ctx, eff.down, nx, PAGE.y + 90, DOWN_COLOR, UI.shadow);
    } else {
      f.draw(ctx, 'ほせい なし', nx, PAGE.y + 90, UI.dim, UI.shadow);
    }
    // 特性
    label('とくせい', PAGE.y + 116);
    const ab = ABILITIES[m.ability];
    f.draw(ctx, ab?.name ?? m.ability, X1, PAGE.y + 116, UI.text, UI.shadow);
    wrapText(f, ab?.desc ?? '', XR - X0 - 16).slice(0, 2).forEach((line, i) => {
      f.draw(ctx, line, X0 + 16, PAGE.y + 140 + i * 22, UI.text, UI.shadow);
    });
    // 経験値
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(X0, PAGE.y + 186, XR - X0, 1);
    label('けいけんち', PAGE.y + 194);
    f.drawRight(ctx, String(m.exp), XR, PAGE.y + 194, UI.text, UI.shadow);
    label('つぎの レベルまで', PAGE.y + 218);
    f.drawRight(ctx, String(expToNext(m)), XR, PAGE.y + 218, UI.text, UI.shadow);
    f.draw(ctx, 'EXP', X0, PAGE.y + 240, '#3878c8', UI.shadow);
    drawBar(ctx, X0 + 32, PAGE.y + 245, XR - X0 - 32, 6, expProgress(m), '#48a0f0');
    // であい＋しゅぞくリボン
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(X0, PAGE.y + 262, XR - X0, 1);
    f.draw(ctx, `Lv${m.metLevel}で なかまに なった。`, X0, PAGE.y + 270, UI.text, UI.shadow);
    const ribs = ribbonsOf(this.game.save, m.species);
    if (ribs.length) {
      let rx = XR - Math.min(4, ribs.length) * 44;
      for (const id of ribs.slice(0, 4)) {
        const def = RIBBONS[id];
        drawBadge(ctx, f, def.short, rx, PAGE.y + 269, 40, def.color);
        rx += 44;
      }
    }
  }

  /** 2 ページ目: のうりょく（能力値と どりょくち） */
  private drawStats(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    const st = calcStats(m);
    const nat = NATURE_BY_ID[m.nature];
    const evX = X0 + 196;
    const evW = 112;
    f.draw(ctx, 'のうりょく', X0, PAGE.y + 12, LABEL, UI.shadow);
    f.draw(ctx, 'どりょくち', evX, PAGE.y + 12, LABEL, UI.shadow);
    STAT_KEYS.forEach((k, i) => {
      const y = PAGE.y + 40 + i * 28;
      if (i % 2 === 0) { ctx.fillStyle = 'rgba(104,120,184,0.08)'; ctx.fillRect(X0 - 6, y - 4, XR - X0 + 12, 26); }
      const up = nat?.up === k;
      const down = nat?.down === k;
      const color = up ? UP_COLOR : down ? DOWN_COLOR : UI.text;
      f.draw(ctx, STAT_NAMES[k], X0, y, color, UI.shadow);
      if (up || down) f.draw(ctx, up ? '↑' : '↓', X0 + 68, y, color, UI.shadow);
      if (m.ivZero?.[k]) f.draw(ctx, '0', X0 + 84, y, '#9048b0', UI.shadow);
      f.drawRight(ctx, k === 'hp' ? `${m.hp}/${st.hp}` : String(st[k]), evX - 14, y, UI.text, UI.shadow);
      const ev = m.evs[k] ?? 0;
      drawBar(ctx, evX, y + 5, evW, 7, ev / EV_MAX, ev >= EV_MAX ? '#f0a030' : '#58b0e8');
      f.drawRight(ctx, String(ev), XR, y, UI.text, UI.shadow);
    });
    const total = STAT_KEYS.reduce((a, k) => a + (m.evs[k] ?? 0), 0);
    const ty = PAGE.y + 40 + 6 * 28 + 6;
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(X0, ty - 6, XR - X0, 1);
    f.draw(ctx, 'どりょくち ごうけい', X0, ty, LABEL, UI.shadow);
    f.drawRight(ctx, `${total}/${EV_TOTAL}`, XR, ty, total >= EV_TOTAL ? '#e08020' : UI.text, UI.shadow);
    // 性格の補正
    const eff = natureEffect(m.nature);
    const ny = ty + 30;
    f.draw(ctx, 'せいかく', X0, ny, LABEL, UI.shadow);
    f.draw(ctx, nat?.name ?? m.nature, X1 - 16, ny, UI.text, UI.shadow);
    let nx = X1 - 16 + f.measure(nat?.name ?? m.nature) + 12;
    if (eff) {
      f.draw(ctx, eff.up, nx, ny, UP_COLOR, UI.shadow);
      nx += f.measure(eff.up) + 8;
      f.draw(ctx, eff.down, nx, ny, DOWN_COLOR, UI.shadow);
    } else f.draw(ctx, 'ほせい なし', nx, ny, UI.dim, UI.shadow);
  }

  /** 3 ページ目: わざ（タイプ・PP。選ぶと くわしい説明） */
  private drawMoves(ctx: CanvasRenderingContext2D, m: Monster): void {
    const f = this.game.font;
    for (let k = 0; k < 4; k++) {
      const r = moveRow(k);
      const slot = m.moves[k];
      if (k === this.moveSel) {
        fillRound(ctx, r.x, r.y, r.w, r.h, '#f8e0a0', 2);
        fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, '#fff6d8', 1);
        drawCursor(ctx, r.x + 2, r.y + 10, UI.accent);
      }
      if (!slot) {
        f.draw(ctx, '－', X0 + 96, r.y + 10, UI.dim, UI.shadow);
        continue;
      }
      const mv = MOVES[slot.id];
      if (mv) drawTypeBadge(ctx, f, mv.type, X0, r.y + 8);
      f.draw(ctx, mv?.name ?? slot.id, X0 + 96, r.y + 10, UI.text, UI.shadow);
      const max = maxPp(slot);
      const ppColor = slot.pp === 0 ? '#e04030' : slot.pp <= max / 4 ? '#e08020' : UI.text;
      f.draw(ctx, 'PP', XR - 72, r.y + 10, LABEL, UI.shadow);
      f.drawRight(ctx, `${slot.pp}/${max}`, XR, r.y + 10, ppColor, UI.shadow);
    }
    const dy = PAGE.y + 172;
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(X0, dy - 4, XR - X0, 1);
    const sel = this.moveSel >= 0 ? m.moves[this.moveSel] : undefined;
    if (sel) {
      drawMoveDetail(ctx, f, sel.id, X0, dy + 4, XR - X0, 3, { cur: sel.pp, max: maxPp(sel) });
    } else {
      f.draw(ctx, 'わざを えらぶと せつめいが でます。', X0, dy + 12, UI.dim, UI.shadow);
      f.draw(ctx, '（タップ か Aボタン）', X0, dy + 38, UI.dim, UI.shadow);
      if (this.canRelearn(m)) drawButton(ctx, f, 'わざを おもいだす', BTN_RELEARN, false);
    }
  }
}
