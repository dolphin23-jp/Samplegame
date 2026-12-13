/**
 * 設定の「この ちほうを たんまつに ほぞん」（docs/v2/FEATURES.md §13）。いまの 地方の 曲と 絵を ぜんぶ 取りにいき、
 * 端末に 残す。すすみ具合（こ・MB）を 出し、とちゅうで やめられる。オフラインでも こわれない（やさしく 知らせる）。
 * もうひとつ: はじめて ちゃんと 遊べたあとに 1 回だけ「ほぞん」を すすめる（startOfflineSupport）。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import {
  campaignRegion, offlineSupported, reconcileAssetCache, regionStatus, saveRegion, storageLeft,
  type RegionStatus, type SaveRun,
} from '../engine/offline';
import { formatMB } from '../world/regionManifest';
import { showToast } from './toast';
import { drawWindow, UI } from './window';

type Phase = 'check' | 'ready' | 'saving' | 'done' | 'cancelled' | 'offline' | 'failed' | 'quota' | 'unsupported' | 'none';

const BOX = { x: 56, y: 44, w: W - 112, h: H - 88 };
const BTN = { w: 152, h: 40, gap: 12 };
const BAR = { x: BOX.x + 24, y: BOX.y + 168, w: BOX.w - 48, h: 14 };

function formatSize(bytes: number): string {
  return bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)}GB` : formatMB(bytes);
}

/** 設定の 行の 右に 出す ようす（「ほぞんずみ」など）。開くたび・もどるたびに refresh */
export class RegionRowStatus {
  text = '';
  saved = false;
  private seq = 0;

  refresh(game: Game): void {
    const seq = ++this.seq;
    if (!offlineSupported()) { this.text = 'つかえません'; return; }
    const id = campaignRegion(game.save);
    if (!id) { this.text = 'じゅんびちゅう'; return; }
    this.text = '……';
    regionStatus(id).then((st) => {
      if (seq !== this.seq) return;
      this.saved = st.complete;
      this.text = st.complete ? 'ほぞんずみ' : st.files ? `${Math.floor((st.bytes / Math.max(1, st.totalBytes)) * 100)}%（${formatMB(st.totalBytes)}）` : formatMB(st.totalBytes);
    }, () => { if (seq === this.seq) this.text = ''; });
  }
}

export class RegionSaveScene extends Scene {
  private phase: Phase = 'check';
  private status: RegionStatus | null = null;
  private run: SaveRun | null = null;
  private left: number | null = null;
  private cursor = 0;

  constructor(game: Game, private onClose?: () => void) {
    super(game);
    this.overlay = true;
  }

  enter(): void {
    void this.check();
  }

  private region() {
    return campaignRegion(this.game.save);
  }

  private async check(): Promise<void> {
    this.phase = 'check';
    const id = this.region();
    if (!offlineSupported()) { this.phase = 'unsupported'; return; }
    if (!id) { this.phase = 'none'; return; }
    try {
      const [st, left] = await Promise.all([regionStatus(id), storageLeft()]);
      this.status = st;
      this.left = left;
      this.phase = st.complete ? 'done' : 'ready';
    } catch {
      this.phase = navigator.onLine === false ? 'offline' : 'failed';
    }
    this.cursor = 0;
  }

  private start(): void {
    const id = this.region();
    if (!id) return;
    this.game.audio.sfx('confirm');
    const run = saveRegion(id);
    this.run = run;
    this.phase = 'saving';
    this.cursor = 0;
    void run.done.then((end) => {
      if (this.run !== run) return;
      this.run = null;
      if (this.status) Object.assign(this.status, run.progress);
      this.phase = end;
      this.cursor = 0;
      if (end === 'done') this.game.audio.sfx('confirm');
    });
  }

  private cancel(): void {
    this.game.audio.sfx('cancel');
    this.run?.cancel();
  }

  private close(): void {
    const g = this.game;
    if (g.scenes.top !== this) return;
    this.run?.cancel();
    this.run = null;
    g.audio.sfx('cancel');
    g.scenes.pop();
    this.onClose?.();
  }

