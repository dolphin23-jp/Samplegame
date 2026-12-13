/**
 * 戦闘の演出の まとめ役。battleScene はイベントごとに ここを呼び、ここが 演出の ステップを積む。
 *
 * - 技: 'use' で cast（決め技は 前おき つき）、'hit' ごとに impact（連続技は 毎回）。外れ・まもる・きかない ときは
 *   相手の所の素材を出さない。2 ターン技の 1 ターン目は 空へ・地中へ・ひかりを ためる。
 * - 手ごたえ: こうかばつぐん・きゅうしょで ヒットストップ（3〜6 フレーム）、ダメージの割合で ゆれ・のけぞり、
 *   一撃で たおしたときは さらに 光って 寄る。HP のバーは 大きなダメージほど 長く（でも 速く）へる。
 * - ずっと続くもの: 状態異常の粒・天気・フィールド（ambient.ts）、モンスターの 休みの動き（monDraw.ts）。
 * - 設定: たたかいの えんしゅつ「みない」では 技の演出・ヒットストップ・小さな合図を出さない。
 *   「はやい」は 演出の時間を 2 倍の速さで進める（メッセージの速さは かえない）。
 * - モンスターは 表示の 番号（slot * 2 + side）で さす。シングルは 0 = みかた・1 = あいて で、ダブルは 2・3 も つかう。
 *   ダブルの 技は 'use' の targets の 先頭を ねらって cast し、'hit' ごとに その 相手の 所で impact（まとめて あたる 技は 全員に）。
 */
import { MOVES } from '../../data/moves';
import type { Terrain, Weather } from '../../data/schema';
import type { TypeId } from '../../data/types';
import type { Game } from '../../engine/scene';
import type { Monster } from '../../game/monster';
import type { Img } from '../../game/sprites';
import { battleBackground } from '../backdrop';
import type { BattleEvent, Pos } from '../engine/state';
import { drawStatusLoop, TerrainFx, WeatherFx } from './ambient';
import { fxDef, preloadFx, warmKeyed, type FxFamily } from './assets';
import { TERRAIN_COLORS } from './colors';
import { MonDrawer, type MonView } from './monDraw';
import { moveFx, type FxParams, type MoveFx } from './moveFx';
import { FxPlayer, type PlayCtx, type Rect, type Run } from './player';
import {
  BIG_CAST, CUES, RECIPES, SIG_IMPACT, SIG_INTRO, SIG_INTRO_LEN, UNPARK, UNPARK_LEN,
  type CueId, type FxOp, type Recipe, type TintRef,
} from './recipes';

type Step = () => boolean;

/** battleScene の 表示の状態（Disp）のうち ここで さわる所 */
export interface FxDisp extends MonView {
  /** 名前（ダブルで メッセージの 主を さがす） */
  name: string;
  hp: number;
  shownHp: number;
  maxHp: number;
}

export interface BattleFxHost {
  game: Game;
  /** 表示の 番号（slot * 2 + side）ごとの 状態 */
  disp: readonly FxDisp[];
  /** ダブルバトル（メッセージの 主を 名前で さがす） */
  double: boolean;
  /** モンスターの 見える四角（休んでいる位置）。p は 表示の 番号 */
  rect(p: number): Rect;
  /** ステップを積む */
  queue(...s: Step[]): void;
  /** エンジンの上で いま 空や 地中に いるか（2 ターン技の 1 ターン目のあと） */
  hidden(p: number): boolean;
  /** 背景の名前（明るさを しらべる） */
  bg: string;
  weather: Weather | null;
  /** 両方の 手持ち（つかいそうな素材を 前もって 用意する） */
  parties: readonly (readonly Monster[])[];
}

/** いま 再生している技 */
interface Cur {
  fx: MoveFx;
  rec: Recipe;
  ctx: PlayCtx;
  /** 相手（表示の 番号）ごとの 当たった 回数 */
  hits: Map<number, number>;
}

