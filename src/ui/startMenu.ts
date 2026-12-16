/**
 * フィールドで START（またはフィールドの「メニュー」ボタン）を押したときのメニュー（右上）と、せってい画面。
 * どの項目もタップで えらび、もう一度タップで けってい。メニューの外をタップするか B／START で閉じる。
 */
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { MessageBox, MessageScene } from './message';
import { ChoiceScene } from './choice';
import { applyUpdate, updateReady } from '../engine/update';
import { drawCursor, drawWindow, MENU_ROW, ROW_H, selectOrConfirm, UI } from './window';
import { AMB_VOLUME_DEFAULT, exportSave, readSlots, writeSave, writeSettings, type Settings } from '../save/save';
import { askImportSlot, importInto, modalDialog, readImportFile, slotName } from '../scenes/slots';
import { hasItem, playTime } from '../game/state';
import { battleStyleFree, DIFFICULTIES, DIFFICULTY_NAME, difficultyOf } from '../game/difficulty';
import type { FieldScene } from '../overworld/field';
import { PartyScene } from './party';
import { BagScene } from './bag';
import { DexScene } from './dex';
import { TrainerCardScene } from './trainerCard';
import { BoxScene, boxAccessAt } from './box';
import { RegionRowStatus, RegionSaveScene } from './regionSave';
import { drawClockBadge } from './timeIcon';
import { clockMode } from '../game/clock';
import { QuestLogScene } from './quests';
import { MapScene } from './regionMap';
import { campaignQuests, goalsNow, goalText } from '../script/quests';
import { CAMPAIGNS } from '../world';
import { wrapText } from './summary';
import { isDebugMode, setDebugMode } from '../game/debugSpawn';
import { openDebugSpawner } from './debugSpawner';

type EntryId = 'dex' | 'party' | 'box' | 'bag' | 'map' | 'quests' | 'card' | 'report' | 'settings' | 'data' | 'debug' | 'close';
interface Entry { id: EntryId; label: string }

/** 前に選んだ項目（次に開いたとき、そこにカーソルを置く） */
let lastEntry: EntryId = 'party';

export class StartMenu extends Scene {
  private cursor = 0;
  private entries: Entry[] = [];
  /** レポートを書くかたずねている間は、左上に記録の内容を出す */
  private reportInfo = false;
  /** 時計バッジの連続タップ回数（iPad 等で URL を触らずデバッグモードを切替するための隠しトグル） */
  private clockTaps = 0;
  private lastClockTapFrame = -999;

  constructor(game: Game, private field: FieldScene) {
    super(game);
    this.overlay = true;
    this.refresh(lastEntry);
  }

  /** 手持ちやずかんの有無で項目が変わるので、開くたび・戻るたびに作り直す */
  private refresh(keep?: EntryId): void {
    const s = this.game.save;
    const list: Entry[] = [];
    if (hasItem(s, 'dex')) list.push({ id: 'dex', label: 'ずかん' });
    if (s.party.length) list.push({ id: 'party', label: 'モンスター' });
    // ボックスは どこでも見られる（あずける・ひきだすは いこいのいえ・パソコンの そばだけ）
    if (s.party.length) list.push({ id: 'box', label: 'ボックス' });
    list.push({ id: 'bag', label: 'バッグ' });
    // ちず（地方の だいじなもの を もっている とき）・いらい（1 つでも 受けた ことが ある とき）
    const camp = CAMPAIGNS[s.campaign];
    if (camp?.maps.length && (!camp.mapItem || hasItem(s, camp.mapItem))) list.push({ id: 'map', label: 'ちず' });
    if (campaignQuests(this.game).some((q) => s.quests?.[q.id])) list.push({ id: 'quests', label: 'いらい' });
    list.push(
      { id: 'card', label: s.name },
      { id: 'report', label: 'レポート' },
      { id: 'settings', label: 'せってい' },
      { id: 'data', label: 'データ' },
    );
    if (isDebugMode()) list.push({ id: 'debug', label: 'デバッグ' });
    list.push({ id: 'close', label: 'とじる' });
    const want = keep ?? this.entries[this.cursor]?.id;
    this.entries = list;
    this.cursor = Math.max(0, list.findIndex((e) => e.id === want));
  }

