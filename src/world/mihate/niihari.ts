/**
 * 序章: ニイハリむら（ふるさと）と 家・村の 室内（docs/v2/WORLD.md §4.1、台本は docs/v2/STORY.md §11.1〜§11.10）。
 * 家の 2かい（オープニング・手紙）→ 1かい（おばあちゃん）→ 村（ハコベ）→ はまの しゅうかいじょ（最初の 1 匹）
 * → しゅうかいじょの 前で ケイと 勝負 → 干潟の しるべぐい → ナガメに 報告 → はりばこ → 北の 出口から しおかぜみちへ。
 * 干潟は いつも 歩ける（潮で 地形は かわらない）。物語の あいだは 時計を ひきしお（ひる）→ みちしお に あわせる。
 */
import { DIFFICULTIES, DIFFICULTY_HELP, DIFFICULTY_NAME } from '../../game/difficulty';
import { tideAt } from '../../game/clock';
import { HOUSE_ENTRY, pcScript, smallHouse } from '../maps/common';
import type { MapDef, Script, ScriptCtx } from '../types';
import { CAST, talk } from './cast';
import { keiStarterIndex, keiTrainerId, landmark, MH_FLAGS as F, MH_STARTERS, MH_VARS, SOKUZUCHO } from './story';

const sp = (id: string) => `{sp:${id}}`;

/** 物語で 時計を あわせる（ゲームの とけいの ときだけ。ほんものの とけいなら なにも しない） */
function setHour(s: ScriptCtx, hour: number): void {
  const c = s.clock();
  if (c.real) return;
  s.setClock(c.minute > hour * 60 ? c.day + 1 : c.day, hour * 60);
}

/** いまの 潮（ゲームの とけい・ほんものの とけい どちらでも） */
function lowTide(s: ScriptCtx): boolean {
  return tideAt(s.clock().minute) === 'low';
}

// ------------------------------------------------------------ §11.1 オープニング
async function chooseDifficulty(s: ScriptCtx): Promise<void> {
  await talk(s, 'nagame', 'にっこり', 'それと…… たびの きびしさは\nひとそれぞれ。 どのくらいが いい？');
  for (;;) {
    const i = await s.choose('たびの むずかしさを えらんでね。', DIFFICULTIES.map((d) => DIFFICULTY_NAME[d]));
    const d = DIFFICULTIES[Math.max(0, i)];
    await talk(s, 'nagame', 'かんがえる', `${DIFFICULTY_NAME[d]}…… ${DIFFICULTY_HELP[d]}。`);
    if (await s.yesno(`${DIFFICULTY_NAME[d]}で いいかな？\n（あとから せっていで かえられるよ）`)) { s.setDifficulty(d); return; }
  }
}

const intro: Script = async (s) => {
  if (s.flag(F.introDone)) return;
  await s.fadeOut(1);
  s.bgm('mh_title');
  await s.say('むかし むかし、 そらは\nふたつ あった と いう。');
  await s.say('ひとつは わたしたちの\nあたまの うえに。');
  await s.say('もう ひとつは くもの\nずっと ずっと むこうに。');
  await s.say('ふたつの そらの あいだには\nいっぽんの みちが かよって いた。');
  await s.say('けれど いまでは その みちを\nおぼえて いる ものは いない。');
  s.sfx('thud');
  await s.wait(20);
  await talk(s, 'nagame', 'てれわらい', '…… あっ、 ごめん ごめん！\nむかしばなしを よみあげてた ところ。');
  await talk(s, 'nagame', 'にっこり', 'やあ！ はじめまして！\nわたしは ナガメ。');
  await talk(s, 'nagame', 'にっこり', 'ミハテちほうの そくずいんで\nいきものの しらべものを してるの。');
  await talk(s, 'nagame', 'にっこり', 'そくずいん って いうのは\nちほうの ちずを つくる ところ。');
  await talk(s, 'nagame', 'わくわく', 'ミハテの ちずは ね、\nまだ はんぶんも まっしろ なんだ。');
  await talk(s, 'nagame', 'かんがえる', 'しかも ときどき しまや みちが\nちずから きえて しまうの。');
  await talk(s, 'nagame', 'わくわく', 'ふしぎ でしょ？ だから いつも\nあたらしい なかまを さがしてる。');
  await talk(s, 'nagame', 'にっこり', '…… そう、 きみ みたいな こをね！');
  await talk(s, 'nagame', 'にっこり', 'まずは きみの なまえを\nおしえて くれる？');
  await s.nameInput('player');
  await talk(s, 'nagame', 'わくわく', '{player}！ いい なまえ。\nちずの すみっこに かいて おくね。');
  await chooseDifficulty(s);
  await talk(s, 'nagame', 'にっこり', 'よし、 きまり！');
  await talk(s, 'nagame', 'わくわく', 'さあ、 めを さまして！\nニイハリの はまで まってるよ！');
  await talk(s, 'nagame', 'にっこり', 'しろい ところを いっしょに\nうめに いこう！');
  s.set(F.introDone);
  s.restoreBgm();
  await s.fadeIn(30);
};

// ------------------------------------------------------------ §11.2 じぶんの へや
const deskScript: Script = async (s) => {
  if (s.flag(F.letterRead)) { await s.say('ごうかくの てがみ。\nだいじに しまって おこう。'); return; }
  await s.say('つくえの うえに てがみが ある。\nそくずいんの しるしが おしてある。');
  await s.say('『そくずいん みならい\nごうかくの おしらせ』');
  await s.say('『{player} どの。 あなたを そくずいんの\nみならいと して むかえます』');
  await s.say('『はじめの しごとは\nニイハリの ひがたの ちずづくり』');
  await s.say('『はまの しゅうかいじょで\nナガメはかせが まって います』');
  await s.say('『そくずいんちょう クガ』');
  await s.say('…… なんど よんでも\nむねが どきどき する。');
  s.set(F.letterRead);
};

const windowScript: Script = async (s) => {
  if (lowTide(s)) await s.say('まどの そとに うみが みえる。\nしおが ひいて、 ひがたが ひかってる。');
  else await s.say('まどの そとに うみが みえる。\nしおが みちて、 なみが ちかい。');
  if (s.time() === 'night') await s.say('とおくで ともしびごやの\nあかりが ゆれている。');
};

// ------------------------------------------------------------ §11.3 いえの 1かい
const grandmaScript: Script = async (s) => {
  if (!s.flag(F.letterRead)) {
    await talk(s, 'ito', 'ほほえむ', 'おはよう {player}。\nはやおき だね。');
    await talk(s, 'ito', 'ほほえむ', 'つくえの うえの てがみ、\nもう よんだかい？');
    return;
  }
  if (!s.flag(F.gotStarter)) {
    await talk(s, 'ito', 'ほほえむ', '…… よんだんだね。\nおめでとう、 みならいさん。');
    await talk(s, 'ito', 'ほほえむ', 'ナガメせんせいが はまの\nしゅうかいじょで まってるよ。');
    await talk(s, 'ito', 'わらう', 'となりの ハコベちゃんも\nけさから そわそわ してたねえ。');
    return;
  }
  if (!s.flag(F.prologueSurvey)) {
    await talk(s, 'ito', 'ほほえむ', 'おや、 あいぼうが できたのかい。\nいい めを した こ だね。');
    await talk(s, 'ito', 'しんぱい', 'ひがたは しおが かわると\nあっと いうまだよ。 きを おつけ。');
    return;
  }
  if (!s.flag(F.gotCompass)) { await compassScene(s); return; }
  await talk(s, 'ito', 'ほほえむ', 'おかえり。 すこし\nやすんで おいき。');
  await s.heal();
  await talk(s, 'ito', 'ほほえむ', 'うん、 みんな いい かおだ。\nいって らっしゃい。');
  if (s.flag(F.initiated)) await talk(s, 'ito', 'なつかしむ', 'その わんしょう…… なつかしいねえ。\nにあってるよ。');
};

