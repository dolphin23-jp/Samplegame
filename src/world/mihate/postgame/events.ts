/**
 * クリア後 A の できごと（docs/v2/STORY.md §2.8・§5.7 Z1〜Z3）。
 *  Z1 モトイの いんちょうしつ: クガが くうろの ゆるしぶみを わたす（mh_game_clear の あと）
 *  Z2 雲の通い路 → 空路の門: 門番アマノセキの ためし（つかまえられない）→ つかまえる 戦い。にげる・まけるは なにも 立たない
 *  Z3 そらの みなと（ソラツギ地方。何年も あと）: 共同研究所の ツクモはかせ・だいいせきの ユウナギ・しれんの ぬしの おさななじみ・
 *     てんくうの とうの うえの そらの おうじゃ（体験版の セーブを よむ。trialSave.ts）。そらの ふねで いつでも ミハテへ かえれる
 */
import { STARTERS as TRIAL_STARTERS } from '../../story';
import type { Script, ScriptCtx, SymbolBuild, TrainerDef } from '../../types';
import { talk } from '../cast';
import { lines } from '../hatenashi/common';
import { TE } from '../tensoku/flags';
import { LM, PG } from './flags';
import { friendFromSave, oujaFromSave, readTrialSave } from './trialSave';

// ------------------------------------------------------------ Z1 くうろの ゆるしぶみ
/** いんちょうしつの クガ（クリアの あと 1 かい）。わたしたら true */
export async function kuuroPassScript(s: ScriptCtx): Promise<boolean> {
  if (!s.flag(TE.gameClear) || s.flag(PG.kuuroPass)) return false;
  await talk(s, 'kuga', 'きびしい', '…… きたか、 {player}。\nそくずしの しごとには なれたか。');
  await talk(s, 'kuga', 'ほほえむ', 'てんそくの とうの うえに\nくもの みちが かかった ままだ。');
  await talk(s, 'kuga', 'きびしい', 'むかしの そくずいんは あの みちを\n「くもの かよいじ」と よんだ。');
  await talk(s, 'kuga', 'くやむ', 'わたしは こわくて いちども\nふみださなかった みちだ。');
  await talk(s, 'kuga', 'みとめる', 'これを もっていけ。\nくうろの ゆるしぶみ だ。');
  await s.give('kuuro_pass');
  s.set(PG.kuuroPass);
  await talk(s, 'kuga', 'きびしい', 'みちの はての もんには\nばんにんが いると いう。');
  await talk(s, 'kuga', 'ほほえむ', 'その さきに なにが あるか……\nきみの めで たしかめて こい。');
  return true;
}

/** ゆるしぶみの あとの クガの ひとこと（クリア後の めあてが のこって いる あいだ） */
export async function kugaPostgameHint(s: ScriptCtx): Promise<boolean> {
  if (!s.flag(PG.kuuroPass) || s.flag(PG.soratsugiArrived)) return false;
  await talk(s, 'kuga', 'きびしい', 'くもの かよいじは てんそくの とうの\nいちばん うえから のびている。');
  return true;
}

/** てんそくぎの まの くもの かべ（ゆるしぶみが ない あいだ） */
export const veilText = 'くもが ぶあつく たちこめている。\nいまは さきへ すすめない。';

// ------------------------------------------------------------ Z2 雲の通い路
export const roadArriveScript: Script = async (s) => {
  if (s.flag(PG.roadArrive)) return;
  s.set(PG.roadArrive);
  await s.wait(16);
  await s.say('{player}は くもの みちに\nふみだした……！');
  await s.say('あしもとは ふしぎと かたい。\nとおくに もんの ような かげが みえる。');
};

/** 門番の ためしの 型（つかまえられない。つよい オーラ） */
const TRIAL_BUILD: SymbolBuild = {
  nature: 'ゆうかん', moves: ['kanmon_raimei', 'chimyaku_no_uneri', 'inabikari_no_michi', 'mamori_no_shimenawa'],
  evs: { hp: 252, atk: 252, def: 6 }, aura: { def: 1, spd: 1 },
};
const GATE_LV = 80;

