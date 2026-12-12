/**
 * 音声エンジン（Web Audio）。
 *  - BGM: イントロ＋ループ区間（loopStart / loopEnd）で継ぎ目なく再生
 *  - BGM の「中断と再開」: バトルに入る前の曲を、終わったあと途中から再開する
 *  - ジングル: 鳴っている間 BGM を止め、終わったら戻す。新しい BGM を鳴らすときや画面を離れるときは止める
 *  - 効果音・鳴き声: コードで合成したものを再生
 *  - iPad の Safari では最初のタップで unlock() を呼ぶ必要がある
 */
import { loadArrayBuffer, loadJson } from '../engine/assets';
import { renderSfxBank, type SfxName } from './sfx';
import { renderJingle, type JingleName } from './jingles';

interface BgmTrack {
  buffer: AudioBuffer;
  loopStart: number;
  loopEnd: number;
}

interface Playing {
  id: string;
  src: AudioBufferSourceNode;
  gain: GainNode;
  /** 再生開始時の ctx.currentTime と、そのときの曲内位置 */
  t0: number;
  offset: number;
}

export class AudioManager {
  readonly ctx: AudioContext;
  private master: GainNode;
  private bgmBus: GainNode;
  private sfxBus: GainNode;
  private tracks = new Map<string, Promise<BgmTrack>>();
  private playing: Playing | null = null;
  private stackSaved: { id: string; pos: number }[] = [];
  private sfxBank = new Map<string, AudioBuffer>();
  private jingles = new Map<string, AudioBuffer>();
  unlocked = false;
  private wantedBgm: string | null = null;
  private jinglePlaying: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