const WEATHER_TYPE: Record<Weather, TypeId> = { sun: 'fire', rain: 'water', sand: 'rock', snow: 'ice', fog: 'fairy' };
const TERRAIN_TYPE: Record<Terrain, TypeId> = { electric: 'electric', grassy: 'grass', psychic: 'psychic', misty: 'fairy' };

/** ためる技の 1 ターン目（つぎの メッセージで わかる） */
const CHARGE: [RegExp, keyof typeof RECIPES][] = [
  [/じめんに もぐった/, 'chargeDig'], [/そらたかく とびあがった/, 'chargeFly'], [/ひかりを あつめている/, 'chargeGlow'],
];
/** 相手に とどかなかった（まもる・はずれ・きかない） */
const BLOCKED = /あたらなかった|きかない みたい|まもりを かためている|ふしぎな ちからに まもられている|あいてが いない/;
/** 技が でなかった */
const FAILED = /うまく きまらなかった/;

/** HP が へる前の メッセージ → 合図 */
const DMG_CUES: [RegExp, CueId][] = [
  [/やけどの いたみ/, 'dmg_brn'], [/どくで くるしん/, 'dmg_psn'], [/すなあらしが/, 'dmg_sand'], [/ひざしで たいりょくが へった/, 'dmg_sun'],
  [/やどりぎが/, 'dmg_seed'], [/はんどうで|で きずついた/, 'dmg_recoil'],
];
/** 技いがいで かいふくした（技の かいふくは 技の演出で 見せる） */
const HEAL_CUE = /いやしのこけ|わかばの めぐみ|あまつゆで|ゆきで かいふく|どくで げんきに|を たべて かいふく|で かいふくした|HPが \d+ かいふく/;

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
/** 奥（あいて）から（表示の 番号） */
const BACK_FIRST: readonly number[] = [3, 1, 2, 0];
/** イベントの side・slot → 表示の 番号 */
const posOf = (e: { side: 0 | 1; slot?: number }): number => (e.slot ?? 0) * 2 + e.side;
const ptOf = (p: Pos): number => p.slot * 2 + p.side;
/** 合図の レシピは '$' の素材を 使わない（入れものだけ） */
const NO_PARAMS: FxParams = {
  $elem: 'sparkle', $proj: 'orb', $rain: 'orb', $stream: 'smoke', $ground: 'dust', $aura: 'orb', $status: 'sparkle',
  $big: 'punch', $hazard: 'rocks', $gesture: 'sparkle',
};

export class BattleFx {
  readonly player: FxPlayer;
  readonly sky = new WeatherFx();
  readonly ground = new TerrainFx();
  private mons = new MonDrawer();
  private confused: boolean[] = [false, false, false, false];
  private cur: Cur | null = null;
  /** 技名の メッセージ（つづけて 演出が 出るので 待ちを みじかく） */
  private short = new Set<number>();
  private t = 0;
  private bgImg: Img | null = null;
  private isBright = false;
  private probe: HTMLCanvasElement | null = null;
  private warm: [FxFamily, string | null][] = [];

  constructor(private host: BattleFxHost) {
    this.player = new FxPlayer({
      rect: (s) => host.rect(s),
      sfx: (name, rate, gain) => host.game.audio.sfx(name, { rate, gain }),
      bright: () => this.bright(),
    });
    this.sky.set(host.weather, true);
    void preloadFx().then(() => this.planWarm());
  }

  // ------------------------------------------------------------ 設定
  get anim(): boolean {
    return this.host.game.save.settings.battleAnim;
  }

  get speed(): number {
    return this.host.game.save.settings.battleSpeed === 2 ? 2 : 1;
  }

  /** 演出の 待ち（「はやい」で 半分。「みない」では plain） */
  wait(n: number, plain = n): Step {
    let i = 0;
    return () => (i += this.speed) >= (this.anim ? n : plain);
  }