/** §11.9 おばあちゃんの はりばこ */
async function compassScene(s: ScriptCtx): Promise<void> {
  await talk(s, 'ito', 'ほほえむ', 'おかえり。 …… おや、\nなにか あったって かおだね。');
  await s.say('{player}は ひがたの ことを\nはなした。');
  await talk(s, 'ito', 'まじめ', '…… そうかい。\nしるべぐいがね。');
  await talk(s, 'ito', 'まじめ', 'しろい まる……。\n…… まさか ね。');
  await talk(s, 'ito', 'ほほえむ', '{player}。\nこれを もって おいき。');
  await s.give('harikobako');
  await talk(s, 'ito', 'なつかしむ', 'むかし ある ひとから もらった\nほうい じしゃく さ。');
  await talk(s, 'ito', 'まじめ', 'きりの なかで まよったら、\nその はりを みなさい。');
  await talk(s, 'ito', 'わらう', '…… ときどき おかしな ほうを\nさすけど ね。 ふふ。');
  await talk(s, 'ito', 'ほほえむ', 'それから……\nこれは ないしょの はなし。');
  await talk(s, 'ito', 'なつかしむ', 'ばあちゃんも むかし、 ほんの すこし\nそくずいんに いたんだよ。');
  await talk(s, 'ito', 'ほほえむ', 'その はなしは また こんど。\nすこし やすんで いきなさい。');
  await s.heal();
  await talk(s, 'ito', 'ほほえむ', 'いって おいで、 みならいさん。\nつかれたら いつでも かえって おいで。');
  s.set(F.gotCompass);
}

/** 手紙を 読む まえに 外へ 出ようと した */
const notYet: Script = async (s) => {
  await talk(s, 'ito', 'ほほえむ', '{player}、 つくえの うえの\nてがみは もう よんだかい？');
  await s.move('player', 'u');
};

const photoScript: Script = async (s) => {
  await s.say('しゃしんたてが ある。 わかい ころの\nおばあちゃんの しゃしん だ。');
  await s.say('うでに なにかの わんしょうを\nつけている。');
  if (s.flag(F.initiated)) await s.say('…… そくずいんの わんしょう だ！\nおばあちゃんも みならい だったんだ。');
};

// ------------------------------------------------------------ §11.4 ニイハリむら
/** ハコベとの であい（家の 前） */
const meetHakobe: Script = async (s) => {
  s.face('player', 'right');
  await s.exclaim('hakobe');
  await s.move('hakobe', 'llllll', { speed: 2 });
  s.face('hakobe', 'left');
  await talk(s, 'hakobe', 'にかっ', '{player}ーっ！ おはよう！');
  await talk(s, 'hakobe', 'きらきら', 'きいた？ きいた！？ きょう\nそくずいんの ふねが きてるんだよ！');
  await talk(s, 'hakobe', 'にかっ', 'ナガメせんせいって ほら、\nいきもの はかせの ひと！');
  await talk(s, 'hakobe', 'きらきら', 'わたしね、 ナガメせんせいの\nじょしゅに なれたんだ！');
  await talk(s, 'hakobe', 'にかっ', '{player}は みならい でしょ？\nえへへ、 いっしょに いけるね！');
  await talk(s, 'hakobe', 'にかっ', `この こも あいさつ したいって。\nね、 ${sp('yadomochi')}！`);
  await s.cry('yadomochi');
  await talk(s, 'hakobe', 'きらきら', 'しおだまりで ひろった ときは\nこんなに ちいさかったのにね。');
  await talk(s, 'hakobe', 'にかっ', 'さ、 しゅうかいじょへ いこ！\nはまの ほうの おおきい たてもの！');
  await s.move('hakobe', 'dddddd', { speed: 2 });
  s.hide('hakobe');
  s.set(F.metHakobe);
};

/** 北の 出口（とめる） */
const northStop: Script = async (s) => {
  if (!s.flag(F.gotStarter)) await talk(s, 'hakobe', 'ぷくー', '{player}ー！ そっちじゃ ないよー！\nしゅうかいじょは はまの ほう！');
  else await talk(s, 'hakobe', 'しんぱい', 'まって まって！\nおばあちゃんが よんでたよ！');
  await s.move('player', 'd');
};

/** §11.10 たびだち */
const departure: Script = async (s) => {
  s.faceToPlayer('hakobe_exit');
  await talk(s, 'hakobe', 'にかっ', '{player}！ じゅんび できた？');
  await talk(s, 'hakobe', 'ぷくー', 'おかあさんに 「どろだらけで\nかえって こないでね」って いわれちゃった。');
  await talk(s, 'hakobe', 'にかっ', '…… むりだよね、 そんなの！\nえへへ。');
  await talk(s, 'hakobe', 'きらきら', 'そくせんの くさむらにも いきものが\nいっぱい。 しらべながら いくね！');
  await talk(s, 'hakobe', 'にかっ', '{player}は さきに いってて！\nモトイで あおう！');
  await s.move('hakobe_exit', 'rrrr', { speed: 2 });
  s.hide('hakobe_exit');
  s.set(F.leftVillage);
};

/** §11.6 ケイとの しょうぶ 1（集会所から 出た とき。村の onEnter） */
async function keiBattle1(s: ScriptCtx): Promise<void> {
  s.face('player', 'down');
  s.bgm('mh_rival_battle');
  await s.exclaim('kei');
  await s.move('kei', 'u');
  await talk(s, 'kei', 'すまし', 'きたな。');
  await talk(s, 'kei', 'きりっ', 'スミナワけの なまえに かけて、\nまける わけには いかない。');
  const pick = s.getVar(MH_VARS.starter);
  const won = await s.battle(keiTrainerId('mh_kei1', pick), { canLose: true });
  s.bgm('mh_rival_battle');
  if (won) {
    s.setVar(MH_VARS.keiWins, s.getVar(MH_VARS.keiWins) + 1);
  } else {
    await talk(s, 'kei', 'すまし', 'これが じつりょくの さだ。\n…… でも、 わるく なかった。');
  }
  await talk(s, 'kei', 'すまし', 'ひがたの くい、 どっちが はやく\nさわれるか…… と いいたい けど。');
  await talk(s, 'kei', 'きりっ', 'ぼくは さきに モトイへ もどる。\nいんちょうに ほうこくが あるんだ。');
  await talk(s, 'kei', 'すまし', '…… また あおう。 つぎは\nもっと はっきり させてやる。');
  await s.move('kei', 'rrrrrrruuuuuu', { speed: 2 });
  s.hide('kei');
  s.set(F.kei1);
  s.restoreBgm();
  s.show('nagame_out', 24, 16);
  s.show('hakobe_out', 22, 16);
  s.face('nagame_out', 'left');
  s.face('hakobe_out', 'right');
  s.face('player', 'right');
  await talk(s, 'nagame', 'にっこり', 'ふたりとも おつかれさま！\nちょっと げんきに して あげる。');
  await s.heal();
  await talk(s, 'nagame', 'てれわらい', 'ケイくんは まじめ すぎるのよね。\nわるい こじゃ ないから。');
  await talk(s, 'nagame', 'わくわく', 'さ、 ひがたへ どうぞ！\nハコベも いっしょに いって あげて。');
  await talk(s, 'hakobe', 'にかっ', 'まかせて！ ひがたは わたしの\nにわ みたいな もの だもん！');
  await s.move('nagame_out', 'rrrr');
  s.hide('nagame_out');
  await s.move('hakobe_out', 'ddddd', { speed: 2 });
  s.hide('hakobe_out');
}