  resume(): void {
    this.refresh();
  }

  /** デバッグ項目で 12 行になるときだけ少し詰めて 360px の画面に収める */
  private rowH(): number {
    return this.entries.length > 11 ? 27 : MENU_ROW;
  }

  private box() {
    const w = Math.max(160, ...this.entries.map((e) => this.game.font.measure(e.label) + 48));
    return { x: W - w - 8, y: 8, w, h: this.rowH() * this.entries.length + 16 };
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
  }

  private tapClockBadge(): void {
    const g = this.game;
    if (g.frame - this.lastClockTapFrame > 180) this.clockTaps = 0;
    this.lastClockTapFrame = g.frame;
    this.clockTaps++;
    if (this.clockTaps >= 5) {
      this.clockTaps = 0;
      const next = !isDebugMode();
      setDebugMode(next);
      g.audio.sfx('confirm');
      g.toast(next ? 'デバッグモード ON（メニューから モンスターせいせい 可）' : 'デバッグモード OFF');
      this.refresh();
    }
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    // 道具などでイベントやマップ移動が始まったら、メニューは自分で閉じる
    if (this.field.busy || this.field.runner.running) { g.scenes.pop(); return; }
    const n = this.entries.length;
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('b') || inp.pressed('start')) { this.close(); return; }
    if (inp.pressed('a')) { this.choose(this.entries[this.cursor].id); return; }
    const b = this.box();
    g.hits.add('menu:box', b, { highlight: false, tap: () => undefined });
    if (!this.reportInfo) {
      g.hits.add('menu:clock', { x: Math.max(8, b.x - 168), y: b.y, w: 164, h: 36 }, {
        highlight: false,
        tap: () => this.tapClockBadge(),
      });
    }
    for (let i = 0; i < n; i++) {
      g.hits.add(`menu:${this.entries[i].id}`, this.row(i), {
        tap: () => selectOrConfirm(g, i, this.cursor, (k) => { this.cursor = k; }, (k) => this.choose(this.entries[k].id)),
      });
    }
    g.hits.dispatch(inp, () => this.close());
  }

  private row(i: number) {
    const b = this.box();
    const rh = this.rowH();
    return { x: b.x + 6, y: b.y + 8 + i * rh, w: b.w - 12, h: rh };
  }

  private say(text: string, onDone?: () => void): void {
    this.game.scenes.push(new MessageScene(this.game, text, onDone));
  }

  private choose(id: EntryId): void {
    const g = this.game;
    lastEntry = id;
    g.audio.sfx('confirm');
    switch (id) {
      case 'dex': g.scenes.push(new DexScene(g)); break;
      case 'party': g.scenes.push(new PartyScene(g, { mode: 'menu', field: this.field })); break;
      case 'box': g.scenes.push(new BoxScene(g, undefined, boxAccessAt(this.field.map?.def))); break;
      case 'bag': g.scenes.push(new BagScene(g, { mode: 'field', field: this.field })); break;
      case 'map': g.scenes.push(new MapScene(g)); break;
      case 'quests': g.scenes.push(new QuestLogScene(g, campaignQuests(g))); break;
      case 'card': g.scenes.push(new TrainerCardScene(g)); break;
      case 'report': this.report(); break;
      case 'settings': g.scenes.push(new SettingsScene(g, this.field)); break;
      case 'data': this.dataDialog(); break;
      case 'debug': void openDebugSpawner(g).then(() => this.refresh()); break;
      case 'close': g.scenes.pop(); break;
    }
  }

  /** レポート（セーブ）。たずねてから書き、書けたらメニューを閉じる */
  private report(): void {
    const g = this.game;
    this.reportInfo = true;
    g.scenes.push(new ChoiceScene(g, 'レポートを かきますか？', ['はい', 'いいえ'], (i) => {
      if (i !== 0) { this.reportInfo = false; return; }
      g.scenes.push(new SavingScene(g, (ok) => {
        this.reportInfo = false;
        if (!ok) { this.say('レポートを かけませんでした……\nもういちど ためしてください。'); return; }
        void g.audio.jingle('save');
        this.say(`${g.save.name}は\nレポートに しっかり かきのこした！`, () => {
          // あたらしい バージョンが とどいていたら、かきのこした いまが こうしんの しどき（engine/update.ts）
          if (updateReady()) {
            g.scenes.push(new ChoiceScene(g, 'あたらしい バージョンが とどいています。\nいま こうしん しますか？', ['はい', 'あとで'], (k) => {
              if (k === 0) { applyUpdate(); return; }
              if (g.scenes.top === this) g.scenes.pop();
            }));
            return;
          }
          if (g.scenes.top === this) g.scenes.pop();
        });
      }));
    }));
  }

  private dataDialog(): void {
    const g = this.game;
    void modalDialog(g, `セーブデータ（${slotName(g.slot)}）`, 'iPad の Safari は、しばらく開かないサイトのデータを消すことがあります。ときどき「書き出す」で「ファイル」アプリに保存しておくと安心です。', [
      { label: '書き出す', primary: true, onClick: () => { exportSave(g.save, g.slot); void writeSave(g.save, g.slot); } },
      { label: '読み込む', file: (f) => { void this.importFile(f); } },
      { label: 'とじる' },
    ]);
  }

  /** 読み込む: どの スロットに 入れるか たずねる。いま あそんでいる スロットなら タイトルから やりなおす */
  private async importFile(f: File): Promise<void> {
    const g = this.game;
    const data = await readImportFile(g, f);
    if (!data) return;
    const slot = await askImportSlot(g, await readSlots());
    if (!slot) return;
    try {
      await importInto(g, data, slot);
    } catch (e) {
      this.say(`読み込めませんでした。\n${(e as Error).message}`);
      return;
    }
    if (slot === g.slot) { location.reload(); return; }
    this.say(`${slotName(slot)}に ${data.name}の レポートを よみこんだ。`);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const b = this.box();
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    const textOffset = this.rowH() < MENU_ROW ? 5 : 6;
    this.entries.forEach((e, i) => {
      const y = this.row(i).y + textOffset;
      f.draw(ctx, e.label, b.x + 30, y, e.id === 'debug' ? UI.accent : UI.text, UI.shadow);
      if (i === this.cursor) drawCursor(ctx, b.x + 14, y);
    });
    if (this.reportInfo) this.drawReportInfo(ctx);
    else {
      // 右に とけい、その 下に つぎの もくてき
      drawClockBadge(ctx, this.game, b.x - 4, b.y);
      this.drawGoal(ctx, b.x - 16, b.y + 44);
    }
  }

  /** 左上: つぎの 目あて（地図の 画面と おなじ 文） */
  private drawGoal(ctx: CanvasRenderingContext2D, maxW: number, top: number): void {
    const g = this.game;
    const f = g.font;
    const goals = goalsNow(g);
    if (!goals.length) return;
    const w = Math.min(300, maxW);
    const lines = goals.slice(0, 2).flatMap((x) => wrapText(f, goalText(g, x), w - 36).slice(0, 2));
    const h = 40 + lines.length * 20;
    drawWindow(ctx, 8, top, w, h);
    f.draw(ctx, 'つぎの もくてき', 24, top + 10, UI.accent, UI.shadow);
    lines.forEach((l, i) => f.draw(ctx, l, 24, top + 32 + i * 20, UI.text, UI.shadow));
  }

  /** レポートの内容（名前・場所・バッジ・ずかん・プレイ時間） */
  private drawReportInfo(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const s = g.save;
    const f = g.font;
    const place = (this.field.map?.def.name ?? '').replace(/\{player\}/g, s.name).replace(/\{rival\}/g, s.rival);
    const rows: [string, string][] = [['ばしょ', place]];
    rows.push(['バッジ', `${s.badges.length}こ`]);
    if (hasItem(s, 'dex')) rows.push(['ずかん', `${s.caught.length}ひき`]);
    rows.push(['プレイじかん', playTime(s)]);
    const w = 272;
    const h = 44 + rows.length * ROW_H;
    drawWindow(ctx, 8, 8, w, h);
    f.draw(ctx, s.name, 26, 20, UI.accent, UI.shadow);
    rows.forEach(([k, v], i) => {
      f.draw(ctx, k, 26, 44 + i * ROW_H, UI.text, UI.shadow);
      f.drawRight(ctx, v, 8 + w - 18, 44 + i * ROW_H, UI.text, UI.shadow);
    });
  }
}

