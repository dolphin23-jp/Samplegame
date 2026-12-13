/** 効果音（すべてコードで合成） */
import { noise, render, tone } from './synth';

export type SfxName =
  | 'cursor' | 'confirm' | 'cancel' | 'menu' | 'bump' | 'door' | 'grass' | 'encounter' | 'strongEncounter'
  | 'hit' | 'hitSuper' | 'hitWeak' | 'faint' | 'run' | 'statUp' | 'statDown' | 'expTick' | 'ballThrow' | 'sparkle'
  | 'jump' | 'ballShake' | 'ballClick' | 'ballOpen' | 'heal' | 'buy' | 'exclaim' | 'status' | 'shine' | 'pc' | 'thud'
  // 技の演出（src/battle/fx/）
  | 'whoosh' | 'zap' | 'boom' | 'splash' | 'beam' | 'roar' | 'charge' | 'crack' | 'chime';

type Build = Parameters<typeof render>[2];

const DEFS: Record<SfxName, [number, Build]> = {
  cursor: [0.06, (c, o) => tone(c, o, 0, 1568, 0.04, { duty: 0.25, vol: 0.18 })],
  confirm: [0.14, (c, o) => { tone(c, o, 0, 1047, 0.05, { duty: 0.5, vol: 0.2 }); tone(c, o, 0.05, 1568, 0.08, { duty: 0.5, vol: 0.2 }); }],
  cancel: [0.12, (c, o) => { tone(c, o, 0, 784, 0.05, { duty: 0.5, vol: 0.18 }); tone(c, o, 0.05, 523, 0.06, { duty: 0.5, vol: 0.18 }); }],
  menu: [0.12, (c, o) => tone(c, o, 0, [[0, 659], [0.03, 988], [0.06, 1319]], 0.1, { duty: 0.25, vol: 0.16 })],
  bump: [0.12, (c, o) => { tone(c, o, 0, 110, 0.1, { type: 'triangle', vol: 0.5, slideTo: 70 }); noise(c, o, 0, 0.05, { vol: 0.12, cutoff: 900 }); }],
  door: [0.35, (c, o) => noise(c, o, 0, 0.32, { vol: 0.22, cutoff: 3000, cutoffTo: 300 })],
  grass: [0.1, (c, o) => noise(c, o, 0, 0.08, { vol: 0.1, cutoff: 6000, cutoffTo: 2500 })],
  encounter: [0.9, (c, o) => {
    for (let i = 0; i < 6; i++) tone(c, o, i * 0.07, 523 * Math.pow(1.122, i), 0.06, { duty: 0.125, vol: 0.18 });
    noise(c, o, 0.42, 0.45, { vol: 0.2, cutoff: 9000, cutoffTo: 400 });
  }],
  strongEncounter: [1.2, (c, o) => {
    for (let i = 0; i < 4; i++) tone(c, o, i * 0.12, 196 * Math.pow(0.94, i), 0.11, { duty: 0.5, vol: 0.28 });
    tone(c, o, 0.5, 98, 0.6, { type: 'triangle', vol: 0.6, slideTo: 55 });
    noise(c, o, 0.5, 0.6, { vol: 0.22, cutoff: 2000, cutoffTo: 200 });
  }],
  hit: [0.22, (c, o) => { noise(c, o, 0, 0.16, { vol: 0.35, cutoff: 5000, cutoffTo: 600 }); tone(c, o, 0, 220, 0.12, { duty: 0.5, vol: 0.2, slideTo: 80 }); }],
  hitSuper: [0.4, (c, o) => {
    noise(c, o, 0, 0.12, { vol: 0.4, cutoff: 9000, cutoffTo: 1500 });
    noise(c, o, 0.13, 0.22, { vol: 0.35, cutoff: 6000, cutoffTo: 300 });
    tone(c, o, 0, 330, 0.3, { duty: 0.5, vol: 0.22, slideTo: 60 });
  }],
  hitWeak: [0.16, (c, o) => noise(c, o, 0, 0.12, { vol: 0.2, cutoff: 1800, cutoffTo: 400 })],
  faint: [0.7, (c, o) => tone(c, o, 0, 660, 0.65, { duty: 0.25, vol: 0.2, slideTo: 70 })],
  run: [0.4, (c, o) => { for (let i = 0; i < 3; i++) noise(c, o, i * 0.1, 0.08, { vol: 0.15, cutoff: 4000, cutoffTo: 1200 }); }],
  statUp: [0.5, (c, o) => { for (let i = 0; i < 8; i++) tone(c, o, i * 0.05, 400 + i * 120, 0.05, { duty: 0.25, vol: 0.14 }); }],
  statDown: [0.5, (c, o) => { for (let i = 0; i < 8; i++) tone(c, o, i * 0.05, 1240 - i * 120, 0.05, { duty: 0.25, vol: 0.14 }); }],
  expTick: [0.04, (c, o) => tone(c, o, 0, 2093, 0.025, { duty: 0.125, vol: 0.08 })],
  ballThrow: [0.35, (c, o) => tone(c, o, 0, 300, 0.3, { duty: 0.125, vol: 0.18, slideTo: 1400 })],
  sparkle: [0.4, (c, o) => { [2637, 3136, 3951, 3136].forEach((f, i) => tone(c, o, i * 0.06, f, 0.08, { duty: 0.125, vol: 0.07 })); }],
  jump: [0.25, (c, o) => tone(c, o, 0, 300, 0.2, { duty: 0.25, vol: 0.16, slideTo: 900 })],
  ballShake: [0.18, (c, o) => { noise(c, o, 0, 0.06, { vol: 0.2, cutoff: 2500, cutoffTo: 600 }); tone(c, o, 0.02, 180, 0.08, { type: 'triangle', vol: 0.4, slideTo: 120 }); }],
  ballClick: [0.3, (c, o) => { tone(c, o, 0, 1760, 0.03, { duty: 0.5, vol: 0.2 }); tone(c, o, 0.05, 2637, 0.12, { duty: 0.25, vol: 0.16 }); }],
  ballOpen: [0.4, (c, o) => { noise(c, o, 0, 0.3, { vol: 0.22, cutoff: 8000, cutoffTo: 800 }); tone(c, o, 0, 880, 0.25, { duty: 0.125, vol: 0.12, slideTo: 1760 }); }],
  heal: [0.5, (c, o) => { [784, 988, 1175, 1568].forEach((f, i) => tone(c, o, i * 0.08, f, 0.1, { duty: 0.25, vol: 0.14 })); }],
  buy: [0.3, (c, o) => { tone(c, o, 0, 1319, 0.06, { duty: 0.5, vol: 0.18 }); tone(c, o, 0.07, 1976, 0.14, { duty: 0.5, vol: 0.18 }); }],
  exclaim: [0.3, (c, o) => { tone(c, o, 0, 1568, 0.08, { duty: 0.25, vol: 0.2 }); tone(c, o, 0.09, 2093, 0.14, { duty: 0.25, vol: 0.2 }); }],
  status: [0.4, (c, o) => { for (let i = 0; i < 4; i++) tone(c, o, i * 0.07, 600 - i * 60, 0.06, { duty: 0.5, vol: 0.14 }); }],
  shine: [0.8, (c, o) => { [3136, 3951, 4699, 3951, 3136, 3951, 4699].forEach((f, i) => tone(c, o, i * 0.07, f, 0.1, { duty: 0.125, vol: 0.06 })); }],
  pc: [0.3, (c, o) => { tone(c, o, 0, 1047, 0.05, { duty: 0.125, vol: 0.14 }); tone(c, o, 0.06, 1568, 0.05, { duty: 0.125, vol: 0.14 }); tone(c, o, 0.12, 2093, 0.08, { duty: 0.125, vol: 0.14 }); }],
  thud: [0.3, (c, o) => { tone(c, o, 0, 90, 0.25, { type: 'triangle', vol: 0.6, slideTo: 40 }); noise(c, o, 0, 0.12, { vol: 0.15, cutoff: 600 }); }],
  // ---- 技の演出
  whoosh: [0.3, (c, o) => noise(c, o, 0, 0.26, { vol: 0.2, cutoff: 1200, cutoffTo: 5000, release: 0.14 })],
  zap: [0.36, (c, o) => {
    noise(c, o, 0, 0.3, { vol: 0.22, cutoff: 9000, cutoffTo: 2500, kind: 'periodic' });
    tone(c, o, 0, [[0, 1760], [0.04, 880], [0.08, 1980], [0.12, 990], [0.16, 2200], [0.2, 1100]], 0.26, { duty: 0.125, vol: 0.1 });
  }],
  boom: [0.8, (c, o) => {
    noise(c, o, 0, 0.75, { vol: 0.5, cutoff: 3000, cutoffTo: 120, release: 0.4 });
    tone(c, o, 0, 120, 0.6, { type: 'triangle', vol: 0.7, slideTo: 30 });
  }],
  splash: [0.4, (c, o) => {
    noise(c, o, 0, 0.36, { vol: 0.3, cutoff: 6000, cutoffTo: 900, release: 0.2 });
    tone(c, o, 0.02, 600, 0.12, { type: 'triangle', vol: 0.3, slideTo: 1500 });
  }],
  beam: [0.6, (c, o) => {
    tone(c, o, 0, 880, 0.55, { duty: 0.125, vol: 0.09, slideTo: 1320 });
    tone(c, o, 0, 440, 0.55, { duty: 0.5, vol: 0.08, slideTo: 330 });
    noise(c, o, 0, 0.55, { vol: 0.12, cutoff: 4000, release: 0.2 });
  }],
  roar: [0.6, (c, o) => {
    tone(c, o, 0, 160, 0.5, { duty: 0.5, vol: 0.22, slideTo: 90 });
    noise(c, o, 0, 0.5, { vol: 0.25, cutoff: 1500, cutoffTo: 300, release: 0.2 });
  }],
  charge: [0.5, (c, o) => {
    tone(c, o, 0, 220, 0.45, { duty: 0.25, vol: 0.1, slideTo: 1760 });
    noise(c, o, 0, 0.45, { vol: 0.06, cutoff: 1000, cutoffTo: 8000 });
  }],
  crack: [0.3, (c, o) => {
    noise(c, o, 0, 0.08, { vol: 0.4, cutoff: 9000, kind: 'periodic' });
    noise(c, o, 0.06, 0.2, { vol: 0.25, cutoff: 3000, cutoffTo: 500 });
  }],
  chime: [0.6, (c, o) => { [1568, 2093, 2637].forEach((f, i) => tone(c, o, i * 0.09, f, 0.3, { type: 'triangle', vol: 0.18, release: 0.2 })); }],
};

export async function renderSfxBank(sampleRate: number): Promise<Map<string, AudioBuffer>> {
  const out = new Map<string, AudioBuffer>();
  await Promise.all(
    (Object.keys(DEFS) as SfxName[]).map(async (k) => {
      const [len, build] = DEFS[k];
      out.set(k, await render(sampleRate, len + 0.05, build));
    }),
  );
  return out;
}