const niihariEnter: Script = async (s) => {
  if (s.flag(F.gotStarter) && !s.flag(F.kei1)) await keiBattle1(s);
};

/** 干潟の 入口: 最初の 1 匹の まえは もどる／はじめて 出た とき ハコベの 説明 */
const flatsBlock: Script = async (s) => {
  await s.say('ひがたは しおの じかんに\nきを つけよう。');
  await s.say('まずは はまの しゅうかいじょへ\nいって みよう。');
  await s.move('player', 'u');
};

const flatsIntro: Script = async (s) => {
  // ものがたりの あいだは ひきしお（ひる）
  if (!lowTide(s) || s.time() !== 'day') setHour(s, 10);
  s.show('hakobe_f', 25, 21);
  await talk(s, 'hakobe', 'にかっ', 'ここが ひがた！ いまは ひきしお\nだから ずっと とおくまで いけるよ。');
  await talk(s, 'hakobe', 'しんぱい', 'しるべぐいは あそこと、 あそこと……\nあれ？ 3ぼんめが みえない。');
  await talk(s, 'hakobe', 'にかっ', 'とりあえず いって みよ！\nもぞもぞ してる すなに きを つけてね。');
  await talk(s, 'hakobe', 'きらきら', 'いきものが かくれてるの。\nでてきたら つかまえる チャンス だよ！');
  s.set(F.flatsIntro);
};

/** §11.7 しるべぐい（にし・ひがし） */
function stakeScript(side: 'w' | 'e'): Script {
  const flag = side === 'w' ? F.stakeW : F.stakeE;
  const other = side === 'w' ? F.stakeE : F.stakeW;
  return async (s) => {
    await s.say('しるべぐいだ。 てっぺんに\nそくずいんの しるしが ある。');
    if (!s.flag(F.gotStarter) || s.flag(F.stakeMissing)) return;
    if (s.flag(flag)) { await s.say('ひがたの ちずは もう\nそくずちょうに かきこんである。'); return; }
    await s.say('{player}は しるべぐいに\nてを あてた。');
    s.sfx('sparkle');
    await s.say(`そくずちょうに ひがたの\n${side === 'w' ? 'にし' : 'ひがし'}がわが かきこまれた！`);
    if (side === 'w') s.set(F.stakeW); else s.set(F.stakeE);
    await landmark(s, 'niihari_stakes');
    if (!s.flag(other)) await talk(s, 'hakobe', 'きらきら', 'わあ！ ちずが ひとりでに\nかかれていく！ すごい すごい！');
    else await talk(s, 'hakobe', 'にかっ', 'あと 1ぽん！\nこじまの ちかく かな？');
  };
}

/** ぬかれた くい（とびいしの さき）→ 潮が みちる → はまへ もどる */
const missingStake: Script = async (s) => {
  if (!s.flag(F.stakeW) || !s.flag(F.stakeE)) {
    await talk(s, 'hakobe', 'しんぱい', 'まって、 さきに にしと ひがしの\nしるべぐいを さわって こよ！');
    await s.move('player', 'u');
    return;
  }
  s.face('player', 'down');
  await s.say('…… くいが ぬかれた あなが ある。');
  await s.say('そばの いわに しろい ペンキで\nまるが かいてある。');
  await s.say('なかが からっぽの まる だ。');
  s.show('hakobe_f', 24, 28);
  await s.move('hakobe_f', 'd');
  await talk(s, 'hakobe', 'びっくり', 'しるべぐいが ぬかれてる……！');
  await talk(s, 'hakobe', 'ぷくー', 'だれが こんな こと するの？\nみんなの めじるし なのに。');
  await talk(s, 'hakobe', 'しんぱい', 'この しろい まる、 なんだろう。\nいたずら…… じゃ ない よね。');
  s.sfx('splash');
  await s.shake(30);
  await s.say('ザザーン……');
  await talk(s, 'hakobe', 'びっくり', 'あっ！ しおが みちて きた！');
  // ここから みちしお（ひる）
  setHour(s, 13);
  s.sfx('splash');
  await talk(s, 'hakobe', 'きりっ', '{player}、 こっち！\nとびいしの うえは しずまないよ！');
  s.set(F.stakeMissing);
  await s.move('hakobe_f', 'uuuuuuuur', { speed: 2 });
  await s.move('player', 'uuuuuuuuuu', { speed: 2 });
  s.face('hakobe_f', 'left');
  s.face('player', 'right');
  await talk(s, 'hakobe', 'しんぱい', '…… はあ、 はあ。\nあぶなかったー！');
  await talk(s, 'hakobe', 'びっくり', 'しおって ほんとに あっと いうまに\nみちて くるんだね。');
  await talk(s, 'hakobe', 'きりっ', 'でも くいの こと、\nせんせいに しらせなきゃ！');
  await s.move('hakobe_f', 'uuuu', { speed: 2 });
  s.hide('hakobe_f');
};

/** 依頼 Q01: 夜の ひきしおの しおだまり */
const tidePoolScript: Script = async (s) => {
  if (!lowTide(s)) { await s.say('しおだまりは うみの なかに\nしずんで いる……。'); return; }
  await s.say('しおだまりの なかで なにかが\nあおく ひかっている……！');
  await s.say('ちいさな いきものが ふわふわ\nおよいで いる。 しずかに みまもった。');
  if (!s.flag(F.sawTidelight)) {
    s.set(F.sawTidelight);
    await s.say('{player}は ひかる しおだまりを\nそくずちょうに かきとめた。');
  }
};

/** むらの ひと */
const tatsuzo: Script = async (s) => {
  const n = 'りょうしの タツゾウ';
  if (!s.flag(F.prologueSurvey)) {
    await s.say('しおが ひくと ひがたに\nみちが できる。 みちると うみの そこさ。', n);
    await s.say('しおの じかんは ラジオで いってるぞ。\nひるまと よるが ひきしおだ。', n);
  } else await s.say('みならいに なったって？ やるなあ！\nこんど おきの こじまも かいてくれよ。', n);
};

const tobi: Script = async (s) => {
  await s.say('ひがたの むこうの こじまに\nおばけ ガニが いるんだって！', 'トビ');
  await s.say('…… ほんとは ただの\nおおきい カニ だけどね。', 'トビ');
};

