/**
 * バトル画面（パイロット版）。演出・UI・音の確認が目的で、計算は仮。
 * 本番のバトル計算（現行世代の式）は体験版で src/battle/ の純粋ロジックとして実装する。
 */
import { loadImage } from '../engine/assets';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { MessageBox, MSG_BOX } from '../ui/message';
import { drawCursor, drawWindow, hit, UI } from '../ui/window';
import { defaultCry, renderCry } from '../audio/cry';
import { PILOT_SPECIES, type PilotSpecies } from '../data/pilotSpecies';

export interface Encounter { species: string; level: number; strong: boolean }
export type BattleResult = 'win' | 'run' | 'lose';

interface Fighter {
  sp: PilotSpecies;
  level: number;
  hp: number;
  maxHp: number;
  shownHp: number;
  front: HTMLImageElement | null;
  back: HTMLImageElement | null;
  cry: AudioBuffer | null;
  offX: number;
  offY: number;
  visible: boolean;
  flash: number;
  sink: number;
}

/** 仮のタイプ相性（演出確認用の一部だけ） */
const CHART: Record<string, Record<string, number>> = {
  'くさ': { 'みず': 2, 'いわ': 2, 'ドラゴン': 0.5, 'くさ': 0.5 },
  'みず': { 'いわ': 2, 'くさ': 0.5, 'ドラゴン': 0.5, 'みず': 0.5 },
  'ドラゴン': { 'ドラゴン': 2 },
  'いわ': { 'くさ': 1 },
  'エスパー': {},
  'ノーマル': { 'いわ': 0.5 },
};

type Step = () => boolean;

export class BattleScene extends Scene {
  private enemy: Fighter;
  private ally: Fighter;
  private msg: MessageBox;
  private steps: Step[] = [];
  private mode: 'busy' | 'command' | 'moves' = 'busy';
  private cursor = 0;
  private moveCursor = 0;
  private t = 0;
  private fade = 1;
  private bars = 1;
  private result: BattleResult = 'run';
  private exp = 0;

  constructor(game: Game, private enc: Encounter, private onEnd: (r: BattleResult) => void) {
    super(game);
    this.msg = new MessageBox(game);
    this.enemy = this.makeFighter(enc.species, enc.level, enc.strong ? 1.6 : 1);
    this.ally = this.makeFighter(enc.species === 'shiokaze' ? 'watabo' : 'shiokaze', enc.strong ? 14 : 8, 1.2);
    this.enemy.offX = -300;
    this.ally.offX = 300;
    this.ally.visible = false;
  }

  private makeFighter(id: string, level: number, hpMul: number): Fighter {
    const sp = PILOT_SPECIES[id];
    const maxHp = Math.round((18 + level * 3) * hpMul);
    const f: Fighter = { sp, level, hp: maxHp, maxHp, shownHp: maxHp, front: null, back: null, cry: null, offX: 0, offY: 0, visible: true, flash: 0, sink: 0 };
    void loadImage(`sprites/monsters/${id}_front.png`).then((i) => { f.front = i; });
    void loadImage(`sprites/monsters/${id}_back.png`).then((i) => { f.back = i; });
    const params = { ...defaultCry(id), ...(sp.cry ?? {}) };
    void renderCry(params, this.game.audio.ctx.sampleRate).then((b) => { f.cry = b; });
    return f;
  }

  enter(): void {
    const e = this.enemy;
    this.queue(
      this.wait(28),
      () => { this.bars = Math.max(0, this.bars - 0.06); this.fade = Math.max(0, this.fade - 0.08); return this.bars === 0 && this.fade === 0; },
      () => { e.offX = Math.min(0, e.offX + 10); this.ally.offX = Math.max(0, this.ally.offX - 10); return e.offX === 0; },
      this.call(() => this.playCry(e)),
      this.say(this.enc.strong
        ? `つよい けはいの ${e.sp.name}（Lv${e.level}）が たちはだかった！`
        : `くさむらが ゆれて ${e.sp.name}（Lv${e.level}）が あらわれた！`),
      this.say(`いくよ、${this.ally.sp.name}！`),
      this.call(() => { this.ally.visible = true; this.ally.flash = 12; this.playCry(this.ally); }),
      this.wait(20),
      this.call(() => this.openCommand()),
    );
  }

  private playCry(f: Fighter, pitch = 1): void {
    if (f.cry) this.game.audio.playBuffer(f.cry, pitch, 0.9);
  }