  /** いまの ようすで 出す ボタン（左が おすすめ） */
  private buttons(): { label: string; act: () => void }[] {
    const back = { label: 'もどる', act: () => this.close() };
    switch (this.phase) {
      case 'ready': return [{ label: 'ほぞん する', act: () => this.start() }, back];
      case 'saving': return [{ label: 'やめる', act: () => this.cancel() }];
      case 'cancelled': return [{ label: 'つづきから', act: () => this.start() }, back];
      case 'offline': case 'failed': return [{ label: 'もう いちど', act: () => { this.game.audio.sfx('confirm'); void this.check(); } }, back];
      default: return [back];
    }
  }

  private buttonRect(i: number, n: number) {
    const total = n * BTN.w + (n - 1) * BTN.gap;
    return { x: BOX.x + BOX.w - 20 - total + i * (BTN.w + BTN.gap), y: BOX.y + BOX.h - BTN.h - 16, w: BTN.w, h: BTN.h };
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    const btns = this.buttons();
    this.cursor = Math.min(this.cursor, btns.length - 1);
    const prev = this.cursor;
    if (inp.repeat('right')) this.cursor = Math.min(btns.length - 1, this.cursor + 1);
    if (inp.repeat('left')) this.cursor = Math.max(0, this.cursor - 1);
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('a')) { btns[this.cursor].act(); return; }
    if (inp.pressed('b') || inp.pressed('start')) {
      if (this.phase === 'saving') this.cancel(); else this.close();
      return;
    }
    const hits = g.hits;
    hits.add('region:box', BOX, { highlight: false, tap: () => undefined });
    btns.forEach((b, i) => hits.add(`region:btn${i}`, this.buttonRect(i, btns.length), {
      tap: () => { this.cursor = i; b.act(); },
    }));
    // 窓の外の タップは なにもしない（ほぞんの とちゅうで うっかり 閉じないように）
    hits.dispatch(inp, () => undefined);
  }

  private message(): string {
    const name = this.status?.name ?? '';
    const p = this.run?.progress;
    switch (this.phase) {
      case 'check': return 'しらべて います……';
      case 'ready': return `でんぱが なくても あそべるように、${name} ちほうの おんがくと えを ぜんぶ よみこんで たんまつに ほぞん します。\nWi-Fi に つないで おこなうのが おすすめ です。`;
      case 'saving': return `ほぞん して います……（${p?.failed ? `しっぱい ${p.failed}こ` : 'しばらく おまちください'}）\nとちゅうで やめても、つぎは つづきから ほぞん します。`;
      case 'done': return `ほぞんずみ です！\nでんぱが なくても ${name} ちほうの おんがくと えが つかえます。`;
      case 'cancelled': return 'とちゅうで やめました。\n「つづきから」で のこりを ほぞん します。';
      case 'offline': return 'いまは インターネットに つながって いません。\nつながる ところで もう いちど ためして ください。';
      case 'failed': return 'よみこめなかった ファイルが ありました。\nでんぱの よい ところで もう いちど ためして ください。';
      case 'quota': return 'たんまつの あきが たりません。\nいらない アプリや しゃしんを へらしてから ためして ください。';
      case 'unsupported': return 'この ブラウザでは ほぞん できません。';
      case 'none': return 'この ちほうは まだ じゅんびちゅう です。';
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    // うしろの 設定画面を すこし 暗く
    ctx.fillStyle = 'rgba(16,16,24,0.45)';
    ctx.fillRect(0, 0, W, H);
    drawWindow(ctx, BOX.x, BOX.y, BOX.w, BOX.h);
    f.draw(ctx, 'この ちほうを たんまつに ほぞん', BOX.x + 22, BOX.y + 16, UI.text, UI.shadow);
    const st = this.status;
    if (st) {
      f.draw(ctx, `${st.name} ちほう`, BOX.x + 22, BOX.y + 44, UI.accent, UI.shadow);
      f.drawRight(ctx, `ぜんぶで ${formatMB(st.totalBytes)}`, BOX.x + BOX.w - 22, BOX.y + 44, UI.dim);
    }
    f.wrap(this.message(), BOX.w - 44).slice(0, 3).forEach((l, i) => f.draw(ctx, l, BOX.x + 22, BOX.y + 72 + i * 22, UI.text, UI.shadow));
    if (st && this.phase !== 'check') this.drawProgress(ctx, this.run?.progress ?? st);
    const btns = this.buttons();
    btns.forEach((b, i) => {
      const r = this.buttonRect(i, btns.length);
      drawButton(ctx, this.game, b.label, r, i === this.cursor);
    });
  }

  private drawProgress(ctx: CanvasRenderingContext2D, p: { files: number; totalFiles: number; bytes: number; totalBytes: number }): void {
    const f = this.game.font;
    const k = p.totalBytes ? Math.min(1, p.bytes / p.totalBytes) : 1;
    ctx.fillStyle = UI.frameOuter;
    ctx.fillRect(BAR.x, BAR.y, BAR.w, BAR.h);
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(BAR.x + 2, BAR.y + 2, BAR.w - 4, BAR.h - 4);
    ctx.fillStyle = k >= 1 ? '#58b868' : '#58a8e8';
    ctx.fillRect(BAR.x + 2, BAR.y + 2, Math.round((BAR.w - 4) * k), BAR.h - 4);
    const y = BAR.y + BAR.h + 6;
    f.draw(ctx, `${p.files} / ${p.totalFiles} こ`, BAR.x, y, UI.text, UI.shadow);
    f.drawRight(ctx, `${formatMB(p.bytes)} / ${formatMB(p.totalBytes)}`, BAR.x + BAR.w, y, UI.text, UI.shadow);
    // ほぞんの まえに 端末の あきを 見せる（たりなければ 赤く）
    if (this.left !== null && (this.phase === 'ready' || this.phase === 'cancelled')) {
      const need = p.totalBytes - p.bytes;
      f.draw(ctx, `たんまつの あき: やく ${formatSize(this.left)}`, BAR.x, BAR.y - 24, this.left < need * 1.2 ? UI.accent : UI.dim);
    }
  }
}

