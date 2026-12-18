/**
 * バトルチームプリセット画面（最大 8 チーム保存・呼出・レンタル取込＆改変・名前変更・削除）。
 *  - mode: 'pick'（施設／PWT／ランク戦のチーム選択から呼出: ボックスにいる個体やレンタル改変チームもそのまま出場可能）
 *  - mode: 'manage'（ロビーの受付・チーム管理から編集: 手持ち登録、レンタル 20 構築のコピー保存、技・道具・特性・努力値・種族の自由改変）
 */
import { ITEMS } from '../data/items';
import { RANKED_SAMPLE_PARTIES } from '../data/rankedTeams';
import { SPECIES } from '../data/species';
import { Scroller, type Rect } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import {
  BATTLE_TEAM_FORMAT_NAME, BATTLE_TEAM_SLOTS, convertTeamToCustomCopy, copyRentalToBattleTeam,
  deleteBattleTeam, getBattleTeams, isCustomBattleTeam, resolveBattleTeam, resolveRankedBattleTeam,
  saveBattleTeam, saveCurrentPartyAsTeam, teamDisplayMonsters, type BattleTeam, type BattleTeamFormat,
} from '../game/battleTeams';
import { FORMAT_NAME, type FacilityRules } from '../game/facility';
import { displayName, type Monster } from '../game/monster';
import { writeSave } from '../save/save';
import { drawMonIcon } from './box';
import { NameInputScene } from './nameInput';
import { drawButton, drawMenuBg, fillRound } from './summary';
import { TrainingDeskScene } from './trainingDesk';
import { drawCursor, drawWindow, UI } from './window';

function slotRect(i: number): Rect {
  return { x: 8 + (i % 2) * 314, y: 40 + Math.floor(i / 2) * 62, w: 308, h: 56 };
}

const BT_BOTTOM: Rect = { x: 8, y: 292, w: W - 16, h: 60 };
const RENTAL_ROW_H = 34;

export class BattleTeamsScene extends Scene {
  private cursor = 0;
  private note = '';
  private noteTimer = 0;
  /** true のとき公式レンタル 20 構築から選択してコピー保存するピッカーを表示 */
  private pickingRental = false;
  private rentalCursor = 0;
  private rentalScroll = new Scroller(RENTAL_ROW_H);

  constructor(
    game: Game,
    private mode: 'pick' | 'manage',
    private opts: {
      rules?: FacilityRules;
      /** true のとき 6→3 ランクバトル用の 3〜6 匹チーム選択として解決する */
      rankedPick?: boolean;
      onPick?: (team: Monster[] | null) => void;
      onClose?: () => void;
    } = {},
  ) {
    super(game);
  }

  private flash(msg: string): void {
    this.note = msg;
    this.noteTimer = 130;
  }

  private persist(): void {
    void writeSave(this.game.save, this.game.slot).catch(() => {});
  }

  private close(picked: Monster[] | null = null): void {
    this.game.audio.sfx(picked ? 'confirm' : 'cancel');
    this.game.scenes.pop();
    if (this.mode === 'pick') this.opts.onPick?.(picked);
    else this.opts.onClose?.();
  }

  /** 選択中の枠のチームを改変エディタ（TrainingDeskScene customTeam モード）で開く */
  private openCustomizer(i: number): void {
    const g = this.game;
    let t = getBattleTeams(g.save)[i];
    if (!t) {
      g.audio.sfx('bump');
      this.flash('さきに レンタル取込 か 手持ち登録 で チームを作ってね。');
      return;
    }
    if (!isCustomBattleTeam(t)) {
      const converted = convertTeamToCustomCopy(g.save, i);
      if (!converted) {
        g.audio.sfx('bump');
        this.flash('いなくなった モンスターが いるため 改変コピーを 作れません。');
        return;
      }
      t = converted;
      this.persist();
    }
    const working = t.customMonsters!.map((m) => structuredClone(m));
    const snapshot = t;
    g.audio.sfx('confirm');
    g.scenes.push(new TrainingDeskScene(g, () => {
      this.flash(`「${snapshot.name}」の 改変内容を ほぞんした！`);
    }, {
      teamName: snapshot.name,
      monsters: working,
      onSave: (edited) => {
        saveBattleTeam(g.save, i, {
          ...snapshot,
          format: 'ranked',
          members: edited.map((m) => m.uid),
          customMonsters: edited,
        });
        this.persist();
      },
    }));
  }