  // ------------------------------------------------------------ イベントの ならび
  /**
   * 「技を つかった」（use）と 技名の メッセージを 入れかえる（技名を 出してから 演出）。
   * battleScene の play() で 1 回 通す。
   */
  arrange(evs: BattleEvent[]): BattleEvent[] {
    this.short.clear();
    const out = evs.slice();
    for (let i = 0; i < out.length - 1; i++) {
      const a = out[i];
      const b = out[i + 1];
      if (a.t !== 'use' || b.t !== 'msg') continue;
      const mv = MOVES[a.move];
      if (!mv || !b.text.endsWith(`${mv.name}！`)) continue;
      out[i] = b;
      out[i + 1] = a;
      this.short.add(i);
      i++;
    }
    return out;
  }

  /** メッセージの あとの 待ち（技名は みじかく） */
  hold(i: number): number {
    return this.short.has(i) && this.anim ? 10 : 40;
  }

  // ------------------------------------------------------------ 技
  use(e: Extract<BattleEvent, { t: 'use' }>, i: number, batch: BattleEvent[]): void {
    const mv = MOVES[e.move];
    if (!mv) return;
    const next = batch[i + 1];
    const text = next?.t === 'msg' ? next.text : '';
    const charge = CHARGE.find(([re]) => re.test(text))?.[1] ?? null;
    const failed = FAILED.test(text);
    const blocked = BLOCKED.test(text);
    const side = posOf(e);
    // ダブル: ねらった 相手（まとめて あたる 技は 先頭。自分だけの 技は 正面）
    const aim = (e.targets ?? []).map(ptOf).find((p) => p !== side);
    let run: Run | null = null;
    let id = 0;
    this.host.queue(() => {
      if (!run) {
        this.cur = null;
        if (!this.anim || failed) return true;
        const d = this.host.disp[side];
        let type: TypeId = mv.type;
        if (mv.special === 'weather_ball' && this.sky.cur) type = WEATHER_TYPE[this.sky.cur];
        if (mv.special === 'terrain_pulse' && this.ground.cur) type = TERRAIN_TYPE[this.ground.cur];
        const fx = moveFx(mv, d.snap?.species, type);
        const rec: Recipe = RECIPES[charge ?? fx.recipe];
        const parts: [FxOp[], number][] = [];
        let off = 0;
        // 空・地中から もどってから
        const park = this.player.motion[side].park;
        if (park && !charge) { parts.push([UNPARK[park === 1 ? 'drop' : 'emerge'], 0]); off = UNPARK_LEN; }
        // 決め技は 前おき、強い技は 背景を すこし暗く
        if (!charge && fx.tier === 2) { parts.push([SIG_INTRO, off]); off += SIG_INTRO_LEN; }
        else if (!charge && fx.tier === 1 && !rec.cast.some((o) => o.op === 'dim')) parts.push([BIG_CAST, off]);
        parts.push([rec.cast, off]);
        const ctx: PlayCtx = {
          user: side, foe: aim, color: fx.color, terrain: TERRAIN_COLORS[mv.terrain ?? this.ground.cur ?? 'psychic'],
          params: fx.params, tier: charge ? 0 : fx.tier, hit: 0, blocked, onFeel: null,
        };
        this.cur = charge ? null : { fx, rec, ctx, hits: new Map() };
        run = this.player.play(parts, ctx);
        id = run.id;
      }
      return this.player.passed(run, id);
    });
  }

