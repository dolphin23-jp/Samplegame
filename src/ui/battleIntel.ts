/**
 * ランク対戦中の「あいて 6たい 見せ合い＆既出情報インスペクタ」（BattleIntelScene）。
 * - 100% フェア: 未登場モンスターが選出されたか控えかは絶対に覗かず「みとうじょう」として扱う。
 * - 場に出たモンスターのみ、現在状態（バトル中／ひかえ／ひんし）・HP 割合・状態異常・
 *   判明済みの特性／もちもの（消費済み表示対応）／使用済みの技（最大 4 つ）を表示する。
 */
import { ABILITIES } from '../data/abilities';
import { ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import type { MajorStatus } from '../data/schema';
import { SPECIES } from '../data/species';
import { TYPE_COLORS, TYPE_NAMES } from '../data/types';
import type { Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { createMonster, isFainted, maxHp, type Monster } from '../game/monster';
import type { Battle } from '../battle/engine/battle';
import { drawMonIcon } from './box';
import { CAT_NAMES, drawBar, drawButton, fillRound } from './summary';
import { drawCursor, drawWindow, UI } from './window';

export type EnemyIntelState = 'active' | 'bench' | 'fainted' | 'unseen';

export interface EnemyPreviewIntel {
  species: string;
  state: EnemyIntelState;
  hpRatio: number | null;
  status: MajorStatus | null;
  abilityId: string | null;
  itemId: string | null;
  itemConsumed: boolean;
  knownMoves: string[];
}

const STATUS_NAMES: Record<MajorStatus, string> = {
  psn: 'どく',
  tox: 'もうどく',
  brn: 'やけど',
  par: 'まひ',
  slp: 'ねむり',
  frz: 'こおり',
};

/**
 * 相手の公開済み見せ合い 6 体リストから、フェアに判明している情報だけを組み立てる。
 * 未登場の種族は sides[1].party に入っていても絶対に参照しない。
 */
export function buildEnemyPreviewIntel(b: Battle): EnemyPreviewIntel[] {
  const preview = b.previewSpecies(1);
  const enemyParty = b.sides[1].party;
  const activeUids = new Set(b.fielded(1).map((c) => c.mon.uid));

  return preview.map((species) => {
    const seenMon = enemyParty.find((m) => m.species === species && b.wasSeen(m));
    if (!seenMon) {
      return {
        species,
        state: 'unseen',
        hpRatio: null,
        status: null,
        abilityId: null,
        itemId: null,
        itemConsumed: false,
        knownMoves: [],
      };
    }
    const fainted = isFainted(seenMon);
    const state: EnemyIntelState = fainted ? 'fainted' : activeUids.has(seenMon.uid) ? 'active' : 'bench';
    const mh = Math.max(1, maxHp(seenMon));
    const itemId = b.knownItem(seenMon);
    return {
      species,
      state,
      hpRatio: Math.max(0, Math.min(1, seenMon.hp / mh)),
      status: seenMon.status,
      abilityId: b.abilityKnown(seenMon) ? seenMon.ability : null,
      itemId,
      itemConsumed: !!itemId && seenMon.item === null,
      knownMoves: b.knownMoves(seenMon).slice(0, 4),
    };
  });
}

function cardRect(i: number): Rect {
  return { x: 8 + (i % 2) * 154, y: 54 + Math.floor(i / 2) * 76, w: 150, h: 72 };
}

const DETAIL_BOX: Rect = { x: 320, y: 54, w: 314, h: 224 };
const BOTTOM: Rect = { x: 6, y: 286, w: W - 12, h: 68 };
const BTN_CLOSE: Rect = { x: W - 12 - 104, y: 300, w: 98, h: 40 };

export class BattleIntelScene extends Scene {
  private cursor = 0;
  private selected = 0;
  private entries: EnemyPreviewIntel[];
  private icons: Monster[];

  constructor(game: Game, private b: Battle, private onClose: () => void) {
    super(game);
    this.overlay = true;
    this.entries = buildEnemyPreviewIntel(b);
    this.icons = this.entries.map((e) => createMonster(e.species, 50, { shinyChance: 0 }));
    const activeIdx = this.entries.findIndex((e) => e.state === 'active');
    if (activeIdx >= 0) {
      this.cursor = activeIdx;
      this.selected = activeIdx;
    }
  }

  private close(): void {
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.onClose();
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    const n = this.entries.length;
    const prev = this.cursor;

    if (this.cursor < n) {
      if (inp.repeat('right') && this.cursor % 2 === 0 && this.cursor + 1 < n) this.cursor++;
      else if (inp.repeat('left') && this.cursor % 2 === 1) this.cursor--;
      else if (inp.repeat('down')) this.cursor = this.cursor + 2 < n ? this.cursor + 2 : n;
      else if (inp.repeat('up') && this.cursor >= 2) this.cursor -= 2;
      if (this.cursor < n) this.selected = this.cursor;
    } else if (inp.repeat('up') && n > 0) {
      this.cursor = Math.max(0, n - 1 - ((n - 1) % 2));
      this.selected = this.cursor;
    }
    if (prev !== this.cursor) g.audio.sfx('cursor');

    if (inp.pressed('b') || inp.pressed('start')) {
      this.close();
      return;
    }
    if (inp.pressed('a')) {
      if (this.cursor >= n) {
        this.close();
      } else {
        this.selected = this.cursor;
        g.audio.sfx('cursor');
      }
      return;
    }

    for (let i = 0; i < n; i++) {
      g.hits.add(`bi:card:${i}`, cardRect(i), {
        tap: () => {
          this.cursor = i;
          this.selected = i;
          g.audio.sfx('cursor');
        },
      });
    }
    g.hits.add('bi:close', BTN_CLOSE, { tap: () => this.close() });
    g.hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const drawCardBox = (x: number, y: number, w: number, h: number, bg: string, border: string, r = 2) => {
      fillRound(ctx, x, y, w, h, border, r);
      fillRound(ctx, x + 2, y + 2, w - 4, h - 4, bg, Math.max(1, r - 1));
    };

    ctx.fillStyle = 'rgba(14,20,38,0.88)';
    ctx.fillRect(0, 0, W, H);

    // 上部ヘッダー
    const oppAlive = this.b.sides[1].party.filter((m) => !isFainted(m)).length;
    const oppTotal = this.b.sides[1].party.length;
    const seenCount = this.entries.filter((e) => e.state !== 'unseen').length;
    drawCardBox(6, 4, W - 12, 26, '#1a223c', '#0e1424', 2);
    f.draw(ctx, 'あいて 6ひき（みせあい ＆ きしゅつ情報）', 14, 9, '#dce8ff', '#0e1424');
    f.drawRight(ctx, `ターン${Math.max(1, this.b.field.turn || 1)}  のこり ${oppAlive}/${oppTotal}（とうじょう ${seenCount}/${oppTotal}）`, W - 14, 9, '#ffd878', '#0e1424');

    f.draw(ctx, 'あいて 6ひき（タップで しょうさい）', 10, 35, '#dce8ff', '#101628');
    f.draw(ctx, 'はんめい している じょうほう', DETAIL_BOX.x + 2, 35, '#ffe4c4', '#101628');

    // 左: 6 体カード
    for (let i = 0; i < this.entries.length; i++) {
      const r = cardRect(i);
      const entry = this.entries[i];
      const icon = this.icons[i];
      const sp = SPECIES[entry.species];
      const isSel = i === this.selected;
      const bg = isSel
        ? '#fff4dc'
        : entry.state === 'active'
          ? '#eef6ff'
          : entry.state === 'fainted'
            ? '#d8d4dc'
            : entry.state === 'bench'
              ? '#f4f8ff'
              : '#ece8f0';
      const border = i === this.cursor ? '#e85848' : entry.state === 'active' ? '#e05838' : entry.state === 'bench' ? '#3474d0' : '#585268';
      drawCardBox(r.x, r.y, r.w, r.h, bg, border, 2);

      drawMonIcon(ctx, icon, r.x + 24, r.y + 52, 42);
      f.draw(ctx, sp?.name ?? entry.species, r.x + 48, r.y + 6, entry.state === 'fainted' ? UI.dim : UI.text, UI.shadow);

      if (sp) {
        let tx = r.x + 48;
        for (const t of sp.types) {
          const label = TYPE_NAMES[t].slice(0, 3);
          const tw = Math.max(34, f.measure(label) + 8);
          drawCardBox(tx, r.y + 25, tw, 15, TYPE_COLORS[t], '#202840', 1);
          f.drawCenter(ctx, label, tx + tw / 2, r.y + 25, '#fff', '#202840');
          tx += tw + 3;
        }
      }

      if (entry.hpRatio !== null) {
        const hpColor = entry.hpRatio > 0.5 ? '#40b858' : entry.hpRatio > 0.2 ? '#e0b028' : '#e04838';
        drawBar(ctx, r.x + 48, r.y + 44, 92, 6, entry.hpRatio, hpColor);
      }

      const [tag, tagBg] = entry.state === 'active'
        ? ['バトル中', '#e05838']
        : entry.state === 'bench'
          ? ['ひかえ', '#2f72d6']
          : entry.state === 'fainted'
            ? ['ひんし', '#645c70']
            : ['みとうじょう', '#7c768a'];
      const bw = f.measure(tag) + 8;
      drawCardBox(r.x + r.w - bw - 4, r.y + r.h - 19, bw, 16, tagBg, '#182440', 1);
      f.drawCenter(ctx, tag, r.x + r.w - bw / 2 - 4, r.y + r.h - 18, '#fff', '#182440');

      if (i === this.cursor) drawCursor(ctx, r.x + 2, r.y + 6);
    }

    // 右: 詳細パネル
    drawCardBox(DETAIL_BOX.x, DETAIL_BOX.y, DETAIL_BOX.w, DETAIL_BOX.h, UI.fill, UI.frameOuter, 2);
    const sel = this.entries[this.selected];
    if (sel) {
      const selSp = SPECIES[sel.species];
      drawMonIcon(ctx, this.icons[this.selected], DETAIL_BOX.x + 28, DETAIL_BOX.y + 42, 42);
      f.draw(ctx, selSp?.name ?? sel.species, DETAIL_BOX.x + 54, DETAIL_BOX.y + 7, UI.text, UI.shadow);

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

      ctx.fillStyle = '#c8c4d4';
      ctx.fillRect(DETAIL_BOX.x + 8, DETAIL_BOX.y + 49, DETAIL_BOX.w - 16, 1);

      if (sel.state === 'unseen') {
        f.draw(ctx, 'じょうたい: まだ ばに でていません', DETAIL_BOX.x + 10, DETAIL_BOX.y + 56, UI.dim);
        const pubAbs = selSp ? [...selSp.abilities, ...(selSp.hidden && !selSp.abilities.includes(selSp.hidden) ? [selSp.hidden] : [])] : [];
        const abNames = pubAbs.map((id) => ABILITIES[id]?.name ?? id).join('／');
        f.draw(ctx, 'ありえる とくせい（ずかん）:', DETAIL_BOX.x + 10, DETAIL_BOX.y + 82, '#244888');
        f.wrap(abNames || '？？？', DETAIL_BOX.w - 24).slice(0, 2).forEach((line, idx) => {
          f.draw(ctx, line, DETAIL_BOX.x + 14, DETAIL_BOX.y + 102 + idx * 20, UI.text);
        });
        f.draw(ctx, '※ みせんしゅつ の かのうせい あり', DETAIL_BOX.x + 10, DETAIL_BOX.y + 154, UI.dim);
        f.draw(ctx, '※ ばに でると わざ・もちものが きろくされます', DETAIL_BOX.x + 10, DETAIL_BOX.y + 174, UI.dim);
      } else {
        const hpPct = Math.round((sel.hpRatio ?? 0) * 100);
        const stText = sel.state === 'fainted' ? 'ひんし' : sel.status ? STATUS_NAMES[sel.status] : 'ふつう';
        f.draw(ctx, `HP: 約${hpPct}%   じょうたい: ${stText}`, DETAIL_BOX.x + 10, DETAIL_BOX.y + 54, UI.text);
        const abText = sel.abilityId ? (ABILITIES[sel.abilityId]?.name ?? sel.abilityId) : '？？？';
        const itText = sel.itemId
          ? `${ITEMS[sel.itemId]?.name ?? sel.itemId}${sel.itemConsumed ? '（しょうひ）' : ''}`
          : '？？？';
        f.draw(ctx, `とくせい: ${abText}`, DETAIL_BOX.x + 10, DETAIL_BOX.y + 73, sel.abilityId ? '#244888' : UI.dim);
        f.draw(ctx, `もちもの: ${itText}`, DETAIL_BOX.x + 10, DETAIL_BOX.y + 92, sel.itemId ? '#883818' : UI.dim);

        ctx.fillStyle = '#c8c4d4';
        ctx.fillRect(DETAIL_BOX.x + 8, DETAIL_BOX.y + 112, DETAIL_BOX.w - 16, 1);

        // 判明済みの技 4 枠
        for (let k = 0; k < 4; k++) {
          const mvId = sel.knownMoves[k];
          const mv = mvId ? MOVES[mvId] : undefined;
          const col = k % 2;
          const row = Math.floor(k / 2);
          const mx = DETAIL_BOX.x + 7 + col * 151;
          const my = DETAIL_BOX.y + 118 + row * 50;
          const mw = 149;
          const mh = 46;
          drawCardBox(mx, my, mw, mh, mv ? '#faf8f2' : '#eeecf2', '#8c8898', 1);
          if (mv) {
            ctx.fillStyle = TYPE_COLORS[mv.type] ?? '#888888';
            ctx.fillRect(mx + 2, my + 2, 5, mh - 4);
            f.draw(ctx, mv.name, mx + 10, my + 5, UI.text, UI.shadow);
            const sub = `${TYPE_NAMES[mv.type]} ${CAT_NAMES[mv.cat]}${mv.power ? ` ${mv.power}` : ''}`;
            f.draw(ctx, sub, mx + 10, my + 24, '#5a566a');
          } else {
            f.drawCenter(ctx, '？？？', mx + mw / 2, my + 14, UI.dim);
          }
        }
      }
    }

    // 下のバー
    drawWindow(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h);
    const remainingUnseenPicks = Math.max(0, oppTotal - seenCount);
    const summaryLine = remainingUnseenPicks > 0
      ? `あいての みとうじょう せんしゅつわく: あと ${remainingUnseenPicks}たい`
      : 'あいての せんしゅつ 3たい が すべて はんめい しています！';
    f.draw(ctx, summaryLine, 18, BOTTOM.y + 12, UI.text, UI.shadow);
    f.draw(ctx, 'B / START / タップで バトルへ もどる', 18, BOTTOM.y + 36, UI.dim);
    drawButton(ctx, f, 'とじる', BTN_CLOSE, this.cursor >= this.entries.length);
  }
}
