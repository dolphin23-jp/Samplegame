/**
 * バトルフロンティア向け 新アイテム・新戦術技・エンジン修正・ゼロ苦行育成・フロンティア3モードの総合テスト。
 */
import { describe, expect, it } from 'vitest';
import { Battle } from '../src/battle/engine/battle';
import { calcDamage, grounded, moveEffectiveness } from '../src/battle/engine/calc';
import { boost } from '../src/battle/engine/effects';
import { moveUsable } from '../src/battle/engine/moveFlow';
import { switchTo } from '../src/battle/engine/switching';
import { ABILITIES } from '../src/data/abilities';
import { FACILITY_MASTER_UBERS, FACILITY_UBER_SETS } from '../src/data/facility';
import { ITEMS } from '../src/data/items';
import { canLearnTm, eggMovesOf, learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { ALL_SPECIES_LIST, SPECIES } from '../src/data/species';
import {
  eligibility, FACILITY_RULES_FACTORY, FACILITY_RULES_STANDARD, FACILITY_RULES_UBERS, masterTeam, opponentFor, recordOf, recordWin,
  rentalDraft, roundOpponents, rulesFor, seededRng, setPool, startChallenge, swapRental, validateTeam,
} from '../src/game/facility';
import { calcStats, createMonster, ivOf, jumpLevel, slotFor, toggleIvZero, type Monster } from '../src/game/monster';
import { canUseOutside, targetsMonster, useOutside } from '../src/game/useItem';
import { BOX_COUNT, migrate, newSave } from '../src/save/save';
import { relearnableMoves } from '../src/ui/relearn';
import {
  adjustEv, allAbilitiesOf, allTutorMoves, applyEvPreset, levelUpTo, setMonsterAbility, statsAt50,
} from '../src/ui/trainingDesk';

const mk = (species: string, level: number, moves: string[], extra: Partial<Monster> = {}): Monster => {
  const m = createMonster(species, level, { moves, nature: 'まじめ', shinyChance: 0, rng: seededRng(7) });
  return Object.assign(m, extra);
};

const makeBattle = (p: Monster[], e: Monster[], extra: Record<string, unknown> = {}) => {
  const b = new Battle({
    player: p,
    enemy: e,
    kind: 'trainer',
    playerName: 'テスト',
    trainerName: 'あいて',
    aiLevel: 1,
    rng: seededRng(11),
    noExp: true,
    noPrize: true,
    time: 'day',
    ...extra,
  });
  b.start();
  return b;
};

describe('新対戦アイテム（7種）', () => {
  it('heavy_boots（あつぞこブーツ）: ステルスロック・まきびし・どくびし・ねばねばネットをすべて無効化', () => {
    const p1 = mk('hibanagiri', 50, ['nokake'], { item: 'heavy_boots' });
    const p2 = mk('hibanagiri', 50, ['nokake'], { item: 'heavy_boots' });
    const b = makeBattle([p1, p2], [mk('kayane', 50, ['nokake'])]);
    b.sides[0].hazards = { rocks: true, spikes: 3, tspikes: 2, crack: true, web: true };
    const hp0 = p2.hp;
    switchTo(b, 0, 1);
    expect(b.player.mon.hp).toBe(hp0);
    expect(b.player.mon.status).toBeNull();
    expect(b.player.boosts.spe).toBe(0);
  });

  it('clear_amulet（クリアチャーム）: 相手からの能力ダウン（ねばねばネット含む）を無効化', () => {
    const b = makeBattle([mk('hibanagiri', 50, ['nokake'], { item: 'clear_amulet' })], [mk('kayane', 50, ['nokake'])]);
    const ok = boost(b, b.player, { atk: -1 }, false, b.enemy);
    expect(ok).toBe(false);
    expect(b.player.boosts.atk).toBe(0);
    // 自分の技の反動ダウンは防がない
    expect(boost(b, b.player, { def: -1 }, false, b.player)).toBe(true);
    expect(b.player.boosts.def).toBe(-1);
  });

  it('covert_cloak（おんみつマント）: 相手の追加効果・ねこだましひるみを無効化', () => {
    const b = makeBattle(
      [mk('ashinami', 50, ['bikkuri_pachin'])],
      [mk('kokeyama', 50, ['nokake'], { item: 'covert_cloak' })],
    );
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.v.flinch).toBeFalsy();
  });

  it('weakness_policy（じゃくてんほけん）: 弱点ダメージ耐えで こうげき・とくこう +2 ＆ 消費', () => {
    const e = mk('kokeyama', 50, ['nokake'], { item: 'weakness_policy' });
    const b = makeBattle([mk('hikoro', 15, ['shakunetsu_hou'])], [e]);
    b.player.stats.spa = 30;
    b.player.stats.spe = 999;
    b.rng = () => 0.1;
    b.enemy.ability = 'overgrow'; // thick_fat を避ける
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.boosts.atk).toBe(2);
    expect(b.enemy.boosts.spa).toBe(2);
    expect(b.enemy.mon.item).toBeNull();
  });

  it('loaded_dice（いかさまダイス）: 2〜5回連続技が 4〜5回当たる', () => {
    const p = mk('hyougajika', 50, ['tsurara_renda'], { item: 'loaded_dice' });
    const e = mk('tsukigane', 50, ['nokake']);
    const b = makeBattle([p], [e]);
    b.rng = () => 0; // 最小ロール
    const evs = b.submit({ kind: 'move', slot: 0 });
    const hitMsg = evs.find((x) => x.t === 'msg' && /かい あたった/.test(x.text));
    expect(hitMsg && hitMsg.t === 'msg' && /[45]かい あたった/.test(hitMsg.text)).toBe(true);
  });

  it('air_balloon（ふうせん）: じめん無効＋直接攻撃で割れる', () => {
    const b = makeBattle(
      [mk('kayane', 50, ['nokake'])],
      [mk('fuusha', 50, ['nokake'], { item: 'air_balloon' })],
    );
    expect(grounded(b.enemy)).toBe(false);
    expect(moveEffectiveness(b, b.player, b.enemy, MOVES.ooyure)).toBe(0);
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.mon.item).toBeNull();
    expect(grounded(b.enemy)).toBe(true);
  });

  it('mental_herb（メンタルハーブ）: ちょうはつ・アンコールを即回復して消費', () => {
    const b = makeBattle(
      [mk('ashinami', 50, ['mouichido'])],
      [mk('kokeyama', 50, ['nokake'], { item: 'mental_herb' })],
    );
    b.enemy.v.lastMove = 'nokake';
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.v.encore).toBeUndefined();
    expect(b.enemy.mon.item).toBeNull();
  });
});

