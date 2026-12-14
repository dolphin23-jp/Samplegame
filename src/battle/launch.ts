/**
 * フィールドから戦闘を始める入口（野生・トレーナー）と、全滅したときの処理。
 */
import type { Game } from '../engine/scene';
import { createMonster, isFainted, maxHp, type Monster } from '../game/monster';
import { healParty, markSeen } from '../game/state';
import type { FieldScene } from '../overworld/field';
import { MessageScene } from '../ui/message';
import type { MapDef, PartnerDef, SymbolBuild, TrainerDef } from '../world/types';
import { difficultyOf, trainerBattleOpts, wildBattleOpts } from '../game/difficulty';
import { buildPartnerParty, buildTrainerParty } from './party';
// バトル施設（facilityLaunch.ts）・フィールド（証の 数で かわる 言葉）なども ここから よぶ
export { buildPartnerParty, buildTrainerParty, trainerIntro } from './party';
import type { BattleResult } from './engine/state';
import { BattleScene, type BattleSetup } from './battleScene';
import { battleWeatherOf } from '../game/weather';
import { whiteoutLoss } from '../game/relief';
import { applyForm, refreshForms } from '../game/forms';
import { fieldFormEnv } from '../overworld/fieldTime';
import { trainerCutIn } from '../ui/cutIn';
import { bumpResearch, noteSeen } from '../game/research';
import { worldEnv } from '../game/weather';

export function startBattle(game: Game, setup: BattleSetup): Promise<BattleResult> {
  return new Promise((resolve) => {
    void game.audio.pushBgm(setup.bgm);
    game.audio.sfx(setup.legend || setup.symbol ? 'strongEncounter' : 'encounter');
    game.scenes.push(new BattleScene(game, setup, (r) => {
      void game.audio.popBgm();
      // 図鑑の 調査: 倒した 相手（バトル施設は 数えない。docs/v2/FEATURES.md §9）
      if (!setup.facility) for (const m of setup.enemy) if (m.hp <= 0) bumpResearch(game.save, m.species, 'defeated');
      resolve(r);
    }));
  });
}

/** 図鑑の 調査: 見た（いまの 時間帯・天気も） */
function researchSeen(game: Game, species: string): void {
  const env = worldEnv();
  noteSeen(game.save, species, { time: env.time, weather: env.weather });
}

/** マップのテーマと場所から戦闘背景を決める */
/** 試練の主・四天・王者は専用の背景（マップの battleBg か 'trial'） */
const BOSS_CLASS = /試練|しれん|四天|してん|王者|おうじゃ/;

export function battleBgFor(def: MapDef, place: 'grass' | 'cave' | 'water' | 'other' = 'grass'): string {
  if (def.battleBg) return def.battleBg;
  if (place === 'water') return 'sea';
  switch (def.theme) {
    case 'village': case 'field': return 'field';
    case 'indoor': return 'indoor';
    default: return def.theme;
  }
}

export async function startWildBattle(game: Game, field: FieldScene, species: string, level: number,
  opts: {
    place?: 'grass' | 'cave' | 'water'; bg?: string; legend?: boolean; moves?: string[]; noRun?: boolean; symbol?: boolean; build?: SymbolBuild;
    /** カプセルを つかえない（伝説の 試しの 戦い） */
    noCatch?: boolean;
    /** 戦いの 曲（省略は legend なら legend_battle、ほかは wild_battle） */
    bgm?: string;
    /** 色ちがいの 確率（連鎖・おまもり。game/chain.ts）と 持っている 道具（game/wildItems.ts）。草むらなどの 野生が わたす */
    shinyChance?: number; item?: string | null;
    /** うろつく 野生（にげる。BattleOpts.wildFlee） */
    wildFlee?: boolean;
    /**
     * 戦いの まえに 相手を ととのえる（うろつく 野生の のこりの HP・状態。world/mihate/postgame2/hoshiyomi.ts）。
     * うけとった モンスターは 戦いの あとも おなじ もの なので、 よびだした がわで のこりを よめる
     */
    setup?: (mon: Monster) => void;
  } = {}): Promise<BattleResult> {
  const b = opts.build;
  const mon = createMonster(species, level, {
    hidden: opts.symbol, moves: b?.moves ?? opts.moves, metMap: field.map.id, nature: b?.nature, item: b?.item ?? opts.item ?? null,
    shinyChance: opts.shinyChance,
  });
  // 姿（天気・潮）は 出会った ときに きまる。手持ちも 戦闘の はじめに きめなおす（game/forms.ts）
  const env = fieldFormEnv(field);
  applyForm(mon, env);
  refreshForms(game.save.party, env);
  // シンボル個体は努力値つき（少し強い）。ぬしの 型（world/nushi.ts）が あれば その 努力値と 特性
  if (opts.symbol && !opts.legend) for (const k of ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const) mon.evs[k] = 40;
  if (b?.evs) Object.assign(mon.evs, b.evs);
  if (b?.ability) mon.ability = b.ability;
  mon.hp = maxHp(mon);
  opts.setup?.(mon);
  markSeen(game.save, species);
  researchSeen(game, species);
  const r = await startBattle(game, {
    kind: 'wild',
    enemy: [mon],
    bg: opts.bg ?? battleBgFor(field.map.def, opts.place ?? 'grass'),
    bgm: opts.bgm ?? (opts.legend ? 'legend_battle' : 'wild_battle'),
    noRun: opts.noRun,
    legend: opts.legend,
    symbol: opts.symbol,
    place: field.map.def.theme === 'cave' ? 'cave' : opts.place === 'water' ? 'water' : 'grass',
    weather: battleWeatherOf(field.weather),
    opts: {
      ...wildBattleOpts(difficultyOf(game.save.settings), game.save.campaign), ...(b?.aura ? { startBoosts: b.aura } : {}), ...(opts.noCatch ? { noCatch: true } : {}),
      ...(opts.wildFlee ? { wildFlee: true } : {}),
    },
  });
  if (r === 'lose') await whiteout(game, field);
  return r;
}

