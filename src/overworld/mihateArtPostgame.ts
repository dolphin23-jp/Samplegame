/**
 * 本編（ミハテ）の クリア後の 置き物（コードで 描く）。docs/v2/STORY.md §5.7 Z1〜Z3。
 *   cloud_veil くもの かべ（てんそくぎの まの 北。ゆるしぶみ まで ふさぐ。1 マス）
 *   sky_gate 空路の門（くもの しろい もん。5×3 マス。まんなかは とおれる）
 *   sky_ship そらの ふね（そらの みなとの のりば。4×5 マス）
 */
import { hash } from './tiles';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/** ふくらんだ 雲の かたまり（まるを かさねる） */
function puff(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, seed: number, light = '#ffffff', shade = '#c8d8f0'): void {
  const n = 7;
  g.fillStyle = shade;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 0.55 + hash(i, seed, 1) * 0.35;
    g.beginPath(); g.ellipse(cx + Math.cos(a) * rx * 0.6, cy + Math.sin(a) * ry * 0.45 + 3, rx * r * 0.6, ry * r * 0.6, 0, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = light;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 0.5 + hash(i, seed, 2) * 0.35;
    g.beginPath(); g.ellipse(cx + Math.cos(a) * rx * 0.55, cy + Math.sin(a) * ry * 0.4, rx * r * 0.55, ry * r * 0.55, 0, 0, Math.PI * 2); g.fill();
  }
}

/** クリア後の 置き物（知らない 名前は null） */
export function postgameProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    case 'cloud_veil': {
      const [c, g] = canvas(64, 60);
      puff(g, 32, 36, 30, 22, 71);
      puff(g, 22, 22, 16, 14, 72);
      puff(g, 42, 20, 18, 15, 73);
      // うすい うずの すじ
      g.strokeStyle = 'rgba(150,175,215,0.7)'; g.lineWidth = 2;
      g.beginPath(); g.arc(32, 34, 9, Math.PI * 0.2, Math.PI * 1.5); g.stroke();
      g.beginPath(); g.arc(32, 34, 4, Math.PI * 1.2, Math.PI * 2.4); g.stroke();
      return c;
    }
    case 'sky_gate': {
      const [c, g] = canvas(160, 136);
      // 足もとの 雲
      puff(g, 22, 122, 24, 12, 81);
      puff(g, 138, 122, 24, 12, 82);
      // 柱（しろい いし・金の 帯）
      for (const x of [14, 128]) {
        g.fillStyle = '#9aa8c8'; g.fillRect(x, 30, 18, 92);
        g.fillStyle = '#eef2fa'; g.fillRect(x + 2, 30, 13, 92);
        g.fillStyle = '#c8d2ea'; g.fillRect(x + 12, 30, 3, 92);
        g.fillStyle = '#d8b048'; g.fillRect(x, 44, 18, 4); g.fillRect(x, 100, 18, 4);
        g.fillStyle = '#f4dc80'; g.fillRect(x + 2, 45, 13, 1); g.fillRect(x + 2, 101, 13, 1);
      }
      // 上の はり（ゆるい アーチ）
      g.fillStyle = '#9aa8c8';
      g.beginPath(); g.moveTo(6, 34); g.quadraticCurveTo(80, 2, 154, 34); g.lineTo(154, 44); g.quadraticCurveTo(80, 14, 6, 44); g.closePath(); g.fill();
      g.fillStyle = '#eef2fa';
      g.beginPath(); g.moveTo(8, 34); g.quadraticCurveTo(80, 5, 152, 34); g.lineTo(152, 40); g.quadraticCurveTo(80, 11, 8, 40); g.closePath(); g.fill();
      // まんなかの 金の しるし（いなずまの ような 線）
      g.fillStyle = '#d8b048';
      g.beginPath(); g.moveTo(80, 8); g.lineTo(88, 18); g.lineTo(82, 18); g.lineTo(86, 28); g.lineTo(74, 15); g.lineTo(80, 15); g.closePath(); g.fill();
      // はりの 上の 雲
      puff(g, 30, 30, 22, 10, 83);
      puff(g, 130, 30, 22, 10, 84);
      return c;
    }
    case 'sky_ship': {
      const [c, g] = canvas(128, 132);
      // 下の 雲（うかんで いる）
      puff(g, 64, 118, 56, 14, 91, '#f4f8ff', '#c0d0ea');
      // ふうせん（うえの ほ）
      g.fillStyle = '#b84a3a';
      g.beginPath(); g.ellipse(64, 34, 50, 26, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e07050';
      g.beginPath(); g.ellipse(60, 30, 44, 20, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f4c070';
      for (const x of [34, 64, 94]) g.fillRect(x - 1, 10, 3, 48);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath(); g.ellipse(48, 22, 18, 6, -0.2, 0, Math.PI * 2); g.fill();
      // つな
      g.strokeStyle = '#5a4028'; g.lineWidth = 2;
      for (const [a, b] of [[24, 30], [50, 52], [78, 76], [104, 98]] as [number, number][]) {
        g.beginPath(); g.moveTo(a, 50); g.lineTo(b, 78); g.stroke();
      }
      // 船体（木）
      g.fillStyle = '#5a3a22';
      g.beginPath(); g.moveTo(14, 78); g.lineTo(114, 78); g.lineTo(100, 104); g.lineTo(28, 104); g.closePath(); g.fill();
      g.fillStyle = '#8a5e36';
      g.beginPath(); g.moveTo(18, 80); g.lineTo(110, 80); g.lineTo(98, 98); g.lineTo(30, 98); g.closePath(); g.fill();
      g.fillStyle = '#d8b048'; g.fillRect(20, 84, 88, 3);
      // まど
      g.fillStyle = '#2a3a58';
      for (const x of [38, 58, 78]) g.fillRect(x, 89, 8, 6);
      g.fillStyle = '#a8d0f0';
      for (const x of [38, 58, 78]) g.fillRect(x + 1, 90, 3, 2);
      // かじ（うしろ）
      g.fillStyle = '#e8e0d0';
      g.beginPath(); g.moveTo(112, 76); g.lineTo(126, 66); g.lineTo(122, 90); g.closePath(); g.fill();
      return c;
    }
  }
  return null;
}
