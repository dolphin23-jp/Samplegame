/**
 * 6→3 見せ合いランク対戦（「ランクマッチ」）のロビー受付＆実戦フロー。
 * - 連勝縛りなし。1 戦ごとに本気の 6 体見せ合い → 3 体選出（先発指定）で高レベル AI3 CPU と対戦。
 * - レート戦（Elo レート・階級・BP・直近履歴を更新）と、16 構築から好きな相手を選んで練習できるフリーマッチを用意。
 * - デバッグパネルからも `runRankedMatch` を直接呼んで、ストーリー中どこからでも 6→3 対戦を起動可能。
 */
import type { Game } from '../engine/scene';
import { startFacilityBattle } from '../battle/facilityLaunch';
import {
  RANKED_EXPANSION_TEAMS,
  RANKED_LADDER_POOL,
  RANKED_SAMPLE_PARTIES,
  RANKED_TEAMS,
  type RankedMember,
  type RankedOpponentTeam,
} from '../data/rankedTeams';
import { SPECIES } from '../data/species';
import { getBattleTeams } from '../game/battleTeams';
import type { Monster } from '../game/monster';
import {
  buildRankedOpponent,
  buildSampleRoster,
  getRanked,
  pickRankedOpponent,
  preparePlayerRoster,
  RANKED_LOSE_BP,
  rankedRules,
  rankedStandingOf,
  rankTierOf,
  recordRankedResult,
  selectCpuThree,
  type RankedMatchResult,
} from '../game/ranked';
import { RIBBONS } from '../game/ribbons';
import { writeSave } from '../save/save';
import { BattleTeamsScene } from '../ui/battleTeams';
import { RankedRecordScene } from '../ui/rankedRecord';
import { RankedReviewScene } from '../ui/rankedReview';
import { TeamPreviewScene } from '../ui/teamPreview';
import type { ScriptCtx } from '../world/types';

const RANKED_DESK = 'ランクバトル うけつけ';

const gameOf = (s: ScriptCtx): Promise<Game> => s.ext(({ game }) => game);

export interface RunRankedMatchOpts {
  /** 対戦相手を固定したい場合に指定（フリーマッチやデバッグ用）。省略時はレート帯に応じて自動マッチング */
  opponent?: RankedOpponentTeam;
  /** 自軍の 6 体ロスターを明示指定（バトルチーム／レンタル構築用。省略時は現在の手持ちを使用） */
  playerRoster?: Monster[];
  /** true のときレンタル構築扱い（マスターランク しょうめい証 の刻印対象外） */
  isRental?: boolean;
  /** true = レート・BP・戦績を記録する（既定 true）。false = フリー練習戦 */
  rated?: boolean;
  /** デバッグ用: ルール違反があっても 3 匹以上いれば強制開始したい場合 */
  allowRelaxedRoster?: boolean;
  /** true で試合終了直後に相手 6 体の型・もちもの答え合わせ画面を自動で開く（デバッグ起動用） */
  showReviewAfter?: boolean;
}

export interface RunRankedMatchOutcome {
  cancelled?: boolean;
  error?: string;
  opponent?: RankedOpponentTeam;
  cpuPicked?: RankedMember[];
  cpuPickedNames?: string[];
  won?: boolean;
  result?: RankedMatchResult;
}

/** 試合結果の相手 6 体の型・もちもの・技・選出を確認できる答え合わせ画面を開く */
export async function openRankedReview(game: Game, outcome: RunRankedMatchOutcome): Promise<void> {
  if (!outcome.opponent || !outcome.cpuPicked) return;
  await new Promise<void>((resolve) => {
    game.scenes.push(new RankedReviewScene(game, {
      opponent: outcome.opponent!,
      cpuPicked: outcome.cpuPicked!,
      won: !!outcome.won,
      result: outcome.result,
      onDone: resolve,
    }));
  });
}

