/**
 * 本編（ミハテ）の エンディング（docs/v2/STORY.md §2.7）。コードで 描いた 小さな 場面（えがき）を じゅんばんに 見せ、
 * 上に スタッフの 名前、下に ひとことを 出す。場面の 人は フィールドの 歩く 絵（sprites/field/chars/<id>.png）を 2 ばいで。
 *  1 ニイハリの ひがた: イトと ウスズミが 50 年ぶりに ならぶ
 *  2 モトイ: 院長が 封じ書庫を ひらき、院の おしえを「ちずは まよわない ための もの」に あらためる
 *  3 ヨハク団は 霧守（きりもり）に。「かかない ばしょ」を きめる やくめ
 *  4 スミナワ ちずてん: ケイと ツヅリが 家の 地図を かきなおす
 *  5 院の かべに ハコベの「いきもの ちず」
 *  6 地図の 上の ミツケじま（変数 mh_mitsuke_choice: 0 せんで かく／1 てんせん「ときどき みえる」／2 かかない よはく）
 *  7 天測の塔の 上に うかぶ 雲の通い路
 *  8 さいごは モトイの 見習い寮の 机。余白の ある 地図 →「おわり」（A／タップで とじる）
 * A／B を おして いる あいだは はやく すすむ。曲は mh_ending。
 */
import { Scene, type Game } from '../engine/scene';
import { loadImage } from '../engine/assets';
import { H, W } from '../engine/screen';
import { CHAR_H, CHAR_W, frameIndex, type Facing } from '../overworld/characters';
import { playerLook } from '../game/playerLook';

type Ctx = CanvasRenderingContext2D;

interface Who {
  /** 歩く 絵（chars/<id>.png）。'@player' は 主人公 */
  id: string;
  x: number;
  /** 足もとの y */
  y: number;
  facing?: Facing;
}

interface Vignette {
  /** 上の スタッフの 名前（見出し・名前） */
  credit: [string, string];
  /** 下の ひとこと（2 行まで） */
  caption: string;
  bg: (ctx: Ctx, t: number, choice: number) => void;
  cast: Who[];
}

/** 1 場面の ながさ（フレーム）と、出る・きえる あいだ */
const LEN = 420;
const FADE = 40;
const GROUND = 286;

// ------------------------------------------------------------ 背景
function sky(ctx: Ctx, top: string, mid: string, bottom: string, h = GROUND): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(0.6, mid);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, h);
}

function room(ctx: Ctx, wall: string, wallDark: string, floor: string): void {
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, GROUND - 40);
  ctx.fillStyle = wallDark;
  for (let x = 0; x < W; x += 48) ctx.fillRect(x, 0, 2, GROUND - 40);
  ctx.fillRect(0, GROUND - 44, W, 4);
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND - 40, W, H - GROUND + 40);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = GROUND - 40; y < H; y += 14) ctx.fillRect(0, y, W, 1);
}

function shelf(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = '#4a3020';
  ctx.fillRect(x, y, w, h);
  const cols = ['#a84a3a', '#3a6a8a', '#c8a04a', '#5a7a4a', '#8a5a9a', '#d8d0b8'];
  for (let r = 0; r < Math.floor(h / 26); r++) {
    ctx.fillStyle = '#2a1a10';
    ctx.fillRect(x + 3, y + 4 + r * 26 + 20, w - 6, 3);
    for (let i = 0; i < Math.floor((w - 8) / 7); i++) {
      ctx.fillStyle = cols[(i * 7 + r * 3 + x) % cols.length];
      const bh = 14 + ((i * 5 + r) % 6);
      ctx.fillRect(x + 4 + i * 7, y + 4 + r * 26 + 20 - bh, 6, bh);
    }
  }
}