  private actOnSlot(i: number): void {
    const g = this.game;
    const teams = getBattleTeams(g.save);
    const t = teams[i];
    if (this.mode === 'pick' && this.opts.rankedPick) {
      if (!t) { g.audio.sfx('bump'); this.flash('この わくには チームが とうろくされて いません。'); return; }
      const res = resolveRankedBattleTeam(g.save, t, this.opts.rules);
      if (!res.ready) {
        g.audio.sfx('bump');
        this.flash(res.reason ?? 'いまの ルールに あわない チームです。');
        return;
      }
      this.close(res.roster);
      return;
    }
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
    // 管理モード: カスタムチームならそのまま改変画面へ、空枠で手持ち不足ならレンタル取込へ案内
    if (t && isCustomBattleTeam(t)) {
      this.openCustomizer(i);
      return;
    }
    const fmt: BattleTeamFormat = t ? t.format : 'ranked';
    const saved = saveCurrentPartyAsTeam(g.save, i, fmt, t?.name);
    if (!saved) {
      if (!t) {
        this.pickingRental = true;
        g.audio.sfx('confirm');
        return;
      }
      g.audio.sfx('bump');
      this.flash(`てもちが ${fmt === 'double' ? 4 : 3}ひき いじょう ひつようです。`);
      return;
    }
    this.persist();
    g.audio.sfx('confirm');
    this.flash(`${saved.name}（${saved.members.length}ひき）を ほぞんした！`);
  }

  private saveFormat(i: number, format: BattleTeamFormat): void {
    const g = this.game;
    const prev = getBattleTeams(g.save)[i];
    const saved = saveCurrentPartyAsTeam(g.save, i, format, prev?.name);
    if (!saved) {
      g.audio.sfx('bump');
      this.flash(`てもちが ${format === 'double' ? 4 : 3}ひき いじょう ひつようです。`);
      return;
    }
    this.persist();
    g.audio.sfx('confirm');
    this.flash(`チーム${i + 1}（${BATTLE_TEAM_FORMAT_NAME[format]}・${saved.members.length}ひき）を ほぞんした！`);
  }

  private renameSlot(i: number): void {
    const g = this.game;
    const t = getBattleTeams(g.save)[i];
    if (!t) { g.audio.sfx('bump'); return; }
    g.audio.sfx('confirm');
    g.scenes.push(new NameInputScene(g, `わく${i + 1} の チームめい`, t.name, 14, (nextName) => {
      const trimmed = nextName.trim();
      if (!trimmed) return;
      saveBattleTeam(g.save, i, { ...t, name: trimmed });
      this.persist();
      this.flash(`なまえを「${trimmed}」に へんこう！`);
    }));
  }

  private removeSlot(i: number): void {
    const g = this.game;
    if (!getBattleTeams(g.save)[i]) { g.audio.sfx('bump'); return; }
    deleteBattleTeam(g.save, i);
    this.persist();
    g.audio.sfx('cancel');
    this.flash(`わく ${i + 1} の チームを けしました。`);
  }

  private importRentalAt(rentalIdx: number): void {
    const g = this.game;
    const rental = RANKED_SAMPLE_PARTIES[rentalIdx];
    if (!rental) return;
    const saved = copyRentalToBattleTeam(g.save, rental, this.cursor);
    if (!saved) { g.audio.sfx('bump'); return; }
    this.persist();
    this.pickingRental = false;
    g.audio.sfx('sparkle');
    this.flash(`「${saved.name}」を わく${this.cursor + 1}へ コピー！『改変』で編集OK`);
  }

  private updateRentalPicker(): void {
    const g = this.game;
    const inp = g.input;
    const list = RANKED_SAMPLE_PARTIES;
    const n = list.length;
    const vis = 6;
    if (inp.pressed('b')) {
      this.pickingRental = false;
      g.audio.sfx('cancel');
      return;
    }
    const prev = this.rentalCursor;
    if (inp.repeat('down')) this.rentalCursor = (this.rentalCursor + 1) % n;
    if (inp.repeat('up')) this.rentalCursor = (this.rentalCursor + n - 1) % n;
    if (inp.repeat('right')) this.rentalCursor = Math.min(n - 1, this.rentalCursor + vis);
    if (inp.repeat('left')) this.rentalCursor = Math.max(0, this.rentalCursor - vis);
    if (prev !== this.rentalCursor) g.audio.sfx('cursor');
    this.rentalScroll.setRows(n, vis);
    if (prev !== this.rentalCursor) {
      if (this.rentalCursor < this.rentalScroll.index) this.rentalScroll.index = this.rentalCursor;
      if (this.rentalCursor >= this.rentalScroll.index + vis) this.rentalScroll.index = this.rentalCursor - vis + 1;
    }
    if (inp.pressed('a')) {
      this.importRentalAt(this.rentalCursor);
      return;
    }
    g.hits.add('bt:rp:bg', { x: 0, y: 0, w: W, h: H });
    const top = this.rentalScroll.index;
    g.hits.add('bt:rp:list', { x: 14, y: 42, w: W - 28, h: vis * RENTAL_ROW_H }, {
      drag: (d) => this.rentalScroll.drag(d),
    });
    for (let k = 0; k < vis && top + k < n; k++) {
      const idx = top + k;
      g.hits.add(`bt:rp:${k}`, { x: 18, y: 42 + k * RENTAL_ROW_H, w: W - 36, h: RENTAL_ROW_H }, {
        tap: () => {
          if (this.rentalCursor === idx) this.importRentalAt(idx);
          else { this.rentalCursor = idx; g.audio.sfx('cursor'); }
        },
        drag: (d) => this.rentalScroll.drag(d),
      });
    }
    g.hits.add('bt:rp:copy', { x: W - 244, y: 304, w: 126, h: 36 }, { tap: () => this.importRentalAt(this.rentalCursor) });
    g.hits.add('bt:rp:back', { x: W - 112, y: 304, w: 96, h: 36 }, {
      tap: () => { this.pickingRental = false; g.audio.sfx('cancel'); },
    });
    g.hits.dispatch(inp);
    this.rentalScroll.update();
  }