/** 6→3 見せ合い選出 → 実戦バトルを 1 試合ぶん実行する（ロビー受付・デバッグ共通） */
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
  const recentIds = rk.history.slice(0, 12).map((h) => h.opponentId);
  const oppTeam = opts.opponent ?? pickRankedOpponent(rk.rating, seed, rk.lastOpponentId, recentIds);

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
  // レート戦はプレイヤーのレート帯に応じた AI 強度（AI2〜AI4）＆肩書・台詞ネタバレなしで純粋な情報戦に
  const opp = buildRankedOpponent(oppTeam, cpuThree, {
    playerRating: rated ? rk.rating : Math.max(rk.rating, 1800),
    hideSpoiler: true,
  });
  const res = await startFacilityBattle(game, opp, picked, 'single', {
    previewRoster: [roster.map((m) => m.species), oppTeam.team.map((m) => m.species)],
    allowForfeit: true,
  });
  const won = res === 'win';
  const cpuPicked = [...cpuThree];
  const cpuPickedNames = cpuThree.map((m) => SPECIES[m.species]?.name ?? m.species);

  let outcome: RunRankedMatchOutcome;
  if (rated) {
    const result = recordRankedResult(game.save, oppTeam, won, {
      cpuPickedSpecies: cpuThree.map((m) => m.species),
      playerPickedSpecies: picked.map((m) => m.species),
      ribbonSpecies: opts.isRental ? undefined : roster.map((m) => m.species),
    });
    await writeSave(game.save, game.slot).catch(() => {});
    outcome = { opponent: oppTeam, cpuPicked, cpuPickedNames, won, result };
  } else {
    outcome = { opponent: oppTeam, cpuPicked, cpuPickedNames, won };
  }
  if (opts.showReviewAfter) {
    await openRankedReview(game, outcome);
  }
  return outcome;
}

