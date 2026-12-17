import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { FACILITY_BANNED } from '../src/data/facility';
import { ITEMS } from '../src/data/items';
import { canLearnTm, eggMovesOf, learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { NATURE_BY_ID } from '../src/data/natures';
import { ALL_RANKED_TEAMS, RANKED_LADDER_POOL, RANKED_SAMPLE_PARTIES, RANKED_TEAMS } from '../src/data/rankedTeams';
import { RANKED_EMPIRICAL_RATINGS } from '../src/data/rankedRatings';
import { EXTRA_COMPETITIVE_SETS } from '../src/data/rankedSets';
import { SPECIES } from '../src/data/species';
import {
  buildRankedOpponent,
  buildSampleRoster,
  findRankedTeam,
  findSampleParty,
  getRanked,
  loadSamplePartyIntoSave,
  pickRankedOpponent,
  preparePlayerRoster,
  RANKED_INIT_RATING,
  RANKED_LOSE_BP,
  rankedAiLevelOf,
  rankedNeutralIntro,
  rankedNeutralTitle,
  rankTierOf,
  recordRankedResult,
  selectCpuThree,
} from '../src/game/ranked';
import { createMonster, maxHp } from '../src/game/monster';
import { BOX_SIZE, newSave } from '../src/save/save';
import { MAPS as FACILITY_MAPS } from '../src/world/maps/facility';

describe('6→3 ランクバトル（みせあい）', () => {
  it('全 1,000 構築（代表 68 ＋公式サンプル 20 ＋多様化ラダー 912 ＝ 6,000 体）と拡張セットがルール・技・特性・重複なしを満たす', () => {
    expect(RANKED_TEAMS.length).toBe(68);
    expect(RANKED_SAMPLE_PARTIES.length).toBe(20);
    expect(RANKED_LADDER_POOL.length).toBe(912);
    expect(ALL_RANKED_TEAMS.length).toBe(1000);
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
  });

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

  it('全 1,000 構築が実測 Elo キャリブレーション済みで、5 階級すべてに分布し、対戦履歴は最大 30 件保持される', () => {
    const tierCounts = new Map<string, number>();
    for (const t of ALL_RANKED_TEAMS) {
      const cal = RANKED_EMPIRICAL_RATINGS[t.id];
      expect(cal, `missing empirical rating for ${t.id}`).toBeDefined();
      expect(t.rating).toBe(cal);
      expect(t.rating).toBeGreaterThanOrEqual(1420);
      expect(t.rating).toBeLessThanOrEqual(2020);
      const tier = rankTierOf(t.rating).id;
      tierCounts.set(tier, (tierCounts.get(tier) ?? 0) + 1);
    }
    expect(tierCounts.get('bronze') ?? 0).toBeGreaterThanOrEqual(10);
    expect(tierCounts.get('silver') ?? 0).toBeGreaterThanOrEqual(40);
    expect(tierCounts.get('gold') ?? 0).toBeGreaterThanOrEqual(100);
    expect(tierCounts.get('platinum') ?? 0).toBeGreaterThanOrEqual(200);
    expect(tierCounts.get('master') ?? 0).toBeGreaterThanOrEqual(120);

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
});