/** つかまえる 戦い（ためしの あと・やすんで いる 門番）。にげたら 'run'、まけたら 'lose'（全滅の 処理は すんで いる） */
async function catchBattle(s: ScriptCtx): Promise<'win' | 'caught' | 'run' | 'lose'> {
  return s.wild('amanoseki', GATE_LV, { legend: true, bgm: 'mh_legend_battle' });
}

/** 空路の門: 門番アマノセキ（列を ふむと はじまる。門番に はなしかけても おなじ） */
export const gateScript: Script = async (s) => {
  if (s.flag(PG.gatekeeperDone)) return;
  s.face('player', 'up');
  if (!s.flag(PG.gateTrial)) {
    s.bgm(null);
    await s.landmark(LM.gate);
    await s.say('くもの もんの まえに\nおおきな かげが たちはだかった。');
    await s.cry('amanoseki');
    await s.say('【くうろの もんばん】アマノセキが\nしずかに {player}を みおろす。');
    await s.say('…… ためされて いる。\nちからを しめせ と いう ように。');
    const r = await s.wild('amanoseki', GATE_LV, { legend: true, noRun: true, noCatch: true, bgm: 'mh_legend_battle', build: TRIAL_BUILD });
    // まけた ときは 全滅の 処理（さいごに 回復した 所へ）。フラグは 立てない（もう 1 ど 列を ふむと また はじまる）
    if (r === 'lose') return;
    if (r === 'run') { s.restoreBgm(); await s.move('player', 'd'); return; }
    s.set(PG.gateTrial);
    s.restoreBgm();
    await s.say('アマノセキは ひざを つき、\nふたたび ゆっくり たちあがった。');
    await s.say('みちを ゆずる まえに\n{player}を じっと みつめている……');
  } else {
    await s.say('アマノセキが もんの まえで\n{player}を まっていた。');
  }
  await s.cry('amanoseki');
  await s.say('アマノセキが ちかづいて くる！\nいっしょに いきたい の だろうか？');
  s.bgm(null);
  const r = await catchBattle(s);
  if (r === 'lose') return;
  if (r === 'run') {
    s.restoreBgm();
    await s.say('アマノセキは もんの まえに もどった。\nまだ {player}を まっている。');
    await s.move('player', 'd');
    return;
  }
  s.hide('amanoseki');
  if (r === 'caught') s.set(PG.amanosekiCaught);
  s.set(PG.gatekeeperDone);
  s.restoreBgm();
  if (r === 'win') await s.say('アマノセキは もんの わきに\nしずかに よこたわった。');
  s.sfx('shine');
  await s.say('くもの もんが ひらいた……！\nむこうに しらない そらが ひろがる。');
};

/** クリア後: 門の わきで やすむ アマノセキ（たおして つかまえなかった とき。もう 1 ど いどめる） */
export const amanosekiRestScript: Script = async (s) => {
  await s.say('アマノセキが もんの わきで\nやすんでいる。');
  if (!(await s.yesno('アマノセキに ちかづきますか？'))) return;
  await s.cry('amanoseki');
  s.bgm(null);
  const r = await catchBattle(s);
  if (r === 'lose') return;
  s.restoreBgm();
  if (r === 'caught') { s.set(PG.amanosekiCaught); s.hide('amanoseki_rest'); return; }
  await s.say('アマノセキは また もんの わきに\nよこたわった。');
};

/** 門の まえの そらの みこ（回復） */
export const gateHealer: Script = async (s) => {
  await s.say('この もんは むかしから くもの\nむこうと こちらを つないで いるの。', 'そらの みこ');
  if (await s.yesno('モンスターを やすませますか？')) {
    await s.heal();
    await s.say('いってらっしゃい。\nくもの かぜが まもって くれますように。', 'そらの みこ');
  }
};