/** 「レポートに かきこんでいます」を出しながらセーブし、終わったら閉じる */
class SavingScene extends Scene {
  private box: MessageBox;
  private t = 0;
  private result: boolean | null = null;

  constructor(game: Game, private onDone: (ok: boolean) => void) {
    super(game);
    this.overlay = true;
    this.box = new MessageBox(game);
    this.box.show('レポートに かきこんでいます……\nでんげんを きらないで ください。', true);
  }

  enter(): void {
    writeSave(this.game.save, this.game.slot).then(() => { this.result = true; }, () => { this.result = false; });
  }

  update(): void {
    this.box.update();
    // すぐ終わっても、文字が読めるくらいは待つ
    if (++this.t < 50 || this.result === null) return;
    this.game.scenes.pop();
    this.onDone(this.result);
  }

  render(ctx: CanvasRenderingContext2D): void {
    this.box.render(ctx);
  }
}

// ------------------------------------------------------------ せってい
export type SettingRow = { key: string; label: string; help: string } & (
  | { kind: 'volume'; get: () => number; set: (v: number) => void }
  | { kind: 'option'; options: string[]; get: () => number; set: (i: number) => void }
  /** えらぶと 別の 画面を 開く 行（右に いまの ようすを 出す） */
  | { kind: 'action'; status: () => string; run: () => void }
);

