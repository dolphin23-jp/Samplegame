/**
 * 本編（ミハテ）の 雲の 上の 高原（あまのふち・イタダキむら）の 置き物の 絵（コードで 描く。props/<name>.png が できたら そちらに かわる）。
 * mihateArt.ts の mihateProp から よばれる。
 *  windsock ふきながし / glider_rack ほの たな / rock_post うきいわの のりばの くい / drift_rock くもに ういた いわの かけら /
 *  race_flag あかい まとの はた / race_flag_blue あおい きょうそうの はた / fog_horn きりぶえの つつ（3 マス）/
 *  fog_horn_broken われた つつ / windmill_small こがたの かざぐるま / windmill むらの おおきな かざぐるま /
 *  tensoku_far 霧の むこうの 天測の塔の 影（うすく すける）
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

function shadow(g: CanvasRenderingContext2D, cx: number, y: number, rx: number): void {
  g.fillStyle = 'rgba(20,40,30,0.28)';
  g.beginPath(); g.ellipse(cx, y, rx, 3, 0, 0, Math.PI * 2); g.fill();
}

/** さお（ふちどり つき） */
function pole(g: CanvasRenderingContext2D, x: number, y0: number, y1: number, w = 3): void {
  g.fillStyle = '#3a2618'; g.fillRect(x - 1, y0, w + 2, y1 - y0);
  g.fillStyle = '#9a6a3c'; g.fillRect(x, y0, w, y1 - y0);
  g.fillStyle = '#c89a5c'; g.fillRect(x, y0, 1, y1 - y0);
}

/** はた（さおの 右に なびく。色は main・shade） */
function banner(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, main: string, shade: string): void {
  for (let i = 0; i < w; i++) {
    const wave = Math.round(Math.sin(i / 3) * 1.5);
    const hh = h - Math.floor((i / w) * (h / 3));
    g.fillStyle = '#2a1a18'; g.fillRect(x + i, y + wave - 1, 1, hh + 2);
    g.fillStyle = i % 6 < 3 ? main : shade; g.fillRect(x + i, y + wave, 1, hh);
  }
}

/** 羽根の かざぐるま（cx, cy が 軸。r が 羽根の 長さ） */
function sails(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, cloth: string): void {
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    g.strokeStyle = '#3a2618'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx * r, cy + dy * r); g.stroke();
    // 布（羽根の 片がわ）
    g.fillStyle = cloth;
    g.beginPath();
    g.moveTo(cx + dx * 4, cy + dy * 4);
    g.lineTo(cx + dx * r, cy + dy * r);
    g.lineTo(cx + dx * r - dy * r * 0.32, cy + dy * r + dx * r * 0.32);
    g.lineTo(cx + dx * 6 - dy * 4, cy + dy * 6 + dx * 4);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(60,40,30,0.6)'; g.lineWidth = 1; g.stroke();
  }
  g.fillStyle = '#3a2618'; g.fillRect(cx - 2, cy - 2, 5, 5);
  g.fillStyle = '#d8b070'; g.fillRect(cx - 1, cy - 1, 3, 3);
}

