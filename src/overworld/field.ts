/**
 * フィールド画面: マップを歩き、看板・人・建物を調べ、草むらでモンスターと出会う。
 */
import { loadImage } from '../engine/assets';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { MessageScene } from '../ui/message';
import { StartMenu } from '../ui/startMenu';
import { BattleScene, type Encounter } from '../battle/battleScene';
import { buildCharSheet, CHAR_H, CHAR_W, frameIndex, NPC_PALETTE, PLAYER_PALETTE, type Facing } from './characters';
import { buildTestVillage, tileAt, type MapData, type MapObject } from './map';
import {
  ANIM_FRAMES, buildHouse, buildPillar, buildTileset, buildTree, drawEdges, drawShadow, drawTallGrassFront,
  HOUSE_OFF, PILLAR_OFF, SOLID, T, TILE, tileColumn, TREE_OFF,
} from './tiles';

const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

interface Mover {
  x: number;
  y: number;
  facing: Facing;
  /** 移動中の進み具合（ピクセル）。0 なら停止中 */
  progress: number;
  step: 0 | 1;
}

export class FieldScene extends Scene {
  private map: MapData;
  private tilesets: HTMLCanvasElement[] = [];
  private tree!: HTMLCanvasElement;
  private pillars: HTMLCanvasElement[] = [];
  private playerSheet!: HTMLCanvasElement;
  private npcSheet!: HTMLCanvasElement;
  private symbolImg: HTMLImageElement | null = null;
  private player: Mover;
  private turnTimer = 0;
  private bumpCooldown = 0;
  private encounterGrace = 2;
  private ready = false;

  constructor(game: Game) {
    super(game);
    this.map = buildTestVillage();
    const p = game.save.player;
    this.player = { x: p.x, y: p.y, facing: p.facing, progress: 0, step: 0 };
  }

  enter(): void {
    this.tilesets = buildTileset();
    this.tree = buildTree();
    this.pillars = [0, 1, 2, 3].map((f) => buildPillar(f));
    this.playerSheet = buildCharSheet(PLAYER_PALETTE);
    this.npcSheet = buildCharSheet(NPC_PALETTE);
    void loadImage('sprites/monsters/runemask_field.png').then((img) => { this.symbolImg = img; });
    this.ready = true;
    this.playFieldBgm();
  }

  resume(): void {
    this.game.input.clear();
  }

  playFieldBgm(): void {
    const bgm = this.map.bgm === 'route1' ? this.game.save.settings.routeBgm : this.map.bgm;
    void this.game.audio.playBgm(bgm, { fadeIn: 0.5 });
  }

  private objectAt(x: number, y: number): MapObject | undefined {
    return this.map.objects.find((o) => {
      if (o.kind === 'house') return x >= o.x && x < o.x + 4 && y >= o.y && y < o.y + 3;
      if (o.kind === 'symbol' && this.game.save.flags[o.flag]) return false;
      return o.x === x && o.y === y;
    });
  }

  private blocked(x: number, y: number): boolean {
    if (SOLID.has(tileAt(this.map, x, y))) return true;
    const o = this.objectAt(x, y);
    return !!o && o.kind !== 'sign';
  }