/** せっていの ページ（上の タブ）。rows は buildSettingRows の key */
export const SETTING_PAGES: readonly { label: string; rows: readonly string[] }[] = [
  { label: 'おと・がめん', rows: ['bgm', 'amb', 'sfx', 'textSpeed', 'touch', 'battleAnim'] },
  { label: 'あそび', rows: ['difficulty', 'battleStyle', 'typeHints', 'autosave', 'follower'] },
  { label: 'とけい・みち', rows: ['clock', 'guide', 'region'] },
];

/**
 * せっていの 行（ぜんぶ。どの ページに 出すかは SETTING_PAGES）。s は せってい（その場で 書きかえる）、
 * region は「この ちほうを たんまつに ほぞん」の 行の ようすと 開く 画面
 */
export function buildSettingRows(s: Settings, region: { status: () => string; open: () => void }): SettingRow[] {
  const level = (v: number) => Math.round(v * 10);
  const touch = ['auto', 'always', 'hidden', 'touch'] as const;
  return [
    { key: 'bgm', kind: 'volume', label: 'BGM', help: 'おんがくの おおきさ', get: () => level(s.bgmVolume), set: (v) => { s.bgmVolume = v / 10; } },
    { key: 'amb', kind: 'volume', label: 'かんきょうおん', help: 'かぜや なみ むしの こえ など まわりの おとの おおきさ',
      get: () => level(s.ambVolume ?? AMB_VOLUME_DEFAULT), set: (v) => { s.ambVolume = v / 10; } },
    { key: 'sfx', kind: 'volume', label: 'こうかおん', help: 'こうかおんと なきごえの おおきさ', get: () => level(s.sfxVolume), set: (v) => { s.sfxVolume = v / 10; } },
    { key: 'textSpeed', kind: 'option', label: 'もじの はやさ', help: 'メッセージの もじが でる はやさ（おしつづけると はやおくり）', options: ['おそい', 'ふつう', 'はやい', 'いっしゅん'],
      get: () => s.textSpeed, set: (i) => { s.textSpeed = i as 0 | 1 | 2 | 3; } },
    { key: 'touch', kind: 'option', label: 'そうさボタン', help: 'がめんの ボタン（タッチだけ: ボタンなしで ぜんぶ タップ）', options: ['じどう', 'いつも', 'かくす', 'タッチだけ'],
      get: () => touch.indexOf(s.touchControls), set: (i) => { s.touchControls = touch[i]; } },
    { key: 'battleAnim', kind: 'option', label: 'たたかいの えんしゅつ', help: 'わざの アニメーション（はやい: 2ばいの はやさ）', options: ['ふつう', 'はやい', 'みない'],
      get: () => (!s.battleAnim ? 2 : s.battleSpeed === 2 ? 1 : 0), set: (i) => { s.battleAnim = i < 2; s.battleSpeed = i === 1 ? 2 : 1; } },
    { key: 'difficulty', kind: 'option', label: 'むずかしさ', help: 'あいての つよさ（いつでも かえられる）', options: DIFFICULTIES.map((d) => DIFFICULTY_NAME[d]),
      get: () => DIFFICULTIES.indexOf(difficultyOf(s)), set: (i) => { s.difficulty = DIFFICULTIES[i]; } },
    { key: 'battleStyle', kind: 'option', label: 'しあいの ルール', help: 'あいてを たおしたとき いれかえるか きく（ふつう だけ）', options: ['いれかえ', 'かちぬき'],
      get: () => (battleStyleFree(difficultyOf(s)) && s.battleStyle === 'shift' ? 0 : 1),
      set: (i) => { if (battleStyleFree(difficultyOf(s))) s.battleStyle = i === 0 ? 'shift' : 'set'; } },
    { key: 'typeHints', kind: 'option', label: 'わざの こうか', help: 'あった ことの ある あいてに わざの こうかを だす', options: ['だす', 'ださない'],
      get: () => (s.typeHints ? 0 : 1), set: (i) => { s.typeHints = i === 0; } },
    { key: 'autosave', kind: 'option', label: 'じどう レポート', help: 'いこいのいえで やすんだら レポートを かく', options: ['かく', 'かかない'],
      get: () => (s.autosave ? 0 : 1), set: (i) => { s.autosave = i === 0; } },
    { key: 'follower', kind: 'option', label: 'つれあるき', help: 'てもちの せんとうが うしろを ついて あるく', options: ['ON', 'OFF'],
      get: () => (s.follower ? 0 : 1), set: (i) => { s.follower = i === 0; } },
    { key: 'clock', kind: 'option', label: 'とけい', help: 'ゲーム: 1にちが 36ぷん（フィールドで すすむ）／ほんもの: たんまつの じこく', options: ['ゲーム', 'ほんもの'],
      get: () => (clockMode(s) === 'real' ? 1 : 0), set: (i) => { s.clockMode = i === 1 ? 'real' : 'game'; } },
    // いらいの しるし（！）と もくてきへの やじるし を 1 ぎょうで
    { key: 'guide', kind: 'option', label: 'みちしるべ', help: 'いらいの 「！」と、 もくてきへの みちを さす やじるし', options: ['しるし', 'りょうほう', 'やじるし', 'なし'],
      get: () => (s.questMarks === false ? (s.navArrow ? 2 : 3) : s.navArrow ? 1 : 0),
      set: (i) => { s.questMarks = i < 2; s.navArrow = i === 1 || i === 2; } },
    { key: 'region', kind: 'action', label: 'この ちほうを たんまつに ほぞん', help: 'でんぱが なくても あそべるように おんがくと えを ほぞん',
      status: region.status, run: region.open },
  ];
}

