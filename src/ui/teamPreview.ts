/**
 * 6→3 見せ合い選出画面（TeamPreviewScene）。
 * - 左半分: じぶんの チーム（3〜6 匹）。タップまたは決定で 1ばんめ（せんぽう）→ 2ばんめ → 3ばんめ を選ぶ。
 *   長押しまたは SELECT（Shift）で 自分のモンスターの つよさ・わざを 確認できる。
 * - 右半分: あいての チーム（6 匹）。種族・タイプのみ公開（もちもの・わざは実戦まで非公開）。
 *   タップすると下の欄に種族名・タイプを表示。
 * - 下の欄: 選出ガイド・対戦相手レート情報・「たたかう！」「やめる」ボタン。
 */
import type { Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import { ITEMS } from '../data/items';
import type { RankedOpponentTeam } from '../data/rankedTeams';
import { SPECIES } from '../data/species';
import { TYPE_COLORS, TYPE_NAMES } from '../data/types';
import { createMonster, displayName, speciesOf, type Monster } from '../game/monster';
import { rankTierOf } from '../game/ranked';
import { drawMonIcon } from './box';
import { drawButton, drawMenuBg, fillRound, SummaryScene } from './summary';
import { drawCursor, drawWindow, UI } from './window';

const PICK_COUNT = 3;

function ownCardRect(i: number): Rect {
  return { x: 8 + (i % 2) * 154, y: 54 + Math.floor(i / 2) * 76, w: 150, h: 72 };
}

function oppCardRect(i: number): Rect {
  return { x: 326 + (i % 2) * 154, y: 54 + Math.floor(i / 2) * 76, w: 150, h: 72 };
}

const BOTTOM: Rect = { x: 6, y: 286, w: W - 12, h: 68 };
const BTN_FIGHT: Rect = { x: W - 12 - 96 - 118, y: 300, w: 112, h: 40 };
const BTN_CANCEL: Rect = { x: W - 12 - 96, y: 300, w: 96, h: 40 };

export interface TeamPreviewOpts {
  playerRoster: Monster[];
  opponent: RankedOpponentTeam;
  playerRating: number;
  rated: boolean;
  onDone: (picked: Monster[] | null) => void;
}

export class TeamPreviewScene extends Scene {
  private picked: number[] = [];
  /** 0..5: 自分の枠、6: たたかう、7: やめる */
  private cursor = 0;
  private inspectedOpp: number | null = null;
  private note = '';
  private oppMonsters: Monster[];

  constructor(game: Game, private opts: TeamPreviewOpts) {
    super(game);
    this.oppMonsters = opts.opponent.team.map((m) => createMonster(m.species, 50, { shinyChance: 0 }));
  }

  private get roster(): Monster[] {
    return this.opts.playerRoster;
  }

  private ready(): boolean {
    return this.picked.length === PICK_COUNT;
  }

  private toggle(i: number): void {
    if (i < 0 || i >= this.roster.length) return;
    const g = this.game;
    const k = this.picked.indexOf(i);
    if (k >= 0) {
      this.picked.splice(k, 1);
      g.audio.sfx('cancel');
      this.note = '';
      return;
    }
    if (this.picked.length >= PICK_COUNT) {
      g.audio.sfx('bump');
      this.note = 'えらべるのは 3ひき までです。 はずすには もういちど タップ。';
      return;
    }
    this.picked.push(i);
    g.audio.sfx('confirm');
    this.inspectedOpp = null;
    this.note = this.ready()
      ? 'この 3ひきで たたかいますか？（1ばんめが せんぽう）'
      : '';
    if (this.ready()) this.cursor = 6;
  }

  private finish(ok: boolean): void {
    const g = this.game;
    if (ok && !this.ready()) {
      g.audio.sfx('bump');
      this.note = `あと ${PICK_COUNT - this.picked.length}ひき えらんでください。`;
      return;
    }
    g.audio.sfx(ok ? 'confirm' : 'cancel');
    g.scenes.pop();
    this.opts.onDone(ok ? this.picked.map((i) => this.roster[i]) : null);
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    const n = this.roster.length;
    const prev = this.cursor;

    if (this.cursor < 6) {
      if (inp.repeat('right') && this.cursor % 2 === 0 && this.cursor + 1 < n) this.cursor++;
      else if (inp.repeat('left') && this.cursor % 2 === 1) this.cursor--;
      else if (inp.repeat('down')) this.cursor = this.cursor + 2 < n ? this.cursor + 2 : 6;
      else if (inp.repeat('up') && this.cursor >= 2) this.cursor -= 2;
    } else {
      if (inp.repeat('left') || inp.repeat('right')) this.cursor = this.cursor === 6 ? 7 : 6;
      else if (inp.repeat('up')) this.cursor = Math.max(0, n - 1 - ((n - 1) % 2));
    }
    if (prev !== this.cursor) g.audio.sfx('cursor');

    if (inp.pressed('start')) { this.finish(true); return; }
    if (inp.pressed('b')) {
      if (this.picked.length) {
        this.picked.pop();
        g.audio.sfx('cancel');
        this.note = '';
      } else {
        this.finish(false);
      }
      return;
    }
    if (inp.pressed('select') && this.cursor < n) {
      g.audio.sfx('confirm');
      g.scenes.push(new SummaryScene(g, this.roster, this.cursor));
      return;
    }
    if (inp.pressed('a')) {
      if (this.cursor === 6) { this.finish(true); return; }
      if (this.cursor === 7) { this.finish(false); return; }
      this.toggle(this.cursor);
      return;
    }

    // タッチ登録
    for (let i = 0; i < n; i++) {
      g.hits.add(`tp:own:${i}`, ownCardRect(i), {
        tap: () => { this.cursor = i; this.toggle(i); },
        long: () => {
          g.audio.sfx('confirm');
          g.scenes.push(new SummaryScene(g, this.roster, i));
        },
      });
    }
    for (let i = 0; i < this.oppMonsters.length; i++) {
      g.hits.add(`tp:opp:${i}`, oppCardRect(i), {
        tap: () => {
          this.inspectedOpp = i;
          const sp = SPECIES[this.opts.opponent.team[i].species];
          if (sp) {
            const types = sp.types.map((t) => TYPE_NAMES[t]).join('／');
            this.note = `あいて: ${sp.name}（${types}）`;
          }
          g.audio.sfx('cursor');
        },
      });
    }
    g.hits.add('tp:fight', BTN_FIGHT, { tap: () => this.finish(true) });
    g.hits.add('tp:cancel', BTN_CANCEL, { tap: () => this.finish(false) });
    g.hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const drawCardBox = (x: number, y: number, w: number, h: number, bg: string, border: string, r = 2) => {
      fillRound(ctx, x, y, w, h, border, r);
      fillRound(ctx, x + 2, y + 2, w - 4, h - 4, bg, Math.max(1, r - 1));
    };

    drawMenuBg(ctx, this.game.frame, '#324878', '#5c78a8');

    // 上部ヘッダー帯
    drawCardBox(6, 4, W - 12, 26, '#1e2846', '#101628', 2);
    const pTier = rankTierOf(this.opts.playerRating);
    const modeTag = this.opts.rated ? `ランク戦 [${pTier.name} R${this.opts.playerRating}]` : 'フリー練習戦（6→3）';
    f.draw(ctx, modeTag, 14, 9, '#f4f8ff', '#101628');
    const opp = this.opts.opponent;
    const oTier = rankTierOf(opp.rating);
    f.drawRight(ctx, `VS ${opp.name} [${oTier.name} R${opp.rating}]`, W - 14, 9, '#ffd878', '#101628');

    // 左右の見出し
    f.draw(ctx, 'じぶんの チーム（3ひき えらぶ）', 10, 35, '#dce8ff', '#182440');
    f.draw(ctx, 'あいての チーム（みせあい）', 328, 35, '#ffd8c8', '#182440');

    // 左半分: じぶんの 6 匹
    for (let i = 0; i < 6; i++) {
      const r = ownCardRect(i);
      const m = this.roster[i];
      if (!m) {
        drawCardBox(r.x, r.y, r.w, r.h, '#364468', '#202a44', 2);
        continue;
      }
      const order = this.picked.indexOf(i);
      const on = i === this.cursor;
      const bg = order >= 0 ? '#e6f4ff' : UI.fill;
      const border = on ? '#e85848' : order >= 0 ? '#3078e0' : UI.frameOuter;
      drawCardBox(r.x, r.y, r.w, r.h, bg, border, 2);

      drawMonIcon(ctx, m, r.x + 24, r.y + 52, 42);
      const sp = speciesOf(m);
      f.draw(ctx, displayName(m), r.x + 48, r.y + 7, UI.text, UI.shadow);

      // タイプミニ札
      let tx = r.x + 48;
      for (const t of sp.types) {
        const label = TYPE_NAMES[t].slice(0, 3);
        const tw = Math.max(34, f.measure(label) + 8);
        drawCardBox(tx, r.y + 26, tw, 16, TYPE_COLORS[t], '#202840', 1);
        f.drawCenter(ctx, label, tx + tw / 2, r.y + 26, '#fff', '#202840');
        tx += tw + 3;
      }

      // もちもの
      const itName = m.item && ITEMS[m.item] ? ITEMS[m.item].name : 'もちものなし';
      f.draw(ctx, itName.slice(0, 8), r.x + 48, r.y + 47, m.item ? '#385890' : UI.dim);

      // 選出番号バッジ
      if (order >= 0) {
        const tag = order === 0 ? 'せんぽう' : `${order + 1}ばんめ`;
        const bw = f.measure(tag) + 12;
        drawCardBox(r.x + r.w - bw - 4, r.y + r.h - 20, bw, 17, order === 0 ? '#e05838' : '#2f72d6', '#182440', 1);
        f.drawCenter(ctx, tag, r.x + r.w - bw / 2 - 4, r.y + r.h - 19, '#fff', '#182440');
      }
      if (on) drawCursor(ctx, r.x + 2, r.y + 6);
    }

    // 右半分: あいての 6 匹（種族・タイプのみ公開）
    for (let i = 0; i < this.oppMonsters.length; i++) {
      const r = oppCardRect(i);
      const m = this.oppMonsters[i];
      const sp = speciesOf(m);
      const hl = this.inspectedOpp === i;
      drawCardBox(r.x, r.y, r.w, r.h, hl ? '#fff0e6' : '#f4eee8', hl ? '#d86838' : '#403448', 2);
      drawMonIcon(ctx, m, r.x + 24, r.y + 52, 42);
      f.draw(ctx, sp.name, r.x + 48, r.y + 8, '#342838', '#dcd0c8');

      let tx = r.x + 48;
      for (const t of sp.types) {
        const label = TYPE_NAMES[t].slice(0, 3);
        const tw = Math.max(34, f.measure(label) + 8);
        drawCardBox(tx, r.y + 30, tw, 16, TYPE_COLORS[t], '#202840', 1);
        f.drawCenter(ctx, label, tx + tw / 2, r.y + 30, '#fff', '#202840');
        tx += tw + 3;
      }
      f.draw(ctx, 'Lv.50', r.x + 48, r.y + 50, '#786878');
    }

    // 下のバー
    drawWindow(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h);
    const guide = this.note || `せんぽうから 3ひき えらぼう（${this.picked.length}/${PICK_COUNT}）\nながおし / Shift で じぶんの わざ確認`;
    const lines = guide.split('\n');
    lines.slice(0, 2).forEach((line, idx) => {
      f.draw(ctx, line, 18, BOTTOM.y + 12 + idx * 22, UI.text, UI.shadow);
    });

    drawButton(ctx, f, 'たたかう！', BTN_FIGHT, this.cursor === 6 && this.ready());
    drawButton(ctx, f, 'やめる', BTN_CANCEL, this.cursor === 7);
  }
}
