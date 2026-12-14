/**
 * 石の 塔と 地下の 書庫の 中の 置き物（コードで 描く。MapDef.look.props の さしかえと MapDef.scenery の 見るだけの 置き物）。
 * mihateArt.ts の mihateProp から よばれる（props/<name>.png が できたら そちらに かわる）。
 *  ノロシの のろし台: beacon_brazier てつの おおきな ひばち（火は drawInteriorFx）/ beacon_brazier_cold 火の ない ひばち（まきが くまれて いる）/
 *    beacon_window 石の かべの ほそい まど（下の マスに 立って しらべる。絵は かべの 上に のる）/ oil_lamp_wall かべの あぶら ランプ /
 *    wood_store かべに つんだ まき / rope_hank かべに かけた なわの たば / flag_rack あいずの はたを かけた かけだい /
 *    hearth_slab ひばちの 下の 石の だい（床。3×3）/ wood_crate まきの はこ
 *  モトイの ふうじ しょこ: vault_shelf ほこりを かぶった たな / seal_chest ふうじの はこ（てつの おびと ふうじの かみ）/
 *    vault_lamp ひくい あぶら ランプ / vault_rug すりきれた くらい じゅうたん / wall_chain かべの くさりと じょう /
 *    seal_tags かべの ふうじの かみ / iron_chests つみかさねた てつの はこ / seal_circle 床の ふうじの わ（床。3×3）
 */
import { H, W } from '../engine/screen';
import type { FieldScene } from './field';
import { present } from './map';
import { hash, TILE } from './tiles';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

const OUT = '#26201e';

function rect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, line = OUT): void {
  g.fillStyle = line; g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = fill; g.fillRect(x, y, w, h);
}

