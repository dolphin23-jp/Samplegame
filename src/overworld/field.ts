/**
 * フィールド画面: マップを歩き、人に話しかけ、トレーナーと目が合い、草むらでモンスターと出会う。
 * イベント（会話・移動・勝負など）は src/script/runner.ts の ScriptCtx から、このクラスの公開メソッドを呼んで動かす。
 *
 * このクラスは 状態を もち、毎フレームの 順番を きめる まとめ役。中身は 次の ファイルに 分けてある
 * （どれも FieldScene を うけとる 関数。状態は ここに 置いたまま）:
 * - fieldActor.ts     人（Actor）の 形・向き・描く位置
 * - fieldMove.ts      歩く・当たり判定・段差・なみのり・マップの端・出入口、主人公の キー入力
 * - fieldEvents.ts    1 歩 歩き終えたときの できごと（出入口・踏むと動くイベント・トレーナーの視線…）と、A で 調べる・話す
 * - fieldEncounter.ts 野生の モンスターと 出会う 抽選
 * - fieldFollower.ts  つれあるき（追いかけ・話しかけ・描きかた）
 * - fieldRender.ts    描画の 流れ（地面 → 立っている物を 足もとの y 順に → 天気 → 暗さ → 地名 → 暗転）
 * - fieldSprites.ts   木・草むら・柵・人・道具などの 絵の 部品
 * - fieldWeather.ts   天気の 粒と 色
 * - fieldTime.ts      時計を すすめる・エリアの 天気・時間帯と 天気で 出し入れ（when）・開発用の __game.debug
 * - fieldLight.ts     時間帯の 色と 夜の 灯り（時計の 絵は ui/timeIcon.ts）
 * - fieldRide.ts      のりくら（乗る・おりる・乗っている 絵）
 * - fieldTools.ts     調査道具の 地形（切る・こわす・のぼる・滑空・もぐる・門）。絵は terrainArt.ts
 * - fieldWind.ts      かぜみち（風に 運ばれる・風の すじの 絵）
 * - fieldFog.ts       まよい霧（はずれると もどされる・霧の 絵・はりばこ）
 * - fieldPush.ts      モンスターの 人（群れ・押して 運ぶ 子・囲い）
 */
import { breakChain } from '../game/chain';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { getMapDef } from '../world/maps';
import type { Script, TrainerObj } from '../world/types';
import type { Facing } from '../save/save';
import { type MapData, parseMap, present, tileAt } from './map';
import { SURF } from './tiles';
import { loadFieldArt, type FieldArt } from './art';
import { buildGround, disposeGround, type Ground } from './ground';
import { landOnTide, syncTide } from './fieldTide';
import { fillText, ScriptRunner } from '../script/runner';
import { checkQuests, flushQuestScripts, questMapEnter } from '../script/quests';
import type { Monster } from '../game/monster';
import { FieldTouch } from './fieldTouch';
import type { Emote, FollowState } from './follower';
import { followSprite } from './followArt';
import { type Actor, DIRS, makeActor } from './fieldActor';
import { blocked, doWarp, moveActor, playerInput, stepActor, tryMove, updateActor, warpAt } from './fieldMove';
import { interact, trainerEncounter } from './fieldEvents';
import { followerAt, followerLead, followerTapped, resetFollower, talkToFollower, updateFollower } from './fieldFollower';
import { renderField, warmFieldGround } from './fieldRender';
import { type FieldWeather, updateWeather, type WeatherParticle } from './fieldWeather';
import { ambienceFor } from '../world/ambience';
import { worldEnv } from '../game/weather';
import { fieldWeatherNow, installTimeDebug, newFieldTime, syncFieldTime, tickFieldTime } from './fieldTime';
import { spriteOf } from '../data/forms';
import { newTerrainField, resetTerrain, type TerrainField } from './fieldTools';
import { installRideDebug, rideOnEnter } from './fieldRide';
import { windDirAt } from '../game/wind';

export { DIRS, OPPOSITE, type Actor } from './fieldActor';

