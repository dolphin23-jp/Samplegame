import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { ABILITIES } from '../src/data/abilities';
import { FACILITY_BANNED, formatSetEvs, resolveSetEvs } from '../src/data/facility';
import { ITEMS } from '../src/data/items';
import { canLearnTm, eggMovesOf, learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { NATURE_BY_ID } from '../src/data/natures';
import {
  ALL_RANKED_TEAMS,
  RANKED_DISCOVERED_TEAMS,
  RANKED_EXPANSION_TEAMS,
  RANKED_LADDER_POOL,
  RANKED_SAMPLE_PARTIES,
  RANKED_TEAMS,
} from '../src/data/rankedTeams';
import { AI4_CHALLENGES, resolveAiChallenge } from '../src/data/aiChallenges';
import { RANKED_EMPIRICAL_RATINGS } from '../src/data/rankedRatings';
import { EXTRA_COMPETITIVE_SETS } from '../src/data/rankedSets';
import { SPECIES } from '../src/data/species';
import { monsterFromSet } from '../src/game/facility';
import {
  allLegalHeldItems,
  allRankedLegalSpecies,
  buildLegalCustomMember,
  convertTeamToCustomCopy,
  copyRentalToBattleTeam,
  duplicateItemOwners,
  duplicateSpeciesSet,
  getBattleTeams,
  isCustomBattleTeam,
  replaceCustomTeamMember,
  resolveRankedBattleTeam,
  saveBattleTeam,
  saveCurrentPartyAsTeam,
  setCustomTeamMemberItem,
  swapCustomTeamOrder,
} from '../src/game/battleTeams';
import {
  buildRankedOpponent,
  buildSampleRoster,
  findRankedTeam,
  findSampleParty,
  getRanked,
  getRankedBattleLogs,
  loadSamplePartyIntoSave,
  pickRankedOpponent,
  preparePlayerRoster,
  RANKED_INIT_RATING,
  RANKED_LOSE_BP,
  RANKED_MASTER_RATING,
  rankedAiLevelOf,
  rankedNeutralIntro,
  rankedNeutralTitle,
  rankedStandingOf,
  rankTierOf,
  recordRankedResult,
  selectCpuThree,
} from '../src/game/ranked';
import {
  buildRankedLogsExport,
  RANKED_LOG_LIMIT,
  RankedBattleLogRecorder,
  rankedLogFileName,
  summarizeRankedLogs,
} from '../src/game/rankedLog';
import { createMonster, maxHp } from '../src/game/monster';
import { ribbonsOf } from '../src/game/ribbons';
import { BOX_SIZE, newSave } from '../src/save/save';
import { buildEnemyPreviewIntel } from '../src/ui/battleIntel';
import { buildRatingSeries } from '../src/ui/rankedRecord';
import { cardRows } from '../src/ui/trainerCard';
import { MAPS as FACILITY_MAPS } from '../src/world/maps/facility';

describe('6→3 ランクバトル（みせあい）', () => {
  it('全 1,200 構築（代表 80 ＋公式サンプル 20 ＋多様化ラダー 900 ＋階層増強＆カスタムEV 200 ＝ 7,200 体）と拡張セットがルール・技・特性・重複なしを満たす', () => {
    expect(RANKED_TEAMS.length).toBe(80);
    expect(RANKED_SAMPLE_PARTIES.length).toBe(20);
    expect(RANKED_LADDER_POOL.length).toBe(900);
    expect(RANKED_EXPANSION_TEAMS.length).toBe(200);
    // 型発掘（tools/dev/meta_forge.mts）で 確かめられた 派生構築は 自動で 追加される（上限なし）
    expect(ALL_RANKED_TEAMS.length).toBe(1200 + RANKED_DISCOVERED_TEAMS.length);
    for (const t of RANKED_DISCOVERED_TEAMS) expect(t.id.startsWith('dsc_g'), t.id).toBe(true);
    const banned = new Set(FACILITY_BANNED);
    const ids = new Set<string>();

    // 拡張セットライブラリ単体の合法性も検証
    for (const m of EXTRA_COMPETITIVE_SETS) {
      const sp = SPECIES[m.species];
      expect(sp, `extraSet: unknown species ${m.species}`).toBeTruthy();
      expect(banned.has(m.species), `extraSet: banned ${m.species}`).toBe(false);
      expect(ITEMS[m.item], `extraSet: unknown item ${m.item}`).toBeTruthy();
      const validAbilities = [...sp.abilities, ...(sp.hidden ? [sp.hidden] : [])];
      expect(validAbilities, `extraSet: ${m.species} cannot have ${m.ability}`).toContain(m.ability);
      expect(NATURE_BY_ID[m.nature], `extraSet: unknown nature ${m.nature}`).toBeTruthy();
      expect(new Set(m.moves).size, `extraSet: ${m.species} dup moves`).toBe(4);
      const learnable = new Set([...learnsetOf(sp).map(([, id]) => id), ...eggMovesOf(sp)]);
      for (const mv of m.moves) {
        expect(MOVES[mv], `extraSet: unknown move ${mv}`).toBeTruthy();
        expect(learnable.has(mv) || canLearnTm(sp, mv), `extraSet: ${m.species} cannot learn ${mv}`).toBe(true);
      }
    }

    for (const t of ALL_RANKED_TEAMS) {
      expect(ids.has(t.id), `duplicate team id ${t.id}`).toBe(false);
      ids.add(t.id);
      expect(t.team.length).toBe(6);

      const seenSpecies = new Set<string>();
      const seenItems = new Set<string>();
      for (const m of t.team) {
        const sp = SPECIES[m.species];
        expect(sp, `${t.id}: unknown species ${m.species}`).toBeTruthy();
        expect(banned.has(m.species), `${t.id}: banned ${m.species}`).toBe(false);
        expect(seenSpecies.has(m.species), `${t.id}: dup species ${m.species}`).toBe(false);
        seenSpecies.add(m.species);

        expect(ITEMS[m.item], `${t.id}: unknown item ${m.item}`).toBeTruthy();
        expect(seenItems.has(m.item), `${t.id}: dup item ${m.item}`).toBe(false);
        seenItems.add(m.item);

        expect(ABILITIES[m.ability], `${t.id}: unknown ability ${m.ability}`).toBeTruthy();
        const validAbilities = [...sp.abilities, ...(sp.hidden ? [sp.hidden] : [])];
        expect(validAbilities, `${t.id}: ${m.species} cannot have ${m.ability}`).toContain(m.ability);

        expect(NATURE_BY_ID[m.nature], `${t.id}: unknown nature ${m.nature}`).toBeTruthy();
        expect(m.moves.length).toBe(4);
        expect(new Set(m.moves).size, `${t.id}: ${m.species} dup moves`).toBe(4);
        const learnable = new Set([
          ...learnsetOf(sp).map(([, id]) => id),
          ...eggMovesOf(sp),
        ]);
        for (const mv of m.moves) {
          expect(MOVES[mv], `${t.id}: unknown move ${mv}`).toBeTruthy();
          const ok = learnable.has(mv) || canLearnTm(sp, mv);
          expect(ok, `${t.id}: ${m.species} cannot learn ${mv}`).toBe(true);
        }
      }
    }
  });

  it('公式サンプル 20 構築は即戦ロスター生成および安全な手持ちロード（元手持ちのボックス退避）ができる', () => {
    for (const sample of RANKED_SAMPLE_PARTIES) {
      expect(findSampleParty(sample.id)?.id).toBe(sample.id);
      expect(findRankedTeam(sample.id)?.id).toBe(sample.id);
      const roster = buildSampleRoster(sample, 42);
      expect(roster.length).toBe(6);
      expect(roster.every((m) => m.level === 50 && m.hp === maxHp(m))).toBe(true);
      expect(preparePlayerRoster(roster).ok).toBe(true);
    }

    // 元のストーリー手持ちを全回復してボックスへ安全退避したうえで 6 体をロードする
    const save = newSave();
    const storyMon1 = createMonster('ponha', 12);
    const storyMon2 = createMonster('hokuchi', 14);
    storyMon1.hp = 1;
    save.party.push(storyMon1, storyMon2);

    const res = loadSamplePartyIntoSave(save, RANKED_SAMPLE_PARTIES[2]); // 雪＆毒氷しもやけ
    expect(res.ok).toBe(true);
    expect(res.stashedCount).toBe(2);
    expect(save.party.length).toBe(6);
    expect(save.party[0].species).toBe('akitsuyu');
    expect(save.party.every((m) => m.level === 50)).toBe(true);
    expect(save.boxes[0]).toContain(storyMon1);
    expect(save.boxes[0]).toContain(storyMon2);
    expect(storyMon1.hp).toBe(maxHp(storyMon1));

    // ボックス空き不足時は元手持ちを消さずに安全にエラーを返す
    const fullSave = newSave();
    fullSave.party.push(createMonster('ponha', 10), createMonster('hokuchi', 10));
    for (const box of fullSave.boxes) {
      while (box.length < BOX_SIZE) box.push(createMonster('kororin', 5));
    }
    const fail = loadSamplePartyIntoSave(fullSave, RANKED_SAMPLE_PARTIES[0]);
    expect(fail.ok).toBe(false);
    expect(fullSave.party[0].species).toBe('ponha');
  });

  it('CPU 6→3 選出 AI v2 は相手 6 体に応じた 3 体を選び、レート帯別 AI とネタバレ防止を適用する', () => {
    const playerRoster = [
      createMonster('oobake', 50, { item: 'moss' }),
      createMonster('hibanagiri', 50, { item: 'power_orb' }),
      createMonster('narukamo', 50, { item: 'one_scarf' }),
      createMonster('sunahayate', 50, { item: 'one_band' }),
      createMonster('nagiuta', 50, { item: 'battle_vest' }),
      createMonster('kagurabi', 50, { item: 'endure_sash' }),
    ];

    for (const team of ALL_RANKED_TEAMS) {
      const picked = selectCpuThree(team, playerRoster, 42, 1850);
      expect(picked.length).toBe(3);
      expect(new Set(picked.map((x) => x.species)).size).toBe(3);

      const opp = buildRankedOpponent(team, picked, { playerRating: 1850, hideSpoiler: true });
      expect(opp.trainer.ai).toBe(4);
      expect(opp.trainer.party.length).toBe(3);
      expect(opp.sets.length).toBe(3);
    }

    // レート帯別 AI 強度（ブロンズ〜シルバー下位 AI2 / シルバー〜ゴールド AI3 / プラチナ〜マスター AI4）
    expect(rankedAiLevelOf(1400)).toBe(2);
    expect(rankedAiLevelOf(1499)).toBe(2);
    expect(rankedAiLevelOf(1500)).toBe(3);
    expect(rankedAiLevelOf(1649)).toBe(3);
    expect(rankedAiLevelOf(1650)).toBe(4);
    expect(rankedAiLevelOf(1900)).toBe(4);

    // 試合前ネタバレ排除: 天候やトリルの肩書・開戦台詞が隠され、階級ベースの汎用肩書＆汎用台詞になる
    const rainTeam = RANKED_TEAMS.find((t) => t.id === 'rain_tempest')!;
    const rainPicked = selectCpuThree(rainTeam, playerRoster, 1, 1850);
    const hiddenOpp = buildRankedOpponent(rainTeam, rainPicked, { playerRating: 1520, hideSpoiler: true });
    expect(hiddenOpp.trainer.ai).toBe(3);
    expect(hiddenOpp.trainer.cls).toBe(`${rankedNeutralTitle(rainTeam.rating)} (R${rainTeam.rating})`);
    expect(hiddenOpp.trainer.cls).not.toContain('てんこう');
    expect(hiddenOpp.trainer.intro).toBe(rankedNeutralIntro(rainTeam.id));
    expect(hiddenOpp.trainer.intro).not.toContain('あめ');

    const bronzeOpp = buildRankedOpponent(rainTeam, rainPicked, { playerRating: 1420, hideSpoiler: false });
    expect(bronzeOpp.trainer.ai).toBe(2);
    expect(bronzeOpp.trainer.cls).toContain(rainTeam.cls);
    expect(bronzeOpp.trainer.intro).toBe(rainTeam.intro);

    // 雨パはマスター帯で雨始動（raiun）＋すいすいエースのシナジー選出を高評価する
    const fireHeavyPlayer = [
      createMonster('hibanagiri', 50),
      createMonster('enzan', 50),
      createMonster('kagariga', 50),
      createMonster('noroshigami', 50),
      createMonster('hibanryu', 50),
      createMonster('yuagari', 50),
    ];
    const rainPickedVsFire = selectCpuThree(rainTeam, fireHeavyPlayer, 1, 1850);
    expect(rainPickedVsFire.some((m) => m.species === 'raiun')).toBe(true);
    expect(rainPickedVsFire.some((m) => m.ability === 'swift_swim')).toBe(true);
  }, 15000);

  it('プレイヤーの 6 体登録チェックは元手持ちを汚さず Lv50 コピーを返し、ルール違反を検出する', () => {
    const valid = [
      createMonster('oobake', 20, { item: 'moss' }),
      createMonster('hibanagiri', 22, { item: 'power_orb' }),
      createMonster('narukamo', 24, { item: 'one_scarf' }),
      createMonster('kazamidori', 26, { item: 'heavy_boots' }),
    ];
    valid[0].hp = 1;
    const res = preparePlayerRoster(valid);
    expect(res.ok).toBe(true);
    expect(res.roster.length).toBe(4);
    expect(res.roster.every((m) => m.level === 50)).toBe(true);
    expect(valid[0].level).toBe(20);
    expect(valid[0].hp).toBe(1);

    // 2 匹以下・重複・禁止伝説を拒否
    expect(preparePlayerRoster(valid.slice(0, 2)).ok).toBe(false);
    expect(preparePlayerRoster([valid[0], createMonster('oobake', 30), valid[2]]).ok).toBe(false);
    expect(preparePlayerRoster([valid[0], createMonster('hikeri', 30, { item: 'moss' }), valid[2]]).ok).toBe(false);
    expect(preparePlayerRoster([valid[0], valid[1], createMonster('amakakeru', 50)]).ok).toBe(false);
  });

  it('レート戦は 1 戦ごとに Elo レート・階級・BP・履歴を更新し、連勝リセットなしで継続できる', () => {
    const save = newSave();
    const rk = getRanked(save);
    expect(rk.rating).toBe(RANKED_INIT_RATING);
    expect(rankTierOf(rk.rating).id).toBe('silver');

    const opp = RANKED_TEAMS[0]; // R1880
    const winRes = recordRankedResult(save, opp, true);
    expect(winRes.won).toBe(true);
    expect(winRes.delta).toBeGreaterThanOrEqual(8);
    expect(winRes.ratingAfter).toBe(RANKED_INIT_RATING + winRes.delta);
    expect(winRes.bp).toBeGreaterThanOrEqual(5);
    expect(rk.wins).toBe(1);
    expect(rk.losses).toBe(0);
    expect(rk.peakRating).toBe(winRes.ratingAfter);
    expect(rk.history.length).toBe(1);

    // 敗北でも参加賞 BP が入り、レートは下限を下回らない
    const loseRes = recordRankedResult(save, opp, false);
    expect(loseRes.won).toBe(false);
    expect(loseRes.delta).toBeLessThan(0);
    expect(loseRes.bp).toBe(RANKED_LOSE_BP);
    expect(rk.losses).toBe(1);
    expect(rk.history.length).toBe(2);

    // マッチングは前回・直近の相手を連続で避ける
    const nextOpp = pickRankedOpponent(rk.rating, 999, opp.id);
    expect(nextOpp.id).not.toBe(opp.id);
    const recent = [ALL_RANKED_TEAMS[0].id, ALL_RANKED_TEAMS[1].id, ALL_RANKED_TEAMS[2].id];
    const nextNonRecent = pickRankedOpponent(1880, 12345, recent[0], recent);
    expect(recent).not.toContain(nextNonRecent.id);

    // ランク帯昇格の確認
    expect(rankTierOf(1800).id).toBe('master');
    expect(rankTierOf(1650).id).toBe('platinum');
    expect(rankTierOf(1550).id).toBe('gold');
  });

  it('パーティ多様性・型バリエーション: 完全クローン構築がなく、高採用率モンスターは多彩な型を持つ', () => {
    const exactSigs = new Set<string>();
    const rosterCounts = new Map<string, number>();
    const spStats = new Map<string, { count: number; sets: Set<string>; items: Set<string> }>();
    for (const t of ALL_RANKED_TEAMS) {
      const exactSig = t.team
        .map((m) => `${m.species}|${m.ability}|${m.item}|${m.ev}|${[...m.moves].sort().join(',')}`)
        .sort()
        .join('##');
      expect(exactSigs.has(exactSig), `duplicate exact 6-set team in ${t.id}`).toBe(false);
      exactSigs.add(exactSig);
      const rSig = t.team.map((m) => m.species).sort().join('|');
      rosterCounts.set(rSig, (rosterCounts.get(rSig) ?? 0) + 1);
      expect(rosterCounts.get(rSig)!, `too many identical 6-species rosters: ${rSig}`).toBeLessThanOrEqual(6);
      for (const m of t.team) {
        if (!spStats.has(m.species)) spStats.set(m.species, { count: 0, sets: new Set(), items: new Set() });
        const st = spStats.get(m.species)!;
        st.count++;
        st.sets.add(`${m.ability}|${m.item}|${m.ev}|${[...m.moves].sort().join(',')}`);
        st.items.add(m.item);
      }
    }
    // 80 回以上採用されるトップメタ常連は最低 6 種類以上の異なる型・4 種類以上の持ち物を持つ
    const topStaples = [...spStats.entries()].filter(([, st]) => st.count >= 80);
    expect(topStaples.length).toBeGreaterThanOrEqual(12);
    for (const [id, st] of topStaples) {
      expect(st.sets.size, `${id} (${st.count}回採用) の型バリエーションが少なすぎる`).toBeGreaterThanOrEqual(6);
      expect(st.items.size, `${id} (${st.count}回採用) の持ち物バリエーションが少なすぎる`).toBeGreaterThanOrEqual(4);
    }
  });

  it('全 1,200 構築が実測 Elo キャリブレーション済みで、5 階級すべてと 1950+ 最上位帯に厚く分布し、対戦履歴は最大 30 件保持される', () => {
    const tierCounts = new Map<string, number>();
    let gm1950 = 0;
    for (const t of ALL_RANKED_TEAMS) {
      const cal = RANKED_EMPIRICAL_RATINGS[t.id];
      expect(cal, `missing empirical rating for ${t.id}`).toBeDefined();
      expect(t.rating).toBe(cal);
      expect(t.rating).toBeGreaterThanOrEqual(1350);
      expect(t.rating).toBeLessThanOrEqual(2100);
      if (t.rating >= 1950) gm1950++;
      const tier = rankTierOf(t.rating).id;
      tierCounts.set(tier, (tierCounts.get(tier) ?? 0) + 1);
    }
    expect(tierCounts.get('bronze') ?? 0).toBeGreaterThanOrEqual(50);
    expect(tierCounts.get('silver') ?? 0).toBeGreaterThanOrEqual(100);
    expect(tierCounts.get('gold') ?? 0).toBeGreaterThanOrEqual(200);
    expect(tierCounts.get('platinum') ?? 0).toBeGreaterThanOrEqual(350);
    expect(tierCounts.get('master') ?? 0).toBeGreaterThanOrEqual(150);
    expect(gm1950).toBeGreaterThanOrEqual(15);

    // 対戦履歴が 12 件以上（最大 30 件）保持されることを確認
    const save = newSave();
    for (let i = 0; i < 35; i++) {
      recordRankedResult(save, ALL_RANKED_TEAMS[i], i % 2 === 0);
    }
    expect(getRanked(save).history.length).toBe(30);
  });

  it('かざしるべの館ロビーにランクバトル専用受付（desk_ranked）が配置されている', () => {
    const lobby = FACILITY_MAPS.find((m) => m.id === 'kazashirube_lobby');
    expect(lobby).toBeTruthy();
    const npc = lobby?.objects?.find((o) => o.kind === 'npc' && o.id === 'desk_ranked');
    expect(npc).toBeTruthy();
  });

  it('Phase 1: ランク戦のこうさん（降参）と戦闘中あいて6たい既出インスペクタがフェアに動作する', () => {
    const p1 = createMonster('sunahayate', 50, { item: 'one_band', moves: ['ooyure', 'hayabusa_otoshi', 'togari_iwa', 'hayate_gotoku'] });
    const p2 = createMonster('kagurabi', 50, { item: 'one_scarf' });
    const p3 = createMonster('nagiuta', 50, { item: 'battle_vest' });

    const e1 = createMonster('raiun', 50, { item: 'air_balloon', moves: ['inazuma_gaeri', 'ookaze_uzu', 'ooikazuchi', 'hane_tatamu'] });
    e1.ability = 'drizzle';
    const e2 = createMonster('narukamo', 50, { item: 'one_glasses' });
    e2.ability = 'swift_swim';
    const e3 = createMonster('hibasami', 50, { item: 'moss' });
    e3.ability = 'flash_fire';
    const previewOpp = ['raiun', 'narukamo', 'hibasami', 'shiokaze', 'minasoko', 'kagurabi'];

    // allowForfeit: false では降参不可
    const noForfeitBattle = new Battle({
      player: [p1, p2, p3],
      enemy: [e1, e2, e3],
      kind: 'trainer',
      playerName: 'ソラ',
      trainerName: 'アマギ',
      aiLevel: 3,
      previewRoster: [['sunahayate', 'kagurabi', 'nagiuta', 'hibasami', 'tsuchihime', 'arashiwashi'], previewOpp],
    });
    noForfeitBattle.start();
    expect(noForfeitBattle.canForfeit()).toBe(false);
    expect(noForfeitBattle.forfeit()).toEqual([]);

    // allowForfeit: true のランク戦では開始直後に先発のみ判明し、未登場 5 体は選出済みでも完全秘匿される
    const b = new Battle({
      player: [p1, p2, p3],
      enemy: [e1, e2, e3],
      kind: 'trainer',
      playerName: 'ソラ',
      trainerName: 'アマギ',
      aiLevel: 3,
      allowForfeit: true,
      previewRoster: [['sunahayate', 'kagurabi', 'nagiuta', 'hibasami', 'tsuchihime', 'arashiwashi'], previewOpp],
    });
    b.start();

    const intel = buildEnemyPreviewIntel(b);
    expect(intel.length).toBe(6);
    // 先発 raiun は登場済み・あめふらし発動・ふうせん発動で公開
    expect(intel[0].species).toBe('raiun');
    expect(intel[0].state).toBe('active');
    expect(intel[0].abilityId).toBe('drizzle');
    expect(intel[0].itemId).toBe('air_balloon');
    expect(intel[0].itemConsumed).toBe(false);
    // 選出済み控え narukamo / hibasami は未登場なので非選出 3 体と区別できない
    for (let i = 1; i < 6; i++) {
      expect(intel[i].state).toBe('unseen');
      expect(intel[i].abilityId).toBeNull();
      expect(intel[i].itemId).toBeNull();
      expect(intel[i].hpRatio).toBeNull();
      expect(intel[i].knownMoves).toEqual([]);
    }

    // 降参すると lose で終了イベントが発行される
    expect(b.canForfeit()).toBe(true);
    const evs = b.forfeit();
    expect(b.ended).toBe(true);
    expect(b.result).toBe('lose');
    expect(evs.some((e) => e.t === 'end' && e.result === 'lose')).toBe(true);
    expect(b.canForfeit()).toBe(false);
  });

  it('Phase 1: 6 体ランク用バトルチームプリセットがボックス横断で保存・解決・検証できる', () => {
    const save = newSave();
    const mons = [
      createMonster('sunahayate', 35, { item: 'one_band' }),
      createMonster('kagurabi', 36, { item: 'one_scarf' }),
      createMonster('nagiuta', 37, { item: 'battle_vest' }),
      createMonster('hibasami', 38, { item: 'moss' }),
      createMonster('tsuchihime', 39, { item: 'clear_amulet' }),
      createMonster('arashiwashi', 40, { item: 'heavy_boots' }),
    ];
    save.party.push(...mons);

    const saved = saveCurrentPartyAsTeam(save, 0, 'ranked', 'ランク用');
    expect(saved).toBeTruthy();
    expect(saved!.format).toBe('ranked');
    expect(saved!.members.length).toBe(6);

    // 手持ちからボックスへ預けても UID 解決で Lv50 の 6 体ロスターとしてそのまま出場可能
    const moved = save.party.splice(3, 3);
    save.boxes[0].push(...moved);
    const loaded = getBattleTeams(save)[0]!;
    expect(loaded.format).toBe('ranked');

    const res = resolveRankedBattleTeam(save, loaded);
    expect(res.ready).toBe(true);
    expect(res.roster.length).toBe(6);
    expect(res.roster.every((m) => m.level === 50)).toBe(true);
    // 元のモンスターのレベルは汚染しない
    expect(mons[0].level).toBe(35);

    // 持ち物重複が発生した場合はルール違反として拒否される
    mons[1].item = 'one_band';
    expect(resolveRankedBattleTeam(save, loaded).ready).toBe(false);
  });

  it('Phase 2: 仮想順位・履歴推移・マスターランクリボン刻印・トレーナーカード連携が正しく動作する', () => {
    const save = newSave();
    // 未対戦時はトレーナーカードにランク戦行が出ない
    expect(cardRows(save).some(([k]) => k === 'ランク戦')).toBe(false);

    // 仮想順位の単調性と上限確認
    const stLow = rankedStandingOf(1400);
    const stMid = rankedStandingOf(1700);
    const stTop = rankedStandingOf(2500);
    expect(stTop.rank).toBe(1);
    expect(stTop.total).toBe(ALL_RANKED_TEAMS.length + 1);
    expect(stMid.rank).toBeLessThan(stLow.rank);
    expect(stTop.rank).toBeLessThan(stMid.rank);

    // マスター未満での勝利ではマスターランクリボンは付かない
    const rk = getRanked(save);
    const opp = RANKED_TEAMS[0];
    const r1 = recordRankedResult(save, opp, true, {
      cpuPickedSpecies: [opp.team[0].species, opp.team[1].species, opp.team[2].species],
      playerPickedSpecies: ['sunahayate', 'kagurabi', 'nagiuta'],
      ribbonSpecies: ['sunahayate', 'kagurabi', 'nagiuta'],
    });
    expect(r1.newRibbons).toEqual([]);
    expect(ribbonsOf(save, 'sunahayate')).not.toContain('ranked_master');
    expect(rk.history[0].cpuPickedSpecies).toEqual([opp.team[0].species, opp.team[1].species, opp.team[2].species]);

    // 対戦後はトレーナーカードにランク戦行（階級・レート・順位）が表示される
    const rows = cardRows(save);
    const rkRow = rows.find(([k]) => k === 'ランク戦');
    expect(rkRow).toBeTruthy();
    expect(rkRow![1]).toContain(`R${rk.rating}`);
    expect(rkRow![1]).toContain(`${r1.rankAfter}い`);

    // レンタル（ribbonSpecies 省略）でマスター勝利してもリボンは付かない
    rk.rating = RANKED_MASTER_RATING;
    const rRental = recordRankedResult(save, opp, true, {
      cpuPickedSpecies: [opp.team[0].species, opp.team[1].species, opp.team[2].species],
    });
    expect(rRental.newRibbons).toEqual([]);

    // 自前チームでマスター勝利するとマスターランクリボン（ranked_master）が刻印される
    const rMaster = recordRankedResult(save, opp, true, {
      cpuPickedSpecies: [opp.team[0].species, opp.team[1].species, opp.team[2].species],
      ribbonSpecies: ['sunahayate', 'kagurabi', 'nagiuta'],
    });
    expect(rMaster.newRibbons).toEqual(['sunahayate', 'kagurabi', 'nagiuta']);
    expect(ribbonsOf(save, 'sunahayate')).toContain('ranked_master');

    // レート推移配列は時系列順で末尾が現在レートに一致する
    const series = buildRatingSeries(rk.history, rk.rating);
    expect(series.length).toBe(rk.history.length + 1);
    expect(series[series.length - 1]).toBe(rk.rating);
  });

  it('Phase 3: 追加 200 構築（チャレンジャー 100 ＋カスタム EV 最上位 100）の努力値調整が合法で個体生成・表記へ正確に反映される', () => {
    const challengers = RANKED_EXPANSION_TEAMS.filter((t) => t.id.startsWith('ld_challenger_'));
    const apex = RANKED_EXPANSION_TEAMS.filter((t) => t.id.startsWith('ld_apex_'));
    expect(challengers.length).toBe(100);
    expect(apex.length).toBe(100);

    let customEvTeams = 0;
    for (const t of ALL_RANKED_TEAMS) {
      let hasCustom = false;
      for (const m of t.team) {
        const evs = resolveSetEvs(m);
        const vals = [evs.hp ?? 0, evs.atk ?? 0, evs.def ?? 0, evs.spa ?? 0, evs.spd ?? 0, evs.spe ?? 0];
        for (const v of vals) {
          expect(Number.isInteger(v), `${t.id}:${m.species} non-integer EV`).toBe(true);
          expect(v, `${t.id}:${m.species} EV out of bounds`).toBeGreaterThanOrEqual(0);
          expect(v, `${t.id}:${m.species} EV > 252`).toBeLessThanOrEqual(252);
        }
        const sum = vals.reduce((a, b) => a + b, 0);
        expect(sum, `${t.id}:${m.species} EV sum > 510`).toBeLessThanOrEqual(510);
        if (m.customEvs) hasCustom = true;
      }
      if (hasCustom) customEvTeams++;
    }
    expect(customEvTeams).toBeGreaterThanOrEqual(100);

    // カスタム EV 付きメンバーが monsterFromSet と formatSetEvs へ正しく反映される
    const sampleApexMember = apex[0].team.find((m) => !!m.customEvs)!;
    expect(sampleApexMember).toBeTruthy();
    const mon = monsterFromSet(sampleApexMember, 50, 1, 77);
    const resolved = resolveSetEvs(sampleApexMember);
    expect(mon.evs).toEqual({
      hp: resolved.hp ?? 0,
      atk: resolved.atk ?? 0,
      def: resolved.def ?? 0,
      spa: resolved.spa ?? 0,
      spd: resolved.spd ?? 0,
      spe: resolved.spe ?? 0,
    });
    const formatted = formatSetEvs(sampleApexMember);
    expect(formatted).not.toBe(sampleApexMember.ev);
    expect(formatted).toMatch(/[HABCDS]\d+/);
  });

  it('公式レンタル 20 構築を自分のバトルチーム枠へコピー保存し、手持ち・ボックスを汚さず自由に改変・出撃できる', () => {
    const save = newSave();
    const storyMon = createMonster('ponha', 8);
    save.party.push(storyMon);
    // ボックスが満杯でもレンタルコピーは失敗せず保存できる
    for (const box of save.boxes) {
      while (box.length < BOX_SIZE) box.push(createMonster('kororin', 5));
    }

    const sample = RANKED_SAMPLE_PARTIES[0]; // 新BIG5 最終環境ハイブリッド
    const copied = copyRentalToBattleTeam(save, sample, 0, 'じぶんの新BIG5', 123);
    expect(copied).toBeTruthy();
    expect(isCustomBattleTeam(copied)).toBe(true);
    expect(copied!.sourceRentalId).toBe(sample.id);
    expect(copied!.customMonsters?.length).toBe(6);

    // ストーリー手持ち・バッグには一切影響しない
    expect(save.party.length).toBe(1);
    expect(save.party[0].species).toBe('ponha');
    const resolved0 = resolveRankedBattleTeam(save, copied!);
    expect(resolved0.ready).toBe(true);
    expect(resolved0.roster.length).toBe(6);
    expect(resolved0.roster[0].species).toBe('yabusame');

    // 持ち物変更・重複検知・種族入替・並び替え・改変保存
    const working = copied!.customMonsters!.map((m) => structuredClone(m));
    expect(allLegalHeldItems().length).toBeGreaterThan(20);
    expect(allRankedLegalSpecies()).not.toContain('amakakeru');
    expect(buildLegalCustomMember('amakakeru')).toBeNull();

    // 不正アイテム（held なし）は拒否、重複アイテムはルール検証で弾かれる
    expect(setCustomTeamMemberItem(working, 0, 'kizu_kusuri')).toBe(false);
    const slot1Item = working[1].item!;
    expect(setCustomTeamMemberItem(working, 0, slot1Item)).toBe(true);
    expect(duplicateItemOwners(working, 0).has(slot1Item)).toBe(true);
    expect(preparePlayerRoster(working).ok).toBe(false);

    // 重複を解消し、6枠目を別の合法種族（例: gouriki）へ入替＋並び替え
    expect(setCustomTeamMemberItem(working, 0, 'one_glasses')).toBe(true);
    const usedItems = new Set<string>(duplicateItemOwners(working, 5).keys());
    const replacement = buildLegalCustomMember('gouriki', { usedItems, seed: 9 });
    expect(replacement).toBeTruthy();
    expect(replacement!.level).toBe(50);
    expect(replaceCustomTeamMember(working, 5, replacement!)).toBe(true);
    expect(duplicateSpeciesSet(working, 0).has('gouriki')).toBe(true);
    expect(swapCustomTeamOrder(working, 0, 5)).toBe(true);
    expect(working[0].species).toBe('gouriki');

    // 保存して再読込＆ランク戦検証
    saveBattleTeam(save, 0, {
      ...copied!,
      name: '改変ゴウリキ軸',
      members: working.map((m) => m.uid),
      customMonsters: working,
    });
    const reloaded = getBattleTeams(save)[0]!;
    expect(reloaded.name).toBe('改変ゴウリキ軸');
    expect(isCustomBattleTeam(reloaded)).toBe(true);
    const resolved1 = resolveRankedBattleTeam(save, reloaded);
    expect(resolved1.ready).toBe(true);
    expect(resolved1.roster[0].species).toBe('gouriki');
    expect(resolved1.roster[5].item).toBe('one_glasses');

    // 通常チーム（手持ち参照）から独立改変コピーへの変換も元の手持ちを汚さない
    const save2 = newSave();
    save2.party.push(
      createMonster('oobake', 25, { item: 'moss' }),
      createMonster('hibanagiri', 26, { item: 'power_orb' }),
      createMonster('narukamo', 27, { item: 'one_scarf' }),
    );
    saveCurrentPartyAsTeam(save2, 2, 'ranked', '自前チーム');
    const converted = convertTeamToCustomCopy(save2, 2);
    expect(converted).toBeTruthy();
    expect(isCustomBattleTeam(converted)).toBe(true);
    expect(converted!.customMonsters![0].level).toBe(50);
    expect(save2.party[0].level).toBe(25);
  });

  it('RankedBattleLogRecorder がターン別イベント・双方6体構成と選出順・降参フラグを正確に記録する', () => {
    const sample = RANKED_SAMPLE_PARTIES[0];
    const playerRoster = buildSampleRoster(sample);
    const playerPicked = playerRoster.slice(0, 3);
    const opponent = RANKED_TEAMS[0];
    const cpuPicked = opponent.team.slice(0, 3);
    const enemyMons = cpuPicked.map((m) => monsterFromSet(m, 50));

    const b = new Battle({
      player: playerPicked,
      enemy: enemyMons,
      kind: 'trainer',
      playerName: 'ソラ',
      trainerName: opponent.name,
      aiLevel: 4,
      allowForfeit: true,
      previewRoster: [playerRoster.map((m) => m.species), opponent.team.map((m) => m.species)],
    });

    const recorder = new RankedBattleLogRecorder();
    recorder.record(b.start(), b);
    recorder.record(b.submit({ kind: 'move', slot: 0 }), b);
    if (b.phase !== 'end') {
      recorder.record(b.forfeit(), b);
    }

    const log = recorder.finalize({
      playedAt: '2026-12-19T00:00:00.000Z',
      won: b.result === 'win',
      aiLevel: 4,
      isRental: true,
      ratingBefore: 1500,
      ratingAfter: 1484,
      delta: -16,
      opponent,
      playerRoster,
      playerPicked,
      cpuPicked,
    });

    expect(log.version).toBe(1);
    expect(log.playedAt).toBe('2026-12-19T00:00:00.000Z');
    expect(log.isRental).toBe(true);
    expect(log.aiLevel).toBe(4);
    expect(log.forfeited).toBe(true);
    expect(log.turns).toBeGreaterThanOrEqual(1);

    // 双方の 6 体フル構成・日本語名・選出順（0,1,2 と控え -1 が 3 体ずつ）
    expect(log.playerRoster).toHaveLength(6);
    expect(log.opponentRoster).toHaveLength(6);
    expect(log.playerRoster.map((m) => m.pickedOrder)).toEqual([0, 1, 2, -1, -1, -1]);
    expect(log.opponentRoster.map((m) => m.pickedOrder)).toEqual([0, 1, 2, -1, -1, -1]);
    expect(log.playerRoster[0].name).toBe(SPECIES[playerRoster[0].species].name);
    expect(log.playerRoster[0].moveNames).toHaveLength(log.playerRoster[0].moves.length);
    expect(log.opponentRoster[0].abilityName).toBe(ABILITIES[opponent.team[0].ability].name);

    // Turn 0 に双方の初手 send が入り（トレーナー戦は相手→自分の順）、Turn 1 に技使用イベントが入る
    const turn0 = log.turnLogs.find((t) => t.turn === 0);
    expect(turn0).toBeTruthy();
    const sends = turn0!.events.filter((e) => e.t === 'send');
    expect(sends.map((e) => e.side)).toEqual(['E', 'P']);

    const turn1 = log.turnLogs.find((t) => t.turn === 1);
    expect(turn1).toBeTruthy();
    expect(turn1!.events.some((e) => e.t === 'use')).toBe(true);
    const hpEvents = log.turnLogs.flatMap((t) => t.events).filter((e) => e.t === 'hp');
    for (const ev of hpEvents) {
      expect(ev.pct).toBeGreaterThanOrEqual(0);
      expect(ev.pct).toBeLessThanOrEqual(100);
    }
  });

  it('レート戦の詳細ログは直近30戦を上限に保存され、旧履歴との共存と書き出しサマリー集計が正しく機能する', () => {
    const save = newSave();
    save.name = 'テスター';
    const sample = RANKED_SAMPLE_PARTIES[0];
    const playerRoster = buildSampleRoster(sample);
    const opponentA = RANKED_TEAMS[0];
    const opponentB = RANKED_TEAMS[1];

    // まずログ無しの旧仕様エントリを 1 件記録（後方互換確認）
    recordRankedResult(save, opponentA, true);
    expect(getRanked(save).history).toHaveLength(1);
    expect(getRankedBattleLogs(save)).toHaveLength(0);

    // 32 戦ぶんログ付きで記録し、直近 30 件に自動丸めされることを検証
    for (let i = 0; i < RANKED_LOG_LIMIT + 2; i++) {
      const opp = i % 2 === 0 ? opponentA : opponentB;
      const won = i % 3 !== 0;
      const picked = i % 2 === 0 ? playerRoster.slice(0, 3) : playerRoster.slice(3, 6);
      const cpuPicked = opp.team.slice(0, 3);
      const recorder = new RankedBattleLogRecorder();
      recordRankedResult(save, opp, won, {
        buildLog: (res) =>
          recorder.finalize({
            playedAt: new Date(Date.UTC(2026, 11, 19, 0, i)).toISOString(),
            won,
            aiLevel: 4,
            isRental: i % 2 === 0,
            ratingBefore: res.ratingBefore,
            ratingAfter: res.ratingAfter,
            delta: res.delta,
            opponent: opp,
            playerRoster,
            playerPicked: picked,
            cpuPicked,
          }),
      });
    }

    const rk = getRanked(save);
    expect(rk.history).toHaveLength(RANKED_LOG_LIMIT);
    const logs = getRankedBattleLogs(save);
    expect(logs).toHaveLength(RANKED_LOG_LIMIT);
    // 先頭が最新試合であること
    expect(logs[0].ratingAfter).toBe(rk.rating);
    expect(logs[0].delta).toBe(rk.history[0].delta);

    // 書き出しペイロードと自動集計サマリー
    const fixedNow = new Date(2026, 11, 19, 9, 5);
    const standing = rankedStandingOf(rk.rating);
    const exported = buildRankedLogsExport(
      save,
      {
        rating: rk.rating,
        peakRating: rk.peakRating,
        tierName: rankTierOf(rk.rating).name,
        standing,
        wins: rk.wins,
        losses: rk.losses,
      },
      logs,
      fixedNow,
    );
    expect(exported.format).toBe('samplegame-ranked-logs');
    expect(exported.playerName).toBe('テスター');
    expect(exported.matches).toHaveLength(RANKED_LOG_LIMIT);
    expect(exported.summary.loggedMatches).toBe(RANKED_LOG_LIMIT);
    expect(exported.summary.wins + exported.summary.losses).toBe(RANKED_LOG_LIMIT);
    expect(exported.summary.playerSpeciesStats).toHaveLength(6);
    expect(exported.summary.vsOpponentSpeciesStats.length).toBeGreaterThan(0);

    // 単独 summarizeRankedLogs と一致し、ファイル名形式も妥当
    expect(summarizeRankedLogs(logs)).toEqual(exported.summary);
    expect(rankedLogFileName('logs', '', fixedNow)).toBe('samplegame-ranked-logs-20261219-0905.json');
    expect(rankedLogFileName('match', opponentA.id, fixedNow)).toMatch(
      /^samplegame-ranked-match-20261219-0905-[a-zA-Z0-9_-]+\.json$/,
    );
  });

  it('AI4 攻略チャレンジ（全 12 問）の構築 ID・固定選出インデックスがすべて正当に解決できる', () => {
    expect(AI4_CHALLENGES.length).toBe(12);
    const ids = new Set<string>();
    const selCount = AI4_CHALLENGES.filter((c) => c.category === 'selection').length;
    const batCount = AI4_CHALLENGES.filter((c) => c.category === 'battle').length;
    expect(selCount).toBe(6);
    expect(batCount).toBe(6);

    for (const c of AI4_CHALLENGES) {
      expect(ids.has(c.id), `duplicate challenge id: ${c.id}`).toBe(false);
      ids.add(c.id);
      const resolved = resolveAiChallenge(c);
      expect(resolved, `unresolved challenge: ${c.id}`).toBeTruthy();
      expect(resolved!.playerTeam.team.length).toBe(6);
      expect(resolved!.oppTeam.team.length).toBe(6);
      if (c.category === 'battle') {
        expect(c.fixedPlayerPick).toBeTruthy();
        expect(c.fixedCpuPick).toBeTruthy();
        expect(new Set(c.fixedPlayerPick!).size).toBe(3);
        expect(new Set(c.fixedCpuPick!).size).toBe(3);
        for (const i of c.fixedPlayerPick!) expect(i).toBeGreaterThanOrEqual(0);
        for (const i of c.fixedPlayerPick!) expect(i).toBeLessThan(6);
        for (const i of c.fixedCpuPick!) expect(i).toBeGreaterThanOrEqual(0);
        for (const i of c.fixedCpuPick!) expect(i).toBeLessThan(6);
      }
    }
  });
});
