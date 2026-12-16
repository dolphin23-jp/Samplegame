/**
 * バトルチームプリセット画面（最大 8 チーム保存・呼出・削除・名前プリセット切替）。
 *  - mode: 'pick'（施設／PWT のチーム選択から呼出: ボックスにいるモンスターもそのまま出場可能）
 *  - mode: 'manage'（ロビーの受付・チーム管理から編集: 手持ちの先頭 3/4 匹を登録、名前変更、削除）
 */
import type { Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { ITEMS } from '../data/items';
import {
  BATTLE_TEAM_SLOTS, deleteBattleTeam, findOwnedMonster, getBattleTeams, resolveBattleTeam, saveBattleTeam,
  saveCurrentPartyAsTeam, TEAM_PRESET_NAMES, type BattleTeam,
} from '../game/battleTeams';
import { FORMAT_NAME, type FacilityRules } from '../game/facility';
import { displayName, type Monster } from '../game/monster';
import { drawMonIcon } from './box';
import { drawButton, drawMenuBg, fillRound } from './summary';
import { drawCursor, drawWindow, UI } from './window';

function slotRect(i: number): Rect {
  return { x: 8 + (i % 2) * 314, y: 40 + Math.floor(i / 2) * 62, w: 308, h: 56 };
}

const BT_BOTTOM: Rect = { x: 8, y: 292, w: W - 16, h: 60 };

export class BattleTeamsScene extends Scene {
  private cursor = 0;
  private note = '';
  private noteTimer = 0;

  constructor(
    game: Game,
    private mode: 'pick' | 'manage',
    private opts: {
      rules?: FacilityRules;
      onPick?: (team: Monster[] | null) => void;
      onClose?: () => void;
    } = {},
  ) {
    super(game);
  }

  private flash(msg: string): void {
    this.note = msg;
    this.noteTimer = 110;
  }

  private close(picked: Monster[] | null = null): void {
    this.game.audio.sfx(picked ? 'confirm' : 'cancel');
    this.game.scenes.pop();
    if (this.mode === 'pick') this.opts.onPick?.(picked);
    else this.opts.onClose?.();
  }

  private actOnSlot(i: number): void {
    const g = this.game;
    const teams = getBattleTeams(g.save);
    const t = teams[i];
    if (this.mode === 'pick' && this.opts.rules) {
      if (!t) { g.audio.sfx('bump'); this.flash('この わくには チームが とうろくされて いません。'); return; }
      const res = resolveBattleTeam(g.save, t, this.opts.rules);
      if (!res.ready) {
        g.audio.sfx('bump');
        this.flash(res.missing > 0 ? 'いなくなった モンスターが います。 とうろくしなおしてね。' : 'いまの ルールに あわない チームです（にんずう・じゅうふく）。');
        return;
      }
      this.close(res.monsters);
      return;
    }
    // 管理モード: 空なら手持ちでシングル登録、既にあるなら形式切替 or 手持ち上書き
    const fmt = t ? t.format : 'single';
    const saved = saveCurrentPartyAsTeam(g.save, i, fmt, t?.name);
    if (!saved) {
      g.audio.sfx('bump');
      this.flash(`てもちが ${fmt === 'double' ? 4 : 3}ひき いじょう ひつようです。`);
      return;
    }
    g.audio.sfx('confirm');
    this.flash(`${saved.name}を てもちの せんとうで ほぞんした！`);
  }

  private saveFormat(i: number, format: 'single' | 'double'): void {
    const g = this.game;
    const prev = getBattleTeams(g.save)[i];
    const saved = saveCurrentPartyAsTeam(g.save, i, format, prev?.name);
    if (!saved) {
      g.audio.sfx('bump');
      this.flash(`てもちが ${format === 'double' ? 4 : 3}ひき いじょう ひつようです。`);
      return;
    }
    g.audio.sfx('confirm');
    this.flash(`チーム${i + 1}（${FORMAT_NAME[format]}）を ほぞんした！`);
  }

  private cycleName(i: number): void {
    const g = this.game;
    const t = getBattleTeams(g.save)[i];
    if (!t) { g.audio.sfx('bump'); return; }
    const idx = TEAM_PRESET_NAMES.indexOf(t.name);
    const next = TEAM_PRESET_NAMES[(idx + 1) % TEAM_PRESET_NAMES.length];
    saveBattleTeam(g.save, i, { ...t, name: next });
    g.audio.sfx('cursor');
    this.flash(`なまえを「${next}」に へんこう！`);
  }

  private removeSlot(i: number): void {
    const g = this.game;
    if (!getBattleTeams(g.save)[i]) { g.audio.sfx('bump'); return; }
    deleteBattleTeam(g.save, i);
    g.audio.sfx('cancel');
    this.flash(`わく ${i + 1} の チームを けしました。`);
  }

  update(): void {
    if (this.noteTimer > 0) this.noteTimer--;
    const g = this.game;
    const inp = g.input;
    const prev = this.cursor;
    if (inp.repeat('right') && this.cursor % 2 === 0) this.cursor++;
    else if (inp.repeat('left') && this.cursor % 2 === 1) this.cursor--;
    else if (inp.repeat('down') && this.cursor + 2 < BATTLE_TEAM_SLOTS) this.cursor += 2;
    else if (inp.repeat('up') && this.cursor >= 2) this.cursor -= 2;
    if (prev !== this.cursor) g.audio.sfx('cursor');

    if (inp.pressed('b')) { this.close(null); return; }
    if (inp.pressed('a')) { this.actOnSlot(this.cursor); return; }

    g.hits.add('bt:bg', { x: 0, y: 0, w: W, h: H });
    for (let i = 0; i < BATTLE_TEAM_SLOTS; i++) {
      g.hits.add(`bt:slot:${i}`, slotRect(i), {
        tap: () => {
          if (this.cursor === i) this.actOnSlot(i);
          else { this.cursor = i; g.audio.sfx('cursor'); }
        },
      });
    }
    if (this.mode === 'manage') {
      g.hits.add('bt:save3', { x: 18, y: 304, w: 120, h: 36 }, { tap: () => this.saveFormat(this.cursor, 'single') });
      g.hits.add('bt:save4', { x: 144, y: 304, w: 120, h: 36 }, { tap: () => this.saveFormat(this.cursor, 'double') });
      g.hits.add('bt:name', { x: 270, y: 304, w: 112, h: 36 }, { tap: () => this.cycleName(this.cursor) });
      g.hits.add('bt:del', { x: 388, y: 304, w: 100, h: 36 }, { tap: () => this.removeSlot(this.cursor) });
      g.hits.add('bt:back', { x: W - 120, y: 304, w: 102, h: 36 }, { tap: () => this.close(null) });
    } else {
      g.hits.add('bt:pick', { x: W - 232, y: 304, w: 106, h: 36 }, { tap: () => this.actOnSlot(this.cursor) });
      g.hits.add('bt:back', { x: W - 120, y: 304, w: 102, h: 36 }, { tap: () => this.close(null) });
    }
    g.hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    drawMenuBg(ctx, g.frame, '#88a8d8', '#d8e4f4');
    const title = this.mode === 'pick'
      ? `バトルチーム よびだし（${FORMAT_NAME[this.opts.rules?.format ?? 'single']}・ボックスからも OK）`
      : 'バトルチーム プリセット かんり（さいだい 8 チーム）';
    drawWindow(ctx, 8, 6, W - 16, 28);
    f.drawCenter(ctx, title, W / 2, 12, UI.accent, UI.shadow);

    const teams = getBattleTeams(g.save);
    for (let i = 0; i < BATTLE_TEAM_SLOTS; i++) {
      const r = slotRect(i);
      const t: BattleTeam | null = teams[i];
      const sel = i === this.cursor;
      const res = t && this.mode === 'pick' && this.opts.rules ? resolveBattleTeam(g.save, t, this.opts.rules) : null;
      const disabled = !!res && !res.ready;
      fillRound(ctx, r.x, r.y, r.w, r.h, sel ? '#d8b050' : UI.frameOuter, 2);
      fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, disabled ? '#e2e4ec' : sel ? '#fff8dc' : UI.fill, 1);
      if (sel) drawCursor(ctx, r.x + 6, r.y + 8);
      if (!t) {
        f.draw(ctx, `${i + 1}. （あきわく）`, r.x + 24, r.y + 18, UI.dim);
        continue;
      }
      f.draw(ctx, `${i + 1}. ${t.name}`, r.x + 24, r.y + 5, disabled ? UI.dim : UI.text, UI.shadow);
      f.drawRight(ctx, FORMAT_NAME[t.format], r.x + r.w - 8, r.y + 5, UI.accent);
      // メンバーアイコン（最大 4 匹）
      t.members.slice(0, 4).forEach((uid, k) => {
        const m = findOwnedMonster(g.save, uid);
        const ix = r.x + 24 + k * 68;
        if (m) {
          drawMonIcon(ctx, m, ix + 14, r.y + 38, 28);
          const itemMark = m.item ? (ITEMS[m.item]?.name.slice(0, 3) ?? '物') : '';
          f.draw(ctx, itemMark || displayName(m).slice(0, 3), ix + 30, r.y + 32, UI.dim);
        } else {
          f.draw(ctx, 'なし', ix + 4, r.y + 32, '#c04040');
        }
      });
    }

    drawWindow(ctx, BT_BOTTOM.x, BT_BOTTOM.y, BT_BOTTOM.w, BT_BOTTOM.h);
    if (this.mode === 'manage') {
      drawButton(ctx, f, '3ひき登録', { x: 18, y: 304, w: 120, h: 36 }, true);
      drawButton(ctx, f, '4ひき登録', { x: 144, y: 304, w: 120, h: 36 }, true);
      drawButton(ctx, f, 'なまえ', { x: 270, y: 304, w: 112, h: 36 }, false);
      drawButton(ctx, f, 'けす', { x: 388, y: 304, w: 100, h: 36 }, false);
      drawButton(ctx, f, 'もどる', { x: W - 120, y: 304, w: 102, h: 36 }, false);
    } else {
      const msg = this.noteTimer > 0 && this.note ? this.note : 'チームを えらぶと ボックスの こも そのまま しゅつじょう！';
      f.draw(ctx, msg, 20, 314, UI.text, UI.shadow);
      drawButton(ctx, f, 'えらぶ', { x: W - 232, y: 304, w: 106, h: 36 }, true);
      drawButton(ctx, f, 'もどる', { x: W - 120, y: 304, w: 102, h: 36 }, false);
    }
    if (this.mode === 'manage' && this.noteTimer > 0 && this.note) {
      fillRound(ctx, 18, 264, W - 36, 24, '#304860', 2);
      f.drawCenter(ctx, this.note, W / 2, 267, '#fff8d0');
    }
  }
}
