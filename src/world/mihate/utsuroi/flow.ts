/**
 * うつろいの いせきの できごとの ながれ（うけつけ → ルール → 階を おりる → 休みの 部屋・主 → そとへ でる／まける）。
 * マップ（isle.ts・floor.ts）からは 動的 import で よぶ（画面の コードを マップの データから はなす）。しくみは src/game/utsuroi.ts。
 *
 * セーブの きまり（バトル施設と おなじく セーブに 探検ごと 書く）:
 *  - 階に ついた ときに レポートを かく（主人公は その 階の 着く 場所）。とちゅうで メニューから かいても よい
 *  - 読みこむと その 階・その 場所から つづく（階は id から 作りなおす。ひろった 道具・かった しらべびとは フラグで のこる）
 *  - 探検が おわったら（そとへ でた・まけた）うつろいじまの うけつけの まえで レポートを かく
 * まけた ときは ふつうの 全滅の かわりに ruinsWhiteout（battle/launch.ts の whiteout から よばれる。お金は へらない）。
 */
import { ITEMS } from '../../../data/items';
import { SPECIES } from '../../../data/species';
import type { Game } from '../../../engine/scene';
import { currentClock } from '../../../game/clock';
import { hasValidTeam, type FacilityRules } from '../../../game/facility';
import type { Monster } from '../../../game/monster';
import { healParty } from '../../../game/state';
import {
  activeRun, addFind, currentFloorId, dailyBest, dailySeed, descend, endRun, exchangeList, FOSSIL_LEVEL, FOSSIL_SPECIES, getUtsuroi,
  isMasterFloor, isRestFloor, MASTER_EVERY, masterBeaten, MODE_NAME, MOTIKOMI, RENTAL, rentalChoices, rentalMonster, REST_EVERY, RULE_NAME, spendShards, startRun,
  type EndResult, type UtsuroiMode, type UtsuroiRule,
} from '../../../game/utsuroi';
import type { FieldScene } from '../../../overworld/field';
import { writeSave } from '../../../save/save';
import { TeamSelectScene } from '../../../ui/facilityMenu';
import { MessageScene } from '../../../ui/message';
import type { ScriptCtx } from '../../types';
import { MAP } from '../mishirazu/common';
import { MASTER_BGM, resolveFloor, trainerId, UT } from './floor';
import { ISLE_SPOT } from './isle';

const DESK = 'うけつけ';
const GUIDE = 'いせきもり';
const TRADER = 'こうかんや';

const gameOf = (s: ScriptCtx): Promise<Game> => s.ext(({ game }) => game);

/** いまの セーブを かく（しっぱいしても つづける） */
async function saveNow(game: Game): Promise<boolean> {
  try {
    await writeSave(game.save, game.slot);
    return true;
  } catch (e) {
    console.error('うつろいの いせき: セーブできなかった', e);
    return false;
  }
}

/** もちこみの えらびかた（バトル施設の えらぶ 画面を つかう。レベルは 50 に そろえる。画面の 下の よびなは「もちこみ」） */
export function motikomiRules(n: number): FacilityRules {
  return { format: 'single', teamSize: n, level: MOTIKOMI.level, roundLength: 7, banned: MOTIKOMI.banned, label: `いせき・${RULE_NAME.motikomi}` };
}

/** いまの 日の 番号（ゲームの とけいなら clock.day、ほんものなら 日付） */
const todayOf = (game: Game): number => currentClock(game.save).day;

/** いまの 階の しらべびとの うち かった 数 */
function beatenHere(s: ScriptCtx): number {
  const id = s.pos().map;
  const r = resolveFloor(id);
  if (!r) return 0;
  return r.plan.trainers.filter((_, k) => s.flag(`trainer_${trainerId(id, k)}`)).length;
}

/** 探検の おわりの ことば */
function resultLines(r: EndResult): string[] {
  const out = [
    r.reason === 'exit'
      ? `ちか${r.floor}かい までの たんけんを おえた！\nあつめた かけら ${r.shards}こを ぜんぶ もちかえった。`
      : `ちか${r.floor}かいで ちからつきた……\nかけら ${r.shards}この うち ${r.kept}こを もちかえった。`,
  ];
  if (r.newBest) out.push(`${RULE_NAME[r.rule]}の さいこう きろく こうしん！\nちか${r.floor}かい！`);
  for (const [item, n] of Object.entries(r.finds)) out.push(`みつけた ${ITEMS[item]?.name ?? item}${n > 1 ? `を ${n}こ` : 'を'}\nもちかえった！`);
  for (const t of r.newTitles) out.push(`しょうごう「${t}」を てにいれた！`);
  out.push('つれていた モンスターや どうぐは いせきに かえし、\nじぶんの てもちと バッグが もどって きた。');
  return out;
}

