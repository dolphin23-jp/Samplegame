/**
 * むずかしさ（ふつう／むずかしい／しんげき）。レベルの上限は どれにも ない。
 * - ふつう: トレーナーの レベル −3。ボスの 型は そのままで 努力値は はんぶん。入れかえ戦も えらべる。道具は じゆう。
 * - むずかしい（きほん）: ちょうせいした まま。しあいの ルールは かちぬき だけ。
 * - しんげき: トレーナーの レベル +2、AI が 1 だんかい かしこく（さいだい 3）。試練と ボスでは バッグの 道具が つかえない。
 *   回復の くすりは 1.5 ばいの ねだん。がくしゅうのわ の 経験値は 4 ぶんの 1（ミハテは 0.4。下の expShareRate）。
 *   ミハテ（mh_ ではじまる トレーナー）は レベルの +2 なし。もともと ボスが ふつうの チームより 2〜3 たかく、
 *   がくしゅうのわ が へる（0.4）ぶん 終盤ほど おくれが ふえる ため（docs/v2/BALANCE.md）
 * 戦闘の 入口（battle/launch.ts）と 店（ui/shop.ts）から つかう。
 */
import type { BattleOpts } from '../battle/engine/battle';
import type { ItemData } from '../data/schema';
import type { Settings } from '../save/save';
import type { TrainerDef, TrainerMon } from '../world/types';

export type Difficulty = 'normal' | 'hard' | 'extreme';

export const DIFFICULTIES: Difficulty[] = ['normal', 'hard', 'extreme'];
export const DEFAULT_DIFFICULTY: Difficulty = 'hard';

export const DIFFICULTY_NAME: Record<Difficulty, string> = { normal: 'ふつう', hard: 'むずかしい', extreme: 'しんげき' };

/** せつめい（せってい画面と さいしょの えらぶ ところ） */
export const DIFFICULTY_HELP: Record<Difficulty, string> = {
  normal: 'あいての レベルが ひくめ。 ルールも どうぐも じゆう',
  hard: 'ほんらいの てごたえ。 しあいは かちぬき',
  extreme: 'あいてが つよく かしこい。 ボスせんは どうぐ なし',
};

export function difficultyOf(settings: Pick<Settings, 'difficulty'> | undefined): Difficulty {
  const d = settings?.difficulty;
  return d && DIFFICULTIES.includes(d) ? d : DEFAULT_DIFFICULTY;
}

/**
 * ボス戦（試練の主・幹部・首領・2 戦目からの ライバル・四天・王者・かんぶ 2 人の ダブル）。
 * ミハテは しるべ守・幹部（タッグも）・団長・ケイ 2〜・四方守・院長・クリア後の 本気と 再戦（mh_ ではじまる id）
 */
const BOSS_ID = /^(leader_|elite_|champion_|rival[2-9]_|tsumuji1$|shigure1$|ruins_(shigure|tsumuji|yunagi)$|altar_yunagi$|d_admins$|mh_(leader_|admin_|boss_|kei[2-9]_|shiho_|kuga_|tag_|pg_ouja$|pg_friend_|pg2_leader_|pg2_rematch_|pg2_kei_))/;
/** 試練の館の でし（ミハテは 試練の 場の でし） */
const TRIAL_ID = /^(trial\d+_|mh_tr_)/;

export function isBossTrainer(tr: Pick<TrainerDef, 'id'>): boolean {
  return BOSS_ID.test(tr.id);
}

export function isTrialTrainer(tr: Pick<TrainerDef, 'id'>): boolean {
  return TRIAL_ID.test(tr.id);
}

/** トレーナーの レベルの ずれ（tr を わたすと ミハテの しんげき は +0） */
export function trainerLevelDelta(d: Difficulty, tr?: Pick<TrainerDef, 'id'>): number {
  if (d === 'normal') return -3;
  if (d === 'extreme') return tr && tr.id.startsWith('mh_') ? 0 : 2;
  return 0;
}

/** むずかしさに あわせた トレーナーの 1 匹（技を きめていない モンスターは あたらしい レベルの 技を おぼえる） */
export function adjustTrainerMon(p: TrainerMon, tr: Pick<TrainerDef, 'id'>, d: Difficulty): TrainerMon {
  const level = Math.max(2, Math.min(100, p.level + trainerLevelDelta(d, tr)));
  const evs = d === 'normal' && p.evs && isBossTrainer(tr)
    ? Object.fromEntries(Object.entries(p.evs).map(([k, v]) => [k, Math.floor((v ?? 0) / 2)]))
    : p.evs;
  return { ...p, level, ...(evs ? { evs } : {}) };
}

/** 入れかえ戦が えらべるか（むずかしい・しんげき は かちぬき だけ） */
export function battleStyleFree(d: Difficulty): boolean {
  return d === 'normal';
}

/**
 * がくしゅうのわ で 戦っていない 仲間が もらう 割合（しんげき は へらす）。
 * ミハテの しんげき は 0.4: 道の トレーナーと 野生が 多く、4 ぶんの 1 だと 終盤に チームが ボスより 7〜9 ひくく なる ため
 * （0.4 で ボスの エースが ふつうの チームより 2〜4 上、自動の プレイヤーの 勝率 20〜60%。docs/v2/BALANCE.md §7）。体験版は 4 ぶんの 1 の まま
 */
export function expShareRate(d: Difficulty, campaign?: string): number {
  if (d !== 'extreme') return 0.5;
  return campaign === 'mihate' ? EXTREME_SHARE_MIHATE : 0.25;
}
/** ミハテの しんげき の がくしゅうのわ の 割合 */
export const EXTREME_SHARE_MIHATE = 0.4;

/** トレーナー戦の 設定（battleScene の 既定値を うわがき。campaign は セーブの 地方） */
export function trainerBattleOpts(tr: Pick<TrainerDef, 'id' | 'ai'>, d: Difficulty, settings: Pick<Settings, 'battleStyle'>, campaign?: string): Partial<BattleOpts> {
  const ai = tr.ai ?? 1;
  return {
    aiLevel: (ai >= 4 ? 4 : d === 'extreme' ? Math.min(3, ai + 1) : ai) as 0 | 1 | 2 | 3 | 4,
    shift: battleStyleFree(d) && settings.battleStyle === 'shift',
    noItems: d === 'extreme' && (isBossTrainer(tr) || isTrialTrainer(tr)),
    expShareRate: expShareRate(d, campaign),
  };
}

/** 野生戦の 設定（campaign は セーブの 地方） */
export function wildBattleOpts(d: Difficulty, campaign?: string): Partial<BattleOpts> {
  return { expShareRate: expShareRate(d, campaign) };
}

/** 回復の くすり（しんげき で ねだんが 1.5 ばい） */
export function isHealingItem(it: ItemData): boolean {
  return it.pocket === 'medicine' && !!(it.heal || it.healPct || it.revive || it.cure || it.pp);
}

/** 店で かう ときの ねだん */
export function buyPrice(it: ItemData, d: Difficulty): number {
  return d === 'extreme' && isHealingItem(it) ? Math.round((it.price * 1.5) / 10) * 10 : it.price;
}
