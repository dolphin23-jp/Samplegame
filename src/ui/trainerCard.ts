/**
 * トレーナーカード。名前・おかね・ずかん・プレイ時間と、8 つの試練の証（バッジ）を見せる。
 * バッジの絵はコードで描く（タイプの色の円盤に、ドットで描いた模様）。どこをタップしても閉じる。
 */
import { loadImage } from '../engine/assets';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { hasBadge, hasItem, playTime } from '../game/state';
import { TYPE_COLORS, type TypeId } from '../data/types';
import { UI } from './window';

/** 試練の順（b1〜b8）とタイプ */
export const BADGE_TYPES: TypeId[] = ['flying', 'bug', 'rock', 'electric', 'water', 'fire', 'ghost', 'dragon'];

/** 模様（'#' は明るい色、'+' は暗い色）。どれも 11×11 */
const MOTIF: Record<string, string[]> = {
  flying: [
    '..........#', '........###', '......#####', '....##+####', '..##+######', '##+########',
    '.##+#######', '...########', '.....######', '.......####', '.........##',
  ],
  bug: [
    '.#.......#.', '..#.....#..', '...#####...', '..#######..', '.####+####.', '#####+#####',
    '#####+#####', '#####+#####', '.####+####.', '..###+###..', '...##+##...',
  ],
  rock: [
    '.....#.....', '....###....', '...##+##...', '...#+++#...', '..##+++##..', '..#+++++#..',
    '.##+++++##.', '.#+++++++#.', '##+++++++##', '###########', '...........',
  ],
  electric: [
    '.....#####.', '....#####..', '...#####...', '..#####....', '.#########.', '....#####..',
    '...#####...', '..#####....', '..###......', '.##........', '.#.........',
  ],
  water: [
    '.....#.....', '....###....', '....###....', '...#####...', '..##+####..', '..#+#####..',
    '.##+######.', '.##+######.', '.#########.', '..#######..', '...#####...',
  ],
  fire: [
    '....#......', '....##...#.', '...###..##.', '...####.##.', '..########.', '.####+#####',
    '.###+++####', '.##+++++###', '.##+++++##.', '..##+++##..', '...#####...',
  ],
  ghost: [
    '...#####...', '..#######..', '.#########.', '.##.###.##.', '.##.###.##.', '.#########.',
    '.####+####.', '.#########.', '.#########.', '.#########.', '.#.#.#.#.#.',
  ],
  dragon: [
    '.#.....#...', '.##....##..', '..##....##.', '..###...###', '...###...##', '...###...##',
    '...###...##', '..###...###', '..##....##.', '.##....##..', '.#.....#...',
  ],
};

const CARD = { x: 36, y: 20, w: 568, h: 320 };

export class TrainerCardScene extends Scene {
  private portrait: HTMLImageElement | null = null;
  private t = 0;

  constructor(game: Game, private onClose?: () => void) {
    super(game);
    this.overlay = true;
  }

  enter(): void {
    void loadImage('sprites/field/player.png').then((img) => { this.portrait = img; }).catch(() => undefined);
  }

  update(): void {
    const inp = this.game.input;
    this.t++;
    if (inp.pressed('a') || inp.pressed('b') || inp.pressed('start') || inp.tap) {
      this.game.audio.sfx('cancel');
      this.game.scenes.pop();
      this.onClose?.();
    }
  }

  /** カードの地（枠・色・縞・見出しの帯）。変わらないので 1 度だけ描いておく */
  private cardBg: HTMLCanvasElement | null = null;

  private background(): HTMLCanvasElement {
    if (this.cardBg) return this.cardBg;
    const { w, h } = CARD;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!;
    // 角を落とした二重枠
    g.fillStyle = '#283048';
    g.fillRect(3, 0, w - 6, h);
    g.fillRect(0, 3, w, h - 6);
    g.fillRect(1, 1, w - 2, h - 2);
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#fff4d8');
    grd.addColorStop(1, '#f2d6a0');
    g.fillStyle = grd;
    g.fillRect(3, 3, w - 6, h - 6);
    // うすい斜めの縞
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let k = -h; k < w; k += 24) {
      for (let i = 0; i < h - 6; i += 2) {
        const px = 3 + k + i;
        if (px >= 3 && px < w - 5) g.fillRect(px, 3 + i, 2, 2);
      }
    }
    // 見出しの帯
    g.fillStyle = '#3868c8';
    g.fillRect(3, 3, w - 6, 34);
    g.fillStyle = '#5888e0';
    g.fillRect(3, 3, w - 6, 3);
    this.cardBg = c;
    return c;
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const s = g.save;
    const f = g.font;
    ctx.fillStyle = 'rgba(16,16,32,0.55)';
    ctx.fillRect(0, 0, W, H);
    const { x, y, w } = CARD;
    ctx.drawImage(this.background(), x, y);
    f.draw(ctx, 'トレーナーカード', x + 20, y + 11, UI.textLight, '#203060');
    f.drawRight(ctx, 'タップで とじる', x + w - 18, y + 11, '#c8d8f8');

