/**
 * チップ音源風の合成部品。OfflineAudioContext で一度だけ音を作り、AudioBuffer として使い回す。
 * 携帯ゲーム機の音源にならい、パルス波（デューティ比可変）・三角波・ノイズを組み合わせる。
 */
export type Ctx = BaseAudioContext;

const waveCache = new WeakMap<Ctx, Map<number, PeriodicWave>>();

/** デューティ比 d のパルス波（0.125 / 0.25 / 0.5 など） */
export function pulseWave(ctx: Ctx, duty: number): PeriodicWave {
  let m = waveCache.get(ctx);
  if (!m) { m = new Map(); waveCache.set(ctx, m); }
  let w = m.get(duty);
  if (!w) {
    const N = 64;
    const real = new Float32Array(N);
    const imag = new Float32Array(N);
    for (let n = 1; n < N; n++) {
      real[n] = Math.sin(2 * Math.PI * n * duty) / (n * Math.PI);
      imag[n] = (1 - Math.cos(2 * Math.PI * n * duty)) / (n * Math.PI);
    }
    w = ctx.createPeriodicWave(real, imag);
    m.set(duty, w);
  }
  return w;
}

/** 三角波（4bit 風の段差なし版） */
export function triangleOsc(ctx: Ctx): OscillatorNode {
  const o = ctx.createOscillator();
  o.type = 'triangle';
  return o;
}

let noiseCache: { sr: number; white: Float32Array; periodic: Float32Array } | null = null;

/** ホワイトノイズと、短周期ノイズ（金属的な音）のバッファ */
export function noiseBuffer(ctx: Ctx, kind: 'white' | 'periodic' = 'white'): AudioBuffer {
  const sr = ctx.sampleRate;
  if (!noiseCache || noiseCache.sr !== sr) {
    const len = sr;
    const white = new Float32Array(len);
    const periodic = new Float32Array(len);
    let lfsr = 0x7fff;
    let lfsr7 = 0x7f;
    let v = 0;
    let v7 = 0;
    const step = Math.max(1, Math.floor(sr / 32768));
    for (let i = 0; i < len; i++) {
      if (i % step === 0) {
        const bit = (lfsr ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
        v = lfsr & 1 ? 1 : -1;
        const b7 = (lfsr7 ^ (lfsr7 >> 1)) & 1;
        lfsr7 = (lfsr7 >> 1) | (b7 << 6);
        v7 = lfsr7 & 1 ? 1 : -1;
      }
      white[i] = v;
      periodic[i] = v7;
    }
    noiseCache = { sr, white, periodic };
  }
  const data = kind === 'white' ? noiseCache.white : noiseCache.periodic;
  const buf = ctx.createBuffer(1, data.length, sr);
  buf.copyToChannel(new Float32Array(data), 0);
  return buf;
}

/** エンベロープ（アタック→減衰）を付けたゲインノード */
export function env(ctx: Ctx, t0: number, attack: number, hold: number, release: number, peak = 1): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + attack);
  g.gain.setValueAtTime(peak, t0 + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + hold + release);
  return g;
}

/** パルス波の音を 1 つ鳴らす（周波数は配列で区分的に指定可能） */
export function tone(ctx: Ctx, dest: AudioNode, t0: number, freq: number | [number, number][], dur: number,
  opts: { duty?: number; vol?: number; attack?: number; release?: number; type?: 'pulse' | 'triangle'; slideTo?: number } = {}): void {
  const o = opts.type === 'triangle' ? triangleOsc(ctx) : ctx.createOscillator();
  if (opts.type !== 'triangle') o.setPeriodicWave(pulseWave(ctx, opts.duty ?? 0.5));
  if (typeof freq === 'number') {
    o.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur);
  } else {
    for (const [t, f] of freq) o.frequency.setValueAtTime(f, t0 + t);
  }
  const release = opts.release ?? 0.04;
  const g = env(ctx, t0, opts.attack ?? 0.002, Math.max(0, dur - release), release, opts.vol ?? 0.25);
  o.connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

/** ノイズを鳴らす（ローパスで音色を変える） */
export function noise(ctx: Ctx, dest: AudioNode, t0: number, dur: number,
  opts: { vol?: number; cutoff?: number; cutoffTo?: number; kind?: 'white' | 'periodic'; release?: number } = {}): void {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer(ctx, opts.kind ?? 'white');
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(opts.cutoff ?? 8000, t0);
  if (opts.cutoffTo) f.frequency.exponentialRampToValueAtTime(opts.cutoffTo, t0 + dur);
  const release = opts.release ?? Math.min(0.08, dur);
  const g = env(ctx, t0, 0.002, Math.max(0, dur - release), release, opts.vol ?? 0.25);
  s.connect(f).connect(g).connect(dest);
  s.start(t0);
  s.stop(t0 + dur + 0.02);
}

/** 音を作って AudioBuffer にする */
export async function render(sampleRate: number, seconds: number, build: (ctx: Ctx, out: AudioNode) => void): Promise<AudioBuffer> {
  const OAC = window.OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  const ctx = new OAC(1, Math.ceil(sampleRate * seconds), sampleRate);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.connect(ctx.destination);
  build(ctx, comp);
  return ctx.startRendering();
}

/** 音名（C4 など）→ 周波数 */
export function noteFreq(name: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (!m) throw new Error(`音名が不正: ${name}`);
  const base = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1] as 'C'];
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  const n = base + acc + (Number(m[3]) - 4) * 12;
  return 440 * Math.pow(2, n / 12);
}
