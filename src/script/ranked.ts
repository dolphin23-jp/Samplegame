/**
 * 6→3 見せ合いランク対戦（「ランクマッチ」）のロビー受付＆実戦フロー。
 * - 連勝縛りなし。1 戦ごとに本気の 6 体見せ合い → 3 体選出（先発指定）で高レベル AI3 CPU と対戦。
 * - レート戦（Elo レート・階級・BP・直近履歴を更新）と、16 構築から好きな相手を選んで練習できるフリーマッチを用意。
 * - デバッグパネルからも `runRankedMatch` を直接呼んで、ストーリー中どこからでも 6→3 対戦を起動可能。
 */
import type { Game } from '../engine/scene';
import { startFacilityBattle } from '../battle/facilityLaunch';
import { RANKED_SAMPLE_PARTIES, RANKED_TEAMS, type RankedOpponentTeam } from '../data/rankedTeams';
import { SPECIES } from '../data/species';
import type { Monster } from '../game/monster';
import {
  buildRankedOpponent,
  buildSampleRoster,
  getRanked,
  pickRankedOpponent,
  preparePlayerRoster,
  RANKED_LOSE_BP,
  rankedRules,
  rankTierOf,
  recordRankedResult,
  selectCpuThree,
  type RankedMatchResult,
} from '../game/ranked';
import { writeSave } from '../save/save';
import { TeamPreviewScene } from '../ui/teamPreview';
import type { ScriptCtx } from '../world/types';

const RANKED_DESK = 'ランクバトル うけつけ';

const gameOf = (s: ScriptCtx): Promise<Game> => s.ext(({ game }) => game);

export interface RunRankedMatchOpts {
  /** 対戦相手を固定したい場合に指定（フリーマッチやデバッグ用）。省略時はレート帯に応じて自動マッチング */
  opponent?: RankedOpponentTeam;
  /** 自軍の 6 体ロスターを明示指定（レンタル／サンプル構築用。省略時は現在の手持ちを使用） */
  playerRoster?: Monster[];
  /** true = レート・BP・戦績を記録する（既定 true）。false = フリー練習戦 */
  rated?: boolean;
  /** デバッグ用: ルール違反があっても 3 匹以上いれば強制開始したい場合 */
  allowRelaxedRoster?: boolean;
}

export interface RunRankedMatchOutcome {
  cancelled?: boolean;
  error?: string;
  opponent?: RankedOpponentTeam;
  cpuPickedNames?: string[];
  won?: boolean;
  result?: RankedMatchResult;
}

/** 6→3 見せ合い選出 → AI3 実戦バトルを 1 試合ぶん実行する（ロビー受付・デバッグ共通） */
export async function runRankedMatch(game: Game, opts: RunRankedMatchOpts = {}): Promise<RunRankedMatchOutcome> {
  const rated = opts.rated !== false;
  const rules = rankedRules();
  let roster: Monster[];
  if (opts.playerRoster?.length) {
    roster = opts.playerRoster.slice(0, 6);
  } else {
    const prep = preparePlayerRoster(game.save.party, rules);
    if (!prep.ok && !(opts.allowRelaxedRoster && prep.roster.length >= 3)) {
      return { error: prep.reason ?? '出場できる モンスターが たりません。' };
    }
    roster = prep.roster;
  }
  const rk = getRanked(game.save);
  const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  const oppTeam = opts.opponent ?? pickRankedOpponent(rk.rating, seed, rk.lastOpponentId);

  const picked = await new Promise<Monster[] | null>((resolve) => {
    game.scenes.push(new TeamPreviewScene(game, {
      playerRoster: roster,
      opponent: oppTeam,
      playerRating: rk.rating,
      rated,
      onDone: resolve,
    }));
  });
  if (!picked || picked.length !== 3) return { cancelled: true };

  // CPU もプレイヤーの 6 体を見せ合いで評価して最適な 3 体＋先発を選出
  const cpuThree = selectCpuThree(oppTeam, roster, seed, rk.rating);
  const opp = buildRankedOpponent(oppTeam, cpuThree);
  const res = await startFacilityBattle(game, opp, picked, 'single', {
    previewRoster: [roster.map((m) => m.species), oppTeam.team.map((m) => m.species)],
  });
  const won = res === 'win';
  const cpuPickedNames = cpuThree.map((m) => SPECIES[m.species]?.name ?? m.species);

  if (rated) {
    const result = recordRankedResult(game.save, oppTeam, won);
    await writeSave(game.save, game.slot).catch(() => {});
    return { opponent: oppTeam, cpuPickedNames, won, result };
  }
  return { opponent: oppTeam, cpuPickedNames, won };
}

