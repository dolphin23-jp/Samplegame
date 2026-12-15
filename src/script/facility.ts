/**
 * バトル施設「かざしるべの やかた」の イベントの ながれ（うけつけ → シングル／ダブル → 3 匹／4 匹 えらぶ → バトルルームで 連戦 → ロビー）。
 * マップ（src/world/maps/facility.ts）からは 動的 import で よぶ（マップの データを かるく たもつ）。
 * ゲーム本体に さわる ところ（画面を 積む・戦闘・セーブ）は ScriptCtx.ext を とおす。
 * 本編（ミハテ）の クリア後は 何年も あとの アマツシマの にしの こじま（sg_ の マップ。src/world/maps/facility.ts の facilityMaps）。
 * そこの ロビーには「ミハテの ルール」の うけつけ（deskScript(s, 'mihate')。ミハテ図鑑の 種族だけ）が ふえる。
 *
 * セーブの きまり:
 *  - はじめる とき・かった あと・やすむ ときに セーブする。いつも 主人公は ロビーの うけつけの まえ と して 書く
 *  - ちょうせんが 'active' の まま 読みこまれたら（たたかいの とちゅうで でんげんを きった）、とちゅうで おわった あつかい
 *  - 'resting'（やすむ）は ロビーに 入ったとき うけつけが つづきを たずねる
 */
import type { Game } from '../engine/scene';
import { FACILITY_MASTER, FACILITY_NAME } from '../data/facility';
import { ITEMS } from '../data/items';
import { startFacilityBattle } from '../battle/facilityLaunch';
import {
  challengeRules, endChallenge, evScaleOf, FACILITY_RULES, FACILITY_RULES_MIHATE, FORMAT_NAME, getFacility, hasValidTeam, monsterFromSet, nextBattleNo,
  opponentFor, recordWin, rentalDraft, roundOf, RULESET_NAME, rulesFor, rulesName, startChallenge, swapRental,
  type FacilityChallenge, type FacilityFormat, type FacilityOpponent, type FacilityRuleset, type MasterKind,
} from '../game/facility';
import { displayName, type Monster } from '../game/monster';
import { writeSave } from '../save/save';
import { ExchangeScene, RecordScene, TeamSelectScene } from '../ui/facilityMenu';
import { TrainingDeskScene } from '../ui/trainingDesk';
import type { ScriptCtx } from '../world/types';

export const FAC_MAPS = { islet: 'kazashirube', lobby: 'kazashirube_lobby', hall: 'kazashirube_hall' } as const;
/** 本編（ミハテ）の クリア後の やかた（何年も あとの アマツシマ。マップの id は sg_ が 頭） */
export const FAC_MAPS_MIHATE = { islet: 'sg_kazashirube', lobby: 'sg_kazashirube_lobby', hall: 'sg_kazashirube_hall' } as const;
/** その セーブの 地方の やかたの マップ */
export function facMaps(campaign: string): { islet: string; lobby: string; hall: string } {
  return campaign === 'mihate' ? FAC_MAPS_MIHATE : FAC_MAPS;
}
/** ロビーの うけつけの まえ（セーブに 書く 場所） */
export const LOBBY_SPOT = { x: 4, y: 4, facing: 'up' as const };
/** バトルルームの 立ち位置（主人公・あいて） */
export const HALL_PLAYER = { x: 6, y: 6 };
export const HALL_FOE = { x: 6, y: 3 };
export const FOE_ID = 'foe';

const DESK = 'うけつけ';
const JUDGE = 'しんぱん';
const CLERK = 'こうかんがかり';
const COACH = 'きたえや';
const MASTER_NAME = `${FACILITY_MASTER.cls} ${FACILITY_MASTER.name}`;

/** 連戦の ながれが いま 動いているか（ロビー・バトルルームの onEnter が 見る） */
let live = false;
export function challengeLive(): boolean {
  return live;
}

const gameOf = (s: ScriptCtx): Promise<Game> => s.ext(({ game }) => game);

/** 主人公を ロビーの うけつけの まえに おいた ことに して セーブする（いまの 場所は もとに もどす） */
async function saveAtLobby(game: Game): Promise<boolean> {
  const s = game.save;
  const keep = { ...s.player };
  s.player = { map: facMaps(s.campaign).lobby, ...LOBBY_SPOT };
  try {
    await writeSave(s, game.slot);
    return true;
  } catch (e) {
    console.error('バトル施設: セーブできなかった', e);
    return false;
  } finally {
    s.player = keep;
  }
}

/** その ちょうせんの ルール */
const rulesOf = challengeRules;