/** 1 行の高さ（タッチで 押しやすい 40 ドット ＝ iPad で 60pt）。ページごとに 6 行まで */
export const SET_ROW = 40;
const SET_Y = 58;
/** 上の タブ（ページ） */
const TAB = { x: 120, right: W - 12, y: 8, h: 40, gap: 6 };
/** 音量の目盛り（10 こ）と左右の矢印の位置 */
const VOL = { minus: 228, blocks: 270, block: 18, plus: 456, value: 520 };
/** 選択肢の札（数に合わせて幅を決める） */
const CHIP = { x: 232, right: W - 20, gap: 6 };
const BACK_BTN = { x: W - 152, y: H - 50, w: 132, h: 40 };
/** ページに 入る 行の 数 */
export const SET_ROWS_MAX = Math.floor((BACK_BTN.y - 8 - SET_Y) / SET_ROW);

function chipRect(n: number, k: number, y: number, h = SET_ROW) {
  const w = Math.min(112, Math.floor((CHIP.right - CHIP.x - (n - 1) * CHIP.gap) / n));
  return { x: CHIP.x + k * (w + CHIP.gap), y, w, h };
}

/** タブの 場所 */
export function settingTabRect(k: number) {
  const n = SETTING_PAGES.length;
  const w = Math.floor((TAB.right - TAB.x - (n - 1) * TAB.gap) / n);
  return { x: TAB.x + k * (w + TAB.gap), y: TAB.y, w, h: TAB.h };
}

