/**
 * セーブの 安心のための 小さな しくみ。
 *  - じどう レポート: いこいのいえなどで 回復したあと（イベントが おわってから）レポートを かく（設定で 切れる）
 *  - 書き出しの おすすめ: バッジを もらったあと、その日に まだ 書き出していなければ「ファイル」に ひかえを のこすよう すすめる。
 *    同じ日には 1 回だけ（もう 書き出した日は 出さない）。書き出しは スタートメニューと 同じ exportSave。
 */
import type { Game } from '../engine/scene';
import { exportSave, lastExportDay, localDay, writeSave } from '../save/save';
import { showDialog } from './dom';

const REMIND_KEY = 'samplegame.exportReminder';

function lastRemindDay(): string | null {
  try { return localStorage.getItem(REMIND_KEY); } catch { return null; }
}

/** きょう すすめるか（きょう 書き出した・きょう もう すすめた なら すすめない） */
export function shouldRemindExport(today: string, lastExport: string | null, lastRemind: string | null): boolean {
  return lastExport !== today && lastRemind !== today;
}

/** バッジの あと: 書き出しを すすめる（1 日 1 回まで。いまの スロットを 書いてから 書き出す） */
export function remindExport(game: Pick<Game, 'save' | 'slot'>, now = new Date()): boolean {
  // 自動で動かしている ブラウザ（通しプレイの道具など）では 出さない
  if (typeof navigator !== 'undefined' && navigator.webdriver) return false;
  const today = localDay(now);
  if (!shouldRemindExport(today, lastExportDay(), lastRemindDay())) return false;
  try { localStorage.setItem(REMIND_KEY, today); } catch { /* 書けなくても すすめる */ }
  void showDialog('ひかえを のこしませんか？',
    'バッジ ゲット おめでとう！ iPad の Safari は、しばらく開かないサイトのデータを消すことがあります。「書き出す」で「ファイル」アプリに ひかえを のこしておくと安心です。', [
      { label: '書き出す', primary: true, onClick: () => { void writeSave(game.save, game.slot); exportSave(game.save, game.slot); } },
      { label: 'あとで' },
    ]);
  return true;
}

/** 回復の あと: じどうで レポートを かく（設定が「かく」のとき） */
export async function autosave(game: Game): Promise<void> {
  if (game.save.settings.autosave === false) return;
  try {
    await writeSave(game.save, game.slot);
    game.toast('じどうで レポートを かいた');
  } catch {
    game.toast('レポートが かけなかった……');
  }
}