/** 「ミハテの ルール」の せつめい */
async function explainMihate(s: ScriptCtx): Promise<void> {
  const { single, double } = FACILITY_RULES_MIHATE;
  await s.say('こちらは「ミハテの ルール」の へや。\nくもの みちの むこう、 ミハテの モンスター だけで たたかいます。', DESK);
  await s.say(`シングルは ${single.teamSize}ひき、 ダブルは ${double.teamSize}ひき。\nレベルは ${single.level}に そろえます。 あいても ミハテの モンスター です。`, DESK);
  await s.say('{sp:hitoyojima}・{sp:ishibumi}・{sp:amanoseki}は\nちからが つよすぎるので でられません。', DESK);
  await s.say('れんしょうの きろくは かざしるべの ルールと べつ。\nBPは おなじように たまります。', DESK);
}

async function explain(s: ScriptCtx): Promise<void> {
  const { single, double } = FACILITY_RULES;
  await s.say(`しょうぶは ${single.teamSize}たい${single.teamSize}の シングルと、\n${double.teamSize}ひきで 2ひきずつ たたかう ダブルが あります。`, DESK);
  await s.say('ルールは 4つ！ つうじょうの「かざしるべ」、\nいっぱん モンスター げんていの「いっぱんせん」、', DESK);
  await s.say('かりた 6ひきから くみ、 かつたびに あいてと こうかん できる\n「レンタルバトル」、 でんせつ かいきんの「てんかいせん」です！', DESK);
  await s.say(`えらんだ モンスターは レベル${single.level}に そろえて たたかいます。\nおなじ しゅるいの モンスターや おなじ もちものは 1ぴき ずつ。`, DESK);
  await s.say('バッグの どうぐは つかえません。 けいけんちも\nおかねも でませんが、 かつと BPが もらえます。', DESK);
  await s.say('7せんごとに ひとくぎり。 しょうぶの あいだに\n「やすむ」で レポートを かいて おわれます。', DESK);
  await s.say('れんしょうを かさねると……\nやかたの あるじが まって いる かも しれません。', DESK);
}

/** メイン受付で 4 つのフロンティアルールから 1 つえらぶ */
async function chooseRuleset(s: ScriptCtx): Promise<FacilityRuleset | null> {
  const c = await s.choose('どの ルールに ちょうせん しますか？', [
    'かざしるべ（つうじょう）',
    'いっぱんせん（一般のみ）',
    'レンタルバトル',
    'てんかいせん（伝説解禁）',
    'やめる',
  ]);
  return c === 0 ? 'open' : c === 1 ? 'standard' : c === 2 ? 'factory' : c === 3 ? 'ubers' : null;
}

/** うけつけ（はじめる・せつめい）。ruleset 'mihate' は「ミハテの ルール」の うけつけ */
export async function deskScript(s: ScriptCtx, ruleset: FacilityRuleset = 'open'): Promise<void> {
  const game = await gameOf(s);
  const fac = getFacility(game.save);
  if (fac.challenge) { await resumeOrEnd(s, game, fac.challenge); return; }
  const mh = ruleset === 'mihate';
  await s.say(mh
    ? `「${RULESET_NAME.mihate}」の へやへ ようこそ！\nミハテの モンスター だけで かちぬく しょうぶです。`
    : `${FACILITY_NAME}へ ようこそ！\nえらんだ モンスターで かちぬく しょうぶの やかたです。`, DESK);
  for (;;) {
    const c = await s.choose('どうなさいますか？', ['ちょうせんする', 'せつめいを きく', 'やめる']);
    if (c === 1) { await (mh ? explainMihate(s) : explain(s)); continue; }
    if (c !== 0) break;
    const chosenSet = mh ? 'mihate' : await chooseRuleset(s);
    if (!chosenSet) continue;
    const format = await chooseFormat(s);
    if (!format) continue;
    const rules = rulesFor(format, chosenSet);
    const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    let picked: Monster[] | null = null;
    if (rules.rental) {
      const draft = rentalDraft(seed, 0, rules, 6);
      await s.say(`レンタルの 6ひきを ごようい しました！\nながおしで わざを みて、 ${rules.teamSize}ひき えらんで ください。`, DESK);
      picked = await s.ext(({ game: g }) => new Promise<Monster[] | null>((res) => g.scenes.push(new TeamSelectScene(g, res, rules, draft))));
    } else {
      if (!hasValidTeam(game.save.party, rules) && !(game.save.facility?.teams?.some(Boolean))) {
        const extra = rules.maxBst !== undefined ? '（しゅぞくち 574 いか のみ）' : '';
        await s.say(mh
          ? `てもちに でられる ミハテの モンスターが たりません。\nしゅるいも もちものも ちがう ${rules.teamSize}ひきが ひつようです。`
          : `てもちに でられる モンスターが たりません。${extra}\nしゅるいも もちものも ちがう ${rules.teamSize}ひきが ひつようです。`, DESK);
        continue;
      }
      picked = await s.ext(({ game: g }) => new Promise<Monster[] | null>((res) => g.scenes.push(new TeamSelectScene(g, res, rules))));
    }
    if (!picked) continue;
    if (!(await s.yesno(`この ${rules.teamSize}ひきで ${rulesName(rules)}に ちょうせん しますか？\nはじめる まえに レポートを かきます。`))) continue;
    startChallenge(game.save, picked, rules, seed);
    const ok = await saveAtLobby(game);
    await s.jingle('save');
    await s.say(ok ? '{player}は レポートに しっかり かきのこした！' : 'レポートを かけませんでした……\nこのまま はじめます。');
    await runChallenge(s, game);
    return;
  }
  await s.say('また おこしくださいませ。', DESK);
}

