/**
 * 依頼（クエスト。docs/v2/FEATURES.md §6）と つぎの 目あて（§10）の しくみ。画面を もたない（テストで たしかめられる）。
 *
 * - 依頼の 表（QuestDef）は 地方ごと（world/index.ts の CAMPAIGNS の quests）。セーブの quests は 依頼の id → ようす。
 * - すすみ具合は 条件（Cond）を 見るだけで きめる。フラグを 立てた・道具を 手に いれた・つかまえた・マップに 入った・
 *   勝負に 勝った・依頼を 受けた たびに advanceQuests を よび、受けている 依頼の いまの 段の done を たしかめる。
 * - ようすの うつりかわり: 受けられない（locked）→ 受けられる（available）→ 受けている（active）
 *   → おわった（done: まだ ほうこく していない）→ ごほうびを もらった（claimed）。
 *   日替わり・週替わり（repeat）は ごほうびを もらった 日と ちがう 日（週）に なると また 受けられる。
 * - 時間帯・天気の 条件は、時計と 天気の しくみ（game/clock.ts など）が できるまで questHooks に 関数を わたして つかう。
 *   わたされて いない ときは 条件を みたす ことにする（とまらないように）。
 */
import { SPECIES } from '../data/species';
import type { TypeId } from '../data/types';
import type { SaveData } from '../save/save';
import type { Script } from '../world/types';
import type { TimeOfDay } from './clock';
import { isVisited } from './explore';
import type { Monster } from './monster';
import { addItem, addMoney, itemCount, removeItem } from './state';

/** 受けている（active）・おわった（done: まだ ごほうびを もらっていない）・ごほうびを もらった（claimed） */
export type QuestState = 'active' | 'done' | 'claimed';

export interface QuestSave {
  state: QuestState;
  /** いまの 段（steps の 番号） */
  step: number;
  /** 受けた 日（ごほうびを もらったら その 日）。日替わり・週替わりの くりかえしの 判定に つかう */
  day?: number;
}

/** 依頼の ようす（セーブに 無い ときも ふくめる） */
export type QuestStatus = 'locked' | 'available' | QuestState;

/** 天気の id（§3。天気の しくみが できたら そちらの 型に そろえる） */
export type WeatherId = string;

/** 「見せる」条件（頼んだ 人に 話すと 手持ちから 1 匹 えらぶ。えらんだ モンスターが あうか） */
export interface ShowCond {
  species?: string;
  type?: TypeId;
  minLevel?: number;
  /** その 時間帯に 見せる */
  time?: TimeOfDay;
}

/**
 * 条件。書いた 項目が ぜんぶ なりたつと なりたつ（何も 書かなければ いつも なりたつ）。
 * all は ぜんぶ、any は どれか 1 つ。
 */
export interface Cond {
  flag?: string;
  notFlag?: string;
  /** 証の 数が これ 以上 */
  badges?: number;
  /** この 証を もっている */
  badge?: string;
  /** 道具を この 数 以上 もっている */
  item?: [string, number];
  /** この 種族を つかまえた（図鑑） */
  caught?: string;
  /** つかまえた 種族の 数が これ 以上 */
  dex?: number;
  /** 見せる（えらんだ モンスターが あうときだけ なりたつ） */
  show?: ShowCond;
  /** この マップに 入った ことが ある */
  visited?: string;
  /** この 名所を 見つけた */
  landmark?: string;
  /** いまの 時間帯が この どれか */
  time?: TimeOfDay[];
  /** いまの 天気が この どれか */
  weather?: WeatherId[];
  /** この 依頼の ごほうびを もらった（つづきの 依頼） */
  quest?: string;
  all?: Cond[];
  any?: Cond[];
}

export type QuestKind = 'fetch' | 'catch' | 'battle' | 'deliver' | 'explore' | 'time' | 'chain' | 'show';

/** ある 人に 話すと すすむ 段（とどけもの など） */
export interface QuestTalk {
  map: string;
  npc: string;
  /** 会話の 名前の 欄 */
  name?: string;
  lines: string[];
  /** その 人に わたす 道具 */
  take?: [string, number];
}

export interface QuestStep {
  /** いらいの きろくに 出す 文 */
  text: string;
  /** この 段が おわる 条件。talk の 段は 省略できる（その 人に 話すと おわる） */
  done?: Cond;
  talk?: QuestTalk;
  /** 行く 場所（マップの id。地図・矢印に つかう）。省略は talk の マップ・done.visited・見せる 段なら 頼んだ 人の マップ */
  where?: string;
  /** この 段が おわった ときの イベント（フィールドが ひまに なってから うごく） */
  onDone?: Script;
}

export interface QuestReward {
  items?: [string, number][];
  money?: number;
  flag?: string;
  /** 調査の ポイント（§9。調査の しくみが できたら そちらで 足す） */
  research?: number;
}