/** レンタルサンプル 6 体構築を 1 つ選ぶ（20 構築をカテゴリ別に選択。やめたら null） */
async function chooseSampleParty(s: ScriptCtx): Promise<RankedOpponentTeam | null> {
  const cat = await s.choose('どの カテゴリの サンプル構築を えらびますか？', [
    '王道・環境最先端（サンプル 1〜8）',
    'トコハル新鋭・特性シナジー（サンプル 9〜14）',
    '重装・壁積み・サイクル軸（サンプル 15〜20）',
    'やめる',
  ]);
  if (cat < 0 || cat > 2) return null;
  const slice = cat === 0
    ? RANKED_SAMPLE_PARTIES.slice(0, 8)
    : cat === 1
      ? RANKED_SAMPLE_PARTIES.slice(8, 14)
      : RANKED_SAMPLE_PARTIES.slice(14);
  const idx = await s.choose(
    'どの サンプル 6体構築を つかいますか？',
    [...slice.map((t) => `${t.cls.replace('サンプル構築 ', '')}. ${t.archetype}`), 'やめる'],
  );
  if (idx < 0 || idx >= slice.length) return null;
  const chosen = slice[idx];
  const members = chosen.team.map((m) => SPECIES[m.species]?.name ?? m.species).join('・');
  await s.say(`「${chosen.archetype}」\n${chosen.concept ?? ''}\nメンバー: ${members}`, RANKED_DESK);
  return chosen;
}

