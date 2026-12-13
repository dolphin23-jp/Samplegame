/**
 * 音声エンジン（Web Audio）。
 *  - BGM: イントロ＋ループ区間（loopStart / loopEnd）で継ぎ目なく再生
 *  - BGM の「中断と再開」: バトルに入る前の曲を、終わったあと途中から再開する
 *  - ジングル: 鳴っている間 BGM を止め、終わったら戻す。新しい BGM を鳴らすときや画面を離れるときは止める
 *  - 効果音・鳴き声: コードで合成したものを再生
 *  - iPad の Safari では最初のタップで unlock() を呼ぶ必要がある
 *  - 環境音（public/audio/amb。docs/v2/MUSIC.md §6）: BGM と べつに 小さく くり返す。setAmbience で 切りかえると
 *    クロスフェード。戦闘の あいだ（pushBgm〜popBgm）は 消す。音量は せっていの「かんきょうおん」
 *  - 地方の 曲は はじめて 鳴らすときに 取りにいく（docs/v2/FEATURES.md §13）。とどくまでは 無音で ゲームを すすめ、
 *    とどいたら 鳴らす。オフラインで 取れなければ 無音のまま（つぎに その曲を 鳴らすときか、つながりなおしたときに 1 回 ためす）
 */
import { isOfflineError, loadArrayBuffer, loadJson } from '../engine/assets';
import { bgmFallback } from './bgmFallback';
import { renderSfxBank, type SfxName } from './sfx';
import { renderJingle, type JingleName } from './jingles';

export { bgmFallback } from './bgmFallback';

/**
 * ビルドの ときに public/audio/bgm に ある 曲の id（tools/regions/plugin.ts が define で 入れる）。
 * 無い 曲は 取りにいかずに 代わりの 曲を 鳴らす（オフラインでは「無い」と「取れない」が 見分けられないので）
 */
