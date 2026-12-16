/**
 * AI レベル 4（マスターランク戦向け・同時手番 1 ターン先読み戦術 AI）のユニットテスト。
 * - フェア性（プレイヤーのターン入力・未公開の隠し特性・未公開持ち物を覗かない）
 * - 両壁＋捨て台詞展開、トリル＋捨て台詞展開、ねばねばネット、拘りロック脱出、天候奪取交代、死に出し最適化
 */
import { describe, expect, it } from 'vitest';
import { chooseAction, chooseReplacement } from '../src/battle/engine/ai';
import { Battle } from '../src/battle/engine/battle';
import { simulateBattle } from '../src/battle/engine/sim';
import { ALL_RANKED_TEAMS, RANKED_SAMPLE_PARTIES } from '../src/data/rankedTeams';
import { monsterFromSet, seededRng } from '../src/game/facility';
import { buildSampleRoster, selectCpuThree } from '../src/game/ranked';

const moveOf = (b: Battle, side: 0 | 1, a: ReturnType<typeof chooseAction>) =>
  a.kind === 'move' ? b.sides[side].active?.mon.moves[a.slot]?.id : a.kind;

describe('AI レベル 4（戦術 AI・Soft-Minimax）', () => {
  it('プレイヤーがこのターンに選んだ行動で AI4 の行動は変わらない（フェア性）', () => {
    const big6 = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_big6')!;
    const rain = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_switch_rain')!;
    const pA = big6.team.slice(0, 3).map((m, i) => monsterFromSet(m, 50, 1, 10 + i));
    const pB = rain.team.slice(0, 3).map((m, i) => monsterFromSet(m, 50, 1, 20 + i));

    const used: string[] = [];
    for (const slot of [0, 1]) {
      const b = new Battle({
        player: structuredClone(pA),
        enemy: structuredClone(pB),
        kind: 'trainer',
        playerName: 'P',
        trainerName: 'E',
        aiLevel: 4,
        rng: seededRng(77),
        previewRoster: [big6.team.map((m) => m.species), rain.team.map((m) => m.species)],
      });
      b.start();
      const evs = b.submit({ kind: 'move', slot });
      const u = evs.find((e) => e.t === 'use' && e.side === 1) as { move: string } | undefined;
      used.push(u?.move ?? 'switch');
    }
    expect(used[0]).toBe(used[1]);
  });

  it('壁先発（カゲエギツネ）は 1T 目に壁を張り、両壁完了後は捨て台詞でかぜよみエースへ繋ぐ', () => {
    const windWall = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_wind_wall')!;
    const rain = ALL_RANKED_TEAMS.find((t) => t.id === 'rain_tempest')!;
    const wallParty = [windWall.team[0], windWall.team[1], windWall.team[3]].map((m, i) => monsterFromSet(m, 50, 1, 1 + i));
    const rainParty = [rain.team[4], rain.team[0], rain.team[1]].map((m, i) => monsterFromSet(m, 50, 1, 10 + i));

    const b = new Battle({
      player: rainParty,
      enemy: wallParty,
      kind: 'trainer',
      playerName: 'P',
      trainerName: 'フウカ',
      aiLevel: 4,
      rng: seededRng(42),
      previewRoster: [rain.team.map((m) => m.species), windWall.team.map((m) => m.species)],
    });
    b.start();

    // 1T 目: 物理先発ミナソコに対してリフレクター（かがみのとばり）を張る
    const act1 = chooseAction(b, 1, { level: 4 });
    expect(['kagami_tobari', 'nijiiro_tobari']).toContain(moveOf(b, 1, act1));

    // 両壁が張られた状態なら、かぜよみハルカゼへ捨て台詞で繋ぐ
    b.sides[1].reflect = 8;
    b.sides[1].lightScreen = 8;
    const act2 = chooseAction(b, 1, { level: 4 });
    expect(moveOf(b, 1, act2)).toBe('sutezerifu');

    // とんぼ/捨て台詞の交代先には かぜよみ ハルカゼを選ぶ
    const rep = chooseReplacement(b, 1, true, 4);
    expect(b.sides[1].party[rep].species).toBe('harukaze');
  });

  it('トリル始動役（セキヒメ）は高速対面でトリルを張り、展開直後に捨て台詞で鈍足エースへ繋ぐ', () => {
    const tr = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_switch_tr')!;
    const ho = ALL_RANKED_TEAMS.find((t) => t.id === 'hyper_offense')!;
    const trParty = [tr.team[0], tr.team[1], tr.team[2]].map((m, i) => monsterFromSet(m, 50, 1, 1 + i));
    const hoParty = [ho.team[0], ho.team[2], ho.team[3]].map((m, i) => monsterFromSet(m, 50, 1, 10 + i));

    const b = new Battle({
      player: hoParty,
      enemy: trParty,
      kind: 'trainer',
      playerName: 'P',
      trainerName: 'ミカゲ',
      aiLevel: 4,
      rng: seededRng(99),
      previewRoster: [ho.team.map((m) => m.species), tr.team.map((m) => m.species)],
    });
    b.start();

    const act1 = chooseAction(b, 1, { level: 4 });
    expect(moveOf(b, 1, act1)).toBe('sakasama_heya');

    // トリル展開直後は捨て台詞でチソウリュウ／ネブクロへ繋ぐ
    b.field.trickRoom = 5;
    const act2 = chooseAction(b, 1, { level: 4 });
    expect(moveOf(b, 1, act2)).toBe('sutezerifu');
  });

  it('拘りロックで無効技に縛られた場合は即座に控えへ交代する', () => {
    const big6 = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_big6')!;
    const stan = ALL_RANKED_TEAMS.find((t) => t.id === 'stan_royal')!;
    // スナハヤテ（鉢巻おおゆれ）vs スナハヤテ（飛行＝地面無効）
    const pA = [stan.team[0], stan.team[1], stan.team[2]].map((m, i) => monsterFromSet(m, 50, 1, 1 + i));
    const pB = [big6.team[0], big6.team[2], big6.team[3]].map((m, i) => monsterFromSet(m, 50, 1, 10 + i));

    const b = new Battle({
      player: pA,
      enemy: pB,
      kind: 'trainer',
      playerName: 'P',
      trainerName: 'ソウタ',
      aiLevel: 4,
      rng: seededRng(12),
    });
    b.start();
    b.enemy.v.choiceLock = 'ooyure';

    const act = chooseAction(b, 1, { level: 4 });
    expect(act.kind).toBe('switch');
  });

  it('AI4 同士の自動対戦は決定的（同シードで同結果）かつ正常終了する', () => {
    const tA = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_big6')!;
    const tB = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_sand_antimeta')!;
    const selA = selectCpuThree(tA, buildSampleRoster(tB, 1), 101, 1850);
    const selB = selectCpuThree(tB, buildSampleRoster(tA, 2), 202, 1850);
    const pA = selA.map((m, i) => monsterFromSet(m, 50, 1, 10 + i));
    const pB = selB.map((m, i) => monsterFromSet(m, 50, 1, 20 + i));
    const prev: [string[], string[]] = [tA.team.map((m) => m.species), tB.team.map((m) => m.species)];

    const r1 = simulateBattle(pA, pB, { levelA: 4, levelB: 4, maxTurns: 60, rng: seededRng(55), battle: { previewRoster: prev, noExp: true, noPrize: true } });
    const r2 = simulateBattle(pA, pB, { levelA: 4, levelB: 4, maxTurns: 60, rng: seededRng(55), battle: { previewRoster: prev, noExp: true, noPrize: true } });
    expect(r1.winner).not.toBeNull();
    expect(r1.winner).toBe(r2.winner);
    expect(r1.turns).toBe(r2.turns);
  });
});
