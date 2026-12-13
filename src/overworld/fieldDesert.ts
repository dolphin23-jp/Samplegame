/**
 * 砂の うみの 絵（きまりは game/desert.ts・game/fog.ts）。fieldRender.ts・fieldLight.ts から よぶ。
 *  - drawQuicksand: ながれずな（FogDef.look 'sand'）。地面の すぐ 上に、道を はずれた マスの うずまく すなと、
 *    道の 上の かげ（あさ〜ゆうがた）を 描く。
 *  - drawSandGlow: 道の すなてつの ひかり（ゆうがた〜よる）。時間帯の 色の あとに 描くので 夜でも あかるい。
 *  - drawSandVeil: すなあらしの せまい 視界（world/weather.ts の NARROW_VIEW）。主人公の まわりだけ 見える。
 */
import { H, W } from '../engine/screen';
import { timeOfDay } from '../game/clock';
import { quicksandCue } from '../game/desert';
import { fogActive, fogLost, fogRoute } from '../game/fog';
import { narrowView } from '../world/weather';
import type { FogDef } from '../world/types';
import type { FieldScene } from './field';
import { actorPos } from './fieldActor';
import { hash, TILE } from './tiles';

/** いま 描く ながれずなと 画面に かかる マスの はんい */
function* sands(s: FieldScene, ox: number, oy: number): Generator<[FogDef, number, number, number, number]> {
  const flags = s.game.save.flags;
  for (const f of s.map.def.fogs ?? []) {
    if (f.look !== 'sand' || !fogActive(f, flags)) continue;
    const x0 = Math.max(f.x, Math.floor(-ox / TILE) - 1);
    const y0 = Math.max(f.y, Math.floor(-oy / TILE) - 1);
    const x1 = Math.min(f.x + f.w - 1, Math.floor((W - ox) / TILE) + 1);
    const y1 = Math.min(f.y + f.h - 1, Math.floor((H - oy) / TILE) + 1);
    if (x0 > x1 || y0 > y1) continue;
    yield [f, x0, y0, x1, y1];
  }
}

/** 道の すじ（マスの まんなかを つなぐ 線）を 描く */
function strokeRoute(ctx: CanvasRenderingContext2D, f: FogDef, ox: number, oy: number, dx = 0, dy = 0): void {
  const r = fogRoute(f);
  ctx.beginPath();
  r.forEach(([x, y], i) => {
    const px = x * TILE + 16 + ox + dx;
    const py = y * TILE + 16 + oy + dy;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
}

/** ながれずなの 地面（うずまく すな と 道の かげ） */
export function drawQuicksand(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const cue = quicksandCue(timeOfDay(s.time.minute));
  for (const [f, x0, y0, x1, y1] of sands(s, ox, oy)) {
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!fogLost(f, tx, ty)) continue;
        const cx = tx * TILE + 16 + ox;
        const cy = ty * TILE + 16 + oy;
        // すこし くぼんだ 暗い すな と ゆっくり まわる うず
        ctx.fillStyle = 'rgba(120,84,40,0.22)';
        ctx.fillRect(cx - 16, cy - 16, 32, 32);
        const a = frame / 40 + hash(tx, ty, 91) * 6.28;
        ctx.strokeStyle = 'rgba(96,64,28,0.35)';
        ctx.lineWidth = 1;
        for (let k = 0; k < 2; k++) {
          const rr = 5 + k * 5 + Math.sin(a + k) * 1.5;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a * 0.3) * 2, cy + Math.sin(a * 0.3) * 2, rr, a + k, a + k + 3.6);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(236,206,150,0.35)';
        ctx.fillRect(cx + Math.round(Math.cos(a) * 9), cy + Math.round(Math.sin(a) * 6), 2, 1);
      }
    }
    // 道の 上の 長い かげ（町の とけいだいの かげ。あさ〜ゆうがた）
    if (cue.shadow > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(52,36,30,${(0.34 * cue.shadow).toFixed(3)})`;
      ctx.lineWidth = 18;
      strokeRoute(ctx, f, ox, oy, 0, 4);
      ctx.strokeStyle = `rgba(40,26,22,${(0.22 * cue.shadow).toFixed(3)})`;
      ctx.lineWidth = 8;
      strokeRoute(ctx, f, ox, oy, 0, 4);
      ctx.restore();
    }
  }
}

/** 道の すなてつの ひかり（ゆうがた〜よる。時間帯の 色の あと） */
export function drawSandGlow(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const cue = quicksandCue(timeOfDay(s.time.minute));
  if (cue.iron <= 0) return;
  for (const [f] of sands(s, ox, oy)) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.8 + Math.sin(frame / 24) * 0.2;
    ctx.strokeStyle = `rgba(60,110,200,${(0.28 * cue.iron * pulse).toFixed(3)})`;
    ctx.lineWidth = 12;
    strokeRoute(ctx, f, ox, oy);
    ctx.strokeStyle = `rgba(150,200,255,${(0.6 * cue.iron).toFixed(3)})`;
    ctx.lineWidth = 2;
    strokeRoute(ctx, f, ox, oy);
    // きらきら（道の マスの 上を ゆっくり ながれる）
    const r = fogRoute(f);
    for (let i = 0; i < r.length; i++) {
      const [x, y] = r[i];
      const sx = x * TILE + ox;
      const sy = y * TILE + oy;
      if (sx < -32 || sy < -32 || sx > W || sy > H) continue;
      for (let k = 0; k < 3; k++) {
        const tw = Math.sin(frame / 10 + hash(x, y, 70 + k) * 12);
        if (tw < 0.3) continue;
        ctx.fillStyle = `rgba(200,230,255,${(tw * cue.iron * 0.9).toFixed(3)})`;
        ctx.fillRect(sx + 6 + Math.floor(hash(x, y, 73 + k) * 20), sy + 6 + Math.floor(hash(x, y, 76 + k) * 20), 2, 2);
      }
    }
    ctx.restore();
  }
}

/** すなあらしの せまい 視界（主人公の まわり だけ 見える） */
export function drawSandVeil(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  if (!narrowView(s.map.def.area, s.weather)) return;
  const [px, py] = actorPos(s.player);
  const cx = px + ox + 16;
  const cy = py + oy + 16;
  const g = ctx.createRadialGradient(cx, cy, 52, cx, cy, 170);
  g.addColorStop(0, 'rgba(206,168,108,0)');
  g.addColorStop(0.55, 'rgba(206,168,108,0.7)');
  g.addColorStop(1, 'rgba(198,160,100,0.96)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // よこに ながれる すなの すじ
  ctx.fillStyle = 'rgba(236,210,160,0.45)';
  for (let i = 0; i < 40; i++) {
    const y = Math.floor(hash(i, 1, 55) * H);
    const len = 20 + Math.floor(hash(i, 2, 55) * 40);
    const x = ((hash(i, 3, 55) * (W + 200) + frame * (5 + hash(i, 4, 55) * 5)) % (W + 200)) - 100;
    ctx.fillRect(Math.round(x), y, len, 1);
  }
}
