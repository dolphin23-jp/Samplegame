/**
 * 依頼（docs/v2/FEATURES.md §6）を ゲームに つなぐ ところ: 地方の 表を 引く・すすみ具合を たしかめて 通知する・
 * 頼む 人／とどけ先／依頼板に 話したときの 会話（ScriptCtx の 命令だけで 書く）。
 * しくみ（条件・ようすの うつりかわり）は game/quests.ts、画面（いらいの きろく・依頼板）は ui/quests.ts。
 */
import type { Game } from '../engine/scene';
import { ITEMS } from '../data/items';
import {
  advanceQuests, completeTalk, currentGoals, currentStep, giverQuest, type GoalDef, type QuestDef, questEnv, type QuestEvent,
  questMark, questStatus, showToQuest, talkStepAt,
} from '../game/quests';
import type { FieldScene } from '../overworld/field';
import { recordVisit } from '../game/explore';
import { showToast } from '../ui/toast';
import { QuestBoardScene, type BoardPick } from '../ui/quests';
import { CAMPAIGNS } from '../world';
import type { Script, ScriptCtx } from '../world/types';

/** いま あそんでいる 地方の 依頼の 表 */
export function campaignQuests(game: Game): QuestDef[] {
  return CAMPAIGNS[game.save.campaign]?.quests ?? [];
}

export function questById(game: Game, id: string): QuestDef | undefined {
  return campaignQuests(game).find((q) => q.id === id);
}

/** いまの つぎの 目あて（組の ときは いくつか） */
export function goalsNow(game: Game): GoalDef[] {
  return currentGoals(CAMPAIGNS[game.save.campaign]?.goals ?? [], questEnv(game.save));
}

/** 目あての 文（{player} {rival} を 名前に） */
export function goalText(game: Game, g: GoalDef): string {
  return g.text.replace(/\{player\}/g, game.save.name).replace(/\{rival\}/g, game.save.rival);
}

// ------------------------------------------------------------ すすみ具合と 通知
/** 段が おわった ときの イベント（フィールドが ひまに なってから 順に うごかす） */
const pending: Script[] = [];

/** できごとを 画面の 上に 知らせる（まとめて 1 つ。おわった ものを 先に） */
export function notifyQuests(events: readonly QuestEvent[]): void {
  for (const e of events) {
    const st = e.kind === 'step' ? e.quest.steps[e.step] : null;
    if (st?.onDone) pending.push(st.onDone);
  }
  const done = events.filter((e) => e.kind === 'done');
  if (done.length) {
    const q = done[done.length - 1].quest;
    // 物語の 依頼は 台本で ほうこく する（その場で おわる ことも ある）ので「ほうこく しよう」は 出さない
    showToast(q.story ? `いらい「${q.title}」 …… おわった！` : `いらい「${q.title}」 …… おわった！\n${q.giver.name}に ほうこく しよう`, 200);
    return;
  }
  const step = events.filter((e) => e.kind === 'step');
  if (step.length) {
    const e = step[step.length - 1];
    showToast(`いらい「${e.quest.title}」 …… すすんだ！`);
  }
}

/** 受けている 依頼を ぜんぶ たしかめて、すすんだら 知らせる（フラグ・道具・つかまえた・マップ・勝負の あと） */
export function checkQuests(game: Game): QuestEvent[] {
  const defs = campaignQuests(game);
  if (!defs.length || !game.save.quests) return [];
  const ev = advanceQuests(defs, questEnv(game.save));
  if (ev.length) notifyQuests(ev);
  return ev;
}

/** マップに 入った: 踏破に のせて、依頼を たしかめる */
export function questMapEnter(game: Game, mapId: string): void {
  recordVisit(game.save, mapId);
  checkQuests(game);
}

/** たまった 段の イベントを うごかす（フィールドが ひまな とき） */
export function flushQuestScripts(field: FieldScene): void {
  if (!pending.length || field.runner.running || field.busy) return;
  const list = pending.splice(0);
  void field.runner.run(async (s) => { for (const f of list) await f(s); });
}

/** 頭の 上の しるし（せっていで 消せる） */
export function questMarkFor(game: Game, map: string, who: { npc?: string; board?: string }): 'new' | 'report' | null {
  if (game.save.settings.questMarks === false) return null;
  const defs = campaignQuests(game);
  if (!defs.length) return null;
  return questMark(defs, questEnv(game.save), map, who);
}

// ------------------------------------------------------------ 話しかけた とき
const DEFAULT = {
  decline: 'そっか……。 きが むいたら また きてね。',
  accept: 'ありがとう！ たのんだよ。',
  thanks: ['ありがとう！ ほんとに たすかったよ。', 'これは おれいだよ。 うけとって。'],
};

