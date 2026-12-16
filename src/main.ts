/** 起動処理: 画面・入力・音声・セーブを用意し、メインループを回す。 */
import './style.css';
import { AudioManager } from './audio/audio';
import { BitmapFont } from './engine/font';
import { clientToGame, DRAG_SLOP_CSS } from './engine/gesture';
import { drawPressed, Hits } from './engine/hits';
import { Input } from './engine/input';
import { SceneStack, type Game } from './engine/scene';
import { computeLayout, H, readSafeArea, Screen, W } from './engine/screen';
import { TouchControls } from './engine/touch';
import { AMB_VOLUME_DEFAULT, defaultSettings, loadMeta, newSave, requestPersistence, type SaveMeta } from './save/save';
import { TitleScene } from './scenes/title';
import { drawToast, showToast } from './ui/toast';
import { startOfflineSupport } from './ui/regionSave';
import { APP_BUILD, check, hardReload, onUpdateReady, startUpdates } from './engine/update';
import { questHooks } from './game/quests';
import { worldEnv } from './game/weather';
import { currentClock } from './game/clock';
import { attachDebugApi, isDebugMode } from './game/debugSpawn';
import { attachFacilityDebugApi } from './game/debugFacility';
import { closeDebugSpawner, isDebugSpawnerOpen, openDebugSpawner } from './ui/debugSpawner';

// 依頼の 時間帯・天気・日替わりの 条件は フィールドの とけいと 天気で（game/quests.ts の questHooks）
questHooks.time = () => worldEnv().time;
questHooks.weather = () => worldEnv().weather;
questHooks.day = (save) => currentClock(save).day;

