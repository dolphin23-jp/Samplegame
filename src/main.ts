/** 起動処理: 画面・入力・音声・セーブを用意し、メインループを回す。 */
import './style.css';
import { AudioManager } from './audio/audio';
import { BitmapFont } from './engine/font';
import { Input } from './engine/input';
import { SceneStack, type Game } from './engine/scene';
import { computeLayout, H, readSafeArea, Screen, W } from './engine/screen';
import { TouchControls } from './engine/touch';
import { loadSave, newSave, requestPersistence } from './save/save';
import { TitleScene } from './scenes/title';

async function boot(): Promise<void> {
  const canvas = document.getElementById('screen') as HTMLCanvasElement;
  const screen = new Screen(canvas);
  const input = new Input();
  const audio = new AudioManager();
  const touch = new TouchControls(input);
  const [font, saved] = await Promise.all([BitmapFont.load(), loadSave()]);
  const save = saved ?? newSave();
  void requestPersistence();

  const isTouchDevice = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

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
    input, font, audio, save, frame: 0,
    scenes: new SceneStack(),
    wait: (frames: number) => new Promise<void>((resolve) => { timers.push({ at: game.frame + Math.max(1, frames), fn: resolve }); }),
    onSettingsChanged: () => {
      audio.setVolumes(save.settings.bgmVolume, save.settings.sfxVolume);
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

  // ゲーム画面のタップ → ゲーム座標
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.queueTap(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
  });
  // iOS のピンチ拡大・ダブルタップ拡大・スクロールを防ぐ
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('dblclick', (e) => e.preventDefault());

  audio.preload(['wild_battle', 'route1']);
  game.scenes.push(new TitleScene(game, !!saved?.savedAt));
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
    screen.present();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  (window as unknown as { __game: Game }).__game = game;
}

boot().catch((e) => {
  const el = document.getElementById('loading');
  if (el) el.textContent = `起動に失敗しました: ${(e as Error).message}`;
  console.error(e);
});
