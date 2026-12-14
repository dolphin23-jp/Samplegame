/**
 * 天測の塔の できごと（docs/v2/STORY.md §2.6・§2.7・§3.10・§5.6 F4〜F8）。
 *  1 かい（東・朝の 光の 床）: ケイ 5（F4）→ 院長が 舟で 着き、最終試験を ひらく。のろしの あかり 3 つで しゃったーが ひらく → コチ
 *  2 かい（南・日だまりの 床）: 日ぼしの たべもの 3 つを ヒザカリの なべへ → ヒザカリ
 *  3 かい（西・夕焼けの ステンドグラス）: 碑の かねを ゆうひの 色の じゅん（きいろ → だいだい → むらさき）に ならす → イリヒ
 *  4 かい（北・星図の 床）: くらい へやで 星の いし 4 つを ともし、北の 星を そろえる → ホクシン。裏日誌②（伝承 28）
 *  5 かい: 院長クガ（F6。{player} は そくずし に なる）。ハコベが 回復（てっぺんの 前）
 *  てっぺん: 天測儀が なり、【刻みの主】イシブミ（F7。つかまえられる）→ よはくの しるべ → 雲の通い路 → エンディング（F8）
 * どの しかけも 何度でも やりなおせ、まちがえても もどるだけ（とじこめ なし。tests/toomi.test.ts）。
 * 刻みの主から にげた・まけた ときは フラグを 立てず、もう 1 ど 列を ふむと また はじまる。
 * たおして つかまえなかった ときは クリアの あと てっぺんで ねむる イシブミに もう 1 ど いどめる。
 */
import type { Script, ScriptCtx } from '../../types';
import { talk } from '../cast';
import { approach } from '../hatenashi/common';
import { keiTrainerId, MH_VARS } from '../story';
import { LM, TE, VAR_BELL } from './flags';

// ------------------------------------------------------------ 1 かい: ケイ 5 と 院長
export const keiKugaScript: Script = async (s) => {
  if (s.flag(TE.kei5Done)) return;
  s.bgm('mh_rival_battle');
  await s.landmark(LM.asahi);
  await talk(s, 'kei', 'すまし', '…… おそいぞ、 {player}。');
  await approach(s, 'kei_te', 3, ['up', 'left', 'right']);
  await talk(s, 'kei', 'かなしい', 'ふうじ しょこの きろく、 よんだ。\nハジメの こと、 ツヅリの こと。');
  await talk(s, 'kei', 'むっ', 'スミナワの なは うそで できてた。\nでも ぼくは にげない。');
  await talk(s, 'kei', 'きりっ', 'ぼくは うその ない ちずを かく。\nスミナワの なまえで。');
  await talk(s, 'kei', 'きりっ', 'その まえに、 きみに かつ。\n…… しょうぶだ！');
  const won = await s.battle(keiTrainerId('mh_kei5', s.getVar(MH_VARS.starter)), { canLose: true });
  s.bgm('mh_rival_battle');
  if (won) {
    s.setVar(MH_VARS.keiWins, s.getVar(MH_VARS.keiWins) + 1);
    await talk(s, 'kei', 'ほほえむ', '…… まけた。 でも ふしぎと\nくやしく ない。');
  } else {
    await talk(s, 'kei', 'すまし', '…… かった。 でも きみの ちずの\nほうが ずっと しずかだった。');
  }
  s.set(TE.kei5Done);
  // 院長が 舟で 着く
  s.sfx('thud');
  await s.say('―― とうの したで ふねの つく\nおとが した。');
  s.show('kuga_te', 12, 22);
  s.face('kuga_te', 'up');
  await s.move('kuga_te', 'u');
  s.face('player', 'down');
  s.face('kei_te', 'down');
  await talk(s, 'kuga', 'きびしい', '…… そろって いるな。\nケイ、 {player}。');
  await talk(s, 'kuga', 'くやむ', 'しょこの ふうを とくのが\nおそすぎた。 すまなかった。');
  await talk(s, 'kuga', 'きびしい', 'この とうには じゅうねん、\nとうの ひを まもった よにんが いる。');
  await talk(s, 'kuga', 'きびしい', 'しほうもり。 ひがし みなみ にし きた。\nそくずいんの さいごの しけんかん。');
  await talk(s, 'kuga', 'みとめる', 'さいごの しけんを ひらく。\nよにんを こえ、 うえの まで こい。');
  s.set(TE.kugaArrive);
  await s.fadeOut(16);
  s.hide('kuga_te');
  s.hide('kei_te');
  await s.fadeIn(16);
  await s.say('ひがしの まどから あさの ひかり。\nおくの しゃったーは しまっている。');
  s.restoreBgm();
};