/** シングル／ダブルを えらぶ（やめたら null）。いまの れんしょうの きろくも そえる */
async function chooseFormat(s: ScriptCtx): Promise<FacilityFormat | null> {
  const { single, double } = FACILITY_RULES;
  const c = await s.choose(`どちらに ちょうせん しますか？\nシングルは ${single.teamSize}ひき、 ダブルは ${double.teamSize}ひきを えらびます。`,
    [`シングル（${single.teamSize}ひき）`, `ダブル（${double.teamSize}ひき）`, 'やめる']);
  return c === 0 ? 'single' : c === 1 ? 'double' : null;
}

/** やすんで いた・とちゅうで おわった ちょうせん（ロビーに 入ったとき・うけつけに はなしかけたとき） */
async function resumeOrEnd(s: ScriptCtx, game: Game, ch: FacilityChallenge): Promise<void> {
  const name = rulesName(rulesOf(ch));
  if (ch.status === 'active') {
    await s.say(`{player}さま、 まえの ${name}の ちょうせんは\nしょうぶの とちゅうで おわって しまいました。\n${ch.wins}れんしょう までの きろくと なります。`, DESK);
    endChallenge(game.save);
    await saveAtLobby(game);
    return;
  }
  await s.say(`おかえりなさいませ！\n${name}の ${ch.wins}れんしょう ちゅうの ちょうせんが のこって います。`, DESK);
  for (;;) {
    const c = await s.choose('どうなさいますか？', ['つづける', 'リタイア'], false);
    if (c === 0) {
      ch.status = 'active';
      await saveAtLobby(game);
      await runChallenge(s, game);
      return;
    }
    if (await s.yesno('リタイア すると れんしょうは ここで おわります。\nよろしいですか？')) {
      const r = endChallenge(game.save);
      await s.say(`${r.streak}れんしょうの きろくで ちょうせんを おえました。\nおつかれさまでした。`, DESK);
      await saveAtLobby(game);
      return;
    }
  }
}

/** ロビーに 入ったとき（やすんだ つづき・とちゅうで おわった ちょうせん） */
export async function lobbyEnter(s: ScriptCtx): Promise<void> {
  if (live) return;
  const game = await gameOf(s);
  const ch = game.save.facility ? getFacility(game.save).challenge : null;
  if (!ch) return;
  await s.fadeIn(8);
  await resumeOrEnd(s, game, ch);
}

/** バトルルームに 連戦の 外から 入って しまったら ロビーへ（ふつうは おきない） */
export async function hallEnter(s: ScriptCtx): Promise<void> {
  if (live) return;
  const game = await gameOf(s);
  await s.warp(facMaps(game.save.campaign).lobby, LOBBY_SPOT.x, LOBBY_SPOT.y, LOBBY_SPOT.facing);
}

/** 連戦（バトルルームへ いって、まけ・リタイア・やすむ まで） */
async function runChallenge(s: ScriptCtx, game: Game): Promise<void> {
  live = true;
  const maps = facMaps(game.save.campaign);
  try {
    await s.say('それでは バトルルームへ ごあんない します。', DESK);
    await s.warp(maps.hall, HALL_PLAYER.x, HALL_PLAYER.y, 'up');
    for (;;) {
      const ch = getFacility(game.save).challenge;
      if (!ch) break;
      const r = await fightOne(s, game, ch);
      if (r === 'lose') break;
      const next = await afterWin(s, game);
      if (next === 'rest') return;
      if (next === 'retire') break;
    }
    await s.warp(maps.lobby, LOBBY_SPOT.x, LOBBY_SPOT.y, LOBBY_SPOT.facing);
    await s.say('おつかれさまでした。\nまた いつでも ちょうせん してくださいね。', DESK);
    await saveAtLobby(game);
  } finally {
    live = false;
  }
}