// ------------------------------------------------------------ Z3 そらの みなと
/** はじめて 着いた とき（そらの みなとの onEnter） */
export const minatoArriveScript: Script = async (s) => {
  if (s.flag(PG.soratsugiArrived)) return;
  await s.wait(20);
  await s.say('くもの みちの はてに\nしらない みなとが あった。');
  await s.say('そらに うかぶ しまの あいだを\nふねが いきかって いる……');
  await s.exclaim('pg_porter');
  s.faceToPlayer('pg_porter');
  await lines(s, 'みなとの ひと', [
    'おや！ くもの みちから ひとが きた！\nなんねん ぶり だろう！',
    'ここは そらの みなと。 ソラツギちほう\nアマツシマの ひがしの はずれさ。',
    'くもの みちが ひらいたら すぐ しらせろって\nはかせに いわれて いるんだ。',
    'けんきゅうじょは まちの きたがわ。\nにしの かいだんから まちへ いけるよ。',
  ]);
  s.set(PG.soratsugiArrived);
  await s.landmark(LM.minato);
};

export const porterScript: Script = async (s) => {
  if (!s.flag(PG.tsukumoMet)) {
    await s.say('けんきゅうじょは まちの きたがわ。\nツクモはかせが まってるよ。', 'みなとの ひと');
    return;
  }
  await s.say('ミハテから わたって きた モンスター、\nみなとの くさむらで みかけるよ。', 'みなとの ひと');
};

/** そらの ふね（いつでも ミハテへ かえれる） */
export const skyShipScript: Script = async (s) => {
  await s.say('そらの ふねは いつでも でるよ。\nどこへ いく？', 'そらの ふなのり');
  const i = await s.choose('どこへ いく？', ['ミハテ モトイ', 'てんそくの とうの うえ', 'やめる'], true, 2);
  if (i !== 0 && i !== 1) return;
  await s.say('しゅっぱーつ！\nくもの うみを ひとっとび だ！', 'そらの ふなのり');
  s.sfx('run');
  await s.fadeOut(24);
  if (i === 0) await s.warp('motoi', 6, 28, 'down');
  else await s.warp('tensoku_top', 12, 4, 'down');
  await s.fadeIn(24);
};

/** てんそくぎの まの そらの ふなのり（そらの みなとに 着いた あと。みなとへ ひとっとび） */
export const towerShipScript: Script = async (s) => {
  if (!(await s.yesno('そらの ふねで そらの みなとへ いく？'))) {
    await s.say('くもの みちを あるくのも\nわるく ないさ。', 'そらの ふなのり');
    return;
  }
  s.sfx('run');
  await s.fadeOut(24);
  await s.warp('sora_no_minato', 14, 14, 'down');
  await s.fadeIn(24);
};

// ------------------------------------------------------------ Z3 共同研究所（ツクモはかせ）
const TSUKUMO = 'ツクモはかせ';
export const tsukumoScript: Script = async (s) => {
  if (!s.flag(PG.tsukumoMet)) {
    await lines(s, TSUKUMO, [
      'おお！ きみが ミハテの そくずしか！\nナガメくんから てがみで きいて いるよ。',
      'わたしは ツクモ。 ソラツギで モンスターと\nルーンを しらべて いる。',
      'ナガメくんとは ながい ながい\nてがみ ともだち でね。',
      'ここは ミハテと ソラツギの\nきょうどう けんきゅうじょ なんだ。',
      'くもの みちが ひらいて、 ミハテの\nモンスターも わたって きて いる。',
    ]);
    s.set(PG.tsukumoMet);
  }
  if (!s.flag(PG.tsukumoGift)) {
    await s.say('おちかづきの しるしに ソラツギの\nはじまりの 3びきから 1ぴき どうぞ。', TSUKUMO);
    const i = await s.choose('どの こに する？', ['ポンハ', 'ホクチ', 'パチャハシ', 'あとで'], true, 3);
    if (i < 0 || i > 2) { await s.say('そうか。 きまったら\nまた こえを かけて くれ。', TSUKUMO); return; }
    await s.giveMon(TRIAL_STARTERS[i], 30);
    s.set(PG.tsukumoGift);
    await s.say('だいじに して やって くれ。\nミハテの そらも きっと きにいるさ。', TSUKUMO);
  }
  if (!s.flag(PG.oujaWon)) {
    await s.say('アマツシマの てんくうの とうの うえには\nいまも そらの おうじゃが いる。', TSUKUMO);
    await s.say('きみの ちからを ためして みると いい。\nおうじゃも きっと よろこぶよ。', TSUKUMO);
    return;
  }
  await s.say('おうじゃに かったって！？\nナガメくんへの てがみに かかなくちゃ！', TSUKUMO);
};