async function boot(): Promise<void> {
  const canvas = document.getElementById('screen') as HTMLCanvasElement;
  const screen = new Screen(canvas);
  const input = new Input();
  const audio = new AudioManager();
  const touch = new TouchControls(input);
  // せっていは スロットに 共通（meta）。どの スロットで あそぶかは タイトルで えらぶ
  const fallback: { meta: SaveMeta; fresh: boolean } = { meta: { lastSlot: 1, settings: defaultSettings() }, fresh: true };
  const [font, stored] = await Promise.all([BitmapFont.load(), loadMeta().catch(() => fallback)]);
  const save = newSave();
  save.settings = stored.meta.settings;
  void requestPersistence();

  const isTouchDevice = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  // はじめて遊ぶ iPad では、画面の ボタンを出さず タッチだけで あそぶ（せっていで いつでも かえられる）
  if (stored.fresh && isTouchDevice) save.settings.touchControls = 'touch';

  const relayout = () => {
    const s = save.settings.touchControls;
    const showTouch = s === 'always' || (s === 'auto' && isTouchDevice && input.lastSource === 'touch');
    touch.visible = showTouch;
    const layout = computeLayout(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, showTouch, readSafeArea());
    screen.applyLayout(layout);
    touch.layout(layout);
  };

  const timers: { at: number; fn: () => void }[] = [];
  const game: Game = {
    input, font, audio, save, slot: stored.meta.lastSlot, frame: 0,
    hits: new Hits(),
    toast: (text: string) => showToast(text),
    scenes: new SceneStack(),
    wait: (frames: number) => new Promise<void>((resolve) => { timers.push({ at: game.frame + Math.max(1, frames), fn: resolve }); }),
    onSettingsChanged: () => {
      audio.setVolumes(save.settings.bgmVolume, save.settings.sfxVolume, save.settings.ambVolume ?? AMB_VOLUME_DEFAULT);
      relayout();
    },
  };
  game.onSettingsChanged();
  input.onSourceChange = () => relayout();
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', () => setTimeout(relayout, 200));

  // Safari は「ユーザー操作のイベントの中」でしか音声を開始できないので、最初の操作で解除する
  const unlock = () => { void audio.unlock(); };
  for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) document.addEventListener(ev, unlock, { capture: true });

  // 画面のタッチ → ゲーム座標のジェスチャー。ゲーム画面の外（レターボックス）も 会話を送るなどに使う。
  // 画面の操作ボタンとダイアログ・デバッグ画面の上は のぞく
  const toGame = (e: PointerEvent) => clientToGame(e.clientX, e.clientY, canvas.getBoundingClientRect(), W, H);
  const skip = (e: PointerEvent) => !!(e.target as Element | null)?.closest?.('.touch-root, .dlg-wrap, .dbg-wrap');
  const inDebugOverlay = (e: Event) => !!(e.target as Element | null)?.closest?.('.dbg-wrap');
  window.addEventListener('pointerdown', (e) => {
    if (skip(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = toGame(e);
    const slop = DRAG_SLOP_CSS / Math.max(0.25, screen.layout?.cssScale ?? 1);
    input.pointerDown(e.pointerId, p.x, p.y, slop, e.pointerType !== 'mouse');
  });
  window.addEventListener('pointermove', (e) => { const p = toGame(e); input.pointerMove(e.pointerId, p.x, p.y); });
  window.addEventListener('pointerup', (e) => { const p = toGame(e); input.pointerUp(e.pointerId, p.x, p.y); });
  window.addEventListener('pointercancel', (e) => { input.pointerUp(e.pointerId, 0, 0, true); });
  // iOS のピンチ拡大・ダブルタップ拡大・スクロールを防ぐ（デバッグ生成パネル内はスクロールを許可）
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => { if (!inDebugOverlay(e)) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', (e) => { if (!inDebugOverlay(e)) e.preventDefault(); });

  audio.preload(['wild_battle', 'route1']);
  game.scenes.push(new TitleScene(game));
  void startOfflineSupport(game);
  // あたらしい バージョン（engine/update.ts）。タイトルでは タイトルが すぐ 読みなおす。あそんでいる ときは お知らせだけ
  startUpdates();
  onUpdateReady(() => {
    if (!(game.scenes.bottom instanceof TitleScene)) showToast('あたらしい バージョンが とどいた！\nレポートを かくと こうしん できます', 360);
  });
  document.getElementById('loading')?.remove();
  relayout();

  // 固定 60fps で更新し、描画は画面のリフレッシュごと
  const STEP = 1000 / 60;
  let last = performance.now();
  let acc = 0;
  const loop = (now: number) => {
    acc += Math.min(250, now - last);
    last = now;
    while (acc >= STEP) {
      input.update();
      game.hits.clear();
      game.scenes.update();
      game.frame++;
      for (let i = timers.length - 1; i >= 0; i--) {
        if (timers[i].at <= game.frame) { const t = timers.splice(i, 1)[0]; t.fn(); }
      }
      acc -= STEP;
    }
    screen.ctx.fillStyle = '#101018';
    screen.ctx.fillRect(0, 0, W, H);
    game.scenes.render(screen.ctx);
    // 押している的を光らせる・お知らせ
    const pressed = game.hits.pressed(input.pointer);
    if (pressed) drawPressed(screen.ctx, pressed.rect);
    drawToast(screen.ctx, font, game.frame);
    screen.present();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  (window as unknown as { __game: Game }).__game = game;
  // デバッグ検証用モンスター生成・施設バトル検証 API
  attachDebugApi(game as Game & { debug?: Record<string, unknown> }, () => { void openDebugSpawner(game); });
  attachFacilityDebugApi(game as Game & { debug?: Record<string, unknown> });
  // デバッグモード中は F9 キーでいつでもモンスター生成パネルを開閉（ストーリー進行中）
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'F9' || !isDebugMode()) return;
    if (game.scenes.bottom instanceof TitleScene) return;
    e.preventDefault();
    if (isDebugSpawnerOpen()) closeDebugSpawner();
    else void openDebugSpawner(game);
  });
  // 更新の しらべ（tools/dev/updatecheck.mjs・こまった ときの コンソール用）
  (window as unknown as { __update: object }).__update = { build: APP_BUILD, check, hardReload };
  // 開発サーバーの ときだけ: 大きな 試しの マップに 入る（src/dev/bigMap.ts。本番の ビルドには 入らない）
  if (import.meta.env.DEV) {
    (window as unknown as { __devBigMap: (x?: number, y?: number) => Promise<unknown> }).__devBigMap = (x, y) =>
      import('./dev/bigMap').then((d) => d.enterBigMap(game, x, y));
    // ミハテの 旅を あぜみち（プロローグの あと）から（src/dev/mihateStart.ts）
    (window as unknown as { __devMihate: (o?: object) => Promise<unknown> }).__devMihate = (o) =>
      import('./dev/mihateStart').then((d) => d.enterMihate(game, o));
  }
}

boot().catch((e) => {
  const el = document.getElementById('loading');
  if (el) el.textContent = `起動に失敗しました: ${(e as Error).message}`;
  console.error(e);
});