/** ひろげた 地図（cx, cy まんなか）。島の かたちと、ふちの 余白 */
function mapSheet(ctx: Ctx, cx: number, cy: number, w: number, h: number, choice: number, t: number, big = false): void {
  const x = Math.round(cx - w / 2);
  const y = Math.round(cy - h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + 4, y + 5, w, h);
  ctx.fillStyle = '#efe4c6';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#d8c8a0';
  ctx.fillRect(x, y, w, 2);
  ctx.fillRect(x, y + h - 2, w, 2);
  // 海と 島（まんなかに だけ 描く。ふちは 余白。220×120 の 下書きを 紙の 大きさに あわせる）
  const kx = w / 220;
  const ky = h / 120;
  const land = (px: number, py: number, rx: number, ry: number) => {
    ctx.fillStyle = '#b8c890';
    ctx.beginPath(); ctx.ellipse(x + px * kx, y + py * ky, rx * kx, ry * ky, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a5040'; ctx.lineWidth = 1; ctx.stroke();
  };
  land(80, 52, 38, 22);
  land(132, 32, 24, 14);
  land(118, 82, 30, 12);
  land(56, 92, 14, 8);
  // みち（てんてん）と しるし
  const dot = Math.max(1, Math.round(Math.min(kx, ky) * 1.2));
  ctx.fillStyle = '#7a3a2a';
  for (let i = 0; i < 12; i++) ctx.fillRect(Math.round(x + (66 + i * 5) * kx), Math.round(y + (54 - i * 1.6) * ky), dot, dot);
  ctx.fillRect(Math.round(x + 80 * kx) - dot, Math.round(y + 52 * ky) - dot, dot * 2 + 1, dot * 2 + 1);
  // ミツケじま（えらんだ 描きかた）
  const mx = x + 176 * kx;
  const my = y + 74 * ky;
  if (choice === 0) {
    land(176, 74, 16, 10);
  } else if (choice === 1) {
    ctx.strokeStyle = '#5a5040';
    ctx.setLineDash([3, 3]);
    ctx.lineDashOffset = -(t / 8);
    ctx.beginPath(); ctx.ellipse(mx, my, 16 * kx, 10 * ky, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // ふちの 余白に うすい 方眼だけ
  ctx.fillStyle = 'rgba(120,100,70,0.12)';
  for (let gx = x + 10; gx < x + w - 4; gx += big ? 20 : 12) ctx.fillRect(gx, y + 4, 1, h - 8);
  for (let gy = y + 10; gy < y + h - 4; gy += big ? 20 : 12) ctx.fillRect(x + 4, gy, w - 8, 1);
}

const VIGNETTES: Vignette[] = [
  {
    credit: ['ソラツギ モンスターズ', 'ミハテの しろちず'],
    caption: 'ニイハリの ひがた。 ふたりが ならんで\nしおの ひく うみを みている。',
    bg: (ctx, t) => {
      sky(ctx, '#f4c890', '#f8dcb0', '#cfe4f0');
      // 朝日
      ctx.fillStyle = 'rgba(255,236,180,0.9)';
      ctx.beginPath(); ctx.arc(470, 200, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7aa8c8';
      ctx.fillRect(0, 210, W, 40);
      ctx.fillStyle = 'rgba(255,240,200,0.6)';
      for (let i = 0; i < 10; i++) ctx.fillRect(400 + ((i * 37 + t / 3) % 140), 214 + i * 3, 30, 1);
      ctx.fillStyle = '#c8b48a';
      ctx.fillRect(0, 250, W, H - 250);
      ctx.fillStyle = '#9ab0b8';
      for (let i = 0; i < 6; i++) ctx.fillRect(60 + i * 100, 262 + (i % 3) * 18, 50, 4);
      // しるべぐい
      ctx.fillStyle = '#5a3a24'; ctx.fillRect(140, 228, 6, 50); ctx.fillRect(520, 236, 6, 44);
    },
    cast: [{ id: 'mh_ito', x: 280, y: 300, facing: 'right' }, { id: 'mh_usuzumi', x: 340, y: 300, facing: 'left' }],
  },
  {
    credit: ['ゲームデザイン・プログラム', 'AI と いっしょに'],
    caption: 'モトイの いんちょう。「ちずは\nまよわない ための もの」',
    bg: (ctx) => {
      room(ctx, '#5a4a3c', '#4a3c30', '#6a5440');
      shelf(ctx, 40, 60, 150, 180);
      shelf(ctx, 450, 60, 150, 180);
      // あけた 封の はこ
      ctx.fillStyle = '#3a2a1c'; ctx.fillRect(282, 210, 76, 40);
      ctx.fillStyle = '#8a6a3a'; ctx.fillRect(286, 214, 68, 32);
      ctx.fillStyle = '#efe4c6'; ctx.fillRect(292, 200, 26, 18); ctx.fillRect(322, 196, 26, 20);
      // 院の はた（新しい ことば）
      ctx.fillStyle = '#2a4a3a'; ctx.fillRect(250, 30, 140, 90);
      ctx.fillStyle = '#e8d8a8'; ctx.fillRect(256, 36, 128, 78);
      ctx.strokeStyle = '#2a4a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(320, 75, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#2a4a3a'; ctx.fillRect(318, 73, 4, 4);
    },
    cast: [{ id: 'mh_kuga', x: 320, y: 300, facing: 'down' }, { id: 'mh_nagame', x: 240, y: 306, facing: 'right' }],
  },
  {
    credit: ['え', 'AI せいせい ＋ プログラムで かいた え'],
    caption: 'ヨハクだんは きりもりに。\n「かかない ばしょ」を きめる やくめ。',
    bg: (ctx, t) => {
      sky(ctx, '#a8b8c8', '#c8d4dc', '#dce4e8');
      // 霧の 海と 島かげ
      ctx.fillStyle = '#8a9aa8';
      ctx.beginPath(); ctx.ellipse(500, 214, 90, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(240,244,248,0.7)';
      for (let i = 0; i < 6; i++) ctx.fillRect(((i * 120 + t / 2) % (W + 160)) - 120, 190 + i * 9, 160, 6);
      ctx.fillStyle = '#7a8a70';
      ctx.fillRect(0, 240, W, H - 240);
      // しろい まるの はたと 院の しるしの はた
      ctx.fillStyle = '#5a3a24'; ctx.fillRect(150, 140, 4, 120); ctx.fillRect(470, 140, 4, 120);
      ctx.fillStyle = '#f4f4f0'; ctx.fillRect(154, 142, 50, 34);
      ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(179, 159, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#2a4a3a'; ctx.fillRect(474, 142, 50, 34);
      ctx.strokeStyle = '#e8d8a8'; ctx.beginPath(); ctx.arc(499, 159, 10, 0, Math.PI * 2); ctx.stroke();
    },
    cast: [
      { id: 'mh_yohaku_m', x: 240, y: 300, facing: 'down' }, { id: 'mh_usuzumi', x: 300, y: 296, facing: 'down' },
      { id: 'mh_yohaku_f', x: 360, y: 300, facing: 'down' }, { id: 'mh_kasure', x: 420, y: 304, facing: 'left' },
    ],
  },
  {
    credit: ['おんがく', 'AI せいせい ＋ プログラムの ジングル'],
    caption: 'スミナワ ちずてん。 ケイと ツヅリが\nいえの ちずを かきなおす。',
    bg: (ctx, t) => {
      room(ctx, '#6a5a48', '#5a4a3a', '#7a6248');
      shelf(ctx, 30, 70, 120, 170);
      // まど
      ctx.fillStyle = '#9ac8e8'; ctx.fillRect(470, 60, 110, 80);
      ctx.fillStyle = '#4a3a2a'; ctx.fillRect(523, 60, 4, 80); ctx.fillRect(470, 98, 110, 4);
      // 大きな つくえと 地図
      ctx.fillStyle = '#4a3020'; ctx.fillRect(230, 236, 180, 12); ctx.fillRect(240, 248, 8, 30); ctx.fillRect(392, 248, 8, 30);
      mapSheet(ctx, 320, 228, 150, 26, 0, t);
      // 家の しるし（すみつぼの 線）
      ctx.fillStyle = '#20283a'; ctx.fillRect(316, 20, 4, 60);
      ctx.fillStyle = '#c8a04a'; ctx.fillRect(312, 80, 12, 10);
    },
    cast: [{ id: 'mh_kei', x: 270, y: 300, facing: 'up' }, { id: 'mh_bokashi', x: 370, y: 300, facing: 'up' }],
  },
  {
    credit: ['しらべもの・せってい', 'ミハテの ちずを あるいた みんな'],
    caption: 'いんの かべに ハコベの\n「いきもの ちず」が はられた。',
    bg: (ctx) => {
      room(ctx, '#c8b890', '#b4a47c', '#8a6a48');
      // かべの 大きな 紙（いきものの しるし）
      ctx.fillStyle = '#4a3a2a'; ctx.fillRect(196, 26, 248, 168);
      ctx.fillStyle = '#f4ecd4'; ctx.fillRect(200, 30, 240, 160);
      ctx.fillStyle = '#b8c890';
      ctx.beginPath(); ctx.ellipse(300, 110, 70, 44, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(392, 80, 30, 20, 0, 0, Math.PI * 2); ctx.fill();
      const marks = ['#e07040', '#4080d0', '#50a050', '#d0b030', '#a060c0', '#e05080'];
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = marks[i % marks.length];
        ctx.beginPath(); ctx.arc(250 + ((i * 37) % 170), 70 + ((i * 53) % 90), 4, 0, Math.PI * 2); ctx.fill();
      }
    },
    cast: [{ id: 'mh_hakobe', x: 280, y: 300, facing: 'up' }, { id: 'mh_nagame', x: 360, y: 304, facing: 'up' }],
  },
  {
    credit: ['とくべつ かんしゃ', 'ミツケじまの みんな'],
    caption: '',
    bg: (ctx, t, choice) => {
      ctx.fillStyle = '#5a4030';
      ctx.fillRect(0, 0, W, H);
      mapSheet(ctx, W / 2, 168, 440, 240, choice, t, true);
    },
    cast: [],
  },
  {
    credit: ['てんそくの とうの みんな', 'コチ・ヒザカリ・イリヒ・ホクシン'],
    caption: 'てんそくの とうの うえに、\nうすい くもの みちが かかった。',
    bg: (ctx, t) => {
      sky(ctx, '#5a78b8', '#9ab8e0', '#dce8f4', H);
      // 雲の 海
      ctx.fillStyle = '#eef2f8';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath(); ctx.ellipse(((i * 90 + t / 4) % (W + 120)) - 60, 300 + (i % 3) * 14, 70, 22, 0, 0, Math.PI * 2); ctx.fill();
      }
      // 塔
      ctx.fillStyle = '#6a6458'; ctx.fillRect(140, 120, 60, 200);
      ctx.fillStyle = '#8a8274'; ctx.fillRect(146, 120, 10, 200);
      ctx.fillStyle = '#b08a4a'; ctx.fillRect(132, 106, 76, 16);
      ctx.fillStyle = '#e8c870'; ctx.beginPath(); ctx.arc(170, 96, 12, 0, Math.PI * 2); ctx.fill();
      // 雲の通い路（塔の 上から 空へ）
      for (let i = 0; i < 40; i++) {
        const a = 0.5 - i * 0.01;
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fillRect(196 + i * 11, 96 - i * 2 - Math.round(Math.sin(i / 4 + t / 50) * 2), 14, 5);
      }
    },
    cast: [],
  },
];

/** さいごの 場面（見習い寮の 机） */
const FINAL_CAPTION = 'みならい りょうの つくえ。\nよはくの ある ちず。';

export class MihateCreditsScene extends Scene {
  private t = 0;
  private phase: 'roll' | 'end' | 'fade' = 'roll';
  private endT = 0;
  private fade = 0;
  private sheets = new Map<string, HTMLImageElement>();
  private readonly choice: number;

  constructor(game: Game, private onDone: () => void) {
    super(game);
    const v = game.save.vars.mh_mitsuke_choice;
    this.choice = v === 0 || v === 2 ? v : 1;
    const ids = new Set(VIGNETTES.flatMap((v) => v.cast.map((c) => c.id)));
    for (const id of ids) void loadImage(`sprites/field/chars/${id}.png`).then((i) => this.sheets.set(id, i)).catch(() => undefined);
    void loadImage(playerLook(game.save.campaign).fieldPath).then((i) => this.sheets.set('@player', i)).catch(() => undefined);
  }

  enter(): void {
    void this.game.audio.playBgm('mh_ending', { fadeIn: 1 });
    this.game.audio.setAmbience(null, 1, 2);
  }

  /** 場面の ぜんぶの ながさ（さいごの 机の 場面の はじまり まで） */
  private get rollLen(): number {
    return VIGNETTES.length * LEN;
  }

  update(): void {
    const inp = this.game.input;
    if (this.phase === 'roll') {
      const fast = inp.down('a') || inp.down('b');
      this.t += fast ? 4 : 1;
      if (this.t >= this.rollLen + FADE) this.phase = 'end';
      return;
    }
    if (this.phase === 'end') {
      this.t++;
      this.endT++;
      if (this.endT > 90 && (inp.pressed('a') || inp.pressed('start') || inp.tap)) {
        this.game.audio.sfx('confirm');
        this.game.audio.stopBgm(1.5);
        this.phase = 'fade';
      }
      return;
    }
    this.fade = Math.min(1, this.fade + 1 / 45);
    if (this.fade >= 1) {
      this.game.scenes.pop();
      this.onDone();
    }
  }

  private drawWho(ctx: Ctx, w: Who): void {
    const img = this.sheets.get(w.id);
    if (!img) return;
    const fi = frameIndex(w.facing ?? 'down', 0);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(w.x, w.y - 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(img, fi * CHAR_W, 0, CHAR_W, CHAR_H, w.x - CHAR_W, w.y - CHAR_H * 2, CHAR_W * 2, CHAR_H * 2);
  }

  private caption(ctx: Ctx, text: string): void {
    if (!text) return;
    const f = this.game.font;
    const lines = text.split('\n');
    ctx.fillStyle = 'rgba(16,20,36,0.62)';
    ctx.fillRect(0, H - 22 - lines.length * 18, W, lines.length * 18 + 14);
    lines.forEach((l, i) => f.drawOutlined(ctx, l, Math.round(W / 2 - f.measure(l) / 2), H - 16 - (lines.length - i) * 18, '#ffffff', '#202848'));
  }

  private credit(ctx: Ctx, [head, name]: [string, string]): void {
    const f = this.game.font;
    f.drawOutlined(ctx, head, Math.round(W / 2 - f.measure(head) / 2), 12, '#f8e8a0', '#202848');
    f.drawOutlined(ctx, name, Math.round(W / 2 - f.measure(name) / 2), 30, '#ffffff', '#202848');
  }

  /** ミツケじまの 場面の ひとこと（えらんだ 描きかた） */
  private mitsukeCaption(): string {
    if (this.choice === 0) return 'ちずの うえの ミツケじま。\nしっかりした せんで かいて ある。';
    if (this.choice === 2) return 'ミツケじまの ところは しろい まま。\nそこは よはく。 みつけないで おく。';
    return 'ちずの うえの ミツケじま。\nてんせんで「ときどき みえる」。';
  }

  /** 見習い寮の 机（さいごの 場面） */
  private drawDesk(ctx: Ctx): void {
    room(ctx, '#7a6a58', '#6a5a4a', '#8a6a4a');
    // まど（よるあけの 空と 雲の みち）
    ctx.fillStyle = '#4a3a2a'; ctx.fillRect(236, 14, 168, 84);
    const g = ctx.createLinearGradient(0, 18, 0, 94);
    g.addColorStop(0, '#2a3a78'); g.addColorStop(1, '#e8a888');
    ctx.fillStyle = g; ctx.fillRect(240, 18, 160, 76);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 12; i++) ctx.fillRect(250 + i * 12, 80 - i * 4, 10, 3);
    ctx.fillStyle = '#4a3a2a'; ctx.fillRect(318, 18, 4, 76); ctx.fillRect(240, 54, 160, 4);
    // つくえ（うえから すこし みおろす）
    ctx.fillStyle = '#7a5232'; ctx.fillRect(120, 150, 400, 62);
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(120, 212, 400, 12);
    ctx.fillStyle = '#4a2e1a'; ctx.fillRect(132, 224, 12, 72); ctx.fillRect(496, 224, 12, 72);
    mapSheet(ctx, 320, 181, 240, 52, this.choice, this.t);
    // ペンと はりばこ
    ctx.fillStyle = '#20283a'; ctx.fillRect(452, 196, 34, 3);
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(150, 166, 22, 18);
    ctx.fillStyle = '#d8c070'; ctx.beginPath(); ctx.arc(161, 175, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c03030'; ctx.fillRect(160, 171, 2, 5);
  }

  render(ctx: Ctx): void {
    ctx.imageSmoothingEnabled = false;
    const t = this.t;
    const idx = Math.min(VIGNETTES.length, Math.floor(t / LEN));
    const local = t - idx * LEN;
    let alpha = 1;
    if (idx < VIGNETTES.length) {
      const v = VIGNETTES[idx];
      v.bg(ctx, t, this.choice);
      for (const w of [...v.cast].sort((a, b) => a.y - b.y)) this.drawWho(ctx, w);
      this.credit(ctx, v.credit);
      this.caption(ctx, v.caption || this.mitsukeCaption());
      alpha = Math.min(1, local / FADE, (LEN - local) / FADE);
    } else {
      this.drawDesk(ctx);
      this.drawWho(ctx, { id: '@player', x: 320, y: 330, facing: 'up' });
      this.caption(ctx, FINAL_CAPTION);
      alpha = Math.min(1, local / FADE);
      if (this.phase !== 'roll') {
        const f = this.game.font;
        ctx.globalAlpha = Math.min(1, this.endT / 60);
        f.drawScaled(ctx, 'おわり', Math.round(W / 2 - f.measure('おわり')), 108, 2, '#fff8e8', '#283060');
        ctx.globalAlpha = 1;
      }
    }
    // 場面の つなぎは くらく
    if (alpha < 1) {
      ctx.fillStyle = `rgba(8,8,16,${(1 - Math.max(0, alpha)).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(8,8,16,${this.fade.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
