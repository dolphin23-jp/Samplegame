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
import { buildTileset, drawEdges, drawHouse, drawTallGrassFront, SOLID, T, TILE } from './tiles';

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
      const speed = inp.down('b') ? 2 : 1;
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
    const ts = this.tilesets[Math.floor(frame / 32) % 2];
    const [px, py] = this.pos(this.player);
    const camX = Math.max(0, Math.min(this.map.w * TILE - W, px + TILE / 2 - W / 2));
    const camY = Math.max(0, Math.min(this.map.h * TILE - H, py + TILE / 2 - H / 2));
    const cx = Math.round(camX);
    const cy = Math.round(camY);
    const x0 = Math.floor(cx / TILE);
    const y0 = Math.floor(cy / TILE);
    for (let ty = y0; ty <= y0 + Math.ceil(H / TILE); ty++) {
      for (let tx = x0; tx <= x0 + Math.ceil(W / TILE); tx++) {
        const id = tileAt(this.map, tx, ty);
        const sx = tx * TILE - cx;
        const sy = ty * TILE - cy;
        ctx.drawImage(ts, id * TILE, 0, TILE, TILE, sx, sy, TILE, TILE);
        if (id === T.WATER || id === T.PATH) {
          drawEdges(ctx, id, sx, sy, {
            up: tileAt(this.map, tx, ty - 1), down: tileAt(this.map, tx, ty + 1),
            left: tileAt(this.map, tx - 1, ty), right: tileAt(this.map, tx + 1, ty),
          });
        }
      }
    }

    // 奥（上）にあるものから順に描く
    type Drawable = { y: number; draw: () => void };
    const list: Drawable[] = [];
    for (const o of this.map.objects) {
      if (o.kind === 'house') {
        list.push({ y: (o.y + 2) * TILE, draw: () => drawHouse(ctx, o.x * TILE - cx, o.y * TILE - cy, o.roof, o.roofD, o.door) });
      } else if (o.kind === 'npc') {
        list.push({ y: o.y * TILE, draw: () => this.drawChar(ctx, this.npcSheet, o.x * TILE - cx, o.y * TILE - cy, o.facing, 0) });
      } else if (o.kind === 'symbol' && !this.game.save.flags[o.flag]) {
        list.push({ y: o.y * TILE, draw: () => this.drawSymbol(ctx, o.x * TILE - cx, o.y * TILE - cy, frame) });
      }
    }
    const pl = this.player;
    const stepFrame: 0 | 1 | 2 = pl.progress > TILE / 2 ? (pl.step ? 1 : 2) : 0;
    list.push({ y: py, draw: () => this.drawChar(ctx, this.playerSheet, px - cx, py - cy, pl.facing, stepFrame) });
    list.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

    // 草むらの中にいるときは足元を草で隠す
    if (tileAt(this.map, pl.x, pl.y) === T.TALL && pl.progress < TILE / 2) {
      drawTallGrassFront(ctx, ts, pl.x * TILE - cx, pl.y * TILE - cy);
    }
  }

  private drawChar(ctx: CanvasRenderingContext2D, sheet: HTMLCanvasElement, x: number, y: number, f: Facing, step: 0 | 1 | 2): void {
    const i = frameIndex(f, step);
    ctx.drawImage(sheet, i * CHAR_W, 0, CHAR_W, CHAR_H, Math.round(x), Math.round(y) - (CHAR_H - TILE) - 1, CHAR_W, CHAR_H);
  }

  private drawSymbol(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
    // オーラ（つよい個体のしるし）
    const t = frame / 10;
    ctx.fillStyle = 'rgba(120,240,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(x + 8, y + 13, 11 + Math.sin(t) * 1.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const a = t * 0.6 + (i * Math.PI) / 2;
      const sx = x + 8 + Math.cos(a) * 12;
      const sy = y + 2 + Math.sin(a * 1.3) * 7 - ((frame + i * 15) % 60) / 6;
      ctx.fillStyle = i % 2 ? '#c8ffff' : '#78e8f8';
      ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
    }
    const bob = Math.round(Math.sin(t * 0.8) * 1.5);
    if (this.symbolImg) ctx.drawImage(this.symbolImg, x - 4, y - 10 + bob);
  }
}