describe('新戦術技（5種）と霧・特性バランス', () => {
  it('みがわり: HP 1/4 を削って身代わりを展開し、攻撃を肩代わりする（音技は貫通）', () => {
    const b = makeBattle(
      [mk('ashinami', 50, ['migawari_ningyou'])],
      [mk('kayane', 50, ['wata_atari'])],
    );
    const hp0 = b.player.mon.hp;
    b.submit({ kind: 'move', slot: 0 });
    expect(b.player.v.subHp ?? 0).toBeGreaterThan(0);
    expect(b.player.mon.hp).toBe(hp0 - Math.floor(b.player.stats.hp / 4));
    // 音技は身代わりを貫通して本体 HP を減らす
    const hpAfterSub = b.player.mon.hp;
    b.enemy.mon.moves = [slotFor('hibikiwataru_koe')];
    b.player.v.subHp = 999;
    b.player.mon.moves = [slotFor('nokake')];
    b.submit({ kind: 'move', slot: 0 });
    expect(b.player.mon.hp).toBeLessThan(hpAfterSub);
  });

  it('アンコール: 直前の技に 3 ターン固定する', () => {
    const b = makeBattle(
      [mk('ashinami', 50, ['mouichido'])],
      [mk('kokeyama', 50, ['nokake', 'taiboku_otoshi'])],
    );
    b.enemy.v.lastMove = 'nokake';
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.v.encore?.move).toBe('nokake');
    expect(moveUsable(b.enemy, 'nokake', 10)).toBe(true);
    expect(moveUsable(b.enemy, 'taiboku_otoshi', 10)).toBe(false);
  });

  it('すてゼリフ: 相手の こうげき・とくこう -1 して控えと交代', () => {
    const b = makeBattle(
      [mk('noroshigami', 50, ['sutezerifu']), mk('kokeyama', 50, ['nokake'])],
      [mk('kitaboshi', 50, ['nokake'])],
    );
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.boosts.atk).toBe(-1);
    expect(b.enemy.boosts.spa).toBe(-1);
    expect(b.phase).toBe('pivot');
  });

  it('クリアスモッグ: ダメージを与えつつ相手の能力変化を 0 に戻す', () => {
    const b = makeBattle(
      [mk('dokugasa_mihate', 50, ['kuroi_kiri_dama'])],
      [mk('kokeyama', 50, ['nokake'])],
    );
    b.enemy.boosts.atk = 3;
    b.enemy.boosts.def = 2;
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.boosts.atk).toBe(0);
    expect(b.enemy.boosts.def).toBe(0);
  });

  it('ねばねばネット: 設置 → 接地した相手の素早さ -1、そらそうじで解除', () => {
    const b = makeBattle(
      [mk('sakigake', 50, ['nebaneba_ami', 'sora_souji'])],
      [mk('kokeyama', 50, ['nokake']), mk('kitaboshi', 50, ['nokake'])],
    );
    b.submit({ kind: 'move', slot: 0 });
    expect(b.sides[1].hazards.web).toBe(true);
    switchTo(b, 1, 1);
    expect(b.enemy.boosts.spe).toBe(-1);
    b.submit({ kind: 'move', slot: 1 });
    expect(b.sides[1].hazards.web).toBe(false);
  });

  it('霧（fog）は ゴースト・フェアリー技を 1.2倍、設置技ダメージを半減する', () => {
    const e2 = mk('kitaboshi', 50, ['nokake']);
    const b = makeBattle([mk('ichimatsu', 50, ['obake_dama'])], [mk('kokeyama', 50, ['nokake']), e2]);
    b.rng = () => 0.5;
    const d0 = calcDamage(b, b.player, b.enemy, MOVES.obake_dama, 'ghost', false, 1).damage;
    b.field.weather = 'fog';
    const d1 = calcDamage(b, b.player, b.enemy, MOVES.obake_dama, 'ghost', false, 1).damage;
    expect(d1).toBeGreaterThan(d0);
    // ステルスロック半減（kitaboshi は water/ice で岩 2 倍 → 通常 1/4、霧なら 1/8）
    b.sides[1].hazards.rocks = true;
    const hp0 = e2.hp;
    switchTo(b, 1, 1);
    const dmgFog = hp0 - b.enemy.mon.hp;
    const expectedNormal = Math.max(1, Math.floor((b.enemy.stats.hp * 2) / 8));
    expect(dmgFog).toBeLessThan(expectedNormal);
  });

  it('ミハテ防御特性（はつねつ等）は かたやぶり（mold_breaker）で貫通できる', () => {
    const b = makeBattle(
      [mk('hibanagiri', 50, ['reiki_beam'])],
      [mk('gokousou', 50, ['nokake'])],
    );
    b.player.ability = 'mold_breaker';
    b.enemy.ability = 'hatsunetsu';
    const hp0 = b.enemy.mon.hp;
    b.submit({ kind: 'move', slot: 0 });
    expect(b.enemy.mon.hp).toBeLessThan(hp0);
  });
});