/** てつの ひばち（足・はち・ふちの びょう）。中身は inner が 描く */
function brazier(g: CanvasRenderingContext2D, inner: (g: CanvasRenderingContext2D) => void, hot: boolean): void {
  // 足（3 本。まえの 2 本と うしろの 1 本）
  const leg = (x0: number, y0: number, x1: number, y1: number) => {
    g.strokeStyle = OUT; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = '#4a4648'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.fillStyle = OUT; g.fillRect(x1 - 4, y1 - 1, 8, 4);
    g.fillStyle = '#5a5658'; g.fillRect(x1 - 3, y1, 6, 2);
  };
  leg(28, 40, 28, 58);
  leg(16, 40, 9, 60);
  leg(40, 40, 47, 60);
  // あしを つなぐ わ
  g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); g.ellipse(28, 50, 15, 4, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#5a5658'; g.lineWidth = 1; g.beginPath(); g.ellipse(28, 50, 15, 4, 0, 0, Math.PI * 2); g.stroke();
  // はち（下が まるい）
  g.fillStyle = OUT;
  g.beginPath(); g.moveTo(3, 25); g.quadraticCurveTo(5, 44, 28, 45); g.quadraticCurveTo(51, 44, 53, 25); g.closePath(); g.fill();
  const body = g.createLinearGradient(4, 0, 52, 0);
  body.addColorStop(0, '#6a6466'); body.addColorStop(0.35, '#4a4547'); body.addColorStop(1, '#2e2a2c');
  g.fillStyle = body;
  g.beginPath(); g.moveTo(5, 26); g.quadraticCurveTo(7, 42, 28, 43); g.quadraticCurveTo(49, 42, 51, 26); g.closePath(); g.fill();
  // おびと びょう
  g.fillStyle = '#2e2a2c'; g.fillRect(8, 33, 40, 2);
  g.fillStyle = '#8a8486';
  for (let x = 10; x <= 46; x += 6) g.fillRect(x, 33, 1, 1);
  if (hot) {
    // 火に てらされた ふち（上）
    g.fillStyle = 'rgba(255,140,60,0.35)'; g.fillRect(8, 27, 40, 4);
  }
  // ふち（だえんの 口）
  g.fillStyle = OUT; g.beginPath(); g.ellipse(28, 25, 26, 8, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = hot ? '#8a6a5a' : '#6e6a6c'; g.beginPath(); g.ellipse(28, 24, 25, 7, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1e1a1a'; g.beginPath(); g.ellipse(28, 25, 21, 5, 0, 0, Math.PI * 2); g.fill();
  inner(g);
  // ふちの まえの はし（中身の まえに かぶる）
  g.fillStyle = OUT; g.fillRect(4, 27, 48, 2);
  g.fillStyle = hot ? '#b08a70' : '#86808a'; g.fillRect(6, 27, 44, 1);
  // とって（りょうがわの わ）
  for (const x of [2, 54]) {
    g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); g.arc(x, 30, 3, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#6a6466'; g.lineWidth = 1; g.beginPath(); g.arc(x, 30, 3, 0, Math.PI * 2); g.stroke();
  }
}

/** まき（丸太の きりくち つき） */
function log(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number, bark: string, cut: string): void {
  g.strokeStyle = OUT; g.lineWidth = w + 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = bark; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.lineCap = 'butt';
  g.fillStyle = cut; g.beginPath(); g.ellipse(x1, y1, w / 2, w / 2, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(90,60,36,0.7)'; g.fillRect(Math.round(x1), Math.round(y1), 1, 1);
}

/** あたたかい 光の にじみ（すきとおる まるい グラデーション） */
function halo(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, color = '255,190,100'): void {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${color},${a})`);
  gr.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** ふうじの かみ（ほそい かみに 院の しるし: まるに 一本の すじ） */
function sealTag(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ang: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.fillStyle = 'rgba(30,24,20,0.6)'; g.fillRect(-w / 2 + 1, -h / 2 + 1, w, h);
  g.fillStyle = '#d8ccae'; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = '#b8a888'; g.fillRect(-w / 2, h / 2 - 1, w, 1);
  g.strokeStyle = '#8a2a20'; g.lineWidth = 1;
  g.beginPath(); g.arc(0, 0, Math.min(w, h) * 0.32, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#8a2a20'; g.fillRect(-0.5, -Math.min(w, h) * 0.32, 1, Math.min(w, h) * 0.64);
  g.restore();
}

/** てつの おびを まいた はこ */
function ironChest(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, wood: string, seed: number): void {
  rect(g, x, y, w, h, wood);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + h - 3, w, 3);
  g.fillStyle = 'rgba(255,240,220,0.18)'; g.fillRect(x, y, w, 2);
  // ふたの さかい
  g.fillStyle = OUT; g.fillRect(x, y + Math.round(h * 0.38), w, 1);
  // てつの おび
  for (const bx of [x + 3, x + w - 6]) {
    g.fillStyle = '#3a383c'; g.fillRect(bx, y, 3, h);
    g.fillStyle = '#76727a'; g.fillRect(bx, y, 1, h);
    g.fillStyle = '#a8a4ac'; g.fillRect(bx + 1, y + 2, 1, 1); g.fillRect(bx + 1, y + h - 3, 1, 1);
  }
  // じょう
  const lx = x + (w >> 1) - 2;
  const ly = y + Math.round(h * 0.38) - 1;
  g.fillStyle = OUT; g.fillRect(lx - 1, ly - 1, 6, 7);
  g.fillStyle = '#8a7a5a'; g.fillRect(lx, ly, 4, 5);
  g.fillStyle = '#2a2420'; g.fillRect(lx + 1, ly + 2, 2, 2);
  if (hash(seed, 1, 5) < 0.7) sealTag(g, x + w * 0.5 + 6, y + h * 0.6, 5, 10, 0.2);
  // ほこり
  g.fillStyle = 'rgba(200,196,184,0.28)'; g.fillRect(x + 1, y, w - 2, 1);
}

/** 石の 塔と 書庫の 置き物（知らない 名前は null） */
export function interiorProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    // ------------------------------------------------ のろし台
    case 'beacon_brazier': {
      const [c, g] = canvas(58, 62);
      brazier(g, (g) => {
        // おき火（あかく ひかる まき）
        g.fillStyle = '#5a1e10'; g.beginPath(); g.ellipse(28, 24, 20, 4.5, 0, 0, Math.PI * 2); g.fill();
        for (let i = 0; i < 14; i++) {
          const x = 10 + Math.floor(hash(i, 1, 13) * 36);
          const y = 21 + Math.floor(hash(i, 2, 13) * 6);
          g.fillStyle = hash(i, 3, 13) < 0.5 ? '#e85a18' : '#ffb030';
          g.fillRect(x, y, 3, 2);
        }
        g.fillStyle = '#fff0a0'; g.fillRect(24, 23, 8, 2);
      }, true);
      return c;
    }
    case 'beacon_brazier_cold': {
      const [c, g] = canvas(58, 62);
      brazier(g, (g) => {
        g.fillStyle = '#4a4648'; g.beginPath(); g.ellipse(28, 25, 20, 4.5, 0, 0, Math.PI * 2); g.fill();
        // くまれた まき（はしは こげて くろい）
        log(g, 12, 25, 40, 15, 5, '#7a5634', '#3a2a20');
        log(g, 44, 26, 18, 14, 5, '#6a4a2e', '#3a2a20');
        log(g, 20, 26, 34, 12, 4, '#86603a', '#c8a070');
        log(g, 36, 25, 24, 13, 4, '#7a5634', '#c8a070');
        // はい
        g.fillStyle = 'rgba(170,166,160,0.7)';
        for (let i = 0; i < 10; i++) g.fillRect(10 + Math.floor(hash(i, 4, 17) * 36), 24 + Math.floor(hash(i, 5, 17) * 3), 2, 1);
      }, false);
      return c;
    }
    case 'beacon_window': {
      // 石の かべの ほそい まど（外は 霧の うみ）。絵の 下 38 ドットは すきとおる（下の マスで しらべる）
      const [c, g] = canvas(32, 86);
      const top = 4;
      g.fillStyle = OUT;
      g.beginPath(); g.moveTo(5, 46); g.lineTo(5, top + 11); g.quadraticCurveTo(16, top - 3, 27, top + 11); g.lineTo(27, 46); g.closePath(); g.fill();
      g.fillStyle = '#9a9286';
      g.beginPath(); g.moveTo(6, 45); g.lineTo(6, top + 11); g.quadraticCurveTo(16, top - 1, 26, top + 11); g.lineTo(26, 45); g.closePath(); g.fill();
      const sky = g.createLinearGradient(0, top + 4, 0, 42);
      sky.addColorStop(0, '#8ea4b4'); sky.addColorStop(0.55, '#c8d4da'); sky.addColorStop(1, '#eef2f2');
      g.fillStyle = sky;
      g.beginPath(); g.moveTo(10, 42); g.lineTo(10, top + 12); g.quadraticCurveTo(16, top + 4, 22, top + 12); g.lineTo(22, 42); g.closePath(); g.fill();
      // 霧の すじ
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(10, 30, 8, 2); g.fillRect(14, 36, 8, 2); g.fillRect(10, 24, 5, 1);
      // まどの こうし と まどわく
      g.fillStyle = '#4a3a2a'; g.fillRect(15, top + 6, 2, 36); g.fillRect(10, 27, 12, 2);
      g.fillStyle = OUT; g.fillRect(3, 44, 26, 4);
      g.fillStyle = '#b8b0a2'; g.fillRect(4, 44, 24, 2);
      return c;
    }
    case 'oil_lamp_wall': {
      const [c, g] = canvas(32, 40);
      halo(g, 16, 16, 16, 0.42);
      // かなぐ
      g.fillStyle = OUT; g.fillRect(14, 6, 4, 22);
      g.fillStyle = '#4a4648'; g.fillRect(15, 6, 2, 22);
      g.fillStyle = OUT; g.fillRect(10, 26, 12, 3);
      // ランプ（ガラスの ほや と あぶらの つぼ）
      g.fillStyle = OUT; g.fillRect(10, 10, 12, 14);
      g.fillStyle = '#f8d880'; g.fillRect(11, 11, 10, 9);
      g.fillStyle = '#fff6c8'; g.fillRect(14, 13, 4, 5);
      g.fillStyle = '#8a6a3a'; g.fillRect(11, 20, 10, 3);
      g.fillStyle = '#c89a50'; g.fillRect(11, 20, 10, 1);
      g.fillStyle = OUT; g.fillRect(12, 7, 8, 3);
      g.fillStyle = '#5a5658'; g.fillRect(13, 8, 6, 1);
      return c;
    }
    case 'wood_store': {
      // かべに つんだ まき（よこに 2 マス）
      const [c, g] = canvas(64, 44);
      g.fillStyle = 'rgba(20,16,14,0.35)'; g.fillRect(2, 38, 60, 5);
      rect(g, 3, 10, 3, 31, '#5a3e2a'); rect(g, 58, 10, 3, 31, '#5a3e2a');
      for (let row = 0; row < 5; row++) {
        const y = 36 - row * 6;
        for (let i = 0; i < 9; i++) {
          const x = 8 + i * 6 + (row % 2 ? 3 : 0);
          if (x > 54) continue;
          const k = hash(i, row, 21);
          g.fillStyle = OUT; g.beginPath(); g.ellipse(x, y, 3.6, 3.2, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = k < 0.5 ? '#b88a58' : '#a07448'; g.beginPath(); g.ellipse(x, y, 2.6, 2.3, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#6a4a2e'; g.fillRect(x, y, 1, 1);
        }
      }
      return c;
    }
    case 'wood_crate': {
      const [c, g] = canvas(32, 36);
      g.fillStyle = 'rgba(20,16,14,0.35)'; g.fillRect(3, 31, 26, 4);
      rect(g, 4, 14, 24, 18, '#8a6440');
      g.fillStyle = '#6a4a2e'; g.fillRect(4, 22, 24, 1); g.fillRect(15, 14, 1, 18);
      // はこから のぞく まき
      for (let i = 0; i < 4; i++) log(g, 7 + i * 6, 15, 9 + i * 5, 6 + (i % 2) * 2, 4, '#7a5634', '#c8a070');
      return c;
    }
    case 'rope_hank': {
      const [c, g] = canvas(32, 40);
      g.fillStyle = OUT; g.fillRect(14, 4, 4, 4);
      g.fillStyle = '#6a6466'; g.fillRect(15, 5, 2, 2);
      for (let r = 10; r >= 4; r -= 3) {
        g.strokeStyle = '#4a3a24'; g.lineWidth = 3; g.beginPath(); g.ellipse(16, 18 + (10 - r) * 0.3, r * 0.75, r * 1.2, 0, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = '#c0a068'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(16, 18 + (10 - r) * 0.3, r * 0.75, r * 1.2, 0, 0, Math.PI * 2); g.stroke();
      }
      g.strokeStyle = '#c0a068'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 30); g.quadraticCurveTo(20, 34, 17, 38); g.stroke();
      return c;
    }
    case 'flag_rack': {
      // あいずの はたを かけた かけだい（かべ。3 まい。すその きれこみ つき）
      const [c, g] = canvas(32, 44);
      rect(g, 1, 5, 30, 3, '#6a4a2e');
      g.fillStyle = '#8a6a44'; g.fillRect(1, 5, 30, 1);
      const cols: [string, string][] = [['#bc3e2e', '#ece6d6'], ['#34569a', '#ece6d6'], ['#dea83e', '#34569a']];
      cols.forEach(([a, b], i) => {
        const x = 2 + i * 10;
        const h = [26, 32, 28][i];
        const top = 8;
        const flag = (pad: number) => {
          g.beginPath();
          g.moveTo(x - pad, top - pad); g.lineTo(x + 8 + pad, top - pad); g.lineTo(x + 8 + pad, top + h + pad);
          g.lineTo(x + 4, top + h - 5 + pad); g.lineTo(x - pad, top + h + pad); g.closePath(); g.fill();
        };
        g.fillStyle = OUT; flag(1);
        g.fillStyle = a; flag(0);
        g.fillStyle = b;
        if (i === 0) { g.fillRect(x, top + 9, 8, 3); g.fillRect(x + 3, top + 2, 2, h - 8); }
        else if (i === 1) { g.fillRect(x + 2, top + 5, 4, 4); g.fillRect(x + 2, top + 15, 4, 4); }
        else { g.beginPath(); g.moveTo(x, top); g.lineTo(x + 8, top + 8); g.lineTo(x + 8, top + 12); g.lineTo(x, top + 4); g.fill(); }
        // かげ（右の ふち）
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + 7, top, 1, h - 4);
      });
      return c;
    }
    case 'hearth_slab': {
      // ひばちの 下の 石の だい（3×3 マス。床に はりつく）
      const [c, g] = canvas(96, 96);
      g.fillStyle = 'rgba(20,16,14,0.45)'; g.fillRect(8, 10, 82, 82);
      g.fillStyle = '#3a3634'; g.fillRect(6, 6, 84, 84);
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 4; i++) {
          const k = 0.85 + hash(i, j, 31) * 0.25;
          const x = 8 + i * 20, y = 8 + j * 20;
          g.fillStyle = `rgb(${Math.round(118 * k)},${Math.round(112 * k)},${Math.round(104 * k)})`; g.fillRect(x, y, 19, 19);
          g.fillStyle = `rgb(${Math.round(140 * k)},${Math.round(134 * k)},${Math.round(124 * k)})`; g.fillRect(x, y, 19, 1);
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + 18, 19, 1);
        }
      }
      // すすと はい（まんなかほど こい）
      const gr = g.createRadialGradient(48, 50, 4, 48, 50, 40);
      gr.addColorStop(0, 'rgba(30,24,22,0.55)'); gr.addColorStop(1, 'rgba(30,24,22,0)');
      g.fillStyle = gr; g.fillRect(6, 6, 84, 84);
      return c;
    }
    // ------------------------------------------------ ふうじ しょこ
    case 'vault_shelf': {
      const [c, g] = canvas(32, 50);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(2, 46, 29, 4);
      rect(g, 2, 3, 28, 44, '#3e2c22');
      g.fillStyle = '#5a4232'; g.fillRect(2, 3, 28, 2);
      for (let s = 0; s < 3; s++) {
        const y = 7 + s * 13;
        g.fillStyle = '#1a1412'; g.fillRect(4, y, 24, 11);
        // まいた かみ・ふるい ちょうめん・はこ
        let x = 5;
        for (let i = 0; x < 27 && i < 8; i++) {
          const k = hash(i, s, 41);
          if (k < 0.35) {
            // まきもの（よこむきの まるい くち）
            g.fillStyle = '#c8bc9a'; g.fillRect(x, y + 6, 4, 4);
            g.fillStyle = '#8a7e62'; g.fillRect(x + 1, y + 7, 2, 2);
            x += 5;
          } else if (k < 0.8) {
            const h = 7 + Math.floor(hash(i, s, 42) * 3);
            const cols = ['#5a3a2a', '#3a4a5a', '#5a5238', '#4a2a2a'];
            g.fillStyle = cols[Math.floor(hash(i, s, 43) * 4)]; g.fillRect(x, y + 11 - h, 3, h);
            g.fillStyle = 'rgba(220,210,180,0.35)'; g.fillRect(x, y + 11 - h + 2, 3, 1);
            x += 3 + (hash(i, s, 44) < 0.3 ? 1 : 0);
          } else {
            g.fillStyle = '#6a5a48'; g.fillRect(x, y + 5, 6, 6);
            g.fillStyle = '#3a383c'; g.fillRect(x, y + 7, 6, 1);
            x += 7;
          }
        }
        // たなの いた と ほこり
        g.fillStyle = '#5a4232'; g.fillRect(3, y + 11, 26, 2);
        g.fillStyle = 'rgba(210,204,190,0.4)'; g.fillRect(4, y + 11, 24, 1);
      }
      // くもの す（右上）
      g.strokeStyle = 'rgba(220,220,216,0.55)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(29, 4); g.lineTo(22, 4); g.moveTo(29, 4); g.lineTo(29, 11); g.moveTo(29, 4); g.lineTo(24, 9);
      g.moveTo(25, 4); g.quadraticCurveTo(27, 7, 29, 8); g.stroke();
      return c;
    }
    case 'seal_chest': {
      // ふうじの はこ（石の だいの 上の 大きな てつの おびの はこ。ひもと ふうじの かみが かかる）
      const [c, g] = canvas(56, 50);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(3, 45, 50, 5);
      // 石の だい
      rect(g, 3, 34, 50, 12, '#6a6670');
      g.fillStyle = '#8a8690'; g.fillRect(3, 34, 50, 2);
      g.fillStyle = '#4a4650'; g.fillRect(3, 44, 50, 2);
      // はこ
      ironChest(g, 9, 12, 38, 22, '#5a3a26', 1);
      // まるい ふた
      g.fillStyle = OUT; g.beginPath(); g.ellipse(28, 13, 20, 6, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#6a4630'; g.beginPath(); g.ellipse(28, 13, 19, 5, 0, Math.PI, 0); g.fill();
      g.fillStyle = 'rgba(255,240,220,0.16)'; g.fillRect(12, 9, 32, 1);
      // ひも（ばってんに かける）
      g.strokeStyle = '#2a1a14'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(10, 10); g.lineTo(46, 33); g.moveTo(46, 10); g.lineTo(10, 33); g.stroke();
      g.strokeStyle = '#a84a30'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(10, 10); g.lineTo(46, 33); g.moveTo(46, 10); g.lineTo(10, 33); g.stroke();
      // ふうじの かみ（むすびめの 上）
      sealTag(g, 28, 22, 9, 14, 0);
      sealTag(g, 15, 26, 5, 10, -0.4);
      sealTag(g, 41, 26, 5, 10, 0.4);
      return c;
    }
    case 'vault_lamp': {
      const [c, g] = canvas(24, 40);
      halo(g, 12, 18, 12, 0.5);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(4, 36, 16, 3);
      // あし
      rect(g, 6, 34, 12, 3, '#3a3638');
      rect(g, 11, 24, 2, 10, '#4a4648');
      // ランプ
      rect(g, 6, 12, 12, 12, '#2e2a2c');
      g.fillStyle = '#e8a848'; g.fillRect(7, 13, 10, 8);
      g.fillStyle = '#ffe098'; g.fillRect(10, 15, 4, 5);
      g.fillStyle = '#2e2a2c'; g.fillRect(11, 13, 2, 8);
      rect(g, 8, 9, 8, 2, '#4a4648');
      g.fillStyle = OUT; g.fillRect(11, 5, 2, 4);
      return c;
    }
    case 'vault_rug': {
      const [c, g] = canvas(60, 40);
      g.fillStyle = '#2a1614'; g.fillRect(2, 4, 56, 32);
      g.fillStyle = '#5a2a24'; g.fillRect(4, 6, 52, 28);
      g.fillStyle = '#7a3a2e'; g.fillRect(8, 10, 44, 20);
      g.fillStyle = '#5a2a24'; g.fillRect(12, 14, 36, 12);
      g.strokeStyle = 'rgba(190,150,90,0.5)'; g.lineWidth = 1; g.strokeRect(10.5, 12.5, 39, 15);
      // すりきれ と ほこり
      for (let i = 0; i < 40; i++) {
        g.fillStyle = hash(i, 1, 51) < 0.5 ? 'rgba(160,150,130,0.35)' : 'rgba(20,10,8,0.35)';
        g.fillRect(4 + Math.floor(hash(i, 2, 51) * 52), 6 + Math.floor(hash(i, 3, 51) * 28), 2, 1);
      }
      // ふさ
      g.fillStyle = '#8a7a5a';
      for (let y = 6; y < 34; y += 3) { g.fillRect(0, y, 2, 1); g.fillRect(58, y, 2, 1); }
      return c;
    }
    case 'wall_chain': {
      // かべの くさり（2 本 たれて、まんなかに じょう）
      const [c, g] = canvas(32, 48);
      for (const [x0, x1] of [[4, 14], [28, 18]] as [number, number][]) {
        for (let i = 0; i < 9; i++) {
          const t = i / 8;
          const x = x0 + (x1 - x0) * t;
          const y = 6 + t * 26 + Math.sin(t * Math.PI) * 4;
          g.fillStyle = OUT; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 5);
          g.fillStyle = i % 2 ? '#7a767e' : '#5a565e'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 3);
        }
      }
      for (const x of [3, 27]) { g.fillStyle = OUT; g.fillRect(x - 1, 3, 4, 4); g.fillStyle = '#8a868e'; g.fillRect(x, 4, 2, 2); }
      // じょう
      rect(g, 12, 32, 9, 9, '#8a7a5a');
      g.strokeStyle = OUT; g.lineWidth = 2; g.beginPath(); g.arc(16.5, 32, 3, Math.PI, 0); g.stroke();
      g.fillStyle = '#2a2420'; g.fillRect(15, 35, 3, 3);
      sealTag(g, 16, 44, 5, 7, 0);
      return c;
    }
    case 'seal_tags': {
      // かべに はった ふうじの かみ（3 まい。すこし はがれかけ）
      const [c, g] = canvas(32, 40);
      sealTag(g, 8, 18, 7, 22, -0.08);
      sealTag(g, 17, 22, 7, 22, 0.05);
      sealTag(g, 25, 17, 7, 20, 0.14);
      g.fillStyle = 'rgba(30,24,20,0.5)'; g.fillRect(4, 6, 24, 1);
      return c;
    }
    case 'iron_chests': {
      // つみかさねた てつの はこ（かべぎわ。2 マス）
      const [c, g] = canvas(64, 52);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(2, 47, 60, 5);
      ironChest(g, 4, 28, 30, 19, '#4e3424', 2);
      ironChest(g, 34, 30, 26, 17, '#5a3e2a', 3);
      ironChest(g, 10, 10, 26, 17, '#563826', 4);
      return c;
    }
    case 'seal_circle': {
      // 床の ふうじの わ（3×3 マス。すりへった 石の 象嵌に 院の しるし）
      const [c, g] = canvas(96, 96);
      g.strokeStyle = 'rgba(20,18,20,0.55)'; g.lineWidth = 3;
      g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(48, 48, 30, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(176,150,96,0.5)'; g.lineWidth = 1;
      g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(48, 48, 30, 0, Math.PI * 2); g.stroke();
      // わの あいだの きざみ（12 こ）
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const x = 48 + Math.cos(a) * 35, y = 48 + Math.sin(a) * 35;
        g.fillStyle = 'rgba(176,150,96,0.55)'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
      }
      // まんなかの しるし（まるに 一本の すじ）
      g.strokeStyle = 'rgba(176,150,96,0.5)'; g.lineWidth = 2;
      g.beginPath(); g.arc(48, 48, 10, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(48, 34); g.lineTo(48, 62); g.stroke();
      return c;
    }
  }
  return null;
}

/** のろし台の ひばちの 火（ほのお・火の粉・まわりを てらす 光）。立っている 物の あと・霧の 前に 描く */
export function drawInteriorFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const def = s.map.def;
  if (!def.look?.props) return;
  const flags = s.game.save.flags;
  for (const o of def.objects ?? []) {
    if (o.kind !== 'decor' || (def.look.props[o.sprite] ?? o.sprite) !== 'beacon_brazier' || !present(o, flags)) continue;
    const cx = o.x * TILE + ox + 16;
    const by = o.y * TILE + oy + TILE - 2 - 62 + 24;
    if (cx < -80 || cx > W + 80 || by < -120 || by > H + 60) continue;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = 70 + Math.sin(frame / 9) * 4;
    const gr = ctx.createRadialGradient(cx, by - 8, 0, cx, by - 8, r);
    gr.addColorStop(0, 'rgba(255,150,60,0.32)');
    gr.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(cx - r, by - 8 - r, r * 2, r * 2);
    ctx.restore();
    // ほのお（5 枚の 舌。まんなかほど たかい）
    for (let k = 0; k < 5; k++) {
      const t = frame / 5 + k * 1.7;
      const mid = 1 - Math.abs(k - 2) / 2.5;
      const hgt = 14 + mid * 14 + Math.sin(t) * 4;
      const x = cx - 14 + k * 7 + Math.sin(t * 1.3) * 1.5;
      ctx.fillStyle = k % 2 ? '#f8b030' : '#e85a1c';
      ctx.beginPath(); ctx.moveTo(x - 5, by); ctx.quadraticCurveTo(x - 4, by - hgt * 0.6, x + Math.sin(t) * 2, by - hgt); ctx.quadraticCurveTo(x + 4, by - hgt * 0.6, x + 5, by); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd860';
    ctx.beginPath(); ctx.ellipse(cx, by - 6, 8, 9 + Math.sin(frame / 4) * 1.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6c0';
    ctx.beginPath(); ctx.ellipse(cx, by - 4, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
    // 火の粉
    for (let k = 0; k < 8; k++) {
      const life = (frame + k * 13 + o.x * 5) % 70;
      const px = cx + Math.sin((frame + k * 40) / 11) * 7 + (hash(k, o.x, 3) - 0.5) * 22;
      const py = by - 16 - life * 0.9;
      ctx.fillStyle = life < 45 ? '#ffd070' : '#c86030';
      ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
    }
  }
}