// ------------------------------------------------------------ うつろいじま
/** しまに ついた とき（探検の とちゅうで ここに いたら まけた あつかいで おえる。ふつうは おきない） */
export async function isleEnter(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  if (activeRun(game.save)) {
    const r = endRun(game.save, 'lose');
    if (r) for (const l of resultLines(r)) await s.say(l);
    await saveNow(game);
    return;
  }
  if (!s.flag('mh_ut_first')) {
    s.set('mh_ut_first');
    await s.say('きりの はれた しまの きたに\nふるい いしの もんが ある。');
    await s.say('もんの おくから かべの こすれる\nおとが ひびいて くる……。');
  }
}

async function explain(s: ScriptCtx): Promise<void> {
  await s.say('うつろいの いせきは はいる たびに\nなかの かたちが かわるんだ。', DESK);
  await s.say('かいだんを みつけて したへ したへ。\nどこまで もぐれるかの きろくを とって いるよ。', DESK);
  await s.say(`「もちこみ」は てもちから ${MOTIKOMI.min}〜${MOTIKOMI.max}ひき。\nレベルは ${MOTIKOMI.level}に そろえて たたかう。`, DESK);
  await s.say(`「げんちちょうたつ」は かりた 1ぴきで はいって\nなかで つかまえた モンスターと すすむ。`, DESK);
  await s.say('いせきの なかの ものは もちだせない。\nてもちと バッグは でぐちで そのまま かえすよ。', DESK);
  await s.say(`${REST_EVERY}かいごとに やすみの へや。 いずみで げんきに なれて\nそとへ でる いしも ある。`, DESK);
  await s.say(`${MASTER_EVERY}かいごとに いせきの ぬしが いる。\nしずめないと その さきへ すすめない。`, DESK);
  await s.say('ぜんめつ したら いりぐちへ はこびだす。\nいせきの かけらは はんぶん だけ もちかえれる。', DESK);
  await s.say('「きょうの いせき」は ひにちで かたちが きまる。\nおなじ ひなら だれが はいっても おなじ かたちさ。', DESK);
  await s.say('とちゅうで レポートを かいても だいじょうぶ。\nつぎは その ばしょから つづけられる。', DESK);
}

/** うけつけ（いせきに はいる・せつめい） */
export async function deskScript(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  getUtsuroi(game.save);
  await s.say('うつろいの いせきの うけつけだよ。\nそくずいんが きろくを とって いるんだ。', DESK);
  for (;;) {
    const c = await s.choose('どうする？', ['いせきに はいる', 'せつめいを きく', 'やめる']);
    if (c === 1) { await explain(s); continue; }
    if (c !== 0) break;
    if (await enterRuins(s, game)) return;
  }
  await s.say('きを つけて。 いせきは いきて いるからね。', DESK);
}

