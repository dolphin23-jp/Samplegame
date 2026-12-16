/**
 * オールスターとうぎじょう（PWT）の トーナメント表画面。
 * 8 人ノックアウト（準々決勝→準決勝→決勝）の進み具合と、次戦相手の戦術ヒントを表示する。
 */
import { CUPS_BY_ID } from '../data/tournament';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { FORMAT_NAME } from '../game/facility';
import { currentOpponent, ROUND_NAMES, type BracketSlot, type TournamentBracket } from '../game/tournament';
import { drawButton, drawMenuBg, fillRound } from './summary';
import { drawWindow, UI } from './window';

function slotLabel(s: BracketSlot | null, playerName: string): string {
  if (!s) return '？？？';
  return s === 'player' ? playerName : s.name;
}

export class TournamentBracketScene extends Scene {
  private t = 0;

  constructor(
    game: Game,
    private bracket: TournamentBracket,
    private onDecision: (fight: boolean) => void,
  ) {
    super(game);
  }

  private decide(fight: boolean): void {
    this.game.audio.sfx(fight ? 'confirm' : 'cancel');
    this.game.scenes.pop();
    this.onDecision(fight);
  }

  update(): void {
    this.t++;
    const g = this.game;
    const inp = g.input;
    const foe = currentOpponent(this.bracket);
    if (this.t > 8) {
      if (inp.pressed('a') || inp.pressed('start')) { this.decide(!!foe); return; }
      if (inp.pressed('b')) { this.decide(false); return; }
    }
    g.hits.add('pwt:bg', { x: 0, y: 0, w: W, h: H });
    if (foe) {
      g.hits.add('pwt:fight', { x: W - 234, y: 304, w: 108, h: 36 }, { tap: () => this.decide(true) });
      g.hits.add('pwt:quit', { x: W - 120, y: 304, w: 104, h: 36 }, { tap: () => this.decide(false) });
    } else {
      g.hits.add('pwt:ok', { x: W - 130, y: 304, w: 114, h: 36 }, { tap: () => this.decide(false) });
    }
    g.hits.dispatch(inp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const g = this.game;
    const f = g.font;
    const br = this.bracket;
    const cup = CUPS_BY_ID[br.cup];
    const pName = g.save.name || 'あなた';
    drawMenuBg(ctx, g.frame, '#7088c8', '#d4def4');

    // 上部タイトル
    drawWindow(ctx, 8, 6, W - 16, 32);
    const rText = br.round < 3 ? ROUND_NAMES[br.round as 0 | 1 | 2] : br.champion === 'player' ? 'ゆうしょう！' : 'たいかい しゅうりょう';
    f.drawCenter(ctx, `${cup.name}（${FORMAT_NAME[br.format]}） ─ ${rText}`, W / 2, 14, UI.accent, UI.shadow);

    // トーナメント表本体
    drawWindow(ctx, 8, 42, W - 16, 206);
    const drawBox = (x: number, y: number, w: number, slot: BracketSlot | null, highlight = false) => {
      const isMe = slot === 'player';
      fillRound(ctx, x, y, w, 20, highlight ? '#d89830' : isMe ? '#4878c8' : UI.frameInner, 1);
      fillRound(ctx, x + 1, y + 1, w - 2, 18, isMe ? '#e4f0ff' : highlight ? '#fff4d4' : UI.fill, 1);
      f.drawCenter(ctx, slotLabel(slot, pName), x + w / 2, y + 2, isMe ? UI.accent : slot ? UI.text : UI.dim);
    };

    const foe = currentOpponent(br);
    // 左山（entrants 0..3 → semis 0,1 → finals 0）
    const leftY = [54, 82, 152, 180];
    for (let i = 0; i < 4; i++) {
      const s = br.entrants[i];
      drawBox(20, leftY[i], 100, s, !!foe && s === foe);
    }
    drawBox(142, 68, 96, br.semis[0], false);
    drawBox(142, 166, 96, br.semis[1], !!foe && br.semis[1] === foe);
    drawBox(256, 117, 108, br.finals[0], false);

    // 右山（entrants 4..7 → semis 2,3 → finals 1）
    for (let i = 0; i < 4; i++) {
      const s = br.entrants[4 + i];
      drawBox(W - 120, leftY[i], 100, s, false);
    }
    drawBox(W - 238, 68, 96, br.semis[2], false);
    drawBox(W - 238, 166, 96, br.semis[3], false);
    drawBox(W - 364, 117, 108, br.finals[1], !!foe && br.finals[1] === foe);

    // 優勝枠（中央上）
    if (br.champion) {
      drawBox(W / 2 - 64, 54, 128, br.champion, true);
      f.drawCenter(ctx, '★ ゆうしょう ★', W / 2, 78, '#c88010', UI.shadow);
    } else {
      f.drawCenter(ctx, 'VS', W / 2, 119, UI.accent, UI.shadow);
    }

    // 下部: 次戦相手スカウト情報＋ボタン
    drawWindow(ctx, 8, 252, W - 16, 100);
    if (foe) {
      f.draw(ctx, `つぎの あいて: ${foe.cls} ${foe.name}`, 20, 264, UI.accent, UI.shadow);
      f.draw(ctx, `せんじゅつ: ${foe.hint}`, 20, 288, UI.text, UI.shadow);
      f.draw(ctx, `「${foe.quote}」`, 20, 314, UI.dim);
      drawButton(ctx, f, 'たたかう', { x: W - 234, y: 304, w: 108, h: 36 }, true);
      drawButton(ctx, f, 'リタイア', { x: W - 120, y: 304, w: 104, h: 36 }, false);
    } else if (br.champion === 'player') {
      f.draw(ctx, `${cup.name} ゆうしょう おめでとう！`, 20, 272, UI.accent, UI.shadow);
      f.draw(ctx, `ほうしゅう ${cup.bpReward}BP と しゅぞくリボンを かくとく！`, 20, 300, UI.text, UI.shadow);
      drawButton(ctx, f, 'もどる', { x: W - 130, y: 304, w: 114, h: 36 }, true);
    } else {
      f.draw(ctx, 'ざんねん！ ここで はいたい してしまった……', 20, 278, UI.text, UI.shadow);
      f.draw(ctx, 'つぎこそ ゆうしょうを めざそう！', 20, 304, UI.dim);
      drawButton(ctx, f, 'もどる', { x: W - 130, y: 304, w: 114, h: 36 }, true);
    }
  }
}