export interface QuestDef {
  id: string;
  title: string;
  /** 頼む 人（マップと 人の id）。依頼板なら board に 板の id。name は 会話と きろくに 出す よびな */
  giver: { map: string; npc?: string; board?: string; name: string };
  kind: QuestKind;
  summary: string;
  /** 受けられる 条件 */
  unlock?: Cond;
  steps: QuestStep[];
  reward: QuestReward;
  repeat?: 'daily' | 'weekly';
  /** 受けた ときに あずかる 道具（とどけもの） */
  gives?: [string, number][];
  /** ほうこく するときに わたす 道具（あつめて もってくる 依頼） */
  takes?: [string, number][];
  /** 頼む 人の ことば（無ければ summary から つくる） */
  lines?: { offer?: string[]; accept?: string; decline?: string; remind?: string; thanks?: string[] };
  /**
   * 物語の 依頼（受ける・ほうこくは 台本で s.questStart・s.questClaim）。頼んだ 人の ふだんの 会話を さまたげない
   * （話しかけても 依頼の 話に ならず、頭の 上の しるしも 出さない）
   */
  story?: boolean;
}

/** 条件を しらべる ときに つかう もの */
export interface QuestEnv {
  save: SaveData;
  /** いまの 時間帯（省略は 時間帯の 条件を みたす） */
  time?: () => TimeOfDay;
  /** いまの 天気（省略は 天気の 条件を みたす） */
  weather?: () => WeatherId | null;
  /** きょうの 日の 番号（省略は 端末の 日付） */
  day?: () => number;
  /** 見せる 段で えらんだ モンスター */
  shown?: Monster;
}

/** 時計・天気の しくみから わたす 関数（つくられたら そこで 入れる。questEnv が つかう） */
export const questHooks: { time?: () => TimeOfDay; weather?: () => WeatherId | null; day?: (save: SaveData) => number } = {};

/** ゲームで つかう 条件の 道具だて（時計・天気は questHooks から） */
export function questEnv(save: SaveData): QuestEnv {
  const day = questHooks.day;
  return { save, time: questHooks.time, weather: questHooks.weather, day: day ? () => day(save) : undefined };
}

/** 端末の 日付の 番号（1970-01-01 から 何日め。その 土地の 時刻で） */
export function localDay(d: Date = new Date()): number {
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}

export function today(env: QuestEnv): number {
  return env.day ? env.day() : localDay();
}

/** 日替わりは 日、週替わりは 週の 番号 */
export function repeatKey(repeat: 'daily' | 'weekly', day: number): number {
  return repeat === 'daily' ? day : Math.floor(day / 7);
}

// ------------------------------------------------------------ 条件
export function checkCond(c: Cond | undefined, env: QuestEnv): boolean {
  if (!c) return true;
  const s = env.save;
  if (c.flag !== undefined && !s.flags[c.flag]) return false;
  if (c.notFlag !== undefined && s.flags[c.notFlag]) return false;
  if (c.badges !== undefined && s.badges.length < c.badges) return false;
  if (c.badge !== undefined && !s.badges.includes(c.badge)) return false;
  if (c.item && itemCount(s, c.item[0]) < c.item[1]) return false;
  if (c.caught !== undefined && !s.caught.includes(c.caught)) return false;
  if (c.dex !== undefined && s.caught.length < c.dex) return false;
  if (c.show && !(env.shown && showMatches(c.show, env.shown, env))) return false;
  if (c.visited !== undefined && !isVisited(s, c.visited)) return false;
  if (c.landmark !== undefined && !(s.landmarks ?? []).includes(c.landmark)) return false;
  if (c.time && env.time && !c.time.includes(env.time())) return false;
  if (c.weather && env.weather && !c.weather.includes(env.weather() ?? 'clear')) return false;
  if (c.quest !== undefined && s.quests?.[c.quest]?.state !== 'claimed') return false;
  if (c.all && !c.all.every((x) => checkCond(x, env))) return false;
  if (c.any && !c.any.some((x) => checkCond(x, env))) return false;
  return true;
}

/** 数で はかれる 条件の すすみ具合 [いま, いる 数]（図鑑の 数・道具の 数・証の 数・all の なりたった 数）。はかれなければ null */
export function condProgress(c: Cond | undefined, env: QuestEnv): [number, number] | null {
  if (!c) return null;
  const s = env.save;
  if (c.dex !== undefined) return [Math.min(c.dex, s.caught.length), c.dex];
  if (c.item) return [Math.min(c.item[1], itemCount(s, c.item[0])), c.item[1]];
  if (c.badges !== undefined) return [Math.min(c.badges, s.badges.length), c.badges];
  if (c.all && c.all.length > 1) return [c.all.filter((x) => checkCond(x, env)).length, c.all.length];
  return null;
}