/** 試合結果のメッセージ（レート・順位・昇格・BP・マスターリボン）を整形して表示する */
async function announceRankedOutcome(s: ScriptCtx, out: RunRankedMatchOutcome): Promise<void> {
  const r = out.result!;
  const sign = r.delta >= 0 ? `+${r.delta}` : `${r.delta}`;
  const promo = r.promoted ? `\nランクアップ！ 「${r.tierAfter.name}」に しょうきゅう した！` : '';
  const peak = r.newPeak ? '（さいこう レート こうしん！）' : '';
  await s.say(
    `${r.won ? 'しょうり！' : 'はいぼく……'} ${out.opponent!.name}（${out.opponent!.archetype}）\nあいての せんしゅつ: ${out.cpuPickedNames!.join('・')}\nレート: ${r.ratingBefore} → ${r.ratingAfter}（${sign}）${peak}${promo}\nじゅんい: ${r.rankAfter}い / ${r.totalPlayers}にん   +${r.bp}BP`,
    RANKED_DESK,
  );
  if (r.newRibbons.length) {
    const names = r.newRibbons.map((sp) => SPECIES[sp]?.name ?? sp).join('・');
    await s.say(`マスターランクでの しょうりを たたえ、\n${names} に 「${RIBBONS.ranked_master.name}」が きざまれた！`, RANKED_DESK);
  }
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

/** バトルチーム（最大 6 体・ボックス横断）を呼び出す。未登録なら管理画面への案内も行う */
async function pickSavedRankedTeam(s: ScriptCtx, game: Game): Promise<Monster[] | null> {
  const hasAny = getBattleTeams(game.save).some(Boolean);
  if (!hasAny) {
    const openMgr = await s.yesno('バトルチームが まだ とうろくされて いません。\nいま チーム管理画面を ひらいて 登録しますか？');
    if (!openMgr) return null;
    await s.ext(({ game: g }) => new Promise<void>((res) => {
      g.scenes.push(new BattleTeamsScene(g, 'manage', { onClose: res }));
    }));
    if (!getBattleTeams(game.save).some(Boolean)) return null;
  }
  return s.ext(({ game: g }) => new Promise<Monster[] | null>((res) => {
    g.scenes.push(new BattleTeamsScene(g, 'pick', {
      rules: rankedRules(),
      rankedPick: true,
      onPick: res,
    }));
  }));
}

/** かざしるべの館ロビー：6→3 見せ合いランクバトル専用カウンター */
export async function rankedDeskScript(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  const rk = getRanked(game.save);
  const tier = rankTierOf(rk.rating);
  const st = rankedStandingOf(rk.rating);
  await s.say(
    `こちらは「ランクバトル」の うけつけ です！\n6ひきの みせあい から 3ひきを えらぶ 1せんごとの しんけん しょうぶ。\nげんざい: ${tier.name}（R${rk.rating} ／ ${st.rank}い ／ ${rk.wins}しょう ${rk.losses}はい）`,
    RANKED_DESK,
  );

  for (;;) {
    const c = await s.choose('どの メニューを えらびますか？', [
      'ランクマッチ（てもちで ちょうせん）',
      'バトルチームで ランク戦（ボックスからも OK）',
      `レンタル 6体構築で ランク戦（${RANKED_SAMPLE_PARTIES.length}構築）`,
      'フリーマッチ（構築を選んで練習）',
      'ランク きろく を みる',
      'せつめいを きく',
      'やめる',
    ]);
    if (c < 0 || c === 6) {
      await s.say('またの ちょうせんを おまちして います！', RANKED_DESK);
      return;
    }

    if (c === 5) {
      await s.say(
        'ランクバトルは 連勝しばりの ない 1せんごとの レート戦です。\nてもち・バトルチーム（ボックス横断）・レンタル 6体構築から えらんで 3ひきを せんしゅつ します！',
        RANKED_DESK,
      );
      await s.say(
        'たいせん中は「あいて6たい」（START）で みせあい＆きしゅつ技・もちものを いつでも かくにん でき、\n「こうさん」で いさぎよく つぎの しあいへ すすむ ことも できます。',
        RANKED_DESK,
      );
      await s.say(
        `しょうりで ランクに おうじた BP、 まけても さんかしょう ${RANKED_LOSE_BP}BP を かくとく。\nマスターランク（R1800 いじょう）で じぶんの チームで かつと「${RIBBONS.ranked_master.name}」が きざまれます！`,
        RANKED_DESK,
      );
      continue;
    }

    if (c === 4) {
      await s.ext(({ game: g }) => new Promise<void>((res) => {
        g.scenes.push(new RankedRecordScene(g, res));
      }));
      continue;
    }

    if (c === 1) {
      // 保存済みバトルチーム（最大 6 体・ボックス横断）でランクマッチ
      const teamRoster = await pickSavedRankedTeam(s, game);
      if (!teamRoster) continue;
      for (;;) {
        const out = await s.ext(({ game: g }) => runRankedMatch(g, { playerRoster: teamRoster, rated: true }));
        if (out.error) { await s.say(out.error, RANKED_DESK); break; }
        if (out.cancelled) break;
        await announceRankedOutcome(s, out);
        const wantReview = await s.yesno('あいて 6ひきの 型・もちもの を みる？');
        if (wantReview) {
          await s.ext(({ game: g }) => openRankedReview(g, out));
        }
        const again = await s.yesno('このまま おなじ バトルチームで つぎの しあいへ すすみますか？');
        if (!again) break;
      }
      continue;
    }

    if (c === 2) {
      // レンタル 6 体構築でランクマッチ（手持ち不要ですぐ挑戦できる）
      const sample = await chooseSampleParty(s);
      if (!sample) continue;
      const rentalRoster = buildSampleRoster(sample, Date.now() >>> 0);
      for (;;) {
        const out = await s.ext(({ game: g }) => runRankedMatch(g, { playerRoster: rentalRoster, isRental: true, rated: true }));
        if (out.error) { await s.say(out.error, RANKED_DESK); break; }
        if (out.cancelled) break;
        await announceRankedOutcome(s, out);
        const wantReview = await s.yesno('あいて 6ひきの 型・もちもの を みる？');
        if (wantReview) {
          await s.ext(({ game: g }) => openRankedReview(g, out));
        }
        const again = await s.yesno(`このまま「${sample.archetype}」で つぎの しあいへ すすみますか？`);
        if (!again) break;
      }
      continue;
    }

    // 自前の手持ちを使う場合はチーム事前チェック
    let activeRoster: Monster[] | undefined;
    const check = preparePlayerRoster(game.save.party, rankedRules());
    if (!check.ok) {
      if (c === 3) {
        const useRental = await s.yesno(`${check.reason}\nかわりに レンタル 6体構築で れんしゅう しますか？`);
        if (!useRental) continue;
        const sample = await chooseSampleParty(s);
        if (!sample) continue;
        activeRoster = buildSampleRoster(sample, Date.now() >>> 0);
      } else {
        await s.say(`${check.reason}\n「バトルチーム」「レンタル 6体構築」か みぎの「きたえや」を ごりよう ください！`, RANKED_DESK);
        continue;
      }
    }

    if (c === 0) {
      // ランクマッチ（1 戦終了ごとにすぐ次戦へ進める）
      for (;;) {
        const out = await s.ext(({ game: g }) => runRankedMatch(g, { rated: true }));
        if (out.error) { await s.say(out.error, RANKED_DESK); break; }
        if (out.cancelled) break;
        await announceRankedOutcome(s, out);
        const wantReview = await s.yesno('あいて 6ひきの 型・もちもの を みる？');
        if (wantReview) {
          await s.ext(({ game: g }) => openRankedReview(g, out));
        }
        const again = await s.yesno('つぎの ランクマッチへ すすみますか？');
        if (!again) break;
      }
      continue;
    }

    if (c === 3) {
      // フリーマッチ: 代表 88 構築＋多様化ラダー 912 構築＋階層増強＆カスタムEV 200 構築（計 1,200 構築）
      const core = RANKED_TEAMS.slice(0, 16);
      const extra = RANKED_TEAMS.slice(16);
      const challengerPool = RANKED_EXPANSION_TEAMS.filter((t) => t.id.startsWith('ld_challenger_'));
      const apexPool = RANKED_EXPANSION_TEAMS.filter((t) => t.id.startsWith('ld_apex_'));
      const groups: { label: string; teams: readonly RankedOpponentTeam[] }[] = [
        { label: `公式サンプル・王道＆環境最先端（${RANKED_SAMPLE_PARTIES.slice(0, 8).length}構築）`, teams: RANKED_SAMPLE_PARTIES.slice(0, 8) },
        { label: `公式サンプル・新鋭＆特性シナジー（${RANKED_SAMPLE_PARTIES.slice(8, 14).length}構築）`, teams: RANKED_SAMPLE_PARTIES.slice(8, 14) },
        { label: `公式サンプル・重装＆サイクル軸（${RANKED_SAMPLE_PARTIES.slice(14).length}構築）`, teams: RANKED_SAMPLE_PARTIES.slice(14) },
        { label: `低迷型リベンジ＆環境カウンター構築（${extra.slice(44).length}構築）`, teams: extra.slice(44) },
        { label: `新規発掘・未開拓チャレンジャー構築（${extra.slice(36, 44).length}構築）`, teams: extra.slice(36, 44) },
        { label: `対環境トップ・アンチメタ構築（${extra.slice(28, 36).length}構築）`, teams: extra.slice(28, 36) },
        { label: `マスター・王道スタン＆役割集中（${extra.slice(0, 8).length}構築）`, teams: extra.slice(0, 8) },
        { label: `異戦術・脱出・毒菱・トリル・起点系（${extra.slice(8, 16).length}構築）`, teams: extra.slice(8, 16) },
        { label: `新天候・フィールド・未開拓エース＆中堅（${extra.slice(16, 28).length}構築）`, teams: extra.slice(16, 28) },
        { label: `基本アーキタイプ 16 構築（${core.length}構築）`, teams: core },
      ];
      const randomPools: { label: string; pool: readonly RankedOpponentTeam[] }[] = [
        { label: `カスタムEV最上位帯 おまかせ抽選（${apexPool.length}構築）`, pool: apexPool },
        { label: `チャレンジャー帯 おまかせ抽選（${challengerPool.length}構築）`, pool: challengerPool },
        { label: `多様化ラダーから おまかせ抽選（${RANKED_LADDER_POOL.length}構築）`, pool: RANKED_LADDER_POOL },
      ];
      const group = await s.choose('どの 構築グループと れんしゅう しますか？', [
        ...groups.map((g) => g.label),
        ...randomPools.map((r) => r.label),
        'やめる',
      ]);
      if (group < 0 || group >= groups.length + randomPools.length) continue;
      let target: RankedOpponentTeam;
      if (group >= groups.length) {
        const pool = randomPools[group - groups.length].pool;
        target = pool[Math.floor(Math.random() * pool.length)];
      } else {
        const slice = groups[group].teams;
        const pickIdx = await s.choose(
          'たいせん する あいてを えらんで ください（レート変動なし）。',
          [...slice.map((t) => `${t.name}：${t.archetype} (R${t.rating})`), 'やめる'],
        );
        if (pickIdx < 0 || pickIdx >= slice.length) continue;
        target = slice[pickIdx];
      }
      const out = await s.ext(({ game: g }) => runRankedMatch(g, { opponent: target, playerRoster: activeRoster, isRental: !!activeRoster, rated: false }));
      if (out.error) { await s.say(out.error, RANKED_DESK); continue; }
      if (out.cancelled) continue;
      await s.say(
        `フリーマッチ ${out.won ? 'しょうり！' : 'はいぼく……'}\nあいて: ${target.name}（${target.archetype}）\nせんしゅつ: ${out.cpuPickedNames!.join('・')}`,
        RANKED_DESK,
      );
      const wantReview = await s.yesno('あいて 6ひきの 型・もちもの を みる？');
      if (wantReview) {
        await s.ext(({ game: g }) => openRankedReview(g, out));
      }
    }
  }
}