describe('ゼロ苦行育成・ボックス拡張・個体値 0', () => {
  it('ボックスは 20 箱（600 枠）に拡張され、旧セーブからの移行も壊れない', () => {
    expect(BOX_COUNT).toBe(20);
    const s = newSave();
    expect(s.boxes.length).toBe(20);
    const old = JSON.parse(JSON.stringify(s));
    old.boxes = old.boxes.slice(0, 8);
    const migrated = migrate(old);
    expect(migrated.boxes.length).toBe(20);
  });

  it('個体値 0 トグル（A0 / S0）と アイテム（iv_zero_atk / iv_zero_spe / candy_10 / candy_50）', () => {
    const m = mk('kokeyama', 10, ['nokake']);
    const atk31 = calcStats(m).atk;
    expect(ivOf(m, 'atk')).toBe(31);
    expect(targetsMonster('iv_zero_atk')).toBe(true);
    expect(targetsMonster('candy_50')).toBe(true);
    expect(canUseOutside(m, 'iv_zero_atk')).toBe(true);
    const r1 = useOutside(newSave(), m, 'iv_zero_atk');
    expect(r1.ok).toBe(true);
    expect(ivOf(m, 'atk')).toBe(0);
    expect(calcStats(m).atk).toBeLessThan(atk31);
    // もう一度使うと 31 に戻る
    toggleIvZero(m, 'atk');
    expect(ivOf(m, 'atk')).toBe(31);
    // candy_10 / candy_50
    const r2 = useOutside(newSave(), m, 'candy_10');
    expect(r2.ok).toBe(true);
    expect(m.level).toBe(20);
    const r3 = jumpLevel(m, 50);
    expect(r3?.level).toBe(70);
  });

  it('タマゴ技がタマゴ厳選なしで思い出し一覧に出る', () => {
    const m = mk('mebaku', 5, ['nokake']);
    const list = relearnableMoves(m);
    for (const em of SPECIES.mebaku.eggMoves ?? []) expect(list).toContain(em);
  });

  it('きたえやヘルパー: EVプリセット・±調整・双方向特性変更・全技チューター・Lv50/100', () => {
    const m = mk('gokousou', 25, ['nokake']);
    applyEvPreset(m, 'HC');
    expect(m.evs).toEqual({ hp: 252, atk: 0, def: 4, spa: 252, spd: 0, spe: 0 });
    expect(adjustEv(m, 'hp', -28)).toBe(-28);
    expect(m.evs.hp).toBe(224);
    expect(statsAt50(m).spa).toBeGreaterThan(100);
    // 通常 ↔ かくれ特性の双方向切替
    const abs = allAbilitiesOf(m);
    expect(abs.some((a) => a.id === 'drought' && a.hidden)).toBe(true);
    expect(setMonsterAbility(m, 'drought')).toBe(true);
    expect(m.ability).toBe('drought');
    expect(m.hiddenAbility).toBe(true);
    expect(setMonsterAbility(m, 'hatsunetsu')).toBe(true);
    expect(m.ability).toBe('hatsunetsu');
    expect(m.hiddenAbility).toBe(false);
    // 全技チューター（タマゴ技＋全レベル技＋対応TM）
    const tutor = allTutorMoves(m);
    expect(tutor).toContain('migawari_ningyou');
    expect(tutor).toContain('shakunetsu_hou');
    // 即時レベル 50
    expect(levelUpTo(m, 50)).toBe(50);
    expect(m.level).toBe(50);
  });
});