/** 見せた モンスターが 条件に あうか */
export function showMatches(c: ShowCond, m: Monster, env: QuestEnv): boolean {
  if (c.species && m.species !== c.species) return false;
  if (c.type && !(SPECIES[m.species]?.types ?? []).includes(c.type)) return false;
  if (c.minLevel !== undefined && m.level < c.minLevel) return false;
  if (c.time && env.time && env.time() !== c.time) return false;
  return true;
}

// ------------------------------------------------------------ 依頼の ようす
export function questSave(env: QuestEnv, id: string): QuestSave | undefined {
  return env.save.quests?.[id];
}

export function questStatus(def: QuestDef, env: QuestEnv): QuestStatus {
  const sv = questSave(env, def.id);
  const again = sv?.state === 'claimed' && def.repeat && repeatKey(def.repeat, sv.day ?? -1e9) !== repeatKey(def.repeat, today(env));
  if (sv && !again) return sv.state;
  return checkCond(def.unlock, env) ? 'available' : 'locked';
}

/** できごと（つうちと きろく）。step は おわった 段の 番号（start・done では 0・steps の 数） */
export interface QuestEvent {
  quest: QuestDef;
  kind: 'start' | 'step' | 'done';
  step: number;
}

/** 受ける（受けられないときは 何もしない）。あずかる 道具を わたして、すでに なりたっている 段を すすめる */
export function startQuest(def: QuestDef, env: QuestEnv): QuestEvent[] {
  if (questStatus(def, env) !== 'available') return [];
  const s = env.save;
  s.quests ??= {};
  s.quests[def.id] = { state: 'active', step: 0, day: today(env) };
  for (const [id, n] of def.gives ?? []) addItem(s, id, n);
  return [{ quest: def, kind: 'start', step: 0 }, ...advanceQuest(def, env)];
}

/** 段が おわったか（talk の 段で done が 無いものは 話すまで おわらない） */
export function stepDone(st: QuestStep, env: QuestEnv): boolean {
  return st.done ? checkCond(st.done, env) : false;
}

/**
 * いまの 段から、なりたっている 段を すすめる。force なら いまの 段は 条件を 見ないで すすめる（話す 段・見せる 段）。
 * ぜんぶ おわったら done。
 */
export function advanceQuest(def: QuestDef, env: QuestEnv, force = false): QuestEvent[] {
  const sv = questSave(env, def.id);
  if (!sv || sv.state !== 'active') return [];
  const out: QuestEvent[] = [];
  while (sv.step < def.steps.length) {
    if (!force && !stepDone(def.steps[sv.step], env)) break;
    force = false;
    out.push({ quest: def, kind: 'step', step: sv.step });
    sv.step++;
  }
  if (sv.step >= def.steps.length) {
    sv.state = 'done';
    out.push({ quest: def, kind: 'done', step: def.steps.length });
  }
  return out;
}

/** 受けている 依頼を ぜんぶ たしかめる */
export function advanceQuests(defs: readonly QuestDef[], env: QuestEnv): QuestEvent[] {
  return defs.flatMap((d) => advanceQuest(d, env));
}

/**
 * 見せる 段: えらんだ モンスターが いまの 段に あえば すすめて true。
 * いまの 段が 見せる 段で ない・あわない ときは false（何も かえない）
 */
export function showToQuest(def: QuestDef, env: QuestEnv, m: Monster): QuestEvent[] | null {
  const sv = questSave(env, def.id);
  if (!sv || sv.state !== 'active') return null;
  const st = def.steps[sv.step];
  if (!st?.done?.show) return null;
  if (!checkCond(st.done, { ...env, shown: m })) return null;
  return advanceQuest(def, env, true);
}

/** いまの 段（受けていない・おわった ときは null） */
export function currentStep(def: QuestDef, env: QuestEnv): QuestStep | null {
  const sv = questSave(env, def.id);
  if (!sv || sv.state !== 'active') return null;
  return def.steps[sv.step] ?? null;
}

/** ほうこく（ごほうびを わたす）の けっか */
export type ClaimResult =
  | { ok: true; reward: QuestReward; took: [string, number][] }
  | { ok: false; reason: 'not_done' | 'missing'; missing?: [string, number][] };

/**
 * ほうこくする: おわった 依頼の ごほうびを わたす（道具・お金・フラグ。セーブに 入れる）。
 * あつめる 依頼（takes）で 道具が 足りなくなっていたら 受けている ようすに もどす。
 */