/** 高原の 置き物（知らない 名前は null） */
export function highlandProp(name: string): HTMLCanvasElement | null {
  switch (name) {
    case 'windsock': {
      const [c, g] = canvas(40, 64);
      shadow(g, 12, 60, 8);
      pole(g, 10, 6, 60, 2);
      // しまの ふきながし（右へ ほそく）
      for (let i = 0; i < 24; i++) {
        const hh = 10 - Math.floor(i / 4);
        const y = 8 + Math.round(Math.sin(i / 4) * 1.2) + Math.floor((10 - hh) / 2);
        g.fillStyle = '#2a1a18'; g.fillRect(13 + i, y - 1, 1, hh + 2);
        g.fillStyle = Math.floor(i / 6) % 2 ? '#f4ece0' : '#d84a34'; g.fillRect(13 + i, y, 1, hh);
      }
      g.fillStyle = '#e8d070'; g.fillRect(9, 4, 5, 3);
      return c;
    }
    case 'glider_rack': {
      // たたんだ ほを たてかけた 木の たな（2 マス）
      const [c, g] = canvas(64, 52);
      shadow(g, 32, 48, 28);
      g.fillStyle = '#3a2618'; g.fillRect(4, 14, 4, 34); g.fillRect(56, 14, 4, 34); g.fillRect(2, 14, 60, 4);
      g.fillStyle = '#9a6a3c'; g.fillRect(5, 15, 2, 33); g.fillRect(57, 15, 2, 33); g.fillRect(3, 15, 58, 2);
      const cols = [['#d84a34', '#f4ece0'], ['#3a78c8', '#f4ece0'], ['#e8b030', '#6a4a2a']];
      for (let k = 0; k < 3; k++) {
        const x = 12 + k * 16;
        g.fillStyle = '#2a1a18';
        g.beginPath(); g.moveTo(x - 1, 46); g.lineTo(x + 6, 6); g.lineTo(x + 13, 46); g.closePath(); g.fill();
        for (let y = 8; y < 46; y++) {
          const half = ((y - 6) / 40) * 6;
          g.fillStyle = Math.floor(y / 5) % 2 ? cols[k][0] : cols[k][1];
          g.fillRect(Math.round(x + 6 - half), y, Math.max(1, Math.round(half * 2)), 1);
        }
        g.fillStyle = '#6a4424'; g.fillRect(x + 5, 4, 2, 44);
      }
      return c;
    }
    case 'rock_post': {
      // のりばの くい（なわを まいた 木の くいに いわの しるし）
      const [c, g] = canvas(32, 44);
      shadow(g, 16, 40, 9);
      g.fillStyle = '#3a2618'; g.fillRect(11, 6, 10, 35);
      g.fillStyle = '#8a5a30'; g.fillRect(12, 7, 8, 33);
      g.fillStyle = '#b07a44'; g.fillRect(12, 7, 2, 33);
      g.fillStyle = '#e8d8a8';
      for (let y = 18; y < 26; y += 2) g.fillRect(11, y, 10, 1);
      // いわの しるし（あたまの ひらべったい いし）
      g.fillStyle = '#3a3a40'; g.fillRect(7, 2, 18, 7);
      g.fillStyle = '#9aa0a8'; g.fillRect(8, 3, 16, 5);
      g.fillStyle = '#6aa858'; g.fillRect(8, 2, 16, 2);
      return c;
    }
    case 'drift_rock': {
      // くもに ういた いわの かけら（したに 影 なし。すこし ういて いる）
      const [c, g] = canvas(32, 40);
      g.fillStyle = 'rgba(255,255,255,0.4)';
      g.beginPath(); g.ellipse(16, 36, 12, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a2a30';
      g.beginPath(); g.moveTo(4, 14); g.lineTo(28, 14); g.lineTo(22, 28); g.lineTo(16, 32); g.lineTo(10, 27); g.closePath(); g.fill();
      g.fillStyle = '#7a7480';
      g.beginPath(); g.moveTo(6, 15); g.lineTo(26, 15); g.lineTo(21, 27); g.lineTo(16, 30); g.lineTo(11, 26); g.closePath(); g.fill();
      g.fillStyle = '#5a9a48'; g.fillRect(5, 10, 22, 5);
      g.fillStyle = '#8ac868'; g.fillRect(6, 10, 18, 2);
      return c;
    }
    case 'race_flag':
    case 'race_flag_blue': {
      const blue = name === 'race_flag_blue';
      const [c, g] = canvas(40, 60);
      shadow(g, 12, 56, 8);
      pole(g, 10, 4, 56, 2);
      banner(g, 13, 6, 20, 14, blue ? '#3a78c8' : '#d84a34', blue ? '#2a5a9a' : '#a83424');
      g.fillStyle = '#f4ece0';
      g.beginPath(); g.arc(21, 12, 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e8d070'; g.fillRect(9, 2, 5, 3);
      return c;
    }
    case 'fog_horn':
    case 'fog_horn_broken': {
      // きりぶえの つつ（3 マス。木の だいに のった まがった らっぱ。だいに しるべいし）
      const broken = name === 'fog_horn_broken';
      const [c, g] = canvas(96, 72);
      shadow(g, 48, 68, 40);
      // だい
      g.fillStyle = '#2a1a14'; g.fillRect(14, 46, 68, 22);
      g.fillStyle = '#6a4428'; g.fillRect(15, 47, 66, 20);
      g.fillStyle = '#8a5a34'; for (let x = 18; x < 80; x += 10) g.fillRect(x, 48, 2, 18);
      // だいに はめた しるべいし（われたら ない）
      if (!broken) {
        g.fillStyle = '#3a3a44'; g.fillRect(41, 38, 14, 14);
        g.fillStyle = '#c8ccd8'; g.fillRect(42, 39, 12, 12);
        g.fillStyle = '#5a8ac8'; g.fillRect(46, 42, 4, 6);
      }
      // つつ（左から 右へ ひろがる らっぱ）
      const draw = (from: number, to: number) => {
        for (let x = from; x < to; x++) {
          const k = (x - 10) / 78;
          const r = 4 + Math.pow(k, 2.2) * 20;
          const cy = 30 - Math.sin(k * Math.PI * 0.9) * 10;
          g.fillStyle = '#20181c'; g.fillRect(x, Math.round(cy - r - 1), 1, Math.round(r * 2 + 2));
          g.fillStyle = x % 9 < 2 ? '#8a7a70' : '#b8a898'; g.fillRect(x, Math.round(cy - r), 1, Math.round(r * 2));
          g.fillStyle = '#e8e0d8'; g.fillRect(x, Math.round(cy - r), 1, 2);
        }
      };
      if (!broken) {
        draw(10, 88);
        // らっぱの くち
        g.fillStyle = '#2a2024'; g.beginPath(); g.ellipse(87, 22, 5, 22, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#4a3a3a'; g.beginPath(); g.ellipse(87, 22, 3, 18, 0, 0, Math.PI * 2); g.fill();
        // しろい まる（ヨハク団の しるし）
        g.strokeStyle = '#f8f8f8'; g.lineWidth = 2;
        g.beginPath(); g.arc(56, 24, 6, 0, Math.PI * 2); g.stroke();
      } else {
        draw(10, 44);
        // われた かけら
        g.fillStyle = '#8a7a70';
        for (let i = 0; i < 9; i++) g.fillRect(48 + Math.floor(hash(i, 3, 1) * 40), 40 + Math.floor(hash(i, 3, 2) * 22), 4 + Math.floor(hash(i, 3, 3) * 6), 3);
        g.fillStyle = '#20181c'; g.fillRect(43, 18, 2, 22);
      }
      return c;
    }
    case 'windmill_small': {
      const [c, g] = canvas(48, 72);
      shadow(g, 24, 68, 10);
      g.fillStyle = '#3a2618'; g.fillRect(21, 28, 6, 41);
      g.fillStyle = '#9a6a3c'; g.fillRect(22, 29, 4, 40);
      sails(g, 24, 24, 20, '#f4ece0');
      return c;
    }
    case 'windmill': {
      // むらの おおきな かざぐるま（石の 塔に 布の 羽根。2 マス）
      const [c, g] = canvas(96, 128);
      shadow(g, 48, 124, 26);
      g.fillStyle = '#2a2a30';
      g.beginPath(); g.moveTo(28, 124); g.lineTo(34, 46); g.lineTo(62, 46); g.lineTo(68, 124); g.closePath(); g.fill();
      g.fillStyle = '#c8c0b0';
      g.beginPath(); g.moveTo(30, 123); g.lineTo(35, 48); g.lineTo(61, 48); g.lineTo(66, 123); g.closePath(); g.fill();
      g.fillStyle = '#a89c8c';
      for (let y = 54; y < 122; y += 8) for (let x = 30 + ((y / 8) % 2) * 5; x < 66; x += 10) g.fillRect(x, y, 8, 1);
      // とびら・まど
      g.fillStyle = '#3a2618'; g.fillRect(42, 104, 12, 20);
      g.fillStyle = '#6a4428'; g.fillRect(43, 105, 10, 19);
      g.fillStyle = '#3a3a48'; g.fillRect(44, 70, 8, 10);
      // やね
      g.fillStyle = '#5a2a20';
      g.beginPath(); g.moveTo(30, 50); g.lineTo(48, 32); g.lineTo(66, 50); g.closePath(); g.fill();
      g.fillStyle = '#a84a34';
      g.beginPath(); g.moveTo(33, 49); g.lineTo(48, 35); g.lineTo(63, 49); g.closePath(); g.fill();
      sails(g, 48, 42, 40, '#f4ece0');
      return c;
    }
    case 'tensoku_far': {
      // 霧の むこうの 天測の塔の 影（3 マスはば。うすく、下ほど 霧に とける）
      const [c, g] = canvas(96, 224);
      const col = (a: number) => `rgba(70,86,120,${a})`;
      for (let y = 0; y < 224; y++) {
        const k = y / 224;
        const a = Math.max(0, 0.55 - Math.max(0, k - 0.55) * 1.4);
        const half = y < 26 ? 3 + Math.round((y / 26) * 7) : 10 + Math.round(k * 10);
        g.fillStyle = col(a);
        g.fillRect(48 - half, y, half * 2, 1);
        // 段の ふくらみ
        if (y % 44 === 40) { g.fillStyle = col(a * 0.9); g.fillRect(48 - half - 4, y, half * 2 + 8, 4); }
      }
      // てっぺんの ひかり（天測儀）
      g.fillStyle = 'rgba(255,240,190,0.7)'; g.fillRect(46, 0, 4, 4);
      g.fillStyle = 'rgba(255,240,190,0.25)'; g.beginPath(); g.arc(48, 2, 8, 0, Math.PI * 2); g.fill();
      // 霧の すじ
      for (let i = 0; i < 6; i++) {
        const y = 60 + i * 26 + Math.floor(hash(i, 9, 1) * 10);
        g.fillStyle = 'rgba(235,240,248,0.45)';
        g.fillRect(Math.floor(hash(i, 9, 2) * 30), y, 40 + Math.floor(hash(i, 9, 3) * 40), 3);
      }
      return c;
    }
  }
  return null;
}
