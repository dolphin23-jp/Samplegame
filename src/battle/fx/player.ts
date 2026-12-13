/**
 * 演出の再生（タイムライン）。レシピ（recipes.ts）の命令を フレームの順に実行し、素材のコマ送り・ビーム・
 * 画面の ゆれ／光／暗く／色／寄り・効果音・モンスターの動き を まとめて 動かして描く。
 *
 * - 素材や画面効果は あらかじめ作った入れもの（プール）を使いまわす。毎フレームの new は しない。
 * - 時間は 1 tick = 60fps の 1 フレーム。「はやい」設定では 1 フレームに 2 tick 進める（battleFx.ts）。
 * - ヒットストップ中は 時間を止める（素材も 動きも 止まる。画面の ゆれだけ続く）。
 * - モンスターの 位置は 表示の 番号（slot * 2 + side。シングルは 0 = みかた・1 = あいて）。偶数が みかた・奇数が あいて。
 *   'foe' は ctx.foe（ダブルで ねらった 相手。省略なら 正面の 相手 = user ^ 1）。
 */
import type { SfxName } from '../../audio/sfx';
import { H, W } from '../../engine/screen';
import { fxDef, fxKeyed, fxStrip, type FxDef, type FxFamily } from './assets';
import type { FxParams, Tier } from './moveFx';
import type { Ease, FamRef, FxOp, MonAct, Pt, SpriteOp, TintRef } from './recipes';

type Src = HTMLImageElement | HTMLCanvasElement;
export interface Rect { x: number; y: number; w: number; h: number }

/** 画面の側（battleScene）から もらうもの */
export interface FxHost {
  /** モンスターの見える四角（休んでいるときの位置）。p は 表示の 番号（slot * 2 + side） */
  rect(p: number): Rect;
  sfx(name: SfxName, rate?: number, gain?: number): void;
  /** 背景が明るい（加算の素材を そのまま重ねると白く とぶ） */
  bright(): boolean;
}

/** レシピを 1 回 再生するときの 条件 */
export interface PlayCtx {
  /** 技を つかう モンスター（表示の 番号） */
  user: number;
  /** 'foe' の モンスター（表示の 番号。省略なら user ^ 1） */
  foe?: number;
  /** 'type' の色 */
  color: string;
  /** 'terrain' の色 */
  terrain: string;
  params: FxParams;
  tier: Tier;
  /** 連続技の 何発目か（0 から） */
  hit: number;
  /** まもられて あいてに とどかない（あいての所の 素材は出さない） */
  blocked: boolean;
  /** 'feel' の時点で呼ぶ（当たりの手ごたえ） */
  onFeel: (() => void) | null;
}

interface Sched { at: number; op: FxOp }

/** 再生中のレシピ */
export class Run {
  id = 0;
  on = false;
  list: Sched[] = [];
  i = 0;
  t = 0;
  end = 0;
  ctx!: PlayCtx;
  get blocking(): boolean { return this.on && this.t < this.end; }
}

interface Inst {
  on: boolean;
  def: FxDef;
  strip: Src;
  keyed: Src | null;
  delay: number;
  t: number;
  life: number;
  x0: number; y0: number; x1: number; y1: number;
  travel: number;
  ease: Ease;
  arc: number;
  s0: number; s1: number; sy: number;
  rot: number; spin: number; path: boolean;
  alpha: number; fadeIn: number; fadeOut: number;
  fps: number; f0: number; f1: number; loop: boolean;
  flip: boolean;
  back: boolean;
  /** 絵の向き（右向き 1・左向き -1・向きなし 0） */
  art: number;
}

interface Beam {
  on: boolean; delay: number; t: number; grow: number; hold: number;
  x0: number; y0: number; x1: number; y1: number;
  strip: Src; keyed: Src | null; def: FxDef; thick: number;
}

interface Env {
  on: boolean;
  kind: 'dim' | 'wash' | 'zoom' | 'flash';
  a: number; tin: number; hold: number; tout: number; t: number;
  color: string;
  fx: number; fy: number;
}

interface Clip { on: boolean; act: MonAct; t: number; dur: number; amp: number; dir: number; size: number }