  constructor() {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'interactive' });
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.bgmBus = this.ctx.createGain();
    this.bgmBus.connect(this.master);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.connect(this.master);
    // iOS: 消音モードでも鳴らす（対応しているブラウザのみ）
    const nav = navigator as unknown as { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.ctx.suspend();
      else if (this.unlocked) void this.ctx.resume();
    });
  }

  /** ユーザー操作のイベント内で呼ぶ */
  async unlock(): Promise<void> {
    if (this.ctx.state !== 'running') await this.ctx.resume();
    const b = this.ctx.createBuffer(1, 1, 22050);
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.connect(this.ctx.destination);
    s.start();
    if (!this.unlocked) {
      this.unlocked = true;
      const [bank, jingles] = await Promise.all([renderSfxBank(this.ctx.sampleRate), this.renderJingles()]);
      this.sfxBank = bank;
      this.jingles = jingles;
      if (this.wantedBgm && !this.playing) this.playBgm(this.wantedBgm);
    }
  }

  private async renderJingles(): Promise<Map<string, AudioBuffer>> {
    const names: JingleName[] = ['victory', 'heal', 'item', 'save', 'badge', 'evolve', 'catch', 'levelup', 'trainerVictory'];
    const out = new Map<string, AudioBuffer>();
    await Promise.all(names.map(async (n) => out.set(n, await renderJingle(n, this.ctx.sampleRate))));
    return out;
  }

  setVolumes(bgm: number, sfx: number): void {
    this.bgmBus.gain.value = bgm * 0.8;
    this.sfxBus.gain.value = sfx;
  }

  private loadTrack(id: string): Promise<BgmTrack> {
    let p = this.tracks.get(id);
    if (!p) {
      p = (async () => {
        try {
          const [data, meta] = await Promise.all([
            loadArrayBuffer(`audio/bgm/${id}.m4a`),
            loadJson<{ loopStart: number; loopEnd: number }>(`audio/bgm/${id}.json`),
          ]);
          const buffer = await this.ctx.decodeAudioData(data);
          return { buffer, loopStart: meta.loopStart, loopEnd: Math.min(meta.loopEnd, buffer.duration) };
        } catch (e) {
          // まだ作っていない曲は、似た曲で代わりに鳴らす
          const alt = bgmFallback(id);
          if (alt && alt !== id) return this.loadTrack(alt);
          throw e;
        }
      })();
      this.tracks.set(id, p);
    }
    return p;
  }

  preload(ids: string[]): void {
    for (const id of ids) void this.loadTrack(id);
  }

  /** 現在の曲内の再生位置（秒） */
  private position(p: Playing, track: BgmTrack): number {
    const pos = p.offset + (this.ctx.currentTime - p.t0);
    if (pos < track.loopEnd) return pos;
    const len = track.loopEnd - track.loopStart;
    return track.loopStart + ((pos - track.loopStart) % len);
  }

  get currentBgm(): string | null {
    return this.playing?.id ?? this.wantedBgm;
  }

  async playBgm(id: string, opts: { offset?: number; fadeIn?: number } = {}): Promise<void> {
    this.wantedBgm = id;
    if (!this.unlocked) return;
    if (this.playing?.id === id && opts.offset === undefined) return;
    this.stopJingle(0.25);
    this.stopBgm(0.25);
    const track = await this.loadTrack(id);
    if (this.wantedBgm !== id) return;
    const src = this.ctx.createBufferSource();
    src.buffer = track.buffer;
    src.loop = true;
    src.loopStart = track.loopStart;
    src.loopEnd = track.loopEnd;
    const gain = this.ctx.createGain();
    src.connect(gain).connect(this.bgmBus);
    const now = this.ctx.currentTime;
    const fade = opts.fadeIn ?? 0;
    gain.gain.setValueAtTime(fade > 0 ? 0 : 1, now);
    if (fade > 0) gain.gain.linearRampToValueAtTime(1, now + fade);
    const offset = opts.offset ?? 0;
    src.start(now, offset);
    this.playing = { id, src, gain, t0: now, offset };
  }

  stopBgm(fadeOut = 0.3): void {
    const p = this.playing;
    if (!p) return;
    this.playing = null;
    const now = this.ctx.currentTime;
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(p.gain.gain.value, now);
    p.gain.gain.linearRampToValueAtTime(0, now + fadeOut);
    p.src.stop(now + fadeOut + 0.05);
  }

  /** いまの曲と位置を覚えてから、別の曲に切り替える（バトル開始など） */
  async pushBgm(id: string): Promise<void> {
    const cur = this.playing;
    if (cur) {
      const track = await this.loadTrack(cur.id);
      this.stackSaved.push({ id: cur.id, pos: this.position(cur, track) });
    } else if (this.wantedBgm) {
      this.stackSaved.push({ id: this.wantedBgm, pos: 0 });
    }
    await this.playBgm(id);
  }

  /** pushBgm で覚えた曲を、止めた位置から再開する */
  async popBgm(): Promise<void> {
    const s = this.stackSaved.pop();
    if (s) await this.playBgm(s.id, { offset: s.pos, fadeIn: 0.6 });
  }

  /** ジングル: BGM を止めて鳴らし、終わったら BGM を同じ位置から再開する */
  async jingle(name: JingleName, resume = true): Promise<void> {
    const buf = this.jingles.get(name);
    if (!buf) return;
    const cur = this.playing;
    let saved: { id: string; pos: number } | null = null;
    if (cur) {
      const track = await this.loadTrack(cur.id);
      saved = { id: cur.id, pos: this.position(cur, track) };
      this.stopBgm(0.08);
    }
    this.stopJingle(0.05);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    src.connect(gain).connect(this.bgmBus);
    const me = { src, gain };
    this.jinglePlaying = me;
    src.start();
    await new Promise<void>((r) => { src.onended = () => r(); });
    const finished = this.jinglePlaying === me;
    if (finished) this.jinglePlaying = null;
    // 途中で止められた（画面を離れた・別の曲が始まった）ときは BGM を戻さない
    if (resume && finished && saved && !this.playing) await this.playBgm(saved.id, { offset: saved.pos, fadeIn: 0.4 });
  }

  /** 鳴っているジングルをフェードアウトして止める */
  stopJingle(fadeOut = 0.4): void {
    const j = this.jinglePlaying;
    if (!j) return;
    this.jinglePlaying = null;
    const now = this.ctx.currentTime;
    j.gain.gain.cancelScheduledValues(now);
    j.gain.gain.setValueAtTime(j.gain.gain.value, now);
    j.gain.gain.linearRampToValueAtTime(0, now + fadeOut);
    j.src.stop(now + fadeOut + 0.05);
  }

  sfx(name: SfxName, opts: { rate?: number; gain?: number } = {}): void {
    const buf = this.sfxBank.get(name);
    if (!buf) return;
    this.playBuffer(buf, opts.rate ?? 1, opts.gain ?? 1);
  }

  playBuffer(buf: AudioBuffer, rate = 1, gain = 1): void {
    if (!this.unlocked) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(this.sfxBus);
    src.start();
  }
}

/** 曲が無いときの代わり（戦闘曲は野生戦、それ以外は道路の曲） */
export function bgmFallback(id: string): string | null {
  const table: Record<string, string> = {
    trainer_battle: 'wild_battle', leader_battle: 'trainer_battle', rival_battle: 'trainer_battle', villain_battle: 'trainer_battle',
    legend_battle: 'leader_battle', champion_battle: 'leader_battle', final_battle: 'champion_battle',
    town: 'route1', home: 'town', city: 'town', port: 'city', lab: 'home', heal: 'town', trial: 'city', forest: 'route1', route: 'route1',
    route2: 'route', cave: 'route', sea: 'route2', island: 'sea', volcano: 'cave', snow: 'route2', ruins: 'cave', shrine: 'ruins',
    sky: 'route2', tower: 'ruins', villain: 'hq', rival: 'route', ending: 'title', title: 'town', hq: 'cave', gate: 'route',
    shop: 'heal', village: 'town', evolution: 'heal', bridge: 'sky', legend: 'ruins', facility: 'trial',
    // villain は専用曲を作らず、アジトの曲 hq を鳴らす（ヨイヤミ団の したっぱが こちらに気づいたときの曲も hq）
  };
  if (table[id]) return table[id];
  if (id.endsWith('_battle')) return 'wild_battle';
  return id === 'route1' ? null : 'route1';
}
