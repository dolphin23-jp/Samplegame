/**
 * わざの おもいだし（おだいは いらない）。てもちから 1 匹えらび、レベルで覚える技のうち
 * いまのレベルまでに覚えられて、いま覚えていない技を えらぶ。覚えさせるのは LearnMoveScene。
 */
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import { learnsetOf } from '../data/learnsets';
import { MOVES } from '../data/moves';
import { displayName, maxPp, speciesOf, type Monster } from '../game/monster';
import { LearnMoveScene } from './learnMove';
import { MessageBox, MessageScene, MSG_BOX } from './message';
import { drawMonIcon, drawHpBar } from './box';
import { drawTypeTag } from './dex';
import { drawCursor, drawWindow, hit, ROW_H, UI } from './window';

const PICK_WIN = { x: 112, y: 8, w: 416, h: 268 };
const PICK_ROW = 34;
const INFO_WIN = { x: 4, y: 8, w: 224, h: 268 };
const MOVE_WIN = { x: 232, y: 8, w: W - 236, h: 268 };
const MOVE_TOP = 20;
const PAGER_W = 92;
const CAT_NAMES = { phys: 'ぶつり', spec: 'とくしゅ', status: 'へんか' } as const;

/** おもいだせる技（覚える順。いま覚えている技と、データに無い技は のぞく） */
export function relearnableMoves(m: Monster): string[] {
  const known = new Set(m.moves.map((x) => x.id));
  const out: string[] = [];
  for (const [lv, id] of learnsetOf(speciesOf(m))) {
    if (lv > m.level || known.has(id) || out.includes(id) || !MOVES[id]) continue;
    out.push(id);
  }
  return out;
}

function button(ctx: CanvasRenderingContext2D, game: Game, label: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = UI.fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = UI.fillShade;
  ctx.fillRect(x + 2, y + h - 5, w - 4, 3);
  game.font.drawCenter(ctx, label, x + w / 2, y + Math.round((h - 18) / 2), UI.text, UI.shadow);
}

export class RelearnScene extends Scene {
  private msg: MessageBox;
  private state: 'pick' | 'moves' = 'pick';
  private cursor = 0;
  private mon: Monster | null = null;
  private moves: string[] = [];
  private mcursor = 0;
  private mtop = 0;

  constructor(game: Game, private onClose?: () => void) {
    super(game);
    this.overlay = true;
    this.msg = new MessageBox(game);
    this.msg.show('わざを おもいださせて あげよう。\nだれの わざを おもいださせる？', true);
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.onClose?.();
  }

  private backToPick(text = 'だれの わざを おもいださせる？'): void {
    this.state = 'pick';
    this.mon = null;
    this.msg.show(text, true);
  }

  private choose(i: number): void {
    const g = this.game;
    const m = g.save.party[i];
    if (!m) { this.close(); return; }
    g.audio.sfx('confirm');
    const list = relearnableMoves(m);
    if (!list.length) {
      g.scenes.push(new MessageScene(g, `${displayName(m)}は\nおもいだせる わざが ないようだ。`));
      return;
    }
    this.mon = m;
    this.moves = list;
    this.state = 'moves';
    this.mcursor = 0;
    this.mtop = 0;
  }

  private learn(moveId: string): void {
    const g = this.game;
    const m = this.mon!;
    g.audio.sfx('confirm');
    g.scenes.push(new LearnMoveScene(g, m, moveId, () => {
      // 覚えた（または やめた）あと: 一覧を作りなおす
      this.moves = relearnableMoves(m);
      if (!this.moves.length) { this.backToPick('ほかに だれかの わざを おもいださせる？'); return; }
      this.mcursor = Math.min(this.mcursor, this.moves.length);
    }));
  }

  // ------------------------------------------------------------ 入力
  update(): void {
    this.msg.update();
    if (this.state === 'pick') this.updatePick();
    else this.updateMoves();
  }