describe('バトルフロンティア追加 3 モード（いっぱんせん・レンタルバトル・てんかいせん）', () => {
  it('いっぱんせん（standard）: 種族値 574 以下のみ出場可。相手プール・あるじも 574 以下', () => {
    const rules = rulesFor('single', 'standard');
    expect(rules.maxBst).toBe(574);
    expect(eligibility(mk('kokeyama', 50, ['nokake']), rules)).toBe('ok');
    expect(eligibility(mk('oboromusha', 50, ['nokake']), rules)).toBe('banned');
    expect(eligibility(mk('enzan', 50, ['nokake']), rules)).toBe('banned');
    for (const p of setPool(rules)) {
      const bst = SPECIES[p.set.species].base.reduce((a, b) => a + b, 0);
      expect(bst, p.set.species).toBeLessThanOrEqual(574);
    }
    for (const s of [...masterTeam('silver', 'single', 'standard'), ...masterTeam('gold', 'single', 'standard')]) {
      const bst = SPECIES[s.species].base.reduce((a, b) => a + b, 0);
      expect(bst, s.species).toBeLessThanOrEqual(574);
    }
    expect(roundOpponents(101, 4, rules).length).toBe(7);
  });

  it('レンタルバトル（factory）: 6 匹の重複なしレンタル生成＆勝利後の 1 匹交換', () => {
    const rules = FACILITY_RULES_FACTORY.single;
    const draft = rentalDraft(777, 0, rules, 6);
    expect(draft.length).toBe(6);
    expect(new Set(draft.map((m) => m.species)).size).toBe(6);
    expect(new Set(draft.map((m) => m.item)).size).toBe(6);
    expect(validateTeam(draft.slice(0, 3), rules).ok).toBe(true);
    const swapped = swapRental(draft.slice(0, 3), 0, draft[3], 50);
    expect(swapped).not.toBeNull();
    expect(swapped![0].species).toBe(draft[3].species);
    // 重複種族の交換は拒否
    expect(swapRental(draft.slice(0, 3), 0, draft[1], 50)).toBeNull();
  });

  it('てんかいせん（ubers）: 伝説・幻セットの合法性、解禁出場、あるじチーム、記録分離', () => {
    const rules = FACILITY_RULES_UBERS.single;
    expect(eligibility(mk('amakakeru', 50, ['nokake']), rules)).toBe('ok');
    expect(eligibility(mk('hitoyojima', 50, ['nokake']), rules)).toBe('ok');
    const uberAll = [
      ...FACILITY_UBER_SETS,
      ...FACILITY_MASTER_UBERS.silver,
      ...FACILITY_MASTER_UBERS.gold,
      ...FACILITY_MASTER_UBERS.double.silver,
      ...FACILITY_MASTER_UBERS.double.gold,
    ];
    for (const s of uberAll) {
      const sp = SPECIES[s.species];
      expect(sp, s.species).toBeTruthy();
      expect([...sp.abilities, sp.hidden].filter(Boolean)).toContain(s.ability);
      expect(ITEMS[s.item]?.pocket === 'held' || ITEMS[s.item]?.pocket === 'berries').toBe(true);
      const ls = new Set([...learnsetOf(sp).map(([, id]) => id), ...eggMovesOf(sp)]);
      for (const mv of s.moves) {
        expect(MOVES[mv], mv).toBeTruthy();
        expect(ls.has(mv) || canLearnTm(sp, mv), `${s.species} cannot learn ${mv}`).toBe(true);
      }
    }
    const master = opponentFor(12, 21, rules);
    expect(master.master).toBe('silver');
    expect(master.sets.map((s) => s.species)).toEqual(FACILITY_MASTER_UBERS.silver.map((s) => s.species));
    // 記録が open / standard / factory / ubers で独立して保存・移行される
    const save = newSave();
    startChallenge(save, [mk('amakakeru', 50, ['nokake']), mk('hitoyojima', 50, ['nokake']), mk('ishibumi', 50, ['nokake'])], rules, 55);
    recordWin(save, rules);
    const loaded = migrate(JSON.parse(JSON.stringify(save)));
    expect(recordOf(loaded.facility!, 'single', 'ubers').best).toBe(1);
    expect(recordOf(loaded.facility!, 'single', 'open').best).toBe(0);
    expect(recordOf(loaded.facility!, 'single', 'standard').best).toBe(0);
    expect(recordOf(loaded.facility!, 'single', 'factory').best).toBe(0);
    expect(FACILITY_RULES_STANDARD.single.ruleset).toBe('standard');
  });

  it('大規模モンスター再設計: 全特性の活用・全FE種のタマゴ技配備・多彩な種族値アーキタイプ', () => {
    const fe = ALL_SPECIES_LIST.filter((s) => !s.evo || s.evo.length === 0);
    // 1. 全特性に少なくとも 1 種の最終進化・単独ユーザーが存在する
    const usedAbilities = new Set<string>();
    for (const s of fe) {
      for (const a of s.abilities) usedAbilities.add(a);
      if (s.hidden) usedAbilities.add(s.hidden);
      // 2. 全最終進化・単独種に固有のタマゴ技（または系統タマゴ技）が配備されている
      expect(eggMovesOf(s).length, `${s.id} has no eggMoves`).toBeGreaterThanOrEqual(4);
    }
    for (const id of Object.keys(ABILITIES)) {
      expect(usedAbilities.has(id), `Unused ability: ${id}`).toBe(true);
    }
    // 3. 低種族値職人枠・鈍足トリル核弾頭・高耐久要塞・超高速スイーパーが共存する
    const bsts = fe.map((s) => s.base.reduce((a, b) => a + b, 0));
    expect(bsts.filter((x) => x <= 470).length).toBeGreaterThanOrEqual(8);
    expect(fe.filter((s) => s.base[5] <= 35).length).toBeGreaterThanOrEqual(20);
    expect(fe.filter((s) => s.base[5] >= 120).length).toBeGreaterThanOrEqual(18);
    expect(Math.max(...fe.map((s) => s.base[0]))).toBeGreaterThanOrEqual(140);
    expect(Math.max(...fe.map((s) => s.base[2]))).toBeGreaterThanOrEqual(145);
    expect(Math.max(...fe.map((s) => s.base[4]))).toBeGreaterThanOrEqual(135);
    // 4. 進化後でも進化前のタマゴ技を継承して思い出せる
    const koke = mk('kokeyama', 50, ['nokake']);
    expect(relearnableMoves(koke, { allLevels: true })).toContain('hozue_uchi');
    expect(allTutorMoves(koke)).toContain('suitori_tane');
  });
});