/** かざしるべの館ロビー：6→3 見せ合いランクバトル専用カウンター */
export async function rankedDeskScript(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  const rk = getRanked(game.save);
  const tier = rankTierOf(rk.rating);
  await s.say(
    `こちらは「ランクバトル」の うけつけ です！\n6ひきの みせあい から 3ひきを えらぶ 1せんごとの しんけん しょうぶ。\nげんざい: ${tier.name}（レート ${rk.rating} ／ ${rk.wins}しょう ${rk.losses}はい）`,
    RANKED_DESK,
  );

  for (;;) {
    const c = await s.choose('どの メニューを えらびますか？', [
      'ランクマッチ（レート戦）',
      `レンタル 6体構築で ランク戦（${RANKED_SAMPLE_PARTIES.length}構築）`,
      'フリーマッチ（構築を選んで練習）',
      'ランク きろく を みる',
      'せつめいを きく',
      'やめる',
    ]);
    if (c < 0 || c === 5) {
      await s.say('またの ちょうせんを おまちして います！', RANKED_DESK);
      return;
    }

    if (c === 4) {
      await s.say(
        'ランクバトルは 連勝しばりの ない 1せんごとの レート戦です。\nてもちの 3〜6ひき（または レンタル 6体構築）を みせあい、 そのばで 3ひきを せんしゅつ します！',
        RANKED_DESK,
      );
      await s.say(
        'あいての AIも あなたの 6ひきを みて、 さいぜんの 3ひきと せんぽうを えらんできます。\nかって レートと ランク（ブロンズ〜マスター）を あげましょう！',
        RANKED_DESK,
      );
      await s.say(
        `しょうりで ランクに おうじた BP、 まけても さんかしょう ${RANKED_LOSE_BP}BP が もらえます。\nルールは Lv50・しゅぞく／もちもの 重複なし・禁止伝説なし です。`,
        RANKED_DESK,
      );
      continue;
    }

    if (c === 3) {
      const cur = getRanked(game.save);
      const t = rankTierOf(cur.rating);
      const total = cur.wins + cur.losses;
      const wr = total ? Math.round((cur.wins / total) * 100) : 0;
      const lines = [
        `ランク: ${t.name}（現在 R${cur.rating} ／ 最高 R${cur.peakRating}）`,
        `つうさん: ${cur.wins}しょう ${cur.losses}はい（しょうりつ ${wr}%）`,
      ];
      if (cur.history.length) {
        lines.push('── ちょっきんの たいせん ──');
        for (const h of cur.history.slice(0, 4)) {
          const sign = h.delta >= 0 ? `+${h.delta}` : `${h.delta}`;
          lines.push(`${h.won ? '勝' : '負'} ${h.opponentName}（${h.archetype}） ${sign} → R${h.ratingAfter}`);
        }
      }
      await s.say(lines.join('\n'), RANKED_DESK);
      continue;
    }

    if (c === 1) {
      // レンタル 6 体構築でランクマッチ（手持ち不要ですぐ挑戦できる）
      const sample = await chooseSampleParty(s);
      if (!sample) continue;
      const rentalRoster = buildSampleRoster(sample, Date.now() >>> 0);
      for (;;) {
        const out = await s.ext(({ game: g }) => runRankedMatch(g, { playerRoster: rentalRoster, rated: true }));
        if (out.error) { await s.say(out.error, RANKED_DESK); break; }
        if (out.cancelled) break;
        const r = out.result!;
        const sign = r.delta >= 0 ? `+${r.delta}` : `${r.delta}`;
        const promo = r.promoted ? `\nランクアップ！ 「${r.tierAfter.name}」に しょうきゅう した！` : '';
        const peak = r.newPeak ? '（さいこう レート こうしん！）' : '';
        await s.say(
          `${r.won ? 'しょうり！' : 'はいぼく……'} ${out.opponent!.name}（${out.opponent!.archetype}）\nあいての せんしゅつ: ${out.cpuPickedNames!.join('・')}\nレート: ${r.ratingBefore} → ${r.ratingAfter}（${sign}）${peak}${promo}\n${r.bp}BP を てにいれた！`,
          RANKED_DESK,
        );
        const again = await s.yesno(`このまま「${sample.archetype}」で つぎの しあいへ すすみますか？`);
        if (!again) break;
      }
      continue;
    }

    // 自前の手持ちを使う場合はチーム事前チェック
    let activeRoster: Monster[] | undefined;
    const check = preparePlayerRoster(game.save.party, rankedRules());
    if (!check.ok) {
      if (c === 2) {
        const useRental = await s.yesno(`${check.reason}\nかわりに レンタル 6体構築で れんしゅう しますか？`);
        if (!useRental) continue;
        const sample = await chooseSampleParty(s);
        if (!sample) continue;
        activeRoster = buildSampleRoster(sample, Date.now() >>> 0);
      } else {
        await s.say(`${check.reason}\n「レンタル 6体構築」か みぎの「きたえや」を ごりよう ください！`, RANKED_DESK);
        continue;
      }
    }

    if (c === 0) {
      // ランクマッチ（1 戦終了ごとにすぐ次戦へ進める）
      for (;;) {
        const out = await s.ext(({ game: g }) => runRankedMatch(g, { rated: true }));
        if (out.error) { await s.say(out.error, RANKED_DESK); break; }
        if (out.cancelled) break;
        const r = out.result!;
        const sign = r.delta >= 0 ? `+${r.delta}` : `${r.delta}`;
        const promo = r.promoted ? `\nランクアップ！ 「${r.tierAfter.name}」に しょうきゅう した！` : '';
        const peak = r.newPeak ? '（さいこう レート こうしん！）' : '';
        await s.say(
          `${r.won ? 'しょうり！' : 'はいぼく……'} ${out.opponent!.name}（${out.opponent!.archetype}）\nあいての せんしゅつ: ${out.cpuPickedNames!.join('・')}\nレート: ${r.ratingBefore} → ${r.ratingAfter}（${sign}）${peak}${promo}\n${r.bp}BP を てにいれた！`,
          RANKED_DESK,
        );
        const again = await s.yesno('つぎの ランクマッチへ すすみますか？');
        if (!again) break;
      }
      continue;
    }

    if (c === 2) {
      // フリーマッチ: 全 36 構築を 5 グループから選択して練習
      const group = await s.choose('どの 構築グループと れんしゅう しますか？', [
        '公式サンプル・王道＆環境最先端（8構築）',
        '公式サンプル・新鋭＆特性シナジー（6構築）',
        '公式サンプル・重装＆サイクル軸（6構築）',
        'マスター・スタン・サイクル系（8構築）',
        '天候・トリル・フィールド・特殊系（8構築）',
        'やめる',
      ]);
      if (group < 0 || group > 4) continue;
      const slice = group === 0
        ? RANKED_SAMPLE_PARTIES.slice(0, 8)
        : group === 1
          ? RANKED_SAMPLE_PARTIES.slice(8, 14)
          : group === 2
            ? RANKED_SAMPLE_PARTIES.slice(14)
            : group === 3
              ? [RANKED_TEAMS[0], RANKED_TEAMS[1], RANKED_TEAMS[6], RANKED_TEAMS[8], RANKED_TEAMS[9], RANKED_TEAMS[14], RANKED_TEAMS[15], RANKED_TEAMS[7]]
              : [RANKED_TEAMS[2], RANKED_TEAMS[3], RANKED_TEAMS[4], RANKED_TEAMS[5], RANKED_TEAMS[10], RANKED_TEAMS[11], RANKED_TEAMS[12], RANKED_TEAMS[13]];
      const pickIdx = await s.choose(
        'たいせん する あいてを えらんで ください（レート変動なし）。',
        [...slice.map((t) => `${t.name}：${t.archetype} (R${t.rating})`), 'やめる'],
      );
      if (pickIdx < 0 || pickIdx >= slice.length) continue;
      const target = slice[pickIdx];
      const out = await s.ext(({ game: g }) => runRankedMatch(g, { opponent: target, playerRoster: activeRoster, rated: false }));
      if (out.error) { await s.say(out.error, RANKED_DESK); continue; }
      if (out.cancelled) continue;
      await s.say(
        `フリーマッチ ${out.won ? 'しょうり！' : 'はいぼく……'}\nあいて: ${target.name}（${target.archetype}）\nせんしゅつ: ${out.cpuPickedNames!.join('・')}`,
        RANKED_DESK,
      );
    }
  }
}