/** 1 しょうぶ（あいてが あるいて きて、たたかって、かえる） */
async function fightOne(s: ScriptCtx, game: Game, ch: FacilityChallenge): Promise<'win' | 'lose'> {
  const rules = rulesOf(ch);
  const battleNo = nextBattleNo(ch);
  const opp = opponentFor(ch.seed, battleNo, rules);
  const round = roundOf(battleNo, rules);
  const k = (battleNo - 1) % rules.roundLength + 1;
  await s.say(`${rulesName(rules)} ラウンド${round + 1}の ${k}せんめ！\n（つうさん ${battleNo}せんめ）`, JUDGE);
  if (opp.master) await s.say('なんと！ やかたの あるじが\nみずから あいてを する そうです！', JUDGE);
  await s.ext(({ field }) => { const a = field.actor(FOE_ID); if (a) a.sprite = opp.trainer.sprite; });
  s.show(FOE_ID, HALL_FOE.x, HALL_FOE.y - 1);
  await s.move(FOE_ID, 'd');
  s.face(FOE_ID, 'down');
  const who = `${opp.trainer.cls} ${opp.trainer.name}`;
  await s.say(opp.trainer.intro, who);
  const r = await s.ext(({ game: g }) => startFacilityBattle(g, opp, ch.team, rules.format));
  if (r === 'win') {
    const w = recordWin(game.save, rules);
    const extra = [w.round ? `${w.battleNo}れんしょう ボーナス ＋${w.round}` : '', w.master ? `あるじに かった ボーナス ＋${w.master}` : '']
      .filter(Boolean).join('、 ');
    await s.say(`${w.battleNo}れんしょう！\n${w.total}BP もらった！${extra ? `（${extra}）` : ''}`, JUDGE);
    if (w.newBest && w.battleNo > 1) await s.say(`さいこう きろく こうしん！ ${w.battleNo}れんしょう！`, JUDGE);
    if (w.masterKind) await masterWon(s, w.masterKind, w.firstMasterWin, rules.format, rules.ruleset);
    if (rules.rental) await offerFactorySwap(s, ch, opp, round);
    await s.move(FOE_ID, 'u');
    s.hide(FOE_ID);
    await saveAtLobby(game);
    return 'win';
  }
  const end = endChallenge(game.save, opp.master);
  if (opp.master && end.firstMasterLoss) {
    await s.say('はじめての まけは わすれられない たからもの だ。\nまた かぜを よんで あいに きたまえ。', MASTER_NAME);
  }
  await s.say(`ざんねん！ れんしょうは ${end.streak}で とまった。\nさいこう きろくは ${end.best}れんしょう。`, JUDGE);
  await s.move(FOE_ID, 'u');
  s.hide(FOE_ID);
  return 'lose';
}

/** レンタルバトル勝利後: 倒した相手のモンスターと 1 匹交換できる */
async function offerFactorySwap(s: ScriptCtx, ch: FacilityChallenge, opp: FacilityOpponent, round: number): Promise<void> {
  const rules = rulesOf(ch);
  if (!(await s.yesno('レンタルバトル とくてん！\nたおした あいての モンスターと 1ぴき こうかん しますか？'))) return;
  const foeMons = opp.sets.map((set, i) => monsterFromSet(set, rules.level, evScaleOf(round, rules.format), ch.seed + opp.battleNo * 13 + i));
  const outLabels = [...ch.team.map((m) => `${displayName(m)}（${m.item ? ITEMS[m.item]?.name ?? m.item : 'なし'}）`), 'やめる'];
  const outIdx = await s.choose('じぶんの どの モンスターを だす？', outLabels);
  if (outIdx < 0 || outIdx >= ch.team.length) return;
  const inLabels = [...foeMons.map((m) => `${displayName(m)}（${m.item ? ITEMS[m.item]?.name ?? m.item : 'なし'}）`), 'やめる'];
  const inIdx = await s.choose('あいての どの モンスターを もらう？', inLabels);
  if (inIdx < 0 || inIdx >= foeMons.length) return;
  const next = swapRental(ch.team, outIdx, foeMons[inIdx], rules.level);
  if (!next) {
    await s.say('おなじ しゅるい や おなじ もちものが かさなるため こうかん できなかった！', JUDGE);
    return;
  }
  ch.team = next;
  ch.uids = next.map((m) => m.uid);
  await s.say(`${displayName(foeMons[inIdx])}が チームに くわわった！`, JUDGE);
}