    // 左: 記録
    const rows: [string, string][] = [['なまえ', s.name], ['おかね', `${s.money}リン`]];
    if (hasItem(s, 'dex')) rows.push(['ずかん', `${s.caught.length}ひき`]);
    rows.push(['プレイじかん', playTime(s)]);
    rows.forEach(([k, v], i) => {
      const ry = y + 52 + i * 34;
      f.draw(ctx, k, x + 26, ry, '#604828');
      f.drawRight(ctx, v, x + 374, ry, UI.text, '#e8d0a0');
      ctx.fillStyle = '#d8b880';
      ctx.fillRect(x + 24, ry + 22, 352, 1);
    });

    // 右: 主人公の絵
    const px = x + 404;
    const py = y + 48;
    ctx.fillStyle = '#283048';
    ctx.fillRect(px, py, 140, 144);
    const bg = ctx.createLinearGradient(0, py, 0, py + 144);
    bg.addColorStop(0, '#bfe0f8');
    bg.addColorStop(1, '#88c070');
    ctx.fillStyle = bg;
    ctx.fillRect(px + 2, py + 2, 136, 140);
    if (this.portrait) {
      ctx.imageSmoothingEnabled = false;
      // 歩行シートの「下向き・立ち」（2 コマ目）を 2 倍で
      ctx.drawImage(this.portrait, 32, 0, 32, 48, px + 38, py + 30, 64, 96);
    }

    // 下: バッジ
    const by = y + 206;
    f.draw(ctx, 'バッジ', x + 26, by, '#604828');
    f.drawRight(ctx, `${BADGE_TYPES.filter((_, i) => hasBadge(s, `b${i + 1}`)).length} / 8`, x + w - 26, by, '#604828');
    ctx.fillStyle = 'rgba(96,64,32,0.18)';
    ctx.fillRect(x + 20, by + 22, w - 40, 72);
    BADGE_TYPES.forEach((type, i) => {
      const cx = x + 54 + i * 66;
      drawBadge(ctx, cx, by + 58, type, hasBadge(s, `b${i + 1}`), (this.t + i * 23) % 180);
    });
  }
}

/** 点で描く円盤（にじまない） */
function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35);
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

/** 色を明るく（k > 0）・暗く（k < 0）する */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

/** 試練の証 1 つ。持っていなければ、はめこむ くぼみだけ */
export function drawBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, type: TypeId, owned: boolean, t = 0): void {
  if (!owned) {
    disc(ctx, cx, cy, 22, 'rgba(96,64,32,0.30)');
    disc(ctx, cx, cy + 1, 20, 'rgba(255,248,232,0.35)');
    disc(ctx, cx, cy, 19, 'rgba(96,64,32,0.22)');
    return;
  }
  const base = TYPE_COLORS[type];
  disc(ctx, cx + 1, cy + 2, 22, 'rgba(40,32,24,0.35)');
  disc(ctx, cx, cy, 22, '#283048');
  disc(ctx, cx, cy, 20, shade(base, -0.25));
  disc(ctx, cx, cy - 1, 18, base);
  disc(ctx, cx - 5, cy - 7, 6, shade(base, 0.35));
  const mask = MOTIF[type];
  const k = 2;
  const ox = cx - Math.floor((mask[0].length * k) / 2);
  const oy = cy - Math.floor((mask.length * k) / 2);
  mask.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = row[i];
      if (c === '.') continue;
      ctx.fillStyle = c === '#' ? '#fffaf0' : shade(base, -0.35);
      ctx.fillRect(ox + i * k, oy + j * k, k, k);
    }
  });
  // ときどき光る
  if (t < 24) {
    const a = 1 - Math.abs(t - 12) / 12;
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    ctx.fillRect(cx + 9, cy - 16, 1, 9);
    ctx.fillRect(cx + 5, cy - 12, 9, 1);
  }
}