function drawButton(ctx: CanvasRenderingContext2D, game: Game, label: string, r: { x: number; y: number; w: number; h: number }, on: boolean): void {
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(r.x + 1, r.y, r.w - 2, r.h);
  ctx.fillRect(r.x, r.y + 1, r.w, r.h - 2);
  ctx.fillStyle = on ? '#a8c8f8' : UI.fill;
  ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
  ctx.fillStyle = on ? '#7898d8' : UI.fillShade;
  ctx.fillRect(r.x + 2, r.y + r.h - 5, r.w - 4, 3);
  game.font.drawCenter(ctx, label, r.x + r.w / 2, r.y + Math.round((r.h - 18) / 2), UI.text, UI.shadow);
}

// ------------------------------------------------------------ 起動のとき
const HINT_KEY = 'samplegame.offlineHint';
/** フィールドを これだけ（秒）遊んだら「はじめて ちゃんと 動いた」と みなして 案内する */
const HINT_AFTER_SEC = 20;

/**
 * 起動の あとに 1 回 呼ぶ。中身の 変わった 素材を キャッシュから 消し、はじめて 遊べたあとに 1 回だけ
 * 「ほぞん」を すすめる（すでに ほぞんずみなら 出さない）
 */
export async function startOfflineSupport(game: Game): Promise<void> {
  if (!offlineSupported()) return;
  try { await reconcileAssetCache(); } catch { /* 一覧が 読めなくても 遊べる */ }
  try { if (localStorage.getItem(HINT_KEY)) return; } catch { return; }
  // フィールドで 遊んだ 時間（playSeconds は フィールドが 動いているときだけ ふえる）。セーブが かわったら 数えなおす
  let save = game.save;
  let last = save.playSeconds;
  let played = 0;
  while (played < HINT_AFTER_SEC) {
    await game.wait(120);
    if (game.save !== save) { save = game.save; last = save.playSeconds; continue; }
    const d = save.playSeconds - last;
    last = save.playSeconds;
    if (d > 0 && d < 10) played += d;
  }
  try { localStorage.setItem(HINT_KEY, '1'); } catch { /* 出せなくても よい */ }
  const id = campaignRegion(game.save);
  if (!id) return;
  const st = await regionStatus(id).catch(() => null);
  if (!st || st.complete) return;
  showToast('でんぱが なくても あそびたい ときは\nせっていの「この ちほうを たんまつに ほぞん」を どうぞ', 420);
}