  update(): void {
    if (!this.ready) return;
    const g = this.game;
    const inp = g.input;
    const p = this.player;
    g.save.playSeconds += 1 / 60;
    if (this.bumpCooldown > 0) this.bumpCooldown--;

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
    if (tileAt(this.map, nx, ny) === T.TALL) g.audio.sfx('grass');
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
    const o = this.objectAt(tx, ty);
    const say = (text: string, then?: () => void) => g.scenes.push(new MessageScene(g, text, then));
    if (!o) return;
    if (o.kind === 'sign') say(o.text);
    else if (o.kind === 'house') {
      const doorX = o.x + o.door;
      if (tx === doorX && ty === o.y + 2 && p.facing === 'up') { g.audio.sfx('door'); say(o.text); }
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
    if (!this.ready) return;
    const frame = this.game.frame;
    const af = Math.floor(frame / 16) % ANIM_FRAMES;
    const ts = this.tilesets[af];
    const m = this.map;
    const [px, py] = this.pos(this.player);
    const camX = Math.max(0, Math.min(m.w * TILE - W, px + TILE / 2 - W / 2));
    const camY = Math.max(0, Math.min(m.h * TILE - H, py + TILE / 2 - H / 2));
    const cx = Math.round(camX);
    const cy = Math.round(camY);
    const x0 = Math.floor(cx / TILE);
    const y0 = Math.floor(cy / TILE);
    const x1 = x0 + Math.ceil(W / TILE);
    const y1 = y0 + Math.ceil(H / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const id = tileAt(m, tx, ty);
        const sx = tx * TILE - cx;
        const sy = ty * TILE - cy;
        ctx.drawImage(ts, tileColumn(id, tx, ty) * TILE, 0, TILE, TILE, sx, sy, TILE, TILE);
        if (id === T.WATER || id === T.PATH || id === T.FENCE) {
          const t = (dx: number, dy: number) => tileAt(m, tx + dx, ty + dy);
          drawEdges(ctx, id, sx, sy, tx, ty, {
            u: t(0, -1), d: t(0, 1), l: t(-1, 0), r: t(1, 0), ul: t(-1, -1), ur: t(1, -1), dl: t(-1, 1), dr: t(1, 1),
          }, af);
        }
      }
    }

    // 奥（上）にあるものから順に描く。並び順は足元の y 座標
    type Drawable = { y: number; draw: () => void };
    const list: Drawable[] = [];
    // 木と柱は上にはみ出すので、画面の 1 行下まで見る
    for (let ty = y0; ty <= y1 + 1; ty++) {
      for (let tx = x0 - 1; tx <= x1 + 1; tx++) {
        const id = tileAt(m, tx, ty);
        if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) continue;
        const sx = tx * TILE - cx;
        const sy = ty * TILE - cy;
        if (id === T.TREE) list.push({ y: ty * TILE + TILE - 1, draw: () => ctx.drawImage(this.tree, sx + TREE_OFF.x, sy + TREE_OFF.y) });
        else if (id === T.RUIN) list.push({ y: ty * TILE + TILE - 1, draw: () => ctx.drawImage(this.pillars[af], sx + PILLAR_OFF.x, sy + PILLAR_OFF.y) });
      }
    }
    for (const o of m.objects) {
      const ox = o.x * TILE - cx;
      const oy = o.y * TILE - cy;
      if (o.kind === 'house') {
        const img = buildHouse(o.roof, o.door);
        list.push({ y: (o.y + 3) * TILE - 1, draw: () => ctx.drawImage(img, ox + HOUSE_OFF.x, oy + HOUSE_OFF.y) });
      } else if (o.kind === 'npc') {
        list.push({ y: o.y * TILE + TILE - 2, draw: () => this.drawChar(ctx, this.npcSheet, ox, oy, o.facing, 0) });
      } else if (o.kind === 'symbol' && !this.game.save.flags[o.flag]) {
        list.push({ y: o.y * TILE + TILE - 2, draw: () => this.drawSymbol(ctx, ox, oy, frame) });
      }
    }
    const pl = this.player;
    const stepFrame: 0 | 1 | 2 = pl.progress > TILE / 2 ? (pl.step ? 1 : 2) : 0;
    list.push({ y: py + TILE - 2, draw: () => this.drawChar(ctx, this.playerSheet, px - cx, py - cy, pl.facing, stepFrame) });
    list.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

    // 草むらの中にいるときは足元を草で隠す
    if (tileAt(m, pl.x, pl.y) === T.TALL && pl.progress < TILE / 2) {
      drawTallGrassFront(ctx, ts, pl.x * TILE - cx, pl.y * TILE - cy);
    }
  }

  private drawChar(ctx: CanvasRenderingContext2D, sheet: HTMLCanvasElement, x: number, y: number, f: Facing, step: 0 | 1 | 2): void {
    const i = frameIndex(f, step);
    const rx = Math.round(x);
    const ry = Math.round(y);
    drawShadow(ctx, rx + TILE / 2, ry + TILE - 3, 8, 3);
    ctx.drawImage(sheet, i * CHAR_W, 0, CHAR_W, CHAR_H, rx + (TILE - CHAR_W) / 2, ry - (CHAR_H - TILE) - 2, CHAR_W, CHAR_H);
  }

  private drawSymbol(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
    // オーラ（つよい個体のしるし）
    const t = frame / 10;
    const mx = x + TILE / 2;
    ctx.fillStyle = 'rgba(120,240,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(mx, y + TILE - 3, 15 + Math.sin(t) * 2, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = t * 0.6 + (i * Math.PI) / 3;
      const sx = mx + Math.cos(a) * 17;
      const sy = y + 4 + Math.sin(a * 1.3) * 9 - ((frame + i * 15) % 60) / 4;
      ctx.fillStyle = i % 2 ? '#c8ffff' : '#78e8f8';
      ctx.fillRect(Math.round(sx), Math.round(sy), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
    }
    const bob = Math.round(Math.sin(t * 0.8) * 1.5);
    const img = this.symbolImg;
    if (img) ctx.drawImage(img, Math.round(mx - img.width / 2), y + TILE - 2 - img.height + bob);
  }
}
