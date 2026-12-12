/**
 * フィールド画面: マップを歩き、看板・人・建物を調べ、草むらでモンスターと出会う。
 * 描画の順: 地面（焼き込み済みの 1 枚絵）→ 水面 → 立っている物（木・草むら・家・人など）を足元の y 順に。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { MessageScene } from '../ui/message';
import { StartMenu } from '../ui/startMenu';
import { BattleScene, type Encounter } from '../battle/battleScene';
import { CHAR_H, CHAR_W, frameIndex, type Facing } from './characters';
import { doorStep, HOUSE_H, HOUSE_W, buildTestVillage, isBlocked, objectAt, tileAt, type MapData } from './map';
import { hash, T, TILE } from './tiles';
import { loadFieldArt, type FieldArt, type TreeKind } from './art';
import { buildGround, drawWater, type Ground } from './ground';

const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
/** 草むらに立つと、足元からこの高さまでが手前の草に隠れる */
const GRASS_FRONT = 20;

interface Mover {
  x: number;
  y: number;
  facing: Facing;
  /** 移動中の進み具合（ピクセル）。0 なら停止中 */
  progress: number;
  step: 0 | 1;
}

type Drawable = { y: number; draw: () => void };

export class FieldScene extends Scene {
  private map: MapData;
  private art: FieldArt | null = null;
  private ground: Ground | null = null;
  private scratch: HTMLCanvasElement;
  private fences = new Map<string, HTMLCanvasElement>();
  private player: Mover;
  /** 揺れている草むら（タイル番号 → 残りフレーム） */
  private shaking = new Map<number, number>();
  private turnTimer = 0;
  private bumpCooldown = 0;
  private encounterGrace = 2;
  private ready = false;

  constructor(game: Game) {
    super(game);
    this.map = buildTestVillage();
    const p = game.save.player;
    this.player = { x: p.x, y: p.y, facing: p.facing, progress: 0, step: 0 };
    this.scratch = document.createElement('canvas');
    this.scratch.width = W;
    this.scratch.height = H;
  }

  enter(): void {
    void loadFieldArt().then((art) => {
      this.art = art;
      this.ground = buildGround(this.map, art);
      this.ready = true;
    });
    this.playFieldBgm();
  }

  resume(): void {
    this.game.input.clear();
  }

  playFieldBgm(): void {
    const bgm = this.map.bgm === 'route1' ? this.game.save.settings.routeBgm : this.map.bgm;
    void this.game.audio.playBgm(bgm, { fadeIn: 0.5 });
  }

  private blocked(x: number, y: number): boolean {
    return isBlocked(this.map, x, y, this.game.save.flags);
  }

  update(): void {
    if (!this.ready) return;
    const g = this.game;
    const inp = g.input;
    const p = this.player;
    g.save.playSeconds += 1 / 60;
    if (this.bumpCooldown > 0) this.bumpCooldown--;
    for (const [k, v] of this.shaking) { if (v <= 1) this.shaking.delete(k); else this.shaking.set(k, v - 1); }

    if (p.progress > 0) {
      // 1 マス: 歩き 16 フレーム、走り 8 フレーム
      const speed = inp.down('b') ? TILE / 8 : TILE / 16;
      p.progress = Math.max(0, p.progress - speed);
      if (p.progress === 0) this.onStepDone();
      return;
    }

    if (inp.pressed('start')) {
      g.audio.sfx('menu');
      g.scenes.push(new StartMenu(g, this));
      return;
    }
    if (inp.pressed('a')) {
      this.interact();
      return;
    }

    const d = inp.dir() as Facing | null;
    if (!d) { this.turnTimer = 0; return; }
    if (d !== p.facing) {
      p.facing = d;
      this.turnTimer = 5; // 少しだけ押すと向きだけ変わる
      return;
    }
    if (this.turnTimer > 0) { this.turnTimer--; return; }
    const [dx, dy] = DIRS[d];
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (this.blocked(nx, ny)) {
      if (this.bumpCooldown === 0) { g.audio.sfx('bump'); this.bumpCooldown = 16; }
      return;
    }
    p.x = nx;
    p.y = ny;
    p.progress = TILE;
    p.step = p.step ? 0 : 1;
    if (tileAt(this.map, nx, ny) === T.TALL) {
      g.audio.sfx('grass');
      this.shaking.set(ny * this.map.w + nx, 18);
    }
  }