  private updatePick(): void {
    const g = this.game;
    const inp = g.input;
    // 問いかけの文が 出きるまでは 選ばせない（文を とばす A で 選んでしまわないように）
    if (!this.msg.done) return;
    const n = g.save.party.length + 1; // さいごに「やめる」
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('b')) { this.close(); return; }
    let chosen = inp.pressed('a') ? this.cursor : -1;
    const tap = inp.tap;
    if (tap) {
      for (let i = 0; i < n; i++) {
        if (hit(tap, PICK_WIN.x + 6, PICK_WIN.y + 8 + i * PICK_ROW, PICK_WIN.w - 12, PICK_ROW)) { this.cursor = i; chosen = i; }
      }
      if (chosen < 0 && !hit(tap, PICK_WIN.x, PICK_WIN.y, PICK_WIN.w, PICK_WIN.h) && !hit(tap, MSG_BOX.x, MSG_BOX.y, MSG_BOX.w, MSG_BOX.h)) {
        this.close();
        return;
      }
    }
    if (chosen >= 0) this.choose(chosen);
  }

  private visibleMoves(): number {
    const all = Math.floor((MOVE_WIN.h - MOVE_TOP - 8) / ROW_H);
    return this.moves.length + 1 > all ? all - 1 : all;
  }

  private updateMoves(): void {
    const g = this.game;
    const inp = g.input;
    const n = this.moves.length + 1; // さいごに「やめる」
    const vis = this.visibleMoves();
    const prev = this.mcursor;
    if (inp.repeat('down')) this.mcursor = (this.mcursor + 1) % n;
    if (inp.repeat('up')) this.mcursor = (this.mcursor + n - 1) % n;
    if (inp.repeat('right')) this.mcursor = Math.min(n - 1, this.mcursor + vis);
    if (inp.repeat('left')) this.mcursor = Math.max(0, this.mcursor - vis);
    if (prev !== this.mcursor) g.audio.sfx('cursor');
    if (inp.pressed('b')) { g.audio.sfx('cancel'); this.backToPick(); return; }
    let chosen = inp.pressed('a') ? this.mcursor : -1;
    const tap = inp.tap;
    if (tap) {
      for (let k = 0; k < vis && this.mtop + k < n; k++) {
        if (hit(tap, MOVE_WIN.x + 6, MOVE_WIN.y + MOVE_TOP - 4 + k * ROW_H, MOVE_WIN.w - 12, ROW_H)) { this.mcursor = this.mtop + k; chosen = this.mcursor; }
      }
      if (n > vis) {
        const py = MOVE_WIN.y + MOVE_TOP + vis * ROW_H - 2;
        const right = MOVE_WIN.x + MOVE_WIN.w - 12;
        if (hit(tap, right - PAGER_W * 2 - 6, py, PAGER_W, ROW_H)) { this.mcursor = Math.max(0, this.mtop - vis); g.audio.sfx('cursor'); }
        if (hit(tap, right - PAGER_W, py, PAGER_W, ROW_H)) { this.mcursor = Math.min(n - 1, this.mtop + vis); g.audio.sfx('cursor'); }
      }
      if (chosen < 0 && !hit(tap, 0, 0, W, MSG_BOX.y)) { g.audio.sfx('cancel'); this.backToPick(); return; }
    }
    if (this.mcursor < this.mtop) this.mtop = this.mcursor;
    if (this.mcursor >= this.mtop + vis) this.mtop = this.mcursor - vis + 1;
    if (chosen < 0) return;
    if (chosen >= this.moves.length) { g.audio.sfx('cancel'); this.backToPick(); return; }
    this.learn(this.moves[chosen]);
  }

  // ------------------------------------------------------------ 描画
  render(ctx: CanvasRenderingContext2D): void {
    if (this.state === 'pick') {
      this.renderPick(ctx);
      this.msg.render(ctx);
    } else {
      this.renderMoves(ctx);
    }
  }

  private renderPick(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    const party = g.save.party;
    const { x, y, w, h } = PICK_WIN;
    drawWindow(ctx, x, y, w, h);
    for (let i = 0; i <= party.length; i++) {
      const ry = y + 8 + i * PICK_ROW;
      const ty = ry + 9;
      if (i === this.cursor) {
        ctx.fillStyle = '#e4ecf8';
        ctx.fillRect(x + 8, ry + 1, w - 16, PICK_ROW - 2);
        drawCursor(ctx, x + 14, ty);
      }
      const m = party[i];
      if (!m) { f.draw(ctx, 'やめる', x + 34, ty, UI.text, UI.shadow); continue; }
      drawMonIcon(ctx, m, x + 46, ry + PICK_ROW / 2, 28);
      f.draw(ctx, displayName(m), x + 68, ty, UI.text, UI.shadow);
      f.draw(ctx, `Lv${m.level}`, x + 172, ty, UI.text, UI.shadow);
      const k = relearnableMoves(m).length;
      f.drawRight(ctx, k ? `おもいだせる わざ ${k}` : 'おもいだせる わざ なし', x + w - 18, ty, k ? UI.text : UI.dim, k ? UI.shadow : undefined);
    }
  }

  private renderMoves(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    const m = this.mon!;
    // 左: えらんだ モンスターと、いま覚えている技
    const ix = INFO_WIN.x;
    drawWindow(ctx, ix, INFO_WIN.y, INFO_WIN.w, INFO_WIN.h);
    ctx.fillStyle = '#e8eef4';
    ctx.fillRect(ix + 10, INFO_WIN.y + 10, 64, 64);
    drawMonIcon(ctx, m, ix + 42, INFO_WIN.y + 42, 60);
    f.draw(ctx, displayName(m), ix + 82, INFO_WIN.y + 14, UI.text, UI.shadow);
    f.draw(ctx, `Lv${m.level}`, ix + 82, INFO_WIN.y + 36, UI.text, UI.shadow);
    drawHpBar(ctx, m, ix + 82, INFO_WIN.y + 60, 120);
    f.draw(ctx, 'いま おぼえている わざ', ix + 14, INFO_WIN.y + 86, UI.dim);
    m.moves.forEach((s, i) => {
      const mv = MOVES[s.id];
      const ry = INFO_WIN.y + 110 + i * ROW_H;
      f.draw(ctx, mv?.name ?? s.id, ix + 22, ry, UI.text, UI.shadow);
      f.drawRight(ctx, `${s.pp}/${maxPp(s)}`, ix + INFO_WIN.w - 16, ry, UI.dim);
    });
    // 右: おもいだせる技
    const { x, y, w } = MOVE_WIN;
    drawWindow(ctx, x, y, MOVE_WIN.w, MOVE_WIN.h);
    const n = this.moves.length + 1;
    const vis = this.visibleMoves();
    for (let k = 0; k < vis && this.mtop + k < n; k++) {
      const i = this.mtop + k;
      const ry = y + MOVE_TOP + k * ROW_H;
      if (i === this.mcursor) drawCursor(ctx, x + 14, ry);
      const id = this.moves[i];
      if (!id) { f.draw(ctx, 'やめる', x + 30, ry, UI.text, UI.shadow); continue; }
      const mv = MOVES[id];
      f.draw(ctx, mv.name, x + 30, ry, UI.text, UI.shadow);
      drawTypeTag(ctx, g, mv.type, x + w - 196, ry - 2);
      f.drawRight(ctx, `PP ${mv.pp}`, x + w - 18, ry, UI.text, UI.shadow);
    }
    if (n > vis) {
      const py = y + MOVE_TOP + vis * ROW_H - 2;
      const right = x + w - 12;
      button(ctx, g, '▲まえ', right - PAGER_W * 2 - 6, py, PAGER_W, ROW_H);
      button(ctx, g, '▼つぎ', right - PAGER_W, py, PAGER_W, ROW_H);
    }
    // 下: 技のくわしい説明
    drawWindow(ctx, MSG_BOX.x, MSG_BOX.y, MSG_BOX.w, MSG_BOX.h);
    const id = this.moves[this.mcursor];
    if (!id) {
      f.draw(ctx, 'ほかの モンスターを えらぶ。', MSG_BOX.x + 20, MSG_BOX.y + 15, UI.text, UI.shadow);
      return;
    }
    const mv = MOVES[id];
    const stats = `${CAT_NAMES[mv.cat]}　いりょく ${mv.power || '−'}　めいちゅう ${mv.acc || '−'}`;
    f.draw(ctx, stats, MSG_BOX.x + 20, MSG_BOX.y + 8, '#4060a0');
    f.wrap(mv.desc, MSG_BOX.w - 40).slice(0, 2).forEach((l, i) => f.draw(ctx, l, MSG_BOX.x + 20, MSG_BOX.y + 28 + i * 20, UI.text, UI.shadow));
  }
}