const chief: Script = async (s) => {
  if (!s.flag(F.gotStarter)) {
    await s.say('けさ そくずいんの ふねが ついたよ。\nナガメせんせいと、 もう ひとり。', 'むらおさ');
    await s.say('スミナワけの ぼっちゃん らしい。\nあの ゆうめいな ちずやの……。', 'むらおさ');
  } else await s.say('{player}が そくずいんの みならいか。\nむらの ほこりだよ。 がんばりなさい。', 'むらおさ');
};

const lampKeeper: Script = async (s) => {
  const n = 'ともしびもり';
  if (s.time() === 'night') { await s.say('よるに なると ひがたの しおだまりが\nひかるんじゃ。 ふしぎな もんじゃろ。', n); return; }
  await s.say('この むらの はじめの ちずは\nきみの おばあさんが かいたんじゃ。', n);
  await s.say('きれいな ちずでな。 わからない\nところは わからないと かいて あった。', n);
  await s.say('ちずに うそを かかん ひと\nじゃった。 いまも そうじゃろ。', n);
};

const ishibumi: Script = async (s) => {
  await s.say('ふるい いしぶみ。 こどもの うたが\nほって ある。');
  await s.say('『そらは ふたつ、 みちは ひとつ。\nきりが かくし、 きざみが とめる』');
  await s.say('…… その さきは けずれて\nよめない。');
  await landmark(s, 'niihari_ishibumi');
};

// ------------------------------------------------------------ §11.5 はまの しゅうかいじょ
async function starterScene(s: ScriptCtx): Promise<void> {
  await s.move('player', 'uuu');
  await talk(s, 'nagame', 'わくわく', 'あっ きた きた！\n{player}、 ようこそ！');
  await talk(s, 'nagame', 'にっこり', 'あらためて。 そくずいんの\nいきもの はんの ナガメです！');
  await talk(s, 'nagame', 'にっこり', 'こっちの こは {player}と\nおなじ きょうからの みならいさん。');
  s.face('kei', 'right');
  await talk(s, 'kei', 'すまし', '…… スミナワ ケイ。');
  await talk(s, 'kei', 'すまし', 'スミナワけの なまえくらい\nきいた ことが あるだろ。');
  await talk(s, 'kei', 'すまし', 'ミハテの はじめての ちずを\nかいた いえだ。');
  s.face('kei', 'up');
  await talk(s, 'kei', 'すまし', 'この かべの ちず、 みてたんだけど\nずいぶん ざっくり してるな。');
  s.face('hakobe', 'left');
  await talk(s, 'hakobe', 'ぷくー', 'あーっ！ それ {player}が\nかいた ちずだよ！');
  await talk(s, 'kei', 'がくぜん', '…… しおだまりの かず。\nこれ、 ぜんぶ かぞえたのか？');
  await talk(s, 'kei', 'むっ', '27こ……。 ふねから みてきた\nかずと、 あってる。');
  s.face('kei', 'right');
  await talk(s, 'kei', 'すまし', '…… ふん。 しろうとに しては\nわるく ない。');
  await talk(s, 'nagame', 'てれわらい', 'はいはい、 なかよく ね！');
  await talk(s, 'nagame', 'わくわく', 'さて！ みならいの はじめての\nしごとは ニイハリの ひがたの ちず。');
  await talk(s, 'nagame', 'しんぱい', 'でも ひとりで ひがたに でるのは\nあぶない。 あいぼうが いるの。');
  await talk(s, 'nagame', 'にっこり', 'この つくえの 3つの カプセルに\nモンスターが はいってるよ。');
  await talk(s, 'nagame', 'にっこり', `くさの ${sp(MH_STARTERS[0])}、\nほのおの ${sp(MH_STARTERS[1])}、`);
  await talk(s, 'nagame', 'わくわく', `みずの ${sp(MH_STARTERS[2])}。\nさあ、 すきな こを えらんで！`);
  const pick = await s.starter([...MH_STARTERS]);
  const idx = Math.max(0, MH_STARTERS.indexOf(pick));
  s.setVar(MH_VARS.starter, idx);
  await s.giveMon(pick, 5);
  await talk(s, 'nagame', 'にっこり', 'その こに きめたのね。\nきっと いい あいぼうに なるよ。');
  const kp = MH_STARTERS[keiStarterIndex(idx)];
  await s.move('kei', 'ddr');
  s.face('kei', 'up');
  await talk(s, 'kei', 'すまし', 'じゃあ ぼくは こいつだ。');
  await s.say(`ケイは ${sp(kp)}を\nうけとった！`);
  s.face('kei', 'right');
  await talk(s, 'kei', 'すまし', '{player}の えらんだ こには\nこいつが いちばん つよい。');
  await talk(s, 'kei', 'きりっ', 'ぼくは いちばんで そくずしに なる。\n…… まあ、 よろしく。');
  await talk(s, 'hakobe', 'ぷくー', 'もー！ ケイくん いじわる！');
  await talk(s, 'hakobe', 'きりっ', '…… でも、 ちょっと わかる。\nわたしも まけたく ないもん。');
  s.face('player', 'up');
  await talk(s, 'nagame', 'にっこり', 'それから これ。 みならいの\nだいじな どうぐ だよ。');
  await s.give('dex');
  await talk(s, 'nagame', 'にっこり', 'モンスターずかん。 であった こが\nじどうで のって いく ノートよ。');
  await s.give(SOKUZUCHO);
  await talk(s, 'nagame', 'わくわく', 'こっちは そくずちょう。\nあるいた ところが ちずに なるの。');
  await talk(s, 'nagame', 'にっこり', 'めじるしを しらべたり、\nしるべいしに さわっても かきこまれる。');
  await s.give('capsule', 5);
  await talk(s, 'nagame', 'にっこり', 'カプセルも 5つ。 よわらせてから\nなげるのが コツね。');
  await talk(s, 'nagame', 'まじめ', 'ひがたには しるべぐいが 3ぼん。\nぜんぶ さわって きて ほしいの。');
  await talk(s, 'nagame', 'しんぱい', 'しおが ひいてる いまの うちに。\nみちて きたら すぐ もどること！');
  await talk(s, 'kei', 'むっ', '…… まった。');
  await talk(s, 'kei', 'きりっ', 'ひがたに でる まえに\nたしかめたい ことが ある。');
  await talk(s, 'kei', 'きりっ', `おまえの あいぼうと ぼくの ${sp(kp)}、\nどっちが つよいか。`);
  await talk(s, 'kei', 'きりっ', 'おもてに でろ。 しょうぶだ。');
  await s.move('kei', 'ddd', { speed: 2 });
  s.hide('kei');
  s.set(F.gotStarter);
  await talk(s, 'hakobe', 'ぷくー', '…… もう！ ほんとに いっちゃった。');
  await talk(s, 'hakobe', 'しんぱい', '{player}、 だいじょうぶ？\nわたし おうえん してるからね！');
}