  /** 当たった（side・slot は 当たった モンスター） */
  hit(e: Extract<BattleEvent, { t: 'hit' }>, i: number, batch: BattleEvent[]): void {
    const at = posOf(e);
    // 当たりの あとの HP（ダメージの 大きさ・たおしたか）
    let after = -1;
    for (let j = i + 1; j < batch.length; j++) {
      const x = batch[j];
      if (x.t === 'hp' && posOf(x) === at) { after = x.hp; break; }
      if (x.t === 'hit' || x.t === 'use') break;
    }
    let run: Run | null = null;
    let id = 0;
    let n = 0;
    this.host.queue(() => {
      if (n++ === 0) {
        const d = this.host.disp[at];
        const frac = after >= 0 ? clamp((d.hp - Math.max(0, after)) / d.maxHp, 0, 1) : 0.15;
        const ko = after >= 0 && after <= 0;
        const ohko = ko && d.hp >= d.maxHp;
        const feel = (): void => this.feel(at, e.eff, e.crit, frac, ko, ohko);
        const c = this.cur;
        if (!this.anim || !c || !c.rec.impact) { feel(); return false; }
        const k = c.hits.get(at) ?? 0;
        c.hits.set(at, k + 1);
        const parts: [FxOp[], number][] = [[c.rec.impact, 0]];
        if (c.fx.tier === 2 && k === 0) parts.push([SIG_IMPACT, 0]);
        // シングルは いつも 正面の 相手（foe は そのまま）。ダブルは 当たった 相手の 所で
        const foe = this.host.double ? at : c.ctx.foe;
        const ctx: PlayCtx = { ...c.ctx, foe, hit: k, blocked: false, onFeel: feel };
        run = this.player.play(parts, ctx);
        id = run.id;
        return false;
      }
      if (run) return this.player.passed(run, id);
      // 演出なし: 手ごたえ（ヒットストップ）が おさまるまで
      return n * this.speed >= 8 && this.player.stop === 0;
    });
  }

  /** 当たりの 手ごたえ（音・点滅・ヒットストップ・ゆれ・光・のけぞり） */
  private feel(side: number, eff: number, crit: boolean, frac: number, ko: boolean, ohko: boolean): void {
    const audio = this.host.game.audio;
    audio.sfx(eff > 1 ? 'hitSuper' : eff < 1 ? 'hitWeak' : 'hit');
    const d = this.host.disp[side];
    d.flash = 18;
    const p = this.player;
    if (!this.anim) {
      if (eff > 1 || crit) p.shakeAt(3, 10);
      return;
    }
    const strong = eff > 1 || crit;
    const r = Math.sqrt(frac);
    // ヒットストップ（こうかばつぐん・きゅうしょ 3〜6、一撃で たおした 8）
    let stop = 0;
    if (strong) stop = eff > 1 && crit ? 6 : eff > 1 ? 5 : 4;
    if (ko) stop = Math.max(stop, 3);
    if (ohko) stop = 8;
    if (stop) { p.stop = stop; p.stopSide = side; d.flash = 18 + stop; }
    // ゆれ（ダメージの 割合で）
    const amp = (1.5 + 8 * r) * (strong ? 1.25 : eff < 1 ? 0.6 : 1) * (ohko ? 1.4 : 1);
    p.shakeAt(amp, Math.round(10 + 18 * r), frac > 0.45 || ohko);
    // 光
    if (ohko) {
      p.env('flash', 0.42, 0, 2, 18, '#ffffff');
      const rc = this.host.rect(side);
      p.zoomAt(0.07, 3, 14, 18, rc.x + rc.w / 2, rc.y + rc.h / 2);
      audio.sfx('boom', { gain: 0.5 });
    } else if (strong) {
      p.env('flash', 0.16 + 0.3 * frac, 0, 0, 10, crit ? '#fff4d0' : '#ffffff');
    }
    if (crit) audio.sfx('crack', { rate: 1.2, gain: 0.5 });
    // のけぞり
    p.startClip(side, 'recoil', Math.round(16 + 12 * r), 0.4 + 1.4 * r, 0);
  }

  /** HP の バー（d.shownHp）を 動かす。大きいダメージほど 長く、でも 1 あたりは 速く */
  hp(e: Extract<BattleEvent, { t: 'hp' }>, i: number, batch: BattleEvent[]): void {
    const at = posOf(e);
    const prev = batch[i - 1];
    const afterHit = prev?.t === 'hit' && posOf(prev) === at;
    const next = batch[i + 1];
    const text = next?.t === 'msg' ? next.text : '';
    const d = this.host.disp[at];
    let from = 0;
    let to = 0;
    let dur = 1;
    let p = -1;
    this.host.queue(() => {
      if (p < 0) {
        d.hp = Math.max(0, e.hp);
        from = d.shownHp;
        to = d.hp;
        const frac = Math.abs(to - from) / d.maxHp;
        dur = Math.max(6, Math.round(8 + 50 * Math.sqrt(frac)));
        p = 0;
        if (!afterHit && this.anim && to !== from) this.hpCue(at, to < from, text, batch, i);
      }
      p = Math.min(1, p + this.speed / dur);
      d.shownHp = from + (to - from) * (1 - (1 - p) * (1 - p));
      if (p < 1) return false;
      d.shownHp = to;
      return true;
    });
  }