/** はいる まで（やめたら false） */
async function enterRuins(s: ScriptCtx, game: Game): Promise<boolean> {
  const day = todayOf(game);
  const m = await s.choose('どちらの いせきに はいる？', [
    `${MODE_NAME.daily}（ひがわり）`, `${MODE_NAME.free}（まいかい かわる）`, 'やめる',
  ]);
  if (m < 0 || m > 1) return false;
  const mode: UtsuroiMode = m === 0 ? 'daily' : 'free';
  const seed = mode === 'daily' ? dailySeed(day) : (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  if (mode === 'daily') {
    const b = (r: UtsuroiRule) => dailyBest(game.save, day, r);
    await s.say(`きょうの いせきの きろく\n${RULE_NAME.motikomi}： ちか${b('motikomi')}かい　${RULE_NAME.genchi}： ちか${b('genchi')}かい`, DESK);
  }
  const r = await s.choose('ルールは どうする？', [`${RULE_NAME.motikomi}（${MOTIKOMI.min}〜${MOTIKOMI.max}ひき）`, `${RULE_NAME.genchi}（かりた 1ぴき）`, 'やめる']);
  if (r < 0 || r > 1) return false;
  const rule: UtsuroiRule = r === 0 ? 'motikomi' : 'genchi';
  const team = rule === 'motikomi' ? await pickMotikomi(s, game) : await pickRental(s, seed);
  if (!team) return false;
  if (!(await s.yesno(`${MODE_NAME[mode]}に ${RULE_NAME[rule]}で はいりますか？\nはいったら レポートを かきます。`))) return false;
  startRun(game.save, { rule, mode, seed, day, team, respawn: { map: MAP.utsuroi, x: ISLE_SPOT.x, y: ISLE_SPOT.y } });
  await s.say('それじゃあ いってらっしゃい！\nかえりみちは いせきが おしえて くれるさ。', DESK);
  await s.fadeOut(16);
  await goToFloor(s, game);
  await saveNow(game);
  await s.jingle('save');
  await s.say('{player}は レポートに しっかり かきのこした！');
  return true;
}

/** もちこみの 3〜6 匹を えらぶ（やめたら null） */
async function pickMotikomi(s: ScriptCtx, game: Game): Promise<Monster[] | null> {
  const ns: number[] = [];
  for (let n = MOTIKOMI.min; n <= MOTIKOMI.max; n++) if (hasValidTeam(game.save.party, motikomiRules(n))) ns.push(n);
  if (!ns.length) {
    await s.say(`てもちに はいれる モンスターが たりないよ。\nしゅるいも もちものも ちがう ${MOTIKOMI.min}ひきが いるんだ。`, DESK);
    return null;
  }
  const c = await s.choose('なんびき つれて いく？', [...ns.map((n) => `${n}ひき`), 'やめる']);
  if (c < 0 || c >= ns.length) return null;
  const rules = motikomiRules(ns[c]);
  return s.ext(({ game: g }) => new Promise<Monster[] | null>((res) => g.scenes.push(new TeamSelectScene(g, res, rules))));
}

/** げんちちょうたつの 1 匹を かりる（やめたら null） */
async function pickRental(s: ScriptCtx, seed: number): Promise<Monster[] | null> {
  const ids = rentalChoices(seed);
  await s.say('かしだしの モンスターは この 3びき。\nいせきを でる ときに かえして もらうよ。', DESK);
  const c = await s.choose('どの こを かりる？', [...ids.map((id) => `${SPECIES[id]?.name ?? id}（Lv${RENTAL.level}）`), 'やめる']);
  if (c < 0 || c >= ids.length) return null;
  return [rentalMonster(ids[c])];
}

/** いまの 階の 着く 場所へ */
async function goToFloor(s: ScriptCtx, game: Game): Promise<void> {
  const run = activeRun(game.save);
  if (!run) return;
  const id = currentFloorId(run);
  const r = resolveFloor(id);
  if (!r) return;
  await s.warp(id, r.plan.start.x, r.plan.start.y, 'down');
}

// ------------------------------------------------------------ 階
/** 階に ついた とき（探検して いないのに 階に いたら しまへ もどす） */
export async function floorEnter(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  const run = activeRun(game.save);
  const here = s.pos().map;
  if (!run || currentFloorId(run) !== here) {
    await s.say('いせきの かべが ゆれて……\nそとへ おしだされた！');
    if (run) {
      const r = endRun(game.save, 'lose');
      if (r) for (const l of resultLines(r)) await s.say(l);
    }
    await s.warp(MAP.utsuroi, ISLE_SPOT.x, ISLE_SPOT.y, ISLE_SPOT.facing);
    await saveNow(game);
    return;
  }
  if (isMasterFloor(run.floor) && !s.flag(UT.master) && !s.flag('ut_warned')) {
    s.set('ut_warned');
    await s.say('おくの ほうから\nつよい けはいが する……！');
  } else if (isRestFloor(run.floor) && !isMasterFloor(run.floor) && !s.flag('ut_warned')) {
    s.set('ut_warned');
    await s.say('しずかな ひろまだ。\nふしぎな いずみが わいて いる。');
  }
}

/** くだりの かいだん */
export async function stairsScript(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  const run = activeRun(game.save);
  if (!run) return;
  const r = resolveFloor(s.pos().map);
  if (r?.plan.master && !s.flag(UT.master)) {
    await s.say('いせきの ぬしの けはいで\nあしが すくむ……。');
    return;
  }
  if (!(await s.yesno(`したへの かいだんが ある。\nちか${run.floor + 1}かいへ おりますか？`))) return;
  const d = descend(game.save, beatenHere(s));
  s.sfx('door');
  await goToFloor(s, game);
  await s.say(`ちか${d.floor}かいに ついた！\nいせきの かけら ＋${d.gained}（ぜんぶで ${run.shards}こ）`);
  await saveNow(game);
}

/** かけらの かたまり */
export async function shardScript(s: ScriptCtx, flag: string, n: number): Promise<void> {
  const game = await gameOf(s);
  const run = activeRun(game.save);
  if (!run || s.flag(flag)) return;
  s.set(flag);
  run.shards += n;
  s.sfx('sparkle');
  await s.say(`ひかる いしの かたまりを くだいた。\nいせきの かけらを ${n}こ てにいれた！`);
}

/** かせき（もちかえる みつけもの） */
export async function fossilScript(s: ScriptCtx, item: string): Promise<void> {
  const game = await gameOf(s);
  const run = activeRun(game.save);
  if (!run || s.flag(UT.fossil)) return;
  s.set(UT.fossil);
  addFind(run, item);
  await s.jingle('item');
  await s.say(`ほねの まじった いわから\n${ITEMS[item]?.name ?? item}を ほりだした！`);
  await s.say('いせきを でる とき（まけても）\nもちかえる ことが できる。');
}

/** 主（ぬし）。しずめると いずみと そとへの いしが あらわれる */
export async function masterScript(s: ScriptCtx, species: string, level: number): Promise<void> {
  const game = await gameOf(s);
  const run = activeRun(game.save);
  if (!run || s.flag(UT.master)) return;
  await s.say(`いせきの ぬし ${SPECIES[species]?.name ?? species}が\nかいだんの まえを ふさいでいる！`);
  await s.cry(species);
  const r = await s.wild(species, level, {
    // げんちちょうたつでは 主も つかまえて なかまに できる（もちこみは しずめる だけ）
    noRun: true, noCatch: run.rule === 'motikomi', bgm: MASTER_BGM,
    build: { aura: { atk: 1, spa: 1 }, evs: { hp: 120, atk: 60, def: 60, spa: 60, spd: 60, spe: 60 } },
  });
  if (r === 'lose' || !activeRun(game.save)) return;
  s.set(UT.master);
  s.hide('ut_master');
  const n = masterBeaten(run);
  await s.say(`いせきの ぬしが しずまった！\nいせきの かけら ＋${n}`);
  await s.say('かいだんの まえに ふしぎな いずみが わき、\nそとへ でる いしが あらわれた。');
}

/** 休みの いずみ（手持ちを 全回復） */
export async function springScript(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  if (!activeRun(game.save)) return;
  await s.say('すんだ みずが わいて いる。\nモンスターたちに のませた。');
  await s.fadeOut(12);
  healParty(game.save);
  await s.jingle('heal');
  await s.fadeIn(12);
  await s.say('モンスターたちは すっかり げんきに なった！');
}

/** そとへ でる いし（かけらを ぜんぶ もちかえる） */
export async function exitScript(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  const run = activeRun(game.save);
  if (!run) return;
  await s.say(`そとへの しるしが きざまれた いし。\nいま もっている かけらは ${run.shards}こ。`);
  if (!(await s.yesno('いせきを でますか？\nかけらは ぜんぶ もちかえれます。'))) return;
  const r = endRun(game.save, 'exit', beatenHere(s));
  await s.fadeOut(16);
  await s.warp(MAP.utsuroi, ISLE_SPOT.x, ISLE_SPOT.y, ISLE_SPOT.facing);
  if (r) for (const l of resultLines(r)) await s.say(l);
  await saveNow(game);
  await s.jingle('save');
  await s.say('{player}は レポートに しっかり かきのこした！');
}

/** あずけいし（げんちちょうたつ: つかまえた 仲間の 入れかえ） */
export async function boxScript(s: ScriptCtx): Promise<void> {
  await s.say('モンスターを あずけられる いし。\nいせきの なかで つかまえた なかまが ねむって いる。');
  await s.pc();
}

/**
 * 探検中に まけた（battle/launch.ts の whiteout の かわり）。お金は へらさず、かけらを 半分 もって うつろいじまへ。
 * ほんものの 手持ちは 入る まえの まま（さわって いない）。
 */
export async function ruinsWhiteout(game: Game, field: FieldScene): Promise<void> {
  const say = (text: string) => new Promise<void>((r) => game.scenes.push(new MessageScene(game, text, () => r())));
  const id = field.map?.def.id ?? '';
  const res = resolveFloor(id);
  const beaten = res ? res.plan.trainers.filter((_, k) => game.save.flags[`trainer_${trainerId(id, k)}`]).length : 0;
  await say(`${game.save.name}は めのまえが まっくらに なった！`);
  const r = endRun(game.save, 'lose', beaten);
  await field.loadMap(MAP.utsuroi, ISLE_SPOT.x, ISLE_SPOT.y, ISLE_SPOT.facing);
  await say('いせきもりに たすけだされ\nうつろいじまに もどって きた。');
  if (r) for (const l of resultLines(r)) await say(l);
  await saveNow(game);
}

// ------------------------------------------------------------ いせきもり・こうかんや・きろく
/** いせきもり（はなし・かせきを よみがえらせる） */
export async function guideScript(s: ScriptCtx): Promise<void> {
  const fossils = Object.keys(FOSSIL_SPECIES).filter((it) => s.has(it));
  if (fossils.length) {
    await s.say('おや、 かせきを もって いるね。\nわしが いせきの ちからで よみがえらせて やろう。', GUIDE);
    const c = await s.choose('どの かせきを よみがえらせる？', [...fossils.map((it) => ITEMS[it]?.name ?? it), 'やめる']);
    if (c >= 0 && c < fossils.length) {
      const it = fossils[c];
      s.take(it);
      await s.fadeOut(16);
      s.sfx('sparkle');
      await s.wait(30);
      await s.fadeIn(16);
      await s.say(`${ITEMS[it]?.name ?? it}が いきを ふきかえした！`, GUIDE);
      await s.giveMon(FOSSIL_SPECIES[it], FOSSIL_LEVEL);
      return;
    }
  }
  await s.say('この いせきは むかしの そくずたいが\nちずに かけなかった ばしょ じゃ。', GUIDE);
  await s.say('かいだんの いちも へやの かたちも\nはいる たびに かわって しまう。', GUIDE);
  await s.say('ふかい かいで みつかる かせきは\nわしが よみがえらせて やるぞ。', GUIDE);
}

/** かけらの こうかんや */
export async function traderScript(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  const u = getUtsuroi(game.save);
  await s.say('いせきの かけらを めずらしい ものと\nこうかん するよ。 ふかく もぐるほど しなが ふえる。', TRADER);
  for (;;) {
    const list = exchangeList(game.save);
    const names = list.map((e) => (e.kind === 'mon' ? `${SPECIES[e.id]?.name ?? e.id}（Lv${e.level}）` : ITEMS[e.id]?.name ?? e.id));
    const c = await s.choose(`かけら ${u.shards}こ。 どれと こうかん する？`, [...list.map((e, i) => `${names[i]}　${e.price}こ`), 'やめる']);
    if (c < 0 || c >= list.length) break;
    const e = list[c];
    if (u.shards < e.price) { await s.say(`かけらが たりないよ。\n${names[c]}は ${e.price}こ だ。`, TRADER); continue; }
    if (!(await s.yesno(`${names[c]}を かけら ${e.price}こで\nこうかん しますか？`))) continue;
    if (e.kind === 'mon' && s.partyCount() >= 6 && !game.save.boxes.some((b) => b.length < 30)) {
      await s.say('てもちも ボックスも いっぱいだね。', TRADER);
      continue;
    }
    spendShards(game.save, e.price);
    if (e.kind === 'mon') await s.giveMon(e.id, e.level ?? 40);
    else await s.give(e.id);
  }
  await s.say('また かけらを もって おいで。', TRADER);
}

/** きろくの いた */
export async function boardScript(s: ScriptCtx): Promise<void> {
  const game = await gameOf(s);
  const u = getUtsuroi(game.save);
  const day = todayOf(game);
  const { motikomi, genchi } = u.records;
  await s.say(`うつろいの いせき さいふかの きろく\n${RULE_NAME.motikomi}： ちか${motikomi.best}かい（${motikomi.runs}かい はいった）`);
  await s.say(`${RULE_NAME.genchi}： ちか${genchi.best}かい（${genchi.runs}かい はいった）\nもっている かけら： ${u.shards}こ`);
  await s.say(`きょうの いせき\n${RULE_NAME.motikomi}： ちか${dailyBest(game.save, day, 'motikomi')}かい　${RULE_NAME.genchi}： ちか${dailyBest(game.save, day, 'genchi')}かい`);
  if (u.titles.length) await s.say(`しょうごう： ${u.titles.join('、 ')}`);
}