/** §11.8 ナガメへの ほうこく */
async function reportScene(s: ScriptCtx): Promise<void> {
  await talk(s, 'nagame', 'しんぱい', 'おかえり！ あらら、\nふたりとも ずぶぬれ！');
  await talk(s, 'hakobe', 'しんぱい', 'せんせい たいへん！\nしるべぐいが 1ぽん ぬかれてたの！');
  await talk(s, 'hakobe', 'しんぱい', 'そばに しろい まるが\nかいて あって……。');
  await talk(s, 'nagame', 'まじめ', '…… しろい まる。\nなかが からっぽの？');
  await talk(s, 'nagame', 'かんがえる', 'うーん。 さいきん あちこちで\nきく はなし だね。');
  await talk(s, 'nagame', 'まじめ', 'いい？ しるべぐいや しるべいしは\nただの めじるし じゃ ないの。');
  await talk(s, 'nagame', 'まじめ', 'ちずに かいた ばしょを この\nだいちに 「とめて」おく ものなの。');
  await talk(s, 'nagame', 'まじめ', 'ミハテでは しるべいしが なくなると、\nそこから きりが わいて くる。');
  await talk(s, 'nagame', 'かんがえる', 'きりの なかでは みちが ねじれて、\nあるいても あるいても もとの ばしょ。');
  await talk(s, 'nagame', 'まじめ', 'やがて だれも そこへ\nたどりつけなく なる。');
  await talk(s, 'nagame', 'まじめ', '…… それを ミハテでは\n「ちずから きえる」って いうの。');
  await talk(s, 'hakobe', 'びっくり', 'ひがたが きえちゃうの！？');
  await talk(s, 'nagame', 'にっこり', '1ぽん くらいなら だいじょうぶ。\nあたらしい くいを すぐ おくるね。');
  await talk(s, 'nagame', 'わくわく', 'それより {player}！\nひがたの ちず、 みせて。');
  await s.say('{player}は そくずちょうを ひらいた。');
  await talk(s, 'nagame', 'わくわく', '…… うん、 りっぱ！\nみならいの しごと、 ごうかく です！');
  await s.jingle('item');
  await talk(s, 'nagame', 'にっこり', 'つぎは モトイの そくずいんで\nにゅういんしき！');
  await talk(s, 'nagame', 'にっこり', 'むらの きたから 1ばん そくせんを\nいけば モトイ だよ。');
  await talk(s, 'hakobe', 'びっくり', 'そくせん？');
  await talk(s, 'nagame', 'にっこり', 'そくずいんでは みちの ことを\n「そくせん」って よぶの。');
  await talk(s, 'nagame', 'にっこり', 'はかって ひいた せん。\nだから そくせん。');
  await talk(s, 'nagame', 'てれわらい', 'わたしは さきに ふねで もどるね。\nほうこく しなくちゃ。');
  await talk(s, 'nagame', 'にっこり', 'ハコベは {player}と いっしょに\nあるいて おいで。');
  await talk(s, 'nagame', 'わくわく', 'とちゅうの いきもの、\nしっかり しらべて くるのよ！');
  await talk(s, 'hakobe', 'にかっ', 'はーい！');
  await talk(s, 'nagame', 'にっこり', '{player}、 でかける まえに\nおばあさんに あいさつ してね。');
  s.set(F.prologueSurvey);
  await s.move('nagame', 'rrd');
  s.hide('nagame');
}

const hallEnter: Script = async (s) => {
  if (s.flag(F.metHakobe) && !s.flag(F.gotStarter)) { await starterScene(s); return; }
  if (s.flag(F.stakeMissing) && !s.flag(F.prologueSurvey)) await reportScene(s);
};

const nagameHall: Script = async (s) => {
  if (s.flag(F.stakeMissing) && !s.flag(F.prologueSurvey)) { await reportScene(s); return; }
  await talk(s, 'nagame', 'にっこり', 'ひがたの しるべぐいは 3ぼん。\nしおが みちる まえに ね！');
};

// ------------------------------------------------------------ マップ
/** ミハテの 民家（つくりは 本編と おなじ、きょくだけ ミハテの もの） */
function mhHouse(...a: Parameters<typeof smallHouse>): MapDef {
  return { ...smallHouse(...a), bgm: 'mh_home' };
}