  /** 技いがいで HP が かわった ときの 合図（やけど・どく・すなあらし・やどりぎ・はんどう・かいふく） */
  private hpCue(side: number, down: boolean, text: string, batch: BattleEvent[], i: number): void {
    if (!down) {
      if (HEAL_CUE.test(text)) this.cue('heal', side);
      return;
    }
    const hit = DMG_CUES.find(([re]) => re.test(text));
    if (hit?.[1] === 'dmg_seed') {
      // やどりぎ: すわれる側が foe、すう側が user（ダブルは 同じ 場所の 相手が すう）
      this.cue('dmg_seed', side ^ 1, '#ffffff', side);
      return;
    }
    if (hit) { this.cue(hit[1], side); return; }
    // こんらんの じぶんへの こうげきは メッセージの ときに 出した
    const before = batch[i - 1];
    if (before?.t === 'msg' && /じぶんを こうげきした/.test(before.text)) return;
    this.cue('dmg_recoil', side);
    this.host.disp[side].flash = 12;
  }

  /** 合図を すぐ出す（待たない） */
  private cue(id: CueId, user: number, color = '#ffffff', foe?: number): void {
    if (!this.anim) return;
    this.player.play([[CUES[id], 0]], this.ctxFor(user, color, foe));
  }

  private ctxFor(user: number, color: string, foe?: number): PlayCtx {
    return { user, foe, color, terrain: TERRAIN_COLORS[this.ground.cur ?? 'psychic'], params: NO_PARAMS, tier: 0, hit: 0, blocked: false, onFeel: null };
  }

  // ------------------------------------------------------------ 状態・能力・場
  status(e: Extract<BattleEvent, { t: 'status' }>): void {
    const at = posOf(e);
    const d = this.host.disp[at];
    this.host.queue(() => {
      d.status = e.status;
      if (e.status) {
        this.host.game.audio.sfx('status');
        this.cue(`st_${e.status}` as CueId, at);
      }
      return true;
    }, this.wait(e.status ? 24 : 1, e.status ? 16 : 1));
  }

  /** 能力が かわった（音は battleScene が出す。p は 表示の 番号） */
  boost(side: number, up: boolean): void {
    this.cue(up ? 'up' : 'down', side);
  }

  weather(w: Weather | null): void {
    this.sky.set(w);
  }

  terrain(e: Extract<BattleEvent, { t: 'terrain' }>, i: number, batch: BattleEvent[]): void {
    // はった モンスター（直前の 技・くりだし）の 足元から ひろげる
    let side = -1;
    for (let j = i - 1; j >= 0 && side < 0; j--) {
      const x = batch[j];
      if (x.t === 'use' || x.t === 'send') side = posOf(x);
    }
    const from = side;
    this.host.queue(() => {
      if (from === -1) this.ground.set(e.terrain, undefined, undefined, !this.anim);
      else {
        const r = this.host.rect(from);
        this.ground.set(e.terrain, r.x + r.w / 2, Math.min(330, r.y + r.h), !this.anim);
      }
      return true;
    });
  }