/** 前に 見た ページ（つぎに 開いた ときも そこから） */
let lastPage = 0;

/**
 * せってい画面。上の タブで ページを かえる（おと・がめん／あそび／とけい・みち）。どの 行も 40 ドットの 高さ。
 * キーボード: ↑↓で 行（いちばん 上の 行の 上は タブ）、タブで ←→ ページ、行で ←→ 値。B・START で とじる。
 * タッチの 場所の 名前: タブ set:tab:<k>、行 set:<key>、札 set:<key>:<k>、音量 set:<key>:minus|plus|bar、もどる set:back
 */
export class SettingsScene extends Scene {
  /** 行（ページの 中の 番号）。-1 は タブ */
  private cursor = 0;
  page = lastPage;
  private all: SettingRow[];
  private region = new RegionRowStatus();

  constructor(game: Game, _field: FieldScene | null) {
    super(game);
    this.overlay = true;
    this.all = buildSettingRows(game.save.settings, { status: () => this.region.text, open: () => game.scenes.push(new RegionSaveScene(game)) });
  }

  /** いまの ページの 行 */
  get rows(): SettingRow[] {
    return SETTING_PAGES[this.page].rows.map((k) => this.all.find((r) => r.key === k)!).filter(Boolean);
  }

  enter(): void {
    this.region.refresh(this.game);
  }

  /** ほぞんの 画面から もどったとき */
  resume(): void {
    this.region.refresh(this.game);
  }

  /** ページを かえる（カーソルは タブの まま／行なら 先頭に） */
  setPage(k: number): void {
    const n = SETTING_PAGES.length;
    const p = ((k % n) + n) % n;
    if (p === this.page) return;
    this.page = lastPage = p;
    if (this.cursor >= 0) this.cursor = 0;
    this.game.audio.sfx('cursor');
  }

  private rowY(i: number): number {
    return SET_Y + i * SET_ROW;
  }

  private textY(y: number): number {
    return y + Math.round((SET_ROW - 16) / 2) - 1;
  }

  private close(): void {
    const g = this.game;
    if (g.scenes.top !== this) return;
    g.audio.sfx('cancel');
    void writeSettings(g.save.settings);
    g.scenes.pop();
  }