async function masterWon(s: ScriptCtx, kind: MasterKind, first: boolean, format: FacilityFormat, ruleset: FacilityRuleset = 'open'): Promise<void> {
  if (!first) {
    await s.say('また きみの かぜに まけて しまったね。\nさあ、 つぎの しょうぶへ！', MASTER_NAME);
    return;
  }
  await s.say(kind === 'silver'
    ? 'はじめて わたしに かったね。 おめでとう。\nこの ひの かぜを わすれないで おくれ。'
    : 'ふたたび わたしを こえて いった。\nきみの なは この やかたの かべに きざまれる。', MASTER_NAME);
  await s.jingle('badge');
  const metal = kind === 'silver' ? 'ぎん' : 'きん';
  // open 以外の ルールの しるしは きろくの いたに のこる（トレーナーカードは かざしるべの ルールの しるし）
  if (ruleset !== 'open') await s.say(`「${RULESET_NAME[ruleset]}」の きろくに ${FORMAT_NAME[format]}の\n${metal}の しるしが きざまれた！`);
  else await s.say(`トレーナーカードに ${FORMAT_NAME[format]}の\n${metal}の やかたの しるしが きざまれた！`);
}

/** かった あと: つづける・やすむ・リタイア */
async function afterWin(s: ScriptCtx, game: Game): Promise<'go' | 'rest' | 'retire'> {
  for (;;) {
    const ch = getFacility(game.save).challenge!;
    const c = await s.choose(`${ch.wins}れんしょう ちゅう。 どうする？`, ['つづける', 'やすむ', 'リタイア'], false);
    if (c === 0) return 'go';
    if (c === 1) {
      if (!(await s.yesno('レポートを かいて ゲームを おわります。\nつぎは ロビーから つづきが できます。 よろしいですか？'))) continue;
      if (await rest(s, game)) return 'rest';
      continue;
    }
    if (await s.yesno('リタイア すると れんしょうは ここで おわります。\nよろしいですか？')) {
      const r = endChallenge(game.save);
      await s.say(`${r.streak}れんしょうの きろくで ちょうせんを おえました。`, JUDGE);
      return 'retire';
    }
  }
}

/** やすむ: セーブして タイトルへ（つぎは ロビーで つづきを たずねられる） */
async function rest(s: ScriptCtx, game: Game): Promise<boolean> {
  const ch = getFacility(game.save).challenge!;
  ch.status = 'resting';
  const ok = await saveAtLobby(game);
  if (!ok) {
    ch.status = 'active';
    await s.say('レポートを かけませんでした……');
    return false;
  }
  await s.jingle('save');
  await s.say('{player}は レポートに しっかり かきのこした！\nおつかれさまでした。');
  await s.fadeOut(30);
  live = false;
  await s.ext(async ({ game: g }) => {
    g.save.player = { map: facMaps(g.save.campaign).lobby, ...LOBBY_SPOT };
    g.audio.stopBgm(0.5);
    const { TitleScene } = await import('../scenes/title');
    g.scenes.reset(new TitleScene(g));
  });
  return true;
}

/** こうかんがかり */
export async function clerkScript(s: ScriptCtx): Promise<void> {
  await s.say('BPと どうぐを こうかん いたします。\nもちもの・きたえる どうぐ・わざの まきもの が ありますよ。', CLERK);
  await s.ext(({ game }) => new Promise<void>((res) => game.scenes.push(new ExchangeScene(game, res))));
  await s.say('また おこしくださいませ。', CLERK);
}

/** ロビー常設の ゼロ苦行 育成カウンター「きたえや」 */
export async function trainerDeskScript(s: ScriptCtx): Promise<void> {
  await s.say('ようこそ きたえや へ！\nどりょくち・せいかく・とくせい・わざ・こたいち0 まで ただで ちょうせい するよ！', COACH);
  await s.ext(({ game }) => new Promise<void>((res) => game.scenes.push(new TrainingDeskScene(game, res))));
  await s.say('ばっちり しあがったね！ いつでも また おいで！', COACH);
}

/** きろくの いた（ruleset を 指定して その きろくを みる） */
export async function boardScript(s: ScriptCtx, ruleset: FacilityRuleset = 'open'): Promise<void> {
  await s.ext(({ game }) => new Promise<void>((res) => game.scenes.push(new RecordScene(game, res, ruleset))));
}