/** のろしの あかり（3 つ ともすと しゃったーが ひらく） */
export function lanternScript(n: 1 | 2 | 3): Script {
  const flag = [TE.lamp1, TE.lamp2, TE.lamp3][n - 1];
  return async (s) => {
    if (s.flag(flag)) {
      await s.say('のろしの あかりが あかるく\nともっている。');
      return;
    }
    if (!(await s.yesno('きえた のろしの あかり。\nともしますか？'))) return;
    s.sfx('shine');
    if (n === 1) s.set(TE.lamp1);
    else if (n === 2) s.set(TE.lamp2);
    else s.set(TE.lamp3);
    const lit = [TE.lamp1, TE.lamp2, TE.lamp3].filter((f) => s.flag(f)).length;
    if (lit < 3) {
      await s.say(`あかりが ともった！\n（のこり ${3 - lit}つ）`);
      return;
    }
    await s.say('みっつの あかりが そろった！');
    await s.shake(20);
    s.set(TE.shutterE);
    await s.say('おくの しゃったーが\nがらがらと あがった！');
  };
}

export const kochiScript: Script = async (s) => {
  if (s.flag(TE.shihoE)) return;
  if (!s.flag(TE.shutterE)) return;
  await talk(s, 'kochi', 'はしゃぐ', 'わあ！ ひと！ ほんものの ひと！\nじゅうねん ぶりの おきゃくさん！');
  await talk(s, 'kochi', 'わらう', 'あたし コチ！ ひがしの まもり、\nあさの ひかりの かかり！');
  await talk(s, 'kochi', 'なみだ', 'きりで しまが きえて から、\nずっと ここで ひを まもってた……');
  await talk(s, 'kochi', 'きあい', 'でも しけんは しけん！\nひがしの もん、 とおって みな！');
  // 負けたら その 場に のこり、話しかけると また 勝負
  if (!(await s.battle('mh_shiho_kochi'))) return;
  s.set(TE.shihoE);
  await talk(s, 'kochi', 'おおわらい', 'あっはっは！ まけた まけた！\nいい あしだ！');
  await talk(s, 'kochi', 'わらう', 'うえへ どうぞ！\nヒザカリさんの ごはん、 おいしいよ！');
  s.hide('kochi');
  s.show('kochi_side', 14, 3);
};

export const kochiAfter: Script = async (s) => {
  await talk(s, 'kochi', 'わらう', 'あさの ひかりは まいにち くる。\nだから まいにち はしるんだ！');
};

// ------------------------------------------------------------ 2 かい: 日ぼしの たべもの と ヒザカリ
const HERBS = [TE.herb1, TE.herb2, TE.herb3] as const;
const HERB_NAMES = ['ひぼしの しおうお', 'ひぼしの あかい み', 'ひぼしの きのこ'] as const;

export function basketScript(n: 1 | 2 | 3): Script {
  const flag = HERBS[n - 1];
  return async (s) => {
    if (s.flag(flag) || s.flag(TE.pot)) {
      await s.say('ひだまりの ほしかご。\nいまは からっぽだ。');
      return;
    }
    s.sfx('confirm');
    if (n === 1) s.set(TE.herb1);
    else if (n === 2) s.set(TE.herb2);
    else s.set(TE.herb3);
    const k = HERBS.filter((f) => s.flag(f)).length;
    await s.say(`{player}は ${HERB_NAMES[n - 1]}を\nひろった！（${k}/3）`);
  };
}

export const hizakariScript: Script = async (s) => {
  if (s.flag(TE.shihoS)) return;
  if (!s.flag(TE.pot)) {
    await s.landmark(LM.hidamari);
    const k = HERBS.filter((f) => s.flag(f)).length;
    if (k < 3) {
      await talk(s, 'hizakari', 'にこにこ', 'おう、 よく きた！ おれは ヒザカリ。\nとうの りょうりばん だ。');
      await talk(s, 'hizakari', 'ほこらしげ', 'しけんの まえに なべを しあげたい。\nひだまりの ほしかごを みて きてくれ。');
      await talk(s, 'hizakari', 'にこにこ', `ひぼしの たべもの みっつ。\nいま ${k}つ だな。`);
      return;
    }
    await talk(s, 'hizakari', 'わらう', 'おお、 そろったな！\nなべに いれるぞ！');
    s.sfx('confirm');
    s.set(TE.pot);
    await s.say('ぐつぐつ…… あまい においが\nひろがった。');
    await talk(s, 'hizakari', 'しんみり', 'じゅうねん、 よにんで この なべを\nかこんだ。 きりの むこうを おもって。');
  }
  await talk(s, 'hizakari', 'きあい', 'はらは みちたな？\nなら みなみの もん、 いざ！');
  // 負けたら その 場に のこり、話しかけると また 勝負
  if (!(await s.battle('mh_shiho_hizakari'))) return;
  s.set(TE.shihoS);
  await talk(s, 'hizakari', 'ほこらしげ', 'がっはっは！ みごとな くいっぷり！\nうえは イリヒさんだ。');
  s.hide('hizakari');
  s.show('hizakari_side', 10, 3);
};

