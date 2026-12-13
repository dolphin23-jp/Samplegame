/**
 * フィールドの 天気の 見た目（あめ・ゆき・すなあらしの 粒と、画面全体の 色）。
 * どの 天気かは FieldScene.weather（マップの きまり、または イベントの setWeather）が きめる。
 */
import { H, W } from '../engine/screen';

export type FieldWeather = 'rain' | 'snow' | 'sand' | 'sun';

/** 天気の 粒（画面の ドット。v は 速さ、s は 粒ごとの ばらつき 0〜1） */
export interface WeatherParticle { x: number; y: number; v: number; s: number }

/** 毎フレーム: 粒を 足して 動かす（粒の ない 天気なら 空にする） */
export function updateWeather(particles: WeatherParticle[], w: FieldWeather | null, frame: number): void {
  if (w !== 'rain' && w !== 'snow' && w !== 'sand') { particles.length = 0; return; }
  const want = w === 'rain' ? 90 : w === 'snow' ? 70 : 60;
  while (particles.length < want) {
    particles.push({ x: Math.random() * (W + 80), y: Math.random() * H, v: 0.6 + Math.random() * 0.8, s: Math.random() });
  }
  for (const pt of particles) {
    if (w === 'rain') { pt.x -= 2 * pt.v; pt.y += 9 * pt.v; }
    else if (w === 'snow') { pt.x += Math.sin((frame + pt.s * 100) / 30) * 0.5 - 0.2; pt.y += 0.9 * pt.v; }
    else { pt.x -= 6 * pt.v; pt.y += 1.2 * pt.v; }
    if (pt.y > H + 4 || pt.x < -10) { pt.x = Math.random() * (W + 80); pt.y = -8; }
  }
}

export function drawWeather(ctx: CanvasRenderingContext2D, w: FieldWeather | null, particles: readonly WeatherParticle[]): void {
  if (w === 'rain') {
    ctx.fillStyle = 'rgba(40,60,90,0.18)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(200,220,255,0.55)';
    for (const p of particles) ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 7);
  } else if (w === 'snow') {
    ctx.fillStyle = 'rgba(220,230,255,0.08)';
    ctx.fillRect(0, 0, W, H);
    for (const p of particles) {
      ctx.fillStyle = '#ffffff';
      const s = p.s > 0.7 ? 2 : 1;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
    }
  } else if (w === 'sand') {
    ctx.fillStyle = 'rgba(200,160,90,0.2)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(230,200,140,0.6)';
    for (const p of particles) ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 1);
  } else if (w === 'sun') {
    ctx.fillStyle = 'rgba(255,220,140,0.08)';
    ctx.fillRect(0, 0, W, H);
  }
}