export function claimQuest(def: QuestDef, env: QuestEnv): ClaimResult {
  const s = env.save;
  const sv = questSave(env, def.id);
  if (!sv || sv.state !== 'done') return { ok: false, reason: 'not_done' };
  const takes = def.takes ?? [];
  const missing = takes.filter(([id, n]) => itemCount(s, id) < n);
  if (missing.length) {
    sv.state = 'active';
    sv.step = Math.max(0, def.steps.length - 1);
    return { ok: false, reason: 'missing', missing };
  }
  for (const [id, n] of takes) removeItem(s, id, n);
  const r = def.reward;
  for (const [id, n] of r.items ?? []) addItem(s, id, n);
  if (r.money) addMoney(s, r.money);
  if (r.flag) s.flags[r.flag] = true;
  sv.state = 'claimed';
  sv.day = today(env);
  return { ok: true, reward: r, took: takes };
}

/** 話す 段: その 人に 話すと すすむ 受けている 依頼（わたす 道具を もっていなくても かえす） */
export function talkStepAt(defs: readonly QuestDef[], env: QuestEnv, map: string, npc: string): QuestDef | null {
  for (const d of defs) {
    const st = currentStep(d, env);
    if (st?.talk && st.talk.map === map && st.talk.npc === npc) return d;
  }
  return null;
}

/** 話す 段を すすめる（わたす 道具を へらす）。道具が 足りなければ null */
export function completeTalk(def: QuestDef, env: QuestEnv): QuestEvent[] | null {
  const st = currentStep(def, env);
  if (!st?.talk) return null;
  const take = st.talk.take;
  if (take && itemCount(env.save, take[0]) < take[1]) return null;
  if (take) removeItem(env.save, take[0], take[1]);
  return advanceQuest(def, env, true);
}

/** その 人が 頼む 依頼で、いま 話すと 何か ある もの（受けられる・受けている・おわった）。表の 順 */
export function giverQuest(defs: readonly QuestDef[], env: QuestEnv, map: string, npc: string): QuestDef | null {
  for (const d of defs) {
    if (d.story || d.giver.board || d.giver.map !== map || d.giver.npc !== npc) continue;
    const st = questStatus(d, env);
    if (st === 'available' || st === 'active' || st === 'done') return d;
  }
  return null;
}

/** 依頼板の 依頼（ごほうびを もらって くりかえさない ものと、まだ 受けられない ものは のせない） */
export function boardQuests(defs: readonly QuestDef[], env: QuestEnv, board: string): QuestDef[] {
  return defs.filter((d) => {
    if (d.giver.board !== board) return false;
    const st = questStatus(d, env);
    return st !== 'locked' && st !== 'claimed';
  });
}

/** 頭の 上の しるし: 受けられる 依頼が ある（'new'）・ほうこく できる（'report'） */
export function questMark(defs: readonly QuestDef[], env: QuestEnv, map: string, who: { npc?: string; board?: string }): 'new' | 'report' | null {
  let mark: 'new' | 'report' | null = null;
  for (const d of defs) {
    const g = d.giver;
    const mine = who.board ? g.board === who.board : !g.board && g.map === map && g.npc === who.npc;
    if (!mine || d.story) continue;
    const st = questStatus(d, env);
    if (st === 'done') return 'report';
    if (st === 'available') mark = 'new';
  }
  return mark;
}

/** 行く 場所（マップの id）。おわった 依頼は ほうこく 先。わからなければ null */
export function questWhere(def: QuestDef, env: QuestEnv): string | null {
  const st = questStatus(def, env);
  if (st === 'done' || st === 'available') return def.giver.map;
  const step = currentStep(def, env);
  if (!step) return null;
  return step.where ?? step.talk?.map ?? step.done?.visited ?? (step.done?.show ? def.giver.map : null);
}

// ------------------------------------------------------------ つぎの 目あて
export interface GoalDef {
  /** これが なりたったら おわり（つぎの 目あてへ） */
  until: Cond;
  /** メニューと 地図に 出す 文（{player} {rival} は 名前に かわる） */
  text: string;
  /** 行く 先の マップ（地図の 印・矢印）。省略は 場所を きめない */
  target?: string;
  /** 同じ 組の 目あては いっしょに 並べる（幕の 中で 好きな 順に まわる 所） */
  group?: string;
  /** これが なりたつ ときだけ 目あてに する（クリアの あと など） */
  when?: Cond;
}

/**
 * いまの 目あて: 表の 順に、まだ おわっていない 先頭の もの。
 * 先頭が 組（group）なら、まだ おわっていない 同じ 組の ものを ぜんぶ 並べる。
 */
export function currentGoals(goals: readonly GoalDef[], env: QuestEnv): GoalDef[] {
  const open = goals.filter((g) => checkCond(g.when, env) && !checkCond(g.until, env));
  const first = open[0];
  if (!first) return [];
  if (!first.group) return [first];
  return open.filter((g) => g.group === first.group);
}