export const hizakariAfter: Script = async (s) => {
  await talk(s, 'hizakari', 'にこにこ', 'また いつでも くいに こい。\nなべは いつも ここに ある。');
};

// ------------------------------------------------------------ 3 かい: 碑の かね と イリヒ
const BELL_ORDER = ['y', 'o', 'p'] as const;
const BELL_NAME = { y: 'きいろ', o: 'だいだい', p: 'むらさき' } as const;

export function bellScript(color: 'y' | 'o' | 'p'): Script {
  return async (s) => {
    if (s.flag(TE.bells)) {
      await s.say(`${BELL_NAME[color]}の おびの かね。\nしずかに ゆれている。`);
      return;
    }
    if (!(await s.yesno(`${BELL_NAME[color]}の おびの かね。\nならしますか？`))) return;
    s.sfx('shine');
    const v = s.getVar(VAR_BELL);
    if (BELL_ORDER[v] !== color) {
      s.setVar(VAR_BELL, 0);
      await s.say('…… ねいろが みだれた。\nかねの ゆれが とまった。');
      await s.say('はじめから ならしなおそう。');
      return;
    }
    s.setVar(VAR_BELL, v + 1);
    if (v + 1 < 3) {
      await s.say('りーん……\nきれいな ねいろが ひびいた。');
      return;
    }
    await s.say('みっつの ねいろが かさなった……！');
    await s.shake(20);
    s.set(TE.bells);
    await s.say('ゆうやけの ひかりの なか、\nしゃったーが しずかに ひらいた。');
  };
}

export const irihiScript: Script = async (s) => {
  if (s.flag(TE.shihoW) || !s.flag(TE.bells)) return;
  await talk(s, 'irihi', 'しずか', '…… かねの ねいろ、 きこえたわ。\nわたしは イリヒ。');
  await talk(s, 'irihi', 'かなしむ', 'この かねは そらの さけた ひに\nいなくなった ひとたちの ため。');
  await talk(s, 'irihi', 'ほほえむ', 'ゆうひは しずんでも、 あすの\nあさに つながる。 そう しんじて きた。');
  await talk(s, 'irihi', 'するどい', 'さあ、 にしの もん。\n…… みせて ちょうだい。');
  // 負けたら その 場に のこり、話しかけると また 勝負
  if (!(await s.battle('mh_shiho_irihi'))) return;
  s.set(TE.shihoW);
  await talk(s, 'irihi', 'ほほえむ', 'よい ねいろ。\nかねも よろこんで いる。');
  s.hide('irihi');
  s.show('irihi_side', 14, 3);
};

export const irihiAfter: Script = async (s) => {
  await talk(s, 'irihi', 'しずか', 'わすれない ことと、 とらわれない\nこと。 …… むずかしい わね。');
};

// ------------------------------------------------------------ 4 かい: 星の いし と ホクシン
const STARS = [TE.star1, TE.star2, TE.star3, TE.star4] as const;

export function starScript(n: 1 | 2 | 3 | 4): Script {
  const flag = STARS[n - 1];
  return async (s) => {
    if (s.flag(flag)) {
      await s.say('ほしの いしが あおく\nひかっている。');
      return;
    }
    s.sfx('shine');
    if (n === 1) s.set(TE.star1);
    else if (n === 2) s.set(TE.star2);
    else if (n === 3) s.set(TE.star3);
    else s.set(TE.star4);
    const k = STARS.filter((f) => s.flag(f)).length;
    if (k < 4) {
      await s.say(`ほしの いしに ひかりが ともった！\n（のこり ${4 - k}つ）`);
      return;
    }
    await s.say('よっつの ほしが せいざを むすび……\nその さきに きたの ほしが ひかった！');
    await s.shake(20);
    s.set(TE.stars);
    await s.landmark(LM.seizu);
    await s.say('きたの しゃったーが ひらいた！');
  };
}

