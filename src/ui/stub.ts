/** まだ作っていない画面の仮置き（「じゅんびちゅう」と出して閉じる）。メニューが揃ったら消す */
import { Scene, type Game } from '../engine/scene';
import { MessageBox } from './message';

export class StubScene extends Scene {
  private box: MessageBox;
  constructor(game: Game, name: string, private onDone: () => void) {
    super(game);
    this.overlay = true;
    this.box = new MessageBox(game);
    this.box.show(`（${name}は じゅんびちゅう です）`);
  }
  update(): void {
    this.box.update();
    if (this.box.done) { this.game.scenes.pop(); this.onDone(); }
  }
  render(ctx: CanvasRenderingContext2D): void { this.box.render(ctx); }
}
