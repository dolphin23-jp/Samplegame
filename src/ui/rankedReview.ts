/**
 * ランク対戦・フリーマッチ後の「あいて 6ひきの 型・もちもの こたえあわせ画面」（RankedReviewScene）。
 * - 左半分: 相手の 6 体一覧。実戦で選出された 3 体には「せんぽう」「2ばんめ」「3ばんめ」、控え 3 体には「ひかえ」バッジを表示。
 * - 右半分: 選択中モンスターの詳細（種族・タイプ・特性・もちもの・せいかく・努力値配分・技 4 つ）。
 * - 下の欄: 相手の真の構築アーキタイプ名（試合前に隠していた情報）とレート変動・とじるボタン。
 */
import type { Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import { ABILITIES } from '../data/abilities';
import { formatSetEvs } from '../data/facility';
import { ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import type { RankedMember, RankedOpponentTeam } from '../data/rankedTeams';
import { SPECIES } from '../data/species';
import { TYPE_COLORS, TYPE_NAMES } from '../data/types';
import { createMonster, type Monster } from '../game/monster';
import { rankTierOf, type RankedMatchResult } from '../game/ranked';
import { exportSingleRankedLogFile, type RankedBattleLog } from '../game/rankedLog';
import { drawMonIcon } from './box';
import { CAT_NAMES, drawButton, drawMenuBg, fillRound } from './summary';
import { drawCursor, drawWindow, UI } from './window';

function cardRect(i: number): Rect {
  return { x: 8 + (i % 2) * 154, y: 54 + Math.floor(i / 2) * 76, w: 150, h: 72 };
}

const DETAIL_BOX: Rect = { x: 320, y: 54, w: 314, h: 224 };
const BOTTOM: Rect = { x: 6, y: 286, w: W - 12, h: 68 };
const BTN_CLOSE: Rect = { x: W - 12 - 96, y: 300, w: 90, h: 40 };
const BTN_EXPORT_ONE: Rect = { x: BTN_CLOSE.x - 116, y: 300, w: 110, h: 40 };

export interface RankedReviewOpts {
  opponent: RankedOpponentTeam;
  cpuPicked: readonly RankedMember[];
  won: boolean;
  result?: RankedMatchResult;
  /** レート戦の詳細ログ（ある場合はこの 1 戦だけ JSON 書き出しできる） */
  battleLog?: RankedBattleLog;
  onDone: () => void;
}

export class RankedReviewScene extends Scene {
  /** 0..5: 相手の 6 体、6: ログ出力（ある場合）または とじる、7: とじる */
  private cursor = 0;
  private selected = 0;
  private oppMonsters: Monster[];
  /** opp.team のインデックス → CPU の選出順（0=せんぽう, 1=2ばんめ, 2=3ばんめ, -1=ひかえ） */
  private pickOrder: number[];
  private note = '';
  private noteTimer = 0;

  constructor(game: Game, private opts: RankedReviewOpts) {
    super(game);
    this.oppMonsters = opts.opponent.team.map((m) => createMonster(m.species, 50, { shinyChance: 0 }));
    this.pickOrder = opts.opponent.team.map((m) => opts.cpuPicked.findIndex((p) => p.species === m.species));
    const leadIdx = this.pickOrder.indexOf(0);
    if (leadIdx >= 0) {
      this.cursor = leadIdx;
      this.selected = leadIdx;
    }
  }

  private exportOneLog(): void {
    if (!this.opts.battleLog) return;
    exportSingleRankedLogFile(this.game.save, this.opts.battleLog);
    this.game.audio.sfx('confirm');
    this.note = 'この 1せんの しょうさいログを かきだした！';
    this.noteTimer = 150;
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.opts.onDone();
  }

  update(): void {
    if (this.noteTimer > 0) this.noteTimer--;
    const g = this.game;
    const inp = g.input;
    const n = this.oppMonsters.length;
    const hasLog = !!this.opts.battleLog;
    const closeIdx = hasLog ? n + 1 : n;
    const prev = this.cursor;

    if (this.cursor < n) {
      if (inp.repeat('right') && this.cursor % 2 === 0 && this.cursor + 1 < n) this.cursor++;
      else if (inp.repeat('left') && this.cursor % 2 === 1) this.cursor--;
      else if (inp.repeat('down')) this.cursor = this.cursor + 2 < n ? this.cursor + 2 : closeIdx;
      else if (inp.repeat('up') && this.cursor >= 2) this.cursor -= 2;
      if (this.cursor < n) this.selected = this.cursor;
    } else {
      if (inp.repeat('up')) {
        this.cursor = Math.max(0, n - 1 - ((n - 1) % 2));
        this.selected = this.cursor;
      } else if (hasLog && inp.repeat('left') && this.cursor === closeIdx) {
        this.cursor = n;
      } else if (hasLog && inp.repeat('right') && this.cursor === n) {
        this.cursor = closeIdx;
      }
    }
    if (prev !== this.cursor) g.audio.sfx('cursor');

    if (inp.pressed('b') || inp.pressed('start')) {
      this.close();
      return;
    }
    if (inp.pressed('a')) {
      if (this.cursor === closeIdx) {
        this.close();
      } else if (hasLog && this.cursor === n) {
        this.exportOneLog();
      } else {
        this.selected = this.cursor;
        g.audio.sfx('cursor');
      }
      return;
    }

    for (let i = 0; i < n; i++) {
      g.hits.add(`rr:card:${i}`, cardRect(i), {
        tap: () => {
          this.cursor = i;
          this.selected = i;
          g.audio.sfx('cursor');
        },
      });
    }
    if (hasLog) g.hits.add('rr:export', BTN_EXPORT_ONE, { tap: () => this.exportOneLog() });
    g.hits.add('rr:close', BTN_CLOSE, { tap: () => this.close() });
    g.hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const drawCardBox = (x: number, y: number, w: number, h: number, bg: string, border: string, r = 2) => {
      fillRound(ctx, x, y, w, h, border, r);
      fillRound(ctx, x + 2, y + 2, w - 4, h - 4, bg, Math.max(1, r - 1));
    };

    drawMenuBg(ctx, this.game.frame, '#2a3a5e', '#4c6694');

    // 上部ヘッダー帯
    const opp = this.opts.opponent;
    const oTier = rankTierOf(opp.rating);
    drawCardBox(6, 4, W - 12, 26, '#1a223c', '#0e1424', 2);
    const resLabel = this.opts.won ? 'しょうり！' : 'はいぼく……';
    const resBg = this.opts.won ? '#288248' : '#b83c38';
    const resW = f.measure(resLabel) + 14;
    drawCardBox(12, 7, resW, 20, resBg, '#0e1424', 1);
    f.drawCenter(ctx, resLabel, 12 + resW / 2, 8, '#ffffff', '#0e1424');
    f.draw(ctx, 'あいての こたえあわせ', 12 + resW + 8, 9, '#dce8ff', '#0e1424');
    f.drawRight(ctx, `VS ${opp.name} [${oTier.name} R${opp.rating}]`, W - 14, 9, '#ffd878', '#0e1424');

    // 見出し
    f.draw(ctx, 'あいて 6ひき（タップで 型を みる）', 10, 35, '#dce8ff', '#162038');
    f.draw(ctx, 'もちもの・とくせい・わざ詳細', DETAIL_BOX.x + 2, 35, '#ffe4c4', '#162038');

    // 左半分: 相手の 6 体カード
    for (let i = 0; i < this.oppMonsters.length; i++) {
      const r = cardRect(i);
      const mon = this.oppMonsters[i];
      const member = opp.team[i];
      const sp = SPECIES[member.species];
      const order = this.pickOrder[i];
      const isPicked = order >= 0;
      const isSel = i === this.selected;
      const bg = isSel ? '#fff4dc' : isPicked ? '#f4f8ff' : '#e6e2ec';
      const border = i === this.cursor ? '#e85848' : isPicked ? '#3474d0' : '#585268';
      drawCardBox(r.x, r.y, r.w, r.h, bg, border, 2);

      drawMonIcon(ctx, mon, r.x + 24, r.y + 52, 42);
      f.draw(ctx, sp?.name ?? member.species, r.x + 48, r.y + 7, UI.text, UI.shadow);

      // タイプミニ札
      if (sp) {
        let tx = r.x + 48;
        for (const t of sp.types) {
          const label = TYPE_NAMES[t].slice(0, 3);
          const tw = Math.max(34, f.measure(label) + 8);
          drawCardBox(tx, r.y + 26, tw, 16, TYPE_COLORS[t], '#202840', 1);
          f.drawCenter(ctx, label, tx + tw / 2, r.y + 26, '#fff', '#202840');
          tx += tw + 3;
        }
      }

      // 持ち物短縮表示
      const itName = ITEMS[member.item]?.name ?? member.item;
      f.draw(ctx, itName.slice(0, 6), r.x + 48, r.y + 48, '#584470');

      // 選出／控えバッジ（旧履歴で選出記録がない場合は「メンバー」）
      const hasPicks = this.opts.cpuPicked.length > 0;
      const tag = order === 0 ? 'せんぽう' : order > 0 ? `${order + 1}ばんめ` : hasPicks ? 'ひかえ' : 'メンバー';
      const tagBg = order === 0 ? '#e05838' : order > 0 ? '#2f72d6' : '#787288';
      const bw = f.measure(tag) + 10;
      drawCardBox(r.x + r.w - bw - 4, r.y + r.h - 20, bw, 17, tagBg, '#182440', 1);
      f.drawCenter(ctx, tag, r.x + r.w - bw / 2 - 4, r.y + r.h - 19, '#fff', '#182440');

      if (i === this.cursor) drawCursor(ctx, r.x + 2, r.y + 6);
    }

    // 右半分: 選択中モンスターの詳細インスペクタ
    drawCardBox(DETAIL_BOX.x, DETAIL_BOX.y, DETAIL_BOX.w, DETAIL_BOX.h, UI.fill, UI.frameOuter, 2);
    const selMember = opp.team[this.selected];
    const selMon = this.oppMonsters[this.selected];
    const selSp = SPECIES[selMember.species];
    const selOrder = this.pickOrder[this.selected];

    drawMonIcon(ctx, selMon, DETAIL_BOX.x + 28, DETAIL_BOX.y + 42, 42);
    f.draw(ctx, selSp?.name ?? selMember.species, DETAIL_BOX.x + 54, DETAIL_BOX.y + 7, UI.text, UI.shadow);

    const hasPicksDetail = this.opts.cpuPicked.length > 0;
    const statusTag = selOrder === 0 ? 'せんぽう' : selOrder > 0 ? `${selOrder + 1}ばんめ` : hasPicksDetail ? 'みせんしゅつ' : 'こうちく';
    const statusBg = selOrder === 0 ? '#e05838' : selOrder > 0 ? '#2f72d6' : '#787288';
    const stW = f.measure(statusTag) + 12;
    drawCardBox(DETAIL_BOX.x + DETAIL_BOX.w - stW - 8, DETAIL_BOX.y + 7, stW, 18, statusBg, '#182440', 1);
    f.drawCenter(ctx, statusTag, DETAIL_BOX.x + DETAIL_BOX.w - stW / 2 - 8, DETAIL_BOX.y + 8, '#fff', '#182440');

    if (selSp) {
      let tx = DETAIL_BOX.x + 54;
      for (const t of selSp.types) {
        const label = TYPE_NAMES[t];
        const tw = Math.max(46, f.measure(label) + 10);
        drawCardBox(tx, DETAIL_BOX.y + 27, tw, 17, TYPE_COLORS[t], '#202840', 1);
        f.drawCenter(ctx, label, tx + tw / 2, DETAIL_BOX.y + 27, '#fff', '#202840');
        tx += tw + 4;
      }
    }

    // 区切り線
    ctx.fillStyle = '#c8c4d4';
    ctx.fillRect(DETAIL_BOX.x + 8, DETAIL_BOX.y + 49, DETAIL_BOX.w - 16, 1);

    const abName = ABILITIES[selMember.ability]?.name ?? selMember.ability;
    const itName = ITEMS[selMember.item]?.name ?? selMember.item;
    const evText = formatSetEvs(selMember);
    f.draw(ctx, `とくせい: ${abName}`, DETAIL_BOX.x + 10, DETAIL_BOX.y + 54, '#244888');
    f.draw(ctx, `もちもの: ${itName}`, DETAIL_BOX.x + 10, DETAIL_BOX.y + 72, '#883818');
    f.draw(ctx, `せいかく: ${selMember.nature}  ／  ${evText}`, DETAIL_BOX.x + 10, DETAIL_BOX.y + 90, UI.text);

    ctx.fillStyle = '#c8c4d4';
    ctx.fillRect(DETAIL_BOX.x + 8, DETAIL_BOX.y + 111, DETAIL_BOX.w - 16, 1);

    // 技 4 つ（2×2 グリッド）
    for (let k = 0; k < selMember.moves.length; k++) {
      const mvId = selMember.moves[k];
      const mv = MOVES[mvId];
      const col = k % 2;
      const row = Math.floor(k / 2);
      const mx = DETAIL_BOX.x + 7 + col * 151;
      const my = DETAIL_BOX.y + 117 + row * 50;
      const mw = 149;
      const mh = 46;
      drawCardBox(mx, my, mw, mh, '#faf8f2', '#8c8898', 1);
      if (mv) {
        ctx.fillStyle = TYPE_COLORS[mv.type] ?? '#888888';
        ctx.fillRect(mx + 2, my + 2, 5, mh - 4);
        f.draw(ctx, mv.name, mx + 10, my + 5, UI.text, UI.shadow);
        const sub = `${TYPE_NAMES[mv.type]} ${CAT_NAMES[mv.cat]}${mv.power ? ` ${mv.power}` : ''}`;
        f.draw(ctx, sub, mx + 10, my + 24, '#5a566a');
      } else {
        f.draw(ctx, mvId, mx + 10, my + 14, UI.dim);
      }
    }

    // 下のバー: 真のアーキタイプ名＋レート結果＋ログ出力・とじるボタン
    drawWindow(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h);
    f.draw(ctx, `あいて構築: ${opp.archetype}`, 18, BOTTOM.y + 12, UI.text, UI.shadow);
    if (this.noteTimer > 0 && this.note) {
      f.draw(ctx, this.note, 18, BOTTOM.y + 34, '#206838', UI.shadow);
    } else if (this.opts.result) {
      const r = this.opts.result;
      const sign = r.delta >= 0 ? `+${r.delta}` : `${r.delta}`;
      f.draw(
        ctx,
        `レート: ${r.ratingBefore} → ${r.ratingAfter}（${sign}）  ${r.rankAfter}い  +${r.bp}BP`,
        18,
        BOTTOM.y + 34,
        r.won ? '#206838' : '#903028',
      );
    } else {
      f.draw(ctx, 'あいて 6ひきの 型・もちもの こたえあわせ  B で とじる', 18, BOTTOM.y + 34, UI.dim);
    }
    const n = this.oppMonsters.length;
    const hasLog = !!this.opts.battleLog;
    const closeIdx = hasLog ? n + 1 : n;
    if (hasLog) drawButton(ctx, f, 'ログかきだし', BTN_EXPORT_ONE, this.cursor === n);
    drawButton(ctx, f, 'とじる', BTN_CLOSE, this.cursor === closeIdx);
  }
}