  /** 値を変えて、すぐに反映する */
  private apply(row: SettingRow, value: number): void {
    const g = this.game;
    if (row.kind === 'volume') {
      const v = Math.max(0, Math.min(10, value));
      if (v === row.get()) return;
      row.set(v);
    } else if (row.kind === 'option') {
      const n = row.options.length;
      const v = ((value % n) + n) % n;
      if (v === row.get()) return;
      row.set(v);
    } else return;
    g.onSettingsChanged();
    g.audio.sfx('cursor'); // こうかおんの大きさは、この音で確かめられる
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    const rows = this.rows;
    const n = rows.length;
    const prev = this.cursor;
    // -1（タブ）〜 n-1 を まわる
    if (inp.repeat('down')) this.cursor = this.cursor + 1 >= n ? -1 : this.cursor + 1;
    if (inp.repeat('up')) this.cursor = this.cursor - 1 < -1 ? n - 1 : this.cursor - 1;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    if (inp.pressed('b') || inp.pressed('start')) { this.close(); return; }
    // select で つぎの ページ（どの 行に いても）
    if (inp.pressed('select')) this.setPage(this.page + 1);
    const d = inp.repeat('right') ? 1 : inp.repeat('left') ? -1 : 0;
    const row = this.cursor >= 0 ? rows[this.cursor] : null;
    if (!row) {
      if (d) this.setPage(this.page + d);
      if (inp.pressed('a')) { this.cursor = 0; g.audio.sfx('cursor'); }
    } else {
      if (d && (row.kind === 'volume' || row.kind === 'option')) {
        if (row.kind === 'volume' && (row.get() + d < 0 || row.get() + d > 10)) g.audio.sfx('bump');
        this.apply(row, row.get() + d);
      }
      if (inp.pressed('a')) {
        if (row.kind === 'option') this.apply(row, row.get() + 1);
        if (row.kind === 'action') { g.audio.sfx('confirm'); row.run(); return; }
      }
    }
    // タッチ: タブ・札は 1 回の タップで えらぶ（すぐ 反映）。音量は 目盛りを タップか ドラッグ
    const hits = g.hits;
    // 窓の 地は いちばん 下に（あとから 足した ものが 上。さいごに 足すと ぜんぶの タップを うけて しまう）
    hits.add('set:win', { x: 4, y: 4, w: W - 8, h: H - 8 }, { highlight: false, tap: () => undefined });
    hits.add('set:back', BACK_BTN, { tap: () => this.close() });
    SETTING_PAGES.forEach((_, k) => hits.add(`set:tab:${k}`, settingTabRect(k), { tap: () => { this.cursor = -1; this.setPage(k); } }));
    rows.forEach((r, i) => {
      const y = this.rowY(i);
      const focus = () => { if (this.cursor !== i) this.cursor = i; };
      if (r.kind === 'action') {
        hits.add(`set:${r.key}`, { x: 12, y, w: W - 24, h: SET_ROW }, { tap: () => { focus(); g.audio.sfx('confirm'); r.run(); } });
        return;
      }
      if (r.kind === 'volume') {
        const level = (x: number) => Math.max(0, Math.min(10, Math.floor((x - VOL.blocks) / VOL.block) + 1));
        hits.add(`set:${r.key}:minus`, { x: VOL.minus - 16, y, w: 44, h: SET_ROW }, { tap: () => { focus(); this.apply(r, r.get() - 1); } });
        hits.add(`set:${r.key}:plus`, { x: VOL.plus - 6, y, w: 44, h: SET_ROW }, { tap: () => { focus(); this.apply(r, r.get() + 1); } });
        hits.add(`set:${r.key}:bar`, { x: VOL.blocks - 6, y, w: VOL.block * 10 + 2, h: SET_ROW }, {
          tap: (p) => { focus(); this.apply(r, level(p.x)); },
          drag: (dr) => { focus(); this.apply(r, level(dr.x)); },
        });
      } else {
        r.options.forEach((_, k) => hits.add(`set:${r.key}:${k}`, chipRect(r.options.length, k, y), { tap: () => { focus(); this.apply(r, k); } }));
      }
      hits.add(`set:${r.key}`, { x: 12, y, w: CHIP.x - 16, h: SET_ROW }, { highlight: false, tap: () => { if (this.cursor !== i) { this.cursor = i; g.audio.sfx('cursor'); } } });
    });
    hits.dispatch(inp, () => this.close());
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawWindow(ctx, 4, 4, W - 8, H - 8);
    f.draw(ctx, 'せってい', 24, 20, UI.text, UI.shadow);
    SETTING_PAGES.forEach((p, k) => {
      const r = settingTabRect(k);
      const on = k === this.page;
      ctx.fillStyle = UI.frameOuter;
      ctx.fillRect(r.x + 1, r.y, r.w - 2, r.h);
      ctx.fillRect(r.x, r.y + 1, r.w, r.h - 2);
      ctx.fillStyle = on ? '#3878d8' : UI.fill;
      ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
      if (!on) { ctx.fillStyle = UI.fillShade; ctx.fillRect(r.x + 2, r.y + r.h - 5, r.w - 4, 3); }
      f.drawCenter(ctx, p.label, r.x + r.w / 2, r.y + 11, on ? UI.textLight : UI.text, on ? '#203060' : UI.shadow);
      if (on && this.cursor < 0) drawCursor(ctx, r.x + 8, r.y + 11, UI.textLight);
    });
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(16, SET_Y - 5, W - 32, 1);
    const rows = this.rows;
    rows.forEach((r, i) => {
      const y = this.rowY(i);
      const ty = this.textY(y);
      if (i === this.cursor) {
        ctx.fillStyle = UI.fillShade;
        ctx.fillRect(12, y + 1, W - 24, SET_ROW - 2);
        drawCursor(ctx, 18, ty);
      }
      f.draw(ctx, r.label, 32, ty, UI.text, UI.shadow);
      if (r.kind === 'volume') this.drawVolume(ctx, r.get(), ty);
      else if (r.kind === 'action') {
        const st = r.status();
        f.drawRight(ctx, st, W - 40, ty, st === 'ほぞんずみ' ? '#3878d8' : UI.dim);
        tri(ctx, W - 32, ty + 2, 'r', UI.text);
      } else this.drawOptions(ctx, r.options, r.get(), y);
    });
    // 下の段: 説明ともどるボタン
    ctx.fillStyle = UI.fillShade;
    ctx.fillRect(16, BACK_BTN.y - 8, W - 32, 1);
    const help = this.cursor >= 0 ? rows[this.cursor]?.help ?? '' : 'タブを タップか ←→で ページを かえる';
    // もどるボタンに かからない はばで おりかえす（2 行まで）
    const lines = wrapText(f, help, BACK_BTN.x - 32).slice(0, 2);
    lines.forEach((l, i) => f.draw(ctx, l, 24, BACK_BTN.y + (lines.length > 1 ? 1 : 11) + i * 20, UI.text, UI.shadow));
    drawButton(ctx, this.game, 'もどる', BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h);
  }