  /** メッセージに あわせた 合図（こんらん・まもった・しびれた など。メッセージと 同時に 出す） */
  msg(text: string, i: number, batch: BattleEvent[]): void {
    let side = text.startsWith('やせいの ') || text.startsWith('あいての ') ? 1 : 0;
    /** だれの ことか（ダブルで 名前を さがす 文） */
    let who = text;
    let id: CueId | null = null;
    if (/は こんらんした！$/.test(text)) id = 'confuse';
    else if (/こんらんが とけた/.test(text)) {
      this.host.queue(() => {
        if (this.host.double) side = this.speaker(text, side);
        this.confused[side] = false;
        return true;
      });
      return;
    } else if (/は こんらんしている！$/.test(text)) id = 'confuse';
    else if (/じぶんを こうげきした/.test(text)) {
      // 名前が ないので 直前の「こんらんしている」から
      const prev = batch[i - 1];
      if (prev?.t === 'msg') { who = prev.text; side = prev.text.startsWith('やせいの ') || prev.text.startsWith('あいての ') ? 1 : 0; }
      id = 'selfHit';
    } else if (/まもりを かためている！$/.test(text)) id = 'block';
    else if (/からだが しびれて うごけない/.test(text)) id = 'parJolt';
    else if (/こおって しまって うごけない/.test(text)) id = 'frozen';
    else if (/ぐうぐう ねむっている/.test(text)) id = 'sleeping';
    else if (/ひるんで うごけなかった/.test(text)) id = 'flinch';
    if (!id) return;
    const cue = id;
    this.host.queue(() => {
      // ダブル: 名前で だれの ことか さがす（演出の 時点の 名前で）
      if (this.host.double) side = this.speaker(who, side);
      if (cue === 'confuse') this.confused[side] = true;
      if (cue === 'selfHit') { this.host.game.audio.sfx('hitWeak'); this.player.startClip(side, 'recoil', 18, 0.8, 0); }
      this.cue(cue, side);
      return true;
    });
  }

  /** ダブル: メッセージの 主（「あいての ○○は」・「○○は」）の 表示の 番号。見つからなければ fallback */
  private speaker(text: string, fallback: number): number {
    let best = fallback;
    let len = 0;
    this.host.disp.forEach((d, p) => {
      if (!d.snap || !d.name) return;
      const who = (p & 1) === 1 ? `あいての ${d.name}` : d.name;
      if (who.length > len && text.startsWith(who)) { best = p; len = who.length; }
    });
    return best;
  }

  // ------------------------------------------------------------ 出し入れ・たおれる
  /** 入れかえ・たおれた: その モンスター（表示の 番号）の 演出の 状態を もどす */
  reset(side: number): void {
    this.confused[side] = false;
    this.player.resetSide(side);
  }

  /** たおれて 沈む（大きい絵ほど ゆっくり）。足元に すなけむり */
  faint(side: number): Step {
    const d = this.host.disp[side];
    let p = -1;
    let dur = 16;
    return () => {
      if (p < 0) {
        p = 0;
        this.reset(side);
        const r = this.host.rect(side);
        dur = Math.round(14 + r.h / 7);
        if (this.anim) {
          this.cue('faint', side);
          this.player.shakeAt(1 + r.h / 80, 18, true);
          this.host.game.audio.sfx('thud', { rate: 0.8, gain: 0.5 });
        }
      }
      p = Math.min(1, p + this.speed / dur);
      d.sink = p * p;
      return p >= 1;
    };
  }

  // ------------------------------------------------------------ 毎フレーム
  /** idle: コマンドを えらんでいる（入力まち） */
  update(idle: boolean): void {
    this.t++;
    for (let k = 0; k < this.speed; k++) this.player.tick();
    this.sky.tick();
    this.ground.tick();
    if (idle) {
      // 空や 地中から もどる（しびれて 技が 出なかった など）
      for (const s of BACK_FIRST) {
        const m = this.player.motion[s];
        if (m.park && !this.host.hidden(s)) this.player.startClip(s, m.park === 1 ? 'drop' : 'emerge', 12, 1, (s & 1) === 0 ? 1 : -1);
      }
    }
    // 明るい背景のときの 素材を 1 フレームに 1 つずつ 用意する
    if (this.warm.length && !this.player.busy) {
      const [f, c] = this.warm.pop()!;
      warmKeyed(f, c);
    }
  }

  // ------------------------------------------------------------ 描画
  /** 画面の ゆれ・寄り（背景・モンスター・演出に かける） */
  camera(ctx: CanvasRenderingContext2D): void {
    this.player.camera(ctx);
  }