/** 北の 階の 裏日誌②（伝承 28） */
export const lore28Script: Script = async (s) => {
  await s.say('ほしの ずの したに ふるい ページ。\nハジメの じ だ。');
  await s.say('「きりの ぬし の せいに した。\nゆるせ。 ゆるされなくて いい」');
  if (!s.flag(TE.lore28)) {
    s.set(TE.lore28);
    await s.say('{player}は ページの ことばを\nそくずちょうに かきうつした。');
  }
};

export const hokushinScript: Script = async (s) => {
  if (s.flag(TE.shihoN) || !s.flag(TE.stars)) return;
  await talk(s, 'hokushin', 'クール', '…… ほしを そろえたか。\nホクシンだ。');
  await talk(s, 'hokushin', 'まじめ', 'きたの ほしで みちを よむ。\nずっと そう して きた。');
  await talk(s, 'hokushin', 'まじめ', 'ほしの ずと ふるい きろく。\nあわない ところが あった。');
  await talk(s, 'hokushin', 'にやり', 'うすうす きづいてたさ。\nえいゆうの はなしの うそにも。');
  await talk(s, 'hokushin', 'クール', 'さて。 きたの もん。\nおまえの ほしを みせて みろ。');
  // 負けたら その 場に のこり、話しかけると また 勝負
  if (!(await s.battle('mh_shiho_hokushin'))) return;
  s.set(TE.shihoN);
  await talk(s, 'hokushin', 'みとめる', '…… ほしの よみどおり だ。\nいけ。 いんちょうが まってる。');
  s.hide('hokushin');
  s.show('hokushin_side', 10, 3);
};

export const hokushinAfter: Script = async (s) => {
  await talk(s, 'hokushin', 'にやり', 'うごかない ほしも あれば、\nながれる ほしも ある。 それで いい。');
};

// ------------------------------------------------------------ 5 かい: 院長クガ
export const kugaScript: Script = async (s) => {
  if (s.flag(TE.kugaDefeated)) return;
  s.face('player', 'up');
  await talk(s, 'kuga', 'きびしい', '…… よにんを こえたか。');
  await talk(s, 'kuga', 'くやむ', 'わたしは ちずを まもる つもりで、\nちずの うそを まもって きた。');
  await talk(s, 'kuga', 'きびしい', 'だが しけんは しけんだ。\nいんちょう クガ、 あいてを する。');
  if (!(await s.battle('mh_kuga_final'))) return;
  await talk(s, 'kuga', 'みとめる', '…… みごとだ。\nきみの ちずは ほんものだ。');
  s.set(TE.kugaDefeated);
  await s.jingle('badge');
  await s.say('{player}は せいしきな\nそくずし に なった！');
  await talk(s, 'kuga', 'ほほえむ', 'そくずし {player}。\n…… よい ひびきだ。');
  await talk(s, 'kuga', 'きびしい', 'てっぺんで てんそくぎが なっている。\nきざみの ぬしが めざめかけている。');
  await talk(s, 'kuga', 'きびしい', 'いきなさい。\nわたしたちも あとから いく。');
  s.hide('kuga_5f');
  s.show('kuga_side', 14, 4);
  s.show('hakobe_5f', 10, 8);
  s.face('hakobe_5f', 'right');
  await talk(s, 'hakobe', 'にかっ', '{player}！ そくずし、 おめでとう！\nげんき つけて いって！');
  await s.heal();
};

export const kugaAfter: Script = async (s) => {
  if (s.flag(TE.kizamiDone)) {
    await talk(s, 'kuga', 'ほほえむ', 'ちずは まよわない ための もの。\nいんの おしえを そう あらためよう。');
    return;
  }
  await talk(s, 'kuga', 'きびしい', 'てっぺんへ。\nきざみの ぬしが まっている。');
};

/** 5 かいの ハコベ（てっぺんの 前の 回復） */
export const hakobeHeal: Script = async (s) => {
  await talk(s, 'hakobe', 'きりっ', 'てっぺんに いく まえに、\nなかまを げんきに しよう！');
  await s.heal();
  await talk(s, 'hakobe', 'にかっ', 'ばっちり！\nいってらっしゃい！');
};