declare const __BGM_TRACKS__: readonly string[] | undefined;
const KNOWN_TRACKS: ReadonlySet<string> | null = typeof __BGM_TRACKS__ !== 'undefined' ? new Set(__BGM_TRACKS__) : null;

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
  /** 環境音（せっていの 音量）→ ambDuck（戦闘で 0）→ master */
  private ambBus: GainNode;
  private ambDuck: GainNode;
  private ambTracks = new Map<string, Promise<BgmTrack>>();
  /** 鳴っている 環境音 */
  private amb: { id: string; volume: number; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** 鳴らしたい 環境音（unlock の 前・読みこみ中も 覚えておく） */
  private ambWanted: { id: string; volume: number } | null = null;
  private ambRequest = 0;
  /** 戦闘で 消している（pushBgm の 数） */
  private ambDucks = 0;
  private tracks = new Map<string, Promise<BgmTrack>>();
  private playing: Playing | null = null;
  private stackSaved: { id: string; pos: number }[] = [];
  private sfxBank = new Map<string, AudioBuffer>();
  private jingles = new Map<string, AudioBuffer>();
  unlocked = false;
  private wantedBgm: string | null = null;
  private jinglePlaying: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** playBgm・stopBgm の たびに 1 ふえる（読み込み中に 別の曲に かわったら、古い ほうは 鳴らさない） */
  private bgmRequest = 0;
  /** とどくのを 待っている 曲（ジングルが 鳴りおわったら これを 鳴らす） */
  private pendingBgm: string | null = null;
  /** 通信できずに 鳴らせなかった 曲（つながりなおしたら 1 回 ためす） */
  private missedBgm: string | null = null;

  constructor() {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'interactive' });
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.bgmBus = this.ctx.createGain();
    this.bgmBus.connect(this.master);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.connect(this.master);
    this.ambDuck = this.ctx.createGain();
    this.ambDuck.connect(this.master);
    this.ambBus = this.ctx.createGain();
    this.ambBus.connect(this.ambDuck);
    // iOS: 消音モードでも鳴らす（対応しているブラウザのみ）
    const nav = navigator as unknown as { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.ctx.suspend();
      else if (this.unlocked) void this.ctx.resume();
    });
    // オフラインで 取れなかった 曲は、つながりなおしたら 1 回 ためす
    window.addEventListener('online', () => {
      const id = this.missedBgm;
      if (id && id === this.wantedBgm && !this.playing && !this.jinglePlaying) void this.playBgm(id);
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
      const a = this.ambWanted;
      if (a && !this.amb) { this.ambWanted = null; this.setAmbience(a.id, a.volume); }
    }
  }

  private async renderJingles(): Promise<Map<string, AudioBuffer>> {
    const names: JingleName[] = ['victory', 'heal', 'item', 'save', 'badge', 'evolve', 'catch', 'levelup', 'trainerVictory'];
    const out = new Map<string, AudioBuffer>();
    await Promise.all(names.map(async (n) => out.set(n, await renderJingle(n, this.ctx.sampleRate))));
    return out;
  }

  /** 音量（0〜1）。amb は 環境音（省略は 1） */
  setVolumes(bgm: number, sfx: number, amb = 1): void {
    this.bgmBus.gain.value = bgm * 0.8;
    this.sfxBus.gain.value = sfx;
    this.ambBus.gain.value = amb;
  }

  // ------------------------------------------------------------ 環境音
  get currentAmbience(): string | null {
    return this.ambWanted?.id ?? null;
  }

  /** 環境音を 読む（ファイルは 曲と 同じ 形: <id>.m4a と ループ位置の <id>.json。代わりの 音は 無い） */
  private loadAmb(id: string): Promise<BgmTrack> {
    let p = this.ambTracks.get(id);
    if (!p) {
      const load = (async () => {
        const [data, meta] = await Promise.all([
          loadArrayBuffer(`audio/amb/${id}.m4a`),
          loadJson<{ loopStart: number; loopEnd: number }>(`audio/amb/${id}.json`),
        ]);
        const buffer = await this.ctx.decodeAudioData(data);
        return { buffer, loopStart: meta.loopStart, loopEnd: Math.min(meta.loopEnd, buffer.duration) };
      })();
      // 通信できずに 読めなかった ときは 覚えない（つぎに ためす）
      load.catch((e: unknown) => { if (isOfflineError(e) && this.ambTracks.get(id) === load) this.ambTracks.delete(id); });
      this.ambTracks.set(id, load);
      p = load;
    }
    return p;
  }

  /**
   * 環境音を かえる（null で 止める）。同じ 音なら 音量だけ かえる。前の 音とは fade 秒で クロスフェード。
   * 読めない ときは 鳴らさない（エラーに しない）
   */
  setAmbience(id: string | null, volume = 1, fade = 1.2): void {
    const cur = this.ambWanted;
    if (cur?.id === id && cur?.volume === volume) return;
    this.ambWanted = id ? { id, volume } : null;
    if (!this.unlocked) return;
    const now = this.ctx.currentTime;
    if (this.amb && this.amb.id === id) {
      this.amb.volume = volume;
      this.amb.gain.gain.cancelScheduledValues(now);
      this.amb.gain.gain.setValueAtTime(this.amb.gain.gain.value, now);
      this.amb.gain.gain.linearRampToValueAtTime(volume, now + fade);
      return;
    }
    const req = ++this.ambRequest;
    const old = this.amb;
    this.amb = null;
    if (old) {
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + fade);
      old.src.stop(now + fade + 0.05);
    }
    if (!id) return;
    this.loadAmb(id).then((track) => {
      if (req !== this.ambRequest || this.ambWanted?.id !== id) return;
      const src = this.ctx.createBufferSource();
      src.buffer = track.buffer;
      src.loop = true;
      src.loopStart = track.loopStart;
      src.loopEnd = track.loopEnd;
      const gain = this.ctx.createGain();
      src.connect(gain).connect(this.ambBus);
      const t = this.ctx.currentTime;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(this.ambWanted.volume, t + fade);
      // ループの どこからでも つながるので、毎回 ちがう 所から（同じ 音の 出だしが 耳に つかないように）
      const len = track.loopEnd - track.loopStart;
      src.start(t, track.loopStart + Math.random() * len);
      this.amb = { id, volume: this.ambWanted.volume, src, gain };
    }).catch(() => undefined);
  }

  /** 戦闘の あいだ 環境音を 消す（on の 数を 数える。pushBgm・popBgm が よぶ） */
  private duckAmbience(on: boolean): void {
    this.ambDucks = Math.max(0, this.ambDucks + (on ? 1 : -1));
    const now = this.ctx.currentTime;
    const g = this.ambDuck.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(this.ambDucks > 0 ? 0 : 1, now + (this.ambDucks > 0 ? 0.3 : 1.0));
  }

  /**
   * 曲を読む（同じ曲は 同じ Promise）。曲の ファイルが 無いときは 似た曲で 代わりに 鳴らす。
   * 通信できずに 読めなかったときは 覚えておかず（あとで 読みなおせる）、代わりの 曲も 使わない（無音）
   */
  private loadTrack(id: string): Promise<BgmTrack> {
    let p = this.tracks.get(id);
    if (!p) {
      const load = (async () => {
        try {
          if (KNOWN_TRACKS && !KNOWN_TRACKS.has(id)) throw new Error(`曲が ありません: ${id}`);
          const [data, meta] = await Promise.all([
            loadArrayBuffer(`audio/bgm/${id}.m4a`),
            loadJson<{ loopStart: number; loopEnd: number }>(`audio/bgm/${id}.json`),
          ]);
          const buffer = await this.ctx.decodeAudioData(data);
          return { buffer, loopStart: meta.loopStart, loopEnd: Math.min(meta.loopEnd, buffer.duration) };
        } catch (e) {
          if (isOfflineError(e)) throw e;
          // まだ作っていない曲は、似た曲で代わりに鳴らす
          const alt = bgmFallback(id);
          if (alt && alt !== id) return this.loadTrack(alt);
          throw e;
        }
      })();
      load.catch((e: unknown) => { if (isOfflineError(e) && this.tracks.get(id) === load) this.tracks.delete(id); });
      this.tracks.set(id, load);
      p = load;
    }
    return p;
  }

  /** 先に 読んでおく（オフラインで 読めなくても なにもしない） */
  preload(ids: string[]): void {
    for (const id of ids) this.loadTrack(id).catch(() => undefined);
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

  /**
   * 曲を鳴らす。まだ 読みこんでいない 曲は、とどくまで 無音（待たせない。呼ぶ側は ふつう await しない）。
   * 読めなかったときは 無音のまま（エラーに しない）
   */
  async playBgm(id: string, opts: { offset?: number; fadeIn?: number } = {}): Promise<void> {
    this.wantedBgm = id;
    if (!this.unlocked) return;
    if (this.playing?.id === id && opts.offset === undefined) return;
    const req = ++this.bgmRequest;
    this.stopJingle(0.25);
    this.fadeOutBgm(0.25);
    this.pendingBgm = id;
    this.missedBgm = null;
    let track: BgmTrack;
    try {
      track = await this.loadTrack(id);
    } catch (e) {
      if (req === this.bgmRequest) {
        this.pendingBgm = null;
        if (isOfflineError(e)) this.missedBgm = id;
      }
      return;
    }
    // 読みこむ あいだに 別の曲に かわった・止められた
    if (req !== this.bgmRequest || this.wantedBgm !== id) return;
    this.pendingBgm = null;
    // ジングルの とちゅうに とどいた（ジングルの あとで 鳴らす）
    if (this.jinglePlaying) return;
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

  /** 曲を止める（読みこみ中の 曲も、とどいても 鳴らさない） */
  stopBgm(fadeOut = 0.3): void {
    this.bgmRequest++;
    this.pendingBgm = null;
    this.missedBgm = null;
    this.fadeOutBgm(fadeOut);
  }

  private fadeOutBgm(fadeOut: number): void {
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
    this.duckAmbience(true);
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
    this.duckAmbience(false);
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
      this.fadeOutBgm(0.08);
    } else if (this.pendingBgm) {
      // まだ とどいていない 曲は、ジングルの あとに はじめから
      saved = { id: this.pendingBgm, pos: 0 };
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
    // 途中で止められた（画面を離れた・別の曲が始まった）ときは BGM を戻さない。
    // 曲が まだ とどいていなくても 待たない（イベントを 止めない）
    if (resume && finished && saved && !this.playing && this.wantedBgm === saved.id) {
      void this.playBgm(saved.id, { offset: saved.pos, fadeIn: 0.4 });
    }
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