export const lettersText = 'ナガメからの てがみの たば。\n『ミハテの いきもの はん より』と ある。';

// ------------------------------------------------------------ Z3 だいいせきの ユウナギ
const YUNAGI = 'ユウナギ';
export const yunagiScript: Script = async (s) => {
  if (!s.flag(PG.yunagiGuide)) {
    await lines(s, YUNAGI, [
      '…… みない かおだな。\nくもの みちを こえて きたのか。',
      'おれは ユウナギ。 むかしは わるい\nだんを ひきいて いた こともある。',
      'いまは この だいいせきを なおしながら\nあんないにんを している。',
      'ルーンは そらと だいちを つなぐ もじ。\nこわすより なおす ほうが ずっと むずかしい。',
    ]);
    s.set(PG.yunagiGuide);
  }
  await s.say('したの かいは まだ なおしている\nさいちゅうだ。 また きてくれ。', YUNAGI);
};

// ------------------------------------------------------------ Z3 そらの おうじゃ・しれんの ぬし
/** その 場で つくった 相手と 戦う（まけても 全滅に しない。回復して おわる）。勝てば true */
async function exhibition(s: ScriptCtx, def: TrainerDef): Promise<boolean> {
  return s.ext(async ({ game, field }) => {
    const { startTrainerBattle } = await import('../../../battle/launch');
    const { healParty } = await import('../../../game/state');
    const r = await startTrainerBattle(game, field, def, { canLose: true });
    if (r !== 'win') healParty(game.save);
    return r === 'win';
  });
}

/** てんくうの とうの うえの そらの おうじゃ（なんど でも いどめる） */
export const oujaScript: Script = async (s) => {
  const save = await s.ext(() => readTrialSave());
  const def = oujaFromSave(save);
  const who = `そらの おうじゃ ${def.name}`;
  if (!s.flag(PG.oujaWon)) {
    await s.say(`…… ようこそ。\nわたしが そらの おうじゃ ${def.name}。`, who);
    await s.say('くもの みちを こえて きた\nそくずしが いると きいて いたよ。', who);
    await s.say('むかし わたしも ちいさな まちから\nたびに でて ここまで きた。', who);
  } else {
    await s.say('また きて くれたんだね。\nきょうの そらは どうかな？', who);
  }
  if (!(await s.yesno('そらの おうじゃと しょうぶ しますか？'))) {
    await s.say('いつでも まって いるよ。', who);
    return;
  }
  await s.say('ミハテの ちずを えがく ちから、\nこの そらに みせて ごらん！', who);
  if (!(await exhibition(s, def))) {
    await s.say('いい しょうぶ だった。\nまた いつでも のぼって おいで。', who);
    return;
  }
  const first = !s.flag(PG.oujaWon);
  s.set(PG.oujaWon);
  await s.say('…… みごとだ。\nそらが きみを みとめた ようだ。', who);
  if (first) await s.say('しれんの やかたの あいつにも\nかおを みせて やって くれ。', who);
};

/** しれんの やかたの あるじに なった おさななじみ（なんど でも いどめる） */
export const friendScript: Script = async (s) => {
  const save = await s.ext(() => readTrialSave());
  const def = friendFromSave(save);
  const who = `しれんの ぬし ${def.name}`;
  if (!s.flag(PG.friendWon)) {
    await s.say(`おっ！ きみが ミハテの そくずしか！\nおれは ${def.name}。 ここの しれんの ぬしだ！`, who);
    await s.say('おさななじみが そらの おうじゃでさ。\nおいつく ために まいにち しゅぎょう してる。', who);
  } else {
    await s.say('よう！ また しょうぶ しに\nきて くれたのか？', who);
  }
  if (!(await s.yesno('しれんの ぬしと しょうぶ しますか？'))) return;
  if (!(await exhibition(s, def))) {
    await s.say('へへっ、 まだまだ まけて られないぜ！', who);
    return;
  }
  s.set(PG.friendWon);
  await s.say('…… まいった！\nミハテの そくずしって すげえな！', who);
};
