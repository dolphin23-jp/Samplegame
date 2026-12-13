/**
 * バトルの ターンの あいだの 流れ（コマンドの 入力 いがい）:
 * たおれた・とんぼ返りの あとの 交代先えらび、入れかえ戦の 問い、戦闘の おわり（つかまえた モンスターの 名前・
 * ボックス送り → 暗転 → 進化の 確認 → 呼んだ側へ 結果を かえす）。
 */
import { displayName, evolutionTarget, isFainted, speciesOf } from '../game/monster';
import { giveMonster, hasItem } from '../game/state';
import { EvolutionScene } from '../scenes/evolution';
import { ChoiceScene } from '../ui/choice';
import { NameInputScene, PartyScene } from '../ui/menus';
import type { BattleScene } from './battleScene';
import type { BattleResult } from './engine/state';
import { bumpResearch } from '../game/research';
import { chainCatch } from '../game/chain';

/** 交代先を えらぶ（たおれた あと。pivot は とんぼ返り系の あと） */
export function chooseSwitch(s: BattleScene, pivot: boolean): void {
  s.mode = 'wait';
  const b = s.b;
  const save = s.game.save;
  s.game.scenes.push(new PartyScene(s.game, {
    mode: 'battle',
    prompt: pivot ? 'こうたいする モンスターを えらんでください' : 'つぎの モンスターを えらんでください',
    active: (s.double ? b.sides[0].slots[b.switchSlot]?.index : b.player?.index) ?? -1,
    skip: s.double ? b.onField(0) : undefined,
    canCancel: false,
    check: (i) => {
      const m = save.party[i];
      if (!m) return 'えらべません';
      if (isFainted(m)) return `${displayName(m)}は たたかえる じょうたいでは ない！`;
      if (!b.canSwitchTo(i)) return `${displayName(m)}は もう でている！`;
      return null;
    },
    onPick: (i) => {
      if (i < 0 || !b.canSwitchTo(i)) { chooseSwitch(s, pivot); return; }
      s.play(b.submitSwitch(i));
    },
  }));
}

/** 入れかえ戦: 相手が 次を 出す前に、こちらも 入れかえるか きく */
export function askShift(s: BattleScene): void {
  s.mode = 'wait';
  const b = s.b;
  const save = s.game.save;
  s.game.scenes.push(new ChoiceScene(s.game, `${save.name}も モンスターを いれかえますか？`, ['いれかえる', 'そのまま'], (c) => {
    if (c !== 0) { s.play(b.submitShift(null)); return; }
    s.game.scenes.push(new PartyScene(s.game, {
      mode: 'battle',
      prompt: 'いれかえる モンスターを えらんでください',
      active: b.player.index,
      check: (i) => {
        const m = save.party[i];
        if (!m || isFainted(m)) return m ? `${displayName(m)}は たたかえる じょうたいでは ない！` : 'えらべません';
        if (!b.canSwitchTo(i)) return `${displayName(m)}は もう でている！`;
        return null;
      },
      onPick: (i) => s.play(b.submitShift(i >= 0 ? i : null)),
    }));
  }, false));
}

// ------------------------------------------------------------ 終わり
export function finish(s: BattleScene): void {
  if (s.done) return;
  s.done = true;
  s.mode = 'steps';
  const r = s.b.result ?? 'run';
  const save = s.game.save;
  if (r === 'run') s.game.audio.sfx('run');
  if (r === 'caught' && s.b.caughtMon) {
    const m = s.b.caughtMon;
    const sp = speciesOf(m);
    const isNew = !save.caught.includes(m.species);
    // 図鑑の 調査と 色ちがいの 連鎖（つかまえた。連鎖は ミハテの 旅だけ。docs/v2/FEATURES.md §8・§9）
    bumpResearch(save, m.species, 'caught');
    if (save.campaign === 'mihate' && !s.setup.symbol && !s.setup.legend) chainCatch(save, m.species);
    if (isNew && hasItem(save, 'dex')) s.queue(s.say(`${sp.name}の データが あたらしく\nずかんに とうろくされた！`, 60));
    s.queue(s.sceneStep((done) => new ChoiceScene(s.game, `つかまえた ${sp.name}に\nニックネームを つけますか？`, ['はい', 'いいえ'], (c) => {
      if (c !== 0) { done(); return; }
      s.game.scenes.push(new NameInputScene(s.game, `${sp.name}の ニックネームは？`, sp.name, 6, (name) => {
        if (name && name !== sp.name) m.nickname = name;
        done();
      }));
    }, false)));
    s.queue(s.call(() => {
      m.status = m.status === 'tox' ? 'psn' : m.status;
      const where = giveMonster(save, m);
      if (where?.where === 'box') s.queue(s.say(`${displayName(m)}は ボックス ${(where.box ?? 0) + 1}に おくられた！`, 70));
      s.queue(s.call(() => closeOut(s, r)));
    }));
    return;
  }
  s.queue(s.wait(20), s.call(() => closeOut(s, r)));
}

function closeOut(s: BattleScene, r: BattleResult): void {
  s.queue(
    s.call(() => { s.game.audio.stopJingle(0.4); s.game.audio.stopBgm(0.4); }),
    () => { s.fade = Math.min(1, s.fade + 0.05); return s.fade >= 1; },
    s.call(() => {
      s.game.scenes.pop();
      void evolveAfter(s, r).then(() => s.onEnd(r));
    }),
  );
}

/** 戦闘のあとで進化を確かめる（レベルが上がった仲間だけ） */
async function evolveAfter(s: BattleScene, r: BattleResult): Promise<void> {
  if (r === 'lose') return;
  const save = s.game.save;
  for (const m of [...save.party]) {
    if (!s.b.leveled.has(m.uid) || isFainted(m)) continue;
    const to = evolutionTarget(m, { level: true });
    if (!to) continue;
    await new Promise<void>((res) => s.game.scenes.push(new EvolutionScene(s.game, m, to, () => res())));
  }
}