  // ---- ステップ（演出の部品）
  private queue(...s: Step[]): void { this.steps.push(...s); }
  private wait(n: number): Step { let i = 0; return () => ++i >= n; }
  private call(fn: () => void): Step { return () => { fn(); return true; }; }
  private say(text: string, auto = false): Step {
    let started = false;
    return () => {
      if (!started) { this.msg.show(text, auto); started = true; }
      this.msg.update();
      return this.msg.done;
    };
  }
  private drainHp(f: Fighter): Step {
    return () => {
      if (f.shownHp > f.hp) f.shownHp = Math.max(f.hp, f.shownHp - Math.max(0.25, f.maxHp / 60));
      return f.shownHp <= f.hp;
    };
  }

  private openCommand(): void {
    this.mode = 'command';
    this.msg.show(`${this.ally.sp.name}は なにをする？`, true);
  }

  private attack(user: Fighter, target: Fighter, moveIdx: number): void {
    const mv = user.sp.moves[moveIdx];
    let eff = 1;
    for (const ty of target.sp.types) eff *= CHART[mv.type]?.[ty] ?? 1;
    const stab = user.sp.types.includes(mv.type) ? 1.5 : 1;
    const base = Math.floor(((2 * user.level) / 5 + 2) * mv.power / 50) + 2;
    const dmg = Math.max(1, Math.floor(base * stab * eff * (0.85 + Math.random() * 0.15) * (user === this.ally ? 1.6 : 0.8)));
    const dir = user === this.ally ? 1 : -1;
    let lunge = 0;
    this.queue(
      this.say(`${user === this.enemy ? 'あいての ' : ''}${user.sp.name}の ${mv.name}！`, true),
      () => { lunge++; user.offX = Math.sin((lunge / 12) * Math.PI) * 15 * dir; return lunge >= 12; },
      this.call(() => {
        user.offX = 0;
        target.flash = 24;
        this.game.audio.sfx(eff > 1 ? 'hitSuper' : eff < 1 ? 'hitWeak' : 'hit');
        target.hp = Math.max(0, target.hp - dmg);
      }),
      this.wait(10),
      this.drainHp(target),
    );
    if (eff > 1) this.queue(this.say('ばつぐんに きいている！'));
    if (eff < 1) this.queue(this.say('あまり きいていない ようだ……'));
  }

  private faint(f: Fighter): void {
    this.queue(
      this.call(() => { this.playCry(f, 0.75); this.game.audio.sfx('faint'); }),
      () => { f.sink = Math.min(1, f.sink + 0.05); return f.sink >= 1; },
      this.call(() => { f.visible = false; }),
    );
  }

  private chooseMove(i: number): void {
    this.mode = 'busy';
    this.game.audio.sfx('confirm');
    this.attack(this.ally, this.enemy, i);
    this.queue(this.call(() => {
      if (this.enemy.hp <= 0) return this.win();
      this.attack(this.enemy, this.ally, Math.floor(Math.random() * this.enemy.sp.moves.length));
      this.queue(this.call(() => {
        if (this.ally.hp <= 0) return this.lose();
        this.openCommand();
      }));
    }));
  }

  private win(): void {
    this.result = 'win';
    this.exp = Math.floor(this.enemy.level * (this.enc.strong ? 9 : 6));
    this.faint(this.enemy);
    this.queue(
      this.say(`あいての ${this.enemy.sp.name}を たおした！`, true),
      this.call(() => void this.game.audio.jingle('victory', false)),
      this.wait(30),
      this.expTicker(),
      this.say(`${this.ally.sp.name}は けいけんちを ${this.exp} かくとく！`),
      this.end(),
    );
  }

  private expTicker(): Step {
    let n = 0;
    return () => {
      if (n % 3 === 0) this.game.audio.sfx('expTick');
      return ++n >= 36;
    };
  }

  private lose(): void {
    this.result = 'lose';
    this.faint(this.ally);
    this.queue(this.say(`${this.ally.sp.name}は たおれてしまった……\nいったん ひきかえそう。`), this.end());
  }

  private run(): void {
    this.mode = 'busy';
    this.result = 'run';
    this.game.audio.sfx('run');
    this.queue(this.say('うまく にげきれた！'), this.end());
  }

  private end(): Step {
    let started = false;
    return () => {
      if (!started) {
        // 画面の暗転に合わせて、勝利のファンファーレや戦闘曲を消す
        started = true;
        this.game.audio.stopJingle(0.3);
        this.game.audio.stopBgm(0.3);
      }
      this.fade = Math.min(1, this.fade + 0.06);
      if (this.fade < 1) return false;
      this.game.scenes.pop();
      this.onEnd(this.result);
      return true;
    };
  }

  // ---- 入力
  update(): void {
    this.t++;
    for (const f of [this.enemy, this.ally]) if (f.flash > 0) f.flash--;
    if (this.mode === 'command') return this.updateCommand();
    if (this.mode === 'moves') return this.updateMoves();
    const s = this.steps[0];
    if (s && s()) this.steps.shift();
  }

