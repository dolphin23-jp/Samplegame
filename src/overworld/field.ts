/**
 * フィールド画面: マップを歩き、人に話しかけ、トレーナーと目が合い、草むらでモンスターと出会う。
 * 描画の順: 地面（焼き込み済みの 1 枚絵）→ 水・溶岩 → 橋 → 立っている物（木・草むら・建物・人など）を足元の y 順に
 *           → 天気 → 暗さ → 地名の表示 → 暗転。
 * イベント（会話・移動・勝負など）は src/script/runner.ts の ScriptCtx から、このクラスの公開メソッドを呼んで動かす。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { MessageScene } from '../ui/message';
import { drawWindow, UI } from '../ui/window';
import { getMapDef } from '../world/maps';
import { TRAINERS } from '../world/trainers';
import type { MapObj, NpcObj, Script, SymbolObj, TrainerObj } from '../world/types';
import { BUILDINGS } from '../world/assets';
import type { Facing } from '../save/save';
import { CHAR_H, CHAR_W, frameIndex } from './characters';
import { doorOf, inside, type MapData, parseMap, present, staticBlocked, tileAt } from './map';
import { hash, SURF, T, TILE } from './tiles';
import { buildingImage, charSheet, loadFieldArt, propImage, specialTree, themeArt, type FieldArt, type Img } from './art';
import { buildGround, drawLiquids, type Ground } from './ground';
import { fillText, ScriptRunner } from '../script/runner';
import { monsterSprite } from '../game/sprites';
import { aliveCount, hasItem } from '../game/state';
import { displayName, isFainted, maxHp, speciesOf, type Monster } from '../game/monster';
import { StartMenu } from '../ui/startMenu';
import { battleBgFor, canDouble, DOUBLE_DECLINE, startWildBattle, trainerIntro } from '../battle/launch';
import { NUSHI } from '../world/nushi';
import { FieldTouch } from './fieldTouch';
import { arrive, dirTo, type Emote, type FollowState, followerMood, HOVER, moving, placeFollower, trailPos, trailStep, type TrailWorld } from './follower';
import { followSprite, FOLLOW_FRAMES } from './followArt';
import { playCry } from '../audio/cry';

export const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const OPPOSITE: Record<Facing, Facing> = { up: 'down', down: 'up', left: 'right', right: 'left' };
/** 草むらに立つと、足元からこの高さまでが手前の草に隠れる */
const GRASS_FRONT = 20;
/** つれあるきの 頭の上の しるし（ドット絵） */
const EMOTE_ICON: Record<Emote, { color: string; rows: string[] }> = {
  note: { color: '#3870d8', rows: ['...##..', '...###.', '...#.##', '...#..#', '...#...', '.###...', '####...', '.##....'] },
  heart: { color: '#e84868', rows: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'] },
  dots: { color: '#404858', rows: ['##..##..##', '##..##..##'] },
  exclaim: { color: '#e84838', rows: ['##', '##', '##', '##', '##', '..', '##'] },
  sweat: { color: '#48a0e0', rows: ['..#..', '..#..', '.###.', '#####', '#####', '.###.'] },
  zzz: { color: '#6070c0', rows: ['....####', '......#.', '.....#..', '########', '..#.....', '.#......', '####....'] },
};

export interface Actor {
  id: string;
  obj: MapObj | null;
  x: number;
  y: number;
  facing: Facing;
  /** 移動中の残り（ドット）。0 なら停止中 */
  progress: number;
  step: 0 | 1;
  /** 1 フレームに進むドット */
  speed: number;
  sprite: string;
  visible: boolean;
  /** 段差を飛び降りている（残りフレーム） */
  jump: number;
  path: Facing[];
  onDone: (() => void) | null;
  timer: number;
  home: { x: number; y: number };
  exclaim: number;
}

type Drawable = { y: number; draw: () => void };

export class FieldScene extends Scene {
  map!: MapData;
  private art: FieldArt | null = null;
  private ground: Ground | null = null;
  private scratch: HTMLCanvasElement;
  private fences = new Map<string, HTMLCanvasElement>();
  player: Actor;
  actors: Actor[] = [];
  /** 揺れている草むら（タイル番号 → 残りフレーム） */
  private shaking = new Map<number, number>();
  private turnTimer = 0;
  private bumpCooldown = 0;
  private encounterGrace = 2;
  private loading = true;
  /** 0 = 明るい、1 = まっくら */
  fade = 1;
  private fadeTarget = 0;
  private fadeSpeed = 0.08;
  private fadeWaiters: (() => void)[] = [];
  private shakeFrames = 0;
  private banner: { text: string; t: number } | null = null;
  surfing = false;
  runner: ScriptRunner;
  /** イベント中（プレイヤーは動かせない） */
  busy = 0;
  private weatherOverride: 'rain' | 'snow' | 'sand' | 'sun' | null | undefined = undefined;
  private particles: { x: number; y: number; v: number; s: number }[] = [];
  private lastMapName = '';
  private pendingWild = false;
  private walkSteps = 0;
  /** タッチ操作（タップした所へ歩く・スティック） */
  readonly touch: FieldTouch;
  /** つれあるき（手持ちの先頭が 1 マス うしろを ついて歩く。きまりは follower.ts） */
  follow: FollowState;
  /** 主人公が 最後に いた マス（動いたら つれあるきを 動かす） */
  private followLast = { x: 0, y: 0 };
  /** 主人公の 今の 1 歩の 長さ（ドット。0 なら 止まっている）と、その 進み具合（0〜1） */
  private followTotal = 0;
  private followT = 1;
  /** 頭の上の しるし（♪ など）。hold のあいだ（話している間）は 消さない */
  private followEmote: { kind: Emote; t: number; hold: boolean } | null = null;
  /** 出てきた・かくれたときの きらきら（マスの左上のドット） */
  private followPoof: { x: number; y: number; t: number } | null = null;
  /** 出てきてからの フレーム（ぴょんと はねる） */
  private followPop = 0;
  private followUid = '';

  constructor(game: Game) {
    super(game);
    const p = game.save.player;
    this.player = this.makeActor('player', null, p.x, p.y, p.facing, 'player');
    this.scratch = document.createElement('canvas');
    this.scratch.width = W;
    this.scratch.height = H;
    this.runner = new ScriptRunner(game, this);
    this.touch = new FieldTouch(game, this);
    this.follow = { x: p.x, y: p.y, facing: p.facing, hidden: true, fromX: p.x, fromY: p.y, jump: false };
  }

  private makeActor(id: string, obj: MapObj | null, x: number, y: number, facing: Facing, sprite: string): Actor {
    return {
      id, obj, x, y, facing, progress: 0, step: 0, speed: 2, sprite, visible: true, jump: 0, path: [], onDone: null,
      timer: Math.floor(Math.random() * 120), home: { x, y }, exclaim: 0,
    };
  }

  enter(): void {
    void this.loadMap(this.game.save.player.map, this.game.save.player.x, this.game.save.player.y, this.game.save.player.facing, true);
  }

  resume(): void {
    this.game.input.clear();
    this.touch.cancel();
    // てもちが かわったかもしれない（ならべかえ・つかまえた・ボックス）。つれあるきの絵を 先に 読んでおく
    for (const m of this.game.save.party) void followSprite.load(m.species);
  }

  // ------------------------------------------------------------ マップの読み込み
  /** マップを読み込む（暗転 → 読み込み → 明転）。最初の 1 回は暗転なし */
  async loadMap(id: string, x: number, y: number, facing: Facing, first = false): Promise<void> {
    this.loading = true;
    this.busy++;
    try {
      if (!first) await this.fadeOutAsync(8);
      const def = getMapDef(id);
      const m = parseMap(def);
      this.art = await loadFieldArt();
      this.ground = await buildGround(m, this.art);
      this.map = m;
      Object.assign(this.game.save.player, { map: id, x, y, facing });
      this.player.x = x;
      this.player.y = y;
      this.player.facing = facing;
      this.player.progress = 0;
      this.player.path = [];
      this.surfing = SURF.has(tileAt(m, x, y));
      this.shaking.clear();
      this.weatherOverride = undefined;
      this.particles = [];
      this.buildActors();
      this.resetFollower();
      const lead = this.followerLead();
      if (lead) await followSprite.load(lead.species);
      if (def.fly) this.game.save.flags[`visited_${id}`] = true;
      this.playFieldBgm();
      this.loading = false;
      if (def.onEnter) await this.runner.run(def.onEnter);
      if (!def.indoor && def.name !== this.lastMapName) this.banner = { text: fillText(this.game, def.name), t: 0 };
      this.lastMapName = def.name;
      await this.fadeInAsync(8);
    } finally {
      this.loading = false;
      this.busy--;
    }
  }

  private buildActors(): void {
    this.actors = [];
    const flags = this.game.save.flags;
    (this.map.def.objects ?? []).forEach((o, i) => {
      if (o.kind !== 'npc' && o.kind !== 'trainer') return;
      const id = (o.kind === 'npc' && o.id) || (o.kind === 'trainer' ? o.id ?? `trainer_${o.trainer}` : `obj${i}`);
      const a = this.makeActor(id, o, o.x, o.y, o.facing ?? 'down', o.sprite);
      a.visible = present(o, flags);
      a.speed = 2;
      this.actors.push(a);
    });
  }

  playFieldBgm(): void {
    void this.game.audio.playBgm(this.map.def.bgm, { fadeIn: 0.5 });
  }

  // ------------------------------------------------------------ 暗転
  fadeOutAsync(frames = 12): Promise<void> {
    this.fadeTarget = 1;
    this.fadeSpeed = 1 / Math.max(1, frames);
    if (this.fade === 1) return Promise.resolve();
    return new Promise((r) => this.fadeWaiters.push(r));
  }

  fadeInAsync(frames = 12): Promise<void> {
    this.fadeTarget = 0;
    this.fadeSpeed = 1 / Math.max(1, frames);
    if (this.fade === 0) return Promise.resolve();
    return new Promise((r) => this.fadeWaiters.push(r));
  }

  shake(frames: number): void {
    this.shakeFrames = frames;
  }

  setWeather(w: 'rain' | 'snow' | 'sand' | 'sun' | null): void {
    this.weatherOverride = w;
  }

  get weather(): 'rain' | 'snow' | 'sand' | 'sun' | null {
    return this.weatherOverride !== undefined ? this.weatherOverride : this.map?.def.weather ?? null;
  }

  // ------------------------------------------------------------ 人
  actor(id: string): Actor | undefined {
    if (id === 'player') return this.player;
    return this.actors.find((a) => a.id === id);
  }

  /** そのマスにいる人（見えている人だけ） */
  actorAt(x: number, y: number, except?: Actor): Actor | undefined {
    if (this.player !== except && this.player.x === x && this.player.y === y) return this.player;
    return this.actors.find((a) => a !== except && a.visible && a.x === x && a.y === y);
  }

  blocked(x: number, y: number, who: Actor): boolean {
    if (!inside(this.map, x, y)) return true;
    if (this.actorAt(x, y, who)) return true;
    const t = tileAt(this.map, x, y);
    // なみのり中は水の上を進めるが、水の上の岩・シンボル・道具などは通れない
    const overWater = who === this.player && this.surfing && SURF.has(t);
    return staticBlocked(this.map, x, y, this.game.save.flags, overWater);
  }

  /** 人を 1 マス動かす（届いたら onDone）。動けなければ false */
  stepActor(a: Actor, d: Facing, force = false): boolean {
    a.facing = d;
    const [dx, dy] = DIRS[d];
    const nx = a.x + dx;
    const ny = a.y + dy;
    if (!force && this.blocked(nx, ny, a)) return false;
    a.x = nx;
    a.y = ny;
    a.progress = TILE;
    a.step = a.step ? 0 : 1;
    if (tileAt(this.map, nx, ny) === T.TALL) {
      if (a === this.player) this.game.audio.sfx('grass');
      this.shaking.set(ny * this.map.w + nx, 18);
    }
    return true;
  }

  /** イベントで人を道順どおりに歩かせる */
  moveActor(id: string, path: string, speed = 2): Promise<void> {
    const a = this.actor(id);
    if (!a) return Promise.resolve();
    const map: Record<string, Facing> = { u: 'up', d: 'down', l: 'left', r: 'right' };
    a.path = [...path].map((c) => map[c]).filter(Boolean);
    a.speed = speed;
    return new Promise((r) => { a.onDone = r; });
  }

  private updateActor(a: Actor): void {
    if (a.exclaim > 0) a.exclaim--;
    if (a.jump > 0) a.jump--;
    if (a.progress > 0) {
      a.progress = Math.max(0, a.progress - a.speed);
      if (a.progress === 0 && a === this.player) this.onPlayerStep();
      return;
    }
    if (a.path.length) {
      const d = a.path[0];
      // イベント中の移動は、人が重なっても進める（ふさがっていたら少し待つ）
      if (this.stepActor(a, d) || this.forceStep(a, d)) a.path.shift();
      return;
    }
    if (a.onDone) {
      const f = a.onDone;
      a.onDone = null;
      a.speed = 2;
      f();
      return;
    }
    if (a === this.player || this.busy || !a.visible) return;
    // ふだんの動き
    const o = a.obj as NpcObj | TrainerObj | null;
    const mode = o && o.kind === 'npc' ? o.move ?? 'look' : 'still';
    if (mode === 'still') return;
    if (--a.timer > 0) return;
    a.timer = 80 + Math.floor(Math.random() * 160);
    const dirs: Facing[] = ['up', 'down', 'left', 'right'];
    const d = dirs[Math.floor(Math.random() * 4)];
    if (mode === 'look') { a.facing = d; return; }
    const [dx, dy] = DIRS[d];
    if (Math.abs(a.x + dx - a.home.x) > 2 || Math.abs(a.y + dy - a.home.y) > 2) { a.facing = d; return; }
    this.stepActor(a, d);
  }

  private forceStep(a: Actor, d: Facing): boolean {
    const [dx, dy] = DIRS[d];
    // 主人公とだけ重なっているときは待つ。地形でふさがっていても、イベントの移動は進める
    if (this.actorAt(a.x + dx, a.y + dy, a)) return false;
    return this.stepActor(a, d, true);
  }

  // ------------------------------------------------------------ 毎フレーム
  update(): void {
    const g = this.game;
    // 暗転
    if (this.fade !== this.fadeTarget) {
      this.fade = this.fadeTarget > this.fade ? Math.min(this.fadeTarget, this.fade + this.fadeSpeed) : Math.max(this.fadeTarget, this.fade - this.fadeSpeed);
      if (this.fade === this.fadeTarget) { const ws = this.fadeWaiters; this.fadeWaiters = []; ws.forEach((f) => f()); }
    }
    if (this.loading || !this.ground) return;
    g.save.playSeconds += 1 / 60;
    if (this.shakeFrames > 0) this.shakeFrames--;
    if (this.bumpCooldown > 0) this.bumpCooldown--;
    if (this.banner && ++this.banner.t > 170) this.banner = null;
    for (const [k, v] of this.shaking) { if (v <= 1) this.shaking.delete(k); else this.shaking.set(k, v - 1); }
    this.updateWeather();
    for (const a of this.actors) this.updateActor(a);
    this.updateActor(this.player);
    this.touch.frame();
    const idle = !(this.player.progress > 0 || this.player.path.length || this.player.onDone);
    if (idle && !this.busy && !this.runner.running) this.playerInput();
    this.updateFollower();
  }

  private playerInput(): void {
    const g = this.game;
    const inp = g.input;
    const p = this.player;
    if (inp.pressed('start')) {
      g.audio.sfx('menu');
      g.scenes.push(new StartMenu(g, this));
      return;
    }
    if (inp.pressed('a')) {
      this.touch.cancel();
      this.interact();
      return;
    }
    const d = inp.dir() as Facing | null;
    // キーボード・パッドで動かしたら タッチの道は やめる。動かしていなければ タッチの道・スティック
    if (d) this.touch.cancel();
    else if (this.touch.step()) return;
    if (!d) { this.turnTimer = 0; return; }
    if (d !== p.facing) {
      p.facing = d;
      this.turnTimer = 5; // 少しだけ押すと向きだけ変わる
      return;
    }
    if (this.turnTimer > 0) { this.turnTimer--; return; }
    p.speed = inp.down('b') && !this.surfing ? 4 : 2;
    this.tryMove(d);
  }

  tryMove(d: Facing): void {
    const g = this.game;
    const p = this.player;
    const [dx, dy] = DIRS[d];
    const nx = p.x + dx;
    const ny = p.y + dy;
    const def = this.map.def;
    // マップの端 → となりのマップ
    if (!inside(this.map, nx, ny)) {
      const e = d === 'up' ? def.edges?.n : d === 'down' ? def.edges?.s : d === 'left' ? def.edges?.w : def.edges?.e;
      if (e) { void this.crossEdge(d, e.to, e.offset ?? 0); return; }
      // 出口のマットの上で外へ向かう
      const w = this.warpAt(p.x, p.y);
      if (w) { void this.doWarp(w.to, w.tx, w.ty, w.facing ?? d, w.entry); return; }
      this.bump();
      return;
    }
    // 段差（下向きだけ飛び降りられる）
    const t = tileAt(this.map, nx, ny);
    if (t === T.LEDGE) {
      if (d === 'down' && !this.blocked(nx, ny + 1, p)) {
        g.audio.sfx('jump');
        p.facing = d;
        p.x = nx;
        p.y = ny + 1;
        p.progress = TILE * 2;
        p.jump = 16;
        p.step = p.step ? 0 : 1;
        return;
      }
      this.bump();
      return;
    }
    // 水の上から陸へ
    if (this.surfing && !SURF.has(t) && !this.blocked(nx, ny, p)) {
      this.surfing = false;
    }
    if (this.blocked(nx, ny, p)) {
      // 扉の上で外へ出る（屋内のマット）
      const w = this.warpAt(p.x, p.y);
      if (w && d === 'down') { void this.doWarp(w.to, w.tx, w.ty, w.facing ?? d, w.entry); return; }
      this.bump();
      return;
    }
    this.stepActor(p, d);
  }

  private bump(): void {
    if (this.bumpCooldown === 0) { this.game.audio.sfx('bump'); this.bumpCooldown = 16; }
  }

  private async crossEdge(d: Facing, to: string, offset: number): Promise<void> {
    const p = this.player;
    const target = parseMap(getMapDef(to));
    let x = p.x;
    let y = p.y;
    if (d === 'up') { x += offset; y = target.h - 1; }
    else if (d === 'down') { x += offset; y = 0; }
    else if (d === 'left') { x = target.w - 1; y += offset; }
    else { x = 0; y += offset; }
    await this.loadMap(to, x, y, d);
  }

  /** そのマスの出入口（建物の扉・warps） */
  warpAt(x: number, y: number): { to: string; tx: number; ty: number; facing?: Facing; entry?: string } | null {
    for (const w of this.map.def.warps ?? []) if (w.x === x && w.y === y) return w;
    for (const o of this.map.def.objects ?? []) {
      if (o.kind !== 'building' || !o.to || !present(o, this.game.save.flags)) continue;
      const [dx, dy] = doorOf(o);
      if (dx === x && dy === y) return { to: o.to, tx: o.tx ?? 0, ty: o.ty ?? 0, facing: 'up' };
    }
    return null;
  }

  async doWarp(to: string, x: number, y: number, facing: Facing, entry?: string): Promise<void> {
    if (entry) {
      const e = getMapDef(to).entries?.[entry];
      if (e) { x = e.x; y = e.y; facing = e.facing ?? facing; }
      else console.warn(`入口 ${to}#${entry} が ありません`);
    }
    this.game.audio.sfx('door');
    await this.loadMap(to, x, y, facing);
  }

  /** 1 マス歩き終わった */
  private onPlayerStep(): void {
    const p = this.player;
    const g = this.game;
    Object.assign(g.save.player, { x: p.x, y: p.y, facing: p.facing });
    // イベントで歩かされているあいだは、出入口・イベント・視線・草むらを動かさない（イベントの重なりを防ぐ）
    if (this.runner.running > 0) return;
    // 出入口（屋内の出口マットは、下に歩いて踏んだときだけ。入ってきた直後に戻されないように）
    const w = this.warpAt(p.x, p.y);
    if (w && (tileAt(this.map, p.x, p.y) !== T.MAT || p.facing === 'down')) {
      void this.doWarp(w.to, w.tx, w.ty, w.facing ?? p.facing, w.entry);
      return;
    }
    // 踏むと動くイベント
    for (const o of this.map.def.objects ?? []) {
      if (o.kind !== 'trigger' || !present(o, g.save.flags)) continue;
      if (p.x >= o.x && p.x < o.x + (o.w ?? 1) && p.y >= o.y && p.y < o.y + (o.h ?? 1)) {
        void this.runner.run(o.script);
        return;
      }
    }
    // トレーナーの視線
    if (this.checkTrainers()) return;
    // いっしょに歩くと なかよくなる（64 歩ごとに +1）
    this.walkSteps = (this.walkSteps + 1) % 64;
    if (this.walkSteps === 0) for (const m of g.save.party) if (m.hp > 0) m.friendship = Math.min(255, m.friendship + 1);
    // むしよけ
    if (g.save.repel > 0) {
      g.save.repel--;
      if (g.save.repel === 0) g.scenes.push(new MessageScene(g, 'むしよけの こうかが きれた。'));
    }
    if (this.encounterGrace > 0) { this.encounterGrace--; return; }
    this.checkEncounter();
  }

  private checkEncounter(): void {
    const p = this.player;
    const enc = this.map.def.encounters;
    if (!enc || aliveCount(this.game.save) === 0) return;
    const t = tileAt(this.map, p.x, p.y);
    let table = null;
    let rate = 0;
    let place: 'grass' | 'cave' | 'water' = 'grass';
    if (this.surfing && enc.water) { table = enc.water; rate = 1 / 12; place = 'water'; }
    else if (t === T.TALL && enc.grass) { table = enc.grass; rate = 1 / 10; }
    else if ((t === T.CAVE || t === T.DIRT || t === T.ASH || t === T.SNOW || t === T.ICE || t === T.RUIN || t === T.PAVE) && enc.cave) { table = enc.cave; rate = 1 / 14; place = 'cave'; }
    if (!table || !table.length) return;
    if (Math.random() >= (this.map.def.rate ?? rate)) return;
    let roll = Math.random() * table.reduce((s, e) => s + e.weight, 0);
    const e = table.find((x) => (roll -= x.weight) < 0) ?? table[0];
    const level = e.min + Math.floor(Math.random() * (e.max - e.min + 1));
    if (this.game.save.repel > 0) {
      const lead = this.game.save.party.find((m) => !isFainted(m));
      if (lead && level < lead.level) return;
    }
    if (this.pendingWild) return;
    this.pendingWild = true;
    void this.runner.run(async () => {
      await startWildBattle(this.game, this, e.species, level, { place, bg: battleBgFor(this.map.def, place) });
      this.encounterGrace = 2;
      this.pendingWild = false;
    });
  }

  /** トレーナーの視線に入ったか。入っていれば勝負のイベントを始めて true */
  private checkTrainers(): boolean {
    const p = this.player;
    for (const a of this.actors) {
      const o = a.obj;
      if (!o || o.kind !== 'trainer' || !a.visible || o.sight <= 0) continue;
      if (this.game.save.flags[`trainer_${o.trainer}`]) continue;
      // ダブルの トレーナーは こちらが 2 体 たたかえない ときは 声を かけてこない（話しかけると ことわる）
      if (TRAINERS[o.trainer]?.format === 'double' && !canDouble(this.game)) continue;
      const [dx, dy] = DIRS[a.facing];
      // 水の上を 見通せるのは、自分が 水の上にいる（スイマーなど）か、プレイヤーが なみのり中のとき。
      // 岸の トレーナーは 水ぎわまでしか 歩いてこない（水の上は 歩かない）。水の上の岩や 人では さえぎられる
      const swimmer = SURF.has(tileAt(this.map, a.x, a.y));
      const overWater = swimmer || this.surfing;
      let walk = 0;
      let walking = true;
      for (let k = 1; k <= o.sight; k++) {
        const x = a.x + dx * k;
        const y = a.y + dy * k;
        if (x === p.x && y === p.y) {
          void this.runner.run(async (s) => this.trainerEncounter(s, a, o, walk));
          return true;
        }
        const water = SURF.has(tileAt(this.map, x, y));
        if (this.actorAt(x, y, a) || staticBlocked(this.map, x, y, this.game.save.flags, overWater && water)) break;
        if (water && !swimmer) walking = false;
        if (walking) walk++;
      }
    }
    return false;
  }

  /** トレーナーと勝負する（視線に入った・話しかけた） */
  async trainerEncounter(s: Parameters<Script>[0], a: Actor, o: TrainerObj, walk: number): Promise<void> {
    const tr = TRAINERS[o.trainer];
    if (!tr) { await s.say(`（トレーナー ${o.trainer} が みつかりません）`); return; }
    // ダブル: たたかえる モンスターが 2 体 いなければ ことわる
    if (tr.format === 'double' && !canDouble(this.game)) { await s.say(tr.decline ?? DOUBLE_DECLINE, `${tr.cls} ${tr.name}`); return; }
    if (tr.eyeBgm) s.bgm(tr.eyeBgm);
    // 2 人組は もう 1 人も こちらに 気づく
    const pair = this.actors.find((b) => b !== a && b.visible && b.obj?.kind === 'trainer' && b.obj.trainer === o.trainer);
    if (pair) pair.exclaim = Math.max(pair.exclaim, 40);
    await s.exclaim(a.id);
    if (walk > 0) {
      const c: Record<Facing, string> = { up: 'u', down: 'd', left: 'l', right: 'r' };
      await this.moveActor(a.id, c[a.facing].repeat(walk));
    }
    this.player.facing = OPPOSITE[a.facing];
    await s.say(trainerIntro(tr, this.game.save.badges.length), `${tr.cls} ${tr.name}`);
    await s.battle(o.trainer);
  }

  // ------------------------------------------------------------ つれあるき
  /** つれあるきに 出る 手持ち（せっていが OFF・全員 たおれている なら null） */
  followerLead(): Monster | null {
    if (this.game.save.settings.follower === false || this.map?.def.noFollower) return null;
    return this.game.save.party.find((m) => !isFainted(m)) ?? null;
  }

  /** つれあるきから見た マップ（人は よけるが、当たり判定には 入らない） */
  private followWorld(): TrailWorld {
    const m = this.map;
    const flags = this.game.save.flags;
    return {
      canStand: (x, y) => {
        if (!inside(m, x, y) || staticBlocked(m, x, y, flags)) return false;
        const t = tileAt(m, x, y);
        if (SURF.has(t) || t === T.LEDGE || this.warpAt(x, y)) return false;
        return !this.actors.some((a) => a.visible && a.x === x && a.y === y);
      },
      water: (x, y) => SURF.has(tileAt(m, x, y)),
    };
  }

  /** マップに入った: 主人公の うしろに 置く（立てなければ 足もとに かくれる） */
  private resetFollower(): void {
    const p = this.player;
    this.follow = placeFollower(p.x, p.y, p.facing, this.followWorld(), this.surfing);
    this.followLast = { x: p.x, y: p.y };
    this.followTotal = 0;
    this.followT = 1;
    this.followEmote = null;
    this.followPoof = null;
    this.followPop = 0;
    this.followUid = this.followerLead()?.uid ?? '';
  }

  /** 毎フレーム: 主人公が 動き出したら ついていく。進み具合は 主人公の 歩きに そろえる */
  private updateFollower(): void {
    const p = this.player;
    const before = this.follow;
    let f = before;
    const last = this.followLast;
    if (p.x !== last.x || p.y !== last.y) {
      const n = Math.abs(p.x - last.x) + Math.abs(p.y - last.y);
      const straight = p.x === last.x || p.y === last.y;
      if (p.progress > 0 && (n === 1 || (n === 2 && straight))) {
        // ふつうの 1 歩・段差の とびおり
        f = trailStep(f, last, p, this.followWorld(), this.surfing);
        this.followTotal = p.progress;
        if (moving(f) && tileAt(this.map, f.x, f.y) === T.TALL) this.shaking.set(f.y * this.map.w + f.x, 18);
      } else {
        // イベントで 主人公が 移された: うしろに 置きなおす
        f = placeFollower(p.x, p.y, p.facing, this.followWorld(), this.surfing);
        this.followTotal = 0;
      }
      this.followLast = { x: p.x, y: p.y };
    }
    this.followT = this.followTotal > 0 ? 1 - p.progress / this.followTotal : 1;
    if (this.followT >= 1) { f = arrive(f); this.followTotal = 0; }
    // 人が つれあるきの マスへ 入ってきたら、いったん 主人公の 足もとに かくれる（次の 1 歩で 出てくる）
    if (!f.hidden && !moving(f) && this.actors.some((a) => a.visible && a.x === f.x && a.y === f.y)) {
      f = { ...f, x: p.x, y: p.y, fromX: p.x, fromY: p.y, hidden: true, jump: false };
    }
    // 先頭が 入れかわった（たおれた・ならべかえた・せってい）
    const lead = this.followerLead();
    const uid = lead?.uid ?? '';
    const shown = !!lead && !f.hidden;
    const wasShown = !!this.followUid && !before.hidden;
    if (shown !== wasShown || (shown && uid !== this.followUid)) {
      const at = shown ? f : before;
      this.followPoof = { x: at.x * TILE, y: at.y * TILE, t: 0 };
      if (shown) this.followPop = 1;
    }
    this.followUid = uid;
    this.follow = f;
    if (this.followPop > 0 && ++this.followPop > 14) this.followPop = 0;
    if (this.followPoof && ++this.followPoof.t > 16) this.followPoof = null;
    const e = this.followEmote;
    if (e && ++e.t > 40 && !e.hold) this.followEmote = null;
  }

  /** そのマスに 見えている つれあるきが 立っているか */
  followerAt(x: number, y: number): boolean {
    const f = this.follow;
    return !moving(f) && f.x === x && f.y === y && !!this.followerRect();
  }

  /** つれあるきの絵の 範囲（マップの ドット）。見えていなければ null */
  private followerRect(): { x: number; y: number; w: number; h: number; foot: number } | null {
    const lead = this.followerLead();
    const f = this.follow;
    if (!lead || f.hidden || !this.player.visible) return null;
    const img = followSprite.get(lead.species);
    if (!img) return null;
    const fw = img.width / FOLLOW_FRAMES;
    const { x, y } = trailPos(f, this.followT, TILE);
    const lift = HOVER.has(lead.species) ? 5 : 0;
    return { x: x + (TILE - fw) / 2, y: y + TILE - 2 - img.height - lift, w: fw, h: img.height, foot: y + TILE - 2 };
  }

  /**
   * タップした所（マップの ドット）が つれあるきか。主人公と 重なる所は、手前に 描かれているほうを 優先する
   * （主人公の絵は マスの下から 44 ドット・はば 20 ドットくらい）。
   */
  followerTapped(mx: number, my: number): boolean {
    const r = this.followerRect();
    if (!r || moving(this.follow)) return false;
    const pad = 3;
    if (mx < r.x - pad || mx >= r.x + r.w + pad || my < r.y - pad || my >= r.y + r.h + pad) return false;
    const p = this.player;
    const px = p.x * TILE;
    const py = p.y * TILE;
    const onPlayer = mx >= px + 6 && mx < px + TILE - 6 && my >= py + TILE - 46 && my < py + TILE;
    return !onPlayer || r.foot > py + TILE - 2;
  }

  /** つれあるきに 話しかける（A で むかいあう・タップ） */
  talkToFollower(): void {
    const g = this.game;
    const lead = this.followerLead();
    const f = this.follow;
    const p = this.player;
    if (!lead || f.hidden || moving(f) || this.runner.running) return;
    if (f.x !== p.x || f.y !== p.y) {
      p.facing = dirTo(p.x, p.y, f.x, f.y);
      f.facing = dirTo(f.x, f.y, p.x, p.y);
    }
    const sp = speciesOf(lead);
    const def = this.map.def;
    const mood = followerMood({
      name: displayName(lead), player: g.save.name, types: sp.types, friendship: lead.friendship,
      hp: lead.hp, maxHp: maxHp(lead), status: lead.status, weather: this.weather, theme: def.theme,
      indoor: !!def.indoor, dark: !!def.dark, roll: Math.random(),
    });
    const emote = { kind: mood.emote, t: 0, hold: true };
    this.followEmote = emote;
    void this.runner.run(async (s) => {
      void playCry(g, lead.species).catch(() => undefined);
      await s.wait(26);
      await s.say(mood.text);
      emote.hold = false;
      emote.t = Math.max(emote.t, 30);
    });
  }

  // ------------------------------------------------------------ 調べる・話す
  interact(): void {
    const g = this.game;
    const p = this.player;
    const [dx, dy] = DIRS[p.facing];
    let tx = p.x + dx;
    let ty = p.y + dy;
    // カウンターの向こうの人
    if (tileAt(this.map, tx, ty) === T.COUNTER) { tx += dx; ty += dy; }
    const a = this.actorAt(tx, ty, p);
    if (a && a.obj) {
      const o = a.obj;
      if (o.kind === 'npc') {
        if ((o.move ?? 'look') !== 'still' || o.script || o.text) a.facing = OPPOSITE[p.facing];
        if (o.script) void this.runner.run(o.script);
        else if (o.text) void this.runner.run(async (s) => s.say(o.text!));
        return;
      }
      if (o.kind === 'trainer') {
        a.facing = OPPOSITE[p.facing];
        if (g.save.flags[`trainer_${o.trainer}`]) {
          const tr = TRAINERS[o.trainer];
          void this.runner.run(async (s) => s.say(o.after ?? tr?.after ?? '……', tr ? `${tr.cls} ${tr.name}` : undefined));
        } else void this.runner.run(async (s) => this.trainerEncounter(s, a, o, 0));
        return;
      }
    }
    const flags = g.save.flags;
    for (const o of this.map.def.objects ?? []) {
      if (!present(o, flags)) continue;
      if (o.kind === 'building') {
        const b = BUILDINGS[o.sprite];
        if (tx >= o.x && tx < o.x + b.w && ty >= o.y && ty < o.y + b.h) {
          if (!o.to) void this.runner.run(async (s) => s.say(o.locked ?? 'カギが かかっている。'));
          return;
        }
        continue;
      }
      const big = o.kind === 'decor' && (o.w || o.h);
      if (big ? !(tx >= o.x && ty >= o.y && tx < o.x + (o.w ?? 1) && ty < o.y + (o.h ?? 1)) : o.x !== tx || o.y !== ty) continue;
      switch (o.kind) {
        case 'sign': void this.runner.run(async (s) => s.say(o.text)); return;
        case 'decor':
          if (o.script) void this.runner.run(o.script);
          else if (o.text) void this.runner.run(async (s) => s.say(o.text!));
          return;
        case 'item':
          void this.runner.run(async (s) => {
            s.set(o.flag);
            s.sfx('confirm');
            await s.give(o.item, o.count ?? 1);
          });
          return;
        case 'symbol':
          void this.runner.run(async (s) => this.symbolEncounter(s, o));
          return;
      }
    }
    // うしろを ついてくる 手持ち
    if (this.followerAt(p.x + dx, p.y + dy)) { this.talkToFollower(); return; }
    // 水に向かって A → うしおボード
    if (SURF.has(tileAt(this.map, tx, ty)) && !this.surfing) {
      void this.runner.run(async (s) => {
        if (!hasItem(g.save, 'tide_board')) { await s.say('みずが ひろがっている。'); return; }
        if (!(await s.yesno('うしおボードに のって みずの うえを すすみますか？'))) return;
        this.surfing = true;
        await this.moveActor('player', { up: 'u', down: 'd', left: 'l', right: 'r' }[p.facing]);
      });
    }
  }

  private async symbolEncounter(s: Parameters<Script>[0], o: SymbolObj): Promise<void> {
    await s.say(o.text);
    await s.cry(o.species);
    const r = await s.wild(o.species, o.level, { legend: o.legend, moves: o.moves, noRun: o.legend, build: o.build ?? NUSHI[o.flag] });
    if (r === 'win' || r === 'caught') s.set(o.flag);
  }

  /** 主人公の前のマス */
  front(): [number, number] {
    const [dx, dy] = DIRS[this.player.facing];
    return [this.player.x + dx, this.player.y + dy];
  }

  // ------------------------------------------------------------ 天気
  private updateWeather(): void {
    const w = this.weather;
    if (w !== 'rain' && w !== 'snow' && w !== 'sand') { this.particles.length = 0; return; }
    const want = w === 'rain' ? 90 : w === 'snow' ? 70 : 60;
    while (this.particles.length < want) {
      this.particles.push({ x: Math.random() * (W + 80), y: Math.random() * H, v: 0.6 + Math.random() * 0.8, s: Math.random() });
    }
    for (const pt of this.particles) {
      if (w === 'rain') { pt.x -= 2 * pt.v; pt.y += 9 * pt.v; }
      else if (w === 'snow') { pt.x += Math.sin((this.game.frame + pt.s * 100) / 30) * 0.5 - 0.2; pt.y += 0.9 * pt.v; }
      else { pt.x -= 6 * pt.v; pt.y += 1.2 * pt.v; }
      if (pt.y > H + 4 || pt.x < -10) { pt.x = Math.random() * (W + 80); pt.y = -8; }
    }
  }

  // ------------------------------------------------------------ 描画
  /** 現在の移動を考慮した、キャラクターの描画位置（ドット） */
  private pos(a: Actor): [number, number] {
    const [dx, dy] = DIRS[a.facing];
    let y = a.y * TILE - dy * a.progress;
    if (a.jump > 0) y -= Math.round(Math.sin((a.jump / 16) * Math.PI) * 10);
    return [a.x * TILE - dx * a.progress, y];
  }

  render(ctx: CanvasRenderingContext2D): void {
    const art = this.art;
    const gr = this.ground;
    if (!art || !gr || !this.map) {
      ctx.fillStyle = '#101018';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const frame = this.game.frame;
    const m = this.map;
    const theme = m.def.theme;
    const [px, py] = this.pos(this.player);
    const mw = m.w * TILE;
    const mh = m.h * TILE;
    // カメラ（マップが画面より小さいときは真ん中に置く）
    const offX = mw < W ? Math.floor((W - mw) / 2) : 0;
    const offY = mh < H ? Math.floor((H - mh) / 2) : 0;
    let cx = mw < W ? 0 : Math.round(Math.max(0, Math.min(mw - W, px + TILE / 2 - W / 2)));
    let cy = mh < H ? 0 : Math.round(Math.max(0, Math.min(mh - H, py + TILE / 2 - H / 2)));
    if (this.shakeFrames > 0) { cx += (frame % 4 < 2 ? 2 : -2); cy += (frame % 6 < 3 ? 1 : -1); }
    ctx.fillStyle = '#08080c';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(offX, offY);
    ctx.drawImage(gr.base, Math.max(0, cx), Math.max(0, cy), Math.min(W, mw), Math.min(H, mh), 0, 0, Math.min(W, mw), Math.min(H, mh));
    ctx.restore();
    drawLiquids(ctx, gr, this.scratch, cx, cy, frame, m.w, offX, offY);
    if (gr.over) ctx.drawImage(gr.over, -cx + offX, -cy + offY);

    const ox = offX - cx;
    const oy = offY - cy;
    const ta = themeArt(art, theme);
    const list: Drawable[] = [];
    const x0 = Math.floor(cx / TILE) - 2;
    const x1 = Math.floor((cx + W) / TILE) + 2;
    const y0 = Math.floor(cy / TILE) - 1;
    const y1 = Math.floor((cy + H) / TILE) + 4;
    for (let ty = Math.max(0, y0); ty <= Math.min(m.h - 1, y1); ty++) {
      for (let tx = Math.max(0, x0); tx <= Math.min(m.w - 1, x1); tx++) {
        const id = tileAt(m, tx, ty);
        const sx = tx * TILE + ox;
        const sy = ty * TILE + oy;
        const foot = ty * TILE + TILE - 1;
        if (id === T.TREE) {
          const [img, jx, jy] = this.treeAt(ta.trees, tx, ty);
          list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1) + jx, sy + TILE - img.height + jy) });
        } else if (id === T.PINE || id === T.PALM) {
          const img = specialTree(art, id === T.PINE ? 'pine_snow' : 'palm');
          const jx = Math.floor(hash(tx, ty, 13) * 5) - 2;
          list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1) + jx, sy + TILE - img.height) });
        } else if (id === T.TALL) {
          const [img, jx, jy] = this.clumpAt(ta.tall, tx, ty);
          const dx = sx + 16 - (img.width >> 1) + jx + this.wobble(ty * m.w + tx);
          list.push({ y: ty * TILE + 18, draw: () => ctx.drawImage(img, dx, sy + TILE + 2 + jy - img.height) });
        } else if (id === T.ROCK) {
          const img = theme === 'cave' || theme === 'volcano' || theme === 'mountain' ? propImage(art, 'boulder') : art.props.rock;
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
    const flags = this.game.save.flags;
    for (const o of m.def.objects ?? []) {
      if (!present(o, flags)) continue;
      const sx = o.x * TILE + ox;
      const sy = o.y * TILE + oy;
      // 背の高い 建物や 置き物は 上の はしが 画面の 外でも 足もとが 見えて いれば 描く
      const oh = o.kind === 'building' ? BUILDINGS[o.sprite].h * TILE : o.kind === 'decor' ? (o.h ?? 1) * TILE : TILE;
      if (sx < -320 || sx > W + 64 || sy + oh < -64 || sy > H + 320) continue;
      if (o.kind === 'building') {
        const b = BUILDINGS[o.sprite];
        const img = buildingImage(o.sprite, b.w, b.h);
        const foot = (o.y + b.h) * TILE - 1;
        // 絵の扉は絵の真ん中にあるので、扉のマスの真ん中にそろえる（幅が偶数の建物は半マス右へ）
        list.push({ y: foot, draw: () => ctx.drawImage(img, sx + b.door[0] * TILE + (TILE >> 1) - (img.width >> 1), sy + b.h * TILE + 3 - img.height) });
      } else if (o.kind === 'decor') {
        const img = propImage(art, o.sprite);
        const flat = o.sprite === 'rug' || o.sprite === 'window';
        const fw = o.w ?? 1;
        const fh = o.h ?? 1;
        const y = flat ? o.y * TILE : (o.y + fh) * TILE - 1;
        list.push({ y, draw: () => ctx.drawImage(img, sx + ((fw * TILE) >> 1) - (img.width >> 1), sy + fh * TILE - 2 - img.height + (flat ? 2 : 0)) });
      } else if (o.kind === 'sign' && o.style !== 'none') {
        const img = o.style === 'board' ? propImage(art, 'sign_board') : art.props.sign;
        list.push({ y: o.y * TILE + TILE - 1, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1), sy + TILE - 1 - img.height) });
      } else if (o.kind === 'item' && !o.hidden) {
        list.push({ y: o.y * TILE + TILE - 2, draw: () => this.drawCapsule(ctx, sx, sy) });
      } else if (o.kind === 'symbol') {
        list.push({ y: o.y * TILE + TILE - 2, draw: () => this.drawSymbol(ctx, o, sx, sy, frame) });
      }
    }
    this.followerDrawables(ctx, list, ox, oy, frame, ta.tall);
    for (const a of [...this.actors, this.player]) {
      if (!a.visible) continue;
      const [ax, ay] = this.pos(a);
      const sx = ax + ox;
      const sy = ay + oy;
      if (sx < -64 || sx > W + 32 || sy < -64 || sy > H + 64) continue;
      const stepFrame: 0 | 1 | 2 = a.progress > TILE / 2 && a.jump === 0 ? (a.step ? 1 : 2) : 0;
      const sheet = a === this.player ? art.player : charSheet(art, a.sprite);
      const footY = a.y * TILE - DIRS[a.facing][1] * a.progress + TILE - 2;
      const surf = a === this.player && this.surfing;
      list.push({ y: footY, draw: () => {
        if (surf) this.drawBoard(ctx, sx, sy, frame);
        this.drawChar(ctx, sheet, sx, sy - (surf ? 6 + Math.round(Math.sin(frame / 12)) : 0), a.facing, stepFrame, !surf && a.jump === 0);
        if (a.exclaim > 0) this.drawExclaim(ctx, sx, sy);
      } });
      // 草むらの中にいるときは、足元を手前の草で隠す
      if (tileAt(m, a.x, a.y) === T.TALL && a.progress < TILE / 2 && a.jump === 0) {
        const [img, jx, jy] = this.clumpAt(ta.tall, a.x, a.y);
        const dx = a.x * TILE + ox + 16 - (img.width >> 1) + jx + this.wobble(a.y * m.w + a.x);
        const top = img.height - GRASS_FRONT;
        list.push({
          y: footY + 0.5,
          draw: () => ctx.drawImage(img, 0, top, img.width, GRASS_FRONT, dx, a.y * TILE + oy + TILE + 2 + jy - GRASS_FRONT, img.width, GRASS_FRONT),
        });
      }
    }
    list.sort((a, b) => a.y - b.y).forEach((d) => d.draw());
    this.drawFollowerFx(ctx, ox, oy);
    this.touch.render(ctx);

    this.drawWeather(ctx);
    if (m.def.dark) {
      const g = ctx.createRadialGradient(px + ox + 16, py + oy + 16, 40, px + ox + 16, py + oy + 16, 150);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.88)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else if (theme === 'cave') {
      ctx.fillStyle = 'rgba(10,6,20,0.18)';
      ctx.fillRect(0, 0, W, H);
    }
    if (this.banner) this.drawBanner(ctx, this.banner.text, this.banner.t);
    this.touch.renderUi(ctx);
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(8,8,12,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  private drawWeather(ctx: CanvasRenderingContext2D): void {
    const w = this.weather;
    if (w === 'rain') {
      ctx.fillStyle = 'rgba(40,60,90,0.18)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(200,220,255,0.55)';
      for (const p of this.particles) ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 7);
    } else if (w === 'snow') {
      ctx.fillStyle = 'rgba(220,230,255,0.08)';
      ctx.fillRect(0, 0, W, H);
      for (const p of this.particles) {
        ctx.fillStyle = '#ffffff';
        const s = p.s > 0.7 ? 2 : 1;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
      }
    } else if (w === 'sand') {
      ctx.fillStyle = 'rgba(200,160,90,0.2)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(230,200,140,0.6)';
      for (const p of this.particles) ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 1);
    } else if (w === 'sun') {
      ctx.fillStyle = 'rgba(255,220,140,0.08)';
      ctx.fillRect(0, 0, W, H);
    }
  }

  private drawBanner(ctx: CanvasRenderingContext2D, text: string, t: number): void {
    const f = this.game.font;
    const w = f.measure(text) + 40;
    const slide = t < 16 ? (16 - t) * 4 : t > 150 ? (t - 150) * 4 : 0;
    drawWindow(ctx, 6, 6 - slide, w, 36);
    f.draw(ctx, text, 26, 15 - slide, UI.text, UI.shadow);
  }

  /** 木の種類と、森の奥の木の位置のゆらぎ（当たり判定には影響しない） */
  private treeAt(trees: Record<string, Img>, tx: number, ty: number): [Img, number, number] {
    const m = this.map;
    const h = hash(tx, ty, 3);
    const border = tx < 2 || ty < 2 || tx >= m.w - 2 || ty >= m.h - 2;
    let kind = h < 0.22 ? 'pine' : h < 0.47 ? 'oak' : 'round';
    const theme = m.def.theme;
    if (!border && hash(tx, ty, 4) < 0.5 && (theme === 'village' || theme === 'shrine' || theme === 'sky')) kind = 'sakura';
    if (theme === 'forest' && h < 0.5) kind = 'pine';
    if (theme === 'mountain' || theme === 'snow') kind = h < 0.7 ? 'pine' : 'oak';
    const inner = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => tileAt(m, tx + dx, ty + dy) === T.TREE);
    const jx = inner ? Math.floor(hash(tx, ty, 13) * 9) - 4 : 0;
    const jy = inner ? Math.floor(hash(tx, ty, 14) * 5) - 2 : 0;
    return [trees[kind], jx, jy];
  }

  /** 草むらの株の種類と、置く位置のゆらぎ（格子に並んで見えないように） */
  private clumpAt(tall: Img[], tx: number, ty: number): [Img, number, number] {
    const img = tall[Math.floor(hash(tx, ty, 11) * tall.length)];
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

  /** つれあるきの絵（足もとの y で 人と いっしょに 並べる）と、草むらの中なら 手前の草 */
  private followerDrawables(ctx: CanvasRenderingContext2D, list: Drawable[], ox: number, oy: number, frame: number, tall: Img[]): void {
    const r = this.followerRect();
    const lead = this.followerLead();
    const img = lead && followSprite.get(lead.species);
    if (!r || !lead || !img) return;
    const f = this.follow;
    const m = this.map;
    const { x, y, lift } = trailPos(f, this.followT, TILE);
    const sx = x + ox;
    const sy = y + oy;
    if (sx < -96 || sx > W + 64 || sy < -64 || sy > H + 96) return;
    const fw = r.w;
    const fh = r.h;
    const walking = moving(f);
    const hover = HOVER.has(lead.species);
    const t = this.followT;
    // コマ: 歩きは 前半に 1 ドット はねて、後半は ちぢんだ一歩のコマ。止まっているときは ゆっくり 息をする
    let col = f.facing === 'up' ? 2 : f.facing === 'down' ? 0 : 4;
    let bob = 0;
    if (walking && !f.jump) { if (t < 0.5) bob = 1; else col += 1; }
    else if (!walking && Math.floor(frame / 32) % 2 === 1) col += 1;
    if (hover) bob = 5 + Math.round(Math.sin(frame / 14) * 1.5);
    const pop = this.followPop > 0 ? Math.round(Math.sin((this.followPop / 14) * Math.PI) * 6) : 0;
    const dx = Math.round(sx + (TILE - fw) / 2);
    const dy = sy + TILE - 2 - fh - lift - bob - pop;
    const foot = y + TILE - 2;
    const sw = Math.max(10, Math.min(32, Math.round((fw * 0.55) / 2) * 2)) - (hover ? 4 : 0);
    const cx = sx + (TILE >> 1);
    list.push({ y: foot, draw: () => {
      if (lift === 0) {
        ctx.fillStyle = hover ? 'rgba(8,24,12,0.2)' : 'rgba(8,24,12,0.3)';
        ctx.fillRect(cx - sw / 2, sy + TILE - 4, sw, 3);
        ctx.fillRect(cx - sw / 2 + 2, sy + TILE - 5, sw - 4, 5);
      }
      if (f.facing === 'right') {
        ctx.save();
        ctx.translate(dx + fw, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(img, col * fw, 0, fw, fh, 0, 0, fw, fh);
        ctx.restore();
      } else ctx.drawImage(img, col * fw, 0, fw, fh, dx, dy, fw, fh);
    } });
    // 草むらの中では 足もとを 手前の草で隠す（人と同じ）
    if (!hover && tileAt(m, f.x, f.y) === T.TALL && (!walking || t >= 0.5) && lift === 0) {
      const [gi, jx, jy] = this.clumpAt(tall, f.x, f.y);
      const gx = f.x * TILE + ox + 16 - (gi.width >> 1) + jx + this.wobble(f.y * m.w + f.x);
      const top = gi.height - GRASS_FRONT;
      list.push({ y: foot + 0.5, draw: () => ctx.drawImage(gi, 0, top, gi.width, GRASS_FRONT, gx, f.y * TILE + oy + TILE + 2 + jy - GRASS_FRONT, gi.width, GRASS_FRONT) });
    }
  }

  /** つれあるきの 頭の上の しるしと、出てきた・かくれたときの きらきら */
  private drawFollowerFx(ctx: CanvasRenderingContext2D, ox: number, oy: number): void {
    const pf = this.followPoof;
    if (pf) {
      const k = pf.t / 16;
      const cx = pf.x + ox + 16;
      const cy = pf.y + oy + 18;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.4;
        const d = 4 + k * 14;
        ctx.fillStyle = i % 2 ? `rgba(255,255,255,${1 - k})` : `rgba(255,236,150,${1 - k})`;
        const s = k < 0.5 ? 2 : 1;
        ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.7 - k * 6), s, s);
      }
    }
    const e = this.followEmote;
    const r = this.followerRect();
    if (!e || !r) return;
    const icon = EMOTE_ICON[e.kind];
    const bw = 18;
    const bh = 16;
    // 主人公が すぐ上に いるときは、主人公に かからないよう 頭の 右よこに 出す
    const fo = this.follow;
    const side = this.player.x === fo.x && this.player.y < fo.y ? Math.max(14, r.w / 2 + 2) : 0;
    const bx = Math.round(r.x + ox + r.w / 2 - bw / 2 + side);
    const rise = e.t < 6 ? 6 - e.t : 0;
    const by = Math.round(Math.max(r.y + oy, r.foot + oy - 52)) - bh - 6 + rise;
    ctx.fillStyle = '#283048';
    ctx.fillRect(bx + 1, by, bw - 2, bh);
    ctx.fillRect(bx, by + 1, bw, bh - 2);
    ctx.fillRect(bx + 7, by + bh, 4, 2);
    ctx.fillRect(bx + 8, by + bh + 2, 2, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    ctx.fillRect(bx + 8, by + bh - 1, 2, 2);
    ctx.fillStyle = icon.color;
    const iw = icon.rows[0].length;
    const ih = icon.rows.length;
    const ix = bx + ((bw - iw) >> 1);
    const iy = by + ((bh - ih) >> 1);
    icon.rows.forEach((row, yy) => {
      for (let xx = 0; xx < row.length; xx++) if (row[xx] === '#') ctx.fillRect(ix + xx, iy + yy, 1, 1);
    });
  }

  private drawChar(ctx: CanvasRenderingContext2D, sheet: Img, x: number, y: number, f: Facing, step: 0 | 1 | 2, shadow: boolean): void {
    const i = frameIndex(f, step);
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (shadow) {
      ctx.fillStyle = 'rgba(8,24,12,0.3)';
      ctx.fillRect(rx + 8, ry + TILE - 4, 16, 3);
      ctx.fillRect(rx + 10, ry + TILE - 5, 12, 5);
    }
    ctx.drawImage(sheet, i * CHAR_W, 0, CHAR_W, CHAR_H, rx + ((TILE - CHAR_W) >> 1), ry + TILE - CHAR_H, CHAR_W, CHAR_H);
  }

  private drawBoard(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
    const bob = Math.round(Math.sin(frame / 12));
    const rx = Math.round(x);
    const ry = Math.round(y) + bob;
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(rx + 2, ry + 28, 28, 2);
    ctx.fillStyle = '#183858';
    ctx.fillRect(rx + 3, ry + 18, 26, 10);
    ctx.fillStyle = '#e8f0f8';
    ctx.fillRect(rx + 4, ry + 19, 24, 8);
    ctx.fillStyle = '#48a8e8';
    ctx.fillRect(rx + 4, ry + 22, 24, 2);
  }

  private drawExclaim(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const rx = Math.round(x) + 10;
    const ry = Math.round(y) - 34;
    ctx.fillStyle = '#283048';
    ctx.fillRect(rx - 1, ry - 1, 14, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx, ry, 12, 16);
    ctx.fillStyle = '#e84838';
    ctx.fillRect(rx + 5, ry + 2, 3, 8);
    ctx.fillRect(rx + 5, ry + 12, 3, 2);
  }

  /** 落ちている道具（カプセル） */
  private drawCapsule(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const rx = Math.round(x) + 9;
    const ry = Math.round(y) + 12;
    ctx.fillStyle = 'rgba(8,24,12,0.3)';
    ctx.fillRect(rx + 1, ry + 13, 14, 3);
    ctx.fillStyle = '#283048';
    ctx.fillRect(rx + 2, ry, 10, 14);
    ctx.fillRect(rx, ry + 2, 14, 10);
    ctx.fillStyle = '#e85848';
    ctx.fillRect(rx + 2, ry + 1, 10, 6);
    ctx.fillRect(rx + 1, ry + 2, 12, 5);
    ctx.fillStyle = '#f8f8f0';
    ctx.fillRect(rx + 2, ry + 7, 10, 6);
    ctx.fillRect(rx + 1, ry + 7, 12, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx + 3, ry + 2, 3, 2);
    ctx.fillStyle = '#283048';
    ctx.fillRect(rx + 1, ry + 7, 12, 1);
  }

  private drawSymbol(ctx: CanvasRenderingContext2D, o: SymbolObj, x: number, y: number, frame: number): void {
    const img = monsterSprite(o.species, 'front');
    const t = frame / 10;
    const mx = x + TILE / 2;
    ctx.fillStyle = o.legend ? 'rgba(255,220,120,0.3)' : 'rgba(120,240,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(mx, y + TILE - 4, 20 + Math.sin(t) * 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = t * 0.6 + (i * Math.PI * 2) / 7;
      const sx = mx + Math.cos(a) * 22;
      const sy = y + 6 + Math.sin(a * 1.3) * 12 - ((frame + i * 15) % 60) / 3;
      ctx.fillStyle = o.legend ? (i % 2 ? '#fff4c0' : '#f8d060') : i % 2 ? '#c8ffff' : '#78e8f8';
      ctx.fillRect(Math.round(sx), Math.round(sy), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
    }
    const bob = Math.round(Math.sin(t * 0.8) * 1.5);
    // 戦闘の絵の半分（1 ドット = 1px）。絵の大きさは種族のサイズクラスで変わる（伝説はもとから大きい）
    const scale = 0.5;
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    ctx.drawImage(img, Math.round(mx - w / 2), y + TILE - 2 - h + bob, w, h);
  }
}