  private onStepDone(): void {
    const p = this.player;
    Object.assign(this.game.save.player, { x: p.x, y: p.y, facing: p.facing });
    if (this.encounterGrace > 0) { this.encounterGrace--; return; }
    if (tileAt(this.map, p.x, p.y) === T.TALL && Math.random() < 1 / 8) this.startWildEncounter();
  }

  private startWildEncounter(): void {
    const list = this.map.encounters;
    let roll = Math.random() * list.reduce((s, e) => s + e.weight, 0);
    const e = list.find((x) => (roll -= x.weight) < 0) ?? list[0];
    const level = e.min + Math.floor(Math.random() * (e.max - e.min + 1));
    this.startBattle({ species: e.species, level, strong: false });
  }

  startBattle(enc: Encounter, onWin?: () => void): void {
    const g = this.game;
    g.audio.sfx(enc.strong ? 'strongEncounter' : 'encounter');
    void g.audio.pushBgm('wild_battle');
    g.scenes.push(new BattleScene(g, enc, (result) => {
      this.encounterGrace = 3;
      if (result === 'win') onWin?.();
      void g.audio.popBgm();
    }));
  }

  private interact(): void {
    const g = this.game;
    const p = this.player;
    const [dx, dy] = DIRS[p.facing];
    const tx = p.x + dx;
    const ty = p.y + dy;
    const o = objectAt(this.map, tx, ty, g.save.flags);
    const say = (text: string, then?: () => void) => g.scenes.push(new MessageScene(g, text, then));
    if (!o) return;
    if (o.kind === 'sign') say(o.text);
    else if (o.kind === 'decor') { if (o.text) say(o.text); }
    else if (o.kind === 'house') {
      const [sx, sy] = doorStep(o);
      if (p.x === sx && p.y === sy && p.facing === 'up') { g.audio.sfx('door'); say(o.text); }
    } else if (o.kind === 'npc') {
      const opposite: Record<Facing, Facing> = { up: 'down', down: 'up', left: 'right', right: 'left' };
      o.facing = opposite[p.facing];
      say(o.text);
    } else if (o.kind === 'symbol') {
      say(o.text, () => this.startBattle({ species: o.species, level: o.level, strong: true }, () => {
        g.save.flags[o.flag] = true;
      }));
    }
  }

  /** 現在の移動を考慮した、キャラクターの描画位置（ピクセル） */
  private pos(m: Mover): [number, number] {
    const [dx, dy] = DIRS[m.facing];
    return [m.x * TILE - dx * m.progress, m.y * TILE - dy * m.progress];
  }

