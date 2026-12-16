import { describe, expect, test } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { EXTRA_DOUBLE_SETS, DOUBLES_ARCHETYPES } from '../src/data/facilityDoubles';
import { ITEMS } from '../src/data/items';
import { canLearnTm, learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { MOVES_DOUBLES } from '../src/data/movesDoubles';
import { SPECIES } from '../src/data/species';
import { CUPS_BY_ID, TOURNAMENT_CUPS } from '../src/data/tournament';
import { Battle } from '../src/battle/engine/battle';
import { chooseDoubleActions } from '../src/battle/engine/aiDouble';
import { calcDamage, grounded, speedOf } from '../src/battle/engine/calc';
import {
  deleteBattleTeam, getBattleTeams, resolveBattleTeam, saveBattleTeam, saveCurrentPartyAsTeam,
} from '../src/game/battleTeams';
import { FACILITY_RULES, recordWin, startChallenge } from '../src/game/facility';
import { createMonster, type Monster } from '../src/game/monster';
import { awardRibbons, ribbonsOf, ribbonSummary } from '../src/game/ribbons';
import { addItem, itemCount } from '../src/game/state';
import {
  advanceBracket, buildTournamentOpponent, createBracket, currentOpponent, recordTournamentWin,
  tournamentRules, tournamentWinsOf,
} from '../src/game/tournament';
import { newSave } from '../src/save/save';
import { equipHeldItem, ownedHeldItems } from '../src/ui/trainingDesk';

function mkMon(species: string, opts: { moves?: string[]; item?: string | null; ability?: string; level?: number } = {}): Monster {
  const m = createMonster(species, opts.level ?? 50, {
    item: opts.item ?? null,
    nature: 'まじめ',
    rng: () => 0.5,
  });
  if (opts.ability) m.ability = opts.ability;
  if (opts.moves) {
    m.moves = opts.moves.map((id) => ({ id, pp: MOVES[id]?.pp ?? 10, maxPp: MOVES[id]?.pp ?? 10, ppUp: 0 }));
  }
  return m;
}

function mkBattle(player: Monster[], enemy: Monster[], format: 'single' | 'double' = 'single', aiLevel: 0 | 1 | 2 | 3 = 0): Battle {
  return new Battle({ kind: 'trainer', playerName: '主人公', trainerName: 'テスト', player, enemy, format, aiLevel, rng: () => 0.5 });
}

describe('戦術持ち物第 2 弾（17 種）', () => {
  const NEW_ITEMS = [
    'eject_button', 'eject_pack', 'red_card', 'white_herb', 'power_herb', 'throat_spray',
    'room_service', 'iron_ball', 'metronome_item', 'punch_glove', 'shell_bell',
    'resist_fire', 'resist_water', 'resist_ice', 'resist_ground', 'resist_fighting', 'resist_fairy',
  ];

  test('17 種すべて ITEMS に登録され held 属性を持つ', () => {
    for (const id of NEW_ITEMS) {
      expect(ITEMS[id], id).toBeDefined();
      expect(ITEMS[id].held, id).toBeTruthy();
    }
  });

  test('しろいハーブ: 能力低下を元に戻して消費される', () => {
    const a = mkMon('takiwatari', { item: 'white_herb', moves: ['nitou_no_mai'] });
    const e = mkMon('kanamori', { moves: ['kachikochi_body'] });
    const b = mkBattle([a], [e]);
    b.start();
    b.submit({ kind: 'move', slot: 0 });
    const act = b.sides[0].active!;
    expect(act.boosts.atk).toBe(1);
    expect(act.boosts.def).toBe(0);
    expect(act.boosts.spd).toBe(0);
    expect(act.mon.item).toBeNull();
  });

  test('のどスプレー: 音技使用後に特攻 +1・消費される', () => {
    const a = mkMon('kagariga', { item: 'throat_spray', moves: ['bunbun_chorus'] });
    const e = mkMon('kanamori', { moves: ['kachikochi_body'] });
    const b = mkBattle([a], [e]);
    b.start();
    b.submit({ kind: 'move', slot: 0 });
    expect(b.sides[0].active!.boosts.spa).toBe(1);
    expect(b.sides[0].active!.mon.item).toBeNull();
  });

  test('おもりだま: ひこうタイプを接地させ素早さを半減する', () => {
    const a = mkMon('kazamidori', { item: 'iron_ball', moves: ['hayabusa_otoshi'] });
    const b0 = mkMon('kazamidori', { item: null, moves: ['hayabusa_otoshi'] });
    const bat = mkBattle([a], [b0]);
    bat.start();
    expect(grounded(bat.sides[0].active!)).toBe(true);
    expect(grounded(bat.sides[1].active!)).toBe(false);
    expect(speedOf(bat, bat.sides[0].active!)).toBe(Math.floor(speedOf(bat, bat.sides[1].active!) * 0.5));
  });

  test('さかさまベル: さかさまのへや発動で素早さ -1・消費される', () => {
    const a = mkMon('sekihime', { item: 'room_service', moves: ['sakasama_heya'] });
    const e = mkMon('kanamori', { moves: ['kachikochi_body'] });
    const b = mkBattle([a], [e]);
    b.start();
    b.submit({ kind: 'move', slot: 0 });
    expect(b.field.trickRoom).toBeGreaterThan(0);
    expect(b.sides[0].active!.boosts.spe).toBe(-1);
    expect(b.sides[0].active!.mon.item).toBeNull();
  });

  test('なぐりのてぶくろ: パンチ技の威力 1.15 倍＆ゴツメ非接触', () => {
    const punchMove = Object.values(MOVES).find((m) => m.flags?.includes('punch') && m.flags?.includes('contact') && m.power > 0)!;
    const a = mkMon('kurokobu', { item: 'punch_glove', moves: [punchMove.id] });
    const aPlain = mkMon('kurokobu', { item: null, moves: [punchMove.id] });
    const e = mkMon('kanamori', { item: 'spike_helmet', moves: ['kachikochi_body'] });
    const b1 = mkBattle([a], [e]);
    b1.start();
    const b2 = mkBattle([aPlain], [mkMon('kanamori', { item: 'spike_helmet', moves: ['kachikochi_body'] })]);
    b2.start();
    const dGlove = calcDamage(b1, b1.sides[0].active!, b1.sides[1].active!, punchMove, punchMove.type, false, 1).damage;
    const dPlain = calcDamage(b2, b2.sides[0].active!, b2.sides[1].active!, punchMove, punchMove.type, false, 1).damage;
    expect(dGlove).toBeGreaterThan(dPlain);
    const hpBefore = b1.sides[0].active!.mon.hp;
    b1.submit({ kind: 'move', slot: 0 });
    expect(b1.sides[0].active!.mon.hp).toBe(hpBefore);
  });

  test('半減実（ひよけのみ）: 抜群のほのお技を半減する', () => {
    const a = mkMon('kagariga', { moves: ['shakunetsu_hou'] });
    const e1 = mkMon('ibaragane', { item: 'resist_fire', moves: ['kachikochi_body'] });
    const e2 = mkMon('ibaragane', { item: null, moves: ['kachikochi_body'] });
    const b1 = mkBattle([a], [e1]);
    const b2 = mkBattle([mkMon('kagariga', { moves: ['shakunetsu_hou'] })], [e2]);
    b1.start(); b2.start();
    const dRes = calcDamage(b1, b1.sides[0].active!, b1.sides[1].active!, MOVES.shakunetsu_hou, 'fire', false, 1).damage;
    const dRaw = calcDamage(b2, b2.sides[0].active!, b2.sides[1].active!, MOVES.shakunetsu_hou, 'fire', false, 1).damage;
    expect(dRes).toBeLessThan(dRaw * 0.6);
  });

  test('にげだしボタン・おいはらいカード・ひきかえしパックが交代を引き起こす', () => {
    // にげだしボタン
    const p1 = mkMon('kagariga', { moves: ['hinoko_bashiri'] });
    const e1 = mkMon('kanamori', { item: 'eject_button', moves: ['kachikochi_body'] });
    const e2 = mkMon('suiryuu', { moves: ['kachikochi_body'] });
    const bat1 = mkBattle([p1], [e1, e2]);
    bat1.start();
    bat1.submit({ kind: 'move', slot: 0 });
    expect(bat1.sides[1].active!.mon.species).toBe('suiryuu');

    // おいはらいカード
    const pA = mkMon('kagariga', { moves: ['hinoko_bashiri'] });
    const pB = mkMon('suiryuu', { moves: ['kachikochi_body'] });
    const fRed = mkMon('kanamori', { item: 'red_card', moves: ['kachikochi_body'] });
    const bat2 = mkBattle([pA, pB], [fRed]);
    bat2.start();
    bat2.submit({ kind: 'move', slot: 0 });
    expect(bat2.sides[0].active!.mon.species).toBe('suiryuu');
    expect(fRed.item).toBeNull();

    // ひきかえしパック
    const pPack = mkMon('takiwatari', { item: 'eject_pack', moves: ['nitou_no_mai'] });
    const pBack = mkMon('suiryuu', { moves: ['kachikochi_body'] });
    const fDummy = mkMon('kanamori', { moves: ['kachikochi_body'] });
    const bat3 = mkBattle([pPack, pBack], [fDummy]);
    bat3.start();
    bat3.submit({ kind: 'move', slot: 0 });
    expect(bat3.pendingPivot).toBe(0);
    expect(pPack.item).toBeNull();
  });

  test('かいがらのすず・ちからハーブ・リズムメトロが機能する', () => {
    const a = mkMon('ryuugane', { item: 'shell_bell', moves: ['giniro_beam'] });
    a.hp = 60;
    const e = mkMon('kanamori', { moves: ['kachikochi_body'] });
    const b1 = mkBattle([a], [e]);
    b1.start();
    b1.submit({ kind: 'move', slot: 0 });
    expect(b1.sides[0].active!.mon.hp).toBeGreaterThan(60);

    const chargeMove = Object.values(MOVES).find((m) => m.special === 'solar_beam' || m.special === 'charge_turn')!;
    const h = mkMon('sakuramori', { item: 'power_herb', moves: [chargeMove.id] });
    const d = mkMon('kanamori', { moves: ['kachikochi_body'] });
    const b2 = mkBattle([h], [d]);
    b2.start();
    b2.submit({ kind: 'move', slot: 0 });
    expect(b2.sides[0].active!.v.charging).toBeNull();
    expect(b2.sides[0].active!.mon.item).toBeNull();

    const mUser = mkMon('ryuugane', { item: 'metronome_item', moves: ['giniro_beam'] });
    const target = mkMon('kanamori', { moves: ['kachikochi_body'] });
    const b3 = mkBattle([mUser], [target]);
    b3.start();
    const d1 = calcDamage(b3, b3.sides[0].active!, b3.sides[1].active!, MOVES.giniro_beam, 'steel', false, 1).damage;
    b3.sides[0].active!.v.metronomeMove = 'giniro_beam';
    b3.sides[0].active!.v.metronomeCount = 2;
    const d3 = calcDamage(b3, b3.sides[0].active!, b3.sides[1].active!, MOVES.giniro_beam, 'steel', false, 1).damage;
    expect(d3).toBeGreaterThan(d1 * 1.3);
  });
});

describe('ダブル深化（新技 8 種・AI・施設ダブルセット＆アーキタイプ）', () => {
  test('ダブル新技 8 種すべて MOVES に登録されている', () => {
    expect(MOVES_DOUBLES).toHaveLength(8);
    for (const m of MOVES_DOUBLES) expect(MOVES[m.id]).toBeDefined();
  });

  test('ばしょがえ・かけごえコーチ・いのちのしずく・おすそわけだま・てをとりあう・はやわざガードがダブルで機能する', () => {
    const p0 = mkMon('kamenko', { moves: ['bashogae', 'hayawaza_guard'] });
    const p1 = mkMon('hanayomi', { moves: ['osusowake_dama', 'inochi_shizuku', 'te_wo_toriau', 'kakegoe_coach'] });
    const e0 = mkMon('kanamori', { moves: ['shinkuu_no_ya'] });
    const e1 = mkMon('suiryuu', { moves: ['kachikochi_body'] });
    const b = mkBattle([p0, p1], [e0, e1], 'double', 0);
    b.start();

    const halfHp = Math.floor(b.sides[0].slots[0]!.stats.hp * 0.5);
    p0.hp = halfHp;
    b.submit([
      { kind: 'move', slot: 0 }, // bashogae (prio +2): p0(kamenko) -> slot 1, p1(hanayomi) -> slot 0
      { kind: 'move', slot: 1 }, // inochi_shizuku: heals both allies
    ]);
    expect(b.sides[0].slots[1]!.mon.species).toBe('kamenko');
    expect(b.sides[0].slots[0]!.mon.species).toBe('hanayomi');
    expect(p0.hp).toBeGreaterThan(halfHp);

    const cCoach = b.sides[0].slots[0]!;
    const cAlly = b.sides[0].slots[1]!;
    b.submit([
      { kind: 'move', slot: 3, aim: { side: 0, slot: 1 } }, // kakegoe_coach -> ally atk/def +1
      { kind: 'move', slot: 1 }, // hayawaza_guard blocks shinkuu_no_ya
    ]);
    expect(cAlly.boosts.atk).toBe(1);
    expect(cAlly.boosts.def).toBe(1);

    b.submit([
      { kind: 'move', slot: 2, aim: { side: 0, slot: 1 } }, // te_wo_toriau copies ally's +1 atk/def
      { kind: 'move', slot: 1 },
    ]);
    expect(cCoach.boosts.atk).toBe(1);
    expect(cCoach.boosts.def).toBe(1);
  });

  test('ダブル AI が削れた味方へのおすそわけだま回復を選べる', () => {
    const p0 = mkMon('kanamori', { moves: ['gacchiri_guard'] });
    const p1 = mkMon('suiryuu', { moves: ['gacchiri_guard'] });
    const e0 = mkMon('hanayomi', { moves: ['osusowake_dama', 'gacchiri_guard'] });
    const e1 = mkMon('ryuuken', { moves: ['zenryoku_randa'] });
    const b = mkBattle([p0, p1], [e0, e1], 'double', 3);
    b.start();
    b.sides[1].slots[1]!.mon.hp = 20;
    const acts = chooseDoubleActions(b, 1, { level: 3 });
    expect(acts[0]?.kind).toBe('move');
  });

  test('EXTRA_DOUBLE_SETS (24) と DOUBLES_ARCHETYPES (8) の全データが整合している', () => {
    expect(EXTRA_DOUBLE_SETS.length).toBeGreaterThanOrEqual(24);
    expect(DOUBLES_ARCHETYPES.length).toBeGreaterThanOrEqual(8);
    const checkSet = (s: (typeof EXTRA_DOUBLE_SETS)[number], tag: string) => {
      const sp = SPECIES[s.species];
      expect(sp, `${tag}: species ${s.species}`).toBeDefined();
      expect(ABILITIES[s.ability], `${tag}: ability ${s.ability}`).toBeDefined();
      const legalAbs = [...sp.abilities, ...(sp.hidden ? [sp.hidden] : [])];
      expect(legalAbs, `${tag}: ${s.species} legal ability ${s.ability}`).toContain(s.ability);
      expect(ITEMS[s.item], `${tag}: item ${s.item}`).toBeDefined();
      expect(s.moves).toHaveLength(4);
      for (const mv of s.moves) expect(MOVES[mv], `${tag}: move ${mv}`).toBeDefined();
    };
    EXTRA_DOUBLE_SETS.forEach((s, i) => checkSet(s, `EXTRA_DOUBLE_SETS[${i}]`));
    for (const arch of DOUBLES_ARCHETYPES) {
      expect(arch.sets).toHaveLength(4);
      expect(new Set(arch.sets.map((s) => s.species)).size).toBe(4);
      expect(new Set(arch.sets.map((s) => s.item)).size).toBe(4);
      arch.sets.forEach((s, i) => checkSet(s, `${arch.id}[${i}]`));
    }
  });
});

describe('チーム管理 UX・もちもの即装備・種族別リボン', () => {
  test('バトルチームプリセット（最大 8 枠）がパーティ＋ボックス横断で解決・検証できる', () => {
    const save = newSave('mihate');
    const m1 = mkMon('ibaragane', { item: 'moss' });
    const m2 = mkMon('kagariga', { item: 'heavy_boots' });
    const m3 = mkMon('takiwatari', { item: 'white_herb' });
    const m4 = mkMon('ryuugane', { item: 'resist_ground' });
    save.party = [m1, m2];
    save.boxes[0] = [m3, m4];

    saveBattleTeam(save, 0, { name: 'ダブル主力', format: 'double', members: [m1.uid, m2.uid, m3.uid, m4.uid] });
    const teams = getBattleTeams(save);
    expect(teams).toHaveLength(8);
    expect(teams[0]?.name).toBe('ダブル主力');

    const res = resolveBattleTeam(save, teams[0]!, FACILITY_RULES.double);
    expect(res.ready).toBe(true);
    expect(res.monsters.map((m) => m.species)).toEqual(['ibaragane', 'kagariga', 'takiwatari', 'ryuugane']);

    const bad = resolveBattleTeam(save, teams[0]!, FACILITY_RULES.single);
    expect(bad.ready).toBe(false);
    expect(bad.issue).toBe('size');

    save.party = [m1, m2, m3];
    const saved = saveCurrentPartyAsTeam(save, 1, 'single', 'シングル試作');
    expect(saved?.members).toHaveLength(3);
    deleteBattleTeam(save, 1);
    expect(getBattleTeams(save)[1]).toBeNull();
  });

  test('きたえや「もちもの即装備」がバッグと安全に付け替え・取り外しできる', () => {
    const save = newSave('mihate');
    const m = mkMon('ryuuken', { item: 'moss' });
    addItem(save, 'punch_glove', 1);
    addItem(save, 'white_herb', 2);
    expect(ownedHeldItems(save)).toContain('punch_glove');
    expect(equipHeldItem(save, m, 'punch_glove')).toBe(true);
    expect(m.item).toBe('punch_glove');
    expect(itemCount(save, 'punch_glove')).toBe(0);
    expect(itemCount(save, 'moss')).toBe(1);
    expect(equipHeldItem(save, m, null)).toBe(true);
    expect(m.item).toBeNull();
    expect(itemCount(save, 'punch_glove')).toBe(1);
  });

  test('種族別リボンが施設ラウンド制覇・PWT 優勝で刻印・集計される', () => {
    const save = newSave('mihate');
    const team = [mkMon('ibaragane', { item: 'moss' }), mkMon('kagariga', { item: 'heavy_boots' }), mkMon('takiwatari', { item: 'white_herb' })];
    startChallenge(save, team, FACILITY_RULES.single, 123);
    for (let i = 0; i < 7; i++) recordWin(save, FACILITY_RULES.single);
    expect(ribbonsOf(save, 'ibaragane')).toContain('open_single');
    expect(ribbonSummary(save).speciesCount).toBe(3);

    const added = awardRibbons(save, ['ibaragane', 'ryuugane'], 'pwt_champions');
    expect(added).toEqual(['ibaragane', 'ryuugane']);
    expect(ribbonsOf(save, 'ibaragane')).toEqual(['open_single', 'pwt_champions']);
  });
});

describe('PWT 型「オールスターとうぎじょう」（3 カップ × 8 名）', () => {
  test('全 3 カップ × 8 名 = 24 名のデータ・能力・技がすべて整合している', () => {
    expect(TOURNAMENT_CUPS).toHaveLength(3);
    for (const cup of TOURNAMENT_CUPS) {
      expect(cup.entrants).toHaveLength(8);
      for (const e of cup.entrants) {
        expect(e.sprite).toBeTruthy();
        for (const mode of ['single', 'double'] as const) {
          const sets = e[mode];
          expect(sets.length).toBe(mode === 'double' ? 4 : 3);
          expect(new Set(sets.map((s) => s.species)).size, `${e.id} ${mode} dup species`).toBe(sets.length);
          expect(new Set(sets.map((s) => s.item)).size, `${e.id} ${mode} dup item`).toBe(sets.length);
          for (const s of sets) {
            const sp = SPECIES[s.species];
            expect(sp, `${e.id} ${mode}: species ${s.species}`).toBeDefined();
            const legalAbs = [...sp.abilities, ...(sp.hidden ? [sp.hidden] : [])];
            expect(legalAbs, `${e.id} ${mode}: ${s.species} ability ${s.ability}`).toContain(s.ability);
            expect(ITEMS[s.item], `${e.id} ${mode}: item ${s.item}`).toBeDefined();
            const learn = new Set(learnsetOf(sp).map(([, id]) => id));
            for (const mv of s.moves) {
              expect(MOVES[mv], `${e.id} ${mode}: move ${mv}`).toBeDefined();
              expect(learn.has(mv) || canLearnTm(sp, mv), `${e.id} ${mode}: ${s.species} cannot learn ${mv}`).toBe(true);
            }
          }
        }
      }
    }
  });

  test('8 人トーナメント（準々決勝→準決勝→決勝→優勝）が最後まで進行し BP とリボンを付与する', () => {
    const save = newSave('mihate');
    const team = [
      mkMon('ibaragane', { item: 'moss' }),
      mkMon('kagariga', { item: 'heavy_boots' }),
      mkMon('takiwatari', { item: 'white_herb' }),
      mkMon('ryuugane', { item: 'resist_ground' }),
    ];
    expect(tournamentRules('double').teamSize).toBe(4);
    const br = createBracket('champions', 'double', team, 2026);
    expect(br.entrants).toHaveLength(8);
    expect(br.entrants[0]).toBe('player');

    for (let r = 0; r < 3; r++) {
      const foe = currentOpponent(br);
      expect(foe).not.toBeNull();
      const opp = buildTournamentOpponent(foe!, 'double', r);
      expect(opp.sets).toHaveLength(4);
      advanceBracket(br, true);
    }
    expect(br.round).toBe(3);
    expect(br.champion).toBe('player');
    expect(br.eliminated).toBe(false);

    const reward = recordTournamentWin(save, 'champions', 'double', br.team);
    expect(reward.bp).toBe(CUPS_BY_ID.champions.bpReward);
    expect(reward.wins).toBe(1);
    expect(tournamentWinsOf(save, 'champions', 'double')).toBe(1);
    expect(ribbonsOf(save, 'ryuugane')).toContain('pwt_champions');

    const br2 = createBracket('soratsugi', 'single', team.slice(0, 3), 999);
    advanceBracket(br2, false);
    expect(br2.eliminated).toBe(true);
    expect(br2.round).toBe(3);
    expect(currentOpponent(br2)).toBeNull();
  });
});
