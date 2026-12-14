/**
 * 本編（ミハテ）の クリア後の 置き物（コードで 描く）。docs/v2/STORY.md §5.7 Z1〜Z3。
 *   cloud_veil くもの かべ（てんそくぎの まの 北。ゆるしぶみ まで ふさぐ。1 マス）
 *   sky_gate 空路の門（ふるい そらの やしろの しろ石の アーチ。5×3 マス。まんなかは とおれる。内がわの ゆらめきは mihateArtSkyway.ts）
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
      // ふるい そらの やしろの 門: しろ石の 2 本の はしらと 石を くんだ まるい アーチ、かなめ石に 金の 星。
      // 内がわ（mihateArtSkyway.ts の SKY_GATE_OPENING）に drawSkywayFx が うすい 光の まくを 描く
      const [c, g] = canvas(160, 136);
      const OUT = '#2a2c38';
      const stone = (k: number) => `rgb(${Math.round(226 * k)},${Math.round(230 * k)},${Math.round(238 * k)})`;
      // 足もとの 雲
      puff(g, 32, 124, 30, 12, 81);
      puff(g, 128, 124, 30, 12, 82);
      // はしら（石を つんだ 四角い はしら。上下に ひろい 台）
      for (const x of [22, 116]) {
        g.fillStyle = OUT; g.fillRect(x - 1, 60, 24, 56);
        for (let i = 0; i < 4; i++) {
          const y = 61 + i * 13;
          const k = 0.92 + hash(i, x, 3) * 0.1;
          g.fillStyle = stone(k); g.fillRect(x, y, 22, 12);
          g.fillStyle = stone(k * 0.84); g.fillRect(x + 15, y, 7, 12);
          g.fillStyle = '#ffffff'; g.fillRect(x + 1, y, 2, 12);
          g.fillStyle = 'rgba(70,80,110,0.55)'; g.fillRect(x, y + 12, 22, 1);
        }
        // きざんだ わ（はしらの まんなか）
        g.strokeStyle = 'rgba(176,140,64,0.9)'; g.lineWidth = 1;
        g.beginPath(); g.arc(x + 11, 88, 5, 0, Math.PI * 2); g.stroke();
        g.fillStyle = 'rgba(232,200,120,0.9)'; g.fillRect(x + 10, 87, 2, 2);
        // 台
        g.fillStyle = OUT; g.fillRect(x - 5, 114, 32, 10);
        g.fillStyle = stone(0.95); g.fillRect(x - 4, 115, 30, 7);
        g.fillStyle = stone(0.78); g.fillRect(x - 4, 120, 30, 2);
        g.fillStyle = OUT; g.fillRect(x - 4, 56, 30, 8);
        g.fillStyle = stone(1); g.fillRect(x - 3, 57, 28, 5);
        g.fillStyle = 'rgba(176,140,64,0.9)'; g.fillRect(x - 3, 61, 28, 1);
        // ひびと こけ
        g.fillStyle = 'rgba(70,80,110,0.5)';
        let cx = x + 6 + Math.floor(hash(x, 1, 5) * 8);
        for (let y = 70; y < 86; y += 2) { g.fillRect(cx, y, 1, 2); cx += hash(y, x, 5) < 0.5 ? -1 : 1; }
        g.fillStyle = '#86b0a4'; g.fillRect(x + 2, 110, 6, 2); g.fillRect(x + 14, 111, 5, 1);
      }
      // まるい アーチ（くさびの 石を ならべる）
      const acx = 80, acy = 60, r0 = 36, r1 = 50;
      g.fillStyle = OUT;
      g.beginPath(); g.arc(acx, acy, r1 + 1, Math.PI, 0); g.arc(acx, acy, r0 - 1, 0, Math.PI, true); g.closePath(); g.fill();
      const n = 11;
      for (let i = 0; i < n; i++) {
        const a0 = Math.PI + (i / n) * Math.PI, a1 = Math.PI + ((i + 1) / n) * Math.PI;
        const k = i === (n >> 1) ? 1.04 : 0.9 + hash(i, 7, 9) * 0.1;
        g.fillStyle = stone(k);
        g.beginPath(); g.arc(acx, acy, r1, a0 + 0.012, a1 - 0.012); g.arc(acx, acy, r0, a1 - 0.012, a0 + 0.012, true); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.beginPath(); g.arc(acx, acy, r1 - 1, a0 + 0.03, a1 - 0.03); g.arc(acx, acy, r1 - 3, a1 - 0.03, a0 + 0.03, true); g.closePath(); g.fill();
      }
      // アーチの 金の すじ
      g.strokeStyle = 'rgba(200,160,72,0.9)'; g.lineWidth = 1;
      g.beginPath(); g.arc(acx, acy, r0 + 4, Math.PI, 0); g.stroke();
      // かなめ石（上に つきでた 石）と 金の 星
      g.fillStyle = OUT; g.fillRect(70, 4, 20, 14);
      g.fillStyle = stone(1.04); g.fillRect(71, 5, 18, 12);
      g.fillStyle = '#ffffff'; g.fillRect(71, 5, 18, 1);
      g.fillStyle = '#d8b048';
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const r = k % 2 ? 3 : 6;
        g.beginPath(); g.moveTo(80, 11); g.lineTo(80 + Math.cos(a - 0.4) * 1.6, 11 + Math.sin(a - 0.4) * 1.6); g.lineTo(80 + Math.cos(a) * r, 11 + Math.sin(a) * r);
        g.lineTo(80 + Math.cos(a + 0.4) * 1.6, 11 + Math.sin(a + 0.4) * 1.6); g.closePath(); g.fill();
      }
      g.fillStyle = '#fff6c8'; g.fillRect(79, 10, 2, 2);
      // アーチから たれる ちいさな すず（3 つ）
      for (const [x, len] of [[58, 10], [80, 6], [102, 10]] as [number, number][]) {
        const y = acy - Math.sqrt(Math.max(0, (r0 - 1) ** 2 - (x - acx) ** 2));
        g.fillStyle = '#6a6458'; g.fillRect(x, Math.round(y), 1, len);
        g.fillStyle = '#2a2c38'; g.fillRect(x - 2, Math.round(y) + len, 5, 4);
        g.fillStyle = '#e8c870'; g.fillRect(x - 1, Math.round(y) + len, 3, 3);
      }
      // アーチに かかる うすい 雲
      puff(g, 34, 54, 18, 7, 83);
      puff(g, 128, 56, 16, 7, 84);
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