export const NIIHARI_MAPS: MapDef[] = [
  {
    id: 'niihari_home_2f', name: '{player}の へや', theme: 'indoor', bgm: 'mh_home', indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff^',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '||||||||||',
    ],
    objects: [
      { kind: 'decor', x: 1, y: 2, sprite: 'bed', solid: true, text: 'ゆうべは ちずの ゆめを みた。\nしろい ところが うまっていく ゆめ。' },
      { kind: 'decor', x: 1, y: 3, sprite: 'bed', solid: true, text: 'ゆうべは ちずの ゆめを みた。\nしろい ところが うまっていく ゆめ。' },
      { kind: 'decor', x: 4, y: 2, sprite: 'desk', solid: true, script: deskScript },
      { kind: 'decor', x: 5, y: 2, sprite: 'pc', solid: true, script: pcScript },
      { kind: 'decor', x: 7, y: 2, sprite: 'bookshelf', solid: true, script: async (s) => {
        await s.say('『ミハテの いきもの』\n『しおの よみかた』');
        await s.say('『ちずの かきかた はじめの いっぽ』\n…… ページが ぼろぼろだ。');
      } },
      { kind: 'decor', x: 3, y: 2, sprite: 'window', script: windowScript },
      { kind: 'sign', x: 6, y: 1, style: 'none', text: '{player}が かいた むらの ちず。\nしおだまりに ぜんぶ なまえが ある。' },
      { kind: 'sign', x: 2, y: 1, style: 'none', text: '『おおガニの ねどこ』『ひとでの ひろば』\n『まんげつ だまり』……。' },
      { kind: 'decor', x: 4, y: 4, sprite: 'rug' },
      { kind: 'decor', x: 7, y: 5, sprite: 'plant', solid: true },
      { kind: 'decor', x: 1, y: 6, sprite: 'vase', solid: true },
    ],
    warps: [{ x: 9, y: 2, to: 'niihari_home_1f', tx: 8, ty: 2, facing: 'left' }],
    onEnter: intro,
  },
  {
    id: 'niihari_home_1f', name: '{player}の いえ', theme: 'indoor', bgm: 'mh_home', indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff^',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|fffmffff|',
      '||||||||||',
    ],
    objects: [
      { kind: 'decor', x: 1, y: 2, sprite: 'stove', solid: true, text: 'かいの スープが ことこと いってる。\nいい におい……。' },
      { kind: 'decor', x: 2, y: 2, sprite: 'fridge', solid: true },
      { kind: 'decor', x: 6, y: 2, sprite: 'tv', solid: true, script: async (s) => {
        await s.say('ラジオから しおの よほうが\nながれている。');
        await s.say('『きょうの ひきしおは あさと よる。\nみちしおは ひると よなか です』');
      } },
      { kind: 'decor', x: 3, y: 4, sprite: 'table', solid: true, text: 'かいの スープの おわん。\nまだ あたたかい。' },
      { kind: 'decor', x: 4, y: 4, sprite: 'table', solid: true, script: photoScript },
      { kind: 'decor', x: 8, y: 5, sprite: 'plant', solid: true },
      { kind: 'decor', x: 7, y: 2, sprite: 'clock', solid: true, text: 'ふるい はしらどけい。\nコチ コチ と いっている。' },
      { kind: 'npc', id: 'ito', x: 2, y: 4, sprite: CAST.ito.char, facing: 'right', move: 'still', script: grandmaScript },
      { kind: 'trigger', x: 1, y: 5, w: 8, h: 1, hideIf: F.letterRead, script: notYet },
    ],
    warps: [
      { x: 9, y: 2, to: 'niihari_home_2f', tx: 8, ty: 2, facing: 'left' },
      { x: 4, y: 6, to: 'niihari', tx: 9, ty: 8, facing: 'down' },
    ],
  },
  {
    id: 'niihari', name: 'ニイハリむら', theme: 'beach', bgm: 'mh_niihari', bgmNight: 'mh_niihari_night', area: 'furusato',
    fly: { x: 9, y: 9 }, townMap: { x: 0.30, y: 0.93 },
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTT.......,**......==....,...........TTTTTTTT',
      'TTTTT.,............,..==.**.**.......,...TTTTTTT',
      'TT....................==............####......TT',
      'TT#####...............==............#**#......TT',
      'TT#****...............==............#**#......TT',
      'TT#****...............==.*...*......#**#......TT',
      'TT#####..=......=.....==......,..=..####....,.TT',
      'TT.==========================================.TT',
      'TT.==========================================.TT',
      'TTT.............==...........==...........TTTTTT',
      'TTT.........,**.==...........==.*...,......TTTTT',
      'TTT....**.......==...........==..*.........TTTTT',
      'TTT........*....==...........==....*..........TT',
      'TTT.............==...........==...............TT',
      'TTT.............==...........==...............TT',
      'sss#ssYssssssssssssYsssssssssssssssYssssssb~~~~~',
      '====sssssssssssssssssssssssssssssssssssss~b~~~~~',
      '====sssssssssssssssssssssssssssssssssssss~b~wwww',
      'sss#ssssssssYssssssssssssssYssssssssssYss~b~wwww',
      'sss#sssssssssssssssssssssssssssssssssssss~b~wwww',
      '~~~gggggggggggggggggggggggggggggggggggggg~b~wwww',
      '~~~gg""""ggggg"""""ggggggggg""""ggggggggg~b~wwww',
      '~~~gg""""ggggg"""""g~~gggggg"o""gggg"""gg~~~wwww',
      '~~~g"""gggggggg"""gggggggggggggggggg"""gg~~~wwww',
      'ww~ggggggggggogggggogggggg~~~ggggggg"""gg~~~wwww',
      'ww~gggg~ggggggggggggggggggggggg""""gggggg~~~wwww',
      'ww~ggggggg""""ggggggggggggggggg""""ggg~~g~~~wwww',
      'ww~ggggggg""""ggggggggggpggggggggggggg~~g~~~wwww',
      'ww~gg"""ggggggg~~~~~~~~~p~~~~~~gggg"""ggg~~~wwww',
      'ww~gg"""gggg~~g~~~~~~~~~p~~~~~~gggg"""ggg~~~wwww',
      'ww~gg"""gggg~~g~~~~~~~~~gg~~~~~gggggggggg~~~wwww',
      'ww~gogggggggggg~~~~~~~~~~~~~~~~ggggggoggg~~~wwww',
      'ww~~~~~~~~~~~~~~~~~~~~~~~~~~~~~gg~~~~~~~~~~~wwww',
      'ww~~~~~~~~~~~~~~~~~~ssss~~~~sssgg~~~~~~~~~~~wwww',
      'ww~~~~~~~~~~~~~~~~~~sssssssssssss~~~~~~~~~~~wwww',
      'ww~~~~~~~~~~~~~~~~~sossssdddddsYss~~~~~~~~~~wwww',
      'ww~wwwwwwwwwwwwwwwwssssssdddddsssswwwwwww~~~wwww',
      'ww~wwwwwwwwwwwwwwwwssYsssdddddssoswwwwwww~~~wwww',
      'ww~wwwwwwwwwwwwwwww~sssssssssosss~wwwwwww~~~wwww',
      'ww~wwwwwwwwwwwwwwwwwwsssssssssswwwwwwwwww~~~wwww',
      'ww~wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww~~~wwww',
      'ww~wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww~~~wwww',
    ],
    objects: [
      // たてもの
      { kind: 'building', x: 7, y: 4, sprite: 'house_red', to: 'niihari_home_1f', ...HOUSE_ENTRY },
      { kind: 'building', x: 14, y: 4, sprite: 'house_blue', to: 'niihari_hakobe', ...HOUSE_ENTRY },
      { kind: 'building', x: 31, y: 4, sprite: 'house_green', to: 'niihari_chief', ...HOUSE_ENTRY },
      { kind: 'building', x: 19, y: 12, sprite: 'harbor', to: 'niihari_hall', tx: 7, ty: 8 },
      { kind: 'building', x: 4, y: 11, sprite: 'lighthouse', to: 'niihari_lamp', tx: 3, ty: 4 },
      { kind: 'building', x: 39, y: 11, sprite: 'cabin', locked: 'あみごや。 あみが どっさり\nつみあげて ある。' },
      // しおあな（依頼 Q02。なかは irai/furusato.ts）
      { kind: 'building', x: 22, y: 36, sprite: 'cave_mouth', to: 'niihari_shioana', tx: 7, ty: 12 },
      // たてふだ・しらべるもの
      { kind: 'sign', x: 21, y: 3, style: 'post', text: 'ニイハリむら\nしおと ともに いきる ひらきの むら' },
      { kind: 'sign', x: 21, y: 21, style: 'post', text: 'この さき ひがた\nしおの じかんに きを つけよう' },
      { kind: 'sign', x: 4, y: 20, style: 'post', text: 'にし ひがたみち\nアシナミしつげんへ。 しおの じかんに きを つけよう' },
      // ひがたみちの さく（そくずいんに 入る まで しまって いる）
      { kind: 'decor', x: 3, y: 18, sprite: 'gate_fence', solid: true, hideIf: F.initiated, text: 'さくが しめて ある。\nそくずいんの わんしょうが ないと とおれない。' },
      { kind: 'decor', x: 3, y: 19, sprite: 'gate_fence', solid: true, hideIf: F.initiated, text: 'さくが しめて ある。\nそくずいんの わんしょうが ないと とおれない。' },
      { kind: 'decor', x: 27, y: 5, sprite: 'boulder', solid: true, script: ishibumi },
      { kind: 'decor', x: 8, y: 8, sprite: 'mailbox', solid: true, text: '{player}の いえの ゆうびんうけ。' },
      { kind: 'decor', x: 10, y: 8, sprite: 'flowerbed', solid: true },
      { kind: 'decor', x: 15, y: 8, sprite: 'mailbox', solid: true, text: 'ハコベの いえの ゆうびんうけ。\nかいがらで かざって ある。' },
      { kind: 'decor', x: 32, y: 8, sprite: 'mailbox', solid: true, text: 'むらおさの いえの ゆうびんうけ。' },
      { kind: 'decor', x: 43, y: 21, sprite: 'boat', solid: true, hideIf: F.prologueSurvey, text: 'そくずいんの ふね。\nほに コンパスの もようが ある。' },
      { kind: 'decor', x: 9, y: 21, sprite: 'boat', solid: true, text: 'りょうしの こぶね。\nあみが きちんと たたんで ある。' },
      { kind: 'decor', x: 30, y: 18, sprite: 'anchor', solid: true },
      { kind: 'decor', x: 40, y: 17, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 40, y: 18, sprite: 'crate', solid: true },
      { kind: 'decor', x: 24, y: 11, sprite: 'crate', solid: true, text: 'あみが やまに なっている。' },
      { kind: 'decor', x: 25, y: 11, sprite: 'barrel', solid: true },
      { kind: 'decor', x: 21, y: 8, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 31, y: 11, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 15, y: 11, sprite: 'lamp', solid: true },
      { kind: 'decor', x: 26, y: 8, sprite: 'bench', solid: true },
      { kind: 'decor', x: 12, y: 13, sprite: 'well', solid: true, text: 'むらの いど。 みずが つめたい。' },
      { kind: 'decor', x: 17, y: 6, sprite: 'flowerbed', solid: true },
      { kind: 'decor', x: 26, y: 16, sprite: 'flowerbed', solid: true },
      { kind: 'decor', x: 20, y: 16, sprite: 'flowerbed', solid: true },
      { kind: 'decor', x: 44, y: 5, sprite: 'stump', solid: true },
      { kind: 'decor', x: 7, y: 16, sprite: 'firewood', solid: true },
      { kind: 'decor', x: 16, y: 24, sprite: 'shell' },
      { kind: 'decor', x: 33, y: 29, sprite: 'shell' },
      { kind: 'decor', x: 6, y: 18, sprite: 'shell' },
      // 干潟の しるべぐい（めじるし）と ぬかれた くい
      { kind: 'decor', x: 9, y: 26, sprite: 'buoy', solid: true, script: stakeScript('w') },
      { kind: 'decor', x: 34, y: 25, sprite: 'buoy', solid: true, script: stakeScript('e') },
      { kind: 'decor', x: 24, y: 32, sprite: 'stump', solid: true, text: 'くいが ぬかれた あなが ある。' },
      { kind: 'decor', x: 25, y: 32, sprite: 'boulder', solid: true, text: 'しろい ペンキで まるが かいてある。\nなかが からっぽの まる だ。' },
      // 夜の しおだまり（依頼 Q01）
      { kind: 'decor', x: 14, y: 32, sprite: 'shell', when: { time: ['night'] }, light: { r: 40, color: '#7fe6ff' }, script: tidePoolScript },
      // 人
      { kind: 'npc', id: 'hakobe', x: 16, y: 9, sprite: CAST.hakobe.char, facing: 'left', move: 'still', hideIf: F.metHakobe,
        script: async (s) => talk(s, 'hakobe', 'にかっ', '{player}ー！ てがみ きた？\nはやく はやく！') },
      { kind: 'npc', id: 'kei', x: 23, y: 18, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: F.gotStarter, hideIf: F.kei1 },
      { kind: 'npc', id: 'nagame_out', x: 23, y: 15, sprite: CAST.nagame.char, facing: 'down', move: 'still', showIf: 'mh_never' },
      { kind: 'npc', id: 'hakobe_out', x: 22, y: 15, sprite: CAST.hakobe.char, facing: 'down', move: 'still', showIf: 'mh_never' },
      { kind: 'npc', id: 'hakobe_f', x: 25, y: 21, sprite: CAST.hakobe.char, facing: 'down', move: 'still', showIf: F.flatsIntro, hideIf: F.stakeMissing,
        script: async (s) => talk(s, 'hakobe', 'にかっ', 'しるべぐいは にしと ひがしと……\nもう 1ぽんは こじまの ちかく かな？') },
      { kind: 'npc', id: 'hakobe_exit', x: 24, y: 3, sprite: CAST.hakobe.char, facing: 'left', move: 'still', showIf: F.prologueSurvey, hideIf: F.leftVillage,
        script: async (s) => talk(s, 'hakobe', 'にかっ', 'おばあちゃんに あいさつ した？\nわたしは ここで まってるね！') },
      { kind: 'npc', id: 'tatsuzo', x: 36, y: 19, sprite: 'fisher', facing: 'left', move: 'look', script: tatsuzo },
      { kind: 'npc', x: 37, y: 15, sprite: 'woman', facing: 'down', move: 'still', script: async (s) => {
        await s.say('ニイハリは まだ 20ねんの むら。\nみんな よそから きた ひとばかりさ。', 'おばさん');
        await s.say('だから この あたりには まだ\nなまえの ない ばしょが たくさん あるの。', 'おばさん');
      } },
      { kind: 'npc', id: 'tobi', x: 38, y: 16, sprite: 'boy', facing: 'left', move: 'look', script: tobi },
      { kind: 'npc', x: 12, y: 18, sprite: 'lass', move: 'wander', script: async (s) => {
        await s.say('ハコベちゃんね、 きのうの よる\nずっと うみを みてたよ。', 'おんなのこ');
        await s.say('きりの むこうに しまが みえたって。\nちずには ない しまだって！', 'おんなのこ');
      } },
      { kind: 'npc', x: 42, y: 23, sprite: 'oldman', facing: 'up', move: 'still', script: lampKeeper },
      // 隠し道具（干潟・灯り小屋の 裏・集会所の 裏の 網の 山）と のりくらの 砂丘
      { kind: 'item', x: 6, y: 33, item: 'drop_s', count: 2, flag: 'item_niihari_1', hidden: true },
      { kind: 'item', x: 3, y: 13, item: 'capsule', count: 2, flag: 'item_niihari_2', hidden: true },
      { kind: 'item', x: 26, y: 11, item: 'repel_s', flag: 'item_niihari_3', hidden: true },
      { kind: 'item', x: 27, y: 38, item: 'pp_drop', flag: 'item_niihari_4', hidden: true },
      { kind: 'item', x: 37, y: 23, item: 'capsule', flag: 'item_niihari_5' },
      // できごと
      { kind: 'trigger', x: 9, y: 9, showIf: F.letterRead, hideIf: F.metHakobe, script: meetHakobe },
      // 北の 出口の てまえ（村の いちばん きたの 列。よけて とおれない ように 横いっぱい）
      { kind: 'trigger', x: 6, y: 2, w: 34, h: 1, hideIf: F.gotCompass, script: northStop },
      { kind: 'trigger', x: 6, y: 2, w: 34, h: 1, showIf: F.gotCompass, hideIf: F.leftVillage, script: departure },
      { kind: 'trigger', x: 3, y: 22, w: 38, h: 1, hideIf: F.kei1, script: flatsBlock },
      { kind: 'trigger', x: 3, y: 22, w: 38, h: 1, showIf: F.kei1, hideIf: F.flatsIntro, script: flatsIntro },
      { kind: 'trigger', x: 24, y: 31, hideIf: F.stakeMissing, script: missingStake },
    ],
    edges: { n: { to: 'sokusen1', offset: -8 } },
    warps: [
      { x: 0, y: 18, to: 'sokusen3', tx: 46, ty: 18, entry: 'from_niihari' },
      { x: 0, y: 19, to: 'sokusen3', tx: 46, ty: 19, entry: 'from_niihari' },
    ],
    entries: {
      from_sokusen1: { x: 22, y: 1, facing: 'down' },
      from_sokusen3: { x: 1, y: 18, facing: 'right' },
    },
    encounters: {
      // 序盤の ふつうの 種族（docs/v2/MONSTERS.md §2.2・§10 の「海辺の開拓村」）。ヤドモチは すこし めずらしい
      grass: [
        { species: 'piichiku', min: 2, max: 4, weight: 30, time: ['morning', 'day', 'evening'] },
        { species: 'horafuki', min: 2, max: 4, weight: 25 },
        { species: 'umimou', min: 3, max: 5, weight: 20 },
        { species: 'yadomochi', min: 3, max: 5, weight: 10 },
        { species: 'birikura', min: 3, max: 5, weight: 15, time: ['evening', 'night'] },
      ],
      water: [
        { species: 'tobiko', min: 5, max: 9, weight: 60 },
        { species: 'umimou', min: 5, max: 9, weight: 40 },
      ],
    },
    onEnter: niihariEnter,
  },
  mhHouse('niihari_hakobe', 'ハコベの いえ', { to: 'niihari', x: 16, y: 8 }, [
    { kind: 'npc', x: 3, y: 3, sprite: 'woman', facing: 'down', move: 'look', script: async (s) => {
      const n = 'ハコベの おかあさん';
      if (!s.flag(F.gotStarter)) await s.say('ハコベなら あさ はやく とびだして\nいったわ。 どろんこに ならないと いいけど。', n);
      else await s.say('あの こ、 じょしゅに なれたって\nおおはしゃぎ。 よろしくね、 {player}ちゃん。', n);
    } },
    { kind: 'decor', x: 7, y: 4, sprite: 'heal_machine', solid: true, script: async (s) => {
      await s.say('すいそうの なかで ちいさな\nいきものが すいすい およいでいる。');
      await s.say('『かんさつ にっき 214にちめ』と\nかいた ノートが ある。');
    } },
  ], 'b'),
  mhHouse('niihari_chief', 'むらおさの いえ', { to: 'niihari', x: 33, y: 8 }, [
    { kind: 'npc', x: 6, y: 4, sprite: 'oldwoman', facing: 'left', move: 'look', script: async (s) => {
      if (!s.flag(F.gotStarter)) await s.say('むらおさは しゅうかいじょで\nおきゃくさまの おもてなし よ。', 'おくさん');
      else await s.say('むらおさったら {player}の はなしばかり。\nむらの ほこり なんですって。', 'おくさん');
    } },
    { kind: 'sign', x: 5, y: 1, style: 'none', text: 'むらの ちず。 すみに ちいさく\n『イト』と サインが ある。' },
  ], 'a'),
  {
    id: 'niihari_lamp', name: 'ともしびごや', theme: 'indoor', bgm: 'mh_niihari', indoor: true,
    rows: [
      '||||||||',
      '||||||||',
      '|ffffff|',
      '|ffffff|',
      '|ffmfff|',
      '||||||||',
    ],
    objects: [
      { kind: 'decor', x: 3, y: 2, sprite: 'lantern', solid: true, light: { r: 56, color: '#ffd27a' }, script: async (s) => {
        await s.say('おおきな ランプ。 まいばん\nうみに あかりを とどける。');
        await landmark(s, 'niihari_lamp');
      } },
      { kind: 'decor', x: 1, y: 2, sprite: 'bookshelf', solid: true, text: '『ともしび にっし』が ならんでいる。\nいちばん ふるい ページの じは きれいだ。' },
      { kind: 'decor', x: 6, y: 2, sprite: 'barrel', solid: true, text: 'ランプの あぶらの たる。' },
      { kind: 'decor', x: 6, y: 4, sprite: 'chair', solid: true },
    ],
    warps: [{ x: 3, y: 4, to: 'niihari', tx: 5, ty: 18, facing: 'down' }],
  },
  {
    id: 'niihari_hall', name: 'はまの しゅうかいじょ', theme: 'indoor', bgm: 'mh_institute', indoor: true,
    rows: [
      '||||||||||||||',
      '||||||||||||||',
      '|ffffffffffff|',
      '|ffffffffffff|',
      '|ffffffffffff|',
      '|ffffffffffff|',
      '|ffffffffffff|',
      '|ffffffffffff|',
      '|ffffffmfffff|',
      '||||||||||||||',
    ],
    objects: [
      { kind: 'sign', x: 3, y: 1, style: 'none', text: '{player}が かいた ニイハリの ちず。\nしおだまりの かずまで かいてある。' },
      { kind: 'sign', x: 4, y: 1, style: 'none', text: '{player}が かいた ニイハリの ちず。\nしおだまりの かずまで かいてある。' },
      { kind: 'decor', x: 6, y: 4, sprite: 'table', solid: true, text: 'カプセルが ならんでいた つくえ。' },
      { kind: 'decor', x: 7, y: 4, sprite: 'table', solid: true, text: 'カプセルが ならんでいた つくえ。' },
      { kind: 'decor', x: 8, y: 4, sprite: 'table', solid: true, text: 'カプセルが ならんでいた つくえ。' },
      { kind: 'decor', x: 9, y: 2, sprite: 'bookshelf', solid: true, text: '『はまの いきもの』『しおの こよみ』\nりょうしの ほんが ならんでいる。' },
      { kind: 'decor', x: 10, y: 2, sprite: 'bookshelf', solid: true },
      { kind: 'decor', x: 12, y: 2, sprite: 'plant', solid: true },
      { kind: 'decor', x: 1, y: 7, sprite: 'crate', solid: true, text: 'そくずいんの にもつ。\nはかる どうぐが つまっている。' },
      { kind: 'decor', x: 2, y: 7, sprite: 'crate', solid: true },
      { kind: 'decor', x: 12, y: 7, sprite: 'plant', solid: true },
      { kind: 'decor', x: 11, y: 5, sprite: 'chair', solid: true },
      { kind: 'decor', x: 1, y: 2, sprite: 'clock', solid: true },
      { kind: 'npc', id: 'chief', x: 10, y: 7, sprite: 'man', facing: 'up', move: 'still', script: chief },
      { kind: 'npc', id: 'nagame', x: 7, y: 3, sprite: CAST.nagame.char, facing: 'down', move: 'still', hideIf: F.prologueSurvey, script: nagameHall },
      { kind: 'npc', id: 'kei', x: 4, y: 2, sprite: CAST.kei.char, facing: 'up', move: 'still', hideIf: F.gotStarter },
      { kind: 'npc', id: 'hakobe', x: 9, y: 5, sprite: CAST.hakobe.char, facing: 'left', move: 'still', showIf: F.metHakobe, hideIf: F.kei1,
        script: async (s) => talk(s, 'hakobe', 'しんぱい', '{player}、 ケイくん おもてで\nまってるよ。 がんばって！') },
      { kind: 'npc', id: 'hakobe2', x: 9, y: 5, sprite: CAST.hakobe.char, facing: 'left', move: 'still', showIf: F.stakeMissing, hideIf: F.prologueSurvey },
    ],
    warps: [{ x: 7, y: 8, to: 'niihari', tx: 23, ty: 16, facing: 'down' }],
    onEnter: hallEnter,
  },
];
