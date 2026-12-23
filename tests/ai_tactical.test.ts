/**
 * AI レベル 4（マスターランク戦向け・同時手番 1 ターン先読み戦術 AI）のユニットテスト。
 * - フェア性（プレイヤーのターン入力・未公開の隠し特性・未公開持ち物を覗かない）
 * - 両壁＋捨て台詞展開、トリル＋捨て台詞展開、ねばねばネット、拘りロック脱出、天候奪取交代、死に出し最適化
 */
import { describe, expect, it } from 'vitest';
import { chooseAction, chooseReplacement } from '../src/battle/engine/ai';
import { aiTacticalInternals, estimateFairStats, evaluatePreviewMatrix, inferFoeItemPriors } from '../src/battle/engine/aiTactical';
import { MOVES } from '../src/data/moves';
import type { FacilitySet } from '../src/data/facility';
import { Battle } from '../src/battle/engine/battle';
import { simulateBattle } from '../src/battle/engine/sim';
import { ALL_RANKED_TEAMS, RANKED_SAMPLE_PARTIES } from '../src/data/rankedTeams';
import { RANKED_SPECIES_STATS } from '../src/data/rankedSimStats';
import { monsterFromSet, seededRng } from '../src/game/facility';
import { maxHp } from '../src/game/monster';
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

  it('Phase 3: AI4 はプレイヤーの努力値・性格・未公開持ち物を覗かず（100% フェア）、環境使用率と観測事実から持ち物をベイズ推論する', () => {
    const big6 = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_big6')!;
    const stan = ALL_RANKED_TEAMS.find((t) => t.id === 'stan_royal')!;
    const pA1 = big6.team.slice(0, 3).map((m, i) => monsterFromSet(m, 50, 1, 10 + i));
    const pA2 = structuredClone(pA1);
    // プレイヤー先発の努力値・性格・未公開持ち物を極端に変更（HP 割合のみ同じ 100%）
    pA2[0].evs = { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 };
    pA2[0].nature = 'のんき';
    pA2[0].item = 'moss';
    pA2[0].hp = maxHp(pA2[0]);

    const pB = stan.team.slice(0, 3).map((m, i) => monsterFromSet(m, 50, 1, 30 + i));
    const b1 = new Battle({
      player: pA1,
      enemy: structuredClone(pB),
      kind: 'trainer',
      playerName: 'P',
      trainerName: 'E',
      aiLevel: 4,
      rng: seededRng(2026),
      previewRoster: [big6.team.map((m) => m.species), stan.team.map((m) => m.species)],
    });
    const b2 = new Battle({
      player: pA2,
      enemy: structuredClone(pB),
      kind: 'trainer',
      playerName: 'P',
      trainerName: 'E',
      aiLevel: 4,
      rng: seededRng(2026),
      previewRoster: [big6.team.map((m) => m.species), stan.team.map((m) => m.species)],
    });
    b1.start();
    b2.start();
    expect(chooseAction(b1, 1, { level: 4 })).toEqual(chooseAction(b2, 1, { level: 4 }));
    expect(estimateFairStats('sunahayate', 50).spe).toBeGreaterThan(100);

    // 使用率データに基づく持ち物推論と観測によるベイズ消去
    const sashHost = RANKED_SPECIES_STATS.find((s) => s.topItems.some(([id]) => id === 'endure_sash'));
    const choiceHost = RANKED_SPECIES_STATS.find((s) => s.topItems.some(([id]) => id === 'one_scarf' || id === 'one_band' || id === 'one_glasses'));
    expect(sashHost).toBeTruthy();
    expect(choiceHost).toBeTruthy();

    const pSash = monsterFromSet(
      { tier: 5, species: sashHost!.id, ability: 'intimidate', item: 'endure_sash', nature: 'ようき', ev: 'AS', moves: ['ooyure', 'hayabusa_otoshi', 'sutezerifu', 'hitoyasumi'] },
      50,
      1,
      1,
    );
    const pChoice = monsterFromSet(
      { tier: 5, species: choiceHost!.id, ability: 'intimidate', item: 'one_scarf', nature: 'ようき', ev: 'AS', moves: ['ooyure', 'hayabusa_otoshi', 'sutezerifu', 'hitoyasumi'] },
      50,
      1,
      2,
    );
    const bPrior = new Battle({
      player: [pSash, pChoice],
      enemy: structuredClone(pB),
      kind: 'trainer',
      playerName: 'P',
      trainerName: 'E',
      aiLevel: 4,
      rng: seededRng(33),
    });
    bPrior.start();

    // 開幕 HP 満タン時はタスキ事前確率 > 0、HP が削れると即座に 0 へ消去される
    const prFull = inferFoeItemPriors(bPrior, bPrior.player);
    expect(prFull.sashP).toBeGreaterThan(0);
    bPrior.player.mon.hp = Math.max(1, bPrior.player.stats.hp - 10);
    expect(inferFoeItemPriors(bPrior, bPrior.player).sashP).toBe(0);

    // 変化技（hitoyasumi）を観測するとチョッキ・鉢巻・眼鏡が 0 になる
    const seen = new Set<string>(['hitoyasumi']);
    bPrior.shownMoves.set(bPrior.player.mon.uid, seen);
    const prStatus = inferFoeItemPriors(bPrior, bPrior.player);
    expect(prStatus.vestP).toBe(0);
    expect(prStatus.bandP).toBe(0);
    expect(prStatus.specsP).toBe(0);

    // 2 種類以上の技を場に出たまま使うとスカーフも 0 になる
    bPrior.player.v.turnsOut = 2;
    seen.add('ooyure');
    expect(inferFoeItemPriors(bPrior, bPrior.player).scarfP).toBe(0);

    // 持ち物公開後は全事前確率 0
    bPrior.revealItem(bPrior.player, 'endure_sash');
    expect(inferFoeItemPriors(bPrior, bPrior.player)).toEqual({
      scarfP: 0, sashP: 0, vestP: 0, bandP: 0, specsP: 0, orbP: 0, wpP: 0,
    });
  });

  it('AI4+: ちからもちノブスマはいちかばちか（はらだいこ）＋たっぷりのみで安全に積んで全抜きを狙う', () => {
    const foe = [
      monsterFromSet({ tier: 5, species: 'wadatsumi', ability: 'unaware', item: 'moss', nature: 'ずぶとい', ev: 'HB', moves: ['oonami_zabun', 'hane_tatamu', 'hiebie_kiri', 'oiharai_koe'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'shikkui', ability: 'regenerator', item: 'spike_helmet', nature: 'わんぱく', ev: 'HB', moves: ['urameshi_konbou', 'hitoyasumi', 'sutezerifu', 'mochimono_otoshi'] }, 50, 1, 2),
    ];
    // 相手先発を無害な低火力受け（オタマッコ系の代わりにワダツミは天然なので、非天然の低火力クッションを使う）
    const softFoe = [
      monsterFromSet({ tier: 5, species: 'shikkui', ability: 'thick_fat', item: 'moss', nature: 'わんぱく', ev: 'HB', moves: ['dosshiri_press', 'hitoyasumi', 'sutezerifu', 'ukiishi_wana'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'sakamaki', ability: 'contrary', item: 'one_scarf', nature: 'おくびょう', ev: 'CS', moves: ['kusabana_arashi', 'hoshifuru_ryuu', 'daichi_unari', 'homura_ibuki'] }, 50, 1, 2),
    ];
    const nobu = [
      monsterFromSet({ tier: 5, species: 'nobusuma', ability: 'huge_power', item: 'full_berry', nature: 'いじっぱり', ev: 'HA', moves: ['ichikabachika', 'shinobiyori', 'dashinuki_attack', 'ikitsugi_punch'] }, 50, 1, 10),
      monsterFromSet({ tier: 5, species: 'akemiko', ability: 'magic_guard', item: 'power_orb', nature: 'おくびょう', ev: 'CS', moves: ['shakunetsu_hou', 'tsukiakari_hou', 'komorebi_dama', 'hisohiso_sakusen'] }, 50, 1, 11),
    ];
    const b = new Battle({ player: softFoe, enemy: nobu, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4, rng: seededRng(101) });
    b.start();
    const act = chooseAction(b, 1, { level: 4 });
    expect(moveOf(b, 1, act)).toBe('ichikabachika');
    expect(foe.length).toBe(2);
  });

  it('AI4+: からをやぶる＋しろいハーブのサザエキは中耐久対面でからをやぶるを選ぶ', () => {
    const foe = [
      monsterFromSet({ tier: 5, species: 'shikkui', ability: 'thick_fat', item: 'moss', nature: 'わんぱく', ev: 'HB', moves: ['dosshiri_press', 'hitoyasumi', 'sutezerifu', 'mochimono_otoshi'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'akemiko', ability: 'magic_guard', item: 'power_orb', nature: 'おくびょう', ev: 'CS', moves: ['shakunetsu_hou', 'tsukiakari_hou', 'kokoro_oonami', 'hisohiso_sakusen'] }, 50, 1, 2),
    ];
    const saza = [
      monsterFromSet({ tier: 5, species: 'sazaeki', ability: 'sturdy', item: 'white_herb', nature: 'いじっぱり', ev: 'AS', moves: ['kara_yaburi', 'mizukiri_yaiba', 'iwadama_rensha', 'ooyure'] }, 50, 1, 10),
      monsterFromSet({ tier: 5, species: 'yabusame', ability: 'sniper', item: 'crit_lens', nature: 'おくびょう', ev: 'CS', moves: ['itten_nerai', 'hoshifuru_ryuu', 'reiki_beam', 'kururin_turn'] }, 50, 1, 11),
    ];
    const b = new Battle({ player: foe, enemy: saza, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4, rng: seededRng(202) });
    b.start();
    const act = chooseAction(b, 1, { level: 4 });
    expect(moveOf(b, 1, act)).toBe('kara_yaburi');
  });

  it('AI4+: あまのじゃくサカマキは能力ダウン技（くさばなあらし）をバフとして高く評価し優先する', () => {
    const foe = [
      monsterFromSet({ tier: 5, species: 'wadatsumi', ability: 'intimidate', item: 'moss', nature: 'ずぶとい', ev: 'HB', moves: ['oonami_zabun', 'hane_tatamu', 'hiebie_kiri', 'kururin_turn'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'shikkui', ability: 'regenerator', item: 'spike_helmet', nature: 'わんぱく', ev: 'HB', moves: ['urameshi_konbou', 'hitoyasumi', 'sutezerifu', 'mochimono_otoshi'] }, 50, 1, 2),
    ];
    const saka = [
      monsterFromSet({ tier: 5, species: 'sakamaki', ability: 'contrary', item: 'power_orb', nature: 'おくびょう', ev: 'CS', moves: ['kusabana_arashi', 'komorebi_dama', 'daichi_unari', 'homura_ibuki'] }, 50, 1, 10),
      monsterFromSet({ tier: 5, species: 'akemiko', ability: 'magic_guard', item: 'endure_sash', nature: 'おくびょう', ev: 'CS', moves: ['shakunetsu_hou', 'tsukiakari_hou', 'komorebi_dama', 'hisohiso_sakusen'] }, 50, 1, 11),
    ];
    const b = new Battle({ player: foe, enemy: saka, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4, rng: seededRng(303) });
    b.start();
    const act = chooseAction(b, 1, { level: 4 });
    expect(moveOf(b, 1, act)).toBe('kusabana_arashi');
  });

  it('AI4+: ポイズンヒール＋どくどくだまのサソリオンは初手まもるで安全に猛毒を起動する', () => {
    const foe = [
      monsterFromSet({ tier: 5, species: 'shidenka', ability: 'electric_surge', item: 'one_glasses', nature: 'おくびょう', ev: 'CS', moves: ['raihyou_yaiba', 'reiki_beam', 'inazuma_gaeri', 'ooikazuchi'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'akemiko', ability: 'magic_guard', item: 'power_orb', nature: 'おくびょう', ev: 'CS', moves: ['shakunetsu_hou', 'tsukiakari_hou', 'komorebi_dama', 'hisohiso_sakusen'] }, 50, 1, 2),
    ];
    const saso = [
      monsterFromSet({ tier: 5, species: 'sasorion', ability: 'poison_heal', item: 'poison_orb', nature: 'わんぱく', ev: 'HB', moves: ['gacchiri_guard', 'migawari_ningyou', 'ooyure', 'mochimono_otoshi'] }, 50, 1, 10),
      monsterFromSet({ tier: 5, species: 'wadatsumi', ability: 'unaware', item: 'moss', nature: 'ずぶとい', ev: 'HB', moves: ['oonami_zabun', 'hane_tatamu', 'hiebie_kiri', 'kururin_turn'] }, 50, 1, 11),
    ];
    const b = new Battle({ player: foe, enemy: saso, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4, rng: seededRng(404) });
    b.start();
    const act = chooseAction(b, 1, { level: 4 });
    expect(moveOf(b, 1, act)).toBe('gacchiri_guard');
  });

  it('AI4+: トリル始動役が捨て台詞を持たない場合でもトリル展開後に鈍足エースへ素引きで繋ぐ', () => {
    const foe = [
      monsterFromSet({ tier: 5, species: 'shikkui', ability: 'thick_fat', item: 'moss', nature: 'わんぱく', ev: 'HB', moves: ['dosshiri_press', 'hitoyasumi', 'sutezerifu', 'ukiishi_wana'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'shidenka', ability: 'electric_surge', item: 'one_scarf', nature: 'おくびょう', ev: 'CS', moves: ['raihyou_yaiba', 'reiki_beam', 'inazuma_gaeri', 'ooikazuchi'] }, 50, 1, 2),
    ];
    const trSide = [
      monsterFromSet({ tier: 5, species: 'banjaku', ability: 'solid_rock', item: 'moss', nature: 'のんき', ev: 'HB', moves: ['sakasama_heya', 'ukiishi_wana', 'hitoyasumi', 'houseki_beam'] }, 50, 1, 10),
      monsterFromSet({ tier: 5, species: 'bakugan', ability: 'earth_eater', item: 'power_orb', nature: 'ゆうかん', ev: 'HA', moves: ['gake_kuzushi', 'hidaruma_tackle', 'ooyure', 'isami_mai'] }, 50, 1, 11),
    ];
    const b = new Battle({ player: foe, enemy: trSide, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4, rng: seededRng(505) });
    b.start();
    b.field.trickRoom = 4;
    const act = chooseAction(b, 1, { level: 4 });
    expect(act.kind).toBe('switch');
  });

  it('AI4+: おうごんのよろい（golden_guard）が判明している相手には変化技を撃たない', () => {
    const ougon = [
      monsterFromSet({ tier: 5, species: 'ougonki', ability: 'golden_guard', item: 'moss', nature: 'ひかえめ', ev: 'HC', moves: ['kogane_ame', 'obake_dama', 'hitoyasumi', 'hisohiso_sakusen'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'wadatsumi', ability: 'unaware', item: 'spike_helmet', nature: 'ずぶとい', ev: 'HB', moves: ['oonami_zabun', 'hane_tatamu', 'hiebie_kiri', 'kururin_turn'] }, 50, 1, 2),
    ];
    const wall = [
      monsterFromSet({ tier: 5, species: 'shikkui', ability: 'thick_fat', item: 'moss', nature: 'わんぱく', ev: 'HB', moves: ['yurameku_hidama', 'sutezerifu', 'mochimono_otoshi', 'hitoyasumi'] }, 50, 1, 10),
      monsterFromSet({ tier: 5, species: 'akemiko', ability: 'magic_guard', item: 'power_orb', nature: 'おくびょう', ev: 'CS', moves: ['shakunetsu_hou', 'tsukiakari_hou', 'komorebi_dama', 'hisohiso_sakusen'] }, 50, 1, 11),
    ];
    const b = new Battle({ player: ougon, enemy: wall, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4, rng: seededRng(606) });
    b.start();
    b.reveal(b.player);
    const act = chooseAction(b, 1, { level: 4 });
    expect(['yurameku_hidama', 'sutezerifu']).not.toContain(moveOf(b, 1, act));
  });

  it('AI4 ロールアウト先読みは実バトル状態を一切破壊せず、未公開の相手控え・努力値・持ち物を覗かない', () => {
    const big6 = RANKED_SAMPLE_PARTIES.find((t) => t.id === 'sample_big6')!;
    const stan = ALL_RANKED_TEAMS.find((t) => t.id === 'stan_royal')!;
    const pA1 = big6.team.slice(0, 3).map((m, i) => monsterFromSet(m, 50, 1, 10 + i));
    const pA2 = structuredClone(pA1);
    // 相手の未登場控え 2 体の持ち物・努力値・技を大幅に変更しても AI4 の選択は完全一致する
    pA2[1].item = 'one_band';
    pA2[1].evs = { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 };
    pA2[2].item = 'endure_sash';
    pA2[2].evs = { hp: 4, atk: 0, def: 252, spa: 0, spd: 252, spe: 0 };

    const pB = stan.team.slice(0, 3).map((m, i) => monsterFromSet(m, 50, 1, 30 + i));
    const b1 = new Battle({
      player: pA1,
      enemy: structuredClone(pB),
      kind: 'trainer',
      playerName: 'P',
      trainerName: 'E',
      aiLevel: 4,
      rng: seededRng(9001),
      previewRoster: [big6.team.map((m) => m.species), stan.team.map((m) => m.species)],
    });
    const b2 = new Battle({
      player: pA2,
      enemy: structuredClone(pB),
      kind: 'trainer',
      playerName: 'P',
      trainerName: 'E',
      aiLevel: 4,
      rng: seededRng(9001),
      previewRoster: [big6.team.map((m) => m.species), stan.team.map((m) => m.species)],
    });
    b1.start();
    b2.start();
    const hpBefore = b1.sides[0].party.map((m) => m.hp);
    const enemyHpBefore = b1.sides[1].party.map((m) => m.hp);
    const turnBefore = b1.field.turn;

    const act1 = chooseAction(b1, 1, { level: 4 });
    const act2 = chooseAction(b2, 1, { level: 4 });
    expect(act1).toEqual(act2);
    // 実バトル盤面がロールアウトによって汚されていないこと
    expect(b1.sides[0].party.map((m) => m.hp)).toEqual(hpBefore);
    expect(b1.sides[1].party.map((m) => m.hp)).toEqual(enemyHpBefore);
    expect(b1.field.turn).toBe(turnBefore);
    expect(b1.ended).toBe(false);
  });

  it('AI4: あまのじゃくが判明している相手にはすてゼリフ（parting_shot）を撃たない', () => {
    const contraryFoe = [
      monsterFromSet({ tier: 5, species: 'sakamaki', ability: 'contrary', item: 'one_scarf', nature: 'おくびょう', ev: 'CS', moves: ['kusabana_arashi', 'hoshifuru_ryuu', 'daichi_unari', 'homura_ibuki'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'shikkui', ability: 'regenerator', item: 'spike_helmet', nature: 'わんぱく', ev: 'HB', moves: ['dosshiri_press', 'hitoyasumi', 'sutezerifu', 'ukiishi_wana'] }, 50, 1, 2),
    ];
    const pivotSide = [
      monsterFromSet({ tier: 5, species: 'torikabu', ability: 'prankster', item: 'moss', nature: 'ずぶとい', ev: 'HB', moves: ['sutezerifu', 'mochimono_otoshi', 'dokudoku_kiri', 'hitoyasumi'] }, 50, 1, 10),
      monsterFromSet({ tier: 5, species: 'akemiko', ability: 'magic_guard', item: 'power_orb', nature: 'おくびょう', ev: 'CS', moves: ['shakunetsu_hou', 'tsukiakari_hou', 'komorebi_dama', 'hisohiso_sakusen'] }, 50, 1, 11),
    ];
    const b = new Battle({ player: contraryFoe, enemy: pivotSide, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4, rng: seededRng(707) });
    b.start();
    b.reveal(b.player);
    const act = chooseAction(b, 1, { level: 4 });
    expect(moveOf(b, 1, act)).not.toBe('sutezerifu');
  });

  it('AI4: 相手を確1で倒せる場面では命中不安技より命中100%の確定撃破技を選ぶ', () => {
    const lowHpFoe = [
      monsterFromSet({ tier: 5, species: 'oboromusha', ability: 'technician', item: 'endure_sash', nature: 'ようき', ev: 'AS', moves: ['kagenui_ya', 'shinobiyori', 'hayabusa_otoshi', 'tsurugi_mai'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'shikkui', ability: 'regenerator', item: 'spike_helmet', nature: 'わんぱく', ev: 'HB', moves: ['dosshiri_press', 'hitoyasumi', 'sutezerifu', 'ukiishi_wana'] }, 50, 1, 2),
    ];
    const attacker = [
      monsterFromSet({ tier: 5, species: 'sakamaki', ability: 'contrary', item: 'one_scarf', nature: 'おくびょう', ev: 'CS', moves: ['kusabana_arashi', 'daichi_unari', 'hoshifuru_ryuu', 'homura_ibuki'] }, 50, 1, 10),
      monsterFromSet({ tier: 5, species: 'akemiko', ability: 'magic_guard', item: 'power_orb', nature: 'おくびょう', ev: 'CS', moves: ['shakunetsu_hou', 'tsukiakari_hou', 'komorebi_dama', 'hisohiso_sakusen'] }, 50, 1, 11),
    ];
    const b = new Battle({ player: lowHpFoe, enemy: attacker, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4, rng: seededRng(808) });
    b.start();
    // 相手残 HP を低く設定（kusabana_arashi 命中90%・daichi_unari 命中100% の両方とも確1）
    b.player.mon.hp = 30;
    const act = chooseAction(b, 1, { level: 4 });
    expect(moveOf(b, 1, act)).toBe('daichi_unari');
  });

  it('選出 AI v3 の evaluatePreviewMatrix は相手未公開データに依存せず、耐久回復・再生力クッションを正しく評価する', () => {
    const myTeam = [
      monsterFromSet({ tier: 5, species: 'shimakujira', ability: 'regenerator', item: 'battle_vest', nature: 'ずぶとい', ev: 'HB', moves: ['oonami_zabun', 'reiki_beam', 'daichi_unari', 'kururin_turn'] }, 50, 1, 1),
      monsterFromSet({ tier: 5, species: 'akemiko', ability: 'magic_guard', item: 'power_orb', nature: 'おくびょう', ev: 'CS', moves: ['shakunetsu_hou', 'tsukiakari_hou', 'komorebi_dama', 'hisohiso_sakusen'] }, 50, 1, 2),
    ];
    const foeA = [
      monsterFromSet({ tier: 5, species: 'enzan', ability: 'drought', item: 'one_glasses', nature: 'ひかえめ', ev: 'CS', moves: ['shakunetsu_hou', 'daichi_unari', 'kusabana_arashi', 'homura_ibuki'] }, 50, 1, 10),
      monsterFromSet({ tier: 5, species: 'aogane', ability: 'grassy_surge', item: 'one_band', nature: 'いじっぱり', ev: 'HA', moves: ['wakaba_slash', 'taiboku_otoshi', 'ooyure', 'kururin_turn'] }, 50, 1, 11),
    ];
    const foeB = structuredClone(foeA);
    foeB[0].item = 'moss';
    foeB[0].evs = { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 };
    foeB[0].nature = 'ずぶとい';

    const mA = evaluatePreviewMatrix(new Battle({ player: myTeam, enemy: foeA, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4 }));
    const mB = evaluatePreviewMatrix(new Battle({ player: myTeam, enemy: foeB, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4 }));
    // 100% フェア: 相手の未公開持ち物・努力値・性格を変えてもプレビュー行列は完全一致
    expect(mA).toEqual(mB);
    // 再生力チョッキ シマクジラは炎主体エンザンに対して明確に有利（> 0.3）
    expect(mA[0][0]).toBeGreaterThan(0.3);
  });
});

// ------------------------------------------------------------ 実戦ログ由来の 回帰テスト（R1936 人間プレイヤーの 6 戦）

type LogSet = Pick<FacilitySet, 'species' | 'ability' | 'item' | 'nature' | 'moves'> & { evs: FacilitySet['customEvs'] };
const LOG_SETS: Record<string, LogSet> = {
  kurageno_d: { species: 'kurageno', ability: 'levitate', item: 'spike_helmet', nature: 'おだやか', evs: { hp: 252, def: 4, spd: 252 }, moves: ['moudoku_shio', 'doku_dango', 'hitoyasumi', 'shizuku_uchi'] },
  kurageno_c: { species: 'kurageno', ability: 'levitate', item: 'battle_vest', nature: 'ひかえめ', evs: { hp: 252, def: 4, spa: 252 }, moves: ['moudoku_shio', 'doku_dango', 'reiki_beam', 'shizuku_uchi'] },
  tsundora: { species: 'tsundora', ability: 'sheer_force', item: 'one_scarf', nature: 'ようき', evs: { hp: 4, atk: 252, spe: 252 }, moves: ['daijishin_crash', 'hyouga_otoshi', 'togari_iwa', 'ryuu_tosshin'] },
  aogane_b: { species: 'aogane', ability: 'grassy_surge', item: 'moss', nature: 'わんぱく', evs: { hp: 244, atk: 12, def: 196, spd: 52, spe: 4 }, moves: ['wakaba_slash', 'kanazuchi_uchi', 'suitori_tane', 'mochimono_otoshi'] },
  aogane_a: { species: 'aogane', ability: 'grassy_surge', item: 'super_belt', nature: 'いじっぱり', evs: { hp: 252, atk: 252, spd: 4 }, moves: ['wakaba_slash', 'taiboku_otoshi', 'kanazuchi_uchi', 'hirahira_gaeri'] },
  shiroganezuru: { species: 'shiroganezuru', ability: 'iron_barbs', item: 'heavy_boots', nature: 'わんぱく', evs: { hp: 252, def: 252, spd: 4 }, moves: ['kachikochi_body', 'dosshiri_press', 'hane_tatamu', 'ukiishi_wana'] },
  kumoei: { species: 'kumoei', ability: 'magic_guard', item: 'moss', nature: 'ずぶとい', evs: { hp: 252, def: 252, spd: 4 }, moves: ['fukai_kokyuu', 'fushigina_katamari', 'oonami_zabun', 'hane_tatamu'] },
  akitsuyu: { species: 'akitsuyu', ability: 'steam_veil', item: 'battle_vest', nature: 'ひかえめ', evs: { hp: 252, def: 4, spa: 252 }, moves: ['yuge_bakuhatsu', 'kuroi_kiri_dama', 'reiki_beam', 'oonami_zabun'] },
  gouriki: { species: 'gouriki', ability: 'contrary', item: 'resist_fairy', nature: 'ようき', evs: { hp: 12, atk: 244, def: 4, spd: 4, spe: 244 }, moves: ['zenryoku_randa', 'gyakufuu_kairiki', 'ukiishi_wana', 'dashinuki_attack'] },
  kagurabi: { species: 'kagurabi', ability: 'magic_guard', item: 'battle_vest', nature: 'ひかえめ', evs: { hp: 252, def: 4, spa: 252 }, moves: ['obake_dama', 'tsukiakari_hou', 'shakunetsu_hou', 'kokoro_oonami'] },
  bakugan_wp: { species: 'bakugan', ability: 'solid_rock', item: 'weakness_policy', nature: 'いじっぱり', evs: { hp: 252, atk: 252, spd: 4 }, moves: ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'] },
  bakugan_orb: { species: 'bakugan', ability: 'solid_rock', item: 'power_orb', nature: 'いじっぱり', evs: { hp: 252, atk: 252, spd: 4 }, moves: ['isami_mai', 'gake_kuzushi', 'hidaruma_tackle', 'ishitsubute_gatling'] },
};
const logMon = (key: string, i: number) => {
  const s = LOG_SETS[key];
  return monsterFromSet({ tier: 5, species: s.species, ability: s.ability, item: s.item, nature: s.nature, ev: 'HB', customEvs: s.evs, moves: [...s.moves] }, 50, 1, 300 + i);
};
const logBattle = (player: string[], enemy: string[], seed: number) => {
  const p = player.map(logMon);
  const e = enemy.map(logMon);
  const b = new Battle({
    player: p, enemy: e, kind: 'trainer', playerName: 'P', trainerName: 'E', aiLevel: 4, rng: seededRng(seed),
    previewRoster: [p.map((m) => m.species), e.map((m) => m.species)],
  });
  b.start();
  return b;
};
const foeUse = (evs: ReturnType<Battle['submit']>) =>
  (evs.find((e) => e.t === 'use' && (e as { side?: number }).side === 1) as { move?: string } | undefined)?.move ?? 'switch';

describe('AI レベル 4: 実戦ログ由来の 回帰', () => {
  it('自分の 定数ダメージ（やどりぎ・どく）を 回復の 収支に 入れる', () => {
    const b = logBattle(['kurageno_d'], ['shiroganezuru'], 1);
    const c = b.sides[1].active!;
    const hp = c.stats.hp;
    expect(aiTacticalInternals.residualLossOf(b, c)).toBe(0);
    c.v.leechSeed = true;
    expect(aiTacticalInternals.residualLossOf(b, c)).toBe(Math.floor(hp / 8));
    c.mon.status = 'psn';
    expect(aiTacticalInternals.residualLossOf(b, c)).toBe(Math.floor(hp / 8) * 2);
    c.ability = 'magic_guard';
    expect(aiTacticalInternals.residualLossOf(b, c)).toBe(0);
  });

  it('やどりぎを 受けた はねやすめ連打で HP が 増えないなら、何ターンも 続けない（dsc_g3_0015 T10-14）', () => {
    for (const seed of [1, 2, 3]) {
      const b = logBattle(['kurageno_d', 'tsundora', 'aogane_b'], ['shiroganezuru', 'kumoei', 'akitsuyu'], seed);
      b.sides[1].party[2].hp = 0;
      const e = b.sides[1].active!;
      e.v.leechSeed = true;
      e.mon.hp = 114;
      e.boosts.def = 4;
      b.sides[0].hazards.rocks = true;
      let run = 0;
      let maxRun = 0;
      for (let t = 0; t < 6 && !b.ended && b.sides[0].active?.mon.species === 'kurageno'; t++) {
        if (b.sides[1].active!.mon.species !== 'shiroganezuru') break;
        const used = foeUse(b.submit({ kind: 'move', slot: 0 }));
        run = used === 'hane_tatamu' ? run + 1 : 0;
        maxRun = Math.max(maxRun, run);
      }
      // 修正前は 5 連続（ログと 同じ）。HP が 動かないと わかった 時点で 打ち切る
      expect(maxRun).toBeLessThanOrEqual(3);
    }
  });

  it('物理しか ない 相手への とくぼう上昇は ほとんど 価値に 数えない', () => {
    const b = logBattle(['aogane_b'], ['kumoei'], 1);
    const kumoei = b.sides[1].active!;
    const aogane = b.sides[0].active!;
    const share = aiTacticalInternals.physShareOf(aogane.mon.moves.map((s) => MOVES[s.id]));
    expect(share).toBe(1);
    const w = aiTacticalInternals.boostWeights(kumoei, share);
    expect(w.spd).toBeLessThan(0.2);
    expect(w.def).toBeGreaterThan(0.9);
    expect(w.spa).toBe(1); // ふしぎなかたまり（特殊）を 持つので とくこうは 役に立つ
    expect(w.atk).toBeLessThan(0.2);
  });

  it('じゃくてんほけんが 見えている 相手に、倒しきれない 効果ばつぐんを 撃つ コストを 数える（dsc_g1_0266 T4）', () => {
    const b = logBattle(['bakugan_wp', 'kurageno_c'], ['kurageno_c', 'bakugan_orb'], 1);
    b.sides[0].lightScreen = 4; // ログでは にじいろのとばり（とくしゅ半減の かべ）が あった
    const wpBefore = aiTacticalInternals.weaknessPolicyCostFor(b, 1, 'moudoku_shio');
    b.revealItem(b.player, 'weakness_policy');
    const wpKnown = aiTacticalInternals.weaknessPolicyCostFor(b, 1, 'moudoku_shio');
    // ばつぐんで ない 技には コストが かからない
    expect(aiTacticalInternals.weaknessPolicyCostFor(b, 1, 'doku_dango')).toBe(0);
    expect(wpBefore).toBeGreaterThan(0.1); // 未判明でも バクガンの ほけん採用率から 見積もる
    expect(wpKnown).toBeGreaterThan(wpBefore);
    expect(wpKnown).toBeGreaterThan(0.4);
  });

  it('同じ 対面で 相手が 前に 交代した 先を 覚え、無効になる 技を 撃たない（ld_stan_11 T1/T3）', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const b = logBattle(['gouriki', 'kurageno_c', 'aogane_a'], ['kurageno_d', 'kagurabi', 'gouriki'], seed);
      b.submit({ kind: 'switch', to: 2 }); // ゴウリキ → アオガネ（どく無効）
      b.submit({ kind: 'switch', to: 0 }); // アオガネ → ゴウリキ
      b.sides[0].party[0].hp = 104;
      // 3 ターン目: 再び アオガネへ 引く。前の ターンに 同じ 対面で 引いたのを 覚えて いれば、どくだんごは えらばない
      const used = foeUse(b.submit({ kind: 'switch', to: 2 }));
      expect(used).not.toBe('doku_dango');
    }
  });
});

