/**
 * 手合わせ所の ながれ（モトイ・ヨツツジ・ノロシの 3 つで おなじ。docs/v2/FEATURES.md §16）。
 *  - 週ごとに 8 にんから 5 にん（その 手合わせ所の lineup）。あいだで 回復
 *  - 5 にん ぬいたら、その 週の「しるべ守の でし頭」（8 にん。しるべ守 1 人に 1 人、得意な タイプも おなじ）
 *    でし頭は 手合わせ所ごとに ずらして えらぶ（3 つ まわれば ちがう でし頭に あえる）
 *  - クリアの あとは 5 にんも でし頭も クリア後の 手持ち（`<id>_pg`。Lv 70〜76）。ほうびも すこし ふえる
 *  - 週の きまりは どこも Math.floor(day / 7) + 1（weekOf）
 */
import { SPECIES } from '../../../data/species';
import type { ScriptCtx, TrainerDef, TrainerMon } from '../../types';
import { GAME_CLEAR, weekNow } from './flags';
import { strong } from './team';

/** レベルで 進化する 種は その レベルまで 進化させる（石・なつき などの 進化は しない） */
export function grown(species: string, level: number): string {
  let id = species;
  for (let guard = 0; guard < 4; guard++) {
    const evo = SPECIES[id]?.evo?.find((e) => 'level' in e && !e.weather && !e.time && !e.area && !e.heldItem);
    if (!evo || !('level' in evo) || level < evo.level) break;
    id = evo.to;
  }
  return id;
}

const gm = (species: string, level: number): TrainerMon => ({ species: grown(species, level), level });

// ------------------------------------------------------------ しるべ守の でし頭（8 にん）
interface Head { leader: string; name: string; sprite: string; type: string; mons: [string, string, string]; intro: string }

/** でし頭（しるべ守の 得意な タイプの 3 匹。レベルで 進化する 種は 段に あわせて 進化） */
export const DESHI_HEADS: Head[] = [
  { leader: 'hishi', name: 'ニガナ', sprite: 'lass', type: 'どく', mons: ['komai', 'dokumi', 'uwabami'], intro: 'ヒシせんせいの くすりばこ、\nあける？' },
  { leader: 'abumi', name: 'タヅナ', sprite: 'ace_m', type: 'ノーマル', mons: ['kayane', 'hanekoma', 'mihariko'], intro: 'アブミさんの むれの ちから、\nみせて やる！' },
  { leader: 'hani', name: 'ニッチ', sprite: 'hiker', type: 'じめん', mons: ['sunaoyogi', 'kobuko', 'akatsuchi'], intro: 'ハニねえさんの がけ、\nのぼって きな！' },
  { leader: 'yasuri', name: 'カナテ', sprite: 'worker', type: 'はがね', mons: ['hashiriko', 'kazaguru', 'utsushimi'], intro: 'ヤスリおやかたの かたさ、\nためして みな！' },
  { leader: 'zarame', name: 'シモバ', sprite: 'skier', type: 'こおり', mons: ['yukimame', 'soriko', 'hiratsuno'], intro: 'ザラメさまの ゆきの いき、\nこごえて いきな！' },
  { leader: 'yumeji', name: 'ホシナ', sprite: 'mystic', type: 'エスパー', mons: ['itoboshi', 'kagiwake', 'daikyou'], intro: 'ユメジさまの ほしの よみ、\nあなたに みえる？' },
  { leader: 'otogi', name: 'ツムギ', sprite: 'ace_f', type: 'フェアリー', mons: ['fuwaishi', 'yukimame', 'bugakuhime'], intro: 'オトギさまの おはなしの つづき、\nきかせて あげる！' },
  { leader: 'touge', name: 'イワオ', sprite: 'hiker', type: 'かくとう', mons: ['gakeko', 'takaneko', 'shiomachi'], intro: 'トウゲしの のぼりざか、\nついて こい！' },
];

export const headId = (leader: string): string => `mh_pg2_deshi_${leader}`;
/** クリア後の 手持ちの id */
export const pgId = (id: string): string => `${id}_pg`;

/** 証の 数 → でし頭の いちばん ひくい レベル（証 5 から 上は その ころの ふつうの チームより 1〜3 ひくい。docs/v2/BALANCE.md） */
const HEAD_TIERS: [number, number][] = [[0, 20], [2, 28], [3, 34], [5, 50], [7, 62], [8, 68]];

function headTrainer(h: Head): TrainerDef {
  const tiers: Record<number, TrainerMon[]> = {};
  for (const [b, lv] of HEAD_TIERS) tiers[b] = h.mons.map((m, i) => gm(m, lv + i));
  return {
    id: headId(h.leader), cls: 'でしがしら', name: h.name, sprite: h.sprite, prize: 60, ai: 2, bgm: 'mh_trainer_battle',
    party: tiers[0], tiers, items: ['drop_l'],
    intro: h.intro, lose: 'まいった！\nせんせいに しかられちゃう。', after: 'らいしゅうは ほかの でしがしらが\nくるかも ね。',
  };
}