  private drawVolume(ctx: CanvasRenderingContext2D, level: number, ty: number): void {
    tri(ctx, VOL.minus + 6, ty + 2, 'l', level > 0 ? UI.text : UI.dim);
    for (let k = 0; k < 10; k++) {
      const x = VOL.blocks + k * VOL.block;
      ctx.fillStyle = UI.frameOuter;
      ctx.fillRect(x, ty, VOL.block - 4, 15);
      ctx.fillStyle = k < level ? (k < 7 ? '#58a8e8' : '#e8a048') : UI.fill;
      ctx.fillRect(x + 1, ty + 1, VOL.block - 6, 13);
    }
    tri(ctx, VOL.plus + 6, ty + 2, 'r', level < 10 ? UI.text : UI.dim);
    this.game.font.drawRight(ctx, String(level), VOL.value + 16, ty, UI.text, UI.shadow);
  }

  private drawOptions(ctx: CanvasRenderingContext2D, options: string[], cur: number, y: number): void {
    const pad = 4;
    const ty = this.textY(y);
    options.forEach((o, k) => {
      const r = chipRect(options.length, k, y);
      if (k === cur) {
        ctx.fillStyle = UI.frameOuter;
        ctx.fillRect(r.x, y + pad, r.w, SET_ROW - pad * 2);
        ctx.fillStyle = '#3878d8';
        ctx.fillRect(r.x + 2, y + pad + 2, r.w - 4, SET_ROW - pad * 2 - 4);
        this.game.font.drawCenter(ctx, o, r.x + r.w / 2, ty, UI.textLight, '#203060');
      } else {
        this.game.font.drawCenter(ctx, o, r.x + r.w / 2, ty, UI.dim);
      }
    });
  }
}

/** タップできるボタン（on のときは色を変える） */
function drawButton(ctx: CanvasRenderingContext2D, game: Game, label: string, x: number, y: number, w: number, h: number, on = false): void {
  ctx.fillStyle = UI.frameOuter;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = on ? '#a8c8f8' : UI.fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = on ? '#7898d8' : UI.fillShade;
  ctx.fillRect(x + 2, y + h - 5, w - 4, 3);
  game.font.drawCenter(ctx, label, x + w / 2, y + Math.round((h - 18) / 2), UI.text, UI.shadow);
}

/** 小さな三角（l/r: 幅 6・高さ 11、u/d: 幅 11・高さ 6） */
function tri(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 'l' | 'r' | 'u' | 'd', color: string): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const len = 11 - i * 2;
    if (dir === 'r') ctx.fillRect(x + i, y + i, 1, len);
    else if (dir === 'l') ctx.fillRect(x + 5 - i, y + i, 1, len);
    else if (dir === 'd') ctx.fillRect(x + i, y + i, len, 1);
    else ctx.fillRect(x + i, y + 5 - i, len, 1);
  }
}