/** モンスターの動き（片側ぶん）。battleScene の描画が これを足して描く */
export class Motion {
  ox = 0;
  oy = 0;
  sx = 1;
  sy = 1;
  white = 0;
  /** 足元から 沈んでいる割合（0〜1。もぐる） */
  crop = 0;
  /** 1: 空へ とびあがって いない、2: 地中に もぐって いない */
  park: 0 | 1 | 2 = 0;
  clips: Clip[] = Array.from({ length: 6 }, () => ({ on: false, act: 'lunge' as MonAct, t: 0, dur: 1, amp: 1, dir: 1, size: 100 }));
}

const easeF = (e: Ease, p: number): number => {
  switch (e) {
    case 'in': return p * p;
    case 'out': return 1 - (1 - p) * (1 - p);
    case 'inout': return p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
    default: return p;
  }
};
/** 'foe' の 表示の 番号（ねらった 相手。なければ 正面の 相手） */
const foeOf = (ctx: PlayCtx): number => ctx.foe ?? ctx.user ^ 1;
const rnd = (a = 0): number => (a ? (Math.random() * 2 - 1) * a : 0);
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export class FxPlayer {
  private runs: Run[] = Array.from({ length: 10 }, () => new Run());
  private insts: Inst[] = [];
  private beams: Beam[] = Array.from({ length: 4 }, () => ({ on: false }) as Beam);
  private envs: Env[] = Array.from({ length: 12 }, () => ({ on: false, kind: 'dim' as const, a: 0, tin: 0, hold: 0, tout: 1, t: 0, color: '#000', fx: 0, fy: 0 }));
  private nextId = 1;
  private shake = { amp: 0, dur: 1, t: 1, y: false };
  /** ヒットストップの残り（tick） */
  stop = 0;
  /** ヒットストップ中に 白く光らせる モンスター（表示の 番号） */
  stopSide = -1;
  /** 表示の 番号ごとの 動き（シングルは 0・1 だけ 使う） */
  readonly motion: readonly Motion[] = [new Motion(), new Motion(), new Motion(), new Motion()];
  private px = 0;
  private py = 0;

  constructor(private host: FxHost) {}

  // ------------------------------------------------------------ 再生
  /**
   * 命令の列を再生する。parts は [命令, ずらす フレーム] の組（決め技の前おきと cast など）。
   * 強さ・何発目か・まもられたか で 命令を えらぶ。
   */
  play(parts: [FxOp[], number][], ctx: PlayCtx): Run {
    const run = this.runs.find((r) => !r.on) ?? this.runs[0];
    run.id = this.nextId++;
    run.on = true;
    run.i = 0;
    run.t = 0;
    run.ctx = ctx;
    run.list = [];
    let end = -1;
    let last = 0;
    for (const [ops, off] of parts) {
      for (const op of ops) {
        if (op.min !== undefined && ctx.tier < op.min) continue;
        if (op.max !== undefined && ctx.tier > op.max) continue;
        if (op.hit === 'first' && ctx.hit > 0) continue;
        if (op.hit === 'rest' && ctx.hit === 0) continue;
        if (ctx.blocked && this.touchesFoe(op)) continue;
        const at = op.at + off;
        if (op.op === 'end') { end = Math.max(end, at); continue; }
        run.list.push({ at, op });
        last = Math.max(last, at);
      }
    }
    run.list.sort((a, b) => a.at - b.at);
    run.end = end >= 0 ? end : last + 1;
    // 時間 0 の命令は すぐ実行（このフレームの描画に まにあわせる）
    this.advance(run);
    return run;
  }

  /** 再生が 次へ進める所まで来たか（id は play のときの run.id） */
  passed(run: Run, id: number): boolean {
    return run.id !== id || !run.blocking;
  }

  private touchesFoe(op: FxOp): boolean {
    if (op.op === 'sprite') return op.from.w === 'foe' && !op.to;
    if (op.op === 'mon') return op.who === 'foe';
    return false;
  }

  /** すべて止める（戦闘の おわりなど） */
  clear(): void {
    for (const r of this.runs) r.on = false;
    for (const i of this.insts) i.on = false;
    for (const b of this.beams) b.on = false;
    for (const e of this.envs) e.on = false;
    for (const m of this.motion) { for (const c of m.clips) c.on = false; m.park = 0; }
    this.stop = 0;
  }

  /** 1 体の 動きを もとに もどす（入れかえ・たおれた とき） */
  resetSide(p: number): void {
    const m = this.motion[p];
    for (const c of m.clips) c.on = false;
    m.park = 0;
  }

  get busy(): boolean {
    return this.runs.some((r) => r.on) || this.insts.some((i) => i.on) || this.beams.some((b) => b.on);
  }

  // ------------------------------------------------------------ 時間を進める
  tick(): void {
    if (this.shake.t < this.shake.dur) this.shake.t++;
    if (this.stop > 0) { this.stop--; if (this.stop === 0) this.stopSide = -1; return; }
    for (const r of this.runs) if (r.on) { r.t++; this.advance(r); }
    for (const i of this.insts) {
      if (!i.on) continue;
      if (i.delay > 0) { i.delay--; continue; }
      if (++i.t >= i.life) i.on = false;
    }
    for (const b of this.beams) {
      if (!b.on) continue;
      if (b.delay > 0) { b.delay--; continue; }
      if (++b.t >= b.grow + b.hold + 10) b.on = false;
    }
    for (const e of this.envs) {
      if (!e.on) continue;
      if (++e.t >= e.tin + e.hold + e.tout) e.on = false;
    }
    for (let p = 0; p < this.motion.length; p++) this.stepMotion(p);
  }

  private advance(run: Run): void {
    while (run.i < run.list.length && run.list[run.i].at <= run.t) this.exec(run.list[run.i++].op, run.ctx);
    if (run.i >= run.list.length && run.t >= run.end) run.on = false;
  }

  private exec(op: FxOp, ctx: PlayCtx): void {
    switch (op.op) {
      case 'sprite': this.spawn(op, ctx); break;
      case 'beam': {
        const fam: FxFamily = 'beam';
        const def = fxDef(fam);
        const strip = fxStrip(fam, this.tint(op.tint, ctx));
        if (!def || !strip) break;
        const b = this.beams.find((x) => !x.on);
        if (!b) break;
        this.resolve(op.from, ctx, null);
        const x0 = this.px, y0 = this.py;
        this.resolve(op.to, ctx, null);
        Object.assign(b, {
          on: true, delay: 0, t: 0, grow: op.grow, hold: op.hold, x0, y0, x1: this.px, y1: this.py, strip,
          keyed: this.host.bright() ? fxKeyed(fam, this.tint(op.tint, ctx)) : null, def, thick: op.thick ?? 1,
        });
        break;
      }
      case 'shake':
        this.shakeAt(op.amp, op.dur, !!op.y);
        break;
      case 'flash':
        this.env('flash', op.a, 0, 0, op.dur, this.tint(op.color, ctx) ?? '#ffffff');
        break;
      case 'dim': case 'wash': case 'zoom': {
        const e = this.env(op.op, op.a, op.in, op.hold, op.out, this.tint(op.color ?? 'type', ctx) ?? '#000000');
        if (e && op.op === 'zoom') {
          this.resolve({ w: op.on ?? 'foe', p: 'c' }, ctx, null);
          e.fx = this.px;
          e.fy = this.py;
        }
        break;
      }
      case 'sfx':
        this.host.sfx(op.name, op.rate, op.gain);
        break;
      case 'mon': {
        const p = op.who === 'user' ? ctx.user : foeOf(ctx);
        this.startClip(p, op.act, op.dur, op.amp ?? 1, (ctx.user & 1) === 0 ? 1 : -1);
        break;
      }
      case 'feel':
        ctx.onFeel?.();
        ctx.onFeel = null;
        break;
      case 'end':
        break;
    }
  }

  // ------------------------------------------------------------ 画面効果
  shakeAt(amp: number, dur: number, y = false): void {
    const s = this.shake;
    const left = s.t < s.dur ? s.amp * (1 - s.t / s.dur) : 0;
    if (amp < left) return;
    s.amp = amp;
    s.dur = Math.max(1, dur);
    s.t = 0;
    s.y = y;
  }

  env(kind: Env['kind'], a: number, tin: number, hold: number, tout: number, color: string): Env | null {
    const e = this.envs.find((x) => !x.on);
    if (!e) return null;
    e.on = true;
    e.kind = kind;
    e.a = a;
    e.tin = tin;
    e.hold = hold;
    e.tout = Math.max(1, tout);
    e.t = 0;
    e.color = color;
    e.fx = W / 2;
    e.fy = H / 2;
    return e;
  }

  /** 寄る（x, y の方へ） */
  zoomAt(a: number, tin: number, hold: number, tout: number, x: number, y: number): void {
    const e = this.env('zoom', a, tin, hold, tout, '#000');
    if (e) { e.fx = x; e.fy = y; }
  }

  private envValue(e: Env): number {
    const t = e.t;
    if (t < e.tin) return t / Math.max(1, e.tin);
    if (t < e.tin + e.hold) return 1;
    return Math.max(0, 1 - (t - e.tin - e.hold) / e.tout);
  }

  private tint(ref: TintRef | undefined, ctx: PlayCtx): string | null {
    if (!ref || ref === 'type') return ctx.color;
    if (ref === 'none') return null;
    if (ref === 'terrain') return ctx.terrain;
    return ref;
  }

  // ------------------------------------------------------------ モンスターの動き
  startClip(p: number, act: MonAct, dur: number, amp: number, attackDir: number): void {
    const m = this.motion[p];
    const c = m.clips.find((x) => !x.on) ?? m.clips[0];
    const r = this.host.rect(p);
    c.on = true;
    c.act = act;
    c.t = 0;
    c.dur = Math.max(1, dur);
    c.amp = amp;
    // lunge・dash は 攻める向き、recoil は 攻撃して来た側から はなれる向き
    c.dir = act === 'recoil' ? ((p & 1) === 1 ? 1 : -1) : attackDir;
    c.size = Math.max(r.w, r.h);
    if (act === 'drop' || act === 'emerge') m.park = 0;
  }

  private stepMotion(p: number): void {
    const m = this.motion[p];
    m.ox = 0; m.oy = 0; m.sx = 1; m.sy = 1; m.white = 0; m.crop = m.park === 2 ? 1 : 0;
    if (m.park === 1) m.oy = -420;
    for (const c of m.clips) {
      if (!c.on) continue;
      c.t++;
      const p = Math.min(1, c.t / c.dur);
      const sz = c.size;
      switch (c.act) {
        case 'lunge': {
          const d = clamp(sz * 0.18, 16, 40) * c.amp;
          const f = p < 0.3 ? easeF('out', p / 0.3) : 1 - easeF('inout', (p - 0.3) / 0.7);
          m.ox += c.dir * d * f;
          m.oy -= c.dir * d * 0.28 * f;
          break;
        }
        case 'dash': {
          const d = clamp(sz * 0.55, 50, 100) * c.amp;
          const f = p < 0.25 ? -0.22 * easeF('out', p / 0.25)
            : p < 0.42 ? -0.22 + 1.22 * easeF('in', (p - 0.25) / 0.17)
              : p < 0.58 ? 1 : 1 - easeF('inout', (p - 0.58) / 0.42);
          m.ox += c.dir * d * f;
          m.oy -= c.dir * d * 0.3 * f;
          break;
        }
        case 'hop': m.oy -= clamp(sz * 0.1, 8, 18) * c.amp * Math.sin(Math.PI * p); break;
        case 'shake': m.ox += Math.round(Math.sin(c.t * 2.1) * 3 * c.amp * (1 - p)); break;
        case 'wobble': m.ox += Math.round(Math.sin(c.t * 0.45) * 6 * c.amp * (1 - p)); break;
        case 'recoil': {
          const d = (4 + 10 * c.amp) * (p < 0.15 ? p / 0.15 : Math.pow(1 - (p - 0.15) / 0.85, 2));
          m.ox += c.dir * d;
          break;
        }
        case 'glow': m.white = Math.max(m.white, 0.7 * c.amp * Math.sin(Math.PI * p)); break;
        case 'squash': {
          const s = Math.sin(Math.PI * p) * 0.1 * c.amp;
          m.sy -= s;
          m.sx += s * 0.6;
          break;
        }
        case 'rise': m.oy -= 420 * easeF('in', p); if (p >= 1) m.park = 1; break;
        case 'dig': m.crop = Math.max(m.crop, easeF('in', p)); if (p >= 1) m.park = 2; break;
        case 'drop': m.oy -= 420 * (1 - easeF('in', p)); break;
        case 'emerge': m.crop = Math.max(m.crop, 1 - easeF('out', p)); break;
        case 'spin': m.sx *= Math.cos(p * Math.PI * 4); break;
      }
      if (p >= 1) c.on = false;
    }
    if (this.stop > 0 && this.stopSide === p) m.white = Math.max(m.white, 0.85);
  }

  // ------------------------------------------------------------ 位置
  /** pt の位置を this.px / this.py に入れる */
  private resolve(pt: Pt, ctx: PlayCtx, def: FxDef | null): void {
    const dir = (ctx.user & 1) === 0 ? 1 : -1;
    const foe = foeOf(ctx);
    let x: number;
    let y: number;
    if (pt.w === 'screen') {
      x = W / 2;
      y = H / 2 - 20;
    } else if (pt.w === 'mid') {
      const a = this.host.rect(ctx.user);
      const b = this.host.rect(foe);
      x = (a.x + a.w / 2 + b.x + b.w / 2) / 2;
      y = (a.y + a.h / 2 + b.y + b.h / 2) / 2;
    } else {
      const who = pt.w === 'user' ? ctx.user : foe;
      const r = this.host.rect(who);
      const part = pt.p === 'auto' ? (def?.anchor === 'bottom' ? 'feet' : 'c') : pt.p ?? 'c';
      x = r.x + r.w / 2;
      y = r.y + r.h / 2;
      if (part === 'feet') y = r.y + r.h;
      else if (part === 'top') y = r.y;
      else if (part === 'front') {
        y = r.y + r.h * 0.45;
        x += (who === ctx.user ? dir : -dir) * r.w * 0.32;
      }
    }
    this.px = x + (pt.x ?? 0) * dir + rnd(pt.jx);
    this.py = y + (pt.y ?? 0) + rnd(pt.jy);
  }

  // ------------------------------------------------------------ 素材
  private spawn(op: SpriteOp, ctx: PlayCtx): void {
    const fam = this.famOf(op.fam, ctx.params);
    const def = fxDef(fam);
    const color = def?.tint ? this.tint(op.tint, ctx) : null;
    const strip = fxStrip(fam, color);
    if (!def || !strip) return;
    const keyed = def.blend === 'add' && this.host.bright() ? fxKeyed(fam, color) : null;
    const n = op.n ?? 1;
    const fps = op.fps ?? def.fps;
    const f0 = op.range ? op.range[0] : 0;
    const f1 = op.range ? Math.min(def.frames - 1, op.range[1]) : def.frames - 1;
    const art = def.dir === 'right' ? 1 : def.dir === 'left' ? -1 : 0;
    const atk = (ctx.user & 1) === 0 ? 1 : -1;
    for (let k = 0; k < n; k++) {
      const i = this.free();
      if (!i) return;
      this.resolve(op.from, ctx, def);
      i.x0 = this.px; i.y0 = this.py;
      if (op.to) { this.resolve(op.to, ctx, def); i.x1 = this.px; i.y1 = this.py; } else { i.x1 = i.x0; i.y1 = i.y0; }
      i.on = true;
      i.def = def;
      i.strip = strip;
      i.keyed = keyed;
      i.delay = k * (op.gap ?? 0);
      i.t = 0;
      i.fps = fps;
      i.f0 = f0;
      i.f1 = f1;
      i.loop = op.life !== undefined;
      i.life = op.life ?? Math.ceil(((f1 - f0 + 1) * 60) / fps);
      i.travel = op.to ? (op.travel ?? i.life) : 0;
      i.ease = op.ease ?? 'lin';
      i.arc = op.arc ?? 0;
      i.s0 = op.scale ?? 1;
      i.s1 = op.scaleTo ?? i.s0;
      i.sy = op.sy ?? 1;
      i.path = op.rot === 'path' && art !== 0;
      i.rot = typeof op.rot === 'number' ? op.rot : 0;
      i.spin = op.spin ?? 0;
      i.alpha = op.alpha ?? 1;
      i.fadeIn = op.fadeIn ?? 0;
      i.fadeOut = op.fadeOut ?? 0;
      i.art = art;
      // 向きのある絵は 攻める向きに あわせる（右から左へ攻めるときは反転）
      i.flip = (art !== 0 && art * atk < 0) !== !!op.flip;
      i.back = !!op.back;
    }
  }

  private famOf(ref: FamRef, params: FxParams): FxFamily {
    return ref.startsWith('$') ? params[ref as keyof FxParams] : (ref as FxFamily);
  }

  private free(): Inst | null {
    for (const i of this.insts) if (!i.on) return i;
    if (this.insts.length >= 120) return null;
    const i = { on: false } as Inst;
    this.insts.push(i);
    return i;
  }

  // ------------------------------------------------------------ 描画
  /** 画面の ゆれと 寄り（背景・モンスター・演出に かける。UI には かけない） */
  camera(ctx: CanvasRenderingContext2D): void {
    let z = 1;
    let fx = W / 2;
    let fy = H / 2;
    for (const e of this.envs) {
      if (!e.on || e.kind !== 'zoom') continue;
      const v = 1 + e.a * this.envValue(e);
      if (v > z) { z = v; fx = e.fx; fy = e.fy; }
    }
    const s = this.shake;
    let ox = 0;
    let oy = 0;
    if (s.t < s.dur) {
      const k = s.amp * (1 - s.t / s.dur);
      ox = Math.round(Math.sin(s.t * 1.9) * k);
      if (s.y) oy = Math.round(Math.cos(s.t * 2.7) * k * 0.7);
      // ゆれで 画面の はしが 見えないように すこし 寄る
      z = Math.max(z, 1 + (2 * Math.abs(ox) + 2) / W, 1 + (2 * Math.abs(oy) + 2) / H);
    }
    if (z > 1.0005) {
      ctx.translate(fx, fy);
      ctx.scale(z, z);
      ctx.translate(-fx, -fy);
    }
    if (ox || oy) ctx.translate(ox, oy);
  }

  /** 背景の上（モンスターの下）: 暗く・色・うしろの素材 */
  drawBack(ctx: CanvasRenderingContext2D): void {
    let dim = 0;
    for (const e of this.envs) if (e.on && e.kind === 'dim') dim = Math.max(dim, e.a * this.envValue(e));
    if (dim > 0.004) {
      ctx.fillStyle = '#080614';
      ctx.globalAlpha = dim;
      ctx.fillRect(-8, -8, W + 16, H + 16);
      ctx.globalAlpha = 1;
    }
    for (const e of this.envs) {
      if (!e.on || e.kind !== 'wash') continue;
      const v = e.a * this.envValue(e);
      if (v < 0.004) continue;
      ctx.fillStyle = e.color;
      ctx.globalAlpha = v;
      ctx.fillRect(-8, -8, W + 16, H + 16);
    }
    ctx.globalAlpha = 1;
    this.drawInsts(ctx, true);
  }

  /** モンスターの上: 素材・ビーム・光 */
  drawFront(ctx: CanvasRenderingContext2D): void {
    for (const b of this.beams) if (b.on && b.delay <= 0) this.drawBeam(ctx, b);
    this.drawInsts(ctx, false);
  }

  /** いちばん上の 光（天気よりも上） */
  drawFlash(ctx: CanvasRenderingContext2D): void {
    // かさなった光は いちばん強い 1 つだけ（白く とびすぎないように）
    let best: Env | null = null;
    let v = 0;
    for (const e of this.envs) {
      if (!e.on || e.kind !== 'flash') continue;
      const x = e.a * this.envValue(e);
      if (x > v) { v = x; best = e; }
    }
    if (!best || v < 0.004) return;
    ctx.globalCompositeOperation = this.host.bright() ? 'source-over' : 'lighter';
    ctx.fillStyle = best.color;
    ctx.globalAlpha = v;
    ctx.fillRect(-8, -8, W + 16, H + 16);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawInsts(ctx: CanvasRenderingContext2D, back: boolean): void {
    for (const i of this.insts) {
      if (!i.on || i.delay > 0 || i.back !== back) continue;
      this.drawInst(ctx, i);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawInst(ctx: CanvasRenderingContext2D, i: Inst): void {
    const def = i.def;
    const fw = def.frame;
    const step = Math.floor((i.t * i.fps) / 60);
    const span = i.f1 - i.f0 + 1;
    const f = i.loop ? i.f0 + (step % span) : Math.min(i.f1, i.f0 + step);
    // 位置（動くものは山なりも）
    const pt = i.travel > 0 ? Math.min(1, i.t / i.travel) : 1;
    const pe = easeF(i.ease, pt);
    const x = i.x0 + (i.x1 - i.x0) * pe;
    const y = i.y0 + (i.y1 - i.y0) * pe - Math.sin(Math.PI * pt) * i.arc;
    const pl = i.life > 0 ? i.t / i.life : 1;
    const s = i.s0 + (i.s1 - i.s0) * (i.travel > 0 ? pt : pl);
    let a = i.alpha;
    if (i.fadeIn > 0 && i.t < i.fadeIn) a *= i.t / i.fadeIn;
    if (i.fadeOut > 0 && i.t > i.life - i.fadeOut) a *= Math.max(0, (i.life - i.t) / i.fadeOut);
    if (a <= 0.01) return;
    const oy = def.anchor === 'bottom' ? -fw : -fw / 2;
    let rot = i.rot + i.spin * i.t;
    let sx = i.flip ? -s : s;
    let sy = s * i.sy;
    if (i.path && i.travel > 0) {
      // 動く向きに あわせて回す（絵の向きを そろえてから。左向きに進むときは上下を返して さかさまに しない）
      const p2 = Math.min(1, pt + 0.02);
      const dx = (i.x1 - i.x0) * (easeF(i.ease, p2) - pe);
      const dy = (i.y1 - i.y0) * (easeF(i.ease, p2) - pe) - (Math.sin(Math.PI * p2) - Math.sin(Math.PI * pt)) * i.arc;
      if (dx || dy) {
        rot = Math.atan2(dy, dx);
        sx = s * i.art;
        sy = s * i.sy * (Math.abs(rot) > Math.PI / 2 ? -1 : 1);
      }
    }
    const plain = rot === 0 && sx === 1 && sy === 1;
    if (plain) {
      const dx = Math.round(x - fw / 2);
      const dy = Math.round(y + oy);
      this.blit(ctx, i.strip, i.keyed, def, f * fw, fw, fw, dx, dy, a);
      return;
    }
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (rot) ctx.rotate(rot);
    ctx.scale(sx, sy);
    this.blit(ctx, i.strip, i.keyed, def, f * fw, fw, fw, -fw / 2, oy, a);
    ctx.restore();
  }

  /** 1 コマを描く（加算の素材は 背景の明るさで 描き方を かえる） */
  private blit(ctx: CanvasRenderingContext2D, strip: Src, keyed: Src | null, def: FxDef, sx: number, w: number, h: number, dx: number, dy: number, a: number): void {
    if (def.blend === 'add') {
      if (keyed) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = a * 0.92;
        ctx.drawImage(keyed, sx, 0, w, h, dx, dy, w, h);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.3;
      } else {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
      }
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = a;
    }
    ctx.drawImage(strip, sx, 0, w, h, dx, dy, w, h);
  }

  private drawBeam(ctx: CanvasRenderingContext2D, b: Beam): void {
    const fw = b.def.frame;
    const dx = b.x1 - b.x0;
    const dy = b.y1 - b.y0;
    const dist = Math.hypot(dx, dy);
    const len = dist * Math.min(1, b.t / Math.max(1, b.grow));
    const out = b.t - b.grow - b.hold;
    const th = b.thick * (out > 0 ? Math.max(0, 1 - out / 10) : 1);
    if (len < 2 || th <= 0.05) return;
    const f = Math.floor((b.t * b.def.fps) / 60) % b.def.frames;
    const rot = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(Math.round(b.x0), Math.round(b.y0));
    ctx.rotate(rot);
    ctx.scale(1, th * (Math.abs(rot) > Math.PI / 2 ? -1 : 1));
    for (let x = 0; x < len; x += fw) {
      const w = Math.max(1, Math.round(Math.min(fw, len - x)));
      this.blit(ctx, b.strip, b.keyed, b.def, f * fw, w, fw, Math.round(x), -fw / 2, 1);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