/** その 人に 話すと 依頼の 話が ある とき、その イベント（なければ null。ふだんの 話に まかせる） */
export function npcQuestScript(game: Game, map: string, npc: string | undefined): Script | null {
  if (!npc) return null;
  const defs = campaignQuests(game);
  if (!defs.length) return null;
  const env = questEnv(game.save);
  const deliver = talkStepAt(defs, env, map, npc);
  if (deliver) return (s) => talkFlow(s, game, deliver);
  const def = giverQuest(defs, env, map, npc);
  if (def) return (s) => giverFlow(s, game, def);
  return null;
}

/** 頼んだ 人との 会話（受ける・見せる・ようすを きく・ほうこく） */
async function giverFlow(s: ScriptCtx, game: Game, def: QuestDef): Promise<void> {
  const name = def.giver.name;
  const L = def.lines ?? {};
  const st = questStatus(def, questEnv(game.save));
  if (st === 'available') {
    for (const l of L.offer ?? [def.summary]) await s.say(l, name);
    if (!(await s.yesno(`いらい「${def.title}」を\nひきうけますか？`))) { await s.say(L.decline ?? DEFAULT.decline, name); return; }
    await s.questStart(def.id);
    await s.say(L.accept ?? DEFAULT.accept, name);
    // 見せる 依頼で もう 手持ちに あう 子が いれば、そのまま 見せられる
    if (currentStep(def, questEnv(game.save))?.done?.show) await showFlow(s, game, def, true);
    else if (questStatus(def, questEnv(game.save)) === 'done') await claimFlow(s, def);
    return;
  }
  if (st === 'active') {
    const step = currentStep(def, questEnv(game.save));
    if (step?.done?.show) { await showFlow(s, game, def, false); return; }
    await s.say(L.remind ?? `${step?.text ?? ''}\n…… よろしくね。`, name);
    return;
  }
  if (st === 'done') await claimFlow(s, def);
}

/** 見せる 段: 手持ちから 1 匹 えらんで 見せる。あえば すすめて、おわれば その場で ほうこく */
async function showFlow(s: ScriptCtx, game: Game, def: QuestDef, justAccepted: boolean): Promise<void> {
  const name = def.giver.name;
  const step = currentStep(def, questEnv(game.save));
  if (!step) return;
  if (!justAccepted) await s.say(def.lines?.remind ?? `${step.text}\n…… みせて くれる？`, name);
  if (!(await s.yesno(justAccepted ? 'いま モンスターを みせますか？' : 'モンスターを みせますか？'))) return;
  const i = await s.pickMon('どの モンスターを みせる？');
  if (i < 0) return;
  const m = game.save.party[i];
  const ev = m && !m.egg ? showToQuest(def, questEnv(game.save), m) : null;
  if (!ev) { await s.say('うーん……。 その こじゃ ないみたい。', name); return; }
  // その場で ほうこく するので 「ほうこく しよう」の 通知は 出さない
  notifyQuests(ev.filter((e) => e.kind !== 'done'));
  if (questStatus(def, questEnv(game.save)) === 'done') await claimFlow(s, def);
}

/** ほうこく: お礼の ことばと ごほうび */
async function claimFlow(s: ScriptCtx, def: QuestDef): Promise<void> {
  const name = def.giver.board ? undefined : def.giver.name;
  for (const l of def.lines?.thanks ?? (def.giver.board ? [] : DEFAULT.thanks)) await s.say(l, name);
  await s.questClaim(def.id);
}

/** とどけ先の 人に 話した: 道具を わたして 段を すすめる */
async function talkFlow(s: ScriptCtx, game: Game, def: QuestDef): Promise<void> {
  const env = questEnv(game.save);
  const t = currentStep(def, env)?.talk;
  if (!t) return;
  if (t.take && !s.has(t.take[0])) {
    await s.say(`${ITEMS[t.take[0]]?.name ?? t.take[0]}を もっていない……。`);
    return;
  }
  for (const l of t.lines) await s.say(l, t.name);
  if (t.take) {
    s.sfx('confirm');
    await s.say(`{player}は ${ITEMS[t.take[0]]?.name ?? t.take[0]}を わたした。`);
  }
  const ev = completeTalk(def, env);
  if (ev) notifyQuests(ev);
}

// ------------------------------------------------------------ 依頼板
/** 依頼板を 調べた: 一覧の 画面で えらんで、受ける・ほうこく（見せる）する。とじるまで くりかえす */
export function boardScript(game: Game, board: string): Script {
  return async (s) => {
    for (let guard = 0; guard < 50; guard++) {
      const pick = await s.ext<BoardPick | null>(({ game: g }) => new Promise((done) => {
        g.scenes.push(new QuestBoardScene(g, board, campaignQuests(game), done));
      }));
      if (!pick) return;
      const def = questById(game, pick.id);
      if (!def) return;
      if (pick.action === 'accept') {
        await s.questStart(def.id);
      } else if (pick.action === 'show') {
        await showFlow(s, game, def, true);
      } else if (pick.action === 'report') {
        await claimFlow(s, def);
      }
    }
  };
}