  /** 足場の上・モンスターの下: フィールド・暗く・うしろの素材 */
  drawGround(ctx: CanvasRenderingContext2D): void {
    this.ground.draw(ctx);
    this.player.drawBack(ctx);
  }

  drawMon(ctx: CanvasRenderingContext2D, side: number, img: Img, base: { x: number; y: number }, d: FxDisp): void {
    const p = this.player;
    this.mons.draw(ctx, side, img, base, d, p.motion[side], this.t, p.stop > 0 && p.stopSide === side);
  }

  /** モンスターの上: 状態異常の粒・技の素材 */
  drawFront(ctx: CanvasRenderingContext2D): void {
    for (const s of BACK_FIRST) {
      const d = this.host.disp[s];
      const m = this.player.motion[s];
      if (!d.visible || d.scale < 1 || d.sink > 0 || m.park || (!d.status && !this.confused[s])) continue;
      const r = this.host.rect(s);
      this.loopRect.x = r.x + m.ox;
      this.loopRect.y = r.y + m.oy + this.mons.lift[s];
      this.loopRect.w = r.w;
      this.loopRect.h = r.h;
      drawStatusLoop(ctx, d.status, this.confused[s], this.loopRect, this.t, s & 1);
    }
    this.player.drawFront(ctx);
  }
  private loopRect: Rect = { x: 0, y: 0, w: 0, h: 0 };

  /** 画面の上（UI の下）: 天気・光。ゆれ・寄りは かけない */
  drawOverlay(ctx: CanvasRenderingContext2D): void {
    this.sky.draw(ctx);
    this.player.drawFlash(ctx);
  }

  // ------------------------------------------------------------ 背景の明るさ・前もって作る素材
  /** 背景が 明るい（加算の素材が 白く とぶ） */
  private bright(): boolean {
    const img = battleBackground(this.host.bg);
    if (img !== this.bgImg) {
      this.bgImg = img;
      this.isBright = this.luminance(img) > 0.5;
    }
    return this.isBright;
  }

  private luminance(img: Img): number {
    try {
      if (!this.probe) { this.probe = document.createElement('canvas'); this.probe.width = 16; this.probe.height = 9; }
      const g = this.probe.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(img, 0, 0, 16, 9);
      const p = g.getImageData(0, 0, 16, 9).data;
      let sum = 0;
      for (let i = 0; i < p.length; i += 4) sum += 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      return sum / (255 * (p.length / 4));
    } catch {
      return 0.6;
    }
  }

  /** 手持ちの技で つかいそうな 加算の素材（色つき）を あつめる */
  private planWarm(): void {
    if (!this.bright()) return;
    const seen = new Set<string>();
    const add = (ops: readonly FxOp[], fx: MoveFx): void => {
      for (const op of ops) {
        let f: FxFamily | null = null;
        let tint: TintRef | undefined;
        if (op.op === 'sprite') {
          f = op.fam.startsWith('$') ? fx.params[op.fam as keyof FxParams] : (op.fam as FxFamily);
          tint = op.tint;
        } else if (op.op === 'beam') { f = 'beam'; tint = op.tint; }
        const def = f ? fxDef(f) : undefined;
        if (!f || !def || def.blend !== 'add') continue;
        const color = !def.tint || tint === 'none' ? null : !tint || tint === 'type' ? fx.color : tint === 'terrain' ? null : tint;
        const k = `${f}|${color}`;
        if (seen.has(k)) continue;
        seen.add(k);
        this.warm.push([f, color]);
      }
    };
    for (const party of this.host.parties) {
      for (const m of party) {
        for (const s of m.moves) {
          const mv = MOVES[s.id];
          if (!mv) continue;
          const fx = moveFx(mv, m.species);
          const rec: Recipe = RECIPES[fx.recipe];
          add(rec.cast, fx);
          if (rec.impact) add(rec.impact, fx);
          if (fx.tier === 2) { add(SIG_INTRO, fx); add(SIG_IMPACT, fx); }
        }
      }
    }
    // 先に使うものが あとに なるように（pop で 取る）
    this.warm.reverse();
  }
}