// ------------------------------------------------------------ てっぺん: 刻みの主 と エンディング
export const kizamiScript: Script = async (s) => {
  if (s.flag(TE.kizamiDone)) return;
  s.face('player', 'up');
  s.bgm(null);
  await s.landmark(LM.tensokugi);
  await s.say('てんそくぎが ひとりでに\nまわりだした……！');
  s.sfx('shine');
  await s.shake(40);
  await s.say('とうの そこから ふかい\nうなりごえが のぼって くる。');
  s.show('ishibumi', 12, 8);
  await s.cry('ishibumi');
  await s.say('【きざみの ぬし】イシブミが\nめを さました！');
  const r = await s.wild('ishibumi', 72, { legend: true, bgm: 'mh_legend_battle' });
  // まけた ときは 全滅の 処理（さいごに 回復した 所へ）。フラグは 立てない（もう 1 ど 列を ふむと また はじまる）
  if (r === 'lose') return;
  if (r === 'run') {
    s.hide('ishibumi');
    s.restoreBgm();
    await s.say('イシブミは とうの そこへ もぐった。\nてんそくぎは まだ ふるえている……');
    await s.move('player', 'd');
    return;
  }
  s.hide('ishibumi');
  if (r === 'caught') s.set(TE.kizamiCaught);
  s.set(TE.kizamiDone);
  s.restoreBgm();
  if (r === 'win') await s.say('イシブミは しずかに なり、\nとうの そこで ねむりに ついた。');
  await shirube(s);
  await ending(s);
};

/** よはくの しるべを おく（F7）→ 雲の通い路 */
async function shirube(s: ScriptCtx): Promise<void> {
  await s.say('そらの つぎめが しずかに\nふるえている。');
  await s.say('{player}は さいごの しるべいし、\n「よはくの しるべ」を おいた。');
  s.sfx('confirm');
  await s.wait(30);
  await s.say('うごく ものを うごく まま しるす いし。\nきりと きざみが つりあって いく……');
  s.sfx('shine');
  await s.say('そらに うすい くもの みちが\nうかびあがった……！');
}

/** エンディング（F8）→ 見習い寮で めが さめる */
async function ending(s: ScriptCtx): Promise<void> {
  s.show('hakobe_top', 12, 20);
  s.show('kei_top', 11, 20);
  s.show('kuga_top', 13, 20);
  await s.move('hakobe_top', 'uuu');
  await talk(s, 'hakobe', 'きらきら', 'みて みて！ そらに\nくもの みちが かかってる！');
  await talk(s, 'kei', 'ほほえむ', '…… ちずに のせるか？\n{player}。 いや、 きみが きめろ。');
  await talk(s, 'kuga', 'ほほえむ', 'よはくの しるべ、 か。\n…… ちずは まよわない ための もの。');
  await talk(s, 'kuga', 'みとめる', 'みんな、 かえろう。\nはなしたい ことが たくさん ある。');
  await s.fadeOut(40);
  await s.credits();
  s.set(TE.gameClear);
  await s.warp('motoi_dorm', 6, 3, 'up');
  await s.heal();
  // クリアを レポートに かく（じどうの せっていに かかわらず）
  await s.ext(async ({ game }) => {
    const { writeSave } = await import('../../../save/save');
    await writeSave(game.save, game.slot);
  });
  await s.jingle('save');
  await s.say('{player}は レポートに\nしっかり かきのこした。');
  await s.say('つくえの うえに、 よはくの ある ちず。\nまどの そとに うすい くもの みち。');
  await s.say('たびは おわらない。\nちずの よはくの むこうへ！');
}

/** クリアの あと: てっぺんで ねむる イシブミ（たおして つかまえなかった とき。もう 1 ど いどめる） */
export const ishibumiRestScript: Script = async (s) => {
  if (s.flag(TE.kizamiCaught)) return;
  await s.say('イシブミが しずかに ねむっている。');
  if (!(await s.yesno('ちかづきますか？'))) return;
  await s.cry('ishibumi');
  const r = await s.wild('ishibumi', 72, { legend: true, bgm: 'mh_legend_battle' });
  if (r === 'caught') {
    s.set(TE.kizamiCaught);
    s.hide('ishibumi_rest');
  } else if (r === 'win') {
    await s.say('イシブミは また ねむりに ついた。');
  }
};

/** 天測儀（てっぺん。しずめた あとは はじまりの ちずかき の 地図。伝承 30） */
export const astrolabeScript: Script = async (s) => {
  if (!s.flag(TE.kizamiDone)) {
    await s.say('おおきな てんそくぎ。\nわが かすかに ふるえている。');
    return;
  }
  await s.say('てんそくぎの だいに ふるい ちずが\nはさまって いる。');
  await s.say('はじまりの ちずかきの ちず。\nしまじまの ところが よはくに なっている。');
  await s.say('すみに ちいさな じ。\n「よはくは まだ みぬ もの の ため」');
  if (!s.flag(TE.lore30)) {
    s.set(TE.lore30);
    await s.say('{player}は ちずを そくずちょうに\nかきうつした。');
  }
};
