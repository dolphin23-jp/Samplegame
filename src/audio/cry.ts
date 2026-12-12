/**
 * モンスターの鳴き声を、種族ごとのパラメータから合成する。
 * パラメータを指定しなければ、種族 ID から決まった値を自動で作る（全種に固有の声が付く）。
 */
import { noise, pulseWave, render } from './synth';

export interface CryParams {
  base: number;      // 基本の高さ（Hz）
  contour: number[]; // 高さの変化（base に対する倍率の折れ線）
  dur: number;       // 長さ（秒）
  duty: number;      // パルス波のデューティ比
  vibRate: number;   // ビブラートの速さ
  vibDepth: number;  // ビブラートの深さ（倍率）
  growl: number;     // ノイズの混ぜ具合 0..1
  chirps: number;    // 区切って鳴く回数
}

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function defaultCry(id: string): CryParams {
  const r = rng(hash(id));
  return {
    base: 220 * Math.pow(2, r() * 2.5),
    contour: [1, 1 + r() * 0.8, 0.7 + r() * 0.6, 0.5 + r() * 0.5],
    dur: 0.35 + r() * 0.45,
    duty: [0.125, 0.25, 0.5][Math.floor(r() * 3)],
    vibRate: 8 + r() * 30,
    vibDepth: 0.02 + r() * 0.12,
    growl: r() < 0.4 ? r() * 0.6 : 0,
    chirps: 1 + Math.floor(r() * 3),
  };
}

export function renderCry(p: CryParams, sampleRate: number, pitch = 1): Promise<AudioBuffer> {
  return render(sampleRate, p.dur + 0.1, (ctx, out) => {
    const seg = p.dur / p.chirps;
    for (let c = 0; c < p.chirps; c++) {
      const t0 = c * seg;
      const len = seg * 0.85;
      const o = ctx.createOscillator();
      o.setPeriodicWave(pulseWave(ctx, p.duty));
      const n = p.contour.length - 1;
      p.contour.forEach((m, i) => {
        const f = p.base * m * pitch * (1 - c * 0.06);
        if (i === 0) o.frequency.setValueAtTime(f, t0);
        else o.frequency.exponentialRampToValueAtTime(f, t0 + (len * i) / n);
      });
      const lfo = ctx.createOscillator();
      lfo.frequency.value = p.vibRate;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = p.base * p.vibDepth * pitch;
      lfo.connect(lfoGain).connect(o.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.22, t0 + 0.01);
      g.gain.setValueAtTime(0.22, t0 + len * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      o.connect(g).connect(out);
      o.start(t0); o.stop(t0 + len + 0.02);
      lfo.start(t0); lfo.stop(t0 + len + 0.02);
      if (p.growl > 0) noise(ctx, out, t0, len, { vol: 0.18 * p.growl, cutoff: p.base * 4 * pitch, kind: 'periodic' });
    }
  });
}

/** 種族の鳴き声を鳴らす（作った音はとっておく）。pitch 0.75 で ひんしの声 */
const cryCache = new Map<string, Promise<AudioBuffer>>();
export async function playCry(game: { audio: { ctx: BaseAudioContext; playBuffer(b: AudioBuffer, rate?: number, gain?: number): void } }, species: string, pitch = 1): Promise<void> {
  const key = species;
  let p = cryCache.get(key);
  if (!p) {
    const { SPECIES } = await import('../data/species');
    const extra = (SPECIES[species]?.cry ?? {}) as Partial<CryParams>;
    p = renderCry({ ...defaultCry(species), ...extra }, game.audio.ctx.sampleRate);
    cryCache.set(key, p);
  }
  try {
    const buf = await p;
    game.audio.playBuffer(buf, pitch, 0.9);
  } catch { /* 音が出せない環境 */ }
}