  update(): void {
    if (this.noteTimer > 0) this.noteTimer--;
    if (this.pickingRental) {
      this.updateRentalPicker();
      return;
    }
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
      g.hits.add('bt:rental', { x: 14, y: 304, w: 108, h: 36 }, {
        tap: () => { this.pickingRental = true; g.audio.sfx('confirm'); },
      });
      g.hits.add('bt:edit', { x: 126, y: 304, w: 68, h: 36 }, { tap: () => this.openCustomizer(this.cursor) });
      g.hits.add('bt:save6', { x: 198, y: 304, w: 62, h: 36 }, { tap: () => this.saveFormat(this.cursor, 'ranked') });
      g.hits.add('bt:save3', { x: 264, y: 304, w: 58, h: 36 }, { tap: () => this.saveFormat(this.cursor, 'single') });
      g.hits.add('bt:save4', { x: 326, y: 304, w: 58, h: 36 }, { tap: () => this.saveFormat(this.cursor, 'double') });
      g.hits.add('bt:name', { x: 388, y: 304, w: 72, h: 36 }, { tap: () => this.renameSlot(this.cursor) });
      g.hits.add('bt:del', { x: 464, y: 304, w: 68, h: 36 }, { tap: () => this.removeSlot(this.cursor) });
      g.hits.add('bt:back', { x: 536, y: 304, w: 90, h: 36 }, { tap: () => this.close(null) });
    } else {
      g.hits.add('bt:pick', { x: W - 232, y: 304, w: 106, h: 36 }, { tap: () => this.actOnSlot(this.cursor) });
      g.hits.add('bt:back', { x: W - 120, y: 304, w: 102, h: 36 }, { tap: () => this.close(null) });
    }
    g.hits.dispatch(inp);
  }

  private renderRentalPicker(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    drawMenuBg(ctx, g.frame, '#6c88c4', '#d6e2f8');
    drawWindow(ctx, 8, 6, W - 16, 28);
    f.drawCenter(ctx, `レンタル構築を わく${this.cursor + 1} へコピー保存（全 ${RANKED_SAMPLE_PARTIES.length} 構築）`, W / 2, 12, UI.accent, UI.shadow);

    drawWindow(ctx, 8, 38, W - 16, 214);
    const vis = 6;
    const top = this.rentalScroll.index;
    for (let k = 0; k < vis && top + k < RANKED_SAMPLE_PARTIES.length; k++) {
      const idx = top + k;
      const t = RANKED_SAMPLE_PARTIES[idx];
      const y = 42 + k * RENTAL_ROW_H;
      if (idx === this.rentalCursor) {
        fillRound(ctx, 16, y, W - 32, RENTAL_ROW_H - 2, '#d8b050', 2);
        fillRound(ctx, 18, y + 2, W - 36, RENTAL_ROW_H - 6, '#fff8dc', 1);
        drawCursor(ctx, 22, y + 8);
      }
      f.draw(ctx, `${idx + 1}. ${t.archetype}`, 40, y + 7, UI.text, UI.shadow);
      f.drawRight(ctx, `R${t.rating}`, W - 26, y + 7, '#6840b8');
    }

    const cur = RANKED_SAMPLE_PARTIES[this.rentalCursor];
    drawWindow(ctx, 8, 254, W - 16, 36);
    if (cur) {
      const names = cur.team.map((m) => SPECIES[m.species]?.name ?? m.species).join('・');
      f.draw(ctx, `構成: ${names}`, 18, 263, UI.text, UI.shadow);
    }

    drawWindow(ctx, BT_BOTTOM.x, BT_BOTTOM.y, BT_BOTTOM.w, BT_BOTTOM.h);
    const concept = cur?.concept ?? '選んだレンタル構築をコピーして、技・道具・特性・努力値・種族を自由に改変できます！';
    f.draw(ctx, concept.slice(0, 30), 18, 304, UI.text, UI.shadow);
    if (concept.length > 30) f.draw(ctx, concept.slice(30, 62), 18, 324, UI.dim);
    drawButton(ctx, f, 'コピー保存', { x: W - 244, y: 304, w: 126, h: 36 }, true);
    drawButton(ctx, f, 'もどる', { x: W - 112, y: 304, w: 96, h: 36 }, false);
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.pickingRental) {
      this.renderRentalPicker(ctx);
      return;
    }
    const g = this.game;
    const f = g.font;
    drawMenuBg(ctx, g.frame, '#88a8d8', '#d8e4f4');
    const title = this.mode === 'pick'
      ? (this.opts.rankedPick
        ? 'バトルチーム よびだし（ランク 6→3・カスタム／ボックス OK）'
        : `バトルチーム よびだし（${FORMAT_NAME[this.opts.rules?.format ?? 'single']}・ボックスからも OK）`)
      : 'バトルチーム かんり（レンタルコピー＆改変／さいだい 8 チーム）';
    drawWindow(ctx, 8, 6, W - 16, 28);
    f.drawCenter(ctx, title, W / 2, 12, UI.accent, UI.shadow);

    const teams = getBattleTeams(g.save);
    for (let i = 0; i < BATTLE_TEAM_SLOTS; i++) {
      const r = slotRect(i);
      const t: BattleTeam | null = teams[i];
      const sel = i === this.cursor;
      const disabled = t && this.mode === 'pick'
        ? (this.opts.rankedPick
          ? !resolveRankedBattleTeam(g.save, t, this.opts.rules).ready
          : (!!this.opts.rules && !resolveBattleTeam(g.save, t, this.opts.rules).ready))
        : false;
      fillRound(ctx, r.x, r.y, r.w, r.h, sel ? '#d8b050' : UI.frameOuter, 2);
      fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, disabled ? '#e2e4ec' : sel ? '#fff8dc' : UI.fill, 1);
      if (sel) drawCursor(ctx, r.x + 6, r.y + 8);
      if (!t) {
        f.draw(ctx, `${i + 1}. （あきわく）`, r.x + 24, r.y + 18, UI.dim);
        continue;
      }
      const isCustom = isCustomBattleTeam(t);
      f.draw(ctx, `${i + 1}. ${t.name.slice(0, 12)}`, r.x + 24, r.y + 5, disabled ? UI.dim : UI.text, UI.shadow);
      const fmtLabel = isCustom ? '改変6体' : BATTLE_TEAM_FORMAT_NAME[t.format];
      const fmtColor = isCustom ? '#207858' : t.format === 'ranked' ? '#8848c8' : UI.accent;
      f.drawRight(ctx, fmtLabel, r.x + r.w - 8, r.y + 5, fmtColor);

      const mons = teamDisplayMonsters(g.save, t);
      if (mons.length > 4 || t.format === 'ranked') {
        mons.slice(0, 6).forEach((m, k) => {
          const ix = r.x + 22 + k * 46;
          if (m) {
            drawMonIcon(ctx, m, ix + 14, r.y + 42, 28);
            if (m.item) {
              ctx.fillStyle = '#3870c0';
              ctx.fillRect(ix + 24, r.y + 39, 6, 6);
            }
          } else {
            f.draw(ctx, '×', ix + 10, r.y + 30, '#c04040');
          }
        });
      } else {
        mons.slice(0, 4).forEach((m, k) => {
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
    }

    drawWindow(ctx, BT_BOTTOM.x, BT_BOTTOM.y, BT_BOTTOM.w, BT_BOTTOM.h);
    if (this.mode === 'manage') {
      const curTeam = teams[this.cursor];
      drawButton(ctx, f, 'レンタル取込', { x: 14, y: 304, w: 108, h: 36 }, true);
      drawButton(ctx, f, '改変', { x: 126, y: 304, w: 68, h: 36 }, !!curTeam);
      drawButton(ctx, f, '6体', { x: 198, y: 304, w: 62, h: 36 }, false);
      drawButton(ctx, f, '3体', { x: 264, y: 304, w: 58, h: 36 }, false);
      drawButton(ctx, f, '4体', { x: 326, y: 304, w: 58, h: 36 }, false);
      drawButton(ctx, f, 'なまえ', { x: 388, y: 304, w: 72, h: 36 }, false);
      drawButton(ctx, f, 'けす', { x: 464, y: 304, w: 68, h: 36 }, false);
      drawButton(ctx, f, 'もどる', { x: 536, y: 304, w: 90, h: 36 }, false);
    } else {
      const msg = this.noteTimer > 0 && this.note ? this.note : 'チームを えらぶと ボックス個体や 改変チームで そのまま しゅつじょう！';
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
