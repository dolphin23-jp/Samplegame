/**
 * ランクバトル「じぶんの ランク きろく」画面（RankedRecordScene）。
 * - 自分の現在レート・階級・仮想順位（全 1,001 人中）・最高レート／最高順位・通算勝敗・勝率を表示。
 * - 左パネル: 直近最大 30 戦のレート推移グラフ（階級ライン付き）。
 * - 右パネル: スクロール可能な対戦履歴（最大 30 戦）。選択して A / タップすると
 *   その相手 6 体の型・もちもの・選出を「こたえあわせ画面（RankedReviewScene）」でいつでも再確認できる。
 * ※ 外部環境データ（使用率 DB 等）は表示せず、プレイヤー自身の記録・振り返りに特化。
 */
import type { RankedMember } from '../data/rankedTeams';
import { Scroller, type Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import {
  exportRankedLogs,
  findRankedTeam,
  getRanked,
  getRankedBattleLogs,
  RANK_TIERS,
  RANKED_INIT_RATING,
  rankedStandingOf,
  rankTierOf,
  type RankedHistoryEntry,
} from '../game/ranked';
import { RankedReviewScene } from './rankedReview';
import { drawButton, drawMenuBg, fillRound } from './summary';
import { drawCursor, drawWindow, UI } from './window';

const SUMMARY_BOX: Rect = { x: 8, y: 38, w: W - 16, h: 52 };
const GRAPH_BOX: Rect = { x: 8, y: 96, w: 266, h: 184 };
const HIST_BOX: Rect = { x: 280, y: 96, w: W - 288, h: 184 };
const BOTTOM: Rect = { x: 6, y: 286, w: W - 12, h: 68 };
const BTN_CLOSE: Rect = { x: W - 12 - 86, y: 300, w: 80, h: 40 };
const BTN_REVIEW: Rect = { x: BTN_CLOSE.x - 114, y: 300, w: 108, h: 40 };
const BTN_EXPORT: Rect = { x: BTN_REVIEW.x - 118, y: 300, w: 112, h: 40 };

const ROW_H = 26;
const VISIBLE_ROWS = 6;

/** 直近履歴（新しい順）から時系列順のレート推移配列を構築する */
export function buildRatingSeries(history: readonly RankedHistoryEntry[], currentRating: number): number[] {
  if (!history.length) return [currentRating];
  const chrono = [...history].reverse();
  const start = chrono[0].ratingAfter - chrono[0].delta;
  return [start, ...chrono.map((h) => h.ratingAfter)];
}

export class RankedRecordScene extends Scene {
  private cursor = 0;
  private scroller = new Scroller(ROW_H);
  private note = '';
  private noteTimer = 0;

  constructor(game: Game, private onClose: () => void) {
    super(game);
  }

  private get history(): RankedHistoryEntry[] {
    return getRanked(this.game.save).history;
  }

  private scrollTo(idx: number): void {
    this.scroller.setRows(this.history.length, VISIBLE_ROWS);
    const top = idx * ROW_H;
    const bot = top + ROW_H;
    if (top < this.scroller.pos) this.scroller.pos = top;
    else if (bot > this.scroller.pos + VISIBLE_ROWS * ROW_H) {
      this.scroller.pos = Math.min(this.scroller.max, bot - VISIBLE_ROWS * ROW_H);
    }
    this.scroller.vel = 0;
  }

  private openReviewFor(idx: number): void {
    const h = this.history[idx];
    if (!h) {
      this.game.audio.sfx('bump');
      this.note = 'たいせん りれき が まだ ありません。';
      this.noteTimer = 90;
      return;
    }
    const opp = findRankedTeam(h.opponentId);
    if (!opp) {
      this.game.audio.sfx('bump');
      this.note = 'この あいての こうちく データが みつかりません。';
      this.noteTimer = 90;
      return;
    }
    const cpuPicked: RankedMember[] = (h.cpuPickedSpecies ?? [])
      .map((sp) => opp.team.find((m) => m.species === sp))
      .filter((m): m is RankedMember => !!m);

    this.game.audio.sfx('confirm');
    this.game.scenes.push(new RankedReviewScene(this.game, {
      opponent: opp,
      cpuPicked,
      won: h.won,
      battleLog: h.log,
      onDone: () => {},
    }));
  }

  private exportLogs(): void {
    const logs = getRankedBattleLogs(this.game.save);
    if (!logs.length) {
      this.game.audio.sfx('bump');
      this.note = 'しょうさい ログは これからの レート戦で きろく されます。';
      this.noteTimer = 140;
      return;
    }
    exportRankedLogs(this.game.save);
    this.game.audio.sfx('confirm');
    this.note = `ちょっきん ${logs.length}せんの しょうさいログを かきだした！`;
    this.noteTimer = 150;
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.onClose();
  }

  update(): void {
    if (this.noteTimer > 0) this.noteTimer--;
    const g = this.game;
    const inp = g.input;
    const n = this.history.length;
    this.scroller.setRows(n, VISIBLE_ROWS);
    this.scroller.update();
    const prev = this.cursor;

    if (n > 0) {
      if (inp.repeat('down') && this.cursor + 1 < n) {
        this.cursor++;
        this.scrollTo(this.cursor);
      } else if (inp.repeat('up') && this.cursor > 0) {
        this.cursor--;
        this.scrollTo(this.cursor);
      }
      if (prev !== this.cursor) g.audio.sfx('cursor');
    }

    if (inp.pressed('b') || inp.pressed('start')) {
      this.close();
      return;
    }
    if (inp.pressed('a')) {
      if (n > 0) this.openReviewFor(this.cursor);
      else this.close();
      return;
    }

    const listRect: Rect = { x: HIST_BOX.x + 6, y: HIST_BOX.y + 24, w: HIST_BOX.w - 12, h: VISIBLE_ROWS * ROW_H };
    g.hits.add('rkrec:scroll', listRect, { drag: (d) => this.scroller.drag(d), highlight: false });

    const firstRow = Math.max(0, Math.floor(this.scroller.pos / ROW_H));
    for (let i = firstRow; i < Math.min(n, firstRow + VISIBLE_ROWS + 1); i++) {
      const ry = listRect.y + i * ROW_H - this.scroller.pos;
      if (ry + ROW_H < listRect.y || ry > listRect.y + listRect.h) continue;
      g.hits.add(`rkrec:row:${i}`, { x: listRect.x, y: Math.max(listRect.y, ry), w: listRect.w, h: Math.min(ROW_H - 2, listRect.y + listRect.h - Math.max(listRect.y, ry)) }, {
        tap: () => {
          if (this.scroller.moving) return;
          if (this.cursor === i) this.openReviewFor(i);
          else { this.cursor = i; g.audio.sfx('cursor'); }
        },
        drag: (d) => this.scroller.drag(d),
      });
    }
    if (n > 0) {
      g.hits.add('rkrec:export', BTN_EXPORT, { tap: () => this.exportLogs() });
      g.hits.add('rkrec:review', BTN_REVIEW, { tap: () => this.openReviewFor(this.cursor) });
    }
    g.hits.add('rkrec:close', BTN_CLOSE, { tap: () => this.close() });
    g.hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const rk = getRanked(this.game.save);
    const tier = rankTierOf(rk.rating);
    const st = rankedStandingOf(rk.rating);
    const peakSt = rankedStandingOf(rk.peakRating);
    const total = rk.wins + rk.losses;
    const wr = total ? Math.round((rk.wins / total) * 100) : 0;

    const drawBox = (x: number, y: number, w: number, h: number, bg: string, border: string, r = 2) => {
      fillRound(ctx, x, y, w, h, border, r);
      fillRound(ctx, x + 2, y + 2, w - 4, h - 4, bg, Math.max(1, r - 1));
    };

    drawMenuBg(ctx, this.game.frame, '#26365a', '#486090');

    // ヘッダー帯
    drawBox(6, 4, W - 12, 26, '#1a223c', '#0e1424', 2);
    f.draw(ctx, 'ランクバトル きろく（6→3 シングル）', 14, 9, '#dce8ff', '#0e1424');
    const badgeW = f.measure(tier.name) + 14;
    drawBox(W - 14 - badgeW, 7, badgeW, 20, tier.color, '#0e1424', 1);
    f.drawCenter(ctx, tier.name, W - 14 - badgeW / 2, 8, '#ffffff', '#0e1424');

    // サマリー帯
    drawWindow(ctx, SUMMARY_BOX.x, SUMMARY_BOX.y, SUMMARY_BOX.w, SUMMARY_BOX.h);
    f.draw(ctx, `げんざい: R${rk.rating}（${st.rank}い / ${st.total}にん）`, SUMMARY_BOX.x + 14, SUMMARY_BOX.y + 8, UI.text, UI.shadow);
    f.drawRight(ctx, `つうさん: ${rk.wins}しょう ${rk.losses}はい（${wr}%）`, SUMMARY_BOX.x + SUMMARY_BOX.w - 14, SUMMARY_BOX.y + 8, UI.text, UI.shadow);
    f.draw(ctx, `さいこう: R${rk.peakRating}（${peakSt.rank}い）`, SUMMARY_BOX.x + 14, SUMMARY_BOX.y + 28, '#584090');
    const nextTier = RANK_TIERS.find((t) => t.minRating > rk.rating);
    const goalText = nextTier
      ? `つぎの かいきゅう「${nextTier.name}」まで あと R${nextTier.minRating - rk.rating}`
      : 'さいこう かいきゅう「マスター」とうたつ！';
    f.drawRight(ctx, goalText, SUMMARY_BOX.x + SUMMARY_BOX.w - 14, SUMMARY_BOX.y + 28, nextTier ? UI.dim : '#8838c8');

    // 左パネル: レート推移グラフ
    drawWindow(ctx, GRAPH_BOX.x, GRAPH_BOX.y, GRAPH_BOX.w, GRAPH_BOX.h);
    f.draw(ctx, 'レート すいい（ちょっきん）', GRAPH_BOX.x + 10, GRAPH_BOX.y + 6, '#244888');
    const series = buildRatingSeries(rk.history, rk.rating);
    const gx = GRAPH_BOX.x + 42;
    const gy = GRAPH_BOX.y + 28;
    const gw = GRAPH_BOX.w - 54;
    const gh = GRAPH_BOX.h - 46;

    const minRaw = Math.min(RANKED_INIT_RATING - 30, ...series);
    const maxRaw = Math.max(RANKED_INIT_RATING + 50, ...series);
    const yMin = Math.floor((minRaw - 15) / 50) * 50;
    const yMax = Math.ceil((maxRaw + 15) / 50) * 50;
    const ySpan = Math.max(100, yMax - yMin);
    const yOf = (v: number) => gy + gh - Math.round(((v - yMin) / ySpan) * gh);

    // グラフ背景
    ctx.fillStyle = '#f4f2ec';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = '#c8c4d0';
    ctx.lineWidth = 1;
    ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);

    // 階級ライン
    for (const t of RANK_TIERS) {
      if (t.minRating <= yMin || t.minRating >= yMax) continue;
      const ly = yOf(t.minRating);
      ctx.fillStyle = `${t.color}66`;
      ctx.fillRect(gx + 1, ly, gw - 2, 1);
    }

    // Y軸ラベル（上限・下限・現在）
    f.drawRight(ctx, `${yMax}`, gx - 4, gy - 4, UI.dim);
    f.drawRight(ctx, `${yMin}`, gx - 4, gy + gh - 12, UI.dim);

    // 折れ線
    if (series.length === 1) {
      const py = yOf(series[0]);
      ctx.fillStyle = '#3870d0';
      ctx.fillRect(gx + 2, py, gw - 4, 2);
      ctx.fillRect(gx + gw - 6, py - 2, 5, 5);
    } else {
      ctx.strokeStyle = '#2d68cc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      series.forEach((v, i) => {
        const px = gx + Math.round((i / (series.length - 1)) * (gw - 8)) + 4;
        const py = yOf(v);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      // 最新点マーカー
      const lastX = gx + gw - 4;
      const lastY = yOf(series[series.length - 1]);
      ctx.fillStyle = '#e05838';
      ctx.fillRect(lastX - 3, lastY - 3, 6, 6);
    }
    f.draw(ctx, `${Math.max(0, series.length - 1)}せんぶん`, gx, GRAPH_BOX.y + GRAPH_BOX.h - 17, UI.dim);
    f.drawRight(ctx, `いま R${rk.rating}`, gx + gw, GRAPH_BOX.y + GRAPH_BOX.h - 17, '#2d68cc');

    // 右パネル: 対戦履歴（スクロール＋答え合わせ再閲覧）
    drawWindow(ctx, HIST_BOX.x, HIST_BOX.y, HIST_BOX.w, HIST_BOX.h);
    const hist = rk.history;
    const logCount = hist.filter((h) => !!h.log).length;
    f.draw(ctx, `たいせん りれき（さいだい30・ログ${logCount}件）`, HIST_BOX.x + 10, HIST_BOX.y + 6, '#244888');
    if (!hist.length) {
      f.drawCenter(ctx, 'まだ たいせん きろく が ありません', HIST_BOX.x + HIST_BOX.w / 2, HIST_BOX.y + 84, UI.dim);
    } else {
      const listRect: Rect = { x: HIST_BOX.x + 6, y: HIST_BOX.y + 24, w: HIST_BOX.w - 12, h: VISIBLE_ROWS * ROW_H };
      ctx.save();
      ctx.beginPath();
      ctx.rect(listRect.x, listRect.y, listRect.w, listRect.h);
      ctx.clip();

      const firstRow = Math.max(0, Math.floor(this.scroller.pos / ROW_H));
      for (let i = firstRow; i < Math.min(hist.length, firstRow + VISIBLE_ROWS + 1); i++) {
        const h = hist[i];
        const ry = listRect.y + i * ROW_H - this.scroller.pos;
        const sel = i === this.cursor;
        fillRound(ctx, listRect.x + 2, ry + 1, listRect.w - 4, ROW_H - 2, sel ? '#d88830' : '#d8d4e0', 1);
        fillRound(ctx, listRect.x + 3, ry + 2, listRect.w - 6, ROW_H - 4, sel ? '#fff6dc' : i % 2 === 0 ? '#faf8f4' : '#f2f0ec', 1);
        if (sel) drawCursor(ctx, listRect.x + 4, ry + 5);

        const tagBg = h.won ? '#288248' : '#b83c38';
        fillRound(ctx, listRect.x + 16, ry + 4, 20, 18, tagBg, 1);
        f.drawCenter(ctx, h.won ? '勝' : '負', listRect.x + 26, ry + 4, '#ffffff');

        let nameX = listRect.x + 40;
        if (h.log) {
          fillRound(ctx, nameX, ry + 5, 24, 16, '#2d68cc', 1);
          f.drawCenter(ctx, 'LOG', nameX + 12, ry + 5, '#ffffff');
          nameX += 28;
        }
        const label = `${h.opponentName}（${h.archetype.slice(0, h.log ? 6 : 8)}）`;
        f.draw(ctx, label, nameX, ry + 4, UI.text);

        const sign = h.delta >= 0 ? `+${h.delta}` : `${h.delta}`;
        f.drawRight(ctx, `${sign} → R${h.ratingAfter}`, listRect.x + listRect.w - 8, ry + 4, h.won ? '#206838' : '#903028');
      }
      ctx.restore();
    }

    // 下のバー
    drawWindow(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h);
    const msg = this.noteTimer > 0 && this.note
      ? this.note
      : hist.length
        ? 'A/タップで こたえあわせ・ログかきだし可'
        : 'ランクマッチで 1せん たたかうと きろく されます。';
    f.draw(ctx, msg, 16, BOTTOM.y + 14, this.noteTimer > 0 ? '#206838' : UI.text, UI.shadow);
    f.draw(ctx, '↑↓ いどう   B もどる', 16, BOTTOM.y + 38, UI.dim);
    if (hist.length > 0) {
      drawButton(ctx, f, 'ログかきだし', BTN_EXPORT, logCount > 0);
      drawButton(ctx, f, 'こたえあわせ', BTN_REVIEW, true);
    }
    drawButton(ctx, f, 'とじる', BTN_CLOSE, hist.length === 0);
  }
}