  render(ctx: CanvasRenderingContext2D): void {
    const art = this.art;
    const gr = this.ground;
    if (!this.ready || !art || !gr) {
      ctx.fillStyle = '#101018';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const frame = this.game.frame;
    const m = this.map;
    const [px, py] = this.pos(this.player);
    const cx = Math.round(Math.max(0, Math.min(m.w * TILE - W, px + TILE / 2 - W / 2)));
    const cy = Math.round(Math.max(0, Math.min(m.h * TILE - H, py + TILE / 2 - H / 2)));

    ctx.drawImage(gr.base, cx, cy, W, H, 0, 0, W, H);
    drawWater(ctx, gr, art, this.scratch, cx, cy, frame, m.w);

    // 立っている物を、足元の y 座標の順に描く
    const list: Drawable[] = [];
    const x0 = Math.floor(cx / TILE) - 2;
    const x1 = Math.floor((cx + W) / TILE) + 2;
    const y0 = Math.floor(cy / TILE) - 1;
    const y1 = Math.floor((cy + H) / TILE) + 3; // 木や柱は上にはみ出すので、画面より下の行も見る
    for (let ty = Math.max(0, y0); ty <= Math.min(m.h - 1, y1); ty++) {
      for (let tx = Math.max(0, x0); tx <= Math.min(m.w - 1, x1); tx++) {
        const id = tileAt(m, tx, ty);
        const sx = tx * TILE - cx;
        const sy = ty * TILE - cy;
        const foot = ty * TILE + TILE - 1;
        if (id === T.TREE) {
          const [img, jx, jy] = this.treeAt(art, tx, ty);
          list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1) + jx, sy + TILE - img.height + jy) });
        } else if (id === T.TALL) {
          const [img, jx, jy] = this.clumpAt(art, tx, ty);
          const dx = sx + 16 - (img.width >> 1) + jx + this.wobble(ty * m.w + tx);
          list.push({ y: ty * TILE + 18, draw: () => ctx.drawImage(img, dx, sy + TILE + 2 + jy - img.height) });
        } else if (id === T.ROCK) {
          const img = art.props.rock;
          list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1), sy + TILE - 2 - img.height) });
        } else if (id === T.SIGN) {
          const img = art.props.sign;
          list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1), sy + TILE - 1 - img.height) });
        } else if (id === T.RUIN) {
          const img = art.pillar[Math.floor(frame / 20) % art.pillar.length];
          list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1), sy + TILE - img.height) });
        } else if (id === T.FENCE) {
          const img = this.fence(tileAt(m, tx - 1, ty) === T.FENCE, tileAt(m, tx + 1, ty) === T.FENCE);
          list.push({ y: foot - 4, draw: () => ctx.drawImage(img, sx, sy) });
        }
      }
    }
    for (const o of m.objects) {
      const ox = o.x * TILE - cx;
      const oy = o.y * TILE - cy;
      if (o.kind === 'house') {
        const img = art.houses[o.sprite];
        const foot = (o.y + HOUSE_H) * TILE - 1;
        list.push({ y: foot, draw: () => ctx.drawImage(img, ox + ((HOUSE_W * TILE - img.width) >> 1), oy + HOUSE_H * TILE + 3 - img.height) });
      } else if (o.kind === 'decor') {
        const img = art.props[o.sprite];
        if (img) list.push({ y: o.y * TILE + TILE - 1, draw: () => ctx.drawImage(img, ox + 16 - (img.width >> 1), oy + TILE - 2 - img.height) });
      } else if (o.kind === 'npc') {
        list.push({ y: o.y * TILE + TILE - 2, draw: () => this.drawChar(ctx, art.npc, ox, oy, o.facing, 0) });
      } else if (o.kind === 'symbol' && !this.game.save.flags[o.flag]) {
        list.push({ y: o.y * TILE + TILE - 2, draw: () => this.drawSymbol(ctx, art.symbol, ox, oy, frame) });
      }
    }
    const pl = this.player;
    const stepFrame: 0 | 1 | 2 = pl.progress > TILE / 2 ? (pl.step ? 1 : 2) : 0;
    const plY = py + TILE - 2;
    list.push({ y: plY, draw: () => this.drawChar(ctx, art.player, px - cx, py - cy, pl.facing, stepFrame) });
    // 草むらの中にいるときは、足元を手前の草で隠す
    if (tileAt(m, pl.x, pl.y) === T.TALL && pl.progress < TILE / 2) {
      const [img, jx, jy] = this.clumpAt(art, pl.x, pl.y);
      const dx = pl.x * TILE - cx + 16 - (img.width >> 1) + jx + this.wobble(pl.y * m.w + pl.x);
      const top = img.height - GRASS_FRONT;
      list.push({
        y: plY + 0.5,
        draw: () => ctx.drawImage(img, 0, top, img.width, GRASS_FRONT, dx, pl.y * TILE - cy + TILE + 2 + jy - GRASS_FRONT, img.width, GRASS_FRONT),
      });
    }
    list.sort((a, b) => a.y - b.y).forEach((d) => d.draw());
  }

  /** 木の種類と、森の奥の木の位置のゆらぎ（当たり判定には影響しない） */
  private treeAt(art: FieldArt, tx: number, ty: number): [HTMLImageElement, number, number] {
    const m = this.map;
    const h = hash(tx, ty, 3);
    const border = tx < 2 || ty < 2 || tx >= m.w - 2 || ty >= m.h - 2;
    let kind: TreeKind = h < 0.22 ? 'pine' : h < 0.47 ? 'oak' : 'round';
    if (!border && hash(tx, ty, 4) < 0.5) kind = 'sakura';
    const inner = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => tileAt(m, tx + dx, ty + dy) === T.TREE);
    const jx = inner ? Math.floor(hash(tx, ty, 13) * 9) - 4 : 0;
    const jy = inner ? Math.floor(hash(tx, ty, 14) * 5) - 2 : 0;
    return [art.trees[kind], jx, jy];
  }

  /** 草むらの株の種類と、置く位置のゆらぎ（格子に並んで見えないように） */
  private clumpAt(art: FieldArt, tx: number, ty: number): [HTMLCanvasElement, number, number] {
    const img = art.tall[Math.floor(hash(tx, ty, 11) * art.tall.length)];
    return [img, Math.floor(hash(tx, ty, 12) * 7) - 3, Math.floor(hash(tx, ty, 15) * 3) - 1];
  }

  /** 草むらを通ったときの揺れ（ドット単位） */
  private wobble(tile: number): number {
    const v = this.shaking.get(tile);
    if (!v) return 0;
    return Math.round(Math.sin(v * 0.9) * (v / 9));
  }

  /** 木の柵（左右に柵が続くときは横木をつなぐ） */
  private fence(left: boolean, right: boolean): HTMLCanvasElement {
    const key = `${+left}${+right}`;
    let c = this.fences.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = TILE;
    c.height = TILE;
    const g = c.getContext('2d')!;
    const rail = (y: number) => {
      const xa = left ? 0 : 12;
      const xb = right ? TILE : 20;
      g.fillStyle = '#3a2414';
      g.fillRect(xa, y - 1, xb - xa, 6);
      g.fillStyle = '#9a6838';
      g.fillRect(xa, y, xb - xa, 4);
      g.fillStyle = '#c89058';
      g.fillRect(xa, y, xb - xa, 1);
      g.fillStyle = '#6a4424';
      g.fillRect(xa, y + 3, xb - xa, 1);
    };
    rail(10);
    rail(19);
    // 杭
    g.fillStyle = '#3a2414';
    g.fillRect(12, 4, 8, 26);
    g.fillStyle = '#8a5a30';
    g.fillRect(13, 5, 6, 24);
    g.fillStyle = '#b88250';
    g.fillRect(13, 5, 2, 23);
    g.fillStyle = '#d8a868';
    g.fillRect(13, 5, 6, 2);
    g.fillStyle = '#5a3a1e';
    g.fillRect(18, 7, 1, 22);
    this.fences.set(key, c);
    return c;
  }

  private drawChar(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, x: number, y: number, f: Facing, step: 0 | 1 | 2): void {
    const i = frameIndex(f, step);
    const rx = Math.round(x);
    const ry = Math.round(y);
    ctx.fillStyle = 'rgba(8,24,12,0.3)';
    ctx.fillRect(rx + 8, ry + TILE - 4, 16, 3);
    ctx.fillRect(rx + 10, ry + TILE - 5, 12, 5);
    ctx.drawImage(sheet, i * CHAR_W, 0, CHAR_W, CHAR_H, rx + ((TILE - CHAR_W) >> 1), ry + TILE - CHAR_H, CHAR_W, CHAR_H);
  }

  private drawSymbol(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, frame: number): void {
    // オーラ（つよい個体のしるし）
    const t = frame / 10;
    const mx = x + TILE / 2;
    ctx.fillStyle = 'rgba(120,240,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(mx, y + TILE - 4, 20 + Math.sin(t) * 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = t * 0.6 + (i * Math.PI * 2) / 7;
      const sx = mx + Math.cos(a) * 22;
      const sy = y + 6 + Math.sin(a * 1.3) * 12 - ((frame + i * 15) % 60) / 3;
      ctx.fillStyle = i % 2 ? '#c8ffff' : '#78e8f8';
      ctx.fillRect(Math.round(sx), Math.round(sy), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
    }
    const bob = Math.round(Math.sin(t * 0.8) * 1.5);
    ctx.drawImage(img, Math.round(mx - img.width / 2), y + TILE - 2 - img.height + bob);
  }
}