/**
 * トレーナー戦。partner を わたすと タッグバトル（相手と 2 対 2。こちらの 2 枠めは 味方トレーナー。docs/DESIGN.md §6.4.4）:
 * 相手の format に かかわらず ダブルに なり、こちらは たたかえる モンスターが 1 体でも はじめられる。
 * 味方の 手持ちは この 戦いの ための もの（終わったら すてる ＝ つぎも 全回復）。
 * 勝ったのに プレイヤーの 手持ちが ぜんぶ たおれていたら（味方が 勝ちきった）、手持ちを 全回復する。
 * tr.face（顔絵）が あれば 戦闘の 前に カットイン。
 */
export async function startTrainerBattle(game: Game, field: FieldScene, tr: TrainerDef,
  opts: { canLose?: boolean; partner?: PartnerDef } = {}): Promise<BattleResult> {
  const d = difficultyOf(game.save.settings);
  // 証の 数で 手持ちの 段を えらんでから むずかしさの 補正（docs/v2/FEATURES.md §11）
  const enemy = buildTrainerParty(tr, d, game.save.badges.length);
  refreshForms([...enemy, ...game.save.party], fieldFormEnv(field));
  for (const m of enemy) { markSeen(game.save, m.species); researchSeen(game, m.species); }
  // 顔絵の ある トレーナー（ライバル・試練の主・幹部）は 名前の 帯と 顔絵の カットイン（ui/cutIn.ts）
  await trainerCutIn(game, tr);
  const p = opts.partner;
  const r = await startBattle(game, {
    kind: 'trainer',
    enemy,
    trainer: tr,
    bg: BOSS_CLASS.test(tr.cls) ? (field.map.def.battleBg ?? 'trial') : battleBgFor(field.map.def),
    bgm: tr.bgm ?? 'trainer_battle',
    canLose: opts.canLose,
    // 洞窟の 中の トレーナー戦も cave（ほしあかり。カプセルは トレーナー戦では つかわない）
    place: field.map.def.theme === 'cave' ? 'cave' : 'other',
    weather: battleWeatherOf(field.weather),
    format: p ? 'double' : tr.format,
    opts: trainerBattleOpts(tr, d, game.save.settings, game.save.campaign),
    ...(p ? { partner: { def: p, party: buildPartnerParty(p, game.save.badges.length) } } : {}),
  });
  if (p && r === 'win' && !partyAlive(game)) healParty(game.save);
  return r;
}

/** ダブルの しょうぶが できるか（たたかえる モンスターが 2 体 いる） */
export function canDouble(game: Game): boolean {
  return game.save.party.filter((m) => !isFainted(m)).length >= 2;
}

/** ダブルの しょうぶを ことわる ときの ことば */
export const DOUBLE_DECLINE = 'モンスターが 2ひき いないと しょうぶ できないね。\nげんきな モンスターを つれて きてよ！';

/** 全滅: お金を少し失って、最後に休んだ場所へ戻る */
export async function whiteout(game: Game, field: FieldScene): Promise<void> {
  const s = game.save;
  // うつろいの いせきの 探検中: お金は へらず、遺跡の 入口へ もどって 探検を おえる（world/mihate/utsuroi/flow.ts）
  if (s.utsuroi?.run) { await (await import('../world/mihate/utsuroi/flow')).ruinsWhiteout(game, field); return; }
  const top = Math.max(1, ...s.party.map((m) => m.level));
  // 半分より 多くは おとさない・さいごの 500 リンは のこる（src/game/relief.ts）
  const lost = whiteoutLoss(s.money, top, s.badges.length);
  s.money -= lost;
  await new Promise<void>((r) => game.scenes.push(new MessageScene(game,
    `${s.name}は めのまえが まっくらに なった！${lost > 0 ? `\n${lost}リン おとして しまった……` : ''}`, () => r())));
  healParty(s);
  await field.loadMap(s.respawn.map, s.respawn.x, s.respawn.y, 'up');
  await new Promise<void>((r) => game.scenes.push(new MessageScene(game, 'モンスターたちは すっかり げんきに なった。\nむりを しないで いこう。', () => r())));
}

export function partyAlive(game: Game): boolean {
  return game.save.party.some((m) => !isFainted(m));
}
