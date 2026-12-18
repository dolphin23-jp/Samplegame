/**
 * オールスターとうぎじょう（PWT）＆バトルチーム管理カウンターの ロビーイベント。
 * マップ（src/world/maps/facility.ts）から動的 import で呼ばれる。
 */
import type { Game } from '../engine/scene';
import { startFacilityBattle } from '../battle/facilityLaunch';
import { TOURNAMENT_CUPS, type CupId } from '../data/tournament';
import { FORMAT_NAME, hasValidTeam, type FacilityFormat } from '../game/facility';
import { RIBBONS } from '../game/ribbons';
import {
  advanceBracket, buildTournamentOpponent, createBracket, currentOpponent, recordTournamentWin, ROUND_NAMES,
  tournamentRules, tournamentWinsOf,
} from '../game/tournament';
import type { Monster } from '../game/monster';
import { writeSave } from '../save/save';
import { BattleTeamsScene } from '../ui/battleTeams';
import { TeamSelectScene } from '../ui/facilityMenu';
import { TournamentBracketScene } from '../ui/tournamentUi';
import type { ScriptCtx } from '../world/types';

const PWT_DESK = 'とうぎじょう うけつけ';
const TEAM_DESK = 'チーム がかり';

const gameOf = (s: ScriptCtx): Promise<Game> => s.ext(({ game }) => game);

/** バトルチームプリセット管理カウンター（最大 8 チーム保存・レンタル取込＆改変・ボックス横断呼出） */
export async function teamDeskScript(s: ScriptCtx): Promise<void> {
  await s.say('バトルチームの かんり カウンターです！\n手持ち登録にくわえ、公式レンタル 20 構築を コピー保存して 自由に 改変することも できます。', TEAM_DESK);
  await s.ext(({ game }) => new Promise<void>((res) => {
    game.scenes.push(new BattleTeamsScene(game, 'manage', { onClose: res }));
  }));
}

/** PWT 型「オールスターとうぎじょう」受付 */
export async function pwtDeskScript(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  await s.say('オールスター とうぎじょうへ ようこそ！\n8にん トーナメントの 3れんせんで ゆうしょうを めざす 大会です。', PWT_DESK);
  for (;;) {
    const mode = await s.choose('どの 大会に ちょうせん しますか？', [
      ...TOURNAMENT_CUPS.map((c) => `${c.name}（${c.bpReward}BP）`),
      'きろくを みる',
      'やめる',
    ]);
    if (mode === TOURNAMENT_CUPS.length + 1 || mode < 0) return;
    if (mode === TOURNAMENT_CUPS.length) {
      const lines = TOURNAMENT_CUPS.map((c) => {
        const sw = tournamentWinsOf(game.save, c.id, 'single');
        const dw = tournamentWinsOf(game.save, c.id, 'double');
        return `${c.name}: シングル ${sw}かい・ダブル ${dw}かい`;
      });
      await s.say(lines.join('\n'), PWT_DESK);
      continue;
    }
    const cup = TOURNAMENT_CUPS[mode];
    const fmtIdx = await s.choose(`${cup.name}（${cup.subtitle}）\nたたかいかたを えらんで ください。`, ['シングル（3ひき）', 'ダブル（4ひき）', 'やめる']);
    if (fmtIdx !== 0 && fmtIdx !== 1) continue;
    const format: FacilityFormat = fmtIdx === 1 ? 'double' : 'single';
    const rules = tournamentRules(format);
    if (!hasValidTeam(game.save.party, rules) && !(game.save.facility?.teams?.some(Boolean))) {
      await s.say(`でられる モンスターが たりません。\nしゅるいも もちものも ちがう ${rules.teamSize}ひきを じゅんび してください。`, PWT_DESK);
      continue;
    }
    const picked = await s.ext(({ game: g }) => new Promise<Monster[] | null>((res) => {
      g.scenes.push(new TeamSelectScene(g, res, rules));
    }));
    if (!picked) continue;

    const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    const bracket = createBracket(cup.id as CupId, format, picked, seed);
    await s.say(`${cup.name}（${FORMAT_NAME[format]}）が はじまります！\nトーナメントひょうを ごかくにん ください！`, PWT_DESK);

    let retired = false;
    while (bracket.round < 3 && !bracket.eliminated) {
      const go = await s.ext(({ game: g }) => new Promise<boolean>((res) => {
        g.scenes.push(new TournamentBracketScene(g, bracket, res));
      }));
      if (!go) { retired = true; break; }
      const foe = currentOpponent(bracket);
      if (!foe) break;
      const rIdx = bracket.round as 0 | 1 | 2;
      await s.say(`${ROUND_NAMES[rIdx]}！\n${foe.cls} ${foe.name}との しょうぶです！`, PWT_DESK);
      const opp = buildTournamentOpponent(foe, format, bracket.round);
      const res = await s.ext(({ game: g }) => startFacilityBattle(g, opp, bracket.team, format));
      advanceBracket(bracket, res === 'win');
      if (res === 'win' && bracket.round < 3) {
        await s.say(`${foe.name}に しょうり！ つぎの しあいへ すすみます！`, PWT_DESK);
      }
    }

    if (retired) {
      await s.say('大会を リタイア しました。 またの ちょうせんを おまちして います！', PWT_DESK);
      return;
    }

    // 結果発表トーナメント表を表示
    if (bracket.champion === 'player') {
      const reward = recordTournamentWin(game.save, cup.id, format, bracket.team);
      await writeSave(game.save, game.slot).catch(() => {});
      await s.ext(({ game: g }) => new Promise<void>((res) => {
        g.scenes.push(new TournamentBracketScene(g, bracket, () => res()));
      }));
      const ribNote = reward.newRibbons.length
        ? `\nさんか した ${reward.newRibbons.length}しゅに「${RIBBONS[cup.ribbon].name}」が きざまれた！`
        : '';
      await s.say(`${cup.name} ゆうしょう おめでとう ございます！\n${reward.bp}BPを おわたし します！${ribNote}`, PWT_DESK);
    } else {
      await s.ext(({ game: g }) => new Promise<void>((res) => {
        g.scenes.push(new TournamentBracketScene(g, bracket, () => res()));
      }));
      await s.say('おしかったですね…… また いつでも ちょうせん してください！', PWT_DESK);
    }
    return;
  }
}
