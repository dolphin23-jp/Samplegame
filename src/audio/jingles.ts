/**
 * ジングル（短い効果曲）。楽譜を文字列で書き、チップ音源風に合成する。すべてオリジナルの旋律。
 * 書式: "音名:長さ"（長さは 16 分音符の数）、休符は "R:長さ"。
 */
import { noteFreq, render, tone, type Ctx } from './synth';

export type JingleName = 'victory' | 'heal' | 'item' | 'save' | 'badge' | 'evolve' | 'catch' | 'levelup' | 'trainerVictory';

interface Part { score: string; type: 'pulse' | 'triangle'; duty?: number; vol: number }
interface Jingle { bpm: number; parts: Part[]; tail: number }

const J: Record<JingleName, Jingle> = {
  victory: {
    bpm: 140, tail: 0.6,
    parts: [
      { type: 'pulse', duty: 0.5, vol: 0.2, score: 'G4:2 C5:2 E5:2 G5:4 E5:2 G5:4 | A5:4 G5:2 F5:2 E5:4 D5:4 | F5:2 E5:2 D5:2 E5:2 F5:4 B5:4 | C6:8 R:8' },
      { type: 'pulse', duty: 0.25, vol: 0.11, score: 'E4:2 G4:2 C5:2 E5:4 C5:2 E5:4 | F5:4 E5:2 D5:2 C5:4 B4:4 | D5:2 C5:2 B4:2 C5:2 D5:4 G5:4 | E5:8 R:8' },
      { type: 'triangle', vol: 0.45, score: 'C3:4 G3:4 C4:4 G3:4 | F3:4 C4:4 G3:4 G2:4 | G3:4 D4:4 G3:4 B3:4 | C3:8 R:8' },
    ],
  },
  heal: {
    bpm: 160, tail: 0.5,
    parts: [
      { type: 'pulse', duty: 0.25, vol: 0.17, score: 'C5:2 E5:2 G5:2 C6:2 B5:2 G5:2 E5:2 G5:2 | A5:4 F5:2 A5:2 G5:8' },
      { type: 'triangle', vol: 0.45, score: 'C3:8 E3:8 | F3:8 C3:8' },
    ],
  },
  item: {
    bpm: 150, tail: 0.5,
    parts: [
      { type: 'pulse', duty: 0.5, vol: 0.18, score: 'G5:2 G5:2 G5:2 E5:2 C6:8' },
      { type: 'pulse', duty: 0.25, vol: 0.1, score: 'E5:2 E5:2 E5:2 C5:2 G5:8' },
      { type: 'triangle', vol: 0.45, score: 'C3:4 G3:4 C4:8' },
    ],
  },
  badge: {
    bpm: 132, tail: 0.6,
    parts: [
      { type: 'pulse', duty: 0.5, vol: 0.19, score: 'C5:2 E5:2 G5:2 C6:6 B5:2 A5:2 G5:2 | A5:4 F5:2 A5:2 C6:4 D6:4 | E6:12 R:4' },
      { type: 'pulse', duty: 0.25, vol: 0.1, score: 'E4:2 G4:2 C5:2 E5:6 D5:2 C5:2 B4:2 | C5:4 A4:2 C5:2 E5:4 F5:4 | G5:12 R:4' },
      { type: 'triangle', vol: 0.45, score: 'C3:4 G3:4 C4:4 G3:4 | F3:4 C4:4 G3:4 B3:4 | C4:12 R:4' },
    ],
  },
  evolve: {
    bpm: 120, tail: 0.7,
    parts: [
      { type: 'pulse', duty: 0.5, vol: 0.18, score: 'G4:2 A4:2 B4:2 D5:2 G5:4 F#5:2 G5:2 | A5:4 B5:4 D6:8' },
      { type: 'pulse', duty: 0.25, vol: 0.1, score: 'D4:2 E4:2 G4:2 B4:2 D5:4 C5:2 D5:2 | E5:4 G5:4 B5:8' },
      { type: 'triangle', vol: 0.45, score: 'G2:8 G3:8 | C3:4 D3:4 G3:8' },
    ],
  },
  catch: {
    bpm: 150, tail: 0.5,
    parts: [
      { type: 'pulse', duty: 0.5, vol: 0.18, score: 'E5:2 G5:2 C6:2 G5:2 E6:4 D6:2 C6:2 | D6:4 B5:4 C6:8' },
      { type: 'pulse', duty: 0.25, vol: 0.1, score: 'C5:2 E5:2 G5:2 E5:2 C6:4 B5:2 A5:2 | B5:4 G5:4 E5:8' },
      { type: 'triangle', vol: 0.45, score: 'C3:4 G3:4 C4:4 E3:4 | G3:4 G2:4 C3:8' },
    ],
  },
  levelup: {
    bpm: 180, tail: 0.3,
    parts: [
      { type: 'pulse', duty: 0.5, vol: 0.17, score: 'C5:2 E5:2 G5:2 C6:6' },
      { type: 'triangle', vol: 0.4, score: 'C3:4 G3:4 C4:4' },
    ],
  },
  trainerVictory: {
    bpm: 150, tail: 0.6,
    parts: [
      { type: 'pulse', duty: 0.5, vol: 0.2, score: 'C5:2 D5:2 E5:2 G5:4 E5:2 G5:4 | A5:2 B5:2 C6:4 G5:4 E5:4 | F5:2 G5:2 A5:2 B5:2 C6:4 D6:4 | E6:8 R:8' },
      { type: 'pulse', duty: 0.25, vol: 0.11, score: 'G4:2 B4:2 C5:2 E5:4 C5:2 E5:4 | F5:2 G5:2 A5:4 E5:4 C5:4 | D5:2 E5:2 F5:2 G5:2 A5:4 B5:4 | C6:8 R:8' },
      { type: 'triangle', vol: 0.45, score: 'C3:4 G3:4 C4:4 G3:4 | F3:4 C4:4 E3:4 C3:4 | D3:4 A3:4 G3:4 G2:4 | C3:8 R:8' },
    ],
  },
  save: {
    bpm: 160, tail: 0.3,
    parts: [
      { type: 'pulse', duty: 0.25, vol: 0.16, score: 'C6:2 G5:2 E6:4' },
      { type: 'triangle', vol: 0.4, score: 'C4:8' },
    ],
  },
};

function schedule(ctx: Ctx, out: AudioNode, j: Jingle): void {
  const sixteenth = 60 / j.bpm / 4;
  for (const p of j.parts) {
    let t = 0.02;
    for (const tok of p.score.replace(/\|/g, ' ').split(/\s+/).filter(Boolean)) {
      const [name, len] = tok.split(':');
      const dur = Number(len) * sixteenth;
      if (name !== 'R') {
        tone(ctx, out, t, noteFreq(name), dur * 0.92, { type: p.type, duty: p.duty, vol: p.vol, release: Math.min(0.08, dur * 0.4) });
      }
      t += dur;
    }
  }
}

function length(j: Jingle): number {
  const sixteenth = 60 / j.bpm / 4;
  return Math.max(...j.parts.map((p) => p.score.replace(/\|/g, ' ').split(/\s+/).filter(Boolean)
    .reduce((s, tok) => s + Number(tok.split(':')[1]), 0))) * sixteenth + j.tail;
}

export function renderJingle(name: JingleName, sampleRate: number): Promise<AudioBuffer> {
  const j = J[name];
  return render(sampleRate, length(j), (ctx, out) => schedule(ctx, out, j));
}