export class FieldScene extends Scene {
  /** 分けた ファイル（field*.ts）からも さわる */
  declare game: Game;
  map!: MapData;
  // ---- ここから 下の 状態は 分けた ファイル（field*.ts）からも さわる
  art: FieldArt | null = null;
  ground: Ground | null = null;
  /** 水・溶岩を 描くときの 作業用の 画面 */
  scratch: HTMLCanvasElement;
  /** 木の柵の 絵（左右の つながりごと） */
  fences = new Map<string, HTMLCanvasElement>();
  player: Actor;
  actors: Actor[] = [];
  /** 揺れている草むら（タイル番号 → 残りフレーム） */
  shaking = new Map<number, number>();
  turnTimer = 0;
  bumpCooldown = 0;
  encounterGrace = 2;
  /** マップを 読んで いる あいだ（潮の 層は loadMap が あわせる） */
  loading = true;
  /** 0 = 明るい、1 = まっくら */
  fade = 1;
  private fadeTarget = 0;
  private fadeSpeed = 0.08;
  private fadeWaiters: (() => void)[] = [];
  shakeFrames = 0;
  banner: { text: string; t: number } | null = null;
  /** 証を もらった ときに 上に 出す 証（id と 出してからの コマ数。スクリプトの つぎの 言葉が おわると 消える） */
  badgeShow: { id: string; t: number } | null = null;
  surfing = false;
  runner: ScriptRunner;
  /** イベント中（プレイヤーは動かせない） */
  busy = 0;
  private weatherOverride: FieldWeather | null | undefined = undefined;
  particles: WeatherParticle[] = [];
  private lastMapName = '';
  pendingWild = false;
  walkSteps = 0;
  /** タッチ操作（タップした所へ歩く・スティック） */
  readonly touch: FieldTouch;
  /** つれあるき（手持ちの先頭が 1 マス うしろを ついて歩く。きまりは follower.ts、フィールドとの つなぎは fieldFollower.ts） */
  follow: FollowState;
  /** 主人公が 最後に いた マス（動いたら つれあるきを 動かす） */
  followLast = { x: 0, y: 0 };
  /** 主人公の 今の 1 歩の 長さ（ドット。0 なら 止まっている）と、その 進み具合（0〜1） */
  followTotal = 0;
  followT = 1;
  /** 頭の上の しるし（♪ など）。hold のあいだ（話している間）は 消さない */
  followEmote: { kind: Emote; t: number; hold: boolean } | null = null;
  /** 出てきた・かくれたときの きらきら（マスの左上のドット） */
  followPoof: { x: number; y: number; t: number } | null = null;
  /** 出てきてからの フレーム（ぴょんと はねる） */
  followPop = 0;
  followUid = '';
  /** 時計と 天気（fieldTime.ts） */
  time = newFieldTime();
  /** のりくらで 乗っている（fieldRide.ts） */
  riding = false;
  /** 乗った フレーム（乗った ときの ぴょん） */
  rideT0 = -999;
  /** 調査道具の 地形の その場の 状態（切った しげみ など。fieldTools.ts） */
  terrain: TerrainField = newTerrainField();
  /** かぜみちで 運ばれている（fieldWind.ts） */
  windRide = false;
  /** こおりの 床で すべって いる（fieldIce.ts） */
  iceRide = false;
  /** 囲いに 入った 押して 運ぶ 子（人の id。fieldPush.ts。マップを 読みなおすと からっぽ） */
  penned = new Set<string>();

  constructor(game: Game) {
    super(game);
    const p = game.save.player;
    this.player = makeActor('player', null, p.x, p.y, p.facing, 'player');
    this.scratch = document.createElement('canvas');
    this.scratch.width = W;
    this.scratch.height = H;
    this.runner = new ScriptRunner(game, this);
    this.touch = new FieldTouch(game, this);
    this.follow = { x: p.x, y: p.y, facing: p.facing, hidden: true, fromX: p.x, fromY: p.y, jump: false };
    installTimeDebug(game);
    installRideDebug(game, this);
  }

  enter(): void {
    void this.loadMap(this.game.save.player.map, this.game.save.player.x, this.game.save.player.y, this.game.save.player.facing, true);
  }

  resume(): void {
    this.game.input.clear();
    this.touch.cancel();
    // てもちが かわったかもしれない（ならべかえ・つかまえた・ボックス）。つれあるきの絵を 先に 読んでおく
    for (const m of this.game.save.party) void followSprite.load(spriteOf(m));
    // つかまえた・買った・あずけた などで 依頼が すすんだかも
    checkQuests(this.game);
    flushQuestScripts(this);
  }