function headTrainerPg(h: Head): TrainerDef {
  const base = headTrainer(h);
  const extra = h.mons.map((m, i) => strong(grown(m, 74 + i), 74 + i));
  return { ...base, id: pgId(base.id), tiers: undefined, ai: 3, prize: 90, items: ['drop_max'], party: extra };
}

export const DESHI_HEAD_TRAINERS: TrainerDef[] = DESHI_HEADS.flatMap((h) => [headTrainer(h), headTrainerPg(h)]);

/** その 週の でし頭（手合わせ所ごとに offset で ずらす） */
export function headOfWeek(week: number, offset: number): string {
  const n = DESHI_HEADS.length;
  return DESHI_HEADS[(((week + offset) % n) + n) % n].leader;
}

// ------------------------------------------------------------ クリア後の 5 にん
/** 手合わせ所の あいての クリア後の 手持ち（いちばん うえの 段の 種を 70〜74 に。進化も する） */
export function postgameCopy(t: TrainerDef): TrainerDef {
  const keys = t.tiers ? Object.keys(t.tiers).map(Number) : [];
  const top = keys.length ? t.tiers![Math.max(...keys)] : t.party;
  const party = top.map((m, i) => strong(grown(m.species, 70 + i * 2), Math.min(74, 70 + i * 2)));
  return {
    ...t, id: pgId(t.id), tiers: undefined, ai: 3, prize: (t.prize ?? 30) + 20, items: ['drop_max'], party,
    intro: 'クリアした そくずしか！\nこっちも ほんきで いく！',
  };
}

// ------------------------------------------------------------ ながれ
export interface DojoConfig {
  /** しはんの 名前の らん */
  master: string;
  /** 勝ちぬいた 週を おぼえる 変数 */
  weekVar: string;
  /** その 週の 5 にん（クリア まえの id） */
  lineup: (week: number) => string[];
  /** でし頭を ずらす かず */
  headOffset: number;
  /** はじめの 2 行 */
  welcome: [string, string];
  /** 5 にんと でし頭を ぬいた ときの ことば */
  clear: string;
  reward: [string, number];
  /** 負けた ときの ことば */
  lose?: string;
  /** はじめて 5 にん ぬく 依頼（STORY §7 の Q12・Q36。物語の 依頼: ここで うけて、ぬいたら ほうこく） */
  quest?: string;
}

/** 依頼の 5 にん ぬきを はたした フラグ */
export const dojoQuestFlag = (quest: string): string => `${quest}_won`;

/** クリア後の ほうびの 上のせ */
export const DOJO_PG_BONUS: [string, number] = ['grow_candy', 1];

export async function dojoRun(s: ScriptCtx, c: DojoConfig): Promise<void> {
  const n = c.master;
  const week = weekNow(s);
  if (s.getVar(c.weekVar) === week) {
    await s.say('こんしゅうの 5にんと でしがしらは\nもう ぬいたな。 らいしゅう また こい。', n);
    return;
  }
  const pg = s.flag(GAME_CLEAR);
  const head = DESHI_HEADS.find((h) => h.leader === headOfWeek(week, c.headOffset))!;
  await s.say(c.welcome[0], n);
  await s.say(c.welcome[1], n);
  await s.say(`こんしゅうの でしがしらは ${head.type}の\n${head.name}。 5にん ぬいたら でて くる。`, n);
  if (pg) await s.say('…… クリアした そくずしか。\nならば みな ほんきで いかせる。', n);
  if (c.quest && s.quest(c.quest) === 'available') await s.questStart(c.quest);
  if (!(await s.yesno('てあわせ しますか？'))) { await s.say('いつでも まって いるぞ。', n); return; }
  const ids = [...c.lineup(week), headId(head.leader)].map((id) => (pg ? pgId(id) : id));
  for (let i = 0; i < ids.length; i++) {
    await s.say(i < ids.length - 1 ? `${i + 1}にんめ！` : `さいごは でしがしら ${head.name}！`, n);
    const won = await s.battle(ids[i], { canLose: true });
    if (!won) { await s.say(c.lose ?? 'まだまだ！ からだを やすめて\nまた いどめ。', n); return; }
    if (i < ids.length - 1) await s.heal();
  }
  s.setVar(c.weekVar, week);
  await s.say(c.clear, n);
  await s.give(c.reward[0], c.reward[1]);
  if (pg) await s.give(DOJO_PG_BONUS[0], DOJO_PG_BONUS[1]);
  if (c.quest && s.quest(c.quest) === 'active') {
    s.set(dojoQuestFlag(c.quest));
    await s.questClaim(c.quest);
  }
}