  private static readonly CMD = ['たたかう', 'バッグ', 'なかま', 'にげる'];
  private static readonly CMD_BOX = { x: W - 196, y: H - 52, w: 196, h: 52 };

  private cmdCell(i: number): [number, number, number, number] {
    const b = BattleScene.CMD_BOX;
    return [b.x + 8 + (i % 2) * 92, b.y + 8 + Math.floor(i / 2) * 18, 88, 18];
  }

  private updateCommand(): void {
    const inp = this.game.input;
    const prev = this.cursor;
    if (inp.repeat('right') && this.cursor % 2 === 0) this.cursor++;
    if (inp.repeat('left') && this.cursor % 2 === 1) this.cursor--;
    if (inp.repeat('down') && this.cursor < 2) this.cursor += 2;
    if (inp.repeat('up') && this.cursor >= 2) this.cursor -= 2;
    if (prev !== this.cursor) this.game.audio.sfx('cursor');
    let chosen = inp.pressed('a') ? this.cursor : -1;
    for (let i = 0; i < 4; i++) if (hit(inp.tap, ...this.cmdCell(i))) { this.cursor = i; chosen = i; }
    if (chosen < 0) return;
    if (chosen === 0) { this.game.audio.sfx('confirm'); this.mode = 'moves'; return; }
    if (chosen === 3) return this.run();
    this.game.audio.sfx('confirm');
    this.mode = 'busy';
    this.queue(this.say('（バッグと なかまは 体験版で つくります）'), this.call(() => this.openCommand()));
  }

  private moveCell(i: number): [number, number, number, number] {
    return [10 + (i % 2) * 158, H - 44 + Math.floor(i / 2) * 18, 154, 18];
  }

  private updateMoves(): void {
    const inp = this.game.input;
    const n = this.ally.sp.moves.length;
    const prev = this.moveCursor;
    if (inp.repeat('right') && this.moveCursor % 2 === 0 && this.moveCursor + 1 < n) this.moveCursor++;
    if (inp.repeat('left') && this.moveCursor % 2 === 1) this.moveCursor--;
    if (inp.repeat('down') && this.moveCursor + 2 < n) this.moveCursor += 2;
    if (inp.repeat('up') && this.moveCursor >= 2) this.moveCursor -= 2;
    if (prev !== this.moveCursor) this.game.audio.sfx('cursor');
    if (inp.pressed('b')) { this.game.audio.sfx('cancel'); this.mode = 'command'; return; }
    for (let i = 0; i < n; i++) if (hit(inp.tap, ...this.moveCell(i))) return this.chooseMove(i);
    if (inp.pressed('a')) this.chooseMove(this.moveCursor);
  }

