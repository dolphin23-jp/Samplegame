/**
 * バトルエンジンの ひんし・経験値・決着（勝ち負けの 判定と 戦闘の おわり）。
 */
import { expGain } from '../../data/growth';
import { ITEMS } from '../../data/items';
import { MOVES } from '../../data/moves';
import { addEvs, addExp, calcStats, displayName, expProgress, isFainted, speciesOf } from '../../game/monster';
import type { Battle } from './battle';
import { boost, pos, pushHp } from './effects';
import { noteFaint } from './mihate';
import type { BattleResult, Combatant, Side } from './state';
import { wildPrize } from '../../game/relief';

export function checkFaints(b: Battle, ...cs: Combatant[]): void {
  for (const c of cs) {
    if (!isFainted(c.mon) || c.v.faintDone) continue;
    c.v.faintDone = true;
    noteFaint(b, c.side);
    c.v.charging = null;
    c.v.semi = false;
    b.ev.push({ t: 'faint', ...pos(c) });
    b.msg(`${b.nameOf(c)}は めを まわした！`);
    c.mon.status = null;
    c.mon.sleep = undefined;
    if (c.side === 0 && !b.isPartnerMon(c)) c.mon.friendship = Math.max(0, c.mon.friendship - 1);
    if (b.isTag && c.side === 0) tagFaintLine(b, c);
    // いきおいづく: シングルは 正面の 相手、ダブルは たおした 相手
    const foe = b.isDouble ? (b.acting && b.acting.side !== c.side ? b.acting : null) : b.sides[c.side === 0 ? 1 : 0].active;
    if (foe && !isFainted(foe.mon) && foe.ability === 'moxie') { b.reveal(foe); boost(b, foe, { atk: 1 }, true); }
    if (c.side === 1) awardExp(b, c);
    else if (b.isDouble) for (const set of b.foeParticipants.values()) set.delete(c.index);
    else b.participants.delete(c.index);
    const alive = (s: Side) => b.sides[s].party.some((m) => !isFainted(m));
    if (!alive(0) || !alive(1)) checkEnd(b);
  }
}

/**
 * タッグ: こちらが たおれた ときの ことば。味方トレーナーは「ハコベ: ○○、 もどって！」（控えが なければ あとを たのむ）、
 * プレイヤーの 手持ちが つきたら 味方に まかせる（コマンドは もう きかれない）。
 */
function tagFaintLine(b: Battle, c: Combatant): void {
  const pt = b.opts.partner!;
  const left = (owner: 0 | 1) => b.sides[0].party.some((m, i) => b.ownerOf(0, i) === owner && !isFainted(m));
  if (b.isPartnerMon(c)) {
    if (left(1)) b.msg(`${pt.name}: ${displayName(c.mon)}、 もどって！`);
    else if (left(0)) b.msg(`${pt.name}: ごめん…… あとは まかせた！`);
  } else if (!left(0) && left(1)) {
    b.msg(`${b.opts.playerName}の てもちは もう たたかえない！ あとは ${pt.name}に まかせよう！`);
  }
}

/**
 * たおした・つかまえた 相手 1 匹ぶんの 経験値と努力値を くばる（現行世代: つかまえても もらえる）。
 * その相手と 戦った 仲間は まるごと、がくしゅうのわ が オンなら 戦っていない 仲間も 半分。
 */
export function awardExp(b: Battle, foe: Combatant): void {
  if (b.opts.noExp) return;
  const s = speciesOf(foe.mon);
  const party = b.sides[0].party;
  // ダブル: その相手と 場に いっしょに いた 味方が 戦った ことになる
  const foughtSet = b.isDouble ? b.foeParticipants.get(foe.mon.uid) ?? new Set<number>() : b.participants;
  party.forEach((m, i) => {
    // タッグの 味方トレーナーの モンスターは 経験値も 努力値も もらわない
    if (isFainted(m) || b.ownerOf(0, i) !== 0) return;
    const fought = foughtSet.has(i);
    if (!fought && !b.opts.expShare) return;
    const lucky = !!m.item && ITEMS[m.item]?.held === 'lucky_egg';
    const gained = expGain(s.expYield, foe.mon.level, m.level, { lucky, share: fought ? undefined : b.opts.expShareRate ?? 0.5 });
    addEvs(m, s.evYield);
    if (m.level >= 100) return;
    const from = expProgress(m);
    const ups = addExp(m, gained);
    b.ev.push({ t: 'exp', index: i, gained, from, to: expProgress(m), levels: ups.length });
    b.msg(`${displayName(m)}は ${gained}の けいけんちを もらった！`);
    for (const u of ups) {
      b.leveled.add(m.uid);
      b.ev.push({ t: 'level', index: i, level: u.level, before: u.before, after: u.after });
      b.msg(`${displayName(m)}は レベル ${u.level}に あがった！`);
      for (const act of b.sides[0].slots) {
        if (act && act.index === i) {
          act.stats = calcStats(m);
          pushHp(b, act, m.hp);
        }
      }
      for (const id of u.learned) b.msg(`${displayName(m)}は ${MOVES[id]?.name}を おぼえた！`);
      for (const id of u.pending) b.ev.push({ t: 'learn', index: i, move: id });
    }
  });
  if (b.isDouble) { b.foeParticipants.delete(foe.mon.uid); return; }
  // 次の相手に向けて、いま場にいる味方だけを参加者にする
  b.participants.clear();
  const act = b.sides[0].active;
  if (act && !isFainted(act.mon)) b.participants.add(act.index);
}

/** 勝ち負けの判定。決着していれば true */
export function checkEnd(b: Battle): boolean {
  if (b.ended) return true;
  const alive = (s: Side) => b.sides[s].party.some((m) => !isFainted(m));
  if (!alive(1)) {
    if (b.opts.kind === 'trainer') {
      b.msg(`${b.opts.trainerName}との しょうぶに かった！`);
    }
    if (b.opts.kind === 'trainer' && !b.opts.noPrize) {
      const last = b.sides[1].party[b.sides[1].party.length - 1];
      let prize = (b.opts.prizeBase ?? 40) * (last?.level ?? 5);
      if (b.sides[0].party.some((m, i) => b.ownerOf(0, i) === 0 && m.item && ITEMS[m.item]?.held === 'amulet_coin')) prize *= 2;
      b.ev.push({ t: 'money', amount: prize });
      b.msg(`${prize}リン もらった！`);
    }
    // 野生でも 少し ひろえる（お金の きゅうさい。src/game/relief.ts）
    if (b.opts.kind === 'wild' && !b.opts.noPrize) {
      const doubled = b.sides[0].party.some((m) => m.item && ITEMS[m.item]?.held === 'amulet_coin');
      const found = wildPrize(b.sides[1].party.map((m) => m.level), doubled);
      if (found > 0) {
        b.ev.push({ t: 'money', amount: found });
        b.msg(`${b.opts.playerName}は ${found}リン ひろった！`);
      }
    }
    finish(b, 'win');
    return true;
  }
  if (!alive(0)) {
    b.msg('てもちの モンスターが みんな たおれて しまった……');
    finish(b, 'lose');
    return true;
  }
  return false;
}

export function finish(b: Battle, r: BattleResult): void {
  b.ended = true;
  b.result = r;
  b.phase = 'end';
  // 戦闘中だけの変化を戻す（能力ランクなどはモンスター側に残らない）
  for (const m of b.sides[0].party) {
    if (m.status === 'tox') m.status = 'psn';
    if (b.restoreItems.has(m.uid)) m.item = b.restoreItems.get(m.uid) ?? null;
  }
  b.ev.push({ t: 'end', result: r });
}