  // ------------------------------------------------------------ マップの読み込み
  /** マップを読み込む（暗転 → 読み込み → 明転）。最初の 1 回は暗転なし */
  async loadMap(id: string, x: number, y: number, facing: Facing, first = false): Promise<void> {
    this.loading = true;
    this.busy++;
    try {
      if (!first) await this.fadeOutAsync(8);
      const def = getMapDef(id);
      // マップを 出ると 色ちがいの 連鎖が きれる（game/chain.ts）
      if (this.map && this.map.id !== id) breakChain(this.game.save);
      const m = parseMap(def);
      this.art = await loadFieldArt();
      const oldGround = this.ground;
      this.ground = await buildGround(m, this.art);
      if (oldGround) disposeGround(oldGround);
      this.map = m;
      Object.assign(this.game.save.player, { map: id, x, y, facing });
      this.player.x = x;
      this.player.y = y;
      this.player.facing = facing;
      this.player.progress = 0;
      this.player.path = [];
      // 潮の 層（天気と 時刻を 先に あわせる）
      this.weatherOverride = undefined;
      syncFieldTime(this);
      syncTide(this, true);
      this.surfing = SURF.has(tileAt(m, x, y));
      landOnTide(this);
      resetTerrain(this);
      this.windRide = false;
      this.iceRide = false;
      this.penned.clear();
      rideOnEnter(this, first);
      warmFieldGround(this);
      this.shaking.clear();
      this.weatherOverride = undefined;
      this.particles = [];
      syncFieldTime(this);
      this.buildActors();
      resetFollower(this);
      const lead = this.followerLead();
      if (lead) await followSprite.load(spriteOf(lead));
      if (def.fly) this.game.save.flags[`visited_${id}`] = true;
      questMapEnter(this.game, id);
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
      const a = makeActor(id, o, o.x, o.y, o.facing ?? 'down', o.sprite);
      a.visible = present(o, flags);
      a.speed = 2;
      this.actors.push(a);
    });
  }

  playFieldBgm(): void {
    const def = this.map.def;
    const night = !!def.bgmNight && worldEnv().time === 'night';
    void this.game.audio.playBgm(night ? def.bgmNight! : def.bgm, { fadeIn: 0.5 });
    this.playFieldAmbience();
  }

  /** 環境音（マップの ambience と いまの 時間帯・天気。かわった ときだけ クロスフェード。world/ambience.ts） */
  playFieldAmbience(): void {
    const a = ambienceFor(this.map.def, worldEnv());
    this.game.audio.setAmbience(a?.id ?? null, a?.volume ?? 1);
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

  setWeather(w: FieldWeather | null): void {
    this.weatherOverride = w;
  }

  /** いまの 天気（イベントの setWeather → マップの weather → エリアの 日ごとの 天気。fieldTime.ts） */
  get weather(): FieldWeather | null {
    return fieldWeatherNow(this, this.weatherOverride);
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

  /** そのマスに 入れないか（マップの外・人・地形。なみのり中の 主人公は 水の上を 進める） */
  blocked(x: number, y: number, who: Actor): boolean {
    return blocked(this, x, y, who);
  }

  /** 人を 1 マス動かす（届いたら onDone）。動けなければ false */
  stepActor(a: Actor, d: Facing, force = false): boolean {
    return stepActor(this, a, d, force);
  }

  /** イベントで人を道順どおりに歩かせる */
  moveActor(id: string, path: string, speed = 2): Promise<void> {
    return moveActor(this, id, path, speed);
  }

  /** 主人公を d へ 1 歩（タッチの 道あるきからも よぶ） */
  tryMove(d: Facing): void {
    tryMove(this, d);
  }

  /** そのマスの出入口（建物の扉・warps） */
  warpAt(x: number, y: number): { to: string; tx: number; ty: number; facing?: Facing; entry?: string } | null {
    return warpAt(this, x, y);
  }

  doWarp(to: string, x: number, y: number, facing: Facing, entry?: string): Promise<void> {
    return doWarp(this, to, x, y, facing, entry);
  }

  /** トレーナーと勝負する（視線に入った・話しかけた） */
  trainerEncounter(s: Parameters<Script>[0], a: Actor, o: TrainerObj, walk: number): Promise<void> {
    return trainerEncounter(this, s, a, o, walk);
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
    tickFieldTime(this);
    this.playFieldAmbience();
    if (this.shakeFrames > 0) this.shakeFrames--;
    if (this.bumpCooldown > 0) this.bumpCooldown--;
    if (this.banner && ++this.banner.t > 170) this.banner = null;
    if (this.badgeShow) this.badgeShow.t++;
    for (const [k, v] of this.shaking) { if (v <= 1) this.shaking.delete(k); else this.shaking.set(k, v - 1); }
    updateWeather(this.particles, this.weather, this.game.frame, this.time.fx);
    for (const a of this.actors) updateActor(this, a);
    updateActor(this, this.player);
    this.touch.frame();
    const idle = !(this.player.progress > 0 || this.player.path.length || this.player.onDone);
    if (idle && !this.busy && !this.runner.running) { flushQuestScripts(this); playerInput(this); }
    updateFollower(this);
  }

  // ------------------------------------------------------------ つれあるき（中身は fieldFollower.ts）
  /** つれあるきに 出る 手持ち（せっていが OFF・全員 たおれている なら null） */
  followerLead(): Monster | null {
    return followerLead(this);
  }

  /** そのマスに 見えている つれあるきが 立っているか */
  followerAt(x: number, y: number): boolean {
    return followerAt(this, x, y);
  }

  /** タップした所（マップの ドット）が つれあるきか */
  followerTapped(mx: number, my: number): boolean {
    return followerTapped(this, mx, my);
  }

  /** つれあるきに 話しかける（A で むかいあう・タップ） */
  talkToFollower(): void {
    talkToFollower(this);
  }

  // ------------------------------------------------------------ 調べる・話す（中身は fieldEvents.ts）
  interact(): void {
    interact(this);
  }

  /** いま (x, y) で 風が 運ぶ 向き（かぜみち。game/wind.ts。通しプレイの 道さがしも つかう） */
  windDir(x: number, y: number): Facing | null {
    return windDirAt(this.map.def, x, y, worldEnv().time, this.game.save.flags);
  }

  /** 主人公の前のマス */
  front(): [number, number] {
    const [dx, dy] = DIRS[this.player.facing];
    return [this.player.x + dx, this.player.y + dy];
  }

  // ------------------------------------------------------------ 描画（中身は fieldRender.ts）
  render(ctx: CanvasRenderingContext2D): void {
    renderField(this, ctx);
  }
}