  // ---- 描画
  render(ctx: CanvasRenderingContext2D): void {
    this.drawBackground(ctx);
    this.drawFighter(ctx, this.enemy, 352, 146, true);
    this.drawFighter(ctx, this.ally, 128, H - 38, false);
    this.drawInfo(ctx, this.enemy, 14, 16, false);
    if (this.ally.visible) this.drawInfo(ctx, this.ally, W - 210, 150, true);

    if (this.mode === 'moves') this.drawMoves(ctx);
    else {
      this.msg.render(ctx);
      if (this.mode === 'command') this.drawCommand(ctx);
    }
    // 開始・終了の演出（上下から閉じる黒帯＋暗転）
    if (this.bars > 0) {
      const hb = Math.round((H / 2) * this.bars);
      ctx.fillStyle = '#101018';
      ctx.fillRect(0, 0, W, hb);
      ctx.fillRect(0, H - hb, W, hb);
    }
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(16,16,24,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    const strong = this.enc.strong;
    const sky = ctx.createLinearGradient(0, 0, 0, 140);
    sky.addColorStop(0, strong ? '#5a6aa8' : '#88c8f8');
    sky.addColorStop(1, strong ? '#a8b8e0' : '#d8f0ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 140);
    // 雲
    ctx.fillStyle = strong ? 'rgba(200,210,240,0.35)' : 'rgba(255,255,255,0.7)';
    for (const [x, y, r] of [[60, 34, 14], [80, 30, 18], [102, 36, 12], [300, 22, 10], [318, 18, 14], [336, 24, 10]]) {
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.6, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    }
    // 遠くの山（2 層）
    ctx.fillStyle = strong ? '#5a6a94' : '#9ccfa8';
    for (let x = 0; x < W; x++) {
      const h = 34 + Math.sin(x / 53) * 12 + Math.sin(x / 19) * 4;
      ctx.fillRect(x, 140 - h, 1, h);
    }
    ctx.fillStyle = strong ? '#6a7aa0' : '#a8d8a0';
    for (let x = 0; x < W; x++) {
      const h = 18 + Math.sin(x / 37 + 1) * 8 + Math.sin(x / 11) * 2;
      ctx.fillRect(x, 140 - h, 1, h);
    }
    ctx.fillStyle = strong ? '#8a9a78' : '#b8e0a0';
    ctx.fillRect(0, 136, W, H - 136);
    // 地面の草の筋
    ctx.fillStyle = strong ? '#7e8e6c' : '#a8d494';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % W, 146 + ((i * 53) % 70), 6 + (i % 3) * 3, 1);
    // 足場
    const plat = (cx: number, cy: number, rx: number) => {
      ctx.fillStyle = strong ? '#6a7a58' : '#88c070';
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = strong ? '#7e8e6a' : '#a0d488';
      ctx.beginPath(); ctx.ellipse(cx, cy - 3, rx - 6, 12, 0, 0, Math.PI * 2); ctx.fill();
    };
    plat(352, 146, 84);
    plat(128, H - 40, 100);
  }

  private drawFighter(ctx: CanvasRenderingContext2D, f: Fighter, cx: number, baseY: number, front: boolean): void {
    const img = front ? f.front : f.back;
    if (!img || !f.visible) return;
    if (f.flash > 0 && Math.floor(f.flash / 3) % 2 === 0) return;
    const bob = front ? 0 : Math.round(Math.sin(this.t / 18));
    const x = Math.round(cx - img.width / 2 + f.offX);
    const y = Math.round(baseY - img.height + bob + f.offY);
    if (f.sink > 0) {
      const visibleH = Math.round(img.height * (1 - f.sink));
      ctx.drawImage(img, 0, 0, img.width, visibleH, x, y + (img.height - visibleH), img.width, visibleH);
    } else ctx.drawImage(img, x, y);
  }

  private drawInfo(ctx: CanvasRenderingContext2D, f: Fighter, x: number, y: number, showNumbers: boolean): void {
    const w = 196;
    const h = showNumbers ? 48 : 36;
    drawWindow(ctx, x, y, w, h);
    const font = this.game.font;
    font.draw(ctx, f.sp.name, x + 10, y + 6, UI.text, UI.shadow);
    font.draw(ctx, `Lv${f.level}`, x + w - 10 - font.measure(`Lv${f.level}`), y + 6, UI.text, UI.shadow);
    // タイプの色チップ
    const typeColor: Record<string, string> = { 'くさ': '#58b858', 'みず': '#4890e8', 'ドラゴン': '#7058d8', 'いわ': '#b8a058', 'エスパー': '#e85890' };
    f.sp.types.forEach((t, i) => { ctx.fillStyle = typeColor[t] ?? '#888'; ctx.fillRect(x + 10 + i * 13, y + 23, 11, 4); });
    // HP バー
    const bx = x + 44;
    const by = y + 22;
    const bw = w - 56;
    ctx.fillStyle = '#383848';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
    ctx.fillStyle = '#f8f8f8';
    ctx.fillRect(bx, by, bw, 6);
    const ratio = f.shownHp / f.maxHp;
    ctx.fillStyle = ratio > 0.5 ? '#50c868' : ratio > 0.2 ? '#f0c030' : '#f05038';
    ctx.fillRect(bx, by, Math.round(bw * ratio), 6);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(bx, by, Math.round(bw * ratio), 2);
    if (showNumbers) {
      const s = `${Math.ceil(f.shownHp)}/${f.maxHp}`;
      font.draw(ctx, s, x + w - 10 - font.measure(s), y + 31, UI.text, UI.shadow);
    }
  }

  private drawCommand(ctx: CanvasRenderingContext2D): void {
    const b = BattleScene.CMD_BOX;
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    BattleScene.CMD.forEach((c, i) => {
      const [cx, cy] = this.cmdCell(i);
      this.game.font.draw(ctx, c, cx + 12, cy + 3, UI.text, UI.shadow);
      if (i === this.cursor) drawCursor(ctx, cx + 2, cy + 5);
    });
  }

  private drawMoves(ctx: CanvasRenderingContext2D): void {
    const b = MSG_BOX;
    drawWindow(ctx, b.x, b.y, 330, b.h);
    drawWindow(ctx, 330, b.y, W - 330, b.h);
    const moves = this.ally.sp.moves;
    moves.forEach((m, i) => {
      const [x, y] = this.moveCell(i);
      this.game.font.draw(ctx, m.name, x + 12, y + 3, UI.text, UI.shadow);
      if (i === this.moveCursor) drawCursor(ctx, x + 2, y + 5);
    });
    const m = moves[this.moveCursor];
    this.game.font.draw(ctx, `いりょく ${m.power}`, 344, b.y + 11, UI.text, UI.shadow);
    this.game.font.draw(ctx, `タイプ/${m.type}`, 344, b.y + 27, UI.text, UI.shadow);
  }
}
